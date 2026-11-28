import test from 'node:test';
import assert from 'node:assert/strict';
import {CHECKLIST_TEMPLATES} from '../content/checklist-catalog.mjs';
import {CHECKLIST_KEY,answerChecklistItem,checklistProgress,checklistRunIsComplete,checklistRunIsReviewed,currentChecklistRun,emptyChecklists,restartChecklist,setChecklistItemState,startChecklistContextRun,validChecklistRecord} from '../lib/checklists.mjs';
import {checklistRecommendations,checklistSurveyNextSteps} from '../lib/checklist-profile.mjs';
import {checklistBenefitSummary,checklistFeedbackFromDraft,setChecklistFeedback,validChecklistFeedback} from '../lib/checklist-benefits.mjs';
import {checklistBackup,checklistHistoryDate,checklistHistoryMonth,checklistHistoryRows,checklistHistoryStatus} from '../lib/checklist-history.mjs';
import {makeChecklistSituation} from '../lib/checklist-situations.ts';
import {normalizeRecords} from '../lib/account-data.mjs';
import {parseBackup,selectBackup,backupSummary} from '../lib/backup-records.mjs';

const at=Date.parse('2026-10-08T08:00:00Z'),template=id=>CHECKLIST_TEMPLATES.find(t=>t.id===id);
const mark=(state,t,index,value='checked',time=at,runId='run-'+t.id)=>setChecklistItemState(state,t,t.items[index].id,value,time,runId);
const freeze=value=>{if(value&&typeof value==='object'){Object.freeze(value);Object.values(value).forEach(freeze);}return value;};

test('each known survey question suggests a relevant step only for an explicit no answer',()=>{
 for(const survey of CHECKLIST_TEMPLATES.filter(t=>t.kind==='survey'))for(const [index,item] of survey.items.entries()){
  const state=answerChecklistItem(emptyChecklists(),survey,item.id,'no',at,'survey-'+survey.id),run=state.runs[0],before=JSON.stringify(state);freeze(state);
  const steps=checklistSurveyNextSteps(run);assert.equal(steps.length,1);assert.equal(steps[0].questionId,item.id);assert.equal(steps[0].question,item.label);assert.ok(steps[0].action);
  const destination=template(steps[0].templateId);assert.ok(destination&&destination.kind!=='survey');assert.ok(steps[0].focusIds.every(id=>destination.items.some(item=>item.id===id)));
  for(const answer of ['yes','skip'])assert.deepEqual(checklistSurveyNextSteps({...run,items:run.items.map(i=>i.id===item.id?{...i,answer}:i)}),[]);
  assert.deepEqual(checklistSurveyNextSteps({...run,items:run.items.map(i=>i.id===item.id?{...i,done:false}:i)}),[]);
  assert.deepEqual(checklistSurveyNextSteps({...run,items:run.items.map(i=>i.id===item.id?{...i,label:'Câu đã tự đổi'}:i)}),[]);
  assert.equal(JSON.stringify(state),before);
 }
 assert.deepEqual(checklistSurveyNextSteps({kind:'survey',templateId:'custom-survey',items:[{id:'life-pulse-1',label:template('life-pulse').items[0].label,done:true,answer:'no'}]}),[]);
});

test('recommendations use the individual current answer and stop immediately when history is off',()=>{
 const survey=template('workspace-ready'),state=answerChecklistItem(emptyChecklists(),survey,survey.items[2].id,'no',at,'single-answer');
 const picks=checklistRecommendations(state,CHECKLIST_TEMPLATES,at,true,2),pick=picks.find(p=>p.id==='work-start');assert.equal(picks[0].id,'workspace-ready');assert.match(pick.reason,/thông báo/);assert.deepEqual(pick.focusIds,['work-start-4']);
 for(const time of [at,at+86400000])assert.ok(checklistRecommendations(state,CHECKLIST_TEMPLATES,time,false,6).every(p=>!p.focusIds&&!p.reason.includes('Bạn chọn')));
 assert.ok(checklistRecommendations(state,CHECKLIST_TEMPLATES,at+86400000,true,6).every(p=>!p.reason.includes('Bạn chọn')));
 const archived=restartChecklist(state,survey,at+1);assert.ok(checklistRecommendations(archived,CHECKLIST_TEMPLATES,at+2,true,6).every(p=>!p.reason.includes('Bạn chọn')));
});

