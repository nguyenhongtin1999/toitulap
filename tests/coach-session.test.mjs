import test from 'node:test';
import assert from 'node:assert/strict';
import {createCoachSession,readCoachSession,rememberCoachSession,clearCoachSession,pruneCoachSession,latestCoachAnswerId} from '../lib/coach-session.mjs';
import {COACH_HISTORY_LIMIT,COACH_MESSAGE_LIMIT,appendCoachTurn,removeCoachConversation,restoreCoachHistory,validCoachHistoryRecord} from '../lib/coach-history.mjs';
import {createAppNavigation,openAppNavigation,backAppNavigation,exitAppNavigation} from '../lib/app-navigation.ts';
import {prepareQuickAction} from '../lib/quick-start.mjs';

const view={dataOpen:true,connectionsOpen:true,modesOpen:false,appQuery:'soan do',appGroup:'Tất cả',openAnswerIds:[3],openSourceIds:[3],toolsScrollTop:186,suggestionsOpen:true};
const at=Date.parse('2026-10-07T10:00:00Z');
const answer={id:3,role:'assistant',text:'Bản chuẩn bị',quickRequest:'Nhắc tôi mai 8h mang hồ sơ',quickAt:at};
const conversation={id:'a',updatedAt:at,messages:[{id:2,role:'user',text:answer.quickRequest},answer]};
const draft={id:3,state:{prepared:{...prepareQuickAction(answer.quickRequest,new Date(at)),title:'Mang bản đã chỉnh',time:'08:30'},saved:false,error:'',status:'',undo:null,savedReminder:null}};

test('a tool round trip restores the edited draft, filters and reading position of its conversation',()=>{
 let memory=rememberCoachSession(createCoachSession('guest'),'guest','a',{view,draft,scrollTop:624});
 const original=JSON.stringify(memory);
 let navigation=openAppNavigation(createAppNavigation('guest',2),{app:null,homePage:2,scrollTop:0},{app:'coach',homePage:2,scrollTop:0});
 navigation=openAppNavigation(navigation,{...navigation.current,scrollTop:624},{app:'calendar',homePage:2,scrollTop:0});
 navigation=backAppNavigation(navigation);
 const retained=readCoachSession(memory,'guest','a');
 assert.equal(navigation.current.app,'coach');assert.equal(navigation.current.scrollTop,retained.scrollTop);
 assert.equal(retained.view.appQuery,'soan do');assert.equal(retained.view.connectionsOpen,true);
 assert.deepEqual(retained.view.openAnswerIds,[3]);
 assert.deepEqual(retained.view.openSourceIds,[3]);
 assert.equal(retained.view.toolsScrollTop,186);
 assert.equal(retained.view.suggestionsOpen,true);
 assert.equal(retained.draft.state.prepared.title,'Mang bản đã chỉnh');assert.equal(retained.draft.state.prepared.time,'08:30');
 assert.equal(JSON.stringify(memory),original);
});

test('Checklist and Utilities can return through the dock without reviving an old navigation chain',()=>{
 const memory=rememberCoachSession(createCoachSession('guest'),'guest','a',{view,scrollTop:472});
 for(const homePage of [1,2]){
  let navigation=openAppNavigation(createAppNavigation('guest'),{app:null,homePage:0,scrollTop:0},{app:'coach',homePage:0,scrollTop:0});
  navigation=exitAppNavigation(navigation,homePage);
  const retained=readCoachSession(memory,'guest','a');
  navigation=openAppNavigation(navigation,navigation.current,{app:'coach',homePage,scrollTop:retained.scrollTop});
  assert.equal(navigation.current.scrollTop,472);assert.equal(navigation.current.homePage,homePage);
  assert.deepEqual(navigation.history.map(route=>route.app),[null]);
  assert.equal(backAppNavigation(navigation).current.app,null);
 }
});

test('owner changes clear all UI drafts and reject callbacks from the previous owner',()=>{
 const previous=rememberCoachSession(createCoachSession('member-a'),'member-a','a',{draft,view});
 assert.equal(readCoachSession(previous,'member-b','a'),undefined);
 assert.strictEqual(rememberCoachSession(previous,'member-b','a',{draft}),previous);
 const next=pruneCoachSession(previous,'member-b',[conversation]);
 assert.deepEqual(next,createCoachSession('member-b'));
 assert.strictEqual(rememberCoachSession(next,'member-a','a',{draft}),next);
 assert.equal(readCoachSession(next,'member-b','a'),undefined);
});

