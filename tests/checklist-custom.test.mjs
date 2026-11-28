import test from 'node:test';
import assert from 'node:assert/strict';
import {emptyDiary,emptyFinance,emptyPantry,emptyShopping} from '../lib/everyday.ts';
import {emptyHome,emptyPacking,emptyWriting,emptyReading} from '../lib/life-tools.ts';
import {emptyMoving} from '../lib/moving.ts';
import {emptyPapers} from '../lib/papers-os.mjs';
import {CHECKLIST_KEY,emptyChecklists,ensureChecklistRun,toggleChecklistItem,saveChecklistItemMemory,validChecklistTemplate,validChecklistRecord,checklistRunIsComplete} from '../lib/checklists.mjs';
import {checklistActionSpec,checklistActionBaseline,prepareChecklistAction,checklistOutcomeCounts,checklistOutcomeView,validChecklistOutcome} from '../lib/checklist-outcomes.mjs';
import {checklistDraftItems,reconcileChecklistDraftItems,checklistCustomRuns} from '../lib/checklist-custom.mjs';
import {normalizeRecords} from '../lib/account-data.mjs';
import {checklistBackup} from '../lib/checklist-history.mjs';
import {parseBackup} from '../lib/backup-records.mjs';

const at=Date.parse('2026-10-08T18:50:00Z');
const values=()=>({diary:emptyDiary(),finance:emptyFinance(),pantry:emptyPantry(),shopping:emptyShopping(),home:emptyHome(),packing:emptyPacking(),writing:emptyWriting(),guides:emptyReading(),moving:emptyMoving(),papers:emptyPapers()});
const template=()=>({id:'custom-preparation',title:'Chuẩn bị của tôi',description:'Danh sách riêng.',group:'Cá nhân',cadence:'day',style:'card',minutes:0,tool:'',kind:'checklist',items:[{id:'custom-physical',label:'Kiểm tra chìa khóa'},{id:'custom-note',label:'Nơi cất hồ sơ',action:'note'},{id:'custom-task',label:'Gửi hồ sơ',action:'task'},{id:'custom-reminder',label:'Đến cuộc hẹn',action:'reminder'}]});
const prepare=(item,draft,v=values(),tasks=[],extra={})=>prepareChecklistAction({itemId:item.id,item,runId:'run-custom',title:'Chuẩn bị của tôi',draft,values:v,tasks,baseline:checklistActionBaseline(checklistActionSpec(item).kind,v,tasks),at,...extra});

test('custom action choices validate without converting legacy marks or survey answers',()=>{
 const t=template();assert.equal(validChecklistTemplate(t),true);
 const legacy={...t,items:t.items.map(({action,...item})=>item)};let old=toggleChecklistItem(emptyChecklists(),legacy,'custom-task',at,'legacy');
 const snapshot=JSON.stringify(old);assert.equal(old.runs[0].items[2].done,true);assert.equal(validChecklistRecord(old),true);assert.equal(JSON.stringify(old),snapshot);
 for(const action of ['payment','meal','check',null,{},true])assert.equal(validChecklistTemplate({...t,items:[{...t.items[1],action}]}),false);
 assert.equal(validChecklistTemplate({...t,kind:'survey'}),false);assert.equal(validChecklistTemplate({...legacy,kind:'survey'}),true);
});

