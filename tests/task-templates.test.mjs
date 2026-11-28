import test from 'node:test';
import assert from 'node:assert/strict';
import {access} from 'node:fs/promises';
import {TASK_TEMPLATES,TASK_TEMPLATE_BROWSE,TASK_TEMPLATE_CATEGORIES,TASK_TEMPLATE_STARTERS} from '../content/task-templates.ts';
import {filterTaskTemplates,taskTemplateDraft,taskTemplateDuplicates,importTaskTemplate,saveTaskTemplateImport,undoTaskTemplateImport} from '../lib/task-template-import.ts';
import {normalizeRecords} from '../lib/account-data.mjs';
import {parseBackup} from '../lib/backup-records.mjs';
import {applyTaskAction} from '../lib/task-board.ts';
import {taskBoardView} from '../lib/task-comfort.mjs';

const sample=TASK_TEMPLATES.find(template=>template.id==='work-deadline');
const item=(id,overrides={})=>({id,text:`Việc riêng ${id}`,createdAt:'09:20',promoted:true,done:false,...overrides});
const options=()=>{let counter=0;return {id:()=>`test-${++counter}`,at:new Date('2026-10-05T18:02:00Z')};};
const freeze=value=>{if(value&&typeof value==='object'){Object.freeze(value);Object.values(value).forEach(freeze);}return value;};

test('30 distinct complete plans cover six life contexts, and browsing leads with variety',async()=>{
 assert.equal(TASK_TEMPLATES.length,30);
 assert.equal(new Set(TASK_TEMPLATES.map(template=>template.id)).size,30);
 assert.equal(new Set(TASK_TEMPLATES.map(template=>template.title)).size,30);
 assert.equal(TASK_TEMPLATE_CATEGORIES.length,6);
 for(const group of TASK_TEMPLATE_CATEGORIES)assert.equal(TASK_TEMPLATES.filter(template=>template.category===group.id).length,5);
 assert.equal(TASK_TEMPLATE_BROWSE.length,30);
 assert.deepEqual(new Set(TASK_TEMPLATE_BROWSE.map(template=>template.id)),new Set(TASK_TEMPLATES.map(template=>template.id)));
 assert.equal(new Set(TASK_TEMPLATE_BROWSE.slice(0,6).map(template=>template.category)).size,6);
 for(const id of TASK_TEMPLATE_STARTERS)assert.ok(TASK_TEMPLATES.some(template=>template.id===id));
 const artPaths=new Set();
 for(const template of TASK_TEMPLATES){
  for(const field of ['title','benefit','when','outcome','tag'])assert.ok(template[field].trim(),`${template.id}: ${field}`);
  assert.ok(template.title.length<=80);assert.ok(template.steps.length>=2&&template.steps.length<=5);
  for(const step of template.steps){assert.ok(step.title.trim());assert.ok(step.notes.trim());}
  if(template.photo)artPaths.add(template.photo);
  const imported=importTaskTemplate([],template,taskTemplateDraft(template,[]),options());
  assert.equal(imported.items.length,template.steps.length,`${template.id}: every step is saveable`);
 }
 await Promise.all([...artPaths].map(path=>access(new URL(`../public${path}`,import.meta.url))));
});

test('library search matches Vietnamese accents, meaningful keywords and the chosen category without writing',()=>{
 const before=JSON.stringify(TASK_TEMPLATES);
 assert.ok(filterTaskTemplates(TASK_TEMPLATES,'all','phong tro').some(template=>template.id==='home-rental'));
 assert.ok(filterTaskTemplates(TASK_TEMPLATES,'all','CV').some(template=>template.id==='work-cv'));
 assert.ok(filterTaskTemplates(TASK_TEMPLATES,'money','chia tien').some(template=>template.id==='money-split'));
 assert.equal(filterTaskTemplates(TASK_TEMPLATES,'home','CV').length,0);
 assert.equal(filterTaskTemplates(TASK_TEMPLATES,'all','Không có cụm này 99999').length,0);
 assert.equal(filterTaskTemplates(TASK_TEMPLATES,'people','   ').length,5);
 assert.equal(JSON.stringify(TASK_TEMPLATES),before);
});

