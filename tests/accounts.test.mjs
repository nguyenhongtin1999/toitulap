import test, { mock } from 'node:test';
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { readFileSync,readdirSync } from 'node:fs';
import { handleAccountRequest } from '../server/account-service.ts';
import { CHECKLIST_KEY, answerChecklistItem, confirmChecklistRun, emptyChecklists, toggleChecklistItem } from '../lib/checklists.mjs';
import {emptyFinance} from '../lib/everyday.ts';
import {newBudgetDraft,applyBudgetCommand,billRemaining,budgetText} from '../lib/wallet-budget.mjs';
import {emptyCollections,newCollection,newCollectionItem} from '../lib/collections-records.mjs';
import { CHECKLIST_TEMPLATES } from '../content/checklist-catalog.mjs';
import { DEFAULT_HOME_WALLPAPER, HOME_WALLPAPER_KEY } from '../lib/home-wallpapers.mjs';
import {LAUNDRY_RECEIPTS_KEY,emptyLaundryReceipts,addLaundryReceipt,reviewLaundryReceipt} from '../lib/laundry-records.mjs';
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

test('OpenAI headers and fabricated tokens cannot log in to the app',async()=>{
  const h=harness();
  const old=await h.request('session',{headers:{'oai-authenticated-user-id':'A','oai-authenticated-user-email':'A@example.test'}});
  assert.equal((await old.json()).kind,'guest');
  const forged=tokenFor('A');authority.delete(forged);
  assert.equal((await h.request('session',{token:forged})).status,401);
  for(const claims of [{aud:'another-project'},{exp:1},{iss:'https://evil.test'},{auth_time:Date.now()/1000+1000}])assert.equal((await h.request('session',{token:tokenFor('A',claims)})).status,401);
  for(const user of [{disabled:true},{validSince:String(Math.floor(Date.now()/1000)+1)},{localId:'B'}])assert.equal((await h.request('session',{token:tokenFor('A',{},user)})).status,401);
});

test('unverified email is distinct and cannot create an application account',async()=>{
  const h=harness(),token=tokenFor('pending',{firebase:{sign_in_provider:'password'}},{emailVerified:false});
  assert.equal((await (await h.request('session',{token})).json()).kind,'unverified');
  assert.equal((await h.request('register',{token,method:'POST',body:{name:'Chưa xác minh'}})).status,403);
  assert.equal((await h.request('avatar?id=anything',{token})).status,403);
});

test('verified phone and email identities own separate persistent accounts',async()=>{
  const h=harness(),phone=tokenFor('phone',{firebase:{sign_in_provider:'phone'}},{email:'',emailVerified:false,phoneNumber:'+84912345678'});
  const result=await h.request('register',{token:phone,method:'POST',body:{name:'Người điện thoại'}});assert.equal(result.status,201);
  const a=await result.json();assert.equal(a.account.phone,'+84912345678');assert.equal(a.account.email,'');
  const b=await h.register('email');assert.notEqual(a.account.id,b.account.id);
  assert.equal((await (await h.request('session',{token:phone})).json()).account.id,a.account.id);
});

test('verified session cookie protects avatars and logout clears the session',async()=>{
  const h=harness(),token=tokenFor('cookie');
  const login=await h.request('auth-session',{method:'POST',body:{idToken:token}});assert.equal(login.status,200);
  const cookie=login.headers.get('set-cookie');assert.match(cookie,/__Host-ttl-session=/);assert.match(cookie,/HttpOnly; Secure; SameSite=Lax; Max-Age=/);
  const restored=await h.request('session',{headers:{Cookie:cookie.split(';')[0]}});assert.equal((await restored.json()).kind,'unregistered');
  const logout=await h.request('auth-session',{method:'DELETE'});assert.match(logout.headers.get('set-cookie'),/Max-Age=0/);
  assert.equal((await h.request('auth-session',{method:'DELETE',headers:{Origin:'https://evil.test'}})).status,403);
  delete h.env.FIREBASE_API_KEY;
  assert.deepEqual(await (await h.request('auth-config')).json(),{ready:false,firebase:null});
  assert.equal((await h.request('auth-session',{method:'POST',body:{idToken:token}})).status,503);
});

test('guest and verified-but-unregistered visitors are distinct and private APIs deny anonymous users',async()=>{
  const h=harness();const guest=await h.request('session');assert.equal(guest.headers.get('cache-control'),'no-store, private');assert.equal((await guest.json()).kind,'guest');
  const pending=await (await h.request('session',{subject:'A'})).json();assert.equal(pending.kind,'unregistered');assert.equal(pending.data,undefined);
  for(const [path,method] of [['register','POST'],['data','PUT'],['avatar','POST'],['avatar?id=unknown','GET']]){assert.equal((await h.request(path,{method,body:method==='GET'?undefined:{}})).status,401);}
  assert.equal((await h.request('data',{subject:'A',method:'PUT',body:{revision:0,changes:{}}})).status,403);
});

test('registration is durable, idempotent and never trusts a client account id',async()=>{
  const h=harness(),a=await h.register('A',{'ttl-os-completed':'["one"]'});
  const second=await (await h.request('register',{subject:'A',method:'POST',body:{name:'Tên mới',accountId:'someone-else',data:{}}})).json();
  assert.equal(second.account.id,a.account.id);assert.equal(second.data['ttl-os-completed'],'["one"]');
  assert.equal(h.sqlite.prepare('SELECT COUNT(*) AS n FROM accounts').get().n,1);
  const other=await h.register('B');assert.notEqual(other.account.id,a.account.id);assert.equal(other.data['ttl-os-completed'],undefined);
});

