import test from 'node:test';
import assert from 'node:assert/strict';
import {CHECKLIST_TEMPLATES} from '../content/checklist-catalog.mjs';
import {RECIPES} from '../content/meal-catalog.ts';
import {emptyDiary,emptyFinance,emptyPantry,emptyShopping} from '../lib/everyday.ts';
import {emptyHome,emptyPacking,emptyWriting,emptyReading,resolvePacking} from '../lib/life-tools.ts';
import {emptyMoving,newRoom} from '../lib/moving.ts';
import {emptyPapers} from '../lib/papers-os.mjs';
import {CHECKLIST_KEY,emptyChecklists,ensureChecklistRun,saveChecklistItemMemory,setChecklistItemState,toggleChecklistItem,checklistProgress,checklistRunIsReviewed,checklistRunIsComplete,restartChecklist,validChecklistRecord} from '../lib/checklists.mjs';
import {checklistActionSpec,checklistActionBaseline,prepareChecklistAction,checklistOutcomeCounts,checklistOutcomeView,refreshChecklistOutcome,mergeChecklistOutcome,validChecklistOutcome,checklistOutcomeFromIds} from '../lib/checklist-outcomes.mjs';
import {normalizeRecords} from '../lib/account-data.mjs';
import {checklistBackup,checklistHistoryRows} from '../lib/checklist-history.mjs';
import {parseBackup} from '../lib/backup-records.mjs';

const at=Date.parse('2026-10-08T13:00:00Z'),template=id=>CHECKLIST_TEMPLATES.find(t=>t.id===id);
const values=()=>({diary:emptyDiary(),finance:emptyFinance(),pantry:emptyPantry(),shopping:emptyShopping(),home:emptyHome(),packing:emptyPacking(),writing:emptyWriting(),guides:emptyReading(),moving:emptyMoving(),papers:emptyPapers()});
const freeze=x=>{if(x&&typeof x==='object'){Object.freeze(x);Object.values(x).forEach(freeze);}return x;};
function prepare(itemId,draft,v=values(),tasks=[],extra={}){const kind=checklistActionSpec(itemId).kind;return prepareChecklistAction({itemId,runId:'run-example',title:'Lượt của tôi',draft,values:v,tasks,baseline:checklistActionBaseline(kind,v,tasks),at,...extra});}
const commit=(prepared,v,tasks=[])=>prepared.group==='tasks'?{v,tasks:prepared.data}:{v:{...v,[prepared.group]:prepared.data},tasks};
const task=(id,patch={})=>({id,text:'Việc '+id,promoted:true,done:false,createdAt:'20:00',...patch});

