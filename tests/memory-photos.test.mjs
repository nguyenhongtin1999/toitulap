import test, { mock } from 'node:test';
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { readFileSync,readdirSync } from 'node:fs';
import { handleAccountRequest } from '../server/account-service.ts';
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


const png=()=>{const form=new FormData();form.append('file',new Blob([Uint8Array.from([137,80,78,71,13,10,26,10,0,0,0,0])],{type:'image/png'}),'photo.png');return form;};
test('memory photos belong to one account, are capped and can be deleted',async()=>{
  const h=harness();const a=await h.register('memA'),b=await h.register('memB');
  assert.equal((await h.request('memory-photo',{method:'POST',form:png()})).status,401);
  const up=await h.request('memory-photo',{subject:'memA',accountId:a.account.id,method:'POST',form:png()});assert.equal(up.status,201);
  const {id}=await up.json();assert.match(id,/^[a-f0-9-]{36}$/);
  assert.ok(h.objects.has(`memories/${a.account.id}/${id}`));
  const got=await h.request(`memory-photo?id=${id}`,{subject:'memA'});assert.equal(got.status,200);assert.equal(got.headers.get('Content-Type'),'image/png');
  assert.equal((await h.request(`memory-photo?id=${id}`,{subject:'memB'})).status,404);
  assert.equal((await h.request(`memory-photo?id=${id}`,{subject:'memB',accountId:b.account.id,method:'DELETE'})).status,404);
  assert.ok(h.objects.has(`memories/${a.account.id}/${id}`));
  const bad=new FormData();bad.append('file',new Blob(['<svg/>'],{type:'image/png'}),'x.png');
  assert.equal((await h.request('memory-photo',{subject:'memA',accountId:a.account.id,method:'POST',form:bad})).status,400);
  // Memory photos do not use up the hourly allowance for avatars.
  for(let i=0;i<20;i++)assert.equal((await h.request('memory-photo',{subject:'memA',accountId:a.account.id,method:'POST',form:png()})).status,201);
  assert.equal((await h.request('avatar',{subject:'memA',accountId:a.account.id,method:'POST',form:png()})).status,201);
  for(let i=0;i<19;i++)await h.request('memory-photo',{subject:'memA',accountId:a.account.id,method:'POST',form:png()});
  assert.equal((await h.request('memory-photo',{subject:'memA',accountId:a.account.id,method:'POST',form:png()})).status,429);
  const del=await h.request(`memory-photo?id=${id}`,{subject:'memA',accountId:a.account.id,method:'DELETE'});assert.equal(del.status,200);
  assert.equal(h.objects.has(`memories/${a.account.id}/${id}`),false);
  assert.equal((await h.request(`memory-photo?id=${id}`,{subject:'memA'})).status,404);
  assert.equal((await h.request('memory-photo?id=../avatars/x',{subject:'memA'})).status,404);
});