test('only the configured verified Google identity receives Admin and can save preview frames',async()=>{
  const h=harness();h.env.ADMIN_GOOGLE_EMAIL='  OWNER@EXAMPLE.TEST  ';
  const owner=await h.register('owner');assert.equal(owner.account.role,'admin');
  const regular=await h.register('regular');assert.equal(regular.account.role,'member');
  const premium=await h.request('data',{subject:'owner',accountId:owner.account.id,method:'PUT',body:{revision:0,role:'admin',changes:{'ttl-os-user-profile':JSON.stringify({name:'Owner',avatarFrame:'pro',role:'admin',plan:'pro'})}}});
  assert.equal(premium.status,200);
  const saved=await premium.json();assert.equal(JSON.parse(saved.data['ttl-os-user-profile']).avatarFrame,'pro');
  assert.equal(JSON.parse(saved.data['ttl-os-user-profile']).role,undefined);
  const restored=await (await h.request('session',{subject:'owner'})).json();
  assert.equal(restored.account.role,'admin');assert.equal(JSON.parse(restored.data['ttl-os-user-profile']).avatarFrame,'pro');

  const spoof=await h.request('data',{subject:'regular',accountId:regular.account.id,method:'PUT',body:{revision:0,role:'admin',changes:{'ttl-os-user-profile':JSON.stringify({name:'Regular',avatarFrame:'pro',role:'admin'})}}});
  assert.equal(spoof.status,200);assert.equal(JSON.parse((await spoof.json()).data['ttl-os-user-profile']).avatarFrame,'none');
  const password=tokenFor('owner',{firebase:{sign_in_provider:'password'}},{email:'owner@example.test'});
  const byPassword=await (await h.request('session',{token:password})).json();
  assert.equal(byPassword.account.role,'member');assert.equal(JSON.parse(byPassword.data['ttl-os-user-profile']).avatarFrame,'none');
  const unverified=tokenFor('owner',{}, {email:'owner@example.test',emailVerified:false});
  assert.equal((await (await h.request('session',{token:unverified})).json()).kind,'unverified');
  delete h.env.ADMIN_GOOGLE_EMAIL;
  assert.equal((await (await h.request('session',{subject:'owner'})).json()).account.role,'member');
});

test('data persists by signed-in owner across sessions and rejects forged owner fields',async()=>{
  const h=harness(),a=await h.register('A'),b=await h.register('B');
  const r=await h.request('data',{subject:'A',accountId:a.account.id,method:'PUT',body:{revision:0,accountId:b.account.id,changes:{'ttl-os-custom-reminders':'["Ghi chú riêng của A"]'}}});assert.equal(r.status,200);
  const restored=await (await h.request('session',{subject:'A'})).json();assert.equal(restored.data['ttl-os-custom-reminders'],'["Ghi chú riêng của A"]');
  assert.equal((await (await h.request('session',{subject:'B'})).json()).data['ttl-os-custom-reminders'],undefined);
  assert.equal((await (await h.request('session')).json()).data,undefined);
  assert.equal((await h.request('data',{subject:'B',accountId:a.account.id,method:'PUT',body:{revision:0,changes:{'ttl-os-completed':'["stale account tab"]'}}})).status,401);
});

test('laundry receipts and partial item returns survive authenticated reload and remain private to their owner',async()=>{
 const h=harness(),a=await h.register('laundry-a');await h.register('laundry-b');
 const id='laundry-cloud-001',draft={shop:'Tiệm gần trọ',pickupDate:'2026-10-20',note:'Tách áo trắng',estimatedTotal:null,items:[{id:'shirts',count:2}]};
 const book=addLaundryReceipt(emptyLaundryReceipts(),draft,id,'2026-10-17T11:00:00.000Z');
 const saved=await h.request('data',{subject:'laundry-a',accountId:a.account.id,method:'PUT',body:{revision:0,changes:{[LAUNDRY_RECEIPTS_KEY]:JSON.stringify(book)}}});assert.equal(saved.status,200);
 const restored=await (await h.request('session',{subject:'laundry-a'})).json();assert.deepEqual(JSON.parse(restored.data[LAUNDRY_RECEIPTS_KEY]),book);
 assert.equal((await (await h.request('session',{subject:'laundry-b'})).json()).data[LAUNDRY_RECEIPTS_KEY],undefined);
 const partial=reviewLaundryReceipt(book,id,{shirts:1},false,'Còn thiếu 1 áo',false);
 assert.equal((await h.request('data',{subject:'laundry-a',accountId:a.account.id,method:'PUT',body:{revision:restored.revision,changes:{[LAUNDRY_RECEIPTS_KEY]:JSON.stringify(partial)}}})).status,200);
 const again=JSON.parse((await (await h.request('session',{subject:'laundry-a'})).json()).data[LAUNDRY_RECEIPTS_KEY]);assert.equal(again.receipts[0].received.shirts,1);assert.equal(again.receipts[0].status,'waiting');
 assert.equal((await h.request('data',{subject:'laundry-b',accountId:a.account.id,method:'PUT',body:{revision:restored.revision,changes:{[LAUNDRY_RECEIPTS_KEY]:JSON.stringify(book)}}})).status,401);
});

test('checklist checks survive a fresh authenticated session and stay private to their account',async()=>{
  const h=harness(),a=await h.register('checklist-a'),b=await h.register('checklist-b');
  const t=CHECKLIST_TEMPLATES[0],at=Date.now();
  let state=toggleChecklistItem(emptyChecklists(),t,t.items[0].id,at,'run-private');
  state=confirmChecklistRun(state,t,at+1);
  const survey=CHECKLIST_TEMPLATES.find(t=>t.kind==='survey');
  for(let i=0;i<survey.items.length;i++)state=answerChecklistItem(state,survey,survey.items[i].id,['yes','no','skip'][i%3],at+i+2,'run-private-survey');
  state=confirmChecklistRun(state,survey,at+10);
  const stored=JSON.stringify(state);
  const response=await h.request('data',{subject:'checklist-a',accountId:a.account.id,method:'PUT',body:{revision:0,changes:{[CHECKLIST_KEY]:stored}}});
  assert.equal(response.status,200);
  assert.deepEqual(JSON.parse((await (await h.request('session',{subject:'checklist-a'})).json()).data[CHECKLIST_KEY]),state);
  assert.equal((await (await h.request('session',{subject:'checklist-b'})).json()).data[CHECKLIST_KEY],undefined);
  assert.equal((await h.request('data',{subject:'checklist-b',accountId:a.account.id,method:'PUT',body:{revision:0,changes:{[CHECKLIST_KEY]:stored}}})).status,401);
  assert.equal((await h.request('data',{subject:'checklist-b',accountId:b.account.id,method:'PUT',body:{revision:0,changes:{[CHECKLIST_KEY]:JSON.stringify({...state,runs:[{...state.runs[0],items:[]}]})}}})).status,400);
});