test('multiple answers combine useful focus items without auto-selecting answers or creating a run',()=>{
 const t=template('workspace-ready');let state=answerChecklistItem(emptyChecklists(),t,t.items[0].id,'no',at,'many-answers');
 state=answerChecklistItem(state,t,t.items[2].id,'no',at+1,'unused');
 const before=JSON.stringify(state),picks=checklistRecommendations(freeze(state),CHECKLIST_TEMPLATES,at+2,true,2);
 assert.equal(picks.filter(p=>p.id==='work-start').length,1);assert.deepEqual(picks.find(p=>p.id==='work-start').focusIds,['work-start-3','work-start-4']);assert.equal(JSON.stringify(state),before);
 let other=answerChecklistItem(emptyChecklists(),t,t.items[1].id,'no',at,'no-initial-focus');other=answerChecklistItem(other,t,t.items[2].id,'no',at+1,'unused');assert.deepEqual(checklistRecommendations(other,CHECKLIST_TEMPLATES,at+2,true,3).find(p=>p.id==='work-start').focusIds,['work-start-4']);
});

test('review marks, completion and restarts never manufacture benefit measurements',()=>{
 const t=template('leave-home');let state=emptyChecklists();for(let i=0;i<t.items.length;i++)state=mark(state,t,i,i===0?'needs_action':'checked');state=mark(state,t,0);state=restartChecklist(state,t,at+1);state=mark(state,t,0,'waiting',at+2,'another-run');
 const before=JSON.stringify(state),summary=checklistBenefitSummary(freeze(state));assert.equal(summary.reports,0);
 for(const key of ['overlooked','resolved','reprepared','time','money'])assert.deepEqual(summary[key],{value:null,reports:0});assert.equal(JSON.stringify(state),before);
});

test('voluntary feedback has a separate date and never changes review marks, completion or saved wording',()=>{
 const t=template('work-start');let state=emptyChecklists();for(let i=0;i<t.items.length;i++)state=mark(state,t,i);
 const snapshot=structuredClone(state.runs[0]),feedback={usefulness:'useful',overlookedIds:[t.items[2].id],resolvedIds:[t.items[2].id],reprepared:0,timeSavedMinutes:15,moneySavedVnd:20000,note:'Mang đúng hồ sơ lần sau.'};
 const next=setChecklistFeedback(freeze(state),snapshot.id,feedback,at+86400000),{feedback:report,...saved}=next.runs[0];
 assert.deepEqual(saved,snapshot);assert.equal(report.updatedAt,at+86400000);assert.equal(validChecklistRecord(next),true);assert.equal(checklistHistoryDate(next.runs[0]),checklistHistoryDate(snapshot));
 const summary=checklistBenefitSummary(next);assert.equal(summary.reports,1);assert.deepEqual(summary.time,{value:15,reports:1});assert.deepEqual(summary.money,{value:20000,reports:1});assert.deepEqual(summary.reprepared,{value:0,reports:1});assert.equal(summary.overlooked.value,1);assert.equal(summary.resolved.value,1);
 const cleared=setChecklistFeedback(next,snapshot.id,null,at+86400001);assert.deepEqual(cleared.runs[0],snapshot);assert.equal(checklistBenefitSummary(cleared).time.value,null);
});

test('blank feedback numbers remain unknown, explicit zero survives, invalid estimates are rejected',()=>{
 const blank={usefulness:'useful',overlookedIds:[],resolvedIds:[],reprepared:'',timeSavedMinutes:'',moneySavedVnd:'',note:''};
 const feedback=checklistFeedbackFromDraft(blank,at);assert.equal(feedback.timeSavedMinutes,undefined);assert.equal(feedback.moneySavedVnd,undefined);assert.equal(feedback.reprepared,undefined);assert.equal(feedback.overlookedIds,undefined);
 assert.equal(checklistFeedbackFromDraft({...blank,timeSavedMinutes:'0',reprepared:'0'},at).timeSavedMinutes,0);
 for(const raw of ['-1','1.5','NaN','Infinity','10 phút','1e2','10081'])assert.throws(()=>checklistFeedbackFromDraft({...blank,timeSavedMinutes:raw},at));
 assert.throws(()=>checklistFeedbackFromDraft({...blank,moneySavedVnd:'1000000001'},at));
 const t=template('day-start'),state=mark(emptyChecklists(),t,0),next=setChecklistFeedback(state,state.runs[0].id,feedback,at+1);assert.equal(checklistBenefitSummary(next).time.value,null);assert.equal(checklistBenefitSummary(next).usefulness.useful,1);
});