test('conversations keep separate UI state; starting fresh does not alter a saved conversation',()=>{
 let memory=rememberCoachSession(createCoachSession('guest'),'guest','a',{view,draft});
 memory=rememberCoachSession(memory,'guest','b',{view:{...view,appQuery:'lịch'},scrollTop:120});
 memory=rememberCoachSession(memory,'guest',null,{view:{...view,appQuery:'nhà'}});
 memory=clearCoachSession(memory,'guest',null);
 assert.equal(readCoachSession(memory,'guest',null),undefined);
 assert.equal(readCoachSession(memory,'guest','a').draft.state.prepared.title,'Mang bản đã chỉnh');
 assert.equal(readCoachSession(memory,'guest','b').view.appQuery,'lịch');
});

test('deleting a conversation discards its draft while preserving another saved receipt',()=>{
 const saved={...draft,state:{...draft.state,saved:true,status:'Đã thêm vào Lịch.',savedReminder:{id:'r',title:'Mang bản đã chỉnh'},savedRoute:{label:'Mở lời nhắc trong Lịch',appId:'calendar',recordKind:'reminder',recordId:'r'}}};
 let memory=rememberCoachSession(createCoachSession('guest'),'guest','a',{view,draft});
 memory=rememberCoachSession(memory,'guest','b',{draft:saved});
 const history={conversations:[conversation,{...conversation,id:'b'}],activeId:'a',drafts:{}};
 const next=removeCoachConversation(history,'a');
 memory=pruneCoachSession(memory,'guest',next.conversations);
 assert.equal(readCoachSession(memory,'guest','a'),undefined);
 assert.equal(readCoachSession(memory,'guest','b').draft.state.saved,true);
 assert.equal(readCoachSession(memory,'guest','b').draft.state.savedReminder.id,'r');
 assert.deepEqual(readCoachSession(memory,'guest','b').draft.state.savedRoute,saved.state.savedRoute);
});

test('history trimming removes an expired draft without resetting the conversation filters',()=>{
 let history={conversations:[conversation],activeId:'a',drafts:{}};
 for(let index=0;index<COACH_MESSAGE_LIMIT;index++)history=appendCoachTurn(history,'a',{id:10+index*2,role:'user',text:'Hỏi tiếp'},{id:11+index*2,role:'assistant',text:'Một bước'},at+index);
 const original=rememberCoachSession(createCoachSession('guest'),'guest','a',{view,draft});
 const memory=pruneCoachSession(original,'guest',history.conversations);
 assert.equal(validCoachHistoryRecord(history),true);
 assert.equal(readCoachSession(memory,'guest','a').draft,undefined);
 assert.deepEqual(readCoachSession(memory,'guest','a').view,view);
 assert.equal(readCoachSession(original,'guest','a').draft.id,3);
});

test('memory is bounded and recent conversations remain available',()=>{
 let memory=createCoachSession('guest');
 for(let index=0;index<COACH_HISTORY_LIMIT+1;index++)memory=rememberCoachSession(memory,'guest','thread-'+index,{scrollTop:index});
 memory=rememberCoachSession(memory,'guest','thread-0',{scrollTop:99});
 memory=rememberCoachSession(memory,'guest',null,{view});
 assert.equal(Object.keys(memory.entries).length,COACH_HISTORY_LIMIT+1);
 assert.equal(readCoachSession(memory,'guest','thread-1'),undefined);
 assert.equal(readCoachSession(memory,'guest','thread-0').scrollTop,99);
 assert.equal(readCoachSession(memory,'guest',null).view.connectionsOpen,true);
});

test('opening history targets the latest assistant answer, including a thread ending in a user message',()=>{
 assert.equal(latestCoachAnswerId([{id:1,role:'assistant',text:'Welcome'}]),null);
 assert.equal(latestCoachAnswerId([]),null);
 assert.equal(latestCoachAnswerId([...conversation.messages,{id:4,role:'assistant',text:'Gần nhất'},{id:5,role:'user',text:'Chưa có trả lời'}]),4);
 assert.equal(latestCoachAnswerId(conversation.messages),3);
});

test('restoring saved history starts with fresh UI memory and keeps the existing data schema',()=>{
 const history={conversations:[conversation],activeId:'a',drafts:{a:'Chưa gửi'}};
 const persisted=JSON.stringify(history),restored=restoreCoachHistory(persisted,{},()=>true);
 const memory=rememberCoachSession(createCoachSession('guest'),'guest','a',{view,draft});
 assert.equal(validCoachHistoryRecord(restored),true);
 assert.ok(readCoachSession(memory,'guest','a'));
 assert.equal(readCoachSession(createCoachSession('guest'),'guest',restored.activeId),undefined);
 assert.deepEqual(Object.keys(restored).sort(),['activeId','conversations','drafts']);
 assert.doesNotMatch(persisted,/Mang bản đã chỉnh|08:30|scrollTop|connectionsOpen|openAnswerIds|openSourceIds/);
});