test('opening a template creates only a draft, with unfinished duplicates unselected and completed plans reusable',()=>{
 const existing=freeze([item('same',{text:` ${sample.steps[0].title.toLocaleLowerCase('vi-VN')} `}),item('done',{text:sample.steps[1].title,done:true}),item('deleted',{text:sample.steps[2].title,deletedAt:1})]);
 const before=JSON.stringify(existing),draft=taskTemplateDraft(sample,existing);
 assert.deepEqual(draft.rows.map(row=>row.selected),[false,true,true,true]);
 assert.deepEqual(taskTemplateDuplicates(draft,existing),[true,false,false,false]);
 draft.rows[0].title='Ý tôi tự sửa';draft.rows[0].notes='Nội dung riêng';
 assert.equal(sample.steps[0].title==='Ý tôi tự sửa',false);
 assert.equal(JSON.stringify(existing),before);
 const same={...draft,rows:[{title:'Việc mới',notes:'',selected:true},{title:' việc   mới ',notes:'',selected:true},...draft.rows.slice(2)]};
 assert.deepEqual(taskTemplateDuplicates(same,existing).slice(0,2),[false,true]);
});

test('selected edited steps are added once, in order, without choosing dates or altering other work',()=>{
 const old=freeze([item('mine',{notes:'Giữ cả ngày và ghi chú',dueOn:'2026-10-09',source:'Tôi chọn'}),item('parked',{archivedAt:15}),item('capture',{promoted:false})]);
 const draft=taskTemplateDraft(sample,old);draft.name='Bản nộp môn của tôi';
 draft.rows[0]={title:'  Viết dàn ý bản nộp  ',notes:'Chỉ ba phần cần giao',selected:true};
 draft.rows[1].selected=false;draft.rows[3].selected=false;
 let writes=0;
 const result=saveTaskTemplateImport(old,sample,draft,next=>{writes++;assert.equal(next.length,5);return true;},options());
 assert.equal(writes,1);assert.equal(result.receipt.records.length,2);
 assert.deepEqual(result.items.slice(0,2).map(row=>row.text),['Viết dàn ý bản nộp',sample.steps[2].title]);
 assert.equal(result.items[0].createdAt,'01:02');
 assert.equal(result.items[0].notes,'Chỉ ba phần cần giao');
 assert.equal(result.items[0].plan.name,'Bản nộp môn của tôi');
 assert.equal(result.items[0].plan.step,1);assert.equal(result.items[1].plan.step,3);
 assert.equal(result.items[0].plan.total,4);assert.equal(result.items[0].plan.id,result.items[1].plan.id);
 assert.equal(result.items[0].plan.outcome,sample.outcome);
 for(const row of result.receipt.records){
  assert.equal(row.promoted,true);assert.equal(row.done,false);assert.equal(row.source,'Mẫu · Bản nộp môn của tôi');
  for(const field of ['dueOn','completedAt','archivedAt','deletedAt'])assert.equal(field in row,false);
 }
 for(let index=0;index<old.length;index++)assert.strictEqual(result.items[index+2],old[index]);
 const view=taskBoardView({items:result.items,filter:'active',today:'2026-10-06'});
 assert.ok(view.rows.some(row=>row.id===result.receipt.records[0].id));
});

test('invalid or over-capacity batches never partially call persistence',()=>{
 const empty=taskTemplateDraft(sample,[]);empty.rows.forEach(row=>row.selected=false);
 let writes=0;const save=()=>{writes++;return true;};
 assert.throws(()=>saveTaskTemplateImport([],sample,empty,save,options()),/ít nhất/);
 const blank=taskTemplateDraft(sample,[]);blank.rows[0].title='  ';
 assert.throws(()=>saveTaskTemplateImport([],sample,blank,save,options()),/nội dung/);
 const boundary=taskTemplateDraft(sample,[]);boundary.rows[0].notes='n'.repeat(1000);
 assert.equal(importTaskTemplate([],sample,boundary,options()).items[0].notes.length,1000);
 const overlong=taskTemplateDraft(sample,[]);overlong.rows[0].notes='n'.repeat(1001);
 assert.throws(()=>saveTaskTemplateImport([],sample,overlong,save,options()),/1.000/);
 const nearlyFull=Array.from({length:998},(_,index)=>item(String(index)));
 assert.throws(()=>saveTaskTemplateImport(nearlyFull,sample,taskTemplateDraft(sample,nearlyFull),save,options()),/chưa đủ chỗ/);
 const two=taskTemplateDraft(sample,nearlyFull);two.rows[2].selected=false;two.rows[3].selected=false;
 assert.equal(importTaskTemplate(nearlyFull,sample,two,options()).items.length,1000);
 const storageFull=Array.from({length:85},(_,index)=>item(String(index),{text:'t'.repeat(500),notes:'n'.repeat(1000)}));
 assert.ok(JSON.stringify(storageFull).length<140000);
 const big=taskTemplateDraft(sample,storageFull);big.rows.forEach(row=>{row.title='z'.repeat(500);row.notes='m'.repeat(800);});
 assert.throws(()=>saveTaskTemplateImport(storageFull,sample,big,save,options()),/chưa đủ chỗ/);
 assert.equal(writes,0);
});