test('malformed, foreign and inflated reports cannot enter account records',()=>{
 const t=template('leave-home'),state=mark(emptyChecklists(),t,0),run=state.runs[0],valid={version:1,updatedAt:at,usefulness:'useful'};
 const invalid=[{...valid,usefulness:['useful']},{...valid,usefulness:'constructor'},{...valid,overlookedIds:['foreign-item']},{...valid,resolvedIds:[t.items[0].id,t.items[0].id]},{...valid,timeSavedMinutes:-1},{...valid,reprepared:1.5},{...valid,moneySavedVnd:1000000001},{...valid,note:'x'.repeat(301)},{...valid,note:'   '},{...valid,estimatedSavings:200},{version:1,updatedAt:at}];
 for(const feedback of invalid){assert.equal(validChecklistFeedback(feedback,run),false);const bad={...state,runs:[{...run,feedback}]};assert.equal(validChecklistRecord(bad),false);assert.equal(normalizeRecords({[CHECKLIST_KEY]:JSON.stringify(bad)})[CHECKLIST_KEY],undefined);assert.equal(setChecklistFeedback(state,run.id,feedback,at),state);}
 assert.equal(setChecklistFeedback(state,'missing-run',valid,at),state);
 const survey=template('home-ready'),answers=answerChecklistItem(emptyChecklists(),survey,survey.items[0].id,'no',at,'survey-feedback');assert.equal(validChecklistFeedback({...valid,overlookedIds:[survey.items[0].id]},answers.runs[0]),false);
});

test('aggregate totals count only supplied data and distinguish missing measurements from zero',()=>{
 const t=template('work-start');let state=mark(emptyChecklists(),t,0,'checked',at,'feedback-first');
 state=setChecklistFeedback(state,'feedback-first',{usefulness:'partly',timeSavedMinutes:0,reprepared:2},at+1);state=restartChecklist(state,t,at+2);state=mark(state,t,0,'checked',at+3,'feedback-second');
 state=setChecklistFeedback(state,'feedback-second',{usefulness:'useful',moneySavedVnd:5000,overlookedIds:[t.items[0].id],resolvedIds:[t.items[0].id]},at+4);
 const totals=checklistBenefitSummary(state);assert.equal(totals.reports,2);assert.deepEqual(totals.time,{value:0,reports:1});assert.deepEqual(totals.money,{value:5000,reports:1});assert.deepEqual(totals.reprepared,{value:2,reports:1});assert.deepEqual(totals.usefulness,{useful:1,partly:1,not_useful:0});
});

test('new feedback, bound contexts, every old mark and removed custom templates round-trip in a complete backup',()=>{
 const t=template('view-room'),context=makeChecklistSituation(t.id,null,'Phòng A',{rent:'Chưa hỏi',questions:'Hỏi phí điện'},[],'room-private');
 let state=startChecklistContextRun(emptyChecklists(),t,context,at,'bound-feedback');state=setChecklistFeedback(state,'bound-feedback',{usefulness:'partly',overlookedIds:[t.items[0].id],note:'Hỏi lại chủ phòng.'},at+1);
 const old=mark(emptyChecklists(),template('work-start'),0,'checked',at-86400000,'legacy-run');delete old.runs[0].items[0].state;old.runs[0].items[1].label='Tài liệu tôi đã ghi ở v120';state.runs.push(old.runs[0]);
 state.saved=['work-start'];state.custom=[{...template('work-start'),id:'custom-history',title:'Mẫu riêng cũ'}];state.runs.push({...old.runs[0],id:'removed-custom-run',templateId:'custom-removed',title:'Mẫu đã bỏ, lượt vẫn giữ'});
 const before=JSON.stringify(state),backup=checklistBackup(freeze(state),at+2),parsed=parseBackup(backup.text);assert.equal(parsed.warnings.length,0);assert.equal(parsed.candidates.length,1);assert.match(backup.name,/2026-10-08\.json$/);
 const restored=selectBackup(parsed.candidates,{[CHECKLIST_KEY]:parsed.candidates[0].id},{'ttl-os-day-mode':'Mềm'});assert.deepEqual(JSON.parse(restored.records[CHECKLIST_KEY]),state);assert.equal(restored.records['ttl-os-day-mode'],'Mềm');assert.equal(JSON.stringify(state),before);
 assert.deepEqual(JSON.parse(normalizeRecords({[CHECKLIST_KEY]:JSON.stringify(state)})[CHECKLIST_KEY]),state);
 assert.deepEqual(checklistHistoryRows(state,{query:'hỏi lại chủ phòng'},at).map(run=>run.id),['bound-feedback']);
 assert.deepEqual(checklistHistoryRows(state,{query:'hỏi phí điện'},at).map(run=>run.id),['bound-feedback']);
 assert.match(backupSummary(parsed.candidates[0].value),/1 mẫu riêng · 3 lượt · 1 lượt có ghi nhận/);
 assert.throws(()=>checklistBackup({...state,version:999},at));
});

