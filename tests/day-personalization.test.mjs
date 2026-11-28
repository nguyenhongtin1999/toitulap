import test from 'node:test';
import assert from 'node:assert/strict';
import {dayPreferences,emptyDayPreferences,validDayPreferences,validDayProject,recordDayFeedback,rememberDayFeedback,saveDayProject,removeDayProject,restoreDayProject,dayProjectProgress,dayProjectPaths,dayFeedbackScore} from '../lib/day-preferences.mjs';
import {dayPlan} from '../lib/day-plan.mjs';
import {emptyDiary,emptyFinance,emptyShopping,emptyPantry} from '../lib/everyday.ts';
import {emptyHome,emptyPacking,emptyWriting,LIFE_KEYS,LIFE_CONSENT} from '../lib/life-tools.ts';
import {validEverydayRecord} from '../lib/everyday-records.mjs';
import {assertLifeConsent} from '../lib/life-records.mjs';
import {normalizeRecords} from '../lib/account-data.mjs';
import {parseBackup,selectBackup} from '../lib/backup-records.mjs';
import {readFileSync} from 'node:fs';

const now=new Date('2026-10-05T05:00:00Z'),day='2026-10-05';
const empty=()=>({diary:emptyDiary(),finance:emptyFinance(),shopping:emptyShopping(),pantry:emptyPantry(),papers:{version:1,updatedAt:0,items:[],dossiers:{}},home:emptyHome(),packing:emptyPacking(),writing:emptyWriting()});
const task=(id,patch={})=>({id,text:id,promoted:true,done:false,createdAt:'12:00',...patch});
const project=(id='p',patch={})=>({id,title:'Điều tôi chọn',outcome:'Kết quả của tôi',dueOn:'',status:'active',taskIds:['a','b'],updatedAt:now.getTime(),...patch});
const feedback=(kind='meal',choice='helpful')=>({kind,choice,at:now.getTime()});
const prefs=(patch={})=>({...emptyDayPreferences(),...patch});
const freeze=v=>{if(v&&typeof v==='object'){Object.freeze(v);Object.values(v).forEach(freeze);}return v;};

