import test from 'node:test';
import assert from 'node:assert/strict';
import {CHECKLIST_TEMPLATES} from '../content/checklist-catalog.mjs';
import {CHECKLIST_KEY,answerChecklistItem,checklistPeriod,checklistRunIsComplete,checklistRunIsReviewed,confirmChecklistRun,currentChecklistRun,emptyChecklists,restartChecklist,toggleChecklistItem,validChecklistRecord} from '../lib/checklists.mjs';
import {checklistActionSpec} from '../lib/checklist-outcomes.mjs';
import {checklistRecommendations,checklistSurveyProfile,latestSurveyForTool} from '../lib/checklist-profile.mjs';
import {normalizeRecords} from '../lib/account-data.mjs';
import {parseBackup,selectBackup} from '../lib/backup-records.mjs';

test('daily, weekly and monthly checklists roll over by Vietnam time and keep the old run',()=>{
 const sunday=Date.parse('2026-10-04T16:59:59Z'),monday=sunday+1000;
 assert.equal(checklistPeriod('day',sunday),'d:2026-10-04');
 assert.equal(checklistPeriod('day',monday),'d:2026-10-05');
 assert.equal(checklistPeriod('week',sunday),'w:2026-09-28');
 assert.equal(checklistPeriod('week',monday),'w:2026-10-05');
 assert.equal(checklistPeriod('month',Date.parse('2026-10-31T17:00:00Z')),'m:2026-11');
 for(const cadence of ['day','week']){
  const t=CHECKLIST_TEMPLATES.find(t=>t.cadence===cadence&&!checklistActionSpec(t.items[0].id)?.required);
  const state=toggleChecklistItem(emptyChecklists(),t,t.items[0].id,sunday,'run-old');
  assert.equal(currentChecklistRun(state,t,sunday).items[0].done,true);
  assert.equal(currentChecklistRun(state,t,monday),null);
  const next=toggleChecklistItem(state,t,t.items[1].id,monday,'run-new');
  assert.equal(next.runs.length,2);assert.equal(next.runs[1].items[0].done,true);
  assert.equal(currentChecklistRun(next,t,monday).items[0].done,false);
 }
});
test('a new scenario run archives its predecessor without erasing any checks',()=>{
 const t=CHECKLIST_TEMPLATES.find(t=>t.cadence==='once'&&!checklistActionSpec(t.items[0].id)?.required),at=Date.parse('2026-10-04T04:00:00Z');
 const first=toggleChecklistItem(emptyChecklists(),t,t.items[0].id,at,'run-first');
 const archived=restartChecklist(first,t,at+1);
 assert.equal(archived.runs[0].archived,true);assert.equal(archived.runs[0].items[0].done,true);
 assert.equal(currentChecklistRun(archived,t,at+1),null);
 const next=toggleChecklistItem(archived,t,t.items[1].id,at+2,'run-second');
 assert.equal(next.runs.length,2);assert.equal(next.runs[1].items[0].done,true);
 assert.equal(next.runs[0].items[0].done,false);assert.equal(validChecklistRecord(next),true);
});
test('account normalization and backup import preserve custom templates and checklist history',()=>{
 const t=CHECKLIST_TEMPLATES[0],at=Date.parse('2026-10-04T03:00:00Z');
 const state=toggleChecklistItem(emptyChecklists(),t,t.items[0].id,at,'run-example');
 state.custom=[{...t,id:'custom-example',title:'Danh sách của tôi'}];state.saved=['custom-example',t.id];
 const records=normalizeRecords({[CHECKLIST_KEY]:JSON.stringify(state)});
 assert.deepEqual(JSON.parse(records[CHECKLIST_KEY]),state);
 const backup=parseBackup(JSON.stringify({app:'Tôi Tự Lập',formatVersion:1,data:records}));
 const selected=selectBackup(backup.candidates,{[CHECKLIST_KEY]:backup.candidates[0].id},{});
 assert.deepEqual(JSON.parse(selected.records[CHECKLIST_KEY]),state);
 for(const bad of [{...state,runs:[...state.runs,...state.runs]},{...state,saved:['a','a']},{...state,custom:[{...state.custom[0],items:[]}]},{...state,runs:[{...state.runs[0],items:[{...state.runs[0].items[0],done:'yes'}]}]}]){
  assert.equal(validChecklistRecord(bad),false);assert.equal(normalizeRecords({[CHECKLIST_KEY]:JSON.stringify(bad)})[CHECKLIST_KEY],undefined);
 }
});

