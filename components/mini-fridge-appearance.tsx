'use client';
import {useEffect,useId,useRef,useState} from 'react';
import {Check,ChevronDown,Palette,RotateCcw} from 'lucide-react';
import {MINI_FRIDGE_APPEARANCE_DEFAULT,MINI_FRIDGE_APPEARANCE_KEY,MINI_FRIDGE_COLOURS,MINI_FRIDGE_DECORATIONS,miniFridgeAppearanceSvg,miniFridgeColour,normalizeMiniFridgeAppearance} from '../lib/mini-fridge-appearance.mjs';
export type FridgeAppearance={colour:string;decoration:string};
export function useMiniFridgeAppearance(){
 const [look,setLook]=useState<FridgeAppearance>(MINI_FRIDGE_APPEARANCE_DEFAULT),current=useRef<FridgeAppearance>(MINI_FRIDGE_APPEARANCE_DEFAULT);
 useEffect(()=>{try{const saved=window.localStorage.getItem(MINI_FRIDGE_APPEARANCE_KEY);if(saved){const next=normalizeMiniFridgeAppearance(JSON.parse(saved));current.current=next;setLook(next);}}catch{}},[]);
 const chooseLook=(patch:Partial<FridgeAppearance>)=>{const next=normalizeMiniFridgeAppearance({...current.current,...patch});current.current=next;setLook(next);try{window.localStorage.setItem(MINI_FRIDGE_APPEARANCE_KEY,JSON.stringify(next));}catch{}};
 return {look,chooseLook};
}
export function MiniFridgeAppearance({look,onChange,disabled=false}:{look:FridgeAppearance;onChange:(patch:Partial<FridgeAppearance>)=>void;disabled?:boolean}){
 const [open,setOpen]=useState(false),id='fridge-look-'+useId().replace(/[^a-zA-Z0-9_-]/g,''),colour=miniFridgeColour(look.colour),decoration=MINI_FRIDGE_DECORATIONS.find(d=>d.id===look.decoration)||MINI_FRIDGE_DECORATIONS[0];
 return <div className="fm-look">
  <button type="button" className="fm-look-toggle" aria-label="Màu và trang trí tủ lạnh" aria-expanded={open} aria-controls={id} disabled={disabled} onClick={()=>setOpen(v=>!v)}><span className="fm-look-icon"><Palette size={19}/></span><span><b>Màu &amp; trang trí</b><small>{colour.name} · {decoration.name}</small></span><span className="fm-look-chip" data-metallic={colour.finish==='metallic'||undefined} style={{backgroundColor:colour.hex}} aria-hidden="true"/><ChevronDown size={16}/></button>
  {open&&<div className="fm-look-panel" id={id}>
   <div className="fm-look-label"><b>Màu tủ</b><button type="button" disabled={disabled} aria-label="Đặt lại màu và trang trí tủ lạnh" onClick={()=>onChange(MINI_FRIDGE_APPEARANCE_DEFAULT)}><RotateCcw size={12}/>Nguyên bản</button></div>
   <div className="fm-look-colours" role="group" aria-label="Màu tủ lạnh mini">{MINI_FRIDGE_COLOURS.map(c=><button type="button" key={c.id} disabled={disabled} aria-label={'Màu tủ lạnh: '+c.name} aria-pressed={look.colour===c.id} onClick={()=>onChange({colour:c.id})}><span data-metallic={c.finish==='metallic'||undefined} style={{backgroundColor:c.hex}}>{look.colour===c.id&&<Check size={15}/>}</span><small>{c.name}</small></button>)}</div>
   <div className="fm-look-label"><b>Hoạ tiết riêng cho bếp nhỏ</b><span>Phối cùng màu bạn thích</span></div>
   <div className="fm-look-decorations" role="group" aria-label="Kiểu trang trí tủ lạnh">{MINI_FRIDGE_DECORATIONS.map(d=><button type="button" key={d.id} disabled={disabled} aria-label={'Trang trí tủ lạnh: '+d.name} aria-pressed={look.decoration===d.id} onClick={()=>onChange({decoration:d.id})}><span className="fm-look-preview" dangerouslySetInnerHTML={{__html:miniFridgeAppearanceSvg({...look,decoration:d.id})}}/><span className="fm-look-name">{d.name}</span>{look.decoration===d.id&&<span className="fm-look-selected" aria-hidden="true"><Check size={10}/></span>}</button>)}</div>
   <p className="fm-look-caption">{decoration.note} · Áp dụng ngay trên mô hình</p>
  </div>}
 </div>;
}