test('old diary records remain valid; empty accounts have no invented feedback or plans',()=>{
 assert.ok(validEverydayRecord(LIFE_KEYS.diary,emptyDiary()));assert.ok(validDayPreferences(emptyDayPreferences()));assert.equal(emptyDayPreferences().remember,false);
 assert.deepEqual(dayPreferences(undefined),emptyDayPreferences());assert.deepEqual(dayPreferences({corrupt:true}),emptyDayPreferences());assert.equal(dayPlan({values:empty(),now}).hero,null);
});
test('feedback is bounded to explicit choices and known kinds; scores and private narrative fields are rejected',()=>{
 for(const bad of [{kind:'unknown'}, {choice:'failed'}, {at:NaN}, {at:-1}, {healthScore:99}, {text:'private text'}, {kind:'__proto__'}])assert.equal(validDayPreferences(prefs({remember:true,feedback:[{...feedback(),...bad}]})),false);
 assert.equal(validDayPreferences(prefs({remember:true,feedback:[feedback(),feedback()]})),false);
 assert.throws(()=>recordDayFeedback(prefs(),'unknown','helpful'),/chưa hợp lệ/);
});
test('remembering is opt-in; last explicit choice replaces its kind without an event history',()=>{
 let p=prefs({remember:true,projects:[project()]});p=recordDayFeedback(p,'meal','helpful',1);p=recordDayFeedback(p,'meal','less',2);p=recordDayFeedback(p,'packing','helpful',3);
 assert.equal(p.feedback.length,2);assert.deepEqual(p.feedback.find(f=>f.kind==='meal'),{kind:'meal',choice:'less',at:2});assert.equal(p.projects[0].title,'Điều tôi chọn');
 const off=rememberDayFeedback(p,false);assert.equal(off.remember,false);assert.deepEqual(off.feedback,[]);assert.deepEqual(off.projects,p.projects);
});
test('stored feedback is ignored when memory or profile history is off',()=>{
 const values=empty();values.pantry.meals=[{id:'m',title:'Bữa đã chọn',day,status:'planned'}];values.shopping.items=[{id:'s',title:'Món cần mua',bought:false,need:'now'}];values.diary.dayPlan=prefs({remember:true,feedback:[feedback('meal','less'),feedback('shopping','helpful')]});
 assert.equal(dayPlan({values,now}).hero.kind,'shopping');
 values.diary.dayPlan.remember=false;assert.equal(dayPlan({values,now}).hero.kind,'meal');
 assert.equal(dayPlan({values,now,useHistory:false,tasks:[task('mine')]}).hero.recordId,'mine');
});
test('session feedback can adjust small choices without creating a saved diary field',()=>{
 const values=empty();values.pantry.meals=[{id:'m',title:'Bữa',day,status:'planned'}];values.shopping.items=[{id:'s',title:'Món',bought:false,need:'now'}];const before=JSON.stringify(values);
 assert.equal(dayPlan({values,now,feedback:[feedback('meal','less'),feedback('shopping','helpful')]}).hero.kind,'shopping');assert.equal(values.diary.dayPlan,undefined);assert.equal(JSON.stringify(values),before);
});
test('feedback cannot lower actual due work or reminders and never changes task dates or completion',()=>{
 for(const kind of ['task','reminder','payment'])assert.equal(dayFeedbackScore({kind,score:90},[feedback(kind,'less')]),90);
 const values=empty();values.diary.dayPlan=prefs({remember:true,feedback:[feedback('task','less')]});const tasks=freeze([task('due',{dueOn:day}),task('plain')]),before=JSON.stringify(tasks);
 const plan=dayPlan({values,tasks,now});assert.equal(plan.hero.recordId,'due');assert.equal(JSON.stringify(tasks),before);
});
test('plans validate status, dates, unique step IDs, capacity and unknown fields',()=>{
 assert.ok(validDayProject(project()));assert.ok(validDayProject(project('empty',{taskIds:[]})));
 for(const patch of [{title:' '},{title:'x'.repeat(81)},{outcome:'x'.repeat(301)},{dueOn:'2026-02-31'},{status:'automatic'},{taskIds:['a','a']},{taskIds:['']},{taskIds:Array.from({length:13},(_,i)=>String(i))},{goalMonth:'2026-13'},{updatedAt:Infinity},{secret:'private'}])assert.equal(validDayProject(project('p',patch)),false);
 assert.equal(validDayPreferences(prefs({projects:[project(),project()]})),false);
 assert.equal(validDayPreferences(prefs({projects:Array.from({length:9},(_,i)=>project(String(i)))})),false);
});
test('creating and editing a plan retain actual IDs and do not copy or modify source tasks',()=>{
 const tasks=freeze([task('a'),task('b')]),before=JSON.stringify(tasks);let p=saveDayProject(prefs(),project());assert.deepEqual(p.projects[0].taskIds,['a','b']);
 const original=JSON.stringify(p.projects[0]);p=saveDayProject(p,{...p.projects[0],taskIds:['b','a'],outcome:'Điều mới',updatedAt:2},original);
 assert.deepEqual(p.projects[0].taskIds,['b','a']);assert.equal(JSON.stringify(tasks),before);assert.equal(tasks.length,2);
});
test('stale edits, duplicate IDs and full project lists fail without overwriting current records',()=>{
 const p=freeze(prefs({projects:[project()]})),before=JSON.stringify(p);
 assert.throws(()=>saveDayProject(p,project()),/đã thay đổi/);assert.throws(()=>saveDayProject(p,project('p',{title:'Sửa'}),'old'),/đã thay đổi/);assert.throws(()=>removeDayProject(p,'p','old'),/đã thay đổi/);assert.equal(JSON.stringify(p),before);
 const full=prefs({projects:Array.from({length:8},(_,i)=>project(String(i)))});assert.throws(()=>saveDayProject(full,project('new')),/8 kế hoạch/);
});
test('removing and undoing a plan preserve other projects, feedback and original tasks',()=>{
 const p=freeze(prefs({remember:true,feedback:[feedback()],projects:[project('p'),project('q')]})),tasks=freeze([task('a'),task('b')]),before=JSON.stringify(tasks);
 const removed=removeDayProject(p,'p',JSON.stringify(p.projects[0]));assert.equal(removed.projects.length,1);const restored=restoreDayProject(removed,p.projects[0]);assert.equal(restored.projects.length,2);assert.deepEqual(restored.feedback,p.feedback);assert.equal(JSON.stringify(tasks),before);
 assert.throws(()=>restoreDayProject(restored,p.projects[0]),/đã có/);
});
test('step progress reads real completions and blocks missing records instead of silently skipping them',()=>{
 const p=project(),tasks=[task('a'),task('b',{done:true})];let progress=dayProjectProgress(p,tasks,day);assert.equal(progress.done,1);assert.equal(progress.next.id,'a');assert.equal(dayProjectPaths([p],tasks,day).get('a').projectStep,1);
 for(const patch of [{deletedAt:1},{archivedAt:1},{promoted:false}]){progress=dayProjectProgress(p,[task('a',patch),task('b')],day);assert.equal(progress.next.state,'missing');assert.equal(progress.canSuggest,false);assert.equal(progress.done,0);assert.equal(progress.missing,1);}
 progress=dayProjectProgress(p,[task('b')],day);assert.equal(progress.canSuggest,false);assert.equal(progress.next.id,'a');
});
test('future steps and paused, achieved or stopped plans cannot become automatic next-step recommendations',()=>{
 const tasks=[task('a',{dueOn:'2026-10-06'}),task('b')];assert.equal(dayProjectProgress(project(),tasks,day).canSuggest,false);assert.equal(dayProjectPaths([project()],tasks,day).size,0);
 for(const status of ['paused','achieved','stopped'])assert.equal(dayProjectPaths([project('p',{status})],[task('a'),task('b')],day).size,0);
});
test('finishing all linked work does not infer goal achievement or alter the user-selected plan status',()=>{
 const p=freeze(project()),tasks=freeze([task('a',{done:true}),task('b',{done:true,archivedAt:1})]);const progress=dayProjectProgress(p,tasks,day);assert.equal(progress.done,2);assert.equal(progress.next,undefined);assert.equal(progress.canSuggest,false);assert.equal(p.status,'active');
 const claimed=project('p',{status:'achieved'});assert.equal(dayProjectProgress(claimed,[task('a'),task('b')],day).done,0);
});
test('only the first pending linked step is attached once to Today; limits, hiding and manual selection survive',()=>{
 const values=empty();values.diary.dayPlan=prefs({projects:[project('p',{taskIds:['b','a']}),project('q',{taskIds:['b']})]});const tasks=[task('a'),task('b'),task('c')];
 let plan=dayPlan({values,tasks,now});assert.equal(plan.hero.recordId,'b');assert.equal(plan.hero.projectTitle,'Điều tôi chọn');assert.equal(plan.candidates.filter(a=>a.recordId==='b').length,1);assert.equal(plan.candidates.find(a=>a.recordId==='a').projectTitle,undefined);
 assert.equal(dayPlan({values,tasks,now,energy:'low'}).supports.length,0);assert.equal(dayPlan({values,tasks,now,minutes:5}).supports.length,1);assert.equal(dayPlan({values,tasks,now,selected:'task:c'}).hero.recordId,'c');assert.equal(dayPlan({values,tasks,now,hidden:['task:b']}).hero.recordId,'a');
 values.diary.dayPlan.projects[0].taskIds=['future','b'];const withFuture=[task('future',{dueOn:'2026-10-06'}),...tasks];plan=dayPlan({values,tasks:withFuture,now});assert.ok(!plan.candidates.some(a=>a.recordId==='future'));
});
test('data conflicts do not apply remembered feedback or project boosts from an unresolved diary',()=>{
 const values=empty();values.diary.dayPlan=prefs({projects:[project('p',{taskIds:['b']})]});const plan=dayPlan({values,tasks:[task('a'),task('b')],now,conflicts:{diary:values.diary}});assert.equal(plan.hero.recordId,'a');assert.equal(plan.hero.projectTitle,undefined);
});
test('personalization survives normalization and tool backup, preserves older diary content and needs existing explicit diary sync consent',()=>{
 const diary={...emptyDiary(),entries:[{id:'entry',day,text:'Ghi chú riêng',mood:''}],goal:{month:'2026-10',text:'Mục tiêu của tôi',review:'Giữ nguyên'},dayPlan:prefs({remember:true,feedback:[feedback()],projects:[project('p',{goalMonth:'2026-10'})]})};
 const normalized=normalizeRecords({[LIFE_KEYS.diary]:JSON.stringify(diary)});assert.deepEqual(JSON.parse(normalized[LIFE_KEYS.diary]),diary);
 const backup=parseBackup(JSON.stringify({app:'Tôi Tự Lập',group:'diary',data:diary}));const restored=selectBackup(backup.candidates,{[LIFE_KEYS.diary]:backup.candidates[0].id},{});assert.deepEqual(restored.tools.diary,diary);assert.equal(restored.records[LIFE_CONSENT],undefined);
 assert.throws(()=>assertLifeConsent(normalized,{}));assert.doesNotThrow(()=>assertLifeConsent({...normalized,[LIFE_CONSENT]:JSON.stringify({version:1,updatedAt:1,packing:false,writing:false,home:false,guides:false,diary:true})},{}));
});
test('invalid added personalization is rejected before account or backup import',()=>{
 const diary={...emptyDiary(),dayPlan:prefs({remember:true,feedback:[{...feedback(),text:'hidden note'}]})};assert.equal(validEverydayRecord(LIFE_KEYS.diary,diary),false);assert.equal(normalizeRecords({[LIFE_KEYS.diary]:JSON.stringify(diary)})[LIFE_KEYS.diary],undefined);assert.throws(()=>parseBackup(JSON.stringify({app:'Tôi Tự Lập',group:'diary',data:diary})),/chưa đúng định dạng/);
});
test('project and preference operations are immutable across frozen source data',()=>{
 const p=freeze(prefs({remember:true,feedback:[feedback()],projects:[project()]})),tasks=freeze([task('a'),task('b')]),before=JSON.stringify({p,tasks});recordDayFeedback(p,'meal','less');rememberDayFeedback(p,false);saveDayProject(p,{...project(),status:'paused'},JSON.stringify(p.projects[0]));dayProjectProgress(p.projects[0],tasks,day);dayProjectPaths(p.projects,tasks,day);assert.equal(JSON.stringify({p,tasks}),before);
});
test('UI uses explicit feedback callbacks and original task links without permission, message, notification or automatic task writes',()=>{
 const feedbackUI=readFileSync(new URL('../components/day-feedback.tsx',import.meta.url),'utf8'),projectsUI=readFileSync(new URL('../components/day-projects-view.tsx',import.meta.url),'utf8');assert.match(feedbackUI,/aria-pressed/);assert.match(projectsUI,/onOpenTask\(next.id\)/);assert.match(projectsUI,/editor.baseline/);assert.doesNotMatch(feedbackUI+projectsUI,/requestPermission|Notification\(|serviceWorker|setInterval|localStorage|onChange\(items|applyTaskAction|commitDayTask/);
});
