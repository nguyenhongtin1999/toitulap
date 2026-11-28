import test from 'node:test';
import assert from 'node:assert/strict';
import {readQuickSchedule,prepareQuickAction,parseQuickMoney,quickBill,nextActions,vietnamNow} from '../lib/quick-start.mjs';
import {addQuickReminder,addQuickShopping,startQuickPacking,saveQuickBill,hasBillContent} from '../lib/quick-actions.ts';
import {emptyDiary,emptyShopping,emptyFinance} from '../lib/everyday.ts';
import {emptyPacking,emptyHome,emptyWriting,resolvePacking,LIFE_KEYS} from '../lib/life-tools.ts';
import {validEverydayRecord} from '../lib/everyday-records.mjs';
const now=new Date('2026-09-29T05:00:00Z'); // Tuesday, noon in Vietnam
const empty=()=>({diary:emptyDiary(),shopping:emptyShopping(),finance:emptyFinance(),packing:emptyPacking(),home:emptyHome(),writing:emptyWriting()});

test('reminder parses one phrase with accents, preserves title and distinguishes tôi from tối',()=>{
 const morning=prepareQuickAction('Nhắc tôi ngày mai 8h mang hồ sơ',now);
 assert.equal(morning.kind,'reminder');assert.equal(morning.time,'08:00');assert.equal(morning.day,'2026-09-30');assert.equal(morning.title,'mang hồ sơ');
 assert.equal(prepareQuickAction('Nhắc tôi tối mai 8h mang hồ sơ',now).time,'20:00');
 assert.equal(prepareQuickAction('Nhắc tôi mai mang hồ sơ',now).time,'09:00');
 assert.equal(prepareQuickAction('Mai 8h30 nhắc mang hồ sơ',now).title,'mang hồ sơ');
 assert.equal(prepareQuickAction('Mai 8h30 nhắc mang hồ sơ',now).time,'08:30');
 assert.equal(prepareQuickAction('nhac toi mai 8h mang ho so',now).title,'mang ho so');
 assert.equal(prepareQuickAction('Nhắc tôi mai 8h mang hồ sơ'.normalize('NFD'),now).title,'mang hồ sơ');
 assert.equal(prepareQuickAction('Nhắc tôi vào 8 giờ sáng mai mang hồ sơ',now).title,'mang hồ sơ');
 assert.equal(prepareQuickAction('Nhắc tôi lúc 8h tối mai mang hồ sơ',now).title,'mang hồ sơ');
 assert.equal(prepareQuickAction('Nhắc tôi lúc 8h tối mai mang hồ sơ',now).time,'20:00');
});
test('calendar defaults are explicit, follow Vietnam day and respect year boundaries',()=>{
 assert.equal(vietnamNow(new Date('2026-12-31T18:00:00Z')).day,'2027-01-01');
 const pastHour=prepareQuickAction('Nhắc 8h mang hồ sơ',now);assert.equal(pastHour.day,'2026-09-30');assert.ok(pastHour.assumptions.length);
 const noTime=prepareQuickAction('Nhắc mang hồ sơ',now);assert.equal(noTime.time,'12:30');assert.ok(noTime.assumptions.length);
 assert.equal(prepareQuickAction('Nhắc mai mang đồ',new Date('2026-12-31T05:00:00Z')).day,'2027-01-01');
 assert.equal(readQuickSchedule('Nhắc thứ 6 8h mang đồ mỗi tuần',now).day,'2026-10-02');
 assert.equal(readQuickSchedule('Nhắc thứ 6 8h mang đồ mỗi tuần',now).repeat,'weekly');
});
test('invalid dates and times cannot be silently converted into scheduled records',()=>{
 for(const text of ['Nhắc 31/2/2026 8h mang đồ','Nhắc mai 25h mang đồ','Nhắc mai 8h75 mang đồ']){
  const p=prepareQuickAction(text,now);assert.ok(p.error,text);assert.throws(()=>addQuickReminder(emptyDiary(),p,'r',1));
 }
 assert.equal(readQuickSchedule('Nhắc 29/2/2028 8h mang đồ',now).day,'2028-02-29');
});
test('Vietnam money formats and odd remainders conserve the exact total',()=>{
 for(const [input,value] of [['360k',360000],['1,5 triệu',1500000],['1.500.000',1500000],['1.000k',1000000],['360000đ',360000]])assert.equal(parseQuickMoney(input),value,input);
 for(const input of ['-1','1,2,3k','Infinity','999999999999'])assert.equal(parseQuickMoney(input),null);
 for(const text of ['Chia 360k cho 3 người','Chia cho 3 người 360 nghìn']){const p=prepareQuickAction(text,now);assert.equal(p.kind,'bill');assert.equal(p.amount,'360000');assert.equal(p.people,3);assert.deepEqual(p.assumptions,[]);}
 const bill=quickBill('100001',3);assert.equal(bill.shares.reduce((a,b)=>a+b,0),100001);assert.ok(Math.max(...bill.shares)-Math.min(...bill.shares)<=1);
 assert.equal(prepareQuickAction('Chia -360k cho 3 người',now).amount,'');
 assert.equal(quickBill('1000',0),null);assert.equal(quickBill('1000',31),null);
 assert.equal(prepareQuickAction('Chia 100k cho 99 người',now).people,99);
});
test('requests with extra amounts or fees route to full bill instead of silently dropping money',()=>{
 for(const text of ['Chia 360k và 50k cho 3 người','Chia 360k cho 3 người đã trả 100k','Chia 360k cho 3 người giảm giá 20k']){const p=prepareQuickAction(text,now);assert.equal(p.kind,'route');assert.equal(p.action.variant,'bill');}
});
test('packing defaults do not infer weather from place names or purchases',()=>{
 assert.equal(prepareQuickAction('Soạn đồ đi Đà Nẵng 3 ngày',now).context.weather,'none');
 assert.equal(prepareQuickAction('Soạn đồ du lịch mua áo',now).context.weather,'none');
 assert.equal(prepareQuickAction('Soạn đồ du lịch 3 ngày trời mưa',now).context.weather,'rain');
 assert.equal(prepareQuickAction('Soạn đồ công tác 3 ngày máy bay',now).context.purpose,'work');
 assert.equal(prepareQuickAction('Soạn đồ công tác 3 ngày máy bay',now).context.air,true);
 assert.ok(prepareQuickAction('Soạn đồ du lịch',now).assumptions.length);
});
test('shopping and writing prepare usable content without sending or buying',()=>{
 assert.deepEqual(prepareQuickAction('Mua sữa, bánh và trứng',now).titles,['sữa','bánh','trứng']);
 assert.equal(prepareQuickAction('Soạn tin báo trễ 15 phút',now).kind,'writing');
 assert.match(prepareQuickAction('Soạn tin báo trễ 15 phút',now).draft,/15 phút/);
 assert.equal(prepareQuickAction('Việc mai nộp bài',now).day,'2026-09-30');
 assert.equal(prepareQuickAction('Ý tưởng làm một góc đọc sách',now).kind,'note');
 assert.equal(prepareQuickAction('Nhà đang cháy',now).action.appId,'incident');
 assert.equal(prepareQuickAction('Chuyển tiền cho bạn giúp tôi',now).kind,'route');
});
test('empty account has no invented priorities; only user records enter shortlist',()=>{
 const values=empty();assert.deepEqual(nextActions(values,[],now),[]);
 const tasks=[{id:'future',promoted:true,dueOn:'2026-10-01',done:false},{id:'note',promoted:false,done:false},{id:'archived',promoted:true,archivedAt:1},{id:'old',text:'Việc đã đến ngày',promoted:true,dueOn:'2026-09-28',done:false}];
 assert.deepEqual(nextActions(values,tasks,now).map(a=>a.recordId),['old']);
});
test('due reminders respect quiet hours, acknowledgement and unresolved account conflicts',()=>{
 const values=empty();values.diary.reminders=[{id:'r',title:'Nhắc',day:'2026-09-29',time:'08:00',active:true,ack:'',repeat:'none'}];
 assert.equal(nextActions(values,[],now)[0].recordId,'r');
 assert.deepEqual(nextActions(values,[],new Date('2026-09-29T16:00:00Z')),[]);
 assert.deepEqual(nextActions(values,[],now,{diary:values.diary}),[]);
 values.diary.reminders[0].ack='2026-09-29';assert.deepEqual(nextActions(values,[],now),[]);
});
test('packed, bought and finished records do not reappear as pending actions',()=>{
 const values=empty();values.packing={...emptyPacking(),updatedAt:1,items:[{id:'a',title:'Áo',active:true,state:'PACKED',round:0},{id:'b',title:'Sạc',active:true,state:'UNDECIDED',round:0}]};
 values.shopping.items=[{id:'milk',title:'Sữa',need:'now',bought:true}];
 assert.deepEqual(nextActions(values,[],now).map(a=>a.recordId),['b']);
 values.packing.ready=true;assert.deepEqual(nextActions(values,[],now),[]);
});
test('saving reminders retains diary entries and rejects duplicates on repeated clicks',()=>{
 const before={...emptyDiary(),entries:[{id:'e',day:'2026-09-29',text:'Giữ ghi chú',mood:''}]},p=prepareQuickAction('Mai 8h nhắc mang hồ sơ',now);
 const next=addQuickReminder(before,p,'r',10);assert.equal(before.reminders.length,0);assert.deepEqual(next.value.entries,before.entries);assert.equal(next.reminder.ack,'');assert.equal(validEverydayRecord(LIFE_KEYS.diary,next.value),true);
 assert.throws(()=>addQuickReminder(next.value,p,'r2',11),/đã có/);
});
test('shopping skips duplicate pending items, keeps quantities and does not mark anything bought',()=>{
 const before={...emptyShopping(),items:[{id:'a',title:'Sữa',quantity:3,unit:'hộp',price:'',need:'now',bought:false,source:''}]};let n=1;
 const next=addQuickShopping(before,['sữa','Bánh','bánh'],()=>`s${n++}`,10);assert.equal(next.count,1);assert.equal(next.value.items[0].quantity,3);assert.equal(next.value.items[1].bought,false);assert.equal(before.items.length,1);assert.equal(validEverydayRecord(LIFE_KEYS.shopping,next.value),true);
 assert.throws(()=>addQuickShopping(next.value,['Sữa','Bánh'],()=>`s${n++}`,20),/đã có/);
});
test('new packing keeps prior list in archive and refuses to overwrite a full archive',()=>{
 const before={...emptyPacking(),title:'Cũ',updatedAt:1,items:resolvePacking(emptyPacking().context)};before.items[0].state='PACKED';
 const request=prepareQuickAction('Soạn đồ công tác 3 ngày',now);const next=startQuickPacking(before,request,'old-trip',10);
 assert.equal(next.trips[0].data.items[0].state,'PACKED');assert.equal(next.items[0].state,'UNDECIDED');assert.equal(next.ready,false);assert.equal(before.trips,undefined);
 assert.throws(()=>startQuickPacking({...before,trips:Array(8).fill(next.trips[0])},request,'id',20),/8 chuyến/);
 assert.throws(()=>startQuickPacking(before,{...request,context:{...request.context,days:0}},'id',20));
});
test('bill save preserves budget and never replaces an existing or customized bill',()=>{
 const before={...emptyFinance(),balance:'500000'};assert.equal(hasBillContent(before),false);
 const next=saveQuickBill(before,'360000',3,'b',10);assert.equal(next.balance,'500000');assert.deepEqual(next.bill.paid,['','','']);assert.equal(validEverydayRecord(LIFE_KEYS.finance,next),true);assert.equal(before.bill.lines.length,0);
 assert.throws(()=>saveQuickBill(next,'100000',2,'b2',20),/đang có/);
 assert.throws(()=>saveQuickBill({...before,bill:{...before.bill,names:['Lan','Nam']}},'100000',2,'b2',20),/đang có/);
});
