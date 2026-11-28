import test from 'node:test';
import assert from 'node:assert/strict';
import {applyTaskAction,undoTaskAction,isActionable} from '../lib/task-board.ts';
import {taskBoardSource,taskBoardView,taskDateLabel} from '../lib/task-comfort.mjs';
import {dayActionValue} from '../lib/day-value.mjs';
import {dayPlan} from '../lib/day-plan.mjs';
import {emptyDiary,emptyFinance,emptyShopping} from '../lib/everyday.ts';
import {emptyHome,emptyPacking,emptyWriting} from '../lib/life-tools.ts';
import {emptyPaperNote} from '../lib/paper-note.mjs';
import {normalizeRecords} from '../lib/account-data.mjs';
import {parseBackup} from '../lib/backup-records.mjs';
const today='2026-10-05',now=new Date('2026-10-05T05:00:00Z');
const item=(id,changes={})=>({id,text:id,createdAt:'12:00',promoted:true,done:false,...changes});
const values=()=>({diary:emptyDiary(),finance:emptyFinance(),shopping:emptyShopping(),home:emptyHome(),packing:emptyPacking(),writing:emptyWriting()});
const freeze=value=>{if(value&&typeof value==='object'){Object.freeze(value);Object.values(value).forEach(freeze);}return value;};

test('a quick capture stays outside chosen work and Today until explicitly promoted',()=>{
 const capture=item('thought',{text:'Nhớ hỏi chủ trọ',promoted:false,dueOn:today}),saved=applyTaskAction([],{type:'save',item:capture}).items;
 for(const filter of ['active','today','later','done'])assert.deepEqual(taskBoardView({items:saved,filter,today}).rows,[]);
 assert.deepEqual(taskBoardView({items:saved,filter:'notes',today}).rows,saved);
 assert.equal(dayPlan({values:values(),tasks:saved,now}).hero,null);
 const chosen=applyTaskAction(saved,{type:'promote',id:capture.id});
 assert.equal(chosen.items.length,1);assert.equal(chosen.items[0].id,capture.id);assert.equal(dayPlan({values:values(),tasks:chosen.items,now}).hero.recordId,capture.id);
 assert.deepEqual(undoTaskAction(chosen.items,chosen.undo),saved);
});

test('parking preserves dates, provenance and rich notes, and safe undo restores the same record',()=>{
 const paper={...emptyPaperNote(),title:'Ghi chú gốc',runs:[{text:'Ý đang giữ'}]},before=freeze([item('mine',{notes:'Điều muốn gỡ',dueOn:today,source:'Tôi tự chọn',paper}),item('other')]);
 const parked=applyTaskAction(before,{type:'park',id:'mine',at:123});
 assert.deepEqual(parked.items[0],{...before[0],archivedAt:123});assert.strictEqual(parked.items[1],before[1]);
 assert.equal(isActionable(parked.items[0],today),false);assert.equal(dayPlan({values:values(),tasks:parked.items,now}).candidates.some(action=>action.recordId==='mine'),false);
 assert.deepEqual(taskBoardView({items:parked.items,filter:'archive',today}).rows,[parked.items[0]]);
 assert.deepEqual(undoTaskAction(parked.items,parked.undo),before);
 const reopened=applyTaskAction(parked.items,{type:'unpark',id:'mine'});
 assert.deepEqual(reopened.items,before);assert.deepEqual(undoTaskAction(reopened.items,reopened.undo),parked.items);
});

test('parking is idempotent, rejects invalid states, and stale undo cannot overwrite later edits',()=>{
 const first=applyTaskAction([item('a')],{type:'park',id:'a',at:10}),repeat=applyTaskAction(first.items,{type:'park',id:'a',at:20});
 assert.equal(repeat.undo,null);assert.equal(repeat.items[0].archivedAt,10);
 for(const changes of [{done:true},{deletedAt:1}])assert.throws(()=>applyTaskAction([item('a',changes)],{type:'park',id:'a',at:10}));
 for(const at of [0,-1,NaN,Infinity])assert.throws(()=>applyTaskAction([item('a')],{type:'park',id:'a',at}));
 assert.throws(()=>applyTaskAction([item('a',{deletedAt:1})],{type:'unpark',id:'a'}));
 const edited=applyTaskAction(first.items,{type:'save',item:{...first.items[0],notes:'Sửa sau khi cất'}});
 assert.equal(edited.items[0].archivedAt,10);assert.throws(()=>undoTaskAction(edited.items,first.undo),/đã thay đổi/);
});