test('each custom output saves a real record, reloads with its exact link, and stays separate from physical completion',()=>{
 const t=template();let v=values(),tasks=[],state={...emptyChecklists(),custom:[t]};
 state=ensureChecklistRun(state,t,at,'run-custom');
 for(const item of t.items)state=toggleChecklistItem(state,t,item.id,at,'unused');
 assert.equal(state.runs[0].items[0].done,true);assert.ok(state.runs[0].items.slice(1).every(item=>item.state==='needs_action'&&!item.done));assert.equal(checklistRunIsComplete(state.runs[0]),false);
 assert.equal(checklistOutcomeCounts(state.runs[0],v,tasks).required,3);
 for(const item of t.items.slice(1)){
  const p=prepare(item,{text:item.label,day:item.action==='task'?'':'2026-10-09',time:'08:30'},v,tasks);
  if(p.group==='tasks')tasks=p.data;else v={...v,[p.group]:p.data};
  state=saveChecklistItemMemory(state,'run-custom',item.id,{outcome:p.outcome},at);
 }
 assert.equal(tasks.length,2);assert.equal(tasks.find(task=>task.promoted).done,false);assert.equal(tasks.find(task=>task.promoted).dueOn,undefined);assert.equal(tasks.find(task=>!task.promoted).dueOn,undefined);
 assert.equal(v.diary.reminders.length,1);assert.equal(v.diary.reminders[0].ack,'');assert.equal(state.runs[0].confirmedAt,undefined);assert.equal(checklistRunIsComplete(state.runs[0]),true);
 const records=normalizeRecords({[CHECKLIST_KEY]:JSON.stringify(state),'ttl-os-quick-captures':JSON.stringify(tasks),'ttl-life-diary-v1':JSON.stringify(v.diary)}),loaded=JSON.parse(records[CHECKLIST_KEY]),loadedTasks=JSON.parse(records['ttl-os-quick-captures']),loadedValues={...v,diary:JSON.parse(records['ttl-life-diary-v1'])};
 assert.deepEqual(loaded,state);assert.equal(checklistOutcomeCounts(loaded.runs[0],loadedValues,loadedTasks).saved,3);assert.equal(checklistOutcomeCounts(loaded.runs[0],loadedValues,loadedTasks).pending,2);
 for(const item of loaded.runs[0].items.filter(item=>item.outcome))assert.equal(checklistOutcomeView(item.outcome,loadedValues,loadedTasks).rows[0].id,item.outcome.targets[0].id);
 assert.deepEqual(JSON.parse(parseBackup(checklistBackup(loaded,at+1).text).candidates[0].value),loaded);
 const next=ensureChecklistRun(loaded,t,at+86400000,'run-tomorrow');assert.deepEqual(next.runs[0].items.map(item=>item.action),t.items.map(item=>item.action));assert.ok(next.runs[0].items.every(item=>!item.done&&!item.outcome));assert.deepEqual(next.runs[1],loaded.runs[0]);
});

test('custom existing records keep their notes, date and identity instead of being duplicated or implicitly rescheduled',()=>{
 const t=template(),v=values(),tasks=[{id:'note-existing',text:'Nơi cất hồ sơ',notes:'Ngăn thứ hai',createdAt:'01:30',promoted:false,done:false},{id:'task-existing',text:'Gửi hồ sơ',notes:'Bản đã ký',dueOn:'2026-10-12',createdAt:'01:30',promoted:true,done:false}],snapshot=JSON.stringify(tasks);
 const note=prepare(t.items[1],{recordId:'note-existing',text:'Không ghi đè',day:'2026-10-09'},v,tasks),task=prepare(t.items[2],{recordId:'task-existing',day:''},v,tasks);
 assert.deepEqual(note.data,tasks);assert.deepEqual(task.data,tasks);assert.equal(task.outcome.targets[0].id,'task-existing');assert.equal(note.outcome.targets[0].id,'note-existing');assert.equal(JSON.stringify(tasks),snapshot);
});

test('custom reminders require an explicit time and retry after reload without another source record',()=>{
 const item=template().items[3],v=values(),draft={text:'Đến cuộc hẹn',day:'2026-10-09',time:'08:30'};
 for(const invalid of [{...draft,time:''},{...draft,time:'24:00'},{...draft,day:'2026-02-30'}])assert.throws(()=>prepare(item,invalid,v),/giờ|ngày/);
 const first=prepare(item,draft,v),loaded={...v,diary:JSON.parse(JSON.stringify(first.data))},retry=prepare(item,draft,loaded);
 assert.equal(retry.data.reminders.length,1);assert.equal(retry.outcome.targets[0].id,first.outcome.targets[0].id);assert.equal(retry.data.reminders[0].ack,'');
});

test('custom output errors retain source and checklist data, reject stale data, and reject a receipt for another action',()=>{
 const t=template(),item=t.items[2],v=values(),draft={text:'Gửi hồ sơ',day:''},state=ensureChecklistRun({...emptyChecklists(),custom:[t]},t,at,'run-custom'),snapshot=JSON.stringify({v,state,draft});
 assert.throws(()=>prepare(item,draft,v,[],{baseline:'00000000'}),/vừa thay đổi/);
 assert.throws(()=>prepare(item,draft,v,[],{itemId:'another-item'}),/đúng mục/);
 const note=prepare(t.items[1],{text:'Ghi điều cần nhớ'},v);
 assert.throws(()=>prepare(t.items[1],{text:''},v),/điều muốn ghi/);
 assert.equal(validChecklistOutcome(note.outcome,item),false);assert.equal(saveChecklistItemMemory(state,'run-custom',item.id,{outcome:note.outcome},at),state);
 assert.equal(JSON.stringify({v,state,draft}),snapshot);assert.equal(checklistActionSpec({...item,action:'payment'}),null);
 const p=prepare(item,draft,v);assert.equal(validChecklistOutcome({...p.outcome,targets:[...p.outcome.targets,{id:'another',fingerprint:'00000000'}]},item),false);
});

