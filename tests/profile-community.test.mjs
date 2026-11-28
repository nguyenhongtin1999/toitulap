import test from 'node:test';
import assert from 'node:assert/strict';
import {parseProfileCommunity,mergeProfilePosts,profileText} from '../lib/profile-community.ts';
const owner='owner-a',id='11111111-1111-4111-8111-111111111111';
const post=(patch={})=>({id,author_id:owner,author_name:'Bình',audience:'friends',topic:'Nhà cửa',body:'Góc nhà hôm nay',created_at:1790000000000,likes:2,comments:1,...patch});
test('profile parser keeps only the current owner, safe audience and valid records',()=>{
 const value=parseProfileCommunity({posts:[post(),post({id:'bad'}),post({author_id:'another'}),post({audience:'invalid'}),post({created_at:-1})],profile:{account_id:'another',display_name:'Khác',friend_code:'ABCDEF123456'},stats:{posts:6,friends:-3,groups:'4'},next:'bad'},owner);
 assert.equal(value.posts.length,1);assert.equal(value.profile,null);assert.deepEqual(value.stats,{posts:6,friends:0,groups:0});assert.equal(value.next,null);
 assert.throws(()=>parseProfileCommunity(null,owner));assert.throws(()=>parseProfileCommunity({posts:[]},owner));assert.throws(()=>parseProfileCommunity({posts:[],stats:{}},''));
});
test('paginated profile updates duplicate posts without mutating previous pages',()=>{
 const before=[post()],after=mergeProfilePosts(before,[post({likes:5}),post({id:'22222222-2222-4222-8222-222222222222'})]);
 assert.equal(after.length,2);assert.equal(after[0].likes,5);assert.equal(before[0].likes,2);
 const parsed=parseProfileCommunity({posts:after,profile:{account_id:owner,display_name:'Bình',friend_code:'ABCDEF123456'},stats:{posts:2,friends:1,groups:0},next:'1790000000000:'+id},owner);
 assert.equal(parsed.profile.display_name,'Bình');assert.equal(parsed.next,'1790000000000:'+id);
});
test('private profile search handles Vietnamese accents and does not change displayed content',()=>{assert.equal(profileText('Đã dọn góc BẾP'),'da don goc bep');});
