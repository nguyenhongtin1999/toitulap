import {validTaskDate} from './task-records.mjs';
import {vietnamNow} from './quick-start.mjs';
import {todayReminders} from './today-view.mjs';

export const RHYTHM_PHASES=[
 {id:'overnight',label:'Giữa đêm',short:'Đêm',sample:'03:00',from:0,to:300},
 {id:'early',label:'Sáng sớm',short:'Sớm',sample:'05:30',from:300,to:360},
 {id:'morning',label:'Buổi sáng',short:'Sáng',sample:'06:00',from:360,to:660},
 {id:'noon',label:'Giữa ngày',short:'Trưa',sample:'12:00',from:660,to:840},
 {id:'afternoon',label:'Buổi chiều',short:'Chiều',sample:'15:00',from:840,to:1020},
 {id:'homeward',label:'Cuối chiều',short:'Về nhà',sample:'17:00',from:1020,to:1140},
 {id:'evening',label:'Tối của bạn',short:'Tối',sample:'20:00',from:1140,to:1320},
 {id:'winddown',label:'Trước giờ ngủ',short:'Nghỉ',sample:'23:00',from:1320,to:1440},
];
export const RHYTHM_QUESTIONS=[
 {id:'breakfast',title:'Bữa sáng hôm nay thế nào?',note:'Ghi cho mình, khi muốn.',options:[['eaten','Ăn rồi'],['later','Ăn lát nữa'],['skipped','Tôi bỏ bữa']]},
 {id:'lunch',title:'Bữa trưa của bạn thế nào?',note:'Một chạm, không cần kể dài.',options:[['eaten','Ăn rồi'],['later','Ăn lát nữa'],['skipped','Tôi bỏ bữa']]},
 {id:'dinner',title:'Bữa tối hôm nay thế nào?',note:'Tuỳ chọn, để xem lại nhịp ăn của mình.',options:[['eaten','Ăn rồi'],['later','Ăn lát nữa'],['skipped','Tôi bỏ bữa']]},
 {id:'sleep-quality',title:'Lần ngủ gần nhất, bạn thấy sao?',note:'Cảm nhận của bạn; không phải điểm sức khoẻ.',options:[['rested','Khá ngon'],['light','Ngủ chập chờn'],['difficult','Khó ngủ'],['unsure','Chưa rõ']]},
 {id:'sleep-duration',title:'Bạn ngủ khoảng bao lâu?',note:'Ghi khoảng ước tính, không cần nhớ chính xác.',options:[['under5','Dưới 5 giờ'],['5to7','5 đến dưới 7 giờ'],['7to9','7–9 giờ'],['over9','Hơn 9 giờ'],['unsure','Không rõ']]},
 {id:'night-intent',title:'Lúc này, bạn đang…',note:'Để góc này hợp với bạn hơn.',options:[['sleep','Muốn ngủ lại'],['shift','Đang làm ca'],['early','Bắt đầu ngày sớm']]},
 {id:'afternoon',title:'Chiều nay bạn cần gì hơn?',note:'Chỉ là lựa chọn cho khoảng này.',options:[['continue','Tiếp phần đang làm'],['pause','Nghỉ một chút'],['food','Tìm một món ăn']]},
 {id:'evening',title:'Tối nay, bạn muốn dành cho…',note:'Nghỉ ngơi cũng là một lựa chọn.',options:[['quiet','Một khoảng yên'],['music','Âm nhạc'],['connect','Người mình quý']]},
 {id:'workday',title:'Ngày này của bạn là…',note:'Chọn nhịp thực tế, không phải kế hoạch phải làm.',options:[['study','Đi học'],['work','Đi làm'],['both','Học và làm'],['dayoff','Ngày nghỉ']]},
 {id:'rest',title:'Bạn đã có khoảng nghỉ nào?',note:'Một khoảng nhỏ cũng được tính là điều bạn đã xác nhận.',options:[['short','Chợp mắt'],['quiet','Nghỉ, không ngủ'],['none','Chưa có khoảng nghỉ'],['unsure','Không nhớ rõ']]},
 {id:'movement',title:'Hôm nay bạn di chuyển bằng…',note:'Chọn cách chính trong ngày này.',options:[['walk','Đi bộ / xe đạp'],['ride','Xe máy / ô tô'],['public','Xe buýt / xe công nghệ'],['stayed','Ở nhà / tại chỗ']]},
 {id:'evening-actual',title:'Buổi tối ấy, bạn đã…',note:'Giữ lại điều đã diễn ra, khi muốn.',options:[['quiet','Nghỉ ngơi'],['music','Nghe nhạc / xem phim'],['connect','Gặp hoặc gọi người thân'],['other','Một hoạt động khác']]},
];
const obj=value=>!!value&&typeof value==='object'&&!Array.isArray(value);
const keys=(value,allowed)=>Object.keys(value).every(key=>allowed.includes(key));
const clock=value=>typeof value==='string'&&/^([01]\d|2[0-3]):[0-5]\d$/.test(value);
const optionalClock=value=>value===''||clock(value);
const stamp=value=>Number.isSafeInteger(value)&&value>=0&&value<=8640000000000000;
const minute=value=>Number(value.slice(0,2))*60+Number(value.slice(3));
const rowKey=value=>value.day+':'+value.question;
/** @returns {import('./day-rhythm-types').DayRhythm} */
export const emptyDayRhythm=()=>({version:1,settings:{mode:'general',wakeAt:'',startAt:'',endAt:'',sleepAt:'',commuteMinutes:0,days:[],questions:true},answers:[]});
export function validRhythmSettings(value){
 return obj(value)&&keys(value,['mode','wakeAt','startAt','endAt','sleepAt','commuteMinutes','days','questions'])&&['general','student','worker','flexible','night'].includes(value.mode)&&['wakeAt','startAt','endAt','sleepAt'].every(key=>optionalClock(value[key]))&&(!value.startAt||value.startAt!==value.endAt)&&(!value.sleepAt||value.sleepAt!==value.wakeAt)&&Number.isInteger(value.commuteMinutes)&&value.commuteMinutes>=0&&value.commuteMinutes<=180&&typeof value.questions==='boolean'&&Array.isArray(value.days)&&value.days.length<=7&&value.days.every(day=>Number.isInteger(day)&&day>=0&&day<=6)&&new Set(value.days).size===value.days.length;
}
export function validRhythmAnswer(value){
 if(!obj(value)||!keys(value,['day','question','answer','at','food','origin'])||!validTaskDate(value.day)||!stamp(value.at)||typeof value.question!=='string'||value.origin!==undefined&&value.origin!=='review')return false;
 const question=RHYTHM_QUESTIONS.find(row=>row.id===value.question);
 return !!question&&(value.answer==='skip'||question.options.some(([id])=>id===value.answer))&&(value.food===undefined||['breakfast','lunch','dinner'].includes(value.question)&&value.answer==='eaten'&&typeof value.food==='string'&&value.food.trim().length>0&&value.food.length<=80)&&(value.origin==='review'?value.day<=vietnamNow(new Date(value.at)).day:vietnamNow(new Date(value.at)).day===value.day);
}
export function validDayRhythm(value){return obj(value)&&keys(value,['version','settings','answers'])&&value.version===1&&validRhythmSettings(value.settings)&&Array.isArray(value.answers)&&value.answers.length<=540&&value.answers.every(validRhythmAnswer)&&new Set(value.answers.map(rowKey)).size===value.answers.length;}
/** @returns {import('./day-rhythm-types').DayRhythm} */
export function dayRhythm(value){return validDayRhythm(value)?value:emptyDayRhythm();}
/** @param {import('./day-rhythm-types').DayRhythm} previous @param {import('./day-rhythm-types').RhythmSettings} settings */
export function saveRhythmSettings(previous,settings,baseline){
 if(!validRhythmSettings(settings))throw new Error('Kiểm tra giờ và thời gian di chuyển trước khi lưu.');
 if(JSON.stringify(previous.settings)!==baseline)throw new Error('Lịch đã thay đổi. Mở lại lịch mới trước khi sửa.');
 return {...previous,settings:{...settings,days:[...settings.days].sort()}};
}
/** An explicit answer belongs to the actual Vietnam calendar day, never a preview.
 * @param {import('./day-rhythm-types').DayRhythm} previous
 * @param {string} question @param {string} answer @param {number} at
 * @param {string|null} baseline @param {string|undefined} food
 */
