import test from 'node:test';
import assert from 'node:assert/strict';
import {quickSavedDestination,quickReceiptLabel,quickCopyReceipt} from '../lib/quick-receipt.mjs';
import {validAssistantAction} from '../lib/assistant-protocol.mjs';
import {resolveAssistantLaunch} from '../lib/assistant-navigation.mjs';
import {addQuickReminder} from '../lib/quick-actions.ts';
import {applyTaskAction} from '../lib/task-board.ts';
import {emptyDiary} from '../lib/everyday.ts';

test('each saved preparation names its real app without seeding a new draft',()=>{
 const apps={reminder:'calendar',task:'tasks',note:'notes',shopping:'shopping',bill:'money',writing:'message',packing:'pack',home:'homecare'};
 for(const [kind,appId] of Object.entries(apps)){
  const route=quickSavedDestination({kind,zone:'kitchen',scenario:'work'});
  assert.equal(route.appId,appId);assert.equal(validAssistantAction(route),true);
  assert.doesNotMatch(route.label,/Mở nội dung đã lưu/);
  if(kind==='writing'){assert.equal(route.variant,undefined);assert.deepEqual(resolveAssistantLaunch(route).launch,{});}
  if(kind==='bill')assert.equal(resolveAssistantLaunch(route).walletView,'bill');
 }
 for(const zone of ['desk','kitchen','bed','entry','guest','clothes','clutter'])assert.equal(resolveAssistantLaunch(quickSavedDestination({kind:'home',zone})).homeZone,zone);
});

test('the reminder receipt opens the ID returned by the successful save',()=>{
 const prepared={kind:'reminder',title:'Mang hồ sơ',day:'2026-10-09',time:'08:30',repeat:'none'};
 const next=addQuickReminder(emptyDiary(),prepared,'saved-reminder',1);
 const route=quickSavedDestination(prepared,{reminderId:next.reminder.id,taskId:'not-a-reminder'});
 assert.deepEqual(route,{label:'Mở lời nhắc trong Lịch',appId:'calendar',recordKind:'reminder',recordId:'saved-reminder'});
 assert.equal(resolveAssistantLaunch(route,{values:{diary:next.value}}).launch.reminderId,next.reminder.id);
});

test('a task receipt targets the newly created ID, not another task with the same title',()=>{
 const item={id:'saved-task',text:'Nộp bài',promoted:true,done:false,createdAt:'08/10'};
 const next=applyTaskAction([{...item,id:'older-task'}],{type:'save',item});
 const route=quickSavedDestination({kind:'task'},{taskId:item.id,reminderId:'not-a-task'});
 assert.deepEqual(route,{label:'Mở việc vừa thêm',appId:'tasks',recordKind:'task',recordId:'saved-task'});
 assert.equal(resolveAssistantLaunch(route,{tasks:next.items}).launch.taskId,item.id);
 assert.deepEqual(quickSavedDestination({kind:'note'},{taskId:item.id}),{label:'Mở Ghi nhanh',appId:'notes'});
});

test('renamed records retain their destination; removed records open a normal read-only view',()=>{
 const taskRoute=quickSavedDestination({kind:'task'},{taskId:'t'}),reminderRoute=quickSavedDestination({kind:'reminder'},{reminderId:'r'});
 const input={tasks:[{id:'t',text:'Tên mới'}],values:{diary:{reminders:[{id:'r',title:'Tên mới'}]}}};
 const before=JSON.stringify(input);
 assert.equal(resolveAssistantLaunch(taskRoute,input).launch.taskId,'t');
 assert.equal(resolveAssistantLaunch(reminderRoute,input).launch.reminderId,'r');
 assert.equal(JSON.stringify(input),before);
 for(const tasks of [[],[{id:'t',deletedAt:1}],[{id:'another',text:'Tên mới'}]])assert.deepEqual(resolveAssistantLaunch(taskRoute,{tasks}).launch,{});
 assert.deepEqual(resolveAssistantLaunch(reminderRoute,{values:{diary:{reminders:[]}}}).launch,{});
});

test('returning to Home keeps the live selection instead of reseeding a stale receipt',()=>{
 const prepared={kind:'home',zone:'kitchen',light:true},current={zone:'desk',light:false};
 const before=JSON.stringify({prepared,current});
 const route=quickSavedDestination(prepared,{homeZone:current.zone});
 assert.equal(resolveAssistantLaunch(route).homeZone,current.zone);
 assert.equal(JSON.stringify({prepared,current}),before);
 assert.equal(resolveAssistantLaunch(quickSavedDestination(prepared)).homeZone,'kitchen','The initial save opens the newly confirmed zone');
});

test('unsupported preparations, invalid IDs and unknown home zones cannot escape the allowlist',()=>{
 for(const kind of ['unknown','__proto__','constructor','route'])assert.equal(quickSavedDestination({kind}),null);
 assert.equal(quickSavedDestination(null),null);
 for(const id of ['',123,'a/b','x'.repeat(121)]){
  const route=quickSavedDestination({kind:'reminder'},{reminderId:id});
  assert.deepEqual(route,{label:'Mở Lịch',appId:'calendar'});assert.equal(validAssistantAction(route),true);
 }
 const home=quickSavedDestination({kind:'home',zone:'unknown'});
 assert.deepEqual(home,{label:'Mở Nhà ở',appId:'homecare'});assert.equal(validAssistantAction(home),true);
});

test('copied, unsaved, saved and selected states describe only what the user confirmed',()=>{
 assert.equal(quickReceiptLabel({kind:'writing'},false),'Chưa lưu · bạn có thể sửa');
 assert.equal(quickReceiptLabel({kind:'writing'},true),'Đã lưu · Soạn lời');
 assert.equal(quickReceiptLabel({kind:'home'},true),'Đã chọn · Nhà ở');
 assert.equal(quickReceiptLabel({kind:'route'},false),'Mở công cụ');
 assert.match(quickCopyReceipt('writing'),/Đã sao chép\. Chưa gửi tin nhắn và chưa lưu/);
 assert.match(quickCopyReceipt('bill'),/Đã sao chép kết quả\. Bảng này chưa lưu vào Ví/);
 const prepared={kind:'reminder'},receipt={reminderId:'r'},before=JSON.stringify({prepared,receipt});
 const route=quickSavedDestination(prepared,receipt);route.appId='unknown';
 assert.equal(JSON.stringify({prepared,receipt}),before);
 assert.equal(quickSavedDestination(prepared,receipt).appId,'calendar');
});
