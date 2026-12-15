import {foldText} from './everyday-math.mjs';
import {budgetSummary} from './everyday-math.mjs';
import {walletLineRemaining} from './wallet-ledger.mjs';
import {describeAssistantTask} from './assistant-records.mjs';
import {assistantApp} from './assistant-catalog.mjs';
import {expiryState} from './papers-os.mjs';
import {parseAssistantResponse} from './assistant-protocol.mjs';

/** Records the person picks in the Công cụ sheet travel with ONE question.
 * Only titles, dates, amounts and recorded states are read: never note bodies,
 * ID numbers, places, contacts or attachments. Nothing here writes data. */
export const COACH_ATTACH_LIMIT=3;
export const COACH_ATTACH_TOOLS=[
 {id:'money',title:'Ví tự lập',kind:'payment',icon:'wallet',noun:'khoản',empty:'Chưa có khoản cần trả nào trong Ví tự lập.'},
 {id:'tasks',title:'Việc',kind:'task',icon:'list',noun:'việc',empty:'Chưa có việc đang giữ.'},
 {id:'calendar',title:'Lịch',kind:'reminder',icon:'calendar',noun:'lời nhắc',empty:'Chưa có lời nhắc nào.'},
 {id:'documents',title:'Giấy tờ',kind:'paper',icon:'file',noun:'giấy tờ',empty:'Chưa lưu giấy tờ nào.'},
];
const LIST_LIMIT=40;
/** Đề xuất khi một công cụ chưa có (hoặc thiếu) mục: không phải dữ liệu của bạn, chỉ là gợi ý để hỏi.
 * key: dạng không dấu để bỏ đề xuất trùng với mục bạn đã lưu. */
export const COACH_ATTACH_SUGGESTIONS={
 money:[
  {id:'suggest-tien-nha',title:'Tiền nhà tháng này',meta:'Khoản cố định hằng tháng',key:'tien nha',what:'trả tiền nhà'},
  {id:'suggest-tien-dien',title:'Tiền điện',meta:'Hoá đơn hằng tháng',key:'tien dien',what:'trả tiền điện'},
  {id:'suggest-tien-nuoc',title:'Tiền nước',meta:'Hoá đơn hằng tháng',key:'tien nuoc',what:'trả tiền nước'},
  {id:'suggest-internet',title:'Internet',meta:'Cước hằng tháng',key:'internet',what:'trả tiền internet'},
  {id:'suggest-tien-an',title:'Tiền ăn tuần này',meta:'Chi tiêu hằng ngày',key:'tien an',what:'xem lại tiền ăn tuần này'},
 ],
 tasks:[
  {id:'suggest-don-phong',title:'Dọn phòng cuối tuần',meta:'Việc nhà',key:'don phong',steps:['Gom rác và đồ cần giặt trước.','Dọn mặt bàn rồi tới sàn.','Hẹn 15 phút; xong phần nào hay phần đó.']},
  {id:'suggest-giat-do',title:'Giặt đồ',meta:'Việc nhà',key:'giat',steps:['Tách đồ màu và đồ trắng.','Xem nhãn giặt của món dễ hỏng.','Phơi ngay khi máy giặt xong.']},
  {id:'suggest-di-cho',title:'Đi chợ cuối tuần',meta:'Mua sắm',key:'di cho',steps:['Xem đồ đang có trước khi đi.','Ghi món cần mua vào Cần mua.','Đặt trước mức chi cho lần đi chợ.']},
  {id:'suggest-on-bai',title:'Ôn bài cho buổi học tới',meta:'Học tập',key:'on bai',steps:['Chọn một phần nhỏ nhất cần ôn.','Đọc lại 15 phút rồi tự tóm tắt.','Ghi điều chưa hiểu để hỏi.']},
  {id:'suggest-ho-so',title:'Chuẩn bị nộp hồ sơ',meta:'Giấy tờ',key:'ho so',steps:['Liệt kê giấy tờ nơi nhận yêu cầu.','Kiểm tra bản gốc và bản sao.','Chọn ngày nộp và đặt nhắc trước một ngày.']},
 ],
 calendar:[
  {id:'suggest-nhac-tien-nha',title:'Nhắc đóng tiền nhà',meta:'Hằng tháng',key:'tien nha',what:'Đóng tiền nhà',repeat:'hằng tháng'},
  {id:'suggest-goi-ve-nha',title:'Nhắc gọi về nhà',meta:'Hằng tuần',key:'goi ve nha',what:'Gọi về nhà',repeat:'hằng tuần'},
  {id:'suggest-do-rac',title:'Nhắc đổ rác',meta:'Hằng ngày',key:'do rac',what:'Đổ rác',repeat:'hằng ngày'},
  {id:'suggest-ngu-som',title:'Nhắc đi ngủ sớm',meta:'Hằng ngày',key:'ngu',what:'Chuẩn bị đi ngủ',repeat:'hằng ngày',time:'22:30'},
 ],
 documents:[
  {id:'suggest-can-cuoc',title:'Căn cước',meta:'Giấy tờ tuỳ thân',key:'can cuoc'},
  {id:'suggest-bang-lai',title:'Bằng lái xe',meta:'Đi lại',key:'bang lai'},
  {id:'suggest-hop-dong-thue',title:'Hợp đồng thuê nhà',meta:'Chỗ ở',key:'hop dong'},
  {id:'suggest-the-sinh-vien',title:'Thẻ sinh viên',meta:'Học tập',key:'sinh vien'},
  {id:'suggest-ho-chieu',title:'Hộ chiếu',meta:'Đi nước ngoài',key:'ho chieu'},
 ],
};
const suggestion=(appId,id)=>COACH_ATTACH_SUGGESTIONS[appId]?.find(item=>item.id===id)||null;
const suggestionItem=(tool,item)=>({appId:tool.id,recordKind:tool.kind,recordId:item.id,title:item.title,meta:item.meta,suggested:true});
const rows=value=>Array.isArray(value)?value:[];
const plain=value=>!!value&&typeof value==='object'&&!Array.isArray(value);
const short=(value,max)=>String(value??'').normalize('NFC').replace(/\s+/g,' ').trim().slice(0,max);
const safeId=id=>typeof id==='string'&&/^[a-zA-Z0-9_-]{1,120}$/.test(id);
const money=n=>n.toLocaleString('vi-VN')+' đ';
const dm=day=>day.slice(8,10)+'/'+day.slice(5,7);
const dmy=day=>dm(day)+'/'+day.slice(0,4);
const validDay=day=>typeof day==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(day)&&!Number.isNaN(Date.parse(day+'T12:00:00Z'));
const daysBetween=(from,to)=>Math.round((Date.parse(to+'T12:00:00Z')-Date.parse(from+'T12:00:00Z'))/86400000);
const shift=(day,n)=>new Date(Date.parse(day+'T12:00:00Z')+n*86400000).toISOString().slice(0,10);
const WEEKDAYS=['Chủ nhật','Thứ hai','Thứ ba','Thứ tư','Thứ năm','Thứ sáu','Thứ bảy'];
const weekday=day=>WEEKDAYS[new Date(day+'T12:00:00Z').getUTCDay()];
const lowerFirst=text=>/^\p{Lu}\p{Ll}/u.test(text)?text[0].toLocaleLowerCase('vi-VN')+text.slice(1):text;
const capital=text=>text?text[0].toLocaleUpperCase('vi-VN')+text.slice(1):text;
const quote=text=>'“'+text+'”';

