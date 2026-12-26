import {handleAccountDeletion,registrationGeneration} from './account-deletion.ts';
import {nativeBearerRequest} from './native-cors.ts';
import {ownedUpload} from './account-uploads.ts';
import { ACCOUNT_KEYS, normalizeRecords, isObject } from '../lib/account-data.mjs';
import { assertLifeConsent, LIFE_CONSENT_KEY } from '../lib/life-records.mjs';
import { HOME_WALLPAPER_KEY, DEFAULT_HOME_WALLPAPER } from '../lib/home-wallpapers.mjs';
import {membershipFromGrants} from '../lib/membership.mjs';
import {petThemesAuthorized} from '../lib/pet-identity.mjs';
import {accountAvatar} from './profile-identity.ts';
import { requestIdentity, requestToken, publicAuthConfig, verifyFirebaseToken, sessionCookie, isAdminIdentity, IdentityError, type FirebaseEnv } from './firebase-identity.ts';
import { listSessions, revokeOtherSessions, revokeSession, SessionRevokedError, touchSession } from './account-sessions.ts';

type Bucket = {
  put(key:string, value:ArrayBuffer, options?:{httpMetadata:{contentType:string}}):Promise<unknown>;
  get(key:string):Promise<{body:ReadableStream;httpMetadata?:{contentType?:string}}|null>;
  delete(key:string):Promise<void>;
};
export type AccountEnv = FirebaseEnv & {DB?:D1Database;BUCKET?:Bucket;MEDIA_BACKUP?:{delete(key:string):Promise<unknown>};CHECKLIST_AI_ENTITLEMENTS?:string};
type Account = {id:string;subject:string;email:string;phone:string;auth_provider:string;display_name:string;created_at:number};
type Stored = {data_json:string;revision:number;updated_at:number};
type Role = 'admin' | 'member';
export class HttpError extends Error { status:number; constructor(status:number,message:string){super(message);this.status=status;} }
const json = (value:unknown,status=200) => Response.json(value,{status,headers:{'Cache-Control':'no-store, private','Vary':'Cookie, Authorization','X-Content-Type-Options':'nosniff'}});
export function dbFor(env:AccountEnv) { if(!env.DB) throw new HttpError(503,'Dịch vụ tài khoản đang được chuẩn bị. Vui lòng thử lại sau.'); return env.DB; }
export function checkMutation(request:Request) {
  if(request.headers.get('X-TTL-Request')!=='1') throw new HttpError(403,'Yêu cầu không hợp lệ. Hãy mở lại ứng dụng.');
  // App native gọi chéo nguồn nhưng chỉ bằng token trong header, nên không thể bị trang web khác giả mạo bằng cookie.
  if(nativeBearerRequest(request)) return;
  const origin=request.headers.get('Origin');
  if((origin && origin!==new URL(request.url).origin)||request.headers.get('Sec-Fetch-Site')==='cross-site') throw new HttpError(403,'Nguồn yêu cầu không hợp lệ.');
}
export async function boundedBody(request:Request,limit:number) {
  if(Number(request.headers.get('Content-Length')||0)>limit) throw new HttpError(413,'Dữ liệu quá lớn.');
  const reader=request.body?.getReader();if(!reader)return new Uint8Array();
  const chunks:Uint8Array[]=[];let size=0;
  try {while(true){const {done,value}=await reader.read();if(done)break;size+=value.byteLength;if(size>limit){await reader.cancel();throw new HttpError(413,'Dữ liệu quá lớn.');}chunks.push(value);}}finally{reader.releaseLock();}
  const bytes=new Uint8Array(size);let offset=0;for(const chunk of chunks){bytes.set(chunk,offset);offset+=chunk.length;}return bytes;
}
export async function bodyJson(request:Request,limit=1_500_000) {
  if(!request.headers.get('Content-Type')?.startsWith('application/json')) throw new HttpError(415,'Định dạng yêu cầu không hợp lệ.');
  const bytes=await boundedBody(request,limit);
  try {return JSON.parse(new TextDecoder().decode(bytes));} catch {throw new HttpError(400,'Dữ liệu không đúng định dạng.');}
}
function cleanRecords(input:unknown,role:Role='member') {try{return normalizeRecords(input,false,role==='admin');}catch(e){throw new HttpError(400,e instanceof Error?e.message:'Dữ liệu không hợp lệ.');}}
export async function accountFor(request:Request,env:AccountEnv) {
  const identity=await requestIdentity(request,env);
  if(!identity) throw new HttpError(401,'Hãy đăng nhập để tiếp tục.');
  if(!identity.verified) throw new HttpError(403,'Hãy xác minh email trước khi tiếp tục.');
  const account=await dbFor(env).prepare('SELECT * FROM accounts WHERE subject = ?').bind(identity.id).first<Account>();
  if(!account) throw new HttpError(403,'Hãy hoàn tất đăng ký tài khoản trước.');
  if(await dbFor(env).prepare('SELECT id FROM account_deletions WHERE subject=?').bind(account.subject).first())throw new HttpError(409,'Tài khoản đang được xoá. Mở mục Xoá tài khoản để tiếp tục.');
  if(!['GET','HEAD'].includes(request.method)&&request.headers.get('X-TTL-Account')!==account.id) throw new HttpError(401,'Phiên tài khoản đã thay đổi. Hãy tải lại trang trước khi tiếp tục.');
  // Thiết bị đã bị đăng xuất từ xa thì dừng ở đây, trước mọi đọc ghi dữ liệu.
  await touchSession(dbFor(env),account.id,identity.authTime,request.headers.get('User-Agent'));
  return {account,role:isAdminIdentity(identity,env)?'admin' as const:'member' as const,authTime:identity.authTime};
}
function accountView(a:Account,role:Role){return {id:a.id,name:a.display_name,email:a.email,phone:a.phone,provider:a.auth_provider,createdAt:a.created_at,role};}
async function stateFor(db:D1Database,id:string,role:Role='member') {
  const row=await db.prepare('SELECT data_json, revision, updated_at FROM account_data WHERE account_id = ?').bind(id).first<Stored>();
  if(!row) throw new HttpError(503,'Chưa tải được dữ liệu tài khoản.');
  return {data:normalizeRecords(JSON.parse(row.data_json),false,role==='admin'),revision:row.revision,updatedAt:row.updated_at};
}
async function memberSession(db:D1Database,account:Account,role:Role,identity?:{email:string;phone:string;provider:string},env?:AccountEnv) {const state=await stateFor(db,account.id,role);return {kind:'member',account:{...accountView(account,role),...(identity?{email:identity.email,phone:identity.phone,provider:identity.provider}:{})},membership:membershipFromGrants(env?.CHECKLIST_AI_ENTITLEMENTS,account.id),...state,appearance:await accountAvatar(db,account.id,state.data)};}
function assertPetCards(next:Record<string,string>,previous:Record<string,string>,plan:string){
 const key='ttl-life-pets-v1';if(!next[key])return;
 if(!petThemesAuthorized(JSON.parse(next[key]),previous[key]?JSON.parse(previous[key]):null,plan))throw new HttpError(403,'Mẫu Bạch kim cần gói Plus hoặc Pro; mẫu Hắc kim cần gói Pro còn hiệu lực. Hãy chọn một mẫu miễn phí hoặc kiểm tra lại gói.');
}
function avatarId(data:Record<string,string>) { try {return /^\/api\/account\/avatar\?id=([a-f0-9-]{36})$/.exec(JSON.parse(data['ttl-os-user-profile']||'{}').avatar||'')?.[1]||null;} catch{return null;} }
async function assertAvatarOwner(db:D1Database,id:string|null,owner:string) {
  if(id && !await db.prepare('SELECT id FROM account_files WHERE id = ? AND account_id = ?').bind(id,owner).first()) throw new HttpError(400,'Ảnh đại diện không thuộc tài khoản này. Hãy chọn lại ảnh.');
}
async function assertWallpaperOwner(db:D1Database,data:Record<string,string>,owner:string) {
  const photo=JSON.parse(data[HOME_WALLPAPER_KEY]||'null')?.photo;
  const id=typeof photo==='string' ? /^\/api\/account\/wallpaper\?id=([a-f0-9-]{36})$/.exec(photo)?.[1] : null;
  if(!id)return;
  const file=await db.prepare('SELECT object_key, content_type FROM account_files WHERE id = ? AND account_id = ?').bind(id,owner).first<{object_key:string}>();
  if(!file?.object_key.startsWith(`wallpapers/${owner}/`))throw new HttpError(400,'Hình nền không thuộc tài khoản này. Hãy chọn lại ảnh.');
}
export async function handleAccountRequest(request:Request,env:AccountEnv):Promise<Response> {
  try {
    const path=new URL(request.url).pathname;
    if(request.method==='OPTIONS') return new Response(null,{status:405});
    if(!['GET','HEAD'].includes(request.method)) checkMutation(request);
    const deletion=await handleAccountDeletion(request,env);if(deletion)return deletion;
    if(path==='/api/account/auth-config' && request.method==='GET') return json(publicAuthConfig(env));
    if(path==='/api/account/auth-session' && request.method==='DELETE') { const result=json({ok:true}); result.headers.set('Set-Cookie',sessionCookie('')); return result; }
    if(path==='/api/account/auth-session' && request.method==='POST') {
      const payload=await bodyJson(request,16000);
      if(typeof payload?.idToken!=='string') throw new HttpError(400,'Thiếu thông tin xác thực.');
      const identity=await verifyFirebaseToken(payload.idToken,env);
      const result=json({ok:true});result.headers.set('Set-Cookie',sessionCookie(payload.idToken,identity.expires));return result;
    }
    if(path==='/api/account/session' && request.method==='GET') {
      const identity=await requestIdentity(request,env);
      if(!identity) return json({kind:'guest'});
      const contact={name:identity.name,email:identity.email,phone:identity.phone,provider:identity.provider};
      if(!identity.verified) return json({kind:'unverified',identity:contact});
      const db=dbFor(env);
      const account=await db.prepare('SELECT * FROM accounts WHERE subject = ?').bind(identity.id).first<Account>();
      const role:Role=isAdminIdentity(identity,env)?'admin':'member';
      if(account) await touchSession(db,account.id,identity.authTime,request.headers.get('User-Agent'));
      return json(account ? await memberSession(db,account,role,identity,env) : {kind:'unregistered',identity:contact});
    }
    if(path==='/api/account/register' && request.method==='POST') {
      const token=requestToken(request);
      if(!token) throw new HttpError(401,'Hãy đăng nhập bằng Google, email hoặc số điện thoại trước.');
      const db=dbFor(env),generation=await registrationGeneration(db);
      const identity=await verifyFirebaseToken(token,env);
      if(!identity.verified) throw new HttpError(403,'Hãy xác minh email trước khi tạo tài khoản.');
      const payload=await bodyJson(request);
      if(typeof payload?.name!=='string' || payload.name.trim().length<2 || payload.name.trim().length>60) throw new HttpError(400,'Tên hiển thị cần từ 2 đến 60 ký tự.');
      const pending=()=>db.prepare('SELECT id FROM account_deletions WHERE subject=?').bind(identity.id).first();
      const blocked=()=>new HttpError(409,'Tài khoản đang được xoá. Mở mục Xoá tài khoản để tiếp tục, không tạo tài khoản mới.');
      if(await pending())throw blocked();
      const existing=await db.prepare('SELECT * FROM accounts WHERE subject = ?').bind(identity.id).first<Account>();
      const role:Role=isAdminIdentity(identity,env)?'admin':'member';
      if(existing) return json(await memberSession(db,existing,role,identity,env));
      const data=cleanRecords(payload.data||{});
      assertPetCards(data,{},'free');
      try {assertLifeConsent(data,{});} catch(error){throw new HttpError(400,(error as Error).message);}
      // Imported guest identity never controls the signed-in identity or file ownership.
      const guestProfile=JSON.parse(data['ttl-os-user-profile']||'{}');
      data['ttl-os-user-profile']=JSON.stringify({...guestProfile,name:payload.name.trim(),avatar:''});
      if(data[HOME_WALLPAPER_KEY]) { const wallpaper=JSON.parse(data[HOME_WALLPAPER_KEY]);data[HOME_WALLPAPER_KEY]=JSON.stringify(wallpaper.preset==='photo'?DEFAULT_HOME_WALLPAPER:{preset:wallpaper.preset,photo:null}); }
      data['ttl-os-first-relief-seen-v1']='1';
      const id=crypto.randomUUID(),now=Date.now();
      const guard='NOT EXISTS(SELECT 1 FROM account_deletions WHERE subject=?) AND COALESCE((SELECT generation FROM account_deletion_generation WHERE id=1),0)=?';
      await db.batch([
        db.prepare('INSERT INTO accounts (id, subject, email, phone, auth_provider, display_name, created_at) SELECT ?, ?, ?, ?, ?, ?, ? WHERE '+guard+' ON CONFLICT(subject) DO NOTHING').bind(id,identity.id,identity.email,identity.phone,identity.provider,payload.name.trim(),now,identity.id,generation),
        db.prepare('INSERT INTO account_data (account_id, data_json, revision, updated_at) SELECT id, ?, 0, ? FROM accounts WHERE subject = ? AND '+guard+' ON CONFLICT(account_id) DO NOTHING').bind(JSON.stringify(data),now,identity.id,identity.id,generation),
      ]);
      const account=await db.prepare('SELECT * FROM accounts WHERE subject = ?').bind(identity.id).first<Account>();
      if(!account){
        if(await pending())throw blocked();
        if(await registrationGeneration(db)!==generation)throw new HttpError(409,'Dữ liệu phiên vừa thay đổi. Hãy tải lại và thử đăng ký lại.');
        throw new HttpError(503,'Chưa tạo được tài khoản. Vui lòng thử lại.');
      }
      return json(await memberSession(db,account,role,identity,env),201);
    }
    // Thiết bị đã đăng nhập: xem danh sách, đăng xuất từ xa một máy hoặc mọi máy khác.
    if(path==='/api/account/sessions' && request.method==='GET') {
      const {account,authTime}=await accountFor(request,env);
      return json({sessions:await listSessions(dbFor(env),account.id,authTime)});
    }
    if(path==='/api/account/sessions/revoke' && request.method==='POST') {
      const {account,authTime}=await accountFor(request,env),payload=await bodyJson(request,2000);
      const result=await revokeSession(dbFor(env),account.id,payload?.id,authTime);
      if(result==='invalid') throw new HttpError(400,'Thiết bị không hợp lệ.');
      if(result==='current') throw new HttpError(400,'Đây là máy bạn đang dùng. Hãy dùng nút Đăng xuất trong Quản lý tài khoản.');
      if(result==='missing') throw new HttpError(404,'Thiết bị này đã đăng xuất hoặc không còn trong danh sách.');
      return json({ok:true,sessions:await listSessions(dbFor(env),account.id,authTime)});
    }
    if(path==='/api/account/sessions/revoke-others' && request.method==='POST') {
      const {account,authTime}=await accountFor(request,env);
      const revoked=await revokeOtherSessions(dbFor(env),account.id,authTime);
      return json({ok:true,revoked,sessions:await listSessions(dbFor(env),account.id,authTime)});
    }
    if(path==='/api/account/data' && request.method==='PUT') {
      const {account,role}=await accountFor(request,env), db=dbFor(env), payload=await bodyJson(request);
      if(!Number.isSafeInteger(payload?.revision)||!isObject(payload?.changes)) throw new HttpError(400,'Dữ liệu đồng bộ không hợp lệ.');
      const current=await stateFor(db,account.id,role);
      if(payload.revision!==current.revision) return json({error:'Dữ liệu đã thay đổi ở một phiên khác.',...current},409);
      try {assertLifeConsent(payload.changes,current.data);} catch(error){throw new HttpError(400,(error as Error).message);}
      const data:Record<string,string>={...current.data};
      for(const [key,value] of Object.entries(payload.changes)) {
        if(!ACCOUNT_KEYS.has(key)) throw new HttpError(400,'Nhóm dữ liệu không hợp lệ.');
        if(value===null) delete data[key];
        else if(typeof value==='string') {
          const clean=cleanRecords({[key]:value},role);
          if(!(key in clean)) throw new HttpError(400,'Có dữ liệu không đúng định dạng.');
          data[key]=clean[key as keyof typeof clean];
        } else throw new HttpError(400,'Dữ liệu không đúng định dạng.');
      }
      cleanRecords(data,role);
      assertPetCards(data,current.data,membershipFromGrants(env.CHECKLIST_AI_ENTITLEMENTS,account.id).plan);
      await assertAvatarOwner(db,avatarId(data),account.id);
      await assertWallpaperOwner(db,data,account.id);
      const updatedAt=Date.now();
      const updated=await db.prepare('UPDATE account_data SET data_json = ?, revision = revision + 1, updated_at = ? WHERE account_id = ? AND revision = ? RETURNING revision').bind(JSON.stringify(data),updatedAt,account.id,payload.revision).first<{revision:number}>();
      if(!updated) return json({error:'Dữ liệu đã thay đổi ở một phiên khác.',...await stateFor(db,account.id,role)},409);
      const profile=JSON.parse(data['ttl-os-user-profile']||'{}');
      if(profile.name) await db.prepare('UPDATE accounts SET display_name = ? WHERE id = ?').bind(profile.name,account.id).run();
      return json({data,revision:updated.revision,updatedAt,membership:membershipFromGrants(env.CHECKLIST_AI_ENTITLEMENTS,account.id)});
    }
    // Ký ức photos: account-only, one object per photo, kept until the memory or the account is deleted.
    if(path==='/api/account/memory-photo') return await memoryPhoto(request,env);
    // Ảnh món đồ đã tách nền của Mặc gì: chỉ nhận khi người dùng đang bật lưu Mặc gì vào tài khoản.
    if(path==='/api/account/garment-photo') return await garmentPhoto(request,env);
    const imageKind=path==='/api/account/avatar'?'avatar':path==='/api/account/wallpaper'?'wallpaper':null;
    if(imageKind && request.method==='POST') {
      const {account}=await accountFor(request,env),db=dbFor(env);
      if(!env.BUCKET) throw new HttpError(503,'Chưa kết nối được kho ảnh.');
      if(Number(request.headers.get('Content-Length')||0)>1_050_000) throw new HttpError(413,'Ảnh tối đa 1 MB.');
      const bytesBody=await boundedBody(request,1_050_000);
      let form:FormData;try{form=await new Response(bytesBody,{headers:{'Content-Type':request.headers.get('Content-Type')||''}}).formData();}catch{throw new HttpError(400,'Tệp tải lên không đúng định dạng.');}
      const file=form.get('file');
      if(!(file instanceof File)||file.size>1_000_000||!['image/jpeg','image/png','image/webp'].includes(file.type)) throw new HttpError(400,'Chọn ảnh JPG, PNG hoặc WebP tối đa 1 MB.');
      const bytes=await file.arrayBuffer(),b=new Uint8Array(bytes);
      const valid=(file.type==='image/jpeg'&&b[0]===255&&b[1]===216&&b[2]===255)||(file.type==='image/png'&&[137,80,78,71,13,10,26,10].every((v,i)=>b[i]===v))||(file.type==='image/webp'&&String.fromCharCode(...b.slice(0,4))==='RIFF'&&String.fromCharCode(...b.slice(8,12))==='WEBP');
      if(!valid) throw new HttpError(400,'Nội dung ảnh không hợp lệ.');
      const count=await db.prepare("SELECT COUNT(*) AS count FROM account_files WHERE account_id = ? AND created_at > ? AND object_key NOT LIKE 'memories/%' AND object_key NOT LIKE 'garments/%'").bind(account.id,Date.now()-3600000).first<{count:number}>();
      if((count?.count||0)>=20) throw new HttpError(429,'Bạn đã đổi nhiều ảnh trong giờ qua. Hãy thử lại sau.');
      const id=crypto.randomUUID(),key=`${imageKind}s/${account.id}/${id}`;
      await ownedUpload(env,account.id,key,async()=>{
        await env.BUCKET!.put(key,bytes,{httpMetadata:{contentType:file.type}});
        await db.prepare('INSERT INTO account_files (id, account_id, object_key, content_type, created_at) VALUES (?, ?, ?, ?, ?)').bind(id,account.id,key,file.type,Date.now()).run();
      });
      return json({url:`/api/account/${imageKind}?id=${id}`},201);
    }
    if(imageKind && request.method==='GET') {
      const {account}=await accountFor(request,env), id=new URL(request.url).searchParams.get('id');
      const file=await dbFor(env).prepare('SELECT object_key, content_type FROM account_files WHERE id = ? AND account_id = ?').bind(id||'',account.id).first<{object_key:string;content_type:string}>();
      if(!file?.object_key.startsWith(`${imageKind}s/${account.id}/`)||!env.BUCKET) throw new HttpError(404,'Không tìm thấy ảnh.');
      const object=await env.BUCKET.get(file.object_key);
      if(!object) throw new HttpError(404,'Không tìm thấy ảnh.');
      return new Response(object.body,{headers:{'Content-Type':file.content_type,'Cache-Control':'no-store, private','X-Content-Type-Options':'nosniff','Content-Security-Policy':"default-src 'none'"}});
    }
    return json({error:'Không tìm thấy chức năng.'},404);
  } catch(error) {
    if(error instanceof SessionRevokedError) return json({error:error.message,code:error.code},error.status);
    if(error instanceof HttpError || error instanceof IdentityError) return json({error:error.message},error.status);
    console.error('Account request failed',error instanceof Error?error.message:'unknown');
    return json({error:'Chưa kết nối được dữ liệu tài khoản. Thay đổi của bạn vẫn đang ở phiên này; hãy thử lại.'},503);
  }
}

