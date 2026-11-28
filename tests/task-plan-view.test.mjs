import test from 'node:test';
import assert from 'node:assert/strict';
import {TASK_TEMPLATES} from '../content/task-templates.ts';
import {LEGACY_TASK_TEMPLATES} from '../content/task-template-legacy.ts';
import {importTaskTemplate,taskTemplateDraft,undoTaskTemplateImport} from '../lib/task-template-import.ts';
import {taskPlanBoardView,taskPlanMeta,taskPlanNote,taskPlanToolLabel} from '../lib/task-plan-view.ts';
import {applyTaskAction,undoTaskAction} from '../lib/task-board.ts';
import {validTaskPlan,validTaskRecord} from '../lib/task-records.mjs';
import {normalizeRecords} from '../lib/account-data.mjs';
import {parseBackup} from '../lib/backup-records.mjs';

const template=TASK_TEMPLATES.find(t=>t.id==='work-deadline'),today='2026-10-06';
let seq=0;const options={id:()=>String(++seq),at:new Date('2026-10-05T15:00:00Z')};
const single=(id,extra={})=>({id,text:'Việc riêng '+id,createdAt:'09:00',promoted:true,done:false,...extra});
const add=(items=[],draft=taskTemplateDraft(template,items))=>importTaskTemplate(items,template,draft,options);
const view=(items,extra={})=>taskPlanBoardView({items,filter:'active',today,limit:5,...extra});
const plan=(items,extra={})=>view(items,extra).sections.find(s=>s.kind==='plan')?.plan;
const allSelected=items=>({...taskTemplateDraft(template,items),rows:template.steps.map(s=>({...s,selected:true}))});

test('repeated imports have separate persisted run identities and retain customised step text',()=>{
 const first=add(),draft=allSelected(first.items);draft.name='Bài nộp khác';draft.rows[1].title='Viết phần kết quả của tôi';
 const second=add(first.items,draft),groups=view(second.items).sections;
 assert.equal(groups.length,2);assert.notEqual(groups[0].plan.id,groups[1].plan.id);
 assert.equal(groups[0].plan.meta.name,'Bài nộp khác');
 assert.equal(groups[0].plan.records[1].text,'Viết phần kết quả của tôi');
 assert.deepEqual(groups[1].plan.records,first.items);
 assert.ok(groups.every(g=>g.plan.done===0&&g.plan.total===4));
 assert.notStrictEqual(second.receipt.records[0].plan,second.items[0].plan);
});

test('progress counts only saved selected steps and completion is reversible without losing the plan',()=>{
 const draft=taskTemplateDraft(template,[]);draft.rows[1].selected=false;draft.rows[3].selected=false;
 const imported=add([],draft),changed=applyTaskAction(imported.items,{type:'complete',id:imported.items[0].id,at:200});
 const group=plan(changed.items);
 assert.equal(group.total,2);assert.equal(group.done,1);assert.equal(group.records.length,2);
 assert.deepEqual(group.records.map(task=>task.plan.step),[1,3]);
 assert.deepEqual(undoTaskAction(changed.items,changed.undo),imported.items);
 const done=applyTaskAction(changed.items,{type:'complete',id:imported.items[1].id,at:201}).items;
 assert.equal(view(done).sections.length,0);
 assert.equal(plan(done,{filter:'done'}).done,2);
 assert.equal(plan(done,{filter:'done'}).total,2);
});

test('date, query and focused views show matching steps with truthful whole-plan progress',()=>{
 let rows=add().items;const [a,b,c]=rows;
 rows=applyTaskAction(rows,{type:'schedule',id:a.id,dueOn:today}).items;
 rows=applyTaskAction(rows,{type:'schedule',id:b.id,dueOn:'2026-10-10'}).items;
 rows=applyTaskAction(rows,{type:'complete',id:c.id,at:200}).items;
 assert.deepEqual(plan(rows,{filter:'today'}).records.map(r=>r.id),[a.id]);
 assert.deepEqual(plan(rows,{filter:'later'}).records.map(r=>r.id),[b.id]);
 const focused=plan(rows,{focusId:b.id});
 assert.equal(focused.records.length,1);assert.equal(focused.done,1);assert.equal(focused.total,4);assert.equal(focused.filtered,true);
 assert.equal(plan(rows,{query:template.outcome}).records.length,3);
 assert.equal(view(rows,{query:'không có nội dung 88888'}).sections.length,0);
 assert.equal(plan(rows).records.length,4,'completed steps remain visible alongside the unfinished plan');
});

