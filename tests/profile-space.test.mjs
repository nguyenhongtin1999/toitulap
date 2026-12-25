import test,{mock} from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {COMMUNITY_TERMS_VERSION} from '../server/community-safety.ts';
import {readFileSync,readdirSync} from 'node:fs';
import {handleCommunityRequest} from '../server/community-service.ts';
import {communityPost,feedCursor,shufflePairs} from '../lib/explore-feed.mjs';
import {momentFields,validateProfileStyle} from '../lib/profile-space.ts';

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
 const bucket=new Map();env.BUCKET={async put(key,data,options){bucket.set(key,{data,type:options.httpMetadata.contentType});},async get(key){const f=bucket.get(key);return f?{body:new Response(f.data).body,httpMetadata:{contentType:f.type}}:null;},async delete(key){bucket.delete(key);}};
 async function upload(who,bytes=new Uint8Array([255,216,255,224,...new Array(20).fill(0)]),type='image/jpeg'){const form=new FormData();form.set('photo',new File([bytes],'photo.jpg',{type}));const encoded=new Response(form),raw=await encoded.arrayBuffer();return handleCommunityRequest(new Request('https://app.test/api/community/media',{method:'POST',headers:{Origin:'https://app.test','X-TTL-Request':'1','X-TTL-Account':people[who].id,Authorization:'Bearer '+people[who].token,'Content-Type':encoded.headers.get('Content-Type'),'Content-Length':String(raw.byteLength)},body:raw}),env,true);}
 return {sqlite,env,people,request,profile,post,feed,bucket,upload};
}
const payload=(patch={})=>({body:'Một ngày bình thường đáng nhớ.',topic:'Chuyện tự lập',audience:'private',kind:'memory',occurredOn:'2026-10-24',mood:'chill',photos:[],pinned:false,...patch});
const style=(patch={})=>({name:'Tên của tôi',bio:'Thích những điều nhỏ',status:'Đang chậm lại',mood:'soft',theme:'mint',audience:'private',interests:['Nhiếp ảnh','Cà phê'],avatarId:null,coverId:null,expected:0,...patch});
async function upload(h,who='A'){const r=await h.upload(who);assert.equal(r.status,201);return (await r.json()).id;}
async function create(h,p=payload()){const r=await h.request('/posts','A','POST',p);assert.equal(r.status,201,JSON.stringify(await r.clone().json()));return (await r.json()).id;}
async function connect(h){const a=await h.profile('A');await h.profile('B');await h.request('/friends','B','POST',{action:'request',code:a.friend_code});const f=(await(await h.request('/friends','A')).json()).friends[0];await h.request('/friends','A','POST',{action:'accept',id:f.id});return f.id;}
test('new fields default to private, old content and settings are preserved by migration',async()=>{
 const h=harness();await h.profile('A');const p=(await h.feed('A','mine')).profile;assert.equal(p.profile_audience,'private');assert.equal(p.bio,'');assert.equal(p.avatar_id,null);assert.equal(p.show_activity,undefined);
 const id=await h.post('A');assert.equal((await h.feed()).posts[0].id,id);assert.equal((await h.feed()).posts[0].kind,'post');
 assert.equal((await h.request('/profiles/me',null,'PUT',style())).status,401);
});
test('private memories are visible only to the owner, including saves and direct media URLs',async()=>{
 const h=harness();await connect(h);const photo=await upload(h),id=await create(h,payload({photos:[photo],pinned:true}));
 assert.equal((await h.feed()).posts.length,0);assert.equal((await h.feed('A')).posts.length,0);assert.equal((await h.feed('B','friends')).posts.length,0);
 const mine=await h.feed('A','mine');assert.equal(mine.posts[0].id,id);assert.equal(mine.highlights[0].id,id);assert.deepEqual(mine.spaceStats,{memories:1,photos:1,private:1});
 for(const who of [null,'B','C']){assert.equal((await h.request('/posts/'+id,who)).status,404);assert.equal((await h.request('/media/'+photo,who)).status,404);assert.equal((await h.request('/saves',who,'PUT',{id:'post:'+id,saved:true})).status,who?404:401);}
 const image=await h.request('/media/'+photo,'A');assert.equal(image.status,200);assert.match(image.headers.get('Cache-Control'),/no-store/);assert.match(image.headers.get('Vary'),/Cookie/);
 assert.equal((await h.request('/saves','A','PUT',{id:'post:'+id,saved:true})).status,200);assert.equal((await h.feed('A','saved')).posts[0].id,id);
});
test('explicit audience edits recheck friendship immediately and revocation also protects images',async()=>{
 const h=harness(),friend=await connect(h),photo=await upload(h),id=await create(h,payload({photos:[photo]}));
 assert.equal((await h.request('/posts/'+id,'A','PATCH',payload({photos:[photo],audience:'community'}))).status,400);
 assert.equal((await h.request('/posts/'+id,'A','PATCH',payload({photos:[photo],audience:'friends',visibilityChange:true}))).status,200);
 assert.equal((await h.request('/media/'+photo,'B')).status,200);assert.equal((await h.request('/media/'+photo)).status,404);
 await h.request('/friends','B','POST',{action:'remove',id:friend});assert.equal((await h.request('/media/'+photo,'B')).status,404);
 assert.equal((await h.request('/posts/'+id,'A','PATCH',payload({photos:[photo],audience:'community',visibilityChange:true}))).status,200);assert.equal((await h.request('/media/'+photo)).status,200);
 assert.equal((await h.request('/posts/'+id,'A','PATCH',payload({photos:[photo],visibilityChange:true}))).status,200);assert.equal((await h.request('/media/'+photo)).status,404);
});
test('public profile redacts private metadata, highlights and counts; preview only downgrades',async()=>{
 const h=harness();await connect(h);const cover=await upload(h),r=await h.request('/profiles/me','A','PUT',style({coverId:cover}));assert.equal(r.status,200);const profile=(await r.json()).profile;
 await create(h,payload({pinned:true}));const pub=await create(h,payload({audience:'community',pinned:true}));
 const path='/profiles/'+h.people.A.id;
 for(const who of [null,'B']){const v=await(await h.request(path,who)).json();assert.equal(v.details,false);assert.equal(v.profile.bio,undefined);assert.equal(v.profile.cover_id,undefined);assert.equal(v.profile.friend_code,undefined);assert.equal(v.profile.interests_json,undefined);assert.equal(v.profile.status_text,undefined);assert.equal(v.posts.length,1);assert.equal(v.highlights.length,1);assert.equal(v.highlights[0].id,pub);assert.deepEqual(v.stats,{posts:1,photos:0});}
 assert.equal((await(await h.request(path,'A')).json()).posts.length,2);assert.equal((await(await h.request(path+'?preview=public','A')).json()).posts.length,1);
 assert.equal((await h.request('/profiles/me','A','PUT',style({coverId:cover,expected:profile.updated_at,audience:'friends'}))).status,200);
 assert.equal((await(await h.request(path,'B')).json()).profile.bio,'Thích những điều nhỏ');assert.equal((await h.request('/media/'+cover,'B')).status,200);assert.equal((await h.request('/media/'+cover)).status,404);
});
test('profile edits are ownership checked, optimistic, and never publish legacy private avatars',async()=>{
 const h=harness();await h.profile('A');await h.profile('B');const a=await upload(h),b=await upload(h,'B');
 assert.equal((await h.request('/profiles/me','A','PUT',style({coverId:b}))).status,400);
 const r=await h.request('/profiles/me','A','PUT',style({avatarId:a}));assert.equal(r.status,200);const current=(await r.json()).profile;
 assert.equal((await h.request('/profiles/me','A','PUT',style({name:'Bản cũ'}))).status,409);assert.equal((await h.feed('A','mine')).profile.display_name,current.display_name);
 assert.equal((await h.request('/media/'+a)).status,404);
 assert.equal((await h.request('/posts','A','POST',payload({photos:[a]}))).status,400);
 const old=crypto.randomUUID();h.sqlite.prepare('INSERT INTO account_files(id,account_id,object_key,content_type,created_at) VALUES(?,?,?,?,?)').run(old,h.people.A.id,'avatars/private','image/jpeg',Date.now());
 assert.equal((await h.request('/profiles/me','A','PUT',style({avatarId:old,expected:current.updated_at}))).status,400);
});
test('media staging and attachment reject wrong owners, reuse and disguised files; removed photos are deleted',async()=>{
 const h=harness();await h.profile('A');await h.profile('B');const a=await upload(h),b=await upload(h,'B');
 assert.equal((await h.request('/media/'+a)).status,404);assert.equal((await h.request('/media/'+a,'B','DELETE')).status,404);
 assert.equal((await h.request('/posts','A','POST',payload({photos:[b]}))).status,400);
 assert.equal((await h.upload('A',new TextEncoder().encode('<svg>hello</svg>'),'image/jpeg')).status,400);
 assert.equal((await h.upload('A',new Uint8Array(1_100_001))).status,413);
 const id=await create(h,payload({photos:[a],audience:'community'}));assert.equal((await h.request('/posts','A','POST',payload({photos:[a]}))).status,400);
 assert.equal((await h.request('/media/'+a,'A','DELETE')).status,409);
 assert.equal((await h.request('/posts/'+id,'A','PATCH',payload({photos:[],audience:'community'}))).status,200);
 assert.equal((await h.request('/media/'+a)).status,404);assert.equal(h.sqlite.prepare('SELECT id FROM account_files WHERE id=?').get(a),undefined);assert.equal(h.bucket.size,1);
 const replacement=await upload(h);await h.request('/posts/'+id,'A','PATCH',payload({photos:[replacement],audience:'community'}));await h.request('/saves','B','PUT',{id:'post:'+id,saved:true});
 assert.equal((await h.request('/posts/'+id,'A','DELETE')).status,200);assert.equal((await h.request('/media/'+replacement,'A')).status,404);assert.equal((await h.feed('B','saved')).posts.length,0);
});
test('pin limit and server-filtered photo pagination include older real content without private leaks',async()=>{
 const h=harness();await h.profile('A');for(let i=0;i<6;i++)await create(h,payload({pinned:true}));assert.equal((await h.request('/posts','A','POST',payload({pinned:true}))).status,409);
 const first=(await h.feed('A','mine')).posts[0];await h.request('/posts/'+first.id,'A','PATCH',payload({pinned:false}));assert.equal((await h.request('/posts','A','POST',payload({pinned:true}))).status,201);
 const at=Date.now()-7200000;for(let i=0;i<26;i++)h.sqlite.prepare("INSERT INTO community_posts(id,author_id,audience,topic,body,created_at) VALUES(?,?,'community','Nhà cửa','Bài không ảnh',?)").run(crypto.randomUUID(),h.people.A.id,at);
 const photo=await upload(h);const id=await create(h,payload({photos:[photo],audience:'community'}));h.sqlite.prepare('UPDATE community_posts SET created_at=? WHERE id=?').run(at-10000,id);
 const own=await(await h.request('/feed?scope=mine&media=photos','A')).json();assert.deepEqual(own.posts.map(p=>p.id),[id]);
 const pub=await(await h.request('/profiles/'+h.people.A.id+'?media=photos')).json();assert.deepEqual(pub.posts.map(p=>p.id),[id]);assert.equal(pub.stats.posts,27);
});
test('legacy alias updates invalidate modern profile edits without clearing style fields',async()=>{
 const h=harness();await h.profile('A');const first=await(await h.request('/profiles/me','A','PUT',style())).json();await h.request('/profile','A','POST',{name:'Tên vừa đổi'});const changed=(await h.feed('A','mine')).profile;assert.equal(changed.display_name,'Tên vừa đổi');assert.equal(changed.bio,first.profile.bio);assert.ok(changed.updated_at>first.profile.updated_at);assert.equal((await h.request('/profiles/me','A','PUT',style({expected:first.profile.updated_at}))).status,409);
});
test('group media access remains independent from friendship and ends when membership is removed',async()=>{
 const h=harness();await connect(h);const group=(await(await h.request('/groups','A','POST',{name:'Góc chia sẻ',description:''})).json()).id;const g=h.sqlite.prepare('SELECT join_code FROM community_groups WHERE id=?').get(group);await h.request('/groups/join','B','POST',{code:g.join_code});const photo=await upload(h);const id=await create(h,payload({photos:[photo],audience:'group',groupId:group}));assert.equal((await h.request('/media/'+photo,'B')).status,200);assert.equal((await h.request('/media/'+photo,'C')).status,404);h.sqlite.prepare('DELETE FROM community_group_members WHERE group_id=? AND account_id=?').run(group,h.people.B.id);assert.equal((await h.request('/media/'+photo,'B')).status,404);assert.equal((await(await h.request('/profiles/'+h.people.A.id,'B')).json()).posts.some(p=>p.id===id),false);
});
test('moment and profile validators bound dates, images, tags and the intended audience',()=>{
 assert.equal(momentFields(payload()).kind,'memory');assert.throws(()=>momentFields(payload({occurredOn:'2026-02-30'})));assert.throws(()=>momentFields(payload({occurredOn:'bad'})));assert.throws(()=>momentFields(payload({photos:[crypto.randomUUID(),crypto.randomUUID(),crypto.randomUUID(),crypto.randomUUID()]})));assert.throws(()=>momentFields(payload({pinned:'yes'})));
 assert.throws(()=>validateProfileStyle(style({interests:['Cà phê','Cà phê']})));assert.throws(()=>validateProfileStyle(style({audience:'all'})));assert.throws(()=>validateProfileStyle(style({expected:-1})));assert.equal(validateProfileStyle(style()).audience,'private');
});