export const coachAttachTool=id=>COACH_ATTACH_TOOLS.find(tool=>tool.id===id);
export const coachAttachToolTitle=id=>coachAttachTool(id)?.title||assistantApp(id)?.title||'Ứng dụng';

/** @returns {boolean} */
export function validCoachAttachment(value){
 if(!plain(value)||!Object.keys(value).every(key=>['appId','recordKind','recordId','title','meta','value','suggested'].includes(key)))return false;
 const tool=coachAttachTool(value.appId);
 if(value.suggested!==undefined&&(value.suggested!==true||!suggestion(value.appId,value.recordId)))return false;
 return !!tool&&tool.kind===value.recordKind&&safeId(value.recordId)&&typeof value.title==='string'&&!!value.title.trim()&&value.title.length<=80&&
  typeof value.meta==='string'&&value.meta.length<=60&&(value.value===undefined||typeof value.value==='string'&&!!value.value&&value.value.length<=30);
}
export function validCoachAttachments(list){
 return Array.isArray(list)&&list.length>0&&list.length<=COACH_ATTACH_LIMIT&&list.every(validCoachAttachment)&&new Set(list.map(item=>item.appId+':'+item.recordId)).size===list.length;
}
export const sameCoachAttachment=(a,b)=>a?.appId===b?.appId&&a?.recordId===b?.recordId;

