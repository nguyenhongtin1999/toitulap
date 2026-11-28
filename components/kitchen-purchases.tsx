'use client';
import {useState} from 'react';
import {ArrowUpRight,Check,Plus,Wallet} from 'lucide-react';
import {LifeDialog} from './life-dialog';
import {useKitchenLife as useLife} from './use-kitchen-life';
import {KitchenLotEditor} from './kitchen-food-editor';
import {uid,money,type Pantry,type ShopItem} from '../lib/everyday';
import {localDay} from '../lib/task-board';
import {KITCHEN_UNITS,identifyIngredient,lotInfo,convertKitchenAmount,kitchenNumber,quantityLabel} from '../lib/kitchen-domain.mjs';
import type {FoodUnit,LotInfo} from '../lib/kitchen-types';
export function KitchenPurchasePanel({onClose,onShopping,notify}:{onClose:()=>void;onShopping:()=>void;notify:(s:string)=>void}){
 const life=useLife(),shopping=life.values.shopping,p=life.values.pantry;
 const [receive,setReceive]=useState<{item:Pantry['items'][number];ref:string}|null>(null),[selected,setSelected]=useState<string[]>([]),[expense,setExpense]=useState(false),[amount,setAmount]=useState(''),[day,setDay]=useState(localDay),[paid,setPaid]=useState(false),[error,setError]=useState('');
 const bought=shopping.items.filter(i=>!i.deletedAt&&i.bought),food=bought.filter(i=>i.kitchen&&!i.kitchen.ingredientId.startsWith('equipment:')||identifyIngredient(i.title));
 const received=(id:string)=>p.items.some(i=>i.food?.purchaseRef===id),recorded=(id:string)=>life.values.finance.lines.some(i=>i.kitchenItems?.includes(id));
 const startReceive=(i:ShopItem)=>{const unit=(KITCHEN_UNITS.includes(i.unit)?i.unit:'g') as FoodUnit,ingredientId=identifyIngredient(i.title);setReceive({ref:i.id,item:{id:uid(),title:i.title,quantity:'',place:'',expiry:'',used:false,food:{revision:0,updatedAt:0,ingredientId,amount:null,unit,dateKind:'unknown',dateLabel:'',storageNote:'',incident:false,purchaseDay:localDay()}}});};
 if(receive)return <KitchenLotEditor item={receive.item} purchaseRef={receive.ref} onClose={()=>setReceive(null)} onDone={()=>notify('Đã ghi lượng thực nhận thành một lô riêng trong Tủ lạnh.')}/>;
 const prices=shopping.items.filter(i=>!i.deletedAt&&i.kitchen&&i.price!==''&&['g','kg','ml','l'].includes(i.unit));
 return <LifeDialog title="Sau khi mua" className="ku-panel" scrollBody initialFocus="panel" onClose={onClose}>
  <p className="ku-note">Đánh dấu đã mua vẫn là thông tin riêng. Chỉ tạo lô khi bạn đã kiểm tra hàng thực nhận; chỉ ghi Ví với số tiền thực tế bạn xác nhận.</p>
  {error&&<p className="ku-alert" role="alert">{error}</p>}
  <h4>Ghi lượng thực nhận</h4>{food.map(i=><article className="ku-received" key={i.id}><div><strong>{i.title}</strong><small>{i.quantity} {i.unit} · {received(i.id)?'Đã có lô thực nhận':'Chưa đưa vào tủ'}</small></div><button className="ku-secondary" disabled={received(i.id)} onClick={()=>startReceive(i)}>{received(i.id)?<Check size={16}/>:<Plus size={16}/>}Ghi lô</button></article>)}{!food.length&&<p className="ku-muted">Chưa có thực phẩm đã đánh dấu mua để ghi lô. Dụng cụ và đồ sinh hoạt không tự vào Tủ lạnh.</p>}
  <h4>Giá cùng đơn vị</h4><p className="ku-muted">Chỉ đối chiếu mặt hàng cùng mã, trạng thái và đơn vị quy đổi được. Giá thiếu ngày hoặc nơi bán vẫn được ghi rõ là chưa đủ thông tin.</p>{prices.map(i=>{const basis=['g','kg'].includes(i.unit)?'kg':'l',n=convertKitchenAmount(1,basis,i.unit),price=n===null?null:Number(i.price)*n;return <article className="ku-price" key={i.id}><strong>{i.title} · {price===null?'Chưa đổi được':money(price)+' / '+basis}</strong><span>{money(Number(i.price))} / {i.unit} · {i.shop||'Chưa ghi nơi bán'} · {i.priceDay||'Chưa ghi ngày'}</span></article>;})}{!prices.length&&<p className="ku-muted">Chưa có giá theo g, kg, ml hoặc l. Mở Cần mua gì để ghi giá mỗi đơn vị, ngày và nơi bán.</p>}
  <h4>Ghi một khoản mua vào Ví</h4><p className="ku-muted">Có thể chọn nhiều món của cùng một lần mua. Giá ước tính của công thức không được dùng làm khoản đã trả.</p>{bought.map(i=><label className="ku-check" key={i.id}><input type="checkbox" disabled={recorded(i.id)} checked={selected.includes(i.id)} onChange={e=>setSelected(e.target.checked?[...selected,i.id]:selected.filter(id=>id!==i.id))}/><span>{i.title}<small>{recorded(i.id)?'Đã liên kết một khoản Ví; giữ trạng thái gốc':'Chọn nếu cùng khoản thực trả'}</small></span></label>)}
  <label>Tổng tiền thực tế · đồng<input inputMode="numeric" maxLength={11} value={amount} onChange={e=>setAmount(e.target.value.replace(/\D/g,''))} placeholder="Chưa ghi"/></label><label>Ngày phát sinh<input type="date" value={day} onChange={e=>setDay(e.target.value)}/></label><label className="ku-check"><input type="checkbox" checked={paid} onChange={e=>setPaid(e.target.checked)}/>Tôi xác nhận khoản tiền này đã thực trả</label>
  <button className="ku-primary" disabled={!selected.length||!amount||!day||!paid||!!life.conflicts.finance} onClick={()=>{if(selected.some(id=>recorded(id))){setError('Có món đã liên kết khoản Ví. Bỏ chọn món đó trước khi ghi khoản mới.');return;}const value={id:uid(),title:('Mua bếp · '+bought.filter(i=>selected.includes(i.id)).map(i=>i.title).join(', ')).slice(0,120),amount,day,kind:'expense' as const,paid:true,note:'Tổng tiền thực trả do bạn xác nhận từ Đi chợ.',kitchenItems:[...selected]};if(life.set('finance',{...life.values.finance,updatedAt:Date.now(),lines:[value,...life.values.finance.lines]})){notify('Đã ghi một khoản chi thực tế vào Ví.');setSelected([]);setAmount('');setPaid(false);setError('');}else setError('Chưa ghi được Ví. Danh sách và bản nhập vẫn giữ.');}}><Wallet size={17}/>Xác nhận ghi khoản thực trả</button>
  <button className="ku-secondary" onClick={onShopping}>Mở Cần mua gì để sửa giá<ArrowUpRight size={16}/></button>
 </LifeDialog>;
}
