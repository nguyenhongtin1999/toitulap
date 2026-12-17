import {foldText,allocateMoney,budgetSummary} from './everyday-math.mjs';
import {routeAssistant} from './assistant-router.mjs';
import {dueReminders,quietNow} from './everyday-reminders.mjs';
import {todayTasks} from './workspace-view.mjs';
import {validTaskDate} from './task-records.mjs';
import {dayContextActions} from './day-context.mjs';

const viClock=now=>Object.fromEntries(new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Ho_Chi_Minh',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).formatToParts(now).map(p=>[p.type,p.value]));
export function vietnamNow(now=new Date()){const p=viClock(now);return {day:`${p.year}-${p.month}-${p.day}`,time:`${p.hour}:${p.minute}`};}
const shift=(day,n)=>{const d=new Date(`${day}T12:00:00Z`);d.setUTCDate(d.getUTCDate()+n);return d.toISOString().slice(0,10);};
export const quickDate=day=>day?day.split('-').reverse().join('/'):'Chưa chọn ngày';

// A bounded, local-language parser. It prepares drafts; never executes a request.
export function readQuickSchedule(text,now=new Date()){
 text=String(text).normalize('NFC');
 const q=foldText(text.replace(/\btôi\b/giu,'___').replace(/\btối\b/giu,'eve')).replace(/(\b(?:nhac|giup|cho)\s+)toi\b/g,'$1___').replace(/\beve\b/g,'toi'),clock=vietnamNow(now),remove=[],assumptions=[];let day='',time='',error='',hasDay=false,hasTime=false,period='';
 const take=(match)=>{if(!match)return;const prefix=/\b(?:vao|luc|ngay)\s+$/.exec(q.slice(0,match.index));const start=prefix?prefix.index:match.index;remove.push([start,match.index+match[0].length-start]);};
 const exact=/\b(\d{1,2})\s*\/\s*(\d{1,2})(?:\s*\/\s*(\d{4}))?\b/.exec(q);
 const relative=/\b(ngay kia|ngay mai|sang mai|toi mai|trua mai|chieu mai|hom nay|toi nay|sang nay|chieu nay|trua nay|mai)\b/.exec(q);
 const weekday=/\b(thu\s*(hai|ba|tu|nam|sau|bay|[2-7])|chu nhat)\b/.exec(q);
 if(exact){hasDay=true;const year=Number(exact[3]||clock.day.slice(0,4));day=`${year}-${exact[2].padStart(2,'0')}-${exact[1].padStart(2,'0')}`;if(!validTaskDate(day)){error='Ngày này không tồn tại. Bạn sửa ngày ở bên dưới nhé.';day='';}else take(exact);}
 else if(relative){hasDay=true;day=shift(clock.day,relative[1]==='ngay kia'?2:/mai/.test(relative[1])?1:0);take(relative);}
 else if(weekday){hasDay=true;const map={hai:1,ba:2,tu:3,nam:4,sau:5,bay:6,'2':1,'3':2,'4':3,'5':4,'6':5,'7':6};const target=weekday[1]==='chu nhat'?0:map[weekday[2]];const weekdayNow=new Date(`${clock.day}T12:00:00Z`).getUTCDay();day=shift(clock.day,(target-weekdayNow+7)%7);const before=/\b(?:buoi\s+)?(sang|trua|chieu|toi)\s+$/.exec(q.slice(0,weekday.index));if(before){period=before[1];remove.push([before.index,weekday.index-before.index]);}take(weekday);}
 const hours=/\b(\d{1,2})\s*(?:h|gio|:)(?:\s*(\d{1,2}))?(?:\s*phut)?\b/.exec(q);
 if(hours){hasTime=true;let h=Number(hours[1]),m=Number(hours[2]||0);const evening=/^\s*(?:buoi\s+)?(?:chieu|toi)\b/.test(q.slice(hours.index+hours[0].length))||/\b(?:chieu|toi)\s+(?:mai|nay)\b/.test(q);if(evening&&h>=1&&h<12)h+=12;if(h>23||m>59){error='Giờ chưa hợp lệ. Bạn sửa giờ ở bên dưới nhé.';}else{time=`${String(h).padStart(2,'0')}:${String(m).padStart(2,'0')}`;take(hours);const period=/^\s*(?:buoi\s+)?(?:sang|trua|chieu|toi)\b/.exec(q.slice(hours.index+hours[0].length));if(period)remove.push([hours.index+hours[0].length,period[0].length]);}}
 let repeat='none';
 const recurring=/\b(hang ngay|moi ngay|hang tuan|moi tuan|hang thang|moi thang)\b/.exec(q);
 if(recurring){repeat=/ngay/.test(recurring[1])?'daily':/tuan/.test(recurring[1])?'weekly':'monthly';take(recurring);}
 // Folded text removes combining marks. Match removal by re-folding a Unicode-aware map.
 const chars=[];for(let i=0;i<text.length;){const c=String.fromCodePoint(text.codePointAt(i));for(const f of foldText(c))chars.push({start:i,end:i+c.length});i+=c.length;}
 let title=text;const ranges=remove.map(([start,len])=>[chars[start]?.start,chars[start+len-1]?.end]).filter(r=>r.every(v=>v!==undefined));
 const merged=[];for(const [start,end] of ranges.sort((a,b)=>a[0]-b[0])){const last=merged.at(-1);if(last&&start<=last[1])last[1]=Math.max(last[1],end);else merged.push([start,end]);}for(const [start,end] of merged.reverse())title=title.slice(0,start)+' '+title.slice(end);
 title=title.replace(/\s+/g,' ').replace(/^\s*(?:(?:hãy|giúp tôi|giúp mình|tôi muốn|mình muốn|thêm|tạo|đặt)\s+)*(?:(?:lời nhắc|nhắc)(?:\s+(?:tôi|mình))?|(?:một\s+)?việc)\s*[:,-]?\s*/iu,'').replace(/\s+/g,' ').replace(/^[\s,:-]+|[\s,:-]+$/g,'');
 const prefix=/^\s*(?:(?:hay|giup toi|giup minh|toi muon|minh muon|them|tao|dat|ghi)\s+)*(?:(?:loi nhac|nhac)(?:\s+(?:toi|minh))?|(?:mot\s+)?viec)\s*[:,-]?\s*/.exec(foldText(title));if(prefix)title=title.slice(prefix[0].length).trim();
 return {day,time,repeat,title,hasDay,hasTime,error,assumptions,clock,period};
}

export function parseQuickMoney(raw){
 const q=foldText(raw).replace(/\s+/g,'').replace(/(?:vnd|dong|d)$/,'');
 const match=/^([\d.,]+)(k|nghin|ngan|trieu|tr)?$/.exec(q);if(!match)return null;
 const scale=match[2]?(match[2]==='tr'||match[2]==='trieu'?1000000:1000):1;
 let number=match[1];
 if(scale>1){if(/^\d{1,3}([.,]\d{3})+$/.test(number))number=number.replace(/[.,]/g,'');else {if((number.match(/[.,]/g)||[]).length>1)return null;number=number.replace(',','.');}}
 else if(/^\d{1,3}([.,]\d{3})+$/.test(number))number=number.replace(/[.,]/g,'');
 else if(/[.,]/.test(number))return null;
 const value=Number(number)*scale;return Number.isSafeInteger(value)&&value>=0&&value<=99999999999?value:null;
}
/** Đợt 3 (N2): “Ghi chi 45k ăn trưa”, “Đã chi 120k đổ xăng hôm qua” thành bản ghi chi soạn sẵn. */
export const QUICK_EXPENSE_VERB=/^(?:ghi (?:mot )?(?:khoan )?chi(?: tieu)?|ghi tieu|them (?:mot )?khoan chi|vua chi|da chi|chi (?:het )?\d)/;
const EXPENSE_PREFIX=/^\s*(?:ghi\s+(?:một\s+)?(?:khoản\s+)?chi(?:\s+tiêu)?|ghi\s+tiêu|thêm\s+(?:một\s+)?khoản\s+chi|vừa\s+chi|đã\s+chi|chi(?:\s+hết)?(?=\s*\d))\s*[:,-]?\s*/iu;
const EXPENSE_AMOUNT=/(\d{1,3}(?:[.,]\d{3})+|\d+(?:[.,]\d+)?)\s*(k|nghìn|ngàn|nghin|ngan|tr|triệu|trieu|đồng|dong|vnđ|vnd|đ)?(?=\s|$|[,.;?!])/iu;
export function prepareQuickExpense(text,now=new Date()){
 const clock=vietnamNow(now),q=foldText(text);
 const day=/\bhom kia\b/.test(q)?shift(clock.day,-2):/\bhom qua\b/.test(q)?shift(clock.day,-1):clock.day;
 const rest=String(text).normalize('NFC').replace(EXPENSE_PREFIX,'');
 const found=EXPENSE_AMOUNT.exec(rest),money=found?parseQuickMoney(found[0]):null;
 const title=(found?rest.slice(0,found.index)+' '+rest.slice(found.index+found[0].length):rest)
  .replace(/\b(?:hôm\s+(?:nay|qua|kia)|ngày\s+hôm\s+qua)\b/giu,' ').replace(/\s+/g,' ').replace(/^[\s,:;.\-–]+|[\s,:;.!?\-–]+$/g,'').slice(0,120);
 const assumptions=[day===clock.day?'Ngày: hôm nay, sửa nếu cần.':'Ngày: '+quickDate(day)+'.'];
 return {kind:'expense',title:title?title.charAt(0).toLocaleUpperCase('vi-VN')+title.slice(1):'',amount:money&&money>0?String(money):'',day,envelopeId:null,assumptions,note:'Ghi vào Dòng tiền của Ví như một khoản đã chi. Số dư hiện có không tự trừ; cập nhật trong Ví nếu cần.'};
}

// Gợi ý hũ cho khoản chi theo nội dung: trước hết là tên hũ có trong nội dung, rồi đến nhóm ăn uống và đi lại.
// Không đoán khi không chắc: trả về null để người dùng tự chọn.
const EXPENSE_ENVELOPE_GROUPS=[
 {text:/\b(?:(?:(?:do|thuc) )?an\b(?! (?:toan|ninh|tam|nhien|khang)\b)|(?:uong|com|pho|bun|mien|chao|xoi|banh mi|banh|hu tieu|lau|nuong|ca phe|cafe|tra sua|tra da|nuoc mia|sinh to|di cho|food|shopeefood|baemin)\b)/,envelope:/\b(?:an uong|an trua|an sang|an toi|an vat|bua an|do an|thuc an|di cho)\b/},
 {text:/\b(?:xang|do xang|grab|be|xanh sm|xe om|taxi|xe buyt|bus|gui xe|ve xe|di lai|di chuyen|tau|may bay)\b/,envelope:/\b(?:di lai|di chuyen|xang|gui xe|ve xe)\b/},
];
export function suggestQuickEnvelope(title,envelopes){
 const q=foldText(String(title||''));if(!q.trim()||!Array.isArray(envelopes))return null;
 const named=envelopes.map(item=>({id:item.id,name:foldText(String(item.name||'')).replace(/\s+/g,' ').trim()})).filter(item=>item.id&&item.name.length>=2);
 const escape=text=>text.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
 const exact=named.filter(item=>new RegExp('(?:^|\\b)'+escape(item.name)+'(?:\\b|$)').test(q)).sort((a,b)=>b.name.length-a.name.length)[0];
 if(exact)return exact.id;
 for(const group of EXPENSE_ENVELOPE_GROUPS){if(!group.text.test(q))continue;const hit=named.find(item=>group.envelope.test(item.name));if(hit)return hit.id;}
 return null;
}

export function prepareQuickAction(text,now=new Date()){
 text=String(text).normalize('NFC').trim().slice(0,500);const q=foldText(text),route=routeAssistant(text),schedule=readQuickSchedule(text,now);
 if(!text)return null;
 if(['urgent','help','specialist','boundary-service','boundary-money','boundary-paperwork','boundary-safety','boundary-wellbeing'].includes(route.kind))return {kind:'route',title:route.action.label,note:route.text,action:route.action};
 if(QUICK_EXPENSE_VERB.test(q))return prepareQuickExpense(text,now);
 const bill=/\bchia\b/.test(q)&&/\b(nguoi|ban)\b/.test(q);
 if(bill){const people=/\b(?:cho|thanh|cua)?\s*(\d+)\s*(?:nguoi|ban)\b/.exec(q);const amountText=people?q.slice(0,people.index)+' '+q.slice(people.index+people[0].length):q;if(/\b(giam gia|phi|tip|tra truoc|theo mon|khong deu|phan tram|da tra)\b/.test(q)||(amountText.match(/\d[\d.,]*/g)||[]).length>1)return {kind:'route',title:'Chia hóa đơn nhiều khoản',note:'Mở bảng chia theo khoản để giữ đủ tiền, phí và phần đã trả.',action:{label:'Mở bảng chia tiền',appId:'money',variant:'bill'}};const amount=/\b([\d][\d.,]*\s*(?:trieu|nghin|ngan|vnd|dong|tr\b|k\b|d\b)?)/.exec(amountText);const total=amount&&!/-\s*\d/.test(amountText)?parseQuickMoney(amount[1]):null;return {kind:'bill',title:'Chia đều hóa đơn',amount:total===null?'':String(total),people:people?Number(people[1]):2,assumptions:people?[]:['Tạm chia cho 2 người; bạn có thể sửa.'],note:'Bảng tính chia đều, chưa ghi nhận ai đã trả.'};}
 if(/\b(nhac|loi nhac)\b/.test(q)){let {day,time}=schedule;const assumptions=[];
  if(!schedule.error){if(!day){day=schedule.clock.day;if(time&&time<=schedule.clock.time)day=shift(day,1);assumptions.push(`Ngày gợi ý: ${quickDate(day)}.`);}if(!time){if(day===schedule.clock.day){const later=vietnamNow(new Date(now.getTime()+30*60000));time=later.time;if(later.day!==day){day=later.day;assumptions.push(`Chuyển sang ${quickDate(day)} để còn thời gian chuẩn bị.`);}}else time=schedule.period?{sang:'09:00',trua:'12:00',chieu:'14:00',toi:'19:00'}[schedule.period]:/tối\s+(mai|nay)/iu.test(text)?'19:00':/\bchieu (mai|nay)\b/.test(q)?'14:00':'09:00';assumptions.push('Giờ gợi ý; chạm để sửa nếu cần.');}}
  return {kind:'reminder',title:schedule.title||text,day,time,repeat:schedule.repeat,assumptions,error:schedule.error,note:'Hiện khi mở app. Sau khi lưu, có thể tải sang lịch điện thoại.'};
 }
 if(/\b(soan do|xep do|xep hanh ly|hanh ly|du lich|cong tac|ve que|tui hang ngay|ra cua)\b/.test(q)){
  const duration=/\b(\d{1,2})\s*ngay\b/.exec(q);const everyday=/\b(tui hang ngay|ra cua)\b/.test(q);const days=duration?Number(duration[1]):everyday?1:2;
  return {kind:'packing',title:/ve que/.test(q)?'Về quê':/cong tac/.test(q)?'Công tác':everyday?'Túi ra cửa':'Chuyến đi của bạn',context:{days,purpose:everyday?'everyday':/ve que/.test(q)?'visit':/cong tac/.test(q)?'work':'personal',weather:/\b(troi mua|co mua|mua lon)\b/.test(q)?'rain':/\b(troi lanh|ret|lanh)\b/.test(q)?'cold':/\b(troi nang|nang nong)\b/.test(q)?'sun':'none',air:/may bay/.test(q)},assumptions:!duration&&!everyday?['Tạm chuẩn bị cho 2 ngày; bạn có thể sửa.']:[],note:'Danh sách gợi ý; chỉ bạn đánh dấu những món đã tự xếp.'};
 }
 if(/\b(don|sap xep)\b/.test(q)&&/\b(phong|nha|bep|ban|giuong|ghe|quan ao|loi ra|loi di|khach)\b/.test(q)&&!/^(?:them|tao|ghi)\s+(?:mot\s+)?viec\b/.test(q)){
  const zone=/bep/.test(q)?'kitchen':/giuong|ghe/.test(q)?'bed':/quan ao/.test(q)?'clothes':/loi (ra|di)/.test(q)?'entry':/khach/.test(q)?'guest':'desk';
  return {kind:'home',title:'Một góc để bắt đầu',zone,light:/2\s*phut|nhe|met|it suc/.test(q),assumptions:zone==='desk'&&!/ban/.test(q)?['Bắt đầu từ mặt bàn; có thể đổi góc.']:[],note:'Các bước để bạn thực hiện; app lưu tiến độ bạn đánh dấu.'};
 }
 if(/\b(soan|viet|nhan|gui|tin nhan|bao tre|xin nghi|tu choi)\b/.test(q)){
  let draft='',scenario='roommate';
  if(/bao tre|den muon|di tre/.test(q)){const mins=/\b(\d{1,3})\s*phut\b/.exec(q);draft=`Mình xin báo sẽ đến muộn${mins?` khoảng ${mins[1]} phút`:''}. Mong bạn thông cảm. Mình sẽ cập nhật nếu giờ đến có thay đổi.`;scenario='work';}
  else if(/xin nghi/.test(q)){draft=`Em chào anh/chị. Em muốn xin nghỉ${schedule.day?` ngày ${quickDate(schedule.day)}`:''}. Anh/chị xem giúp em và cho em biết phần cần bàn giao nhé.`;scenario='leave';}
  else if(/tu choi/.test(q)){draft='Cảm ơn bạn đã nghĩ tới mình. Lần này mình chưa thể nhận lời. Mong bạn thông cảm nhé.';scenario='decline';}
  else if(/chu tro|chu nha/.test(q)){draft='Em chào anh/chị. Em có một việc ở phòng muốn trao đổi. Anh/chị cho em xin thời điểm thuận tiện để cùng xem và chốt cách xử lý nhé.';scenario='landlord';}
  if(draft)return {kind:'writing',title:'Bản nháp để bạn gửi',draft,scenario,note:'Sửa trực tiếp rồi sao chép. Chưa có tin nhắn nào được gửi.'};
 }
 if(/^(?:can mua|mua|di cho mua|them vao danh sach mua)\b/.test(q)){
  const prefix=/^(?:can mua|mua|di cho mua|them vao danh sach mua)\s*[:,-]?\s*/.exec(q);const clean=text.slice(prefix?.[0].length||0);
  const titles=[...new Map(clean.split(/[,;\n]|\s+và\s+/iu).map(t=>t.trim()).filter(Boolean).map(t=>[foldText(t),t.slice(0,120)])).values()].slice(0,30);
  return {kind:'shopping',title:'Danh sách cần mua',titles,note:'Thêm vào Cần mua, tự bỏ qua món đang có trong danh sách. Chưa đặt hàng.'};
 }
 if(/^(?:(?:them|tao|ghi)\s+)?(?:mot\s+)?viec\b/.test(q))return {kind:'task',title:schedule.title||text,day:schedule.day,error:schedule.error,note:'Lưu vào Việc; ngày dự kiến không tự bật thông báo.'};
 if(route.kind!=='capture')return {kind:'route',title:route.action.label,note:route.text,action:route.action};
 return {kind:'note',title:text.replace(/^ghi lại\s*:\s*/iu,'')||text,note:'Ghi nhanh để giữ lại. Chưa tự biến thành nhiệm vụ.'};
}

export function quickBill(amount,people){const total=parseQuickMoney(String(amount)),n=Number(people);if(total===null||!Number.isInteger(n)||n<1||n>30)return null;return {total,people:n,shares:allocateMoney(total,Array(n).fill(1))};}

/** Rank only records the user actually has. No demo tasks, inferred habits or scores. */
export function actionCandidates(values,tasks,now=new Date(),conflicts={},allTasks=false){
 const actions=[],clock=vietnamNow(now),d=values.diary;
 if(!conflicts.diary&&!quietNow(d.quiet,clock.time)){
  const due=dueReminders(d.reminders,now).sort((a,b)=>(a.occurrence+a.time).localeCompare(b.occurrence+b.time));
  if(due[0]){const r=due[0];actions.push({id:`reminder:${r.id}:${r.occurrence}`,kind:'reminder',recordId:r.id,occurrence:r.occurrence,title:r.title,reason:`Đến hạn ${r.time} · ${quickDate(r.occurrence)}`,label:'Đã xem',appId:'calendar',score:100});}
 }
 const eligible=todayTasks(tasks,clock.day);
 for(const task of (allTasks?eligible:eligible.slice(0,1)))actions.push({id:`task:${task.id}`,kind:'task',recordId:task.id,title:task.text,reason:task.dueOn?`${task.dueOn<clock.day?'Qua ngày dự kiến':'Dự kiến hôm nay'}${task.dueOn<clock.day?' · '+quickDate(task.dueOn):''}`:'Việc bạn đã ghi, chưa đặt ngày',label:'Đã làm',appId:'tasks',score:task.dueOn?90:45});
 if(!conflicts.finance){const budget=budgetSummary(values.finance);if(budget.remaining!==null&&budget.remaining<0)actions.push({id:'finance:budget',kind:'money',title:'Xem lại các khoản cần dành',reason:'Các khoản đã nhập vượt số tiền hiện có.',label:'Xem số tiền',appId:'money',score:85});}
 const p=values.packing;
 if(!conflicts.packing&&p.updatedAt&&!p.ready){const pending=p.items.filter(i=>i.active&&!['PACKED','AVAILABLE_THERE','NOT_TAKING'].includes(i.state));const item=pending.find(i=>i.round===p.round)||pending[0];if(item)actions.push({id:`packing:${item.id}`,kind:'packing',recordId:item.id,title:item.title,reason:p.title||`Chuyến ${p.context.days} ngày đang soạn`,label:item.round===2?'Đã kiểm tra':'Đã xếp',appId:'pack',score:70});}
 if(!conflicts.shopping){const list=values.shopping.items.filter(i=>!i.deletedAt&&!i.bought&&i.need==='now');if(list.length)actions.push({id:'shopping:now',kind:'shopping',title:`${list.length} món cần mua`,reason:list.slice(0,3).map(i=>i.title).join(' · '),label:'Mở danh sách',appId:'shopping',score:60});}
 const h=values.home,session=h.sessions[h.zone];
 if(!conflicts.home&&h.updatedAt&&session&&!session.done&&session.checks.length)actions.push({id:`home:${h.zone}`,kind:'home',title:'Tiếp tục góc đang dọn',reason:'Các bước đã đánh dấu vẫn được giữ.',label:'Làm tiếp',appId:'homecare',score:50});
 if(!conflicts.writing&&values.writing.draft.trim()&&values.writing.updatedAt)actions.push({id:'writing:draft',kind:'writing',title:'Bản nháp đang viết',reason:values.writing.draft.trim().slice(0,100),label:'Mở bản nháp',appId:'message',score:30});
 if(allTasks)actions.push(...dayContextActions(values,clock.day,conflicts));
 return actions.sort((a,b)=>b.score-a.score);
}

export function nextActions(values,tasks,now=new Date(),conflicts={}){
 return actionCandidates(values,tasks,now,conflicts).slice(0,3);
}