export function recordRhythmAnswer(previous,question,answer,at,baseline=null,food){
 const day=vietnamNow(new Date(at)).day,existing=previous.answers.find(row=>row.day===day&&row.question===question);
 if((existing?JSON.stringify(existing):null)!==baseline)throw new Error('Câu trả lời đã thay đổi. Xem lại bản mới rồi chọn lại.');
 const row={day,question,answer,at,...(food?.trim()?{food:food.trim()}:{} )};
 if(!validRhythmAnswer(row))throw new Error('Chưa lưu được lựa chọn. Kiểm tra nội dung rồi thử lại.');
 if(!existing&&previous.answers.length>=540)throw new Error('Phần ghi nhịp ngày đã đầy. Xuất bản sao hoặc xoá bản ghi bạn không cần trong Thống kê trước khi ghi thêm.');
 return {...previous,answers:existing?previous.answers.map(value=>rowKey(value)===rowKey(row)?row:value):[row,...previous.answers]};
}
export function deleteRhythmAnswer(previous,day,question,baseline){
 const existing=previous.answers.find(row=>row.day===day&&row.question===question);
 if(!existing||JSON.stringify(existing)!==baseline)throw new Error('Bản ghi đã đổi. Xem lại trước khi xoá.');
 return {...previous,answers:previous.answers.filter(row=>rowKey(row)!==rowKey(existing))};
}
/** A retrospective confirmation stores its selected day separately from the time it was recorded. */
/** @param {import('./day-rhythm-types').DayRhythm} previous @param {string} day @param {string} question @param {string} answer @param {number} at @param {string|null} baseline @param {string|undefined} food
 * @returns {import('./day-rhythm-types').DayRhythm} */