test('writes reject cross-origin requests and malformed or oversized records',async()=>{
  const h=harness(),a=await h.register('A');const args={subject:'A',accountId:a.account.id,method:'PUT',body:{revision:0,changes:{}}};
  assert.equal((await h.request('data',{...args,headers:{Origin:'https://evil.test'}})).status,403);
  assert.equal((await h.request('data',{...args,headers:{'X-TTL-Request':''}})).status,403);
  assert.equal((await h.request('data',{...args,body:{revision:0,changes:{'ttl-os-completed':'{"bad":true}'}}})).status,400);
  assert.equal((await h.request('data',{...args,body:{revision:0,changes:{'other-user':'data'}}})).status,400);
  assert.equal((await h.request('data',{...args,body:{revision:0,changes:{'ttl-os-completed':'x'.repeat(1_500_000)}}})).status,413);
});

test('stale and concurrent writes return a conflict instead of overwriting saved data',async()=>{
  const h=harness(),a=await h.register('A');
  const save=(text)=>h.request('data',{subject:'A',accountId:a.account.id,method:'PUT',body:{revision:0,changes:{'ttl-os-completed':JSON.stringify([text])}}});
  const results=await Promise.all([save('device-one'),save('device-two')]);assert.deepEqual(results.map(r=>r.status).sort(),[200,409]);
  const winner=await results.find(r=>r.status===200).json(),conflict=await results.find(r=>r.status===409).json();
  assert.equal(conflict.revision,winner.revision);assert.equal(conflict.data['ttl-os-completed'],winner.data['ttl-os-completed']);
});

test('incident follow-ups survive account reload, retain legacy evidence and stay private to their owner',async()=>{
 const h=harness(),a=await h.register('incident-a'),b=await h.register('incident-b');
 const legacy={incidentId:'phone',completedSteps:['Bước đã làm'],contact:'Người đã liên hệ',evidence:'Bằng chứng riêng\nnguyên vẹn',checkpoint:'Ngày mai',safe:false};
 const followup={task:'Hỏi trạng thái khoá SIM',contact:'Nhà mạng',status:'waiting',outcome:'Đã có mã tiếp nhận'};
 const tickets={phone:{...legacy,followup},scam:{...legacy,incidentId:'scam'}};
 const result=await h.request('data',{subject:'incident-a',accountId:a.account.id,method:'PUT',body:{revision:0,changes:{'ttl-os-incident-tickets':JSON.stringify(tickets)}}});assert.equal(result.status,200);
 const own=await (await h.request('session',{subject:'incident-a'})).json();assert.deepEqual(JSON.parse(own.data['ttl-os-incident-tickets']),tickets);
 assert.equal((await (await h.request('session',{subject:'incident-b'})).json()).data['ttl-os-incident-tickets'],undefined);
 assert.equal((await h.request('data',{subject:'incident-b',accountId:a.account.id,method:'PUT',body:{revision:0,changes:{'ttl-os-incident-tickets':JSON.stringify(tickets)}}})).status,401);
 const malformed={...tickets,phone:{...legacy,followup:{...followup,status:'reviewed',outcome:''}}};
 const normalized=await h.request('data',{subject:'incident-a',accountId:a.account.id,method:'PUT',body:{revision:own.revision,changes:{'ttl-os-incident-tickets':JSON.stringify(malformed)}}});assert.equal(normalized.status,200);
 const restored=JSON.parse((await (await h.request('session',{subject:'incident-a'})).json()).data['ttl-os-incident-tickets']);assert.deepEqual(restored.phone,legacy);assert.deepEqual(restored.scam,tickets.scam);
 assert.equal((await (await h.request('session',{subject:'incident-b'})).json()).account.id,b.account.id);
});

test('incident case links persist through authenticated reload and bad optional context does not erase private work',async()=>{
 const h=harness(),a=await h.register('case-a'),b=await h.register('case-b');
 const legacy={incidentId:'rent',completedSteps:['Bước cũ'],contact:'Đầu mối riêng',evidence:'Nội dung riêng nguyên vẹn',checkpoint:'Ngày mai',safe:true};
 const followup={task:'Đối soát khoản cọc còn chờ',contact:'Chủ trọ',status:'waiting',outcome:'Đã xin bảng kê',caseId:'overdue'};
 const tickets={rent:{...legacy,caseId:'before-due',followup},phone:{...legacy,incidentId:'phone'}};
 const saved=await h.request('data',{subject:'case-a',accountId:a.account.id,method:'PUT',body:{revision:0,changes:{'ttl-os-incident-tickets':JSON.stringify(tickets)}}});assert.equal(saved.status,200);
 const own=await (await h.request('session',{subject:'case-a'})).json();assert.deepEqual(JSON.parse(own.data['ttl-os-incident-tickets']),tickets);
 assert.equal((await (await h.request('session',{subject:'case-b'})).json()).data['ttl-os-incident-tickets'],undefined);
 const malformed={...tickets,rent:{...tickets.rent,caseId:'iphone',followup:{...followup,caseId:'android'}}};
 const result=await h.request('data',{subject:'case-a',accountId:a.account.id,method:'PUT',body:{revision:own.revision,changes:{'ttl-os-incident-tickets':JSON.stringify(malformed)}}});assert.equal(result.status,200);
 const restored=JSON.parse((await (await h.request('session',{subject:'case-a'})).json()).data['ttl-os-incident-tickets']);const {caseId,...task}=followup;assert.deepEqual(restored.rent,{...legacy,followup:task});assert.deepEqual(restored.phone,tickets.phone);
 assert.equal((await (await h.request('session',{subject:'case-b'})).json()).account.id,b.account.id);
});

test('guest import is explicit and registration cannot attach another user avatar',async()=>{
  const h=harness();const a=await h.register('A',{'ttl-os-user-profile':JSON.stringify({name:'Guest',avatar:'/api/account/avatar?id=12345678-1234-1234-1234-123456789abc'}),'ttl-os-quick-captures':JSON.stringify([{id:'note1',text:'Tự chọn chuyển',createdAt:'2026-09-24',done:false,promoted:false}])});
  const profile=JSON.parse(a.data['ttl-os-user-profile']);assert.equal(profile.name,'Người A');assert.equal(profile.avatar,'');assert.match(a.data['ttl-os-quick-captures'],/Tự chọn chuyển/);
  const b=await h.register('B');assert.equal(b.data['ttl-os-quick-captures'],undefined);
});

