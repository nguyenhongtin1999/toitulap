import {todayDay,todayReminders} from './today-view.mjs';

const DAY=86400000,WEEKDAY=['CN','T2','T3','T4','T5','T6','T7'];

/** Nhãn ngày giờ dễ đọc cho một mốc: "Hôm nay · 18:00", "Ngày mai · 07:30", "T2 14/12 · 09:00".
 * @param {string} day YYYY-MM-DD @param {string} time HH:MM @param {number} now */
export function markWhen(day,time,now){
  const at=time?` · ${time}`:'';
  if(day===todayDay(now))return 'Hôm nay'+at;
  if(day===todayDay(now+DAY))return 'Ngày mai'+at;
  const d=new Date(day+'T12:00:00+07:00');
  if(Number.isNaN(d.getTime()))return (day||'Chưa đặt ngày')+at;
  return `${WEEKDAY[d.getUTCDay()]} ${d.getUTCDate()}/${d.getUTCMonth()+1}`+at;
}

/** Việc chưa xong đã đặt ngày. Lịch nhỏ hiện cùng lời nhắc, sớm nhất trước; việc vẫn sửa và đánh dấu ở app Việc.
 * @template {{promoted:boolean,done:boolean,deletedAt?:number,archivedAt?:number,dueOn?:string}} T
 * @param {readonly T[]} tasks @returns {T[]} */
export const datedTasks=tasks=>tasks.filter(t=>t.promoted&&!t.done&&!t.deletedAt&&!t.archivedAt&&!!t.dueOn).sort((a,b)=>(a.dueOn||'').localeCompare(b.dueOn||''));

/** Mốc có ngày để Bản tin ở Hôm nay đếm cùng hạn chót: việc chưa xong đã đặt ngày và lời nhắc. Lời nhắc lặp mỗi ngày là
 *  thói quen, không phải hạn chót.
 * @param {{reminders:import('./everyday').Reminder[],tasks:readonly import('./task-board').PersonalTask[],now:number}} input
 * @returns {{kind:'task'|'reminder',id:string,title:string,day:string}[]} */
export const dayMarks=({reminders,tasks,now})=>[
 ...datedTasks(tasks).map(t=>({kind:/** @type {const} */('task'),id:t.id,title:t.text,day:t.dueOn||''})),
 ...todayReminders(reminders.filter(r=>r.active&&r.repeat!=='daily'),now).map(r=>({kind:/** @type {const} */('reminder'),id:r.id,title:r.title,day:r.occurrence})),
];

/** Thẻ "mốc gần nhất" trên Lịch nhỏ đời sống: lời nhắc đến giờ, rồi lời nhắc hoặc việc có ngày gần nhất, rồi nhắc riêng chưa đặt giờ.
 * @param {{reminders:import('./everyday').Reminder[],custom?:string[],tasks?:readonly import('./task-board').PersonalTask[],now:number}} input
 * @returns {{title:string,when:string,due:boolean,more:number,reminderId?:string,taskId?:string}|null} */
export function nextCalendarMark({reminders,custom=[],tasks=[],now}){
  const schedule=todayReminders(reminders.filter(r=>r.active),now),dated=datedTasks(tasks),total=schedule.length+dated.length+custom.length;
  const first=schedule[0],today=todayDay(now),task=dated.find(t=>(t.dueOn||'')>=today)||dated.at(-1);
  // Cùng một ngày thì lời nhắc có giờ đứng trước; việc đã qua ngày chỉ hiện khi không còn mốc nào phía trước.
  if(first&&(first.due||!task||(task.dueOn||'')<today||first.occurrence<=(task.dueOn||'')))return {title:first.title,when:markWhen(first.occurrence,first.time,now),due:first.due,more:total-1,reminderId:first.id};
  if(task)return {title:task.text,when:markWhen(task.dueOn||'','',now)+((task.dueOn||'')<today?' · Việc chưa xong':' · Việc'),due:false,more:total-1,taskId:task.id};
  if(custom[0])return {title:custom[0],when:'Chưa đặt giờ',due:false,more:total-1};
  return null;
}

/** Gợi ý một việc nhỏ cho thẻ thứ hai của Lịch nhỏ đời sống, tự chuyển lần lượt. Mỗi gợi ý một màu biểu tượng;
 *  "Dọn một điểm chạm" không đứng đầu. `app` là ứng dụng mở khi bấm.
 *  @type {ReadonlyArray<{id:string,title:string,note:string,icon:string,tone:string,app:string}>} */
export const CALENDAR_IDEAS=Object.freeze([
 {id:'tomorrow-bag',title:'Soạn đồ cho sáng mai',note:'5 phút',icon:'basket',tone:'blue',app:'today'},
 {id:'dinner',title:'Cứu bữa tối nay',note:'10 phút',icon:'pot',tone:'coral',app:'meal'},
 {id:'water',title:'Uống nước và ngồi lại',note:'1 phút',icon:'droplets',tone:'mint',app:'today'},
 {id:'spend',title:'Ghi chi và chia khoản',note:'8 phút',icon:'wallet',tone:'violet',app:'money'},
 {id:'keys',title:'Soạn chìa khóa cho mai',note:'3 phút',icon:'key',tone:'yellow',app:'today'},
 {id:'avoided',title:'Chốt việc đang né',note:'15 phút',icon:'list',tone:'pink',app:'tasks'},
 {id:'touchpoint',title:'Dọn một điểm chạm',note:'2 phút',icon:'sparkles',tone:'orange',app:'homecare'},
 {id:'plan-tomorrow',title:'Chuẩn bị cả ngày mai',note:'12 phút',icon:'calendar',tone:'indigo',app:'calendar'},
]);
