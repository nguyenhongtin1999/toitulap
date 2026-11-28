import test from 'node:test';
import assert from 'node:assert/strict';
import {emptyWriting} from '../lib/life-tools.ts';
import {emptyPaperNote} from '../lib/paper-note.mjs';
import {validLifeRecord} from '../lib/life-records.mjs';
import {normalizeRecords} from '../lib/account-data.mjs';
import {prepareWritingPreview,taskWritingContext,applyWritingPreview,undoWritingPreview,writingSeedForOwner} from '../lib/writing-handoff.ts';
const current=(changes={})=>({...emptyWriting(),subject:'Ý của tôi',impact:'Điều tôi đã ghi',when:'Mốc của tôi',draft:'Nội dung đang viết',updatedAt:100,...changes});
const task=(changes={})=>({id:'mine',text:'Điều đang giữ',notes:'Nội dung cụ thể\nDòng thứ hai',source:'Ghi nhanh',createdAt:'12:00',promoted:true,done:false,...changes});
const freeze=value=>{if(value&&typeof value==='object'){Object.freeze(value);Object.values(value).forEach(freeze);}return value;};

test('opening a curated seed prepares a preview without changing the draft, fields or storage record',()=>{
 const saved=freeze(current()),before=JSON.stringify(saved),seed=freeze({scenario:'work',draft:'Mẫu đang xem',source:'Hôm nay'});
 const preview=prepareWritingPreview(saved,seed);
 assert.deepEqual(preview,{scenario:'work',draft:'Mẫu đang xem',source:'Hôm nay',beforeDraft:saved.draft});assert.equal(JSON.stringify(saved),before);
 assert.equal(seed.draft,'Mẫu đang xem');assert.equal('updatedAt' in preview,false);
});

test('a scenario-only seed does not reuse private fields from a different saved conversation',()=>{
 const saved=freeze(current({subject:'PRIVATE SUBJECT',impact:'PRIVATE IMPACT',when:'PRIVATE TIME'}));
 const preview=prepareWritingPreview(saved,{scenario:'support'});
 assert.match(preview.draft,/Mình muốn nhờ bạn/);assert.doesNotMatch(preview.draft,/PRIVATE/);assert.equal(saved.subject,'PRIVATE SUBJECT');
});

test('appending keeps the existing text byte-for-byte and preserves unrelated form fields',()=>{
 const saved=freeze(current({draft:'  Bản trước\n',tone:'direct'})),preview=prepareWritingPreview(saved,{scenario:'work',draft:'Bản thêm\nMột dòng'});
 const result=applyWritingPreview(saved,preview,'append',false,200);
 assert.equal(result.value.draft,saved.draft+'\n\n'+preview.draft);
 for(const key of ['scenario','tone','subject','impact','when'])assert.equal(result.value[key],saved[key]);
 assert.equal(result.value.updatedAt,200);assert.equal(validLifeRecord('ttl-life-writing-v1',result.value),true);
 assert.equal(saved.draft,'  Bản trước\n');
});

test('replacing an existing draft requires a distinct confirmation and supports strict undo',()=>{
 const saved=freeze(current()),preview=prepareWritingPreview(saved,{draft:'Mẫu mới'});
 assert.throws(()=>applyWritingPreview(saved,preview,'replace'),/xác nhận/);
 const result=applyWritingPreview(saved,preview,'replace',true,200);assert.equal(result.value.draft,'Mẫu mới');
 assert.deepEqual(undoWritingPreview(result.value,result.undo,300),{...saved,updatedAt:300});
 assert.throws(()=>undoWritingPreview({...result.value,draft:'Đã sửa tiếp'},result.undo),/không ghi đè/);
 assert.throws(()=>undoWritingPreview({...result.value,impact:'Phần mới'},result.undo),/không ghi đè/);
});

