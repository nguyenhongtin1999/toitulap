import test,{after} from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,rm} from 'node:fs/promises';
import {pathToFileURL} from 'node:url';
import {build} from 'esbuild';
import {emptyCleaning,applyCleaningCommand} from '../lib/house-cleaning.mjs';
import {collectionAcceptsSource} from '../lib/collection-presentation.mjs';
import {newCollection,newCollectionItem,emptyCollections,reduceCollections} from '../lib/collections-records.mjs';
import {dayContextActions} from '../lib/day-context.mjs';
import {validLifeRecord} from '../lib/life-records.mjs';
const dir=await mkdtemp(new URL('../.sites-runtime/house-cleaning-',import.meta.url));after(()=>rm(dir,{recursive:true,force:true}));
await build({stdin:{contents:"export {collectTaskHub} from './lib/task-hub.ts';export {resolveHubDestination} from './lib/task-hub-navigation.ts';export {collectCollectionNative,nativeCollectionSource} from './lib/collection-native.ts';export {readLifeDeviceGroup,writeLifeDeviceGroup} from './lib/life-device.ts';export {reminderFromHandoff} from './lib/reminder-handoff.ts';export {emptyDiary} from './lib/everyday.ts';",resolveDir:new URL('../',import.meta.url).pathname,loader:'ts'},outfile:dir+'/integration.mjs',bundle:true,platform:'node',format:'esm',packages:'external',logLevel:'warning'});
const {collectTaskHub,resolveHubDestination,collectCollectionNative,nativeCollectionSource,readLifeDeviceGroup,writeLifeDeviceGroup,reminderFromHandoff,emptyDiary}=await import(pathToFileURL(dir+'/integration.mjs'));
const day='2026-10-28',at=Date.parse(day+'T06:00:00Z');let seq=0;
const cmd=(s,type,p={})=>applyCleaningCommand(s,{type,operationId:'test-'+(++seq),at:at+seq,expectedRevision:s.revision,...p});
const old={version:1,zone:'desk',light:false,sessions:{},updatedAt:1};
function home(){let s=cmd(emptyCleaning(),'start',{kind:'table',runId:'one'});return {...old,cleaning:s};}
const blocked=Object.fromEntries(['shopping','pantry','finance','packing','writing','guides','diary','papers','moving','clothing','pets'].map(k=>[k,true]));

test('a run appears in Việc and Hôm nay only after explicit selection and opens its exact owner-scoped ID',()=>{
 let h=home();assert.equal(collectTaskHub({items:[],values:{home:h},conflicts:blocked,at}).some(x=>x.link.kind==='clean-run'),false);assert.equal(dayContextActions({home:h},day).length,0);
 const r=h.cleaning.runs[0];h.cleaning=cmd(h.cleaning,'work',{runId:r.id,expectedRunRevision:r.revision,show:true,day});
 const rows=collectTaskHub({items:[],values:{home:h},conflicts:blocked,at}).filter(x=>x.link.kind==='clean-run');assert.equal(rows.length,1);assert.equal(rows[0].link.recordId,'one');assert.deepEqual(resolveHubDestination(rows[0].link).launch,{houseView:'clean',houseTask:{kind:'clean-run',id:'one'}});
 assert.equal(dayContextActions({home:h},day)[0].recordId,'one');assert.equal(dayContextActions({home:h},'2026-10-29').length,0);assert.equal(dayContextActions({home:h},day,{home:true}).length,0);
 assert.equal(collectTaskHub({items:[],values:{home:h},conflicts:{...blocked,home:true},at}).some(x=>x.link.kind==='clean-run'),false);
});
test('saved runs are cards, old plans are documents, and separate run IDs remain separate references',()=>{
 let h=home();h.cleaning=cmd(h.cleaning,'start',{kind:'floor',runId:'two'});
 const records=collectCollectionNative({values:{home:h}}),one=records.find(x=>x.refId==='house-clean-session'&&x.runId==='one'),two=records.find(x=>x.refId==='house-clean-session'&&x.runId==='two'),plan=records.find(x=>x.refId==='house-plan'&&x.runId==='clean-desk');
 const cards=newCollection({id:'cards',name:'Thẻ',presentation:'cards'}),docs=newCollection({id:'docs',name:'Tài liệu',presentation:'documents'});
 assert.ok(one&&two&&plan);assert.ok(collectionAcceptsSource(cards,nativeCollectionSource(one)));assert.ok(!collectionAcceptsSource(docs,nativeCollectionSource(one)));assert.ok(collectionAcceptsSource(docs,nativeCollectionSource(plan)));
 const items=[one,two].map((r,i)=>newCollectionItem({...nativeCollectionSource(r),id:'item-'+i}));const saved=reduceCollections(emptyCollections(),{type:'create',folder:{...cards,items}});assert.equal(saved.folders[0].items.length,2);assert.equal(collectCollectionNative({values:{home:h},conflicts:{home:true}}).some(x=>x.refId==='house-clean-session'),false);
});
test('a timed cleaning handoff previews one reminder and links to the exact run',()=>{
 let h=home();let r=h.cleaning.runs[0];h.cleaning=cmd(h.cleaning,'work',{runId:r.id,expectedRunRevision:r.revision,show:true,day,clock:'08:30'});r=h.cleaning.runs[0];const id='11111111-1111-4111-8111-111111111111';h.cleaning=cmd(h.cleaning,'reminder-id',{runId:r.id,expectedRunRevision:r.revision,reminderId:id});const task=collectTaskHub({items:[],values:{home:h},conflicts:blocked,at}).find(x=>x.link.kind==='clean-run');assert.match(task.detail,/08:30/);assert.match(dayContextActions({home:h},day)[0].reason,/08:30/);
 const diary=emptyDiary(),draft={id,title:'Tiếp tục dọn · một vùng',day,time:'08:30',house:{runId:'one'}},preview=reminderFromHandoff(diary.reminders,draft);assert.equal(diary.reminders.length,0);assert.deepEqual(preview.house,{runId:'one'});diary.reminders.push(preview);assert.ok(validLifeRecord('ttl-life-diary-v1',diary));assert.equal(reminderFromHandoff(diary.reminders,{...draft,title:'Khác'}).title,preview.title);assert.throws(()=>reminderFromHandoff(diary.reminders,{...draft,house:{runId:'other'}}),/nội dung khác/);assert.throws(()=>reminderFromHandoff([],{...draft,house:{runId:'../../private'}}),/lượt dọn/);
});
test('stale windows and failed writes preserve the existing Home group and its old data',()=>{
 const data=new Map(),storage={getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v)};globalThis.localStorage=storage;
 try{const first=home();writeLifeDeviceGroup('owner','home',first);const a=readLifeDeviceGroup('owner','home',old).value,b=readLifeDeviceGroup('owner','home',old).value;
  const r=a.cleaning.runs[0],next={...a,cleaning:cmd(a.cleaning,'work',{runId:r.id,expectedRunRevision:r.revision,show:true,day})};writeLifeDeviceGroup('owner','home',next,{value:a});
  assert.throws(()=>writeLifeDeviceGroup('owner','home',b,{value:b}),/cửa sổ khác/);assert.deepEqual(readLifeDeviceGroup('other','home',old).value,old);
  const before=new Map(data);storage.setItem=()=>{throw Error('QuotaExceeded');};assert.throws(()=>writeLifeDeviceGroup('owner','home',first,{value:next}),/Quota/);assert.deepEqual(data,before);
 }finally{delete globalThis.localStorage;}
});
