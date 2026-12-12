"use client";

import {useEffect,useState} from "react";
import {CalendarDays,CookingPot,Droplets,KeyRound,ListTodo,ShoppingBasket,Sparkles,WalletCards,type LucideIcon} from "lucide-react";
import {CALENDAR_IDEAS} from "../lib/calendar-widget.mjs";

const ICONS:Record<string,LucideIcon>={basket:ShoppingBasket,pot:CookingPot,droplets:Droplets,wallet:WalletCards,key:KeyRound,list:ListTodo,sparkles:Sparkles,calendar:CalendarDays};

let ideaClockStart=0;
const ideaStep=(interval:number)=>{const now=Date.now();if(!ideaClockStart)ideaClockStart=now;return Math.floor((now-ideaClockStart)/interval);};

/** Thẻ "Gợi ý hôm nay" trên Lịch nhỏ đời sống: tự chuyển gợi ý sau mỗi `interval` ms, dừng khi đang chạm/trỏ hoặc trang bị ẩn. */
export function CalendarIdeaCard({onOpen,interval=6000}:{onOpen:(app:string)=>void;interval?:number}){
  // Thứ tự gợi ý tính từ lúc mở app, không phải từ mỗi thẻ, để thẻ thật và bản sao ở đầu băng chuyền luôn
  // hiện cùng một gợi ý (không đổi chữ khi băng chuyền nhảy về thẻ thật).
  const [step,setStep]=useState(0),[hold,setHold]=useState(false);
  useEffect(()=>{
    if(hold)return;
    const timer=window.setInterval(()=>{if(document.visibilityState!=='hidden')setStep(()=>ideaStep(interval));},Math.min(interval,1000));
    return ()=>window.clearInterval(timer);
  },[hold,interval]);
  const index=step%CALENDAR_IDEAS.length;
  const idea=CALENDAR_IDEAS[index],Icon=ICONS[idea.icon]||Sparkles;
  return <button type="button" className="mini-suggest-card" data-kind="idea" data-tone={idea.tone} aria-label={`Gợi ý hôm nay: ${idea.title}, khoảng ${idea.note}`} onClick={()=>onOpen(idea.app)} onPointerEnter={()=>setHold(true)} onPointerLeave={()=>setHold(false)} onFocus={()=>setHold(true)} onBlur={()=>setHold(false)}>
    <small>GỢI Ý HÔM NAY</small>
    <span className="mini-suggest-row" key={idea.id}><span className="mini-suggest-icon" aria-hidden="true"><Icon size={14}/></span><span className="mini-suggest-copy"><strong>{idea.title}</strong><em>Khoảng {idea.note}</em></span></span>
  </button>;
}
