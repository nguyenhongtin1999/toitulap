'use client';
import {homeAppActionLabel} from '../lib/app-names.mjs';
import {useEffect,useMemo,useRef,useState,type ReactNode} from 'react';
import {createPortal} from 'react-dom';
import {ArrowRight,ArrowUpRight,Backpack,Bell,Bird,Bus,CalendarDays,CheckCheck,Check,ChevronDown,ChevronRight,Compass,Copy,Database,FileText,HeartPulse,History,House,LayoutGrid,Lightbulb,ListTodo,MessageCircle,Music2,Plus,ReceiptText,RefreshCw,Search,ShieldCheck,ShieldAlert,Shirt,ShoppingBasket,Smile,Sun,Timer,UserRound,Users,Utensils,WalletCards,Sparkle,Settings,type LucideIcon} from 'lucide-react';
import {LifeDialog} from './life-dialog';
import {ChecklistChatCard} from './checklist-chat-card';
import {ASSISTANT_APPS,ASSISTANT_GROUPS,ASSISTANT_MODES,ASSISTANT_SCOPES,assistantApp} from '../lib/assistant-catalog.mjs';
import {assistantSuggestions} from '../lib/assistant-context.mjs';
import {assistantRecordSelection,assistantThreadContext} from '../lib/assistant-conversation.mjs';
import {coachToolGroups,coachToolStatus} from '../lib/coach-tools.mjs';
import {coachStartSuggestions,coachTryPrompts} from '../lib/coach-start.mjs';
import {coachDayLabel,coachGreeting} from '../lib/coach-greeting.mjs';
import {coachSourceReferences} from '../lib/coach-sources.mjs';
import type {AssistantAction,AssistantChoice,AssistantContext,AssistantDetail,AssistantMessage,AssistantPreferences,AssistantProgress,AssistantScope,AssistantSuggestion} from '../lib/assistant-types';

const icons:Record<string,LucideIcon>={backpack:Backpack,bell:Bell,bird:Bird,bus:Bus,calendar:CalendarDays,check:CheckCheck,compass:Compass,database:Database,file:FileText,heart:HeartPulse,history:History,house:House,grid:LayoutGrid,lightbulb:Lightbulb,list:ListTodo,message:MessageCircle,music:Music2,receipt:ReceiptText,search:Search,settings:Settings,shield:ShieldAlert,shirt:Shirt,basket:ShoppingBasket,smile:Smile,sun:Sun,timer:Timer,user:UserRound,users:Users,meal:Utensils,wallet:WalletCards,sparkles:Sparkle};
const Icon=({name,size=20}:{name:string;size?:number})=>{const Glyph=icons[name]||Sparkle;return <Glyph size={size} strokeWidth={2} aria-hidden="true"/>;};
export type CoachWorkspaceView={dataOpen:boolean;connectionsOpen:boolean;modesOpen:boolean;appQuery:string;appGroup:string;openAnswerIds?:number[];openSourceIds?:number[];toolsScrollTop?:number;suggestionsOpen?:boolean};
type Props={startComposerHost?:(host:HTMLDivElement|null)=>void;context:AssistantContext;messages:AssistantMessage[];mode:string;onMode:(mode:string)=>void;onSend:(text:string,fromMessageId?:number,selectedChoice?:number)=>void;onOpen:(action:AssistantAction)=>void;onPreferences:(value:AssistantPreferences)=>void;onHistory:()=>void;onNew:()=>void;activeQuickId:number|null;onQuick:(id:number)=>void;renderDraft:(message:AssistantMessage)=>ReactNode;renderAppIcon?:(id:string)=>ReactNode;notify:(text:string)=>void;initialView?:CoachWorkspaceView;onViewChange?:(view:CoachWorkspaceView)=>void;toolbarHost?:HTMLElement|null;contextHost?:HTMLElement|null};

