import test from 'node:test';
import assert from 'node:assert/strict';
import {emptyMoving} from '../lib/moving.ts';
import {validMoving} from '../lib/moving-records.mjs';
import {seedMovingBox,changeMovingBox,validMovingBoxes} from '../lib/moving-boxes.mjs';
import {prepareWardrobeChecklist} from '../lib/wardrobe-checklist.mjs';
import {emptyChecklists,validChecklistRecord} from '../lib/checklists.mjs';
import {emptyClothing,validClothing} from '../lib/clothing-records.mjs';
import {migrateClothing} from '../lib/wardrobe-domain.mjs';
import {CLOTHING_PIECES} from '../content/clothing-catalog.ts';
import {changeClothingStorage} from '../lib/clothing-storage.mjs';
import {normalizeRecords} from '../lib/account-data.mjs';
import {parseBackup} from '../lib/backup-records.mjs';
const at=1793450000000,location={id:'drawer-one',name:'Ngăn áo đang dùng'},seed=()=>seedMovingBox('box-one',location);
test('a wardrobe checklist opens one stable native run and does not clone the closet or create duplicate active work',()=>{
 const state=emptyChecklists(),before=JSON.stringify(state);const a=prepareWardrobeChecklist(state,location,'template-one','run-one',at);assert.ok(validChecklistRecord(a.value));assert.equal(JSON.stringify(state),before);assert.equal(a.template.wardrobeLocationId,location.id);assert.equal(a.run.items.length,3);assert.ok(a.run.items.every(i=>i.done===false));const b=prepareWardrobeChecklist(a.value,location,'template-two','run-two',at+1);assert.equal(b.template.id,a.template.id);assert.equal(b.run.id,a.run.id);assert.equal(b.value.custom.length,1);assert.equal(b.value.runs.length,1);assert.doesNotMatch(JSON.stringify(a.value),/pieceId|entries|wardrobe.*ready/);
});
test('unreadable checklists and full template limits retain their old data',()=>{
 assert.throws(()=>prepareWardrobeChecklist({version:2},location,'t','r',at));let state=emptyChecklists();for(let i=0;i<20;i++)state=prepareWardrobeChecklist(state,{id:'loc-'+i,name:'Khu '+i},'template-'+i,'run-'+i,at).value;const raw=JSON.stringify(state);assert.throws(()=>prepareWardrobeChecklist(state,location,'over','run-over',at));assert.equal(JSON.stringify(state),raw);assert.equal(validChecklistRecord({...state,custom:state.custom.map((t,i)=>i===0?{...t,wardrobeLocationId:'../invalid'}:t)}),false);
});
test('moving boxes keep exact source IDs, independent status and full account/backup round trips',()=>{
 const m=emptyMoving(),before=JSON.stringify(m),r=changeMovingBox(m,{type:'save',baseline:'null',value:{...seed(),contents:'Áo đã tự chọn',destination:'Kệ phòng mới',opening:'front'}},at);assert.ok(r.ok,r.error);assert.equal(JSON.stringify(m),before);assert.ok(validMoving(r.value));assert.equal(r.value.boxes[0].sourceLocationId,'drawer-one');const raw=normalizeRecords({'ttl-life-moving-v1':JSON.stringify(r.value)});assert.deepEqual(JSON.parse(raw['ttl-life-moving-v1']),r.value);const backup=parseBackup(JSON.stringify({app:'Tôi Tự Lập',group:'moving',data:r.value}));assert.deepEqual(JSON.parse(backup.candidates[0].value),r.value);assert.equal(r.value.boxes[0].state,'planning');
});
test('stale moving-box updates cannot overwrite another edit; a draft keeps its original baseline',()=>{
 let m=changeMovingBox(emptyMoving(),{type:'save',baseline:'null',value:seed()},at).value;const original=m.boxes[0],baseline=JSON.stringify(original);m=changeMovingBox(m,{type:'save',baseline,value:{...original,name:'Tên đã sửa'}},at+1).value;const stale=changeMovingBox(m,{type:'save',baseline,value:{...original,name:'Bản cũ'}},at+2);assert.equal(stale.ok,false);assert.equal(m.boxes[0].name,'Tên đã sửa');const d={id:original.id,data:JSON.stringify({...original,note:'Chưa muốn bỏ'}),baseline,at};const kept=changeMovingBox(m,{type:'draft',value:d},at+3);assert.ok(kept.ok);assert.equal(kept.value.boxDrafts[0].baseline,baseline);assert.equal(kept.value.boxes[0].name,'Tên đã sửa');
});
test('malformed or oversized box data and drafts are rejected, without silently pruning other boxes',()=>{
 for(const bad of [{...seed(),sourceLocationId:'../bad'},{...seed(),state:'auto-ready'},{...seed(),contents:'a'.repeat(1001)},{...seed(),newField:true}])assert.equal(changeMovingBox(emptyMoving(),{type:'save',baseline:'null',value:bad},at).ok,false);const m=emptyMoving();assert.equal(changeMovingBox(m,{type:'draft',value:{id:'box-one',data:'{broken',baseline:'null',at}},at).ok,false);assert.equal(validMovingBoxes({...m,boxes:[null]}),false);assert.ok(validMoving(m));
});
test('box and draft budgets fail without erasing existing history',()=>{
 let m=emptyMoving();for(let i=0;i<24;i++)m=changeMovingBox(m,{type:'save',baseline:'null',value:{...seed(),id:'box-'+i}},at+i).value;const before=JSON.stringify(m);assert.equal(changeMovingBox(m,{type:'save',baseline:'null',value:{...seed(),id:'box-over'}},at).ok,false);assert.equal(JSON.stringify(m),before);let d=emptyMoving();for(let i=0;i<8;i++)d=changeMovingBox(d,{type:'draft',value:{id:'box-'+i,data:JSON.stringify({...seed(),id:'box-'+i}),baseline:'null',at}},at).value;assert.equal(changeMovingBox(d,{type:'draft',value:{id:'box-over',data:JSON.stringify({...seed(),id:'box-over'}),baseline:'null',at}},at).ok,false);
});
test('a guide can create a new place and an organization run atomically, with no readiness changes',()=>{
 const s=migrateClothing({...emptyClothing(),wardrobe:{'shirt-blue':'laundry'}}),r=changeClothingStorage(s,{type:'save-location',id:'place-one',name:'Khu nhỏ',kind:'drawer',parentId:'',note:'',runId:'run-one'},CLOTHING_PIECES,0,at);assert.ok(r.ok);assert.ok(validClothing(r.value));assert.equal(r.value.storage.runs[0].locationId,'place-one');assert.equal(r.value.storage.runs[0].step,0);assert.deepEqual(r.value.entries,s.entries);assert.equal(s.storage,undefined);const invalid=changeClothingStorage(s,{type:'save-location',id:'place-one',name:'',kind:'drawer',parentId:'',note:'',runId:'run-one'},CLOTHING_PIECES,0,at);assert.equal(invalid.ok,false);assert.equal(s.storage,undefined);
});
test('box openings and optional review dates preserve unknown measurements without scheduling a reminder',()=>{
 const s=migrateClothing(emptyClothing()),r=changeClothingStorage(s,{type:'save-location',id:'season-one',name:'Áo mùa lạnh',kind:'closed-box',parentId:'',note:'',opening:'front',reviewOn:'2026-12-01'},CLOTHING_PIECES,0,at);assert.ok(r.ok);assert.ok(validClothing(r.value));assert.equal(r.value.storage.locations[0].dimensions,undefined);assert.equal(r.value.storage.locations[0].opening,'front');assert.equal(r.value.storage.locations[0].reviewOn,'2026-12-01');assert.equal(r.value.storage.locations[0].reminderId,undefined);assert.equal(validClothing({...r.value,storage:{...r.value.storage,locations:[{...r.value.storage.locations[0],reviewOn:'2026-02-30'}]}}),false);
});