// --- What each tool can attach -------------------------------------------------
const paymentLines=finance=>rows(finance?.lines).filter(line=>safeId(line?.id)&&typeof line.title==='string'&&(line.kind==='reserve'&&!line.carriedTo||line.kind==='expense'&&!line.paid));
function paymentItem(finance,line,today){
 const remaining=line.paid?null:walletLineRemaining(finance,line);
 const meta=line.paid?'Đã trả'+(validDay(line.day)?' · '+dm(line.day):''):line.kind==='expense'?(validDay(line.day)?'Dự kiến chi '+dm(line.day):'Dự kiến chi'):validDay(line.day)?(line.day<today?'Quá hạn ':'Hạn ')+dm(line.day):'Chưa đặt hạn';
 const amount=line.paid?Number(line.amount):remaining;
 return {appId:'money',recordKind:'payment',recordId:line.id,title:short(line.title,80)||'Khoản chưa đặt tên',meta,...(Number.isFinite(amount)&&amount!==null&&String(line.amount??'')!==''?{value:money(amount)}:{})};
}
const keptTasks=tasks=>rows(tasks).filter(task=>task&&!task.deletedAt&&task.promoted&&safeId(task.id)&&typeof task.text==='string');
function taskItem(task,kept,today){
 const described=describeAssistantTask(task,kept,today),plan=described.task.plan;
 return {appId:'tasks',recordKind:'task',recordId:task.id,title:described.title||'Việc chưa đặt tên',meta:short(capital(described.note).replace(new RegExp('(\\d{2}/\\d{2})/'+String(today).slice(0,4)+'\\b','g'),'$1'),60),...(plan?{value:short(plan.done+'/'+plan.total+' bước',30)}:{})};
}
const repeatLabel={daily:'Lặp hằng ngày',weekly:'Lặp hằng tuần',monthly:'Lặp hằng tháng'};
function reminderItem(reminder,today){
 const dated=validDay(reminder.day),past=dated&&reminder.repeat==='none'&&reminder.day<today;
 const meta=(dated?weekday(reminder.day)+' '+dm(reminder.day):'Chưa đặt ngày')+(reminder.time?' · '+reminder.time:'');
 const value=!reminder.active?'Đã tắt':past?'Đã qua':repeatLabel[reminder.repeat];
 return {appId:'calendar',recordKind:'reminder',recordId:reminder.id,title:short(reminder.title,80)||'Lời nhắc',meta:short(meta,60),...(value?{value}:{})};
}
const paperState={have:'Đang có',prepare:'Cần chuẩn bị',lost:'Bạn ghi bị mất'};
function paperItem(item,today){
 const state=expiryState(item.expiry,today);
 return {appId:'documents',recordKind:'paper',recordId:item.id,title:short(item.title,80),meta:paperState[item.state]||'Đã lưu',...(item.expiry?{value:state.kind==='past'?'Qua mốc '+dm(item.expiry):'Mốc '+dmy(item.expiry)}:{})};
}
const byDay=(a,b)=>(a||'9999').localeCompare(b||'9999');

/** One list per tool, filtered by what Cò Vàng may read (source state).
 * @returns {Record<string,{state:'ready'|'empty'|'disabled'|'conflict'|'loading'|'unavailable',items:any[],total:number}>} */
export function coachAttachableRecords(input={}){
 const values=input.values||{},today=input.today||'',sources=rows(input.sources),out={};
 for(const tool of COACH_ATTACH_TOOLS){
  const state=sources.find(source=>source.id===tool.id)?.state||'loading';
  if(['disabled','conflict','loading','unavailable'].includes(state)){out[tool.id]={state,items:[],total:0,suggestions:[]};continue;}
  let items=[];
  if(tool.id==='money'){
   const finance=values.finance,lines=paymentLines(finance);
   const open=lines.filter(line=>!line.paid).sort((a,b)=>byDay(a.day,b.day)),done=lines.filter(line=>line.paid).sort((a,b)=>byDay(b.day,a.day));
   items=[...open,...done].map(line=>paymentItem(finance,line,today));
  }else if(tool.id==='tasks'){
   const kept=keptTasks(input.tasks),open=kept.filter(task=>!task.done&&!task.archivedAt).sort((a,b)=>byDay(a.dueOn,b.dueOn));
   items=open.map(task=>taskItem(task,kept,today));
  }else if(tool.id==='calendar'){
   const list=rows(values.diary?.reminders).filter(reminder=>reminder&&safeId(reminder.id)&&typeof reminder.title==='string');
   const rank=reminder=>!reminder.active?2:reminder.repeat==='none'&&validDay(reminder.day)&&reminder.day<today?1:0;
   items=list.sort((a,b)=>rank(a)-rank(b)||byDay(a.day,b.day)||(a.time||'').localeCompare(b.time||'')).map(reminder=>reminderItem(reminder,today));
  }else{
   const list=rows(values.papers?.items).filter(item=>item&&!item.archived&&safeId(item.id)&&typeof item.title==='string'&&item.title.trim());
   items=list.sort((a,b)=>byDay(a.expiry,b.expiry)).map(item=>paperItem(item,today));
  }
  const saved=items.map(item=>foldText(item.title));
  const suggestions=(COACH_ATTACH_SUGGESTIONS[tool.id]||[]).filter(item=>!saved.some(title=>title.includes(item.key))).slice(0,items.length?3:5).map(item=>suggestionItem(tool,item));
  out[tool.id]={state:items.length?'ready':'empty',items:items.slice(0,LIST_LIMIT),total:items.length,suggestions};
 }
 return out;
}