test('changing a custom action archives the old review and keeps previous periods and source links intact',()=>{
 const old=template(),v=values(),p=prepare(old.items[1],{text:'Ngăn thứ hai'},v);let state=ensureChecklistRun({...emptyChecklists(),custom:[old]},old,at,'run-custom');
 state=saveChecklistItemMemory(state,'run-custom',old.items[1].id,{outcome:p.outcome},at);
 const older={...state.runs[0],id:'run-older',period:'d:2026-10-08'},snapshot=JSON.stringify(state),updated={...old,items:old.items.map(item=>item.id==='custom-note'?{...item,action:'task'}:item)},runs=checklistCustomRuns([state.runs[0],older],old,updated,at+1);
 assert.equal(runs[0].archived,true);assert.deepEqual(runs[0].items,state.runs[0].items);assert.equal(runs[1],older);assert.equal(JSON.stringify(state),snapshot);assert.equal(saveChecklistItemMemory({...state,runs},'run-custom','custom-note',{note:'Không chỉnh lịch sử'},at+2).runs,runs);
 const changed={...state,updatedAt:at+1,custom:[updated],runs};assert.equal(validChecklistRecord(changed),true);
 const fresh=ensureChecklistRun(changed,updated,at+2,'run-next');assert.equal(fresh.runs[0].items[1].action,'task');assert.equal(fresh.runs[0].items[1].outcome,undefined);assert.equal(fresh.runs[1].items[1].action,'note');
});

test('adding an output to an already checked custom item starts a fresh review instead of keeping an unsupported mark',()=>{
 const t=template(),legacy={...t,items:[{id:'custom-task',label:'Gửi hồ sơ'}]},state=toggleChecklistItem({...emptyChecklists(),custom:[legacy]},legacy,'custom-task',at,'old-mark'),updated={...legacy,items:[{...legacy.items[0],action:'task'}]},runs=checklistCustomRuns(state.runs,legacy,updated,at+1);
 assert.equal(runs[0].archived,true);assert.equal(runs[0].items[0].done,true);assert.equal(runs[0].items[0].action,undefined);
 const next=ensureChecklistRun({...state,updatedAt:at+1,custom:[updated],runs},updated,at+2,'new-mark');assert.equal(next.runs[0].items[0].done,false);assert.equal(next.runs[0].items[0].action,'task');
});

test('bulk edits keep each output with renamed, reordered and repeated lines without assigning it to an inserted line',()=>{
 let serial=0;const makeId=()=>`draft-${++serial}`,items=checklistDraftItems(template().items,makeId),snapshot=JSON.stringify(items);
 const reordered=reconcileChecklistDraftItems(items,'Đến cuộc hẹn\nGửi hồ sơ\nNơi cất hồ sơ\nKiểm tra chìa khóa',makeId);assert.deepEqual(reordered.map(item=>item.action),['reminder','task','note',undefined]);
 const renamed=reconcileChecklistDraftItems(items,'Kiểm tra chìa khóa\nNơi cất bản gốc\nGửi hồ sơ\nĐến cuộc hẹn',makeId);assert.equal(renamed[1].key,items[1].key);assert.equal(renamed[1].action,'note');
 const inserted=reconcileChecklistDraftItems(items,'Kiểm tra chìa khóa\nMục mới\nNơi cất hồ sơ\nGửi hồ sơ\nĐến cuộc hẹn',makeId);assert.equal(inserted[1].action,undefined);assert.equal(inserted[2].action,'note');assert.equal(new Set(inserted.map(item=>item.key)).size,5);
 const duplicates=[{key:'one',label:'Một mục',action:'note'},{key:'two',label:'Một mục',action:'task'}];assert.deepEqual(reconcileChecklistDraftItems(duplicates,'Một mục\nMột mục',makeId),duplicates);assert.deepEqual(reconcileChecklistDraftItems(items,'\n',makeId),[]);assert.equal(JSON.stringify(items),snapshot);
});