export function recordRhythmReview(previous,day,question,answer,at,baseline=null,food){
 const existing=previous.answers.find(row=>row.day===day&&row.question===question);
 if((existing?JSON.stringify(existing):null)!==baseline)throw new Error('Câu trả lời đã thay đổi. Xem lại bản mới rồi chọn lại.');
 const observed=['breakfast','lunch','dinner','sleep-quality','sleep-duration','workday','rest','movement','evening-actual'];
 if(!reviewQuestions(day,at).some(row=>row.id===question)&&!(existing&&observed.includes(question)&&day<=vietnamNow(new Date(at)).day))throw new Error('Câu này chưa phù hợp với ngày hoặc giờ đang chọn.');
 const row={day,question,answer,at,origin:'review',...(food?.trim()?{food:food.trim()}:{} )};
 if(!validRhythmAnswer(row))throw new Error('Kiểm tra ngày và lựa chọn trước khi lưu.');
 if(!existing&&previous.answers.length>=540)throw new Error('Phần ghi nhịp ngày đã đầy. Tải bản sao và chọn xoá bản ghi không cần trong Nhịp đã ghi.');
 return {...previous,answers:existing?previous.answers.map(value=>rowKey(value)===rowKey(row)?row:value):[row,...previous.answers]};
}
/** Only observations, not future intentions. Later-day questions wait until that part of today. */
export function reviewQuestions(day,at){
 if(!validTaskDate(day)||!stamp(at))return [];
 const now=vietnamNow(new Date(at)),minutes=minute(now.time);
 if(day>now.day)return [];
 const since={'sleep-quality':0,'sleep-duration':0,breakfast:360,workday:660,lunch:720,rest:780,movement:960,dinner:1140,'evening-actual':1200};
 return RHYTHM_QUESTIONS.filter(row=>Object.hasOwn(since,row.id)&&(day<now.day||minutes>=since[row.id]));
}
/** @param {number} at @param {import('./day-rhythm-types').DayRhythm} rhythm @param {string|null} preview
 * @returns {import('./day-rhythm-types').RhythmContext} */
