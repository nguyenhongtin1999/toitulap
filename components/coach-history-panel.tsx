'use client';
import {Fragment,useEffect,useRef,useState} from 'react';
import {ChevronLeft,ChevronRight,Copy,Download,History,Info,MessageCircle,MoreHorizontal,Pencil,Pin,PinOff,Plus,Search,Trash2,X} from 'lucide-react';
import {coachHighlight,filterCoachHistory,groupCoachHistory} from '../lib/coach-history-view.mjs';
import {COACH_THREAD_NAME_MAX,cleanCoachThreadName} from '../lib/coach-history.mjs';
import {ASSISTANT_MODES,assistantApp} from '../lib/assistant-catalog.mjs';
import {coachIconArt,coachModeArt} from '../lib/coach-art.mjs';
import {useSystemBack} from './use-system-back';

export type CoachHistoryItem={id:string;title:string;preview:string;updatedAt:number;searchText?:string;count?:number;question?:string;answer?:string;answerTitle?:string;mode?:string;toolId?:string;pinnedAt?:number;named?:boolean};
type Props={items:CoachHistoryItem[];activeId:string|null;at:number;onClose:()=>void;onNew:()=>void;onSelect:(id:string)=>void;onDelete:(id:string)=>boolean;
 onPin?:(id:string,pinned:boolean)=>boolean;onRename?:(id:string,name:string)=>boolean;textOf?:(id?:string)=>string;oldCount?:number;onClearOld?:()=>number;onClearAll?:()=>boolean};
// Giờ Việt Nam (UTC+7, không đổi giờ mùa hè); tự định dạng để mọi trình duyệt hiện giống nhau: 21:54, 12/12, 12/12/2025.
const local=(timestamp:number)=>new Date(timestamp+7*60*60*1000),two=(value:number)=>String(value).padStart(2,'0');
const clock=(timestamp:number)=>{const date=local(timestamp);return two(date.getUTCHours())+':'+two(date.getUTCMinutes());};
const dayMonth=(timestamp:number)=>{const date=local(timestamp);return two(date.getUTCDate())+'/'+two(date.getUTCMonth()+1);};
const vietnamDay=(timestamp:number)=>Math.floor((timestamp+7*60*60*1000)/(24*60*60*1000));
const vietnamYear=(timestamp:number)=>local(timestamp).getUTCFullYear();
/** Hôm nay và hôm qua hiện giờ; ngày khác hiện ngày/tháng (thêm năm nếu khác năm). */
const shortWhen=(timestamp:number,at:number)=>{const age=vietnamDay(at)-vietnamDay(timestamp);return age===0||age===1?clock(timestamp):dayMonth(timestamp)+(vietnamYear(timestamp)===vietnamYear(at)?'':'/'+vietnamYear(timestamp));};
const longWhen=(timestamp:number,at:number)=>{const age=vietnamDay(at)-vietnamDay(timestamp);return (age===0?'Hôm nay':age===1?'Hôm qua':dayMonth(timestamp)+(vietnamYear(timestamp)===vietnamYear(at)?'':'/'+vietnamYear(timestamp)))+' '+clock(timestamp);};
const fileDay=(timestamp:number)=>{const date=local(timestamp);return date.getUTCFullYear()+'-'+two(date.getUTCMonth()+1)+'-'+two(date.getUTCDate());};
const Art=({src,size}:{src:string;size:number})=><img className="cg-art" src={src} alt="" width={size} height={size} loading="lazy" decoding="async"/>;
const Marked=({text,query}:{text:string;query:string})=><>{(coachHighlight(text,query) as [string,boolean][]).map(([part,hit],index)=>hit?<mark key={index}>{part}</mark>:<Fragment key={index}>{part}</Fragment>)}</>;
const itemArt=(item:CoachHistoryItem)=>coachModeArt(item.mode)||coachModeArt('help')!;
const LONG_PRESS_MS=480;
// Viền nhấn chỉ hiện khi dùng bàn phím; chạm tay hoặc tự chuyển tiêu điểm thì không hiện viền.
const NAV_KEYS=new Set(['Tab','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Home','End','F10','ContextMenu']);
type Menu={id:string;top:number;height:number;sheet:number};