test('a full physical review records review time without automatic completion confirmation',()=>{
 const t=CHECKLIST_TEMPLATES.find(t=>t.id==='leave-home'),at=Date.parse('2026-10-04T03:00:00Z');
 const empty=emptyChecklists();assert.equal(confirmChecklistRun(empty,t,at),empty);
 const checked=toggleChecklistItem(empty,t,t.items[0].id,at,'run-check');
 assert.equal(confirmChecklistRun(checked,t,at+1),checked);
 let confirmed=checked;
 for(let i=1;i<t.items.length;i++)confirmed=toggleChecklistItem(confirmed,t,t.items[i].id,at+i,'unused');
 const run=currentChecklistRun(confirmed,t,at+t.items.length);
 assert.equal(run.confirmedAt,undefined);assert.equal(run.reviewedAt,at+t.items.length-1);assert.equal(checklistRunIsComplete(run),true);
 assert.equal(validChecklistRecord(confirmed),true);
 const changed=toggleChecklistItem(confirmed,t,t.items[1].id,at+30,'unused');
 assert.equal(currentChecklistRun(changed,t,at+30).confirmedAt,undefined);
 assert.equal(checklistRunIsComplete(currentChecklistRun(changed,t,at+30)),false);
 const archived=restartChecklist(confirmed,t,at+31);
 assert.equal(archived.runs[0].confirmedAt,run.confirmedAt);assert.equal(archived.runs[0].archived,true);
 assert.equal(validChecklistRecord({...confirmed,runs:[{...run,confirmedAt:run.updatedAt+1}]}),false);
});

test('surveys preserve yes, not-yet and not-applicable answers through confirmation and backups',()=>{
 const t=CHECKLIST_TEMPLATES.find(t=>t.kind==='survey'),at=Date.parse('2026-10-04T03:00:00Z');
 let state=answerChecklistItem(emptyChecklists(),t,t.items[0].id,'no',at,'run-survey');
 assert.equal(confirmChecklistRun(state,t,at+1),state);
 for(let i=1;i<t.items.length;i++)state=answerChecklistItem(state,t,t.items[i].id,i%2?'skip':'yes',at+i,'unused');
 state=confirmChecklistRun(state,t,at+10);
 assert.equal(validChecklistRecord(state),true);
 const records=normalizeRecords({[CHECKLIST_KEY]:JSON.stringify(state)});
 const backup=parseBackup(JSON.stringify({app:'Tôi Tự Lập',formatVersion:1,data:records}));
 const restored=selectBackup(backup.candidates,{[CHECKLIST_KEY]:backup.candidates[0].id},{});
 assert.deepEqual(JSON.parse(restored.records[CHECKLIST_KEY]),state);
 const run=currentChecklistRun(state,t,at+10);
 assert.equal(run.items[0].answer,'no');assert.equal(run.items[1].answer,'skip');assert.equal(run.items[2].answer,'yes');
 const changed=answerChecklistItem(state,t,t.items[0].id,'yes',at+11,'unused');
 assert.equal(currentChecklistRun(changed,t,at+11).confirmedAt,undefined);assert.equal(checklistRunIsReviewed(currentChecklistRun(changed,t,at+11)),true);
 assert.equal(checklistRunIsComplete(currentChecklistRun(changed,t,at+11)),true);
 assert.equal(toggleChecklistItem(state,t,t.items[0].id,at+12,'unused'),state);
 assert.equal(answerChecklistItem(state,t,t.items[0].id,'invalid',at+12,'unused'),state);
 for(const bad of [{...state,runs:[{...run,kind:'checklist'}]},{...state,runs:[{...run,items:[{...run.items[0],answer:'maybe'}]}]},{...state,runs:[{...run,items:[{...run.items[0],done:false}]}]}])assert.equal(validChecklistRecord(bad),false);
});

