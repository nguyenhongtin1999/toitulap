import {foldText} from './everyday-math.mjs';
import {routeAssistant} from './assistant-router.mjs';
import {QUICK_EXPENSE_VERB,prepareQuickAction} from './quick-start.mjs';
import {ASSISTANT_APPS,assistantApp} from './assistant-catalog.mjs';
import {parseAssistantResponse} from './assistant-protocol.mjs';
import {assistantFollowUpKind,assistantThreadContext} from './assistant-conversation.mjs';
import {assistantDailyChoices} from './assistant-daily.mjs';
import {assistantRecordQuery,assistantRecordSourceTitle} from './assistant-records.mjs';
import {checklistChatReply} from './checklist-chat.mjs';
import {assistantPlan,assistantPlanOutline} from './assistant-plans.mjs';
import {assistantAmount,assistantTopic} from './assistant-topics.mjs';
import {assistantExpiringRows,assistantUnpaidRows,assistantWeekRange,assistantWeekRows,assistantWeekTitle,assistantExpiringTitle,assistantUnpaidTitle} from './assistant-week.mjs';
import {COMMUNITY_OPEN,lockedText} from './launch-locks.ts';
export {assistantAmount};
const match=(q,pattern)=>pattern.test(q);
const has=(q,word)=>(' '+q+' ').includes(' '+word+' ');
const route=(id,label,variant)=>({...assistantApp(id).action,...(label?{label}:{}),...(variant?{variant}:{})});
const evidence=(context,ids)=>context.facts.filter(f=>ids.includes(f.sourceId));

/** Tiêu đề của câu trả lời khi chưa có hướng dẫn riêng (dùng để đếm trong bài kiểm tra 60 câu). */
export const ASSISTANT_FALLBACK_TITLE='Mình chưa có hướng dẫn riêng cho câu này';
const FALLBACK_HINTS=[
 [['tien','tieu','tiet kiem','luong','ngan hang','chuyen khoan','lai suat','lai kep','no'],'Xem tiền và khoản chi cần chú ý'],
 [['giay to','can cuoc','cccd','bang lai','tam tru','bao hiem','thu tuc','gia han','dang ky','ho chieu'],'Giấy tờ nào cần xem lại?'],
 [['mat dien','mat nuoc','ong nuoc','ro','ri','hong','cup dien','tac'],'Đồ trong nhà trục trặc, thử gì trước?'],
 [['bi lua','lua dao','lua','khan cap','nguy hiem'],'Tôi cần xử lý một sự cố'],
 [['ngu','met','stress','cang thang'],'Tôi muốn nhẹ đầu một chút'],
 [['nau','com','bua','an uong','mon'],'Ăn gì cho đỡ phải nghĩ?'],
 [['viec','thoi gian','deadline','hoc','thi','phong van','tri hoan'],'Việc nào nên làm trước?'],
 [['sep','nhan','tu choi','xin loi','noi khong'],'Tôi chưa biết nhắn thế nào'],
];
/** Gợi ý hỏi tiếp gần với từ trong câu (khớp nguyên từ); không đoán được thì dùng bộ gợi ý chung. */
export function assistantFallbackFollowUps(q){
 const padded=' '+String(q).replace(/[^\p{L}\p{N}]+/gu,' ').trim()+' ';
 const picked=FALLBACK_HINTS.filter(([words])=>words.some(word=>padded.includes(' '+word+' '))).map(([,prompt])=>prompt).slice(0,3);
 return picked.length?picked:['Ăn gì cho đỡ phải nghĩ?','Việc nào nên làm trước?','Tôi chưa biết nhắn thế nào','Tôi cần xử lý một sự cố'];
}

export function assistantIntent(text){
 const q=foldText(text).trim();
 /* Đợt 1 (S1, S2): cảm xúc nặng và những câu trước đây đi sai hướng, xét trước các nhánh khác. */
 const asks=!match(q,/^(?:soan|viet|nhan|gui|ghi|nhac|them|tao|tim)\b/);
 if(asks&&match(q,/muon khoc|dang khoc|\bkhoc (?:hoai|mai|nhieu|mot minh|qua)|co don|lac long|tui than|that vong|tuyet vong|chan nan|nan long|bat luc|\bbuon\b(?! (?:ngu|cuoi|ban|lau))|khong on|nho nha|lo au|hoang so|so hai|ap luc qua|chan doi|vo dung/))return 'feelings';
 if(asks&&match(q,/mat ngu|kho ngu|khong ngu duoc|thuc trang|tran troc|ngu (?:ngon|sau|du giac)(?: hon)?\b|ngu khong (?:ngon|sau)|giac ngu/))return 'sleep';
 if(QUICK_EXPENSE_VERB.test(q)||match(q,/^(?:ghi|them|luu|nhap) (?:mot )?(?:khoan )?(?:chi|tieu)\b|^(?:vua|da|hom nay) (?:chi|tieu) (?:het )?\d/))return 'expense';
 if(match(q,/(?:mat|roi|danh roi|that lac|bi trom|bi moc|bi giat) (?:cai |chiec )?(?:vi|bop|vi tien|the atm|the ngan hang)\b/))return 'lostwallet';
 if(match(q,/luong\b.*\b(?:chia|phan bo|tinh)\b|\b(?:chia|phan bo)\b.*\bluong|lap ngan sach/))return 'budget';
 if(match(q,/tap the duc|tap gym|tap yoga|chay bo|van dong|tap luyen/))return 'exercise';
 if(!match(q,/^(?:them|tao|ghi|nhac|soan|viet)\b/)&&match(q,/(?:tim|kiem) (?:viec lam|cong viec|viec part)|viec lam them|tim viec (?:lam )?them|lam them (?:buoi|cuoi tuan|ngoai gio)|part ?time/))return 'job';
 if(match(q,/ty gia|gia vang|gia (?:usd|do la|dola|bitcoin)|chung khoan/))return 'live';
 /* Đợt 3 (N6): câu hỏi về dữ liệu đã ghi. */
 if(asks&&match(q,/tom tat (?:tuan nay|tuan|7 ngay)|(?:nhin lai|tong ket|diem lai) tuan nay|tuan nay (?:cua (?:minh|toi) )?(?:the nao|ra sao|lam duoc gi|da lam gi)/))return 'week';
 if(asks&&match(q,/(?:\bdo\b|\bmon\b|thuc pham|do an|giay to|cai gi|nhung gi|co gi|thu gi)[^?]*\bhet (?:han|date)\b|\bhet (?:han|date)\b[^?]*(?:do nao|mon nao|cai nao|giay to nao)/))return 'expiring';
 if(asks&&match(q,/(?:\bkhoan\b|\btien\b|hoa don|\bbill\b)[^?]*(?:chua (?:dong|tra|thanh toan)|dong chua|tra chua|den han|toi han|qua han)|(?:chua (?:dong|tra)|con no) (?:tien|khoan|hoa don|gi|nao)/))return 'unpaid';
 if(assistantRecordQuery(text))return 'lookup';
 if(match(q,/du lieu|ban biet gi|dua vao dau|ban doc|quyen rieng tu/))return 'data';
 if(match(q,/ho so ca nhan|trang ca nhan|ho so va lua chon/))return 'profile';
 if(match(q,/sap ra ngoai|truoc khi (ra ngoai|ra cua|di lam|di hoc)|chuan bi ra ngoai|ra ngoai.*(can|nho|mang)/))return 'leaving';
 if(match(q,/chia (tien|hoa don)|tinh bill/))return 'bill';
 if(match(q,/ban be|nhom|group|cong dong/))return 'explore';
 if(match(q,/luc nay.*(chon|lam)|goi y theo gio|hom nay nen/))return 'today';
 if(match(q,/da lam gi|da lam duoc|nhin lai|tong ket|hoat dong|ngay nay.*dien ra/))return 'review';
 if(match(q,/viec.*(truoc|dang giu|chia nho|buoc)|chia nho.*viec|deadline/))return 'tasks';
 if(match(q,/co lich|lich gi|moc.*can nho|loi nhac.*(da luu|dang bat)/))return 'calendar';
 if(match(q,/checklist|kiem tra nhung|kiem tra truoc|khao sat/))return 'checklist';
 if(match(q,/mon nao.*can mua|danh sach.*(can mua|chua mua)|xem.*can mua/))return 'shopping';
 if(match(q,/danh sach.*mang theo|soan.*con thieu|do.*chua chot/))return 'pack';
 if(match(q,/giay to|ho so|cccd|thu tuc/))return 'documents';
 if(match(q,/xem tien|khoan chi|chi tieu|so du|ngan sach|cuoi thang/))return 'money';
 if(match(q,/mua.*hay.*(de sau|chua)|co nen mua|dung mua voi/))return 'pausebuy';
 if(match(q,/an gi|an sang|mon sang|an trua|an toi|bua an|mon an|do an|bua.*chot|tu lanh|do dang co|mon dang co|nguyen lieu|nau nhanh|mon nhanh/))return 'meal';
 if(match(q,/mac gi|outfit|phoi do|trang phuc/))return 'clothing';
 if(match(q,/giat|nhan giat/))return 'laundry';
 if(match(q,/chuyen phong|chuyen nha|tim tro|ra rieng/))return 'moving';
 if(match(q,/di lai|xe buyt|xe may|gia xang|phuong tien|chuyen di hom nay/))return 'transport';
 if(match(q,/chua biet nhan|nhan the nao|tin nhan kho noi/))return 'write';
 if(match(q,/nhe dau|thu gian|tam trang|kho ngu|mat ngu|stress|qua tai|co don|\bbuon\b(?! (?:ban|lau))|met/))return 'mood';
 if(match(q,/suc khoe|di kham|bhyt|cham soc/))return 'health';
 if(match(q,/su co|lua dao|otp|mat dien thoai|quen chia|xe hong|mat giay/))return 'incident';
 if(match(q,/chon.*lua chon|chot.*lua chon/))return 'choose';
 if(match(q,/chuan bi.*viec|kiem tra truoc khi/))return 'prepare';
 // Explicit destination names and searchable app topics, using whole words.
 const matches=ASSISTANT_APPS.filter(app=>app.id!=='coach').map(app=>({app,score:app.keywords.reduce((score,word)=>has(q,word)?Math.max(score,word.length):score,0)})).filter(item=>item.score>0).sort((a,b)=>b.score-a.score);
 return matches[0]?.app.id||'unknown';
}

