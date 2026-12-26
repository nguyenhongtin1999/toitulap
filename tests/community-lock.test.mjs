import test,{mock} from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {readFileSync,readdirSync} from 'node:fs';
import {COMMUNITY_TERMS_SINCE,COMMUNITY_TERMS_VERSION} from '../server/community-safety.ts';
import {handleCommunityRequest} from '../server/community-service.ts';
import {COMMUNITY_LOCKED_MESSAGE} from '../server/community-lock.ts';
import {COMMUNITY_OPEN} from '../lib/launch-locks.ts';

// Khoá Góc cộng đồng ở máy chủ. Dựng sẵn dữ liệu như khi cộng đồng còn mở (open=true), rồi gọi lại khi đã khoá (open=false).
const identities=new Map(),project='community-lock-test';
mock.method(globalThis,'fetch',async(url,options)=>{
 assert.equal(url,'https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=test-key');
 const user=identities.get(JSON.parse(options.body).idToken);return user?Response.json({users:[user]}):Response.json({error:'invalid'},{status:400});
});
function harness(){
 const sqlite=new DatabaseSync(':memory:');sqlite.exec('PRAGMA foreign_keys=ON');
 for(const file of readdirSync(new URL('../drizzle/',import.meta.url)).filter(f=>f.endsWith('.sql')).sort())sqlite.exec(readFileSync(new URL(`../drizzle/${file}`,import.meta.url),'utf8'));
 const prepare=sql=>{let args=[];return {bind(...values){args=values;return this;},async first(){return sqlite.prepare(sql).get(...args)||null;},async all(){return {results:sqlite.prepare(sql).all(...args)};},async run(){return {meta:sqlite.prepare(sql).run(...args)};}};};
 const bucket=new Map();
 const env={DB:{prepare,async batch(statements){sqlite.exec('BEGIN');try{const out=[];for(const s of statements)out.push(await s.run());sqlite.exec('COMMIT');return out;}catch(e){sqlite.exec('ROLLBACK');throw e;}}},BUCKET:{async put(key,data,options){bucket.set(key,{data,type:options.httpMetadata.contentType});},async get(key){const f=bucket.get(key);return f?{body:new Response(f.data).body}:null;},async delete(key){bucket.delete(key);}},FIREBASE_API_KEY:'test-key',FIREBASE_PROJECT_ID:project,FIREBASE_AUTH_DOMAIN:'test.firebaseapp.com',FIREBASE_APP_ID:'test-app'};
 const people={};
 for(const who of ['A','B']){
  const id=crypto.randomUUID(),now=Math.floor(Date.now()/1000),enc=v=>Buffer.from(JSON.stringify(v)).toString('base64url');
  const token=[enc({alg:'RS256',kid:'test'}),enc({aud:project,iss:`https://securetoken.google.com/${project}`,sub:who,exp:now+3600,iat:now,auth_time:now-5,firebase:{sign_in_provider:'google.com'}}),id.replaceAll('-','')].join('.');
  identities.set(token,{localId:who,email:`${who}@example.test`,emailVerified:true,displayName:`Người ${who}`});people[who]={id,token};
  sqlite.prepare('INSERT INTO accounts(id,subject,email,display_name,created_at) VALUES(?,?,?,?,?)').run(id,`firebase:${project}:${who}`,`${who}@example.test`,`Người ${who}`,Date.now());
  sqlite.prepare('INSERT INTO community_terms(account_id,version,accepted_at) VALUES(?,?,?)').run(id,COMMUNITY_TERMS_VERSION,Date.now());
 }
 async function send(open,path,who,method='GET',body,type='application/json'){
  const headers={'X-TTL-Request':'1',Origin:'https://app.test'};
  if(who){headers.Authorization=`Bearer ${people[who].token}`;headers['X-TTL-Account']=people[who].id;}
  if(body!==undefined)headers['Content-Type']=type;
  const data=body===undefined?undefined:body instanceof ArrayBuffer?body:JSON.stringify(body);
  const args=[new Request(`https://app.test/api/community${path}`,{method,headers,body:data}),env];
  return handleCommunityRequest(...args,...(open===undefined?[]:[open]));
 }
 async function upload(open,who){
  const form=new FormData();form.set('photo',new File([new Uint8Array([255,216,255,224,...new Array(20).fill(0)])],'photo.jpg',{type:'image/jpeg'}));
  const encoded=new Response(form),r=await send(open,'/media',who,'POST',await encoded.arrayBuffer(),encoded.headers.get('Content-Type'));
  assert.equal(r.status,201);return (await r.json()).id;
 }
 return {sqlite,env,people,upload,opened:(...a)=>send(true,...a),call:(...a)=>send(false,...a),byDefault:(...a)=>send(undefined,...a)};
}
const read=async r=>JSON.parse(await r.text());
const moment=(patch={})=>({body:'Một ngày bình thường đáng nhớ.',topic:'Chuyện tự lập',audience:'private',kind:'memory',occurredOn:'2026-10-24',mood:'chill',photos:[],pinned:false,...patch});
const style=(patch={})=>({name:'Tên của tôi',bio:'Thích những điều nhỏ',status:'Đang chậm lại',mood:'soft',theme:'mint',audience:'private',interests:['Cà phê'],avatarId:null,coverId:null,expected:0,...patch});
/** A và B đã kết bạn, chung một nhóm, đã đăng bài công khai, bài bạn bè, bài nhóm, bình luận và ảnh trước khi khoá. */
async function seeded(){
 const h=harness(),ok=async(r,status=200)=>{const body=await read(r);assert.equal(r.status,status,JSON.stringify(body));return body;},ids={};
 ids.face=await h.upload(true,'B');
 await ok(await h.opened('/profiles/me','A','PUT',style({audience:'community'})));
 await ok(await h.opened('/profiles/me','B','PUT',style({name:'Tên B',audience:'community',avatarId:ids.face})));
 const code=h.sqlite.prepare('SELECT friend_code FROM community_profiles WHERE account_id=?').get(h.people.A.id).friend_code;
 await ok(await h.opened('/friends','B','POST',{action:'request',code}));
 ids.friendship=(await ok(await h.opened('/friends','A'))).friends[0].id;
 await ok(await h.opened('/friends','A','POST',{action:'accept',id:ids.friendship}));
 ids.group=(await ok(await h.opened('/groups','A','POST',{name:'Nhóm thử',description:''}),201)).id;
 ids.join=h.sqlite.prepare('SELECT join_code FROM community_groups').get().join_code;
 await ok(await h.opened('/groups/join','B','POST',{code:ids.join}));
 const post=async(who,patch)=>(await ok(await h.opened('/posts',who,'POST',moment(patch)),201)).id;
 ids.photoB=await h.upload(true,'B');ids.photoA=await h.upload(true,'A');
 ids.publicB=await post('B',{audience:'community',photos:[ids.photoB]});
 ids.publicA=await post('A',{audience:'community'});ids.friendsA=await post('A',{audience:'friends'});ids.groupA=await post('A',{audience:'group',groupId:ids.group});
 ids.privateA=await post('A',{photos:[ids.photoA]});
 await ok(await h.opened(`/posts/${ids.publicB}/comments`,'A','POST',{body:'Hay quá.'}),201);
 ids.comment=h.sqlite.prepare('SELECT id FROM community_comments').get().id;
 await ok(await h.opened('/saves','A','PUT',{id:'post:'+ids.publicB,saved:true}));
 return {h,ids,ok};
}
const tables=['community_profiles','community_posts','community_friends','community_groups','community_group_members','community_comments','community_reactions','community_saves','community_presence','community_reports','community_blocks'];
const counts=h=>Object.fromEntries(tables.map(t=>[t,h.sqlite.prepare(`SELECT COUNT(*) n FROM ${t}`).get().n]));