test('avatar bytes and references remain private to the owner',async()=>{
  const h=harness(),a=await h.register('A'),b=await h.register('B');
  const form=new FormData();const png=Uint8Array.from([137,80,78,71,13,10,26,10,0,0,0,0]);form.append('file',new Blob([png],{type:'image/png'}),'avatar.png');
  const uploaded=await h.request('avatar',{subject:'A',accountId:a.account.id,method:'POST',form});assert.equal(uploaded.status,201);
  const {url}=await uploaded.json(),path=url.replace('/api/account/','');
  const own=await h.request(path,{subject:'A'});assert.equal(own.status,200);assert.equal(own.headers.get('cache-control'),'no-store, private');assert.equal((await own.arrayBuffer()).byteLength,png.byteLength);
  assert.equal((await h.request(path,{subject:'B'})).status,404);assert.equal((await h.request(path)).status,401);
  const forged=await h.request('data',{subject:'B',accountId:b.account.id,method:'PUT',body:{revision:0,changes:{'ttl-os-user-profile':JSON.stringify({name:'B',avatar:url})}}});assert.equal(forged.status,400);
  const accepted=await h.request('data',{subject:'A',accountId:a.account.id,method:'PUT',body:{revision:0,changes:{'ttl-os-user-profile':JSON.stringify({name:'A mới',avatar:url})}}});assert.equal(accepted.status,200);
  const reloaded=await (await h.request('session',{subject:'A'})).json();assert.equal(JSON.parse(reloaded.data['ttl-os-user-profile']).avatar,url);assert.equal(reloaded.account.name,'A mới');
  const bad=new FormData();bad.append('file',new Blob(['<svg/>'],{type:'image/png'}),'bad.png');assert.equal((await h.request('avatar',{subject:'A',accountId:a.account.id,method:'POST',form:bad})).status,400);
});

test('uploaded wallpaper survives account reload and its bytes and references stay private',async()=>{
  const h=harness(),a=await h.register('wall-A'),b=await h.register('wall-B');
  const png=Uint8Array.from([137,80,78,71,13,10,26,10,0,0,0,0]),form=new FormData();
  form.append('file',new Blob([png],{type:'image/png'}),'wallpaper.png');
  const uploaded=await h.request('wallpaper',{subject:'wall-A',accountId:a.account.id,method:'POST',form});assert.equal(uploaded.status,201);
  const {url}=await uploaded.json(),path=url.replace('/api/account/','');
  const own=await h.request(path,{subject:'wall-A'});assert.equal(own.status,200);assert.equal(own.headers.get('cache-control'),'no-store, private');assert.equal((await own.arrayBuffer()).byteLength,png.byteLength);
  assert.equal((await h.request(path,{subject:'wall-B'})).status,404);assert.equal((await h.request(path)).status,401);
  assert.equal((await h.request(path.replace('wallpaper','avatar'),{subject:'wall-A'})).status,404);
  const wallpaper={preset:'photo',photo:url};
  const forbidden=await h.request('data',{subject:'wall-B',accountId:b.account.id,method:'PUT',body:{revision:0,changes:{[HOME_WALLPAPER_KEY]:JSON.stringify(wallpaper)}}});assert.equal(forbidden.status,400);
  const saved=await h.request('data',{subject:'wall-A',accountId:a.account.id,method:'PUT',body:{revision:0,changes:{[HOME_WALLPAPER_KEY]:JSON.stringify(wallpaper)}}});assert.equal(saved.status,200);
  const reloaded=await (await h.request('session',{subject:'wall-A'})).json();assert.deepEqual(JSON.parse(reloaded.data[HOME_WALLPAPER_KEY]),wallpaper);
  const stranger=await h.register('wall-import',{[HOME_WALLPAPER_KEY]:JSON.stringify(wallpaper)});assert.deepEqual(JSON.parse(stranger.data[HOME_WALLPAPER_KEY]),DEFAULT_HOME_WALLPAPER);
  const bad=new FormData();bad.append('file',new Blob(['<svg/>'],{type:'image/png'}),'bad.png');assert.equal((await h.request('wallpaper',{subject:'wall-A',accountId:a.account.id,method:'POST',form:bad})).status,400);
  const oversized=new FormData();oversized.append('file',new Blob([new Uint8Array(1_060_000)],{type:'image/png'}),'big.png');assert.equal((await h.request('wallpaper',{subject:'wall-A',accountId:a.account.id,method:'POST',form:oversized,headers:{'Content-Length':'1061000'}})).status,413);
});

test('avatar frames survive account reload, photo changes and guest import without leaking to another account',async()=>{
  const h=harness(),a=await h.register('frame-A',{'ttl-os-user-profile':JSON.stringify({name:'An',avatarFrame:'newcomer'})});
  const b=await h.register('frame-B');
  assert.equal(JSON.parse(a.data['ttl-os-user-profile']).avatarFrame,'newcomer');
  const form=new FormData();form.append('file',new Blob([Uint8Array.from([137,80,78,71,13,10,26,10,0,0,0,0])],{type:'image/png'}),'avatar.png');
  const {url}=await (await h.request('avatar',{subject:'frame-A',accountId:a.account.id,method:'POST',form})).json();
  const save=await h.request('data',{subject:'frame-A',accountId:a.account.id,method:'PUT',body:{revision:0,changes:{'ttl-os-user-profile':JSON.stringify({name:'An',avatar:url,avatarFrame:'aurora'})}}});
  assert.equal(save.status,200);
  const restored=await (await h.request('session',{subject:'frame-A'})).json();
  const profile=JSON.parse(restored.data['ttl-os-user-profile']);
  assert.equal(profile.avatarFrame,'aurora');assert.equal(profile.avatar,url);
  assert.equal(JSON.parse(b.data['ttl-os-user-profile']).avatarFrame,'none');
  const remove=await h.request('data',{subject:'frame-A',accountId:a.account.id,method:'PUT',body:{revision:restored.revision,changes:{'ttl-os-user-profile':JSON.stringify({...profile,avatarFrame:'none'})}}});
  assert.equal(remove.status,200);
  const removed=JSON.parse((await (await h.request('session',{subject:'frame-A'})).json()).data['ttl-os-user-profile']);
  assert.equal(removed.avatarFrame,'none');assert.equal(removed.avatar,url);
});

