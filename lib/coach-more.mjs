import {ASSISTANT_APPS} from './assistant-catalog.mjs';
import {assistantWeekRange,assistantWeekRows} from './assistant-week.mjs';
import {coachIconArt} from './coach-art.mjs';
import {coachThreadTitle} from './coach-history.mjs';

/* Menu “…” của Trợ lý (chọn từ mẫu 352, 354, 356, 359, 360, 362, 364, 384).
 * Các cài đặt ở đây chỉ lưu trên máy này (localStorage), không vào tài khoản. */

// ---- 354: Thông báo từ Cò Vàng (hiện trong mục Thông báo của app, không phải thông báo đẩy) ----
export const COACH_NOTICE_KEY = 'ttl-coach-notices-v1';
export const COACH_NOTICE_OPTIONS = [
 {id:'morning',title:'Gợi ý buổi sáng',time:'07:00',note:'7:00 mỗi ngày · điều nên xem trước trong ngày'},
 {id:'unfinished',title:'Nhắc việc còn dở',time:'20:30',note:'20:30 · chỉ khi còn việc hẹn hôm nay chưa xong'},
 {id:'pinned',title:'Nhắc xem lại cuộc đã ghim',time:'09:00',note:'Chủ nhật 9:00 · chỉ khi có cuộc đã ghim'},
];
/** Mặc định tắt hết: bạn tự bật mục mình muốn. */
export function coachNoticeSettings(raw) {
 let value=raw;
 if(typeof raw==='string'){try{value=JSON.parse(raw);}catch{value=null;}}
 const object=value&&typeof value==='object'&&!Array.isArray(value)?value:{};
 return Object.fromEntries(COACH_NOTICE_OPTIONS.map(option=>[option.id,object[option.id]===true]));
}
export const coachNoticeCount = settings => COACH_NOTICE_OPTIONS.filter(option=>settings[option.id]).length;
/**
 * Thông báo của Cò Vàng cho lúc này. day: YYYY-MM-DD, time: HH:MM (giờ Việt Nam), weekday: 0 là Chủ nhật.
 * Mỗi thông báo có id theo ngày, nên đã xem hay đã gỡ thì hôm sau mới có cái mới.
 * @param {Record<string,boolean>} settings
 * @param {{day:string,time:string,weekday:number,todayTasks?:number,pinned?:{id:string,title:string}|null,summaryLine?:string}} input
 */
export function coachNotices(settings,{day,time,weekday,todayTasks=0,pinned=null,summaryLine=''}) {
 const list=[],after=at=>typeof time==='string'&&time>=at;
 if(settings.morning&&after('07:00'))list.push({id:`notify-coach-morning-${day}`,kind:'morning',group:'Bây giờ',title:'Cò Vàng: gợi ý cho hôm nay',note:summaryLine||'Mở Tóm tắt hôm nay để xem nên làm gì trước.',time:'07:00'});
 if(settings.unfinished&&after('20:30')&&todayTasks>0)list.push({id:`notify-coach-unfinished-${day}`,kind:'unfinished',group:'Nhắc nhẹ',title:`Còn ${todayTasks} việc hẹn hôm nay chưa xong`,note:'Hỏi Cò Vàng việc nào để mai, việc nào làm bản nhẹ.',time:'20:30'});
 if(settings.pinned&&weekday===0&&after('09:00')&&pinned)list.push({id:`notify-coach-pinned-${day}`,kind:'pinned',group:'Nhắc nhẹ',title:'Xem lại cuộc đã ghim',note:pinned.title,time:'09:00',threadId:pinned.id});
 return list;
}

