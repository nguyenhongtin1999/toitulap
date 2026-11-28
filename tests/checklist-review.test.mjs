import test from 'node:test';
import assert from 'node:assert/strict';
import {CHECKLIST_TEMPLATES} from '../content/checklist-catalog.mjs';
import {CHECKLIST_KEY,answerChecklistItem,checklistItemState,checklistProgress,checklistReviewLabel,checklistRunIsComplete,checklistRunIsReviewed,currentChecklistRun,emptyChecklists,restartChecklist,setChecklistItemState,toggleChecklistItem,validChecklistRecord} from '../lib/checklists.mjs';
import {checklistRecommendations} from '../lib/checklist-profile.mjs';
import {checklistToolTarget} from '../lib/checklist-tools.ts';
import {normalizeRecords} from '../lib/account-data.mjs';
import {parseBackup,selectBackup} from '../lib/backup-records.mjs';
import {todayOverview} from '../lib/today-view.mjs';
import {todayResumes} from '../lib/today-content.ts';
import {dayPlan} from '../lib/day-plan.mjs';
import {buildAssistantContext} from '../lib/assistant-context.mjs';
import {emptyDiary,emptyFinance,emptyPantry,emptyShopping} from '../lib/everyday.ts';
import {emptyHome,emptyPacking,emptyWriting,emptyReading} from '../lib/life-tools.ts';
import {emptyMoving} from '../lib/moving.ts';
import {emptyPapers} from '../lib/papers-os.mjs';

const at=Date.parse('2026-10-08T08:00:00Z'),template=id=>CHECKLIST_TEMPLATES.find(t=>t.id===id);
const values=()=>({diary:emptyDiary(),finance:emptyFinance(),pantry:emptyPantry(),shopping:emptyShopping(),home:emptyHome(),packing:emptyPacking(),writing:emptyWriting(),guides:emptyReading(),moving:emptyMoving(),papers:emptyPapers()});
const freeze=x=>{if(x&&typeof x==='object'){Object.freeze(x);Object.values(x).forEach(freeze);}return x;};
const mark=(state,t,index,status,offset=0)=>setChecklistItemState(state,t,t.items[index].id,status,at+offset,'review-'+t.id);

test('v120 marks and saved wording are read without migration or mutation',()=>{
 const t=template('leave-home');let state=toggleChecklistItem(emptyChecklists(),t,t.items[0].id,at,'legacy');
 delete state.runs[0].items[0].state;state.runs[0].items[0].label='Dòng đã lưu của tôi';freeze(state);
 const before=JSON.stringify(state),run=currentChecklistRun(state,t,at),p=checklistProgress(run,t);
 assert.equal(checklistItemState(run.items[0]),'checked');assert.equal(p.done,1);assert.equal(p.reviewed,1);assert.equal(p.unreviewed,4);
 assert.equal(validChecklistRecord(state),true);checklistRecommendations(state,CHECKLIST_TEMPLATES,at);assert.equal(JSON.stringify(state),before);
 const next=mark(state,t,1,'waiting',1);assert.equal(next.runs[0].id,'legacy');assert.equal(next.runs[0].items[0].label,'Dòng đã lưu của tôi');assert.equal(next.runs[0].items[0].state,undefined);
});

test('reviewed, checked, pending and not applicable counts remain distinct',()=>{
 const t=template('leave-home');let state=emptyChecklists();
 for(const [i,status] of ['checked','needs_action','waiting','not_applicable'].entries())state=mark(state,t,i,status,i);
 const run=currentChecklistRun(state,t,at+4);
 assert.deepEqual(checklistProgress(run,t),{done:1,total:5,reviewed:4,needsAction:1,waiting:1,skipped:1,unreviewed:1});
 assert.equal(run.items[1].done,false);assert.equal(run.items[2].done,false);assert.equal(run.items[3].done,true);
 assert.match(checklistReviewLabel(run,t),/Đã xem 4\/5 mục · 1 mục cần xử lý · 1 mục đang chờ · 1 không áp dụng/);
 assert.equal(checklistRunIsComplete(run),false);assert.equal(run.confirmedAt,undefined);assert.equal(validChecklistRecord(state),true);
});

