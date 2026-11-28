import type {IncidentTool} from './incident-playbook-types';
import {incidentBill,incidentBudget,incidentQuote,incidentRent,incidentVnd,type IncidentToolValues} from './incident-tools';

export type IncidentResultFact={id:string;label:string;value:string;field?:string;missing?:boolean;hint?:string};
/** A presentation of the same inputs/calculators as the copyable result. No writes or inferred values. */
export function incidentResultFacts(tool:IncidentTool,values:IncidentToolValues):IncidentResultFact[]{
 const entered=(id:string,label:string):IncidentResultFact=>({id,label,value:values[id]?.trim()||'Chưa ghi',field:id,missing:!values[id]?.trim()});
 const money=(id:string,label:string,value:number,field?:string,hint?:string):IncidentResultFact=>({id,label,value:incidentVnd(value),...(field?{field}:{}),...(hint?{hint}:{})});
 if(tool.kind==='record')return tool.fields?.some(f=>values[f.id]?.trim())?tool.fields.map(f=>entered(f.id,f.label)):[];
 if(tool.kind==='budget'){
  const r=incidentBudget(values.cash||'',values.food||'',values.travel||'',values.essential||'');
  return r?[money('cash','Tiền thực dùng được',r.cash,'cash'),money('food','Ăn trong 3 ngày',r.meal,'food'),money('travel','Đi lại trong 3 ngày',r.trip,'travel'),money('essential','Thiết yếu khác',r.other,'essential'),money('need','Tổng cần cho 3 ngày',r.need,undefined,'Ăn + đi lại + thiết yếu khác')]:[];
 }
 if(tool.kind==='rent'){
  const r=incidentRent(values.due||'',values.cash||'',values.reserve||'');
  return r?[money('due','Khoản phải trả',r.total,'due'),money('cash','Tiền đang có',r.available,'cash'),money('reserve','Giữ lại cho sinh hoạt',r.held,'reserve'),money('remaining','Phần còn cần thu xếp',r.gap,undefined,'Khoản phải trả − phần có thể đề xuất trả trước'),...(r.reserveGap?[money('reserve-gap','Khoản sinh hoạt còn thiếu',r.reserveGap)]:[]),entered('plan','Mốc / phương án đề xuất')]:[];
 }
 if(tool.kind==='quote'){
  const r=incidentQuote(['fee0','fee1','fee2'].map(id=>values[id]||''));
  return r&&tool.items?.length===3?[entered('vendor','Đơn vị / người báo giá'),...tool.items.map((label,i)=>money('fee'+i,label,r.amounts[i],'fee'+i))]:[];
 }
 if(tool.kind==='bill'){
  const r=incidentBill(values.previous||'',values.current||'',values.price||'',values.fees||'',values.billed||'');
  if(!r)return [];
  const quantity=new Intl.NumberFormat('vi-VN',{maximumFractionDigits:3}).format(r.quantity);
  return [entered('previous','Chỉ số cũ'),entered('current','Chỉ số mới'),{id:'quantity',label:'Lượng dùng',value:quantity,hint:'Chỉ số mới − chỉ số cũ'},money('price','Đơn giá được báo',r.rate,'price'),money('subtotal','Tiền theo lượng dùng',r.subtotal,undefined,quantity+' × '+incidentVnd(r.rate)+'; làm tròn đến đồng'),money('fees','Phí chung / thuế tính riêng',r.fees,'fees'),money('billed','Khoản đang được thu',r.billed,'billed')];
 }
 return [];
}