test('a failed write keeps the original records and editable draft ready for a retry',()=>{
 const before=freeze([item('mine')]),draft=taskTemplateDraft(sample,before),snapshot=JSON.stringify(draft);
 let writes=0;
 assert.throws(()=>saveTaskTemplateImport(before,sample,draft,()=>{writes++;return false;},options()),/Lựa chọn.*vẫn ở đây/);
 assert.equal(writes,1);assert.equal(before.length,1);assert.equal(JSON.stringify(draft),snapshot);
 assert.throws(()=>saveTaskTemplateImport(before,sample,draft,()=>{throw new Error('Ngoại tuyến');},options()),/Ngoại tuyến/);
 const retried=saveTaskTemplateImport(before,sample,draft,()=>true,options());assert.equal(retried.items.length,5);
});

test('batch IDs cannot collide, including with a record already in the list',()=>{
 const draft=taskTemplateDraft(sample,[]);
 assert.throws(()=>importTaskTemplate([],sample,draft,{id:()=>'',at:new Date()}),/mã việc riêng/);
 assert.throws(()=>importTaskTemplate([],sample,draft,{id:()=> 'repeat',at:new Date()}),/mã việc riêng/);
 assert.throws(()=>importTaskTemplate([item('template-test-1')],sample,draft,options()),/mã việc riêng/);
});

test('batch undo removes only untouched imported steps and preserves later unrelated changes',()=>{
 const old=freeze([item('mine')]),result=importTaskTemplate(old,sample,taskTemplateDraft(sample,old),options());
 const later=[item('later'),...result.items.map(row=>row.id==='mine'?{...row,notes:'Sửa sau khi thêm mẫu'}:row)];
 const undone=undoTaskTemplateImport(later,result.receipt);
 assert.deepEqual(undone,[item('later'),item('mine',{notes:'Sửa sau khi thêm mẫu'})]);
 for(const action of [{type:'complete'},{type:'schedule',dueOn:'2026-10-09'},{type:'park'},{type:'trash'}]){
  const changed=applyTaskAction(result.items,{...action,id:result.items[0].id,at:200}).items;
  const snapshot=JSON.stringify(changed);
  assert.throws(()=>undoTaskTemplateImport(changed,result.receipt),/chưa hoàn tác/);
  assert.equal(JSON.stringify(changed),snapshot);
 }
 assert.throws(()=>undoTaskTemplateImport(result.items.slice(1),result.receipt),/chưa hoàn tác/);
 assert.throws(()=>undoTaskTemplateImport([...result.items,result.items[0]],result.receipt),/chưa hoàn tác/);
 assert.throws(()=>undoTaskTemplateImport(result.items,{...result.receipt,records:[result.items[0],result.items[0]]}),/chưa hoàn tác/);
});

test('every plan survives the existing account, reload and backup formats without migration',()=>{
 const key='ttl-os-quick-captures',mine=item('legacy',{notes:'Nội dung trước đây',dueOn:'2026-10-10'});
 let rows=[mine];
 for(const template of TASK_TEMPLATES){let seq=0;rows=importTaskTemplate(rows,template,taskTemplateDraft(template,rows),{id:()=>`${template.id}-${++seq}`}).items;}
 assert.equal(rows.length,1+TASK_TEMPLATES.reduce((sum,template)=>sum+template.steps.length,0));
 const records=normalizeRecords({[key]:JSON.stringify(rows)});
 const reloaded=JSON.parse(records[key]);assert.deepEqual(reloaded,rows);assert.deepEqual(reloaded.at(-1),mine);
 const backup=parseBackup(JSON.stringify({app:'Tôi Tự Lập',formatVersion:1,data:records}));
 assert.deepEqual(backup.warnings,[]);assert.deepEqual(JSON.parse(backup.candidates[0].value),rows);
});
