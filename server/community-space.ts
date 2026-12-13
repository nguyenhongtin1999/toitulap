import {bodyJson,boundedBody,HttpError,type AccountEnv} from './account-service.ts';
import {ownedUpload} from './account-uploads.ts';
import {COMMUNITY_POST_VISIBILITY} from '../lib/community-activity.mjs';
import {feedCursor,communityPost} from '../lib/explore-feed.mjs';
import {momentFields,postPhotos,profileStyle,validateProfileStyle,validMediaId} from '../lib/profile-space.ts';
import {assertClean,blockedBetween} from './community-safety.ts';

const json=(value:unknown,status=200)=>Response.json(value,{status,headers:{'Cache-Control':'no-store, private','Vary':'Cookie, Authorization','X-Content-Type-Options':'nosniff'}});
const parsed=<T>(read:()=>T):T=>{try{return read();}catch(e){throw new HttpError(400,(e as Error).message);}};
export const SPACE_PROFILE_COLUMNS='account_id,display_name,friend_code,bio,interests_json,status_text,mood,theme,profile_audience,avatar_id,cover_id,updated_at,avatar_updated_at';
export const SPACE_POST_SELECT=`SELECT p.*,a.display_name author_name,a.updated_at author_avatar_version,g.name group_name,(SELECT COUNT(*) FROM community_reactions r WHERE r.post_id=p.id) likes,(SELECT COUNT(*) FROM community_comments c WHERE c.post_id=p.id) comments FROM community_posts p JOIN community_profiles a ON a.account_id=p.author_id LEFT JOIN community_groups g ON g.id=p.group_id`;
export async function visibleProfileDetails(db:D1Database,owner:string,viewer:string,audience:string){
 if(owner===viewer||audience==='community')return true;
 if(audience!=='friends'||!viewer)return false;
 return !!await db.prepare("SELECT id FROM community_friends WHERE status='accepted' AND ((low_id=? AND high_id=?) OR (high_id=? AND low_id=?))").bind(owner,viewer,owner,viewer).first();
}
const mediaAvailable=(ids:string[],owner:string,postId='')=>({sql:`(SELECT COUNT(*) FROM community_media m JOIN account_files f ON f.id=m.id WHERE m.id IN (${ids.map(()=>'?').join(',')||'NULL'}) AND f.account_id=? AND (m.post_id IS NULL OR m.post_id=?) AND NOT EXISTS(SELECT 1 FROM community_profiles a WHERE a.avatar_id=m.id OR a.cover_id=m.id))=?`,args:[...ids,owner,postId,ids.length]});
async function assertPostMedia(db:D1Database,ids:string[],owner:string,postId=''){
 const check=mediaAvailable(ids,owner,postId);
 if(!await db.prepare('SELECT 1 ok WHERE '+check.sql).bind(...check.args).first())throw new HttpError(400,'Có ảnh không thuộc khoảnh khắc này. Hãy tải lại ảnh của bạn.');
 return check;
}
export async function cleanupMedia(env:AccountEnv,ids:string[]){
 if(!ids.length)return;
 const db=env.DB!,files=await db.prepare(`SELECT f.id,f.object_key FROM account_files f JOIN community_media m ON m.id=f.id WHERE f.id IN (${ids.map(()=>'?').join(',')}) AND m.post_id IS NULL AND NOT EXISTS(SELECT 1 FROM community_profiles a WHERE a.avatar_id=f.id OR a.cover_id=f.id)`).bind(...ids).all<{id:string;object_key:string}>();
 for(const file of files.results){
  const cleanup=crypto.randomUUID();
  await db.batch([
   db.prepare("INSERT INTO account_uploads(id,account_id,object_key,state,created_at) SELECT ?,account_id,object_key,'cleanup',? FROM account_files WHERE id=? AND EXISTS(SELECT 1 FROM community_media m WHERE m.id=account_files.id AND m.post_id IS NULL) AND NOT EXISTS(SELECT 1 FROM community_profiles a WHERE a.avatar_id=account_files.id OR a.cover_id=account_files.id)").bind(cleanup,Date.now(),file.id),
   db.prepare('DELETE FROM account_files WHERE id=? AND EXISTS(SELECT 1 FROM account_uploads WHERE id=?)').bind(file.id,cleanup),
  ]);
  if(await db.prepare('SELECT id FROM account_uploads WHERE id=?').bind(cleanup).first())try{if(!env.BUCKET)throw new Error('Missing bucket');await env.BUCKET.delete(file.object_key);await db.prepare('DELETE FROM account_uploads WHERE id=?').bind(cleanup).run();}catch{console.error('Deferred community image cleanup');}
 }
}
export async function deleteSpacePost(db:D1Database,env:AccountEnv,id:string){
 const files=await db.prepare('SELECT m.id,f.object_key FROM community_media m JOIN account_files f ON f.id=m.id WHERE m.post_id=?').bind(id).all<{id:string;object_key:string}>();
 await db.batch([db.prepare('DELETE FROM community_saves WHERE entry_id=?').bind('post:'+id),db.prepare('UPDATE community_media SET post_id=NULL WHERE post_id=?').bind(id),db.prepare('DELETE FROM community_posts WHERE id=?').bind(id)]);
 await cleanupMedia(env,files.results.map(f=>f.id));
}
export async function createSpacePost(db:D1Database,owner:string,input:any){
 const base=parsed(()=>communityPost(input)),fields=parsed(()=>momentFields(input)),id=crypto.randomUUID(),now=Date.now();
 const check=await assertPostMedia(db,fields.photos,owner);
 await db.batch([
  db.prepare(`INSERT INTO community_posts(id,author_id,audience,topic,body,created_at,group_id,kind,mood,occurred_on,photos_json,pinned) SELECT ?,?,?,?,?,?,?,?,?,?,?,? WHERE ${check.sql} AND (?=0 OR (SELECT COUNT(*) FROM community_posts WHERE author_id=? AND pinned=1)<6)`).bind(id,owner,base.audience,base.topic,base.body,now,base.groupId||null,fields.kind,fields.mood,fields.occurredOn,JSON.stringify(fields.photos),fields.pinned?1:0,...check.args,fields.pinned?1:0,owner),
  ...fields.photos.map(photo=>db.prepare('UPDATE community_media SET post_id=? WHERE id=? AND EXISTS(SELECT 1 FROM community_posts WHERE id=? AND author_id=?)').bind(id,photo,id,owner)),
 ]);
 if(!await db.prepare('SELECT id FROM community_posts WHERE id=?').bind(id).first())throw new HttpError(409,'Ảnh vừa được dùng ở nơi khác hoặc đã đủ 6 mục nổi bật. Hãy kiểm tra lại.');
 return id;
}
export async function updateSpacePost(db:D1Database,env:AccountEnv,owner:string,post:any,input:any){
 const base=parsed(()=>communityPost(input));
 if(input.visibilityChange!==true&&(base.audience!==post.audience||base.topic!==post.topic||(base.groupId||null)!==post.group_id))throw new HttpError(400,'Khi sửa bài, hãy giữ nguyên chủ đề và người được xem.');
 const fields=parsed(()=>momentFields({kind:post.kind,mood:post.mood,occurredOn:post.occurred_on,photos:postPhotos(post),pinned:!!post.pinned,...input})),check=await assertPostMedia(db,fields.photos,owner,post.id);
 await db.batch([
  db.prepare(`UPDATE community_posts SET body=?,audience=?,topic=?,group_id=?,kind=?,mood=?,occurred_on=?,photos_json=?,pinned=? WHERE id=? AND author_id=? AND ${check.sql} AND (?=0 OR (SELECT COUNT(*) FROM community_posts WHERE author_id=? AND pinned=1 AND id<>?)<6)`).bind(base.body,base.audience,base.topic,base.groupId||null,fields.kind,fields.mood,fields.occurredOn,JSON.stringify(fields.photos),fields.pinned?1:0,post.id,owner,...check.args,fields.pinned?1:0,owner,post.id),
  db.prepare(`UPDATE community_media SET post_id=NULL WHERE post_id=? AND ${fields.photos.length?'id NOT IN ('+fields.photos.map(()=>'?').join(',')+')':'1=1'} AND EXISTS(SELECT 1 FROM community_posts WHERE id=? AND photos_json=?)`).bind(post.id,...fields.photos,post.id,JSON.stringify(fields.photos)),
  ...fields.photos.map(photo=>db.prepare('UPDATE community_media SET post_id=? WHERE id=? AND EXISTS(SELECT 1 FROM community_posts WHERE id=? AND photos_json=?)').bind(post.id,photo,post.id,JSON.stringify(fields.photos))),
 ]);
 const changed=await db.prepare('SELECT body,audience,photos_json,pinned FROM community_posts WHERE id=?').bind(post.id).first<any>();
 if(!changed||changed.body!==base.body||changed.audience!==base.audience||changed.photos_json!==JSON.stringify(fields.photos)||changed.pinned!==(fields.pinned?1:0))throw new HttpError(409,'Ảnh vừa được dùng ở nơi khác hoặc đã đủ 6 mục nổi bật. Hãy kiểm tra lại.');
 await cleanupMedia(env,postPhotos(post).filter(id=>!fields.photos.includes(id)));
}
export async function handleCommunitySpace(request:Request,env:AccountEnv,db:D1Database,viewer:string,path:string):Promise<Response|null>{
 const url=new URL(request.url);
 // The URL resolves the current photo, never a client-supplied file or another account's private avatar.
 const avatar=/^\/avatars\/([a-f0-9-]{36})$/.exec(path);
 if(avatar&&request.method==='GET'){
  const owner=avatar[1],as=url.searchParams.get('preview')==='public'?'':viewer;
  const profile=await db.prepare('SELECT account_id,avatar_id,avatar_updated_at,profile_audience FROM community_profiles WHERE account_id=?').bind(owner).first<any>();
  let id=profile?.avatar_id||'';
  if(!id&&as===owner&&!profile?.avatar_updated_at){const stored=await db.prepare('SELECT data_json FROM account_data WHERE account_id=?').bind(owner).first<{data_json:string}>();try{id=/^\/api\/account\/avatar\?id=([a-f0-9-]{36})$/.exec(JSON.parse(JSON.parse(stored?.data_json||'{}')['ttl-os-user-profile']||'{}').avatar||'')?.[1]||'';}catch{}}
  if(!id||as!==owner&&(!profile||!await visibleProfileDetails(db,owner,as,profile.profile_audience)))throw new HttpError(404,'Ảnh đại diện chưa được chia sẻ với bạn.');
  const file=await db.prepare('SELECT object_key,content_type FROM account_files WHERE id=? AND account_id=?').bind(id,owner).first<{object_key:string;content_type:string}>();
  if(!file||!['image/jpeg','image/png','image/webp'].includes(file.content_type))throw new HttpError(404,'Không tìm thấy ảnh đại diện.');
  const object=await env.BUCKET?.get(file.object_key);if(!object)throw new HttpError(404,'Không tìm thấy ảnh đại diện.');
  return new Response(object.body,{headers:{'Content-Type':file.content_type,'Cache-Control':'no-store, private','Vary':'Cookie, Authorization','X-Content-Type-Options':'nosniff','Content-Security-Policy':"default-src 'none'"}});
 }
 if(path==='/avatar'&&request.method==='GET'){
  if(!viewer)throw new HttpError(401,'Đăng nhập để xem ảnh đại diện của bạn.');
  return json({profile:profileStyle(await db.prepare('SELECT '+SPACE_PROFILE_COLUMNS+' FROM community_profiles WHERE account_id=?').bind(viewer).first())});
 }
 if(path==='/avatar'&&request.method==='PUT'){
  const input=await bodyJson(request,1000);
  if(input.avatarId!==null&&!validMediaId(input.avatarId)||!Number.isSafeInteger(input.expected)||input.expected<0)throw new HttpError(400,'Ảnh đại diện chưa hợp lệ.');
  const current=await db.prepare('SELECT updated_at,avatar_id FROM community_profiles WHERE account_id=?').bind(viewer).first<any>();
  if((current?.updated_at||0)!==input.expected)throw new HttpError(409,'Hồ sơ đã thay đổi. Hãy mở lại để cập nhật.');
  if(input.avatarId&&!await db.prepare('SELECT f.id FROM account_files f JOIN community_media m ON m.id=f.id WHERE f.id=? AND f.account_id=? AND m.post_id IS NULL').bind(input.avatarId,viewer).first())throw new HttpError(400,'Hãy chọn ảnh đại diện thuộc tài khoản của bạn.');
  const now=Math.max(Date.now(),input.expected+1),name=(await db.prepare('SELECT display_name FROM accounts WHERE id=?').bind(viewer).first<{display_name:string}>())?.display_name||'Thành viên';
  const predicate=input.avatarId?'EXISTS(SELECT 1 FROM account_files f JOIN community_media m ON m.id=f.id WHERE f.id=? AND f.account_id=? AND m.post_id IS NULL)':'1=1',args=input.avatarId?[input.avatarId,viewer]:[];
  await db.prepare(`INSERT INTO community_profiles(account_id,display_name,friend_code,created_at,avatar_id,avatar_updated_at,updated_at) SELECT ?,?,?,?,?,?,? WHERE ${predicate} ON CONFLICT(account_id) DO UPDATE SET avatar_id=excluded.avatar_id,avatar_updated_at=excluded.avatar_updated_at,updated_at=excluded.updated_at WHERE community_profiles.updated_at=? AND ${predicate}`).bind(viewer,name,crypto.randomUUID().replaceAll('-','').slice(0,12).toUpperCase(),now,input.avatarId,now,now,...args,input.expected,...args).run();
  const profile=await db.prepare('SELECT '+SPACE_PROFILE_COLUMNS+' FROM community_profiles WHERE account_id=?').bind(viewer).first<any>();
  if(profile?.updated_at!==now)throw new HttpError(409,'Hồ sơ đã thay đổi. Hãy mở lại để cập nhật.');
  await cleanupMedia(env,[current?.avatar_id].filter((id):id is string=>!!id&&id!==input.avatarId));
  return json({profile:profileStyle(profile)});
 }
 if(path==='/profiles/me'&&request.method==='PUT'){
  const input=await bodyJson(request,5500),value=parsed(()=>validateProfileStyle(input));
  assertClean(value.name,value.bio,value.status,...value.interests);
  const current=await db.prepare('SELECT updated_at,avatar_id,cover_id,avatar_updated_at FROM community_profiles WHERE account_id=?').bind(viewer).first<any>();
  if((current?.updated_at||0)!==value.expected)throw new HttpError(409,'Hồ sơ đã thay đổi ở nơi khác. Đóng bảng và mở lại để cập nhật.');
  const assets=[...new Set([value.avatarId,value.coverId].filter(Boolean))] as string[];
  const predicate=`(SELECT COUNT(*) FROM community_media m JOIN account_files f ON f.id=m.id WHERE m.id IN (${assets.map(()=>'?').join(',')||'NULL'}) AND f.account_id=? AND m.post_id IS NULL)=?`,args=[...assets,viewer,assets.length];
  if(!await db.prepare('SELECT 1 WHERE '+predicate).bind(...args).first())throw new HttpError(400,'Hãy chọn ảnh bìa và ảnh đại diện thuộc tài khoản của bạn.');
  const now=Math.max(Date.now(),value.expected+1),code=crypto.randomUUID().replaceAll('-','').slice(0,12).toUpperCase();
  const avatarUpdated=(current?.avatar_id||null)!==value.avatarId||input.avatarChanged===true?now:current?.avatar_updated_at||0;
  await db.prepare(`INSERT INTO community_profiles(account_id,display_name,friend_code,created_at,bio,interests_json,status_text,mood,theme,profile_audience,avatar_id,cover_id,updated_at,avatar_updated_at) SELECT ?,?,?,?,?,?,?,?,?,?,?,?,?,? WHERE ${predicate} ON CONFLICT(account_id) DO UPDATE SET display_name=excluded.display_name,bio=excluded.bio,interests_json=excluded.interests_json,status_text=excluded.status_text,mood=excluded.mood,theme=excluded.theme,profile_audience=excluded.profile_audience,avatar_id=excluded.avatar_id,cover_id=excluded.cover_id,updated_at=excluded.updated_at,avatar_updated_at=excluded.avatar_updated_at WHERE community_profiles.updated_at=?`).bind(viewer,value.name,code,now,value.bio,JSON.stringify(value.interests),value.status,value.mood,value.theme,value.audience,value.avatarId,value.coverId,now,avatarUpdated,...args,value.expected).run();
  const profile=await db.prepare('SELECT '+SPACE_PROFILE_COLUMNS+' FROM community_profiles WHERE account_id=?').bind(viewer).first<any>();
  if(profile?.updated_at!==now)throw new HttpError(409,'Hồ sơ hoặc ảnh đã thay đổi. Hãy mở lại bảng để kiểm tra.');
  await cleanupMedia(env,[current?.avatar_id,current?.cover_id].filter((id):id is string=>!!id&&!assets.includes(id)));
  return json({profile:profileStyle(profile)});
 }
 const publicProfile=/^\/profiles\/([a-f0-9-]{36})$/.exec(path);
 if(publicProfile&&request.method==='GET'){
  const owner=publicProfile[1],as=url.searchParams.get('preview')==='public'?'':viewer;
  const profile=await db.prepare('SELECT '+SPACE_PROFILE_COLUMNS+' FROM community_profiles WHERE account_id=?').bind(owner).first<any>();
  if(!profile)throw new HttpError(404,'Trang cá nhân này chưa được thiết lập.');
  if(viewer&&await blockedBetween(db,viewer,owner))throw new HttpError(404,'Trang cá nhân này không còn hiển thị với bạn.');
  const details=await visibleProfileDetails(db,owner,as,profile.profile_audience),before=feedCursor(url.searchParams.get('before')),values:unknown[]=[owner,as,as,as,as,Date.now()];
  let filter=url.searchParams.get('media')==='photos'?' AND json_array_length(p.photos_json)>0':'';if(before){filter+=' AND (p.created_at<? OR (p.created_at=? AND p.id<?))';values.push(before.at,before.at,before.id);}
  const rows=await db.prepare(SPACE_POST_SELECT+' WHERE p.author_id=? AND '+COMMUNITY_POST_VISIBILITY+' AND p.created_at<=?'+filter+' ORDER BY p.created_at DESC,p.id DESC LIMIT 25').bind(...values).all<any>(),posts=rows.results.slice(0,24),last=posts.at(-1);
  const highlights=await db.prepare(SPACE_POST_SELECT+' WHERE p.author_id=? AND '+COMMUNITY_POST_VISIBILITY+' AND p.pinned=1 AND p.created_at<=? ORDER BY p.created_at DESC,p.id DESC LIMIT 6').bind(owner,as,as,as,as,Date.now()).all();
  const total=await db.prepare('SELECT COUNT(*) posts,COALESCE(SUM(json_array_length(p.photos_json)),0) photos FROM community_posts p WHERE p.author_id=? AND '+COMMUNITY_POST_VISIBILITY+' AND p.created_at<=?').bind(owner,as,as,as,as,Date.now()).first();
  return json({profile:details?profileStyle(profile):{account_id:owner,display_name:profile.display_name,theme:'sunny'},details,posts,highlights:highlights.results,stats:total,next:rows.results.length>24&&last?`${last.created_at}:${last.id}`:null});
 }
 if(path==='/media'&&request.method==='POST'){
  if(!env.BUCKET)throw new HttpError(503,'Kho ảnh chưa sẵn sàng. Hãy thử lại sau.');
  const count=await db.prepare('SELECT COUNT(*) n FROM account_files WHERE account_id=? AND created_at>?').bind(viewer,Date.now()-3600000).first<{n:number}>();
  if((count?.n||0)>=30)throw new HttpError(429,'Bạn đã tải nhiều ảnh trong giờ qua. Hãy thử lại sau.');
  const bytes=await boundedBody(request,1_100_000);let form:FormData;try{form=await new Response(bytes,{headers:{'Content-Type':request.headers.get('Content-Type')||''}}).formData();}catch{throw new HttpError(400,'Chưa đọc được ảnh. Hãy chọn lại.');}
  const file=form.get('photo');if(!(file instanceof File)||!['image/jpeg','image/png','image/webp'].includes(file.type)||file.size<12||file.size>1_000_000)throw new HttpError(400,'Chọn ảnh JPG, PNG hoặc WebP dưới 1 MB sau khi xử lý.');
  const data=await file.arrayBuffer(),sig=new Uint8Array(data),jpg=sig[0]===255&&sig[1]===216&&sig[2]===255,png=[137,80,78,71,13,10,26,10].every((v,i)=>sig[i]===v),webp=String.fromCharCode(...sig.slice(0,4))==='RIFF'&&String.fromCharCode(...sig.slice(8,12))==='WEBP';
  if(!(file.type==='image/jpeg'&&jpg||file.type==='image/png'&&png||file.type==='image/webp'&&webp))throw new HttpError(400,'Nội dung tệp không phải ảnh được hỗ trợ.');
  const id=crypto.randomUUID(),key=`community/${viewer}/${id}`;
  await ownedUpload(env,viewer,key,async()=>{await env.BUCKET!.put(key,data,{httpMetadata:{contentType:file.type}});await db.batch([db.prepare('INSERT INTO account_files(id,account_id,object_key,content_type,created_at) VALUES(?,?,?,?,?)').bind(id,viewer,key,file.type,Date.now()),db.prepare('INSERT INTO community_media(id) VALUES(?)').bind(id)]);});
  return json({id},201);
 }
 const media=/^\/media\/([a-f0-9-]{36})$/.exec(path);
 if(media&&(request.method==='GET'||request.method==='DELETE')){
  const file=await db.prepare('SELECT f.*,m.post_id FROM account_files f JOIN community_media m ON m.id=f.id WHERE f.id=?').bind(media[1]).first<any>();
  if(!file)throw new HttpError(404,'Ảnh không còn hiển thị.');
  if(request.method==='DELETE'){
   if(file.account_id!==viewer)throw new HttpError(404,'Ảnh không còn hiển thị.');
   if(file.post_id||await db.prepare('SELECT account_id FROM community_profiles WHERE avatar_id=? OR cover_id=?').bind(file.id,file.id).first())throw new HttpError(409,'Ảnh đang được dùng. Hãy gỡ ảnh trong nội dung trước.');
   await cleanupMedia(env,[file.id]);return json({ok:true});
  }
  let allowed=viewer===file.account_id;
  if(!allowed&&file.post_id)allowed=!!await db.prepare('SELECT p.id FROM community_posts p WHERE p.id=? AND '+COMMUNITY_POST_VISIBILITY).bind(file.post_id,viewer,viewer,viewer,viewer).first();
  if(!allowed){const profile=await db.prepare('SELECT account_id,profile_audience FROM community_profiles WHERE avatar_id=? OR cover_id=?').bind(file.id,file.id).first<any>();if(profile)allowed=await visibleProfileDetails(db,profile.account_id,viewer,profile.profile_audience);}
  if(!allowed)throw new HttpError(404,'Ảnh không còn hiển thị.');
  const object=await env.BUCKET?.get(file.object_key);if(!object)throw new HttpError(404,'Không tìm thấy ảnh.');
  return new Response(object.body,{headers:{'Content-Type':file.content_type,'Cache-Control':'no-store, private','Vary':'Cookie, Authorization','X-Content-Type-Options':'nosniff','Content-Security-Policy':"default-src 'none'"}});
 }
 return null;
}
