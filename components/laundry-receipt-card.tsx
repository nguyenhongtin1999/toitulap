import {ArrowUpRight,ClipboardList,PackageCheck} from 'lucide-react';
import {laundryReceiptDifference} from '../lib/laundry-records.mjs';

export type LaundryReceipt={id:string;createdAt:string;shop:string;pickupDate:string;note:string;issueNote:string;estimatedTotal:number|null;items:{id:string;count:number}[];received:Record<string,number>;qualityChecked:boolean;status:'waiting'|'done'};
const date=(value:string)=>value?value.split('-').reverse().join('/'):'Chưa hẹn ngày nhận';

/** Shared read-only receipt cover for the laundry list and the work library. */
export function LaundryReceiptCard({receipt:r,onOpen,compact=false,ariaLabel}:{receipt:LaundryReceipt;onOpen:()=>void;compact?:boolean;ariaLabel?:string}){
 const difference=laundryReceiptDifference(r);
 return <button type="button" className={'la-receipt-card'+(compact?' th-receipt-mini':'')} onClick={onOpen} aria-label={ariaLabel}>
  <span className="la-receipt-icon" aria-hidden="true">{r.status==='done'?<PackageCheck size={23}/>:<ClipboardList size={23}/>}</span>
  <span className="la-receipt-copy">{compact&&<span className="th-receipt-label">PHIẾU GỬI & NHẬN</span>}<strong>{r.shop||'Phiếu chưa ghi tên tiệm'}</strong><small>{difference.total} món · {date(r.pickupDate)}</small><small>{r.status==='done'?'Đã nhận đủ':difference.received?`Đã đối chiếu ${difference.received} món`:'Chưa đối chiếu khi nhận'}</small></span>
  {compact&&<span className="th-receipt-items">{difference.items.slice(0,3).map((item:any)=><span key={item.id}><span>{item.label}</span><b>× {item.sent}</b></span>)}</span>}
  {compact?<span className="th-receipt-action">Mở phiếu<ArrowUpRight size={15}/></span>:<ArrowUpRight size={17} aria-hidden="true"/>}
 </button>;
}
