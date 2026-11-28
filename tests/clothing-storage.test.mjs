import test from 'node:test';
import assert from 'node:assert/strict';
import {emptyClothing,validClothing} from '../lib/clothing-records.mjs';
import {CLOTHING_PIECES} from '../content/clothing-catalog.ts';
import {clothingStorage,clothingStorageId,changeClothingStorage,validClothingStorage,storagePieces,storageSummary,storagePath,reconcileClothingStorage,undoClothingStorage,STORAGE_LIMITS} from '../lib/clothing-storage.mjs';
import {mkdir,mkdtemp,rm} from 'node:fs/promises';
import {execFile} from 'node:child_process';
import {promisify} from 'node:util';
import {build} from 'esbuild';
import {normalizeRecords} from '../lib/account-data.mjs';
import {parseBackup,selectBackup} from '../lib/backup-records.mjs';
const at=1793050000000;
const catalog=CLOTHING_PIECES;
const start=()=>({...emptyClothing(),wardrobe:{'shirt-blue':'laundry','tee-cream':'ready'}});
const apply=(s,action)=>{const before=JSON.stringify(s),r=changeClothingStorage(s,action,catalog,clothingStorage(s).revision,at);assert.equal(r.ok,true,r.reason);assert.equal(JSON.stringify(s),before,'reducers never modify the previous record');assert.ok(validClothing(r.value));return r.value;};
const location=(id,parentId='',name=id)=>({type:'save-location',id,name,kind:'drawer',parentId,note:''});

test('new record identity works without HTTPS-only randomUUID',()=>{
 assert.equal(clothingStorageId({randomUUID:()=> 'test-uuid'}),'test-uuid');
 assert.equal(clothingStorageId({getRandomValues:bytes=>bytes.fill(7)}),'store-'+'07'.repeat(16));
 const ids=Array.from({length:40},()=>clothingStorageId(null));assert.equal(new Set(ids).size,40);assert.ok(ids.every(id=>/^[a-zA-Z0-9][a-zA-Z0-9-]{1,95}$/.test(id)));
});