test('khi khoá, mọi việc chạm tới người khác đều bị từ chối, dù gọi thẳng máy chủ',async()=>{
 const {h,ids}=await seeded(),before=counts(h),{A,B}=h.people;
 const closed=[
  ['GET',`/posts/${ids.publicB}`],['GET',`/posts/${ids.publicA}`],['GET',`/posts/${ids.publicB}/comments`],['POST',`/posts/${ids.publicB}/comments`,{body:'Bình luận'}],
  ['PUT',`/posts/${ids.publicB}/reaction`,{liked:true}],['POST',`/posts/${ids.publicB}/report`,{reason:'spam',detail:''}],['POST',`/comments/${ids.comment}/report`,{reason:'spam',detail:''}],
  ['GET',`/profiles/${B.id}`],['GET',`/profiles/${B.id}?preview=public`],['GET',`/profiles/${A.id}`],['POST',`/profiles/${B.id}/report`,{reason:'spam',detail:''}],
  ['GET',`/avatars/${B.id}`],['GET',`/avatars/${A.id}?preview=public`],['GET',`/media/${ids.photoB}`],['GET',`/media/${ids.face}`],
  ['GET','/friends'],['POST','/friends',{action:'request',code:'ABCDEF123456'}],['POST','/friends',{action:'remove',id:ids.friendship}],
  ['GET','/groups'],['POST','/groups',{name:'Nhóm mới',description:''}],['POST','/groups/join',{code:ids.join}],
  ['GET','/activity'],['POST','/activity/presence',{connectionId:crypto.randomUUID(),active:true}],['PUT','/activity/preferences',{enabled:true}],['PUT','/activity/seen',{channel:'friends',at:1}],
  ['POST','/profile',{name:'Tên cộng đồng'}],['POST','/terms',{version:COMMUNITY_TERMS_VERSION,accept:true,ageConfirmed:true}],['POST','/blocks',{accountId:B.id}],
  ['POST','/posts',moment({audience:'community'})],['POST','/posts',moment({audience:'friends'})],['POST','/posts',moment({audience:'group',groupId:ids.group})],['POST','/posts',{body:'Bài cũ',audience:'community',topic:'Chuyện tự lập'}],
  ['PATCH',`/posts/${ids.privateA}`,moment({audience:'community',visibilityChange:true})],['PATCH',`/posts/${ids.friendsA}`,moment({audience:'community',visibilityChange:true})],['PATCH',`/posts/${ids.groupA}`,moment({audience:'group',groupId:crypto.randomUUID(),visibilityChange:true})],['PATCH',`/posts/${ids.publicB}`,moment({audience:'community'})],
  ['PUT','/saves',{id:'post:'+ids.publicB,saved:true}],['PUT','/profiles/me',style({audience:'friends',expected:1})],['GET','/khong-co'],
 ];
 for(const [method,path,body] of closed){
  const r=await h.call(path,'A',method,body),label=method+' '+path;
  assert.equal(r.status,403,label);assert.deepEqual(await read(r),{error:COMMUNITY_LOCKED_MESSAGE,code:'community-locked'},label);
 }
 for(const path of [`/posts/${ids.publicB}`,`/posts/${ids.publicB}/comments`,`/profiles/${B.id}`,`/avatars/${B.id}`,`/media/${ids.photoB}`,'/activity','/friends','/groups'])assert.equal((await h.call(path,null)).status,403,'khách '+path);
 assert.deepEqual(counts(h),before,'không có gì được ghi thêm hay xoá đi');
});