const distinctActions=(message:AssistantMessage)=>[...(message.detail?.actions||[]),...(message.action?[message.action]:[])].filter((action,index,list)=>list.findIndex(item=>item.appId===action.appId&&item.destination===action.destination&&item.variant===action.variant&&item.recordId===action.recordId&&item.recordKind===action.recordKind&&item.incidentId===action.incidentId)===index);
// Flat tinted tiles for app icons, matching the start list and answer choices.
const ICON_TONES:Record<string,string>={wallet:'mint',receipt:'mint',meal:'coral',basket:'coral',backpack:'violet',shirt:'violet',bus:'violet',history:'violet',list:'blue',check:'blue',calendar:'blue',timer:'blue',message:'blue',users:'blue',file:'blue',heart:'pink',smile:'pink',music:'pink',shield:'coral'};
const iconTone=(icon?:string)=>ICON_TONES[icon||'']||'yellow';
const answerDate=new Intl.DateTimeFormat('vi-VN',{timeZone:'Asia/Ho_Chi_Minh',day:'2-digit',month:'2-digit',year:'numeric',hour:'2-digit',minute:'2-digit'});
const answerTime=new Intl.DateTimeFormat('vi-VN',{timeZone:'Asia/Ho_Chi_Minh',hour:'2-digit',minute:'2-digit'});

export function CoachAnswerSources({id,detail,context,open,onToggle,onOpen,onRefresh}:{id:number;detail:AssistantDetail;context:AssistantContext;open:boolean;onToggle:(open:boolean)=>void;onOpen:(action:AssistantAction)=>void;onRefresh?:()=>void}){
 const references=coachSourceReferences(detail.sourceIds,context);
 if(!references.length)return null;
 return <details className="cg-answer-sources" data-answer-sources={id} open={open} onToggle={event=>onToggle(event.currentTarget.open)}>
  <summary><Database size={15} aria-hidden="true"/><span>Nguồn tham chiếu · {references.length}</span><ChevronDown size={14} aria-hidden="true"/><time dateTime={new Date(detail.at).toISOString()} aria-label={'Trả lời lúc '+answerDate.format(detail.at)}>{answerTime.format(detail.at)}</time></summary>
  <div className="cg-answer-source-body">
   <p className="cg-source-answer-date">Trả lời lúc {answerDate.format(detail.at)}</p>
   <p className="cg-source-explanation">Danh sách nguồn được lưu cùng câu trả lời. Trạng thái dưới đây là hiện tại; bản ghi có thể đã thay đổi từ lúc trả lời.</p>
   <h4>Trạng thái hiện tại</h4>
   <div className="cg-answer-source-list">{references.map(({app,state,label,note})=><button type="button" key={app.id} data-reference-id={app.id} data-source-state={state||undefined} onClick={()=>onOpen(app.action)}><span className="cg-source-icon"><Icon name={app.icon} size={18}/></span><span className="cg-source-copy"><span className="cg-source-heading"><strong>{app.title}</strong><span>{label}</span></span><small>{note}</small><span className="cg-source-open">{app.action.label}</span></span></button>)}</div>
   {onRefresh&&<button type="button" className="cg-source-refresh" disabled={!context.ready} onClick={onRefresh}><RefreshCw size={16} aria-hidden="true"/>Cập nhật câu trả lời này</button>}
  </div>
 </details>;
}

export function CoachEarlierAnswer({message,open,onToggle,children}:{message:AssistantMessage;open:boolean;onToggle:(open:boolean)=>void;children:ReactNode}){
 const title=message.detail?.title||'Câu trả lời trước';
 return <details className="cg-earlier-answer" data-earlier-answer={message.id} open={open} onToggle={event=>onToggle(event.currentTarget.open)}>
  <summary aria-label={(open?'Thu gọn':'Xem lại')+' câu trả lời: '+title}><span className="cg-earlier-icon"><MessageCircle size={19} aria-hidden="true"/></span><span className="cg-earlier-copy"><strong>{title}</strong><span className="cg-earlier-meta"><span>{open?'Thu gọn':'Xem lại'}</span>{message.detail&&<time dateTime={new Date(message.detail.at).toISOString()}>{answerDate.format(message.detail.at)}</time>}</span></span><ChevronDown size={18} aria-hidden="true"/></summary>
  <div className="cg-earlier-body">{children}</div>
 </details>;
}

export function CoachAnswerProgress({progress}:{progress:AssistantProgress}){
 const percent=progress.total>0?Math.max(0,Math.min(100,progress.done/progress.total*100)):0;
 return <aside className="cg-answer-progress"><div><span><CheckCheck size={18} aria-hidden="true"/>Tiến độ đã lưu</span><strong>{progress.done}/{progress.total}</strong></div><p>{progress.label}</p><div className="cg-progress-track" role="progressbar" aria-label={'Tiến độ '+progress.label} aria-valuemin={0} aria-valuemax={progress.total} aria-valuenow={progress.done} aria-valuetext={progress.done+' trên '+progress.total+' bước đã đánh dấu'}><span style={{width:percent+'%'}}/></div><small>{progress.parked?progress.parked+' bước đang tạm cất. ':''}Theo các bước còn giữ trong Việc.</small></aside>;
}

