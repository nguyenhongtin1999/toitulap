import {HOME_APP_NAME} from './app-names.mjs';
import {validTaskDate} from './task-records.mjs';
import {vietnamNow} from './quick-start.mjs';
import {RHYTHM_QUESTIONS,dayRhythm} from './day-rhythm.mjs';

export const ACTIVITY_LIMIT=240;
export const ACTIVITY_GROUPS=['pantry','shopping','packing','home','finance','diary'];
const kinds={pantry:['meal-eaten','water'],shopping:['bought'],packing:['packed','pack-ready'],home:['home-step','home-done'],finance:['paid'],diary:['reminder-seen']};
const object=v=>!!v&&typeof v==='object'&&!Array.isArray(v);
const text=(v,n)=>typeof v==='string'&&v.trim().length>0&&v.length<=n;
const stamp=v=>Number.isSafeInteger(v)&&v>=0&&v<=8640000000000000;
const dayAt=at=>vietnamNow(new Date(at)).day;
export const emptyActivity=()=>({version:1,events:[]});
export function validActivityLog(v,group){return object(v)&&Object.keys(v).every(k=>['version','events'].includes(k))&&v.version===1&&Array.isArray(v.events)&&v.events.length<=ACTIVITY_LIMIT&&new Set(v.events.map(e=>e?.id)).size===v.events.length&&v.events.every(e=>object(e)&&Object.keys(e).every(k=>['id','kind','ref','day','at'].includes(k))&&text(e.id,180)&&text(e.ref,120)&&kinds[group]?.includes(e.kind)&&validTaskDate(e.day)&&stamp(e.at)&&e.day<=dayAt(e.at));}
const hash=s=>{let h=2166136261;for(const c of s){h=Math.imul(h^c.charCodeAt(0),16777619);}return (h>>>0).toString(36);};
const houseRefs=home=>new Set(Object.entries(home?.os?.checks||{}).flatMap(([plan,steps])=>steps.map(step=>plan+'|'+hash(step))));

/** Attached to the same source record and same atomic save: source consent is never copied into Diary. */
export function withActivity(group,before,after,at){
 if(!ACTIVITY_GROUPS.includes(group)||!stamp(at))return {value:after,issue:''};
 const today=dayAt(at),old=validActivityLog(before?.activity,group)?before.activity:emptyActivity();
 let events=[...old.events];
 const added=[];
 const add=(kind,ref,day=today)=>{if(!text(ref,120)||!validTaskDate(day)||day>today)return;added.push({id:kind+':'+ref+':'+at,kind,ref,day,at});};
 const previous=(list,id)=>list?.find(row=>row.id===id);
 if(group==='pantry'){
  events=events.filter(e=>e.kind==='meal-eaten'?after.meals.some(row=>row.id===e.ref&&row.status==='eaten'&&row.day===e.day):after.os?.water.some(row=>row.id===e.ref&&row.day===e.day));
  for(const row of after.meals)if(row.status==='eaten'&&(previous(before.meals,row.id)?.status!=='eaten'||previous(before.meals,row.id)?.day!==row.day))add('meal-eaten',row.id,row.day);
  for(const row of after.os?.water||[])if(!previous(before.os?.water,row.id))add('water',row.id,row.day);
 }else if(group==='shopping'){
  events=events.filter(e=>after.items.some(row=>row.id===e.ref&&!row.deletedAt)&&(e.day!==today||after.items.some(row=>row.id===e.ref&&row.bought)));
  for(const row of after.items)if(row.bought&&!row.deletedAt&&!previous(before.items,row.id)?.bought)add('bought',row.id);
 }else if(group==='packing'){
  events=events.filter(e=>e.day!==today||(e.kind==='pack-ready'?after.ready:after.items.some(row=>row.id===e.ref&&row.active&&row.state==='PACKED')));
  for(const row of after.items)if(row.active&&row.state==='PACKED'&&previous(before.items,row.id)?.state!=='PACKED')add('packed',row.id);
  if(after.ready&&!before.ready)add('pack-ready','ready');
 }else if(group==='home'){
  const oldRefs=houseRefs(before),newRefs=houseRefs(after);
  events=events.filter(e=>e.day!==today||(e.kind==='home-step'?newRefs.has(e.ref):after.sessions[e.ref]?.done));
  for(const ref of newRefs)if(!oldRefs.has(ref))add('home-step',ref);
  for(const [ref,row] of Object.entries(after.sessions))if(row.done&&!before.sessions[ref]?.done)add('home-done',ref);
 }else if(group==='finance'){
  events=events.filter(e=>after.lines.some(row=>row.id===e.ref)&&(e.day!==today||after.lines.some(row=>row.id===e.ref&&row.paid)));
  for(const row of after.lines)if(row.paid&&row.kind==='expense'&&!previous(before.lines,row.id)?.paid)add('paid',row.id);
 }else if(group==='diary'){
  events=events.filter(e=>after.reminders.some(row=>row.id===e.ref));
  for(const row of after.reminders)if(row.ack&&row.ack!==previous(before.reminders,row.id)?.ack&&previous(before.reminders,row.id))add('reminder-seen',row.id,today);
 }
 // A retry of the same commit is idempotent. An undo today removes today's mark, not earlier days.
 const fresh=added.filter(e=>!events.some(old=>old.id===e.id));
 if(events.length+fresh.length>ACTIVITY_LIMIT)return {value:{...after,...(old.events.length?{activity:{version:1,events}}:{})},issue:'Lịch sử hoạt động của công cụ đã đầy. Thay đổi vẫn được lưu; lần này chưa được thêm vào Nhật ký. Tải bản sao và chọn xoá bản ghi không cần trong Nhật ký.'};
 if(!events.length&&!fresh.length&&!before.activity)return {value:after,issue:''};
 return {value:{...after,activity:{version:1,events:[...fresh,...events]}},issue:''};
}
export function deleteActivityEvent(log,group,id,baseline){
 if(!validActivityLog(log,group))throw new Error('Chưa đọc được lịch sử công cụ.');
 const row=log.events.find(e=>e.id===id);
 if(!row||JSON.stringify(row)!==baseline)throw new Error('Bản ghi đã thay đổi. Xem lại trước khi xoá.');
 return {...log,events:log.events.filter(e=>e.id!==id)};
}
export function activityPart(at){const h=Number(vietnamNow(new Date(at)).time.slice(0,2));return h<6?'overnight':h<11?'morning':h<14?'noon':h<19?'afternoon':'evening';}
const mealPart={sang:'morning',trua:'noon',toi:'evening',phu:'day'};
const questionPart={breakfast:'morning',lunch:'noon',dinner:'evening','sleep-quality':'day','sleep-duration':'day',workday:'day',rest:'noon',movement:'day','evening-actual':'evening'};
const questionNames={breakfast:'Bữa sáng',lunch:'Bữa trưa',dinner:'Bữa tối','sleep-quality':'Giấc ngủ gần nhất','sleep-duration':'Khoảng thời lượng ngủ',workday:'Nhịp học / làm',rest:'Khoảng nghỉ',movement:'Cách di chuyển','evening-actual':'Buổi tối'};

