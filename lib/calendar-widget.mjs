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

/** Thẻ "mốc gần nhất" trên Lịch nhỏ đời sống: lời nhắc đến giờ hoặc sắp tới gần nhất, rồi đến nhắc riêng chưa đặt giờ.
 * @param {{reminders:import('./everyday').Reminder[],custom?:string[],now:number}} input
 * @returns {{title:string,when:string,due:boolean,more:number,reminderId?:string}|null} */
export function nextCalendarMark({reminders,custom=[],now}){
  const schedule=todayReminders(reminders.filter(r=>r.active),now),total=schedule.length+custom.length;
  const first=schedule[0];
  if(first)return {title:first.title,when:markWhen(first.occurrence,first.time,now),due:first.due,more:total-1,reminderId:first.id};
  if(custom[0])return {title:custom[0],when:'Chưa đặt giờ',due:false,more:total-1};
  return null;
}
