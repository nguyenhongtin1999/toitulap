'use client';
import {useState} from 'react';
import {Camera,Plus,X} from 'lucide-react';
import {PERSONAL_LIMIT} from '../lib/clothing-records.mjs';
import type {ClothingPiece,ClothingSlot,ClothingWearer} from '../content/clothing-catalog';
import {isAoDai} from '../lib/clothing-kinds.mjs';
import {GarmentPhoto} from './clothing-fit';
// Đồ nam không cần nhóm váy; món váy đã ghi từ trước thì vẫn sửa được đúng nhóm của nó. Áo dài mặc liền cả bộ nên đi cùng nhóm váy liền, bên nam thì gọi đúng là áo dài.
const GROUPS=[['top','Áo'],['dress','Váy liền, áo dài'],['bottom','Quần'],['skirt','Chân váy'],['layer','Áo khoác'],['shoes','Giày'],['bag','Túi']] as const;
/** Phiếu ghi một món không cần ảnh. Muốn món lên hình đúng thật thì chuyển sang trang chụp, nơi nền được tách sẵn. */
export function ClothingItemEditor({who,synchronizing,onAdd,onSnap,initial,state='ready',fixedCategory=false}:{who?:ClothingWearer;onSnap?:()=>void;synchronizing:boolean;onAdd:(piece:ClothingPiece,state:'ready'|'laundry')=>boolean;initial?:ClothingPiece;state?:'ready'|'laundry';fixedCategory?:boolean}){
 const [id]=useState(()=>initial?.id||'own-'+crypto.randomUUID()),[name,setName]=useState(initial?.name||''),[category,setCategory]=useState(initial?.kind==='dress'?'dress':initial?.kind==='skirt'?'skirt':initial?.slot||'top'),[color,setColor]=useState(initial?.hex||'#d7d6d0'),[status,setStatus]=useState<'ready'|'laundry'>(state);
 const [photo,setPhoto]=useState(initial?.image||''),[error,setError]=useState('');
 const slot=(category==='dress'?'top':category==='skirt'?'bottom':category) as ClothingSlot,long=category==='dress'&&(/áo dài/i.test(name.normalize('NFC'))||who==='nam'&&initial?.kind!=='dress'),like=initial?.like&&initial.slot===slot&&(!long||isAoDai({like:initial.like}))?initial.like:long?who==='nam'?'ao-dai-navy':'ao-dai-red':undefined,shape={...(category==='dress'||category==='skirt'?{kind:category as 'dress'|'skirt'}:{}),...(like?{like}:{})},look:ClothingPiece={...(initial&&initial.slot===slot?initial:{}),id,slot,name:name||'Món mới',color:'Màu tự chọn',hex:color,note:'',...shape,image:photo||undefined};
 return <form className="clothing-item-form" onSubmit={e=>{e.preventDefault();if(!name.trim()){setError('Đặt tên món đồ để tìm lại.');return;}setError('');if(!onAdd({id,name:name.trim(),slot,color:initial&&initial.hex===color?initial.color:'Màu tự chọn',hex:color,note:initial?.note||'Đồ do bạn tự thêm',...shape,...(photo?{image:photo}:{})},status))setError('Chưa lưu được món đồ. Tủ nhận tối đa '+PERSONAL_LIMIT+' món tự thêm; thử bỏ bớt món không còn mặc.');}}>
  <div className="cl-item-look cl"><span aria-hidden="true"><GarmentPhoto piece={look} eager/></span><div>{onSnap&&<button type="button" className="cl-button is-soft" onClick={onSnap}><Camera size={20} strokeWidth={2.2}/>Chụp món này</button>}<small>{photo?'Đang dùng ảnh thu nhỏ cũ. Chụp lại thì nền tự tách, đồ lên hình nét hơn.':'Chụp xong nền tự tách, đồ lên hình đúng như thật.'}</small>{photo&&<button type="button" className="cl-quiet" onClick={()=>setPhoto('')}><X size={17} strokeWidth={2.2}/>Bỏ ảnh cũ</button>}</div></div>
  <label>Tên món đồ<input required maxLength={80} placeholder="Ví dụ: áo sơ mi xanh của mình" value={name} onChange={e=>setName(e.target.value)}/></label>
  <div className="clothing-item-form-pair"><label>Nhóm đồ<select disabled={fixedCategory} value={category} onChange={e=>setCategory(e.target.value)}>{GROUPS.filter(([id])=>who!=='nam'||id!=='skirt'||id===category).map(([id,label])=><option key={id} value={id}>{who==='nam'&&id==='dress'&&initial?.kind!=='dress'?'Áo dài':label}</option>)}</select></label><label>Màu gần đúng<input type="color" value={color} onChange={e=>setColor(e.target.value)}/></label></div>
  <label>Trạng thái<select value={status} onChange={e=>setStatus(e.target.value as 'ready'|'laundry')}><option value="ready">Sẵn sàng mặc</option><option value="laundry">Đang giặt / chưa sẵn sàng</option></select></label>
  {error&&<p role="alert">{error}</p>}{photo&&synchronizing&&<p className="clothing-caption">Bạn đang bật đồng bộ Mặc gì; lưu kèm ảnh sẽ gửi ảnh này lên tài khoản.</p>}
  <button type="submit" className="clothing-primary clothing-full"><Plus size={18}/>{photo&&synchronizing?'Lưu món đồ kèm ảnh':initial?'Lưu thay đổi':'Thêm vào tủ của tôi'}</button>
 </form>;
}
