'use client';
import {ChecklistSelect} from './checklist-select';
import {ChecklistAnalysis} from './checklist-analysis';
import {ChecklistLibraryCard,ChecklistArt,checklistCardVisual as cardVisual} from './checklist-card';
import type {ChecklistChatAttachment} from '../lib/checklist-chat';
import {useEffect,useLayoutEffect,useRef,useState,type ReactNode} from 'react';
import {Bell,Bookmark,BriefcaseBusiness,CalendarDays,Check,CheckCheck,CloudCheck,Download,Heart,History,House,LayoutGrid,ListChecks,LockKeyhole,MessageCircle,MoreHorizontal,Plus,RefreshCw,Search,ShieldCheck,SlidersHorizontal,Sun,Trash2,Wallet,X,type LucideIcon} from 'lucide-react';
import {FolderPlus} from 'lucide-react';
import {useLife} from './life-workspace';
import {SaveToCollection} from './collection-save';
import type {CollectionSource} from '../lib/collections';
import {ChecklistSituationSwitcher,ChecklistSituationEditor,ChecklistSituationData,ChecklistSituationNotes,ChecklistTransferPreview,type SituationDraft} from './checklist-situations';
import {checklistSituationOptions,checklistSituationView,checklistSituationTool,makeChecklistSituation,checklistTransferPreview,applyChecklistTransfer,type ChecklistContext,type ChecklistTransfer,type SituationKind} from '../lib/checklist-situations';
import {checklistSituationKind} from '../lib/checklist-context.mjs';
import {useAccount} from './account-provider';
import {LifeDialog} from './life-dialog';
import {SurveyAnswerStats} from './checklist-surveys';
import {ChecklistReviewItem,ChecklistReviewResult,ChecklistReviewSnapshot,type ChecklistItemState} from './checklist-review';
import {ChecklistActionEditor,ChecklistMemory,ChecklistOutcomeReceipt,checklistOutcomeTarget,type ChecklistOutcome,type ChecklistActionDraft} from './checklist-actions';
import {ChecklistCustomOutputs,type ChecklistDraftItem} from './checklist-custom-outputs';
import {checklistCustomRuns,checklistDraftItems,reconcileChecklistDraftItems} from '../lib/checklist-custom.mjs';
import {resolveChecklistLaunch,type ChecklistLaunch,type ChecklistLocation} from '../lib/checklist-navigation';
import type {QuickViewLaunch} from '../lib/app-quick-actions';
import {checklistActionSpec,checklistActionBaseline,prepareChecklistAction,mergeChecklistOutcome,checklistOutcomeCounts,checklistOutcomeView,refreshChecklistOutcome,checklistOutcomeFromIds} from '../lib/checklist-outcomes.mjs';
import type {PersonalTask} from '../lib/task-board';
import {LIFE_KEYS,type LifeGroup} from '../lib/life-tools';
import {ChecklistBenefitEditor,ChecklistHistoryBrowser,ChecklistSurveySteps,type ChecklistFeedback} from './checklist-insights';
import {checklistToolTarget,type ChecklistToolTarget} from '../lib/checklist-tools';
import {appStorage,currentRecords,subscribeAppStorage} from '../lib/app-storage';
import {normalizeRecords} from '../lib/account-data.mjs';
import {createRecordId} from '../lib/record-id.mjs';
import {CHECKLIST_GROUPS,CHECKLIST_CADENCES,CHECKLIST_TEMPLATES,CHECKLIST_SEARCH_ALIASES} from '../content/checklist-catalog.mjs';
import {CHECKLIST_KEY,answerChecklistItem,checklistItemState,checklistPeriodLabel,checklistProgress,checklistReviewLabel,checklistRunIsComplete,checklistRunIsReviewed,currentChecklistRun,currentChecklistRuns,emptyChecklists,ensureChecklistRun,saveChecklistItemMemory,foldChecklist,restartChecklist,startChecklistContextRun,setChecklistItemState,toggleChecklistItem,validChecklistRecord} from '../lib/checklists.mjs';
import {checklistRecommendations,surveyAnswerCounts} from '../lib/checklist-profile.mjs';
import {setChecklistFeedback,validChecklistFeedback} from '../lib/checklist-benefits.mjs';
import {checklistBackup,checklistHistoryDate} from '../lib/checklist-history.mjs';
import {downloadText} from '../lib/text-download.mjs';

type Cadence='day'|'week'|'month'|'once';
type Kind='checklist'|'survey'|'reminder'|'event';
type Answer='yes'|'no'|'skip';
type Item={id:string;label:string;action?:'note'|'task'|'reminder';done?:boolean;answer?:Answer;state?:ChecklistItemState;reviewedAt?:number;note?:string;outcome?:ChecklistOutcome};
type Template={id:string;title:string;description:string;group:string;cadence:Cadence;style:string;minutes:number;tool:string;kind?:Kind;items:Item[]};
type Run={id:string;templateId:string;title:string;cadence:Cadence;kind?:Kind;period:string;archived:boolean;updatedAt:number;confirmedAt?:number;reviewedAt?:number;context?:ChecklistContext;feedback?:ChecklistFeedback;items:(Item&{done:boolean})[]};
type ChecklistState={version:1;updatedAt:number;saved:string[];custom:Template[];runs:Run[]};
type Editor={id:string|null;title:string;cadence:Cadence;lines:string;items:ChecklistDraftItem[];style:string;kind:Kind};
type View={group:string;query:string;cadence:string;kind:string;draft:Editor|null};
const catalog=CHECKLIST_TEMPLATES as Template[];
const libraryOrder=['day-start','leave-home','work-start','close-day','weekly-reset','life-pulse','money-week','quick-meal','weekly-review','workspace-ready','trip-bag','study-session','meal-week','before-send','home-ready','monthly-bills','weekly-rest','documents-check','buy-smart','digital-care','spending-pulse','roommates','view-room','moving-room','interview','rainy-trip','care-day','account-check'];
const orderedCatalog=[...libraryOrder.map(id=>catalog.find(t=>t.id===id)!).filter(Boolean),...catalog.filter(t=>!libraryOrder.includes(t.id))];
const kindLabels:Record<Kind,string>={checklist:'Checklist',survey:'Khảo sát',reminder:'Nhắc nhở',event:'Sự kiện'};
const kindFilters=[{value:'all',label:'Tất cả',icon:LayoutGrid},{value:'checklist',label:kindLabels.checklist,icon:ListChecks},{value:'survey',label:kindLabels.survey,icon:MessageCircle},{value:'reminder',label:kindLabels.reminder,icon:Bell},{value:'event',label:kindLabels.event,icon:CalendarDays}];
const categoryFilters=[{id:'all',label:'Gợi ý cho bạn'},{id:'day',label:'Hôm nay'},{id:'week',label:'Tuần này'},{id:'month',label:'Tháng này'},{id:'survey',label:'Khảo sát'},{id:'schedule',label:'Sự kiện'}];
const matchesKind=(t:Template,value:string)=>value==='all'||(value==='schedule'?['reminder','event'].includes(t.kind||'checklist'):(t.kind||'checklist')===value);
const answerLabels:[Answer,string][]=[['yes','Có'],['no','Chưa'],['skip','Không áp dụng']];
const groupIcons:Record<string,LucideIcon>={'Đời sống':Sun,'Nhà & bếp':House,'Công việc':BriefcaseBusiness,'Tiền bạc':Wallet,'Cá nhân':Heart,'An toàn':ShieldCheck};
const styleChoices=[['widget','Widget'],['card','Card'],['focus','Tập trung'],['planner','Kế hoạch'],['soft','Thẻ mềm'],['newspaper','Giấy báo'],['lined','Giấy kẻ']] as const;
const checklistViews=new Map<string,View>();

