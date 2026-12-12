"use client";

import {useEffect,useState} from "react";
import {CalendarDays,CookingPot,Droplets,KeyRound,ListTodo,ShoppingBasket,Sparkles,WalletCards,type LucideIcon} from "lucide-react";
import {CALENDAR_IDEAS} from "../lib/calendar-widget.mjs";

const ICONS:Record<string,LucideIcon>={basket:ShoppingBasket,pot:CookingPot,droplets:Droplets,wallet:WalletCards,key:KeyRound,list:ListTodo,sparkles:Sparkles,calendar:CalendarDays};

/** Thẻ "Gợi ý hôm nay" trên Lịch nhỏ đời sống: tự chuyển gợi ý sau mỗi `interval` ms, dừng khi đang chạm/trỏ hoặc trang bị ẩn. */
export function CalendarIdeaCard({onOpen,interval=6000}:{onOpen:(app:string)=>void;interval?:number}){
  const [index,setIndex]=useState(0),[hold,setHold]=useState(false);
  useEffect(()=>{
    if(hold)return;
    const timer=window.setInterval(()=>{if(document.visibilityState!=='hidden')setIndex(n=>(n+1)%CALENDAR_IDEAS.length);},interval);
    return ()=>window.clearInterval(timer);
  },[hold,interval]);
  const idea=CALENDAR_IDEAS[index],Icon=ICONS[idea.icon]||Sparkles;
  return <button type="button" className="mini-suggest-card" data-kind="idea" data-tone={idea.tone} aria-label={`Gợi ý hôm nay: ${idea.title}, khoảng ${idea.note}`} onClick={()=>onOpen(idea.app)} onPointerEnter={()=>setHold(true)} onPointerLeave={()=>setHold(false)} onFocus={()=>setHold(true)} onBlur={()=>setHold(false)}>
    <small>GỢI Ý HÔM NAY</small>
    <span className="mini-suggest-row" key={idea.id}><span className="mini-suggest-icon" aria-hidden="true"><Icon size={14}/></span><span className="mini-suggest-copy"><strong>{idea.title}</strong><em>Khoảng {idea.note}</em></span></span>
  </button>;
}
