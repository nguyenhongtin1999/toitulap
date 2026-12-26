import {bodyJson,HttpError} from './account-service.ts';
import {COMMUNITY_POST_VISIBILITY} from '../lib/community-activity.mjs';

/** Phiên bản Điều khoản & Quy tắc cộng đồng hiện hành, ghi vào lời đồng ý của từng người. Đổi mỗi khi sửa nội dung điều khoản. */
export const COMMUNITY_TERMS_VERSION='2026-12-26';
/**
 * Bản cũ nhất còn hiệu lực với việc chia sẻ: ai đã đồng ý từ bản này trở đi thì không bị hỏi lại.
 * Chỉ nâng lên khi điều khoản về việc chia sẻ thay đổi đáng kể. Khi Góc cộng đồng đang khoá thì chưa nâng: cổng khoá không nhận lời đồng ý mới,
 * nên người từng chia sẻ sẽ không sửa được bài cũ của mình. Bản 26/12/2026 chỉ thêm mục về YouTube và Spotify.
 */
export const COMMUNITY_TERMS_SINCE='2026-12-14';
export const COMMUNITY_MIN_AGE=16;
export const REPORT_REASONS=['spam','abuse','unsafe','privacy','underage','other'] as const;

const json=(value:unknown,status=200)=>Response.json(value,{status,headers:{'Cache-Control':'no-store, private','Vary':'Cookie, Authorization','X-Content-Type-Options':'nosniff'}});
const validId=(v:unknown):v is string=>typeof v==='string'&&/^[a-f0-9-]{36}$/.test(v);

/**
 * SQL chặn hai chiều cho một cột tác giả: người xem không thấy người họ chặn, và cũng không thấy người đã chặn họ.
 * Cần bind người xem 2 lần, theo đúng thứ tự xuất hiện.
 */
export const notBlocked=(column:string)=>`NOT EXISTS(SELECT 1 FROM community_blocks cb WHERE (cb.blocker_id=? AND cb.blocked_id=${column}) OR (cb.blocker_id=${column} AND cb.blocked_id=?))`;

export async function blockedBetween(db:D1Database,a:string,b:string){
 if(!a||!b||a===b)return false;
 return !!await db.prepare('SELECT 1 FROM community_blocks WHERE (blocker_id=? AND blocked_id=?) OR (blocker_id=? AND blocked_id=?)').bind(a,b,b,a).first();
}

// Từ ngữ thô tục và xúc phạm phổ biến trong tiếng Việt. So khớp trên chữ thường có dấu, theo ranh giới từ,
// để không chặn nhầm chữ thường ngày (ví dụ “lon nước”, “lớn”).
const BLOCKED_WORDS=['địt','đụ','đéo','đếch','lồn','cặc','buồi','đĩ','điếm','đcm','đkm','đmm','dmm','đm','vcl','vkl','vãi lồn','clgt','cmm','óc chó','con đĩ','chó đẻ'];
const boundary='(^|[^\\p{L}\\p{N}])';
const PATTERNS=BLOCKED_WORDS.map(w=>new RegExp(boundary+w.replace(/[.*+?^${}()|[\]\\]/g,'\\$&').replace(/ /g,'[\\s._-]+')+'(?=$|[^\\p{L}\\p{N}])','iu'));
/** Trả về true nếu văn bản có từ ngữ bị cấm theo Quy tắc cộng đồng. */
export function objectionable(...texts:(string|null|undefined)[]){
 const value=texts.filter(Boolean).join(' \n ').normalize('NFC').toLowerCase();
 return !!value&&PATTERNS.some(p=>p.test(value));
}
export function assertClean(...texts:(string|null|undefined)[]){
 if(objectionable(...texts))throw new HttpError(422,'Nội dung có từ ngữ không phù hợp với Quy tắc cộng đồng. Hãy sửa lại trước khi chia sẻ.');
}

export async function termsAccepted(db:D1Database,viewer:string){
 if(!viewer)return false;
 const row=await db.prepare('SELECT version FROM community_terms WHERE account_id=?').bind(viewer).first<{version:string}>();
 return !!row&&row.version>=COMMUNITY_TERMS_SINCE;
}
export async function requireTerms(db:D1Database,viewer:string){
 if(!await termsAccepted(db,viewer))throw new HttpError(428,'Hãy đọc và đồng ý Điều khoản & Quy tắc cộng đồng trước khi chia sẻ với mọi người.');
}

async function reportLimit(db:D1Database,viewer:string){
 const count=await db.prepare('SELECT COUNT(*) n FROM community_reports WHERE reporter_id=? AND created_at>?').bind(viewer,Date.now()-3600000).first<{n:number}>();
 if((count?.n||0)>=20)throw new HttpError(429,'Bạn đã gửi nhiều báo cáo. Hãy quay lại sau một chút.');
}
function reportBody(payload:any){
 if(!payload||!REPORT_REASONS.includes(payload.reason)||typeof payload.detail!=='string'||payload.detail.length>400)throw new HttpError(400,'Hãy chọn lý do và viết tối đa 400 ký tự.');
 return {reason:payload.reason as string,detail:payload.detail.trim() as string};
}
export async function insertReport(db:D1Database,input:{kind:'post'|'comment'|'profile';targetId:string;postId:string|null;reporter:string;reason:string;detail:string;snapshot:string;authorName:string}){
 await reportLimit(db,input.reporter);
 await db.prepare(`INSERT INTO community_reports(id,post_id,reporter_id,reason,detail,body_snapshot,author_name,status,created_at,target_kind,target_id) VALUES(?,?,?,?,?,?,?,'pending',?,?,?) ON CONFLICT DO NOTHING`).bind(crypto.randomUUID(),input.postId,input.reporter,input.reason,input.detail,input.snapshot.slice(0,1400),input.authorName,Date.now(),input.kind,input.targetId).run();
}