test('history filters Vietnamese text, item snapshots, kinds and month without changing saved data',()=>{
 const oldAt=Date.parse('2026-09-30T16:59:00Z'),newAt=Date.parse('2026-09-30T17:01:00Z'),t=template('work-start');
 const old=mark(emptyChecklists(),t,0,'waiting',oldAt,'old-september').runs[0],newer=mark(emptyChecklists(),t,0,'needs_action',newAt,'new-october').runs[0];old.items[0].label='Đối chiếu bộ giấy tờ riêng';
 const survey=template('home-ready'),answer=answerChecklistItem(emptyChecklists(),survey,survey.items[0].id,'no',at,'history-survey').runs[0],event=template('before-occasion'),eventRun=mark(emptyChecklists(),event,0,'checked',at,'event-history').runs[0];
 const reminder=template('week-ahead'),reminderRun=mark(emptyChecklists(),reminder,0,'checked',at,'reminder-history').runs[0];
 const state=freeze({...emptyChecklists(),runs:[old,newer,answer,eventRun,reminderRun]}),before=JSON.stringify(state);
 assert.equal(checklistHistoryMonth(old),'2026-09');assert.equal(checklistHistoryMonth(newer),'2026-10');assert.match(checklistHistoryDate(newer),/01\/10\/2026/);
 assert.deepEqual(checklistHistoryRows(state,{query:'doi chieu bo giay'},at).map(r=>r.id),['old-september']);assert.deepEqual(checklistHistoryRows(state,{month:'2026-09'},at).map(r=>r.id),['old-september']);
 for(const [kind,id] of [['survey','history-survey'],['event','event-history'],['reminder','reminder-history']])assert.deepEqual(checklistHistoryRows(state,{kind},at).map(r=>r.id),[id]);
 assert.equal(checklistHistoryRows(state,{query:'không tồn tại'},at).length,0);assert.equal(JSON.stringify(state),before);
});

test('active, past and completed history stay distinct; later benefit reports do not reorder reviews',()=>{
 const t=template('day-start');let completed=emptyChecklists();for(let i=0;i<t.items.length;i++)completed=mark(completed,t,i,'checked',at-86400000,'complete-yesterday');completed=restartChecklist(completed,t,at-86400000+1);
 const current=mark(emptyChecklists(),t,0,'waiting',at,'current-today').runs[0],old=mark(emptyChecklists(),t,0,'waiting',at-86400000,'old-unarchived').runs[0];
 let state={...emptyChecklists(),runs:[completed.runs[0],current,old]};assert.equal(checklistHistoryStatus(current,at),'active');assert.equal(checklistHistoryStatus(old,at),'past');assert.equal(checklistHistoryStatus(completed.runs[0],at),'done');
 const order=checklistHistoryRows(state,{},at).map(run=>run.id);state=setChecklistFeedback(state,'complete-yesterday',{usefulness:'useful'},at+1);assert.deepEqual(checklistHistoryRows(state,{},at).map(run=>run.id),order);
 assert.deepEqual(checklistHistoryRows(state,{status:'active'},at).map(run=>run.id),['current-today']);assert.deepEqual(checklistHistoryRows(state,{doneOnly:true},at).map(run=>run.id),['complete-yesterday']);assert.equal(validChecklistRecord(state),true);
});

test('capacity failures keep all 150 old reviews exportable instead of silently trimming history',()=>{
 const t=template('day-start'),run=mark(emptyChecklists(),t,0,'checked',at,'base').runs[0],state={...emptyChecklists(),runs:Array.from({length:150},(_,i)=>({...run,id:'retained-'+i,archived:true}))};
 assert.equal(validChecklistRecord(state),true);const oversized=mark(state,t,1,'checked',at+1,'one-too-many');assert.equal(validChecklistRecord(oversized),false);assert.equal(state.runs.length,150);
 const parsed=parseBackup(checklistBackup(state,at).text);assert.equal(JSON.parse(parsed.candidates[0].value).runs.length,150);
});