test('one avatar resolves across account reload, posts and comments without publishing private legacy photos',async()=>{
 const {handleAccountRequest}=await import('../server/account-service.ts');
 const h=harness(),owner=h.people.A.id,old=crypto.randomUUID();
 h.sqlite.prepare('INSERT INTO account_data(account_id,data_json,revision,updated_at) VALUES(?,?,0,?)').run(owner,JSON.stringify({'ttl-os-user-profile':JSON.stringify({name:'Tên riêng',avatar:'/api/account/avatar?id='+old})}),Date.now());
 h.sqlite.prepare('INSERT INTO account_files(id,account_id,object_key,content_type,created_at) VALUES(?,?,?,?,?)').run(old,owner,'avatars/'+owner+'/'+old,'image/jpeg',Date.now());
 h.bucket.set('avatars/'+owner+'/'+old,{data:new Uint8Array([255,216,255,224]),type:'image/jpeg'});
 const session=async()=>{const response=await handleAccountRequest(new Request('https://app.test/api/account/session',{headers:{Authorization:'Bearer '+h.people.A.token}}),h.env);assert.equal(response.status,200);return response.json();};
 assert.equal((await session()).appearance.avatar,'/api/account/avatar?id='+old);
 assert.equal((await h.request('/avatars/'+owner,'A')).status,200);
 assert.equal((await h.request('/avatars/'+owner,'B')).status,404);
 const uploaded=await upload(h);const saved=await h.request('/profiles/me','A','PUT',style({avatarId:uploaded,avatarChanged:true}));assert.equal(saved.status,200);let p=(await saved.json()).profile;
 const fresh=await session();assert.equal(fresh.appearance.avatar,'/api/community/media/'+uploaded);assert.equal(fresh.appearance.version,p.avatar_updated_at);
 const post=await create(h,payload({audience:'community'}));await h.profile('B');await h.request('/posts/'+post+'/comments','B','POST',{body:'Một lời nhắn.'});
 const feed=await h.feed('A','mine');assert.equal(feed.posts[0].author_avatar_version,p.updated_at);
 const comments=(await(await h.request('/posts/'+post+'/comments','A')).json()).comments;assert.equal(comments[0].author_id,h.people.B.id);assert.ok(Number.isSafeInteger(comments[0].author_avatar_version));
 for(const who of [null,'B','C'])assert.equal((await h.request('/avatars/'+owner,who)).status,404);
 const visible=await h.request('/profiles/me','A','PUT',style({avatarId:uploaded,expected:p.updated_at,audience:'community'}));p=(await visible.json()).profile;
 const photo=await h.request('/avatars/'+owner);assert.equal(photo.status,200);assert.match(photo.headers.get('Cache-Control'),/no-store/);assert.match(photo.headers.get('Vary'),/Cookie/);
 const removed=await h.request('/avatar','A','PUT',{avatarId:null,expected:p.updated_at});assert.equal(removed.status,200);const empty=(await removed.json()).profile;
 assert.ok(empty.avatar_updated_at>0);assert.equal((await session()).appearance.avatar,'');assert.equal((await h.request('/avatars/'+owner,'A')).status,404);
 assert.equal(h.sqlite.prepare('SELECT id FROM account_files WHERE id=?').get(old).id,old,'the legacy file is retained but never resurrected');
});

