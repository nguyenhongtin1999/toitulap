'use client';
import {useEffect,useId,useRef,useState} from 'react';
import {Check,ChevronDown,Luggage,Palette,RotateCcw} from 'lucide-react';
import {PACKING_CASE_APPEARANCE_DEFAULT,PACKING_CASE_APPEARANCE_EVENT,PACKING_CASE_APPEARANCE_KEY,PACKING_CASE_COLOURS,PACKING_CASE_DECORATIONS,normalizePackingCaseAppearance,packingCaseColour,packingCaseDecorationSvg} from '../lib/packing-case-appearance.mjs';
export type PackingCaseAppearance={colour:string;decoration:string};
export function usePackingCaseAppearance(){
 const [look,setLook]=useState<PackingCaseAppearance>({...PACKING_CASE_APPEARANCE_DEFAULT}),current=useRef(look);
 useEffect(()=>{
  const accept=(value:unknown)=>{const next=normalizePackingCaseAppearance(value);current.current=next;setLook(next);};
  const read=()=>{try{const raw=window.localStorage.getItem(PACKING_CASE_APPEARANCE_KEY);accept(raw&&raw.length<=200?JSON.parse(raw):null);}catch{}};
  const storage=(event:StorageEvent)=>{if(event.key===PACKING_CASE_APPEARANCE_KEY||event.key===null)read();};
  const changed=(event:Event)=>accept((event as CustomEvent).detail);
  read();window.addEventListener('storage',storage);window.addEventListener(PACKING_CASE_APPEARANCE_EVENT,changed);
  return()=>{window.removeEventListener('storage',storage);window.removeEventListener(PACKING_CASE_APPEARANCE_EVENT,changed);};
 },[]);
 const choose=(patch:Partial<PackingCaseAppearance>)=>{
  const value=normalizePackingCaseAppearance({...current.current,...patch});current.current=value;setLook(value);
  try{window.localStorage.setItem(PACKING_CASE_APPEARANCE_KEY,JSON.stringify(value));}catch{}
  window.dispatchEvent(new window.CustomEvent(PACKING_CASE_APPEARANCE_EVENT,{detail:value}));
 };
 return {look,choose};
}
export function PackingAppearance({look,onChange}:{look:PackingCaseAppearance;onChange:(patch:Partial<PackingCaseAppearance>)=>void}){
 const [open,setOpen]=useState(false),id='pcf-look-'+useId().replace(/[^a-zA-Z0-9_-]/g,''),colour=packingCaseColour(look.colour),decoration=PACKING_CASE_DECORATIONS.find(item=>item.id===look.decoration)||PACKING_CASE_DECORATIONS[0];
 return <div className="pcf-appearance">
  <button type="button" className="pcf-look-toggle" aria-label="Màu và trang trí vali" aria-expanded={open} aria-controls={id} onClick={()=>setOpen(value=>!value)}>
   <span className="pcf-look-colour" data-metallic={colour.finish==='metallic'?colour.id:undefined} style={{backgroundColor:colour.l}} aria-hidden="true"><Palette size={18}/></span><span><b>Màu &amp; trang trí</b><small>{colour.label} · {decoration.label}</small></span><ChevronDown size={16} data-open={open||undefined} aria-hidden="true"/>
  </button>
  {open&&<div id={id} className="pcf-look-picker">
   <div className="pcf-look-label"><b>Màu vali</b><button type="button" aria-label="Đặt lại màu và trang trí vali" onClick={()=>onChange(PACKING_CASE_APPEARANCE_DEFAULT)}><RotateCcw size={13} aria-hidden="true"/>Đặt lại</button></div>
   <div className="pcf-colours" role="group" aria-label="Màu vali">{PACKING_CASE_COLOURS.map(item=><button type="button" key={item.id} aria-label={'Màu vali: '+item.label} aria-pressed={look.colour===item.id} onClick={()=>onChange({colour:item.id})}><span data-metallic={item.finish==='metallic'?item.id:undefined} style={{backgroundColor:item.l}} aria-hidden="true">{look.colour===item.id&&<Check size={16} strokeWidth={2.5}/>}</span><small>{item.label}</small></button>)}</div>
   <div className="pcf-look-label"><b>Trang trí</b><span>Phối theo ý bạn</span></div>
   <div className="pcf-decorations" role="group" aria-label="Kiểu trang trí vali">{PACKING_CASE_DECORATIONS.map(item=><button type="button" key={item.id} aria-label={'Trang trí vali: '+item.label} aria-pressed={look.decoration===item.id} onClick={()=>onChange({decoration:item.id})}><span className="pcf-decoration-preview" data-metallic={colour.finish==='metallic'?colour.id:undefined} style={{backgroundColor:colour.l}} aria-hidden="true">{item.id==='plain'?<Luggage size={25} strokeWidth={1.5}/>:<svg viewBox="0 0 100 100" preserveAspectRatio="xMidYMid slice" dangerouslySetInnerHTML={{__html:packingCaseDecorationSvg(item.id,colour.finish==='metallic')}}/>}</span><span>{item.label}</span>{look.decoration===item.id&&<Check className="pcf-look-selected" size={13} strokeWidth={2.5} aria-hidden="true"/>}</button>)}</div>
  </div>}
 </div>;
}