export function CoachAnswerChoices({choices,onOpen,onSelect,selectedIndex,disabled=false,label='Chọn điều phù hợp lúc này'}:{choices:AssistantChoice[];onOpen:(action:AssistantAction)=>void;onSelect?:(index:number)=>void;selectedIndex?:number;disabled?:boolean;label?:string}){
 return <div className="cg-answer-choices" role="group" aria-label={label}>{choices.map((choice,index)=>{
  const app=ASSISTANT_APPS.find(app=>app.id===choice.action.appId||app.id===choice.action.destination);
  const selected=selectedIndex===index;
  const content=<><span className={'cg-choice-icon cg-tone-'+iconTone(app?.icon)}><Icon name={app?.icon||'sparkles'} size={21}/></span><span className="cg-choice-copy"><span className="cg-choice-meta">{app?.title||'Trong app'}{(selected||choice.sourceIds.length>0)&&<small>{selected?<><Check size={13} aria-hidden="true"/>Đã chọn</>:'Từ bản ghi'}</small>}</span><strong>{choice.title}</strong><span className="cg-choice-note">{choice.note}</span>{!onSelect&&<span className="cg-choice-open">{homeAppActionLabel(choice.action)}</span>}</span>{!onSelect&&<span className="cg-choice-pill" aria-hidden="true">{homeAppActionLabel(choice.action).split(' ')[0]}</span>}</>;
  return onSelect?<div key={index} className="cg-record-choice" data-selected={selected||undefined}><div className="cg-answer-choice">{content}</div><div className="cg-choice-actions"><button type="button" className="cg-choice-ask" disabled={disabled} aria-pressed={selected} onClick={()=>onSelect(index)} aria-label={'Hỏi Cò Vàng về '+choice.title+', '+choice.note}><MessageCircle size={17} aria-hidden="true"/>Hỏi Cò Vàng</button><button type="button" className="cg-choice-launch" onClick={()=>onOpen(choice.action)} aria-label={homeAppActionLabel(choice.action)+': '+choice.title+', '+choice.note}>{homeAppActionLabel(choice.action)}</button></div></div>:<button type="button" key={index} className="cg-answer-choice" onClick={()=>onOpen(choice.action)}>{content}</button>;
 })}</div>;
}

export function CoachModeOptions({mode,onMode}:{mode:string;onMode:(mode:string)=>void}){
 return <section id="cg-mode-options" className="cg-mode-content" aria-label="Cách Cò Vàng hỗ trợ"><p className="cg-sheet-caption">Áp dụng cho câu hỏi tiếp theo. Nội dung bạn đang nhập vẫn được giữ.</p><div className="cg-modes" role="group" aria-label="Cách hỗ trợ">{ASSISTANT_MODES.map(item=><button key={item.id} type="button" aria-pressed={mode===item.id} onClick={()=>onMode(item.id)}><span className="cg-mode-icon"><Icon name={item.icon}/></span><span className="cg-mode-copy"><strong>{item.title}</strong><span>{item.note}</span>{mode===item.id&&<span className="cg-mode-selected"><Check size={13} aria-hidden="true"/>Đang chọn</span>}</span></button>)}</div></section>;
}

export function CoachDataPanel({context,onPreferences,onOpen}:{context:AssistantContext;onPreferences:Props['onPreferences'];onOpen:Props['onOpen']}){
 const sources=context.sources.filter(source=>source.scope!==null&&source.id!=='coach'),used=sources.filter(source=>source.state==='ready').length;
 return <section id="cg-data" className="cg-data-panel" aria-label="Dữ liệu Cò Vàng sử dụng">
  <p className="cg-sheet-caption">Bạn chọn điều Cò Vàng biết. {context.ready?used+' phần có bản ghi để tham chiếu trong app.':'Đang mở dữ liệu của bạn…'}</p>
  <div className="cg-scope-list">{ASSISTANT_SCOPES.map(scope=><div key={scope.id}><span><strong>{scope.title}</strong><small>{scope.note}</small></span><button type="button" role="switch" aria-label={'Sử dụng dữ liệu '+scope.title} aria-checked={context.preferences[scope.id as AssistantScope]} onClick={()=>onPreferences({...context.preferences,[scope.id]:!context.preferences[scope.id as AssistantScope]})}><i/></button></div>)}</div>
  <p className="cg-data-caption">Câu trả lời tạo từ dữ liệu được chọn và hướng dẫn có sẵn trong app. Chưa gửi dữ liệu tới dịch vụ AI bên ngoài. Thay đổi này áp dụng cho câu trả lời mới; lịch sử đã lưu vẫn được giữ.</p>
  <details className="cg-sources"><summary>Xem từng nguồn <span>{sources.length}</span></summary><div>{sources.map(source=><button key={source.id} type="button" onClick={()=>onOpen(source.action)} data-source-state={source.state}><span><strong>{source.title}</strong><small>{source.summary}</small></span><span className="cg-source-state">{({ready:'Có dữ liệu',empty:'Chưa ghi',disabled:'Đã tắt',conflict:'Cần chọn bản',unavailable:'Chưa cập nhật',loading:'Đang mở'} as const)[source.state]}</span></button>)}</div></details>
 </section>;
}

