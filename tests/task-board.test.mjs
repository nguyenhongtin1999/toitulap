import test from 'node:test';
import assert from 'node:assert/strict';
import {applyTaskAction,undoTaskAction,filterTasks,isActionable,localDay,shiftDay,validDay} from '../lib/task-board.ts';
import {proposalSelections,validTaskRecord} from '../lib/task-records.mjs';
import {readProjectDraft,projectTasks,readChoreDraft,choreTasks} from '../lib/guide-plans.ts';
import {validLifeRecord} from '../lib/life-records.mjs';
import {emptyReading} from '../lib/life-tools.ts';
import {offlineBooklet} from '../lib/personal-library.mjs';
const item=(overrides={})=>({id:'task-1',text:'Việc của tôi',createdAt:'09:30',promoted:true,done:false,...overrides});

test('task edits, completion and undo keep stable IDs and unrelated records',()=>{
 const initial=[item(),item({id:'unrelated',text:'Việc khác'})];
 const edited=applyTaskAction(initial,{type:'save',item:{...initial[0],text:'Việc đã sửa',notes:'Đủ ba ý',dueOn:'2026-09-29'}});
 assert.equal(edited.items[0].id,'task-1');assert.equal(edited.items[0].notes,'Đủ ba ý');assert.deepEqual(initial[0],item());
 const addedAfterEdit=[item({id:'new',text:'Việc thêm sau'}),...edited.items];
 const undone=undoTaskAction(addedAfterEdit,edited.undo);assert.equal(undone[0].id,'new');assert.equal(undone[1].text,'Việc của tôi');
 const done=applyTaskAction(edited.items,{type:'complete',id:'task-1',at:100});
 assert.equal(done.items[0].completedAt,100);
 const repeat=applyTaskAction(done.items,{type:'complete',id:'task-1',at:200});assert.equal(repeat.undo,null);assert.equal(repeat.items[0].completedAt,100);
 const opened=applyTaskAction(done.items,{type:'reopen',id:'task-1'});assert.equal(opened.items[0].done,false);assert.equal(opened.items[0].completedAt,undefined);
});

test('deleted tasks disappear from active views, survive reload and restore their notes and date',()=>{
 const before=item({notes:'Giữ nguyên ghi chú',dueOn:'2026-09-30'});
 const deleted=applyTaskAction([before],{type:'trash',id:before.id,at:100});
 const restoredStorage=JSON.parse(JSON.stringify(deleted.items));
 assert.equal(filterTasks(restoredStorage,'active','2026-09-28').length,0);assert.equal(filterTasks(restoredStorage,'trash','2026-09-28').length,1);
 assert.equal(isActionable(restoredStorage[0],'2026-10-01'),false);
 const restored=applyTaskAction(restoredStorage,{type:'restore',id:before.id});assert.deepEqual(restored.items,[before]);
 const purge=applyTaskAction(restoredStorage,{type:'purge',id:before.id});assert.deepEqual(purge.items,[]);assert.equal(purge.undo,null);
 assert.throws(()=>applyTaskAction([before],{type:'purge',id:before.id}));
});

test('scheduling respects Vietnam calendar boundaries and does not surface deferred tasks today',()=>{
 assert.equal(localDay(new Date('2026-09-28T17:30:00Z')),'2026-09-29');
 assert.equal(shiftDay('2026-12-31',1),'2027-01-01');assert.equal(shiftDay('2028-02-28',1),'2028-02-29');
 assert.equal(validDay('2026-02-29'),false);assert.equal(validDay('2028-02-29'),true);
 const scheduled=applyTaskAction([item()],{type:'schedule',id:'task-1',dueOn:'2026-09-29'}).items;
 assert.equal(isActionable(scheduled[0],'2026-09-28'),false);
 assert.equal(filterTasks(scheduled,'later','2026-09-28').length,1);
 assert.equal(filterTasks(scheduled,'today','2026-09-29').length,1);
 assert.throws(()=>applyTaskAction(scheduled,{type:'schedule',id:'task-1',dueOn:'2026-13-05'}));
});

