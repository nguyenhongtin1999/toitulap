'use client';
// Khám phá · Ô tìm chung: bài viết, video, podcast, Cẩm nang và Thư viện nằm trong một danh sách. Chữ đang gõ chỉ tìm trên máy này.
// Cách tìm ở lib/explore-search.ts, kiểu dáng ở app/explore-shelf.css. Mở một món rồi quay lại thì chữ đã gõ và chỗ đang xem còn nguyên.
import {useDeferredValue,useEffect,useMemo,useState,type RefObject} from 'react';
import {Headphones,Play,Search,X} from 'lucide-react';
import {guideSticker} from './guide-note';
import type {StepGuide} from './explore-topic';
import {tidy} from '../lib/explore-finds';
import {tetSeason} from '../lib/explore-season';
import {SEARCH_KINDS,searchExplore,searchHints,searchIndex,type SearchEntry,type SearchKind} from '../lib/explore-search';

export type ExploreSearchState={query:string;kind:SearchKind|'all';shown:number};
export const SEARCH_START:ExploreSearchState={query:'',kind:'all',shown:0};
/** Mỗi lần bày thêm bao nhiêu món. */
const PAGE=24;
const artOf=(entry:SearchEntry)=>entry.guide?(entry.guide as StepGuide).editorialImage||guideSticker(entry.guide):entry.art;

function Row({entry,onOpen}:{entry:SearchEntry;onOpen:(entry:SearchEntry)=>void}){
 const kind=entry.item?.kind;
 return <li><article className="ef-media eb-tint" data-tone={entry.tone} data-kind={entry.kind}><button type="button" aria-label={`${entry.title}, ${entry.meta}`} onClick={()=>onOpen(entry)}><span className="ef-shot" aria-hidden="true"><img src={artOf(entry)} alt="" width={200} height={200} loading="lazy"/>{kind==='watch'&&<i className="ef-play"><Play size={16} strokeWidth={2.5} fill="currentColor"/></i>}{kind==='listen'&&<i className="ef-play"><Headphones size={17} strokeWidth={2.5}/></i>}</span><span><strong>{tidy(entry.title)}</strong><small>{entry.meta}</small></span></button></article></li>;
}
export function ExploreSearch({today,guides,state,field,onState,onClose,onOpen}:{today:string;/** Các bài Cẩm nang đang phát hành; để trống ở trang xem thử. */guides?:readonly StepGuide[];state:ExploreSearchState;field:RefObject<HTMLInputElement|null>;onState:(state:ExploreSearchState)=>void;onClose:()=>void;onOpen:(entry:SearchEntry)=>void}){
 const [index,setIndex]=useState<SearchEntry[]>([]),{query,kind,shown}=state,asked=useDeferredValue(query),typed=!!asked.trim();
 // Gom chữ của gần hai trăm món mất một nhịp, nên đợi ô tìm hiện ra rồi mới làm.
 useEffect(()=>{const timer=setTimeout(()=>setIndex(guides?searchIndex(today,guides):searchIndex(today).filter(entry=>entry.kind!=='read')),40);return()=>clearTimeout(timer);},[today,guides]);
 const found=useMemo(()=>searchExplore(index,asked),[index,asked]),list=kind==='all'?found:found.filter(entry=>entry.kind===kind),kinds=SEARCH_KINDS.map(([id,name])=>({id,name,count:found.filter(entry=>entry.kind===id).length})).filter(item=>item.count||item.id===kind);
 const ask=(text:string)=>{onState({query:text,kind:'all',shown:0});},hints=<div className="ef ks-hints"><h3>{typed?'Thử chữ khác':'Tìm thử'}</h3><div className="ef-chips">{searchHints(!!tetSeason(today)).map(hint=><button key={hint} type="button" onClick={()=>ask(hint)}>{hint}</button>)}</div></div>;
 return <div className="home-explore eb ks">
  <form className="ks-field" role="search" onSubmit={event=>{event.preventDefault();field.current?.blur();}} onKeyDown={event=>{if(event.key==='Escape'){event.preventDefault();onClose();}}}><Search size={22} strokeWidth={2.4} aria-hidden="true"/><input ref={field} type="search" inputMode="search" enterKeyHint="search" autoComplete="off" autoCorrect="off" spellCheck={false} maxLength={80} aria-label="Tìm trong Khám phá" placeholder="Tìm bài, video, podcast" value={query} onChange={event=>ask(event.target.value)}/><button type="button" aria-label={query?'Xoá chữ đang tìm':'Đóng ô tìm'} onClick={()=>{if(query){ask('');field.current?.focus();}else onClose();}}><X size={21} strokeWidth={2.4} aria-hidden="true"/></button></form>
  <div className="eb-sheet">
   <p className="ex-sr-only" role="status">{typed?`${found.length} món cho “${asked.trim()}”`:''}</p>
   {!typed?hints:!found.length?<>{!!index.length&&<div className="ks-none"><h3>Chưa có món nào cho “{asked.trim()}”</h3><p>Viết ngắn lại một, hai chữ, hoặc bỏ dấu rồi tìm{'\u00a0'}lại.</p></div>}{!!index.length&&hints}</>:<>
    <div className="ks-kinds" role="group" aria-label="Lọc theo loại">{[{id:'all' as const,name:'Tất cả',count:found.length},...kinds].map(item=><button key={item.id} type="button" aria-pressed={kind===item.id} onClick={()=>onState({...state,kind:item.id,shown:0})}>{item.name} <b>{item.count}</b></button>)}</div>
    <ul className="ks-list">{list.slice(0,shown||PAGE).map(entry=><Row key={entry.id} entry={entry} onOpen={onOpen}/>)}</ul>
    {list.length>(shown||PAGE)&&<button type="button" className="ef-all" onClick={()=>onState({...state,shown:(shown||PAGE)+PAGE})}>Xem thêm {Math.min(PAGE,list.length-(shown||PAGE))} món</button>}
   </>}
  </div>
 </div>;
}