export function CoachToolsPanel({context,appQuery,appGroup,onFilter,onOpen,renderAppIcon,scrollTop=0,onScroll,children}:{context:AssistantContext;appQuery:string;appGroup:string;onFilter:(patch:{appQuery?:string;appGroup?:string})=>void;onOpen:Props['onOpen'];renderAppIcon?:Props['renderAppIcon'];scrollTop?:number;onScroll?:(top:number)=>void;children?:ReactNode}){
 const results=useRef<HTMLDivElement>(null),search=useRef<HTMLInputElement>(null);
 const groups=coachToolGroups(appQuery,appGroup),count=groups.reduce((total,group)=>total+group.apps.length,0);
 useEffect(()=>{if(results.current)results.current.scrollTop=scrollTop;},[appQuery,appGroup,scrollTop]);
 return <section ref={results} id="cg-apps" className="cg-connections" aria-label="Công cụ trong Tôi Tự Lập" onScroll={event=>onScroll?.(Math.max(0,event.currentTarget.scrollTop))}>
  <label className="cg-app-search"><Search size={19} aria-hidden="true"/><span className="coach-input-label">Tìm ứng dụng hoặc tình huống</span><input ref={search} type="search" placeholder="Tìm ứng dụng…" value={appQuery} maxLength={120} onChange={event=>onFilter({appQuery:event.target.value})}/></label>
  <label className="cg-group-select"><span>Nhóm</span><select value={appGroup} onChange={event=>onFilter({appGroup:event.target.value})}><option>Tất cả</option>{ASSISTANT_GROUPS.map(group=><option key={group}>{group}</option>)}</select></label>
  <div className="cg-connections-summary"><span role="status" aria-live="polite">{count} công cụ</span>{(appQuery||appGroup!=='Tất cả')&&<button type="button" onClick={()=>{onFilter({appQuery:'',appGroup:'Tất cả'});search.current?.focus();}}>Xóa bộ lọc</button>}</div>
  {!appQuery.trim()&&appGroup==='Tất cả'&&children}
  <div className="cg-app-results" role="region" aria-label="Kết quả tìm công cụ" tabIndex={count?0:undefined}>
   {groups.map(group=><section key={group.name} className="cg-app-group" aria-label={group.name}><h4>{group.name}<span>{group.apps.length}</span></h4><div className="cg-app-grid">{group.apps.map(app=>{
    const source=context.sources.find(source=>source.id===app.id),state=coachToolStatus(source);
    return <button key={app.id} type="button" onClick={()=>onOpen(app.action)} data-app-id={app.id} data-source-state={state?source?.state:undefined}><span className="cg-app-icon">{renderAppIcon?.(app.id)||<Icon name={app.icon}/>}</span><span><strong>{app.title}</strong><small>{app.note}</small>{state&&<span className="cg-app-state"><Icon name={state.icon} size={14}/>{state.label}</span>}</span></button>;
   })}</div></section>)}
   {!count&&<p className="cg-empty" role="status">Chưa tìm thấy trong {appGroup==='Tất cả'?'các công cụ':`nhóm ${appGroup}`}. Thử từ ngắn hơn hoặc xóa bộ lọc.</p>}
  </div>
 </section>;
}

