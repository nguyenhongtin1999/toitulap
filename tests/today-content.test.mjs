import test from 'node:test';
import assert from 'node:assert/strict';
import {access} from 'node:fs/promises';
import {todayFeatures,todayResumes,todayPriority} from '../lib/today-content.ts';
import {emptyDiary,emptyFinance,emptyShopping,emptyPantry} from '../lib/everyday.ts';
import {emptyHome,emptyPacking,emptyWriting} from '../lib/life-tools.ts';
import {CHECKLIST_TEMPLATES} from '../content/checklist-catalog.mjs';
import {WORK_PLAN_TEMPLATES} from '../content/work-plans.ts';
import {RECIPES} from '../content/meal-catalog.ts';
import {TODAY_FEATURES} from '../content/today-content.ts';
import {emptyChecklists,toggleChecklistItem,answerChecklistItem} from '../lib/checklists.mjs';
import {filterRecipes,recipeInventory} from '../lib/meal-os.mjs';
import {reliefDestination} from '../lib/day-relief-destinations.ts';
import {taskTemplateDraft,importTaskTemplate} from '../lib/task-template-import.ts';
const at=Date.parse('2026-10-06T05:00:00Z'),day='2026-10-06';
const empty=()=>({diary:emptyDiary(),finance:emptyFinance(),shopping:emptyShopping(),pantry:emptyPantry(),home:emptyHome(),packing:emptyPacking(),writing:emptyWriting(),papers:{version:1,updatedAt:0,items:[],dossiers:{}}});
const task=(id,patch={})=>({id,text:id,createdAt:'12:00',promoted:true,done:false,...patch});
const reminder=(id,patch={})=>({id,title:id,day,time:'18:00',repeat:'none',active:true,ack:'',...patch});
const freeze=value=>{if(value&&typeof value==='object'){Object.freeze(value);Object.values(value).forEach(freeze);}return value;};
test('an empty account gets useful labelled ideas and no invented deadlines, plans or progress',async()=>{
 const values=freeze(empty()),checklists=freeze(emptyChecklists()),before=JSON.stringify({values,checklists});
 assert.equal(todayPriority([],values,at),null);assert.deepEqual(todayResumes([],values,checklists,at),[]);
 const features=todayFeatures([],values,checklists,at);assert.equal(features.length,6);assert.ok(features.every(row=>row.reason.startsWith('Gợi ý chung')));
 for(const feature of features){assert.ok(reliefDestination(feature.action.id));await access(new URL('../public'+feature.photo,import.meta.url));}
 assert.equal(JSON.stringify({values,checklists}),before);assert.equal(todayFeatures([],values,checklists,at)[0].key,features[0].key);
 const keys=new Set(Array.from({length:6},(_,offset)=>todayFeatures([],values,checklists,at+offset*86400000)[0].key));assert.equal(keys.size,TODAY_FEATURES.length);
});
test('only real nearby saved dates become priority, respecting acknowledgement and Vietnam midnight',()=>{
 const values=empty();values.diary.reminders=[reminder('old',{day:'2026-10-04'}),reminder('off',{active:false}),reminder('acked',{ack:day}),reminder('far',{day:'2026-10-09'}),reminder('mine')];
 assert.equal(todayPriority([],values,at).recordId,'mine');
 values.diary.reminders=[];assert.equal(todayPriority([task('old',{dueOn:'2026-10-05'}),task('note',{promoted:false,dueOn:day}),task('done',{done:true,dueOn:day})],values,at),null);
 assert.equal(todayPriority([task('mine',{dueOn:day})],values,at).recordId,'mine');
 values.diary.reminders=[reminder('repeat',{repeat:'daily',ack:day})];assert.equal(todayPriority([],values,at),null);
 assert.equal(todayPriority([],values,Date.parse('2026-10-06T16:59:59Z')).reason,'Ngày mai · 18:00');
 assert.equal(todayPriority([],values,Date.parse('2026-10-06T17:00:00Z')).reason,'Hôm nay · 18:00');
 assert.equal(todayPriority([],values,at,{diary:{}}),null);
});
test('two imports of one plan resume independently, retain chosen steps, and never edit the source',()=>{
 const template=WORK_PLAN_TEMPLATES.find(row=>row.id==='home-rental');let number=0;const draft=taskTemplateDraft(template,[]);draft.rows[2].selected=false;
 const first=importTaskTemplate([],template,draft,{id:()=>String(++number),at:new Date(at)}),second=importTaskTemplate(first.items,template,{...taskTemplateDraft(template,[]),name:'Phòng mới của mình'},{id:()=>String(++number),at:new Date(at)});
 const rows=second.items.map(row=>row.id===first.items[0].id?{...row,done:true}:row),values=freeze(empty()),before=JSON.stringify(rows);freeze(rows);
 const resumes=todayResumes(rows,values,emptyChecklists(),at);assert.equal(resumes.length,2);assert.equal(new Set(resumes.map(row=>row.id)).size,2);
 const firstResume=resumes.find(row=>row.recordId===first.items[1].id);assert.deepEqual(firstResume.progress,{done:1,total:3});assert.equal(resumes[0].title,'Phòng mới của mình');assert.equal(JSON.stringify(rows),before);
 const features=todayFeatures(rows,values,emptyChecklists(),at);const feature=features.find(row=>row.key.startsWith('checkpoint:'));assert.equal(feature.action.recordId,'view-room');
 assert.equal(todayResumes(rows.map(row=>({...row,done:true})),values,emptyChecklists(),at).length,0);
});
test('checklist resumes only a partial current check and leaves surveys and dated preparation separate',()=>{
 let state=emptyChecklists();const check=CHECKLIST_TEMPLATES.find(row=>row.id==='day-start'),survey=CHECKLIST_TEMPLATES.find(row=>row.kind==='survey'),schedule=CHECKLIST_TEMPLATES.find(row=>row.kind==='event'||row.kind==='reminder');
 state=toggleChecklistItem(state,check,check.items[0].id,at,'check-run');state=answerChecklistItem(state,survey,survey.items[0].id,'no',at,'survey-run');state=toggleChecklistItem(state,schedule,schedule.items[0].id,at,'event-run');
 assert.deepEqual(todayResumes([],empty(),freeze(state),at).map(row=>row.recordId),['day-start']);assert.equal(todayResumes([],empty(),state,at+86400000).length,0);
 const old=CHECKLIST_TEMPLATES.find(row=>row.id==='weekly-reset'),legacy=toggleChecklistItem(emptyChecklists(),old,old.items[0].id,at,'legacy-run');
 assert.equal(todayResumes([],empty(),legacy,at)[0].title,old.title);assert.equal(todayResumes([],empty(),legacy,at)[0].source,'Danh sách đã lưu trước đây');
});
test('draft and partially decided packing survive resume without claiming a bill is unpaid',()=>{
 const values=empty();values.writing.draft='Lời riêng của mình';values.finance.updatedAt=at;values.finance.bill.lines=[{id:'line',title:'Bữa tối',amount:'120000',people:[]}];
 values.packing.updatedAt=at;values.packing.ready=false;values.packing.items=[{id:'keys',title:'Chìa khoá',active:true,state:'PACKED'},{id:'phone',title:'Điện thoại',active:true,state:'UNDECIDED'}];
 const before=JSON.stringify(values);freeze(values);const resumes=todayResumes([],values,emptyChecklists(),at);assert.deepEqual(resumes.map(row=>row.kind),['writing','packing']);assert.equal(resumes[1].recordId,'phone');assert.equal(JSON.stringify(values),before);
 const bill=todayFeatures([],values,emptyChecklists(),at).find(row=>row.key==='bill:saved');assert.equal(bill.title,'Bảng chia tiền đã lưu');assert.doesNotMatch(bill.value,/chưa trả|quá hạn|nợ/);
 assert.deepEqual(todayResumes([],values,emptyChecklists(),at,{writing:{},packing:{}}),[]);
});
test('meal suggestions use recorded meals or matched ingredients with preferences, without claiming completeness',()=>{
 const values=empty();values.pantry.meals=[{id:'mine',title:'Bữa tự chọn',day,status:'planned',ingredients:'',note:''},{id:'old',title:'Bữa hôm qua',day:'2026-10-05',status:'planned',ingredients:'',note:''}];
 values.pantry.items=[{id:'egg',title:'trứng',quantity:'2',place:'',expiry:'',used:false}];
 const features=todayFeatures([],freeze(values),emptyChecklists(),at),meal=features.find(row=>row.key==='meal:mine'),pantry=features.find(row=>row.key.startsWith('pantry:'));
 assert.equal(meal.title,'Bữa tự chọn');assert.equal(meal.action.recordId,'mine');assert.ok(pantry);
 const recipe=filterRecipes(RECIPES,values.pantry,{filter:'pantry',today:day})[0],inventory=recipeInventory(recipe,values.pantry,day);assert.ok(pantry.value.includes((recipe.ingredients.length-inventory.missing.length)+'/'+recipe.ingredients.length));assert.equal(reliefDestination(pantry.action.id).filter,'pantry');
 const avoided=structuredClone(values);avoided.pantry.avoid='trứng';assert.ok(!todayFeatures([],avoided,emptyChecklists(),at).some(row=>row.key.startsWith('pantry:')));
 assert.ok(todayFeatures([],values,emptyChecklists(),at,{pantry:{}}).every(row=>row.key.startsWith('idea:')));
 assert.ok(todayFeatures([],values,emptyChecklists(),at,{},false).every(row=>row.key.startsWith('idea:')));
});