test('parking a captured thought and reopening it never chooses it as a task',()=>{
 const capture=item('n',{promoted:false,dueOn:today});
 const parked=applyTaskAction([capture],{type:'park',id:'n',at:10}).items;
 const reopened=applyTaskAction(parked,{type:'unpark',id:'n'}).items;
 assert.deepEqual(reopened,[capture]);assert.equal(dayPlan({values:values(),tasks:reopened,now}).hero,null);
});

test('local reading, focus, accented search and a bounded view do not mutate saved work',()=>{
 const items=freeze([item('later',{dueOn:'2026-10-10'}),item('due',{text:'Hỏi chủ trọ',dueOn:today}),item('rich',{paper:{...emptyPaperNote(),runs:[{text:'Đối chiếu hoá đơn'}]}}),item('note',{promoted:false}),item('hidden',{archivedAt:10}),item('gone',{deletedAt:10})]);
 const before=JSON.stringify(items),view=taskBoardView({items,filter:'active',today,limit:2});
 assert.deepEqual(view.rows.map(row=>row.id),['due','later']);assert.equal(view.total,3);assert.equal(view.more,1);
 assert.deepEqual(taskBoardView({items,filter:'active',today,query:'hoi chu tro'}).rows.map(row=>row.id),['due']);
 assert.deepEqual(taskBoardView({items,filter:'active',today,query:'doi chieu hoa don'}).rows.map(row=>row.id),['rich']);
 const focused=taskBoardView({items,filter:'active',today,focusId:'rich',limit:1});assert.equal(focused.focused,true);assert.deepEqual(focused.rows.map(row=>row.id),['rich']);assert.equal(focused.more,0);
 for(const id of ['note','hidden','gone','missing'])assert.equal(taskBoardView({items,filter:'active',today,focusId:id}).focused,false);
 assert.equal(JSON.stringify(items),before);assert.equal(taskBoardSource(items,'active').some(row=>row.id==='note'),false);
});

test('invalid limits remain bounded and explicit show-more preserves every source record',()=>{
 const items=Array.from({length:20},(_,i)=>item('row-'+i));
 for(const limit of [NaN,Infinity,1.5])assert.equal(taskBoardView({items,filter:'active',today,limit}).rows.length,8);
 assert.equal(taskBoardView({items,filter:'active',today,limit:-1}).rows.length,1);
 assert.equal(taskBoardView({items,filter:'active',today,limit:5}).more,15);
 assert.equal(taskBoardView({items,filter:'active',today,limit:21}).rows.length,20);assert.equal(items.length,20);
});

test('rescheduling retains the original id, notes and source and removes it from Today until its day',()=>{
 const before=[item('mine',{dueOn:today,notes:'Nội dung gốc',source:'Ở trọ'})];
 const changed=applyTaskAction(before,{type:'schedule',id:'mine',dueOn:'2026-10-06'});
 assert.deepEqual(changed.items,[{...before[0],dueOn:'2026-10-06'}]);assert.equal(dayPlan({values:values(),tasks:changed.items,now}).hero,null);
 assert.deepEqual(undoTaskAction(changed.items,changed.undo),before);
 assert.equal(taskDateLabel(before[0],today),'Ngày bạn chọn: hôm nay');assert.equal(taskDateLabel(item('blank'),today),'Chưa chọn ngày');assert.match(taskDateLabel(changed.items[0],today),/06\/10\/2026/);
});

test('value previews use the exact saved note rather than guessing an outcome from the title',()=>{
 const tasks=freeze([item('a',{text:'Chuyển tiền',notes:'  Kiểm tra tên người nhận\ntrước khi quyết định  '})]);
 assert.deepEqual(dayActionValue({kind:'task',recordId:'a'},tasks),{label:'Bạn đã ghi',text:'Kiểm tra tên người nhận\ntrước khi quyết định'});
 assert.equal(dayActionValue({kind:'task',recordId:'other'},tasks).label,'Để dễ quyết định');
 assert.doesNotMatch(dayActionValue({kind:'task',recordId:'other'},tasks).text,/Chuyển tiền|phút/);
});

test('parked records round-trip through existing account and backup formats without a migration',()=>{
 const key='ttl-os-quick-captures',rows=applyTaskAction([item('mine',{dueOn:today,source:'Ghi nhanh',notes:'Giữ nguyên'})],{type:'park',id:'mine',at:123}).items;
 const records=normalizeRecords({[key]:JSON.stringify(rows)});assert.deepEqual(JSON.parse(records[key]),rows);
 const backup=parseBackup(JSON.stringify({app:'Tôi Tự Lập',formatVersion:1,data:records}));assert.deepEqual(backup.warnings,[]);assert.deepEqual(JSON.parse(backup.candidates[0].value),rows);
});
