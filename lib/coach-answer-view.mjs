/** How Cò Vàng shows an answer at first glance. Presentation only: the full answer
 * is always kept and can be opened with "Xem chi tiết". */
import {COACH_ANSWER_LENGTHS} from './coach-history.mjs';

export const COACH_ANSWER_LENGTH_OPTIONS = [
 {id:'short',label:'Ngắn'},
 {id:'medium',label:'Vừa'},
 {id:'long',label:'Chi tiết'},
];

/** Unknown or missing values fall back to the short view chosen for the start screen. */
export function coachAnswerLength(value){
 return COACH_ANSWER_LENGTHS.includes(value)?value:'short';
}

/** First sentence of a reply, kept whole (never cut mid-word). */
export function coachFirstSentence(text){
 const clean=String(text||'').replace(/\s+/g,' ').trim();
 if(!clean)return '';
 const match=/^(.+?[.!?…])(\s|$)/u.exec(clean);
 return match?match[1]:clean;
}

/** The lead line of the short view and whether anything else is hidden behind "Xem chi tiết". */
export function coachShortAnswer(message){
 const detail=message?.detail;
 const text=String(message?.text||'').trim();
 const lead=detail?.title?.trim()||coachFirstSentence(text);
 const hidden=(detail?.title?text:text.slice(coachFirstSentence(text).length)).trim();
 const hasMore=!!hidden||!!detail?.steps?.length||!!detail?.progress||!!detail?.sourceIds?.length||!!detail?.choices?.some(choice=>choice.note)||detail?.outline?.layout==='timed';
 return {lead,hasMore};
}

/** Short labels for the four start tiles; the full title stays in the accessible name. */
const TILE_LABELS = {
 'day-now':'Lúc này làm gì?',rest:'Nhẹ đầu một chút',bill:'Chia tiền ăn',writing:'Tin nhắn khó nói',
 'quiet-music':'Nghe nhạc','quiet-support':'Nhắn người thân',
 task:'Việc nào trước?',reminder:'Lịch cần nhớ',payment:'Khoản sắp tới hạn',budget:'Khoản cần dành',
 shopping:'Đồ cần mua',meal:'Bữa đã chọn',pack:'Đồ đang soạn',papers:'Mốc giấy tờ',
 review:'Hôm nay thế nào?','money-review':'Rà lại tiền','before-leaving':'Rà trước khi đi',
 late:'Báo trễ',landlord:'Nhắn chủ trọ','next-task':'Chọn một việc',home:'Dọn phòng nhẹ',
 check:'Rà một lượt','find-record':'Tìm điều đã lưu',buy:'Mua hay để sau?',incident:'Xử lý sự cố',scam:'Tin nhắn lạ',
};
/** @param {{id:string,title:string}} suggestion @param {string} time "HH:MM" */
export function coachTileLabel(suggestion,time=''){
 if(suggestion?.id==='meal-choice'){
  const hour=Number(String(time).slice(0,2));
  if(/giữa ca/i.test(suggestion.title))return 'Ăn gì giữa ca?';
  return Number.isFinite(hour)&&hour<11?'Sáng nay ăn gì?':hour<15?'Trưa nay ăn gì?':'Tối nay ăn gì?';
 }
 if(suggestion?.id==='day-now'&&/yên/i.test(suggestion.title))return 'Một khoảng yên';
 return TILE_LABELS[suggestion?.id]||suggestion?.title||'';
}
