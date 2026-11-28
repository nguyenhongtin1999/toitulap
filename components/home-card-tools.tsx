'use client';
import {useId,useRef,useState,type FormEvent} from 'react';
import {ArrowUpRight,Check,Gift,Wrench} from 'lucide-react';
import {LifeDialog} from './life-dialog';
import {createRecordId} from '../lib/record-id.mjs';
import {createHomeCardTask,EMPTY_HOME_TOOL_DRAFT,GIFT_DIRECTIONS,HOME_TOOL_SOURCES,REPAIR_NEXT_STEPS,type HomeCardTool,type HomeToolDraft} from '../lib/home-card-tools';
import type {PersonalTask} from '../lib/task-board';
export function HomeCardTools({kind,items,onSave,onOpenTask,onClose}:{kind:HomeCardTool;items:PersonalTask[];onSave:(item:PersonalTask)=>boolean;onOpenTask:(id?:string)=>void;onClose:()=>void}){
 const formId=useId(),saving=useRef(false),[draft,setDraft]=useState<HomeToolDraft>(()=>({...EMPTY_HOME_TOOL_DRAFT})),[error,setError]=useState(''),[leaving,setLeaving]=useState(false);
 const gift=kind==='gift',dirty=JSON.stringify(draft)!==JSON.stringify(EMPTY_HOME_TOOL_DRAFT),saved=items.filter(item=>!item.deletedAt&&item.source===HOME_TOOL_SOURCES[kind]);
 const change=(key:keyof HomeToolDraft,value:string)=>{setDraft(current=>({...current,[key]:value}));setError('');setLeaving(false);};
 const close=()=>dirty?setLeaving(true):onClose();
 const submit=(event:FormEvent)=>{
  event.preventDefault();if(saving.current)return;saving.current=true;
  try{const item=createHomeCardTask(kind,draft,'home-'+createRecordId());if(!onSave(item))throw new Error('Chưa lưu được. Giữ bản nháp và thử lại.');}
  catch(failure){setError(failure instanceof Error?failure.message:'Chưa lưu được bản ghi.');saving.current=false;}
 };
 return <LifeDialog title={gift?'Chọn quà vừa ý':'Sổ sửa chữa'} onClose={close} className={'home-promo-dialog '+(gift?'home-gift-dialog':'home-repair-dialog')} initialFocus="panel" scrollBody>
  <div className="home-tool-intro"><img src={gift?'/home-promos/gift-box.webp':'/home-promos/repair-kit.webp'} alt="" width={88} height={88}/><div><span>{gift?'QUÀ THEO NGƯỜI NHẬN':'GIỮ THÔNG TIN ĐỂ XỬ LÝ TIẾP'}</span><h4>{gift?'Giữ một ý tưởng phù hợp.':'Ghi một lần, đỡ hỏi lại.'}</h4><p>{gift?'Chọn hướng quà, thêm điều bạn biết về người nhận và lưu lại khi muốn làm.':'Gom tình trạng, báo giá bạn nhận và bước cần xử lý vào cùng một việc.'}</p></div></div>
  {leaving&&<div className="home-tool-leaving" role="alert"><strong>Đang có nội dung chưa lưu.</strong><div><button type="button" className="life-secondary" onClick={()=>setLeaving(false)}>Soạn tiếp</button><button type="button" className="life-secondary" onClick={onClose}>Bỏ bản nháp</button></div></div>}
  <form id={formId} className="home-tool-form" onSubmit={submit}>
   {gift?<>
    <div className="home-tool-pair"><label>Người nhận<input maxLength={80} value={draft.recipient} onChange={event=>change('recipient',event.target.value)} placeholder="Tên gọi bạn muốn ghi"/></label><label>Dịp tặng<select value={draft.occasion} onChange={event=>change('occasion',event.target.value)}>{['Sinh nhật','Cảm ơn','Chúc mừng','Đến thăm','Một dịp khác'].map(label=><option key={label}>{label}</option>)}</select></label></div>
    <label>Sở thích hoặc điều người nhận muốn tránh<textarea rows={2} maxLength={180} value={draft.preferences} onChange={event=>change('preferences',event.target.value)} placeholder="Điều họ thích, món đã có, điều chưa hợp…"/></label>
    <fieldset className="home-gift-directions"><legend>Thử một hướng chọn quà</legend><div>{GIFT_DIRECTIONS.map(direction=><button key={direction.title} type="button" aria-pressed={draft.idea===direction.title} onClick={()=>change('idea',direction.title)}><strong>{direction.title}</strong><small>{direction.note}</small>{draft.idea===direction.title&&<Check size={15} aria-hidden="true"/>}</button>)}</div></fieldset>
    <label>Ý tưởng bạn muốn giữ<input required maxLength={120} value={draft.idea} onChange={event=>change('idea',event.target.value)} placeholder="Chọn ở trên hoặc viết ý tưởng riêng"/></label>
   </>:<>
    <label>Đồ cần sửa<input required maxLength={80} value={draft.item} onChange={event=>change('item',event.target.value)} placeholder="Tên món đồ hoặc vị trí cần sửa"/></label>
    <label>Tình trạng đang gặp<textarea rows={3} maxLength={260} value={draft.issue} onChange={event=>change('issue',event.target.value)} placeholder="Dấu hiệu, từ lúc nào, đã thử điều gì…"/></label>
    <label>Nơi sửa hoặc liên hệ<input maxLength={100} value={draft.shop} onChange={event=>change('shop',event.target.value)} placeholder="Chỉ ghi thông tin bạn muốn giữ"/></label>
    <label>Bước tiếp theo<select value={draft.next} onChange={event=>change('next',event.target.value)}>{REPAIR_NEXT_STEPS.map(label=><option key={label}>{label}</option>)}</select></label>
   </>}
   <div className="home-tool-pair"><label>{gift?'Khoản bạn dự tính · đ':'Báo giá đã nhận · đ'}<input inputMode="numeric" maxLength={30} value={draft.amount} onChange={event=>change('amount',event.target.value)} placeholder="Chưa có thể để trống"/></label><label>Mốc dự kiến<input type="date" value={draft.dueOn} onChange={event=>change('dueOn',event.target.value)}/></label></div>
   <p className="home-tool-caption">{gift?'Dự định sẽ nằm trong Việc. Bạn có thể thay đổi ý tưởng hoặc khoản dự tính sau.':'Bản ghi sẽ nằm trong Việc, cùng trạng thái đang làm hoặc đang chờ bạn chọn.'}</p>
   {error&&<p className="home-tool-error" role="alert">{error}</p>}
   <button type="submit" className="life-primary home-tool-save">{gift?<Gift size={18}/>:<Wrench size={18}/>} {gift?'Lưu dự định vào Việc':'Lưu vào sổ và Việc'}</button>
  </form>
  {saved.length>0&&<details className="home-tool-saved"><summary>{gift?'Dự định đã lưu':'Việc sửa đã ghi'} · {saved.length}</summary><div>{saved.map(item=><button type="button" key={item.id} onClick={()=>{if(dirty){setLeaving(true);return;}onOpenTask(item.id);}}><span><strong>{item.text}</strong><small>{item.done?'Đã xong':item.hub?.stage==='waiting'?'Đang chờ':item.hub?.stage==='intention'?'Dự định':'Đang làm'}</small></span><ArrowUpRight size={16}/></button>)}</div></details>}
 </LifeDialog>;
}