export const MEMORY_PHOTO_LIMITS={bytes:1_000_000,perHour:40,total:600} as const;
const PHOTO_ID_RE=/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/;
function validImage(type:string,b:Uint8Array){
  return (type==='image/jpeg'&&b[0]===255&&b[1]===216&&b[2]===255)||(type==='image/png'&&[137,80,78,71,13,10,26,10].every((v,i)=>b[i]===v))||(type==='image/webp'&&String.fromCharCode(...b.slice(0,4))==='RIFF'&&String.fromCharCode(...b.slice(8,12))==='WEBP');
}
async function memoryPhoto(request:Request,env:AccountEnv):Promise<Response>{
  const {account}=await accountFor(request,env),db=dbFor(env),prefix=`memories/${account.id}/`;
  if(!env.BUCKET) throw new HttpError(503,'Chưa kết nối được kho ảnh.');
  if(request.method==='POST'){
    if(Number(request.headers.get('Content-Length')||0)>MEMORY_PHOTO_LIMITS.bytes+50_000) throw new HttpError(413,'Ảnh tối đa 1 MB.');
    const bytesBody=await boundedBody(request,MEMORY_PHOTO_LIMITS.bytes+50_000);
    let form:FormData;try{form=await new Response(bytesBody,{headers:{'Content-Type':request.headers.get('Content-Type')||''}}).formData();}catch{throw new HttpError(400,'Tệp tải lên không đúng định dạng.');}
    const file=form.get('file');
    if(!(file instanceof File)||file.size>MEMORY_PHOTO_LIMITS.bytes||!['image/jpeg','image/png','image/webp'].includes(file.type)) throw new HttpError(400,'Chọn ảnh JPG, PNG hoặc WebP tối đa 1 MB.');
    const bytes=await file.arrayBuffer();
    if(!validImage(file.type,new Uint8Array(bytes))) throw new HttpError(400,'Nội dung ảnh không hợp lệ.');
    const recent=await db.prepare('SELECT COUNT(*) AS count FROM account_files WHERE account_id = ? AND created_at > ? AND object_key LIKE ?').bind(account.id,Date.now()-3600000,prefix+'%').first<{count:number}>();
    if((recent?.count||0)>=MEMORY_PHOTO_LIMITS.perHour) throw new HttpError(429,'Bạn đã thêm nhiều ảnh trong giờ qua. Hãy thử lại sau.');
    const total=await db.prepare('SELECT COUNT(*) AS count FROM account_files WHERE account_id = ? AND object_key LIKE ?').bind(account.id,prefix+'%').first<{count:number}>();
    if((total?.count||0)>=MEMORY_PHOTO_LIMITS.total) throw new HttpError(409,`Đã đủ ${MEMORY_PHOTO_LIMITS.total} ảnh ký ức. Xoá bớt ảnh cũ trước khi thêm.`);
    const id=crypto.randomUUID(),key=prefix+id;
    await ownedUpload(env,account.id,key,async()=>{
      await env.BUCKET!.put(key,bytes,{httpMetadata:{contentType:file.type}});
      await db.prepare('INSERT INTO account_files (id, account_id, object_key, content_type, created_at) VALUES (?, ?, ?, ?, ?)').bind(id,account.id,key,file.type,Date.now()).run();
    });
    return json({id},201);
  }
  const id=new URL(request.url).searchParams.get('id')||'';
  if(!PHOTO_ID_RE.test(id)) throw new HttpError(404,'Không tìm thấy ảnh.');
  const file=await db.prepare('SELECT object_key, content_type FROM account_files WHERE id = ? AND account_id = ?').bind(id,account.id).first<{object_key:string;content_type:string}>();
  if(!file||file.object_key!==prefix+id) throw new HttpError(404,'Không tìm thấy ảnh.');
  if(request.method==='GET'){
    const object=await env.BUCKET.get(file.object_key);
    if(!object) throw new HttpError(404,'Không tìm thấy ảnh.');
    return new Response(object.body,{headers:{'Content-Type':file.content_type,'Cache-Control':'private, max-age=86400','X-Content-Type-Options':'nosniff','Content-Security-Policy':"default-src 'none'"}});
  }
  if(request.method==='DELETE'){
    await env.BUCKET.delete(file.object_key);
    await db.prepare('DELETE FROM account_files WHERE id = ? AND account_id = ?').bind(id,account.id).run();
    return json({ok:true});
  }
  throw new HttpError(405,'Không hỗ trợ.');
}

