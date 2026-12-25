import test,{mock} from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {COMMUNITY_TERMS_VERSION} from '../server/community-safety.ts';
import {readFileSync,readdirSync} from 'node:fs';
import {handleCommunityRequest} from '../server/community-service.ts';
import {communityDayStart,PRESENCE_TTL_MS} from '../lib/community-activity.mjs';

const identities=new Map(),project='activity-test',base=Date.parse('2026-10-05T04:00:00Z');
let now=base;
mock.method(Date,'now',()=>now);
mock.method(globalThis,'fetch',async(url,options)=>{
 assert.equal(url,'https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=test-key');
 const user=identities.get(JSON.parse(options.body).idToken);
 return user?Response.json({users:[user]}):Response.json({error:'invalid'},{status:400});
});
function harness(){
 now=base;
 const sqlite=new DatabaseSync(':memory:');sqlite.exec('PRAGMA foreign_keys=ON');
 for(const file of readdirSync(new URL('../drizzle/',import.meta.url)).filter(f=>f.endsWith('.sql')).sort())sqlite.exec(readFileSync(new URL(`../drizzle/${file}`,import.meta.url),'utf8'));
 const prepare=sql=>{let args=[];return {bind(...values){args=values;return this;},async first(){return sqlite.prepare(sql).get(...args)||null;},async all(){return {results:sqlite.prepare(sql).all(...args)};},async run(){return {meta:sqlite.prepare(sql).run(...args)};}};};
 const env={DB:{prepare,async batch(statements){sqlite.exec('BEGIN');try{const out=[];for(const s of statements)out.push(await s.run());sqlite.exec('COMMIT');return out;}catch(e){sqlite.exec('ROLLBACK');throw e;}}},FIREBASE_API_KEY:'test-key',FIREBASE_PROJECT_ID:project,FIREBASE_AUTH_DOMAIN:'test.firebaseapp.com',FIREBASE_APP_ID:'test-app'};
 const people={};
 for(const who of ['A','B','C']){
  const id=crypto.randomUUID(),seconds=Math.floor(now/1000),enc=v=>Buffer.from(JSON.stringify(v)).toString('base64url');
  const token=[enc({alg:'RS256',kid:'test'}),enc({aud:project,iss:`https://securetoken.google.com/${project}`,sub:id,exp:seconds+3600,iat:seconds,auth_time:seconds-5,firebase:{sign_in_provider:'google.com'}}),id.replaceAll('-','')].join('.');
  identities.set(token,{localId:id,email:`${who}@example.test`,emailVerified:true,displayName:`Người ${who}`});people[who]={id,token};
  sqlite.prepare('INSERT INTO accounts(id,subject,email,display_name,created_at) VALUES(?,?,?,?,?)').run(id,`firebase:${project}:${id}`,`${who}@example.test`,`Người ${who}`,now);
  sqlite.prepare('INSERT INTO community_terms(account_id,version,accepted_at) VALUES(?,?,?)').run(id,COMMUNITY_TERMS_VERSION,Date.now());
  sqlite.prepare('INSERT INTO community_profiles(account_id,display_name,friend_code,created_at) VALUES(?,?,?,?)').run(id,`Tên ${who}`,id.replaceAll('-','').slice(0,12).toUpperCase(),now);
 }
 async function request(path,who=null,method='GET',body,headers={}){
  const h={'X-TTL-Request':'1',Origin:'https://app.test'};
  if(who){h.Authorization=`Bearer ${people[who].token}`;h['X-TTL-Account']=people[who].id;}
  if(body!==undefined)h['Content-Type']='application/json';Object.assign(h,headers);
  return handleCommunityRequest(new Request(`https://app.test/api/community${path}`,{method,headers:h,body:body===undefined?undefined:JSON.stringify(body)}),env,true);
 }
 const summary=async(who='A')=>{const r=await request('/activity',who);assert.equal(r.status,200);return r.json();};
 const heartbeat=(who,connection,active=true)=>request('/activity/presence',who,'POST',{connectionId:connection,active});
 const friend=(left,right,status='accepted')=>{const [low,high]=[people[left].id,people[right].id].sort();sqlite.prepare('INSERT INTO community_friends(id,low_id,high_id,requester_id,status,created_at) VALUES(?,?,?,?,?,?)').run(crypto.randomUUID(),low,high,people[right].id,status,now);};
 const post=async(who,audience='community',groupId)=>{const r=await request('/posts',who,'POST',{body:'Một chuyện tự lập được chia sẻ.',topic:'Chuyện tự lập',audience,...(groupId?{groupId}:{})});assert.equal(r.status,201);return (await r.json()).id;};
 const group=async(who='A')=>{const r=await request('/groups',who,'POST',{name:'Góc tự lập',description:'Cùng chia sẻ việc nhỏ.'});assert.equal(r.status,201);const {id}=await r.json();return sqlite.prepare('SELECT * FROM community_groups WHERE id=?').get(id);};
 const join=async(who,g)=>{const r=await request('/groups/join',who,'POST',{code:g.join_code});assert.equal(r.status,200);};
 return {sqlite,people,request,summary,heartbeat,friend,post,group,join};
}