test('a fully reviewed run with gaps stays open; resolving and undoing updates completion',()=>{
 const t=template('trip-bag');let state=emptyChecklists();
 for(let i=0;i<t.items.length;i++)state=mark(state,t,i,i===1?'needs_action':i===2?'waiting':'checked',i);
 assert.equal(checklistProgress(state.runs[0],t).reviewed,6);assert.equal(checklistRunIsComplete(state.runs[0]),false);assert.equal(state.runs[0].confirmedAt,undefined);
 state=mark(state,t,1,'checked',10);assert.equal(checklistRunIsComplete(state.runs[0]),false);
 state=mark(state,t,2,'checked',11);assert.equal(checklistRunIsComplete(state.runs[0]),true);assert.equal(state.runs[0].confirmedAt,undefined);assert.equal(checklistRunIsReviewed(state.runs[0]),true);
 const undone=mark(state,t,0,'waiting',12);assert.equal(checklistRunIsComplete(undone.runs[0]),false);assert.equal(undone.runs[0].confirmedAt,undefined);
 assert.equal(undone.runs.length,1);assert.equal(state.runs[0].items[0].state,'checked');
});

test('not applicable can finish a review but never becomes a checked item',()=>{
 const t=template('before-send');let state=emptyChecklists();
 for(let i=0;i<t.items.length;i++)state=mark(state,t,i,'not_applicable',i);
 const run=state.runs[0],p=checklistProgress(run,t);assert.equal(checklistRunIsComplete(run),true);assert.equal(p.done,0);assert.equal(p.skipped,4);assert.equal(p.reviewed,4);
 assert.match(checklistReviewLabel(run,t),/4 không áp dụng/);
 const next=toggleChecklistItem(state,t,t.items[0].id,at+10,'unused');assert.equal(next.runs[0].items[0].state,'checked');assert.equal(checklistProgress(next.runs[0],t).done,1);
 const reset=mark(next,t,0,'unchecked',11);assert.equal(checklistRunIsComplete(reset.runs[0]),false);assert.equal(reset.runs[0].items[0].done,false);
});

test('all new states survive account normalization, backup restore and archived runs',()=>{
 const t=template('leave-home');let state=emptyChecklists();
 for(const [i,status] of ['unchecked','checked','needs_action','waiting','not_applicable'].entries())state=mark(state,t,i,status,i);
 state.custom=[{...t,id:'custom-review',title:'Danh sách riêng'}];state.saved=['custom-review'];
 const records=normalizeRecords({[CHECKLIST_KEY]:JSON.stringify(state)}),backup=parseBackup(JSON.stringify({app:'Tôi Tự Lập',formatVersion:1,data:records}));
 const restored=selectBackup(backup.candidates,{[CHECKLIST_KEY]:backup.candidates[0].id},{});
 assert.deepEqual(JSON.parse(restored.records[CHECKLIST_KEY]),state);
 const archived=restartChecklist(state,t,at+10);assert.equal(archived.runs[0].archived,true);assert.deepEqual(archived.runs[0].items,state.runs[0].items);
 const fresh=mark(archived,t,0,'checked',11);assert.equal(fresh.runs.length,2);assert.equal(fresh.runs[0].items[1].done,false);assert.deepEqual(fresh.runs[1].items,state.runs[0].items);
});

