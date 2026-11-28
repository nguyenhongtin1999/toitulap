import test from 'node:test';
import assert from 'node:assert/strict';
import {CHECKLIST_TEMPLATES} from '../content/checklist-catalog.mjs';
import {WORK_PLAN_TEMPLATES} from '../content/work-plans.ts';
import {CHECKLIST_PLAN_LINKS,checklistPurpose,checklistPlanTarget,checklistDisplay,retainedChecklist,planCheckpoint,checklistCompletionLabel} from '../lib/checklist-purpose.mjs';
import {emptyChecklists,toggleChecklistItem,currentChecklistRun,validChecklistRecord} from '../lib/checklists.mjs';
import {taskTemplateDraft,importTaskTemplate} from '../lib/task-template-import.ts';
import {taskPlanBoardView} from '../lib/task-plan-view.ts';
import {normalizeRecords} from '../lib/account-data.mjs';
import {checklistActionSpec} from '../lib/checklist-outcomes.mjs';
const at=Date.parse('2026-10-06T05:00:00Z');
const freeze=value=>{if(value&&typeof value==='object'){Object.freeze(value);Object.values(value).forEach(freeze);}return value;};

test('action chains route to distinct plans, while survey and dated preparation keep their roles',()=>{
 for(const [id,target] of Object.entries(CHECKLIST_PLAN_LINKS)){
  const template=CHECKLIST_TEMPLATES.find(row=>row.id===id);
  assert.ok(template,id);assert.equal(checklistPurpose(template),'plan');assert.equal(checklistPlanTarget(id),target);assert.ok(WORK_PLAN_TEMPLATES.some(row=>row.id===target),target);
 }
 for(const template of CHECKLIST_TEMPLATES){if(template.kind==='survey')assert.equal(checklistPurpose(template),'survey');if(['event','reminder'].includes(template.kind))assert.equal(checklistPurpose(template),'schedule');}
 assert.equal(checklistPlanTarget('constructor'),null);
 assert.equal(checklistPurpose({id:'custom-own',kind:'checklist'}),'check');
 assert.equal(checklistCompletionLabel({kind:'survey'}),'Đã trả lời');
 assert.equal(checklistCompletionLabel({kind:'event'}),'Đã kiểm tra phần chuẩn bị');
 assert.equal(checklistCompletionLabel({kind:'checklist'}),'Đã kiểm tra');
});
test('fresh checks clarify their purpose but old saved wording and item IDs survive',()=>{
 const original=CHECKLIST_TEMPLATES.find(row=>row.id==='close-day'),display=checklistDisplay(freeze(structuredClone(original)));
 assert.notEqual(display.title,original.title);assert.deepEqual(display.items.map(item=>item.id),original.items.map(item=>item.id));
 const old=toggleChecklistItem(emptyChecklists(),original,original.items[0].id,at,'old-run'),before=JSON.stringify(old);
 freeze(old);assert.equal(currentChecklistRun(old,display,at).title,original.title);assert.equal(JSON.stringify(old),before);
 const continued=toggleChecklistItem(old,display,original.items[1].id,at+1,'ignored');
 assert.equal(continued.runs.length,1);assert.equal(continued.runs[0].title,original.title);assert.deepEqual(continued.runs[0].items.map(item=>item.label),original.items.map(item=>item.label));assert.ok(validChecklistRecord(continued));
 const fresh=toggleChecklistItem(emptyChecklists(),display,display.items[0].id,at,'fresh-run');assert.equal(fresh.runs[0].title,display.title);
});
test('restoring the original catalog preserves runs saved with later wording and their progress',()=>{
 const changed=CHECKLIST_TEMPLATES.filter(template=>checklistDisplay(template).title!==template.title);
 assert.ok(changed.length>0);
 for(const original of changed){
  const later=checklistDisplay(original);
  const state=toggleChecklistItem(emptyChecklists(),later,later.items[0].id,at,'later-'+original.id);
  const before=JSON.stringify(state),savedRun=state.runs[0];
  freeze(state);
  const opened=currentChecklistRun(state,original,at);
  assert.equal(opened.title,later.title);
  assert.deepEqual(opened.items,savedRun.items);
  const continued=toggleChecklistItem(state,original,original.items[1].id,at+1,'unused');
  assert.equal(continued.runs.length,1);
  assert.equal(continued.runs[0].title,later.title);
  assert.deepEqual(continued.runs[0].items.map(item=>item.label),savedRun.items.map(item=>item.label));
  assert.equal(continued.runs[0].items[0].done,!checklistActionSpec(original.items[0].id)?.required);
  assert.equal(continued.runs[0].items[1].done,!checklistActionSpec(original.items[1].id)?.required);
  assert.equal(JSON.stringify(state),before);
  assert.ok(validChecklistRecord(continued));
  assert.deepEqual(JSON.parse(normalizeRecords({'ttl-os-checklists-v1':JSON.stringify(continued)})['ttl-os-checklists-v1']),continued);
 }
});
test('every retained legacy list remains recognisable without moving or rewriting any run',()=>{
 for(const id of Object.keys(CHECKLIST_PLAN_LINKS)){
  const template=CHECKLIST_TEMPLATES.find(row=>row.id===id),state=toggleChecklistItem(emptyChecklists(),template,template.items[0].id,at,'old-'+id),before=JSON.stringify(state);
  assert.equal(retainedChecklist(freeze(state),id),true);assert.equal(JSON.stringify(state),before);assert.ok(normalizeRecords({'ttl-os-checklists-v1':JSON.stringify(state)}));
  assert.equal(retainedChecklist({...emptyChecklists(),saved:[id]},id),true);assert.equal(retainedChecklist(emptyChecklists(),id),false);
 }
});
test('checkpoint links reference ready checks, and new plan imports stay in the existing account format',()=>{
 for(const template of WORK_PLAN_TEMPLATES){for(let step=1;step<=template.steps.length;step++){const checkpoint=planCheckpoint(template.id,step);if(checkpoint){const check=CHECKLIST_TEMPLATES.find(row=>row.id===checkpoint.id);assert.ok(check);assert.equal(checklistPurpose(check),'check');}}}
 assert.equal(planCheckpoint('constructor',1),null);assert.equal(planCheckpoint('home-rental',1),null);
 for(const template of WORK_PLAN_TEMPLATES.slice(30)){
  let id=0;const result=importTaskTemplate([],template,taskTemplateDraft(template,[]),{id:()=>String(++id),at:new Date(at)});
  assert.ok(normalizeRecords({'ttl-os-quick-captures':JSON.stringify(result.items)}));
  const view=taskPlanBoardView({items:result.items,filter:'pending',today:'2026-10-06'});assert.equal(view.sections[0].plan.template.id,template.id);assert.equal(view.sections[0].plan.total,template.steps.length);
 }
});
