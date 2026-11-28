'use client';
import {useEffect,useRef,useState} from 'react';
import {Check,History,MessageCircle,Plus,Search,Trash2,X} from 'lucide-react';
import {filterCoachHistory,groupCoachHistory} from '../lib/coach-history-view.mjs';
import {useSystemBack} from './use-system-back';

export type CoachHistoryItem={id:string;title:string;preview:string;updatedAt:number;searchText?:string};
type Props={items:CoachHistoryItem[];activeId:string|null;at?:number;onClose:()=>void;onNew:()=>void;onSelect:(id:string)=>void;onDelete:(id:string)=>boolean};
const dateLabel=(timestamp:number)=>new Intl.DateTimeFormat('vi-VN',{timeZone:'Asia/Ho_Chi_Minh',day:'2-digit',month:'2-digit',year:'numeric',hour:'2-digit',minute:'2-digit'}).format(new Date(timestamp));

export function CoachHistoryPanel({items,activeId,at=Date.now(),onClose,onNew,onSelect,onDelete}:Props){
 const [query,setQuery]=useState(''),[pendingDelete,setPendingDelete]=useState<string|null>(null);
 const closeRef=useRef<HTMLButtonElement>(null),searchRef=useRef<HTMLInputElement>(null),deleteRef=useRef<HTMLButtonElement>(null),sheetRef=useRef<HTMLElement>(null);
 useSystemBack(sheetRef,()=>{if(pendingDelete){setPendingDelete(null);deleteRef.current?.focus({preventScroll:true});}else onClose();});
 useEffect(()=>{const previous=document.activeElement as HTMLElement|null;closeRef.current?.focus();return()=>{const target=previous?.isConnected?previous:document.getElementById('cg-history-trigger');target?.focus({preventScroll:true});};},[]);
 useEffect(()=>{const escape=(event:KeyboardEvent)=>{if(event.key==='Escape'){event.preventDefault();if(pendingDelete){setPendingDelete(null);deleteRef.current?.focus({preventScroll:true});}else onClose();}};window.addEventListener('keydown',escape);return()=>window.removeEventListener('keydown',escape);},[onClose,pendingDelete]);
 useEffect(()=>{if(pendingDelete)sheetRef.current?.querySelector<HTMLButtonElement>('.coach-history-confirm button')?.focus({preventScroll:true});},[pendingDelete]);
 const containFocus=(event:React.KeyboardEvent<HTMLElement>)=>{if(event.key!=='Tab')return;const controls=[...sheetRef.current!.querySelectorAll<HTMLElement>('button:not(:disabled),input:not(:disabled)')].filter(item=>item.offsetParent!==null);if(!controls.length)return;const first=controls[0],last=controls.at(-1)!;if(event.shiftKey&&document.activeElement===first){event.preventDefault();last.focus();}else if(!event.shiftKey&&document.activeElement===last){event.preventDefault();first.focus();}};
 const filtered=filterCoachHistory(items,query) as CoachHistoryItem[],groups=groupCoachHistory(filtered,at) as {id:string;title:string;items:CoachHistoryItem[]}[];
 const clearSearch=()=>{setQuery('');setPendingDelete(null);searchRef.current?.focus();};
 return <div className="coach-history-overlay">
  <button type="button" className="coach-history-backdrop" onClick={onClose} aria-label="Đóng lịch sử trò chuyện" tabIndex={-1}/>
  <section ref={sheetRef} className="coach-history-sheet" role="dialog" aria-modal="true" aria-labelledby="coach-history-title" onKeyDown={containFocus}>
   <div className="coach-history-grabber" aria-hidden="true"/>
   <header className="coach-history-header"><span className="coach-history-emblem"><History size={21} aria-hidden="true"/></span><div><span>Cò Vàng</span><h2 id="coach-history-title">Lịch sử trò chuyện</h2></div><button type="button" ref={closeRef} className="coach-history-close" aria-label="Đóng lịch sử" onClick={onClose}><X size={21} aria-hidden="true"/></button></header>
   <div className="coach-history-tools">
    <button type="button" className="coach-history-new" onClick={onNew}><Plus size={19} aria-hidden="true"/>Trò chuyện mới</button>
    {!!items.length&&<label className="coach-history-search"><Search size={18} aria-hidden="true"/><span className="coach-input-label">Tìm trong các tin nhắn đã lưu</span><input ref={searchRef} type="search" value={query} onChange={event=>{setQuery(event.target.value);setPendingDelete(null);}} placeholder="Tìm trong tin nhắn…" autoComplete="off"/>{query&&<button type="button" aria-label="Xóa từ khóa tìm kiếm" onClick={clearSearch}><X size={17} aria-hidden="true"/></button>}</label>}
    <p className="coach-history-count" role="status" aria-live="polite">{query.trim()?filtered.length+' kết quả':items.length+' cuộc trò chuyện đã lưu'}</p>
   </div>
   <div className="coach-history-body">
    <div className="coach-history-list">
     {groups.map(group=><section key={group.id} className="coach-history-group" aria-labelledby={'coach-history-'+group.id}>
      <div className="coach-history-group-heading"><h3 id={'coach-history-'+group.id}>{group.title}</h3><span>{group.items.length}</span></div>
      <div role="list" aria-label={'Cuộc trò chuyện '+group.title.toLocaleLowerCase('vi-VN')}>{group.items.map(item=><article role="listitem" key={item.id} className={item.id===activeId?'is-current':''}>
       <button type="button" className="coach-history-open" aria-current={item.id===activeId?'true':undefined} onClick={()=>onSelect(item.id)}><span className="coach-history-item-meta"><time dateTime={new Date(item.updatedAt).toISOString()}>{dateLabel(item.updatedAt)}</time>{item.id===activeId&&<span className="coach-history-current"><Check size={13} aria-hidden="true"/>Đang mở</span>}</span><strong>{item.title}</strong><span className="coach-history-preview">{item.preview}</span>{item.id===activeId&&<span className="coach-history-resume"><MessageCircle size={14} aria-hidden="true"/>Tiếp tục câu chuyện</span>}</button>
       <button type="button" className="coach-history-delete" aria-label={`Xóa cuộc trò chuyện: ${item.title}`} onClick={event=>{deleteRef.current=event.currentTarget;setPendingDelete(item.id);}}><Trash2 size={17} aria-hidden="true"/></button>
       {pendingDelete===item.id&&<div className="coach-history-confirm" role="group" aria-label="Xác nhận xóa cuộc trò chuyện"><span>Xóa cuộc trò chuyện này?</span><button type="button" onClick={()=>{setPendingDelete(null);deleteRef.current?.focus({preventScroll:true});}}>Hủy</button><button type="button" onClick={()=>{if(onDelete(item.id)){setPendingDelete(null);closeRef.current?.focus({preventScroll:true});}}}>Xóa</button></div>}
      </article>)}</div>
     </section>)}
     {!filtered.length&&<div className="coach-history-empty"><History size={25} aria-hidden="true"/><strong>{query.trim()?'Chưa tìm thấy cuộc trò chuyện':'Chưa có cuộc trò chuyện nào'}</strong><span>{query.trim()?'Thử một từ khác trong nội dung đã trao đổi.':'Gửi tin nhắn đầu tiên để lưu câu chuyện ở đây.'}</span>{query.trim()&&<button type="button" onClick={clearSearch}>Xóa tìm kiếm</button>}</div>}
    </div>
   </div>
  </section>
 </div>;
}
