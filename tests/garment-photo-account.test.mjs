import test, { mock } from 'node:test';
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { readFileSync,readdirSync } from 'node:fs';
import { GARMENT_PHOTO_LIMITS, handleAccountRequest } from '../server/account-service.ts';
import { mediaOwner } from '../server/media-backup.ts';
const authority = new Map();
const project = 'ttl-test-project';
function tokenFor(subject, claims = {}, user = {}) {
  const now = Math.floor(Date.now()/1000);
  const encoded = value => Buffer.from(JSON.stringify(value)).toString('base64url');
  const token = [encoded({alg:'RS256',kid:'isolated-test-key'}),encoded({aud:project,iss:`https://securetoken.google.com/${project}`,sub:subject,exp:now+3600,iat:now,auth_time:now-5,firebase:{sign_in_provider:'google.com'},...claims}),crypto.randomUUID().replaceAll('-','')].join('.');
  authority.set(token,{localId:subject,email:`${subject}@example.test`,emailVerified:true,displayName:`Người ${subject}`,...user});
  return token;
}
// Only the external provider's HTTPS reply is mocked; all app authentication,
// cookie, authorization and D1 code runs normally. No test mode ships in the app.
mock.method(globalThis,'fetch',async(url,options)=>{
  assert.equal(url,'https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=isolated-public-key');
  assert.equal(options.method,'POST');
  const token=JSON.parse(options.body).idToken;
  const user=authority.get(token);
  return user?Response.json({users:[user]}):Response.json({error:{message:'INVALID_ID_TOKEN'}},{status:400});
});

function harness(){
  const sqlite=new DatabaseSync(':memory:');sqlite.exec('PRAGMA foreign_keys=ON;');
  for(const file of readdirSync(new URL('../drizzle/',import.meta.url)).filter(f=>f.endsWith('.sql')).sort())sqlite.exec(readFileSync(new URL('../drizzle/'+file,import.meta.url),'utf8'));
  const prepare=(sql)=>{let values=[];return {bind(...args){values=args;return this;},async first(){return sqlite.prepare(sql).get(...values)||null;},async run(){return {success:true,meta:sqlite.prepare(sql).run(...values)};},async all(){return {success:true,results:sqlite.prepare(sql).all(...values)};}};};
  const objects=new Map();
  const env={DB:{prepare,async batch(statements){sqlite.exec('BEGIN');try{const results=[];for(const statement of statements)results.push(await statement.run());sqlite.exec('COMMIT');return results;}catch(e){sqlite.exec('ROLLBACK');throw e;}}},BUCKET:{async put(key,bytes,options){objects.set(key,{bytes,options});},async get(key){const value=objects.get(key);return value?{body:new Blob([value.bytes]).stream()}:null;},async delete(key){objects.delete(key);}}};
  Object.assign(env,{FIREBASE_API_KEY:'isolated-public-key',FIREBASE_PROJECT_ID:project,FIREBASE_AUTH_DOMAIN:`${project}.firebaseapp.com`,FIREBASE_APP_ID:'isolated-app'});
  async function request(path,{subject,accountId,method='GET',body,headers={},form,token}={}){
    const h={'X-TTL-Request':'1',Origin:'https://app.test',...headers};
    if(subject||token)h.Authorization=`Bearer ${token||tokenFor(subject)}`;
    if(accountId)h['X-TTL-Account']=accountId;
    if(body!==undefined)h['Content-Type']='application/json';
    return handleAccountRequest(new Request(`https://app.test/api/account/${path}`,{method,headers:h,body:form|| (body===undefined?undefined:JSON.stringify(body))}),env);
  }
  async function register(subject,data={}){const r=await request('register',{subject,method:'POST',body:{name:`Người ${subject}`,data}});assert.equal(r.status,201);return r.json();}
  return {request,register,sqlite,objects,env};
}

const picture=(size=0,type='image/webp')=>{const head=type==='image/webp'?[82,73,70,70,0,0,0,0,87,69,66,80]:[137,80,78,71,13,10,26,10,0,0,0,0],form=new FormData();form.append('file',new Blob([Uint8Array.from(head),new Uint8Array(size)],{type}),'mon.webp');return form;};
const consent=clothing=>({'ttl-life-consent-v1':JSON.stringify({version:1,updatedAt:1,packing:false,writing:false,home:false,guides:false,clothing})});