test('avatar changes preserve profile settings and reject stale, foreign and attached photos',async()=>{
 const h=harness();await connect(h);const first=await upload(h),other=await upload(h,'B');
 let result=await h.request('/profiles/me','A','PUT',style({avatarId:first,audience:'friends'})),p=(await result.json()).profile;
 const owner=h.people.A.id;
 assert.equal((await h.request('/avatars/'+owner,'B')).status,200);assert.equal((await h.request('/avatars/'+owner,'A','GET',undefined,{Cookie:''})).status,200);
 assert.equal((await h.request('/avatars/'+owner+'?preview=public','A')).status,404);
 assert.equal((await h.request('/avatar',null,'PUT',{avatarId:null,expected:p.updated_at})).status,401);
 assert.equal((await h.request('/avatar','A','PUT',{avatarId:other,expected:p.updated_at})).status,400);
 assert.equal((await h.request('/avatar','A','PUT',{avatarId:null,expected:0})).status,409);
 const used=await upload(h);await create(h,payload({photos:[used]}));assert.equal((await h.request('/avatar','A','PUT',{avatarId:used,expected:p.updated_at})).status,400);
 const replacement=await upload(h);result=await h.request('/avatar','A','PUT',{avatarId:replacement,expected:p.updated_at});assert.equal(result.status,200);const next=(await result.json()).profile;
 assert.equal(next.avatar_id,replacement);for(const field of ['bio','status_text','theme','profile_audience','display_name','friend_code'])assert.equal(next[field],p[field]);assert.deepEqual(next.interests,p.interests);
 assert.equal((await h.request('/media/'+first,'A')).status,404);
});
