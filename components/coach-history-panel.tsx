'use client';
import {Fragment,useEffect,useRef,useState} from 'react';
import {History,MessageCircle,Plus,Search,Trash2,X} from 'lucide-react';
import {coachHighlight,filterCoachHistory,groupCoachHistory} from '../lib/coach-history-view.mjs';
import {ASSISTANT_MODES,assistantApp} from '../lib/assistant-catalog.mjs';
import {coachIconArt,coachModeArt} from '../lib/coach-art.mjs';
import {useSystemBack} from './use-system-back';

export type CoachHistoryItem={id:string;title:string;preview:string;updatedAt:number;searchText?:string;count?:number;question?:string;answer?:string;answerTitle?:string;mode?:string;toolId?:string};
type Props={items:CoachHistoryItem[];activeId:string|null;at?:number;onClose:()=>void;onNew:()=>void;onSelect:(id:string)=>void;onDelete:(id:string)=>boolean};
// Giờ Việt Nam (UTC+7, không đổi giờ mùa hè); tự định dạng để mọi trình duyệt hiện giống nhau: 21:54, 12/12, 12/12/2025.
const local=(timestamp:number)=>new Date(timestamp+7*60*60*1000),two=(value:number)=>String(value).padStart(2,'0');
const clock=(timestamp:number)=>{const date=local(timestamp);return two(date.getUTCHours())+':'+two(date.getUTCMinutes());};
const dayMonth=(timestamp:number)=>{const date=local(timestamp);return two(date.getUTCDate())+'/'+two(date.getUTCMonth()+1);};
const vietnamDay=(timestamp:number)=>Math.floor((timestamp+7*60*60*1000)/(24*60*60*1000));
const vietnamYear=(timestamp:number)=>local(timestamp).getUTCFullYear();
/** Hôm nay và hôm qua hiện giờ; ngày khác hiện ngày/tháng (thêm năm nếu khác năm). */
const shortWhen=(timestamp:number,at:number)=>{const age=vietnamDay(at)-vietnamDay(timestamp);return age===0||age===1?clock(timestamp):dayMonth(timestamp)+(vietnamYear(timestamp)===vietnamYear(at)?'':'/'+vietnamYear(timestamp));};
const longWhen=(timestamp:number,at:number)=>{const age=vietnamDay(at)-vietnamDay(timestamp);return (age===0?'Hôm nay':age===1?'Hôm qua':dayMonth(timestamp)+(vietnamYear(timestamp)===vietnamYear(at)?'':'/'+vietnamYear(timestamp)))+' '+clock(timestamp);};
const Art=({src,size}:{src:string;size:number})=><img className="cg-art" src={src} alt="" width={size} height={size} loading="lazy" decoding="async"/>;
const Marked=({text,query}:{text:string;query:string})=><>{(coachHighlight(text,query) as [string,boolean][]).map(([part,hit],index)=>hit?<mark key={index}>{part}</mark>:<Fragment key={index}>{part}</Fragment>)}</>;
const itemArt=(item:CoachHistoryItem)=>coachModeArt(item.mode)||coachModeArt('help')!;