test('ảnh món đồ: chỉ lên tài khoản khi đã bật lưu Mặc gì, đúng chủ mới xem và xoá được',async()=>{
 const h=harness(),a=await h.register('garmentA'),b=await h.register('garmentB'),id=crypto.randomUUID(),path='garment-photo?id='+id,mine={subject:'garmentA',accountId:a.account.id},other={subject:'garmentB',accountId:b.account.id};
 assert.equal((await h.request(path,{method:'POST',form:picture()})).status,401);
 assert.equal((await h.request(path,{...mine,method:'POST',form:picture()})).status,403,'chưa bật lưu tài khoản thì không nhận ảnh');assert.equal(h.objects.size,0);
 assert.equal((await h.request('data',{...mine,method:'PUT',body:{revision:0,changes:consent(true)}})).status,200);
 const up=await h.request(path,{...mine,method:'POST',form:picture()});assert.equal(up.status,201);assert.deepEqual(await up.json(),{id});
 const key=`garments/${a.account.id}/${id}`;assert.ok(h.objects.has(key));assert.equal(mediaOwner(key),a.account.id,'bản sao dự phòng phải biết chủ của ảnh để xoá cùng tài khoản');
 const again=await h.request(path,{...mine,method:'POST',form:picture()});assert.equal(again.status,200,'gửi lại cùng mã không tạo thêm bản');assert.equal(h.sqlite.prepare("SELECT COUNT(*) AS n FROM account_files WHERE object_key LIKE 'garments/%'").get().n,1);
 const got=await h.request(path,mine);assert.equal(got.status,200);assert.equal(got.headers.get('Content-Type'),'image/webp');assert.match(got.headers.get('Cache-Control'),/^private/);
 for(const method of ['GET','DELETE'])assert.equal((await h.request(path,{...other,method})).status,404,method);
 assert.equal((await h.request('data',{...other,method:'PUT',body:{revision:0,changes:consent(true)}})).status,200);
 assert.equal((await h.request(path,{...other,method:'POST',form:picture()})).status,409,'mã của người khác thì không ghi đè');assert.ok(h.objects.has(key));
 assert.equal((await h.request(path,{...mine,method:'DELETE'})).status,200);assert.equal(h.objects.size,0);assert.equal((await h.request(path,mine)).status,404);
});

test('ảnh món đồ: sai mã, sai loại, quá nặng đều bị từ chối và không chiếm lượt đổi ảnh đại diện',async()=>{
 const h=harness(),a=await h.register('garmentC'),mine={subject:'garmentC',accountId:a.account.id},post=(id,form)=>h.request('garment-photo?id='+id,{...mine,method:'POST',form});
 assert.equal((await h.request('data',{...mine,method:'PUT',body:{revision:0,changes:consent(true)}})).status,200);
 for(const id of ['','..%2Favatars','123'])assert.equal((await post(id,picture())).status,404,id);
 const fake=new FormData();fake.append('file',new Blob(['<svg/>'],{type:'image/webp'}),'x.webp');assert.equal((await post(crypto.randomUUID(),fake)).status,400);
 const drawing=new FormData();drawing.append('file',new Blob(['<svg/>'],{type:'image/svg+xml'}),'x.svg');assert.equal((await post(crypto.randomUUID(),drawing)).status,400);
 assert.ok([400,413].includes((await post(crypto.randomUUID(),picture(GARMENT_PHOTO_LIMITS.bytes+10))).status));assert.equal(h.objects.size,0);
 for(let i=0;i<24;i++)assert.equal((await post(crypto.randomUUID(),picture(0,i%2?'image/png':'image/webp'))).status,201);
 const face=new FormData();face.append('file',new Blob([Uint8Array.from([137,80,78,71,13,10,26,10,0,0,0,0])],{type:'image/png'}),'photo.png');assert.equal((await h.request('avatar',{...mine,method:'POST',form:face})).status,201);
});

test('ảnh món đồ: có trần theo giờ và theo tài khoản',async()=>{
 const h=harness(),a=await h.register('garmentD'),mine={subject:'garmentD',accountId:a.account.id},post=()=>h.request('garment-photo?id='+crypto.randomUUID(),{...mine,method:'POST',form:picture()});
 assert.equal((await h.request('data',{...mine,method:'PUT',body:{revision:0,changes:consent(true)}})).status,200);
 const fill=(count,at)=>{const add=h.sqlite.prepare('INSERT INTO account_files (id, account_id, object_key, content_type, created_at) VALUES (?, ?, ?, ?, ?)');for(let i=0;i<count;i++){const id=crypto.randomUUID();add.run(id,a.account.id,`garments/${a.account.id}/${id}`,'image/webp',at);}};
 fill(GARMENT_PHOTO_LIMITS.perHour,Date.now()-1000);assert.equal((await post()).status,429);
 h.sqlite.exec("UPDATE account_files SET created_at = 1");assert.equal((await post()).status,201);
 fill(GARMENT_PHOTO_LIMITS.total-GARMENT_PHOTO_LIMITS.perHour-1,1);assert.equal((await post()).status,409);
});
