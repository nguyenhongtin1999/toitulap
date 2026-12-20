import {validTaskDate} from './task-records.mjs';
const utc=day=>new Date(`${day}T12:00:00Z`);
const dayString=d=>d.toISOString().slice(0,10);
export function occurrenceOnOrBefore(reminder,today){
 if(!reminder.active||!validTaskDate(reminder.day)||!validTaskDate(today)||today<reminder.day)return null;
 if(reminder.repeat==='none')return reminder.day;
 if(reminder.repeat==='daily')return today;
 const start=utc(reminder.day),now=utc(today);
 if(reminder.repeat==='weekly'){const weeks=Math.floor((now-start)/604800000);start.setUTCDate(start.getUTCDate()+weeks*7);return dayString(start);}
 // Same calendar day each month; months without that day are skipped, matching RRULE.
 let year=now.getUTCFullYear(),month=now.getUTCMonth();const anchor=start.getUTCDate();
 for(let i=0;i<24;i++){const next=new Date(Date.UTC(year,month,anchor,12));if(next.getUTCMonth()===((month%12)+12)%12&&next<=now&&next>=start)return dayString(next);month--;if(month<0){month=11;year--;}}
 return null;
}
export function dueReminders(reminders,now=new Date()){
 const parts=new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Ho_Chi_Minh',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).formatToParts(now);const p=Object.fromEntries(parts.map(x=>[x.type,x.value]));const today=`${p.year}-${p.month}-${p.day}`,clock=`${p.hour}:${p.minute}`;
 return reminders.flatMap(r=>{const day=occurrenceOnOrBefore(r,today);return day&&r.ack<day&&(day<today||r.time<=clock)?[{...r,occurrence:day}]:[];});
}
const WEEKDAYS=['Chủ Nhật','Thứ Hai','Thứ Ba','Thứ Tư','Thứ Năm','Thứ Sáu','Thứ Bảy'];
/** Nhãn giờ của lời nhắc đến hạn trên trang Thông báo: "Hôm nay · 19:30" hoặc "Thứ Năm 17/12 · 19:30", kèm số ngày đã trễ (0 nếu là hôm nay). */
export function reminderWhen(occurrence,time,today){
 const day=utc(occurrence),late=Math.max(0,Math.round((utc(today)-day)/86400000));
 return {label:late?`${WEEKDAYS[day.getUTCDay()]} ${day.getUTCDate()}/${day.getUTCMonth()+1} · ${time}`:`Hôm nay · ${time}`,late};
}
export function quietNow(quiet,clock){if(quiet.from===quiet.to)return false;return quiet.from<quiet.to?clock>=quiet.from&&clock<quiet.to:clock>=quiet.from||clock<quiet.to;}
const escape=s=>String(s).replace(/\\/g,'\\\\').replace(/\r?\n/g,'\\n').replace(/;/g,'\\;').replace(/,/g,'\\,');
const stamp=d=>d.toISOString().replace(/[-:]/g,'').replace(/\.\d{3}/,'');
export function reminderCalendar(reminders,now=new Date()){
 const lines=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Toi Tu Lap//Loi nhac//VI','CALSCALE:GREGORIAN'];
 for(const r of reminders.filter(r=>r.active)){
  const start=new Date(`${r.day}T${r.time}:00+07:00`);if(!Number.isFinite(start.getTime()))continue;
  lines.push('BEGIN:VEVENT',`UID:${r.id}@toitulap.local`,`DTSTAMP:${stamp(now)}`,`DTSTART:${stamp(start)}`,`DTEND:${stamp(new Date(start.getTime()+600000))}`,`SUMMARY:${escape(r.title)}`,'DESCRIPTION:Lời nhắc do bạn chọn từ Tôi Tự Lập. Kiểm tra cài đặt thông báo trong ứng dụng lịch.');
  if(r.repeat!=='none')lines.push(`RRULE:FREQ=${{daily:'DAILY',weekly:'WEEKLY',monthly:'MONTHLY'}[r.repeat]}`);
  lines.push('BEGIN:VALARM','TRIGGER:PT0M','ACTION:DISPLAY',`DESCRIPTION:${escape(r.title)}`,'END:VALARM','END:VEVENT');
 }
 lines.push('END:VCALENDAR');
 return lines.flatMap(line=>{const parts=[];let current='',bytes=0;for(const char of line){const len=new TextEncoder().encode(char).length;if(bytes+len>72){parts.push(current);current=' ';bytes=1;}current+=char;bytes+=len;}parts.push(current);return parts;}).join('\r\n')+'\r\n';
}
