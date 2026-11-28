import {CHECKLIST_TEMPLATES} from '../content/checklist-catalog.mjs';
import {TODAY_FEATURES,type TodayFeature} from '../content/today-content.ts';
import {WORK_PLAN_TEMPLATES} from '../content/work-plans.ts';
import {RECIPES} from '../content/meal-catalog.ts';
import {checklistDisplay,checklistPurpose,planCheckpoint} from './checklist-purpose.mjs';
import {currentChecklistRuns,currentChecklistRun,checklistProgress,checklistReviewLabel,checklistRunIsComplete,validChecklistRecord} from './checklists.mjs';
import {filterRecipes,recipeInventory} from './meal-os.mjs';
import {todayReminders} from './today-view.mjs';
import {vietnamNow} from './quick-start.mjs';
import {taskPlanMeta} from './task-plan-view.ts';
import type {PersonalTask} from './task-board';
import type {LifeValues} from './life-tools';
import type {DayAction} from '../components/day-action-view';

type Conflicts=Partial<Record<keyof LifeValues,unknown>>;
/** Read only. A plan retains its own ID, chosen steps and original wording. */
export function todayResumes(items:PersonalTask[],values:LifeValues,checklists:unknown,at:number,conflicts:Conflicts={}):DayAction[]{
 const result:DayAction[]=[],seen=new Set<string>();
 for(const item of items){
  if(!item.promoted||item.done||item.deletedAt||item.archivedAt)continue;
  const meta=taskPlanMeta(item),key=meta?.id||item.id;if(seen.has(key))continue;seen.add(key);
  const members=meta?items.filter(row=>row.promoted&&!row.deletedAt&&taskPlanMeta(row)?.id===meta.id):[item];
  const next=members.filter(row=>!row.done&&!row.archivedAt).sort((a,b)=>(taskPlanMeta(a)?.step||0)-(taskPlanMeta(b)?.step||0))[0];if(!next)continue;
  result.push({id:'today:task:'+key,kind:'task',recordId:next.id,appId:'tasks',title:meta?.name||next.text,reason:meta?'Bước tiếp: '+next.text:'Việc bạn đã chọn giữ',label:meta?'Tiếp kế hoạch':'Mở việc',source:'Việc của tôi',progress:{done:members.filter(row=>row.done).length,total:members.length}});
 }
 if(validChecklistRecord(checklists)){
  const state=checklists as {custom:typeof CHECKLIST_TEMPLATES;runs:any[]};
  for(const template of [...CHECKLIST_TEMPLATES.map(checklistDisplay),...state.custom]){
   if(checklistPurpose(template)==='survey')continue;
   for(const run of currentChecklistRuns(state,template,at)){
    if(checklistPurpose(template)==='schedule'&&!run.context)continue;
    if(checklistRunIsComplete(run)||!run.context&&!checklistProgress(run,template).reviewed)continue;
    const done=checklistProgress(run,template).done;
    result.push({id:'today:check:'+run.id,kind:'checklist',recordId:template.id,...(run.context?{checklistRunId:run.id}:{}),appId:'checklist',title:run.title,reason:checklistReviewLabel(run,template),label:'Tiếp lượt kiểm tra',source:checklistPurpose(template)==='plan'?'Danh sách đã lưu trước đây':'Checklist',progress:{done,total:run.items.length}});
   }
  }
 }
 if(!conflicts.writing&&values.writing.draft.trim())result.push({id:'today:writing',kind:'writing',appId:'message',title:'Lời nhắn đang soạn',reason:'Bản nháp của bạn vẫn được giữ',label:'Tiếp bản nháp',source:'Soạn lời'});
 const pack=values.packing,active=pack.items.filter(item=>item.active),pending=active.find(item=>['UNDECIDED','NEEDS_PREP','WAITING'].includes(item.state));
 if(!conflicts.packing&&pack.updatedAt>0&&pending&&active.some(item=>item.state!=='UNDECIDED'))result.push({id:'today:packing',kind:'packing',appId:'pack',recordId:pending.id,title:pack.title||'Danh sách đồ đang soạn',reason:pending.title,label:'Tiếp danh sách đồ',source:'Soạn đồ'});
 return result;
}

/** Only near appointments or dates explicitly chosen by the user enter this slot. */
export function todayPriority(items:PersonalTask[],values:LifeValues,at:number,conflicts:Conflicts={}):DayAction|null{
 const clock=vietnamNow(new Date(at));
 if(!conflicts.diary){
  const next=todayReminders(values.diary.reminders,at).find(row=>row.occurrence===clock.day||!row.due&&row.at<=at+86400000);
  if(next)return {id:'today:reminder:'+next.id+':'+next.occurrence,kind:'reminder',appId:'calendar',recordId:next.id,title:next.title,reason:(next.occurrence===clock.day?'Hôm nay':'Ngày mai')+' · '+next.time,label:'Xem lịch hẹn',source:'Mốc bạn đã lưu'};
 }
 const task=items.find(row=>row.promoted&&!row.done&&!row.deletedAt&&!row.archivedAt&&row.dueOn===clock.day);
 return task?{id:'today:date:'+task.id,kind:'task',appId:'tasks',recordId:task.id,title:task.text,reason:'Ngày bạn đã chọn: hôm nay',label:'Xem phần chuẩn bị',source:'Mốc bạn đã lưu'}:null;
}