// ---- 360: Ngôn ngữ và giọng nói ----
export const COACH_VOICE_KEY = 'ttl-coach-voice-v1';
export const COACH_VOICE_LANGS = [{id:'vi-VN',label:'Tiếng Việt'},{id:'en-US',label:'English'}];
export function coachVoiceSettings(raw) {
 let value=raw;
 if(typeof raw==='string'){try{value=JSON.parse(raw);}catch{value=null;}}
 const object=value&&typeof value==='object'&&!Array.isArray(value)?value:{};
 return {
  lang:COACH_VOICE_LANGS.some(item=>item.id===object.lang)?object.lang:'vi-VN',
  autoSend:object.autoSend===true,
  readAloud:object.readAloud===true,
  voice:typeof object.voice==='string'?object.voice.slice(0,200):'',
 };
}
/** Chữ Cò Vàng đọc to: tiêu đề và lời trả lời, gọn trong khoảng 400 ký tự, cắt ở cuối câu. */
export function coachSpeechText(message) {
 const title=message?.detail?.title||'',text=String(message?.text||'').replace(/\s+/g,' ').trim();
 const full=[title,text].filter(Boolean).join('. ').replace(/\.\.+/g,'.');
 if(full.length<=400)return full;
 const cut=full.slice(0,400),end=Math.max(cut.lastIndexOf('. '),cut.lastIndexOf('? '),cut.lastIndexOf('! '));
 return (end>120?cut.slice(0,end+1):cut.replace(/\s+\S*$/,'')+'…').trim();
}

/** N4: chữ đọc khi bấm “Nghe” dưới một câu trả lời: tiêu đề, nội dung, các bước và lựa chọn,
 * tối đa khoảng 1.200 ký tự, cắt ở cuối câu. */
export function coachListenText(message,limit=1200) {
 const clean=value=>String(value||'').replace(/\s+/g,' ').trim().replace(/[.:;,\s]+$/,'');
 const detail=message?.detail||{};
 const parts=[clean(detail.title),clean(message?.text),...(detail.steps||[]).map((step,index)=>'Bước '+(index+1)+': '+clean(step)),
  (detail.choices||[]).length?'Lựa chọn: '+detail.choices.map(choice=>clean(choice.title)).join(', '):''].filter(Boolean);
 const full=parts.map(part=>/[.!?…]$/.test(part)?part:part+'.').join(' ');
 if(full.length<=limit)return full;
 const cut=full.slice(0,limit),end=Math.max(cut.lastIndexOf('. '),cut.lastIndexOf('? '),cut.lastIndexOf('! '));
 return (end>limit/3?cut.slice(0,end+1):cut.replace(/\s+\S*$/,'')+'…').trim();
}

// ---- 352: Hướng dẫn nhanh và Mẹo đặt câu hỏi ----
export const COACH_TOUR_STEPS = [
 {target:'.cg-start-composer',title:'Hỏi điều đang vướng',body:'Gõ hoặc nói một câu, ví dụ “tối nay ăn gì cho nhanh”. Cò Vàng trả lời ngay bên dưới.'},
 {target:'.cg-mode-trigger',title:'Chọn cách hỗ trợ',body:'Gỡ rối, Chọn nhanh, Chuẩn bị… Cò Vàng trả lời theo cách bạn chọn.'},
 {target:'.cg-tools-trigger',title:'Công cụ',body:'Mở các công cụ trong app và chọn dữ liệu Cò Vàng được xem.'},
 {target:['[aria-label="Xem lịch sử trò chuyện"]','.cg-private-toggle'],title:'Lịch sử và riêng tư',body:'Mở lại các cuộc đã lưu. Nút khoá bắt đầu cuộc riêng tư: không lưu, không xem dữ liệu.'},
];
export const COACH_TIPS = [
 {title:'Nói rõ việc và lúc nào',note:'Cò Vàng chia việc theo đúng thời gian bạn có.',example:'Mai 8 giờ phỏng vấn, tối nay cần chuẩn bị gì?'},
 {title:'Kể điều đang vướng',note:'Một câu ngắn về chỗ khó là đủ để bắt đầu.',example:'Mình muốn dọn phòng nhưng không biết bắt đầu từ đâu'},
 {title:'Nêu giới hạn của bạn',note:'Thời gian, sức, đồ đang có giúp câu trả lời sát hơn.',example:'Tối nay chỉ có 30 phút, nấu gì nhanh?'},
 {title:'Hỏi tiếp cho sát',note:'Chạm “Ngắn hơn”, “Chi tiết hơn”, hoặc chọn một đoạn trong câu trả lời rồi chạm “Hỏi về đoạn này”.',example:''},
];

