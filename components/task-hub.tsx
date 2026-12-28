'use client';
import {useEffect,useMemo,useRef,useState,type FormEvent,type ReactNode} from 'react';
import {AlarmClock,Archive,CalendarClock,Hourglass,ArrowDownUp,ArrowUpRight,CalendarDays,Check,CheckCheck,ChevronDown,ChevronRight,Clock3,Grid2X2,Inbox,Layers3,Play,Plus,RotateCcw,Search,Sparkles,Trash2,X,type LucideIcon} from 'lucide-react';
import {LifeDialog} from './life-dialog';
import {FolderPlus} from 'lucide-react';
import {SaveToCollection} from './collection-save';
import type {CollectionSource} from '../lib/collections';
import {TaskChoiceRail} from './task-page-controls';
import {TaskHubLibrary,hubSmallStep} from './task-hub-library';
import {TaskFocusControls,taskFocusOpen,type TaskFocusRows} from './task-focus-controls';
import type {TaskFocusUi} from './use-task-focus';
import {useLife} from './life-workspace';
import {useTaskHubConnections} from './use-task-hub-connections';
import {createRecordId} from '../lib/record-id.mjs';
import {applyTaskAction,localDay,shiftDay,undoTaskAction,type PersonalTask,type TaskAction,type TaskUndo,type TaskHubMeta} from '../lib/task-board';
import {collectTaskHub,hubCounts,hubFilterCounts,hubDateLabel,selectHubEntries,hubDue,hubDueEntries,hubDueCounts,hubFocusRecord,hubQuickRecord,hubQuickDays,HUB_APP_IDS,HUB_APP_NAMES,HUB_STAGE_NAMES,type HubEntry,type HubFilter,type HubLink,type HubSession} from '../lib/task-hub';
import {liveAppId} from '../lib/retired-apps.mjs';
import type {IncidentTicket} from '../lib/incident-types';
import type {LifeGroup} from '../lib/life-tools';

const CONFLICT_APPS:Record<LifeGroup,string>={packing:'pack',writing:'message',home:'homecare',guides:'explore',shopping:'shopping',finance:'money',diary:'calendar',pantry:'meal',moving:'moving',papers:'documents',clothing:'clothing',pets:'pets'};
const DEFAULT_SESSION:HubSession={filter:'all',app:'all',query:'',sort:'smart'};
const FILTERS:{id:HubFilter;label:string;Icon:LucideIcon}[]=[{id:'all',label:'Còn giữ',Icon:Layers3},{id:'doing',label:'Đang dở',Icon:Clock3},{id:'intention',label:'Dự định',Icon:Sparkles},{id:'waiting',label:'Đang chờ',Icon:Inbox},{id:'done',label:'Đã xong',Icon:CheckCheck},{id:'parked',label:'Tạm cất',Icon:Archive},{id:'trash',label:'Đã xoá',Icon:Trash2}];
type Editor={item:PersonalTask;baseline:string|undefined};
type Props={owner:string;ready:boolean;items:PersonalTask[];tickets:Record<string,IncidentTicket>;onChange:(items:PersonalTask[])=>boolean;notify:(message:string)=>void;onOpen:(link:HubLink)=>void;renderAppIcon:(appId:string,size?:'small'|'regular')=>ReactNode;onBackChange?:(back:(()=>void)|null,sourceFocused?:boolean)=>void;session?:HubSession;onSession?:(value:HubSession)=>void;initialScrollTop?:number;initialItem?:{id:string;nonce:number}|null;initialTemplate?:{id?:string;nonce:number}|null;onLaunchHandled?:()=>void;onTemplateHandled?:()=>void;receiptIds:string[];onUndoImport:()=>void;/** Đồng hồ của app cho nút "Bắt đầu". */focus?:TaskFocusUi};

const retainedRailOffsets=(offsets:HubSession['railOffsets'])=>Object.fromEntries(Object.entries(offsets||{}).filter(([app,left])=>HUB_APP_IDS.includes(app)&&Number.isFinite(left)&&left>=0).map(([app,left])=>[app,Math.min(left,1_000_000)]));

