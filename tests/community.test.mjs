import test,{mock} from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {COMMUNITY_TERMS_VERSION} from '../server/community-safety.ts';
import {readFileSync,readdirSync} from 'node:fs';
import {handleCommunityRequest} from '../server/community-service.ts';
import {communityPost,feedCursor,shufflePairs} from '../lib/explore-feed.mjs';

const identities=new Map(),project='community-test';
mock.method(globalThis,'fetch',async(url,options)=>{
 assert.equal(url,'https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=test-key');
 const user=identities.get(JSON.parse(options.body).idToken);return user?Response.json({users:[user]}):Response.json({error:'invalid'},{status:400});
});
function harness(){
 const sqlite=new DatabaseSync(':memory:');sqlite.exec('PRAGMA foreign_keys=ON');
 for(const file of readdirSync(new URL('../drizzle/',import.meta.url)).filter(f=>f.endsWith('.sql')).sort())sqlite.exec(readFileSync(new URL(`../drizzle/${file}`,import.meta.url),'utf8'));
 const prepare=sql=>{let args=[];return {bind(...values){args=values;return this;},async first(){return sqlite.prepare(sql).get(...args)||null;},async all(){return {results:sqlite.prepare(sql).all(...args)};},async run(){return {meta:sqlite.prepare(sql).run(...args)};}};};
 const env={DB:{prepare,async batch(statements){sqlite.exec('BEGIN');try{const out=[];for(const s of statements)out.push(await s.run());sqlite.exec('COMMIT');return out;}catch(e){sqlite.exec('ROLLBACK');throw e;}}},FIREBASE_API_KEY:'test-key',FIREBASE_PROJECT_ID:project,FIREBASE_AUTH_DOMAIN:'test.firebaseapp.com',FIREBASE_APP_ID:'test-app'};
 const people={};
 for(const who of ['A','B','C']){
  const id=crypto.randomUUID(),now=Math.floor(Date.now()/1000),enc=v=>Buffer.from(JSON.stringify(v)).toString('base64url');
  const token=[enc({alg:'RS256',kid:'test'}),enc({aud:project,iss:`https://securetoken.google.com/${project}`,sub:who,exp:now+3600,iat:now,auth_time:now-5,firebase:{sign_in_provider:'google.com'}}),id.replaceAll('-','')].join('.');
  identities.set(token,{localId:who,email:`${who}@example.test`,emailVerified:true,displayName:`Người ${who}`});people[who]={id,token};
  sqlite.prepare('INSERT INTO accounts(id,subject,email,display_name,created_at) VALUES(?,?,?,?,?)').run(id,`firebase:${project}:${who}`,`${who}@example.test`,`Người ${who}`,Date.now());
  sqlite.prepare('INSERT INTO community_terms(account_id,version,accepted_at) VALUES(?,?,?)').run(id,COMMUNITY_TERMS_VERSION,Date.now());
 }
 async function request(path,who=null,method='GET',body,headers={}){
  const h={'X-TTL-Request':'1',Origin:'https://app.test'};if(who){h.Authorization=`Bearer ${people[who].token}`;h['X-TTL-Account']=people[who].id;}if(body!==undefined)h['Content-Type']='application/json';Object.assign(h,headers);
  return handleCommunityRequest(new Request(`https://app.test/api/community${path}`,{method,headers:h,body:body===undefined?undefined:JSON.stringify(body)}),env,true);
 }
 async function profile(who){const r=await request('/profile',who,'POST',{name:`Tên cộng đồng ${who}`});assert.equal(r.status,200);return (await r.json()).profile;}
 async function post(who,audience='community',body='Một câu chuyện tự lập.'){const r=await request('/posts',who,'POST',{body,audience,topic:'Chuyện tự lập'});assert.equal(r.status,201);return (await r.json()).id;}
 const feed=async(who=null,scope='all')=>(await (await request(`/feed?scope=${scope}`,who)).json());
 return {sqlite,env,people,request,profile,post,feed};
}
test('real identity, current account and origin are required for community writes',async()=>{
 const h=harness();
 assert.equal((await h.request('/profile',null,'POST',{name:'Guest'})).status,401);
 assert.equal((await h.request('/profile','A','POST',{name:'Fake'},{'X-TTL-Account':h.people.B.id})).status,401);
 assert.equal((await h.request('/profile','A','POST',{name:'Cross'},{Origin:'https://evil.test'})).status,403);
 assert.equal((await h.request('/profile','A','POST',{name:'Cross'},{'X-TTL-Request':'0'})).status,403);
 assert.equal((await h.request('/feed?scope=friends')).status,401);
 assert.equal((await h.request('/posts','A','POST',{body:'Chưa có tên',topic:'Nhà cửa',audience:'community'})).status,409);
 const p=await h.profile('A');assert.equal(p.display_name,'Tên cộng đồng A');assert.equal(p.email,undefined);assert.equal(p.phone,undefined);
 const changed=await (await h.request('/profile','A','POST',{name:'Tên mới'})).json();assert.equal(changed.profile.friend_code,p.friend_code);
});
test('own timeline requires the signed-in owner and returns real visible post, friend and group totals',async()=>{
 const h=harness(),a=await h.profile('A');await h.profile('B');await h.profile('C');
 assert.equal((await h.request('/feed?scope=mine')).status,401);
 assert.equal((await h.request('/feed?scope=mine',null,'GET',undefined,{'X-TTL-Account':h.people.A.id})).status,401);
 const publicId=await h.post('A'),friendId=await h.post('A','friends');await h.post('B');
 const group=(await(await h.request('/groups','A','POST',{name:'Nhà của mình',description:'Cùng chia sẻ'})).json()).id;
 const groupId=(await(await h.request('/posts','A','POST',{body:'Một việc trong nhóm',audience:'group',topic:'Nhà cửa',groupId:group})).json()).id;
 await h.request('/friends','B','POST',{action:'request',code:a.friend_code});await h.request('/friends','C','POST',{action:'request',code:a.friend_code});
 const invitation=(await(await h.request('/friends','A')).json()).friends.find(f=>f.account_id===h.people.B.id);
 await h.request('/friends','A','POST',{action:'accept',id:invitation.id});
 const mine=await h.feed('A','mine');assert.deepEqual(new Set(mine.posts.map(p=>p.id)),new Set([publicId,friendId,groupId]));
 assert.deepEqual(mine.stats,{posts:3,friends:1,groups:1});assert.equal(mine.profile.account_id,h.people.A.id);
 const b=await h.feed('B','mine');assert.equal(b.posts.length,1);assert.ok(b.posts.every(p=>p.author_id===h.people.B.id));
 assert.deepEqual((await(await h.request('/feed?scope=mine&author='+h.people.B.id,'A')).json()).stats,mine.stats);
 h.sqlite.prepare('DELETE FROM community_group_members WHERE group_id=? AND account_id=?').run(group,h.people.A.id);
 const after=await h.feed('A','mine');assert.equal(after.posts.some(p=>p.id===groupId),false);assert.deepEqual(after.stats,{posts:2,friends:1,groups:0});
 assert.equal((await h.feed()).stats,undefined);
});
test('own timeline pagination counts the entire visible history and excludes other authors and future records',async()=>{
 const h=harness();await h.profile('A');await h.profile('B');const at=Date.now()-1000;
 for(let i=0;i<26;i++)h.sqlite.prepare('INSERT INTO community_posts(id,author_id,audience,topic,body,created_at) VALUES(?,?,?,?,?,?)').run(crypto.randomUUID(),h.people.A.id,'friends','Nhà cửa',`Việc ${i}`,at);
 await h.post('B');h.sqlite.prepare('INSERT INTO community_posts(id,author_id,audience,topic,body,created_at) VALUES(?,?,?,?,?,?)').run(crypto.randomUUID(),h.people.A.id,'community','Nhà cửa','Chưa đến lúc',Date.now()+600000);
 const first=await h.feed('A','mine');assert.equal(first.posts.length,24);assert.equal(first.stats.posts,26);assert.ok(first.next);
 const second=await(await h.request('/feed?scope=mine&before='+encodeURIComponent(first.next),'A')).json();assert.equal(second.posts.length,2);assert.equal(second.stats.posts,26);
 assert.equal(new Set([...first.posts,...second.posts].map(p=>p.id)).size,26);assert.equal(second.next,null);
});
test('editing a grouped post from the own timeline preserves its audience, group and access boundaries',async()=>{
 const h=harness();await h.profile('A');await h.profile('B');
 const group=(await(await h.request('/groups','A','POST',{name:'Góc học',description:''})).json()).id;
 await h.request('/posts','A','POST',{body:'Một phiên học nhỏ',audience:'group',topic:'Chuyện tự lập',groupId:group});
 const post=(await h.feed('A','mine')).posts[0];assert.equal(post.group_id,group);
 const patch={body:'Đã bổ sung nội dung',audience:post.audience,topic:post.topic,groupId:post.group_id};
 assert.equal((await h.request('/posts/'+post.id,'A','PATCH',patch)).status,200);
 assert.equal((await h.feed('A','mine')).posts[0].body,patch.body);
 assert.equal((await h.request('/posts/'+post.id,'A','PATCH',{...patch,audience:'community'})).status,400);
 assert.equal((await h.request('/posts/'+post.id,'B','PATCH',patch)).status,404);
});
test('friend posts stay private while pending; accept and unfriend change access immediately',async()=>{
 const h=harness(),a=await h.profile('A'),b=await h.profile('B');await h.profile('C');
 const publicId=await h.post('A'),privateId=await h.post('A','friends','Chỉ dành cho bạn bè.');
 assert.deepEqual((await h.feed()).posts.map(p=>p.id),[publicId]);
 assert.equal((await h.request(`/posts/${privateId}/comments`,'B')).status,404);
 assert.equal((await h.request('/friends','B','POST',{action:'request',code:a.friend_code})).status,200);
 const invitation=(await (await h.request('/friends','A')).json()).friends[0];
 await h.request('/friends','B','POST',{action:'accept',id:invitation.id});
 assert.equal((await h.feed('B','friends')).posts.length,0);
 await h.request('/friends','C','POST',{action:'accept',id:invitation.id});
 assert.equal((await h.feed('B','friends')).posts.length,0);
 await h.request('/friends','A','POST',{action:'accept',id:invitation.id});
 assert.equal((await h.feed('B','friends')).posts.length,2);
 assert.equal((await h.request(`/posts/${privateId}/comments`,'B')).status,200);
 assert.equal((await h.request(`/posts/${privateId}/comments`,'C')).status,404);
 await h.request('/friends','B','POST',{action:'remove',id:invitation.id});
 assert.equal((await h.request(`/posts/${privateId}/comments`,'B')).status,404);
 assert.equal((await h.request('/saves','B','PUT',{id:`post:${privateId}`,saved:true})).status,404);
 assert.notEqual(a.friend_code,b.friend_code);
});
test('likes, saved media and comments persist; only the author can delete a post',async()=>{
 const h=harness();await h.profile('A');await h.profile('B');const id=await h.post('A');
 for(let i=0;i<2;i++)assert.equal((await h.request(`/posts/${id}/reaction`,'B','PUT',{liked:true})).status,200);
 let feed=await h.feed('B');assert.equal(feed.posts[0].likes,1);assert.equal(feed.posts[0].liked,1);
 await h.request('/saves','B','PUT',{id:`post:${id}`,saved:true});await h.request('/saves','B','PUT',{id:'podcast:present',saved:true});
 feed=await h.feed('B','saved');assert.equal(feed.posts[0].id,id);assert.ok(feed.saved.includes('podcast:present'));
 assert.equal((await h.request('/saves','B','PUT',{id:'podcast:invented',saved:true})).status,400);
 await h.request(`/posts/${id}/comments`,'B','POST',{body:'Cảm ơn bạn!'});
 assert.equal((await (await h.request(`/posts/${id}/comments`)).json()).comments[0].body,'Cảm ơn bạn!');
 assert.equal((await h.request(`/posts/${id}`,'B','DELETE')).status,403);
 assert.equal((await h.request(`/posts/${id}`,'A','DELETE')).status,200);
 assert.equal((await h.feed('B','saved')).posts.length,0);
 assert.equal(h.sqlite.prepare('SELECT COUNT(*) n FROM community_comments').get().n,0);
 assert.equal(h.sqlite.prepare('SELECT COUNT(*) n FROM community_reactions').get().n,0);
 assert.ok(!(await h.feed('B')).saved.includes(`post:${id}`));
});
test('feed cursor includes id to page equal timestamps without missing posts',async()=>{
 const h=harness();await h.profile('A');const at=Date.now();
 for(let i=0;i<26;i++)h.sqlite.prepare('INSERT INTO community_posts(id,author_id,audience,topic,body,created_at) VALUES(?,?,?,?,?,?)').run(crypto.randomUUID(),h.people.A.id,'community','Nhà cửa',`Bài ${i}`,at);
 const first=await h.feed();assert.equal(first.posts.length,24);assert.ok(first.next);
 const second=await (await h.request(`/feed?before=${encodeURIComponent(first.next)}`)).json();assert.equal(second.posts.length,2);
 assert.equal(new Set([...first.posts,...second.posts].map(p=>p.id)).size,26);
 assert.equal((await h.request('/feed?before=bad')).status,400);
});
test('bounded plain text and memory game pairs retain expected content',()=>{
 assert.throws(()=>communityPost({body:'x',topic:'Nhà cửa',audience:'community'}));assert.throws(()=>communityPost({body:'x'.repeat(1201),topic:'Nhà cửa',audience:'community'}));
 assert.throws(()=>communityPost({body:'Valid',topic:'bad',audience:'community'}));
 assert.equal(communityPost({body:'<img src=x onerror=alert(1)>',topic:'Nhà cửa',audience:'community'}).body,'<img src=x onerror=alert(1)>');
 const cards=shufflePairs(()=>.5);assert.equal(cards.length,8);assert.equal(new Set(cards.map(c=>c.id)).size,8);for(const s of new Set(cards.map(c=>c.symbol)))assert.equal(cards.filter(c=>c.symbol===s).length,2);
 assert.throws(()=>feedCursor('1700000000000:broken'));
});
test('authors can edit text without expanding the original post audience',async()=>{
 const h=harness();await h.profile('A');await h.profile('B');const id=await h.post('A');
 const changed={body:'Mẹo đã được bổ sung.',topic:'Chuyện tự lập',audience:'community'};
 assert.equal((await h.request(`/posts/${id}`,'B','PATCH',changed)).status,403);
 assert.equal((await h.request(`/posts/${id}`,'A','PATCH',{...changed,audience:'friends'})).status,400);
 assert.equal((await h.request(`/posts/${id}`,'A','PATCH',changed)).status,200);
 assert.equal((await h.feed()).posts[0].body,changed.body);
 for(const entry of ['editorial:tomorrow','editorial:shopping','editorial:roommate','editorial:pantry','editorial:one-task','editorial:small-break'])assert.equal((await h.request('/saves','B','PUT',{id:entry,saved:true})).status,200);
});
test('reports are private, deduplicated and preserve the reported text after edits',async()=>{
 const h=harness();await h.profile('A');await h.profile('B');await h.profile('C');const id=await h.post('A'),privateId=await h.post('A','friends');
 const payload={reason:'spam',detail:'Nội dung quảng cáo lặp lại.'};
 assert.equal((await h.request(`/posts/${id}/report`,null,'POST',payload)).status,401);
 assert.equal((await h.request(`/posts/${id}/report`,'A','POST',payload)).status,400);
 assert.equal((await h.request(`/posts/${privateId}/report`,'B','POST',payload)).status,404);
 assert.equal((await h.request(`/posts/${id}/report`,'B','POST',{...payload,reason:'invalid'})).status,400);
 for(let i=0;i<2;i++)assert.equal((await h.request(`/posts/${id}/report`,'B','POST',payload)).status,201);
 assert.equal(h.sqlite.prepare('SELECT COUNT(*) n FROM community_reports').get().n,1);
 assert.equal((await h.request('/reports','B')).status,403);
 assert.equal((await h.request('/reports')).status,403);
 await h.request(`/posts/${id}`,'A','PATCH',{body:'Nội dung sửa sau báo cáo.',topic:'Chuyện tự lập',audience:'community'});
 h.env.ADMIN_GOOGLE_EMAIL='C@example.test';
 const reports=await (await h.request('/reports','C')).json();assert.equal(reports.reports.length,1);
 assert.equal(reports.reports[0].body_snapshot,'Một câu chuyện tự lập.');
 assert.equal(reports.reports[0].detail,payload.detail);assert.equal(reports.reports[0].email,undefined);
 assert.equal((await h.request('/reports','B','PUT',{id:reports.reports[0].id,action:'remove'})).status,403);
 await h.request('/saves','B','PUT',{id:`post:${id}`,saved:true});
 await h.request(`/posts/${id}/comments`,'B','POST',{body:'Một bình luận.'});
 assert.equal((await h.request('/reports','C','PUT',{id:reports.reports[0].id,action:'remove'})).status,200);
 assert.equal(h.sqlite.prepare('SELECT status,post_id FROM community_reports').get().status,'removed');
 assert.equal(h.sqlite.prepare('SELECT status,post_id FROM community_reports').get().post_id,null);
 assert.equal((await h.feed()).posts.length,0);assert.equal((await h.feed('B','saved')).posts.length,0);
 assert.equal(h.sqlite.prepare('SELECT COUNT(*) n FROM community_comments').get().n,0);
});
test('dismissing a report leaves the post visible and closes the review',async()=>{
 const h=harness();await h.profile('A');await h.profile('B');const id=await h.post('A');
 await h.request(`/posts/${id}/report`,'B','POST',{reason:'other',detail:''});h.env.ADMIN_GOOGLE_EMAIL='A@example.test';
 const report=(await (await h.request('/reports','A')).json()).reports[0];
 assert.equal((await h.request('/reports','A','PUT',{id:report.id,action:'dismiss'})).status,200);
 assert.equal((await h.feed()).posts.length,1);assert.equal((await (await h.request('/reports','A')).json()).reports.length,0);
 assert.equal((await h.request('/reports','A','PUT',{id:report.id,action:'remove'})).status,404);
});