test('legacy records reopen unchanged and samples never count as owned',()=>{
 const s=emptyClothing(),raw=JSON.stringify(s);assert.ok(validClothing(s));assert.equal(storagePieces(s,catalog).length,0);assert.equal(storageSummary(s,catalog).known,0);assert.equal(clothingStorage(s).locations.length,0);assert.equal(JSON.stringify(s),raw);assert.equal(s.storage,undefined);
 const own={id:'own-one',slot:'top',name:'Áo',color:'Xanh',hex:'#112233',note:''};const withOwn={...s,personal:[own]};assert.ok(validClothing(withOwn));assert.equal(storagePieces(withOwn,[...catalog,own])[0].id,own.id);
});
test('locations keep a stable path, reject cycles and protect stale edits',()=>{
 let s=apply(start(),location('closet-one'));s=apply(s,location('box-one','closet-one','Hộp len'));
 assert.equal(storagePath(s.storage,'box-one'),'closet-one / Hộp len');
 assert.equal(changeClothingStorage(s,location('closet-one','box-one'),catalog,s.storage.revision,at).ok,false);
 assert.equal(changeClothingStorage(s,{...location('box-one'),existing:true},catalog,0,at).reason,'changed');
 const r=changeClothingStorage(s,location('new-one','','CLOSET-ONE'),catalog,s.storage.revision,at);assert.equal(r.reason,'duplicate');
});
test('groups describe a category rather than manufacturing garment inventory',()=>{
 let s=apply(start(),location('drawer-one'));const before={...s.wardrobe};
 s=apply(s,{type:'save-group',id:'group-one',locationId:'drawer-one',name:'Tất trắng',note:'Nhóm đồ nhỏ'});
 assert.deepEqual(s.wardrobe,before);assert.equal(storageSummary(s,catalog).known,2);assert.equal(s.storage.groups.length,1);
});
test('assigning a home does not claim an item was put away or washed',()=>{
 let s=apply(start(),location('rail-one'));s=apply(s,{type:'assign-piece',pieceId:'shirt-blue',locationId:'rail-one'});
 assert.equal(s.wardrobe['shirt-blue'],'laundry');assert.equal(s.storage.placements['shirt-blue'].state,'pending');assert.equal(storageSummary(s,catalog).placed,0);
 assert.equal(changeClothingStorage(s,{type:'assign-piece',pieceId:'dress-blue',locationId:'rail-one'},catalog,s.storage.revision,at).reason,'missing');
});
test('a resumable putaway draft cannot mark a garment dry, ready or placed',()=>{
 let s=apply(start(),location('rail-one'));s=apply(s,{type:'putaway-draft',pieceId:'shirt-blue',locationId:'rail-one',dry:true,clear:false,ironing:'unknown'});
 const reopened=JSON.parse(JSON.stringify(s));assert.ok(validClothing(reopened));assert.equal(reopened.storage.putaway.pieceId,'shirt-blue');assert.equal(reopened.wardrobe['shirt-blue'],'laundry');assert.equal(storageSummary(reopened,catalog).placed,0);
});
test('a single explicit putaway confirmation updates only the selected garment',()=>{
 let s=apply(start(),location('rail-one'));const original={...s.wardrobe};
 const action={type:'putaway-confirm',pieceId:'shirt-blue',locationId:'rail-one',dry:true,clear:true,ironing:'no',placed:true,expectedStatus:'laundry'};
 for(const change of [{dry:false},{clear:false},{ironing:'needed'},{ironing:'unknown'},{locationId:''}])assert.equal(changeClothingStorage(s,{...action,...change},catalog,s.storage.revision,at).ok,false);
 const before=s;s=apply(s,action);assert.deepEqual(s.wardrobe,{...original,'shirt-blue':'ready'});assert.equal(s.storage.placements['shirt-blue'].state,'in-place');assert.equal(s.storage.placements['shirt-blue'].confirmedAt,at);assert.equal(s.storage.putaway,null);
 const undone=undoClothingStorage(s,before,s.storage.revision,s.wardrobe,catalog);assert.equal(undone.ok,true);assert.equal(undone.value.wardrobe['shirt-blue'],'laundry');assert.equal(storageSummary(undone.value,catalog).placed,0);
 assert.equal(undoClothingStorage({...s,wardrobe:{...s.wardrobe,'tee-cream':'laundry'}},before,s.storage.revision,s.wardrobe,catalog).reason,'changed');
});
test('ready without putaway stays pending, and stale care confirmations are rejected',()=>{
 let s=apply(start(),location('rail-one'));const action={type:'putaway-confirm',pieceId:'shirt-blue',locationId:'',dry:true,clear:true,ironing:'no',placed:false,expectedStatus:'laundry'};
 assert.equal(changeClothingStorage({...s,wardrobe:{...s.wardrobe,'shirt-blue':'ready'}},action,catalog,s.storage.revision,at).reason,'changed');
 s=apply(s,action);assert.equal(s.wardrobe['shirt-blue'],'ready');assert.equal(s.storage.placements['shirt-blue'].state,'pending');assert.equal(storageSummary(s,catalog).pending,2);
});
test('laundry and removal invalidate location claims through the existing wardrobe writes',()=>{
 let s=apply(start(),location('rail-one'));s=apply(s,{type:'putaway-confirm',pieceId:'shirt-blue',locationId:'rail-one',dry:true,clear:true,ironing:'no',placed:true,expectedStatus:'laundry'});
 const dirty=reconcileClothingStorage({...s,wardrobe:{...s.wardrobe,'shirt-blue':'laundry'}},catalog);assert.ok(validClothing(dirty));assert.equal(dirty.storage.placements['shirt-blue'].state,'pending');assert.equal(dirty.storage.placements['shirt-blue'].locationId,'rail-one');
 const removed=reconcileClothingStorage({...dirty,wardrobe:{'tee-cream':'ready'}},catalog);assert.equal(removed.storage.placements['shirt-blue'],undefined);assert.ok(validClothing(removed));
});
test('changing care state invalidates a saved putaway check without erasing the usual home',()=>{
 let s=apply(start(),location('rail-one'));s=apply(s,{type:'assign-piece',pieceId:'shirt-blue',locationId:'rail-one'});s=apply(s,{type:'putaway-draft',pieceId:'shirt-blue',locationId:'rail-one',dry:true,clear:true,ironing:'no'});
 const next=reconcileClothingStorage({...s,wardrobe:{...s.wardrobe,'shirt-blue':'ready'}},catalog,s);assert.equal(next.storage.putaway,null);assert.equal(next.storage.placements['shirt-blue'].locationId,'rail-one');assert.ok(validClothing(next));
 assert.equal(reconcileClothingStorage(s,catalog,s).storage.putaway.pieceId,'shirt-blue');
});
test('organisation resumes a single location and completion requires an actual trial',()=>{
 let s=apply(start(),location('drawer-one'));s=apply(s,{type:'begin-run',id:'run-one',locationId:'drawer-one'});
 assert.equal(changeClothingStorage(s,{type:'begin-run',id:'run-two',locationId:'drawer-one'},catalog,s.storage.revision,at).reason,'active-run');
 const edit={type:'save-run',id:'run-one',locationId:'drawer-one',step:1,reviewed:true,layout:'low',note:'Thấp hơn để dễ lấy',tried:false,fits:false,status:'active'};s=apply(s,edit);assert.equal(JSON.parse(JSON.stringify(s)).storage.runs[0].step,1);
 for(const bad of [{step:2,status:'done'},{step:2,status:'done',tried:true},{step:2,status:'done',tried:true,fits:true,layout:''}])assert.equal(changeClothingStorage(s,{...edit,...bad},catalog,s.storage.revision,at).ok,false);
 s=apply(s,{...edit,step:2,status:'done',tried:true,fits:true});assert.equal(s.storage.runs[0].status,'done');assert.equal(s.wardrobe['shirt-blue'],'laundry');
});
test('removing a location preserves garments, groups, child boxes and session notes',()=>{
 let s=apply(start(),location('outer-one'));s=apply(s,location('inner-one','outer-one'));s=apply(s,{type:'assign-piece',pieceId:'tee-cream',locationId:'outer-one'});
 s=apply(s,{type:'save-group',id:'group-one',locationId:'outer-one',name:'Đồ tập',note:'Giữ cả nhóm'});s=apply(s,{type:'begin-run',id:'run-one',locationId:'outer-one'});
 const wardrobe={...s.wardrobe};s=apply(s,{type:'delete-location',id:'outer-one',destinationId:''});
 assert.deepEqual(s.wardrobe,wardrobe);assert.equal(s.storage.groups[0].locationId,'');assert.equal(s.storage.locations[0].id,'inner-one');assert.equal(s.storage.locations[0].parentId,'');assert.equal(s.storage.runs[0].locationName,'outer-one');assert.equal(s.storage.runs[0].locationId,'');assert.equal(s.storage.runs[0].status,'active');
});
test('metadata validates limits, dangling IDs, unsafe keys and malformed records without throwing',()=>{
 const s=start();for(const bad of [null,{}, {...clothingStorage(s),locations:[null]},{...clothingStorage(s),groups:[null]},{...clothingStorage(s),runs:[null]},{...clothingStorage(s),placements:{constructor:{locationId:'',state:'pending',confirmedAt:0}}},{...clothingStorage(s),putaway:{pieceId:'dress-blue',locationId:'',dry:true,clear:true,ironing:'no',updatedAt:at}}])assert.equal(validClothing({...s,storage:bad}),false);
 assert.equal(validClothing({...s,wardrobe:null,storage:clothingStorage(s)}),false);
 let full=s;for(let i=0;i<STORAGE_LIMITS.locations;i++)full=apply(full,location('location-'+i));assert.equal(changeClothingStorage(full,location('over-limit'),catalog,full.storage.revision,at).reason,'location-limit');
});
test('storage survives account normalization, tool export backup and reopen without a schema replacement',()=>{
 let s=apply(start(),location('drawer-one'));s=apply(s,{type:'save-group',id:'group-one',locationId:'drawer-one',name:'Khăn ở nhà',note:''});
 const normalized=normalizeRecords({'ttl-life-clothing-v1':JSON.stringify(s)});assert.deepEqual(JSON.parse(normalized['ttl-life-clothing-v1']),s);
 const backup=parseBackup(JSON.stringify({app:'Tôi Tự Lập',group:'clothing',data:s})),c=backup.candidates[0],restored=selectBackup(backup.candidates,{[c.key]:c.id},{});assert.deepEqual(restored.tools.clothing,s);
});
test('real storage panels retain failed edits, confirm one item and support guarded undo',async()=>{
 const runtime=new URL('../.sites-runtime/',import.meta.url);await mkdir(runtime,{recursive:true});const dir=await mkdtemp(new URL('clothing-storage-test-',runtime));
 try{const file=dir+'/smoke.mjs';await build({entryPoints:[new URL('./clothing-storage-ui-smoke.tsx',import.meta.url).pathname],outfile:file,bundle:true,platform:'node',format:'esm',packages:'external',jsx:'automatic',loader:{'.css':'empty'},logLevel:'warning'});const r=await promisify(execFile)(process.execPath,[file],{cwd:new URL('../',import.meta.url),maxBuffer:2*1024*1024});console.log(r.stdout.trim());}finally{await rm(dir,{recursive:true,force:true});}
});