test('activity uses authenticated identities, distinct visible sessions and expiry',async()=>{
 const h=harness(),b1=crypto.randomUUID(),b2=crypto.randomUUID(),c1=crypto.randomUUID();h.friend('A','B');h.friend('A','C','pending');
 assert.equal((await h.request('/activity/presence',null,'POST',{connectionId:b1,active:true})).status,401);
 assert.equal((await h.request('/activity/presence','B','POST',{connectionId:b1,active:true},{'X-TTL-Account':h.people.A.id})).status,401);
 assert.equal((await h.request('/activity/presence','B','POST',{connectionId:b1,active:true},{Origin:'https://other.test'})).status,403);
 await h.heartbeat('B',b1);await h.heartbeat('B',b2);await h.heartbeat('C',c1);
 let s=await h.summary();assert.equal(s.friends.total,1);assert.equal(s.friends.active,1);assert.equal(s.friends.people.length,1);assert.equal(s.friends.pending,1);
 await h.heartbeat('B',b1,false);assert.equal((await h.summary()).friends.active,1);
 now+=PRESENCE_TTL_MS;assert.equal((await h.summary()).friends.active,0);
 await h.heartbeat('B',b2);assert.equal((await h.summary()).friends.active,1);
 await h.request('/activity/preferences','B','PUT',{enabled:false});assert.equal((await h.summary()).friends.active,0);
 await h.heartbeat('B',b1);assert.equal(h.sqlite.prepare('SELECT COUNT(*) n FROM community_presence WHERE account_id=?').get(h.people.B.id).n,0);
 await h.request('/activity/preferences','B','PUT',{enabled:true});await h.heartbeat('B',b1);assert.equal((await h.summary()).friends.active,1);
 await h.heartbeat('B',b1,false);assert.equal((await h.summary()).friends.active,0);
 const guest=await h.summary(null);assert.equal(guest.friends,null);assert.deepEqual(guest.groups,[]);assert.equal(guest.profile,null);
 h.sqlite.close();
});

