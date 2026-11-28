import {homeAppSourceLabel} from './app-names.mjs';
import {filterTasks,displayDay} from './task-board.ts';
import {paperNoteText} from './paper-note.mjs';
const fold=value=>value.normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[đĐ]/g,'d').toLocaleLowerCase('vi-VN');

/** Captured thoughts stay separate from work the user has explicitly chosen.
 * @param {import('./task-board').PersonalTask[]} items @param {import('./task-board').TaskFilter} filter @param {boolean} notes */
export function taskBoardSource(items,filter,notes=false){
 return notes||['notes','ideas','archive','trash'].includes(filter)?items:items.filter(item=>item.promoted);
}
/** Reading and focusing never edit, promote, reschedule or delete the underlying work.
 * @param {{items:import('./task-board').PersonalTask[],filter:import('./task-board').TaskFilter,today:string,notes?:boolean,query?:string,focusId?:string|null,limit?:number}} options */
export function taskBoardView({items,filter,today,notes=false,query='',focusId=null,limit=8}){
 const all=filterTasks(taskBoardSource(items,filter,notes),filter,today).filter(item=>fold(`${item.text} ${item.paper?paperNoteText(item.paper):item.notes||''} ${homeAppSourceLabel(item.source)||''} ${item.plan?.name||''} ${item.plan?.outcome||''}`).includes(fold(query)));
 if(!notes&&['active','today','later'].includes(filter))all.sort((a,b)=>(a.dueOn||'9999').localeCompare(b.dueOn||'9999'));
 const focused=focusId?all.find(item=>item.id===focusId):null;
 const count=Number.isInteger(limit)?Math.max(1,Math.min(1000,limit)):8;
 return {rows:focused?[focused]:all.slice(0,count),total:all.length,more:focused?0:Math.max(0,all.length-count),focused:!!focused};
}
/** @param {import('./task-board').PersonalTask} item @param {string} today */
export function taskDateLabel(item,today){
 if(!item.dueOn)return 'Chưa chọn ngày';
 return item.dueOn===today?'Ngày bạn chọn: hôm nay':`Ngày bạn chọn: ${displayDay(item.dueOn)}`;
}