test('empty drafts accept a preview explicitly without asking for a redundant replacement confirmation',()=>{
 const saved=current({draft:''}),preview=prepareWritingPreview(saved,{draft:'Câu mở lời'}),result=applyWritingPreview(saved,preview,'replace',false,200);
 assert.equal(result.value.draft,'Câu mở lời');assert.equal(saved.draft,'');
 assert.equal(undoWritingPreview(result.value,result.undo,300).draft,'');
});

test('a changed saved draft blocks both append and replace until the user reviews a fresh baseline',()=>{
 const saved=current(),preview=prepareWritingPreview(saved,{draft:'Mẫu'}),later={...saved,draft:'Bản mới trên thiết bị',updatedAt:150};
 for(const mode of ['append','replace'])assert.throws(()=>applyWritingPreview(later,preview,mode,true),/đã đổi/);
 const reviewed={...preview,beforeDraft:later.draft};assert.equal(applyWritingPreview(later,reviewed,'append',false,200).value.draft,'Bản mới trên thiết bị\n\nMẫu');
});

test('length limits reject rather than truncate either the original or imported content',()=>{
 const saved=freeze(current({draft:'a'.repeat(2900)})),preview=prepareWritingPreview(saved,{draft:'b'.repeat(200)});
 assert.throws(()=>applyWritingPreview(saved,preview,'append'),/3.000/);assert.equal(saved.draft.length,2900);assert.equal(preview.draft.length,200);
 for(const seed of [{draft:''},{draft:' '},{draft:'x'.repeat(3001)},{scenario:'unknown'}])assert.equal(prepareWritingPreview(saved,seed),null);
 assert.throws(()=>applyWritingPreview(saved,preview,'unknown',true),/nhận diện/);
});

test('manual task handoff preserves exact notes or rich paper text without inventing a message or topic',()=>{
 const saved=freeze(task()),before=JSON.stringify(saved),context=taskWritingContext(saved);
 assert.equal(context.draft,'Điều đang giữ\n\nNội dung cụ thể\nDòng thứ hai');assert.equal('scenario' in context,false);assert.equal(JSON.stringify(saved),before);
 const rich=task({paper:{...emptyPaperNote(),runs:[{text:'Nội dung trên giấy'}]},notes:'Bản tóm tắt'});
 assert.match(taskWritingContext(rich).draft,/Nội dung trên giấy/);assert.doesNotMatch(taskWritingContext(rich).draft,/Bản tóm tắt/);
 for(const changes of [{deletedAt:1},{archivedAt:1},{done:true}])assert.throws(()=>taskWritingContext(task(changes)),/đã thay đổi/);
 assert.throws(()=>taskWritingContext(task({text:'x'.repeat(2100),notes:'n'.repeat(1000)})),/dài hơn/,'Long legacy titles must not silently truncate in a handoff');
 assert.throws(()=>taskWritingContext(task({paper:{...emptyPaperNote(),runs:[{text:'x'.repeat(3000)}]}})),/đã thay đổi/);
});

test('ephemeral seeds belong to one owner and are never reused for a guest or another account',()=>{
 const seed=freeze({id:1,owner:'owner-a',draft:'Private draft'});
 assert.strictEqual(writingSeedForOwner(seed,'owner-a'),seed);
 for(const owner of ['owner-b','guest',''])assert.equal(writingSeedForOwner(seed,owner),undefined);
 assert.equal(writingSeedForOwner({...seed,owner:undefined},'owner-a'),undefined);
 for(const id of [0,-1,NaN,1.5])assert.equal(writingSeedForOwner({...seed,id},'owner-a'),undefined);
});

test('the accepted draft round-trips through the existing account format without saving route metadata',()=>{
 const saved=current(),preview=prepareWritingPreview(saved,{scenario:'work',draft:'Mẫu',source:'Hôm nay'});
 const {value}=applyWritingPreview(saved,preview,'append',false,200),key='ttl-life-writing-v1';
 assert.deepEqual(JSON.parse(normalizeRecords({[key]:JSON.stringify(value)})[key]),value);
 for(const key of ['source','owner','seed','beforeDraft'])assert.equal(key in value,false);
});