export function CoachWorkspace({startComposerHost,context,messages,mode,onMode,onSend,onOpen,onPreferences,onHistory,onNew,activeQuickId,onQuick,renderDraft,renderAppIcon,notify,initialView,onViewChange,toolbarHost,contextHost}:Props){
 const [view,setView]=useState<CoachWorkspaceView>(()=>initialView||{dataOpen:false,connectionsOpen:false,modesOpen:false,appQuery:'',appGroup:'Tất cả'});
 const {dataOpen,connectionsOpen,modesOpen,appQuery,appGroup}=view;
 const toolScrollRef=useRef(initialView?.toolsScrollTop||0);
 const rememberRef=useRef(onViewChange);rememberRef.current=onViewChange;
 useEffect(()=>{rememberRef.current?.({...view,toolsScrollTop:toolScrollRef.current});},[view]);
 const updateView=(patch:Partial<CoachWorkspaceView>)=>{if(patch.appQuery!==undefined||patch.appGroup!==undefined)toolScrollRef.current=0;setView(current=>({...current,...patch}));};
 const panel=connectionsOpen?'tools':dataOpen?'data':modesOpen?'modes':null;
 const closePanel=()=>updateView({dataOpen:false,connectionsOpen:false,modesOpen:false});
 const openPanel=(next:'tools'|'data'|'modes')=>updateView({dataOpen:next==='data',connectionsOpen:next==='tools',modesOpen:next==='modes'});
 const openFromPanel=(action:AssistantAction)=>{closePanel();onOpen(action);};
 const suggestions=useMemo(()=>{
  const list=assistantSuggestions(context,mode) as AssistantSuggestion[];
  // Recorded concerns lead; quiet-hour choices retain their original order.
  if(mode!=='help'||!context.ready||context.daily?.quiet)return list;
  const first=list.find(item=>context.alerts.some(alert=>alert.id===item.id));
  return first?[first,...list.filter(item=>item.id!==first.id)]:list;
 },[context,mode]);
 const startSuggestions=coachStartSuggestions(suggestions,context);
 const tryPrompts=mode==='help'?coachTryPrompts(context,suggestions):[];
 const dayLabel=coachDayLabel(context.day);
 const turns=messages.filter(message=>message.id!==1),isNew=turns.length===0;
 const thread=assistantThreadContext(messages);
 const currentMode=ASSISTANT_MODES.find(item=>item.id===mode)||ASSISTANT_MODES[0];
 const dataSources=context.sources.filter(source=>source.scope!==null&&source.id!=='coach');
 const used=dataSources.filter(source=>source.state==='ready').length;
 const latest=turns.findLast(message=>message.role==='assistant');
 const setDisclosureOpen=(field:'openAnswerIds'|'openSourceIds',id:number,open:boolean)=>setView(current=>{
  const previous=current[field]||[];
  const ids=previous.filter(value=>turns.some(message=>message.role==='assistant'&&message.id===value));
  const next=open?[...ids.filter(value=>value!==id),id]:ids.filter(value=>value!==id);
  return previous.length===next.length&&previous.every((value,index)=>value===next[index])?current:{...current,[field]:next};
 });
 const setSuggestionsOpen=(open:boolean)=>setView(current=>Boolean(current.suggestionsOpen)===open?current:{...current,suggestionsOpen:open});
 const relatedApps=[...new Set([...(latest?.detail?.sourceIds||[]),...(latest?distinctActions(latest).map(action=>action.appId||action.destination):[])])].flatMap(id=>{const app=assistantApp(id);return app&&app.id!=='coach'?[app]:[];}).slice(0,3);
 const copy=async(message:AssistantMessage)=>{
  const text=[message.detail?.title,message.text,...(message.detail?.steps||[]),...(message.detail?.choices||[]).map(choice=>choice.title+' — '+choice.note)].filter(Boolean).join('\n');
  try{await navigator.clipboard.writeText(text);notify('Đã sao chép câu trả lời');}catch{notify('Chưa sao chép được. Bạn có thể chạm giữ để chọn chữ.');}
 };
 const suggestionCard=(suggestion:AssistantSuggestion,index:number,compact=false)=>{
  const fromData=context.ready&&suggestion.sourceIds.some(id=>context.sources.find(source=>source.id===id)?.state==='ready');
  return <button key={suggestion.id} type="button" className={'cg-suggestion cg-tone-'+suggestion.tone+(compact?' is-compact':index===0?' is-featured':'')} disabled={!context.ready} onClick={()=>onSend(suggestion.prompt)} data-suggestion={suggestion.id}>
   <span className={'cg-suggestion-icon cg-tone-'+iconTone(suggestion.icon)}><Icon name={suggestion.icon} size={22}/></span>
   <span className="cg-suggestion-copy"><span className="cg-suggestion-basis">{fromData?'Từ điều bạn đã lưu':index===0&&!compact?'Gợi ý lúc này':assistantApp(suggestion.sourceIds[0])?.title||'Gợi ý'}</span><strong>{suggestion.title}</strong><span className="cg-suggestion-note">{suggestion.note}</span></span>
   <ChevronRight className="cg-suggestion-chevron" size={18} aria-hidden="true"/>
  </button>;
 };
 const toolbar=<div className="cg-toolbar">
   <button type="button" className="cg-tools-trigger" onClick={()=>openPanel('tools')} aria-label="Tìm công cụ trong ứng dụng" aria-haspopup="dialog" aria-expanded={panel==='tools'} aria-controls={panel==='tools'?'cg-apps':undefined}><LayoutGrid size={18} aria-hidden="true"/><span>Công cụ</span></button>
   <div className="cg-thread-controls"><button id="cg-history-trigger" type="button" onClick={onHistory} aria-label="Xem lịch sử trò chuyện" title="Lịch sử trò chuyện"><History size={20} aria-hidden="true"/></button><button type="button" className="cg-new-thread" onClick={onNew} aria-label="Bắt đầu trò chuyện mới"><Plus size={20} aria-hidden="true"/><span>Chat mới</span></button></div>
  </div>;
 const contextControls=<div className="cg-context-controls" role="group" aria-label="Cho câu hỏi tiếp theo">
   <button type="button" className="cg-mode-trigger" onClick={()=>openPanel('modes')} aria-label={'Đổi cách hỗ trợ: '+currentMode.title} aria-haspopup="dialog" aria-expanded={panel==='modes'} aria-controls={panel==='modes'?'cg-mode-options':undefined}><span className="cg-context-icon"><Icon name={currentMode.icon} size={18}/></span><span className="cg-context-copy"><small>Cách hỗ trợ</small><strong>{currentMode.title}</strong></span><ChevronDown size={15} aria-hidden="true"/></button>
   <button type="button" className="cg-data-trigger" onClick={()=>openPanel('data')} aria-label={'Dữ liệu đang dùng: '+(context.ready?used+' nguồn':'đang mở')} aria-haspopup="dialog" aria-expanded={panel==='data'} aria-controls={panel==='data'?'cg-data':undefined}><span className="cg-context-icon"><ShieldCheck size={18} aria-hidden="true"/></span><span className="cg-context-copy"><small>Dữ liệu đang dùng</small><strong>{context.ready?<>{used}<span className="cg-data-unit"> nguồn</span></>:'Đang mở…'}</strong></span><ChevronDown size={15} aria-hidden="true"/></button>
  </div>;
 return <div className="mini-app-content coach-app coach-workspace">
  {toolbarHost?createPortal(toolbar,toolbarHost):toolbar}
  {panel&&<LifeDialog className={'cg-sheet cg-'+panel+'-sheet'} title={panel==='tools'?'Công cụ':panel==='data'?'Dữ liệu đang dùng':'Cách hỗ trợ'} initialFocus="panel" onClose={closePanel}>
   {panel==='modes'?<><CoachModeOptions mode={mode} onMode={next=>{onMode(next);updateView({dataOpen:false,connectionsOpen:false,modesOpen:false,suggestionsOpen:false});}}/><button type="button" className="cg-mode-data-link" onClick={()=>openPanel('data')}><ShieldCheck size={18} aria-hidden="true"/><span>Dữ liệu Cò Vàng đang dùng</span><strong>{context.ready?used+' nguồn':'Đang mở…'}</strong><ChevronRight size={17} aria-hidden="true"/></button></>:panel==='data'?<CoachDataPanel context={context} onPreferences={onPreferences} onOpen={openFromPanel}/>:<CoachToolsPanel context={context} appQuery={appQuery} appGroup={appGroup} onFilter={updateView} onOpen={openFromPanel} renderAppIcon={renderAppIcon} scrollTop={toolScrollRef.current} onScroll={top=>{toolScrollRef.current=top;rememberRef.current?.({...view,toolsScrollTop:top});}}>
    {(!isNew&&(relatedApps.length||thread&&!thread.previous.quickRequest))?<section className="cg-thread-utilities" aria-label="Liên quan đến chuyện này"><h4>Liên quan đến chuyện này</h4>{!!relatedApps.length&&<div className="cg-related-apps" role="group" aria-label="Ứng dụng liên quan đến câu chuyện">{relatedApps.map(app=><button key={app.id} type="button" onClick={()=>openFromPanel(app.action)}><Icon name={app.icon} size={16}/>{app.title}</button>)}</div>}{thread&&!thread.previous.quickRequest&&<button type="button" className="cg-refresh" disabled={!context.ready} onClick={()=>{closePanel();onSend('Cập nhật lại',thread.previous.id);}}><RefreshCw size={17} aria-hidden="true"/>Rà lại dữ liệu</button>}</section>:<p className="cg-sheet-caption">Tìm công cụ cho chuyện đang cần.</p>}
   </CoachToolsPanel>}
  </LifeDialog>}

  {isNew?<>
   <section className="cg-hero" aria-label="Trợ lý Cò Vàng"><img src="/co-vang-head-v1.webp" alt="" width={56} height={56} decoding="async"/><div className="cg-hero-copy"><h2>{coachGreeting(context.time)}</h2><p><time>{context.time}</time>{dayLabel&&' · '+dayLabel} · {!context.ready?'Đang mở dữ liệu của bạn':used?'Cò Vàng trả lời từ dữ liệu của bạn':'Cò Vàng trả lời từ hướng dẫn trong app'}</p></div></section>
   {startComposerHost&&<div className="cg-start-composer" ref={startComposerHost}/>}
   <section className="cg-start" aria-label="Gợi ý để bắt đầu">
    <div className="cg-section-heading"><h3>{mode!=='help'?currentMode.title+' cùng Cò Vàng':startSuggestions.primary.some(item=>context.ready&&item.sourceIds.some((id:string)=>context.sources.find(source=>source.id===id)?.state==='ready'))?'Cò Vàng thấy từ dữ liệu của bạn':'Gợi ý lúc này'}</h3><span>{startSuggestions.primary.length} mục</span></div>
    {!context.ready&&<p className="cg-loading" role="status">Đang mở dữ liệu của bạn…</p>}
    <div className="cg-suggestions">{startSuggestions.primary.map((suggestion,index)=>suggestionCard(suggestion,index))}</div>
    {!!startSuggestions.extra.length&&<details className="cg-extra-suggestions" open={!!view.suggestionsOpen} onToggle={event=>setSuggestionsOpen(event.currentTarget.open)}><summary><span>{startSuggestions.extra.length} gợi ý khác</span><ChevronDown size={18} aria-hidden="true"/></summary><div className="cg-suggestions">{startSuggestions.extra.map((suggestion,index)=>suggestionCard(suggestion,index,true))}</div></details>}
   </section>
   {!!tryPrompts.length&&<section className="cg-try" aria-label="Hoặc thử hỏi"><h3>Hoặc thử hỏi</h3><div className="cg-try-grid">{tryPrompts.map(prompt=><button key={prompt} type="button" className="cg-try-prompt" disabled={!context.ready} onClick={()=>onSend(prompt)}><span>{prompt}</span><ArrowUpRight size={18} aria-hidden="true"/></button>)}</div></section>}
  </>:<>
   <section className="cg-conversation" aria-label="Cuộc trò chuyện với Cò Vàng">
    <div className="coach-chat-thread" role="log" aria-label="Cuộc trò chuyện" aria-relevant="additions">{turns.map(message=>{
     const actions=distinctActions(message).map(action=>({...action,label:homeAppActionLabel(action)})),hasDraft=!!message.quickRequest&&activeQuickId===message.id;
     const needsSafetyVisible=message.detail?.mode==='incident'||message.detail?.sourceIds.includes('incident')||actions.some(action=>action.incidentId||action.appId==='incident'||action.appId==='health');
     const collapsible=message.role==='assistant'&&message.id!==latest?.id&&message.id!==activeQuickId&&!needsSafetyVisible;
     const picked=messages.findLast(item=>item.role==='user'&&item.replyTo===message.id&&item.selectedChoice!==undefined);
     const selectedIndex=picked&&assistantRecordSelection(messages,message.id,picked.selectedChoice)?picked.selectedChoice:undefined;
     const content=message.role==='user'?<><span className="coach-turn-name">Bạn</span><div className="coach-bubble"><p>{message.text}</p>{message.checklist&&<ChecklistChatCard attachment={message.checklist} onOpen={onOpen}/>}</div></>:<>
      <article className={'coach-answer'+(message.detail?.mode==='write'&&!hasDraft?' is-writing':'')}>
       <div className="coach-answer-header"><span className="cg-answer-avatar"><img src="/co-vang-head-v1.webp" alt="" width={32} height={32}/></span><strong>Cò Vàng</strong>{message.detail&&<time className="cg-answer-time" dateTime={new Date(message.detail.at).toISOString()}>{answerTime.format(message.detail.at)}</time>}{(!hasDraft||needsSafetyVisible)&&<button type="button" className="coach-copy-action" onClick={()=>copy(message)} aria-label="Sao chép câu trả lời"><Copy size={18} aria-hidden="true"/></button>}</div>
       {hasDraft?<>{needsSafetyVisible&&<>{message.detail&&<h3 className="cg-answer-title">{message.detail.title}</h3>}<p className="coach-answer-text">{message.text}</p>{!!message.detail?.steps.length&&<ol className="cg-answer-steps">{message.detail.steps.map((step,index)=><li key={index}><span>{index+1}</span><p>{step}</p></li>)}</ol>}</>}{renderDraft(message)}</>:<>
       {message.detail&&<h3 className="cg-answer-title">{message.detail.title}</h3>}<p className="coach-answer-text">{message.text}</p>
       {message.detail?.progress&&<CoachAnswerProgress progress={message.detail.progress}/>}
       {!!message.detail?.choices?.length&&<p className="cg-choices-label" aria-hidden="true">{message.detail.mode==='check'?'Chọn mục đã lưu':'Chọn một điều'}</p>}
       {!!message.detail?.choices?.length&&<CoachAnswerChoices choices={message.detail.choices} onOpen={onOpen} disabled={!context.ready} selectedIndex={selectedIndex} onSelect={message.detail.choices.length>1&&message.detail.choices.every((_,index)=>assistantRecordSelection(messages,message.id,index))?(index)=>onSend('Hỏi về mục này',message.id,index):undefined} label={message.detail.mode==='check'?'Chọn mục đã lưu':'Chọn điều phù hợp lúc này'}/>}
       {!!message.detail?.steps.length&&<ol className="cg-answer-steps">{message.detail.steps.map((step,index)=><li key={index}><span>{index+1}</span><p>{step}</p></li>)}</ol>}
       {(!!actions.length||message.quickRequest)&&<div className="coach-answer-footer">{message.quickRequest?<button type="button" className="coach-open-action" onClick={()=>onQuick(message.id)}>Xem bản chuẩn bị</button>:actions[0]&&<button type="button" className="coach-open-action" onClick={()=>onOpen(actions[0])}>{actions[0].label}<ArrowRight size={18} aria-hidden="true"/></button>}
        {!!(message.quickRequest?actions:actions.slice(1)).length&&<details className="cg-other-actions"><summary>Thao tác khác<ChevronDown size={16} aria-hidden="true"/></summary><div>{(message.quickRequest?actions:actions.slice(1)).map((action,index)=><button key={index} type="button" className="cg-secondary-action" onClick={()=>onOpen(action)}>{action.label}</button>)}</div></details>}
       </div>}
       </>}
       {message.detail&&<CoachAnswerSources id={message.id} detail={message.detail} context={context} open={!!view.openSourceIds?.includes(message.id)} onToggle={open=>setDisclosureOpen('openSourceIds',message.id,open)} onOpen={onOpen} onRefresh={message.quickRequest?undefined:()=>onSend('Cập nhật lại',message.id)}/>}
      </article>
      {!!message.detail?.followUps.length&&<div className="cg-follow-ups" role="group" aria-label="Tiếp tục câu chuyện">{message.detail.followUps.map(prompt=><button key={prompt} type="button" onClick={()=>onSend(prompt,message.id)} disabled={!context.ready}>{prompt}</button>)}</div>}
     </>;
     return <div key={message.id} data-coach-message={message.role==='assistant'?message.id:undefined} className={'coach-turn '+message.role}><div className="coach-turn-content">{collapsible?<CoachEarlierAnswer message={message} open={!!view.openAnswerIds?.includes(message.id)} onToggle={open=>setDisclosureOpen('openAnswerIds',message.id,open)}>{content}</CoachEarlierAnswer>:content}</div></div>;
    })}</div>
   </section>
  </>}
  {contextHost?createPortal(contextControls,contextHost):contextControls}
 </div>;
}