// --- Answering with the attached records ---------------------------------------
/** Fresh data for one attachment; `missing` when it is no longer in the open data. */
function resolve(attachment,input){
 const values=input.values||{},today=input.today;
 if(attachment.suggested){const def=suggestion(attachment.appId,attachment.recordId);return def?{attachment:suggestionItem(coachAttachTool(attachment.appId),def),kind:'suggestion',def}:{attachment,missing:true};}
 if(attachment.appId==='money'){
  const finance=values.finance,line=paymentLines(finance).find(row=>row.id===attachment.recordId);
  if(!line)return {attachment,missing:true};
  const remaining=line.paid?0:walletLineRemaining(finance,line);
  return {attachment:paymentItem(finance,line,today),kind:'payment',line,remaining:String(line.amount??'')===''?null:remaining,budget:finance?budgetSummary(finance):null};
 }
 if(attachment.appId==='tasks'){
  const kept=keptTasks(input.tasks),task=kept.find(row=>row.id===attachment.recordId);
  if(!task)return {attachment,missing:true};
  return {attachment:taskItem(task,kept,today),kind:'task',task,described:describeAssistantTask(task,kept,today)};
 }
 if(attachment.appId==='calendar'){
  const reminder=rows(values.diary?.reminders).find(row=>row?.id===attachment.recordId);
  if(!reminder)return {attachment,missing:true};
  return {attachment:reminderItem(reminder,today),kind:'reminder',reminder};
 }
 const item=rows(values.papers?.items).find(row=>row?.id===attachment.recordId&&!row.archived);
 if(!item)return {attachment,missing:true};
 return {attachment:paperItem(item,today),kind:'paper',item,expiry:expiryState(item.expiry,today)};
}

/** A reminder prompt the existing in-chat draft understands ("lúc HH:MM ngày dd/mm[/yyyy]"). */
function reminderPlan(what,due,input,at='20:00'){
 const today=input.today,now=input.time||'00:00';
 let day,time,label;
 if(due&&due>today){day=shift(due,-1);time=at;}
 else {day=today;time=at;}
 if(day===today&&now>=at){day=shift(today,1);time=at==='20:00'?'09:00':at;}
 label=(time<'12:00'?'sáng ':'tối ')+(day===today?'nay':day===shift(today,1)?'mai':dm(day));
 const dayText=day.slice(0,4)===today.slice(0,4)?dm(day):dmy(day);
 return {label,prompt:'Nhắc tôi: '+capital(what)+' lúc '+time+' ngày '+dayText};
}
const remindChoice=(what,due,input,title)=>{const plan=reminderPlan(what,due,input);return {title:(title||'Hoặc nhắc')+' '+plan.label,note:'Soạn lời nhắc để bạn duyệt ngay trong trò chuyện',action:{label:'Hẹn nhắc',appId:'calendar'},sourceIds:[],prompt:plan.prompt};};
const open=(resolved,label)=>({label,appId:resolved.attachment.appId,...(resolved.attachment.appId==='money'?{variant:'cash'}:{}),recordId:resolved.attachment.recordId,recordKind:resolved.attachment.recordKind});

const asks=q=>({
 when:/tra luon|tra ngay|tra som|tra truoc|doi luong|khi nao|luc nao|bao gio|co nen|nen tra|hom nay|tuan nay/.test(q),
 afford:/du tien|du khong|con du|du de|du tra|thieu|bao nhieu/.test(q),
 start:/chia nho|bat dau|buoc|lam sao|the nao|tiep theo|lam gi truoc/.test(q),
 move:/doi gio|doi ngay|doi lich|lui|hoan|doi sang/.test(q),
 renew:/gia han|het han|lam lai|cap lai|con han/.test(q),
});

