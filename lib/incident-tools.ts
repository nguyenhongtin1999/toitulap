import type {Incident} from './incident-types';
import type {IncidentPlaybook} from './incident-playbook-types';
import {INCIDENT_CASE_MESSAGES} from '../content/incident-messages';
import {incidentBranchBook} from './incident-branch';
export type IncidentToolValues=Record<string,string>;
export type IncidentToolDraft={values:IncidentToolValues;checked:string[];ground:number;message:string};
export const emptyIncidentToolDraft=(book:IncidentPlaybook,message=book.message.draft):IncidentToolDraft=>({values:{},checked:[],ground:0,message});
export function incidentCaseMessage(id:string,branchId:string,fallback:IncidentPlaybook['message']){
 const messages=Object.hasOwn(INCIDENT_CASE_MESSAGES,id)?INCIDENT_CASE_MESSAGES[id]:undefined;
 return messages&&Object.hasOwn(messages,branchId)?messages[branchId]:fallback;
}
export const incidentMessageSlots=(draft:string)=>Array.from(draft.matchAll(/\[([^\]\n]*)\]/g)).filter(match=>match[1].trim()&&!/^x$/i.test(match[1].trim())).length;
/** Exact append for an explicit editor action; never truncate a user's message. */
export function incidentMessageWithSummary(draft:string,summary:string){
 if(!summary.trim()||draft.includes(summary))return {text:draft,changed:false,error:''};
 const text=draft+(draft?'\n\n':'')+summary;
 return text.length>3000?{text:draft,changed:false,error:'Nội dung ghép vượt 3.000 ký tự. Rút gọn tin hoặc dùng bản tóm tắt riêng.'}:{text,changed:true,error:''};
}
export function parseIncidentMoney(raw:string):number|null{const value=raw.trim();if(!/^\d+$/.test(value)&&!/^\d{1,3}([., ])\d{3}(?:\1\d{3})*$/.test(value))return null;const amount=Number(value.replace(/[., ]/g,''));return Number.isSafeInteger(amount)&&amount>=0&&amount<=1e12?amount:null;}
export const incidentVnd=(n:number)=>new Intl.NumberFormat('vi-VN',{style:'currency',currency:'VND',maximumFractionDigits:0}).format(n);
export function parseIncidentMinutes(raw:string){const s=raw.trim();return /^\d{1,3}$/.test(s)&&Number(s)<=720?Number(s):null;}
export function incidentBudget(available:string,food:string,travel:string,essential:string){const v=[available,food,travel,essential].map(parseIncidentMoney);if(v.some(n=>n===null))return null;const [cash,meal,trip,other]=v as number[],need=meal+trip+other;return {cash,meal,trip,other,need,gap:Math.max(0,need-cash),left:Math.max(0,cash-need)};}
export function incidentRent(due:string,cash:string,reserve:string){const v=[due,cash,reserve].map(parseIncidentMoney);if(v.some(n=>n===null))return null;const [total,available,held]=v as number[],payNow=Math.min(total,Math.max(0,available-held));return {total,available,held,payNow,gap:total-payNow,reserveGap:Math.max(0,held-available)};}
export function incidentQuote(values:string[]){if(values.length!==3)return null;const v=values.map(parseIncidentMoney);return v.some(n=>n===null)?null:{amounts:v as number[],total:(v as number[]).reduce((a,b)=>a+b,0)};}
/** Meter readings: no thousands separator, at most three decimal places. */
export function parseIncidentMeter(raw:string){const s=raw.trim();if(!/^\d{1,9}(?:[.,]\d{1,3})?$/.test(s))return null;const [whole,decimal='']=s.split(/[.,]/);return Number(whole)*1000+Number(decimal.padEnd(3,'0'));}
/** Fixed-point arithmetic; compare a flat-rate bill, never infer a lawful tariff. */
export function incidentBill(previous:string,current:string,price:string,fees:string,billed:string){
 const before=parseIncidentMeter(previous),after=parseIncidentMeter(current),rate=parseIncidentMoney(price),extra=parseIncidentMoney(fees),charged=parseIncidentMoney(billed);
 if(before===null||after===null||after<before||rate===null||extra===null||charged===null)return null;
 const subtotal=(BigInt(after-before)*BigInt(rate)+BigInt(500))/BigInt(1000),total=subtotal+BigInt(extra);
 if(total>BigInt(1_000_000_000_000))return null;
 const expected=Number(total);return {quantity:(after-before)/1000,rate,fees:extra,billed:charged,subtotal:Number(subtotal),expected,difference:charged-expected};
}
export function incidentEta(start:string,durations:string[]){if(!/^([01]\d|2[0-3]):[0-5]\d$/.test(start)||durations.length!==4)return null;const v=durations.map(parseIncidentMinutes);if(v.some(n=>n===null))return null;const minutes=v as number[],[h,m]=start.split(':').map(Number),total=minutes.reduce((a,b)=>a+b,0),end=h*60+m+total;return {total,dayOffset:Math.floor(end/1440),time:String(Math.floor(end/60)%24).padStart(2,'0')+':'+String(end%60).padStart(2,'0'),minutes};}
export const INCIDENT_GROUNDING=[{title:'Tìm một điểm tựa',body:'Ngồi hoặc đứng ở chỗ ổn định. Cảm nhận bàn chân trên sàn, hoặc lưng tựa ghế. Không cần đổi cách thở.'},{title:'Nhìn quanh chậm một chút',body:'Gọi tên vài vật nhìn thấy, một âm thanh và một cảm giác tiếp xúc. Chọn điều dễ nhận biết, không cần đúng một con số.'},{title:'Chọn một việc vừa sức',body:'Bạn muốn nghỉ thêm, nhờ ai ở cùng hay làm bước nhỏ? Viết một lựa chọn cho giờ tới; có thể đổi sau.'}] as const;
/** Exact preview for explicit copy / handoff only; never submits a request. */
export function incidentToolOutput(incident:Incident,book:IncidentPlaybook,branchId:string,values:IncidentToolValues,checked:readonly string[]=[]):{text:string;label:string}|null{
 const tool=incidentBranchBook(book,branchId).tool,branch=book.branches.find(b=>b.id===branchId),header=['SỰ CỐ · '+incident.title,tool.title,branch?'Tình huống đã chọn: '+branch.label:''].filter(Boolean);let lines:string[]=[],label='Bản tóm tắt của bạn';
 if(tool.kind==='record'){if(!tool.fields?.some(f=>values[f.id]?.trim()))return null;lines=tool.fields.map(f=>f.label+': '+(values[f.id]?.trim()||'Chưa ghi'));}
 else if(tool.kind==='budget'){const r=incidentBudget(values.cash||'',values.food||'',values.travel||'',values.essential||'');if(!r)return null;label=r.gap?'Còn thiếu theo số bạn nhập':'Còn sau các khoản bạn nhập';lines=['Tiền thực dùng được: '+incidentVnd(r.cash),'Ăn trong 72 giờ: '+incidentVnd(r.meal),'Đi lại trong 72 giờ: '+incidentVnd(r.trip),'Thiết yếu khác: '+incidentVnd(r.other),'Tổng cần: '+incidentVnd(r.need),label+': '+incidentVnd(r.gap||r.left),'Chỉ tính khoản đã nhập, chưa gồm khoản bỏ sót hay tiền chưa chắc nhận.'];}
 else if(tool.kind==='rent'){const r=incidentRent(values.due||'',values.cash||'',values.reserve||'');if(!r)return null;label='Phương án để đề xuất';lines=['Khoản phải trả: '+incidentVnd(r.total),'Đang có: '+incidentVnd(r.available),'Giữ cho sinh hoạt: '+incidentVnd(r.held),'Có thể đề xuất trả trước: '+incidentVnd(r.payNow),'Còn thiếu hoá đơn: '+incidentVnd(r.gap),...(r.reserveGap?['Còn thiếu cả khoản giữ sinh hoạt: '+incidentVnd(r.reserveGap)]:[]),'Mốc / phương án: '+(values.plan?.trim()||'Chưa xác định'),'Đây là đề xuất chưa được bên thu xác nhận. Chưa có giao dịch hoặc đổi hạn.'];}
 else if(tool.kind==='quote'){const r=incidentQuote(['fee0','fee1','fee2'].map(id=>values[id]||''));if(!r)return null;label='Tổng các khoản đã được báo';lines=['Đơn vị / người báo: '+(values.vendor?.trim()||'Chưa ghi'),...(tool.items||[]).map((item,i)=>item+': '+incidentVnd(r.amounts[i])),label+': '+incidentVnd(r.total),'Cần hỏi việc sẽ làm, giờ làm, khoản có thể tính thêm và biên nhận. Bảng này chưa đặt dịch vụ hoặc xác nhận bạn đồng ý báo giá.'];}
 else if(tool.kind==='bill'){const r=incidentBill(values.previous||'',values.current||'',values.price||'',values.fees||'',values.billed||'');if(!r)return null;label=r.difference===0?'Khớp phép tính đã nhập':r.difference>0?'Khoản thu cao hơn phép tính':'Khoản thu thấp hơn phép tính';lines=['Chỉ số cũ / mới: '+values.previous+' / '+values.current,'Lượng dùng: '+new Intl.NumberFormat('vi-VN',{maximumFractionDigits:3}).format(r.quantity),'Đơn giá đã nhập: '+incidentVnd(r.rate),'Tiền theo lượng dùng: '+incidentVnd(r.subtotal),'Phí chung / thuế đã nhập riêng: '+incidentVnd(r.fees),'Tổng theo phép tính: '+incidentVnd(r.expected),'Khoản được thu: '+incidentVnd(r.billed),label+': '+incidentVnd(Math.abs(r.difference)),'Lượng dùng × một đơn giá + phí riêng, làm tròn đến đồng. Không kiểm tra biểu giá bậc thang, định mức hay tính hợp pháp của đơn giá. Chưa điều chỉnh hóa đơn hoặc xác nhận được hoãn trả.'];}
 else if(tool.kind==='eta'){const r=incidentEta(values.start||'',['prep','travel','last','buffer'].map(id=>values[id]||''));if(!r)return null;label='Giờ đến dự kiến';lines=['Bắt đầu: '+values.start,'Chuẩn bị / đi / chặng cuối / đệm (phút): '+r.minutes.join(' / '),'Tổng: '+r.total+' phút',label+': '+r.time+(r.dayOffset?' (sau '+r.dayOffset+' ngày)':''),'Ước tính do bạn nhập, không có giao thông trực tiếp.','Tin gợi ý: Mình xin lỗi, dự kiến đến khoảng '+r.time+(r.dayOffset?' (sau '+r.dayOffset+' ngày)':'')+'. Bạn có thể chờ / đổi hẹn giúp mình không? Mình cập nhật khi dừng an toàn nếu có thay đổi.'];}
 else if(tool.kind==='checklist'){lines=(tool.items||[]).map(item=>(checked.includes(item)?'[x] ':'[ ] ')+item);lines.push('Dấu tích do tôi tự ghi nhận, không phải xác nhận của nhà mạng, ngân hàng hay cơ quan tiếp nhận.');}
 else if(tool.kind==='grounding'){if(!values.next?.trim())return null;lines=['Lựa chọn cho giờ tới: '+values.next.trim(),'Có thể đổi lựa chọn hoặc nhờ hỗ trợ nếu vẫn quá tải.'];}
 return lines.length?{label,text:[...header,'',...lines].join('\n')}:null;
}