test('invalid or contradictory states are rejected and surveys retain their answer model',()=>{
 const t=template('day-start'),state=mark(emptyChecklists(),t,0,'waiting');
 for(const patch of [{state:'ready'},{state:'checked',done:false},{state:'needs_action',done:true},{state:'not_applicable',done:false}]){
  const bad=structuredClone(state);Object.assign(bad.runs[0].items[0],patch);assert.equal(validChecklistRecord(bad),false);assert.equal(normalizeRecords({[CHECKLIST_KEY]:JSON.stringify(bad)})[CHECKLIST_KEY],undefined);
 }
 assert.equal(setChecklistItemState(state,t,t.items[0].id,'invalid',at+1,'unused'),state);
 const survey=template('life-pulse'),empty=emptyChecklists();assert.equal(mark(empty,survey,0,'checked'),empty);
 let answers=empty;for(const [i,answer] of ['yes','no','skip','no'].entries())answers=answerChecklistItem(answers,survey,survey.items[i].id,answer,at+i,'survey-review');
 assert.equal(checklistRunIsComplete(answers.runs[0]),true);assert.equal(checklistProgress(answers.runs[0],survey).needsAction,2);assert.equal(checklistProgress(answers.runs[0],survey).skipped,1);
 const bad=structuredClone(answers);bad.runs[0].items[0].state='checked';assert.equal(validChecklistRecord(bad),false);
});

test('pending-only progress is recommended before general ideas and respects period and history settings',()=>{
 const t=template('day-start'),state=mark(emptyChecklists(),t,0,'needs_action'),before=JSON.stringify(state);freeze(state);
 const picks=checklistRecommendations(state,CHECKLIST_TEMPLATES,at,true,2);assert.equal(picks[0].id,t.id);assert.match(picks[0].reason,/1 mục cần xử lý/);
 assert.equal(checklistRecommendations(state,CHECKLIST_TEMPLATES,at,false,2).some(p=>/Bạn đã|cần xử lý/.test(p.reason)),false);
 assert.equal(checklistRecommendations(state,CHECKLIST_TEMPLATES,at+86400000,true,2).some(p=>/Bạn đã bắt đầu/.test(p.reason)),false);
 assert.equal(JSON.stringify(state),before);
});

test('Today and the assistant keep a pending-only checklist visible without claiming it is checked',()=>{
 const t=template('day-start'),state=mark(emptyChecklists(),t,0,'waiting'),life=values(),before=JSON.stringify({state,life});freeze(state);freeze(life);
 const overview=todayOverview({checklists:state,now:at});assert.equal(overview.running.length,1);assert.equal(overview.running[0].progress.done,0);assert.equal(overview.running[0].progress.waiting,1);
 const resumed=todayResumes([],life,state,at);assert.equal(resumed.length,1);assert.match(resumed[0].reason,/1 mục đang chờ/);
 const plan=dayPlan({values:life,checklists:state,now:new Date(at)}),action=plan.candidates.find(row=>row.recordId===t.id);
 assert.ok(action);assert.match(action.reason,/1 mục đang chờ/);assert.equal(action.nextItem,'Đang chờ: '+t.items[0].label);
 const context=buildAssistantContext({at,ready:true,values:life,tasks:[],checklists:state});assert.equal(context.counts.checklists,1);assert.match(JSON.stringify(context),/1 mục đang chờ/);
 assert.equal(JSON.stringify({state,life}),before);
});

test('missing items route to the relevant existing view, with no action invented for physical checks',()=>{
 const cases=[['meal-week',0,'meal','pantry'],['meal-week',1,'meal','plan'],['meal-week',2,'shopping',undefined],['money-week',2,'money','cash'],['monthly-bills',3,'money','budget'],['documents-check',2,'documents','dossiers'],['before-send',2,'documents','vault'],['moving-room',3,'moving','handover'],['interview',4,'calendar',undefined]];
 for(const [id,index,app,view] of cases){const t=template(id),target=checklistToolTarget(t,t.items[index]);assert.equal(target.app,app);assert.equal(target.view,view);assert.ok(target.label&&target.description);}
 const home=template('leave-home');assert.equal(checklistToolTarget(home,home.items[2]),null);assert.equal(checklistToolTarget(home,home.items[3]),null);
 assert.equal(checklistToolTarget({id:'custom-empty',tool:''}),null);assert.equal(checklistToolTarget({id:'custom-test',tool:'constructor'}),null);
 const before=JSON.stringify(CHECKLIST_TEMPLATES);for(const t of CHECKLIST_TEMPLATES){assert.ok(checklistToolTarget(t));for(const item of t.items)checklistToolTarget(t,item);}assert.equal(JSON.stringify(CHECKLIST_TEMPLATES),before);
});
