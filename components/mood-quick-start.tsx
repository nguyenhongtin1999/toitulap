'use client';
import {useRef} from 'react';
import {ArrowRight,BookHeart,Check} from 'lucide-react';

/** Nút + của Tâm trạng: ghi nhanh một bản cảm xúc (cảm xúc · sức · một dòng) rồi xem trước để lưu vào Nhật ký. */
export type QuickMood={id:string;label:string;emoji:string;need:string;action:string;target:string};
export const QUICK_ENERGY=['Ít sức','Vừa sức','Còn dư sức'] as const;
export const QUICK_NOTE_MAX=500;
/** Gợi ý mở đầu cho dòng ghi, chạm để chèn. */
export const QUICK_STARTERS=['Hôm nay mình…','Điều làm mình nhẹ lòng là…','Mình đang cần…'] as const;

export function moodQuickStamp(d:Date){
 const hh=String(d.getHours()).padStart(2,'0'),mm=String(d.getMinutes()).padStart(2,'0');
 return `${hh}:${mm} · ${d.getDate()}/${d.getMonth()+1}`;
}

export function MoodQuickCompose({stamp,moods,selected,onToggle,energy,onEnergy,note,onNote,current,targetTitle,onFollow,savedToday,saved,onSave,onClear}:{stamp:string;moods:QuickMood[];selected:string[];onToggle:(id:string)=>void;energy:string;onEnergy:(v:string)=>void;note:string;onNote:(v:string)=>void;current?:QuickMood;targetTitle?:string;onFollow:()=>void;savedToday:number;saved:boolean;onSave:()=>void;onClear:()=>void}){
 const ready=selected.length>0||!!energy||!!note.trim(),field=useRef<HTMLTextAreaElement>(null);
 const start=(text:string)=>{onNote(text);requestAnimationFrame(()=>{const el=field.current;if(!el)return;el.focus();el.setSelectionRange(text.length,text.length);});};
 const step=(n:number,done:boolean,label:string)=><span className="mqc-step" data-done={done||undefined}><i aria-hidden="true">{done?<Check size={12} strokeWidth={3}/>:n}</i>{label}</span>;
 return <div className="page-find mood-quick mqc">
  <div className="mqc-top"><span className="mqc-stamp">{stamp}</span>{savedToday>0&&<span className="mqc-count">Lượt này đã lưu {savedToday} bản</span>}</div>
  <div className="mqc-steps" aria-hidden="true">{step(1,selected.length>0,'Cảm xúc')}{step(2,!!energy,'Sức mình')}{step(3,!!note.trim(),'Một dòng')}</div>

  <section className="mqc-block" aria-label="Cảm xúc lúc này">
   <strong className="mqc-label">Lúc này bạn thấy thế nào?<small>Chọn một hoặc vài</small></strong>
   <div className="mq-moods" role="group" aria-label="Cảm xúc lúc này">{moods.map(m=><button type="button" key={m.id} aria-pressed={selected.includes(m.id)} onClick={()=>onToggle(m.id)}><span aria-hidden="true">{m.emoji}</span>{m.label}</button>)}</div>
  </section>

  <section className="mqc-block" aria-label="Sức mình lúc này">
   <strong className="mqc-label">Sức mình còn bao nhiêu?</strong>
   <div className="mq-energy" role="group" aria-label="Sức mình lúc này">{QUICK_ENERGY.map((x,i)=><button type="button" key={x} data-level={i} aria-pressed={energy===x} onClick={()=>onEnergy(energy===x?'':x)}><span className="mqc-bars" aria-hidden="true">{[0,1,2].map(b=><i key={b} data-on={b<=i||undefined}/>)}</span>{x}</button>)}</div>
  </section>

  <section className="mqc-block" aria-label="Một dòng cho mình">
   <label className="mqc-label" htmlFor="mood-quick-note">Một dòng cho mình<small>Không bắt buộc</small></label>
   {!note&&<div className="mqc-starters">{QUICK_STARTERS.map(s=><button type="button" key={s} onClick={()=>start(s.replace('…',' '))}>{s}</button>)}</div>}
   <div className="mqc-note"><textarea ref={field} id="mood-quick-note" rows={3} maxLength={QUICK_NOTE_MAX} value={note} onChange={e=>onNote(e.target.value)} placeholder="Một điều vừa xảy ra, một nhu cầu hoặc điều mình chưa rõ…"/><span className="mqc-counter">{note.length}/{QUICK_NOTE_MAX}</span></div>
  </section>

  {current&&<div className="mq-suggest mqc-suggest" aria-live="polite"><small>{current.emoji} {current.label} · Gợi ý để tự chọn</small><strong>{current.need}</strong><p>{current.action}</p><button type="button" className="mqc-link" onClick={onFollow}>Mở {targetTitle||'gợi ý'}<ArrowRight size={14} aria-hidden="true"/></button></div>}

  <div className="mqc-actions">
   <button type="button" className="mq-solid mqc-save" disabled={!ready||saved} onClick={onSave}>{saved?<><Check size={17} aria-hidden="true"/>Đã lưu vào Nhật ký</>:<><BookHeart size={17} aria-hidden="true"/>Xem trước để lưu</>}</button>
   {ready&&!saved&&<button type="button" className="mq-ghost" onClick={onClear}>Xoá chọn</button>}
  </div>
  <p className="csw-note">Bạn xem lại toàn bộ nội dung trước khi lưu. Chưa lưu thì bản này chỉ giữ trong lượt mở này. Nhật ký đã lưu mở ở thanh dưới.</p>
 </div>;
}