function paymentAnswer(r,q,input){
 const title=r.attachment.title,line=r.line,budget=r.budget,due=validDay(line.day)?line.day:'';
 const left=due?daysBetween(input.today,due):null,ask=asks(q);
 const what='trả '+lowerFirst(title);
 if(line.paid)return {title:'Khoản này đã ghi là đã trả',text:'Bạn đã đánh dấu trả '+quote(title)+(due?' (ngày '+dm(due)+')':'')+'. Không cần làm thêm; mở Ví tự lập nếu muốn xem lại.',steps:[],choices:[{title:'Xem lại '+title,note:'Mở khoản này trong Ví tự lập',action:open(r,'Xem khoản này'),sourceIds:['money']}]};
 const amount=r.remaining,dueText=due?(left<0?'Khoản này đã qua hạn '+dm(due)+' bạn ghi.':left===0?'Hạn là hôm nay.':left<=3?'Hạn '+dm(due)+', còn '+left+' ngày.':'Hạn '+dm(due)+', còn '+left+' ngày'+(ask.when?', trả sau cũng vẫn kịp':'')+'.'):'Bạn chưa đặt hạn cho khoản này.';
 const pay={title:amount!==null?'Đánh dấu đã trả '+money(amount):'Nhập số tiền rồi đánh dấu đã trả',note:'Mở đúng khoản này trong Ví tự lập để ghi',action:open(r,amount!==null?'Ghi đã trả':'Sửa khoản này'),sourceIds:['money']};
 const steps=[...(budget?.balance!==null&&budget?.balance!==undefined?['Số dư bạn nhập trong Ví: '+money(budget.balance)]:[]),...(amount!==null?[quote(title)+': '+money(amount)+(due?' · hạn '+dm(due):'')]:[]),...(budget?.remaining!==null&&budget?.remaining!==undefined?['Sau các khoản cần dành đã biết giá: '+(budget.remaining<0?'thiếu '+money(-budget.remaining):'còn '+money(budget.remaining))]:[])];
 if(amount===null)return {title:'Chưa biết số tiền của khoản này',text:quote(title)+' chưa có số tiền. Nhập số tiền trong Ví tự lập để mình so với số dư bạn đang có. '+dueText,steps,choices:[pay,remindChoice(what,due,input)]};
 const balance=budget?.balance;
 if(balance===null||balance===undefined)return {title:due&&left<=3?'Khoản này sắp tới hạn':'Chưa có số dư để so',text:quote(title)+' cần '+money(amount)+'. '+dueText+' Mình chưa biết số dư bạn đang có; nhập số dư trong Ví tự lập rồi hỏi lại để so cho đúng.',steps,choices:[pay,remindChoice(what,due,input)]};
 if(balance<amount)return {title:'Số dư hiện chưa đủ',text:'Khoản này cần '+money(amount)+', số dư bạn nhập là '+money(balance)+', còn thiếu '+money(amount-balance)+'. '+dueText+' Có thể hẹn nhắc vào lúc bạn có tiền.',steps,choices:[remindChoice(what,due,input,'Nhắc'),pay]};
 if(budget.remaining!==null&&budget.remaining<0)return {title:'Đủ trả khoản này, nhưng cần xem lại tổng',text:'Số dư bạn nhập ('+money(balance)+') đủ cho khoản này, nhưng các khoản cần dành đã biết giá đang vượt số dư '+money(-budget.remaining)+'. '+dueText+' Trả khoản nào trước là lựa chọn của bạn; xem hạn từng khoản trong Ví tự lập.',steps,choices:[pay,remindChoice(what,due,input)]};
 const soon=!due||left<=7;
 return {title:soon?'Trả luôn hôm nay được':'Trả lúc nào cũng còn kịp',text:'Số dư bạn nhập ('+money(balance)+') đủ cho '+money(amount)+'. '+(budget.remaining!==null?'Sau các khoản cần dành đã biết giá, bạn vẫn còn '+money(budget.remaining)+', nên trả sớm không lấy vào phần đã dành cho khoản khác. ':'')+dueText,steps,choices:[pay,remindChoice(what,due,input)]};
}