test('undo refuses a stale snapshot and moving a completed task back to notes clears completion',()=>{
 const first=applyTaskAction([item()],{type:'save',item:item({text:'Lần một'})});
 const later=applyTaskAction(first.items,{type:'save',item:item({text:'Lần hai'})});assert.throws(()=>undoTaskAction(later.items,first.undo));
 const note=applyTaskAction([item({done:true,completedAt:100})],{type:'save',item:item({done:true,completedAt:100,promoted:false})});
 assert.equal(note.items[0].done,false);assert.equal(note.items[0].completedAt,undefined);
});

test('task preview defaults duplicate rows to unselected without preventing an explicit second copy',()=>{
 const rows=proposalSelections(['  Dọn   bếp ', 'Việc mới', 'việc mới'],['Dọn bếp']);
 assert.deepEqual(rows.map(x=>x.selected),[false,true,false]);assert.equal(rows[0].duplicate,true);
 assert.equal(proposalSelections(['ban'],['bàn'])[0].selected,true,'Diacritics retain meaning');
});

test('new task fields validate while legacy records remain readable',()=>{
 assert.equal(validTaskRecord({id:'old',text:'Bản cũ',createdAt:'09:00'}),true);
 assert.equal(validTaskRecord(item({dueOn:'2026-09-29',notes:'Ghi chú',deletedAt:123})),true);
 assert.equal(validTaskRecord(item({dueOn:'2026-02-31'})),false);
 assert.equal(validTaskRecord(item({notes:'x'.repeat(1001)})),false);
 assert.equal(validTaskRecord(item({deletedAt:'false'})),false);
});

test('project drafts keep seven steps and require an output before proposing tasks',()=>{
 const draft=readProjectDraft('broken json');assert.equal(draft.days.length,7);assert.deepEqual(projectTasks(draft),[]);
 draft.goal='Video 30 giây';draft.days[2]='Làm bản thô với ba ảnh';
 assert.deepEqual(readProjectDraft(JSON.stringify(draft)),draft);
 const tasks=projectTasks(draft);assert.equal(tasks.length,7);assert.match(tasks[2],/Ngày 3: Làm bản thô với ba ảnh/);
 const record={...emptyReading(),notes:{project:JSON.stringify(draft)},checks:{project:['day:0','day:1']}};assert.equal(validLifeRecord('ttl-life-guides-v1',record),true);
});

test('chores propose only populated results and preserve responsibility as private text',()=>{
 const draft=readChoreDraft('');assert.deepEqual(choreTasks(draft),[]);
 draft.rows[2]={person:'Luân phiên',when:'sau bữa tối',result:'Buộc túi và đưa đúng chỗ'};draft.review='Chủ nhật';
 assert.deepEqual(readChoreDraft(JSON.stringify(draft)),draft);assert.equal(choreTasks(draft).length,1);assert.match(choreTasks(draft)[0],/Rác: Buộc túi/);
 assert.equal(validLifeRecord('ttl-life-guides-v1',{...emptyReading(),notes:{chores:JSON.stringify(draft)}}),true);
});

test('offline guides include light and done variants and escape user-visible source text',()=>{
 const html=offlineBooklet([{id:'guide',title:'Một việc',category:'Nhà',first:'Bắt đầu',steps:['Dọn bàn'],avoid:'Không mở rộng',light:'<script>nhẹ</script>',done:'Có chỗ dùng'}],new Date().toISOString());
 assert.match(html,/Cách nhẹ hơn/);assert.match(html,/Đủ xong khi/);assert.match(html,/Có chỗ dùng/);assert.match(html,/&lt;script&gt;/);assert.doesNotMatch(html,/<script>|https?:\/\//);
});
