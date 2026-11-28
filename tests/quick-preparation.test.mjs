import test from 'node:test';
import assert from 'node:assert/strict';
import {prepareQuickAction,quickBill} from '../lib/quick-start.mjs';
import {quickPreparationErrors,addQuickReminder,startQuickPacking} from '../lib/quick-actions.ts';
import {emptyDiary} from '../lib/everyday.ts';
import {emptyPacking,LIFE_KEYS} from '../lib/life-tools.ts';
import {validLifeRecord} from '../lib/life-records.mjs';

const at=Date.parse('2026-10-08T08:00:00+07:00');
const prepare=text=>prepareQuickAction(text,new Date(at));

test('valid editable preparations retain optional days and genuine zero without modifying drafts',()=>{
 for(const text of ['Nhắc tôi mai 8h mang hồ sơ','Việc nộp bài','Ý tưởng góc đọc sách','Chia 0đ cho 3 người','Soạn đồ du lịch 2 ngày','Dọn bếp','Soạn tin báo trễ 15 phút','Mua sữa, trứng','Chuyển tiền cho bạn giúp tôi']){
  const prepared=prepare(text),before=JSON.stringify(prepared);
  assert.deepEqual(quickPreparationErrors(prepared),{},text);
  assert.equal(JSON.stringify(prepared),before);
 }
 assert.equal(quickBill('0',3).total,0);
});

test('feedback identifies fields that cannot be confirmed, while the draft stays available for correction',()=>{
 const reminder=prepare('Nhắc tôi mai 8h mang hồ sơ'),bill=prepare('Chia 360k cho 3 người'),packing=prepare('Soạn đồ du lịch 2 ngày');
 for(const [prepared,fields] of [
  [{...reminder,title:'  ',day:'2026-02-30',time:'25:00'},['title','day','time']],
  [{...reminder,repeat:'unknown'},['repeat']],
  [{...prepare('Việc nộp bài'),day:'2026-02-30'},['day']],
  [{...prepare('Ý tưởng góc đọc sách'),title:'a'.repeat(501)},['title']],
  [{...bill,amount:'',people:1.5},['amount','people']],
  [{...bill,amount:'100000000000',people:31},['amount','people']],
  [{...packing,title:'a'.repeat(81),context:{...packing.context,days:1.5}},['title','days']],
  [{...prepare('Dọn bếp'),zone:'unknown'},['zone']],
  [{...prepare('Soạn tin báo trễ 15 phút'),draft:'  '},['draft']],
  [{...prepare('Mua sữa, trứng'),titles:['','  ']},['titles']],
  [{...prepare('Mua sữa, trứng'),titles:['a'.repeat(121)]},['titles']],
 ]){
  const before=JSON.stringify(prepared),errors=quickPreparationErrors(prepared);
  assert.deepEqual(Object.keys(errors),fields);assert.ok(Object.values(errors).every(Boolean));
  assert.equal(JSON.stringify(prepared),before);
 }
});

test('reminder and packing confirmation enforce the same bounds as their persistent records',()=>{
 const reminder=prepare('Nhắc tôi mai 8h mang hồ sơ'),packing=prepare('Soạn đồ du lịch 2 ngày');
 const request={...packing,title:'a'.repeat(80)};
 const saved=startQuickPacking(emptyPacking(),request,'trip',at);
 assert.equal(validLifeRecord(LIFE_KEYS.packing,saved),true);
 assert.deepEqual(quickPreparationErrors(request),{});
 assert.throws(()=>startQuickPacking(emptyPacking(),{...request,title:'a'.repeat(81)},'trip',at),/80 ký tự/);
 for(const days of [0,1.5,31])assert.throws(()=>startQuickPacking(emptyPacking(),{...request,context:{...request.context,days}},'trip',at),/1 đến 30 ngày/);
 assert.throws(()=>addQuickReminder(emptyDiary(),{...reminder,repeat:'unknown'},'r',at),/lặp lại/);
 const savedReminder=addQuickReminder(emptyDiary(),{...reminder,title:'a'.repeat(150)},'r',at);
 assert.equal(savedReminder.reminder.title.length,150);
});