export function todayFeatures(items:PersonalTask[],values:LifeValues,checklists:unknown,at:number,conflicts:Conflicts={},useHistory=true):TodayFeature[]{
 const now=new Date(at),clock=vietnamNow(now),personal:TodayFeature[]=[];
 const make=(key:string,base:number,patch:Partial<TodayFeature>)=>({...TODAY_FEATURES[base],...patch,key});
 if(useHistory){
  if(!conflicts.pantry){
   const meal=values.pantry.meals.find(row=>row.day===clock.day&&row.status==='planned');
   if(meal){const recipe=RECIPES.find(row=>row.id===meal.recipeId);personal.push(make('meal:'+meal.id,0,{title:meal.title,value:'Bữa bạn đã chọn vẫn ở đây. Mở lại công thức hoặc điều chỉnh khi cần.',reason:'Từ Thực đơn · Bữa đã lưu hôm nay',label:'Xem bữa đã chọn',...(recipe?.image?{photo:recipe.image,alt:'Ảnh minh hoạ '+recipe.title}:{}),action:{id:'today:meal:'+meal.id,kind:'meal',appId:'meal',recordId:meal.id,title:meal.title,label:'Xem bữa đã chọn',reason:'',source:'Thực đơn'}}));}
   const pantry=values.pantry.items.filter(row=>!row.used);
   const recipes=filterRecipes(RECIPES,values.pantry,{filter:'pantry',today:clock.day}) as typeof RECIPES;
   if(pantry.length&&recipes.length){const recipe=recipes[0],inventory=recipeInventory(recipe,values.pantry,clock.day),have=recipe.ingredients.length-inventory.missing.length;personal.push(make('pantry:'+recipe.id,0,{title:'Đồ đang có, nấu món gì?',value:recipe.title+' khớp '+have+'/'+recipe.ingredients.length+' loại nguyên liệu đã ghi. Xem phần còn thiếu trước khi chọn.',reason:'Từ Tủ lạnh · '+pantry.length+' nguyên liệu đã ghi',label:'Xem món hợp đồ đang có',photo:recipe.image||'/meal-assets/produce.webp',alt:recipe.image?'Ảnh minh hoạ '+recipe.title:'Nguyên liệu tại sạp chợ',action:{id:'relief:feature:pantry',kind:'relief',appId:'meal',title:'Món hợp đồ đã ghi',label:'Xem món hợp đồ đang có',reason:'',source:'Tủ lạnh'}}));}
  }
  const resumes=todayResumes(items,values,checklists,at,conflicts);
  for(const resume of resumes.filter(row=>row.kind==='task')){
   const task=items.find(row=>row.id===resume.recordId),meta=task&&taskPlanMeta(task),template=meta&&WORK_PLAN_TEMPLATES.find(row=>row.id===meta.templateId);
   if(!meta||template?.outcome!==meta.outcome)continue;
   const checkpoint=planCheckpoint(meta.templateId,meta.step);if(!checkpoint)continue;
   const check=CHECKLIST_TEMPLATES.find(row=>row.id===checkpoint.id);if(!check)continue;
   const run=validChecklistRecord(checklists)?currentChecklistRun(checklists,check,at):null;if(checklistRunIsComplete(run))continue;
   personal.push(make('checkpoint:'+meta.id+':'+meta.step,4,{title:checkpoint.label,value:'Một lượt rà những điều dễ sót cho bước “'+task!.text+'”.',reason:'Từ kế hoạch · '+meta.name,label:'Mở checklist',tag:'Rà trước khi quyết định',sticker:'work',action:{id:'today:checkpoint:'+meta.id,kind:'checklist',appId:'checklist',recordId:checkpoint.id,title:checkpoint.label,label:'Mở checklist',reason:'',source:'Checklist'}}));
  }
  if(!conflicts.writing&&values.writing.draft.trim())personal.push(make('writing:draft',4,{title:'Lời nhắn vẫn đang ở đây',value:'Mở lại bản nháp, sửa cho đúng ý rồi sao chép khi muốn.',reason:'Từ Soạn lời · Bản nháp đã lưu',label:'Tiếp bản nháp',tag:'Không phải viết lại',sticker:'words',tone:'pink',action:{id:'today:writing',kind:'writing',appId:'message',title:'Lời nhắn đang soạn',label:'Tiếp bản nháp',reason:'',source:'Soạn lời'}}));
  const billRows=values.finance.bill.lines.filter(row=>row.title.trim()||row.amount.trim());
  if(!conflicts.finance&&values.finance.updatedAt>0&&billRows.length)personal.push(make('bill:saved',2,{title:'Bảng chia tiền đã lưu',value:billRows.length+' khoản đang có trong bảng. Mở lại để đối chiếu phần của mỗi người.',reason:'Từ Ví · Bảng chia tiền của bạn',label:'Xem bảng chia tiền',action:{id:'relief:tool:bill',kind:'relief',appId:'money',title:'Bảng chia tiền đã lưu',label:'Xem bảng chia tiền',reason:'',source:'Ví'}}));
 }
 const number=Math.floor(Date.parse(clock.day+'T00:00:00Z')/86400000),hour=Number(clock.time.slice(0,2)),offset=(number+(hour<10?0:hour<16?1:2))%TODAY_FEATURES.length;
 const general=[...TODAY_FEATURES.slice(offset),...TODAY_FEATURES.slice(0,offset)];
 return [...personal,...general];
}
