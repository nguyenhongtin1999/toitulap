import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
import {dayContextActions,daySurveyActions} from '../lib/day-context.mjs';
import {dayPlan,dayClosing} from '../lib/day-plan.mjs';
import {nextActions} from '../lib/quick-start.mjs';
import {emptyDiary,emptyFinance,emptyShopping,emptyPantry} from '../lib/everyday.ts';
import {emptyHome,emptyPacking,emptyWriting} from '../lib/life-tools.ts';
import {PAPER_TEMPLATES} from '../content/papers-catalog.ts';
import {CHECKLIST_TEMPLATES} from '../content/checklist-catalog.mjs';
import {emptyChecklists,answerChecklistItem,toggleChecklistItem,setChecklistItemState} from '../lib/checklists.mjs';
import {MEAL_COVERS} from '../content/meal-guides.ts';

const now=new Date('2026-10-05T05:00:00Z'),day='2026-10-05';
const empty=()=>({diary:emptyDiary(),finance:emptyFinance(),shopping:emptyShopping(),pantry:emptyPantry(),papers:{version:1,updatedAt:0,items:[],dossiers:{}},home:emptyHome(),packing:emptyPacking(),writing:emptyWriting()});
const expense=(id,patch={})=>({id,title:id,kind:'expense',paid:false,amount:'',day,...patch});
const paper=(id,patch={})=>({id,title:id,category:'identity',format:'unknown',state:'have',expiry:day,place:'',note:'',archived:false,...patch});
const task=(id,patch={})=>({id,text:id,promoted:true,done:false,createdAt:'12:00',...patch});
const freeze=v=>{if(v&&typeof v==='object'){Object.freeze(v);Object.values(v).forEach(freeze);}return v;};
const survey=(answer='no')=>{const t=CHECKLIST_TEMPLATES.find(t=>t.id==='home-ready');let state=emptyChecklists();for(const item of t.items)state=answerChecklistItem(state,t,item.id,answer,now.getTime(),'current-survey');return state;};

