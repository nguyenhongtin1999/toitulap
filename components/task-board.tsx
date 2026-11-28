'use client';
import {homeAppSourceLabel} from '../lib/app-names.mjs';
import {createRecordId} from '../lib/record-id.mjs';
import {useEffect,useId,useRef,useState,type KeyboardEvent} from 'react';
import {Archive,BookOpen,CalendarDays,Check,CheckCircle2,ChevronDown,Eye,Leaf,MessageCircle,MoreHorizontal,PackageCheck,Plus,RotateCcw,Search,Trash2,UtensilsCrossed,WalletCards,X} from 'lucide-react';
import {useAccount} from './account-provider';
import {LifeDialog} from './life-dialog';
import {PaperNoteDialog,PaperNotePreview} from './paper-note';
import {emptyPaperNote,paperNoteCapture,paperNoteSummary,paperNoteText,validPaperNote} from '../lib/paper-note.mjs';
import type {PaperNote} from '../lib/paper-note-types';
import {applyTaskAction,filterTasks,localDay,shiftDay,undoTaskAction,type PersonalTask,type TaskAction,type TaskFilter,type TaskUndo} from '../lib/task-board';
import {taskBoardSource,taskDateLabel} from '../lib/task-comfort.mjs';
import {TaskTemplateLibrary} from './task-template-library';
import {TaskPlanCard} from './task-plan-card';
import {TaskChoiceRail,TaskSearchField} from './task-page-controls';
import {taskPlanBoardView,taskPlanMeta,taskPlanNote} from '../lib/task-plan-view';
import {saveTaskTemplateImport,undoTaskTemplateImport,type TaskTemplateReceipt} from '../lib/task-template-import';
import {NotesCard,NotesCover,NotesEmpty,NotesResultsHeading,NotesShelfHeading} from './notes-genz';
const FILTERS:[TaskFilter,string][]=[['active','Đã chọn làm'],['today','Hôm nay'],['notes','Ghi chú'],['later','Để sau']];
const EXTRA:[TaskFilter,string][]=[['archive','Tạm cất'],['done','Đã xong'],['trash','Đã xoá']];
type Tool='meal'|'message'|'money'|'pack';
const TOOLS:{id:Tool;label:string;note:string;Icon:typeof Leaf;view?:string}[]=[
 {id:'message',label:'Soạn lời',note:'Sửa từ mẫu có sẵn',Icon:MessageCircle},
 {id:'money',label:'Chia tiền',note:'Tính và đối chiếu',Icon:WalletCards,view:'bill'},
 {id:'meal',label:'Bữa ăn',note:'Xem món & nguyên liệu',Icon:UtensilsCrossed,view:'recipes'},
 {id:'pack',label:'Soạn đồ',note:'Danh sách theo chuyến',Icon:PackageCheck},
];
export function TaskBoard({items,onChange,notify,receiptIds,onUndoImport,notes=false,initialNew,initialItem,initialCapture,initialTemplate,onTemplateHandled,onOpenChecklist,onLaunchHandled,onTool,onExplore,onBackChange}:{initialNew?:number|null;notes?:boolean;items:PersonalTask[];onChange:(items:PersonalTask[])=>void|boolean;notify:(message:string)=>void;receiptIds:string[];onUndoImport:()=>void;initialItem?:{id:string;nonce:number}|null;initialCapture?:{title:string;body:string;nonce:number;source?:string}|null;initialTemplate?:{id?:string;nonce:number}|null;onTemplateHandled?:()=>void;onOpenChecklist?:(id:string)=>void;onLaunchHandled?:()=>void;onTool?:(tool:Tool,view?:string,taskId?:string)=>void;onExplore?:()=>void;onBackChange?:(back:(()=>void)|null)=>void}){
 const a=useAccount(),today=localDay();
 const tabId=useId(),[surface,setSurface]=useState<'mine'|'templates'>(notes||items.length?'mine':'templates');
 const board=useRef<HTMLElement>(null),personal=useRef<HTMLDivElement>(null),paperDrafts=useRef<Record<string,PaperNote>>({}),newPaperDraft=useRef<PersonalTask|null>(null),editorBaseline=useRef<{id:string;json:string}|null>(null);
 const [filter,setFilter]=useState<TaskFilter>(notes?'notes':'active'),[query,setQuery]=useState(''),[editor,setEditor]=useState<PersonalTask|null>(null),[undo,setUndo]=useState<TaskUndo|null>(null),[undoMessage,setUndoMessage]=useState(''),[purge,setPurge]=useState(false),[paperDetails,setPaperDetails]=useState(false);
 const [extra,setExtra]=useState(false),[limit,setLimit]=useState(notes?8:5),[focusId,setFocusId]=useState<string|null>(null),[focusPlanId,setFocusPlanId]=useState<string|null>(null),[detailId,setDetailId]=useState<string|null>(null),[schedule,setSchedule]=useState<{id:string;day:string}|null>(null);
 const [expandedPlans,setExpandedPlans]=useState<Record<string,boolean>>({}),[templateReceipt,setTemplateReceipt]=useState<TaskTemplateReceipt|null>(null);
 const showPersonalControls=notes||items.length>0;
 useEffect(()=>{if(!notes&&!items.length){setFilter('active');setQuery('');setFocusId(null);setFocusPlanId(null);setExtra(false);}},[notes,items.length]);
 useEffect(()=>{if(receiptIds.length){setSurface('mine');setFilter('active');setQuery('');setUndo(null);setFocusId(null);setFocusPlanId(null);}},[receiptIds]);
 const view=taskPlanBoardView({items,filter,today,notes,query,focusId,focusPlanId,limit});
 const detail=items.find(item=>item.id===detailId&&!item.deletedAt),scheduled=items.find(item=>item.id===schedule?.id&&item.promoted&&!item.deletedAt&&!item.done&&!item.archivedAt);
 useEffect(()=>{if(detailId&&!detail)setDetailId(null);if(schedule&&!scheduled)setSchedule(null);},[detailId,detail,schedule,scheduled]);
 const count=(value:TaskFilter)=>filterTasks(taskBoardSource(items,value,notes),value,today).length;
 const selectTab=(target:'mine'|'templates')=>setSurface(target);
 useEffect(()=>{if(initialTemplate&&!notes)setSurface('templates');},[initialTemplate?.nonce,notes]);
 const moveTab=(event:KeyboardEvent<HTMLDivElement>)=>{
  if(!['ArrowLeft','ArrowRight','Home','End'].includes(event.key))return;event.preventDefault();
  const target=event.key==='Home'?'mine':event.key==='End'?'templates':surface==='mine'?'templates':'mine';
  setSurface(target);event.currentTarget.querySelector<HTMLButtonElement>('[data-surface="'+target+'"]')?.focus();
 };
 const chooseFilter=(value:TaskFilter)=>{setFilter(value);setLimit(notes?8:5);setFocusId(null);setFocusPlanId(null);};
 const showPlan=(planId:string,records=items)=>{
  if(!taskPlanBoardView({items:records,filter:'active',today,focusPlanId:planId}).sections.length){notify('Kế hoạch này không còn trong danh sách việc.');return;}
  setSurface('mine');setFilter('active');setQuery('');setFocusId(null);setFocusPlanId(planId);setLimit(5);setExpandedPlans(current=>({...current,[planId]:true}));
  requestAnimationFrame(()=>{const card=document.getElementById('task-saved-'+encodeURIComponent(planId));card?.scrollIntoView({block:'start',behavior:document.documentElement.dataset.reduceMotion==='true'||window.matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'});card?.focus({preventScroll:true});});
 };
 const groupFor=(item:PersonalTask)=>item.dueOn?(item.dueOn<=today?'Mốc bạn đã đặt':'Ngày phía trước'):'Bạn chưa chọn ngày';
 const commit=(action:TaskAction,message:string)=>{
  try{
   if(action.type!=='save'&&!items.some(item=>item.id===action.id))throw new Error('Mục này không còn trong bản lưu hiện tại.');
   if(action.type==='save'&&editorBaseline.current?.id===action.item.id&&JSON.stringify(items.find(item=>item.id===action.item.id))!==editorBaseline.current.json)throw new Error('Nội dung đã thay đổi ở bản lưu. Giữ bản nháp và xem lại trước khi lưu.');
   if(!notes&&action.type==='save'&&!items.some(item=>item.id===action.item.id))throw new Error('Chọn một mẫu để thêm kế hoạch.');
   const next=applyTaskAction(items,action);if(onChange(next.items)===false)throw new Error('Chưa lưu được. Nội dung vẫn ở đây; hãy thử lại.');
   setUndo(next.undo);setUndoMessage(message);
   if(action.type==='save')editorBaseline.current={id:action.item.id,json:JSON.stringify(next.items.find(item=>item.id===action.item.id))};
   notify(message);return true;
  }catch(cause){notify((cause as Error).message);return false;}
 };
 const openEditor=(item:PersonalTask)=>{
  const saved=items.find(current=>current.id===item.id);editorBaseline.current=saved?{id:saved.id,json:JSON.stringify(saved)}:null;
  if(!notes&&!saved)return;
  const meta=taskPlanMeta(item);
  setPurge(false);setPaperDetails(false);setEditor({...item,...(meta?{plan:{...meta},notes:taskPlanNote(item)}:{}),...(paperDrafts.current[item.id]?{paper:paperDrafts.current[item.id]}:notes&&!item.promoted&&!item.deletedAt&&!validPaperNote(item.paper)?{paper:{...emptyPaperNote(),runs:[{text:item.text+(item.notes?'\n\n'+item.notes:'')}]}}:{})});
 };
 const consumedLaunch=useRef<number|null>(null);
 const consumedCapture=useRef<number|null>(null);
 useEffect(()=>{
  if(!initialCapture||consumedCapture.current===initialCapture.nonce)return;consumedCapture.current=initialCapture.nonce;
  if(!notes){onLaunchHandled?.();return;}
  const paper=paperNoteCapture(initialCapture.title,initialCapture.body);
  if(!paper){notify('Chưa mở được mẫu ghi chú này.');onLaunchHandled?.();return;}
  const item:PersonalTask={id:'capture-'+createRecordId(),text:initialCapture.title,...(initialCapture.body.length<=1000?{notes:initialCapture.body}:{}),createdAt:new Intl.DateTimeFormat('vi-VN',{hour:'2-digit',minute:'2-digit',timeZone:'Asia/Ho_Chi_Minh'}).format(new Date()),promoted:false,done:false,kind:'note',source:initialCapture.source&&initialCapture.source.length<=200?initialCapture.source:'Hôm nay',paper};
  if(notes)newPaperDraft.current=item;openEditor(item);onLaunchHandled?.();
 },[initialCapture?.nonce]);
 useEffect(()=>{
  if(!initialItem||consumedLaunch.current===initialItem.nonce)return;consumedLaunch.current=initialItem.nonce;
  const item=items.find(value=>value.id===initialItem.id&&!value.deletedAt);
  if(item){setSurface('mine');setFocusPlanId(null);if(notes)openEditor(item);else{const plan=taskPlanMeta(item);if(plan&&item.promoted&&!item.archivedAt){showPlan(plan.id);setDetailId(null);}else setDetailId(item.id);}}else notify('Mục này không còn trong danh sách.');onLaunchHandled?.();
 },[initialItem?.nonce,items]);
 const startNote=()=>{
  if(!notes)return;
  if(newPaperDraft.current){openEditor(newPaperDraft.current);return;}
  const item:PersonalTask={id:'capture-'+createRecordId(),text:'',createdAt:new Intl.DateTimeFormat('vi-VN',{hour:'2-digit',minute:'2-digit',timeZone:'Asia/Ho_Chi_Minh'}).format(new Date()),promoted:false,done:false,kind:'note',paper:emptyPaperNote()};
  newPaperDraft.current=item;editorBaseline.current=null;setPurge(false);setPaperDetails(false);setEditor(item);
 };
 const consumedNew=useRef<number|null>(null);
 useEffect(()=>{if(!initialNew||consumedNew.current===initialNew||!notes)return;consumedNew.current=initialNew;startNote();},[initialNew,notes]);
 const savedEditor=editor&&items.some(item=>item.id===editor.id);
 const filters=notes?([['notes','Tất cả'],['ideas','Ý tưởng'],['archive','Lưu trữ']] as [TaskFilter,string][]):FILTERS;
 const filterButtons=<>{filters.map(([value,label])=><button type="button" key={value} className={!focusPlanId&&filter===value?'selected':''} aria-pressed={!focusPlanId&&filter===value} onClick={()=>chooseFilter(value)}>{label}<span>{count(value)}</span></button>)}{notes?<button type="button" aria-label={'Đã xoá: '+count('trash')+' mục'} aria-pressed={filter==='trash'} onClick={()=>chooseFilter('trash')}><Trash2 size={16}/></button>:<button type="button" aria-expanded={extra} aria-pressed={!focusPlanId&&EXTRA.some(([value])=>value===filter)} aria-label="Xem mục tạm cất, đã xong và đã xoá" onClick={()=>setExtra(value=>!value)}><MoreHorizontal size={19}/></button>}</>;
 return <section ref={board} className={'personal-task-board'+(notes?' notes-genz-board':' task-comfort-board')} aria-label={notes?'Ghi chú của bạn':'Việc của bạn'}>
  {notes?<NotesCover onNew={startNote}/>:<header className="task-board-header"><div><h2>Chọn việc của bạn</h2></div></header>}
  {!notes&&<div className="task-page-tabs" role="tablist" aria-label="Trang Việc" onKeyDown={moveTab}><button type="button" role="tab" id={tabId+'-mine-tab'} aria-controls={tabId+'-mine-panel'} aria-selected={surface==='mine'} tabIndex={surface==='mine'?0:-1} data-surface="mine" onClick={()=>selectTab('mine')}><CheckCircle2 size={18}/>Việc của tôi<span>{count('active')}</span></button><button type="button" role="tab" id={tabId+'-templates-tab'} aria-controls={tabId+'-templates-panel'} aria-selected={surface==='templates'} tabIndex={surface==='templates'?0:-1} data-surface="templates" onClick={()=>selectTab('templates')}><BookOpen size={18}/>Mẫu việc</button></div>}
  <div ref={personal} id={notes?undefined:tabId+'-mine-panel'} role={notes?undefined:'tabpanel'} aria-labelledby={notes?undefined:tabId+'-mine-tab'} hidden={!notes&&surface!=='mine'} inert={!notes&&surface!=='mine'} tabIndex={-1} className={'task-personal-content'+(!notes?' task-tab-panel':'')} aria-label={notes?'Ghi chú đã lưu':undefined}>
  {notes&&<NotesShelfHeading count={count('notes')}/>}
  {showPersonalControls&&<>{!notes&&<TaskSearchField value={query} label="Tìm kiếm việc của tôi" onChange={value=>{setQuery(value);setLimit(5);setFocusId(null);setFocusPlanId(null);}}/>}
  {notes&&<div className="life-search notes-genz-search"><Search size={18} aria-hidden="true"/><input aria-label="Tìm trong ghi chú" placeholder="Tìm điều đã ghi…" value={query} onChange={event=>{setQuery(event.target.value);setLimit(8);setFocusId(null);setFocusPlanId(null);}}/>{query&&<button type="button" aria-label="Xoá từ tìm kiếm" onClick={event=>{setQuery('');setLimit(8);setFocusId(null);setFocusPlanId(null);event.currentTarget.parentElement?.querySelector('input')?.focus();}}><X size={16} aria-hidden="true"/></button>}</div>}
  {notes?<div className="task-board-filters notes-genz-filters" role="group" aria-label="Lọc ghi chú">{filterButtons}</div>:<TaskChoiceRail label="Danh mục việc của tôi" activeKey={focusPlanId?'focus':filter} visible={surface==='mine'}>{filterButtons}</TaskChoiceRail>}
  {!notes&&extra&&<div className="task-extra-filters">{EXTRA.map(([value,label])=><button key={value} aria-pressed={!focusPlanId&&filter===value} onClick={()=>chooseFilter(value)}>{label}<span>{count(value)}</span></button>)}</div>}
  </>}
  {receiptIds.length>0&&<div className="life-undo" role="status"><span>Đã thêm {receiptIds.length} việc bạn chọn</span><button onClick={onUndoImport}>Hoàn tác</button></div>}
  {undo&&<div className="life-undo" role="status"><span>{undoMessage}</span><button onClick={()=>{try{if(onChange(undoTaskAction(items,undo))===false)throw new Error('Chưa lưu được thay đổi.');setUndo(null);notify('Đã hoàn tác.');}catch(cause){notify((cause as Error).message);}}}><RotateCcw size={15}/>Hoàn tác</button></div>}
  {!notes&&templateReceipt&&<div className="task-template-receipt" role="status"><span><strong>Đã thêm {templateReceipt.records.length} bước</strong>{templateReceipt.name}</span><button onClick={()=>showPlan(templateReceipt.records[0].plan!.id)}><Eye size={16}/>Xem kế hoạch</button><button onClick={()=>{try{if(onChange(undoTaskTemplateImport(items,templateReceipt))===false)throw new Error('Chưa lưu được hoàn tác. Các bước vẫn được giữ.');setTemplateReceipt(null);setFocusPlanId(null);notify('Đã hoàn tác thêm mẫu.');}catch(cause){notify((cause as Error).message);}}}><RotateCcw size={16}/>Hoàn tác</button><button className="task-template-receipt-dismiss" aria-label="Ẩn thông báo thêm mẫu" onClick={()=>setTemplateReceipt(null)}><X size={16}/></button></div>}
  {filter==='notes'&&!notes&&<p className="task-view-note"><BookOpen size={17}/>Ghi chú đã lưu. Có thể chuyển thành việc khi cần.</p>}
  {filter==='archive'&&!notes&&<p className="task-view-note"><Archive size={17}/>Tạm cất giữ nguyên nội dung và ngày đã chọn.</p>}
  {filter==='trash'&&<p className="life-caption">Bạn có thể khôi phục, hoặc mở chi tiết để xoá vĩnh viễn.</p>}
  {(view.focused||view.focusedPlan)&&<div className="task-focus-bar"><Eye size={18}/><span>{view.focusedPlan?'Đang xem riêng một kế hoạch':'Đang xem riêng một việc'}</span><button onClick={()=>{setFocusId(null);setFocusPlanId(null);}}>Xem lại danh sách</button></div>}
  {notes&&<NotesResultsHeading filter={filter} total={view.total} query={query}/>}
  <div className="task-board-list">{view.sections.map((section,index)=>{
   if(section.kind==='plan')return <TaskPlanCard key={section.plan.id} plan={section.plan} expanded={!!expandedPlans[section.plan.id]} filter={filter} today={today} onOpenChecklist={onOpenChecklist} onExpand={()=>setExpandedPlans(current=>({...current,[section.plan.id]:!current[section.plan.id]}))} onToggle={item=>commit({type:item.deletedAt?'restore':item.archivedAt?'unpark':item.done?'reopen':'complete',id:item.id},item.deletedAt?'Đã khôi phục bước.':item.archivedAt?'Đã đưa bước lại danh sách.':item.done?'Đã mở lại bước.':'Đã ghi nhận bước đã làm.')} onDetail={item=>item.deletedAt?openEditor(item):setDetailId(item.id)} onSchedule={item=>setSchedule({id:item.id,day:item.dueOn||shiftDay(today,1)})} onTool={onTool&&section.plan.template?.tool?()=>onTool(section.plan.template!.tool!,section.plan.template!.toolView,section.plan.template!.tool==='message'?section.plan.records.find(item=>!item.done&&!item.archivedAt&&!item.deletedAt)?.id:undefined):undefined}/>;
   const item=section.item,previous=view.sections[index-1];
   if(notes)return <div className="task-row-group notes-genz-note" key={item.id}><NotesCard item={item} onOpen={()=>openEditor(item)} onRestore={item.deletedAt?()=>commit({type:'restore',id:item.id},'Đã khôi phục.'):item.archivedAt?()=>commit({type:'unpark',id:item.id},'Đã đưa lại danh sách.'):undefined}/></div>;
   return <div className="task-row-group" key={item.id}>
   {!notes&&filter==='active'&&!view.focused&&(!previous||previous.kind==='plan'||groupFor(previous.item)!==groupFor(item))&&<h3 className="task-group-heading">{groupFor(item)}</h3>}
   <article className={'task-board-row'+(item.done?' is-done':'')+(!notes?' task-comfort-row':'')}>
    <div className="task-row-main">
     <button className="task-board-check" aria-pressed={item.done} aria-label={(item.deletedAt?'Khôi phục ':item.archivedAt?'Đưa lại danh sách ':item.done?'Mở lại ':item.promoted?'Ghi nhận đã làm ':'Chọn đưa vào Việc ')+item.text} onClick={()=>commit({type:item.deletedAt?'restore':item.archivedAt?'unpark':item.done?'reopen':item.promoted?'complete':'promote',id:item.id},item.deletedAt?'Đã khôi phục.':item.archivedAt?'Đã đưa lại danh sách.':item.done?'Đã mở lại việc.':item.promoted?'Đã ghi nhận việc đã làm.':'Đã đưa dòng bạn chọn vào Việc.')}>{item.deletedAt||item.archivedAt?<RotateCcw size={18}/>:item.done?<Check size={18}/>:item.promoted?<span/>:<Plus size={18}/>}</button>
     <button className="task-board-body" onClick={()=>notes||item.deletedAt?openEditor(item):setDetailId(item.id)}><strong>{item.text}</strong><span>{!item.promoted?'Ghi nhanh':<><CalendarDays size={14}/>{taskDateLabel(item,today)}</>}{item.source&&' · '+homeAppSourceLabel(item.source)}</span>{item.paper?<PaperNotePreview note={item.paper}/>:item.notes&&<p className="task-note-preview">{item.notes}</p>}</button>
     <button className="life-icon" aria-label={'Chi tiết '+item.text} onClick={()=>notes||item.deletedAt?openEditor(item):setDetailId(item.id)}><MoreHorizontal size={20}/></button>
    </div>
    {!notes&&!item.deletedAt&&!item.done&&!item.archivedAt&&<div className="task-row-actions"><button onClick={()=>setDetailId(item.id)}><Eye size={15}/>Xem lại</button>{item.promoted&&<button onClick={()=>setSchedule({id:item.id,day:shiftDay(today,1)})}><CalendarDays size={15}/>Dời ngày</button>}<button onClick={()=>commit({type:'park',id:item.id},'Đã tạm cất. Nội dung và ngày vẫn được giữ.')}><Archive size={15}/>Tạm cất</button></div>}
   </article>
  </div>;})}</div>
  {view.more>0&&<button className="task-show-more" onClick={()=>setLimit(current=>current+8)}>Xem thêm những điều đã giữ<ChevronDown size={17}/></button>}
  {!view.sections.length&&(notes?<NotesEmpty filter={filter} query={query} onNew={startNote}/>:(!notes&&filter==='active'&&!query&&!view.focusedPlan?<div className="task-empty-start"><BookOpen size={24}/><div><p><strong>Chưa có kế hoạch đang làm.</strong><span>Chọn một mẫu và giữ những bước hợp với bạn.</span></p><button type="button" onClick={()=>selectTab('templates')}>Chọn mẫu việc</button></div></div>:<div className="task-board-empty"><Leaf size={29}/><h3>{view.focusedPlan?'Kế hoạch này không còn trong danh sách':query?'Chưa thấy nội dung khớp':filter==='done'?'Phần bạn đã làm sẽ ở đây':filter==='trash'?'Chưa có mục đã xoá':filter==='archive'?'Chưa có điều đang tạm cất':filter==='later'?'Chưa có mốc ở phía trước':filter==='today'?'Hôm nay chưa có mốc bạn đặt':filter==='notes'?'Chưa có ghi chú đã lưu':'Chọn một chuyện đáng làm với bạn'}</h3><p>{view.focusedPlan?'Xem lại danh sách, Ghi chú hoặc Đã xoá để tìm các bước bạn đã chuyển.':query?'Thử một từ ngắn hơn.':notes?'Bạn có thể ghi lại khi cần.':'Bạn có thể chọn mẫu mới hoặc xem lại các mục đã lưu.'}</p>{!view.focusedPlan&&!query&&filter!=='trash'&&filter!=='done'&&<div className="life-actions">{notes?<button className="life-secondary" onClick={startNote}>Ghi mới</button>:<button className="life-primary" onClick={()=>selectTab('templates')}>Chọn mẫu việc</button>}{!notes&&onExplore&&filter!=='active'&&<button className="life-text-button" onClick={onExplore}>Khám phá một chút</button>}</div>}</div>))}
  {(notes||items.length>0)&&<p className="life-caption task-save-note">{a.isMember?(a.status==='saved'?'Đã đồng bộ vào tài khoản.':'Đang chờ lưu vào tài khoản khi kết nối được.'):'Lưu trên trình duyệt này.'}</p>}
  </div>
  {!notes&&<div id={tabId+'-templates-panel'} role="tabpanel" aria-labelledby={tabId+'-templates-tab'} hidden={surface!=='templates'} inert={surface!=='templates'} tabIndex={-1} className="task-tab-panel"><TaskTemplateLibrary visible={surface==='templates'} items={items} initialTemplate={initialTemplate} onTemplateHandled={onTemplateHandled} onTool={onTool} onBackChange={onBackChange} onConfirm={(template,draft)=>{
   const result=saveTaskTemplateImport(items,template,draft,onChange),planId=result.receipt.records[0].plan!.id;
   setTemplateReceipt(result.receipt);setUndo(null);showPlan(planId,result.items);
   notify('Đã thêm kế hoạch với '+result.receipt.records.length+' bước bạn chọn.');
  }}/></div>}
  {detail&&!notes&&<LifeDialog title={detail.promoted?'Xem lại việc của bạn':'Một dòng đã giữ'} onClose={()=>setDetailId(null)} initialFocus="panel" className="task-read-detail">
   <span className="task-detail-label">{detail.archivedAt?'Đang tạm cất':detail.done?'Bạn đã ghi nhận xong':detail.promoted?'Điều bạn đã chọn làm':'Ghi nhanh'}</span><h2>{detail.text}</h2>
   {detail.dueOn&&<p className="task-detail-date"><CalendarDays size={17}/>{taskDateLabel(detail,today)}</p>}
   {detail.paper?<PaperNotePreview note={detail.paper}/>:taskPlanNote(detail)?<section className="task-detail-value"><small>Điều bạn đã ghi</small><p>{taskPlanNote(detail)}</p></section>:<p className="task-detail-quiet">Xem lại nội dung rồi chọn cách phù hợp lúc này.</p>}
   <div className="life-actions">{detail.archivedAt?<button className="life-primary" onClick={()=>{if(commit({type:'unpark',id:detail.id},'Đã đưa lại danh sách.')){chooseFilter(detail.promoted?'active':'notes');setDetailId(null);}}}><RotateCcw size={17}/>Đưa lại danh sách</button>:detail.done?<button className="life-secondary" onClick={()=>{if(commit({type:'reopen',id:detail.id},'Đã mở lại việc.'))setDetailId(null);}}>Mở lại việc</button>:<><button className="life-primary" onClick={()=>{if(detail.promoted){setQuery('');chooseFilter('active');setFocusId(detail.id);setDetailId(null);}else if(commit({type:'promote',id:detail.id},'Đã đưa dòng bạn chọn vào Việc.')){chooseFilter('active');setDetailId(null);}}}><Eye size={17}/>{detail.promoted?'Chỉ xem việc này':'Chọn đưa vào Việc'}</button>{detail.promoted&&<button className="life-secondary" onClick={()=>{setSchedule({id:detail.id,day:shiftDay(today,1)});setDetailId(null);}}><CalendarDays size={17}/>Dời ngày</button>}</>}</div>
   {!detail.done&&!detail.archivedAt&&<div className="task-detail-options">{detail.promoted&&<button onClick={()=>{if(commit({type:'complete',id:detail.id},'Đã ghi nhận việc đã làm.'))setDetailId(null);}}><Check size={17}/>Đã làm xong</button>}<button onClick={()=>{if(commit({type:'park',id:detail.id},'Đã tạm cất. Nội dung và ngày vẫn được giữ.'))setDetailId(null);}}><Archive size={17}/>Tạm cất</button></div>}
   {onTool&&!detail.done&&!detail.archivedAt&&<details className="task-tool-options"><summary><Leaf size={17}/>Có công cụ giúp phần này<ChevronDown size={17}/></summary><div>{TOOLS.map(tool=><button key={tool.id} onClick={()=>{setDetailId(null);onTool(tool.id,tool.view);}}><tool.Icon size={20}/><span><strong>{tool.label}</strong><small>{tool.note}</small></span></button>)}</div><button className="task-writing-handoff" onClick={()=>{setDetailId(null);onTool('message',undefined,detail.id);}}><MessageCircle size={19}/><span><strong>Dùng nội dung này để soạn lời</strong><small>Mang tiêu đề và phần chữ sang bản xem trước.</small></span></button></details>}
   <button className="life-text-button" onClick={()=>{setDetailId(null);openEditor(detail);}}>Sửa nội dung hoặc ngày đã chọn</button>
  </LifeDialog>}
  {schedule&&scheduled&&<LifeDialog title="Chọn lúc khác phù hợp hơn" onClose={()=>setSchedule(null)} initialFocus="panel"><h3>{scheduled.text}</h3><label>Ngày bạn muốn xem lại<input type="date" value={schedule.day} onChange={event=>setSchedule({...schedule,day:event.target.value})}/></label><div className="life-chips">{[[today,'Hôm nay'],[shiftDay(today,1),'Ngày mai'],[shiftDay(today,7),'Tuần sau'],['','Bỏ mốc ngày']].map(([value,label])=><button key={label} aria-pressed={schedule.day===value} onClick={()=>setSchedule({...schedule,day:value})}>{label}</button>)}</div><button className="life-primary full" onClick={()=>{if(commit({type:'schedule',id:scheduled.id,dueOn:schedule.day},schedule.day?'Đã giữ việc này ở ngày bạn chọn.':'Đã bỏ mốc ngày; nội dung vẫn được giữ.'))setSchedule(null);}}>Lưu ngày đã chọn</button><p className="life-caption">Ngày để sắp xếp trong ứng dụng. Không tự bật thông báo.</p></LifeDialog>}
  {editor?.paper&&!editor.deletedAt&&!paperDetails&&<PaperNoteDialog key={editor.id} appearance={notes?'notes':undefined} noteKind={editor.kind} value={editor.paper} onChange={paper=>{paperDrafts.current[editor.id]=paper;setEditor(current=>current?{...current,paper}:null);}} onClose={()=>setEditor(null)} saved={items.some(item=>item.id===editor.id)} onManage={()=>setPaperDetails(true)} onSave={paper=>{const ok=commit({type:'save',item:{...editor,paper,text:paperNoteSummary(paper),notes:paperNoteText(paper).slice(0,1000)}},'Đã lưu ghi chú.');if(ok){delete paperDrafts.current[editor.id];if(newPaperDraft.current?.id===editor.id)newPaperDraft.current=null;}return ok;}} onSaved={()=>setEditor(null)}/>}
  {editor&&(!editor.paper||editor.deletedAt||paperDetails)&&<LifeDialog title={editor.paper?'Chi tiết ghi chú':savedEditor?'Sửa điều đã giữ':'Cất một dòng trước đã'} onClose={()=>setEditor(null)} initialFocus={editor.deletedAt?'panel':'field'} className={'task-capture-editor'+(notes?' notes-genz-manage':'')}>
   {editor.deletedAt?<><p className="life-caption">Mục đã xoá</p><p className="life-message-preview">{editor.text}</p><button className="life-primary full" onClick={()=>{if(commit({type:'restore',id:editor.id},'Đã khôi phục.'))setEditor(null);}}>Khôi phục mục này</button>{purge?<div className="life-confirm"><strong>Xoá vĩnh viễn mục này?</strong><p>Không thể hoàn tác sau bước này.</p><div className="life-actions"><button className="life-secondary" onClick={()=>setPurge(false)}>Giữ lại</button><button className="life-secondary" onClick={()=>{if(commit({type:'purge',id:editor.id},'Đã xoá vĩnh viễn.'))setEditor(null);}}>Xoá vĩnh viễn</button></div></div>:<button className="life-text-button" onClick={()=>setPurge(true)}><Trash2 size={16}/>Xoá vĩnh viễn…</button>}</>:<>
    <label>{editor.paper?'Tiêu đề ghi chú':'Điều đang vướng hoặc muốn giữ'}<textarea autoFocus rows={3} maxLength={editor.paper?80:500} value={editor.text} placeholder="Một dòng thôi cũng được…" onChange={event=>setEditor({...editor,text:event.target.value,...(editor.paper?{paper:{...editor.paper,title:event.target.value.slice(0,80)}}:{})})}/></label>
    {editor.paper?<><PaperNotePreview note={editor.paper}/><button className="life-secondary full" onClick={()=>setPaperDetails(false)}>Sửa trên giấy ghi chú</button></>:<details className="life-details task-optional-fields" open={savedEditor||undefined}><summary>Thêm ghi chú hoặc ngày · tuỳ chọn</summary><label>Vì sao đáng làm / ghi chú<textarea rows={3} maxLength={1000} value={editor.notes||''} onChange={event=>setEditor({...editor,notes:event.target.value})} placeholder="Điều bạn muốn gỡ bớt, hoặc nội dung cần nhớ"/></label><label>Ngày dự kiến<input type="date" value={editor.dueOn||''} onChange={event=>setEditor({...editor,dueOn:event.target.value})}/></label><div className="life-chips">{[[today,'Hôm nay'],[shiftDay(today,1),'Ngày mai'],['','Chưa chọn ngày']].map(([value,label])=><button key={label} aria-pressed={(editor.dueOn||'')===value} onClick={()=>setEditor({...editor,dueOn:value})}>{label}</button>)}</div></details>}
    {editor.paper&&<details className="life-details task-optional-fields"><summary>Ngày dự kiến · tuỳ chọn</summary><label>Ngày dự kiến<input type="date" value={editor.dueOn||''} onChange={event=>setEditor({...editor,dueOn:event.target.value})}/></label><div className="life-chips">{[[today,'Hôm nay'],[shiftDay(today,1),'Ngày mai'],['','Chưa chọn ngày']].map(([value,label])=><button key={label} aria-pressed={(editor.dueOn||'')===value} onClick={()=>setEditor({...editor,dueOn:value})}>{label}</button>)}</div></details>}
    <label className="life-checkline task-promote-choice"><input type="checkbox" checked={editor.promoted} onChange={event=>setEditor({...editor,promoted:event.target.checked})}/>Tôi chọn đưa dòng này vào Việc</label>
    {!editor.promoted&&notes&&<><label>Nhãn<select value={editor.kind||'note'} onChange={event=>setEditor({...editor,kind:event.target.value as 'note'|'idea'})}><option value="note">Ghi nhanh</option><option value="idea">Ý tưởng</option></select></label><label className="life-checkline"><input type="checkbox" checked={!!editor.archivedAt} onChange={event=>setEditor({...editor,archivedAt:event.target.checked?Date.now():undefined})}/>Cất vào mục Lưu trữ</label></>}
    <div className="life-actions">{savedEditor&&<button className="life-secondary" onClick={()=>{if(commit({type:'trash',id:editor.id},'Đã chuyển vào mục Đã xoá.'))setEditor(null);}}><Trash2 size={17}/>Xoá</button>}<button className="life-primary" disabled={!editor.text.trim()} onClick={()=>{if(commit({type:'save',item:editor},editor.promoted?'Đã lưu việc bạn chọn.':'Đã cất vào Ghi nhanh.')){delete paperDrafts.current[editor.id];if(newPaperDraft.current?.id===editor.id)newPaperDraft.current=null;if(!notes&&!editor.archivedAt)chooseFilter(editor.promoted?'active':'notes');setEditor(null);}}}><Check size={17}/>{editor.promoted?'Lưu vào Việc':'Cất dòng này'}</button></div>
   </>}
  </LifeDialog>}
 </section>;
}
