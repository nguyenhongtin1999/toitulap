import {type Diary,type Reminder,type Shopping,type Finance} from './everyday.ts';
import {type PackContext,type Packing,emptyPacking,resolvePacking,HOME_PLANS} from './life-tools.ts';
import {archivePacking} from './packing-trips.mjs';
import {normalizeTaskText,validTaskDate} from './task-records.mjs';
import {quickBill,parseQuickMoney} from './quick-start.mjs';

export type QuickRoute={label:string;appId?:string;variant?:string;incidentId?:string;recordId?:string;recordKind?:'task'|'reminder'};
type Base={title:string;note:string;assumptions?:string[];error?:string};
export type PreparedQuick=Base&(
 |{kind:'reminder';day:string;time:string;repeat:Reminder['repeat']}
 |{kind:'bill';amount:string;people:number}
 |{kind:'packing';context:PackContext}
 |{kind:'home';zone:string;light:boolean}
 |{kind:'writing';draft:string;scenario:string}
 |{kind:'shopping';titles:string[]}
 |{kind:'expense';amount:string;day:string;envelopeId:string|null;envelopeChosen?:true}
 |{kind:'task';day:string}|{kind:'note'}|{kind:'route';action:QuickRoute}
);

export type QuickField='title'|'day'|'time'|'repeat'|'amount'|'people'|'days'|'zone'|'draft'|'titles'|'envelope';
/** Field-level feedback before confirmation. Duplicate, capacity and current-owner
 * checks still run against live data in the existing save operations. */
export function quickPreparationErrors(request:PreparedQuick):Partial<Record<QuickField,string>>{
 const errors:Partial<Record<QuickField,string>>={};
 if(['reminder','task','note'].includes(request.kind)){
  const max=request.kind==='reminder'?150:500;
  if(!request.title.trim())errors.title='Nhập nội dung trước khi lưu.';
  else if((request.kind==='reminder'?request.title.trim():request.title).length>max)errors.title=`Giữ nội dung trong ${max} ký tự.`;
 }
 if(request.kind==='reminder'){
  if(!validTaskDate(request.day))errors.day='Chọn một ngày hợp lệ.';
  if(!/^([01]\d|2[0-3]):[0-5]\d$/.test(request.time))errors.time='Chọn giờ từ 00:00 đến 23:59.';
  if(!['none','daily','weekly','monthly'].includes(request.repeat))errors.repeat='Chọn cách lặp lại trong danh sách.';
 }
 if(request.kind==='task'&&request.day&&!validTaskDate(request.day))errors.day='Chọn ngày hợp lệ hoặc để trống.';
 if(request.kind==='bill'){
  if(parseQuickMoney(request.amount)===null)errors.amount='Nhập số tiền hợp lệ, tối đa 99.999.999.999đ.';
  if(!Number.isInteger(request.people)||request.people<1||request.people>30)errors.people='Chọn từ 1 đến 30 người, dùng số nguyên.';
 }
 if(request.kind==='packing'){
  if(request.title.trim().length>80)errors.title='Giữ tên chuyến trong 80 ký tự.';
  if(!Number.isInteger(request.context.days)||request.context.days<1||request.context.days>30)errors.days='Chọn chuyến từ 1 đến 30 ngày, dùng số nguyên.';
 }
 if(request.kind==='home'&&!HOME_PLANS.some(plan=>plan.id===request.zone))errors.zone='Chọn một góc trong danh sách.';
 if(request.kind==='writing'){
  if(!request.draft.trim())errors.draft='Nhập nội dung bản nháp trước.';
  else if(request.draft.length>3000)errors.draft='Giữ bản nháp trong 3.000 ký tự.';
 }
 if(request.kind==='expense'){
  if(!request.title.trim())errors.title='Nhập nội dung khoản chi.';
  else if(request.title.trim().length>120)errors.title='Giữ nội dung trong 120 ký tự.';
  const value=parseQuickMoney(request.amount);
  if(value===null||value<=0)errors.amount='Nhập số tiền đã chi, tối đa 99.999.999.999đ.';
  if(!validTaskDate(request.day))errors.day='Chọn ngày đã chi.';
 }
 if(request.kind==='shopping'){
  const titles=request.titles.map(title=>title.trim()).filter(Boolean);
  if(!titles.length)errors.titles='Nhập ít nhất một món cần mua.';
  else if(titles.some(title=>title.length>120))errors.titles='Giữ tên mỗi món trong 120 ký tự.';
 }
 return errors;
}