test('park, delete, restore and notes keep the original records and appropriate filtered actions',()=>{
 let rows=add().items;const original=JSON.stringify(rows),[a,b]=rows;
 rows=applyTaskAction(rows,{type:'park',id:a.id,at:200}).items;
 rows=applyTaskAction(rows,{type:'trash',id:b.id,at:201}).items;
 const active=plan(rows);assert.equal(active.total,3);assert.equal(active.parked,1);assert.equal(active.records.length,2);
 assert.deepEqual(plan(rows,{filter:'archive'}).records.map(r=>r.id),[a.id]);
 assert.deepEqual(plan(rows,{filter:'trash'}).records.map(r=>r.id),[b.id]);
 rows=applyTaskAction(rows,{type:'restore',id:b.id}).items;
 rows=applyTaskAction(rows,{type:'unpark',id:a.id}).items;
 assert.equal(JSON.stringify(rows),original);
 rows=applyTaskAction(rows,{type:'save',item:{...rows[0],promoted:false}}).items;
 const captureView=view(rows,{filter:'notes'});assert.equal(captureView.sections.length,1);assert.equal(captureView.sections[0].kind,'task');
 assert.equal(plan(rows).total,3);
});

test('pagination never cuts a plan into partial rows or hides unrelated single work',()=>{
 const mine=single('mine');let rows=[mine];
 for(let i=0;i<6;i++)rows=add(rows,allSelected(rows)).items;
 const first=view(rows,{limit:2});assert.equal(first.sections.length,2);assert.equal(first.more,5);
 assert.ok(first.sections.every(s=>s.kind==='plan'&&s.plan.records.length===4));
 const full=view(rows,{limit:1000});assert.equal(full.sections.length,7);assert.equal(full.more,0);
 assert.strictEqual(full.sections.at(-1).item,mine);
 const snapshot=JSON.stringify(rows);view(rows,{query:'bản',limit:2});assert.equal(JSON.stringify(rows),snapshot);
});

test('all v74 imports gain a rich read-only presentation without relabelling or rewriting old notes',()=>{
 for(const old of LEGACY_TASK_TEMPLATES){
  const rows=Array.from({length:4},(_,index)=>single('template-old-'+old.id+'-'+index,{text:'Nội dung đã sửa '+index,source:'Mẫu · Tên tôi đặt',notes:'Ghi chú riêng '+index+'\n\nBước '+(index+1)+'/4 · Tên tôi đặt\n\nĐích đến: '+old.outcome,done:index===0}));
  const snapshot=JSON.stringify(rows),group=plan(rows);
  assert.equal(group.meta.name,'Tên tôi đặt');assert.equal(group.meta.outcome,old.outcome);assert.equal(group.meta.category,old.category);
  assert.equal(group.total,4);assert.equal(group.done,1);assert.equal(group.records[0].text,'Nội dung đã sửa 0');
  assert.equal(taskPlanNote(rows[0]),'Ghi chú riêng 0');
  assert.equal(JSON.stringify(rows),snapshot);
  const edited={...rows[1],plan:{...taskPlanMeta(rows[1])},notes:'Ghi chú mới của tôi'};
  const next=applyTaskAction(rows,{type:'save',item:edited}).items;
  assert.equal(plan(next).records.length,4);assert.equal(plan(next).id,group.id);
  assert.equal(taskPlanNote(next[1]),'Ghi chú mới của tôi');
  const ordinary={...rows[0],id:'capture-plain'};assert.equal(taskPlanMeta(ordinary),null);assert.equal(taskPlanNote(ordinary),ordinary.notes);
  assert.equal(taskPlanMeta({...rows[0],source:'Nguồn khác'}),null);
 }
});

test('plan metadata survives edits, account reload and backups while invalid metadata is refused',()=>{
 const result=add(),first=result.items[0];
 let rows=applyTaskAction(result.items,{type:'save',item:{...first,text:'Nội dung chỉnh riêng',notes:'Ghi chú mới'}}).items;
 rows=applyTaskAction(rows,{type:'schedule',id:first.id,dueOn:'2026-10-10'}).items;
 assert.deepEqual(rows[0].plan,first.plan);
 const key='ttl-os-quick-captures',records=normalizeRecords({[key]:JSON.stringify(rows)});
 assert.deepEqual(JSON.parse(records[key]),rows);
 const backup=parseBackup(JSON.stringify({app:'Tôi Tự Lập',formatVersion:1,data:records}));
 assert.deepEqual(backup.warnings,[]);assert.deepEqual(JSON.parse(backup.candidates[0].value),rows);
 for(const patch of [{step:0},{total:0},{step:5,total:4},{step:1.5},{category:'unknown'},{id:''},{name:'x'.repeat(81)},{outcome:'x'.repeat(241)}]){
  const invalid={...first.plan,...patch};assert.equal(validTaskPlan(invalid),false);assert.equal(validTaskRecord({...first,plan:invalid}),false);
  assert.throws(()=>applyTaskAction(result.items,{type:'save',item:{...first,plan:invalid}}),/kiểm tra/);
 }
 assert.throws(()=>undoTaskTemplateImport(rows,result.receipt),/chưa hoàn tác/);
});

