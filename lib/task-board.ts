import type {PaperNote} from './paper-note-types';
import {validPaperNote} from './paper-note.mjs';
import {validTaskPlan,validWalletLink} from './task-records.mjs';
import {TASK_HUB_APP_IDS,validTaskHubMeta,taskAllowsAutomaticAction} from './task-hub-records.mjs';
export type TaskPlanMeta={id:string;templateId:string;category:'home'|'meal'|'money'|'work'|'people'|'digital';name:string;outcome:string;step:number;total:number};
export type TaskHubMeta={stage:'intention'|'doing'|'waiting';app:string;waitingFor:string;updatedAt:number};
export type PersonalTask={id:string;text:string;createdAt:string;promoted:boolean;done:boolean;source?:string;notes?:string;dueOn?:string;completedAt?:number;deletedAt?:number;kind?:'note'|'idea';archivedAt?:number;paper?:PaperNote;plan?:TaskPlanMeta;hub?:TaskHubMeta;wallet?:{cycleId:string;lineId?:string}};
export type TaskFilter='active'|'today'|'later'|'done'|'trash'|'notes'|'ideas'|'archive';
export type TaskAction={type:'save';item:PersonalTask}|{type:'complete'|'reopen'|'promote'|'trash'|'restore'|'purge'|'park'|'unpark';id:string;at?:number}|{type:'start';id:string;app?:string;at?:number}|{type:'schedule';id:string;dueOn:string};
export type TaskUndo={id:string;before?:PersonalTask;after?:PersonalTask};
export {validTaskDate as validDay} from './task-records.mjs';
import {validTaskDate as validDay} from './task-records.mjs';
export function localDay(at=new Date()){return new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Ho_Chi_Minh',year:'numeric',month:'2-digit',day:'2-digit'}).format(at);}
export function shiftDay(day:string,amount:number){const d=new Date(`${day}T12:00:00Z`);d.setUTCDate(d.getUTCDate()+amount);return d.toISOString().slice(0,10);}
export function displayDay(day:string){const [year,month,date]=day.split('-');return `${date}/${month}/${year}`;}
export function isActionable(item:PersonalTask,today:string){return !item.deletedAt&&!item.archivedAt&&!item.done&&taskAllowsAutomaticAction(item)&&(!item.dueOn||item.dueOn<=today);}
export function filterTasks(items:PersonalTask[],filter:TaskFilter,today:string){
 return items.filter(i=>{
  if(filter==='trash')return !!i.deletedAt;
  if(i.deletedAt)return false;
  if(filter==='archive')return !!i.archivedAt;
  if(i.archivedAt)return false;
  if(filter==='notes')return !i.promoted;
  if(filter==='ideas')return !i.promoted&&i.kind==='idea';
  if(filter==='done')return i.done;
  if(i.done)return false;
  if(filter==='today')return !!i.dueOn&&i.dueOn<=today;
  if(filter==='later')return !!i.dueOn&&i.dueOn>today;
  return true;
 });
}
export function taskCapacity(items:PersonalTask[]){return items.length<=1000&&JSON.stringify(items).length<=140000;}
export function applyTaskAction(items:PersonalTask[],action:TaskAction):{items:PersonalTask[];undo:TaskUndo|null}{
 const id=action.type==='save'?action.item.id:action.id;
 const before=items.find(i=>i.id===id);let after:PersonalTask|undefined;
 if(action.type==='save'){
  if(!action.item.text.trim()||action.item.text.length>500||(action.item.notes?.length||0)>1000||(action.item.dueOn&&!validDay(action.item.dueOn))||(action.item.paper&&!validPaperNote(action.item.paper))||(action.item.plan&&!validTaskPlan(action.item.plan))||(action.item.hub&&!validTaskHubMeta(action.item.hub))||(action.item.wallet&&!validWalletLink(action.item.wallet)))throw new Error('Hãy kiểm tra nội dung và ngày dự kiến.');
  after={...action.item,text:action.item.text.trim()};if(!after.promoted){after.done=false;delete after.completedAt;}else if(!before?.promoted)delete after.archivedAt;
 }else{
  if(!before)return {items,undo:null};
  if(action.type==='purge'){if(!before.deletedAt)throw new Error('Chỉ xóa vĩnh viễn trong mục Đã xóa.');}
  else if(action.type==='start'){
   if(before.deletedAt||before.archivedAt||before.done)throw new Error('Mở lại hoặc khôi phục việc trước khi bắt đầu.');
   if(before.promoted&&taskAllowsAutomaticAction(before))return {items,undo:null};
   const at=action.at??Date.now(),app=before.hub?.app||action.app||'tasks';
   if(!Number.isSafeInteger(at)||at<=0||!TASK_HUB_APP_IDS.includes(app))throw new Error('Chưa thể bắt đầu việc này. Hãy mở lại để kiểm tra.');
   after={...before,promoted:true,hub:{stage:'doing',app,waitingFor:'',updatedAt:at}};
  }
  else if(action.type==='park'){if(before.deletedAt||before.done)throw new Error('Chỉ tạm cất việc còn đang giữ.');const at=action.at??Date.now();if(!Number.isFinite(at)||at<=0)throw new Error('Mốc tạm cất chưa hợp lệ.');after={...before,archivedAt:before.archivedAt||at};}
  else if(action.type==='unpark'){if(before.deletedAt)throw new Error('Khôi phục mục đã xoá trước khi mở lại.');after={...before};delete after.archivedAt;}
  else if(action.type==='trash')after={...before,deletedAt:action.at??Date.now()};
  else if(action.type==='restore'){after={...before};delete after.deletedAt;}
  else if(action.type==='promote')after={...before,promoted:true,archivedAt:undefined};
  else if(action.type==='complete')after={...before,promoted:true,done:true,completedAt:before.done?before.completedAt:(action.at??Date.now())};
  else if(action.type==='reopen'){after={...before,done:false};delete after.completedAt;}
  else if(action.type==='schedule'){if(action.dueOn&&!validDay(action.dueOn))throw new Error('Ngày dự kiến chưa hợp lệ.');after={...before,dueOn:action.dueOn,promoted:true};}
 }
 if(after&&JSON.stringify(after)===JSON.stringify(before))return {items,undo:null};
 const next=before?items.flatMap(i=>i.id===id?(after?[after]:[]):[i]):after?[after,...items]:items;
 if(!taskCapacity(next))throw new Error('Khay việc đã đầy. Hãy xuất dữ liệu rồi dọn mục Đã xóa.');
 return {items:next,undo:action.type==='purge'?null:{id,before,after}};
}
export function undoTaskAction(items:PersonalTask[],undo:TaskUndo){
 const current=items.find(i=>i.id===undo.id);
 if(JSON.stringify(current)!==JSON.stringify(undo.after))throw new Error('Việc này đã thay đổi. Mở chi tiết để kiểm tra trước.');
 const next=undo.before?(current?items.map(i=>i.id===undo.id?undo.before!:i):[undo.before,...items]):items.filter(i=>i.id!==undo.id);
 if(!taskCapacity(next))throw new Error('Chưa đủ chỗ để khôi phục việc này.');
 return next;
}