/* Mẫu 261: bảng so sánh gợi ý chung (chưa dựa trên dữ liệu của bạn), nút Chọn hỏi tiếp đúng hướng đó. */
const COMPARE_BREAKFAST={columns:[{title:'Dễ mang',note:'Bánh mì, xôi',prompt:'Tôi muốn một món sáng dễ mang'},{title:'Ngồi ăn',note:'Phở, hủ tiếu, bún',prompt:'Tôi muốn ngồi ăn sáng'},{title:'Đổi vị',note:'Bánh cuốn, bánh bao',prompt:'Tôi muốn đổi vị món sáng'}],rows:[{label:'Hợp khi',cells:['Đang vội','Còn 20–30 phút','Muốn đổi món']},{label:'Thời gian',cells:['Khoảng 5 phút','20–30 phút','Khoảng 10 phút']},{label:'Mang đi',cells:['Dễ','Không tiện','Tùy món']}],general:true};
const COMPARE_MEAL={columns:[{title:'Đồ có sẵn',note:'Trong tủ, trong bếp',prompt:'Xem các món đang có trong nhà'},{title:'Nấu nhanh',note:'Món quen, ít bước',prompt:'Tôi muốn nấu món nhanh'},{title:'Mua sẵn',note:'Cơm phần, món quen',prompt:'Tôi không muốn nấu'}],rows:[{label:'Thời gian',cells:['Ngắn nhất','15–30 phút','Tùy chỗ mua']},{label:'Chi phí',cells:['Thấp nhất','Thấp','Cao hơn']},{label:'Cần làm',cells:['Xem lại đồ đang có','Có đủ nguyên liệu','Chọn chỗ tiện đường']}],general:true};
const COMPARE_PAUSEBUY={columns:[{title:'Mua ngay'},{title:'Để sau',prompt:'Nhắc tôi xem lại món này sau 1 tuần'},{title:'Bỏ qua'}],rows:[{label:'Hợp khi',cells:['Cần dùng ngay','Chưa gấp, muốn chờ','Chỉ thích nhất thời']},{label:'Tiền',cells:['Trừ ngay','Giữ lại, xem sau','Giữ nguyên']},{label:'Bước tiếp',cells:['Ghi vào Ví tự lập','Đặt nhắc xem lại','Không cần làm gì']}],general:true};

/** Câu mở đầu khi nguồn bị tắt; Trò chuyện dựa vào đây để hiện thẻ “Cò Vàng chưa xem được …” (mẫu 254). */
export const ASSISTANT_SOURCE_OFF_TEXT='Bạn đã tắt dữ liệu phần này. Gợi ý dưới đây dùng nội dung có sẵn trong app.';

/** Authored local assistance. Facts are observed records, suggestions remain suggestions.
 * @returns {import('./assistant-types').AssistantReply} */