export function rhythmContext(at,rhythm=emptyDayRhythm(),preview=null){
 const clockNow=vietnamNow(new Date(at)),nowMinute=minute(clockNow.time),base=RHYTHM_PHASES.find(row=>nowMinute>=row.from&&nowMinute<row.to),settings=rhythm.settings;
 let phase=base.id,personal=false,customLabel='',customRange='';
 const intent=rhythm.answers.find(row=>row.day===clockNow.day&&row.question==='night-intent'&&row.answer!=='skip')?.answer||null;
 const weekday=day=>new Date(day+'T12:00:00Z').getUTCDay();
 const previousDay=new Date(Date.parse(clockNow.day+'T12:00:00Z')-86400000).toISOString().slice(0,10);
 const workToday=settings.days.includes(weekday(clockNow.day)),workYesterday=settings.days.includes(weekday(previousDay));
 if(settings.mode!=='night'){
  const after=(time)=>clock(time)?(nowMinute-minute(time)+1440)%1440:1440;
  if(after(settings.wakeAt)<90){phase=nowMinute<360?'early':'morning';personal=true;customLabel='Sau khi thức dậy';customRange='Theo giờ dậy '+settings.wakeAt+' bạn chọn';}
  if(clock(settings.endAt)&&after(settings.endAt)<120){
   const endDay=nowMinute<minute(settings.endAt)?previousDay:clockNow.day;
   const startDay=clock(settings.startAt)&&minute(settings.startAt)>minute(settings.endAt)?new Date(Date.parse(endDay+'T12:00:00Z')-86400000).toISOString().slice(0,10):endDay;
   if(settings.days.includes(weekday(startDay))){phase='homeward';personal=true;customLabel=settings.mode==='student'?'Sau giờ học':'Sau giờ làm';customRange='Theo giờ kết thúc '+settings.endAt+' bạn chọn';}
  }
  if(clock(settings.sleepAt)&&((minute(settings.sleepAt)-nowMinute+1440)%1440<=60||after(settings.sleepAt)<30)){phase='winddown';personal=true;customLabel='Trước giờ nghỉ của bạn';customRange='Theo giờ ngủ '+settings.sleepAt+' bạn chọn';}
 }
 if(settings.mode==='night'&&clock(settings.startAt)&&clock(settings.endAt)){
  const start=minute(settings.startAt),end=minute(settings.endAt);
  if(start>end?(workToday&&nowMinute>=start||workYesterday&&nowMinute<end):(workToday&&nowMinute>=start&&nowMinute<end)){phase='nightshift';personal=true;}
  else if((nowMinute-end+1440)%1440<120){
   const endDay=nowMinute<end?previousDay:clockNow.day,startDay=start>end?new Date(Date.parse(endDay+'T12:00:00Z')-86400000).toISOString().slice(0,10):endDay;
   if(settings.days.includes(weekday(startDay))){phase='dayrest';personal=true;customLabel='Sau ca của bạn';customRange='Theo giờ kết thúc '+settings.endAt+' bạn chọn';}
  }
 }
 if(settings.mode==='night'&&clock(settings.sleepAt)&&clock(settings.wakeAt)&&phase!=='nightshift'){
  const sleep=minute(settings.sleepAt),wake=minute(settings.wakeAt);
  if(sleep>wake?(nowMinute>=sleep||nowMinute<wake):(nowMinute>=sleep&&nowMinute<wake)){phase='dayrest';personal=true;}
 }
 if(['overnight','early'].includes(base.id)&&intent){phase=intent==='shift'?'nightshift':intent==='early'?'early':'overnight';personal=true;customLabel='';customRange='';}
 if(preview&&RHYTHM_PHASES.some(row=>row.id===preview)){phase=preview;personal=false;customLabel='';customRange='';}
 const part=RHYTHM_PHASES.find(row=>row.id===phase);
 return {day:clockNow.day,time:clockNow.time,minute:nowMinute,phase,clockPhase:base.id,label:customLabel||part?.label||(phase==='nightshift'?'Ca đang làm':'Giờ nghỉ của bạn'),range:customRange||(part?String(Math.floor(part.from/60)).padStart(2,'0')+':'+String(part.from%60).padStart(2,'0')+' – '+(part.to===1440?'24:00':String(Math.floor(part.to/60)).padStart(2,'0')+':'+String(part.to%60).padStart(2,'0')):'Theo nhịp bạn chọn'),quiet:['overnight','winddown','dayrest'].includes(phase),personal,intent};
}
/** Only a saved routine or appointment can create a countdown; never a guessed 07:00 start.
 * @param {number} at @param {import('./day-rhythm-types').DayRhythm} rhythm
 * @param {import('./everyday').Reminder[]} reminders
 * @returns {import('./day-rhythm-types').RhythmCountdown|null} */