test('khi khoá, bảng tin trống cho mọi người nhưng tên và dấu lưu bài biên tập của mình vẫn còn',async()=>{
 const {h,ok}=await seeded();
 await ok(await h.call('/saves','A','PUT',{id:'editorial:first-meal',saved:true}));
 for(const scope of ['all','community','friends','saved','group&group='+crypto.randomUUID()]){
  const data=await ok(await h.call('/feed?scope='+scope,'A'));
  assert.deepEqual([data.posts,data.next,data.saved,data.profile.display_name],[[],null,['editorial:first-meal'],'Tên của tôi'],scope);
 }
 const guest=await ok(await h.call('/feed?scope=all',null));
 assert.deepEqual([guest.posts,guest.profile,guest.saved],[[],null,[]]);
 assert.equal((await h.call('/feed?scope=mine',null)).status,401);
});

test('khi khoá, góc riêng của mình vẫn đủ: xem, thêm, sửa, xoá khoảnh khắc, ảnh, hồ sơ, bỏ lưu, bỏ chặn',async()=>{
 const {h,ids,ok}=await seeded();
 const mine=await ok(await h.call('/feed?scope=mine','A'));
 assert.deepEqual(new Set(mine.posts.map(p=>p.id)),new Set([ids.publicA,ids.friendsA,ids.groupA,ids.privateA]));
 assert.equal((await h.call('/media/'+ids.photoA,'A')).status,200);
 const photo=await h.upload(false,'A'),added=(await ok(await h.call('/posts','A','POST',moment({photos:[photo],pinned:true})),201)).id;
 assert.equal((await h.call('/media/'+photo,'A')).status,200);assert.equal((await h.call('/media/'+photo,'B')).status,403);
 await ok(await h.call('/posts/'+added,'A','PATCH',moment({body:'Đã sửa lại.',photos:[photo]})));
 // Bài đã chia sẻ từ trước: sửa chữ và ghim được, chuyển về riêng tư được, không mở rộng người xem được.
 await ok(await h.call('/posts/'+ids.publicA,'A','PATCH',moment({audience:'community',body:'Sửa chính tả.',pinned:true})));
 await ok(await h.call('/posts/'+ids.groupA,'A','PATCH',moment({audience:'group',groupId:ids.group,body:'Sửa bài nhóm.'})));
 await ok(await h.call('/posts/'+ids.friendsA,'A','PATCH',moment({audience:'private',visibilityChange:true})));
 await ok(await h.call('/posts/'+added,'A','DELETE'));assert.equal((await h.call('/posts/'+ids.publicB,'A','DELETE')).status,403);
 const profile=(await ok(await h.call('/avatar','A'))).profile;
 const changed=(await ok(await h.call('/profiles/me','A','PUT',style({audience:'community',bio:'Đổi lời giới thiệu',expected:profile.updated_at})))).profile;
 assert.equal((await ok(await h.call('/profiles/me','A','PUT',style({audience:'private',expected:changed.updated_at})))).profile.profile_audience,'private');
 assert.equal((await ok(await h.call('/terms','A'))).accepted,true);
 await ok(await h.call('/saves','A','PUT',{id:'post:'+ids.publicB,saved:false}));
 await ok(await h.opened('/blocks','A','POST',{accountId:h.people.B.id}),201);
 assert.equal((await ok(await h.call('/blocks','A'))).blocks.length,1);await ok(await h.call('/blocks/'+h.people.B.id,'A','DELETE'));
 // Báo cáo gửi trước khi khoá vẫn xử lý được, và chỉ quản trị viên xử lý được.
 await ok(await h.opened(`/posts/${ids.publicB}/report`,'A','POST',{reason:'spam',detail:''}),201);
 assert.equal((await read(await h.call('/reports','A'))).error,'Chỉ quản trị viên được xem và xử lý báo cáo.');
 h.env.ADMIN_GOOGLE_EMAIL='A@example.test';
 const [report]=(await ok(await h.call('/reports','A'))).reports;await ok(await h.call('/reports','A','PUT',{id:report.id,action:'remove'}));
 assert.equal(h.sqlite.prepare('SELECT COUNT(*) n FROM community_posts WHERE id=?').get(ids.publicB).n,0);
});