test('checking every catalogue item records only a review and cannot execute an app action',()=>{
 const v=freeze(values()),before=JSON.stringify(v);let required=0;
 for(const t of CHECKLIST_TEMPLATES.filter(t=>t.kind!=='survey')){
  let state=emptyChecklists();for(const i of t.items)state=toggleChecklistItem(state,t,i.id,at,'run-'+t.id);
  const run=state.runs[0];assert.equal(checklistRunIsReviewed(run),true);assert.equal(run.confirmedAt,undefined);assert.equal(validChecklistRecord(state),true);
  for(const i of run.items)if(checklistActionSpec(i.id)?.required){required++;assert.equal(i.state,'needs_action');assert.equal(i.outcome,undefined);}
  assert.equal(checklistOutcomeCounts(run,v,[]).saved,0);
 }
 assert.ok(required>=25);assert.equal(JSON.stringify(v),before);
});
test('old checked actions remain readable but never claim an unsaved output',()=>{
 const t=template('day-start'),state=ensureChecklistRun(emptyChecklists(),t,at,'legacy');
 state.runs[0].items=state.runs[0].items.map(i=>({...i,done:true}));state.runs[0].confirmedAt=at;
 freeze(state);const before=JSON.stringify(state),counts=checklistOutcomeCounts(state.runs[0],values(),[]);
 assert.equal(validChecklistRecord(state),true);assert.equal(checklistRunIsComplete(state.runs[0]),false);assert.equal(counts.required,1);assert.equal(counts.saved,0);assert.equal(JSON.stringify(state),before);
});
test('physical confirmations remember time, optional notes and the exact run through backup',()=>{
 const t=template('leave-home');let state=toggleChecklistItem(emptyChecklists(),t,'leave-home-4',at,'physical');
 assert.equal(state.runs[0].items[3].reviewedAt,at);assert.equal(state.runs[0].items[3].outcome,undefined);
 state=saveChecklistItemMemory(state,'physical','leave-home-4',{note:'Khóa cửa bên trái đã kiểm tra'},at+1);
 const backup=parseBackup(checklistBackup(state,at+2).text);assert.deepEqual(JSON.parse(backup.candidates[0].value),state);
 assert.equal(checklistHistoryRows(state,{query:'cửa bên trái'},at)[0].id,'physical');
 const restarted=restartChecklist(state,t,at+3);assert.equal(restarted.runs[0].items[3].note,'Khóa cửa bên trái đã kiểm tra');
 const fresh=ensureChecklistRun(restarted,t,at+4,'physical-next');assert.equal(fresh.runs[0].items[3].note,undefined);assert.equal(fresh.runs[1].items[3].reviewedAt,at);
});
test('a selected task is a real pending task; completing it updates the linked result without altering the review',()=>{
 const v=values(),p=prepare('day-start-1',{text:'Hoàn thiện CV',day:'2026-10-08'},freeze(v)),saved=commit(p,v);
 assert.equal(p.data[0].done,false);assert.equal(p.data[0].promoted,true);assert.equal(p.data[0].dueOn,'2026-10-08');
 const t=template('day-start');let state=ensureChecklistRun(emptyChecklists(),t,at,'run-example');state=saveChecklistItemMemory(state,'run-example','day-start-1',{outcome:p.outcome},at);
 const before=JSON.stringify(state);freeze(state);assert.equal(checklistOutcomeCounts(state.runs[0],saved.v,saved.tasks).pending,1);
 const done=saved.tasks.map(t=>({...t,done:true,completedAt:at+1})),view=checklistOutcomeView(p.outcome,v,done);
 assert.equal(view.changed,false);assert.equal(view.rows[0].state,'done');assert.equal(checklistOutcomeCounts(state.runs[0],v,done).pending,0);assert.equal(JSON.stringify(state),before);
 assert.equal(checklistProgress(state.runs[0]).unreviewed,2);assert.equal(state.runs[0].confirmedAt,undefined);
});
test('task choice, reschedule and park preserve unrelated tasks and reject an empty decision',()=>{
 const v=values(),tasks=freeze([task('a',{notes:'Ghi chú riêng'}),task('b')]);
 const chosen=prepare('close-day-1',{recordId:'a',day:'2026-10-09',decision:'schedule'},v,tasks);
 assert.equal(chosen.data[0].dueOn,'2026-10-09');assert.equal(chosen.data[0].notes,'Ghi chú riêng');assert.deepEqual(chosen.data[1],tasks[1]);assert.equal(chosen.data[0].done,false);
 const parked=prepare('weekly-review-4',{recordId:'a',decision:'park'},v,tasks);assert.equal(parked.data[0].archivedAt,at);assert.equal(checklistOutcomeView(parked.outcome,v,parked.data).rows[0].state,'held');
 assert.throws(()=>prepare('close-day-1',{text:'một việc',decision:'park'},v,tasks),/Chọn việc/);
 assert.throws(()=>prepare('weekly-review-2',{recordIds:['a','a']},v,tasks),/khác nhau/);
});
test('retrying an identical task does not create a duplicate or infer completion',()=>{
 const v=values(),draft={text:'Soạn CV',day:'2026-10-09'},first=prepare('work-start-2',draft,v),second=prepare('work-start-2',draft,v,first.data);
 assert.equal(second.data.length,1);assert.equal(second.outcome.targets[0].id,first.outcome.targets[0].id);assert.equal(second.data[0].done,false);
 const third=prepare('work-start-2',{...draft,text:' SOẠN   CV '},v,first.data);assert.equal(third.data.length,1);
});
test('reminders save a real dated record, and repeated reminders bind the selected occurrence',()=>{
 const v=values(),p=prepare('close-day-2',{text:'Mang hồ sơ',day:'2026-10-09',time:'07:30'},v),saved=commit(p,v);
 assert.equal(saved.v.diary.reminders.length,1);assert.equal(saved.v.diary.reminders[0].ack,'');assert.equal(p.outcome.targets[0].scope,'2026-10-09');
 assert.throws(()=>prepare('close-day-2',{text:'A',day:'2026-02-30',time:'07:30'},v),/ngày/);assert.throws(()=>prepare('close-day-2',{text:'A',day:'2026-10-09',time:''},v),/giờ/);
 v.diary.reminders=[{id:'weekly',title:'Lịch lặp',day:'2026-10-01',time:'08:00',repeat:'weekly',active:true,ack:'2026-10-01'}];
 const linked=prepare('before-appointment-1',{recordId:'weekly',day:'2026-10-08'},v);assert.equal(linked.data,v.diary);assert.equal(checklistOutcomeView(linked.outcome,v,[]).rows[0].state,'pending');
 assert.throws(()=>prepare('before-appointment-1',{recordId:'weekly',day:'2026-10-09'},v),/không phải/);
 v.diary.reminders[0].ack='2026-10-08';assert.equal(checklistOutcomeView(linked.outcome,v,[]).rows[0].state,'done');
});
test('shopping requires quantities and units, preserves an existing amount and follows bought/deleted states',()=>{
 const v=values();v.shopping.items=[{id:'eggs',title:'Trứng',quantity:6,unit:'quả',price:'20000',need:'soon',bought:false,source:'Tôi'}];
 const p=prepare('meal-week-3',{lines:[{title:'TRỨNG',quantity:2,unit:'quả'},{title:'Gạo',quantity:1,unit:'kg'}]},freeze(v));
 assert.equal(p.data.items.length,2);assert.equal(p.data.items[0].quantity,6);assert.equal(p.data.items[0].price,'20000');assert.equal(p.outcome.targets.length,2);assert.equal(p.data.items[1].bought,false);
 const saved=commit(p,v);assert.equal(checklistOutcomeView(p.outcome,saved.v,[]).pending,2);
 const again=prepare('meal-week-3',{lines:[{title:'Trứng',quantity:2,unit:'quả'},{title:'Gạo',quantity:1,unit:'kg'}]},saved.v);assert.equal(again.data.items.length,2);
 const changed=structuredClone(saved.v);changed.shopping.items[0].bought=true;assert.equal(checklistOutcomeView(p.outcome,changed,[]).pending,1);assert.equal(checklistOutcomeView(p.outcome,changed,[]).changed,false);
 changed.shopping.items[1].deletedAt=at;assert.equal(checklistOutcomeView(p.outcome,changed,[]).state,'missing');
 for(const lines of [[{title:'Gạo',quantity:0,unit:'kg'}],[{title:'Gạo',quantity:1,unit:''}],[{title:'Gạo',quantity:1,unit:'kg'},{title:' gạo ',quantity:1,unit:'KG'}]])assert.throws(()=>prepare('meal-week-3',{lines},v));
});
test('a selected recipe becomes a planned meal, not an eaten meal, and multiple choices stay linked',()=>{
 const v=values(),recipe=RECIPES[0],p=prepare('meal-week-2',{text:recipe.title,day:'2026-10-09',slot:'trua',recipeId:recipe.id,ingredients:recipe.ingredients.map(i=>i.name).join('\n')},v),saved=commit(p,v);
 assert.equal(saved.v.pantry.meals[0].status,'planned');assert.equal(saved.v.pantry.meals[0].recipeId,recipe.id);
 const repeat=prepare('meal-week-2',{text:recipe.title,day:'2026-10-09',slot:'trua'},saved.v);assert.equal(repeat.data.meals.length,1);
 const second=prepare('meal-week-2',{text:'Món tự chọn',day:'2026-10-09',slot:'toi'},saved.v),both=mergeChecklistOutcome(p.outcome,second.outcome,'meal-week-2'),all=commit(second,saved.v);
 assert.equal(both.targets.length,2);assert.equal(checklistOutcomeView(both,all.v,[]).pending,2);
 all.v.pantry.meals[0].status='eaten';assert.equal(checklistOutcomeView(both,all.v,[]).pending,1);assert.equal(checklistOutcomeView(both,all.v,[]).changed,false);
});
test('room updates are bound to the selected room, preserve other data and keep unknown fees blank',()=>{
 const v=values();v.moving.rooms=[{...newRoom(),id:'room-a',name:'Phòng A',note:'Ảnh cũ'},{...newRoom(),id:'room-b',name:'Phòng B',rent:'2000000'}];freeze(v);
 const p=prepare('view-room-1',{recordId:'room-b',rent:'3500000',utilities:'',deposit:'',note:'Điện tính riêng'},v,[],{context:{kind:'room',recordKind:'room',recordId:'room-a'}});
 assert.equal(p.data.rooms[0].rent,'3500000');assert.equal(p.data.rooms[0].utilities,'');assert.deepEqual(p.data.rooms[1],v.moving.rooms[1]);assert.equal(p.outcome.targets[0].id,'room-a');
 const created=prepare('view-room-1',{text:'Phòng C',rent:'3000000',utilities:'',deposit:'',note:''},v);assert.equal(created.data.rooms[2].ratings.condition,'unknown');
 assert.throws(()=>prepare('view-room-1',{text:'Phòng A',rent:'3000000'},v),/đã có/);
});
test('packing requires an explicit physical confirmation of one item in the exact saved trip',()=>{
 const v=values(),p=emptyPacking();p.items=resolvePacking(p.context);p.title='Chuyến A';v.packing={...emptyPacking(),title:'Chuyến đang mở',items:resolvePacking({...p.context,days:1}),trips:[{id:'trip-a',name:'Chuyến A',savedAt:at-1,data:p}]};
 freeze(v);const context={kind:'trip',recordKind:'trip',recordId:'trip-a'},prepared=prepare('trip-bag-3',{recordId:'phone',confirmPacked:true},v,[],{context});
 assert.equal(prepared.data.title,'Chuyến đang mở');assert.deepEqual(prepared.data.items,v.packing.items);assert.equal(prepared.data.trips[0].data.items.find(i=>i.id==='phone').state,'PACKED');assert.equal(prepared.data.trips[0].data.items.find(i=>i.id==='payment').state,'UNDECIDED');assert.equal(prepared.outcome.targets[0].scope,'trip-a');
 assert.throws(()=>prepare('trip-bag-3',{recordId:'phone',confirmPacked:false},v,[],{context}),/Xác nhận/);
 assert.throws(()=>prepare('trip-bag-3',{recordId:'door_taps',confirmPacked:true},v,[],{context}),/đúng một món/);
 let state=ensureChecklistRun(emptyChecklists(),template('trip-bag'),at,'run-example');state=saveChecklistItemMemory(state,'run-example','trip-bag-3',{outcome:prepared.outcome},at);
 assert.equal(state.runs[0].items[2].state,'waiting');assert.equal(state.runs[0].items[2].done,false);
 const saved=commit(prepared,v);assert.equal(checklistOutcomeView(prepared.outcome,saved.v,[]).changed,false);assert.equal(checklistOutcomeView(prepared.outcome,saved.v,[]).rows[0].state,'done');
});
test('current packing context changes are detected without changing the recorded physical confirmation',()=>{
 const v=values();v.packing.items=resolvePacking(v.packing.context);const p=prepare('rainy-trip-2',{recordId:'phone',confirmPacked:true},v),saved=commit(p,v);
 saved.v.packing={...saved.v.packing,context:{...saved.v.packing.context,days:5}};
 assert.equal(checklistOutcomeView(p.outcome,saved.v,[]).changed,true);assert.equal(p.outcome.summary.includes('đã xếp'),true);
});
test('a paper date update preserves the paper and creates no reminder',()=>{
 const v=values();v.papers.items=[{id:'paper-a',title:'Hồ sơ',category:'work',format:'original',state:'have',place:'Ngăn kéo',expiry:'',note:'Ghi chú',archived:false}];
 const p=prepare('documents-check-2',{recordId:'paper-a',day:'2026-11-01',confirmDate:true},v);assert.equal(p.data.items[0].expiry,'2026-11-01');assert.equal(p.data.items[0].place,'Ngăn kéo');assert.equal(v.diary.reminders.length,0);assert.match(p.outcome.summary,/chưa tạo lời nhắc/);
 assert.throws(()=>prepare('documents-check-2',{recordId:'paper-a',day:'2026-11-01',confirmDate:false},v),/Đối chiếu/);
});
test('notes are real unpromoted captures with an exact link, not completed work',()=>{
 const v=values(),p=prepare('study-session-3',{text:'Hiểu cách viết CV',day:'2026-10-08'},v);assert.equal(p.data[0].promoted,false);assert.equal(p.data[0].done,false);assert.equal(p.data[0].dueOn,undefined);assert.equal(p.outcome.kind,'note');assert.equal(checklistOutcomeView(p.outcome,v,p.data).rows[0].state,'recorded');
});
test('linking an existing quick note after reload preserves its content and never schedules, promotes or duplicates it',()=>{
 const v=values(),notes=freeze([task('note-kept',{text:'Điều đã ghi',promoted:false,notes:'Chi tiết cũ',dueOn:'2026-11-02'}),task('work-kept')]),before=JSON.stringify(notes);
 const p=prepare('study-session-3',{recordId:'note-kept',day:'2026-11-10',decision:'park',text:'Không dùng nội dung mới'},v,notes);
 assert.deepEqual(p.data,notes);assert.equal(JSON.stringify(notes),before);assert.equal(p.outcome.targets[0].id,'note-kept');assert.equal(p.outcome.kind,'note');assert.equal(checklistOutcomeView(p.outcome,v,p.data).rows[0].state,'recorded');
 assert.throws(()=>prepare('study-session-3',{recordId:'work-kept'},v,notes),/Ghi chú/);
 for(const patch of [{deletedAt:at},{archivedAt:at},{done:true}])assert.throws(()=>prepare('study-session-3',{recordId:'note-kept'},v,[task('note-kept',{promoted:false,...patch})]),/Ghi chú/);
});
test('replacing a missing linked priority requires an explicit selection and preserves source records',()=>{
 const v=values(),tasks=freeze(['one','two','three','four'].map(id=>task(id))),before=JSON.stringify(tasks);
 const old=prepare('weekly-review-2',{recordIds:['one','two','three']},v,tasks),current=tasks.filter(t=>t.id!=='three'),chosen=prepare('weekly-review-2',{recordIds:['one','two','four']},v,current);
 assert.equal(checklistOutcomeView(old.outcome,v,current).state,'missing');assert.throws(()=>mergeChecklistOutcome(old.outcome,chosen.outcome,'weekly-review-2'),/đủ số mục/);
 const replaced=mergeChecklistOutcome(old.outcome,chosen.outcome,'weekly-review-2',true);
 assert.deepEqual(replaced.targets.map(t=>t.id),['one','two','four']);assert.equal(checklistOutcomeView(replaced,v,chosen.data).state,'live');assert.equal(checklistOutcomeView(replaced,v,chosen.data).pending,3);assert.deepEqual(chosen.data,current);assert.equal(JSON.stringify(tasks),before);
});
test('stale source baselines and full target stores fail before any mutation',()=>{
 const v=values(),baseline=checklistActionBaseline('reminder',v,[]);v.diary.reminders=[{id:'other',title:'Khác',day:'2026-10-09',time:'08:00',repeat:'none',active:true,ack:''}];freeze(v);const before=JSON.stringify(v);
 assert.throws(()=>prepare('close-day-2',{text:'Nhớ',day:'2026-10-09',time:'07:30'},v,[],{baseline}),/vừa thay đổi/);assert.equal(JSON.stringify(v),before);
 const full=values();full.diary.reminders=Array.from({length:120},(_,i)=>({...v.diary.reminders[0],id:'full-'+i}));freeze(full);assert.throws(()=>prepare('close-day-2',{text:'Nhớ',day:'2026-10-09',time:'07:30'},full),/đầy/);
});
test('changed, deleted and conflicting outputs are visible; acknowledging a changed record writes no app data',()=>{
 const v=values(),p=prepare('work-start-2',{text:'Kết quả A',day:'2026-10-09'},v),tasks=structuredClone(p.data);tasks[0].text='Kết quả B';freeze(tasks);
 const before=JSON.stringify({v,tasks,outcome:p.outcome}),view=checklistOutcomeView(p.outcome,v,tasks);assert.equal(view.state,'changed');
 const refreshed=refreshChecklistOutcome(p.outcome,v,tasks,at+1);assert.equal(checklistOutcomeView(refreshed,v,tasks).state,'live');assert.equal(JSON.stringify({v,tasks,outcome:p.outcome}),before);
 assert.equal(checklistOutcomeView(p.outcome,v,[]).state,'missing');assert.equal(checklistOutcomeView(p.outcome,v,tasks,{conflicts:{tasks:{}}}).state,'conflict');assert.equal(checklistOutcomeView(p.outcome,v,tasks,{ready:false}).state,'loading');
 assert.throws(()=>refreshChecklistOutcome(p.outcome,v,[]),/Mở lại/);
});
test('result references and notes survive account and backup validation; malformed results are rejected',()=>{
 const v=values(),p=prepare('day-start-1',{text:'CV',day:'2026-10-08'},v),t=template('day-start');let state=ensureChecklistRun(emptyChecklists(),t,at,'run-example');state=saveChecklistItemMemory(state,'run-example','day-start-1',{outcome:p.outcome,note:'Việc đã chọn'},at);
 const records=normalizeRecords({[CHECKLIST_KEY]:JSON.stringify(state)});assert.deepEqual(JSON.parse(records[CHECKLIST_KEY]),state);
 for(const change of [{kind:'payment'},{savedAt:-1},{targets:[...p.outcome.targets,...p.outcome.targets]},{targets:[{id:'a',fingerprint:'wrong'}]}])assert.equal(validChecklistOutcome({...p.outcome,...change},'day-start-1'),false);
 const bad=structuredClone(state);bad.runs[0].items[0].outcome.savedAt=at+1;assert.equal(validChecklistRecord(bad),false);
 assert.equal(validChecklistOutcome(p.outcome,'meal-week-2'),false);
});
test('references from explicit list transfers stay unfinished and can be counted without double-counting',()=>{
 const v=values();v.shopping.items=[{id:'one',title:'Trứng',quantity:2,unit:'quả',price:'',need:'soon',bought:false,source:'Checklist'}];
 const outcome=checklistOutcomeFromIds('shopping',['one'],v,[],at,'Đã thêm món; chưa xác nhận đã mua.');assert.equal(checklistOutcomeView(outcome,v,[]).pending,1);
 const counts=checklistOutcomeCounts({items:[{id:'quick-meal-1',state:'waiting',outcome},{id:'meal-week-3',state:'checked',outcome}]},v,[]);assert.equal(counts.saved,1);assert.equal(counts.pending,1);assert.equal(counts.unresolved,1);
});
test('a note converted into a task and selected again remains one real pending record',()=>{
 const v=values(),note=prepare('study-session-3',{text:'Hoàn thiện CV'},v),tasks=note.data.map(t=>({...t,promoted:true})),selection=prepare('work-start-2',{recordId:tasks[0].id,day:'2026-10-09'},v,tasks);
 const run={items:[{id:'study-session-3',state:'checked',outcome:note.outcome},{id:'work-start-2',state:'checked',outcome:selection.outcome}]};
 const counts=checklistOutcomeCounts(run,v,selection.data);assert.equal(counts.saved,1);assert.equal(counts.pending,1);assert.equal(counts.unresolved,1);assert.equal(counts.changed,1);
});