export function rhythmCountdown(at,rhythm,reminders=[]){
 const candidates=[],settings=rhythm.settings,clockNow=vietnamNow(new Date(at));
 if(clock(settings.startAt)&&settings.days.length){
  for(let offset=0;offset<8;offset++){
   const day=new Date(Date.parse(clockNow.day+'T12:00:00Z')+offset*86400000).toISOString().slice(0,10);
   if(!settings.days.includes(new Date(day+'T12:00:00Z').getUTCDay()))continue;
   const target=Date.parse(day+'T'+settings.startAt+':00+07:00'),start=target-settings.commuteMinutes*60000;
   if(target<=at)continue;
   if(start-at<=3*3600000){const title=settings.mode==='student'?'Giờ có mặt ở lớp':'Giờ bắt đầu đã chọn';candidates.push({key:'routine:'+day,title,target,start,time:settings.startAt,departure:settings.commuteMinutes?new Intl.DateTimeFormat('vi-VN',{timeZone:'Asia/Ho_Chi_Minh',hour:'2-digit',minute:'2-digit',hour12:false}).format(new Date(start)):null,remaining:Math.max(0,Math.ceil((target-at)/1000)),prepareRemaining:Math.max(0,Math.ceil((start-at)/1000)),source:'Theo lịch bạn đã chọn',action:{id:'rhythm:pack',kind:'relief',appId:'pack',title:'Đồ cho lịch đã chọn',label:'Soạn đồ mang theo',reason:'',source:'Lịch của bạn'}});}
   break;
  }
 }
 for(const item of todayReminders(reminders,at)){
  if(item.at<=at||item.at-at>3*3600000)continue;
  candidates.push({key:'reminder:'+item.id+':'+item.occurrence,title:item.title,target:item.at,start:item.at,time:item.time,departure:null,remaining:Math.ceil((item.at-at)/1000),prepareRemaining:Math.ceil((item.at-at)/1000),source:'Từ Lịch của bạn',action:{id:'rhythm:reminder:'+item.id,kind:'reminder',appId:'calendar',recordId:item.id,title:item.title,label:'Xem lịch hẹn',reason:'',source:'Lịch'}});
 }
 return candidates.sort((a,b)=>a.target-b.target)[0]||null;
}
export const rhythmQuestion=(phase)=>['early','morning'].includes(phase)?'breakfast':phase==='noon'?'lunch':phase==='homeward'?'dinner':phase==='evening'?'evening':phase==='afternoon'?'afternoon':phase==='overnight'?'night-intent':phase==='nightshift'?'night-intent':'sleep-quality';
/** Counts explicitly recorded answers. Skips, unknown duration and absent days never become failures. */
export function rhythmStats(rhythm,day,days=7){
 const window=days===30?30:7,start=new Date(Date.parse(day+'T12:00:00Z')-(window-1)*86400000).toISOString().slice(0,10),rows=rhythm.answers.filter(row=>row.day>=start&&row.day<=day&&row.answer!=='skip');
 const count=(question,answer)=>rows.filter(row=>row.question===question&&(!answer||row.answer===answer)).length;
 const meals=['breakfast','lunch','dinner'].map(question=>({question,total:count(question),eaten:count(question,'eaten'),later:count(question,'later'),skipped:count(question,'skipped')}));
 const sleep={total:count('sleep-quality'),rested:count('sleep-quality','rested'),light:count('sleep-quality','light'),difficult:count('sleep-quality','difficult'),unsure:count('sleep-quality','unsure')};
 const durations=RHYTHM_QUESTIONS.find(row=>row.id==='sleep-duration').options.map(([answer,label])=>({answer,label,count:count('sleep-duration',answer)}));
 return {start,end:day,window,recordedDays:new Set(rows.map(row=>row.day)).size,total:rows.length,meals,sleep,durations,rows:[...rows].sort((a,b)=>b.at-a.at)};
}
