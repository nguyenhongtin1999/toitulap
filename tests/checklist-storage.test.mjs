import test from 'node:test';
import assert from 'node:assert/strict';
import {appStorage,configureAppStorage,currentRecords,readGuestRecords,subscribeAppStorage} from '../lib/app-storage.ts';
import {CHECKLIST_TEMPLATES} from '../content/checklist-catalog.mjs';
import {CHECKLIST_KEY,emptyChecklists,ensureChecklistRun,saveChecklistItemMemory} from '../lib/checklists.mjs';
import {checklistActionBaseline,checklistActionSpec,checklistOutcomeView,prepareChecklistAction} from '../lib/checklist-outcomes.mjs';
import {emptyDiary,emptyFinance,emptyPantry,emptyShopping} from '../lib/everyday.ts';
import {emptyHome,emptyPacking,emptyReading,emptyWriting,resolvePacking,LIFE_KEYS} from '../lib/life-tools.ts';
import {emptyMoving} from '../lib/moving.ts';
import {emptyPapers} from '../lib/papers-os.mjs';
import {readLifeDevice,readLifeDeviceGroup,writeLifeDeviceGroup,lifeDeviceKey} from '../lib/life-device.ts';
import {savePending,readPending,recoverPending,listPending} from '../lib/pending-records.mjs';