function taskAnswer(r,q,input){
 const d=r.described,task=d.task,plan=task.plan,ask=asks(q),due=validDay(task.dueOn)?task.dueOn:'';
 const left=due?daysBetween(input.today,due):null,what='làm '+lowerFirst(task.title);
 const view={title:'Mở việc này',note:'Đánh dấu xong, đổi ngày hoặc tạm cất trong Việc',action:open(r,'Mở việc này'),sourceIds:['tasks']};
 if(task.state==='done')return {title:'Việc này đã xong',text:'Bạn đã đánh dấu xong '+quote(task.title)+'.',steps:[],choices:[view]};
 if(task.state==='waiting'||task.state==='intention')return {title:task.state==='waiting'?'Việc này đang chờ':'Việc này còn là dự định',text:quote(task.title)+(task.state==='waiting'?' đang ở Đang chờ. Khi điều đang chờ đã sẵn sàng, mở việc và chọn “Tiếp tục làm”.':' chưa được chọn bắt đầu. Khi muốn làm, mở việc và chọn “Bắt đầu làm”.'),steps:[],choices:[view]};
 const dueText=due?(left<0?'Đã qua ngày dự kiến '+dm(due)+'. Có thể làm ngay một phần nhỏ, hoặc đổi ngày cho vừa sức.':left===0?'Bạn dự kiến làm hôm nay.':'Bạn dự kiến '+dm(due)+', còn '+left+' ngày.'):'Việc này chưa đặt ngày; mình không coi là gấp hơn việc khác.';
 const next=plan?.remaining?.[0];
 const steps=[...(plan?['Kế hoạch '+quote(plan.name)+': '+plan.done+'/'+plan.total+' bước đã xong']:[]),...(next?['Bước còn mở: '+next.title+(validDay(next.dueOn)?' · dự kiến '+dm(next.dueOn):'')]:[]),...(plan?.outcome?['Kết quả bạn hướng tới: '+short(plan.outcome,240)]:[])];
 const remind=remindChoice(what,due&&left>0?due:'',input);
 if(ask.start||!due&&!ask.when)return {title:next?'Bước tiếp theo đã có sẵn':'Bắt đầu từ một phần nhỏ',text:(next?'Trong '+quote(plan.name)+', bước còn mở là '+quote(next.title)+'. ':'Chọn một phần làm được trong 15 phút của '+quote(task.title)+', ví dụ mở tài liệu hoặc viết dòng đầu tiên. ')+dueText,steps,choices:[view,remind]};
 return {title:due&&left<=0?'Làm một phần ngay hôm nay':due?'Vẫn còn thời gian':'Chưa có ngày cho việc này',text:quote(task.title)+'. '+dueText,steps,choices:[view,remind]};
}

function reminderAnswer(r,q,input){
 const x=r.reminder,dated=validDay(x.day),past=dated&&x.repeat==='none'&&(x.day<input.today||x.day===input.today&&(x.time||'00:00')<input.time);
 const when=(dated?weekday(x.day).toLocaleLowerCase('vi-VN')+' '+dm(x.day):'chưa đặt ngày')+(x.time?' lúc '+x.time:'');
 const edit={title:'Đổi giờ hoặc tắt lời nhắc',note:'Mở đúng lời nhắc này trong Lịch',action:open(r,'Sửa lời nhắc'),sourceIds:['calendar']};
 const again=dated?remindChoice(lowerFirst(x.title),'',input,'Nhắc lại'):remindChoice(lowerFirst(x.title),'',input,'Đặt nhắc');
 if(!x.active)return {title:'Lời nhắc này đang tắt',text:quote(x.title)+' đang tắt nên sẽ không hiện. Mở Lịch để bật lại, hoặc đặt một lời nhắc mới.',steps:[],choices:[edit,again]};
 if(past)return {title:'Lời nhắc này đã qua',text:quote(x.title)+' đặt cho '+when+', đã qua. Nếu vẫn cần, đặt lại một lời nhắc mới.',steps:[],choices:[again,edit]};
 return {title:asks(q).move?'Dời lời nhắc trong Lịch':'Lời nhắc này đang bật',text:quote(x.title)+' sẽ hiện '+when+(x.repeat&&x.repeat!=='none'?' ('+repeatLabel[x.repeat].toLocaleLowerCase('vi-VN')+')':'')+'. Lời nhắc hiện khi bạn mở app.',steps:[],choices:[edit]};
}

function paperAnswer(r,q,input){
 const item=r.item,state=r.expiry,title=item.title;
 const view={title:'Xem giấy tờ này',note:'Mở trong Giấy tờ',action:open(r,'Xem giấy tờ này'),sourceIds:['documents']};
 const stateText=item.state==='lost'?'Bạn ghi giấy tờ này bị mất. Mở hướng xử lý mất giấy tờ trong Sự cố nếu cần làm lại.':item.state==='prepare'?'Bạn ghi giấy tờ này còn cần chuẩn bị.':'Bạn ghi đang có giấy tờ này.';
 if(state.kind==='unknown')return {title:'Chưa ghi mốc cho giấy tờ này',text:stateText+' Nếu giấy tờ có ngày hết hạn, thêm mốc trong Giấy tờ để mình nhắc trước.',steps:[],choices:[view]};
 const earlier=state.days>30?shift(item.expiry,-30):'';
 const remind=remindChoice('xem lại '+lowerFirst(title),earlier?shift(earlier,1):'',input,earlier?'Nhắc trước 30 ngày,':'Nhắc');
 if(state.kind==='past')return {title:'Đã qua mốc bạn ghi',text:quote(title)+' có mốc '+dmy(item.expiry)+', đã qua '+(-state.days)+' ngày. '+stateText+' Kiểm tra yêu cầu thực tế ở nơi cấp trước khi đi làm lại.',steps:[],choices:[view,remind]};
 if(state.kind==='soon')return {title:state.days===0?'Hôm nay là mốc bạn ghi':'Còn '+state.days+' ngày tới mốc',text:quote(title)+' có mốc '+dmy(item.expiry)+'. '+stateText+' Nên chuẩn bị sớm vì thủ tục có thể mất vài ngày.',steps:[],choices:[remind,view]};
 return {title:'Còn xa mốc '+dmy(item.expiry),text:quote(title)+' còn '+state.days+' ngày tới mốc bạn ghi. '+stateText+' Có thể đặt nhắc trước 30 ngày để không phải tự nhớ.',steps:[],choices:[remind,view]};
}