/** Trang Checklist, mở như một ứng dụng (Thư viện ứng dụng, Việc, Trợ lý…). Vị trí cuộn do khung ứng dụng giữ. */
export function HomeChecklist({initialQuick,active,ready,now,onOpen,onOpenTool,onChecklistChat,children,useHistory=true,launch,onLaunchHandled,tasks=[],onTasks}:{/** Tác vụ nhanh vừa chọn: tạo danh sách riêng, hay xem Checklist của bạn. */initialQuick?:QuickViewLaunch|null;active:boolean;ready:boolean;now:Date;onOpen:(id:string)=>void;onOpenTool:(target:ChecklistToolTarget,source:ChecklistLocation)=>void;onChecklistChat?:(attachment:ChecklistChatAttachment,source:ChecklistLocation,owner:string)=>boolean;children:ReactNode;useHistory?:boolean;launch?:ChecklistLaunch|null;onLaunchHandled?:()=>void;tasks?:PersonalTask[];onTasks?:(items:PersonalTask[])=>boolean}) {
  const life=useLife(),account=useAccount(),owner=account.session.account?.id||'guest',remembered=checklistViews.get(owner);
  const [collectionSource,setCollectionSource]=useState<CollectionSource|null>(null);
  const [data,setData]=useState<ChecklistState>(()=>emptyChecklists() as ChecklistState),[loaded,setLoaded]=useState(false),[error,setError]=useState(''),[storagePending,setStoragePending]=useState(false);
  const dataRef=useRef(data),draft=useRef<Editor|null>(remembered?.draft||null);
  const categoryRail=useRef<HTMLElement>(null);
  const [categoryEdges,setCategoryEdges]=useState({start:false,end:false});
  const [group,setGroup]=useState(remembered?.group||'Tất cả'),[query,setQuery]=useState(remembered?.query||''),[cadence,setCadence]=useState(remembered&&['day','week','month'].includes(remembered.cadence)?remembered.cadence:'all');
  const [kind,setKind]=useState(remembered?.kind||'all');
  const [opened,setOpened]=useState<string|null>(null),[editor,setEditor]=useState<Editor|null>(null),[editorError,setEditorError]=useState(''),[history,setHistory]=useState<Run|null>(null);
  const [openedRunId,setOpenedRunId]=useState<string|null>(null),[situationEditor,setSituationEditor]=useState<'new'|'edit'|null>(null),[situationError,setSituationError]=useState('');
  const [focusIds,setFocusIds]=useState<string[]>([]);
  const detailScroll=useRef<HTMLDivElement|null>(null),historyScroll=useRef<HTMLElement|null>(null),resumeScroll=useRef<{view:string;top:number}|null>(null);
  const [transfer,setTransfer]=useState<{preview:ChecklistTransfer;chosen:string[];templateId:string;runId:string|null}|null>(null),[transferError,setTransferError]=useState('');
  const [actionEdit,setActionEdit]=useState<{itemId:string;runId:string;baseline:string;replace?:boolean}|null>(null),[actionError,setActionError]=useState('');
  const outcomeCheckpoint=useRef<{runId:string;itemId:string;outcome:ChecklistOutcome}|null>(null);
  const [detailClosing,setDetailClosing]=useState(false),detailCloseTimer=useRef<ReturnType<typeof setTimeout>|null>(null);
  const [panel,setPanel]=useState<'filters'|'personal'|null>(null),[confirm,setConfirm]=useState<{kind:'restart'|'remove'|'history';id:string}|null>(null),[toast,setToast]=useState('');
  const restartConfirm=useRef<HTMLDivElement|null>(null);
  // Tên trang đã nằm ở đầu nội dung, nên thanh trên chỉ hiện tên khi đã cuộn qua tên đó. Kiểu dáng ở app/home-checklist.css.
  const heading=useRef<HTMLDivElement|null>(null);
  useEffect(()=>{
    const title=heading.current,scroller=title?.closest<HTMLElement>('.mini-app-scroll'),screen=title?.closest<HTMLElement>('.mini-app-screen');
    if(!title||!scroller||!screen||typeof IntersectionObserver!=='function')return;
    const observer=new IntersectionObserver(([entry])=>screen.toggleAttribute('data-title-passed',!entry.isIntersecting),{root:scroller,rootMargin:`-${Math.round(parseFloat(getComputedStyle(scroller).paddingTop)||0)}px 0px 0px 0px`});
    observer.observe(title);
    return()=>{observer.disconnect();screen.removeAttribute('data-title-passed');};
  },[]);
  useLayoutEffect(()=>{
    if(confirm?.kind!=='restart'||confirm.id!==opened)return;
    const pane=detailScroll.current,confirmation=restartConfirm.current;
    if(!pane||!confirmation)return;
    const top=pane.scrollTop+confirmation.getBoundingClientRect().top-pane.getBoundingClientRect().top-16;
    const reduceMotion=document.documentElement.dataset.reduceMotion==='true'||window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    pane.scrollTo({top:Math.max(0,top),behavior:reduceMotion?'instant':'smooth'});
    confirmation.querySelector<HTMLButtonElement>('button')?.focus({preventScroll:true});
  },[confirm,opened]);
  useEffect(()=>{
    if(!ready)return;
    const read=()=>{try{const raw=appStorage.getItem(CHECKLIST_KEY),value=raw?JSON.parse(raw):emptyChecklists();if(!validChecklistRecord(value))throw new Error();dataRef.current=value;setData(value);setLoaded(true);}catch{setError('Chưa đọc được bản checklist. Hãy kiểm tra bản sao trong Cài đặt trước khi chỉnh sửa.');setLoaded(false);}};
    read();return subscribeAppStorage(key=>{if(key===CHECKLIST_KEY)read();});
  },[ready]);
  useEffect(()=>{if(!active){setOpened(null);setEditor(null);setHistory(null);setConfirm(null);setPanel(null);setOpenedRunId(null);setSituationEditor(null);setTransfer(null);setFocusIds([]);}},[active]);
  useEffect(()=>{setActionEdit(null);setActionError('');},[opened,openedRunId]);
  useEffect(()=>{if(!actionEdit)return;const element=document.getElementById('ck-item-'+actionEdit.itemId);element?.scrollIntoView({block:'nearest',behavior:'auto'});element?.querySelector<HTMLElement>('.ck-item-action-form input,.ck-item-action-form textarea,.ck-item-action-form .ck-select-trigger')?.focus({preventScroll:true});},[actionEdit?.itemId]);
  useEffect(()=>{setHistory(previous=>previous?data.runs.find(run=>run.id===previous.id)||null:null);},[data]);
  const consumedLaunch=useRef<number|null>(null);
  useEffect(()=>{
    if(!active||!loaded||!launch||consumedLaunch.current===launch.nonce)return;
    consumedLaunch.current=launch.nonce;
    const target=resolveChecklistLaunch(data,[...orderedCatalog,...data.custom],launch,now.getTime());
    setOpened(null);setOpenedRunId(null);setHistory(null);setConfirm(null);setPanel(null);setSituationEditor(null);setFocusIds(launch.focusIds||[]);
    resumeScroll.current=target.view==='detail'||target.view==='history'?{view:target.view,top:Math.max(0,launch.scrollTop||0)}:null;
    if(target.view==='detail'){setOpened(target.id);setOpenedRunId(target.runId||null);}
    else if(target.view==='history')setHistory(data.runs.find(run=>run.id===target.runId)||null);
    else if(target.view==='missing')setToast(target.message);
    onLaunchHandled?.();
  },[active,loaded,launch?.nonce]);
  const consumedQuick=useRef<number|null>(null);
  useEffect(()=>{
    if(!active||!loaded||!initialQuick||consumedQuick.current===initialQuick.nonce)return;
    consumedQuick.current=initialQuick.nonce;
    if(initialQuick.view==='new')newEditor();else if(initialQuick.view==='mine'){setOpened(null);setEditor(null);setPanel('personal');}
  },[active,loaded,initialQuick?.nonce]);
  useEffect(()=>{setDetailClosing(false);return()=>{if(detailCloseTimer.current!==null){clearTimeout(detailCloseTimer.current);detailCloseTimer.current=null;}};},[opened]);
  useLayoutEffect(()=>{
    const rail=categoryRail.current;if(!active||!rail)return;
    const update=()=>{const bounds=rail.getBoundingClientRect(),first=rail.firstElementChild?.getBoundingClientRect(),last=rail.lastElementChild?.getBoundingClientRect();const start=!!first&&first.left<bounds.left-2,end=!!last&&last.right>bounds.right+2;setCategoryEdges(previous=>previous.start===start&&previous.end===end?previous:{start,end});};
    update();rail.addEventListener('scroll',update,{passive:true});
    const observer=new ResizeObserver(update);observer.observe(rail);for(const button of rail.children)observer.observe(button);
    return()=>{rail.removeEventListener('scroll',update);observer.disconnect();};
  },[active]);
  useEffect(()=>{
    if(editor)draft.current=editor;
    checklistViews.set(owner,{group,query,cadence,kind,draft:draft.current});
    if(checklistViews.size>20)checklistViews.delete(checklistViews.keys().next().value!);
  },[owner,group,query,cadence,kind,editor]);
  useEffect(()=>{if(!toast)return;const timer=setTimeout(()=>setToast(''),3500);return()=>clearTimeout(timer);},[toast]);
  const persist=(update:(previous:ChecklistState)=>ChecklistState)=>{
    if(!loaded)return false;
    const next=update(dataRef.current);
    if(!validChecklistRecord(next)){setError('Bản checklist đã đầy hoặc nội dung quá dài. Tối đa 20 mẫu riêng và 150 lượt; có thể dọn từng lượt cũ trong Lịch sử.');return false;}
    try{normalizeRecords({...currentRecords(),[CHECKLIST_KEY]:JSON.stringify(next)});}catch{setError('Chưa đủ dung lượng lưu. Hãy tải bản sao và dọn dữ liệu trong Cài đặt.');return false;}
    dataRef.current=next;setData(next);
    const ok=appStorage.setItem(CHECKLIST_KEY,JSON.stringify(next));
    const checkpoint=outcomeCheckpoint.current;
    if(ok&&checkpoint&&next.runs.some(r=>r.id===checkpoint.runId&&r.items.some(i=>i.id===checkpoint.itemId&&JSON.stringify(i.outcome)===JSON.stringify(checkpoint.outcome))))outcomeCheckpoint.current=null;
    setStoragePending(!ok);
    setError(ok?'':'Dấu tích đang được giữ trong phiên này nhưng chưa lưu được trên thiết bị. Hãy giữ trang mở và kiểm tra dung lượng.');
    return ok;
  };
  const templates=[...orderedCatalog,...data.custom],find=(id:string)=>templates.find(t=>t.id===id);
  const savedTemplates=templates.filter(t=>data.saved.includes(t.id));
  const current=(t:Template)=>{const runs=(currentChecklistRuns(data,t,now.getTime()) as Run[]).sort((a,b)=>b.updatedAt-a.updatedAt);return runs.find(run=>!checklistRunIsComplete(run))||(currentChecklistRun(data,t,now.getTime()) as Run|null)||runs.find(run=>run.context)||null;};
  const editableContext=(t:Template)=>(currentChecklistRuns(dataRef.current,t,Date.now()) as Run[]).find(r=>r.id===openedRunId)?.context;
  useEffect(()=>{if(!loaded||!opened||!openedRunId)return;const t=find(opened),run=data.runs.find(r=>r.id===openedRunId);if(!t||!(currentChecklistRuns(data,t,now.getTime()) as Run[]).some(r=>r.id===openedRunId)){setOpened(null);setOpenedRunId(null);if(run)setHistory(run);else setToast('Lượt này không còn trong bản đang lưu.');}},[loaded,opened,openedRunId,data,now]);
  const openTemplate=(t:Template,runId:string|null=null,focus:string[]=[])=>{setPanel(null);setOpened(t.id);setOpenedRunId(runId);setSituationEditor(null);setSituationError('');setFocusIds(focus);};
  const openSavedRun=(id:string)=>{const run=dataRef.current.runs.find(run=>run.id===id);if(run){setPanel(null);setHistory(run);setConfirm(null);}else setToast('Lượt này không còn trong bản đang lưu.');};
  const saveBenefit=(runId:string,feedback:ChecklistFeedback|null)=>{const run=dataRef.current.runs.find(run=>run.id===runId);if(!run){setToast('Lượt này không còn trong bản đang lưu.');return false;}if(feedback&&!validChecklistFeedback(feedback,run)){setError('Nội dung lượt này đã đổi. Mở lại phiếu trước khi lưu ghi nhận.');return false;}return persist(previous=>setChecklistFeedback(previous,runId,feedback,Date.now()) as ChecklistState);};
  const exportChecklists=()=>{try{const backup=checklistBackup(dataRef.current);downloadText(backup.name,backup.text,'application/json;charset=utf-8');setToast('Đã chuẩn bị bản sao Checklist. Kiểm tra mục tải về của trình duyệt.');}catch(cause){setError((cause as Error).message);}};
  const changed=(ok:boolean,t:Template)=>{if(ok)setToast(t.kind==='survey'?'Đã ghi câu trả lời.':'Đã ghi nhận kiểm tra.');};
  const toggle=(t:Template,itemId:string)=>changed(persist(previous=>toggleChecklistItem(previous,t,itemId,Date.now(),'run-'+createRecordId(),editableContext(t)) as ChecklistState),t);
  const setItemState=(t:Template,itemId:string,state:ChecklistItemState)=>changed(persist(previous=>setChecklistItemState(previous,t,itemId,state,Date.now(),'run-'+createRecordId(),editableContext(t)) as ChecklistState),t);
  const answer=(t:Template,itemId:string,value:Answer)=>changed(persist(previous=>answerChecklistItem(previous,t,itemId,value,Date.now(),'run-'+createRecordId()) as ChecklistState),t);
  const saveTemplate=(t:Template)=>{const had=dataRef.current.saved.includes(t.id);if(persist(previous=>({...previous,updatedAt:Date.now(),saved:had?previous.saved.filter(id=>id!==t.id):[...previous.saved,t.id]})))setToast(had?'Đã bỏ lưu mẫu.':'Đã lưu mẫu để dùng lại.');};
  const newEditor=(t?:Template,edit=false)=>{
    setOpened(null);setPanel(null);setEditorError('');
    setEditor(!t&&draft.current?draft.current:{id:edit&&t?t.id:null,title:t?.title||'',cadence:t?.cadence||'once',lines:t?.items.map(i=>i.label).join('\n')||'',items:checklistDraftItems(t?.items||[],()=>createRecordId()),style:t?.style||'card',kind:t?.kind||'checklist'});
  };
  const saveEditor=()=>{
    if(!editor)return;
    const lines=editor.lines.split('\n').map(s=>s.trim()).filter(Boolean);
    if(!editor.title.trim()||editor.title.trim().length>80||!lines.length||lines.length>20||lines.some(line=>line.length>160)){setEditorError('Điền tên và 1–20 mục, mỗi mục tối đa 160 ký tự.');return;}
    const id=editor.id||'custom-'+createRecordId(),old=find(id);
    const items=editor.items.map((item,i)=>({id:old?.items.find(x=>x.id===item.key&&x.label===item.label)?.id||id+'-'+(i+1)+'-'+createRecordId().slice(0,8),label:item.label,...(editor.kind!=='survey'&&item.action?{action:item.action}:{})}));
    const template:Template={id,title:editor.title.trim(),description:'Danh sách riêng của bạn.',group:'Cá nhân',cadence:editor.cadence,style:editor.style,kind:editor.kind,minutes:0,tool:'',items},at=Date.now();
    const ok=persist(previous=>{
      return {...previous,updatedAt:at,custom:editor.id?previous.custom.map(t=>t.id===id?template:t):[...previous.custom,template],saved:previous.saved.includes(id)?previous.saved:[...previous.saved,id],runs:old?checklistCustomRuns(previous.runs,old,template,at):previous.runs};
    });
    if(ok){draft.current=null;setEditor(null);setOpened(id);setToast(editor.id?'Đã cập nhật bản riêng.':'Đã tạo danh sách riêng.');}
  };
  const savedButton=(t:Template)=><button className="ck-icon ck-bookmark" disabled={!loaded} aria-pressed={data.saved.includes(t.id)} aria-label={(data.saved.includes(t.id)?'Bỏ lưu ':'Lưu ')+t.title} onClick={()=>saveTemplate(t)}><Bookmark size={17} fill={data.saved.includes(t.id)?'currentColor':'none'}/></button>;
  const outcomeSaveStatus=(outcome:ChecklistOutcome)=>{
    const group=checklistActionSpec(selectedRun?.items.find(i=>i.outcome===outcome))?.group as LifeGroup|'tasks'|undefined;
    const cloud=group==='tasks'?account.isMember:!!group&&account.isMember&&life.consent[group];
    return (group==='tasks'&&account.isMember?(outcome.kind==='note'?'Đã ghi vào Ghi nhanh':'Đã ghi vào Việc của tôi'):'Đã lưu kết quả trên thiết bị này')+(cloud?(account.status==='saved'?' · Đã đồng bộ tài khoản':account.status==='error'||account.status==='conflict'?' · Cần kiểm tra đồng bộ':' · Đang chờ đồng bộ tài khoản'):'')+(storagePending?' · Liên kết Checklist đang chờ lưu trên thiết bị':'');
  };
  const row=(t:Template,item:Item)=>{
    const disabled=!loaded||!!openedRunId&&!selectedRun||!!selectedSituationView&&!['live','manual'].includes(selectedSituationView.state);
    const replacing=actionEdit?.replace&&actionEdit.itemId===item.id&&actionEdit.runId===selectedRun?.id;
    return <ChecklistReviewItem key={item.id} item={item} disabled={disabled} onToggle={()=>toggle(t,item.id)} onState={state=>setItemState(t,item.id,state)} onAction={checklistActionSpec(item)?()=>beginAction(t,item.id):undefined}>
      {item.outcome&&!replacing&&<ChecklistOutcomeReceipt outcome={item.outcome} values={life.values} tasks={tasks} ready={life.ready} conflicts={life.conflicts} saveStatus={outcomeSaveStatus(item.outcome)} onOpen={target=>visitTool(target,toolSource(t,selectedRun))} onRefresh={()=>refreshOutcome(t,item.id)} onRelink={disabled?undefined:()=>beginAction(t,item.id,true)}/>}
      {actionEdit?.itemId===item.id&&selectedRun?.id===actionEdit.runId&&<ChecklistActionEditor itemId={item.id} itemAction={item.action} itemLabel={item.label} values={life.values} tasks={tasks} context={selectedRun.context} at={now.getTime()} error={actionError||life.localError} disabled={disabled||!life.ready} replacing={actionEdit.replace} pendingOutcome={outcomeCheckpoint.current?.runId===actionEdit.runId&&outcomeCheckpoint.current?.itemId===item.id?outcomeCheckpoint.current.outcome:undefined} onSave={saveActionDraft} onCancel={()=>{setActionEdit(null);setActionError('');}} onReload={()=>{const action=checklistActionSpec(item);if(!action)return;setActionError('');const values=action.group==='tasks'?life.values:life.reload(action.group as LifeGroup);if(values)setActionEdit({...actionEdit,baseline:checklistActionBaseline(action.kind,values,tasks)});}}/>}
      <ChecklistMemory item={item} disabled={disabled} onSave={note=>saveMemory(t,item.id,note)}/>
    </ChecklistReviewItem>;
  };
  const surveyRow=(t:Template,item:Item,index:number)=><fieldset key={item.id} className="ck-question"><legend><span>{String(index+1).padStart(2,'0')}</span>{item.label}</legend><div role="group" aria-label={item.label}>{answerLabels.map(([value,label])=><button key={value} disabled={!loaded} aria-pressed={item.answer===value} onClick={()=>answer(t,item.id,value)}>{item.answer===value&&<Check size={14}/>} {label}</button>)}</div></fieldset>;
  const card=(t:Template)=>{
    const run=current(t),outcomes=checklistOutcomeCounts(run,life.values,tasks,{ready:life.ready,conflicts:life.conflicts,at:now.getTime()}),recommendation=recommendations.find(pick=>pick.template.id===t.id);
    return <ChecklistLibraryCard key={t.id} template={t} run={run} outcomes={outcomes} bookmark={savedButton(t)} onOpen={()=>openTemplate(t,recommendation?.runId||(run?.context?run.id:null),recommendation?.focusIds||[])} context={<>{recommendation&&<span className="ck-card-context">{recommendation.reason}</span>}{run?.context&&<span className="ck-card-context">{run.context.label}</span>}{checklistSituationKind(t.id)&&!run?.context&&<span className="ck-card-context">Có phiếu kiểm tra cho việc cụ thể</span>}</>}/>;
  };
  const aliases=CHECKLIST_SEARCH_ALIASES as Record<string,string>,searchTerms:string[]=foldChecklist(query.trim()).split(/\s+/).filter(Boolean);
  const filtered=templates.filter(t=>{
    const text=foldChecklist([t.title,t.description,t.group,aliases[t.id]||'',...t.items.map(i=>i.label)].join(' '));
    return (group==='Tất cả'||t.group===group)&&(cadence==='all'||t.cadence===cadence)&&matchesKind(t,kind)&&searchTerms.every(term=>text.includes(term));
  });
  const selected=opened?find(opened):undefined,selectedRuns=selected?currentChecklistRuns(data,selected,now.getTime()) as Run[]:[];
  const selectedRun=selected?(openedRunId?selectedRuns.find(r=>r.id===openedRunId)||null:currentChecklistRun(data,selected,now.getTime()) as Run|null):null;
  const selectedProgress=selected?checklistProgress(selectedRun,selected):null,selectedKind=selected?checklistSituationKind(selected.id) as SituationKind|null:null;
  const selectedOutcomes=checklistOutcomeCounts(selectedRun,life.values,tasks,{ready:life.ready,conflicts:life.conflicts,at:now.getTime()});
  const selectedSituationView=selectedRun?.context?checklistSituationView(selectedRun.context,life.values,now.getTime(),life.conflicts,life.ready):null;
  const selectedTarget=selectedSituationView?selectedSituationView.actions[0]||null:selected?checklistToolTarget(selected):null;
  const selectedBlocker=selectedSituationView?selectedSituationView.changed?'Dữ liệu liên kết đã đổi. Kết quả này phản ánh lượt trước; cần kiểm tra lại dữ liệu mới.':!['live','manual'].includes(selectedSituationView.state)?selectedSituationView.sourceNote:checklistRunIsComplete(selectedRun)&&selectedSituationView.gaps.length?'Dữ liệu của phiếu còn '+selectedSituationView.gaps.length+' điều cần xem lại. Đối chiếu phần thông tin còn thiếu trước khi dùng kết quả lượt này.':undefined:undefined;
  const SelectedIcon=selected?.kind==='event'?CalendarDays:selected?.kind==='reminder'?Bell:groupIcons[selected?.group||'']||ListChecks;
  const ensureRun=(t:Template)=>{
    const at=Date.now(),context=editableContext(t),existing=currentChecklistRun(dataRef.current,t,at,context) as Run|null;
    if(existing)return existing;
    const runId='run-'+createRecordId();
    if(!persist(previous=>ensureChecklistRun(previous,t,at,runId,context) as ChecklistState))return null;
    return dataRef.current.runs.find(r=>r.id===runId)||null;
  };
  const beginAction=(t:Template,itemId:string,replace=false)=>{
    const action=checklistActionSpec(selectedRun?.items.find(item=>item.id===itemId)||t.items.find(item=>item.id===itemId));if(!action||!loaded||!life.ready)return;
    const checkpoint=outcomeCheckpoint.current;
    if(checkpoint&&checkpoint.runId===selectedRun?.id&&checkpoint.itemId===itemId){setActionError('');setActionEdit({itemId,runId:checkpoint.runId,baseline:checklistActionBaseline(action.kind,life.values,tasks)});return;}
    if(storagePending){setToast('Lưu lại lượt checklist trước khi thêm kết quả vào công cụ.');return;}
    const run=ensureRun(t);if(!run)return;
    const item=run.items.find(i=>i.id===itemId);
    if(!replace&&item?.outcome&&!action.multiple&&action.kind!=='packing'){visitTool(checklistOutcomeTarget(item.outcome!,item.outcome!.targets[0],tasks),toolSource(t,run));return;}
    setActionError('');setActionEdit({itemId,runId:run.id,baseline:checklistActionBaseline(action.kind,life.values,tasks),replace});
  };
  const saveMemory=(t:Template,itemId:string,note:string)=>{const run=ensureRun(t);return !!run&&persist(previous=>saveChecklistItemMemory(previous,run.id,itemId,{note},Date.now()) as ChecklistState);};
  const refreshOutcome=(t:Template,itemId:string)=>{
    const run=ensureRun(t),item=run?.items.find(i=>i.id===itemId);if(!run||!item?.outcome)return;
    const view=checklistOutcomeView(item.outcome,life.values,tasks,{ready:life.ready,conflicts:life.conflicts});
    if(view?.state!=='changed')return;
    try{const at=Date.now(),outcome=refreshChecklistOutcome(item.outcome,life.values,tasks,at);if(persist(previous=>saveChecklistItemMemory(previous,run.id,itemId,{outcome},at) as ChecklistState))setToast('Đã ghi nhận dữ liệu hiện tại.');}catch(cause){setToast((cause as Error).message);}
  };
  const saveActionDraft=(draft:ChecklistActionDraft)=>{
    if(!selected||!actionEdit||!life.ready||!loaded)return false;
    const run=dataRef.current.runs.find(r=>r.id===actionEdit.runId&&!r.archived),item=run?.items.find(item=>item.id===actionEdit.itemId),action=checklistActionSpec(item);
    if(!run||!action){setActionError('Lượt checklist đã đổi. Nội dung đang điền vẫn được giữ; mở lại đúng lượt trước khi lưu.');return false;}
    if(action.group!=='tasks'&&life.conflicts[action.group as LifeGroup]){setActionError('Công cụ có hai bản cần lựa chọn. Mở công cụ và chọn bản muốn dùng trước khi lưu.');return false;}
    try{
      const checkpoint=outcomeCheckpoint.current;
      if(checkpoint){
        if(checkpoint.runId!==run.id||checkpoint.itemId!==actionEdit.itemId)throw new Error('Kết quả trước đã lưu trong công cụ. Lưu lại liên kết trước khi thêm kết quả khác.');
        if(!persist(previous=>saveChecklistItemMemory(previous,run.id,actionEdit.itemId,{outcome:checkpoint.outcome},Date.now()) as ChecklistState))throw new Error('Kết quả đã lưu trong công cụ; liên kết Checklist vẫn chưa lưu trên thiết bị. Thử Lưu kết quả lần nữa để ghi liên kết, không tạo thêm bản ghi.');
        setActionEdit(null);setActionError('');setToast('Đã lưu liên kết tới kết quả trong công cụ.');return true;
      }
      const at=Date.now(),prepared=prepareChecklistAction({itemId:actionEdit.itemId,item,runId:run.id,title:run.title,draft,values:life.values,tasks,context:run.context,baseline:actionEdit.baseline,at});
      const outcome=mergeChecklistOutcome(item?.outcome,prepared.outcome,item,actionEdit.replace===true) as ChecklistOutcome;
      const next=saveChecklistItemMemory(dataRef.current,run.id,actionEdit.itemId,{outcome},at) as ChecklistState;
      if(!validChecklistRecord(next)||next===dataRef.current)throw new Error('Chưa đủ chỗ lưu kết quả vào lượt checklist. Xuất bản sao và dọn lượt cũ trước khi lưu.');
      const targetRecords=prepared.group==='tasks'?{'ttl-os-quick-captures':JSON.stringify(prepared.data)}:life.consent[prepared.group as LifeGroup]?{[LIFE_KEYS[prepared.group as LifeGroup]]:JSON.stringify(prepared.data)}:{};
      normalizeRecords({...currentRecords(),...targetRecords,[CHECKLIST_KEY]:JSON.stringify(next)});
      const saved=prepared.group==='tasks'?onTasks?.(prepared.data as PersonalTask[]):life.set(prepared.group as LifeGroup,prepared.data);
      if(!saved)throw new Error('Chưa lưu được trong công cụ. Nội dung đang điền vẫn được giữ; kiểm tra dung lượng hoặc bản dữ liệu đang dùng rồi thử lại.');
      outcomeCheckpoint.current={runId:run.id,itemId:actionEdit.itemId,outcome};
      if(!persist(previous=>saveChecklistItemMemory(previous,run.id,actionEdit.itemId,{outcome},at) as ChecklistState))throw new Error('Kết quả đã lưu trong công cụ; liên kết Checklist vẫn chưa lưu trên thiết bị. Thử Lưu kết quả lần nữa để ghi liên kết, không tạo thêm bản ghi.');
      setActionEdit(null);setActionError('');setToast(outcome.summary);return true;
    }catch(cause){setActionError((cause as Error).message);return false;}
  };
  const status=!loaded?'Đang mở bản đã lưu…':error?'Cần kiểm tra lưu':account.isMember?account.status==='saved'?'Đã lưu vào tài khoản':account.status==='error'||account.status==='conflict'?'Cần kiểm tra đồng bộ':'Đang chờ lưu vào tài khoản':'Lưu trên thiết bị này';
  const timeCategory=['day','week','month'].includes(cadence)?cadence:'all';
  const activeCategory=['schedule','reminder','event'].includes(kind)?'schedule':kind==='survey'?'survey':timeCategory;
  const selectCategory=(id:string)=>{setKind(id==='survey'?'survey':id==='schedule'?'schedule':'all');setCadence(['day','week','month'].includes(id)?id:'all');};
  const selectKind=(value:string)=>{setKind(value);if(['survey','reminder','event'].includes(value))setCadence('all');};
  const extraKind=kind==='checklist'||['reminder','event'].includes(kind);
  const extraFilters=(group!=='Tất cả'?1:0)+(extraKind?1:0);
  const recommendations=loaded&&activeCategory==='all'&&!query.trim()&&!extraFilters?checklistRecommendations(data,filtered,now.getTime(),useHistory,2).map(pick=>({template:find(pick.id)!,reason:pick.reason,runId:pick.runId,focusIds:pick.focusIds||[]})):[];
  const recommendedIds=new Set(recommendations.map(pick=>pick.template.id));
  const library=[...recommendations.map(pick=>pick.template),...filtered.filter(t=>!recommendedIds.has(t.id))];
  const resetFilters=()=>{setGroup('Tất cả');setCadence('all');setKind('all');setQuery('');};
  const dismissChecklist=(afterClose?:()=>void)=>{
    if(detailCloseTimer.current!==null)return;
    setDetailClosing(true);
    const reduced=document.documentElement.dataset.reduceMotion==='true'||window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    detailCloseTimer.current=setTimeout(()=>{detailCloseTimer.current=null;setOpened(null);setConfirm(null);setDetailClosing(false);afterClose?.();},reduced?0:260);
  };
  const closeChecklist=()=>dismissChecklist();
  const toolSource=(template:{id:string},run:Run|null|undefined,view:'detail'|'history'='detail'):ChecklistLocation=>({view,id:template.id,runId:run?.id,scrollTop:(view==='history'?historyScroll.current:detailScroll.current)?.scrollTop||0,...(view==='detail'?{focusIds:[...focusIds]}:{})});
  const visitTool=(target:ChecklistToolTarget,source:ChecklistLocation)=>{
    if(source.view==='history'){setHistory(null);onOpenTool(target,source);}
    else dismissChecklist(()=>onOpenTool(target,source));
  };
  const saveSituation=(draft:SituationDraft)=>{
    if(!selected)return;
    try{
      const context=makeChecklistSituation(selected.id,draft.selected,draft.label,draft.fields,draft.paperIds,situationEditor==='edit'&&selectedRun?.context?.recordKind==='manual'?selectedRun.context.recordId:'situation-'+createRecordId());
      const view=checklistSituationView(context,life.values,Date.now(),life.conflicts,life.ready);
      if(!['live','manual'].includes(view.state))throw new Error('Mở lại dữ liệu liên kết trước khi lưu phiếu. Thông tin đang điền vẫn được giữ.');
      context.fingerprint=view.fingerprint;
      const runId='run-'+createRecordId(),at=Date.now();
      const existing=currentChecklistRun(dataRef.current,selected,at,context);
      if(existing&&(situationEditor==='new'||existing.id!==selectedRun?.id))throw new Error('Việc này đã có phiếu đang dùng. Mở phiếu đó trong Lượt đang dùng để tiếp tục hoặc điều chỉnh.');
      const ok=persist(previous=>{const old=situationEditor==='edit'&&selectedRun?.context?restartChecklist(previous,selected,at,selectedRun.context):previous;return startChecklistContextRun(old,selected,context,at,runId,true) as ChecklistState;});
      if(dataRef.current.runs.some(r=>r.id===runId)){setOpenedRunId(runId);setSituationEditor(null);setSituationError('');if(ok)setToast('Đã lưu phiếu riêng. Dấu tích bắt đầu từ lượt mới.');}
    }catch(cause){setSituationError((cause as Error).message);}
  };
  const refreshSituation=()=>{
    if(!selected||!selectedRun?.context||!selectedSituationView)return;
    if(!['live','manual'].includes(selectedSituationView.state)){setSituationEditor('edit');return;}
    const context={...selectedRun.context,fingerprint:selectedSituationView.fingerprint},runId='run-'+createRecordId();
    const ok=persist(previous=>startChecklistContextRun(previous,selected,context,Date.now(),runId,true) as ChecklistState);if(dataRef.current.runs.some(r=>r.id===runId)){setOpenedRunId(runId);if(ok)setToast('Đã mở lượt mới; phiếu trước vẫn trong Lịch sử.');}
  };
  const previewTransfer=(kind:'packing'|'shopping',titles:string[])=>{
    if(!selected||!selectedRun?.context)return;
    if(!life.ready||life.conflicts[kind]){setToast('Mở công cụ và chọn bản dữ liệu trước khi chuyển danh sách.');return;}
    try{const preview=checklistTransferPreview(kind,life.values,titles,'Checklist · '+selectedRun.context.label);setTransferError('');dismissChecklist(()=>setTransfer({preview,chosen:preview.titles,templateId:selected.id,runId:selectedRun.id}));}catch(cause){setToast((cause as Error).message);}
  };
  const closeTransfer=()=>{if(!transfer)return;const t=find(transfer.templateId),runId=transfer.runId;setTransfer(null);setTransferError('');if(t)openTemplate(t,runId);};
  const saveTransfer=()=>{
    if(!transfer)return;
    try{
      const run=dataRef.current.runs.find(r=>r.id===transfer.runId&&!r.archived);if(!run)throw new Error('Lượt kiểm tra đã đổi. Mở lại đúng lượt trước khi thêm danh sách.');
      const kind=transfer.preview.kind,itemId=kind==='shopping'?'quick-meal-1':'before-appointment-2',action=checklistActionSpec(itemId);
      if(!run.items.some(i=>i.id===itemId)||!action)throw new Error('Mở đúng mục checklist trước khi chuyển danh sách.');
      const checkpoint=outcomeCheckpoint.current;
      if(checkpoint){if(checkpoint.runId!==run.id||checkpoint.itemId!==itemId)throw new Error('Lưu lại liên kết kết quả trước khi thêm danh sách khác.');if(!persist(previous=>saveChecklistItemMemory(previous,run.id,itemId,{outcome:checkpoint.outcome},Date.now()) as ChecklistState))throw new Error('Các món đã lưu trong công cụ. Chỉ liên kết Checklist còn chờ lưu; thử lưu lại để ghi liên kết.');closeTransfer();setToast('Đã giữ liên kết tới các món trong công cụ.');return;}
      const at=Date.now(),next=applyChecklistTransfer(life.values,transfer.preview,transfer.chosen,()=>createRecordId(),at),beforeIds=new Set(life.values[kind].items.map(i=>i.id)),ids=(next as typeof life.values[typeof kind]).items.filter(i=>!beforeIds.has(i.id)).map(i=>i.id),values={...life.values,[kind]:next};
      const receipt=checklistOutcomeFromIds(kind,ids,values,tasks,at,'Đã thêm '+ids.length+' món vào '+(kind==='packing'?'Soạn đồ; chưa xác nhận đã xếp.':'Đi chợ; chưa xác nhận đã mua.'),kind==='packing'?'current':undefined),outcome=mergeChecklistOutcome(run.items.find(i=>i.id===itemId)?.outcome,receipt,itemId) as ChecklistOutcome;
      const checklist=saveChecklistItemMemory(dataRef.current,run.id,itemId,{outcome},at) as ChecklistState;
      if(!validChecklistRecord(checklist))throw new Error('Chưa đủ chỗ để giữ liên kết Checklist. Xuất bản sao và dọn lượt cũ trước khi thêm.');
      normalizeRecords({...currentRecords(),...(life.consent[kind]?{[LIFE_KEYS[kind]]:JSON.stringify(next)}:{}),[CHECKLIST_KEY]:JSON.stringify(checklist)});
      const ok=kind==='packing'?life.set('packing',next as typeof life.values.packing):life.set('shopping',next as typeof life.values.shopping);
      if(!ok)throw new Error('Chưa lưu được danh sách trong công cụ. Các món đang chọn vẫn được giữ.');
      outcomeCheckpoint.current={runId:run.id,itemId,outcome};
      if(!persist(previous=>saveChecklistItemMemory(previous,run.id,itemId,{outcome},at) as ChecklistState))throw new Error('Các món đã lưu trong công cụ. Chỉ liên kết Checklist còn chờ lưu; thử lưu lại để ghi liên kết.');
      closeTransfer();setToast(outcome.summary);
    }catch(cause){setTransferError((cause as Error).message);}
  };
  const reopenHistory=()=>{
    if(!history)return;
    const t=find(history.templateId);if(!t)return;
    const at=Date.now(),running=currentChecklistRun(dataRef.current,t,at);
    if(history.context){
      const existing=currentChecklistRun(dataRef.current,t,at,history.context);
      if(existing){setHistory(null);setConfirm(null);openTemplate(t,existing.id);return;}
      const view=checklistSituationView(history.context,life.values,at,life.conflicts,life.ready),context={...history.context,fingerprint:['live','manual'].includes(view.state)?view.fingerprint:history.context.fingerprint},runId='run-'+createRecordId();
      if(!persist(previous=>startChecklistContextRun(previous,t,context,at,runId) as ChecklistState))return;
      setHistory(null);setConfirm(null);openTemplate(t,runId);return;
    }
    if(checklistRunIsComplete(running)&&!persist(previous=>restartChecklist(previous,t,at) as ChecklistState))return;
    setHistory(null);setConfirm(null);openTemplate(t);
  };

  return <section className="home-checklist" aria-label="Checklist đời sống">
    <header className="utilities-heading ck-heading"><div ref={heading}><p>Theo dõi tiến độ</p><h2>Checklist</h2></div><div className="ck-heading-actions" data-widget-control><button className="ck-icon" title="Checklist của bạn" aria-label="Checklist của bạn" aria-haspopup="dialog" aria-expanded={panel==='personal'} onClick={()=>setPanel('personal')}><History size={20} strokeWidth={1.8}/></button><button className="ck-icon ck-create-button" title="Tạo danh sách riêng" aria-label="Tạo danh sách riêng" aria-haspopup="dialog" disabled={!loaded} onClick={()=>newEditor()}><Plus size={21} strokeWidth={1.8}/></button></div></header>
    <div className="ck-category-rail" data-fade-start={categoryEdges.start} data-fade-end={categoryEdges.end} data-widget-control><nav ref={categoryRail} className="ck-category-tabs" aria-label="Danh mục nội dung">{categoryFilters.map(({id,label})=><button key={id} aria-pressed={activeCategory===id} onClick={()=>selectCategory(id)}>{label}</button>)}</nav></div>
    <div className="ck-search-row"><label className="ck-search"><Search size={18}/><input aria-label="Tìm trong thư viện Checklist" placeholder="Tìm nội dung cần mở…" value={query} maxLength={100} onChange={e=>setQuery(e.target.value)}/>{query&&<button aria-label="Xóa tìm kiếm checklist" onClick={()=>setQuery('')}><X size={16}/></button>}</label><button className="ck-filter-button" aria-label="Lọc thư viện checklist" aria-pressed={!!extraFilters} onClick={()=>setPanel('filters')}><SlidersHorizontal size={19}/>{extraFilters>0&&<span>{extraFilters}</span>}</button></div>
    <span className="ck-result-status" role="status" aria-atomic="true">{filtered.length} nội dung phù hợp</span>
    {extraFilters>0&&<div className="ck-active-filters"><span>{[group!=='Tất cả'?group:'',kind==='checklist'?'Checklist':kind==='reminder'?'Nhắc nhở':kind==='event'?'Sự kiện':''].filter(Boolean).join(' · ')}</span><button onClick={()=>{setGroup('Tất cả');selectCategory(activeCategory);}}>Bỏ lọc</button></div>}
    {error&&<p className="ck-error" role="alert">{error}</p>}
    <div className="ck-catalog-grid">{[0,1].map(column=><div className="ck-catalog-column" key={column}>{library.filter((_,index)=>index%2===column).map(card)}</div>)}</div>
    {!filtered.length&&<div className="ck-empty"><Search size={26}/><h3>Chưa có nội dung khớp</h3><p>Thử từ ngắn hơn, bỏ lọc hoặc xem các lượt trong Lịch sử.</p><button className="ck-secondary" onClick={resetFilters}>Xem toàn bộ thư viện</button></div>}
    <div className="ck-library-bottom"><span>{account.isMember?<CloudCheck size={15}/>:<LockKeyhole size={14}/>}<span>{status}</span></span><button onClick={()=>setPanel('personal')}><History size={15}/>Lịch sử</button></div>
    <div className="ck-custom-invitation"><span>Chưa có mẫu đúng việc bạn cần?</span><button disabled={!loaded} onClick={()=>newEditor()}>Tạo danh sách riêng</button></div>
    <section className="ck-tools" aria-label="Công cụ đời sống"><div className="ck-section-heading"><div><p>MỞ ĐÚNG THỨ ĐANG CẦN</p><h3>Công cụ đời sống</h3></div><SlidersHorizontal size={21}/></div>{children}</section>
    <p className="ck-page-footer">Làm tới đâu, giữ tới đó.</p>

    {panel==='filters'&&<LifeDialog title="Lọc thư viện" initialFocus="panel" className="ck-filter-dialog" onClose={()=>setPanel(null)}><div className="ck-dialog ck-filter-sheet">
      <fieldset><legend>Chủ đề</legend><div className="ck-chips">{['Tất cả',...CHECKLIST_GROUPS].map(g=>{const Icon=groupIcons[g]||LayoutGrid;return <button key={g} aria-pressed={g===group} onClick={()=>setGroup(g)}><Icon size={18} strokeWidth={1.8} aria-hidden="true"/><span>{g}</span></button>;})}</div></fieldset>
      <fieldset><legend>Loại nội dung</legend><div className="ck-chips">{kindFilters.map(({value,label,icon:Icon})=><button key={value} aria-pressed={kind===value} onClick={()=>selectKind(value)}><Icon size={18} strokeWidth={1.8} aria-hidden="true"/><span>{label}</span></button>)}</div></fieldset>
      <div className="ck-dialog-actions"><button className="ck-primary" onClick={()=>setPanel(null)}>Xem {filtered.length} mẫu</button><button className="ck-text-button" onClick={resetFilters}>Đặt lại bộ lọc</button></div>
    </div></LifeDialog>}
    {panel==='personal'&&<LifeDialog title="Checklist của bạn" initialFocus="panel" className="ck-personal-dialog" onClose={()=>setPanel(null)}><div className="ck-dialog ck-personal-sheet">
      <ChecklistHistoryBrowser state={data} at={now.getTime()} onSelect={run=>openSavedRun(run.id)} savedTemplates={savedTemplates} renderSaved={id=>{const template=find(id);return template?card(template):null;}} onBrowseLibrary={()=>{resetFilters();setPanel(null);}}/>
      {error&&<p className="ck-error" role="alert">{error}</p>}{storagePending&&<button className="ck-secondary ck-full" onClick={()=>persist(previous=>previous)}>Thử lưu lại trên thiết bị</button>}
    </div></LifeDialog>}
    {selected&&selectedProgress&&<LifeDialog key={selected.id} title={selected.title} onClose={closeChecklist} initialFocus="panel" presentation="card" closing={detailClosing} className={'ck-expanded-card ck-card ck-illustrated ck-'+selected.style}>
      <header className="ck-expanded-topbar"><span className="ck-card-glyph"><SelectedIcon size={20} strokeWidth={1.8}/></span><span>{kindLabels[selected.kind||'checklist']}</span><div><button className="ck-icon" aria-label={'Lưu vào bộ sưu tập: '+selected.title} onClick={()=>{const source:CollectionSource={kind:'checklist',refId:selected.id,runId:selectedRun?.id||'',title:selected.title};dismissChecklist(()=>setCollectionSource(source));}}><FolderPlus size={18}/></button>{savedButton(selected)}<button className="ck-icon ck-expanded-close" aria-label="Đóng nội dung" onClick={closeChecklist}><X size={21}/></button></div></header>
      <div className="ck-expanded-scroll" ref={node=>{detailScroll.current=node;if(node&&resumeScroll.current?.view==='detail'){node.scrollTop=resumeScroll.current.top;resumeScroll.current=null;}}}>
        <div className="ck-expanded-intro" data-art-theme={cardVisual(selected).theme}>
          <ChecklistArt template={selected}/>
          <span className="ck-card-category">{selected.group} · {CHECKLIST_CADENCES[selected.cadence]}</span><h3>{selected.title}</h3><p>{selected.description}</p>
        </div>
        {selectedKind&&<ChecklistSituationSwitcher kind={selectedKind} runs={selectedRuns.filter(run=>run.context)} runId={openedRunId} onSelect={id=>{setOpenedRunId(id);setSituationEditor(null);setSituationError('');setFocusIds([]);}} onCreate={()=>{setSituationEditor('new');setSituationError('');}}/>}
        {situationEditor&&selectedKind?<ChecklistSituationEditor key={selected.id+':'+situationEditor+':'+(selectedRun?.id||'new')} kind={selectedKind} options={life.ready?checklistSituationOptions(selected.id,life.values,now.getTime(),life.conflicts):[]} initial={situationEditor==='edit'?selectedRun?.context:undefined} papers={life.ready&&!life.conflicts.papers?life.values.papers.items.filter(p=>!p.archived):[]} disabled={!loaded||!life.ready} error={situationError||error} storageLabel={account.isMember?'vào tài khoản hiện tại':'trên thiết bị này'} onCancel={()=>setSituationEditor(null)} onSave={saveSituation}/>:<>
        {selectedRun?.context&&selectedSituationView&&<ChecklistSituationData context={selectedRun.context} view={selectedSituationView} onOpen={target=>visitTool(target,toolSource(selected,selectedRun))} onRefresh={refreshSituation} onEdit={()=>{setSituationEditor('edit');setSituationError('');}} onTransfer={previewTransfer}/>}
        <div className="ck-expanded-progress" data-pending={selectedProgress.needsAction+selectedProgress.waiting>0||undefined}><div className="ck-detail-count"><span>{selected.kind==='survey'?<MessageCircle size={17}/>:<ListChecks size={17}/>}<b>{selectedProgress.reviewed}/{selectedProgress.total}</b> {selected.kind==='survey'?'câu đã trả lời':'mục đã xem'}</span>{selected.minutes>0&&<small>~{selected.minutes} phút</small>}</div><div className="ck-progress-track" role="progressbar" aria-label={selected.kind==='survey'?'Tiến độ trả lời':'Tiến độ checklist'} aria-valuemin={0} aria-valuemax={selectedProgress.total} aria-valuenow={selectedProgress.reviewed} aria-valuetext={checklistReviewLabel(selectedRun,selected)}><span style={{width:(selectedProgress.reviewed/selectedProgress.total*100)+'%'}}/></div>{(selectedProgress.needsAction+selectedProgress.waiting+selectedProgress.skipped)>0&&<p className="ck-progress-status">{checklistReviewLabel(selectedRun,selected).split(' · ').slice(1).join(' · ')}</p>}</div>
        {useHistory&&focusIds.length>0&&<p className="ck-focus-reason">Theo câu bạn chọn “Chưa”, các mục liên quan được đánh dấu bên dưới để dễ tìm.</p>}
        <div className="ck-detail-items">{(selectedRun?.items||selected.items).map((item:Item,i:number)=>selected.kind==='survey'?surveyRow(selected,item,i):<div key={item.id} id={'ck-item-'+item.id} className="ck-focused-item" data-focus={useHistory&&focusIds.includes(item.id)||undefined}>{useHistory&&focusIds.includes(item.id)&&<span className="ck-focus-tag">Từ câu trả lời của bạn</span>}{row(selected,item)}</div>)}</div>
        {selected.kind==='survey'&&selectedRun&&<SurveyAnswerStats counts={surveyAnswerCounts(selectedRun)}/>}
        {selected.kind==='survey'&&selectedRun&&<ChecklistSurveySteps run={selectedRun} enabled={useHistory} onSelect={step=>{const t=find(step.templateId);if(t)dismissChecklist(()=>openTemplate(t,null,step.focusIds));}}/>}
        {selectedRun&&<ChecklistReviewResult run={selectedRun} template={selected} outcomes={selectedOutcomes} onAction={itemId=>beginAction(selected,itemId)} onOpen={target=>visitTool(target,toolSource(selected,selectedRun))} blocker={selectedBlocker} resolveTool={selectedRun.context&&selectedSituationView?itemId=>checklistSituationTool(selectedRun.context!,selectedSituationView,itemId):undefined}/>}
        {selectedRun&&selectedProgress.reviewed>0&&<ChecklistBenefitEditor key={selectedRun.id} run={selectedRun} disabled={!loaded} onSave={feedback=>saveBenefit(selectedRun.id,feedback)} onClear={()=>saveBenefit(selectedRun.id,null)}/>}
      <p className="ck-caption">{selected.kind==='survey'?'Trả lời đủ chỉ kết thúc phần khảo sát. Các câu “Chưa” vẫn có bước tiếp theo; “Không áp dụng” được ghi riêng.':'Dấu tích ghi nhận điều bạn đã kiểm tra. Các mục cần chọn hoặc ghi có nút lưu kết quả vào công cụ; việc thực tế còn chờ được theo dõi riêng.'}</p>
      <ChecklistAnalysis key={owner+':'+(selectedRun?.id||selected.id)} templateId={selected.id} run={selectedRun} ready={loaded&&!storagePending&&!error} onChat={onChecklistChat?attachment=>{
        const current=dataRef.current.runs.find(run=>run.id===attachment.runId);
        if(!active||!loaded||storagePending||error||!current||current.archived||current.updatedAt!==attachment.updatedAt){setToast('Checklist đã thay đổi. Mở lại phần phân tích trước khi chuyển vào chat.');return false;}
        return onChecklistChat(attachment,toolSource(selected,current),owner);
      }:undefined} options={<details className="ck-detail-options"><summary><MoreHorizontal size={18}/><span>Tùy chọn khác</span></summary>
        <button className="ck-text-button" onClick={()=>dismissChecklist(()=>newEditor(selected,selected.id.startsWith('custom-')))}><Plus size={16}/>{selected.id.startsWith('custom-')?'Chỉnh danh sách riêng':'Điều chỉnh thành bản riêng'}</button>
        {selectedRun&&<button className="ck-text-button" onClick={event=>{event.currentTarget.closest('details')?.removeAttribute('open');setConfirm({kind:'restart',id:selected.id});}}><RefreshCw size={16}/>Làm mới lại</button>}
        {selected.id.startsWith('custom-')&&<button className="ck-text-button ck-danger" onClick={()=>setConfirm({kind:'remove',id:selected.id})}><Trash2 size={16}/>Xóa mẫu riêng</button>}
      </details>}/>
      <p className="ck-caption">{selected.cadence==='once'?'Dùng lại khi cần bằng cách mở lượt mới.':'Mỗi '+(selected.cadence==='day'?'ngày':selected.cadence==='week'?'tuần':'tháng')+' có một lượt riêng. Lượt trước vẫn trong Lịch sử.'}</p>
      {confirm?.kind==='restart'&&confirm.id===selected.id&&<div ref={restartConfirm} className="ck-confirm" role="group" aria-label="Xác nhận làm mới checklist"><p>Lượt hiện tại sẽ được cất vào lịch sử. Lượt mới bắt đầu với các mục chưa kiểm tra.</p><div><button className="ck-secondary" onClick={()=>setConfirm(null)}>Giữ lượt này</button><button className="ck-primary" onClick={()=>{if(selectedRun?.context){refreshSituation();setConfirm(null);}else if(persist(previous=>restartChecklist(previous,selected,Date.now()) as ChecklistState)){setConfirm(null);setOpenedRunId(null);setToast('Đã cất lượt cũ. Bạn có thể bắt đầu lại.');}}}>Mở lượt mới</button></div></div>}
      {confirm?.kind==='remove'&&confirm.id===selected.id&&<div className="ck-confirm"><p>Xóa mẫu riêng và bỏ ghim. Các lượt đã ghi vẫn ở lịch sử.</p><div><button className="ck-secondary" onClick={()=>setConfirm(null)}>Giữ mẫu</button><button className="ck-primary" onClick={()=>dismissChecklist(()=>{persist(previous=>({...previous,updatedAt:Date.now(),custom:previous.custom.filter(t=>t.id!==selected.id),saved:previous.saved.filter(id=>id!==selected.id)}));})}>Xóa mẫu</button></div></div>}
      {error&&<p className="ck-error" role="alert">{error}</p>}{storagePending&&<button className="ck-secondary ck-full" onClick={()=>{if(persist(previous=>previous))setToast('Đã lưu lại phiếu và dấu tích trên thiết bị.');}}>Thử lưu lại</button>}
      </>}
      </div>
      {!situationEditor&&<div className="ck-expanded-actions"><button className="ck-primary" onClick={closeChecklist}>{checklistRunIsReviewed(selectedRun)?<CheckCheck size={18}/>:<Check size={18}/>}{selectedBlocker||selectedOutcomes.unresolved?'Đóng · Tiếp tục sau':checklistRunIsReviewed(selectedRun)?selected.kind==='survey'?'Đóng · Đã trả lời':'Đóng · Đã ghi nhận':'Đóng · Tiếp tục sau'}</button>{selectedTarget&&<button className="ck-secondary" onClick={()=>visitTool(selectedTarget,toolSource(selected,selectedRun))}>Mở {selectedTarget.label}</button>}</div>}
    </LifeDialog>}
    {editor&&<LifeDialog title={editor.id?'Chỉnh danh sách riêng':'Tạo danh sách riêng'} onClose={()=>setEditor(null)}><form className="ck-dialog ck-editor" onSubmit={e=>{e.preventDefault();saveEditor();}}>
      <label>Tên danh sách<input value={editor.title} onChange={e=>setEditor({...editor,title:e.target.value})} maxLength={80} placeholder="Ví dụ: Chuẩn bị đi làm" autoFocus/></label>
      <ChecklistSelect label="Loại nội dung" value={editor.kind} onChange={kind=>setEditor({...editor,kind:kind as Kind})} options={[{value:'checklist',label:'Checklist đánh dấu'},{value:'survey',label:'Khảo sát Có / Chưa / Không áp dụng'},{value:'reminder',label:'Nhắc nhở để kiểm tra lại'},{value:'event',label:'Chuẩn bị cho sự kiện'}]}/>
      <ChecklistSelect label="Dùng lúc nào?" value={editor.cadence} onChange={cadence=>setEditor({...editor,cadence:cadence as Cadence})} options={Object.entries(CHECKLIST_CADENCES).map(([value,label])=>({value,label}))}/>
      <label>{editor.kind==='survey'?'Các câu hỏi, mỗi dòng một câu':'Các mục, mỗi dòng một việc'}<textarea rows={5} maxLength={3300} value={editor.lines} onChange={event=>{const lines=event.target.value;setEditor(previous=>previous?{...previous,lines,items:reconcileChecklistDraftItems(previous.items,lines,()=>createRecordId())}:null);}} placeholder={'Chìa khóa trong túi\nKiểm tra giờ hẹn\nMang tài liệu cần dùng'}/></label>
      {editor.kind!=='survey'&&<ChecklistCustomOutputs items={editor.items} onChange={(key,action)=>setEditor(previous=>previous?{...previous,items:previous.items.map(item=>item.key===key?{...item,action}:item)}:null)}/>}
      <fieldset className="ck-paper-picker"><legend>Kiểu trình bày</legend>{styleChoices.map(([style,label])=><button key={style} type="button" className={'ck-'+style} aria-pressed={editor.style===style} onClick={()=>setEditor({...editor,style})}>{label}{editor.style===style&&<Check size={15}/>}</button>)}</fieldset>
      <p className="ck-caption">{account.isMember?'Danh sách và tiến độ được lưu vào tài khoản hiện tại.':'Danh sách và tiến độ được lưu trên thiết bị này.'}</p>{(editorError||error)&&<p className="ck-error" role="alert">{editorError||error}</p>}<button type="submit" className="ck-primary ck-full">{editor.id?'Lưu thay đổi':'Lưu danh sách riêng'}</button>
    </form></LifeDialog>}
    {history&&<LifeDialog title="Một lượt đã lưu" onClose={()=>{setHistory(null);setConfirm(null);}}><div className="ck-dialog" ref={node=>{historyScroll.current=node?.closest<HTMLElement>('.life-editor')||null;if(historyScroll.current&&resumeScroll.current?.view==='history'){historyScroll.current.scrollTop=resumeScroll.current.top;resumeScroll.current=null;}}}>
      <article className="ck-detail-paper ck-card"><span className="ck-eyebrow">{checklistPeriodLabel(history)}{checklistRunIsReviewed(history)?history.kind==='survey'?' · Đã trả lời':' · Đã kiểm tra':''}</span><h3>{history.title}</h3><ChecklistReviewSnapshot run={history}/>{history.context&&<ChecklistSituationNotes context={history.context}/>}</article>
      {history.items.filter(item=>item.outcome).map(item=><section className="ck-history-outcome" key={item.id}><h4>{item.label}</h4><ChecklistOutcomeReceipt outcome={item.outcome!} values={life.values} tasks={tasks} ready={life.ready} conflicts={life.conflicts} readOnly onOpen={target=>visitTool(target,toolSource({id:history.templateId},history,'history'))}/></section>)}
      {history.kind==='survey'&&<SurveyAnswerStats counts={surveyAnswerCounts(history)}/>}
      <p className="ck-caption">{checklistHistoryDate(history)} · Bản ghi của riêng lượt này, giữ nguyên câu trả lời, dấu tích và trạng thái.</p>
      <ChecklistSurveySteps run={history} enabled={useHistory} onSelect={step=>{const t=find(step.templateId);if(t){setHistory(null);setConfirm(null);openTemplate(t,null,step.focusIds);}}}/>
      <ChecklistBenefitEditor key={history.id} run={history} disabled={!loaded} onSave={feedback=>saveBenefit(history.id,feedback)} onClear={()=>saveBenefit(history.id,null)}/>
      {find(history.templateId)&&<button className="ck-secondary ck-full" onClick={reopenHistory}><RefreshCw size={17}/>{history.context?'Mở lại phiếu này':'Dùng lại mẫu này'}</button>}
      <button className="ck-text-button" onClick={()=>{setHistory(null);setConfirm(null);setPanel('personal');}}><History size={16}/>Trở về lịch sử</button>
      <button className="ck-text-button ck-danger" onClick={()=>setConfirm({kind:'history',id:history.id})}><Trash2 size={16}/>Xóa lượt này</button>
      {confirm?.kind==='history'&&<div className="ck-confirm"><p>Xóa bản ghi và ghi nhận lợi ích của riêng lượt này? Xuất bản sao trước nếu bạn muốn giữ để tra cứu lâu dài.</p><div><button className="ck-secondary" onClick={()=>setConfirm(null)}>Giữ bản ghi</button><button className="ck-secondary" onClick={exportChecklists}><Download size={16}/>Xuất bản sao trước</button><button className="ck-primary" onClick={()=>{if(persist(previous=>({...previous,updatedAt:Date.now(),runs:previous.runs.filter(r=>r.id!==history.id)}))){setHistory(null);setConfirm(null);}}}>Xóa lượt</button></div></div>}
      {error&&<p className="ck-error" role="alert">{error}</p>}{storagePending&&<button className="ck-secondary ck-full" onClick={()=>persist(previous=>previous)}>Thử lưu lại trên thiết bị</button>}
    </div></LifeDialog>}
    {transfer&&<LifeDialog title={transfer.preview.kind==='packing'?'Xem trước đồ cần mang':'Xem trước món cần mua'} onClose={closeTransfer}><ChecklistTransferPreview preview={transfer.preview} chosen={transfer.chosen} error={transferError||life.localError} disabled={!life.ready||!!life.conflicts[transfer.preview.kind]} onChoose={(title,checked)=>setTransfer(previous=>previous?{...previous,chosen:checked?[...previous.chosen,title]:previous.chosen.filter(t=>t!==title)}:null)} onConfirm={saveTransfer} onCancel={closeTransfer}/></LifeDialog>}
    {collectionSource&&<SaveToCollection source={collectionSource} onSaved={folder=>setToast('Đã lưu vào '+folder.name+'.')} onClose={()=>{const source=collectionSource;setCollectionSource(null);const template=find(source.refId!);if(template)openTemplate(template,source.runId||null);}}/>}
    {toast&&<div className="ck-toast" role="status"><Check size={17}/>{toast}</div>}
  </section>;
}
