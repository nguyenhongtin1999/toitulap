import test from 'node:test';
import assert from 'node:assert/strict';
import {PAPER_FORMS} from '../content/paper-forms.ts';
import {PAPER_TEMPLATES} from '../content/papers-catalog.ts';
import {PAPER_DRAFT_GROUP,emptyPaperDrafts,formById,safeFormFields,validPaperDrafts,formErrors,formCompletion,findPaperForms,paperFormHTML,paperFormText} from '../lib/paper-forms.mjs';
import {LIFE_RECORD_GROUPS,validLifeRecord} from '../lib/life-records.mjs';
import {lifeDeviceKey,readLifeDevice,writeLifeDeviceGroup,clearLifeDevice,acceptRemoteLifeDevice} from '../lib/life-device.ts';
const ct=formById('ct01'),leave=formById('leave');
const draft=(patch={})=>({id:'test-draft',formId:'ct01',title:'Bản kiểm thử',updatedAt:1790899200000,fields:{name:'Tên kiểm thử'},...patch});

test('original-source forms and editorial forms are explicit and link existing preparation checklists',()=>{
 assert.equal(PAPER_FORMS.filter(f=>f.kind==='official').length,2);
 assert.equal(PAPER_FORMS.filter(f=>f.kind==='editorial').length,6);
 for(const form of PAPER_FORMS){
  assert.equal(new Set(form.fields.map(f=>f.id)).size,form.fields.length);
  assert.ok(form.fields.every(f=>f.section>=0&&f.section<form.sections.length));
  assert.ok(form.caution&&form.before.length);
  if(form.kind==='official')assert.ok(form.original&&form.source);
  if(form.source)assert.ok(['vanban.bocongan.gov.vn','gqtthc.vinhlong.gov.vn','chinhsachonline.chinhphu.vn','vqa.moet.gov.vn','vqa.moet.edu.vn','vanban.chinhphu.vn'].includes(new URL(form.source.url).hostname));
  if(form.checklist)assert.ok(PAPER_TEMPLATES.some(t=>t.id===form.checklist));
 }
 assert.match(ct.code,/116\/2026/);
});
test('local draft projection strips every private field and unknown data, without mutating the filled form',()=>{
 for(const form of PAPER_FORMS){
  const fields=Object.fromEntries(form.fields.map(f=>[f.id,'Thông tin thử']));fields.unknown='extra';
  const before=JSON.stringify(fields),safe=safeFormFields(form,fields);
  assert.equal(safe.unknown,undefined);
  for(const f of form.fields){if(f.private)assert.equal(safe[f.id],undefined);else assert.equal(safe[f.id],'Thông tin thử'.slice(0,f.max??120));}
  assert.equal(JSON.stringify(fields),before);
 }
 assert.equal(safeFormFields(ct,{request:'x'.repeat(1100)}).request.length,1000);
 assert.deepEqual(safeFormFields(ct,{name:32,personalId:'000000000000'}),{});
});
test('bounded local drafts reject identifiers, unexpected keys, duplicate IDs and invalid time values',()=>{
 assert.ok(validPaperDrafts(emptyPaperDrafts()));
 assert.ok(validPaperDrafts({version:1,drafts:[draft()]}));
 for(const bad of [
  {fields:{personalId:'000000000000'}},{fields:{hostId:'000000000000'}},{fields:{member1Id:'000000000000'}},
  {fields:{unknown:'x'}},{fields:{name:42}},{fields:{name:'x'.repeat(121)}},{fields:[]},
  {formId:'not-a-form'},{title:' '},{title:'x'.repeat(101)},{id:'a/b'},
  {updatedAt:Infinity},{updatedAt:8640000000000001},{updatedAt:-1},{personalId:'000000000000'}
 ])assert.equal(validPaperDrafts({version:1,drafts:[draft(bad)]}),false);
 assert.equal(validPaperDrafts({version:1,drafts:[draft(),draft()]}),false);
 assert.equal(validPaperDrafts({version:1,drafts:Array.from({length:13},(_,i)=>draft({id:'d-'+i}))}),false);
 assert.equal(validPaperDrafts({version:1,drafts:[],hiddenIdentifier:'000000000000'}),false);
});
test('invalid provided values block export, while missing fields can remain blank for later completion',()=>{
 assert.deepEqual(formErrors(ct,{}),[]);
 assert.ok(formCompletion(ct,{}).missing.some(f=>f.id==='personalId'));
 assert.deepEqual(formErrors(ct,{birth:'2000-02-29',personalId:'000000000000',sex:'Nam',email:'test@example.com'},'2026-10-02'),[]);
 for(const fields of [{birth:'2001-02-29'},{birth:'2027-01-01'},{personalId:'123'},{email:'bad'},{sex:'unexpected'}])assert.ok(formErrors(ct,fields,'2026-10-02').length);
 assert.ok(formErrors(ct,{member1Birth:'2027-01-01'},'2026-10-02').length);
 assert.ok(formErrors(leave,{from:'2026-10-10',to:'2026-10-09'}).some(e=>e.id==='to'));
 for(const copies of ['0','000','-1','1.5','abc','1000'])assert.ok(formErrors(formById('civil-copy'),{copies}).length);
 assert.deepEqual(formErrors(formById('civil-copy'),{copies:'2'}),[]);
 assert.ok(formErrors(formById('money-receipt'),{amount:'1.5'}).length);
});
test('search accepts unaccented Vietnamese and combines the selected source/group filter',()=>{
 assert.equal(findPaperForms('cu tru')[0].id,'ct01');
 assert.equal(findPaperForms('nghi phep','Công việc')[0].id,'leave');
 assert.equal(findPaperForms('nghi phep','Theo mẫu gốc').length,0);
 assert.equal(findPaperForms('','Theo mẫu gốc').length,2);
 assert.equal(findPaperForms('khong-co-mau').length,0);
});
test('every generated HTML document escapes entered markup, has no scripts and leaves actual signing to the user',()=>{
 const attack='<img src=x onerror="alert(1)"><script>evil()</script>&';
 for(const form of PAPER_FORMS){
  const fields=Object.fromEntries(form.fields.filter(f=>f.type!=='date').map(f=>[f.id,attack]));
  const html=paperFormHTML(form,fields);
  assert.doesNotMatch(html,/<img|<script|<iframe|<input/i);
  assert.match(html,/&lt;img/);
  assert.match(html,/default-src 'none'/);
  assert.match(html,/@page\{size:A4/);
  assert.match(html,/Chưa có chữ ký/);
  assert.match(html,/class="sign-space"/);
  assert.doesNotMatch(html,/ĐÃ PHÊ DUYỆT/);
 }
});
test('user-initiated output contains the entered private values, but local draft and account payloads cannot contain them',()=>{
 const fields={name:'Người kiểm thử',personalId:'000000000000',birth:'2000-02-29'};
 assert.match(paperFormHTML(ct,fields),/000000000000/);
 assert.match(paperFormHTML(ct,fields),/29\/02\/2000/);
 assert.match(paperFormText(ct,fields),/000000000000/);
 assert.doesNotMatch(JSON.stringify(safeFormFields(ct,fields)),/000000000000/);
 assert.ok(!Object.values(LIFE_RECORD_GROUPS).includes(PAPER_DRAFT_GROUP));
 assert.equal(validLifeRecord('ttl-life-paperForms-v1',{...emptyPaperDrafts(),updatedAt:0}),false);
});
test('CT01 preserves its family table and separate signatories; editorial receipts handle large VND without floating-point loss',()=>{
 const html=paperFormHTML(ct,{member1Name:'Tên kiểm thử',member1Birth:'2000-02-29',member1Id:'000000000000'});
 assert.equal((html.match(/<tr>/g)||[]).length,10);
 for(const s of ['CHỦ HỘ (4)','CHỖ Ở HỢP PHÁP (5)','NGƯỜI GIÁM HỘ (6)','NGƯỜI KÊ KHAI (7)'])assert.ok(html.includes(s));
 assert.match(html,/chỉ kê khai khi đề nghị xác nhận/);
 assert.match(paperFormHTML(formById('money-receipt'),{amount:'9999999999999'}),/9\.999\.999\.999\.999 VND/);
 assert.doesNotThrow(()=>paperFormHTML(formById('money-receipt'),{amount:'invalid'}));
});
test('local form drafts are owner-scoped, survive other tools and remote sync, refuse stale writes and clear with the device store',()=>{
 const previous=Object.getOwnPropertyDescriptor(globalThis,'localStorage'),map=new Map();
 const storage={getItem:k=>map.get(k)??null,setItem:(k,v)=>map.set(k,v),removeItem:k=>map.delete(k)};
 Object.defineProperty(globalThis,'localStorage',{value:storage,configurable:true});
 try{
  const saved={version:1,drafts:[draft()]};
  writeLifeDeviceGroup('guest',PAPER_DRAFT_GROUP,saved,{value:undefined});
  assert.deepEqual(readLifeDevice('member-test'),{});
  writeLifeDeviceGroup('guest','writing',{draft:'Other tool'});
  acceptRemoteLifeDevice('guest',{},{});
  assert.deepEqual(readLifeDevice('guest')[PAPER_DRAFT_GROUP],saved);
  const changed={version:1,drafts:[draft({title:'Changed'})]};
  writeLifeDeviceGroup('guest',PAPER_DRAFT_GROUP,changed,{value:saved});
  assert.throws(()=>writeLifeDeviceGroup('guest',PAPER_DRAFT_GROUP,saved,{value:saved}),/cửa sổ khác/);
  assert.equal(readLifeDevice('guest').writing.draft,'Other tool');
  clearLifeDevice('guest');assert.equal(storage.getItem(lifeDeviceKey('guest')),null);
 }finally{if(previous)Object.defineProperty(globalThis,'localStorage',previous);else delete globalThis.localStorage;}
});