export function CoachHistoryPanel({items,activeId,at=Date.now(),onClose,onNew,onSelect,onDelete}:Props){
 const [query,setQuery]=useState(''),[previewId,setPreviewId]=useState<string|null>(null),[confirming,setConfirming]=useState(false),[keyboard,setKeyboard]=useState(0);
 const closeRef=useRef<HTMLButtonElement>(null),searchRef=useRef<HTMLInputElement>(null),rowRef=useRef<HTMLButtonElement|null>(null),sheetRef=useRef<HTMLElement>(null),cardRef=useRef<HTMLElement>(null);
 const preview=previewId?items.find(item=>item.id===previewId)||null:null;
 const closePreview=()=>{setPreviewId(null);setConfirming(false);const row=rowRef.current;window.setTimeout(()=>(row?.isConnected?row:searchRef.current)?.focus({preventScroll:true}),0);};
 const back=()=>{if(confirming)setConfirming(false);else if(preview)closePreview();else onClose();};
 useSystemBack(sheetRef,back);
 useEffect(()=>{const previous=document.activeElement as HTMLElement|null;closeRef.current?.focus();return()=>{const target=previous?.isConnected?previous:document.getElementById('cg-history-trigger');target?.focus({preventScroll:true});};},[]);
 useEffect(()=>{const escape=(event:KeyboardEvent)=>{if(event.key==='Escape'){event.preventDefault();back();}};window.addEventListener('keydown',escape);return()=>window.removeEventListener('keydown',escape);});
 useEffect(()=>{if(preview)cardRef.current?.querySelector<HTMLButtonElement>(confirming?'.coach-history-confirm button':'.coach-history-continue')?.focus({preventScroll:true});},[previewId,confirming]);// eslint-disable-line react-hooks/exhaustive-deps
 // Ô tìm nằm ở đáy (mẫu 170): khi bàn phím mở, nâng bảng lên đúng phần bàn phím che.
 useEffect(()=>{const viewport=window.visualViewport;if(!viewport)return;const fit=()=>{const covered=Math.round(window.innerHeight-viewport.height-viewport.offsetTop);setKeyboard(covered>80?covered:0);};fit();viewport.addEventListener('resize',fit);viewport.addEventListener('scroll',fit);return()=>{viewport.removeEventListener('resize',fit);viewport.removeEventListener('scroll',fit);};},[]);
 const containFocus=(event:React.KeyboardEvent<HTMLElement>)=>{if(event.key!=='Tab')return;const scope=preview?cardRef.current!:sheetRef.current!;const controls=[...scope.querySelectorAll<HTMLElement>('button:not(:disabled),input:not(:disabled)')].filter(item=>item.offsetParent!==null);if(!controls.length)return;const first=controls[0],last=controls.at(-1)!;if(event.shiftKey&&document.activeElement===first){event.preventDefault();last.focus();}else if(!event.shiftKey&&document.activeElement===last){event.preventDefault();first.focus();}};
 const searching=!!query.trim();
 const filtered=filterCoachHistory(items,query) as CoachHistoryItem[],groups=groupCoachHistory(filtered,at) as {id:string;title:string;items:CoachHistoryItem[]}[];
 const clearSearch=()=>{setQuery('');searchRef.current?.focus();};
 const row=(item:CoachHistoryItem)=>{const current=item.id===activeId;return <div key={item.id} role="listitem"><button type="button" className={'coach-history-row'+(current?' is-current':'')} aria-current={current?'true':undefined} aria-haspopup="dialog" data-history-id={item.id} onClick={event=>{rowRef.current=event.currentTarget;setConfirming(false);setPreviewId(item.id);}}>
  <Art src={itemArt(item)} size={36}/>
  <span className="coach-history-row-copy"><strong><Marked text={item.title} query={query}/></strong><small><Marked text={item.preview} query={query}/></small></span>
  {current?<span className="coach-history-current">Đang mở</span>:<time dateTime={new Date(item.updatedAt).toISOString()}>{shortWhen(item.updatedAt,at)}</time>}
 </button></div>;};
 const mode=preview?ASSISTANT_MODES.find(item=>item.id===preview.mode):undefined;
 const tool=preview?.toolId?assistantApp(preview.toolId):undefined,toolArt=tool?coachIconArt(tool.icon):null;
 return <div className="coach-history-overlay" style={keyboard?{paddingBottom:keyboard}:undefined}>
  <button type="button" className="coach-history-backdrop" onClick={onClose} aria-label="Đóng lịch sử trò chuyện" tabIndex={-1}/>
  <section ref={sheetRef} className={'coach-history-sheet'+(items.length?' has-items':'')} role="dialog" aria-modal="true" aria-labelledby="coach-history-title" onKeyDown={containFocus}>
   <div className="coach-history-grabber" aria-hidden="true"/>
   <header className="coach-history-header" inert={!!preview}><h2 id="coach-history-title">Lịch sử trò chuyện</h2><button type="button" ref={closeRef} className="coach-history-close" aria-label="Đóng lịch sử" onClick={onClose}><X size={21} aria-hidden="true"/></button></header>
   <div className="coach-history-body" inert={!!preview}>
    <p className={searching?'coach-history-count':'coach-input-label'} role="status" aria-live="polite">{searching?(filtered.length?filtered.length+' kết quả cho “'+query.trim()+'”':'Không có kết quả cho “'+query.trim()+'”'):items.length+' cuộc trò chuyện đã lưu'}</p>
    <div className="coach-history-list">
     {searching?filtered.length>0&&<div role="list" aria-label="Kết quả tìm kiếm" className="coach-history-rows is-results">{filtered.map(row)}</div>
     :groups.map(group=><section key={group.id} className="coach-history-group" aria-labelledby={'coach-history-'+group.id}>
      <div className="coach-history-group-heading"><h3 id={'coach-history-'+group.id}>{group.title}</h3><span>{group.items.length}</span></div>
      <div role="list" aria-label={'Cuộc trò chuyện '+group.title.toLocaleLowerCase('vi-VN')} className="coach-history-rows">{group.items.map(row)}</div>
     </section>)}
     {searching&&filtered.length>0&&<p className="coach-history-hint">Tìm cả trong câu hỏi và câu trả lời đã lưu.</p>}
     {!filtered.length&&<div className="coach-history-empty"><History size={25} aria-hidden="true"/><strong>{searching?'Chưa tìm thấy cuộc trò chuyện':'Chưa có cuộc trò chuyện nào'}</strong><span>{searching?'Thử một từ khác trong nội dung đã trao đổi.':'Gửi tin nhắn đầu tiên để lưu câu chuyện ở đây.'}</span>{searching&&<button type="button" onClick={clearSearch}>Xóa tìm kiếm</button>}</div>}
    </div>
   </div>
   <div className="coach-history-footer" inert={!!preview}>
    {!!items.length&&<label className="coach-history-search"><Search size={18} aria-hidden="true"/><span className="coach-input-label">Tìm trong các tin nhắn đã lưu</span><input ref={searchRef} type="search" enterKeyHint="search" value={query} onChange={event=>setQuery(event.target.value)} placeholder="Tìm trong tin nhắn…" autoComplete="off"/>{query&&<button type="button" aria-label="Xóa từ khóa tìm kiếm" onClick={clearSearch}><X size={17} aria-hidden="true"/></button>}</label>}
    <button type="button" className={'coach-history-new'+(items.length?'':' is-wide')} onClick={onNew} aria-label="Trò chuyện mới"><Plus size={21} aria-hidden="true"/>{!items.length&&<span>Trò chuyện mới</span>}</button>
   </div>
   {preview&&<>
    <button type="button" className="coach-history-shade" onClick={closePreview} aria-label="Đóng xem trước" tabIndex={-1}/>
    <section ref={cardRef} className="coach-history-preview-card" role="group" aria-labelledby="coach-history-preview-title">
     <div className="coach-history-preview-head"><Art src={itemArt(preview)} size={44}/><span><strong id="coach-history-preview-title">{preview.title}</strong><small>{longWhen(preview.updatedAt,at)}{preview.count?' · '+preview.count+' tin nhắn':''}</small></span><button type="button" className="coach-history-preview-close" aria-label="Đóng xem trước" onClick={closePreview}><X size={18} aria-hidden="true"/></button></div>
     {(mode||tool)&&<div className="coach-history-tags">{mode&&<span><Art src={coachModeArt(mode.id)!} size={20}/>{mode.title}</span>}{tool&&<span>{toolArt&&<Art src={toolArt} size={20}/>}{tool.title}</span>}</div>}
     {preview.question&&<p className="coach-history-question">{preview.question}</p>}
     {(preview.answerTitle||preview.answer)&&<div className="coach-history-answer">{preview.answerTitle&&<strong>{preview.answerTitle}</strong>}{preview.answer&&<p>{preview.answer}</p>}</div>}
     {confirming?<div className="coach-history-confirm" role="group" aria-label="Xác nhận xóa cuộc trò chuyện"><span>Xóa cuộc trò chuyện này? Cuộc đã xóa không khôi phục được.</span><button type="button" onClick={()=>setConfirming(false)}>Hủy</button><button type="button" onClick={()=>{if(onDelete(preview.id)){setPreviewId(null);setConfirming(false);window.setTimeout(()=>(searchRef.current||closeRef.current)?.focus({preventScroll:true}),0);}}}>Xóa</button></div>
     :<div className="coach-history-actions"><button type="button" className="coach-history-continue" onClick={()=>onSelect(preview.id)}><MessageCircle size={17} aria-hidden="true"/>Tiếp tục trò chuyện</button><button type="button" className="coach-history-delete" aria-label={'Xóa cuộc trò chuyện: '+preview.title} onClick={()=>setConfirming(true)}><Trash2 size={17} aria-hidden="true"/>Xóa</button></div>}
    </section>
   </>}
  </section>
 </div>;
}
