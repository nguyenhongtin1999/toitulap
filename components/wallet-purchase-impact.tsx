'use client';
import {useState} from 'react';
import {ArrowUpRight} from 'lucide-react';
import {useLife} from './life-workspace';
import {budgetCycleSummary} from '../lib/wallet-budget.mjs';
import {readAmount} from '../lib/everyday-math.mjs';
import {money} from '../lib/everyday';
export function WalletPurchaseImpact({price,onOpenBudget}:{price:string;onOpenBudget?:()=>void}){
 const life=useLife(),summary=budgetCycleSummary(life.values.finance),[selected,setSelected]=useState('');
 if(!summary||life.conflicts.finance)return null;
 const envelope=summary.envelopes.find(e=>e.id===selected)||summary.envelopes.find(e=>e.key==='leisure')||summary.envelopes[0],amount=readAmount(price),after=amount===null||envelope.keep===null?null:envelope.keep-amount;
 return <section className="wb-purchase-impact wallet-budget-plan" aria-label="Ảnh hưởng dự kiến tới phần dành"><h3>Đặt cạnh phần bạn đã dành</h3><label className="wb-field">Nếu dùng phần của hũ<select value={envelope.id} onChange={e=>setSelected(e.target.value)}>{summary.envelopes.map(e=><option value={e.id} key={e.id}>{e.name}</option>)}</select></label><dl><div><dt>Phần cần giữ trong kế hoạch</dt><dd>{envelope.keep===null?'Chưa biết':money(envelope.keep)}</dd></div><div><dt>Giá món đang cân nhắc</dt><dd>{amount===null?'Chưa nhập':money(amount)}</dd></div><div><dt>Sau khoản chi giả định này</dt><dd className={after!==null&&after<0?'wb-error':''}>{after===null?'Chưa đủ dữ liệu':after<0?'Vượt phần dành '+money(-after):money(after)}</dd></div></dl>{envelope.committed>0&&<p>Hũ còn {money(envelope.committed)} cho khoản đang chờ trả. Cần giữ các khoản đó khi cân nhắc món mới.</p>}<p className="wb-muted">Đây là phép thử trên kế hoạch, chưa ghi mua hay chi. {summary.reconciled?'Quyết định vẫn do bạn chọn.':'Tiền hiện có đang chờ đối chiếu; không xem con số này là tiền chắc chắn có thể tiêu.'}</p>{onOpenBudget&&<button type="button" className="life-secondary full" onClick={onOpenBudget}>Xem kế hoạch trong Ví<ArrowUpRight size={17}/></button>}</section>;
}