test('profile writes and stored records cannot grant unavailable paid avatar frames',async()=>{
  const h=harness(),a=await h.register('paid-frame');
  let revision=0;
  for(const avatarFrame of ['plus','pro']) {
    const result=await h.request('data',{subject:'paid-frame',accountId:a.account.id,method:'PUT',body:{revision,plan:'pro',changes:{'ttl-os-user-profile':JSON.stringify({name:'An',avatarFrame,plan:'pro'})}}});
    assert.equal(result.status,200);
    const body=await result.json();revision=body.revision;
    const profile=JSON.parse(body.data['ttl-os-user-profile']);
    assert.equal(profile.avatarFrame,'none');assert.equal(profile.plan,undefined);
  }
});

test('new life-tool records require opt-in, isolate owners and delete on opt-out',async()=>{
  const h=harness(),a=await h.register('life-A'),b=await h.register('life-B');
  const key='ttl-life-writing-v1',consentKey='ttl-life-consent-v1';
  const draft=JSON.stringify({version:1,scenario:'roommate',tone:'gentle',subject:'',impact:'',when:'',draft:'Nội dung riêng A',updatedAt:1});
  const consent=on=>JSON.stringify({version:1,updatedAt:2,packing:false,writing:on,home:false,guides:false});
  const put=(revision,changes)=>h.request('data',{subject:'life-A',accountId:a.account.id,method:'PUT',body:{revision,changes}});
  assert.equal((await put(0,{[key]:draft})).status,400);
  const saved=await put(0,{[key]:draft,[consentKey]:consent(true)});assert.equal(saved.status,200);const data=await saved.json();
  assert.equal((await (await h.request('session',{subject:'life-A'})).json()).data[key],draft);
  assert.equal((await (await h.request('session',{subject:'life-B'})).json()).data[key],undefined);
  assert.equal((await h.request('data',{subject:'life-B',accountId:a.account.id,method:'PUT',body:{revision:data.revision,changes:{[key]:draft}}})).status,401);
  const stopped=await put(data.revision,{[key]:null,[consentKey]:consent(false)});assert.equal(stopped.status,200);const final=await stopped.json();assert.equal(final.data[key],undefined);
  assert.equal((await put(final.revision,{[key]:draft})).status,400);
  assert.notEqual(a.account.id,b.account.id);
});

test('task dates, notes and trash metadata round-trip without accepting malformed new fields',async()=>{
 const h=harness(),a=await h.register('tasks-A');const key='ttl-os-quick-captures';
 const row={id:'task-1',text:'Việc đã chọn',createdAt:'09:30',promoted:true,done:false,dueOn:'2026-09-29',notes:'Kết quả đủ dùng',source:'Dự án riêng',deletedAt:100};
 const put=(revision,record)=>h.request('data',{subject:'tasks-A',accountId:a.account.id,method:'PUT',body:{revision,changes:{[key]:JSON.stringify([record])}}});
 const saved=await put(0,row);assert.equal(saved.status,200);const state=await saved.json();
 assert.deepEqual(JSON.parse((await (await h.request('session',{subject:'tasks-A'})).json()).data[key]),[row]);
 assert.equal((await put(state.revision,{...row,dueOn:'2026-02-31'})).status,400);
 assert.equal((await put(state.revision,{...row,deletedAt:'yes'})).status,400);
 const restored={...row};delete restored.deletedAt;assert.equal((await put(state.revision,restored)).status,200);
});

test('all four everyday groups round-trip with separate consent, reject invalid updates and isolate owners',async()=>{
 const {emptyShopping,emptyFinance,emptyDiary,emptyPantry}=await import('../lib/everyday.ts');
 const h=harness(),a=await h.register('everyday-A');await h.register('everyday-B');
 const groups={shopping:emptyShopping(),finance:emptyFinance(),diary:emptyDiary(),pantry:emptyPantry()};
 const preference={version:1,updatedAt:1,packing:false,writing:false,home:false,guides:false};
 const put=(revision,changes)=>h.request('data',{subject:'everyday-A',accountId:a.account.id,method:'PUT',body:{revision,changes}});
 for(const [group,value] of Object.entries(groups))assert.equal((await put(0,{['ttl-life-'+group+'-v1']:JSON.stringify(value)})).status,400);
 const changes={'ttl-life-consent-v1':JSON.stringify({...preference,shopping:true,finance:true,diary:true,pantry:true}),...Object.fromEntries(Object.entries(groups).map(([group,value])=>['ttl-life-'+group+'-v1',JSON.stringify(value)]))};
 const saved=await put(0,changes);assert.equal(saved.status,200);const state=await saved.json();
 const data=(await (await h.request('session',{subject:'everyday-A'})).json()).data;
 for(const [key,value] of Object.entries(changes))assert.equal(data[key],value);
 const other=(await (await h.request('session',{subject:'everyday-B'})).json()).data;assert.equal(other['ttl-life-diary-v1'],undefined);
 assert.equal((await put(state.revision,{'ttl-life-finance-v1':JSON.stringify({...groups.finance,balance:'-100'})})).status,400);
 assert.equal((await put(state.revision-1,{'ttl-life-shopping-v1':JSON.stringify(groups.shopping)})).status,409);
 const stopped=await put(state.revision,{'ttl-life-consent-v1':JSON.stringify(preference),...Object.fromEntries(Object.keys(groups).map(g=>['ttl-life-'+g+'-v1',null]))});assert.equal(stopped.status,200);
 for(const group of Object.keys(groups))assert.equal((await stopped.clone().json()).data['ttl-life-'+group+'-v1'],undefined);
});

