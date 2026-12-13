'use client';
import {useEffect,useState,type ReactNode} from 'react';
import {Search,X,ChevronRight,ArrowRight,Home,type LucideIcon} from 'lucide-react';

/** Bộ tìm kiếm và bảng Chuyển hướng trang dùng chung (giao diện giống Mặc gì; CSS trong clothing-find.css). */
export type FindSuggest={label:string;q:string;Icon:LucideIcon;tone:string};
export type FindKind={id:string;label:string};
export type FindRow={key:string;kind:string;kicker:string;title:string;note:string;Icon:LucideIcon;tone:string;onOpen:()=>void};
export type FindQuick={id:string;title:string;Icon:LucideIcon;tone:string;onOpen:()=>void};
const STEP=8;

export function PageFind({query,onQuery,ariaLabel,placeholder,suggest,hint='Gõ không dấu cũng được',featured,quick,quickTitle='Mở nhanh',results,kinds,resultsLabel}:{query:string;onQuery:(q:string)=>void;ariaLabel:string;placeholder:string;suggest:FindSuggest[];hint?:string;featured?:ReactNode;quick:FindQuick[];quickTitle?:string;results:FindRow[];kinds:FindKind[];resultsLabel:string}){
 const [kind,setKind]=useState('all'),[limit,setLimit]=useState(STEP);
 useEffect(()=>{setKind('all');setLimit(STEP);},[query]);
 const q=query.trim();
 const count=(k:string)=>k==='all'?results.length:results.filter(r=>r.kind===k).length;
 const active=kind!=='all'&&count(kind)===0?'all':kind,rows=active==='all'?results:results.filter(r=>r.kind===active),shown=rows.slice(0,limit);
 const chips=(list:FindSuggest[])=><div className="cf-chips">{list.map(t=><button type="button" key={t.label} data-tone={t.tone} onClick={()=>onQuery(t.q)}><span aria-hidden="true"><t.Icon size={14}/></span>{t.label}</button>)}</div>;
 return <div className="page-find">
  <label className="cf-field"><Search size={19} aria-hidden="true"/><input autoFocus type="search" enterKeyHint="search" maxLength={100} autoComplete="off" aria-label={ariaLabel} placeholder={placeholder} value={query} onChange={e=>onQuery(e.target.value)}/>{query&&<button type="button" className="cf-clear" aria-label="Xoá từ khóa" onClick={()=>onQuery('')}><X size={16}/></button>}</label>
  {!q?<>
   <section className="cf-block" aria-label="Gợi ý tìm nhanh"><div className="cf-head"><strong>Gợi ý tìm nhanh</strong><span>{hint}</span></div>{chips(suggest)}</section>
   {featured}
   <section className="cf-block" aria-label={quickTitle}><div className="cf-head"><strong>{quickTitle}</strong><span>{quick.length} trang</span></div>
    <div className="cf-apps">{quick.map(({id,title,Icon,tone,onOpen})=><button type="button" key={id} data-tone={tone} onClick={onOpen}><span aria-hidden="true"><Icon size={17}/></span>{title}</button>)}</div>
   </section>
  </>:<section className="cf-block cf-results" aria-label={resultsLabel}>
   <div className="cf-head"><strong>Kết quả cho “{q}”</strong><span aria-live="polite">{results.length} mục</span></div>
   {results.length>0&&<div className="cf-filters" role="group" aria-label="Lọc tìm kiếm">{[{id:'all',label:'Tất cả'},...kinds].filter(k=>k.id==='all'||count(k.id)>0).map(k=><button type="button" key={k.id} aria-pressed={active===k.id} onClick={()=>{setKind(k.id);setLimit(STEP);}}>{k.label}<span>{count(k.id)}</span></button>)}</div>}
   {shown.length>0?<ul className="cf-list">{shown.map(r=><li key={r.key}><button type="button" onClick={r.onOpen}>
    <span className="cf-thumb" data-kind="app" data-tone={r.tone}><r.Icon size={20}/></span>
    <span className="cf-text"><small data-kind={r.kind}>{r.kicker}</small><strong>{r.title}</strong><span>{r.note}</span></span>
    <ChevronRight size={17} aria-hidden="true"/></button></li>)}</ul>
   :<div className="cf-empty"><strong>Chưa thấy kết quả cho “{q}”</strong><p>Thử từ ngắn hơn, hoặc chọn một gợi ý:</p>{chips(suggest.slice(0,4))}</div>}
   {rows.length>shown.length&&<button type="button" className="cf-more" onClick={()=>setLimit(n=>n+STEP)}>Xem thêm {Math.min(STEP,rows.length-shown.length)} kết quả</button>}
  </section>}
 </div>;
}

export type SwitchItem={id:string;title:string;note:string;Icon:LucideIcon;tone:string;meta?:string};
export function PageSwitch({currentId,home,groups,note,onOpen,showCurrent=true}:{showCurrent?:boolean;currentId:string;home:{title:string;note:string;Icon?:LucideIcon;tone:string};groups:{title:string;items:SwitchItem[]}[];note:string;onOpen:(id:string)=>void}){
 const current=groups.flatMap(g=>g.items).find(i=>i.id===currentId);
 const CurrentIcon=current?.Icon||home.Icon||Home;
 return <div className="page-find csw-switch">
  {showCurrent&&<section className="csw-current" data-tone={current?.tone||home.tone} aria-label="Trang đang xem">
   <span className="csw-current-icon" aria-hidden="true"><CurrentIcon size={22}/></span>
   <span className="csw-current-text"><small>Đang xem</small><strong>{current?.title||home.title}</strong><span>{current?.note||home.note}</span></span>
   {current&&<button type="button" className="csw-home" onClick={()=>onOpen('home')}><Home size={15} aria-hidden="true"/>Trang chính</button>}
  </section>}
  {groups.map(g=><section className="csw-group" key={g.title} aria-label={g.title}>
   <div className="cf-head"><strong>{g.title}</strong><span>{g.items.length} trang</span></div>
   <div className="csw-grid">{g.items.map(({id,title,note:sub,Icon,tone,meta})=>{const on=currentId===id;return <button type="button" key={id} data-tone={tone} aria-current={on?'page':undefined} onClick={()=>onOpen(id)}>
    <span className="csw-icon" aria-hidden="true"><Icon size={19}/></span>
    <span className="csw-text"><strong>{title}</strong><small>{sub}</small></span>
    <span className="csw-meta">{on?<em>Đang xem</em>:meta||null}<ArrowRight size={15} aria-hidden="true"/></span>
   </button>;})}</div>
  </section>)}
  <p className="csw-note">{note}</p>
 </div>;
}