// ---- 362: Có gì mới ----
export const COACH_NEWS_KEY = 'ttl-coach-news-seen-v1';
export const COACH_NEWS_ID = '2026-12-17';
export const COACH_NEWS = [
 {art:'/fix-art/t-weekender.webp',title:'Câu trả lời dài chia phần',note:'Sơ đồ nhánh cho chuyển trọ, phỏng vấn; thời gian từng phần cho dọn phòng, ôn thi.',prompt:'Cuối tuần này mình chuyển trọ, cần làm gì?'},
 {art:'/fix-art/t-notepad.webp',title:'Sửa câu đã gửi',note:'Chạm giữ câu hỏi của bạn, sửa rồi hỏi lại ngay chỗ đó.'},
 {art:'/wallet-art/compare-v2.webp',title:'Bảng so sánh',note:'Khi chọn món ăn hoặc phân vân mua ngay hay để sau.',prompt:'Sáng nay ăn gì?'},
 {art:'/fix-art/t-documents.webp',title:'Hỏi về một đoạn',note:'Chọn chữ trong câu trả lời rồi chạm “Hỏi về đoạn này”.'},
 {art:'/co-vang-head-v1.webp',title:'Mở lại là màn bắt đầu',note:'Vào lại app, Trợ lý mở ở màn bắt đầu; cuộc trước nằm trong Lịch sử.'},
];
export const coachNewsUnseen = seen => seen!==COACH_NEWS_ID;

// ---- 364: Tóm tắt hôm nay ----
const sourceArt = id => coachIconArt(ASSISTANT_APPS.find(app=>app.id===id)?.icon) || null;
/** Lấy từ dữ liệu Cò Vàng đang được xem: các điều cần để ý và vài con số trong ngày. */
export function coachTodaySummary(context) {
 if(!context?.ready)return {state:'loading',line:'',rows:[],week:[],weekRange:''};
 const counts=context.counts||{},parts=[];
 if(counts.todayTasks)parts.push(counts.todayTasks+' việc hẹn hôm nay');
 if(counts.payments)parts.push(counts.payments+' khoản đến hạn');
 if(counts.papersDue)parts.push(counts.papersDue+' giấy tờ sắp hết hạn');
 const alerts=(context.alerts||[]).slice(0,4),covered=new Set(alerts.flatMap(alert=>alert.sourceIds||[]));
 const rows=alerts.map(alert=>({id:alert.id,title:alert.title,note:alert.note,prompt:alert.prompt,art:coachIconArt(alert.icon)||sourceArt(alert.sourceIds?.[0])}));
 // Việc trong ngày từ nguồn chưa có điều cần để ý ở trên (tránh nhắc một mốc hai lần).
 if(rows.length<4)for(const fact of (context.facts||[]).filter(item=>item.day===context.day)){
  if(rows.length>=4)break;
  if(covered.has(fact.sourceId)||rows.some(row=>row.title===fact.text))continue;
  rows.push({id:fact.id,title:fact.text,note:ASSISTANT_APPS.find(app=>app.id===fact.sourceId)?.title||'',prompt:'',art:sourceArt(fact.sourceId)});
 }
 const watching=(context.sources||[]).filter(source=>source.state!=='disabled').length;
 // Đợt 3 (N6): phần “Tuần này” dưới các mục của hôm nay.
 return {state:rows.length||parts.length?'ready':watching?'empty':'off',line:parts.join(' · '),rows,week:assistantWeekRows(context),weekRange:assistantWeekRange(context.week)};
}
/** Một dòng ngắn cho thông báo buổi sáng. */
export const coachSummaryLine = summary => summary.line||summary.rows[0]?.title||'';

// ---- 384: Cò Vàng dùng dữ liệu thế nào ----
export function coachDataUse(context) {
 const sources=context?.sources||[];
 return {
  watching:sources.filter(source=>source.state!=='disabled').map(source=>source.title),
  ready:sources.filter(source=>source.state==='ready').map(source=>source.title),
  off:sources.filter(source=>source.state==='disabled').map(source=>source.title),
 };
}

// ---- 359: Mở lại cuộc trước ----
/** Cuộc gần nhất khác cuộc đang mở. */
export function coachPreviousConversation(history) {
 const list=[...(history?.conversations||[])].filter(item=>item.id!==history.activeId&&item.messages?.some(message=>message.role==='user')).sort((a,b)=>b.updatedAt-a.updatedAt);
 const thread=list[0];
 return thread?{id:thread.id,title:coachThreadTitle(thread),updatedAt:thread.updatedAt}:null;
}
