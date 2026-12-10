// Hôm nay theo mẫu Bento Sống (ScreenBench · Color Bento & Soft Wallet, MIT © 2026 ScreenBench).
// Chỉ đọc dữ liệu người dùng đã lưu cho hôm nay; không đoán thêm mốc, số liệu hay tên nào.
import {RHYTHM_PHASES} from './day-rhythm.mjs';
import {todayDay,todayReminders} from './today-view.mjs';
import {todayTasks,remindersOnDay} from './workspace-view.mjs';

const WEEKDAYS=['T2','T3','T4','T5','T6','T7','CN'];
const shift=(day,n)=>{const d=new Date(day+'T12:00:00Z');d.setUTCDate(d.getUTCDate()+n);return d.toISOString().slice(0,10);};
const clock=m=>String(Math.floor(m/60)%24).padStart(2,'0')+':'+String(m%60).padStart(2,'0');
const span=minutes=>minutes>=60?Math.floor(minutes/60)+' giờ'+(minutes%60?' '+(minutes%60)+' phút':''):minutes+' phút';

/** Dải 7 ngày từ thứ Hai của tuần này; mỗi ngày đếm lời nhắc đang bật.
 * @param {import('./everyday').Reminder[]} reminders @param {string} today */
export function weekStrip(reminders,today){
 const back=(new Date(today+'T12:00:00Z').getUTCDay()+6)%7,start=shift(today,-back);
 return WEEKDAYS.map((label,i)=>{const day=shift(start,i);return {day,label,number:Number(day.slice(8,10)),today:day===today,marks:remindersOnDay(reminders,day).length};});
}

/** Khối Đang diễn ra: khung giờ hiện tại theo giờ Việt Nam. Chỉ tính phần đã qua khi khung có giờ đầu, giờ cuối rõ ràng.
 * @param {{phase:string,clockPhase:string,minute:number,label:string,range:string}} context @param {string|null} [preview] */
export function nowPhase(context,preview=null){
 const part=!preview&&context.phase===context.clockPhase?RHYTHM_PHASES.find(row=>row.id===context.clockPhase):null;
 if(!part)return {title:context.label,detail:context.range,progress:null,preview:!!preview};
 const left=part.to-context.minute;
 return {title:context.label,detail:clock(part.from)+' – '+(part.to===1440?'24:00':clock(part.to))+' · còn '+span(left),progress:Math.round((context.minute-part.from)/(part.to-part.from)*100),preview:false};
}

/** Hôm nay cần: thói quen, việc của hôm nay và nước (khi đã đặt mục tiêu). Việc không có ngày đã chọn cho hôm nay vẫn tính như danh sách Việc.
 * @param {{habits:{doneToday:boolean}[],items:import('./task-board').PersonalTask[],today:string,waterMl:number,waterGoal:number|null}} input */
export function todayNeeds({habits,items,today,waterMl,waterGoal}){
 const pending=todayTasks(items,today).length;
 const finished=items.filter(item=>item.done&&!item.deletedAt&&!item.archivedAt&&Number.isFinite(item.completedAt)&&todayDay(item.completedAt)===today).length;
 const water=waterGoal&&waterGoal>0?[waterMl>=waterGoal]:[];
 const done=habits.filter(h=>h.doneToday).length+finished+water.filter(Boolean).length;
 return {done,total:habits.length+pending+finished+water.length,pending,finished};
}

/** Lời nhắc kế tiếp của hôm nay: lời nhắc đã tới giờ mà chưa xem đứng trước, rồi tới lời nhắc sắp tới.
 * @param {import('./everyday').Reminder[]} reminders @param {number} at */
export function nextReminder(reminders,at){
 const day=todayDay(at);
 const row=todayReminders(reminders,at).filter(r=>r.occurrence===day).sort((a,b)=>a.time.localeCompare(b.time)||a.title.localeCompare(b.title,'vi'))[0];
 return row?{id:row.id,title:row.title,time:row.time,occurrence:row.occurrence,past:row.at<=at}:null;
}
