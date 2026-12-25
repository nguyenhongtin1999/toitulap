import test,{mock} from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {COMMUNITY_TERMS_VERSION,objectionable} from '../server/community-safety.ts';
import {readFileSync,readdirSync} from 'node:fs';
import {handleCommunityRequest} from '../server/community-service.ts';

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
const noTerms=(h,who)=>h.sqlite.prepare('DELETE FROM community_terms WHERE account_id=?').run(h.people[who].id);
const ids=async r=>(await r.json()).posts.map(p=>p.id);

test('chặn người dùng: ẩn hai chiều bài, trang cá nhân, bình luận; không kết bạn lại được; bỏ chặn thì hiện lại',async()=>{
 const h=harness(),a=await h.profile('A'),b=await h.profile('B');await h.profile('C');
 const pa=await h.post('A'),pb=await h.post('B');
 await h.request('/friends','B','POST',{action:'request',code:a.friend_code});
 const inv=(await(await h.request('/friends','A')).json()).friends.find(f=>f.account_id===h.people.B.id);
 await h.request('/friends','A','POST',{action:'accept',id:inv.id});
 assert.equal((await h.request(`/posts/${pb}/comments`,'C','POST',{body:'Bình luận của C'})).status,201);
 assert.equal((await h.request(`/posts/${pa}/comments`,'B','POST',{body:'Bình luận của B'})).status,201);
 assert.equal((await h.request('/blocks','A','POST',{accountId:h.people.B.id})).status,201);
 assert.equal((await h.request('/blocks','A','POST',{accountId:h.people.A.id})).status,400);
 assert.ok(!(await ids(await h.request('/feed?scope=all','A'))).includes(pb));
 assert.ok(!(await ids(await h.request('/feed?scope=all','B'))).includes(pa));
 assert.ok((await ids(await h.request('/feed?scope=all','C'))).includes(pa));
 assert.equal((await h.request(`/posts/${pb}`,'A')).status,404);
 assert.equal((await h.request(`/posts/${pa}/comments`,'B','POST',{body:'Vẫn bình luận'})).status,404);
 assert.equal((await h.request(`/profiles/${h.people.B.id}`,'A')).status,404);
 assert.equal((await h.request(`/profiles/${h.people.A.id}`,'B')).status,404);
 const comments=(await(await h.request(`/posts/${pa}/comments`,'A')).json()).comments;assert.ok(comments.every(c=>c.author_id!==h.people.B.id));
 assert.equal((await(await h.request('/friends','A')).json()).friends.length,0);
 assert.equal((await h.request('/friends','B','POST',{action:'request',code:a.friend_code})).status,404);
 const list=(await(await h.request('/blocks','A')).json()).blocks;assert.equal(list.length,1);assert.equal(list[0].account_id,h.people.B.id);assert.equal(list[0].display_name,'Tên cộng đồng B');
 assert.equal((await h.request(`/blocks/${h.people.B.id}`,'A','DELETE')).status,200);
 assert.ok((await ids(await h.request('/feed?scope=all','A'))).includes(pb));
 assert.equal((await h.request(`/profiles/${h.people.B.id}`,'A')).status,200);
});

test('phải đồng ý Điều khoản trước khi chia sẻ với người khác; khoảnh khắc riêng không cần',async()=>{
 const h=harness();await h.profile('A');noTerms(h,'A');
 const terms=await(await h.request('/terms','A')).json();assert.equal(terms.accepted,false);assert.equal(terms.version,COMMUNITY_TERMS_VERSION);
 assert.equal((await h.request('/posts','A','POST',{body:'Chia sẻ với mọi người',audience:'community',topic:'Chuyện tự lập'})).status,428);
 assert.equal((await h.request('/posts','A','POST',{body:'Ghi riêng cho mình',audience:'private',topic:'Chuyện tự lập'})).status,201);
 assert.equal((await h.request('/terms','A','POST',{version:'cu',accept:true})).status,400);
 assert.equal((await h.request('/terms','A','POST',{version:COMMUNITY_TERMS_VERSION,accept:true})).status,400,'thiếu xác nhận đủ 16 tuổi');
 assert.equal((await h.request('/terms','A','POST',{version:COMMUNITY_TERMS_VERSION,accept:true,ageConfirmed:true})).status,200);
 assert.equal((await h.request('/posts','A','POST',{body:'Chia sẻ với mọi người',audience:'community',topic:'Chuyện tự lập'})).status,201);
});

test('lọc từ ngữ thô tục trong bài, bình luận, tên và nhóm, không chặn nhầm chữ thường',async()=>{
 const h=harness();await h.profile('A');const p=await h.post('A');
 assert.equal((await h.request('/posts','A','POST',{body:'Đồ óc chó, đéo hiểu gì',audience:'community',topic:'Chuyện tự lập'})).status,422);
 assert.equal((await h.request(`/posts/${p}/comments`,'A','POST',{body:'vcl thật'})).status,422);
 assert.equal((await h.request('/profile','A','POST',{name:'Thằng chó đẻ'})).status,422);
 assert.equal((await h.request('/groups','A','POST',{name:'Nhóm đm',description:''})).status,422);
 for(const ok of ['Mua một lon nước ngọt','Con chó nhà mình lớn rồi','Rửa đĩa xong đi ngủ','Điểm thi tốt','Đếm tiền chợ'])assert.equal(objectionable(ok),false,ok);
 for(const bad of ['ĐỊT','đ.m','vãi lồn','dmm'])assert.equal(objectionable(bad),bad!=='đ.m',bad);
});

test('báo cáo bình luận và trang cá nhân; quản trị gỡ bình luận bị báo cáo',async()=>{
 const h=harness();await h.profile('A');await h.profile('B');const p=await h.post('A');
 await h.request(`/posts/${p}/comments`,'B','POST',{body:'Bình luận cần xem lại'});
 const c=(await(await h.request(`/posts/${p}/comments`,'A')).json()).comments.find(x=>x.author_id===h.people.B.id);
 assert.equal((await h.request(`/comments/${c.id}/report`,'A','POST',{reason:'abuse',detail:'Xúc phạm'})).status,201);
 assert.equal((await h.request(`/comments/${c.id}/report`,'B','POST',{reason:'abuse',detail:''})).status,400);
 assert.equal((await h.request(`/profiles/${h.people.B.id}/report`,'A','POST',{reason:'spam',detail:''})).status,201);
 assert.equal((await h.request(`/posts/${p}/report`,'B','POST',{reason:'spam',detail:''})).status,201);
 const rows=h.sqlite.prepare('SELECT target_kind,target_id,post_id FROM community_reports ORDER BY target_kind').all();
 assert.deepEqual(rows.map(r=>r.target_kind),['comment','post','profile']);
 assert.equal(rows.find(r=>r.target_kind==='comment').target_id,c.id);
 h.env.ADMIN_GOOGLE_EMAIL='C@example.test';
 const listed=(await(await h.request('/reports','C')).json()).reports;assert.equal(listed.length,3);assert.ok(listed.some(x=>x.target_kind==='profile'));
 const rid=h.sqlite.prepare("SELECT id FROM community_reports WHERE target_kind='comment'").get().id;
 assert.equal((await h.request('/reports','C','PUT',{id:rid,action:'remove'})).status,200);
 assert.equal(h.sqlite.prepare('SELECT COUNT(*) n FROM community_comments WHERE id=?').get(c.id).n,0);
});
