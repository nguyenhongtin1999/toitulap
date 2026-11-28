import test from 'node:test';
import assert from 'node:assert/strict';
import {CHECKLIST_TEMPLATES} from '../content/checklist-catalog.mjs';
import {answerChecklistItem,emptyChecklists,setChecklistItemState} from '../lib/checklists.mjs';
import {checklistAiPlan,checklistAnalysisInput,checklistAnalysisSnapshot,checklistAnalysisSpec,checklistSimulatedAnalysis,parseChecklistAnalysis,validateChecklistAnalysisSnapshot} from '../lib/checklist-analysis.mjs';
const at=Date.parse('2026-10-09T05:00:00Z');
function reviewed(id){const template=CHECKLIST_TEMPLATES.find(row=>row.id===id);let state=emptyChecklists();for(const item of template.items)state=template.kind==='survey'?answerChecklistItem(state,template,item.id,'no',at,'run-test'):setChecklistItemState(state,template,item.id,'needs_action',at,'run-test');return state.runs[0];}
test('AI is limited to selected reflective checklists, not routine tasks or custom lists',()=>{
 assert.equal(CHECKLIST_TEMPLATES.filter(t=>checklistAnalysisSpec(t.id)).length,8);
 for(const id of ['leave-home','quick-meal','documents-check','account-check','care-day','custom-example'])assert.equal(checklistAnalysisSpec(id),null);
 assert.equal(checklistAnalysisSnapshot('life-pulse',null),null);
 const run=reviewed('life-pulse');run.items[0]={...run.items[0],done:false,answer:undefined};assert.equal(checklistAnalysisSnapshot('life-pulse',run),null);
});
test('a minimal snapshot keeps uncertainty and never includes unrelated records',()=>{
 const run=reviewed('weekly-review');run.items[0].note='Chỉ ưu tiên một việc';run.items[1].outcome={summary:'Đã lưu ba việc chưa xong',targets:[{id:'private-record'}]};run.feedback={followUp:'private-feedback'};
 const snapshot=checklistAnalysisSnapshot('weekly-review',run),input=checklistAnalysisInput(snapshot);
 assert.equal(snapshot.items[0].state,'needs_action');assert.equal(snapshot.items[0].note,'Chỉ ưu tiên một việc');assert.equal(snapshot.items[1].result,'Đã lưu ba việc chưa xong');
 assert.ok(!JSON.stringify(snapshot).includes('private-record'));assert.ok(!JSON.stringify(snapshot).includes('private-feedback'));assert.equal(input.items[0].label,CHECKLIST_TEMPLATES.find(t=>t.id==='weekly-review').items[0].label);
 const original=JSON.stringify(run);checklistAnalysisSnapshot('weekly-review',run);assert.equal(JSON.stringify(run),original);
 assert.notEqual(JSON.stringify(snapshot),JSON.stringify(checklistAnalysisSnapshot('weekly-review',{...run,updatedAt:at+1})));
});
test('missing, duplicated, unreviewed or entirely skipped answers cannot be analyzed',()=>{
 const snapshot=checklistAnalysisSnapshot('life-pulse',reviewed('life-pulse'));
 for(const invalid of [{...snapshot,templateId:'leave-home'},{...snapshot,items:snapshot.items.slice(1)},{...snapshot,items:snapshot.items.map(()=>snapshot.items[0])},{...snapshot,items:snapshot.items.map(item=>({...item,state:'unchecked'}))},{...snapshot,items:snapshot.items.map(item=>({...item,answer:'skip',state:'not_applicable'}))},{...snapshot,items:snapshot.items.map(item=>({...item,answer:'yes',state:'needs_action'}))},{...snapshot,items:snapshot.items.map(item=>({...item,note:'x'.repeat(501)}))},{...snapshot,owner:'somebody-else'}])assert.throws(()=>validateChecklistAnalysisSnapshot(invalid));
});
test('subscription plans require active server grants; avatar and Admin fields inside a grant cannot elevate access',()=>{
 const grants=JSON.stringify({a:{plan:'plus',status:'active',expiresAt:at+100},b:{plan:'pro',status:'active',expiresAt:at+100},c:{plan:'pro',status:'cancelled',expiresAt:at+100},d:{plan:'plus',status:'active',expiresAt:at},e:{role:'admin',avatarFrame:'pro',expiresAt:at+100},f:{plan:'pro',status:'active',expiresAt:String(at+100)}});
 assert.equal(checklistAiPlan(grants,'a',at),'plus');assert.equal(checklistAiPlan(grants,'b',at),'pro');for(const id of ['c','d','e','f','unknown','__proto__'])assert.equal(checklistAiPlan(grants,id,at),'free');assert.equal(checklistAiPlan('invalid','a',at),'free');
});
test('AI output must be bounded and cite items from the exact selected review',()=>{
 const snapshot=checklistAnalysisSnapshot('life-pulse',reviewed('life-pulse')),point={text:'Chọn một khoảng nghỉ nhỏ.',itemIds:[snapshot.items[0].id]},reply={summary:'Bạn chọn Chưa ở các câu đã trả lời.',observations:[point],nextSteps:[point]};
 assert.deepEqual(parseChecklistAnalysis(reply,snapshot),reply);
 for(const invalid of [{...reply,actions:[{app:'tasks'}]},{...reply,summary:''},{...reply,observations:[]},{...reply,nextSteps:Array(4).fill(point)},{...reply,observations:[{...point,itemIds:['day-start-1']}]},{...reply,observations:[{...point,itemIds:[point.itemIds[0],point.itemIds[0]]}]}])assert.throws(()=>parseChecklistAnalysis(invalid,snapshot));
});
test('simulation returns a bounded contextual reflection for every supported review, with actual sources and repeatable alternatives',()=>{
 for(const template of CHECKLIST_TEMPLATES.filter(t=>checklistAnalysisSpec(t.id))){
  const snapshot=checklistAnalysisSnapshot(template.id,reviewed(template.id));snapshot.items[0].note='Ghi chú của lượt này '+ 'x'.repeat(400);if(template.kind!=='survey')snapshot.items[1].result='Kết quả đã lưu '+ 'y'.repeat(400);
  const original=JSON.stringify(snapshot),first=checklistSimulatedAnalysis(snapshot,0),second=checklistSimulatedAnalysis(snapshot,1);
  assert.deepEqual(checklistSimulatedAnalysis(snapshot,0),first);assert.deepEqual(parseChecklistAnalysis(first,snapshot),first);assert.notEqual(first.summary,second.summary);assert.ok(first.summary.length<=420);assert.ok(!first.summary.includes('\n'));assert.ok(!JSON.stringify(first).includes('Ghi chú của lượt này'));assert.ok(!JSON.stringify(first).includes('y'.repeat(100)));assert.equal(first.observations.length,1);assert.ok(first.observations[0].itemIds.every(id=>snapshot.items.some(item=>item.id===id&&item.state==='needs_action')));assert.deepEqual(first.nextSteps,[]);assert.equal(JSON.stringify(snapshot),original);
  const checked={...snapshot,items:snapshot.items.map(item=>({...item,state:'checked',answer:template.kind==='survey'?'yes':''}))},conclusions=[0,1,2].map(variant=>checklistSimulatedAnalysis(checked,variant));assert.equal(new Set(conclusions.map(reply=>reply.summary)).size,3);for(const conclusion of conclusions){assert.ok(conclusion.summary.length<=420);assert.deepEqual(parseChecklistAnalysis(conclusion,checked),conclusion);assert.doesNotMatch(conclusion.summary,/đã hoàn (thành|tất)/);}
 }
});
test('simulation prioritizes work still needed, then waiting, and gives a conclusion without completing real work',()=>{
 const snapshot=checklistAnalysisSnapshot('weekly-review',reviewed('weekly-review'));snapshot.items=snapshot.items.map((item,index)=>({...item,state:index===0?'waiting':'checked',result:index===1?'Một việc đã lưu':''}));
 const original=JSON.stringify(snapshot),result=checklistSimulatedAnalysis(snapshot);assert.match(result.summary,/đang chờ/);assert.ok(result.summary.length<=420);assert.deepEqual(result.observations[0].itemIds,[snapshot.items[0].id]);assert.ok(!JSON.stringify(result).includes('Một việc đã lưu'));assert.equal(JSON.stringify(snapshot),original);
 const needs={...snapshot,items:snapshot.items.map((item,index)=>index===2?{...item,state:'needs_action'}:item)},suggestion=checklistSimulatedAnalysis(needs);assert.deepEqual(suggestion.observations[0].itemIds,[snapshot.items[2].id]);assert.match(suggestion.summary,/hạn hoặc lịch hẹn/);
 const checked={...snapshot,items:snapshot.items.map(item=>({...item,state:'checked'}))},conclusion=checklistSimulatedAnalysis(checked);assert.match(conclusion.summary,/đã kiểm tra/);assert.doesNotMatch(conclusion.summary,/đã hoàn (thành|tất)/);assert.ok(conclusion.summary.length<=420);
 const survey=checklistAnalysisSnapshot('life-pulse',reviewed('life-pulse'));survey.items=survey.items.map((item,index)=>({...item,state:index===0?'not_applicable':'checked',answer:index===0?'skip':'yes'}));const surveyConclusion=checklistSimulatedAnalysis(survey);assert.match(surveyConclusion.summary,/Theo những mục áp dụng/);assert.equal(surveyConclusion.observations[0].itemIds[0],survey.items[1].id);assert.ok(!surveyConclusion.observations[0].itemIds.includes(survey.items[0].id));
});
test('related answers produce a joint priority only while both answers support it',()=>{
 const snapshot=checklistAnalysisSnapshot('life-pulse',reviewed('life-pulse')),combined=checklistSimulatedAnalysis(snapshot);assert.deepEqual(combined.observations[0].itemIds,[snapshot.items[0].id,snapshot.items[3].id]);assert.match(combined.summary,/Khoảng nghỉ.*khối lượng việc/);assert.match(combined.summary,/Dời hoặc giảm/);
 const changed={...snapshot,items:snapshot.items.map((item,index)=>index===3?{...item,state:'checked',answer:'yes'}:item)},individual=checklistSimulatedAnalysis(changed);assert.deepEqual(individual.observations[0].itemIds,[snapshot.items[0].id]);assert.doesNotMatch(individual.summary,/khối lượng việc chưa vừa sức/);
 const skipped={...snapshot,items:snapshot.items.map((item,index)=>index===0?{...item,state:'not_applicable',answer:'skip'}:item)},applicable=checklistSimulatedAnalysis(skipped);assert.ok(!applicable.observations[0].itemIds.includes(snapshot.items[0].id));assert.doesNotMatch(applicable.summary,/Khoảng nghỉ chưa đủ/);
});
test('saved results become the starting point, without treating them as missing or repeating long records',()=>{
 const snapshot=checklistAnalysisSnapshot('weekly-review',reviewed('weekly-review'));snapshot.items[0].result='Hoàn thiện hồ sơ '+ 'x'.repeat(400);snapshot.items[0].note='Riêng tư '+ 'y'.repeat(400);const original=JSON.stringify(snapshot),reply=checklistSimulatedAnalysis(snapshot);
 assert.deepEqual(reply.observations[0].itemIds,[snapshot.items[0].id]);assert.match(reply.summary,/đã ghi kết quả “Hoàn thiện hồ sơ/);assert.match(reply.summary,/bước nhỏ nhất/);assert.doesNotMatch(reply.summary,/chưa được xem lại|đã hoàn tất/);assert.ok(!reply.summary.includes('x'.repeat(100)));assert.ok(!reply.summary.includes('Riêng tư'));assert.ok(reply.summary.length<=420);assert.equal(JSON.stringify(snapshot),original);
});
