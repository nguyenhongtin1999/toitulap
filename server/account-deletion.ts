import {bodyJson,dbFor,HttpError,type AccountEnv} from './account-service.ts';
import {requestIdentity,sessionCookie,type FirebaseEnv} from './firebase-identity.ts';
const json=(value:unknown,status=200)=>Response.json(value,{status,headers:{'Cache-Control':'no-store, private','X-Content-Type-Options':'nosniff'}});
const hash=async(value:string)=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(value)))).map(b=>b.toString(16).padStart(2,'0')).join('');
const secret=()=>Array.from(crypto.getRandomValues(new Uint8Array(32))).map(b=>b.toString(16).padStart(2,'0')).join('');
const same=(a:string,b:string)=>{let mismatch=a.length^b.length;for(let i=0;i<Math.max(a.length,b.length);i++)mismatch|=(a.charCodeAt(i)||0)^(b.charCodeAt(i)||0);return mismatch===0;};
type Job={id:string;account_id:string;subject:string;secret_hash:string;created_at:number;lease_until:number;prepared:number};
type JobOwner={id:string;account_id:string};
export async function registrationGeneration(db:D1Database){
 return (await db.prepare('SELECT generation FROM account_deletion_generation WHERE id=1').first<{generation:number}>())?.generation??0;
}
function assertContinuationOwner(token:string,subject:string,env:FirebaseEnv){
 let claims:any;try{claims=JSON.parse(atob(token.split('.')[1].replace(/-/g,'+').replace(/_/g,'/')));}catch{throw new HttpError(401,'Hãy đăng nhập lại để tiếp tục xoá tài khoản.');}
 // This check only rejects a mismatched session. The capability was issued
 // after authentication, and Firebase still validates the token at deletion.
 if(!env.FIREBASE_API_KEY||!claims||claims.aud!==env.FIREBASE_PROJECT_ID||claims.iss!=='https://securetoken.google.com/'+env.FIREBASE_PROJECT_ID||'firebase:'+env.FIREBASE_PROJECT_ID+':'+claims.sub!==subject)throw new HttpError(401,'Phiên xác thực không thuộc tài khoản đang xoá.');
 if(typeof claims.exp!=='number'||claims.exp<=Date.now()/1000)throw new HttpError(401,'Phiên đăng nhập đã hết hạn. Hãy đăng nhập lại để tiếp tục xoá.');
 return env.FIREBASE_API_KEY;
}
async function identityDelete(token:string,apiKey:string){
 let response:Response;try{response=await fetch(`https://identitytoolkit.googleapis.com/v1/accounts:delete?key=${encodeURIComponent(apiKey)}`,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({idToken:token}),signal:AbortSignal.timeout(10000)});}catch{throw new HttpError(503,'Đã giữ tiến độ xoá. Chưa kết nối được dịch vụ đăng nhập; hãy tiếp tục sau.');}
 const result=await response.json().catch(()=>null) as any;
 if(!response.ok&&result?.error?.message!=='USER_NOT_FOUND')throw new HttpError(response.status>=500||response.status===429?503:401,'Dữ liệu ứng dụng đã được gỡ. Hãy đăng nhập lại rồi tiếp tục để xoá danh tính đăng nhập.');
}
export async function handleAccountDeletion(request:Request,env:AccountEnv):Promise<Response|null>{
 const path=new URL(request.url).pathname;if(path!=='/api/account/deletion'&&path!=='/api/account/deletion/continue')return null;
 const db=dbFor(env);
 if(path==='/api/account/deletion/continue'&&request.method==='POST'){
  const input=await bodyJson(request,18000);
  if(typeof input?.ticket!=='string'||typeof input?.secret!=='string'||typeof input?.idToken!=='string'||input.secret.length!==64)throw new HttpError(400,'Thiếu phiếu tiếp tục xoá.');
  const job=await db.prepare('SELECT * FROM account_deletions WHERE id=?').bind(input.ticket).first<Job>();
  if(!job||!same(job.secret_hash,await hash(input.secret)))throw new HttpError(403,'Phiếu xoá không hợp lệ. Hãy đăng nhập lại để lấy phiếu mới.');
  const apiKey=assertContinuationOwner(input.idToken,job.subject,env);
  const account=await db.prepare('SELECT id FROM accounts WHERE subject=?').bind(job.subject).first<{id:string}>();
  if(account&&account.id!==job.account_id)throw new HttpError(403,'Tài khoản đã thay đổi. Mở lại mục Xoá tài khoản để xác nhận và lấy phiếu mới.');
  // A compare-and-set lease prevents two tabs from racing the provider and object cleanup.
  const now=Date.now(),lease=now+60000;
  const acquired=await db.prepare('UPDATE account_deletions SET lease_until=? WHERE id=? AND lease_until<=? AND secret_hash=? RETURNING id').bind(lease,job.id,now,job.secret_hash).first();
  if(!acquired)throw new HttpError(409,'Một lượt xoá đang chạy. Đợi một chút rồi tiếp tục.');
  try{
   const active=await db.prepare("SELECT COUNT(*) count FROM account_uploads WHERE account_id=? AND state='active'").bind(job.account_id).first<{count:number}>();
   if(active?.count)return json({status:'pending',pendingUploads:active.count},202);
   const cleanups=await db.prepare("SELECT id,object_key FROM account_uploads WHERE account_id=? AND state='cleanup' LIMIT 40").bind(job.account_id).all<{id:string;object_key:string}>();
   if(cleanups.results.length&&!env.BUCKET)throw new HttpError(503,'Kho ảnh chưa sẵn sàng. Tiến độ xoá vẫn được giữ; hãy tiếp tục sau.');
   for(const file of cleanups.results){await env.BUCKET!.delete(file.object_key);await env.MEDIA_BACKUP?.delete(file.object_key);await db.prepare('DELETE FROM account_uploads WHERE id=?').bind(file.id).run();}
   const waiting=await db.prepare('SELECT COUNT(*) count FROM account_uploads WHERE account_id=?').bind(job.account_id).first<{count:number}>();
   if(waiting?.count)return json({status:'pending',remaining:waiting.count},202);
   if(!job.prepared)await db.batch([
    // All pre-existing PUTs have finished. Intent prevents any new permit.
    db.prepare('INSERT OR IGNORE INTO account_deletion_files(object_key,job_id) SELECT object_key,? FROM account_files WHERE account_id=?').bind(job.id,job.account_id),
    db.prepare("UPDATE community_posts SET group_id=NULL,audience='private' WHERE author_id<>? AND group_id IN (SELECT id FROM community_groups WHERE owner_id=?)").bind(job.account_id,job.account_id),
    db.prepare("DELETE FROM community_reports WHERE reporter_id=? OR post_id IN (SELECT id FROM community_posts WHERE author_id=?) OR (target_kind='profile' AND target_id=?) OR (target_kind='comment' AND target_id IN (SELECT id FROM community_comments WHERE author_id=?))").bind(job.account_id,job.account_id,job.account_id,job.account_id),
    db.prepare("DELETE FROM community_saves WHERE entry_id IN (SELECT 'post:'||id FROM community_posts WHERE author_id=?)").bind(job.account_id),
    db.prepare('DELETE FROM accounts WHERE id=?').bind(job.account_id),
    db.prepare('UPDATE account_deletions SET prepared=1 WHERE id=?').bind(job.id),
   ]);
   const files=await db.prepare('SELECT object_key FROM account_deletion_files WHERE job_id=? ORDER BY object_key LIMIT 40').bind(job.id).all<{object_key:string}>();
   if(files.results.length&&!env.BUCKET)throw new HttpError(503,'Kho ảnh chưa sẵn sàng. Tiến độ xoá vẫn được giữ; hãy tiếp tục sau.');
   for(const file of files.results){await env.BUCKET!.delete(file.object_key);await env.MEDIA_BACKUP?.delete(file.object_key);await db.prepare('DELETE FROM account_deletion_files WHERE job_id=? AND object_key=?').bind(job.id,file.object_key).run();}
   const remaining=await db.prepare('SELECT COUNT(*) count FROM account_deletion_files WHERE job_id=?').bind(job.id).first<{count:number}>();
   if(remaining?.count)return json({status:'pending',remaining:remaining.count},202);
   await identityDelete(input.idToken,apiKey);
   // Advance the fence in the same transaction that removes the last
   // deletion guard. An already-verified registration cannot slip through.
   await db.batch([
    db.prepare("INSERT INTO account_deletion_generation(id,generation) SELECT 1,1 WHERE EXISTS(SELECT 1 FROM account_deletions WHERE id=?) ON CONFLICT(id) DO UPDATE SET generation=generation+1").bind(job.id),
    db.prepare('DELETE FROM account_deletions WHERE id=?').bind(job.id),
   ]);
   const response=json({status:'deleted'});response.headers.set('Set-Cookie',sessionCookie(''));return response;
  }finally{await db.prepare('UPDATE account_deletions SET lease_until=0 WHERE id=? AND lease_until=?').bind(job.id,lease).run();}
 }
 const identity=await requestIdentity(request,env);if(!identity)throw new HttpError(401,'Đăng nhập để xác định đúng tài khoản của bạn.');
 const current=await db.prepare('SELECT * FROM account_deletions WHERE subject=?').bind(identity.id).first<Job>();
 const account=await db.prepare('SELECT id FROM accounts WHERE subject=?').bind(identity.id).first<{id:string}>();
 if(request.method==='GET')return json({pending:!!current,accountId:account?.id||current?.account_id||null});
 if(path!=='/api/account/deletion'||request.method!=='POST')throw new HttpError(405,'Phương thức không được hỗ trợ.');
 const input=await bodyJson(request,1000);
 if(input?.confirmation!=='XÓA TÀI KHOẢN')throw new HttpError(400,'Nhập đúng XÓA TÀI KHOẢN để xác nhận.');
 if(Date.now()/1000-identity.authTime>300)throw new HttpError(401,'Hãy đăng xuất và đăng nhập lại trong vòng 5 phút trước khi xác nhận xoá.');
 if(account&&request.headers.get('X-TTL-Account')!==account.id)throw new HttpError(401,'Phiên tài khoản đã thay đổi.');
 if(current&&current.lease_until>Date.now())throw new HttpError(409,'Một lượt xoá đang chạy. Đợi một chút rồi tiếp tục.');
 const key=secret(),keyHash=await hash(key);
 let job:JobOwner|null;
 if(current){
  // A legacy job may have captured an empty account before a concurrent
  // registration. Only a fresh confirmation for the actual owner can repair it.
  const owner=account?.id||current.account_id;
  job=await db.prepare('UPDATE account_deletions SET secret_hash=?,account_id=?,prepared=CASE WHEN account_id=? THEN prepared ELSE 0 END WHERE id=? AND lease_until<=? RETURNING id,account_id').bind(keyHash,owner,owner,current.id,Date.now()).first<JobOwner>();
  if(!job)throw new HttpError(409,'Một lượt xoá đang chạy. Đợi một chút rồi tiếp tục.');
 }else{
  // Read the owner again inside the write. If registration won after the
  // earlier read, it must be confirmed explicitly with its real account ID.
  job=await db.prepare("INSERT INTO account_deletions(id,account_id,subject,secret_hash,created_at,lease_until,prepared) SELECT ?,COALESCE(a.id,?),?,?,?,0,0 FROM (SELECT 1) LEFT JOIN accounts a ON a.subject=? WHERE a.id IS NULL OR a.id=? ON CONFLICT(subject) DO NOTHING RETURNING id,account_id").bind(crypto.randomUUID(),crypto.randomUUID(),identity.id,keyHash,Date.now(),identity.id,request.headers.get('X-TTL-Account')||'').first<JobOwner>();
  if(!job)throw new HttpError(409,'Tài khoản vừa thay đổi. Mở lại mục Xoá tài khoản và kiểm tra trước khi xác nhận.');
 }
 return json({status:'pending',ticket:job.id,secret:key,accountId:job.account_id},202);
}
