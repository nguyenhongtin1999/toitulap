'use client';
import {useState} from 'react';
import {ShoppingBag} from 'lucide-react';
import {useLife} from './life-workspace';
import {LifeDialog} from './life-dialog';
import {uid} from '../lib/everyday';
import {foldText} from '../lib/everyday-math.mjs';

export function ShoppingHandoff({titles,source,dialogClassName='',dialogScrollBody=false}:{titles:string[];source:string;dialogClassName?:string;dialogScrollBody?:boolean}){
 const life=useLife(),[selected,setSelected]=useState<string[]|null>(null),[message,setMessage]=useState('');
 const existing=new Set(life.values.shopping.items.filter(i=>!i.bought&&!i.deletedAt).map(i=>foldText(i.title.trim())));
 const additions=[...new Set(titles.map(t=>t.trim().slice(0,120)).filter(Boolean))].filter(t=>!existing.has(foldText(t)));
 return <><button className="life-text-button" disabled={!additions.length||!!life.conflicts.shopping} onClick={()=>setSelected(additions)}><ShoppingBag size={16}/>Xem trước món cần mua</button>{message&&<p role="status" className="life-caption">{message}</p>}{selected&&<LifeDialog scrollBody={dialogScrollBody} className={dialogClassName} title="Thêm vào Cần mua gì?" onClose={()=>setSelected(null)}><p>Chỉ chọn những món bạn cần mua. Mỗi dòng được thêm với lượng 1, chưa có giá; bạn có thể sửa trong Cần mua gì?</p><div className="life-checklist">{additions.map(title=><label key={title} className="life-checkline"><input type="checkbox" checked={selected.includes(title)} onChange={e=>setSelected(e.target.checked?[...selected,title]:selected.filter(t=>t!==title))}/>{title}</label>)}</div><p className="life-caption">Không đổi trạng thái soạn đồ hay dấu tích của hướng dẫn. Món trùng tên đang chờ mua được bỏ qua.</p><button className="life-primary full" disabled={!selected.length} onClick={()=>{const items=selected.filter(t=>!existing.has(foldText(t))).map(title=>({id:uid(),title,quantity:1,unit:'',price:'',need:'soon' as const,bought:false,source:source.slice(0,150)}));if(life.set('shopping',{...life.values.shopping,updatedAt:Date.now(),items:[...life.values.shopping.items,...items]})){setMessage(`Đã thêm ${items.length} món vào Cần mua gì?`);setSelected(null);}}}>Thêm {selected.length} món đã chọn</button></LifeDialog>}</>;
}
