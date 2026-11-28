import test from 'node:test';
import assert from 'node:assert/strict';
import {communityRequest} from '../lib/community-request.mjs';
import {createExploreDraftSession} from '../lib/explore-drafts.mjs';

const stalledFetch=(_url,{signal})=>new Promise((_resolve,reject)=>{
 if(signal.aborted)reject(signal.reason);
 else signal.addEventListener('abort',()=>reject(signal.reason),{once:true});
});

test('feed requests time out even when the view supplies a cancellation signal',async()=>{
 const outer=new AbortController();
 await assert.rejects(communityRequest('/feed?scope=all','member-a',{signal:outer.signal},{fetcher:stalledFetch,timeoutMs:15}),/đang chậm/);
 assert.equal(outer.signal.aborted,false);
});

test('closing a view cancels its request without reporting a timeout',async()=>{
 const outer=new AbortController(),reason=new DOMException('View closed','AbortError');
 const pending=communityRequest('/feed?scope=all','member-a',{signal:outer.signal},{fetcher:stalledFetch,timeoutMs:1000});
 outer.abort(reason);
 await assert.rejects(pending,error=>error===reason);
});

test('requests keep account headers, caller options and localized server errors',async()=>{
 await assert.rejects(communityRequest('/posts','member-a',{method:'POST',headers:{'Content-Type':'application/json'},body:'{"body":"hello"}'},{fetcher:async(url,options)=>{
  assert.equal(url,'/api/community/posts');
  assert.equal(options.method,'POST');
  assert.equal(options.headers.get('X-TTL-Account'),'member-a');
  assert.equal(options.headers.get('X-TTL-Request'),'1');
  assert.equal(options.headers.get('Content-Type'),'application/json');
  assert.equal(options.credentials,'same-origin');
  assert.equal(options.cache,'no-store');
  return Response.json({error:'Bạn cần đăng nhập.'},{status:401});
 }}),/Bạn cần đăng nhập/);
});

test('unreadable responses and offline connections show a retryable message',async()=>{
 for(const body of ['<html>Offline</html>','null','[]']){
  await assert.rejects(communityRequest('/feed','',{}, {fetcher:async()=>new Response(body)}),/Chưa đọc được/);
 }
 await assert.rejects(communityRequest('/feed','',{}, {fetcher:async()=>{throw new TypeError('Failed to fetch');}}),/Kiểm tra mạng/);
});

test('a slow response body is covered by the same request timeout',async()=>{
 await assert.rejects(communityRequest('/feed','',{}, {timeoutMs:15,fetcher:async(_url,{signal})=>({ok:true,json:()=>stalledFetch('',{signal})})}),/đang chậm/);
});

test('drafts survive view removal and keep each conversation separate',()=>{
 const session=createExploreDraftSession();session.selectOwner('member-a');
 let changes=0;const closeView=session.subscribe(()=>changes++);
 session.editCompose('member-a',{body:'Ý tưởng đang viết',audience:'friends',topic:'Chuyện tự lập'});
 session.editComment('member-a','post-a','Bình luận đang viết');closeView();
 const reopenView=session.subscribe(()=>changes++);
 assert.equal(session.getSnapshot().compose.body,'Ý tưởng đang viết');
 session.editComment('member-a','post-b','Một cuộc trò chuyện khác');
 assert.deepEqual(session.getSnapshot().comments,{'post-a':'Bình luận đang viết','post-b':'Một cuộc trò chuyện khác'});
 assert.equal(changes,3);reopenView();
});

test('a delayed publication never erases a newer post draft',()=>{
 const session=createExploreDraftSession();session.selectOwner('member-a');
 session.editCompose('member-a',{body:'Phần đã gửi'});
 const submitted={...session.getSnapshot().compose};
 session.editCompose('member-a',{body:'Phần vừa sửa'});
 assert.equal(session.clearComposeIf('member-a',submitted),false);
 assert.equal(session.getSnapshot().compose.body,'Phần vừa sửa');
 session.editCompose('member-a',{body:submitted.body,audience:'friends'});
 assert.equal(session.clearComposeIf('member-a',submitted),false);
 session.editCompose('member-a',{audience:submitted.audience,topic:'Mẹo hay'});
 assert.equal(session.clearComposeIf('member-a',submitted),false);
 session.editCompose('member-a',{topic:submitted.topic});
 assert.equal(session.clearComposeIf('member-a',submitted),true);
 assert.equal(session.getSnapshot().compose.body,'');
});

test('posting one comment keeps newer text and drafts for other posts',()=>{
 const session=createExploreDraftSession();session.selectOwner('member-a');
 session.editComment('member-a','post-a','Phần đã gửi');
 session.editComment('member-a','post-b','Bản nháp khác');
 session.editComment('member-a','post-a','Vừa bổ sung');
 assert.equal(session.clearCommentIf('member-a','post-a','Phần đã gửi'),false);
 assert.equal(session.clearCommentIf('member-a','post-a','Vừa bổ sung'),true);
 assert.deepEqual(session.getSnapshot().comments,{'post-b':'Bản nháp khác'});
});

test('an action remains locked across view changes and cannot be sent twice',()=>{
 const session=createExploreDraftSession();session.selectOwner('member-a');
 const token=session.lock('member-a');assert.equal(typeof token,'symbol');
 assert.equal(session.lock('member-a'),null);
 assert.equal(session.getSnapshot().busy,true);
 session.release(Symbol('another action'));assert.equal(session.getSnapshot().busy,true);
 session.release(token);assert.equal(session.getSnapshot().busy,false);
 assert.equal(typeof session.lock('member-a'),'symbol');
});

test('switching accounts drops private drafts and rejects stale callbacks',()=>{
 const session=createExploreDraftSession();session.selectOwner('member-a');
 session.editCompose('member-a',{body:'Riêng tư'});session.editComment('member-a','post-a','Riêng tư');
 const previous=session.lock('member-a');session.selectOwner('member-b');
 assert.equal(session.getSnapshot().compose.body,'');assert.deepEqual(session.getSnapshot().comments,{});
 const current=session.lock('member-b');
 session.editCompose('member-a',{body:'Kết quả cũ'});session.editComment('member-a','post-a','Kết quả cũ');session.release(previous);
 assert.equal(session.getSnapshot().compose.body,'');assert.deepEqual(session.getSnapshot().comments,{});assert.equal(session.getSnapshot().busy,true);
 session.release(current);assert.equal(session.getSnapshot().busy,false);
});