function suggestionAnswer(r,q,input){
 const def=r.def,title=def.title,app=r.attachment.appId,ask=asks(q);
 if(app==='money')return {title:'Khoản này chưa có trong Ví',text:quote(title)+' chưa được lưu trong Ví tự lập, nên mình chưa có số tiền và hạn để so với số dư bạn nhập. Thêm khoản này vào Ví, hoặc đặt lời nhắc để không quên.',steps:['Ghi số tiền và hạn trả trên hoá đơn hoặc tin nhắn báo phí.','Thêm vào Ví tự lập như một khoản cần dành.'],choices:[{title:'Thêm '+lowerFirst(title)+' trong Ví',note:'Mở Ví tự lập để nhập số tiền và hạn',action:{label:'Thêm trong Ví',appId:'money',variant:'cash'},sourceIds:[]},remindChoice(def.what,'',input)]};
 if(app==='tasks')return {title:ask.start?'Bắt đầu từ một phần nhỏ':'Vài bước cho việc này',text:quote(title)+' chưa có trong Việc. Đây là vài bước gợi ý; lưu thành việc nếu bạn muốn theo dõi.',steps:def.steps,choices:[{title:'Thêm “'+title+'” vào Việc',note:'Soạn sẵn để bạn xem lại rồi lưu',action:{label:'Thêm việc',appId:'tasks'},sourceIds:[],prompt:'Thêm việc: '+title},remindChoice('làm '+lowerFirst(title),'',input)]};
 if(app==='calendar'){const plan=reminderPlan(lowerFirst(def.what),'',input,def.time);return {title:'Đặt lời nhắc này',text:'Bạn chưa có lời nhắc '+quote(def.what)+'. Mình soạn sẵn lời nhắc '+def.repeat+', bạn chỉnh ngày giờ rồi lưu vào Lịch.',steps:[],choices:[{title:'Nhắc '+lowerFirst(def.what)+' '+plan.label+' · '+def.repeat,note:'Soạn lời nhắc để bạn duyệt ngay trong trò chuyện',action:{label:'Hẹn nhắc',appId:'calendar'},sourceIds:[],prompt:plan.prompt+' '+def.repeat}]};}
 return {title:'Thêm giấy tờ để được nhắc mốc',text:quote(title)+' chưa có trong Giấy tờ. Thêm vào Giấy tờ kèm ngày hết hạn ghi trên giấy tờ (nếu có), mình sẽ nhắc trước khi tới mốc. Không cần nhập số giấy tờ.',steps:[],choices:[{title:'Thêm '+lowerFirst(title)+' trong Giấy tờ',note:'Mở Giấy tờ để thêm và ghi mốc',action:{label:'Thêm trong Giấy tờ',appId:'documents'},sourceIds:[]},remindChoice('xem hạn '+lowerFirst(title),'',input)]};
}

/** The default question when only records are attached. */
export function coachAttachmentQuestion(list){
 if(!Array.isArray(list)||!list.length)return '';
 if(list.length>1)return 'Xem giúp tôi những mục này';
 return ({payment:'Nên trả khoản này lúc nào?',task:'Bắt đầu việc này thế nào?',reminder:'Lời nhắc này thế nào rồi?',paper:'Giấy tờ này cần làm gì?'})[list[0].recordKind]||'Xem giúp tôi mục này';
}

/** A complete AssistantReply built from the CURRENT data for the attached records.
 * @param {string} text @param {any[]} attachments @param {{values:any,tasks:any[],today:string,time:string,at:number,sources:any[]}} input */