/** Uses only a real per-record date or explicit confirmation. updatedAt/dueOn/opens are not activity. */
/** @param {*} values @param {*} tasks @param {*} checklists @param {number} at @param {*} conflicts
 * @returns {import('./day-activity-types').DayActivityRow[]} */
export function activityRows(values,tasks=[],checklists=null,at=Date.now(),conflicts={}){
 const rows=[],today=dayAt(at),seen=new Set();
 const push=row=>{if(validTaskDate(row.day)&&row.day<=today&&!seen.has(row.id)){seen.add(row.id);rows.push(row);}};
 for(const group of ACTIVITY_GROUPS){
  const value=values[group];if(!value||conflicts[group]||!validActivityLog(value.activity,group))continue;
  for(const event of value.activity.events){
   if(event.at>at)continue;
   let title='',detail='',category='',app='',kind='activity',recordId;
   const find=(list)=>list?.find(row=>row.id===event.ref);
   if(event.kind==='meal-eaten'){const meal=find(value.meals);title=meal?.title||'Một bữa đã ghi ăn rồi';detail='Đã ghi “ăn rồi” trong Thực đơn';category='Bữa ăn';app='meal';kind=meal?'meal':'activity';recordId=meal?.id;}
   if(event.kind==='water'){const water=find(value.os?.water);title=water?`Đã ghi ${water.ml} ml nước`:'Đã ghi một lần uống nước';detail='Lượng nước bạn tự ghi';category='Nước uống';app='meal';}
   if(event.kind==='bought'){title=find(value.items)?.title||'Một món trong danh sách mua';detail='Đã đánh dấu mua trong Mua sắm';category='Mua sắm';app='shopping';}
   if(event.kind==='packed'){const item=find(value.items);title=item?.title||'Một món đồ mang theo';detail='Đã đánh dấu xếp trong Soạn đồ';category='Soạn đồ';app='pack';kind=item?'packing':'activity';recordId=item?.id;}
   if(event.kind==='pack-ready'){title='Đã xác nhận đủ đồ để đi';detail='Xác nhận của bạn trong Soạn đồ';category='Soạn đồ';app='pack';}
   if(event.kind==='home-step'||event.kind==='home-done'){title=event.kind==='home-step'?`Đã đánh dấu một bước ${HOME_APP_NAME}`:`Đã xác nhận xong một góc ${HOME_APP_NAME}`;detail='Từ bước bạn tự đánh dấu';category=HOME_APP_NAME;app='homecare';}
   if(event.kind==='paid'){const line=find(value.lines);title=line?.title||'Một khoản đã ghi trả';detail='Đã đánh dấu trả trong Ví';category='Ví';app='money';kind=line?'payment':'activity';recordId=line?.id;}
   if(event.kind==='reminder-seen'){const reminder=find(value.reminders);title=reminder?.title||'Đã xem một lời nhắc';detail='Đã xem trong Lịch · không xác nhận việc đã làm';category='Lịch';app='calendar';kind=reminder?'reminder':'activity';recordId=reminder?.id;}
   const historical=dayAt(event.at)!==event.day;
   push({id:'event:'+group+':'+event.id,day:event.day,title,detail,category,app,kind,recordId,at:event.at,part:historical?'day':activityPart(event.at),origin:'app',group,eventId:event.id});
  }
 }
 if(!conflicts.pantry){
  const pantry=values.pantry;
  for(const meal of pantry?.meals||[])if(meal.status==='eaten'&&!rows.some(row=>row.group==='pantry'&&row.day===meal.day&&pantry.activity?.events.find(e=>e.id===row.eventId)?.ref===meal.id))push({id:'meal:'+meal.id,day:meal.day,title:meal.title,detail:'Bạn đã ghi “ăn rồi” · chưa có giờ ghi nhận',category:'Bữa ăn',origin:'app',part:mealPart[meal.slot]||'day',at:null,app:'meal',kind:'meal',recordId:meal.id});
  for(const water of pantry?.os?.water||[])if(!rows.some(row=>row.group==='pantry'&&row.day===water.day&&pantry.activity?.events.find(e=>e.id===row.eventId)?.ref===water.id))push({id:'water:'+water.id,day:water.day,title:`Đã ghi ${water.ml} ml nước`,detail:'Lượng bạn đã ghi · chưa có giờ ghi nhận',category:'Nước uống',origin:'app',part:'day',at:null,app:'meal',kind:'activity'});
 }
 for(const task of tasks)if(task.promoted&&task.done&&!task.deletedAt&&stamp(task.completedAt)&&task.completedAt<=at)push({id:'task:'+task.id,day:dayAt(task.completedAt),title:task.text,detail:'Đã đánh dấu hoàn thành trong Việc',category:'Việc',origin:'app',part:activityPart(task.completedAt),at:task.completedAt,app:'tasks',kind:'task',recordId:task.id});
 for(const run of checklists?.runs||[]){const reviewedAt=run.reviewedAt??run.confirmedAt,reviewed=run.reviewedAt!==undefined?run.items.every(item=>run.kind==='survey'?item.done&&['yes','no','skip'].includes(item.answer):item.state?item.state!=='unchecked':item.done):run.items.every(item=>item.done);if(run.items.length&&reviewed&&stamp(reviewedAt)&&reviewedAt<=at)push({id:'checklist:'+run.id,day:dayAt(reviewedAt),title:run.title,detail:run.kind==='survey'?'Đã trả lời các câu trong Checklist':'Đã xem các mục trong Checklist; việc thực tế được theo dõi riêng',category:run.kind==='survey'?'Khảo sát':'Checklist',origin:'app',part:activityPart(reviewedAt),at:reviewedAt,app:'today',kind:run.kind==='survey'?'survey-step':'checklist',recordId:run.context?run.id:run.templateId});}
 if(!conflicts.packing)for(const trip of values.packing?.trips||[])if(stamp(trip.savedAt)&&trip.savedAt<=at)push({id:'trip:'+trip.id,day:dayAt(trip.savedAt),title:trip.name,detail:'Đã cất một bản danh sách Soạn đồ',category:'Soạn đồ',origin:'app',part:activityPart(trip.savedAt),at:trip.savedAt,app:'pack',kind:'activity'});
 if(!conflicts.diary)for(const answer of dayRhythm(values.diary?.rhythm).answers){
  if(answer.answer==='skip'||answer.at>at||!Object.hasOwn(questionPart,answer.question))continue;
  const question=RHYTHM_QUESTIONS.find(q=>q.id===answer.question),label=question?.options.find(([id])=>id===answer.answer)?.[1];
  if(!label)continue;
  push({id:'answer:'+answer.day+':'+answer.question,day:answer.day,title:questionNames[answer.question]+': '+label,detail:answer.food||'Thông tin bạn tự xác nhận',category:answer.question.includes('sleep')?'Giấc ngủ':['breakfast','lunch','dinner'].includes(answer.question)?'Bữa ăn':'Nhịp sống',origin:'confirmed',part:questionPart[answer.question],at:answer.at,app:'journal',kind:'answer',question:answer.question});
 }
 return rows.sort((a,b)=>a.day.localeCompare(b.day)||(a.at??0)-(b.at??0)||a.id.localeCompare(b.id));
}
export function activityDays(rows,entries=[]){return new Set([...rows.map(row=>row.day),...entries.map(row=>row.day)]);}