export const GARMENT_PHOTO_LIMITS={bytes:400_000,perHour:120,total:160} as const;
/** Mã ảnh do máy người dùng tạo, nên ảnh trên máy và trên tài khoản là một; gửi lại cùng mã không tạo thêm bản. */
async function garmentPhoto(request:Request,env:AccountEnv):Promise<Response>{
  const {account,role}=await accountFor(request,env),db=dbFor(env),prefix=`garments/${account.id}/`,id=new URL(request.url).searchParams.get('id')||'';
  if(!env.BUCKET) throw new HttpError(503,'Chưa kết nối được kho ảnh.');
  if(!PHOTO_ID_RE.test(id)) throw new HttpError(404,'Không tìm thấy ảnh.');
  const file=await db.prepare('SELECT account_id, object_key, content_type FROM account_files WHERE id = ?').bind(id).first<{account_id:string;object_key:string;content_type:string}>();
  const own=file&&file.account_id===account.id&&file.object_key===prefix+id?file:null;
  if(request.method==='POST'){
    if(own) return json({id});
    if(file) throw new HttpError(409,'Mã ảnh đã được dùng.');
    let consent:{clothing?:boolean}={};try{consent=JSON.parse((await stateFor(db,account.id,role)).data[LIFE_CONSENT_KEY]||'{}');}catch{}
    if(consent.clothing!==true) throw new HttpError(403,'Hãy bật lưu Mặc gì vào tài khoản trước.');
    if(Number(request.headers.get('Content-Length')||0)>GARMENT_PHOTO_LIMITS.bytes+50_000) throw new HttpError(413,'Ảnh món đồ quá lớn.');
    const bytesBody=await boundedBody(request,GARMENT_PHOTO_LIMITS.bytes+50_000);
    let form:FormData;try{form=await new Response(bytesBody,{headers:{'Content-Type':request.headers.get('Content-Type')||''}}).formData();}catch{throw new HttpError(400,'Tệp tải lên không đúng định dạng.');}
    const photo=form.get('file');
    if(!(photo instanceof File)||photo.size>GARMENT_PHOTO_LIMITS.bytes||!['image/png','image/webp'].includes(photo.type)) throw new HttpError(400,'Ảnh món đồ chưa đúng định dạng.');
    const bytes=await photo.arrayBuffer();
    if(!validImage(photo.type,new Uint8Array(bytes))) throw new HttpError(400,'Nội dung ảnh không hợp lệ.');
    const recent=await db.prepare('SELECT COUNT(*) AS count FROM account_files WHERE account_id = ? AND created_at > ? AND object_key LIKE ?').bind(account.id,Date.now()-3600000,prefix+'%').first<{count:number}>();
    if((recent?.count||0)>=GARMENT_PHOTO_LIMITS.perHour) throw new HttpError(429,'Bạn đã thêm nhiều ảnh trong giờ qua. Hãy thử lại sau.');
    const total=await db.prepare('SELECT COUNT(*) AS count FROM account_files WHERE account_id = ? AND object_key LIKE ?').bind(account.id,prefix+'%').first<{count:number}>();
    if((total?.count||0)>=GARMENT_PHOTO_LIMITS.total) throw new HttpError(409,'Tài khoản đã đủ ảnh món đồ. Bỏ bớt món cũ trước khi thêm.');
    await ownedUpload(env,account.id,prefix+id,async()=>{
      await env.BUCKET!.put(prefix+id,bytes,{httpMetadata:{contentType:photo.type}});
      await db.prepare('INSERT INTO account_files (id, account_id, object_key, content_type, created_at) VALUES (?, ?, ?, ?, ?)').bind(id,account.id,prefix+id,photo.type,Date.now()).run();
    });
    return json({id},201);
  }
  if(!own) throw new HttpError(404,'Không tìm thấy ảnh.');
  if(request.method==='GET'){
    const object=await env.BUCKET.get(own.object_key);
    if(!object) throw new HttpError(404,'Không tìm thấy ảnh.');
    return new Response(object.body,{headers:{'Content-Type':own.content_type,'Cache-Control':'private, max-age=86400','X-Content-Type-Options':'nosniff','Content-Security-Policy':"default-src 'none'"}});
  }
  if(request.method==='DELETE'){
    await env.BUCKET.delete(own.object_key);
    await db.prepare('DELETE FROM account_files WHERE id = ? AND account_id = ?').bind(id,account.id).run();
    return json({ok:true});
  }
  throw new HttpError(405,'Không hỗ trợ.');
}
