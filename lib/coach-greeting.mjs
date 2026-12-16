/** Greeting line for the Cò Vàng start screen, from the local clock ("HH:MM",
 * Asia/Ho_Chi_Minh). Presentation only: it never creates tasks or targets. */
const WEEKDAYS=['Chủ nhật','Thứ hai','Thứ ba','Thứ tư','Thứ năm','Thứ sáu','Thứ bảy'];

/** @param {string} day "YYYY-MM-DD" */
export function coachDayLabel(day){
 const match=/^(\d{4})-(\d{2})-(\d{2})$/.exec(String(day||''));
 if(!match)return '';
 const date=new Date(Date.UTC(Number(match[1]),Number(match[2])-1,Number(match[3]),12));
 if(date.getUTCDate()!==Number(match[3]))return '';
 return WEEKDAYS[date.getUTCDay()]+', '+match[3]+'/'+match[2];
}

/** Longer form for the start screen: "Thứ ba, 15 tháng 12". @param {string} day "YYYY-MM-DD" */
export function coachDayLongLabel(day){
 const short=coachDayLabel(day);
 if(!short)return '';
 const [, month, date]=String(day).split('-');
 return short.split(',')[0]+', '+Number(date)+' tháng '+Number(month);
}

/** @param {string} time "HH:MM" */
export function coachGreeting(time){
 const match=/^(\d{1,2}):(\d{2})/.exec(String(time||''));
 const parsed=match?Number(match[1]):NaN;
 if(!Number.isInteger(parsed)||parsed<0||parsed>23)return 'Chào bạn';
 return parsed>=4&&parsed<11?'Chào buổi sáng':parsed<13&&parsed>=11?'Chào buổi trưa':parsed>=13&&parsed<18?'Chào buổi chiều':parsed>=18&&parsed<22?'Chào buổi tối':'Khuya rồi, nghỉ sớm nhé';
}

/** Buổi trong ngày cho lời chào (cùng mốc giờ với coachGreeting), để chọn biểu tượng và màu. @param {string} time "HH:MM" */
export function coachDaypart(time){
 const match=/^(\d{1,2}):(\d{2})/.exec(String(time||''));
 const hour=match?Number(match[1]):NaN;
 if(!Number.isInteger(hour)||hour<0||hour>23)return null;
 return hour>=4&&hour<11?'morning':hour>=11&&hour<13?'noon':hour>=13&&hour<18?'afternoon':hour>=18&&hour<22?'evening':'night';
}

/** Các phần của ngày cho ô lịch nhỏ trên màn hình bắt đầu: "T4" / "CN", ngày, tháng, năm. @param {string} day "YYYY-MM-DD" */
export function coachDateParts(day){
 const match=/^(\d{4})-(\d{2})-(\d{2})$/.exec(String(day||''));
 if(!match)return null;
 const date=new Date(Date.UTC(Number(match[1]),Number(match[2])-1,Number(match[3]),12));
 if(date.getUTCDate()!==Number(match[3]))return null;
 const weekday=date.getUTCDay();
 return {weekday:WEEKDAYS[weekday],short:weekday===0?'CN':'T'+(weekday+1),date:Number(match[3]),month:Number(match[2]),year:Number(match[1])};
}