test('survey profile survives reload, keeps skip separate and uses one latest complete result per survey',()=>{
 const t=CHECKLIST_TEMPLATES.find(t=>t.kind==='survey'&&t.tool==='mood'),at=Date.parse('2026-10-04T03:00:00Z');
 let state=emptyChecklists();
 for(let i=0;i<t.items.length;i++)state=answerChecklistItem(state,t,t.items[i].id,['yes','no','skip','yes'][i],at+i,'run-first-survey');
 const first=checklistSurveyProfile(state,at+10);
 assert.deepEqual(first.totals,{yes:2,no:1,skip:1,total:4});assert.equal(first.entries.length,1);
 state=restartChecklist(state,t,at+20);
 state=answerChecklistItem(state,t,t.items[0].id,'no',at+21,'run-new-survey');
 const withDraft=checklistSurveyProfile(state,at+30);
 assert.deepEqual(withDraft.totals,first.totals);assert.equal(withDraft.drafts,1);
 assert.equal(latestSurveyForTool(state,'mood').run.id,'run-first-survey');
 assert.equal(latestSurveyForTool(state,'money'),null);
 for(let i=1;i<t.items.length;i++)state=answerChecklistItem(state,t,t.items[i].id,'no',at+30+i,'unused');
 const reloaded=JSON.parse(normalizeRecords({[CHECKLIST_KEY]:JSON.stringify(state)})[CHECKLIST_KEY]);
 const latest=checklistSurveyProfile(reloaded,at+50);
 assert.deepEqual(latest.totals,{yes:0,no:4,skip:0,total:4});assert.equal(latest.completed,2);assert.equal(latest.entries.length,1);
 assert.equal(latestSurveyForTool(reloaded,'mood').run.id,'run-new-survey');
 const nextWeek=checklistSurveyProfile(reloaded,Date.parse('2026-10-05T03:00:00Z'));
 assert.equal(nextWeek.drafts,0);assert.equal(nextWeek.completed,2);
});

test('recommendations exclude completed content, explain explicit survey answers and respect history opt-out',()=>{
 const t=CHECKLIST_TEMPLATES.find(t=>t.id==='life-pulse'),at=Date.parse('2026-10-13T03:00:00Z');
 let state=emptyChecklists();
 for(const item of t.items)state=answerChecklistItem(state,t,item.id,'no',at,'run-survey-no');
 const picks=checklistRecommendations(state,CHECKLIST_TEMPLATES,at,true,6);
 assert.equal(picks.some(p=>p.id===t.id),false);
 assert.match(picks.find(p=>p.id==='weekly-rest').reason,/Bạn chọn “Chưa”/);
 assert.equal(checklistRecommendations(state,CHECKLIST_TEMPLATES,at,false,2).some(p=>/Bạn chọn|Bạn đã/.test(p.reason)),false);
 const monday=Date.parse('2026-10-19T03:00:00Z');
 assert.equal(checklistRecommendations(state,CHECKLIST_TEMPLATES,monday,true,6).some(p=>/Bạn chọn/.test(p.reason)),false);
 assert.deepEqual(checklistRecommendations(state,[],at),[]);
});

test('reminder and event runs round-trip and completed periodic items reappear in the new period',()=>{
 const at=Date.parse('2026-10-04T16:59:59Z'),nextDay=at+1000;
 for(const kind of ['reminder','event']){
  const t=CHECKLIST_TEMPLATES.find(t=>t.kind===kind);let state=emptyChecklists();
  for(const item of t.items)state=toggleChecklistItem(state,t,item.id,at,'run-'+kind);
  const records=normalizeRecords({[CHECKLIST_KEY]:JSON.stringify(state)}),restored=JSON.parse(records[CHECKLIST_KEY]);
  assert.equal(validChecklistRecord(restored),true);assert.equal(restored.runs[0].kind,kind);assert.equal(checklistRunIsReviewed(restored.runs[0]),true);assert.equal(checklistRunIsComplete(restored.runs[0]),false);assert.equal(restored.runs[0].confirmedAt,undefined);
  if(t.cadence==='week')assert.equal(currentChecklistRun(restored,t,nextDay),null);
  else assert.equal(checklistRunIsReviewed(currentChecklistRun(restored,t,nextDay)),true);
 }
});
