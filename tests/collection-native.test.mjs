import {MINI_APP_DIRECTORY} from '../content/mini-app-directory.ts';
import test,{after} from 'node:test';
import assert from 'node:assert/strict';
import {readFile,mkdtemp,rm,mkdir} from 'node:fs/promises';
import {pathToFileURL} from 'node:url';
import {build} from 'esbuild';
import {COLLECTION_APP_NAMES,COLLECTION_RECORD_TYPES} from '../lib/collection-sources.mjs';
import {newCollection,newCollectionItem,emptyCollections,reduceCollections,validCollectionsRecord,COLLECTIONS_KEY} from '../lib/collections-records.mjs';
import {collectionAcceptsSource,collectionItemGroup,collectionDestinations,collectionGroups} from '../lib/collection-presentation.mjs';
import {normalizeRecords} from '../lib/account-data.mjs';
import {parseBackup} from '../lib/backup-records.mjs';
const root=new URL('../.sites-runtime/',import.meta.url);await mkdir(root,{recursive:true});const dir=await mkdtemp(new URL('native-tests-',root));
after(()=>rm(dir,{recursive:true,force:true}));
await build({entryPoints:[new URL('../lib/collection-native.ts',import.meta.url).pathname,new URL('../lib/collections-content.ts',import.meta.url).pathname],outdir:dir,bundle:true,format:'esm',platform:'node',packages:'external',logLevel:'warning'});
const {collectCollectionNative,nativeCollectionSource,COLLECTION_NATIVE_LIBRARY}=await import(pathToFileURL(dir+'/collection-native.js').href);
const {resolveCollectionContent}=await import(pathToFileURL(dir+'/collections-content.js').href);
const at=Date.now(),context={tasks:[],checklists:{runs:[]},reading:{checks:{}},at};
const folder=p=>newCollection({id:'col-'+p,name:p,presentation:p},at);
const saved=(p,source)=>reduceCollections(emptyCollections(),{type:'create',folder:{...folder(p),items:[newCollectionItem({...source,id:'ci-one'},at)]}},at);
test('all current mini apps have valid collection tool routes',async()=>{
 const page=await readFile(new URL('../app/page.tsx',import.meta.url),'utf8');
 const ids=MINI_APP_DIRECTORY.map(app=>app.id);assert.equal(ids.length,32);
 assert.deepEqual([...Object.keys(COLLECTION_APP_NAMES)].sort(),ids.sort());
 assert.doesNotMatch(page,/<MiniAppHeader[^\n]*collectionAction=/,'Mini app headers keep the collection action hidden');
 for(const refId of ids)assert.ok(validCollectionsRecord(saved('cards',{kind:'tool',refId,title:COLLECTION_APP_NAMES[refId]})));
});
test('a saved shortcut to the retired Focus page stays readable and shows where it leads',()=>{
 const record=saved('cards',{kind:'tool',refId:'focus',title:'Focus'});
 assert.ok(validCollectionsRecord(record));
 assert.ok(!Object.hasOwn(COLLECTION_APP_NAMES,'focus'),'not offered for new items');
 assert.equal(resolveCollectionContent(record.folders[0].items[0],context).title,'Việc');
});
test('every native source type stays in its semantic folder and round trips through account backup',()=>{
 for(const [refId,meta] of Object.entries(COLLECTION_RECORD_TYPES)){
  const source={kind:'record',refId,runId:'record-one',title:'Một nội dung'};
  assert.equal(collectionItemGroup(source),meta.group);
  for(const p of ['documents','cards','notes','photos','files'])assert.equal(collectionAcceptsSource(folder(p),source),p===meta.group,refId+': '+p);
  const data=saved(meta.group,source);assert.ok(validCollectionsRecord(data));
  const raw=normalizeRecords({[COLLECTIONS_KEY]:JSON.stringify(data)});assert.deepEqual(JSON.parse(parseBackup(JSON.stringify({app:'Tôi Tự Lập',data:raw})).candidates[0].value),data);
 }
});
test('catalogue sources are unique, valid and expose only stable pointers to folders',()=>{
 assert.equal(new Set(COLLECTION_NATIVE_LIBRARY.map(r=>r.refId+':'+r.runId)).size,COLLECTION_NATIVE_LIBRARY.length);
 for(const record of COLLECTION_NATIVE_LIBRARY){const source=nativeCollectionSource(record);assert.deepEqual(Object.keys(source).sort(),['kind','refId','runId','title']);assert.ok(validCollectionsRecord(saved(record.group,source)),record.title);assert.ok(record.body);}
});
test('live records update names and completion without copying or mutating the original data',()=>{
 const values={diary:{entries:[{id:'entry-one',day:'2026-10-25',text:'Một điều riêng tư',mood:'ổn'}],reminders:[{id:'reminder-one',title:'Cuộc hẹn ban đầu',day:'2026-10-26',time:'09:00',repeat:'none',active:true}],updatedAt:1}};
 const before=JSON.stringify(values),records=collectCollectionNative({values});assert.equal(JSON.stringify(values),before);
 const original=records.find(r=>r.refId==='reminder'),entry=newCollectionItem({...nativeCollectionSource(original),id:'ci-one'});
 const changed=collectCollectionNative({values:{diary:{...values.diary,reminders:[{...values.diary.reminders[0],title:'Tên mới',active:false}]}}});
 const view=resolveCollectionContent(entry,{...context,nativeRecords:changed,nativeReady:true});assert.equal(view.title,'Tên mới');assert.equal(view.done,true);
 const missing=resolveCollectionContent(entry,{...context,nativeRecords:[],nativeReady:true});assert.equal(missing.missing,true);assert.equal(entry.title,'Cuộc hẹn ban đầu');
 const note=records.find(r=>r.refId==='journal'),data=saved('notes',nativeCollectionSource(note));assert.equal(JSON.stringify(data).includes('2026-10-25'),false);
});
test('blocked data never leaks into projections, and notes are not promoted to tasks',()=>{
 const values={writing:{draft:'Nội dung tin nhắn riêng tư',subject:'Bản nháp',updatedAt:1}},extras={tasks:[{id:'note-one',text:'Tên ghi chú',notes:'Chi tiết bí mật',promoted:false},{id:'task-one',text:'Việc thật',promoted:true}]};
 const records=collectCollectionNative({values,extras,conflicts:{writing:true}});assert.equal(records.some(r=>r.refId==='message'),false);
 const note=records.find(r=>r.refId==='note');assert.ok(note);assert.equal(records.filter(r=>r.refId==='note').length,1);
 const data=saved('notes',nativeCollectionSource(note));assert.equal(JSON.stringify(data).includes('Chi tiết bí mật'),false);assert.equal(extras.tasks[0].promoted,false);
});
test('invalid pointers and embedded record snapshots are rejected; failed wrong-type moves preserve their source',()=>{
 for(const patch of [{refId:'unknown'},{refId:'toString'},{runId:''},{runId:'../bad'},{note:'copied private body'},{image:'/house-assets/bedroom.webp'},{url:'https://example.com'}])assert.throws(()=>saved('notes',{kind:'record',refId:'note',runId:'record-one',title:'Tên',...patch}));
 const data=saved('notes',{kind:'record',refId:'note',runId:'record-one',title:'Tên'}),before=JSON.stringify(data);
 assert.throws(()=>reduceCollections(data,{type:'move-item',folderId:'col-notes',itemId:'ci-one',folder:folder('files')}),/đúng loại/);assert.equal(JSON.stringify(data),before);
 const source=data.folders[0].items[0];assert.equal(collectionDestinations([folder('files'),folder('notes'),folder('auto')],source).length,2);
 assert.equal(collectionGroups([source],'notes')[0].id,'notes');
});
test('explicit temporary note snapshots retain their complete text within the documented limit',()=>{
 assert.ok(validCollectionsRecord(saved('notes',{kind:'note',title:'Phiếu tạm',note:'a'.repeat(6000)})));
 assert.throws(()=>saved('notes',{kind:'note',title:'Phiếu tạm',note:'a'.repeat(6001)}));
});
