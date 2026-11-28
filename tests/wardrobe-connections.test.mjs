import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdir,mkdtemp,rm} from 'node:fs/promises';
import {pathToFileURL} from 'node:url';
import {build} from 'esbuild';
import {emptyMoving} from '../lib/moving.ts';
import {seedMovingBox,changeMovingBox} from '../lib/moving-boxes.mjs';
import {emptyClothing} from '../lib/clothing-records.mjs';
import {migrateClothing,seedCareSession} from '../lib/wardrobe-domain.mjs';
import {CLOTHING_PIECES} from '../content/clothing-catalog.ts';
import {changeClothingStorage,clothingStorage} from '../lib/clothing-storage.mjs';
import {newCollectionItem} from '../lib/collections-records.mjs';
import {collectionAcceptsSource} from '../lib/collection-presentation.mjs';
import {WARDROBE_GUIDES,WARDROBE_DEVICE_REFERENCES} from '../content/wardrobe-guides.ts';
const runtime=new URL('../.sites-runtime/',import.meta.url);await mkdir(runtime,{recursive:true});const dir=await mkdtemp(new URL('wardrobe-connections-',runtime));
await build({stdin:{contents:"export * from './lib/collection-native.ts';export * from './lib/collections-content.ts';export * from './lib/task-hub.ts';export * from './lib/task-hub-navigation.ts';",resolveDir:new URL('../',import.meta.url).pathname,loader:'ts'},outfile:dir+'/connections.mjs',bundle:true,platform:'node',format:'esm',packages:'external',logLevel:'warning'});
const {collectCollectionNative,nativeCollectionSource,resolveCollectionContent,collectTaskHub,resolveHubDestination}=await import(pathToFileURL(dir+'/connections.mjs').href);test.after(()=>rm(dir,{recursive:true,force:true}));
const state=()=>migrateClothing({...emptyClothing(),wardrobe:{'shirt-blue':'laundry'}});
const context={tasks:[],checklists:{runs:[]},reading:{checks:{}},at:1793450000000,nativeReady:true};
test('T15: two compatible folders keep one live native source and reject wrong content types',()=>{
 const s=state(),records=collectCollectionNative({values:{clothing:s}}),record=records.find(r=>r.refId==='clothing-item'&&r.runId==='shirt-blue');assert.ok(record);const source=nativeCollectionSource(record);assert.equal(collectionAcceptsSource({presentation:'cards'},source),true);for(const presentation of ['photos','files','notes','documents'])assert.equal(collectionAcceptsSource({presentation},source),false);const a=newCollectionItem({...source,id:'a'}),b=newCollectionItem({...source,id:'b'});s.entries['shirt-blue']={...s.entries['shirt-blue'],availability:'ready',careStage:'none'};s.wardrobe['shirt-blue']='ready';const updated=collectCollectionNative({values:{clothing:s}});assert.equal(resolveCollectionContent(a,{...context,nativeRecords:updated}).title,resolveCollectionContent(b,{...context,nativeRecords:updated}).title);assert.match(updated.find(r=>r.refId==='clothing-item').body,/Sẵn sàng/);assert.equal(a.runId,b.runId);assert.equal(Object.hasOwn(a,'body'),false);
});
test('T16: active organization and explicitly followed care open the exact records with stable task IDs',()=>{
 let s=state();for(const c of [{type:'save-location',id:'drawer-one',name:'Ngăn của tôi',kind:'drawer',parentId:'',note:''},{type:'begin-run',id:'run-one',locationId:'drawer-one'}]){const r=changeClothingStorage(s,c,CLOTHING_PIECES,clothingStorage(s).revision,1793450000000);assert.ok(r.ok);s=r.value;}
 s.care.sessions=[{...seedCareSession('care-one','shirt-blue','device-one'),follow:true},{...seedCareSession('care-two','shirt-blue','device-one'),follow:false}];const before=JSON.stringify(s),collect=()=>collectTaskHub({items:[],values:{clothing:s},at:1793450000000});const entries=collect(),run=entries.find(e=>e.link.recordId==='run-one'),care=entries.find(e=>e.link.recordId==='care-one');assert.ok(run);assert.ok(care);assert.equal(entries.some(e=>e.link.recordId==='care-two'),false);assert.deepEqual(collect().map(e=>e.id),entries.map(e=>e.id));assert.deepEqual(resolveHubDestination(run.link).launch.wardrobe,{kind:'organize',id:'run-one'});assert.deepEqual(resolveHubDestination(care.link).launch.wardrobe,{kind:'care-session',id:'care-one'});assert.equal(JSON.stringify(s),before);
});
test('missing, loading, conflict and unreadable sources are distinguished without selecting another garment',()=>{
 const item=newCollectionItem({kind:'record',refId:'clothing-item',runId:'deleted-piece',title:'Món đã giữ',id:'item-one'});assert.match(resolveCollectionContent(item,{...context,nativeRecords:[]}).subtitle,/không còn/);assert.match(resolveCollectionContent(item,{...context,nativeRecords:[],nativeReady:false}).subtitle,/Đang đọc/);assert.match(resolveCollectionContent(item,{...context,nativeRecords:[],nativeIssues:{clothing:'conflict'}}).subtitle,/hai bản/);assert.match(resolveCollectionContent(item,{...context,nativeRecords:[],nativeIssues:{clothing:'unreadable'}}).subtitle,/chưa đọc được/);assert.equal(collectCollectionNative({values:{clothing:state()},conflicts:{clothing:true}}).some(r=>r.refId==='clothing-item'),false);
});
test('all 12 guides retain scope, source and continuation; device examples retain separate models and water rules',()=>{
 assert.equal(WARDROBE_GUIDES.length,12);assert.equal(new Set(WARDROBE_GUIDES.map(g=>g.id)).size,12);for(const g of WARDROBE_GUIDES){assert.ok(g.scope&&g.stop&&g.time&&g.art);assert.ok(g.steps.length>=3&&g.steps.length<=5);assert.ok(g.sources.length);const r=collectCollectionNative({values:{}}).find(r=>r.refId==='wardrobe-guide'&&r.runId===g.id);assert.ok(r);assert.equal(r.group,'documents');}
 assert.equal(WARDROBE_DEVICE_REFERENCES.length,2);assert.notEqual(WARDROBE_DEVICE_REFERENCES[0].model,WARDROBE_DEVICE_REFERENCES[1].model);assert.notEqual(WARDROBE_DEVICE_REFERENCES[0].waterNote,WARDROBE_DEVICE_REFERENCES[1].waterNote);assert.notEqual(WARDROBE_DEVICE_REFERENCES[0].manualUrl,WARDROBE_DEVICE_REFERENCES[1].manualUrl);
});

test('moving boxes keep one native card, correct folder type and exact task destination with their source scope',()=>{
 const m=changeMovingBox(emptyMoving(),{type:'save',baseline:'null',value:seedMovingBox('box-one',{id:'drawer-one',name:'Ngăn áo'})},1793450000000).value;
 const before=JSON.stringify(m),record=collectCollectionNative({values:{moving:m}}).find(r=>r.refId==='moving-box');assert.ok(record);assert.equal(record.runId,'box-one');assert.equal(record.group,'cards');const item=newCollectionItem({...nativeCollectionSource(record),id:'saved-box'});assert.equal(resolveCollectionContent(item,{...context,nativeRecords:[record]}).title,record.title);
 const task=collectTaskHub({items:[],values:{moving:m},at:1793450000000}).find(t=>t.link.kind==='wardrobe-box');assert.ok(task);assert.deepEqual(resolveHubDestination(task.link).launch,{movingView:'plan',wardrobeBoxId:'box-one',wardrobeScopeId:'drawer-one'});assert.equal(JSON.stringify(m),before);
});