test('empty and older record shapes do not invent context',()=>{
 assert.deepEqual(dayContextActions(empty(),day),[]);
 const values=empty();delete values.pantry;delete values.papers;assert.deepEqual(dayContextActions(values,day),[]);
});
test('payment uses the earliest actual unpaid due expense and never treats unknown money as zero',()=>{
 const values=empty();values.finance.lines=[expense('today'),expense('old',{day:'2026-10-03'}),expense('future',{day:'2026-10-06'}),expense('paid',{paid:true}),expense('income',{kind:'income'}),expense('undated',{day:''}),expense('invalid',{day:'2026-02-31'})];
 const [action]=dayContextActions(values,day);assert.equal(action.recordId,'old');assert.match(action.reason,/chưa nhập số tiền/);assert.match(action.reason,/Qua ngày dự kiến/);assert.equal(action.kind,'payment');assert.equal('amount' in action,false);assert.equal(values.finance.lines[1].paid,false);
 values.finance.lines[1].amount='0';assert.doesNotMatch(dayContextActions(values,day)[0].reason,/chưa nhập/);
});
test('paid, future, undated and invalid payment records do not become due work',()=>{
 const values=empty();values.finance.lines=[expense('paid',{paid:true}),expense('future',{day:'2026-10-06'}),expense('blank',{day:''}),expense('invalid',{day:'not-a-date'}),expense('reserve',{kind:'reserve'})];assert.deepEqual(dayContextActions(values,day),[]);
});
test('planned meal opens the saved id, not an inferred diet or fabricated meal',()=>{
 const values=empty();values.pantry.meals=[{id:'eaten',title:'Đã ăn',day,status:'eaten',ingredients:'',note:''},{id:'tomorrow',title:'Mai',day:'2026-10-06',status:'planned',ingredients:'',note:''},{id:'mine',title:'Bữa tự chọn',day,status:'planned',recipeId:'bun-trung',ingredients:'',note:''}];
 const [action]=dayContextActions(values,day);assert.equal(action.recordId,'mine');assert.equal(action.title,'Bữa tự chọn');assert.equal(action.recipeId,'bun-trung');assert.equal(action.kind,'meal');assert.match(action.reason,/chưa ghi là đã ăn/);
 values.pantry.meals[2].status='eaten';assert.deepEqual(dayContextActions(values,day),[]);
});
test('pantry date is a manual check prompt, not a food safety conclusion',()=>{
 const values=empty();values.pantry.items=[{id:'used',title:'Đã dùng',quantity:'',place:'',expiry:day,used:true},{id:'blank',title:'Chưa ghi',quantity:'',place:'',expiry:'',used:false},{id:'invalid',title:'Sai ngày',quantity:'',place:'',expiry:'2026-02-31',used:false},{id:'mine',title:'Rau',quantity:'',place:'Ngăn mát',expiry:'2026-10-04',used:false}];
 const [action]=dayContextActions(values,day);assert.equal(action.recordId,'mine');assert.match(action.reason,/Ngày bạn ghi/);assert.match(action.reason,/Kiểm tra thực tế/);assert.equal('safe' in action,false);
});
test('paper dates are bounded to seven days and exclude archived or undated papers',()=>{
 const values=empty();values.papers.items=[paper('archived',{archived:true}),paper('blank',{expiry:''}),paper('too-far',{expiry:'2026-10-13'}),paper('invalid',{expiry:'2026-02-31'}),paper('next-week',{expiry:'2026-10-12'})];
 let [action]=dayContextActions(values,day);assert.equal(action.recordId,'next-week');assert.match(action.reason,/trong 7 ngày tới/);assert.match(action.reason,/Chưa xác minh hiệu lực/);
 values.papers.items.push(paper('old',{expiry:'2026-10-01'}));[action]=dayContextActions(values,day);assert.equal(action.recordId,'old');assert.match(action.reason,/đến ngày xem lại/);
});
test('only saved active dossiers with valid manual dates can be surfaced',()=>{
 const values=empty(),ids=PAPER_TEMPLATES.slice(0,4).map(t=>t.id),entry=(saved,stage,followUp)=>({checks:[],applies:[],saved,tracking:{stage,followUp,recipient:'',note:''}});
 values.papers.dossiers={[ids[0]]:entry(true,'received',day),[ids[1]]:entry(false,'submitted',day),[ids[2]]:entry(true,'submitted','2026-10-13'),[ids[3]]:entry(true,'supplement','2026-10-06'),unknown:entry(true,'submitted',day)};
 const [action]=dayContextActions(values,day);assert.equal(action.recordId,ids[3]);assert.equal(action.title,PAPER_TEMPLATES[3].title);assert.match(action.reason,/không phải cập nhật từ nơi tiếp nhận/);
});
test('context dates cross year and leap boundaries without a device-time-zone shift',()=>{
 const values=empty();values.papers.items=[paper('next-year',{expiry:'2027-01-04'}),paper('too-late',{expiry:'2027-01-05'})];assert.equal(dayContextActions(values,'2026-12-28')[0].recordId,'next-year');
 values.papers.items=[paper('leap',{expiry:'2028-02-29'})];assert.equal(dayContextActions(values,'2028-02-22')[0].recordId,'leap');
 assert.equal(dayClosing([],new Date('2026-10-05T16:59:59Z')).day,'2026-10-05');assert.equal(dayClosing([],new Date('2026-10-05T17:00:00Z')).day,'2026-10-06');
});
test('group conflicts and history opt-out block cross-module context',()=>{
 const values=empty();values.finance.lines=[expense('bill')];values.pantry.meals=[{id:'meal',day,title:'Bữa',status:'planned'}];values.papers.items=[paper('id')];
 assert.deepEqual(dayContextActions(values,day,{finance:{},pantry:{},papers:{}}),[]);
 const plan=dayPlan({values,now,useHistory:false,tasks:[task('my-task')],checklists:survey()});assert.deepEqual(plan.candidates.map(a=>a.recordId),['my-task']);
});
test('current confirmed no answers suggest an optional linked checklist, never a score or copied task',()=>{
 const state=freeze(survey()),before=JSON.stringify(state),[action]=daySurveyActions(state,now.getTime());assert.equal(action.recordId,'weekly-reset');assert.equal(action.originRunId,'current-survey');assert.equal(action.kind,'survey-step');assert.match(action.reason,/Bạn chọn “Chưa”/);assert.equal('healthScore' in action,false);assert.equal(JSON.stringify(state),before);
});
test('skip, yes, incomplete, unconfirmed, archived and old-period surveys cannot drive suggestions',()=>{
 for(const answer of ['skip','yes'])assert.deepEqual(daySurveyActions(survey(answer),now.getTime()),[]);
 const template=CHECKLIST_TEMPLATES.find(t=>t.id==='home-ready'),partial=answerChecklistItem(emptyChecklists(),template,template.items[0].id,'no',now.getTime(),'partial');assert.deepEqual(daySurveyActions(partial,now.getTime()),[]);
 const unconfirmed=survey();delete unconfirmed.runs[0].confirmedAt;delete unconfirmed.runs[0].reviewedAt;assert.deepEqual(daySurveyActions(unconfirmed,now.getTime()),[]);
 const archived=survey();archived.runs[0].archived=true;assert.deepEqual(daySurveyActions(archived,now.getTime()),[]);
 assert.deepEqual(daySurveyActions(survey(),now.getTime()+7*86400000),[]);assert.deepEqual(daySurveyActions(survey(),now.getTime(),false),[]);assert.deepEqual(daySurveyActions({corrupt:true},now.getTime()),[]);
});
test('survey suggestion deduplicates a real resumed checklist and disappears when it is complete',()=>{
 const template=CHECKLIST_TEMPLATES.find(t=>t.id==='weekly-reset');let state=toggleChecklistItem(survey(),template,template.items[0].id,now.getTime(),'target-run');
 let plan=dayPlan({values:empty(),now,checklists:state});assert.equal(plan.candidates.filter(a=>a.recordId===template.id).length,1);assert.equal(plan.hero.kind,'checklist');
 for(const item of template.items.slice(1))state=toggleChecklistItem(state,template,item.id,now.getTime(),'unused');state=setChecklistItemState(state,template,'weekly-reset-5','not_applicable',now.getTime(),'unused');assert.deepEqual(daySurveyActions(state,now.getTime()),[]);
});
test('expanded contexts preserve the one-plus-two and low-energy limits and original SmartStart behavior',()=>{
 const values=empty();values.finance.lines=[expense('bill')];values.papers.items=[paper('paper')];values.pantry.items=[{id:'ingredient',title:'Rau',used:false,expiry:day,place:''}];values.pantry.meals=[{id:'meal',title:'Bữa',day,status:'planned'}];
 for(const options of [{energy:'low',minutes:10,limit:1},{minutes:2,limit:1},{minutes:5,limit:2},{minutes:10,limit:3}]){const plan=dayPlan({values,now,...options});assert.equal(1+plan.supports.length,options.limit);assert.equal(plan.hero.recordId,'bill');}
 assert.deepEqual(nextActions(values,[],now),[]);
});
test('closing only counts explicitly confirmed actual completions on the Vietnam day',()=>{
 const tasks=[task('done',{done:true,completedAt:now.getTime()}),task('note',{promoted:false,done:true,completedAt:now.getTime()}),task('deleted',{deletedAt:1,done:true,completedAt:now.getTime()}),task('yesterday',{done:true,completedAt:new Date('2026-10-04T16:59:59Z').getTime()}),task('future-clock',{done:true,completedAt:now.getTime()+1}),task('legacy',{done:true}),task('pending'),task('tomorrow',{dueOn:'2026-10-06'}),task('archived',{archivedAt:1})];
 const result=dayClosing(tasks,now);assert.deepEqual(result.completed.map(t=>t.id),['done']);assert.deepEqual(result.pending.map(t=>t.id),['pending']);
});
test('planning, closing and hiding context never modify source records or automatically schedule tomorrow',()=>{
 const values=empty();values.finance.lines=[expense('bill')];values.papers.items=[paper('paper')];const tasks=freeze([task('pending')]),state=freeze(survey());freeze(values);const before=JSON.stringify({values,tasks,state});
 const plan=dayPlan({values,tasks,checklists:state,now,hidden:['payment:bill']});assert.ok(!plan.candidates.some(a=>a.id==='payment:bill'));assert.equal(plan.hiddenCount,1);dayClosing(tasks,now);assert.equal(JSON.stringify({values,tasks,state}),before);assert.equal('dueOn' in tasks[0],false);
});
test('deep links wait for ready non-conflicting owner data and resolve exact saved IDs',()=>{
 const root=readFileSync(new URL('../app/page.tsx',import.meta.url),'utf8');
 for(const [file,group,prop] of [['wallet-workspace','finance','initialItem'],['pantry-workspace','pantry','initialRecord'],['papers-workspace','papers','initialRecord']]){const source=readFileSync(new URL(`../components/${file}.tsx`,import.meta.url),'utf8');assert.match(source,new RegExp(`if\\(!life.ready\\|\\|life.conflicts.${group}`));assert.match(source,new RegExp(`\\.id===${prop}\\.id`));assert.match(source,/consumedLaunch.current===/);assert.match(source,/onLaunchHandled\?\.\(\)/);}
 assert.match(root,/paymentId:action.recordId/);assert.match(root,/meal:\{kind:action.kind,id:action.recordId\}/);assert.match(root,/paper:\{kind:action.kind,id:action.recordId\}/);assert.match(root,/initialItem=\{paymentLaunch\}/);assert.match(root,/initialRecord=\{mealLaunch\}/);assert.match(root,/initialRecord=\{paperLaunch\}/);
});
test('context photos exist and closing is manually disclosed with reduced-motion and dark styles',()=>{
 for(const id of ['plan','pantry'])assert.ok(existsSync(new URL('../public'+MEAL_COVERS[id].image,import.meta.url)));
 const closing=readFileSync(new URL('../components/day-closing-view.tsx',import.meta.url),'utf8'),css=readFileSync(new URL('../app/day-actions.css',import.meta.url),'utf8');assert.match(closing,/<details className="day-closing">/);assert.match(closing,/disabled=\{!selectedTask\}/);assert.match(closing,/onMove\(selectedTask.id\)/);assert.doesNotMatch(closing,/setInterval|requestPermission|localStorage|onChange\(/);assert.match(css,/prefers-reduced-motion/);assert.match(css,/data-theme="dark"/);assert.match(css,/\.day-closing-body/);
});