export function addQuickReminder(diary:Diary,request:Extract<PreparedQuick,{kind:'reminder'}>,id:string,at:number){
 const title=request.title.trim();
 if(Object.keys(quickPreparationErrors({...request,kind:'reminder'})).length)throw new Error('Kiểm tra tên, ngày, giờ và cách lặp lại của lời nhắc.');
 if(diary.reminders.some(r=>r.active&&normalizeTaskText(r.title)===normalizeTaskText(title)&&r.day===request.day&&r.time===request.time&&r.repeat===request.repeat))throw new Error('Lời nhắc này đã có trong Lịch. Không tạo thêm bản trùng.');
 if(diary.reminders.length>=120)throw new Error('Lịch đã có 120 lời nhắc. Mở Lịch để dọn bớt trước.');
 const reminder:Reminder={id,title,day:request.day,time:request.time,repeat:request.repeat,active:true,ack:''};
 return {value:{...diary,updatedAt:at,reminders:[...diary.reminders,reminder]},reminder};
}
export function addQuickShopping(shopping:Shopping,titles:string[],newId:()=>string,at:number){
 const existing=new Set(shopping.items.filter(i=>!i.deletedAt&&!i.bought).map(i=>normalizeTaskText(i.title)));
 const fresh=titles.map(t=>t.trim()).filter(t=>{if(!t||existing.has(normalizeTaskText(t)))return false;existing.add(normalizeTaskText(t));return true;});
 if(!fresh.length)throw new Error(titles.some(t=>t.trim())?'Các món này đã có trong danh sách cần mua.':'Nhập ít nhất một món cần mua.');
 if(shopping.items.length+fresh.length>300)throw new Error('Danh sách đã đầy. Mở Cần mua để dọn bớt trước.');
 if(fresh.some(t=>t.length>120))throw new Error('Tên mỗi món cần ngắn hơn 121 ký tự.');
 const items=fresh.map(title=>({id:newId(),title,quantity:1,unit:'',price:'',need:'now' as const,bought:false,source:'Dùng nhanh'}));
 return {value:{...shopping,items:[...shopping.items,...items],updatedAt:at},count:items.length};
}
export function startQuickPacking(current:Packing,request:Extract<PreparedQuick,{kind:'packing'}>,id:string,at:number):Packing{
 const errors=quickPreparationErrors({...request,kind:'packing'});if(errors.title||errors.days)throw new Error(errors.title||errors.days);
 const previous=current.items.length?archivePacking(current,id,at):current;
 return {...emptyPacking(),title:request.title.trim()||'Chuyến đi của bạn',context:{...request.context},items:resolvePacking(request.context),trips:previous.trips||[],updatedAt:at};
}
/** N2: ghi một khoản đã chi vào Dòng tiền (kind 'expense', paid). Gán hũ của kỳ đang dùng nếu bạn chọn. */
/**
 * Hoàn tác chỉ chạy khi dữ liệu còn đúng như lúc vừa lưu. Khi lưu, kho dữ liệu có thể tự thêm Nhật ký hoạt động
 * (ví dụ dấu “đã trả” của khoản chi vừa ghi); phần đó không tính là thay đổi tiếp.
 */
export function sameQuickWrite(stored:unknown,after:unknown){
 const strip=(value:unknown)=>value&&typeof value==='object'&&!Array.isArray(value)?Object.fromEntries(Object.entries(value).filter(([key])=>key!=='activity')):value;
 return JSON.stringify(strip(stored))===JSON.stringify(strip(after));
}
export function addQuickExpense(finance:Finance,request:Extract<PreparedQuick,{kind:'expense'}>,id:string,at:number):Finance{
 const issue=Object.values(quickPreparationErrors({...request,kind:'expense'}))[0];if(issue)throw new Error(issue);
 if(finance.lines.length>=200)throw new Error('Sổ tiền đã có 200 khoản. Mở Ví để dọn bớt trước.');
 const active=finance.budget?.cycles.find(cycle=>cycle.id===finance.budget?.activeId&&cycle.status==='active');
 const envelope=request.envelopeId&&active?.envelopes.find(item=>item.id===request.envelopeId);
 if(request.envelopeId&&!envelope)throw new Error('Hũ đã chọn không còn trong kỳ đang dùng. Chọn lại hũ.');
 const line={id,title:request.title.trim(),amount:String(parseQuickMoney(request.amount)),day:request.day,kind:'expense' as const,paid:true,...(envelope&&active?{budget:{cycleId:active.id,envelopeId:envelope.id}}:{})};
 return {...finance,updatedAt:at,lines:[...finance.lines,line]};
}
export function hasBillContent(finance:Finance){const b=finance.bill;return !!(b.lines.length||b.paid.some(Boolean)||b.discount||b.fee||b.method!=='equal'||b.names.length!==2||b.names[0]!=='Bạn'||b.names[1]!=='Người 2'||b.weights.some(w=>w!=='1'));}
export function saveQuickBill(finance:Finance,amount:string,people:number,id:string,at:number):Finance{
 const result=quickBill(amount,people);if(!result)throw new Error('Nhập số tiền hợp lệ và từ 1 đến 30 người.');
 if(hasBillContent(finance))throw new Error('Ví đang có bảng chia tiền. Sao chép kết quả này hoặc mở Ví để tiếp tục bảng cũ.');
 return {...finance,updatedAt:at,bill:{names:Array.from({length:people},(_,i)=>i===0?'Bạn':`Người ${i+1}`),method:'equal',weights:Array(people).fill('1'),paid:Array(people).fill(''),discount:'',fee:'',lines:[{id,title:'Hóa đơn',amount:String(result.total),people:[]}]}};
}