test('moving and archived packing persist under their own consent and stay private between accounts',async()=>{
 const {emptyMoving,newRoom}=await import('../lib/moving.ts');const {emptyPacking,resolvePacking,DEFAULT_CONTEXT}=await import('../lib/life-tools.ts');const {archivePacking}=await import('../lib/packing-trips.mjs');
 const h=harness(),a=await h.register('move-A');await h.register('move-B');const r={...newRoom(),name:'Phòng riêng'};
 const moving=JSON.stringify({...emptyMoving(),rooms:[r],selected:r.id}),packing=JSON.stringify(archivePacking({...emptyPacking(),items:resolvePacking(DEFAULT_CONTEXT)},'trip',100));
 const consent={version:1,updatedAt:1,packing:true,writing:false,home:false,guides:false,shopping:false,finance:false,diary:false,pantry:false};
 const put=(revision,changes)=>h.request('data',{subject:'move-A',accountId:a.account.id,method:'PUT',body:{revision,changes}});
 assert.equal((await put(0,{'ttl-life-moving-v1':moving,'ttl-life-consent-v1':JSON.stringify(consent)})).status,400);
 const saved=await put(0,{'ttl-life-moving-v1':moving,'ttl-life-packing-v1':packing,'ttl-life-consent-v1':JSON.stringify({...consent,moving:true})});assert.equal(saved.status,200);const state=await saved.json();
 const again=(await (await h.request('session',{subject:'move-A'})).json()).data;assert.equal(again['ttl-life-moving-v1'],moving);assert.equal(again['ttl-life-packing-v1'],packing);
 const other=(await (await h.request('session',{subject:'move-B'})).json()).data;assert.equal(other['ttl-life-moving-v1'],undefined);assert.equal(other['ttl-life-packing-v1'],undefined);
 assert.equal((await put(state.revision,{'ttl-life-moving-v1':JSON.stringify({...emptyMoving(),selected:'missing'})})).status,400);
 const stopped=await put(state.revision,{'ttl-life-moving-v1':null,'ttl-life-consent-v1':JSON.stringify({...consent,moving:false})});assert.equal(stopped.status,200);const final=await stopped.json();assert.equal(final.data['ttl-life-moving-v1'],undefined);assert.equal(final.data['ttl-life-packing-v1'],packing);
});

test('clothing wardrobe and saved outfits round-trip only after explicit consent and remain owner-private',async()=>{
 const {emptyClothing}=await import('../lib/clothing-records.mjs');
 const h=harness(),a=await h.register('clothing-A');await h.register('clothing-B');
 const key='ttl-life-clothing-v1',state={...emptyClothing(),name:'Cà phê cuối tuần',wardrobe:{'tee-white':'ready','shirt-blue':'laundry'}};
 state.personal=[{id:'own-my-shirt',slot:'top',name:'Sơ mi của tôi',color:'Xanh',hex:'#a7cbe4',note:'',image:'data:image/jpeg;base64,/9j/AA=='}];
 state.wardrobe['own-my-shirt']='ready';state.selection={...state.selection,top:'own-my-shirt'};
 state.boards=[{id:'weekend',name:'Bộ cuối tuần',note:'Mang giày quen',occasion:'Đi chơi',selection:state.selection,day:'2026-10-17'}];
 const pref={version:1,updatedAt:1,packing:false,writing:false,home:false,guides:false,clothing:false};
 const put=(revision,changes)=>h.request('data',{subject:'clothing-A',accountId:a.account.id,method:'PUT',body:{revision,changes}});
 assert.equal((await put(0,{[key]:JSON.stringify(state)})).status,400);
 const saved=await put(0,{[key]:JSON.stringify(state),'ttl-life-consent-v1':JSON.stringify({...pref,clothing:true})});assert.equal(saved.status,200);const data=await saved.json();
 const reopened=(await (await h.request('session',{subject:'clothing-A'})).json()).data;assert.deepEqual(JSON.parse(reopened[key]),state);
 const other=(await (await h.request('session',{subject:'clothing-B'})).json()).data;assert.equal(other[key],undefined);
 assert.equal((await put(data.revision-1,{[key]:JSON.stringify(state)})).status,409);
 assert.equal((await put(data.revision,{[key]:JSON.stringify({...state,wardrobe:{'tee-white':'made-up'}})})).status,400);
 const stopped=await put(data.revision,{[key]:null,'ttl-life-consent-v1':JSON.stringify(pref)});assert.equal(stopped.status,200);assert.equal((await stopped.json()).data[key],undefined);
});

test('pet profiles round-trip with their own opt-in, owner isolation, stale protection and scoped opt-out',async()=>{
 const {emptyPets,newPet,savePetProfile,savePetIdentity,savePetExtra,savePetBudget,togglePetGuide,togglePetPlan}=await import('../lib/pet-care.mjs');
 const {emptyMoving}=await import('../lib/moving.ts');
 const h=harness(),a=await h.register('pet-A');await h.register('pet-B');
 const key='ttl-life-pets-v1';let state=savePetProfile(emptyPets(),{...newPet(),name:'Mướp',vetPhone:'0901234567'},Date.now());
 const stamp=Date.now(),day=(await import('../lib/quick-start.mjs')).vietnamNow(new Date(stamp)).day;
 state=savePetExtra(state,'observations',{id:'obs',petId:state.selected,day,at:stamp,weight:'4.2',appetite:'usual',energy:'quiet',note:'Ghi chú riêng'},stamp);
 state=savePetExtra(state,'memories',{id:'memory',petId:state.selected,day,title:'Điều muốn nhớ',note:'Riêng của bé',kind:'first',sticker:'heart'},stamp);
 state=savePetBudget(state,{petId:state.selected,month:day.slice(0,7),amount:'450000'},stamp);
 state=togglePetPlan(state,state.selected,'welcome','place',stamp);state=togglePetGuide(state,'cat-carrier',stamp);
 const sharp=(await import('sharp')).default;
 const photo='data:image/jpeg;base64,'+(await sharp({create:{width:144,height:192,channels:3,background:'#f3c6d2'}}).jpeg().toBuffer()).toString('base64');
 state=savePetIdentity(state,state.selected,{photo,theme:'night',features:'Đốm lông riêng',status:'memorial',memorialDay:day,tribute:'Luôn ở lại'},Date.now());
 const pref={version:1,updatedAt:Date.now(),packing:false,writing:false,home:false,guides:false,finance:true,moving:true};
 const moving=JSON.stringify(emptyMoving()),put=(revision,changes)=>h.request('data',{subject:'pet-A',accountId:a.account.id,method:'PUT',body:{revision,changes}});
 assert.equal((await put(0,{[key]:JSON.stringify(state),'ttl-life-consent-v1':JSON.stringify(pref)})).status,400);
 const saved=await put(0,{[key]:JSON.stringify(state),'ttl-life-moving-v1':moving,'ttl-life-consent-v1':JSON.stringify({...pref,pets:true})});assert.equal(saved.status,200);const data=await saved.json();
 const reopened=(await (await h.request('session',{subject:'pet-A'})).json()).data;assert.deepEqual(JSON.parse(reopened[key]),state);
 const other=(await (await h.request('session',{subject:'pet-B'})).json()).data;assert.equal(other[key],undefined);
 assert.equal((await h.request('data',{subject:'pet-B',accountId:a.account.id,method:'PUT',body:{revision:data.revision,changes:{[key]:JSON.stringify(state)}}})).status,401);
 assert.equal((await put(0,{[key]:JSON.stringify(state)})).status,409);
 assert.equal((await put(data.revision,{[key]:JSON.stringify({...state,selected:'missing'})})).status,400);
 const stopped=await put(data.revision,{[key]:null,'ttl-life-consent-v1':JSON.stringify({...pref,pets:false})});assert.equal(stopped.status,200);const final=await stopped.json();assert.equal(final.data[key],undefined);assert.equal(final.data['ttl-life-moving-v1'],moving);
});