test('mở lại thì bài, bạn bè và nhóm cũ hiện như trước; bỏ qua tham số thì theo đúng khoá ra mắt',async()=>{
 const {h,ids,ok}=await seeded();
 await h.call('/activity','A');await h.call('/friends','A');
 assert.deepEqual((await ok(await h.opened('/feed?scope=community',null))).posts.map(p=>p.id).sort(),[ids.publicA,ids.publicB].sort());
 assert.equal((await ok(await h.opened('/friends','A'))).friends[0].status,'accepted');
 assert.equal((await ok(await h.opened('/groups','B'))).groups.length,1);
 assert.equal((await h.byDefault('/friends','A')).status,COMMUNITY_OPEN?200:403);
 // Cổng vào duy nhất ở máy chủ không tự mở khoá.
 assert.match(readFileSync(new URL('../worker/index.ts',import.meta.url),'utf8'),/await handleCommunityRequest\(request, env\)/);
});

test('khi khoá, người đã đồng ý bản điều khoản còn hiệu lực vẫn sửa được bài từng chia sẻ, không bị hỏi lại',async()=>{
 const {h,ids,ok}=await seeded(),agreed=version=>h.sqlite.prepare('UPDATE community_terms SET version=? WHERE account_id=?').run(version,h.people.A.id);
 // Cổng khoá không nhận lời đồng ý mới, nên đổi phiên bản điều khoản lúc này không được làm hỏng lời đồng ý cũ.
 assert.ok(COMMUNITY_TERMS_SINCE<=COMMUNITY_TERMS_VERSION);assert.equal(COMMUNITY_OPEN||COMMUNITY_TERMS_SINCE==='2026-12-14',true);
 agreed('2026-12-14');
 assert.deepEqual(await ok(await h.call('/terms','A')),{accepted:true,version:COMMUNITY_TERMS_VERSION});
 await ok(await h.call('/posts/'+ids.publicA,'A','PATCH',moment({audience:'community',body:'Sửa chính tả.'})));
 // Bản cũ hơn nữa, hoặc chưa đồng ý bao giờ, thì vẫn phải hỏi.
 agreed('2026-10-31');
 assert.equal((await ok(await h.call('/terms','A'))).accepted,false);
 assert.equal((await h.call('/posts/'+ids.publicA,'A','PATCH',moment({audience:'community',body:'Sửa nữa.'}))).status,428);
 h.sqlite.prepare('DELETE FROM community_terms WHERE account_id=?').run(h.people.A.id);
 assert.equal((await ok(await h.call('/terms','A'))).accepted,false);
});
