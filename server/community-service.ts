import {accountFor,bodyJson,checkMutation,dbFor,HttpError,type AccountEnv} from './account-service.ts';
import {IdentityError,requestToken} from './firebase-identity.ts';
import {communityPost,DISCOVERY_ENTRY_IDS,feedCursor,friendPair} from '../lib/explore-feed.mjs';
import {COMMUNITY_POST_VISIBILITY,COMMUNITY_FRIEND_FILTER} from '../lib/community-activity.mjs';
import {handleCommunityActivity,requireGroupMember} from './community-activity.ts';
import {createSpacePost,updateSpacePost,deleteSpacePost,handleCommunitySpace,SPACE_PROFILE_COLUMNS,SPACE_POST_SELECT} from './community-space.ts';
import {assertClean,blockedBetween,handleCommunitySafety,insertReport,notBlocked,requireTerms,REPORT_REASONS} from './community-safety.ts';
import {handleCommunityLock} from './community-lock.ts';
import {COMMUNITY_OPEN} from '../lib/launch-locks.ts';

const json=(value:unknown,status=200)=>Response.json(value,{status,headers:{'Cache-Control':'no-store, private','Vary':'Cookie, Authorization','X-Content-Type-Options':'nosniff'}});
type Profile={account_id:string;display_name:string;friend_code:string};
type Post={id:string;author_id:string;audience:string;topic:string;body:string;created_at:number;group_id:string|null};
const validId=(v:unknown):v is string=>typeof v==='string'&&/^[a-f0-9-]{36}$/.test(v);
async function visiblePost(db:D1Database,id:string,viewer:string) {
 const post=await db.prepare('SELECT p.* FROM community_posts p WHERE p.id=? AND '+COMMUNITY_POST_VISIBILITY).bind(id,viewer,viewer,viewer,viewer).first<Post>();
 if(!post||await blockedBetween(db,viewer,post.author_id))throw new HttpError(404,'Bài viết không còn hiển thị với bạn.');return post;
}
async function rate(db:D1Database,table:'community_posts'|'community_comments',author:string,limit:number) {
 const count=await db.prepare(`SELECT COUNT(*) n FROM ${table} WHERE author_id=? AND created_at>?`).bind(author,Date.now()-3600000).first<{n:number}>();
 if((count?.n||0)>=limit)throw new HttpError(429,'Bạn đã chia sẻ nhiều trong giờ qua. Hãy quay lại sau một chút.');
}
/** open: mặc định theo khoá ra mắt; các bài kiểm thử truyền true để kiểm phần cộng đồng khi mở. */
export async function handleCommunityRequest(request:Request,env:AccountEnv,open=COMMUNITY_OPEN):Promise<Response> {
 try {
  const url=new URL(request.url),path=url.pathname.slice('/api/community'.length),db=dbFor(env);
  const mutation=!['GET','HEAD'].includes(request.method);if(mutation)checkMutation(request);
  const session=requestToken(request)?await accountFor(request,env):null,viewer=session?.account||null;
  if(mutation&&!viewer)throw new HttpError(401,'Đăng nhập để chia sẻ và kết nối với mọi người.');
  const viewerId=viewer?.id||'';
  if(!open){const closed=await handleCommunityLock(request,db,viewerId,path);if(closed)return closed;}
  const safety=await handleCommunitySafety(request,db,viewerId,path);if(safety)return safety;
  const space=await handleCommunitySpace(request,env,db,viewerId,path);if(space)return space;
  const activity=await handleCommunityActivity(request,db,viewerId,path);if(activity)return activity;
  if(path==='/feed'&&request.method==='GET') {
   const scope=url.searchParams.get('scope')||'all',before=feedCursor(url.searchParams.get('before'));
   if(!['all','community','friends','saved','group','mine'].includes(scope))throw new HttpError(400,'Bảng tin không hợp lệ.');
   if(['friends','saved','group','mine'].includes(scope)&&!viewer)throw new HttpError(401,'Đăng nhập để xem nội dung của bạn.');
   const visibility=COMMUNITY_POST_VISIBILITY,checkedAt=Date.now();
   const values:unknown[]=[viewerId,viewerId,viewerId,viewerId,viewerId,viewerId];
   let filter=scope==='community'?" AND p.audience='community'":scope==='friends'?' AND '+COMMUNITY_FRIEND_FILTER:scope==='saved'?" AND EXISTS(SELECT 1 FROM community_saves s WHERE s.account_id=? AND s.entry_id='post:'||p.id)":'';
   if(scope==='friends')values.push(viewerId,viewerId,viewerId);if(scope==='saved')values.push(viewerId);
   if(scope==='all')filter+=" AND p.audience<>'private'";
   if(scope==='mine'){filter+=' AND p.author_id=?';values.push(viewerId);const media=url.searchParams.get('media');if(media==='photos')filter+=" AND json_array_length(p.photos_json)>0";if(url.searchParams.get('private')==='1')filter+=" AND p.audience='private'";}
   if(scope==='group'){const group=url.searchParams.get('group')||'';await requireGroupMember(db,group,viewerId);filter+=" AND p.audience='group' AND p.group_id=?";values.push(group);}
   if(viewerId&&scope!=='mine'){filter+=' AND '+notBlocked('p.author_id');values.push(viewerId,viewerId);}
   filter+=' AND p.created_at<=?';values.push(checkedAt);
   if(before){filter+=' AND (p.created_at<? OR (p.created_at=? AND p.id<?))';values.push(before.at,before.at,before.id);}
   const rows=await db.prepare(`SELECT p.*,a.display_name author_name,a.updated_at author_avatar_version,g.name group_name,(SELECT COUNT(*) FROM community_reactions r WHERE r.post_id=p.id) likes,(SELECT COUNT(*) FROM community_comments c WHERE c.post_id=p.id) comments,EXISTS(SELECT 1 FROM community_reactions r WHERE r.post_id=p.id AND r.account_id=?) liked,EXISTS(SELECT 1 FROM community_saves s WHERE s.entry_id='post:'||p.id AND s.account_id=?) saved FROM community_posts p JOIN community_profiles a ON a.account_id=p.author_id LEFT JOIN community_groups g ON g.id=p.group_id WHERE ${visibility}${filter} ORDER BY p.created_at DESC,p.id DESC LIMIT 25`).bind(...values).all();
   const posts=rows.results.slice(0,24),last=posts.at(-1) as Post|undefined;
   const profile=viewer?await db.prepare('SELECT '+SPACE_PROFILE_COLUMNS+' FROM community_profiles WHERE account_id=?').bind(viewerId).first<Profile>():null;
   const saves=viewer&&scope!=='mine'?await db.prepare('SELECT entry_id FROM community_saves WHERE account_id=? ORDER BY created_at DESC LIMIT 500').bind(viewerId).all<{entry_id:string}>():{results:[]};
   let stats,spaceStats,highlights;
   if(scope==='mine'){
    const [own,friends,groups]=await Promise.all([
     db.prepare('SELECT COUNT(*) total FROM community_posts p WHERE p.author_id=? AND '+visibility+' AND p.created_at<=?').bind(viewerId,viewerId,viewerId,viewerId,viewerId,checkedAt).first<{total:number}>(),
     db.prepare("SELECT COUNT(*) total FROM community_friends WHERE status='accepted' AND (low_id=? OR high_id=?)").bind(viewerId,viewerId).first<{total:number}>(),
     db.prepare('SELECT COUNT(*) total FROM community_group_members WHERE account_id=?').bind(viewerId).first<{total:number}>(),
    ]);
    stats={posts:own?.total||0,friends:friends?.total||0,groups:groups?.total||0};
    spaceStats=await db.prepare("SELECT COALESCE(SUM(p.kind='memory'),0) memories,COALESCE(SUM(json_array_length(p.photos_json)),0) photos,COALESCE(SUM(p.audience='private'),0) private FROM community_posts p WHERE p.author_id=? AND "+visibility+' AND p.created_at<=?').bind(viewerId,viewerId,viewerId,viewerId,viewerId,checkedAt).first();
    highlights=(await db.prepare(SPACE_POST_SELECT+' WHERE p.author_id=? AND '+visibility+' AND p.pinned=1 AND p.created_at<=? ORDER BY p.created_at DESC,p.id DESC LIMIT 6').bind(viewerId,viewerId,viewerId,viewerId,viewerId,checkedAt).all()).results;
   }
   return json({posts,profile,saved:saves.results.map(s=>s.entry_id),checkedAt,...(stats?{stats,spaceStats,highlights}:{}),next:rows.results.length>24&&last?`${last.created_at}:${last.id}`:null});
  }
  if(path==='/profile'&&request.method==='POST') {
   const payload=await bodyJson(request,1000),name=payload?.name;
   if(typeof name!=='string'||name.trim().length<2||name.trim().length>60)throw new HttpError(400,'Tên cộng đồng cần từ 2 đến 60 ký tự.');
   assertClean(name);
   const code=crypto.randomUUID().replaceAll('-','').slice(0,12).toUpperCase();
   await db.prepare('INSERT INTO community_profiles(account_id,display_name,friend_code,created_at) VALUES(?,?,?,?) ON CONFLICT(account_id) DO UPDATE SET display_name=excluded.display_name,updated_at=MAX(community_profiles.updated_at+1,excluded.created_at)').bind(viewerId,name.trim(),code,Date.now()).run();
   return json({profile:await db.prepare('SELECT '+SPACE_PROFILE_COLUMNS+' FROM community_profiles WHERE account_id=?').bind(viewerId).first()});
  }
  if(path==='/friends'&&request.method==='GET') {
   if(!viewer)throw new HttpError(401,'Đăng nhập để kết nối bạn bè.');
   const friends=await db.prepare(`SELECT f.id,f.status,f.requester_id,a.account_id,a.display_name,a.friend_code,a.updated_at avatar_version FROM community_friends f JOIN community_profiles a ON a.account_id=CASE WHEN f.low_id=? THEN f.high_id ELSE f.low_id END WHERE f.low_id=? OR f.high_id=? ORDER BY f.created_at DESC LIMIT 150`).bind(viewerId,viewerId,viewerId).all();return json({friends:friends.results});
  }
  if(path==='/friends'&&request.method==='POST') {
   const payload=await bodyJson(request,1500);
   if(!await db.prepare('SELECT account_id FROM community_profiles WHERE account_id=?').bind(viewerId).first())throw new HttpError(409,'Hãy tạo tên cộng đồng trước khi kết nối.');
   if(payload.action==='request') {
    if(typeof payload.code!=='string'||! /^[A-F0-9]{12}$/.test(payload.code.trim().toUpperCase()))throw new HttpError(400,'Mã kết nối gồm 12 ký tự.');
    const other=await db.prepare('SELECT account_id FROM community_profiles WHERE friend_code=?').bind(payload.code.trim().toUpperCase()).first<{account_id:string}>();
    if(!other||await blockedBetween(db,viewerId,other.account_id))throw new HttpError(404,'Chưa tìm thấy mã này. Hãy kiểm tra lại với bạn của bạn.');
    const [low,high]=friendPair(viewerId,other.account_id);
    const count=await db.prepare('SELECT COUNT(*) n FROM community_friends WHERE low_id=? OR high_id=?').bind(viewerId,viewerId).first<{n:number}>();if((count?.n||0)>=150)throw new HttpError(429,'Danh sách kết nối đã đầy.');
    await db.prepare(`INSERT INTO community_friends(id,low_id,high_id,requester_id,status,created_at) VALUES(?,?,?,?,'pending',?) ON CONFLICT(low_id,high_id) DO NOTHING`).bind(crypto.randomUUID(),low,high,viewerId,Date.now()).run();return json({ok:true});
   }
   if(!validId(payload.id)||!['accept','remove'].includes(payload.action))throw new HttpError(400,'Kết nối không hợp lệ.');
   if(payload.action==='accept')await db.prepare(`UPDATE community_friends SET status='accepted' WHERE id=? AND status='pending' AND requester_id<>? AND (low_id=? OR high_id=?)`).bind(payload.id,viewerId,viewerId,viewerId).run();
   else await db.prepare('DELETE FROM community_friends WHERE id=? AND (low_id=? OR high_id=?)').bind(payload.id,viewerId,viewerId).run();
   return json({ok:true});
  }
  if(path==='/posts'&&request.method==='POST') {
   const input=await bodyJson(request,6500),payload=communityPost(input);
   if(!await db.prepare('SELECT account_id FROM community_profiles WHERE account_id=?').bind(viewerId).first())throw new HttpError(409,'Hãy tạo tên cộng đồng trước khi đăng bài.');
   if(payload.audience!=='private'){await requireTerms(db,viewerId);assertClean(payload.body);}
   if(payload.audience==='group')await requireGroupMember(db,payload.groupId,viewerId);
   await rate(db,'community_posts',viewerId,12);const id=await createSpacePost(db,viewerId,input);return json({id},201);
  }
  if(path==='/reports') {
   if(session?.role!=='admin')throw new HttpError(403,'Chỉ quản trị viên được xem và xử lý báo cáo.');
   if(request.method==='GET') {
    const reports=await db.prepare(`SELECT r.*,a.display_name reporter_name FROM community_reports r JOIN accounts a ON a.id=r.reporter_id WHERE r.status='pending' ORDER BY r.created_at DESC LIMIT 100`).all();
    return json({reports:reports.results});
   }
   if(request.method==='PUT') {
    const payload=await bodyJson(request,1000);if(!validId(payload.id)||!['dismiss','remove'].includes(payload.action))throw new HttpError(400,'Thao tác xử lý không hợp lệ.');
    const report=await db.prepare(`SELECT id,post_id,target_kind,target_id FROM community_reports WHERE id=? AND status='pending'`).bind(payload.id).first<{id:string;post_id:string|null;target_kind:string;target_id:string|null}>();
    if(!report)throw new HttpError(404,'Báo cáo đã được xử lý.');
    if(payload.action==='remove'&&report.target_kind==='comment'&&report.target_id){
     await db.batch([db.prepare(`UPDATE community_reports SET status='removed' WHERE target_kind='comment' AND target_id=? AND status='pending'`).bind(report.target_id),db.prepare('DELETE FROM community_comments WHERE id=?').bind(report.target_id)]);
    }
    else if(payload.action==='remove'&&report.target_kind==='profile'&&report.target_id){
     await db.batch([db.prepare(`UPDATE community_reports SET status='removed' WHERE target_kind='profile' AND target_id=? AND status='pending'`).bind(report.target_id),db.prepare("UPDATE community_profiles SET bio='',status_text='' WHERE account_id=?").bind(report.target_id)]);
    }
    else if(payload.action==='remove'&&report.post_id){
     await db.prepare(`UPDATE community_reports SET status='removed' WHERE post_id=? AND status='pending'`).bind(report.post_id).run();
     await deleteSpacePost(db,env,report.post_id);
    }
    else await db.prepare('UPDATE community_reports SET status=? WHERE id=?').bind(payload.action==='remove'?'removed':'dismissed',report.id).run();
    return json({ok:true});
   }
  }
  const postPath=/^\/posts\/([a-f0-9-]{36})(?:\/(comments|reaction|report))?$/.exec(path);
  if(postPath) {
   const [,id,action]=postPath,post=await visiblePost(db,id,viewerId);
   if(!action&&request.method==='GET'){
    const enriched=await db.prepare('SELECT p.*,a.display_name author_name,a.updated_at author_avatar_version,g.name group_name,(SELECT COUNT(*) FROM community_reactions r WHERE r.post_id=p.id) likes,(SELECT COUNT(*) FROM community_comments c WHERE c.post_id=p.id) comments,EXISTS(SELECT 1 FROM community_reactions r WHERE r.post_id=p.id AND r.account_id=?) liked,EXISTS(SELECT 1 FROM community_saves s WHERE s.entry_id=\'post:\'||p.id AND s.account_id=?) saved FROM community_posts p JOIN community_profiles a ON a.account_id=p.author_id LEFT JOIN community_groups g ON g.id=p.group_id WHERE p.id=?').bind(viewerId,viewerId,id).first();
    return json({post:enriched});
   }
   if(!action&&request.method==='PATCH') {
    if(post.author_id!==viewerId)throw new HttpError(403,'Bạn chỉ có thể sửa bài của mình.');
    const input=await bodyJson(request,6500),payload=communityPost(input);
    if(payload.audience!=='private'){await requireTerms(db,viewerId);assertClean(payload.body);}
    if(payload.audience==='group')await requireGroupMember(db,payload.groupId,viewerId);
    await updateSpacePost(db,env,viewerId,post,input);return json({ok:true});
   }
   if(action==='report'&&request.method==='POST') {
    const payload=await bodyJson(request,2500);
    if(!payload||!(REPORT_REASONS as readonly string[]).includes(payload.reason)||typeof payload.detail!=='string'||payload.detail.length>400)throw new HttpError(400,'Hãy chọn lý do và viết tối đa 400 ký tự.');
    if(post.author_id===viewerId)throw new HttpError(400,'Bạn có thể sửa hoặc xóa bài của mình.');
    const author=await db.prepare('SELECT display_name FROM community_profiles WHERE account_id=?').bind(post.author_id).first<{display_name:string}>();
    await insertReport(db,{kind:'post',targetId:id,postId:id,reporter:viewerId,reason:payload.reason,detail:payload.detail.trim(),snapshot:post.body,authorName:author?.display_name||'Thành viên'});
    return json({ok:true},201);
   }
   if(!action&&request.method==='DELETE') {
    if(post.author_id!==viewerId)throw new HttpError(403,'Bạn chỉ có thể xóa bài của mình.');
    await deleteSpacePost(db,env,id);return json({ok:true});
   }
   if(action==='reaction'&&request.method==='PUT') {
    const payload=await bodyJson(request,1000);if(typeof payload.liked!=='boolean')throw new HttpError(400,'Cảm xúc không hợp lệ.');
    if(payload.liked)await db.prepare('INSERT INTO community_reactions(id,post_id,account_id) VALUES(?,?,?) ON CONFLICT(post_id,account_id) DO NOTHING').bind(crypto.randomUUID(),id,viewerId).run();
    else await db.prepare('DELETE FROM community_reactions WHERE post_id=? AND account_id=?').bind(id,viewerId).run();return json({ok:true});
   }
   if(action==='comments'&&request.method==='GET') {
    const comments=await db.prepare('SELECT c.*,p.display_name author_name,p.updated_at author_avatar_version FROM community_comments c JOIN community_profiles p ON p.account_id=c.author_id WHERE c.post_id=? AND '+notBlocked('c.author_id')+' ORDER BY c.created_at DESC,c.id DESC LIMIT 80').bind(id,viewerId,viewerId).all();return json({comments:comments.results.reverse()});
   }
   if(action==='comments'&&request.method==='POST') {
    const payload=await bodyJson(request,2200);if(typeof payload.body!=='string'||!payload.body.trim()||payload.body.trim().length>400)throw new HttpError(400,'Bình luận cần từ 1 đến 400 ký tự.');
    if(!await db.prepare('SELECT account_id FROM community_profiles WHERE account_id=?').bind(viewerId).first())throw new HttpError(409,'Hãy tạo tên cộng đồng để bình luận.');
    await requireTerms(db,viewerId);assertClean(payload.body);
    await rate(db,'community_comments',viewerId,40);await db.prepare('INSERT INTO community_comments(id,post_id,author_id,body,created_at) VALUES(?,?,?,?,?)').bind(crypto.randomUUID(),id,viewerId,payload.body.trim(),Date.now()).run();return json({ok:true},201);
   }
  }
  if(path==='/saves'&&request.method==='PUT') {
   const payload=await bodyJson(request,1000);if(typeof payload.saved!=='boolean'||typeof payload.id!=='string')throw new HttpError(400,'Nội dung lưu không hợp lệ.');
   if(!DISCOVERY_ENTRY_IDS.includes(payload.id)){if(!payload.id.startsWith('post:')||!validId(payload.id.slice(5)))throw new HttpError(400,'Nội dung lưu không hợp lệ.');await visiblePost(db,payload.id.slice(5),viewerId);}
   if(payload.saved){const count=await db.prepare('SELECT COUNT(*) n FROM community_saves WHERE account_id=?').bind(viewerId).first<{n:number}>();if((count?.n||0)>=500)throw new HttpError(429,'Bạn đã lưu 500 nội dung. Hãy bỏ lưu vài mục trước.');await db.prepare('INSERT INTO community_saves(id,account_id,entry_id,created_at) VALUES(?,?,?,?) ON CONFLICT(account_id,entry_id) DO NOTHING').bind(crypto.randomUUID(),viewerId,payload.id,Date.now()).run();}
   else await db.prepare('DELETE FROM community_saves WHERE account_id=? AND entry_id=?').bind(viewerId,payload.id).run();return json({ok:true});
  }
  return json({error:'Không tìm thấy nội dung.'},404);
 } catch(error) {
  if(error instanceof HttpError||error instanceof IdentityError)return json({error:error.message},error.status);
  if(error instanceof Error&&['Hãy chọn','Bài viết cần','Mốc bảng tin','Hãy chọn mã'].some(s=>error.message.startsWith(s)))return json({error:error.message},400);
  console.error('Community request failed',error instanceof Error?error.message:'unknown');return json({error:'Chưa kết nối được bảng tin. Nội dung bạn đang viết vẫn được giữ; hãy thử lại.'},503);
 }
}