test('pet premium grants are authenticated, tiered, time bounded and cannot be granted by a profile or Admin role',async()=>{
 const {emptyPets,newPet,savePetProfile,savePetIdentity}=await import('../lib/pet-care.mjs');
 const h=harness(),a=await h.register('pet-paid'),key='ttl-life-pets-v1';
 let state=savePetProfile(emptyPets(),{...newPet(),name:'Mướp'},Date.now());
 const consent=JSON.stringify({version:1,updatedAt:Date.now(),packing:false,writing:false,home:false,guides:false,pets:true});
 const put=(s,revision=0,extra={})=>h.request('data',{subject:'pet-paid',accountId:a.account.id,method:'PUT',body:{revision,plan:'pro',role:'admin',membership:{plan:'pro',expiresAt:Date.now()+1e8},changes:{[key]:JSON.stringify(s),'ttl-life-consent-v1':consent},...extra}});
 const premium=savePetIdentity(state,state.selected,{theme:'platinum'},Date.now());assert.equal((await put(premium)).status,403);
 const initial=await (await h.request('session',{subject:'pet-paid'})).json();assert.deepEqual(initial.membership,{plan:'free',expiresAt:0});
 h.env.CHECKLIST_AI_ENTITLEMENTS=JSON.stringify({[a.account.id]:{plan:'plus',status:'active',expiresAt:Date.now()+600000}});
 const plus=await (await h.request('session',{subject:'pet-paid'})).json();assert.equal(plus.membership.plan,'plus');assert.equal(plus.account.role,'member');
 let response=await put(premium);assert.equal(response.status,200);let data=await response.json();assert.equal(data.membership.plan,'plus');
 state=savePetIdentity(premium,state.selected,{theme:'noir'},Date.now());assert.equal((await put(state,data.revision)).status,403);
 h.env.CHECKLIST_AI_ENTITLEMENTS=JSON.stringify({[a.account.id]:{plan:'pro',status:'active',expiresAt:Date.now()+600000}});
 response=await put(state,data.revision);assert.equal(response.status,200);data=await response.json();assert.equal(JSON.parse(data.data[key]).pets[0].identity.theme,'noir');
 h.env.CHECKLIST_AI_ENTITLEMENTS=JSON.stringify({[a.account.id]:{plan:'pro',status:'active',expiresAt:Date.now()-1}});
 const expired=await (await h.request('session',{subject:'pet-paid'})).json();assert.equal(expired.membership.plan,'free');assert.equal(JSON.parse(expired.data[key]).pets[0].identity.theme,'noir');
 state=savePetIdentity(state,state.selected,{bio:'Vẫn được sửa và chăm bé'},Date.now());response=await put(state,data.revision);assert.equal(response.status,200);data=await response.json();assert.equal(data.membership.plan,'free');
 assert.equal((await put(savePetIdentity(state,state.selected,{theme:'platinum'},Date.now()),data.revision)).status,403);
 response=await put(savePetIdentity(state,state.selected,{theme:'rose'},Date.now()),data.revision);assert.equal(response.status,200);
 const admin=harness();admin.env.ADMIN_GOOGLE_EMAIL='pet-admin@example.test';const owner=await admin.register('pet-admin');assert.equal(owner.account.role,'admin');
 assert.equal((await admin.request('data',{subject:'pet-admin',accountId:owner.account.id,method:'PUT',body:{revision:0,changes:{[key]:JSON.stringify(premium),'ttl-life-consent-v1':consent}}})).status,403);
});

test('registration cannot import a locked pet finish by submitting a paid plan claim',async()=>{
 const {emptyPets,newPet,savePetProfile,savePetIdentity}=await import('../lib/pet-care.mjs');const h=harness();let s=savePetProfile(emptyPets(),{...newPet(),name:'Bông'},Date.now());s=savePetIdentity(s,s.selected,{theme:'noir'},Date.now());
 const data={'ttl-life-pets-v1':JSON.stringify(s),'ttl-life-consent-v1':JSON.stringify({version:1,updatedAt:Date.now(),packing:false,writing:false,home:false,guides:false,pets:true})};
 const response=await h.request('register',{subject:'import-premium',method:'POST',body:{name:'Người dùng',plan:'pro',data}});assert.equal(response.status,403);assert.equal((await (await h.request('session',{subject:'import-premium'})).json()).kind,'unregistered');
});


