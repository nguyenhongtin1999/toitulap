'use client';
import {ArrowRight,BookHeart,Headphones,MessageCircleHeart,Moon,NotebookPen,Pause,Play,Sparkles,Sprout,Sun,Sunrise,Sunset,Wind,type LucideIcon} from 'lucide-react';

export type QuickMood={id:string;label:string;emoji:string;need:string;action:string;target:string};
export type QuickTool={id:string;title:string;note:string;Icon:LucideIcon;tone:string;go:()=>void};
export type QuickLive={id:string;title:string;detail:string;time:string;tone:string;Icon:LucideIcon;open:()=>void;stop?:()=>void;stopLabel?:string;openLabel?:string};
export type QuickPick={kicker:string;title:string;note:string;Icon:LucideIcon;tone:string;cta:string;go:()=>void};

/** Gợi ý theo giờ trong ngày: giờ địa phương của máy. */
export function moodDaypart(hour:number):'morning'|'noon'|'afternoon'|'evening'|'night'{
 if(hour>=5&&hour<11)return 'morning';
 if(hour>=11&&hour<14)return 'noon';
 if(hour>=14&&hour<18)return 'afternoon';
 if(hour>=18&&hour<22)return 'evening';
 return 'night';
}
export const DAYPART_LABEL={morning:'buổi sáng',noon:'buổi trưa',afternoon:'buổi chiều',evening:'buổi tối',night:'đêm khuya'} as const;
export const DAYPART_ICON:Record<keyof typeof DAYPART_LABEL,LucideIcon>={morning:Sunrise,noon:Sun,afternoon:Sun,evening:Sunset,night:Moon};

export const QUICK_ENERGY=['Ít sức','Vừa sức','Còn dư sức'] as const;

export function MoodQuickStart({live,moods,selected,onToggle,energy,onEnergy,current,targetTitle,onFollow,canSave,saved,onSave,pick,tools}:{live:QuickLive[];moods:QuickMood[];selected:string[];onToggle:(id:string)=>void;energy:string;onEnergy:(v:string)=>void;current?:QuickMood;targetTitle?:string;onFollow:()=>void;canSave:boolean;saved:boolean;onSave:()=>void;pick:QuickPick;tools:QuickTool[]}){
 return <div className="page-find csw-switch mood-quick">
  {live.length>0&&<section className="cf-block" aria-label="Đang dở">
   <div className="cf-head"><strong>Đang dở</strong><span>{live.length} việc</span></div>
   {live.map(l=><div className="mq-live" key={l.id} data-tone={l.tone}>
    <span className="mq-live-icon" aria-hidden="true"><l.Icon size={19}/></span>
    <span className="mq-live-text"><strong>{l.title}</strong><span>{l.detail}</span></span>
    {l.time&&<span className="mq-live-time" aria-label={`Thời gian ${l.time}`}>{l.time}</span>}
    <span className="mq-live-actions">{l.stop&&<button type="button" className="mq-ghost" onClick={l.stop}><Pause size={14} aria-hidden="true"/>{l.stopLabel||'Dừng'}</button>}<button type="button" className="mq-solid" onClick={l.open}>{l.openLabel||'Mở lại'}</button></span>
   </div>)}
  </section>}

  <section className="cf-block mq-checkin" aria-label="Ghi nhanh cảm xúc">
   <div className="cf-head"><strong>Lúc này bạn thấy thế nào?</strong><span>Chọn một hoặc vài</span></div>
   <div className="mq-moods" role="group" aria-label="Cảm xúc lúc này">{moods.map(m=><button type="button" key={m.id} aria-pressed={selected.includes(m.id)} onClick={()=>onToggle(m.id)}><span aria-hidden="true">{m.emoji}</span>{m.label}</button>)}</div>
   <div className="mq-energy" role="group" aria-label="Sức mình lúc này">{QUICK_ENERGY.map(x=><button type="button" key={x} aria-pressed={energy===x} onClick={()=>onEnergy(energy===x?'':x)}>{x}</button>)}</div>
   {current?<div className="mq-suggest" aria-live="polite">
    <small>{current.emoji} {current.label} · Gợi ý để tự chọn</small>
    <strong>{current.need}</strong>
    <p>{current.action}</p>
    <div className="mq-suggest-actions"><button type="button" className="mq-solid" onClick={onFollow}>Mở {targetTitle||'gợi ý'}<ArrowRight size={15} aria-hidden="true"/></button><button type="button" className="mq-ghost" disabled={!canSave||saved} onClick={onSave}><BookHeart size={15} aria-hidden="true"/>{saved?'Đã lưu Nhật ký':'Lưu vào Nhật ký'}</button></div>
   </div>:<p className="mq-hint">Chạm một cảm xúc để nhận gợi ý nhỏ. Bạn xem lại trước khi lưu vào Nhật ký.</p>}
  </section>

  <section className="cf-block" aria-label={pick.kicker}>
   <div className="cf-head"><strong>{pick.kicker}</strong><span>Theo giờ trên máy</span></div>
   <button type="button" className="mq-pick" data-tone={pick.tone} onClick={pick.go}>
    <span className="mq-pick-icon" aria-hidden="true"><pick.Icon size={22}/></span>
    <span className="mq-pick-text"><strong>{pick.title}</strong><span>{pick.note}</span></span>
    <span className="mq-pick-cta">{pick.cta}<ArrowRight size={15} aria-hidden="true"/></span>
   </button>
  </section>

  <section className="csw-group" aria-label="Việc nhỏ khác">
   <div className="cf-head"><strong>Việc nhỏ khác</strong><span>{tools.length} việc</span></div>
   <div className="csw-grid">{tools.map(({id,title,note,Icon,tone,go})=><button type="button" key={id} data-tone={tone} onClick={go}><span className="csw-icon" aria-hidden="true"><Icon size={19}/></span><span className="csw-text"><strong>{title}</strong><small>{note}</small></span><span className="csw-meta"><ArrowRight size={15} aria-hidden="true"/></span></button>)}</div>
  </section>
  <p className="csw-note">Lựa chọn và bản viết chỉ giữ trong lượt mở này cho tới khi bạn lưu vào Nhật ký. Nhật ký đã lưu mở ở thanh dưới.</p>
 </div>;
}

export const QUICK_ICONS={Wind,Sparkles,NotebookPen,MessageCircleHeart,Headphones,Sprout,Play,Moon};
