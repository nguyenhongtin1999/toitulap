import test,{mock} from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {readFileSync,readdirSync} from 'node:fs';
import {handleChecklistAiRequest} from '../server/checklist-ai.ts';
import {CHECKLIST_TEMPLATES} from '../content/checklist-catalog.mjs';
import {answerChecklistItem,emptyChecklists} from '../lib/checklists.mjs';
import {checklistAnalysisSnapshot} from '../lib/checklist-analysis.mjs';
const authority=new Map(),project='isolated-ai-project';let calls=0,provider=async()=>Response.json({status:'completed',output:[{type:'message',content:[{type:'output_text',text:JSON.stringify({summary:'Một việc nhỏ để nhìn lại tuần này.',observations:[{text:'Bạn chưa có khoảng nghỉ phù hợp.',itemIds:['life-pulse-1']}],nextSteps:[{text:'Chọn một khoảng nghỉ ngắn.',itemIds:['life-pulse-1']}]})}]}]});
mock.method(globalThis,'fetch',async(url,options)=>{
 if(String(url).startsWith('https://identitytoolkit.googleapis.com/')){const user=authority.get(JSON.parse(options.body).idToken);return user?Response.json({users:[user]}):Response.json({error:'invalid'},{status:400});}
 assert.equal(url,'https://api.openai.com/v1/responses');assert.equal(options.headers.Authorization,'Bearer isolated-provider-key');
 const request=JSON.parse(options.body);assert.equal(request.store,false);assert.equal(request.text.format.type,'json_schema');assert.equal(request.text.format.strict,true);assert.ok(!request.tools);assert.ok(!request.input.includes('secret-private-profile'));calls++;return provider(request);
});
function token(subject,{provider='google.com',email=`${subject}@example.test`,emailVerified=true}={}){const now=Math.floor(Date.now()/1000),encode=value=>Buffer.from(JSON.stringify(value)).toString('base64url'),value=[encode({alg:'RS256',kid:'isolated'}),encode({aud:project,iss:`https://securetoken.google.com/${project}`,sub:subject,exp:now+3600,iat:now,auth_time:now-1,firebase:{sign_in_provider:provider}}),crypto.randomUUID().replaceAll('-','')].join('.');authority.set(value,{localId:subject,email,emailVerified});return value;}
function harness(){
 const sqlite=new DatabaseSync(':memory:');sqlite.exec('PRAGMA foreign_keys=ON;');for(const file of readdirSync(new URL('../drizzle/',import.meta.url)).filter(file=>file.endsWith('.sql')).sort())sqlite.exec(readFileSync(new URL('../drizzle/'+file,import.meta.url),'utf8'));
 for(const id of ['a','b'])sqlite.prepare('INSERT INTO accounts (id,subject,email,display_name,created_at) VALUES (?,?,?,?,?)').run('account-'+id,'firebase:'+project+':'+id,id+'@example.test','Người '+id,Date.now());
 const prepare=sql=>{let args=[];return {bind(...values){args=values;return this;},async first(){return sqlite.prepare(sql).get(...args)||null;},async run(){return {success:true,meta:sqlite.prepare(sql).run(...args)};}};};
 const env={DB:{prepare},FIREBASE_API_KEY:'isolated-public-key',FIREBASE_PROJECT_ID:project,FIREBASE_AUTH_DOMAIN:project+'.firebaseapp.com',FIREBASE_APP_ID:'isolated',OPENAI_API_KEY:'isolated-provider-key',CHECKLIST_AI_MODEL:'isolated-model',CHECKLIST_AI_ENTITLEMENTS:JSON.stringify({'account-a':{plan:'plus',status:'active',expiresAt:Date.now()+3600000}})};
 const template=CHECKLIST_TEMPLATES.find(t=>t.id==='life-pulse');let state=emptyChecklists();for(const item of template.items)state=answerChecklistItem(state,template,item.id,'no',Date.now(),'run-test');const snapshot=checklistAnalysisSnapshot(template.id,state.runs[0]);
 const request=(path='analyze',{subject='a',accountId='account-a',body={consent:true,snapshot,mode:'live',variant:0},headers={},auth=true,identity={}}={})=>handleChecklistAiRequest(new Request('https://app.test/api/assistant/checklist/'+path,{method:path==='access'?'GET':'POST',headers:{'X-TTL-Request':'1','X-TTL-Account':accountId,Origin:'https://app.test','Content-Type':'application/json',...(auth?{Authorization:'Bearer '+token(subject,identity)}:{}),...headers},...(path==='access'?{}:{body:JSON.stringify(body)})}),env);
 return {sqlite,env,snapshot,request};
}
test('ordinary, expired, forged and wrong-account requests never call AI',async()=>{
 const h=harness(),before=calls;
 assert.equal((await h.request('analyze',{auth:false})).status,401);
 assert.equal((await h.request('analyze',{subject:'b',accountId:'account-b',body:{consent:true,snapshot:h.snapshot,plan:'pro',role:'admin'}})).status,403);
 assert.equal((await h.request('analyze',{subject:'b',accountId:'account-a'})).status,401);
 h.env.CHECKLIST_AI_ENTITLEMENTS=JSON.stringify({'account-a':{plan:'pro',status:'active',expiresAt:Date.now()-1}});assert.equal((await h.request()).status,403);
 assert.equal(calls,before);h.sqlite.close();
});
test('missing provider, non-consent, CSRF and incomplete snapshots do not send data to AI',async()=>{
 const h=harness(),before=calls;
 const access=await (await h.request('access')).json();assert.equal(access.canAnalyze,true);
 h.env.OPENAI_API_KEY='';assert.equal((await (await h.request('access')).json()).mode,'simulated');assert.equal((await h.request()).status,409);h.env.OPENAI_API_KEY='isolated-provider-key';
 assert.equal((await h.request('analyze',{body:{snapshot:h.snapshot}})).status,400);
 assert.equal((await h.request('analyze',{headers:{Origin:'https://other.test'}})).status,403);
 assert.equal((await h.request('analyze',{headers:{'X-TTL-Request':'0'}})).status,403);
 assert.equal((await h.request('analyze',{body:{consent:true,mode:'live',snapshot:{...h.snapshot,items:[]}}})).status,400);
 assert.equal(calls,before);h.sqlite.close();
});
test('verified server-configured Admin has Pro analysis access without a paid grant; forged privileges stay blocked',async()=>{
 const h=harness(),admin={subject:'b',accountId:'account-b'},before=calls;
 h.env.ADMIN_GOOGLE_EMAIL=' B@EXAMPLE.TEST ';h.env.CHECKLIST_AI_ENTITLEMENTS='{}';
 assert.deepEqual(await (await h.request('access',admin)).json(),{plan:'pro',enabled:true,canAnalyze:true,isAdmin:true,mode:'live'});
 assert.deepEqual(await (await h.request('access')).json(),{plan:'free',enabled:true,canAnalyze:false,isAdmin:false,mode:'live'});
 assert.equal((await h.request('analyze',{headers:{'X-TTL-Role':'admin'},body:{consent:true,snapshot:h.snapshot,role:'admin',plan:'pro',avatarFrame:'pro'}})).status,403);
 assert.equal((await h.request('analyze',{...admin,accountId:'account-a'})).status,401);
 for(const identity of [{provider:'password'},{emailVerified:false},{email:'outsider@example.test'}])assert.equal((await h.request('analyze',{...admin,identity})).status,403);
 assert.equal((await h.request('analyze',{...admin,body:{snapshot:h.snapshot}})).status,400);
 assert.equal((await h.request('analyze',{...admin,headers:{Origin:'https://other.test'}})).status,403);
 assert.equal((await h.request('analyze',{...admin,body:{consent:true,mode:'live',snapshot:{...h.snapshot,items:[]}}})).status,400);
 assert.equal(calls,before);assert.equal((await h.request('analyze',admin)).status,200);assert.equal(calls,before+1);
 assert.equal(h.env.CHECKLIST_AI_ENTITLEMENTS,'{}');
 h.env.OPENAI_API_KEY='';assert.deepEqual(await (await h.request('access',admin)).json(),{plan:'pro',enabled:false,canAnalyze:true,isAdmin:true,mode:'simulated'});assert.equal((await h.request('analyze',{...admin,body:{consent:true,mode:'simulated',snapshot:h.snapshot}})).status,200);assert.equal(calls,before+1);
 h.env.OPENAI_API_KEY='isolated-provider-key';h.env.ADMIN_GOOGLE_EMAIL='';assert.equal((await h.request('analyze',admin)).status,403);assert.equal(calls,before+1);h.sqlite.close();
});
test('explicit simulation stays grounded, permits immediate redo and never sends a review to a model',async()=>{
 const h=harness(),before=calls,original=JSON.stringify(h.snapshot);h.env.OPENAI_API_KEY='';
 assert.deepEqual(await (await h.request('access')).json(),{plan:'plus',enabled:false,canAnalyze:true,isAdmin:false,mode:'simulated'});
 const run=variant=>h.request('analyze',{body:{consent:true,mode:'simulated',variant,snapshot:h.snapshot}});
 const first=await (await run(0)).json(),second=await (await run(1)).json();assert.equal(first.mode,'simulated');assert.equal(first.runId,h.snapshot.runId);assert.equal(first.updatedAt,h.snapshot.updatedAt);assert.notEqual(first.analysis.summary,second.analysis.summary);assert.match(first.analysis.summary,/Khoảng nghỉ.*khối lượng việc/);assert.match(first.analysis.summary,/Dời hoặc giảm/);assert.ok(first.analysis.summary.length<=420);assert.deepEqual(first.analysis.nextSteps,[]);assert.equal(calls,before);
 assert.equal(JSON.stringify(h.snapshot),original);assert.equal(h.sqlite.prepare('SELECT COUNT(*) AS n FROM account_data').get().n,0);assert.equal(h.sqlite.prepare('SELECT COUNT(*) AS n FROM checklist_ai_requests').get().n,0);
 assert.equal((await h.request('analyze',{auth:false,body:{consent:true,mode:'simulated',snapshot:h.snapshot}})).status,401);
 assert.equal((await h.request('analyze',{subject:'b',accountId:'account-b',body:{consent:true,mode:'simulated',snapshot:h.snapshot,plan:'pro'}})).status,403);
 assert.equal((await h.request('analyze',{headers:{Origin:'https://other.test'},body:{consent:true,mode:'simulated',snapshot:h.snapshot}})).status,403);
 for(const body of [{mode:'simulated',snapshot:h.snapshot},{consent:true,mode:'simulated',variant:3,snapshot:h.snapshot},{consent:true,mode:'simulated',snapshot:{...h.snapshot,items:[]}}])assert.equal((await h.request('analyze',{body})).status,400);
 h.env.OPENAI_API_KEY='isolated-provider-key';assert.equal((await run(0)).status,409);assert.equal(calls,before);
 h.env.OPENAI_API_KEY='';h.env.CHECKLIST_AI_ENTITLEMENTS=JSON.stringify({'account-a':{plan:'plus',status:'active',expiresAt:Date.now()-1}});assert.equal((await run(0)).status,403);assert.equal(calls,before);h.sqlite.close();
});
test('authorized analysis cites the selected review and leaves all user records untouched',async()=>{
 const h=harness();h.env.CHECKLIST_AI_ENTITLEMENTS=JSON.stringify({'account-a':{plan:'pro',status:'active',expiresAt:Date.now()+3600000}});
 const before=JSON.stringify(h.snapshot),reply=await h.request();assert.equal(reply.status,200);const body=await reply.json();assert.equal(body.runId,h.snapshot.runId);assert.equal(body.updatedAt,h.snapshot.updatedAt);assert.equal(body.analysis.nextSteps[0].itemIds[0],'life-pulse-1');assert.equal(JSON.stringify(h.snapshot),before);
 assert.equal(h.sqlite.prepare('SELECT COUNT(*) AS n FROM account_data').get().n,0);assert.equal(h.sqlite.prepare('SELECT lease_until FROM checklist_ai_requests').get().lease_until,0);
 assert.equal((await h.request()).status,429);h.sqlite.close();
});
test('a durable lease stops concurrent calls and failed/refused/mismatched output is never a fake answer',async()=>{
 const h=harness(),normal=provider;let finish;provider=()=>new Promise(resolve=>{finish=resolve;});const first=h.request();while(!finish)await new Promise(resolve=>setTimeout(resolve,0));
 assert.equal((await h.request()).status,429);finish(await normal());assert.equal((await first).status,200);
 const wrongReply={summary:'Wrong review',observations:[{text:'Bad source',itemIds:['trip-bag-1']}],nextSteps:[]};
 const failures=[Response.json({error:'provider-secret'},{status:500}),Response.json({status:'incomplete'}),Response.json({status:'completed',output:[{type:'message',content:[{type:'refusal'}]}]}),Response.json({status:'completed',output:[{type:'message',content:[{type:'output_text',text:JSON.stringify(wrongReply)}]}]})];
 for(const response of failures){
  h.sqlite.prepare('UPDATE checklist_ai_requests SET requested_at=0').run();provider=async()=>response;const result=await h.request();assert.ok(result.status>=400);const text=await result.text();assert.ok(!text.includes('provider-secret'));assert.ok(!text.includes('Wrong review'));assert.equal(h.sqlite.prepare('SELECT lease_until FROM checklist_ai_requests').get().lease_until,0);
 }
 provider=normal;h.sqlite.close();
});