test('wallet plans, refunds, linked tasks and private PDF receipts survive fresh authenticated sessions without crossing owners',async()=>{
 const h=harness(),a=await h.register('wallet-a'),b=await h.register('wallet-b'),day='2026-10-27';let finance=emptyFinance(),seq=0;
 const run=(type,payload={})=>finance=applyBudgetCommand(finance,{type,id:'cloud-'+(++seq),at:seq,expectedRevision:finance.budget?.revision||0,...payload});
 const draft=newBudgetDraft(finance,day,null,'cloud-cycle');draft.sourceVnd=6000000;draft.endDate='2026-11-25';draft.envelopes.forEach(e=>e.plannedVnd=1000000);run('apply',{draft,excludesFund:true});
 run('line',{line:{id:'cloud-rent',title:'Tiền nhà riêng',amountVnd:1000000,dueDate:day,envelopeId:draft.envelopes[1].id}});run('pay',{lineId:'cloud-rent',amountVnd:500000,day});const expense=finance.lines.find(l=>l.paymentFor);run('refund',{expenseId:expense.id,amountVnd:100000,day});run('review',{text:'Ghi chú chỉ của chủ Ví'});run('document',{title:'Bản PDF riêng',text:budgetText(finance)});
 const note=finance.budget.notes[0],doc=finance.budget.documents[0],collections={...emptyCollections(),folders:[newCollection({id:'private-notes',name:'Nhìn lại kỳ',presentation:'notes',items:[newCollectionItem({id:'ref-note',kind:'record',refId:'wallet-review',runId:note.id,title:note.title})]}),newCollection({id:'private-files',name:'Tệp kế hoạch',presentation:'files',items:[newCollectionItem({id:'ref-pdf',kind:'record',refId:'wallet-document',runId:doc.id,title:doc.title})]})]};
 const tasks=[{id:'cloud-task',text:'Đối chiếu tiền nhà',createdAt:'18:00',promoted:true,done:false,dueOn:day,wallet:{cycleId:'cloud-cycle',lineId:'cloud-rent'}}],consent={version:1,updatedAt:1,packing:false,writing:false,home:false,guides:false,finance:true};
 const changes={'ttl-life-consent-v1':JSON.stringify(consent),'ttl-life-finance-v1':JSON.stringify(finance),'ttl-os-quick-captures':JSON.stringify(tasks),'ttl-os-collections-v1':JSON.stringify(collections)};
 const saved=await h.request('data',{subject:'wallet-a',accountId:a.account.id,method:'PUT',body:{revision:0,changes}});assert.equal(saved.status,200);const receipt=await saved.json();
 const deviceTwo=await (await h.request('session',{subject:'wallet-a'})).json();assert.deepEqual(deviceTwo.data,receipt.data);const restored=JSON.parse(deviceTwo.data['ttl-life-finance-v1']);assert.equal(billRemaining(restored,restored.lines.find(l=>l.id==='cloud-rent')),600000);assert.deepEqual(restored.budget.documents[0],doc);assert.deepEqual(restored.budget.notes[0],note);assert.deepEqual(JSON.parse(deviceTwo.data['ttl-os-quick-captures']),tasks);assert.equal(JSON.parse(deviceTwo.data['ttl-os-collections-v1']).folders.length,2);
 const other=await (await h.request('session',{subject:'wallet-b'})).json();assert.equal(other.data['ttl-life-finance-v1'],undefined);assert.equal(other.data['ttl-os-collections-v1'],undefined);
 assert.equal((await h.request('data',{subject:'wallet-b',accountId:a.account.id,method:'PUT',body:{revision:deviceTwo.revision,changes}})).status,401);
 assert.equal((await h.request('data',{subject:'wallet-a',accountId:a.account.id,method:'PUT',body:{revision:0,changes:{'ttl-life-finance-v1':JSON.stringify({...finance,balance:'1'})}}})).status,409);
 assert.deepEqual(JSON.parse((await (await h.request('session',{subject:'wallet-a'})).json()).data['ttl-life-finance-v1']),finance);
 const broken=structuredClone(finance);broken.lines.find(l=>l.kind==='refund').refundFor='not-the-expense';assert.equal((await h.request('data',{subject:'wallet-a',accountId:a.account.id,method:'PUT',body:{revision:deviceTwo.revision,changes:{'ttl-life-finance-v1':JSON.stringify(broken)}}})).status,400);
 assert.notEqual(a.account.id,b.account.id);
});

test('app native (https://localhost, capacitor://localhost) gọi API bằng token, không bằng cookie', async () => {
  const { nativePreflight, withNativeCors, nativeBearerRequest } = await import('../server/native-cors.ts');
  const h = harness();
  for (const origin of ['https://localhost', 'capacitor://localhost']) {
    const subject = 'N' + origin.length;
    const created = await h.request('register', { subject, method: 'POST', body: { name: 'Người native', data: {} }, headers: { Origin: origin, 'Sec-Fetch-Site': 'cross-site' } });
    assert.equal(created.status, 201, origin);
  }
  // Không có token thì không được thay đổi dữ liệu, kể cả từ nguồn native.
  assert.equal((await h.request('auth-session', { method: 'DELETE', headers: { Origin: 'https://localhost', 'Sec-Fetch-Site': 'cross-site' } })).status, 403);
  // Nguồn lạ vẫn bị chặn dù có token.
  assert.equal((await h.request('register', { subject: 'EVIL', method: 'POST', body: { name: 'x', data: {} }, headers: { Origin: 'https://evil.test' } })).status, 403);
  const pre = nativePreflight(new Request('https://app.test/api/account/data', { method: 'OPTIONS', headers: { Origin: 'https://localhost' } }));
  assert.equal(pre.status, 204);
  assert.equal(pre.headers.get('Access-Control-Allow-Origin'), 'https://localhost');
  assert.match(pre.headers.get('Access-Control-Allow-Headers'), /Authorization/);
  assert.equal(pre.headers.get('Access-Control-Allow-Credentials'), null);
  assert.equal(nativePreflight(new Request('https://app.test/api/account/data', { method: 'OPTIONS', headers: { Origin: 'https://evil.test' } })), null);
  assert.equal(nativePreflight(new Request('https://app.test/quan-tri', { method: 'OPTIONS', headers: { Origin: 'https://localhost' } })), null);
  const wrapped = withNativeCors(new Request('https://app.test/api/community/feed', { headers: { Origin: 'capacitor://localhost' } }), Response.json({ ok: true }));
  assert.equal(wrapped.headers.get('Access-Control-Allow-Origin'), 'capacitor://localhost');
  assert.equal(withNativeCors(new Request('https://app.test/api/community/feed', { headers: { Origin: 'https://evil.test' } }), Response.json({})).headers.get('Access-Control-Allow-Origin'), null);
  assert.equal(nativeBearerRequest(new Request('https://app.test/', { headers: { Origin: 'https://localhost', Authorization: 'Bearer a.b.c' } })), true);
  assert.equal(nativeBearerRequest(new Request('https://app.test/', { headers: { Origin: 'https://localhost', Cookie: '__Host-ttl-session=a.b.c' } })), false);
});