export function TaskHub({owner,ready:rootReady,items,tickets,onChange,notify,onOpen,renderAppIcon,onBackChange,session:initialSession,onSession,initialScrollTop=0,initialItem,initialTemplate,onLaunchHandled,onTemplateHandled,receiptIds,onUndoImport,focus}:Props){
 const life=useLife(),connections=useTaskHubConnections(owner,rootReady&&life.ready),ready=rootReady&&life.ready&&connections.ready;
 const [collectionSave,setCollectionSave]=useState<{source:CollectionSource;entryId:string}|null>(null);
 const savedLimit=initialSession?.visibleLimit;
 const [session,setSession]=useState<HubSession>(()=>{const value=initialSession||DEFAULT_SESSION;return {filter:value.filter,app:value.app,query:value.query,sort:value.sort};}),[limit,setLimit]=useState(()=>typeof savedLimit==='number'&&Number.isSafeInteger(savedLimit)&&savedLimit>=12&&savedLimit<=2000?savedLimit:12),[detailId,setDetailId]=useState<string|null>(null),[editor,setEditor]=useState<Editor|null>(null),[sources,setSources]=useState<'browse'|'filter'|null>(null),[discard,setDiscard]=useState(false),[undo,setUndo]=useState<TaskUndo|null>(null),[error,setError]=useState('');
 const [at,setAt]=useState(()=>Date.now());
 const [purge,setPurge]=useState<PersonalTask|null>(null);
 // Lời báo kèm nút Hoàn tác cho thao tác gần nhất (giữ đúng vị trí state cũ của dải đề xuất).
 const [toastMessage,setToastMessage]=useState('');
 const [focusOpen,setFocusOpen]=useState<string|null>(null);
 useEffect(()=>{const update=()=>setAt(Date.now());const timer=window.setInterval(update,60_000);window.addEventListener('focus',update);document.addEventListener('visibilitychange',update);return()=>{window.clearInterval(timer);window.removeEventListener('focus',update);document.removeEventListener('visibilitychange',update);};},[]);
 const today=localDay(new Date(at));
 const entries=useMemo(()=>ready?collectTaskHub({items,values:life.values,extras:connections.extras,tickets,conflicts:life.conflicts,at}):[],[ready,items,life.values,connections.extras,tickets,life.conflicts,at]);
 const counts=hubCounts(entries),activeCount=counts.doing+counts.intention+counts.waiting,sourceCounts=Object.fromEntries(HUB_APP_IDS.map(app=>[app,entries.filter(e=>e.app===app&&!['done','parked','trash'].includes(e.stage)).length]));
 const selected=selectHubEntries(entries,{...session,today}),contextCounts=hubFilterCounts(entries,session),detail=entries.find(entry=>entry.id===detailId);
 const editorHub:TaskHubMeta=editor?.item.hub||{stage:editor?.item.promoted===false?'intention':'doing',app:detail?.app||'tasks',waitingFor:'',updatedAt:0};
 const filteredSources=selectHubEntries(entries,{...session,app:'all',today});
 const nothingYet=ready&&!entries.length;
 const emptyArt=session.query.trim()?'search':['waiting','done','parked','trash'].includes(session.filter)?session.filter:'plans';
 const visibleSourceCounts=Object.fromEntries(HUB_APP_IDS.map(app=>[app,filteredSources.filter(e=>e.app===app).length]));
 const showToday=session.filter==='all'&&session.app==='all'&&!session.query.trim(),dueEntries=showToday?hubDueEntries(selected,today):[],dueCounts=hubDueCounts(entries,today);
 useEffect(()=>{if(ready&&detailId&&!detail&&!editor)setDetailId(null);},[ready,detailId,detail,editor]);
 const updateSession=(patch:Partial<Omit<HubSession,'visibleLimit'|'railOffsets'>>)=>{if(Object.entries(patch).some(([key,value])=>session[key as keyof HubSession]!==value)){if(['filter','query','sort'].some(key=>key in patch&&patch[key as keyof typeof patch]!==session[key as keyof HubSession]))railOffsets.current={};restored.current=true;setSession(current=>({...current,...patch}));setLimit(12);}};
 useEffect(()=>{onSession?.({...session,visibleLimit:limit,railOffsets:{...railOffsets.current}});},[session,limit,onSession]);
 const root=useRef<HTMLDivElement|null>(null),restored=useRef(false),railOffsets=useRef<Record<string,number>>(retainedRailOffsets(initialSession?.railOffsets)),railTimer=useRef<ReturnType<typeof setTimeout>|null>(null),sessionSnapshot=useRef<HubSession>(session),libraryAnchor=useRef<string|null>(null);
 sessionSnapshot.current={...session,visibleLimit:limit,railOffsets:{...railOffsets.current}};
 const publishSession=()=>{if(railTimer.current)clearTimeout(railTimer.current);railTimer.current=null;onSession?.({...sessionSnapshot.current,railOffsets:{...railOffsets.current}});};
 const rememberRail=(app:string,left:number)=>{if(!Number.isFinite(left))return;const next=Math.max(0,Math.min(left,1_000_000));if(Math.abs((railOffsets.current[app]||0)-next)<1)return;railOffsets.current[app]=next;if(railTimer.current)clearTimeout(railTimer.current);railTimer.current=setTimeout(publishSession,150);};
 useEffect(()=>()=>{if(railTimer.current){clearTimeout(railTimer.current);railTimer.current=null;onSession?.({...sessionSnapshot.current,railOffsets:{...railOffsets.current}});}},[onSession]);
 const focusSource=(app:string)=>{libraryAnchor.current=app==='all'?session.app:app;updateSession({app});};
 useEffect(()=>{
  if(!ready||!libraryAnchor.current)return;
  const app=libraryAnchor.current;libraryAnchor.current=null;
  const node=root.current,pane=node?.closest<HTMLElement>('.mini-app-scroll');if(!node||!pane)return;
  const anchor=node.querySelector<HTMLElement>('[data-source-shelf="'+app+'"]')||node.querySelector<HTMLElement>('.th-results-summary');if(!anchor)return;
  const frame=window.requestAnimationFrame(()=>{pane.scrollTop=Math.max(0,pane.scrollTop+anchor.getBoundingClientRect().top-pane.getBoundingClientRect().top-12);anchor.querySelector<HTMLElement>('h4')?.focus({preventScroll:true});});
  return()=>window.cancelAnimationFrame(frame);
 },[session.app,ready]);
 useEffect(()=>{
  if(!ready||restored.current)return;
  const top=Number.isFinite(initialScrollTop)?Math.max(0,initialScrollTop):0;
  if(!top){restored.current=true;return;}
  const pane=root.current?.closest<HTMLElement>('.mini-app-scroll');if(!pane)return;
  const frame=window.requestAnimationFrame(()=>{if(!restored.current){pane.scrollTop=top;restored.current=true;}});
  return()=>window.cancelAnimationFrame(frame);
 },[ready,initialScrollTop]);
 const notifyError=(message:string)=>{setError(message);notify(message);};
 const commit=(action:TaskAction,message:string,baseline?:string)=>{
  if(!ready){notifyError('Đang đọc bản lưu. Hãy thử lại sau một chút.');return false;}
  try{
   const current=items.find(item=>item.id===(action.type==='save'?action.item.id:action.id));
   if(action.type==='save'&&JSON.stringify(current)!==baseline)throw new Error('Việc này đã thay đổi ở bản lưu. Bản nháp vẫn còn; đóng để xem bản mới trước khi sửa lại.');
   if(action.type!=='save'&&!current)throw new Error('Việc này không còn trong bản lưu.');
   const next=applyTaskAction(items,action);if(!onChange(next.items))throw new Error('Chưa lưu được. Nội dung vẫn ở đây; hãy thử lại.');
   setUndo(next.undo);focus?.onNoticeClose();setToastMessage(message);setError('');if(detailId&&action.type!=='save'&&action.type!=='purge')notify(message);return true;
  }catch(cause){notifyError((cause as Error).message);return false;}
 };
 const openEditor=(item:PersonalTask)=>{setEditor({item:{...item,hub:item.hub?{...item.hub}:undefined},baseline:JSON.stringify(items.find(value=>value.id===item.id))});setError('');};
 const create=(app='tasks')=>{setDetailId(null);setSources(null);setError('');setEditor({item:{id:createRecordId(),text:'',notes:'',dueOn:'',createdAt:new Intl.DateTimeFormat('vi-VN',{hour:'2-digit',minute:'2-digit',timeZone:'Asia/Ho_Chi_Minh'}).format(new Date()),promoted:true,done:false,hub:{stage:'intention',app,waitingFor:'',updatedAt:Date.now()}},baseline:undefined});};
 const editorDirty=!!editor&&JSON.stringify(editor.item)!==editor.baseline&&(editor.baseline!==undefined||!!(editor.item.text.trim()||editor.item.notes?.trim()||editor.item.dueOn||editor.item.hub?.waitingFor));
 const closeEditor=()=>{if(editorDirty)setDiscard(true);else{setEditor(null);setError('');}};
 const closeLayer=()=>{if(purge){setPurge(null);return;}if(discard){setDiscard(false);return;}if(editor){closeEditor();return;}if(sources){setSources(null);return;}setDetailId(null);};
 const layerOpen=!!(detailId||editor||sources||discard||purge),sourceFocused=session.app!=='all',canGoBack=layerOpen||sourceFocused;
 const backRef=useRef<()=>void>(closeLayer);backRef.current=()=>{if(layerOpen)closeLayer();else if(sourceFocused)focusSource('all');};
 useEffect(()=>{onBackChange?.(canGoBack?()=>backRef.current():null,sourceFocused);return()=>onBackChange?.(null);},[canGoBack,sourceFocused,onBackChange]);
 const handled=useRef<number|null>(null),handledTemplate=useRef<number|null>(null);
 useEffect(()=>{if(!ready||!initialItem||handled.current===initialItem.nonce)return;handled.current=initialItem.nonce;const entry=entries.find(e=>e.records?.some(r=>r.id===initialItem.id));if(entry){setDetailId(entry.id);updateSession({filter:entry.stage==='done'?'done':entry.stage==='parked'?'parked':entry.stage==='trash'?'trash':'all',query:'',app:'all'});}else notify('Việc này không còn trong danh sách.');onLaunchHandled?.();},[ready,initialItem?.nonce,entries]);
 useEffect(()=>{if(!ready||!initialTemplate||handledTemplate.current===initialTemplate.nonce)return;handledTemplate.current=initialTemplate.nonce;create();onTemplateHandled?.();},[ready,initialTemplate?.nonce]);
 const openEntry=(entry:HubEntry)=>{setError('');publishSession();if(entry.records)setDetailId(entry.id);else onOpen(entry.link);};
 const completeEntry=(entry:HubEntry)=>{const record=hubQuickRecord(entry);if(record)commit({type:'complete',id:record.id},'Đã ghi nhận hoàn thành.');};
 const focusRows:TaskFocusRows|undefined=focus&&{active:focus.active,open:focusOpen,onToggle:id=>setFocusOpen(open=>open===id?null:id),onStart:(entry,minutes)=>{const record=hubFocusRecord(entry);setFocusOpen(null);if(record)focus.start(record,entry.app,minutes);}};
 const focusNotice=focus?.notice;
 useEffect(()=>{if(focusNotice)setUndo(null);},[focusNotice]);
 const jumpToToday=()=>{updateSession({filter:'all',app:'all',query:''});window.requestAnimationFrame(()=>{const node=root.current,pane=node?.closest<HTMLElement>('.mini-app-scroll'),anchor=node?.querySelector<HTMLElement>('#th-today');if(!pane||!anchor)return;pane.scrollTop=Math.max(0,pane.scrollTop+anchor.getBoundingClientRect().top-pane.getBoundingClientRect().top-124);anchor.querySelector<HTMLElement>('h4')?.focus({preventScroll:true});});};
 useEffect(()=>{if(!undo||layerOpen)return;const timer=setTimeout(()=>setUndo(null),8000);return()=>clearTimeout(timer);},[undo,layerOpen]);
 const saveEditor=(event?:FormEvent)=>{event?.preventDefault();if(!editor)return;const hub=editorHub;const value:PersonalTask={...editor.item,promoted:true,hub:{...hub,waitingFor:hub.stage==='waiting'?hub.waitingFor:'',updatedAt:Date.now()}};if(commit({type:'save',item:value},editor.baseline?'Đã lưu thay đổi.':'Đã giữ dự định mới.',editor.baseline)){setEditor(null);setDiscard(false);if(!editor.baseline)updateSession({filter:'all',app:'all',query:''});}else setDiscard(false);};
 const undoChange=()=>{if(!undo)return;try{if(!onChange(undoTaskAction(items,undo)))throw new Error('Chưa lưu được thao tác hoàn tác. Hãy thử lại.');setUndo(null);setError('');notify('Đã hoàn tác.');}catch(cause){notifyError((cause as Error).message);}};
 const conflicts=Object.keys(life.conflicts) as LifeGroup[];
 const unavailable=new Set([...conflicts.map(group=>CONFLICT_APPS[group]),...(connections.errors.includes('Checklist')?['checklist']:[]),...(connections.errors.includes('Giặt đồ')?['laundry']:[])]);
 const sourceViewCounts=sources==='filter'?visibleSourceCounts:sourceCounts;
 const activeSources=HUB_APP_IDS.filter(app=>sourceViewCounts[app]>0||unavailable.has(app));
 const otherSources=HUB_APP_IDS.filter(app=>!activeSources.includes(app));
 const chooseSource=(app:string)=>{updateSession(sources==='filter'?{app}:{app,filter:'all',query:''});setSources(null);};
 const sourceRow=(app:string)=><div className="th-source-tile" key={app} data-current={session.app===app||undefined}>
  <button className="home-app-icon th-source-pick" aria-label={'Xem việc từ '+HUB_APP_NAMES[app]} aria-pressed={session.app===app} onClick={()=>chooseSource(app)}>
   <span className="th-home-glyph" aria-hidden="true">{renderAppIcon(app,'regular')}{session.app===app&&<i className="th-source-selected"><Check size={11}/></i>}</span>
   <strong className="th-source-caption"><span>{HUB_APP_NAMES[app]}</span><small>{!ready?'Đang tải…':unavailable.has(app)?'Cần đối chiếu':sourceViewCounts[app]?sourceViewCounts[app]+' mục':'Chưa có việc'}</small></strong>
  </button>
  {sources==='browse'&&<button className="th-source-create" disabled={!ready} aria-label={'Thêm dự định cho '+HUB_APP_NAMES[app]} onClick={()=>create(app)}><Plus size={13}/>Thêm</button>}
 </div>;

 return <div ref={root} className="mini-app-content life-app task-hub" aria-busy={!ready}>
  <header className="th-hero">
   <span className="th-eyebrow">Góc việc cần làm</span>
   <div className="th-cover-main"><h2 aria-label="Xử lý việc và kế hoạch của bạn.">Xử lý việc và<br/><span>kế hoạch của bạn.</span></h2><p>Việc tự ghi và việc từ các mini app, gom về một chỗ.</p><div className="th-cover-art" aria-hidden="true"><img src="/task-art/work-desk-v2.webp" alt="" width={768} height={768} decoding="async" draggable={false}/></div></div>
   {!nothingYet&&<div className="th-stats" aria-label="Tổng quan việc đang giữ">{([{id:'overdue',label:'Quá hạn',Icon:AlarmClock,count:dueCounts.overdue},{id:'today',label:'Hôm nay',Icon:CalendarDays,count:dueCounts.today},{id:'waiting',label:'Đang chờ',Icon:Inbox,count:counts.waiting}] as const).map(({id,label,Icon,count})=><button key={id} data-stat={id} data-alert={id==='overdue'&&count>0||undefined} disabled={!ready||id!=='waiting'&&count===0} onClick={()=>id==='waiting'?updateSession({filter:'waiting',app:'all',query:''}):jumpToToday()} aria-label={label+': '+count}><span className="th-stat-value"><Icon size={15}/><strong>{ready?String(count).padStart(2,'0'):'—'}</strong></span><span className="th-stat-label">{label}</span></button>)}</div>}
  </header>

  {receiptIds.length>0&&<div className="th-notice" role="status"><span>Vừa thêm {receiptIds.length} việc từ mini app.</span><button onClick={onUndoImport}>Hoàn tác</button></div>}
  {conflicts.length>0&&<aside className="th-source-warning"><strong>Một số nguồn cần bạn đối chiếu</strong><p>Chọn bản muốn giữ trong mini app để hiện các việc ở đây.</p><div>{conflicts.map(group=><button key={group} onClick={()=>onOpen({app:CONFLICT_APPS[group]})}>{HUB_APP_NAMES[CONFLICT_APPS[group]]}<ArrowUpRight size={13}/></button>)}</div></aside>}
  {connections.errors.length>0&&<aside className="th-source-warning" role="status"><strong>Chưa đọc được {connections.errors.join(', ')}</strong><p>Bản lưu được giữ nguyên. Mở mini app để kiểm tra nguồn.</p><div>{connections.errors.map(label=><button key={label} onClick={()=>onOpen({app:label==='Checklist'?'checklist':'laundry'})}>{label}<ArrowUpRight size={13}/></button>)}</div></aside>}
  <section className="th-board" aria-label="Danh sách việc">
   <div className="th-section-heading"><div><span className="th-kicker">VIỆC ĐÃ LƯU</span><h3>Bàn việc<span className="th-total" aria-label={(ready?contextCounts.all:0)+' mục còn giữ'}>{ready?contextCounts.all:'—'}</span></h3></div>{!nothingYet&&<button className="th-primary th-add" disabled={!ready} onClick={()=>create(session.app==='all'?'tasks':session.app)}><Plus size={17}/>Thêm dự định</button>}</div>
   {!nothingYet&&<><div className="th-controls"><div className="th-search" role="search"><Search size={18} aria-hidden="true"/><input type="search" aria-label="Tìm việc" placeholder="Tìm việc, dự định…" value={session.query} onChange={e=>updateSession({query:e.target.value})}/>{session.query&&<button aria-label="Xoá tìm kiếm" onClick={()=>updateSession({query:''})}><X size={16}/></button>}</div>
    <div className="th-filters"><TaskChoiceRail label="Lọc trạng thái" activeKey={session.filter}>{FILTERS.map(({id,label,Icon})=><button key={id} aria-pressed={session.filter===id} onClick={()=>updateSession({filter:id})}><Icon size={14}/>{label}<span>{ready?contextCounts[id]:'—'}</span></button>)}</TaskChoiceRail></div>
    <div className="th-selects"><button className="th-source-filter" aria-label="Nguồn công việc" aria-haspopup="dialog" onClick={()=>setSources('filter')}><Grid2X2 size={15}/><span>{session.app==='all'?'Mọi nguồn':HUB_APP_NAMES[session.app]}</span><ChevronDown size={14}/></button><div className="th-sort"><ArrowDownUp size={15} aria-hidden="true"/><select aria-label="Sắp xếp công việc" value={session.sort} onChange={e=>updateSession({sort:e.target.value as HubSession['sort']})}><option value="smart">Ưu tiên</option><option value="date">Theo ngày</option><option value="source">Theo nguồn</option></select><ChevronDown size={14} aria-hidden="true"/></div></div>
   </div>
   </>}{!nothingYet&&<div className="th-results-summary" aria-live="polite"><span>{!ready?'Đang đọc việc đã lưu…':selected.length+' mục'+(session.app!=='all'?' · '+HUB_APP_NAMES[session.app]:'')}</span>{session.sort==='smart'&&<small>Mốc gần trước · việc đang làm trước</small>}</div>}
   {error&&!editor&&<p className="th-error" role="alert">{error}</p>}
   {ready&&dueEntries.length>0&&<section className="th-today" id="th-today" aria-labelledby="th-today-title">
    <div className="th-today-heading"><h4 id="th-today-title" tabIndex={-1}><CalendarDays size={16} aria-hidden="true"/>Hôm nay</h4><small>{[dueCounts.overdue&&dueCounts.overdue+' quá hạn',dueCounts.today&&dueCounts.today+' đến hạn'].filter(Boolean).join(' · ')}</small></div>
    <ul>{dueEntries.slice(0,3).map(entry=>{const due=hubDue(entry,today)!,quick=hubQuickRecord(entry),step=hubSmallStep(entry);return <li key={entry.id} data-due={due.tone} data-focus-open={taskFocusOpen(entry,focusRows)}>
     {quick?<button type="button" className="th-today-check" disabled={!ready} aria-label={'Đánh dấu xong: '+entry.title} onClick={()=>completeEntry(entry)}><Check size={14} aria-hidden="true"/></button>:<span className="th-today-glyph" aria-hidden="true">{renderAppIcon(entry.app,'small')}</span>}
     <button type="button" className="th-today-open" aria-label={'Xem việc hôm nay: '+entry.title} onClick={()=>openEntry(entry)}><span><strong>{entry.title}</strong><small><span className="th-today-due" data-due={due.tone}>{due.label}</span> · {HUB_APP_NAMES[entry.app]}{step&&' · Bước nhỏ: '+step}</small></span><ChevronRight size={16} aria-hidden="true"/></button>
     <TaskFocusControls entry={entry} focus={focusRows}/>
    </li>;})}</ul>
    {dueEntries.length>3&&<button type="button" className="th-today-more" onClick={()=>updateSession({sort:'date'})}>Còn {dueEntries.length-3} việc có hạn đến hôm nay · Xếp theo ngày<ChevronRight size={14} aria-hidden="true"/></button>}
   </section>}
   {ready&&<TaskHubLibrary entries={selected} values={life.values} extras={connections.extras} today={today} focused={session.app!=='all'} limit={limit} contextKey={[session.filter,session.query.trim(),session.sort,session.app].join(':')} railOffsets={railOffsets.current} onRailScroll={rememberRail} onOpen={openEntry} onComplete={ready?completeEntry:undefined} inToday={dueEntries.slice(0,3).filter(entry=>entry.records).map(entry=>entry.id)} onSource={focusSource} renderAppIcon={renderAppIcon} focus={focusRows}/>}
   {ready&&session.app!=='all'&&selected.length>limit&&<button className="th-load-more" onClick={()=>setLimit(limit+12)}>Xem thêm {Math.min(12,selected.length-limit)} mục<Plus size={16}/></button>}
   {ready&&!selected.length&&<div className="th-empty"><div className="th-empty-art" aria-hidden="true"><img src={'/task-art/empty-'+emptyArt+'-v4.webp'} alt="" width={640} height={640} loading="lazy" decoding="async" draggable={false}/></div><h4>{session.query||session.app!=='all'?'Chưa có việc phù hợp':session.filter==='done'?'Để dành một khoảng cho điều đã xong':session.filter==='all'?'Một chỗ trống, cho dự định mới':'Chưa có mục '+FILTERS.find(f=>f.id===session.filter)?.label.toLowerCase()}</h4><p>{session.query||session.app!=='all'?'Thử từ khoá khác hoặc xem lại mọi nguồn.':'Các việc bạn lưu ở mini app sẽ tự tập hợp ở đây. Bạn cũng có thể bắt đầu bằng một dự định của riêng mình.'}</p>{session.query||session.app!=='all'?<button className="th-secondary" onClick={()=>updateSession({query:'',app:'all'})}>Xem mọi nguồn</button>:<button className="th-primary" onClick={()=>create()}><Plus size={17}/>Giữ một dự định</button>}</div>}
  </section>
  <p className="th-footnote"><Layers3 size={14}/>Việc từ mini app được cập nhật theo bản lưu. Hoàn tất tại nguồn, danh sách ở đây sẽ đổi theo.</p>

  {sources&&<LifeDialog title={sources==='filter'?'Chọn nguồn công việc':'Mọi nguồn của bạn'} onClose={()=>setSources(null)} initialFocus="panel" className="th-dialog th-sources" scrollBody>{sources==='browse'&&<p className="th-dialog-intro">Tiếp tục việc đã lưu, hoặc dùng dấu + để giữ dự định mới cho từng mini app.</p>}
   <button className="th-all-sources" aria-label="Xem mọi nguồn" aria-pressed={session.app==='all'} onClick={()=>chooseSource('all')}><span className="th-source-icon"><Layers3 size={19}/></span><span><strong>Mọi nguồn</strong><small>{!ready?'Đang đọc bản lưu…':(sources==='filter'?filteredSources.length:activeCount)+(sources==='filter'?' mục phù hợp':' việc đang giữ')}</small></span>{session.app==='all'?<Check size={17}/>:<ChevronRight size={17}/>}</button>
   {activeSources.length>0&&<section className="th-source-group"><h4>{sources==='filter'?'Có mục phù hợp':'Có việc đang giữ'}<span>{activeSources.length} nguồn</span></h4><div className="th-source-grid">{activeSources.map(sourceRow)}</div></section>}
   {otherSources.length>0&&<details className="th-other-sources" open={!activeSources.length||otherSources.includes(session.app)}><summary>Nguồn khác<span>{otherSources.length}</span><ChevronDown size={15}/></summary><div className="th-source-grid">{otherSources.map(sourceRow)}</div></details>}
   {sources==='browse'&&<div className="th-source-note"><strong>Chỉ gom điều bạn đã lưu</strong><p>Biểu mẫu chưa lưu, phiên tập trung và nội dung tạm thời cần được giữ thành dự định nếu bạn muốn theo dõi ở đây.</p></div>}</LifeDialog>}

  {detail&&detail.records&&!editor&&!purge&&<LifeDialog title={detail.total&&detail.total>1?'Kế hoạch đang giữ':'Việc đang giữ'} onClose={()=>setDetailId(null)} className="th-dialog" scrollBody>
   <div className="th-detail-heading"><span className="th-source"><span className="th-entry-glyph" aria-hidden="true">{renderAppIcon(detail.app,'small')}</span>{HUB_APP_NAMES[detail.app]}</span><h4>{detail.title}</h4><p>{detail.total&&detail.total>1?`${detail.done}/${detail.total} bước đã xong`:HUB_STAGE_NAMES[detail.stage]}</p></div>
   <div className="th-step-list">{detail.records.map(record=><section key={record.id}><div className="th-step-main"><button className="th-check" disabled={!ready||!!record.deletedAt||!!record.archivedAt} aria-label={(record.done?'Mở lại ':'Hoàn thành ')+record.text} aria-pressed={record.done} onClick={()=>commit({type:record.done?'reopen':'complete',id:record.id},record.done?'Đã mở lại việc.':'Đã ghi nhận hoàn thành.')} data-done={record.done||undefined}>{record.done?<Check size={16}/>:null}</button><div><strong>{record.text}</strong>{record.notes&&<p>{record.notes}</p>}<small>{hubDateLabel(record.dueOn||'',today)}{record.hub?.waitingFor?' · Chờ: '+record.hub.waitingFor:''}</small></div><button className="th-edit-link" aria-label={'Sửa '+record.text} onClick={()=>openEditor(record)}>Sửa</button></div><div className="th-quick-row">{!record.done&&!record.deletedAt&&!record.archivedAt&&!!record.dueOn&&record.dueOn<=today&&<button className="th-quick-action" disabled={!ready} onClick={()=>commit({type:'schedule',id:record.id,dueOn:shiftDay(today,1)},'Đã dời sang ngày mai.')}><CalendarClock size={14}/>Dời sang mai</button>}{!record.done&&!record.deletedAt&&!record.archivedAt&&record.promoted&&record.hub?.stage!=='waiting'&&<button className="th-quick-action" disabled={!ready} onClick={()=>openEditor({...record,hub:{...(record.hub||{app:detail.app,waitingFor:'',updatedAt:0}),stage:'waiting'}})}><Hourglass size={14}/>Đang chờ…</button>}{!record.done&&!record.deletedAt&&!record.archivedAt&&(!record.promoted||record.hub?.stage==='intention'||record.hub?.stage==='waiting')&&<button className="th-start" disabled={!ready} onClick={()=>commit({type:'start',id:record.id,app:detail.app},record.hub?.stage==='waiting'?'Đã chọn tiếp tục làm.':'Đã chọn bắt đầu làm.')}><Play size={14}/>{record.hub?.stage==='waiting'?'Tiếp tục làm':'Bắt đầu làm'}</button>}</div><div className="th-record-actions">{!record.deletedAt&&<button onClick={()=>{setCollectionSave({source:{kind:'task',refId:record.id,title:record.text},entryId:detail.id});setDetailId(null);}}><FolderPlus size={14}/>Bộ sưu tập</button>}{record.deletedAt?<><button onClick={()=>commit({type:'restore',id:record.id},'Đã khôi phục việc.')}><RotateCcw size={14}/>Khôi phục</button><button onClick={()=>setPurge(record)}><Trash2 size={14}/>Xoá vĩnh viễn</button></>:<>{record.archivedAt?<button onClick={()=>commit({type:'unpark',id:record.id},'Đã đưa việc về bàn.')}><Archive size={14}/>Đưa về bàn</button>:!record.done&&<button onClick={()=>commit({type:'park',id:record.id},'Đã tạm cất việc.')}><Archive size={14}/>Tạm cất</button>}<button onClick={()=>commit({type:'trash',id:record.id},'Đã chuyển vào Đã xoá.')}><Trash2 size={14}/>Xoá</button></>}</div></section>)}</div>
   {detail.app!=='tasks'&&<button className="th-secondary th-wide" onClick={()=>onOpen(detail.link)}>Mở {HUB_APP_NAMES[detail.app]}<ArrowUpRight size={16}/></button>}
  </LifeDialog>}

  {collectionSave&&<SaveToCollection source={collectionSave.source} onSaved={folder=>notify('Đã lưu vào '+folder.name+'.')} onClose={()=>{const id=collectionSave.entryId;setCollectionSave(null);setDetailId(id);}}/>}

  {editor&&!discard&&<LifeDialog title={editor.baseline?'Sửa việc đang giữ':'Giữ một dự định'} onClose={closeEditor} initialFocus="field" className="th-dialog th-editor" scrollBody footer={<div className="th-editor-footer"><button className="th-secondary" onClick={closeEditor}>Để sau</button><button form="task-hub-editor" type="submit" className="th-primary" disabled={!ready||!editor.item.text.trim()}><Check size={17}/>Lưu lại</button></div>}>
   <form id="task-hub-editor" onSubmit={saveEditor}>
    <label>Điều bạn muốn làm<textarea autoComplete="off" rows={3} maxLength={500} required value={editor.item.text} placeholder="Ví dụ: chuẩn bị giấy tờ cho lần đi khám" onChange={e=>setEditor({...editor,item:{...editor.item,text:e.target.value}})}/></label>
    <label>Bước tiếp theo hoặc ghi chú<textarea rows={3} maxLength={1000} value={editor.item.notes||''} placeholder="Ghi một bước nhỏ để lần sau dễ tiếp tục…" onChange={e=>setEditor({...editor,item:{...editor.item,notes:e.target.value}})}/></label>
    <div className="th-form-row"><label>Trạng thái<select value={editorHub.stage} onChange={e=>setEditor({...editor,item:{...editor.item,hub:{...editorHub,stage:e.target.value as 'doing'|'intention'|'waiting'}}})}><option value="intention">Dự định</option><option value="doing">Đang dở</option><option value="waiting">Đang chờ</option></select></label><label>Ngày dự kiến<input type="date" value={editor.item.dueOn||''} onChange={e=>setEditor({...editor,item:{...editor.item,dueOn:e.target.value}})}/></label></div>
    <div className="th-date-chips" role="group" aria-label="Chọn nhanh ngày dự kiến">{[...hubQuickDays(today),{id:'none',label:'Không có ngày',day:''}].map(choice=><button type="button" key={choice.id} aria-pressed={(editor.item.dueOn||'')===choice.day} onClick={()=>setEditor({...editor,item:{...editor.item,dueOn:choice.day}})}>{choice.label}</button>)}</div>
    {editor.item.hub?.stage==='waiting'&&<label>Đang chờ điều gì?<input maxLength={160} value={editor.item.hub.waitingFor} placeholder="Một phản hồi, thời điểm hoặc người hỗ trợ…" onChange={e=>setEditor({...editor,item:{...editor.item,hub:{...editor.item.hub!,waitingFor:e.target.value}}})}/></label>}
    <label>Thuộc nguồn<select value={liveAppId(editorHub.app)} onChange={e=>setEditor({...editor,item:{...editor.item,hub:{...editorHub,app:e.target.value}}})}>{HUB_APP_IDS.map(app=><option key={app} value={app}>{HUB_APP_NAMES[app]}</option>)}</select></label>
    <p className="th-form-hint">Ngày dự kiến dùng để sắp xếp. Nếu cần nhắc đúng giờ, bạn có thể đặt thêm trong Lịch.</p>
    {(editor.item.done||editor.item.archivedAt||editor.item.deletedAt)&&<p className="th-form-hint">Mục này đang {editor.item.deletedAt?'ở Đã xoá':editor.item.archivedAt?'tạm cất':'hoàn thành'}. Sửa nội dung vẫn giữ trạng thái đó; trở về chi tiết để mở lại.</p>}
    {error&&<p className="th-error" role="alert">{error}</p>}
   </form>
  </LifeDialog>}
  {undo&&!layerOpen&&<div className="th-undo-toast" role="status"><span>{toastMessage||'Đã cập nhật bản lưu.'}</span><button onClick={undoChange}><RotateCcw size={14}/>Hoàn tác</button><button aria-label="Ẩn thông báo" onClick={()=>setUndo(null)}><X size={15}/></button></div>}
  {focusNotice&&!undo&&!layerOpen&&<div className="th-undo-toast" role="status"><span>{focusNotice.message}</span><button onClick={focusNotice.undo}><RotateCcw size={14}/>Hoàn tác</button><button aria-label="Ẩn thông báo" onClick={focus!.onNoticeClose}><X size={15}/></button></div>}
  {purge&&<LifeDialog title="Xoá vĩnh viễn việc này?" onClose={()=>setPurge(null)} className="th-dialog th-discard"><p>“{purge.text}” sẽ được xoá khỏi bản lưu. Thao tác này không có hoàn tác.</p><div className="th-discard-actions"><button className="th-secondary" onClick={()=>setPurge(null)}>Giữ lại</button><button className="th-primary" disabled={!ready} onClick={()=>{if(commit({type:'purge',id:purge.id},'Đã xoá vĩnh viễn việc.'))setPurge(null);}}>Xác nhận xoá</button></div></LifeDialog>}
  {discard&&<LifeDialog title="Giữ thay đổi đang sửa?" onClose={()=>setDiscard(false)} className="th-dialog th-discard"><p>Bản nháp chưa được lưu. Bạn có thể lưu lại hoặc bỏ phần vừa chỉnh.</p><div className="th-discard-actions"><button className="th-secondary" onClick={()=>setDiscard(false)}>Sửa tiếp</button><button className="th-secondary" onClick={()=>{setDiscard(false);setEditor(null);setError('');}}>Bỏ thay đổi</button><button className="th-primary" disabled={!editor?.item.text.trim()||!ready} onClick={()=>saveEditor()}>Lưu lại</button></div></LifeDialog>}
 </div>;
}