test('opening a plan by run identity excludes identical names and keeps all retained states',()=>{
 const first=add(),second=add(first.items,allSelected(first.items)),id=first.receipt.records[0].plan.id;
 let rows=second.items;
 rows=applyTaskAction(rows,{type:'complete',id:first.items[0].id,at:200}).items;
 rows=applyTaskAction(rows,{type:'park',id:first.items[1].id,at:201}).items;
 rows=applyTaskAction(rows,{type:'schedule',id:first.items[2].id,dueOn:'2026-10-10'}).items;
 const snapshot=JSON.stringify(rows),focused=view(rows,{focusPlanId:id,limit:1});
 assert.equal(focused.focusedPlan,true);assert.equal(focused.focused,false);assert.equal(focused.more,0);assert.equal(focused.total,1);
 assert.equal(focused.sections.length,1);assert.equal(focused.sections[0].plan.id,id);
 assert.deepEqual(focused.sections[0].plan.records.map(item=>item.id),first.items.map(item=>item.id));
 assert.equal(focused.sections[0].plan.done,1);assert.equal(focused.sections[0].plan.parked,1);assert.equal(focused.sections[0].plan.filtered,false);
 assert.equal(JSON.stringify(rows),snapshot);
 assert.equal(view(rows).sections.length,2,'returning to the ordinary list restores both runs');
});

test('a focused plan stays available after its last completion, and reopen restores real progress',()=>{
 const added=add(),id=added.receipt.records[0].plan.id;
 let rows=added.items;
 for(const item of added.items)rows=applyTaskAction(rows,{type:'complete',id:item.id,at:200}).items;
 assert.equal(view(rows).sections.length,0);
 const completed=plan(rows,{focusPlanId:id});assert.equal(completed.records.length,4);assert.equal(completed.done,4);
 rows=applyTaskAction(rows,{type:'reopen',id:rows[2].id}).items;
 const reopened=plan(rows,{focusPlanId:id});assert.equal(reopened.records.length,4);assert.equal(reopened.done,3);
 assert.deepEqual(reopened.records.map(task=>task.plan.step),[1,2,3,4]);
});

test('a missing or removed focus never falls back to another plan or mutates a capture',()=>{
 const added=add([single('unrelated')]),id=added.receipt.records[0].plan.id;
 let rows=added.items;
 for(const item of added.receipt.records)rows=applyTaskAction(rows,{type:'trash',id:item.id,at:200}).items;
 for(const focusPlanId of [id,'plan-missing']){
  const focused=view(rows,{focusPlanId});assert.equal(focused.focusedPlan,true);assert.deepEqual(focused.sections,[]);assert.equal(focused.more,0);
 }
 const restored=applyTaskAction(rows,{type:'restore',id:added.items[2].id}).items;
 assert.deepEqual(plan(restored,{focusPlanId:id}).records.map(item=>item.id),[added.items[2].id]);
 const capture=applyTaskAction(restored,{type:'save',item:{...restored[2],promoted:false}}).items;
 assert.deepEqual(view(capture,{focusPlanId:id}).sections,[]);
 const notes=view(capture,{filter:'notes',focusPlanId:id});assert.equal(notes.focusedPlan,false);assert.equal(notes.sections[0].item.id,added.items[2].id);
 assert.equal(view(rows).sections[0].item.id,'unrelated');
});

test('selected steps retain their template positions through day filters, deletes and plan focus',()=>{
 const draft=taskTemplateDraft(template,[]);draft.rows[0].selected=false;draft.rows[2].selected=false;
 const added=add([],draft),id=added.receipt.records[0].plan.id;
 let rows=applyTaskAction(added.items,{type:'schedule',id:added.items[1].id,dueOn:today}).items;
 assert.deepEqual(plan(rows,{filter:'today'}).records.map(item=>taskPlanMeta(item).step),[4]);
 assert.deepEqual(plan(rows,{focusPlanId:id}).records.map(item=>taskPlanMeta(item).step),[2,4]);
 rows=applyTaskAction(rows,{type:'trash',id:added.items[0].id,at:200}).items;
 const remaining=plan(rows,{focusPlanId:id});assert.equal(remaining.total,1);assert.equal(taskPlanMeta(remaining.records[0]).step,4);
});

test('a legacy plan opens an existing tool without changing its purpose to the revised catalogue',()=>{
 const old=LEGACY_TASK_TEMPLATES.find(item=>item.id==='people-family');
 const row=single('template-old-contact',{source:'Mẫu · Hỏi thăm',notes:'Lời tôi muốn gửi\n\nBước 1/4 · Hỏi thăm\n\nĐích đến: '+old.outcome});
 const legacy=plan([row]);assert.equal(legacy.template.tool,'message');assert.equal(taskPlanToolLabel(legacy),'Mở Soạn lời');
 assert.equal(legacy.meta.outcome,old.outcome);assert.equal(taskPlanNote(row),'Lời tôi muốn gửi');
 const current=TASK_TEMPLATES.find(item=>item.id==='people-family');
 const fresh=importTaskTemplate([],current,taskTemplateDraft(current,[]),options);
 assert.equal(taskPlanToolLabel(plan(fresh.items)),'Soạn lời rủ gặp');
 assert.equal(taskPlanToolLabel(plan(add().items)),'');
});
