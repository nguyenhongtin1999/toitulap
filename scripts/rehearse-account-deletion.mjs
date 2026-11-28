import assert from 'node:assert/strict';
import {createHash,randomUUID} from 'node:crypto';
import {cp,mkdtemp,readdir,readFile,rm,writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {Log,LogLevel,Miniflare,Response as FixtureResponse} from 'miniflare';

const root=fileURLToPath(new URL('../',import.meta.url));
const build=join(root,'dist/server');
const config=JSON.parse(await readFile(join(build,'wrangler.json'),'utf8'));
const workerSha256=createHash('sha256').update(await readFile(join(build,'index.js'))).digest('hex');
const temp=await mkdtemp(join(tmpdir(),'ttl-delete-rehearsal-'));
const origin='https://ttl-rehearsal.test',project='ttl-rehearsal-fixture';
const tokens=new Map(),users=new Map(),barriers=new Map(),checks=[],unexpected=[];
let worker,db,bucket,providerDown=false,deletionCalls=0;
const response=(data,status=200)=>new FixtureResponse(JSON.stringify(data),{status,headers:{'Content-Type':'application/json'}});
const deferred=()=>{let resolve;const promise=new Promise(r=>{resolve=r;});return {promise,resolve};};
const authority=async request=>{
 const url=new URL(request.url);
 if(url.origin!=='https://identitytoolkit.googleapis.com'||!['/v1/accounts:lookup','/v1/accounts:delete'].includes(url.pathname)||url.searchParams.get('key')!=='only-local-fixture'){
  unexpected.push(url.origin+url.pathname);return response({error:'No network in the rehearsal'},403);
 }
 const {idToken}=await request.json(),uid=tokens.get(idToken),user=users.get(uid);
 if(!uid||!user)return response({error:{message:uid?'USER_NOT_FOUND':'INVALID_ID_TOKEN'}},400);
 if(url.pathname.endsWith(':lookup'))return response({users:[user]});
 deletionCalls++;
 if(providerDown)return response({error:{message:'INTERNAL_ERROR'}},503);
 users.delete(uid);return response({});
};
function identity(uid,age=0){
 const now=Math.floor(Date.now()/1000),encode=x=>Buffer.from(JSON.stringify(x)).toString('base64url');
 if(!users.has(uid))users.set(uid,{localId:uid,email:uid+'@example.invalid',emailVerified:true});
 const token=[encode({alg:'RS256',kid:'local-fixture'}),encode({aud:project,iss:'https://securetoken.google.com/'+project,sub:uid,exp:now+3600,iat:now,auth_time:now-age,firebase:{sign_in_provider:'password'}}),randomUUID().replaceAll('-','')].join('.');
 tokens.set(token,uid);return token;
}
async function openWorker(){
 worker=new Miniflare({
  name:'ttl-deletion-rehearsal',host:'127.0.0.1',port:0,log:new Log(LogLevel.ERROR),
  modules:true,modulesRoot:join(temp,'worker'),modulesRules:[{type:'ESModule',include:['**/*.js','**/*.mjs']}],scriptPath:join(temp,'worker','rehearsal-entry.mjs'),
  compatibilityDate:config.compatibility_date,compatibilityFlags:config.compatibility_flags,
  bindings:{FIREBASE_API_KEY:'only-local-fixture',FIREBASE_AUTH_DOMAIN:'fixture.example.invalid',FIREBASE_PROJECT_ID:project,FIREBASE_APP_ID:'fixture-only'},
  d1Databases:{DB:'rehearsal-db'},r2Buckets:{BUCKET:'rehearsal-objects'},
  d1Persist:join(temp,'d1'),r2Persist:join(temp,'r2'),outboundService:authority,
  serviceBindings:{REHEARSAL_BARRIER:async request=>{
   const barrier=barriers.get(new URL(request.url).pathname.slice(1));
   if(!barrier)return response({error:'Unknown barrier'},400);
   barrier.arrived.resolve();await barrier.resume.promise;return response({ok:true});
  }},
 });
 db=await worker.getD1Database('DB');bucket=await worker.getR2Bucket('BUCKET');
}
async function api(path,{token,cookie,owner,method,body,form,site=origin,pause,noBucket=false}={}){
 const headers=new Headers({Origin:site,'X-TTL-Request':'1'});
 if(token)headers.set('Authorization','Bearer '+token);
 if(cookie)headers.set('Cookie',cookie);
 if(owner)headers.set('X-TTL-Account',owner);
 if(pause)headers.set('X-TTL-Rehearsal-Pause',pause);
 if(noBucket)headers.set('X-TTL-Rehearsal-No-Bucket','1');
 if(body)headers.set('Content-Type','application/json');
 let payload=body?JSON.stringify(body):undefined;
 if(form){const encoded=new Request(origin,{method:'POST',body:form});headers.set('Content-Type',encoded.headers.get('Content-Type'));payload=await encoded.arrayBuffer();}
 const res=await worker.dispatchFetch(origin+'/api/account/'+path,{method:method||(body||form?'POST':'GET'),headers,body:payload});
 return {status:res.status,cookie:res.headers.get('set-cookie'),data:await res.json()};
}
const register=(token,name,pause)=>api('register',{token,body:{name,data:{'ttl-os-appearance':'dark'}},pause});
const begin=(token,owner,extra={})=>api('deletion',{token,owner,body:{confirmation:'XÓA TÀI KHOẢN'},...extra});
const resume=(token,ticket,extra={})=>api('deletion/continue',{body:{...ticket,idToken:token},...extra});
const account=uid=>db.prepare('SELECT id FROM accounts WHERE subject=?').bind('firebase:'+project+':'+uid).first();
const job=uid=>db.prepare('SELECT id,account_id,prepared FROM account_deletions WHERE subject=?').bind('firebase:'+project+':'+uid).first();
async function avatar(token,owner){
 const form=new FormData();
 // A generated one-pixel PNG, never a user's photo.
 form.set('file',new Blob([Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/6E0AAAAASUVORK5CYII=','base64')],{type:'image/png'}),'fixture.png');
 const res=await api('avatar',{token,owner,form});assert.equal(res.status,201,JSON.stringify(res.data));
 return (await db.prepare('SELECT object_key FROM account_files WHERE id=?').bind(new URL(res.data.url,origin).searchParams.get('id')).first()).object_key;
}
async function withPausedRequest(label,send,interleave){
 const barrier={arrived:deferred(),resume:deferred()};barriers.set(label,barrier);
 const pending=send();let timer,failure;
 try{
  await Promise.race([barrier.arrived.promise,pending.then(r=>{throw new Error('Request did not pause: '+r.status);}),new Promise((_,reject)=>{timer=setTimeout(()=>reject(new Error('Timed out waiting for '+label)),5000);})]);
  await interleave();
 }catch(error){failure=error;}
 finally{clearTimeout(timer);barrier.resume.resolve();barriers.delete(label);}
 if(failure){await pending.catch(()=>{});throw failure;}
 return pending;
}
async function check(name,fn){
 try{await fn();checks.push({name,passed:true});console.log('PASS '+name);}
 catch(error){checks.push({name,passed:false,message:error.message});console.error('FAIL '+name+': '+error.message);}
}

try{
 await cp(build,join(temp,'worker'),{recursive:true});
 await writeFile(join(temp,'worker','rehearsal-entry.mjs'),String.raw`
import app from './index.js';
const queries={'before-delete-write':'SELECT id FROM accounts WHERE subject=?','before-register-write':'SELECT id FROM account_deletions WHERE subject=?'};
export default {fetch(request,env,ctx){
 const pause=request.headers.get('X-TTL-Rehearsal-Pause');
 const db=env.DB;
 let gated=false;
 const override=pause?{prepare(sql){
  const statement=db.prepare(sql);
  if(gated||sql!==queries[pause])return statement;
  gated=true;
  return {bind(...args){const bound=statement.bind(...args);return {async first(...params){
   const result=await bound.first(...params);
   await env.REHEARSAL_BARRIER.fetch('https://barrier.test/'+pause);
   return result;
  }}}};
 },batch(rows){return db.batch(rows);}}:db;
 return app.fetch(request,{...env,DB:override,BUCKET:request.headers.get('X-TTL-Rehearsal-No-Bucket')?undefined:env.BUCKET},ctx);
}};
`);
 await openWorker();
 const migrations=(await readdir(join(root,'drizzle'))).filter(name=>name.endsWith('.sql')).sort();
 for(const file of migrations){
  const statements=(await readFile(join(root,'drizzle',file),'utf8')).split('--> statement-breakpoint').map(s=>s.trim()).filter(Boolean);
  await db.batch(statements.map(sql=>db.prepare(sql)));
 }
 await check('A01 · từ chối sai chủ tài khoản, xác nhận, nguồn và đăng nhập cũ',async()=>{
  const a=identity('a'),b=identity('b'),A=await register(a,'Tài khoản thử A'),B=await register(b,'Tài khoản thử B');
  assert.equal(A.status,201);assert.equal(B.status,201);
  const owner=A.data.account.id;
  assert.equal((await api('deletion')).status,401);
  assert.equal((await begin(a,B.data.account.id)).status,401);
  assert.equal((await begin(a,owner,{site:'https://wrong-origin.test'})).status,403);
  assert.equal((await begin(a,owner,{body:{confirmation:'SAI CỤM TỪ'}})).status,400);
  assert.equal((await begin(identity('a',601),owner)).status,401);
  assert.equal(await job('a'),null);assert.ok(await account('a'));assert.ok(await account('b'));
 });
 await check('A02 · khởi động lại giữa chừng; lỗi kho ảnh và dịch vụ đăng nhập giữ đúng tiến độ',async()=>{
  const a=identity('a'),b=identity('b'),owner=(await account('a')).id,other=(await account('b')).id;
  const ownKey=await avatar(a,owner),otherKey=await avatar(b,other);
  assert.ok(await bucket.head(ownKey));assert.ok(await bucket.head(otherKey));
  const session=await api('auth-session',{body:{idToken:a}});
  assert.equal(session.status,200);assert.match(session.cookie,/HttpOnly; Secure/);
  const started=await begin(null,owner,{cookie:session.cookie.split(';')[0]});assert.equal(started.status,202);
  assert.equal((await resume(a,{...started.data,secret:'0'.repeat(64)})).status,403);
  assert.equal((await resume(a,started.data,{noBucket:true})).status,503);
  assert.equal((await job('a')).prepared,1);assert.ok(await bucket.head(ownKey));assert.ok(users.has('a'));
  await worker.dispose();worker=null;await openWorker();
  const pending=await api('deletion',{token:a});assert.equal(pending.status,200);assert.equal(pending.data.pending,true);
  providerDown=true;
  try{assert.equal((await resume(a,started.data)).status,503);}finally{providerDown=false;}
  assert.equal(await account('a'),null);assert.equal(await bucket.head(ownKey),null);assert.ok(users.has('a'));assert.ok(await job('a'));
  assert.equal((await register(a,'Không tạo lại')).status,409);
  const done=await resume(a,started.data);assert.equal(done.status,200);assert.equal(done.data.status,'deleted');assert.match(done.cookie,/Max-Age=0/);
  assert.equal(await job('a'),null);assert.equal(users.has('a'),false);
  assert.equal((await api('session',{token:a})).status,401);
  assert.equal((await api('session',{token:b})).data.kind,'member');assert.ok(await bucket.head(otherKey));
  assert.equal((await db.prepare('PRAGMA foreign_key_check').all()).results.length,0);
 });
 await check('A03 · đăng ký xong trước: không tạo phiếu xoá trỏ tới một chủ sở hữu rỗng',async()=>{
  const token=identity('register-first');let owner;
  const started=await withPausedRequest('before-delete-write',()=>begin(token,null,{pause:'before-delete-write'}),async()=>{
   const r=await register(token,'Đăng ký trước');assert.equal(r.status,201);owner=r.data.account.id;
  });
  assert.equal(started.status,409,'Phải yêu cầu xem lại chủ tài khoản sau khi tài khoản vừa được tạo');
  assert.equal(await job('register-first'),null);
  const confirmed=await begin(token,owner);assert.equal(confirmed.status,202);assert.equal(confirmed.data.accountId,owner);
  assert.equal((await resume(token,confirmed.data)).status,200);
  assert.equal(await account('register-first'),null);
 });
 await check('A04 · ghi yêu cầu xoá trước: đăng ký đang chờ không tạo dữ liệu mồ côi',async()=>{
  const token=identity('delete-first');let ticket;
  const registration=await withPausedRequest('before-register-write',()=>register(token,'Đăng ký đang chờ','before-register-write'),async()=>{
   const r=await begin(token,null);assert.equal(r.status,202);ticket=r.data;
  });
  assert.equal(registration.status,409,'Phải chặn cả yêu cầu đăng ký đã vượt qua bước đọc ban đầu');
  assert.equal(await account('delete-first'),null);
  assert.equal((await resume(token,ticket)).status,200);
  assert.equal(await account('delete-first'),null);
 });
 await check('A05 · yêu cầu đăng ký đã xác thực không thể tạo lại hồ sơ sau khi xoá xong',async()=>{
  const token=identity('finished-first');
  const registration=await withPausedRequest('before-register-write',()=>register(token,'Chờ xác nhận','before-register-write'),async()=>{
   const request=await begin(token,null);assert.equal(request.status,202);
   const done=await resume(token,request.data);assert.equal(done.status,200);
   assert.equal(users.has('finished-first'),false);
  });
  assert.equal(registration.status,409,'Phiên đăng ký cũ phải thử lại sau khi dữ liệu phiên thay đổi');
  assert.equal(await account('finished-first'),null);
 });
 await check('A06 · sai danh tính tiếp tục không làm gỡ dữ liệu đã lưu',async()=>{
  const a=identity('match-owner'),b=identity('b');
  const created=await register(a,'Chủ phiếu xoá');assert.equal(created.status,201);
  const owner=created.data.account.id,started=await begin(a,owner);assert.equal(started.status,202);
  assert.equal((await resume(b,started.data)).status,401);
  assert.equal((await job('match-owner')).prepared,0);
  assert.equal((await account('match-owner')).id,owner);
  assert.equal((await resume(a,started.data)).status,200);
 });
 await check('A07 · phiếu cũ sai chủ phải được xác nhận lại và có thể tiếp tục đúng',async()=>{
  const token=identity('old-job'),created=await register(token,'Hồ sơ phiếu cũ');assert.equal(created.status,201);
  const owner=created.data.account.id,key=await avatar(token,owner),started=await begin(token,owner);assert.equal(started.status,202);
  await db.prepare('UPDATE account_deletions SET account_id=? WHERE id=?').bind(randomUUID(),started.data.ticket).run();
  assert.equal((await resume(token,started.data)).status,403);
  assert.ok(await account('old-job'));assert.ok(await bucket.head(key));
  assert.equal((await api('deletion',{token})).data.accountId,owner);
  assert.equal((await begin(token,'wrong-owner')).status,401);
  const reissued=await begin(token,owner);assert.equal(reissued.status,202);assert.equal(reissued.data.accountId,owner);
  assert.equal((await resume(token,started.data)).status,403);
  assert.equal((await resume(token,reissued.data)).status,200);
  assert.equal(await bucket.head(key),null);assert.equal(await account('old-job'),null);
 });
 assert.deepEqual(unexpected,[]);
 console.log(JSON.stringify({mode:'local Worker, D1 and R2 emulators',workerSha256,identityProvider:'local fixture; no Firebase account or production request',migrations:migrations.length,checks,deletionCalls,productionRehearsal:false},null,2));
 if(checks.some(x=>!x.passed))process.exitCode=1;
}finally{
 for(const item of barriers.values())item.resume.resolve();
 await worker?.dispose();
 await rm(temp,{recursive:true,force:true});
}