/** /terms, /blocks, /profiles/:id/report và /comments/:id/report. Trả null nếu không thuộc nhóm này. */
export async function handleCommunitySafety(request:Request,db:D1Database,viewer:string,path:string):Promise<Response|null>{
 if(path==='/terms'){
  if(request.method==='GET')return json({accepted:await termsAccepted(db,viewer),version:COMMUNITY_TERMS_VERSION});
  if(request.method==='POST'){
   if(!viewer)throw new HttpError(401,'Đăng nhập để đồng ý điều khoản.');
   const payload=await bodyJson(request,500);
   if(payload?.version!==COMMUNITY_TERMS_VERSION||payload?.accept!==true)throw new HttpError(400,'Điều khoản đã được cập nhật. Hãy đọc lại bản mới.');
   if(payload?.ageConfirmed!==true)throw new HttpError(400,`Phần cộng đồng dành cho người từ ${COMMUNITY_MIN_AGE} tuổi trở lên.`);
   await db.prepare('INSERT INTO community_terms(account_id,version,accepted_at) VALUES(?,?,?) ON CONFLICT(account_id) DO UPDATE SET version=excluded.version,accepted_at=excluded.accepted_at').bind(viewer,COMMUNITY_TERMS_VERSION,Date.now()).run();
   return json({accepted:true,version:COMMUNITY_TERMS_VERSION});
  }
 }
 if(path==='/blocks'&&request.method==='GET'){
  if(!viewer)throw new HttpError(401,'Đăng nhập để xem danh sách chặn.');
  const rows=await db.prepare('SELECT b.blocked_id account_id,b.created_at,COALESCE(p.display_name,\'Thành viên\') display_name FROM community_blocks b LEFT JOIN community_profiles p ON p.account_id=b.blocked_id WHERE b.blocker_id=? ORDER BY b.created_at DESC LIMIT 500').bind(viewer).all();
  return json({blocks:rows.results});
 }
 if(path==='/blocks'&&request.method==='POST'){
  const payload=await bodyJson(request,500),other=payload?.accountId;
  if(!validId(other)||other===viewer)throw new HttpError(400,'Không thể chặn tài khoản này.');
  if(!await db.prepare('SELECT 1 FROM accounts WHERE id=?').bind(other).first())throw new HttpError(404,'Tài khoản không còn tồn tại.');
  const count=await db.prepare('SELECT COUNT(*) n FROM community_blocks WHERE blocker_id=?').bind(viewer).first<{n:number}>();
  if((count?.n||0)>=500)throw new HttpError(429,'Danh sách chặn đã đầy 500 người.');
  await db.batch([
   db.prepare('INSERT INTO community_blocks(blocker_id,blocked_id,created_at) VALUES(?,?,?) ON CONFLICT DO NOTHING').bind(viewer,other,Date.now()),
   db.prepare('DELETE FROM community_friends WHERE (low_id=? AND high_id=?) OR (low_id=? AND high_id=?)').bind(viewer,other,other,viewer),
  ]);
  return json({ok:true},201);
 }
 const unblock=/^\/blocks\/([a-f0-9-]{36})$/.exec(path);
 if(unblock&&request.method==='DELETE'){
  await db.prepare('DELETE FROM community_blocks WHERE blocker_id=? AND blocked_id=?').bind(viewer,unblock[1]).run();
  return json({ok:true});
 }
 const profileReport=/^\/profiles\/([a-f0-9-]{36})\/report$/.exec(path);
 if(profileReport&&request.method==='POST'){
  const owner=profileReport[1],body=reportBody(await bodyJson(request,2500));
  if(owner===viewer)throw new HttpError(400,'Bạn có thể tự sửa trang của mình.');
  const profile=await db.prepare('SELECT display_name,bio,status_text FROM community_profiles WHERE account_id=?').bind(owner).first<{display_name:string;bio:string|null;status_text:string|null}>();
  if(!profile)throw new HttpError(404,'Trang cá nhân này không còn hiển thị.');
  await insertReport(db,{kind:'profile',targetId:owner,postId:null,reporter:viewer,...body,snapshot:[profile.display_name,profile.bio,profile.status_text].filter(Boolean).join('\n'),authorName:profile.display_name});
  return json({ok:true},201);
 }
 const commentReport=/^\/comments\/([a-f0-9-]{36})\/report$/.exec(path);
 if(commentReport&&request.method==='POST'){
  const id=commentReport[1],body=reportBody(await bodyJson(request,2500));
  const comment=await db.prepare('SELECT c.id,c.body,c.author_id,c.post_id,COALESCE(p.display_name,\'Thành viên\') author_name FROM community_comments c LEFT JOIN community_profiles p ON p.account_id=c.author_id WHERE c.id=?').bind(id).first<{id:string;body:string;author_id:string;post_id:string;author_name:string}>();
  if(!comment||!await db.prepare('SELECT 1 FROM community_posts p WHERE p.id=? AND '+COMMUNITY_POST_VISIBILITY).bind(comment.post_id,viewer,viewer,viewer,viewer).first())throw new HttpError(404,'Bình luận không còn hiển thị.');
  if(comment.author_id===viewer)throw new HttpError(400,'Bạn có thể tự xoá bình luận của mình.');
  await insertReport(db,{kind:'comment',targetId:id,postId:null,reporter:viewer,...body,snapshot:comment.body,authorName:comment.author_name});
  return json({ok:true},201);
 }
 return null;
}
