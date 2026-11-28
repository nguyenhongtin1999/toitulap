'use client';
import {ChevronDown} from 'lucide-react';
import {ChecklistSelect} from './checklist-select';
export type ChecklistCustomAction='note'|'task'|'reminder';
export type ChecklistDraftItem={key:string;label:string;action?:ChecklistCustomAction};
export function ChecklistCustomOutputs({items,onChange}:{items:ChecklistDraftItem[];onChange:(key:string,action:ChecklistCustomAction|undefined)=>void}){
 if(!items.length)return null;
 const saved=items.filter(item=>item.action).length;
 return <details className="ck-custom-outputs"><summary><span>Chọn cách lưu từng mục<small>{saved?saved+' mục sẽ lưu kết quả vào công cụ':'Mặc định: ghi nhận kiểm tra trực tiếp'}</small></span><ChevronDown size={17}/></summary>
  <div>{items.map((item,index)=><ChecklistSelect key={item.key} label={(index+1)+'. '+item.label} value={item.action||''} onChange={value=>onChange(item.key,value?value as ChecklistCustomAction:undefined)} options={[{value:'',label:'Kiểm tra trực tiếp'},{value:'note',label:'Ghi nhớ · Ghi nhanh'},{value:'task',label:'Tạo việc · Việc của tôi'},{value:'reminder',label:'Đặt lịch · Lịch'}]}/>)}</div>
  <p className="ck-caption">Khi dùng checklist, bạn kiểm tra nội dung rồi lưu. Tạo danh sách chưa tạo việc hoặc lời nhắc.</p>
 </details>;
}
