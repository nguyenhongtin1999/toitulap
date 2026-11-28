import test from 'node:test';
import assert from 'node:assert/strict';
import {emptyClothing,validClothing} from '../lib/clothing-records.mjs';
import {CLOTHING_PIECES} from '../content/clothing-catalog.ts';
import {migrateClothing,wardrobeChange,wardrobeEntry,labelTemperature,seedGarmentLabel,seedWardrobeDevice,seedCareSession,ironingGate,prepareClothingWrite,WARDROBE_FEATURES} from '../lib/wardrobe-domain.mjs';
import {keepWardrobeLegacyBackup,wardrobeBackupKey} from '../lib/wardrobe-migration.mjs';
import {changeClothingStorage,clothingStorage,storageSummary,undoClothingStorage} from '../lib/clothing-storage.mjs';
import {normalizeRecords} from '../lib/account-data.mjs';
import {parseBackup} from '../lib/backup-records.mjs';

const at=1793450000000;
const legacy=()=>({...emptyClothing(),wardrobe:{'shirt-blue':'laundry','tee-cream':'ready','dress-blue':'laundry'}});
const start=()=>migrateClothing(legacy());
const apply=(s,c)=>{const raw=JSON.stringify(s),r=wardrobeChange(s,c,at);assert.ok(r.ok,r.error);assert.equal(JSON.stringify(s),raw);assert.ok(validClothing(r.value));return r.value;};
const store=(s,c)=>{const r=changeClothingStorage(s,c,CLOTHING_PIECES,clothingStorage(s).revision,at);assert.ok(r.ok,r.reason);assert.ok(validClothing(r.value));return r.value;};
const place=(id,parentId='')=>({type:'save-location',id,name:id,kind:'drawer',parentId,note:''});
function prepared(){let s=start();s=apply(s,{type:'label',baseline:'null',value:{...seedGarmentLabel('shirt-blue'),status:'instructions',rawText:'Một chấm · không hơi',symbolCode:'one',standardRef:'ginetex-legacy',maxTempC:110,steamRule:'no',confirmedAt:at}});s=apply(s,{type:'device',baseline:'null',value:{...seedWardrobeDevice('iron-one'),brand:'Philips',model:'DST3031/20',manualUrl:'https://www.philips.com/',waterNote:'Theo sách của đúng mã',checkedAt:at}});return s;}