export function respondAssistant(text,context,options={}){
 text=String(text).normalize('NFC').trim().slice(0,500);
 let q=foldText(text),old=routeAssistant(text);const at=context.at;
 const followUp=assistantFollowUpKind(text);
 const make=(title,copy,sourceIds=[],steps=[],actions=[],followUps=[],mode='help',quickRequest,progress,choices=[],compare,outline)=>parseAssistantResponse({
  text:copy,...(quickRequest?{quickRequest,quickAt:at}:{}),
  detail:{title,mode,sourceIds:[...new Set(sourceIds)].slice(0,6),steps:steps.slice(0,followUp==='short'?1:4),followUps:followUps.slice(0,4),actions:actions.slice(0,3),at,...(progress?{progress}:{}),...(choices.length?{choices:choices.slice(0,followUp==='short'&&!(context.lookup?.total>1)?1:3)}:{}),...(compare?{compare}:{}),...(outline?{outline}:{})},
 });
 const facts=(ids)=>evidence(context,ids),factText=(ids)=>facts(ids).map(f=>f.text).slice(0,3);
 const sourced=(ids)=>ids.filter(id=>context.sources.some(s=>s.id===id&&s.state==='ready'));
 const unavailable=(id)=>{const state=context.sources.find(s=>s.id===id)?.state;return state==='disabled'?ASSISTANT_SOURCE_OFF_TEXT:state==='conflict'?'Phần này đang có hai bản dữ liệu khác nhau. Mở công cụ để chọn bản trước khi dùng kết quả.':state==='loading'?'Dữ liệu của bạn đang mở. Bạn có thể xem công cụ trước.':null;};
 if(old.kind==='urgent'||old.kind.startsWith('boundary-'))return make(old.kind==='urgent'?'Ưu tiên an toàn lúc này':'Chuẩn bị phần có thể làm trong app',old.text,[],[],[old.action],[],old.kind==='urgent'?'incident':'help');
 if(old.kind==='pets'||old.kind==='pets-urgent')return make(old.kind==='pets-urgent'?'Ưu tiên liên hệ thú y':'Chăm bé, giữ nhịp sống',old.text,[],[],[old.action],[],'prepare');
 if(old.kind==='specialist'&&!assistantRecordQuery(text)){
  const health=match(q,/kham|thuoc|benh|sot|giam can|tang can|thieu chat|rang/);
  return make(health?'Chuẩn bị điều muốn hỏi khi đi khám':'Rà thông tin trước khi quyết định',health?'Mình giúp gom câu hỏi và mở công cụ chuẩn bị đi khám. Chỉ từ những dòng đã ghi trong app chưa thể đánh giá tình trạng sức khoẻ hoặc chọn thuốc.':old.text,[],[],[health?route('health','Chuẩn bị đi khám'):old.action],[], 'check');
 }
 const checklistReply=checklistChatReply(text,options.messages||[],context);
 if(checklistReply)return parseAssistantResponse(checklistReply);
 const taskAnswer=(item,kind='next')=>{
  const task=item.task,plan=task?.plan,remaining=plan?.remaining||[];
  const progress=plan?{label:plan.name,done:plan.done,total:plan.total,parked:plan.parked}:undefined;
  if(task?.state==='waiting'||task?.state==='intention'){
   const waiting=task.state==='waiting';
   return make(waiting?'Việc này đang chờ':'Dự định bạn đang giữ','“'+task.title+'” '+(waiting?'đang ở Đang chờ. Khi điều đang chờ đã sẵn sàng, mở việc và chọn “Tiếp tục làm”.':'đang là dự định, chưa được chọn bắt đầu. Khi muốn làm, mở việc và chọn “Bắt đầu làm”.')+' Trạng thái hiện tại được giữ nguyên.',sourced(['tasks']),[],[item.action],['Việc nào nên làm trước?','Cập nhật lại'],'review',undefined,progress);
  }
  if(plan&&!remaining.length&&(plan.waiting||plan.intentions))return make('Kế hoạch còn bước chưa bắt đầu','Trong “'+plan.name+'” còn '+[plan.waiting?plan.waiting+' bước đang chờ':'',plan.intentions?plan.intentions+' bước dự định':''].filter(Boolean).join(' và ')+'. Các bước này chưa được coi là việc để làm ngay. Mở Việc để chọn khi đã sẵn sàng.',sourced(['tasks']),[],[route('tasks','Mở bàn việc')],['Việc nào nên làm trước?'],'review',undefined,progress);
  if(task?.state==='done'&&!remaining.length)return make(plan?'Các bước đang giữ đã được đánh dấu':'Việc này đã được đánh dấu xong',plan?plan.done===plan.total?'Bạn đã đánh dấu xong các bước còn giữ trong “'+plan.name+'”. Có thể xem lại kế hoạch; mình không tự thêm việc mới.':'Bước đang hỏi đã xong. Các bước chưa xong còn lại đang tạm cất; mở kế hoạch nếu muốn xem lại.':'Bạn đã đánh dấu xong “'+task.title+'”. Có thể xem lại việc này khi cần.',sourced(['tasks']),[],[item.action],['Việc nào nên làm trước?'],'review',undefined,progress);
  if(task?.state==='archived'&&!remaining.length)return make('Việc này đang tạm cất','“'+task.title+'” đang tạm cất. Mình giữ nguyên trạng thái đó; bạn có thể mở lại để xem khi muốn.',sourced(['tasks']),[],[item.action],['Việc nào nên làm trước?'],'review',undefined,progress);
  const target=['why','named'].includes(kind)?item.action:remaining[0]?{...item.action,label:'Xem bước này',recordId:remaining[0].id}:item.action;
  const reason=task?.dueOn?task.dueOn<=context.day?'Mốc bạn đã đặt cho việc này: '+task.dueOn.split('-').reverse().join('/')+'. Trạng thái và tiến độ lấy từ những bước bạn đã đánh dấu.':'Ngày bạn dự kiến là '+task.dueOn.split('-').reverse().join('/')+'; chưa cần coi đó là việc phải làm ngay hôm nay.':'Việc này chưa đặt ngày. Mình không suy ra nó gấp hơn những việc khác.';
  const copy=kind==='why'?reason:kind==='named'?'“'+task.title+'” · '+(task.state==='done'?'bạn đã đánh dấu xong':task.state==='archived'?'đang tạm cất':'vẫn đang mở')+'.'+(plan?' Trong “'+plan.name+'”, '+plan.done+'/'+plan.total+' bước còn giữ đã được đánh dấu.':'')+' Mở đúng mục này để xem lại; mình giữ nguyên trạng thái đã lưu.':plan?'Trong “'+plan.name+'”, '+plan.done+'/'+plan.total+' bước còn giữ đã được đánh dấu xong.'+(plan.parked?' '+plan.parked+' bước đang tạm cất.':'')+' Chọn một bước còn mở nếu thấy phù hợp lúc này.':'“'+(task?.title||item.text)+'” vẫn đang mở. Xem lại để chọn bước muốn xử lý lúc này; có thể đổi ngày hoặc tạm cất nếu chưa tiện.';
  const steps=kind==='named'?[task.title+(task.dueOn?' · dự kiến '+task.dueOn.split('-').reverse().join('/'):'')]:plan?remaining.slice(0,kind==='short'||kind==='next'?1:3).map(row=>row.title+(row.dueOn?' · dự kiến '+row.dueOn.split('-').reverse().join('/') : '')):[item.text];
  if(plan?.outcome&&kind!=='short')steps.push('Kết quả bạn đang hướng tới: '+plan.outcome);
  return make(kind==='why'?'Vì sao xem việc này?':kind==='named'?'Việc bạn muốn xem':plan?'Một bước trong '+plan.name:'Một bước cho việc đang giữ',copy,sourced(['tasks']),steps,[target],['Bước tiếp theo là gì?','Vì sao chọn việc này?','Cập nhật lại'],'split',undefined,progress);
 };
 const lookupAnswer=()=>{
  const lookup=context.lookup;
  if(!context.ready)return make('Đang mở dữ liệu của bạn','Đợi dữ liệu mở xong để tìm đúng mục của tài khoản hiện tại.',[],[],[],[],'check');
  if(lookup?.blockedIds.length===lookup?.sourceIds.length&&lookup?.sourceIds.length)return make('Nguồn này chưa sẵn sàng',unavailable(lookup.sourceIds[0])||'Mở công cụ để đối chiếu dữ liệu trước khi tìm lại.',[],[],lookup.sourceIds.slice(0,3).map(id=>assistantApp(id).action),[],'check');
  if(!lookup?.term)return make('Tìm lại điều bạn đã lưu','Nhắn tên việc, kế hoạch, bữa ăn, lời nhắc, đồ mang theo, giấy tờ hoặc khoản chi muốn xem. Ví dụ: “Tìm việc nộp hồ sơ thực tập”. Mình tìm theo tên trong phần dữ liệu bạn cho phép.',[],[],[],[],'check');
  if(!lookup.total)return make(lookup.focused?'Xem lại mục đang nói tới':'Chưa tìm thấy tên khớp',lookup.focused?'Mục này không còn trong dữ liệu đang mở. Mình chưa dùng lại nội dung cũ hoặc chuyển sang một mục cùng tên.':'Chưa thấy tên khớp trong phần dữ liệu được phép đọc. Thử một vài từ đặc trưng trong tên, hoặc mở công cụ để xem lại.'+(lookup.blockedIds.length?' Một số nguồn đang tắt hoặc chưa sẵn sàng.':''),[],[],lookup.sourceIds.length===1?[assistantApp(lookup.sourceIds[0]).action]:[route('library','Mở Thư viện ứng dụng')],[],'check');
  const matches=lookup.matches,ids=sourced(matches.map(row=>row.sourceId));
  if(matches.length===1&&matches[0].task)return taskAnswer({...matches[0],text:matches[0].note},followUp==='short'?'short':followUp==='why'?'why':'named');
  const choices=matches.map(row=>({title:row.title,note:row.note,action:row.action,sourceIds:[row.sourceId]}));
  const copy=matches.length===1?'Mục đã lưu trong '+assistantRecordSourceTitle(matches[0].sourceId)+'. Trạng thái bên dưới do bạn ghi nhận; mở để xem hoặc chỉnh lại.':'Có '+lookup.total+' mục có tên khớp.'+(lookup.total>3?' Mình hiển thị ba mục; thêm từ vào tên tìm nếu muốn thu hẹp.':'')+' Chọn theo ngày, trạng thái và ứng dụng bên dưới.';
  return make(followUp==='why'?'Căn cứ của mục đang xem':matches.length===1?'Mục bạn muốn xem':'Chọn đúng mục đã lưu',copy,ids,[],[],['Cập nhật lại','Ngắn hơn'],'check',undefined,undefined,choices);
 };
 const thread=followUp?assistantThreadContext(options.messages||[]):null;
 if(followUp){
  if(!thread)return make('Mình đang tiếp chuyện nào?','Chưa có nội dung trước đó đủ rõ để nối câu hỏi này. Chọn một chuyện, hoặc nhắn tên việc bạn muốn xem.',[],[],[],['Việc nào nên làm trước?','Ăn gì cho đỡ phải nghĩ?','Tôi chưa biết nhắn thế nào']);
  if(thread.previous.quickRequest)return make('Giữ bản bạn đang chuẩn bị','Bản có thể sửa nằm ở câu trả lời trước. Chọn “Xem bản chuẩn bị” để tiếp tục sửa rồi xác nhận; mình chưa lưu hoặc thay các chỗ bạn đang sửa.',[],[],[],[],'prepare');
  const priorIds=[...new Set([...thread.previous.detail.sourceIds,...(thread.focus?['tasks']:[])])];
  const blocked=priorIds.find(id=>['disabled','conflict','loading','unavailable'].includes(context.sources.find(s=>s.id===id)?.state));
  if(blocked)return make('Kiểm tra lại nguồn trước khi tiếp tục',unavailable(blocked)||'Chưa có kết quả mới từ phần này để tham chiếu. Bạn có thể mở ứng dụng để xem lại.',[],[],[assistantApp(blocked).action],[],'check');
  const focused=thread.focus?facts(['tasks']).find(f=>f.action?.recordId===thread.focus.recordId):null;
  if(thread.focus&&['next','why','refresh','short'].includes(followUp))return focused?taskAnswer(focused,assistantRecordQuery(thread.topic)&&['refresh','short'].includes(followUp)?'named':followUp):make('Xem lại việc đang nói tới','Không tìm thấy việc đó trong dữ liệu đang mở. Mình chưa dùng lại nội dung cũ hoặc chọn một việc khác thay bạn.',[],[],[route('tasks','Xem Việc của tôi')],['Việc nào nên làm trước?'],'check');
  if(thread.record&&assistantRecordQuery(thread.topic)&&['next','why','refresh','short'].includes(followUp))return lookupAnswer();
  if(followUp==='why'){
   const ids=sourced(priorIds),observed=factText(ids);
   return make('Căn cứ của gợi ý này',observed.length?'Mình dùng những bản ghi dưới đây ở thời điểm trả lời. Chúng giúp thu hẹp lựa chọn; bạn có thể mở công cụ để đối chiếu.':'Đây là gợi ý có sẵn theo tình huống bạn vừa hỏi. Chưa có bản ghi đủ cụ thể để mình kết luận lựa chọn nào tốt nhất cho bạn.',observed.length?ids:[],observed,thread.previous.detail.actions.filter(action=>!action.recordId),['Cập nhật lại'],'check');
  }
  const topicIntent=assistantIntent(thread.topic);
  if(['carry','sit','buy'].includes(followUp)&&topicIntent!=='meal')return make('Bạn đang nói đến bữa ăn nào?','Chọn một tình huống cụ thể để mình gợi ý đúng hướng.',[],[],[],['Chọn giúp tôi món ăn sáng để mua','Ăn gì cho đỡ phải nghĩ?'],'choose');
  const choice=['carry','sit','buy'].includes(followUp)?followUp:thread.choice;
  text=thread.topic+(choice==='carry'?' Tôi muốn dễ mang đi.':choice==='sit'?' Tôi muốn ngồi ăn.':choice==='buy'?' Tôi không muốn nấu.':'');
  q=foldText(text);old=routeAssistant(text);
  if(old.kind==='urgent'||old.kind.startsWith('boundary-')||old.kind==='specialist'&&!assistantRecordQuery(text))return make('Mở đúng nơi hỗ trợ',old.text,[],[],[old.action],[],old.kind==='urgent'?'incident':'check');
 }
 const intent=assistantIntent(text);
 if(intent==='lookup')return lookupAnswer();
 const pick=(title,note,action,prompt)=>({title,note,action,sourceIds:[],...(prompt?{prompt}:{})});
 if(intent==='feelings')return make('Bạn không cần gồng lúc này','Buồn, muốn khóc hay thấy cô đơn đều là cảm giác thật, và bạn không phải xử lý gì ngay. Chọn một điều nhẹ dưới đây, hoặc kể thêm cho mình một câu. Nếu bạn đang nghĩ tới việc làm hại bản thân hoặc đang gặp nguy hiểm, hãy gọi 113 hoặc 115 và ở cạnh một người bạn tin.',[],[],[],['Tôi muốn nhẹ đầu một chút','Soạn lời nhờ người thân hỗ trợ'],'help',undefined,undefined,[
  pick('Nghỉ một chút','Thư giãn hoặc ghi lại cảm nhận trong Tâm trạng.',route('mood','Mở Tâm trạng')),
  pick('Nhắn một người mình tin','Soạn sẵn lời nhờ, bạn sửa rồi tự gửi.',route('message','Soạn lời nhờ người thân','support')),
  pick('Nghe nhạc nhẹ','Mở nhạc bạn đã thêm vào app.',route('music','Nghe nhạc của tôi')),
 ]);
 if(intent==='sleep')return make('Một đêm dễ ngủ hơn','Giấc ngủ dễ đến hơn khi buổi tối nhẹ nhàng. Thử một điều trước giờ ngủ: tắt màn hình sớm hơn một chút, nghe nhạc êm, hoặc ghi ra điều đang lo để đầu óc nhẹ bớt. Nếu mất ngủ kéo dài nhiều tuần hoặc ảnh hưởng tới sức khoẻ, nên hỏi bác sĩ.',[],[],[],['Tôi muốn nhẹ đầu một chút'],'help',undefined,undefined,[
  pick('Thư giãn trước khi ngủ','Thở chậm hoặc nghỉ một lúc trong Tâm trạng.',route('mood','Mở Tâm trạng')),
  pick('Nghe nhạc êm','Mở nhạc bạn đã thêm vào app.',route('music','Nghe nhạc của tôi')),
  pick('Ghi ra điều đang lo','Cất vào Ghi nhanh, mai xem lại.',route('notes','Mở Ghi nhanh')),
 ]);
 if(intent==='expense'){
  /* Đợt 3 (N2): ghi chi thành thẻ soạn sẵn ngay trong trò chuyện; chỉ lưu vào Ví khi bạn bấm Lưu. */
  if(prepareQuickAction(text,new Date(at))?.kind==='expense')return make('Mình soạn sẵn khoản chi','Bạn xem lại số tiền, nội dung và ngày rồi lưu vào Ví nhé.',sourced(['money']),[],[],[],'prepare',text);
  const amount=assistantAmount(text);
  return make('Ghi khoản chi này vào Ví','Mình chưa ghi thay bạn. Mở Dòng tiền trong Ví và thêm khoản tiền với số tiền, nội dung dưới đây. Khoản chỉ được lưu khi bạn xác nhận ở đó.',sourced(['money']),[amount.value?'Số tiền: '+amount.value:'',amount.note?'Nội dung: '+amount.note:''].filter(Boolean),[route('money','Ghi trong Dòng tiền','cash')],['Xem tiền và khoản chi cần chú ý'],'prepare');
 }
 if(intent==='lostwallet')return make('Mất ví: làm từng việc một','Ưu tiên khóa thẻ ngân hàng và ví điện tử liên quan qua ứng dụng hoặc tổng đài của ngân hàng. Sau đó báo mất đúng nơi nếu trong ví có giấy tờ, rồi lập danh sách giấy tờ cần làm lại. Hướng dẫn “Mất giấy tờ” trong Trung tâm Sự Cố có từng bước.',[],['Khóa thẻ và tài khoản liên quan','Trình báo hoặc xác nhận mất đúng nơi','Lập danh sách giấy tờ cần làm lại'],[{label:'Mở hướng dẫn Mất giấy tờ',appId:'incident',incidentId:'lost-documents'}],[],'incident');
 if(intent==='budget')return make('Chia tiền lương theo khoản cần dành','Bắt đầu từ số tiền thực nhận. Dành trước tiền nhà, điện nước và các khoản phải trả, rồi chia phần còn lại cho ăn uống, đi lại và để dành. Mở Kỳ này trong Ví để nhập và xem phần còn chưa phân.',sourced(['money']),factText(['money']),[route('money','Mở Kỳ này trong Ví','budget')],['Xem tiền và khoản chi cần chú ý'],'prepare');
 if(intent==='exercise')return make('Bắt đầu vận động nhẹ ở nhà','Chọn một khung giờ cố định và bắt đầu thật nhẹ, khoảng 10 phút đi bộ tại chỗ hoặc giãn cơ. Thêm vào Thói quen nếu muốn được nhắc; bỏ một hôm cũng không sao. Nếu đang có vấn đề sức khoẻ, hỏi bác sĩ trước khi tập nặng hơn.',[],[],[route('habits','Mở Thói quen')],[],'prepare');
 if(intent==='job')return make('Tìm việc làm thêm: phần mình giúp được','Cò Vàng chưa tìm tin tuyển dụng trên mạng. Mình có thể giúp bạn soạn tin hỏi tuyển dụng hoặc lời giới thiệu ngắn để sửa rồi tự gửi, và ghi lại việc cần chuẩn bị như CV hay giờ có thể làm.',[],[],[route('message','Mở Soạn lời')],['Thêm việc: chuẩn bị CV xin việc làm thêm'],'write');
 if(intent==='week'||intent==='expiring'||intent==='unpaid'){
  if(!context.ready)return make('Đang mở dữ liệu của bạn','Đợi dữ liệu mở xong để mình đối chiếu đúng bản ghi.',[],[],[],[],'check');
  if(intent==='week'){
   const rows=assistantWeekRows(context),range=assistantWeekRange(context.week);
   return make(assistantWeekTitle(context)||'Tuần này của bạn, theo những gì đã ghi',rows.length?'Tuần '+range+'. Mình chỉ đếm những gì bạn đã ghi trong các công cụ được phép; ngày không mở app không bị coi là không làm gì.':'Tuần '+range+' chưa có bản ghi nào trong phần dữ liệu bạn cho phép. Bạn có thể ghi việc, khoản chi hay bữa ăn, rồi hỏi lại.',sourced(['tasks','money','meal','journal','documents']),rows.slice(0,4),[route('tasks','Mở Việc'),route('money','Mở Ví','cash')],['Còn khoản nào chưa đóng?','Đồ nào sắp hết hạn?'],'review');
  }
  if(intent==='expiring'){
   const rows=assistantExpiringRows(context),off=['meal','documents'].every(id=>unavailable(id)===ASSISTANT_SOURCE_OFF_TEXT),someOff=['meal','documents'].some(id=>unavailable(id));
   return make(off||someOff&&!rows.length?'Sắp tới hạn, theo ngày bạn ghi':assistantExpiringTitle(context),off?ASSISTANT_SOURCE_OFF_TEXT:rows.length?'Đồ ăn có ngày trong 3 ngày tới và giấy tờ có mốc trong 30 ngày tới, theo ngày bạn nhập. Đồ ăn vẫn cần tự kiểm tra lại trước khi dùng.':'Chưa thấy đồ ăn tới ngày trong 3 ngày tới hay giấy tờ có mốc trong 30 ngày tới, theo ngày bạn đã nhập.',sourced(['meal','documents']),rows.slice(0,4),[route('meal','Mở đồ đang có','pantry'),route('documents','Mở Giấy tờ')],[],'check');
  }
  const rows=assistantUnpaidRows(context);
  return make(unavailable('money')?'Khoản chưa trả, theo Ví':assistantUnpaidTitle(context),unavailable('money')||(rows.length?'Các khoản chưa đánh dấu trả trong Ví, có ngày trong 14 ngày tới hoặc đã qua ngày. Trạng thái do bạn đánh dấu; app không kiểm tra với ngân hàng.':'Ví chưa có khoản nào chưa trả có ngày trong 14 ngày tới.'),sourced(['money']),rows.slice(0,4),[route('money','Mở Dòng tiền','cash')],['Tóm tắt tuần này của mình'],'check');
 }
 if(intent==='live')return make('Cò Vàng chưa có số liệu trực tiếp','Cò Vàng trả lời ngay trên máy nên chưa xem được tỷ giá, giá vàng hay các số thay đổi từng giờ. Hãy xem ở ngân hàng hoặc nguồn chính thức. Nếu bạn vừa đổi tiền, có thể ghi lại khoản đó trong Ví.',[],[],[route('money','Mở Ví')],[],'help');
 /* Mẫu 298, 301: kế hoạch dài chia phần (sơ đồ nhánh hoặc thời gian từng phần), gợi ý chung soạn sẵn. */
 const plan=assistantPlan(text);
 if(plan)return make(plan.title,plan.copy,[],[],plan.actions.map(a=>route(a.app,a.label,a.variant)),plan.followUps,plan.mode,undefined,undefined,[],undefined,assistantPlanOutline(plan,followUp==='short'));
 /* Đợt 2 (N1): chủ đề hay hỏi, nối với công cụ sẵn có (xem lib/assistant-topics.mjs). */
 const topic=assistantTopic(text);
 if(topic)return make(topic.title,topic.copy,sourced(topic.sources),topic.steps,topic.actions,topic.followUps,topic.mode);
 const readOnly=['lookup','data','review','today','leaving','tasks','calendar','checklist','shopping','pack','documents','money','pausebuy','write','choose','prepare','clothing','transport','explore','mood','health','incident','utilities','music','library','settings','notifications','profile','journal','focus','mentalMath'];
 const prepared=prepareQuickAction(text,new Date(at));
 const wantsPreparation=(match(q,/^(?:them|tao|ghi|nhac|can mua|mua|soan|viet|don|chia)\b/)||prepared?.kind==='reminder'&&intent!=='calendar')&&!match(q,/mua.*hay.*de sau|chia nho|soan.*con thieu/);
 if(prepared&&prepared.kind!=='route'&&prepared.kind!=='note'&&(wantsPreparation||!readOnly.includes(intent))){
  const labels={expense:['Mình soạn sẵn khoản chi','Bạn xem lại số tiền, nội dung và ngày rồi lưu vào Ví nhé.',['money']],reminder:['Mình soạn sẵn lời nhắc','Bạn xem lại rồi lưu vào Lịch nhé.',['calendar']],task:['Mình soạn sẵn một việc','Bạn xem lại rồi lưu vào Việc nhé.',['tasks']],bill:['Chia tiền, xem từng phần','Kiểm tra tổng tiền và số người. Phép chia chưa ghi nhận ai đã trả.',['money']],packing:['Danh sách cho chuyến đi','Chọn đúng thời lượng và tình huống, rồi rà từng món cần mang.',['pack']],home:['Một góc nhỏ để bắt đầu','Chọn góc muốn dọn, xem bản nhẹ và tự đánh dấu bước đã làm.',['homecare']],writing:['Mình soạn sẵn tin nhắn','Bạn đọc lại, sửa nếu cần rồi sao chép để tự gửi.',['message']],shopping:['Mình soạn sẵn danh sách cần mua','Bạn xem lại rồi thêm vào Cần mua nhé.',['shopping']]};
  const [title,copy,ids]=labels[prepared.kind]||['Bản chuẩn bị','Xem và sửa trước khi lưu.',[]];
  return make(title,copy,sourced(ids),factText(ids),[],[],prepared.kind==='writing'?'write':'prepare',text);
 }
 if(intent==='data')return make('Dữ liệu đang giúp Cò Vàng trả lời','Mình chỉ dùng các phần bạn cho phép trong ứng dụng. Bạn có thể xem nguồn và tắt từng nhóm ở mục “Dữ liệu được phép dùng”.',[],[],[route('settings','Mở quyền riêng tư')],['Hôm nay tôi đã làm gì?'],'review');
 if(intent==='today'||intent==='leaving'){
  if(!context.ready)return make('Đang mở dữ liệu của bạn','Đợi dữ liệu mở xong để mình đối chiếu đúng bản ghi. Bạn vẫn có thể chủ động xem Hôm nay.',[],[],[route('today','Xem Hôm nay')],[],'check');
  const leaving=intent==='leaving',choices=assistantDailyChoices(context,leaving),daily=context.daily;
  const ids=sourced([...(leaving?[]:daily?.sourceIds||[]),...choices.flatMap(choice=>choice.sourceIds)]);
  const known=choices.some(choice=>choice.sourceIds.length),copy=leaving?(known?'Rà những mục dưới đây từ bản ghi hiện tại. Mở để đối chiếu; xem thẻ chưa đánh dấu đồ đã xếp hoặc cuộc hẹn đã xong.':'Chưa có mục cụ thể từ Lịch, Soạn đồ hoặc Giấy tờ để rà. Chọn phần phù hợp với chuyến đi; không cần thêm một danh sách mới nếu chưa cần.'):'Bây giờ là '+context.time+' · '+(daily?.label||'Khoảng này')+'. '+(daily?.basis||'Theo giờ hiện tại ở Việt Nam')+'. '+(daily?.quiet?'Chọn một khoảng dễ chịu; không có việc phải hoàn thành ở đây.':'Chọn một điều tiện với mình lúc này; không cần làm hết các gợi ý.');
  return make(leaving?'Trước khi ra cửa':daily?.quiet?'Một khoảng yên lúc này':'Lúc này, chọn một điều thôi',copy,ids,[],[route('today','Xem toàn bộ Hôm nay')],leaving?['Danh sách mang theo còn thiếu gì?','Tôi có lịch gì cần nhớ?','Cập nhật lại']:['Cập nhật lại','Ngắn hơn'],'choose',undefined,undefined,choices);
 }
 if(intent==='bill')return make('Chia hóa đơn, nhìn rõ từng phần','Nhập số tiền, số người và cách chia trong Ví. Nếu muốn tính ngay ở đây, có thể nhắn “Chia 360k cho 3 người”.',sourced(['money']),[],[route('money','Mở bảng chia tiền','bill')],['Chia 360k cho 3 người'],'prepare');
 if(intent==='review'||intent==='journal'){
  const entries=facts(['journal']).filter(f=>f.day===context.day),count=context.counts.activities||0;
  return make('Ngày của bạn, theo những gì đã ghi',unavailable('journal')||(!context.remembered?'Bạn đang tắt sử dụng lịch sử hoạt động. Mình giữ gợi ý chung; bạn vẫn có thể chủ động mở Nhật ký.':count?'Có '+count+' hoạt động được ghi nhận hôm nay. Đây là phần app đã biết, không phải toàn bộ những gì bạn làm.':entries.length?'Bạn đã xác nhận các lựa chọn dưới đây hôm nay. Chưa có hoạt động đã diễn ra được ghi nhận; mình giữ riêng hai điều này.':'Chưa có hoạt động được ghi nhận hôm nay. Trong Nhật ký, bạn có thể xác nhận nhanh bữa ăn, giấc ngủ hoặc hoạt động đã diễn ra.'),sourced(['journal']),entries.slice(-3).map(f=>f.text),[route('journal','Xem ngày của tôi')],['Xem tiền và khoản chi cần chú ý','Tôi có lịch gì cần nhớ?'],'review');
 }
 if(intent==='tasks'){
  const taskFacts=facts(['tasks']),next=taskFacts.find(f=>f.action&&(!f.task||f.task.state==='pending'));
  if(!next&&(context.counts.waiting||context.counts.intentions))return make('Những điều bạn đang giữ',[context.counts.waiting?context.counts.waiting+' việc đang chờ':'',context.counts.intentions?context.counts.intentions+' dự định chưa bắt đầu':''].filter(Boolean).join(' · ')+'. Mở bàn việc để xem lại, hoặc chọn bắt đầu khi đã sẵn sàng.',sourced(['tasks']),[],[route('tasks','Mở bàn việc')],['Cập nhật lại'],'review');
  if(next?.task?.plan)return taskAnswer(next,followUp||'next');
  return make(next?'Một việc để xem trước':'Chọn một việc đáng làm',unavailable('tasks')||(next?'Đây là một việc đang mở'+(next.task?.dueOn?' theo mốc bạn đã đặt':' và chưa đặt ngày')+'. Chọn nếu muốn xử lý lúc này; bạn có thể đổi ngày hoặc tạm cất trong Việc.':'Mở Việc để xem những điều đang dở từ các mini app, hoặc giữ một dự định mới. Bạn có thể lọc theo nguồn và chọn bước tiếp theo cho mình.'),sourced(['tasks']),next?[next.text,'Mở việc, xem kết quả cần đạt và chọn bước đầu tiên.']:['Chọn theo chuyện đang cần gỡ: học/làm, tiền bạc, nhà hoặc bữa ăn.'],[next?.action||route('tasks','Mở bàn việc')],next?['Bước tiếp theo là gì?','Vì sao chọn việc này?','Cập nhật lại']:['Dọn phòng một bước nhẹ','Tôi muốn nhẹ đầu một chút'],'split');
 }
 if(intent==='calendar')return make('Mốc bạn đã chọn cần nhớ',unavailable('calendar')||(facts(['calendar']).length?'Những mốc dưới đây lấy từ lịch bạn đã đặt. “Đã xem” trong Lịch chỉ ghi nhận bạn đã xem lời nhắc.':context.counts.reminders?'Có '+context.counts.reminders+' lời nhắc đang bật; hiện chưa có lời nhắc tới hạn theo giờ Việt Nam.':'Chưa có lời nhắc đang bật. Có thể nói “Mai 8h nhắc mang hồ sơ” để chuẩn bị một bản.'),sourced(['calendar']),factText(['calendar']),[facts(['calendar']).find(f=>f.action)?.action||route('calendar','Xem Lịch')],['Mai 8h nhắc mang hồ sơ'],'check');
 if(intent==='checklist')return make('Rà đủ, rồi yên tâm đi tiếp',unavailable('checklist')||(context.counts.checklists?'Có '+context.counts.checklists+' lượt kiểm tra đang dở. Bạn có thể mở lại đúng lượt đã bắt đầu.':'Dùng Checklist khi cần rà các mục trước một tình huống. Trong Việc, bạn có thể theo dõi dự định, việc đang làm và điều đang chờ từ các mini app.'),sourced(['checklist']),factText(['checklist']),[facts(['checklist']).find(f=>f.action)?.action||route('checklist','Mở Checklist'),route('tasks','Mở bàn việc')],[],'check');
 if(intent==='shopping')return make('Danh sách bạn đã chọn cần mua',unavailable('shopping')||(context.counts.shopping?context.counts.shopping+' món chưa đánh dấu mua. Xem nhóm “Cần ngay” trước, rồi đối chiếu đồ đang có.':'Danh sách chưa có món đang chờ mua. Bạn có thể nói tên các món để chuẩn bị một danh sách, ví dụ “Cần mua trứng, rau”.'),sourced(['shopping','meal']),factText(['shopping']),[route('shopping','Xem Cần mua')],['Cần mua trứng, rau'],'check');
 if(intent==='pack')return make('Nhìn lại đồ đang soạn',unavailable('pack')||(context.counts.packPending?'Còn '+context.counts.packPending+' món chưa chốt. Mở từng món để chọn đã xếp, cần chuẩn bị hay không mang.':'Chưa có món chưa chốt trong danh sách đang mở. Nếu chuẩn bị chuyến mới, tạo danh sách riêng theo thời lượng chuyến đi.'),sourced(['pack']),factText(['pack']),[facts(['pack']).find(f=>f.action)?.action||route('pack','Mở Soạn đồ')],['Soạn đồ túi hằng ngày','Soạn đồ du lịch 2 ngày'],'check');
 if(intent==='money')return make('Tiền của bạn, từ số đã nhập',unavailable('money')||(facts(['money']).length?'Mình tách số đã biết với khoản còn thiếu thông tin. Các số này do bạn nhập trong Ví, không phải số dư lấy từ ngân hàng.':'Chưa có đủ số tiền để tính phần còn lại. Nhập số dư hiện có và các khoản cần dành trong Ví, rồi quay lại hỏi.'),sourced(['money']),factText(['money']),[facts(['money']).find(f=>f.action)?.action||route('money','Xem bảng tiền','budget')],['Chia tiền ăn','Mua món này hay để sau?'],'review');
 if(intent==='documents')return make('Rà hồ sơ, đỡ thiếu một lượt',unavailable('documents')||(context.counts.papersDue?context.counts.papersDue+' giấy tờ có mốc cần xem theo ngày bạn đã nhập. Mở tủ hồ sơ để đối chiếu yêu cầu thực tế.':'Mở giấy tờ hoặc bộ hồ sơ cho thủ tục sắp làm. Danh sách đã tích không xác nhận hồ sơ đã được tiếp nhận.'),sourced(['documents']),factText(['documents']),[route('documents','Mở Giấy tờ')],['Mai 8h nhắc mang hồ sơ'],'check');
 if(intent==='meal'){
  const morning=match(q,/an sang|mon sang/),slot=morning?'sang':match(q,/an trua/)?'trua':match(q,/an toi/)?'toi':context.daily?.slot;
  const planned=facts(['meal']).find(f=>f.action?.recordKind==='meal'&&f.meal?.status!=='eaten'&&(!slot||f.meal?.slot===slot||!f.meal?.slot));
  if(match(q,/nau nhanh|mon nhanh/))return make('Món nấu nhanh, ít bước','Chọn món quen chỉ cần 15–30 phút như trứng chiên, canh rau, mì xào hoặc cơm chiên với đồ đang có. Mở Bếp để xem ý tưởng theo nguyên liệu bạn đã ghi.',sourced(['meal']),[],[route('meal','Mở Bếp của bạn')],['Xem các món đang có trong nhà','Tôi không muốn nấu'],'choose');
  if(morning&&match(q,/doi vi|doi mon/))return make('Đổi vị bữa sáng','Nếu đã ăn bánh mì hay phở nhiều hôm, thử bánh cuốn, bánh bao hoặc cháo ở chỗ tiện đường. Chọn theo thời gian bạn còn có; muốn giữ lại thì lưu tên bữa trong Ăn uống.',sourced(['meal']),[],[route('meal','Mở Ăn uống')],['Tôi muốn một món sáng dễ mang','Tôi muốn ngồi ăn sáng'],'choose');
  if(morning&&match(q,/de mang|mang di/))return make('Ăn gọn trên đường','Có thể chốt bánh mì ở quán quen nếu cần dễ mang, hoặc xôi nếu muốn đổi món. Chọn chỗ tiện đường, rồi lưu tên bữa nếu bạn muốn xem lại.',sourced(['meal']),['Bánh mì: tiện mang theo; chọn nhân mình muốn ăn.','Xôi: đổi món nhanh, chọn phần vừa nhu cầu.'],[route('meal','Giữ bữa trong Thực đơn','plan')],['Tôi muốn ngồi ăn sáng'],'choose');
  if(morning&&match(q,/ngoi an/))return make('Có một khoảng ngồi ăn','Chọn một quán quen tiện đường: hủ tiếu, phở hoặc bún. Chốt theo món mình đang muốn ăn và thời gian còn có, không cần tìm thêm quá nhiều lựa chọn.',sourced(['meal']),[],[route('meal','Giữ bữa trong Thực đơn','plan')],['Tôi muốn một món sáng dễ mang'],'choose');
  if(!morning&&match(q,/de mang|mang di|khong muon nau/))return make('Một bữa tiện mang theo','Có thể chốt cơm phần, bánh mì hoặc món quen ở chỗ tiện đường. Chọn theo mức chi và khoảng giờ bạn có; muốn giữ lại lựa chọn thì mở Thực đơn.',sourced(['meal']),planned?[planned.text]:[],[route('meal','Xem Thực đơn','plan')],['Cập nhật lại'],'choose');
  if(planned&&!morning)return make('Bạn đã chọn sẵn một bữa',planned.text+' Có thể mở lại bữa này, hoặc chọn món khác nếu thực tế thay đổi.',sourced(['meal']),factText(['meal']).slice(1),[planned.action,route('meal','Chọn món khác','recipes')],['Chọn giúp tôi món ăn sáng để mua'],'choose');
  return make(morning?'Chốt nhanh một món để mua':'Bữa này, chọn theo cách tiện nhất',morning?'Nếu đang vội, chọn món quen trên đường đi thay vì phải chuẩn bị nguyên liệu. Mình gợi ý ba hướng để bạn chốt theo lúc này.':unavailable('meal')||'Nếu đã có đồ ăn trong nhà, xem lại trước khi mua thêm. Muốn đổi món thì mở Chọn món; muốn giữ bữa cho hôm nay thì mở Thực đơn.',sourced(['meal']),morning?['Cần dễ mang: bánh mì hoặc xôi.','Muốn ngồi ăn: phở, hủ tiếu hoặc bún ở quán quen.','Muốn đổi vị: bánh cuốn hoặc bánh bao, chọn nơi tiện đường.']:factText(['meal']),[route('meal','Xem Thực đơn','plan'),route('meal','Xem đồ đang có','pantry')],morning?['Tôi muốn một món sáng dễ mang','Tôi muốn ngồi ăn sáng']:['Chọn giúp tôi món ăn trưa','Xem các món đang có trong nhà'],'choose',undefined,undefined,[],morning?COMPARE_BREAKFAST:unavailable('meal')?undefined:COMPARE_MEAL);
 }
 if(intent==='write')return make('Chọn điều bạn cần nói','Mình chuẩn bị bản nháp ngắn, giữ lời nói rõ và có thể sửa. Bạn muốn báo trễ, xin nghỉ, nhắn chủ trọ hay từ chối một lời mời?',sourced(['message']),[],[route('message','Chọn tình huống trong Soạn lời')],['Soạn tin báo trễ 15 phút','Soạn lời xin nghỉ ngày mai','Soạn tin cho chủ trọ','Soạn lời từ chối'],'write');
 if(intent==='mood')return make('Chọn một khoảng vừa sức',unavailable('mood')||'Bạn có thể nghỉ, nghe nhạc hoặc nói chuyện với một người mình tin. Chọn điều thấy dễ chịu lúc này; không cần hoàn thành thêm một việc.',sourced(['mood']),factText(['mood']),[route('mood','Mở khoảng thư giãn'),route('music','Nghe nhạc của tôi')],['Soạn lời nhờ người thân hỗ trợ'],'help');
 if(intent==='pausebuy')return make('Đặt món định mua cạnh mức chi của mình','Nhập giá món, mức chi một bữa hoặc một ngày. Xem so sánh rồi quyết định mua, để sau hay bỏ qua; không cần chốt ngay.',sourced(['money','pausebuy']),[],[route('pausebuy','So sánh trước khi mua')],['Xem tiền và khoản chi cần chú ý'],'choose',undefined,undefined,[],COMPARE_PAUSEBUY);
 if(intent==='explore'&&!COMMUNITY_OPEN)return make(match(q,/ban be|nhom|group|cong dong/)?'Bạn bè và nhóm '+lockedText:'Đọc, xem và nghe trong Khám phá','Khám phá có bài đọc ngắn, cẩm nang, video và podcast. Góc cộng đồng, kết nối bạn bè và nhóm '+lockedText+'.',[],[],[route('explore','Mở Khám phá')],[],'help');
 if(intent==='explore')return make('Bạn bè và nhóm, ở lần cập nhật này',facts(['explore']).length?'Đây là các chỉ số tài khoản của bạn được phép xem, từ lần cập nhật cộng đồng gần nhất.':'Chưa có số liệu cộng đồng mới để tham chiếu. Mở Khám phá để xem nội dung hoặc kết nối lại.',sourced(['explore']),factText(['explore']),[route('explore','Xem bạn bè','friends'),route('explore','Xem nhóm','groups')],[],'review');
 if(intent==='incident')return make('Chọn đúng chuyện vừa xảy ra','Mở Trung tâm Sự Cố để chọn tình huống và bước hỗ trợ. Nếu có nguy hiểm ngay lúc này, ưu tiên nơi an toàn và người hỗ trợ tại chỗ.',[],[],[route('incident','Mở Sự Cố')],['Tôi nghi bị lừa đảo','Tôi mất điện thoại','Tôi quên chìa khoá'],'incident');
 if(intent==='choose'||intent==='prepare')return make(intent==='choose'?'Chốt một lựa chọn cụ thể':'Chuẩn bị cho chuyện sắp tới',intent==='choose'?'Chọn một chuyện ở dưới; mình mở đúng hướng để bạn đỡ phải nghĩ từ đầu.':'Bạn đang chuẩn bị ra ngoài, làm thủ tục hay chuyển phòng? Chọn một hướng, rồi sửa bản chuẩn bị cho đúng tình huống.',[],[],[],intent==='choose'?['Chọn giúp tôi món ăn sáng để mua','Mua món này hay để sau?','Hôm nay mặc gì?']:['Soạn đồ túi hằng ngày','Giấy tờ nào cần xem lại?','Tôi cần chuẩn bị chuyển phòng'],intent==='choose'?'choose':'prepare');
 const app=assistantApp(intent);
 if(app&&intent!=='coach')return make(app.title,unavailable(app.id)||app.note,sourced([app.id]),factText([app.id]),[app.action],[],options.mode||'help');
 if(old.kind!=='capture')return make('Một hướng để bắt đầu',old.text,[],[],[old.action],[],options.mode||'help');
 if(match(q,/^(ghi|luu|cat|toi co mot y tuong)/)&&prepared?.kind==='note')return make('Một ghi chú để giữ lại','Sửa câu này nếu muốn, rồi chọn lưu vào Ghi nhanh.',[],[],[],[],'prepare',text);
 /* S3: câu chưa có hướng dẫn riêng vẫn có việc để bấm ngay, kể cả ở chế độ Ngắn. */
 return make(ASSISTANT_FALLBACK_TITLE,'Cò Vàng trả lời theo các công cụ có trong app và chưa hiểu hết câu này. Bạn có thể nói thêm tình huống bằng một câu, ghi lại để tính sau, hoặc tìm công cụ phù hợp.',[],[],[],assistantFallbackFollowUps(q),'help',undefined,undefined,[
  {title:'Ghi lại để tính sau',note:'Soạn sẵn ghi chú từ câu này; chỉ lưu khi bạn xác nhận.',action:route('notes','Mở Ghi nhanh'),sourceIds:[],prompt:('Ghi lại: '+text).slice(0,200)},
  {title:'Tìm công cụ phù hợp',note:'Tìm theo tên hoặc tình huống trong Thư viện ứng dụng.',action:route('library','Mở Thư viện ứng dụng'),sourceIds:[]},
 ]);
}
