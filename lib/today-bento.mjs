// Hôm nay theo mẫu Ví (Bento Sống, ScreenBench · Color Bento & Soft Wallet, MIT © 2026 ScreenBench).
// Chỉ đọc lời nhắc và việc người dùng đã lưu cho hôm nay; không đoán thêm mốc nào, không ghi gì.
import {RHYTHM_PHASES,rhythmContext} from './day-rhythm.mjs';
import {todayDay,todayReminders} from './today-view.mjs';
import {todayTasks} from './workspace-view.mjs';

const minute=time=>Number(time.slice(0,2))*60+Number(time.slice(3,5));
const dm=day=>`${Number(day.slice(8,10))}/${Number(day.slice(5,7))}`;

/** Lời nhắc hôm nay của một người, mỗi lần xuất hiện một dòng, theo giờ. */
function remindersToday(reminders,at){
 const day=todayDay(at);
 return todayReminders(reminders,at).filter(row=>row.occurrence===day).sort((a,b)=>a.time.localeCompare(b.time)||a.title.localeCompare(b.title,'vi'));
}

/** Cột nhịp 24 giờ: mỗi khung giờ một cột. Cột chỉ cao lên theo số lời nhắc đã lưu trong khung đó; không có lời nhắc thì mọi cột bằng nhau.
 * @param {import('./everyday').Reminder[]} reminders @param {import('./day-rhythm-types').DayRhythm} rhythm @param {number} at
 * @param {string|null} [preview] @param {number} [min] @param {number} [max]
 * @returns {{bars:{id:string,short:string,label:string,sample:string,count:number,height:number,now:boolean,selected:boolean}[],total:number,current:string,selected:string}} */
export function rhythmBars(reminders,rhythm,at,preview=null,min=40,max=100){
 const context=rhythmContext(at,rhythm,null),rows=remindersToday(reminders,at);
 const counts=new Map(RHYTHM_PHASES.map(part=>[part.id,0]));
 for(const row of rows){const m=minute(row.time),part=RHYTHM_PHASES.find(p=>m>=p.from&&m<p.to);if(part)counts.set(part.id,counts.get(part.id)+1);}
 const top=Math.max(0,...counts.values()),selected=preview&&counts.has(preview)?preview:context.clockPhase;
 return {bars:RHYTHM_PHASES.map(part=>({id:part.id,short:part.short,label:part.label,sample:part.sample,count:counts.get(part.id),height:top?Math.round(min+(max-min)*counts.get(part.id)/top):min,now:part.id===context.clockPhase,selected:part.id===selected})),total:rows.length,current:context.clockPhase,selected};
}

/** Trước mắt: lời nhắc của hôm nay theo giờ, rồi việc đã chọn ngày hôm nay hoặc đã qua ngày đã chọn.
 * Việc không có ngày, việc đã xong, đã xoá hay đã cất không vào đây. */
/** @param {import('./task-board').PersonalTask[]} items @param {import('./everyday').Reminder[]} reminders @param {number} at @param {number} [max] */
export function dueToday(items,reminders,at,max=3){
 const day=todayDay(at);
 const rows=[
  ...remindersToday(reminders,at).map(row=>({id:'reminder:'+row.id+':'+row.occurrence,kind:'reminder',recordId:row.id,title:row.title,badge:row.time,note:row.at<=at?'Đã tới giờ':'',late:false})),
  ...todayTasks(items,day).filter(task=>task.dueOn).map(task=>({id:'task:'+task.id,kind:'task',recordId:task.id,title:task.text,badge:task.dueOn===day?'Nay':dm(task.dueOn),note:task.dueOn<day?'Đã qua ngày bạn chọn':'Ngày bạn đã chọn',late:task.dueOn<day})),
 ];
 return {rows:rows.slice(0,max),total:rows.length,tasks:todayTasks(items,day).length,reminders:rows.filter(row=>row.kind==='reminder').length};
}