test('T09–T10: migration preserves legacy meaning, custom unknown and user data; repeating is idempotent',()=>{
 const old=legacy();old.personal=[{id:'own-one',slot:'top',name:'Áo riêng',color:'Xanh',hex:'#123456',note:'Giữ ghi chú'}];old.name='Bộ đã lưu';const raw=JSON.stringify(old),s=migrateClothing(old);
 assert.equal(JSON.stringify(old),raw);assert.equal(s.entries['shirt-blue'].careStage,'unspecified');assert.equal(s.entries['shirt-blue'].availability,'unavailable');assert.equal(s.entries['tee-cream'].availability,'ready');assert.equal(s.entries['own-one'].availability,'unknown');assert.equal(s.entries['own-one'].origin,'personal');assert.equal(s.entries['tee-white'],undefined);assert.deepEqual(s.personal,old.personal);assert.equal(s.name,old.name);assert.ok(validClothing(s));assert.equal(migrateClothing(s),s);assert.deepEqual(s.wardrobe,old.wardrobe);
});
test('T11: verified per-owner legacy backup precedes replacement and never overwrites an existing backup',()=>{
 const data=new Map(),storage={getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v)};const old=legacy();keepWardrobeLegacyBackup('guest',old,storage);assert.deepEqual(JSON.parse(data.get(wardrobeBackupKey('guest'))),old);keepWardrobeLegacyBackup('guest',{...old,note:'new'},storage);assert.deepEqual(JSON.parse(data.get(wardrobeBackupKey('guest'))),old);assert.equal(data.has(wardrobeBackupKey('member-one')),false);
 assert.throws(()=>keepWardrobeLegacyBackup('broken',old,{getItem:()=>'{broken',setItem:()=>{}}));let reads=0;assert.throws(()=>keepWardrobeLegacyBackup('quota',old,{getItem:()=>++reads===1?null:'different',setItem:()=>{}}));assert.throws(()=>keepWardrobeLegacyBackup('quota',old,{getItem:()=>null,setItem:()=>{throw Error('Quota');}}));
});
test('T11: unknown versions and malformed or excessive new data are rejected without an empty fallback',()=>{
 assert.throws(()=>migrateClothing({...legacy(),version:7}));const s=start();for(const bad of [{...s,version:7},{...s,care:{...s.care,version:2}},{...s,unknownFuture:'retain elsewhere'},{...s,wardrobe:{...s.wardrobe,'shirt-blue':'ready'}},{...s,note:'x'.repeat(140001)}])assert.equal(validClothing(bad),false);assert.equal(validClothing({...legacy(),entries:s.entries}),false);
});
test('T01–T03 v2: optional measurements stay empty; groups remain descriptions and exact placement is searchable data',()=>{
 let s=store(start(),place('drawer-one'));assert.equal(s.storage.locations[0].dimensions,undefined);s=store(s,{type:'save-group',id:'group-one',locationId:'drawer-one',name:'Tất trắng',note:'Chưa nhập từng chiếc'});s=store(s,{type:'assign-piece',pieceId:'shirt-blue',locationId:'drawer-one'});assert.equal(storageSummary(s,CLOTHING_PIECES).known,3);assert.equal(s.storage.groups.length,1);assert.equal(s.storage.placements['shirt-blue'].state,'pending');assert.equal(s.entries['shirt-blue'].availability,'unavailable');
});
test('T04–T05 v2: interrupted organization resumes and needs-adjustment never completes the location',()=>{
 let s=store(start(),place('drawer-one'));s=store(s,{type:'begin-run',id:'run-one',locationId:'drawer-one'});s=store(s,{type:'save-run',id:'run-one',locationId:'drawer-one',step:2,reviewed:true,layout:'low',note:'Cần chỉnh thêm',tried:true,fits:false,status:'active'});s=JSON.parse(JSON.stringify(s));assert.equal(s.storage.runs[0].step,2);assert.equal(s.storage.runs[0].status,'active');assert.equal(s.storage.runs[0].fits,false);
});
test('T06–T08 v2: confirming one ready garment leaves other pieces pending and placement independent',()=>{
 let s=store(start(),place('drawer-one'));const before=structuredClone(s.entries);s=store(s,{type:'putaway-confirm',pieceId:'shirt-blue',locationId:'',dry:true,clear:true,ironing:'no',placed:false,expectedStatus:'laundry'});assert.equal(s.entries['shirt-blue'].availability,'ready');assert.equal(s.storage.placements['shirt-blue'].state,'pending');assert.deepEqual(s.entries['dress-blue'],before['dress-blue']);assert.deepEqual(s.entries['tee-cream'],before['tee-cream']);assert.equal(storageSummary(s,CLOTHING_PIECES).placed,0);
 let t=start();t=store(t,{type:'putaway-draft',pieceId:'shirt-blue',locationId:'',dry:true,clear:true,ironing:'needed'});assert.ok(t.entries['shirt-blue'].pendingCare.includes('needsIron'));assert.equal(t.entries['shirt-blue'].availability,'unavailable');
});
test('T12: stale per-garment changes fail and old undo cannot erase a newer care edit',()=>{
 let s=store(start(),place('drawer-one'));const before=s;s=store(s,{type:'assign-piece',pieceId:'shirt-blue',locationId:'drawer-one'});const previous=wardrobeEntry(s,'shirt-blue');s=apply(s,{type:'entry',pieceId:'shirt-blue',baseline:JSON.stringify(previous),value:{availability:'unavailable',careStage:'repair',pendingCare:['repair']}});assert.equal(wardrobeChange(s,{type:'entry',pieceId:'shirt-blue',baseline:JSON.stringify(previous),value:{availability:'ready',careStage:'none',pendingCare:[]}}).ok,false);assert.equal(undoClothingStorage(s,before,s.storage.revision,s.wardrobe,CLOTHING_PIECES).ok,false);
});
test('T13 v2: deleting a parent preserves child locations, garments, groups and notes',()=>{
 let s=store(start(),place('outer'));s=store(s,place('inner','outer'));s=store(s,{type:'assign-piece',pieceId:'shirt-blue',locationId:'outer'});s=store(s,{type:'save-group',id:'group-one',locationId:'outer',name:'Đồ mẫu nhóm',note:'Giữ nguyên'});const entries=structuredClone(s.entries);s=store(s,{type:'delete-location',id:'outer',destinationId:''});assert.equal(s.storage.locations[0].id,'inner');assert.equal(s.storage.locations[0].parentId,'');assert.deepEqual(s.entries,entries);assert.equal(s.storage.groups[0].note,'Giữ nguyên');
});
test('T14: receipt links only explicit existing piece IDs and never mark clothes ready',()=>{
 const s=start(),before=JSON.stringify(s.entries);for(const command of [{confirmed:false,value:{id:'receipt-one',pieceIds:['shirt-blue'],note:''}},{confirmed:true,value:{id:'receipt-one',pieceIds:[],note:''}},{confirmed:true,value:{id:'receipt-one',pieceIds:['missing'],note:''}}])assert.equal(wardrobeChange(s,{type:'receipt',baseline:'null',...command}).ok,false);const next=apply(s,{type:'receipt',baseline:'null',confirmed:true,value:{id:'receipt-one',pieceIds:['shirt-blue'],note:'Đúng món tôi nhận'}});assert.equal(JSON.stringify(next.entries),before);assert.deepEqual(next.care.receipts[0].pieceIds,['shirt-blue']);
});
test('T17: unknown, conflicting and no-iron labels block heat including an attempted steamer bypass',()=>{
 let s=prepared();assert.ok(ironingGate(s,'shirt-blue','iron-one').ok);const l=s.care.labels[0];for(const status of ['unknown','conflict','noIron']){const v={...l,status,maxTempC:null,symbolCode:status==='noIron'?'noIron':'unknown',steamRule:status==='noIron'?'no':'unknown'};const next=apply(s,{type:'label',baseline:JSON.stringify(l),value:v});assert.equal(ironingGate(next,'shirt-blue','iron-one').ok,false);const session=seedCareSession('session-one','shirt-blue','iron-one',next.care.labels[0].revision,s.care.devices[0].revision);assert.equal(wardrobeChange(next,{type:'session',baseline:'null',value:session}).ok,false);}
 const steam={...s,care:{...s.care,devices:[{...s.care.devices[0],type:'steamer'}]}};assert.equal(ironingGate(steam,'shirt-blue','iron-one').ok,false);
});
test('T18: old and current symbol tables remain distinct and label history preserves the old maximum',()=>{
 assert.equal(labelTemperature('one','ginetex-legacy'),110);assert.equal(labelTemperature('one','iso-3758-2023'),120);assert.equal(labelTemperature('one','unknown'),null);const s=prepared(),l=s.care.labels[0];const next=apply(s,{type:'label',baseline:JSON.stringify(l),value:{...l,standardRef:'iso-3758-2023',sourceNote:'Đối chiếu nguồn mới'}});assert.equal(next.care.labels[0].maxTempC,110);assert.equal(next.care.labels[0].history[0].standardRef,'ginetex-legacy');assert.equal(next.care.labels[0].history[0].maxTempC,110);assert.equal(s.care.labels[0].history,undefined);
});
test('T19–T20: session binds source revisions and completion does not claim readiness or electrical state',()=>{
 let s=prepared(),session=seedCareSession('session-one','shirt-blue','iron-one',1,1);session={...session,step:3,state:'done',decisions:{labelRead:true,manualRead:true,surfaceReady:true,equipmentChecked:true}};const entries=JSON.stringify(s.entries);s=apply(s,{type:'session',baseline:'null',value:session});assert.equal(JSON.stringify(s.entries),entries);assert.equal(s.care.sessions[0].state,'done');assert.equal(s.care.sessions[0].deviceUnplugged,undefined);const d=s.care.devices[0];s=apply(s,{type:'device',baseline:JSON.stringify(d),value:{...d,waterNote:'Đã sửa thông tin'}});assert.equal(wardrobeChange(s,{type:'session',baseline:JSON.stringify(s.care.sessions[0]),value:s.care.sessions[0]}).ok,false);
});
test('T21: reading, outfit plans and resumed practice do not create wear history; actual wear requires confirmation',()=>{
 let s=start();s.planDay='2026-11-02';s=apply(s,{type:'seen',id:'wardrobe-read-label'});assert.deepEqual(s.care.wears,[]);const c={type:'wear',value:{id:'wear-one',pieceId:'shirt-blue',day:'2026-11-01',note:'Đã thực sự mặc'}};assert.equal(wardrobeChange(s,c).ok,false);s=apply(s,{...c,confirmed:true});assert.equal(s.care.wears.length,1);assert.equal(wardrobeChange(s,{...c,confirmed:true}).value.care.wears.length,1);assert.equal(s.entries['shirt-blue'].availability,'unavailable');
});
test('T11/T24: typed form drafts survive reopen, reject unsafe JSON and remain bound to their original record ID',()=>{
 const s=start(),v={...seedWardrobeDevice('device-one'),checked:false,brand:'Đang nhập'};const draft={id:'device:device-one',form:'device',recordId:'device-one',data:JSON.stringify(v),baseline:'null',at};const next=apply(s,{type:'draft',value:draft});assert.deepEqual(JSON.parse(JSON.stringify(next)).care.drafts[0],draft);for(const patch of [{recordId:'other'},{data:'{broken'},{data:JSON.stringify({...v,extra:'unrecognized'})},{data:'{"__proto__":{}}'}])assert.equal(wardrobeChange(s,{type:'draft',value:{...draft,...patch}}).ok,false);assert.deepEqual(s.care.drafts,[]);
});
test('v2 saves retain canonical entries, account backup and source compatibility without v1 downgrades',()=>{
 const s=prepared(),normalized=normalizeRecords({'ttl-life-clothing-v1':JSON.stringify(s)});assert.deepEqual(JSON.parse(normalized['ttl-life-clothing-v1']),s);assert.deepEqual(JSON.parse(parseBackup(JSON.stringify({app:'Tôi Tự Lập',group:'clothing',data:s})).candidates[0].value),s);const next=prepareClothingWrite(s,{...s,wardrobe:{...s.wardrobe,'tee-cream':'laundry'}},CLOTHING_PIECES,at);assert.equal(next.version,2);assert.equal(next.entries['tee-cream'].careStage,'needsWash');assert.ok(validClothing(next));assert.equal(WARDROBE_FEATURES.precisionIroning,false);
});