export function coachAttachmentReply(text,attachments,input){
 const q=foldText(String(text||'')),at=input.at;
 const ready=id=>rows(input.sources).some(source=>source.id===id&&source.state==='ready');
 const list=(Array.isArray(attachments)?attachments:[]).filter(validCoachAttachment).slice(0,COACH_ATTACH_LIMIT);
 const usable=id=>rows(input.sources).some(source=>source.id===id&&['ready','empty'].includes(source.state));
 const blocked=list.find(item=>item.suggested?!usable(item.appId):!ready(item.appId));
 const make=(title,copy,sourceIds,steps,choices,followUps)=>parseAssistantResponse({text:copy,detail:{title:short(title,100),mode:'choose',sourceIds:[...new Set(sourceIds)].slice(0,6),steps:steps.map(step=>short(step,300)).filter(Boolean).slice(0,4),followUps,actions:[],at,...(choices.length?{choices:choices.slice(0,3).map(choice=>({...choice,title:short(choice.title,80),note:short(choice.note,240)}))}:{})}});
 if(!list.length)return make('Chưa có mục đính kèm','Chọn Công cụ rồi đánh dấu mục muốn hỏi.',[],[],[],[]);
 if(blocked)return make('Chưa đọc được mục đính kèm','Dữ liệu '+coachAttachToolTitle(blocked.appId)+' đang tắt hoặc chưa sẵn sàng, nên mình chưa dùng mục '+quote(blocked.title)+'. Bật lại trong “Dữ liệu được phép dùng” rồi hỏi lại.',[],[],[],[]);
 const resolved=list.map(item=>resolve(item,input)),found=resolved.filter(r=>!r.missing),ids=found.filter(r=>r.kind!=='suggestion').map(r=>r.attachment.appId);
 const lost=resolved.filter(r=>r.missing).map(r=>quote(r.attachment.title));
 const lostText=lost.length?' Không còn thấy '+lost.join(', ')+' trong dữ liệu đang mở; mình không dùng lại nội dung cũ.':'';
 if(!found.length)return make('Không còn thấy mục đã đính kèm','Mục '+lost.join(', ')+' không còn trong dữ liệu đang mở. Mình không dùng lại nội dung cũ hoặc chuyển sang mục cùng tên.',[],[],[],[]);
 const one=r=>r.kind==='suggestion'?suggestionAnswer(r,q,input):r.kind==='payment'?paymentAnswer(r,q,input):r.kind==='task'?taskAnswer(r,q,input):r.kind==='reminder'?reminderAnswer(r,q,input):paperAnswer(r,q,input);
 if(found.length===1){
  const answer=one(found[0]),follow=found[0].kind==='task'?['Chia nhỏ việc này','Cập nhật lại']:found[0].kind==='suggestion'?(found[0].attachment.appId==='tasks'?['Chia nhỏ việc này']:[]):['Cập nhật lại'];
  return make(answer.title,answer.text+lostText,ids,answer.steps,answer.choices,follow);
 }
 const answers=found.map(one),payments=found.filter(r=>r.kind==='payment'&&!r.line.paid&&r.remaining!==null);
 let title=found.length+' mục bạn đính kèm',lead='';
 if(payments.length>1){
  const total=payments.reduce((sum,r)=>sum+r.remaining,0),balance=payments[0].budget?.balance;
  title=balance===null||balance===undefined?'Tổng '+money(total)+' cho '+payments.length+' khoản':balance>=total?'Đủ trả cả '+payments.length+' khoản':'Chưa đủ trả cả '+payments.length+' khoản';
  lead='Các khoản chưa trả cộng lại là '+money(total)+'. '+(balance===null||balance===undefined?'Mình chưa biết số dư bạn đang có; nhập trong Ví tự lập để so. ':balance>=total?'Số dư bạn nhập ('+money(balance)+') đủ cho tổng này. ':'Số dư bạn nhập là '+money(balance)+', còn thiếu '+money(total-balance)+'. Ưu tiên khoản có hạn gần nhất. ');
 }
 const steps=found.map((r,index)=>r.attachment.title+': '+answers[index].title.toLocaleLowerCase('vi-VN'));
 const choices=answers.map((answer,index)=>answer.choices[0]&&{...answer.choices[0],title:found[index].attachment.title,note:answer.choices[0].title}).filter(Boolean);
 return make(title,(lead||'Mình xem từng mục theo dữ liệu hiện tại. ')+'Chọn việc cần làm cho từng mục bên dưới.'+lostText,ids,steps,choices,['Cập nhật lại']);
}

/** The attached records and question a follow-up ("Cập nhật lại", "Chia nhỏ việc này") continues.
 * Only the supplied branch is read; an explicit new topic never inherits attachments. */
export function coachThreadAttachments(messages=[],isFollowUp){
 for(let index=messages.length-1;index>=0;index--){
  const message=messages[index];
  if(message.role!=='user')continue;
  if(validCoachAttachments(message.attachments))return {text:message.text,attachments:message.attachments};
  if(!isFollowUp(message.text))return null;
 }
 return null;
}