const at=Date.parse('2026-10-08T13:00:00Z'),taskKey='ttl-os-quick-captures';
function device(t){
 const disk=new Map(),events=[],writes=[];let failNext=false;
 const previous={storage:Object.getOwnPropertyDescriptor(globalThis,'localStorage'),window:Object.getOwnPropertyDescriptor(globalThis,'window')};
 const localStorage={get length(){return disk.size;},key:index=>[...disk.keys()][index]??null,getItem:key=>disk.get(key)??null,removeItem:key=>disk.delete(key),setItem(key,value){writes.push(key);if(failNext){failNext=false;throw new DOMException('Full','QuotaExceededError');}disk.set(key,String(value));}};
 const window=new EventTarget();for(const type of ['ttl-storage-error','ttl-storage-recovered'])window.addEventListener(type,()=>events.push(type));
 Object.defineProperty(globalThis,'localStorage',{configurable:true,value:localStorage});Object.defineProperty(globalThis,'window',{configurable:true,value:window});configureAppStorage('guest');
 t.after(()=>{configureAppStorage('guest');for(const [key,descriptor] of [['localStorage',previous.storage],['window',previous.window]]){if(descriptor)Object.defineProperty(globalThis,key,descriptor);else delete globalThis[key];}});
 return {disk,events,writes,fail(){failNext=true;}};
}
function values(){const v={diary:emptyDiary(),finance:emptyFinance(),pantry:emptyPantry(),shopping:emptyShopping(),home:emptyHome(),packing:emptyPacking(),writing:emptyWriting(),guides:emptyReading(),moving:emptyMoving(),papers:emptyPapers()};v.packing.items=resolvePacking(v.packing.context);v.papers.items=[{id:'paper-kept',title:'Hồ sơ',category:'work',format:'original',state:'have',place:'Ngăn kéo',expiry:'',note:'Chi tiết riêng',archived:false}];return v;}
function action(itemId,draft,v=values(),tasks=[]){const spec=checklistActionSpec(itemId);return prepareChecklistAction({itemId,runId:'storage-run',title:'Kiểm tra lưu',draft,values:v,tasks,baseline:checklistActionBaseline(spec.kind,v,tasks),at});}
function run(itemId){const template=CHECKLIST_TEMPLATES.find(t=>t.items.some(item=>item.id===itemId));return ensureChecklistRun(emptyChecklists(),template,at,'storage-run');}
function receipt(state,itemId,outcome){return saveChecklistItemMemory(state,'storage-run',itemId,{outcome},at);}
const scenarios=[
 ['day-start-1',{text:'Hoàn thiện CV',day:'2026-10-08'}],
 ['study-session-3',{text:'Hồ sơ được cất trong ngăn kéo'}],
 ['close-day-2',{text:'Mang hồ sơ',day:'2026-10-09',time:'07:30'}],
 ['meal-week-3',{lines:[{title:'Trứng',quantity:2,unit:'quả'}]}],
 ['meal-week-2',{text:'Bữa tự nấu',day:'2026-10-09',slot:'trua',ingredients:'Trứng'}],
 ['view-room-1',{text:'Phòng đã xem',rent:'3000000',utilities:'',deposit:'',note:'Điện tính riêng'}],
 ['trip-bag-3',{recordId:'phone',confirmPacked:true}],
 ['documents-check-2',{recordId:'paper-kept',day:'2026-11-01',confirmDate:true}]
];
for(const [itemId,draft] of scenarios)test(`device reload preserves the source and exact Checklist receipt: ${itemId}`,t=>{
 device(t);const v=values(),prepared=action(itemId,draft,v),key=prepared.group==='tasks'?taskKey:LIFE_KEYS[prepared.group],linked=receipt(run(itemId),itemId,prepared.outcome);
 if(prepared.group==='tasks')assert.equal(appStorage.setItem(key,JSON.stringify(prepared.data)),true);else writeLifeDeviceGroup('guest',prepared.group,prepared.data,{value:undefined});
 assert.equal(appStorage.setItem(CHECKLIST_KEY,JSON.stringify(linked)),true);
 const before=currentRecords(),loaded=readGuestRecords();assert.deepEqual(loaded,before);configureAppStorage('guest',loaded);
 const storedChecklist=JSON.parse(appStorage.getItem(CHECKLIST_KEY)),outcome=storedChecklist.runs[0].items.find(item=>item.id===itemId).outcome;
 const storedSource=prepared.group==='tasks'?JSON.parse(appStorage.getItem(key)):readLifeDevice('guest')[prepared.group],tasks=prepared.group==='tasks'?storedSource:[],current=prepared.group==='tasks'?v:{...v,[prepared.group]:storedSource};
 assert.deepEqual(outcome,prepared.outcome);assert.equal(checklistOutcomeView(outcome,current,tasks).state,'live');assert.deepEqual(storedSource,prepared.data);
 // A tool changes its actual record, then Checklist reads that same record.
 const changed=structuredClone(storedSource),id=outcome.targets[0].id;
 if(outcome.kind==='task')Object.assign(changed.find(item=>item.id===id),{done:true,completedAt:at+1});
 if(outcome.kind==='note')changed.find(item=>item.id===id).text+=' · đã bổ sung';
 if(outcome.kind==='reminder')changed.reminders.find(item=>item.id===id).ack=outcome.targets[0].scope;
 if(outcome.kind==='shopping')changed.items.find(item=>item.id===id).bought=true;
 if(outcome.kind==='meal')changed.meals.find(item=>item.id===id).status='eaten';
 if(outcome.kind==='room')changed.rooms.find(item=>item.id===id).rent='3200000';
 if(outcome.kind==='packing')changed.items.find(item=>item.id===id).state='UNDECIDED';
 if(outcome.kind==='paper')changed.items.find(item=>item.id===id).expiry='2026-12-01';
 if(prepared.group==='tasks')assert.equal(appStorage.setItem(key,JSON.stringify(changed)),true);else writeLifeDeviceGroup('guest',prepared.group,changed,{value:storedSource});
 configureAppStorage('guest',readGuestRecords());
 assert.equal(appStorage.getItem(CHECKLIST_KEY),before[CHECKLIST_KEY]);
 const latest=prepared.group==='tasks'?JSON.parse(appStorage.getItem(key)):readLifeDevice('guest')[prepared.group],view=checklistOutcomeView(outcome,prepared.group==='tasks'?v:{...v,[prepared.group]:latest},prepared.group==='tasks'?latest:[]);
 assert.equal(view.state,['note','room','paper'].includes(outcome.kind)?'changed':'live');
 assert.equal(view.rows[0].state,['task','reminder','shopping','meal'].includes(outcome.kind)?'done':outcome.kind==='packing'?'pending':'recorded');
 assert.equal(view.rows[0].id,id);
});
test('reloading a tool reads its latest valid source and allows an explicit retry without losing another tool',t=>{
 const d=device(t),v=values(),itemId='close-day-2',draft={text:'Mang hồ sơ',day:'2026-10-09',time:'07:30'},prepared=action(itemId,draft,v);
 writeLifeDeviceGroup('guest','diary',v.diary,{value:undefined});writeLifeDeviceGroup('guest','shopping',v.shopping,{value:undefined});
 const changed={...v.diary,notes:[{id:'other-tab',text:'Ghi từ cửa sổ khác',day:'2026-10-08'}]};
 writeLifeDeviceGroup('guest','diary',changed,{value:v.diary});assert.throws(()=>writeLifeDeviceGroup('guest','diary',prepared.data,{value:v.diary}),/cửa sổ khác/);
 const before=d.writes.length,loaded=readLifeDeviceGroup('guest','diary',emptyDiary());assert.equal(d.writes.length,before);assert.deepEqual(loaded.value,changed);
 const retry=action(itemId,draft,{...v,diary:loaded.value});writeLifeDeviceGroup('guest','diary',retry.data,{value:loaded.stored});
 assert.deepEqual(readLifeDevice('guest').shopping,v.shopping);assert.deepEqual(readLifeDevice('guest').diary.notes,changed.notes);assert.equal(readLifeDevice('guest').diary.reminders.length,1);
});
test('tool reload refuses damaged or unreadable data and never replaces it with a default',t=>{
 const d=device(t),key=lifeDeviceKey('guest');
 for(const raw of ['{broken','[]',JSON.stringify({diary:{version:1,reminders:'broken'}})]){
  localStorage.setItem(key,raw);const before=d.writes.length;assert.throws(()=>readLifeDeviceGroup('guest','diary',emptyDiary()));assert.equal(localStorage.getItem(key),raw);assert.equal(d.writes.length,before);
 }
 localStorage.removeItem(key);const loaded=readLifeDeviceGroup('guest','diary',emptyDiary());assert.deepEqual(loaded.value,emptyDiary());assert.equal(loaded.stored,undefined);assert.equal(localStorage.getItem(key),null);
});
test('an offline pending source and receipt reload together and remain queued until acknowledged',t=>{
 device(t);const itemId='day-start-1',prepared=action(itemId,{text:'Việc chờ đồng bộ',day:'2026-10-08'}),changes={[taskKey]:JSON.stringify(prepared.data),[CHECKLIST_KEY]:JSON.stringify(receipt(run(itemId),itemId,prepared.outcome))};
 savePending(localStorage,'member-a','tab-a',2,{},changes);const pending=readPending(localStorage,'member-a','tab-a');assert.deepEqual(pending.changes,changes);assert.equal(listPending(localStorage,'member-b').length,0);
 const recovered=recoverPending({},pending);assert.deepEqual(recovered.changes,changes);assert.deepEqual(recovered.conflicts,[]);
 configureAppStorage('member',recovered.data);const checklist=JSON.parse(appStorage.getItem(CHECKLIST_KEY)),outcome=checklist.runs[0].items.find(item=>item.id===itemId).outcome;assert.equal(checklistOutcomeView(outcome,values(),JSON.parse(appStorage.getItem(taskKey))).state,'live');
 assert.equal(listPending(localStorage,'member-a').length,1);assert.deepEqual(recoverPending(changes,pending).changes,{});
 const newerSource=JSON.stringify(prepared.data.map(item=>({...item,text:'Bản sửa từ thiết bị khác'})));assert.deepEqual(recoverPending({[taskKey]:newerSource},pending).conflicts,[taskKey]);assert.deepEqual(readPending(localStorage,'member-a','tab-a').changes,changes);
});
test('a failed device write is reported and the same draft can be retried without a duplicate',t=>{
 const d=device(t),itemId='day-start-1',draft={text:'Hoàn thiện CV',day:'2026-10-08'},prepared=action(itemId,draft),initial=run(itemId),notifications=[];
 assert.equal(appStorage.setItem(CHECKLIST_KEY,JSON.stringify(initial)),true);const unsubscribe=subscribeAppStorage((key,value)=>notifications.push({key,value}));t.after(unsubscribe);
 d.fail();assert.equal(appStorage.setItem(taskKey,JSON.stringify(prepared.data)),false);assert.equal(d.events.at(-1),'ttl-storage-error');
 assert.equal(readGuestRecords()[taskKey],undefined);assert.equal(appStorage.getItem(taskKey),JSON.stringify(prepared.data));assert.equal(appStorage.getItem(CHECKLIST_KEY),JSON.stringify(initial));
 const retry=action(itemId,draft,values(),JSON.parse(appStorage.getItem(taskKey)));assert.equal(retry.data.length,1);assert.equal(retry.outcome.targets[0].id,prepared.outcome.targets[0].id);
 assert.equal(appStorage.setItem(taskKey,JSON.stringify(retry.data)),true);assert.equal(d.events.at(-1),'ttl-storage-recovered');
 assert.equal(appStorage.setItem(CHECKLIST_KEY,JSON.stringify(receipt(initial,itemId,retry.outcome))),true);
 const reloaded=readGuestRecords();assert.equal(JSON.parse(reloaded[taskKey]).length,1);assert.equal(notifications.filter(n=>n.key===taskKey).length,2);
});
test('retrying a failed receipt write persists the existing link without writing another source record',t=>{
 const d=device(t),itemId='study-session-3',prepared=action(itemId,{text:'Nơi cất hồ sơ'}),initial=run(itemId),linked=receipt(initial,itemId,prepared.outcome),notifications=[];
 assert.equal(appStorage.setItem(CHECKLIST_KEY,JSON.stringify(initial)),true);assert.equal(appStorage.setItem(taskKey,JSON.stringify(prepared.data)),true);
 const unsubscribe=subscribeAppStorage((key,value)=>notifications.push({key,value}));t.after(unsubscribe);
 d.fail();assert.equal(appStorage.setItem(CHECKLIST_KEY,JSON.stringify(linked)),false);const persisted=readGuestRecords();assert.deepEqual(JSON.parse(persisted[taskKey]),prepared.data);assert.deepEqual(JSON.parse(persisted[CHECKLIST_KEY]),initial);
 assert.equal(appStorage.getItem(CHECKLIST_KEY),JSON.stringify(linked));const count=d.writes.length;
 assert.equal(appStorage.setItem(CHECKLIST_KEY,JSON.stringify(linked)),true);assert.equal(d.writes.length,count+1);assert.equal(notifications.some(n=>n.key===taskKey),false);
 configureAppStorage('guest',readGuestRecords());assert.deepEqual(JSON.parse(appStorage.getItem(taskKey)),prepared.data);assert.deepEqual(JSON.parse(appStorage.getItem(CHECKLIST_KEY)),linked);
});