export function CoachHistoryPanel({items,activeId,at,onClose,onNew,onSelect,onDelete,onPin,onRename,textOf,oldCount=0,onClearOld,onClearAll}:Props){
 const [query,setQuery]=useState(''),[previewId,setPreviewId]=useState<string|null>(null),[confirming,setConfirming]=useState(false),[keyboard,setKeyboard]=useState(0);
 const [menu,setMenu]=useState<Menu|null>(null),[renaming,setRenaming]=useState(false),[name,setName]=useState(''),[manage,setManage]=useState(false),[manageConfirm,setManageConfirm]=useState<'old'|'all'|null>(null),[understood,setUnderstood]=useState(false),[notice,setNotice]=useState('');
 const closeRef=useRef<HTMLButtonElement>(null),searchRef=useRef<HTMLInputElement>(null),rowRef=useRef<HTMLButtonElement|null>(null),sheetRef=useRef<HTMLElement>(null),cardRef=useRef<HTMLElement>(null),menuRef=useRef<HTMLDivElement>(null),manageRef=useRef<HTMLElement>(null);
 const press=useRef<{timer:number;x:number;y:number;fired:boolean}|null>(null),noticeTimer=useRef(0),swallowUntil=useRef(0);
 const preview=previewId?items.find(item=>item.id===previewId)||null:null;
 const menuItem=menu?items.find(item=>item.id===menu.id)||null:null;
 const say=(text:string)=>{setNotice(text);window.clearTimeout(noticeTimer.current);noticeTimer.current=window.setTimeout(()=>setNotice(''),2600);};
 const focusLater=(target:()=>HTMLElement|null|undefined)=>window.setTimeout(()=>target()?.focus({preventScroll:true}),0);
 const closePreview=()=>{setPreviewId(null);setConfirming(false);setRenaming(false);const row=rowRef.current;focusLater(()=>row?.isConnected?row:searchRef.current);};
 const closeMenu=(refocus=true)=>{setMenu(null);if(refocus){const row=rowRef.current;focusLater(()=>row?.isConnected?row:searchRef.current);}};
 const closeManage=()=>{setManage(false);setManageConfirm(null);setUnderstood(false);focusLater(()=>sheetRef.current?.querySelector<HTMLElement>('.coach-history-manage-open'));};
 const back=()=>{if(menu)closeMenu();else if(manageConfirm){setManageConfirm(null);setUnderstood(false);}else if(manage)closeManage();else if(renaming)setRenaming(false);else if(confirming)setConfirming(false);else if(preview)closePreview();else onClose();};
 useSystemBack(sheetRef,back);
 useEffect(()=>{const previous=document.activeElement as HTMLElement|null;closeRef.current?.focus();return()=>{window.clearTimeout(noticeTimer.current);const target=previous?.isConnected?previous:document.getElementById('cg-history-trigger');target?.focus({preventScroll:true});};},[]);
 useEffect(()=>{const escape=(event:KeyboardEvent)=>{if(event.key==='Escape'){event.preventDefault();back();}};window.addEventListener('keydown',escape);return()=>window.removeEventListener('keydown',escape);});
 useEffect(()=>{if(preview)cardRef.current?.querySelector<HTMLElement>(renaming?'.coach-history-name input':confirming?'.coach-history-confirm button':'.coach-history-continue')?.focus({preventScroll:true});},[previewId,confirming,renaming]);// eslint-disable-line react-hooks/exhaustive-deps
 useEffect(()=>{if(menu)menuRef.current?.querySelector<HTMLElement>('button[role="menuitem"]')?.focus({preventScroll:true});},[menu?.id]);// eslint-disable-line react-hooks/exhaustive-deps
 useEffect(()=>{if(manage)manageRef.current?.querySelector<HTMLElement>(manageConfirm==='all'?'.coach-history-understood input':manageConfirm?'.coach-history-manage-confirm button':'.coach-history-back')?.focus({preventScroll:true});},[manage,manageConfirm]);
 // Ô tìm nằm ở đáy (mẫu 170): khi bàn phím mở, nâng bảng lên đúng phần bàn phím che.
 useEffect(()=>{const viewport=window.visualViewport;if(!viewport)return;const fit=()=>{const covered=Math.round(window.innerHeight-viewport.height-viewport.offsetTop);setKeyboard(covered>80?covered:0);};fit();viewport.addEventListener('resize',fit);viewport.addEventListener('scroll',fit);return()=>{viewport.removeEventListener('resize',fit);viewport.removeEventListener('scroll',fit);};},[]);
 const containFocus=(event:React.KeyboardEvent<HTMLElement>)=>{if(event.key!=='Tab')return;const scope=(preview?cardRef.current:menu?menuRef.current:manage?manageRef.current:null)||sheetRef.current!;const controls=[...scope.querySelectorAll<HTMLElement>('button:not(:disabled),input:not(:disabled)')].filter(item=>item.offsetParent!==null&&!item.closest('[inert]'));if(!controls.length)return;const first=controls[0],last=controls.at(-1)!;if(event.shiftKey&&document.activeElement===first){event.preventDefault();last.focus();}else if(!event.shiftKey&&document.activeElement===last){event.preventDefault();first.focus();}};
 const searching=!!query.trim();
 const filtered=filterCoachHistory(items,query) as CoachHistoryItem[];
 const pinned=searching?[]:filtered.filter(item=>item.pinnedAt).sort((a,b)=>b.pinnedAt!-a.pinnedAt!);
 const groups=groupCoachHistory(searching?filtered:filtered.filter(item=>!item.pinnedAt),at) as {id:string;title:string;items:CoachHistoryItem[]}[];
 const clearSearch=()=>{setQuery('');searchRef.current?.focus();};
 const openPreview=(id:string,mode:'view'|'rename'|'delete'='view')=>{setMenu(null);setNotice('');setPreviewId(id);setConfirming(mode==='delete');setRenaming(mode==='rename');if(mode==='rename'){const item=items.find(row=>row.id===id);setName(item?.title||'');}};
 // Chạm giữ (mẫu 175): mở menu ngay tại dòng đó; chuột phải và phím Menu cũng mở được.
 const canMenu=!!(onPin||onRename||textOf);
 const openMenu=(button:HTMLButtonElement,id:string)=>{if(!canMenu)return;const sheet=sheetRef.current!.getBoundingClientRect(),row=button.getBoundingClientRect();rowRef.current=button;setNotice('');setMenu({id,top:row.top-sheet.top,height:row.height,sheet:sheet.height});};
 // Khi menu đã mở bằng chạm giữ, lúc nhấc tay trình duyệt vẫn bắn một cú chạm vào lớp phủ: bỏ qua đúng cú chạm đó để menu không tự đóng.
 const cancelPress=()=>{if(!press.current)return;if(press.current.fired)swallowUntil.current=Date.now()+700;else window.clearTimeout(press.current.timer);press.current=null;};
 const copy=async(id:string)=>{closeMenu();try{await navigator.clipboard.writeText(textOf!(id));say('Đã sao chép nội dung cuộc trò chuyện');}catch{say('Chưa sao chép được. Bạn thử lại nhé.');}};
 const saveName=()=>{if(!preview||!onRename)return;if(onRename(preview.id,name)){setRenaming(false);say(cleanCoachThreadName(name)?'Đã đổi tên':'Đã dùng lại tên tự động');}};
 const download=()=>{if(!textOf)return;try{const url=URL.createObjectURL(new Blob([textOf()],{type:'text/plain;charset=utf-8'}));const anchor=document.createElement('a');anchor.href=url;anchor.download='lich-su-tro-chuyen-'+fileDay(at)+'.txt';document.body.appendChild(anchor);anchor.click();anchor.remove();window.setTimeout(()=>URL.revokeObjectURL(url),30_000);say('Đã tải bản sao lịch sử');}catch{say('Chưa tải được bản sao. Bạn thử lại nhé.');}};
 const row=(item:CoachHistoryItem)=>{const current=item.id===activeId;return <div key={item.id} role="listitem"><button type="button" className={'coach-history-row'+(current?' is-current':'')} aria-current={current?'true':undefined} aria-haspopup="dialog" aria-describedby={canMenu?'coach-history-press-hint':undefined} data-history-id={item.id}
  onClick={event=>{rowRef.current=event.currentTarget;openPreview(item.id);}}
  onPointerDown={event=>{if(!canMenu||(event.pointerType==='mouse'&&event.button!==0))return;const target=event.currentTarget;press.current={x:event.clientX,y:event.clientY,fired:false,timer:window.setTimeout(()=>{if(press.current){press.current.fired=true;swallowUntil.current=Number.MAX_SAFE_INTEGER;openMenu(target,item.id);}},LONG_PRESS_MS)};}}
  onPointerMove={event=>{if(press.current&&!press.current.fired&&Math.hypot(event.clientX-press.current.x,event.clientY-press.current.y)>8)cancelPress();}}
  onPointerUp={cancelPress} onPointerCancel={cancelPress} onPointerLeave={cancelPress}
  onContextMenu={event=>{if(!canMenu)return;event.preventDefault();if(!menu&&!press.current?.fired)openMenu(event.currentTarget,item.id);}}
  onKeyDown={event=>{if(event.key==='ContextMenu'||(event.shiftKey&&event.key==='F10')){event.preventDefault();openMenu(event.currentTarget,item.id);}}}>
  <Art src={itemArt(item)} size={36}/>
  <span className="coach-history-row-copy"><strong><Marked text={item.title} query={query}/></strong><small><Marked text={item.preview} query={query}/></small></span>
  {current?<span className="coach-history-current">Đang mở</span>:<time dateTime={new Date(item.updatedAt).toISOString()}>{item.pinnedAt&&!searching&&<Pin size={13} aria-hidden="true"/>}{shortWhen(item.updatedAt,at)}</time>}
 </button></div>;};
 const mode=preview?ASSISTANT_MODES.find(item=>item.id===preview.mode):undefined;
 const tool=preview?.toolId?assistantApp(preview.toolId):undefined,toolArt=tool?coachIconArt(tool.icon):null;
 // Chiều cao bảng được đo lúc mở menu (trong lúc bấm), không đọc ref khi vẽ (K3).
 const sheetHeight=menu?.sheet||0,menuBelow=menu?menu.top+menu.height+212<sheetHeight-70:true;
 const covered=!!preview||!!menu;
 return <div className="coach-history-overlay" style={keyboard?{paddingBottom:keyboard}:undefined}>
  <button type="button" className="coach-history-backdrop" onClick={onClose} aria-label="Đóng lịch sử trò chuyện" tabIndex={-1}/>
  <section ref={sheetRef} className={'coach-history-sheet'+(items.length?' has-items':'')} role="dialog" aria-modal="true" aria-labelledby="coach-history-title" onKeyDown={event=>{if(NAV_KEYS.has(event.key))event.currentTarget.dataset.kbd='1';containFocus(event);}} onPointerDownCapture={event=>{delete event.currentTarget.dataset.kbd;}} onClickCapture={event=>{if(Date.now()<swallowUntil.current){swallowUntil.current=0;event.preventDefault();event.stopPropagation();}else swallowUntil.current=0;}}>
   <div className="coach-history-grabber" aria-hidden="true"/>
   <header className="coach-history-header" inert={covered||!!manageConfirm}><h2 id="coach-history-title">{manage?'Quản lý lịch sử':'Lịch sử trò chuyện'}</h2>{!manage&&(textOf||onClearOld||onClearAll)&&<button type="button" className="coach-history-close coach-history-manage-open" aria-label="Quản lý lịch sử: tải bản sao, dọn cuộc cũ, xóa tất cả" onClick={()=>{setManage(true);setQuery('');}}><MoreHorizontal size={21} aria-hidden="true"/></button>}<button type="button" ref={closeRef} className="coach-history-close" aria-label="Đóng lịch sử" onClick={onClose}><X size={21} aria-hidden="true"/></button></header>
   {manage?<section ref={manageRef} className="coach-history-manage" aria-label="Quản lý lịch sử">
    <button type="button" className="coach-history-back" onClick={closeManage} inert={!!manageConfirm}><ChevronLeft size={17} aria-hidden="true"/>Lịch sử</button>
    <div className="coach-history-options" inert={!!manageConfirm}>
     {textOf&&<button type="button" disabled={!items.length} onClick={download}><span className="coach-history-option-icon"><Download size={19} aria-hidden="true"/></span><span><strong>Tải bản sao lịch sử</strong><small>{items.length?'Tệp chữ gồm '+items.length+' cuộc, để giữ riêng.':'Chưa có cuộc trò chuyện nào.'}</small></span><ChevronRight size={16} aria-hidden="true"/></button>}
     {onClearOld&&<button type="button" disabled={!oldCount} onClick={()=>setManageConfirm('old')}><span className="coach-history-option-icon"><Trash2 size={19} aria-hidden="true"/></span><span><strong>Dọn cuộc cũ hơn 30 ngày</strong><small>{oldCount?'Hiện có '+oldCount+' cuộc. Cuộc đã ghim và cuộc đang mở được giữ lại.':'Chưa có cuộc nào cũ hơn 30 ngày.'}</small></span><ChevronRight size={16} aria-hidden="true"/></button>}
     {onClearAll&&<button type="button" className="is-danger" disabled={!items.length} onClick={()=>setManageConfirm('all')}><span className="coach-history-option-icon"><Trash2 size={19} aria-hidden="true"/></span><span><strong>Xóa toàn bộ lịch sử</strong><small>{items.length?'Xóa cả '+items.length+' cuộc trò chuyện đã lưu.':'Chưa có cuộc trò chuyện nào.'}</small></span><ChevronRight size={16} aria-hidden="true"/></button>}
    </div>
    <p className="coach-history-manage-note" inert={!!manageConfirm}><Info size={15} aria-hidden="true"/>Trò chuyện riêng tư không lưu vào lịch sử nên không có trong bản sao.</p>
    {manageConfirm&&<>
     <button type="button" className="coach-history-shade" onClick={()=>{setManageConfirm(null);setUnderstood(false);}} aria-label="Hủy" tabIndex={-1}/>
     <div className="coach-history-manage-confirm" role="group" aria-labelledby="coach-history-manage-title">
      <h3 id="coach-history-manage-title">{manageConfirm==='all'?'Xóa toàn bộ lịch sử?':'Xóa '+oldCount+' cuộc cũ hơn 30 ngày?'}</h3>
      <p>{manageConfirm==='all'?items.length+' cuộc trò chuyện sẽ bị xóa khỏi máy này và không khôi phục được. Việc, lời nhắc đã lưu từ trò chuyện vẫn giữ nguyên.':'Cuộc đã xóa không khôi phục được. Cuộc đã ghim và cuộc đang mở vẫn giữ.'}</p>
      {manageConfirm==='all'&&<label className="coach-history-understood"><input type="checkbox" checked={understood} onChange={event=>setUnderstood(event.target.checked)}/><span>Tôi đã tải bản sao hoặc không cần giữ</span></label>}
      <div className="coach-history-confirm-actions"><button type="button" onClick={()=>{setManageConfirm(null);setUnderstood(false);}}>Hủy</button><button type="button" className="is-danger" disabled={manageConfirm==='all'&&!understood} onClick={()=>{if(manageConfirm==='all'){if(onClearAll?.()){setManageConfirm(null);setUnderstood(false);setManage(false);say('Đã xóa toàn bộ lịch sử');focusLater(()=>closeRef.current);}}else{const removed=onClearOld?.()||0;setManageConfirm(null);if(removed)say('Đã xóa '+removed+' cuộc cũ');}}}><Trash2 size={17} aria-hidden="true"/>{manageConfirm==='all'?'Xóa '+items.length+' cuộc':'Xóa '+oldCount+' cuộc'}</button></div>
     </div>
    </>}
   </section>:<>
   <div className="coach-history-body" inert={covered}>
    <p className={searching?'coach-history-count':'coach-input-label'} role="status" aria-live="polite">{searching?(filtered.length?filtered.length+' kết quả cho “'+query.trim()+'”':'Không có kết quả cho “'+query.trim()+'”'):items.length+' cuộc trò chuyện đã lưu'}</p>
    {canMenu&&<p id="coach-history-press-hint" className="coach-input-label">Chạm giữ để ghim, đổi tên hoặc xóa.</p>}
    <div className="coach-history-list">
     {searching?filtered.length>0&&<div role="list" aria-label="Kết quả tìm kiếm" className="coach-history-rows is-results">{filtered.map(row)}</div>
     :<>{pinned.length>0&&<section className="coach-history-group" aria-labelledby="coach-history-pinned"><div className="coach-history-group-heading"><h3 id="coach-history-pinned">Đã ghim</h3><span>{pinned.length}</span></div><div role="list" aria-label="Cuộc trò chuyện đã ghim" className="coach-history-rows">{pinned.map(row)}</div></section>}
     {groups.map(group=><section key={group.id} className="coach-history-group" aria-labelledby={'coach-history-'+group.id}>
      <div className="coach-history-group-heading"><h3 id={'coach-history-'+group.id}>{group.title}</h3><span>{group.items.length}</span></div>
      <div role="list" aria-label={'Cuộc trò chuyện '+group.title.toLocaleLowerCase('vi-VN')} className="coach-history-rows">{group.items.map(row)}</div>
     </section>)}</>}
     {searching&&filtered.length>0&&<p className="coach-history-hint">Tìm cả trong câu hỏi và câu trả lời đã lưu.</p>}
     {!filtered.length&&<div className="coach-history-empty"><History size={25} aria-hidden="true"/><strong>{searching?'Chưa tìm thấy cuộc trò chuyện':'Chưa có cuộc trò chuyện nào'}</strong><span>{searching?'Thử một từ khác trong nội dung đã trao đổi.':'Gửi tin nhắn đầu tiên để lưu câu chuyện ở đây.'}</span>{searching&&<button type="button" onClick={clearSearch}>Xóa tìm kiếm</button>}</div>}
    </div>
   </div>
   <div className="coach-history-footer" inert={covered}>
    {!!items.length&&<label className="coach-history-search"><Search size={18} aria-hidden="true"/><span className="coach-input-label">Tìm trong các tin nhắn đã lưu</span><input ref={searchRef} type="search" enterKeyHint="search" value={query} onChange={event=>setQuery(event.target.value)} placeholder="Tìm trong tin nhắn…" autoComplete="off"/>{query&&<button type="button" aria-label="Xóa từ khóa tìm kiếm" onClick={clearSearch}><X size={17} aria-hidden="true"/></button>}</label>}
    <button type="button" className={'coach-history-new'+(items.length?'':' is-wide')} onClick={onNew} aria-label="Trò chuyện mới"><Plus size={21} aria-hidden="true"/>{!items.length&&<span>Trò chuyện mới</span>}</button>
   </div>
   </>}
   {menu&&menuItem&&<>
    <button type="button" className="coach-history-shade is-light" onClick={()=>closeMenu()} aria-label="Đóng menu" tabIndex={-1}/>
    <div className="coach-history-lift" style={{top:menu.top}} aria-hidden="true"><Art src={itemArt(menuItem)} size={36}/><span className="coach-history-row-copy"><strong>{menuItem.title}</strong><small>{menuItem.preview}</small></span><time>{shortWhen(menuItem.updatedAt,at)}</time></div>
    <div ref={menuRef} className="coach-history-menu" role="menu" aria-label={'Tùy chọn cho '+menuItem.title} style={menuBelow?{top:menu.top+menu.height+8}:{bottom:sheetHeight-menu.top+8}} onKeyDown={event=>{if(event.key==='ArrowDown'||event.key==='ArrowUp'){event.preventDefault();const list=[...menuRef.current!.querySelectorAll<HTMLElement>('[role="menuitem"]')],index=list.indexOf(document.activeElement as HTMLElement);list[(index+(event.key==='ArrowDown'?1:list.length-1))%list.length]?.focus();}}}>
     {onPin&&<button type="button" role="menuitem" onClick={()=>{const next=!menuItem.pinnedAt;if(onPin(menuItem.id,next)){closeMenu();say(next?'Đã ghim lên đầu':'Đã bỏ ghim');}}}>{menuItem.pinnedAt?<PinOff size={18} aria-hidden="true"/>:<Pin size={18} aria-hidden="true"/>}{menuItem.pinnedAt?'Bỏ ghim':'Ghim lên đầu'}</button>}
     {onRename&&<button type="button" role="menuitem" onClick={()=>openPreview(menuItem.id,'rename')}><Pencil size={18} aria-hidden="true"/>Đổi tên</button>}
     {textOf&&<button type="button" role="menuitem" onClick={()=>copy(menuItem.id)}><Copy size={18} aria-hidden="true"/>Sao chép nội dung</button>}
     <button type="button" role="menuitem" className="is-danger" onClick={()=>openPreview(menuItem.id,'delete')}><Trash2 size={18} aria-hidden="true"/>Xóa cuộc trò chuyện</button>
    </div>
   </>}
   {preview&&<>
    <button type="button" className="coach-history-shade" onClick={closePreview} aria-label="Đóng xem trước" tabIndex={-1}/>
    <section ref={cardRef} className="coach-history-preview-card" role="group" aria-labelledby="coach-history-preview-title">
     {renaming?<form className="coach-history-rename" onSubmit={event=>{event.preventDefault();saveName();}}>
      <div className="coach-history-preview-head"><Art src={itemArt(preview)} size={44}/><span><strong id="coach-history-preview-title">Đổi tên cuộc trò chuyện</strong><small>Tên hiện tại: {preview.title}</small></span><button type="button" className="coach-history-preview-close" aria-label="Thôi đổi tên" onClick={()=>setRenaming(false)}><X size={18} aria-hidden="true"/></button></div>
      <label className="coach-history-name"><span className="coach-input-label">Tên mới</span><input value={name} maxLength={COACH_THREAD_NAME_MAX} enterKeyHint="done" onFocus={event=>event.currentTarget.select()} placeholder={preview.named?'Để trống để dùng tên tự động':preview.title} onChange={event=>setName(event.target.value)} aria-describedby="coach-history-name-note"/><small aria-hidden="true">{name.length}/{COACH_THREAD_NAME_MAX}</small></label>
      <p id="coach-history-name-note" className="coach-history-name-note">Tên mới chỉ đổi trong lịch sử; nội dung trò chuyện giữ nguyên.</p>
      <div className="coach-history-confirm-actions"><button type="button" onClick={()=>setRenaming(false)}>Hủy</button><button type="submit" className="is-primary" disabled={cleanCoachThreadName(name)===preview.title||(!preview.named&&!cleanCoachThreadName(name))}>Lưu tên</button></div>
     </form>:<>
     <div className="coach-history-preview-head"><Art src={itemArt(preview)} size={44}/><span><strong id="coach-history-preview-title">{preview.title}</strong><small>{longWhen(preview.updatedAt,at)}{preview.count?' · '+preview.count+' tin nhắn':''}{preview.pinnedAt?' · Đã ghim':''}</small></span>{onRename&&<button type="button" className="coach-history-preview-close" aria-label="Đổi tên cuộc trò chuyện" onClick={()=>{setName(preview.title);setRenaming(true);}}><Pencil size={17} aria-hidden="true"/></button>}<button type="button" className="coach-history-preview-close" aria-label="Đóng xem trước" onClick={closePreview}><X size={18} aria-hidden="true"/></button></div>
     {(mode||tool)&&<div className="coach-history-tags">{mode&&<span><Art src={coachModeArt(mode.id)!} size={20}/>{mode.title}</span>}{tool&&<span>{toolArt&&<Art src={toolArt} size={20}/>}{tool.title}</span>}</div>}
     {preview.question&&<p className="coach-history-question">{preview.question}</p>}
     {(preview.answerTitle||preview.answer)&&<div className="coach-history-answer">{preview.answerTitle&&<strong>{preview.answerTitle}</strong>}{preview.answer&&<p>{preview.answer}</p>}</div>}
     {confirming?<div className="coach-history-confirm" role="group" aria-label="Xác nhận xóa cuộc trò chuyện"><span>Xóa cuộc trò chuyện này? Cuộc đã xóa không khôi phục được.</span><button type="button" onClick={()=>setConfirming(false)}>Hủy</button><button type="button" onClick={()=>{if(onDelete(preview.id)){setPreviewId(null);setConfirming(false);say('Đã xóa cuộc trò chuyện');focusLater(()=>searchRef.current||closeRef.current);}}}>Xóa</button></div>
     :<div className="coach-history-actions"><button type="button" className="coach-history-continue" onClick={()=>onSelect(preview.id)}><MessageCircle size={17} aria-hidden="true"/>Tiếp tục trò chuyện</button><button type="button" className="coach-history-delete" aria-label={'Xóa cuộc trò chuyện: '+preview.title} onClick={()=>setConfirming(true)}><Trash2 size={17} aria-hidden="true"/>Xóa</button></div>}
     </>}
    </section>
   </>}
   {notice&&<p className="coach-history-notice" role="status">{notice}</p>}
  </section>
 </div>;
}