test('group content remains private through feeds, direct links, comments and saves',async()=>{
 const h=harness(),g=await h.group();await h.join('B',g);h.friend('B','C');const id=await h.post('B','group',g.id);
 assert.equal((await h.request('/feed?scope=group&group='+g.id,'C')).status,403);
 assert.equal((await h.request('/feed?scope=group&group='+g.id)).status,401);
 assert.equal((await h.request('/posts','C','POST',{body:'Tentative',topic:'Chuyện tự lập',audience:'group',groupId:g.id})).status,403);
 for(const who of [null,'C']){
  assert.equal((await h.request('/posts/'+id,who)).status,404);
  assert.equal((await h.request('/posts/'+id+'/comments',who)).status,404);
  assert.ok(!(await (await h.request('/feed',who)).json()).posts.some(p=>p.id===id));
 }
 assert.equal((await h.request('/saves','C','PUT',{id:'post:'+id,saved:true})).status,404);
 const joined=await (await h.request('/feed?scope=group&group='+g.id,'A')).json();assert.equal(joined.posts[0].id,id);assert.equal(joined.posts[0].group_name,g.name);
 assert.equal((await h.request('/posts/'+id,'A')).status,200);
 assert.equal((await h.request('/posts/'+id+'/comments','A','POST',{body:'Cùng thử nhé!'})).status,201);
 assert.equal((await (await h.request('/feed?scope=friends','C')).json()).posts.length,0);
 assert.equal((await h.request('/posts/'+id,'B','PATCH',{body:'Nội dung mới.',topic:'Chuyện tự lập',audience:'community'})).status,400);
 h.sqlite.prepare('DELETE FROM accounts WHERE id=?').run(h.people.A.id);
 assert.equal(h.sqlite.prepare('SELECT COUNT(*) n FROM community_groups').get().n,0);assert.equal(h.sqlite.prepare('SELECT COUNT(*) n FROM community_posts WHERE id=?').get(id).n,0);assert.equal(h.sqlite.prepare('SELECT COUNT(*) n FROM community_comments').get().n,0);
 h.sqlite.close();
});

test('group totals count people once and new posts follow the last successful read',async()=>{
 const h=harness(),g1=await h.group(),g2=await h.group();await h.join('B',g1);await h.join('B',g2);
 await h.heartbeat('B',crypto.randomUUID());await h.heartbeat('B',crypto.randomUUID());
 now+=1;await h.post('B','group',g1.id);await h.post('B','group',g2.id);await h.post('A','group',g1.id);
 let s=await h.summary();assert.equal(s.groups_active,1);assert.deepEqual(s.groups.map(g=>g.active),[1,1]);assert.equal(s.groups.reduce((n,g)=>n+g.new_posts,0),2);
 assert.equal((await h.request('/activity/seen','C','PUT',{channel:'group:'+g1.id,at:now})).status,403);
 assert.equal((await h.request('/activity/seen','A','PUT',{channel:'group:'+g1.id,at:now+1})).status,400);
 await h.request('/activity/seen','A','PUT',{channel:'group:'+g1.id,at:now});s=await h.summary();assert.equal(s.groups.find(g=>g.id===g1.id).new_posts,0);
 now+=1;await h.post('B','group',g1.id);await h.request('/activity/seen','A','PUT',{channel:'group:'+g1.id,at:now-2});assert.equal((await h.summary()).groups.find(g=>g.id===g1.id).new_posts,1);
 assert.equal((await h.request('/groups/join','B','POST',{code:g1.join_code})).status,200);assert.equal((await h.summary('B')).groups.length,2);
 h.sqlite.close();
});

test('friends new posts exclude private groups, own posts and future dates',async()=>{
 const h=harness();h.friend('A','B');const g=await h.group('B');await h.join('A',g);
 const early=communityDayStart(now)-1;
 h.sqlite.prepare('INSERT INTO community_posts(id,author_id,audience,topic,body,created_at) VALUES(?,?,?,?,?,?)').run(crypto.randomUUID(),h.people.B.id,'friends','Nhà cửa','Từ hôm qua',early);
 await h.post('B');await h.post('B','friends');await h.post('B','group',g.id);await h.post('A');await h.post('C');
 h.sqlite.prepare('INSERT INTO community_posts(id,author_id,audience,topic,body,created_at) VALUES(?,?,?,?,?,?)').run(crypto.randomUUID(),h.people.B.id,'friends','Nhà cửa','Mốc tương lai',now+1000);
 let s=await h.summary();assert.equal(s.friends.new_posts,2);assert.equal(s.community.new_posts,2);
 await h.request('/activity/seen','A','PUT',{channel:'friends',at:now});assert.equal((await h.summary()).friends.new_posts,0);
 now+=1;await h.post('B','friends');assert.equal((await h.summary()).friends.new_posts,1);
 h.sqlite.close();
});
