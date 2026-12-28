'use client';
import {homeAppActionLabel} from '../lib/app-names.mjs';
import {liveAction} from '../lib/retired-apps.mjs';
import {useCallback,useEffect,useMemo,useRef,useState,type ReactNode} from 'react';
import {createPortal} from 'react-dom';
import {Clock,Info,SunMedium,Moon,Quote,Zap,ArrowDown,ArrowUp,EyeOff,Pencil,ArrowRight,ArrowUpRight,Backpack,Bell,Bird,Bus,CalendarDays,CheckCheck,Check,ChevronDown,ChevronRight,Compass,Copy,Database,FileText,HeartPulse,History,House,LayoutGrid,Lightbulb,ListTodo,MessageCircle,Music2,Plus,ReceiptText,RefreshCw,Search,ShieldCheck,ShieldAlert,Shirt,Lock,AlignLeft,ChevronUp,Heart,Paperclip,X,ShoppingBasket,Smile,Sun,Timer,UserRound,Users,Utensils,WalletCards,Sparkle,Settings,Square,Volume2,type LucideIcon} from 'lucide-react';
import {LifeDialog} from './life-dialog';
import {ChecklistChatCard} from './checklist-chat-card';
import {ASSISTANT_APPS,ASSISTANT_GROUPS,ASSISTANT_MODES,ASSISTANT_SCOPES,assistantApp} from '../lib/assistant-catalog.mjs';
import {assistantSuggestions} from '../lib/assistant-context.mjs';
import {assistantRecordSelection,assistantThreadContext} from '../lib/assistant-conversation.mjs';
import {coachToolGroups,coachToolStatus} from '../lib/coach-tools.mjs';
import {coachStartSuggestions} from '../lib/coach-start.mjs';
import {coachDayLongLabel,coachDaypart,coachGreeting} from '../lib/coach-greeting.mjs';
import {COACH_ANSWER_LENGTH_OPTIONS,coachShortAnswer,coachTileLabel} from '../lib/coach-answer-view.mjs';
import {coachFollowUpArt,coachIconArt,coachModeArt} from '../lib/coach-art.mjs';
import {assistantOutlineArt,assistantOutlineLines,outlineMinutesLabel,outlineTotalMinutes} from '../lib/assistant-plans.mjs';
import {cleanCoachQuote} from '../lib/coach-history.mjs';
import {coachBlockedSource,coachJumpTarget,coachQuestionBefore,coachQuestionEditable} from '../lib/coach-turn-tools.mjs';
import {COACH_REVEAL_MAX_SOURCES,COACH_REVEAL_STEP_MS,coachRevealRowState,coachRevealSteps,coachSeenLabel} from '../lib/coach-reveal.mjs';
import {COACH_DEFAULT_MODE_IDS,COACH_MODE_ABOUT,coachModeExamples} from '../lib/coach-mode-guide.mjs';
import {COACH_QUICK_TOOLS,coachQuickTool} from '../lib/coach-quick-tools.mjs';
import {COACH_DATA_SCOPES,coachDataMapLayout,coachDataMapNodes,coachSourceReads,toggleCoachSourceOff} from '../lib/coach-data-map.mjs';
import {COACH_ATTACH_LIMIT,COACH_ATTACH_TOOLS,coachAttachToolTitle,sameCoachAttachment} from '../lib/coach-attachments.mjs';
import {coachSourceReferences} from '../lib/coach-sources.mjs';
import type {AssistantAttachment,AssistantAction,AssistantChoice,AssistantCompare,AssistantContext,AssistantDetail,AssistantMessage,AssistantOutline,AssistantPreferences,AssistantProgress,AssistantScope,AssistantSuggestion} from '../lib/assistant-types';

const icons:Record<string,LucideIcon>={backpack:Backpack,bell:Bell,bird:Bird,bus:Bus,calendar:CalendarDays,check:CheckCheck,compass:Compass,database:Database,file:FileText,heart:HeartPulse,history:History,house:House,grid:LayoutGrid,lightbulb:Lightbulb,list:ListTodo,message:MessageCircle,music:Music2,receipt:ReceiptText,search:Search,settings:Settings,shield:ShieldAlert,shirt:Shirt,basket:ShoppingBasket,smile:Smile,sun:Sun,timer:Timer,user:UserRound,users:Users,meal:Utensils,wallet:WalletCards,sparkles:Sparkle};
const Icon=({name,size=20}:{name:string;size?:number})=>{const Glyph=icons[name]||Sparkle;return <Glyph size={size} strokeWidth={2} aria-hidden="true"/>;};
export type CoachWorkspaceView={dataOpen:boolean;connectionsOpen:boolean;modesOpen:boolean;addOpen?:boolean;attachOpen?:boolean;attachTab?:string;appsOpen?:boolean;modeDefaultOpen?:boolean;hubQuery?:string;appQuery:string;appGroup:string;openAnswerIds?:number[];openSourceIds?:number[];openDetailIds?:number[];closedSourceIds?:number[];toolsScrollTop?:number;suggestionsOpen?:boolean};
export type CoachAnswerLength='short'|'medium'|'long';
export type CoachQuickToolId='reminder'|'task'|'shopping'|'expense'|'writing';
export type CoachAttachables=Record<string,{state:string;items:AssistantAttachment[];total:number;suggestions?:AssistantAttachment[]}>;
type Props={dataRequest?:number;sourcesOff?:string[];onSourcesOff?:(ids:string[])=>void;onQuickTool?:(id:CoachQuickToolId)=>void;attachables?:CoachAttachables;attached?:AssistantAttachment[];onAttach?:(list:AssistantAttachment[])=>void;startComposerHost?:(host:HTMLDivElement|null)=>void;context:AssistantContext;messages:AssistantMessage[];mode:string;onMode:(mode:string)=>void;onSend:(text:string,fromMessageId?:number,selectedChoice?:number)=>void;onOpen:(action:AssistantAction)=>void;onPreferences:(value:AssistantPreferences)=>void;onHistory:()=>void;onNew:()=>void;activeQuickId:number|null;onQuick:(id:number)=>void;renderDraft:(message:AssistantMessage)=>ReactNode;renderAppIcon?:(id:string)=>ReactNode;notify:(text:string)=>void;initialView?:CoachWorkspaceView;onViewChange?:(view:CoachWorkspaceView)=>void;toolbarHost?:HTMLElement|null;contextHost?:HTMLElement|null;suggestHost?:HTMLElement|null;revealId?:number|null;onRevealed?:()=>void;floatHost?:HTMLElement|null;editingId?:number|null;onEditQuestion?:(message:AssistantMessage)=>void;onAllowSource?:(sourceId:string,question:string|null,after:number)=>void;allowNote?:{sourceId:string;after:number}|null;onUndoAllow?:()=>void;onQuote?:(quote:{text:string;answerId:number})=>void;answerLength?:CoachAnswerLength;onAnswerLength?:(value:CoachAnswerLength)=>void;privateMode?:boolean;onPrivateMode?:(value:boolean)=>void;onLike?:(messageId:number)=>void;onListen?:(message:AssistantMessage)=>void;listeningId?:number|null;defaultMode?:string;onDefaultMode?:(mode:string)=>void};

const distinctActions=(message:AssistantMessage)=>[...(message.detail?.actions||[]),...(message.action?[message.action]:[])].map(liveAction).filter((action,index,list)=>list.findIndex(item=>item.appId===action.appId&&item.destination===action.destination&&item.variant===action.variant&&item.recordId===action.recordId&&item.recordKind===action.recordKind&&item.incidentId===action.incidentId)===index);
// Sự cố và sức khỏe luôn hiện đủ ngay, không thu gọn, không chờ.
const safetyVisible=(message:AssistantMessage)=>message.detail?.mode==='incident'||!!message.detail?.sourceIds.includes('incident')||distinctActions(message).some(action=>!!action.incidentId||action.appId==='incident'||action.appId==='health');
// Flat tinted tiles for app icons, matching the start list and answer choices.
const ICON_TONES:Record<string,string>={wallet:'mint',receipt:'mint',meal:'coral',basket:'coral',backpack:'violet',shirt:'violet',bus:'violet',history:'violet',list:'blue',check:'blue',calendar:'blue',timer:'blue',message:'blue',users:'blue',file:'blue',heart:'pink',smile:'pink',music:'pink',shield:'coral'};
const iconTone=(icon?:string)=>ICON_TONES[icon||'']||'yellow';
const Art=({src,size}:{src:string;size:number})=><img className="cg-art" src={src} alt="" width={size} height={size} loading="lazy" decoding="async"/>;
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

/** Mẫu 212: thẻ ngắn trước câu trả lời mới; mỗi nguồn câu trả lời đã dùng chuyển từ Đang xem sang Xong. */
export function CoachThinking({detail,context,step,privateMode=false}:{detail?:AssistantDetail;context:AssistantContext;step:number;privateMode?:boolean}){
 const refs=detail&&!privateMode?coachSourceReferences(detail.sourceIds,context).slice(0,COACH_REVEAL_MAX_SOURCES):[];
 return <article className="coach-answer cg-thinking-answer" aria-busy="true">
  <div className="coach-answer-header"><span className="cg-answer-avatar"><img src="/co-vang-head-v1.webp" alt="" width={32} height={32}/></span><strong>Cò Vàng</strong></div>
  <div className="cg-thinking">
   <span className="cg-thinking-dots" aria-hidden="true"><i/><i/><i/></span>
   <p role="status">{refs.length?'Cò Vàng đang xem dữ liệu của bạn…':privateMode?'Cò Vàng đang trả lời…':'Cò Vàng đang soạn câu trả lời…'}</p>
   {!!refs.length&&<ul aria-hidden="true">{refs.map(({app,state,note,label},index)=>{const row=coachRevealRowState(index,step),src=coachIconArt(app.icon);return <li key={app.id} data-state={row}><span className="cg-thinking-art">{src?<Art src={src} size={28}/>:<Icon name={app.icon} size={18}/>}</span><span className="cg-thinking-copy"><strong>{coachAttachToolTitle(app.id)}</strong> · {state==='ready'?note:label}</span><em>{row==='done'?<><Check size={14} strokeWidth={2.8} aria-hidden="true"/>Xong</>:row==='reading'?'Đang xem':'Chờ'}</em></li>;})}</ul>}
  </div>
 </article>;
}

/** “Đã xem Việc và Lịch” dưới tiêu đề câu trả lời, theo nguồn đã lưu cùng câu trả lời. */
const SeenLine=({detail,context}:{detail?:AssistantDetail;context:AssistantContext})=>{
 const label=detail?coachSeenLabel(coachSourceReferences(detail.sourceIds,context).map(({app})=>coachAttachToolTitle(app.id))):'';
 return label?<p className="cg-answer-seen"><Check size={14} strokeWidth={2.8} aria-hidden="true"/>{label}</p>:null;
};

/** Mẫu 244: câu hỏi của bạn; chạm giữ (hoặc Enter, chuột phải) để mở Sửa rồi hỏi lại và Sao chép. */
function CoachQuestionBubble({text,quote,editing,onMenu}:{text:string;quote?:string;editing:boolean;onMenu:(bubble:HTMLElement)=>void}){
 const timer=useRef<number|null>(null),start=useRef<{x:number;y:number}|null>(null),swallowUntil=useRef(0);
 const cancel=()=>{if(timer.current!==null){window.clearTimeout(timer.current);timer.current=null;}start.current=null;};
 useEffect(()=>()=>{if(timer.current!==null)window.clearTimeout(timer.current);},[]);
 return <div className="coach-bubble cg-question" role="button" tabIndex={0} aria-haspopup="menu" data-editing={editing||undefined} aria-label={'Câu hỏi của bạn: '+(quote?'về “'+quote+'”, ':'')+text+'. Chạm giữ để sửa hoặc sao chép'}
  onPointerDown={event=>{if(event.button!==0)return;cancel();start.current={x:event.clientX,y:event.clientY};const bubble=event.currentTarget;timer.current=window.setTimeout(()=>{timer.current=null;start.current=null;swallowUntil.current=Date.now()+800;onMenu(bubble);},480);}}
  onPointerMove={event=>{if(start.current&&Math.hypot(event.clientX-start.current.x,event.clientY-start.current.y)>10)cancel();}}
  onPointerUp={cancel} onPointerCancel={cancel} onPointerLeave={cancel}
  onContextMenu={event=>{event.preventDefault();cancel();onMenu(event.currentTarget);}}
  onClickCapture={event=>{if(Date.now()<swallowUntil.current){event.preventDefault();event.stopPropagation();}}}
  onKeyDown={event=>{if(event.key==='Enter'||event.key===' '||event.key==='ContextMenu'||(event.shiftKey&&event.key==='F10')){event.preventDefault();onMenu(event.currentTarget);}}}>
  {quote&&<span className="cg-bubble-quote"><Quote size={13} aria-hidden="true"/><span>{quote}</span></span>}
  <p>{text}</p>
 </div>;
}

/** Mẫu 261: so sánh 2–3 lựa chọn theo cùng tiêu chí. Cột Cò Vàng nghiêng về được tô vàng; Chọn hỏi tiếp đúng hướng đó. */
function CoachCompareTable({compare,disabled,onPick}:{compare:AssistantCompare;disabled:boolean;onPick:(prompt:string)=>void}){
 const pick=compare.pick;
 return <figure className="cg-compare" data-cols={compare.columns.length}>
  <div className="cg-compare-frame"><table>
   <thead><tr><td aria-hidden="true"/>{compare.columns.map((column,index)=><th key={index} scope="col" data-pick={index===pick||undefined}><span>{column.title}</span>{column.note&&<small>{column.note}</small>}</th>)}</tr></thead>
   <tbody>
    {compare.rows.map((row,rowIndex)=><tr key={rowIndex}><th scope="row">{row.label}</th>{row.cells.map((cell,index)=><td key={index} data-pick={index===pick||undefined}>{cell}</td>)}</tr>)}
    {compare.columns.some(column=>column.prompt)&&<tr className="cg-compare-pick"><td aria-hidden="true"/>{compare.columns.map((column,index)=><td key={index} data-pick={index===pick||undefined}>{column.prompt&&<button type="button" disabled={disabled} aria-label={'Chọn '+column.title} onClick={()=>onPick(column.prompt!)}>Chọn</button>}</td>)}</tr>}
   </tbody>
  </table></div>
  {compare.reason?<figcaption className="cg-compare-reason"><Zap size={17} aria-hidden="true"/><span><strong>Vì sao:</strong> {compare.reason}</span></figcaption>:compare.general&&<figcaption className="cg-compare-note">Gợi ý chung, chưa dựa trên dữ liệu của bạn.</figcaption>}
 </figure>;
}

/** Mẫu 298: sơ đồ nhánh. Thấy toàn cảnh các nhánh, chạm một nhánh để mở việc bên trong. */
function CoachOutlineTree({outline,id}:{outline:AssistantOutline;id:number}){
 const [open,setOpen]=useState<number|null>(null),rootArt=assistantOutlineArt(outline.art);
 return <figure className="cg-tree" aria-label={'Sơ đồ nhánh: '+outline.root}>
  <p className="cg-tree-root">{rootArt&&<span className="cg-tree-root-art"><Art src={rootArt} size={28}/></span>}<span>{outline.root}</span></p>
  <ul className="cg-tree-branches">{outline.parts.map((part,index)=>{
   const art=assistantOutlineArt(part.art),panel='cg-tree-'+id+'-'+index,isOpen=open===index;
   return <li key={index} className="cg-tree-branch" data-open={isOpen||undefined}>
    <button type="button" aria-expanded={isOpen} aria-controls={panel} onClick={()=>setOpen(isOpen?null:index)}>{art?<Art src={art} size={30}/>:<ListTodo size={20} aria-hidden="true"/>}<span className="cg-tree-name">{part.title}</span><em>{part.items.length} mục</em>{isOpen?<ChevronUp size={17} strokeWidth={2.4} aria-hidden="true"/>:<ChevronRight size={17} strokeWidth={2.4} aria-hidden="true"/>}</button>
    <ul id={panel} className="cg-outline-items" hidden={!isOpen}>{part.items.map((item,itemIndex)=><li key={itemIndex}>{item}</li>)}</ul>
   </li>;
  })}</ul>
  {outline.general&&<figcaption className="cg-compare-note">Gợi ý chung, chưa dựa trên dữ liệu của bạn.</figcaption>}
 </figure>;
}

/** Mẫu 301: thời gian từng phần. Vạch màu cho tổng thời gian, mỗi phần có nhãn giờ riêng. */
function CoachOutlineTimed({outline,summaryOnly}:{outline:AssistantOutline;summaryOnly?:boolean}){
 const total=outlineTotalMinutes(outline);
 return <figure className="cg-timed" aria-label={outline.root+', tổng khoảng '+outlineMinutesLabel(total)}>
  <div className="cg-timed-total">
   <p><span>Tổng thời gian</span><strong>khoảng {outlineMinutesLabel(total)}</strong></p>
   <div className="cg-timed-bar" aria-hidden="true">{outline.parts.map((part,index)=><i key={index} data-seg={index} style={{flexGrow:part.minutes||1}}/>)}</div>
   <ul className="cg-timed-legend">{outline.parts.map((part,index)=><li key={index}><i data-seg={index} aria-hidden="true"/>{part.title} · {outlineMinutesLabel(part.minutes||0)}</li>)}</ul>
  </div>
  {!summaryOnly&&outline.parts.map((part,index)=>{const art=assistantOutlineArt(part.art);return <section key={index} className="cg-timed-part">
   <header>{art&&<Art src={art} size={34}/>}<h4>{part.title}</h4><span className="cg-timed-dur"><Clock size={13} strokeWidth={2.4} aria-hidden="true"/>{outlineMinutesLabel(part.minutes||0)}</span></header>
   <ul className="cg-outline-items">{part.items.map((item,itemIndex)=><li key={itemIndex}>{item}</li>)}</ul>
  </section>;})}
  {outline.general&&<figcaption className="cg-compare-note">Gợi ý chung, chưa dựa trên dữ liệu của bạn. Thời gian chỉ là ước chừng.</figcaption>}
 </figure>;
}

/** Mẫu 254: câu trả lời chỉ nói chung vì bạn đang tắt nguồn này. */
function CoachSourceOffCard({sourceId,onAllow,onKeep}:{sourceId:string;onAllow:()=>void;onKeep:()=>void}){
 const title=coachAttachToolTitle(sourceId);
 return <section className="cg-source-off" aria-label={'Cò Vàng chưa xem được '+title}>
  <div className="cg-source-off-head"><span aria-hidden="true"><EyeOff size={19}/></span><strong>Cò Vàng chưa xem được {title}</strong></div>
  <p>Bạn đang tắt {title} trong Dữ liệu được phép dùng, nên câu này chỉ trả lời chung, chưa theo dữ liệu của bạn.</p>
  <div className="cg-source-off-actions"><button type="button" className="is-primary" onClick={onAllow}>Cho xem {title}</button><button type="button" onClick={onKeep}>Trả lời chung</button></div>
 </section>;
}

export function CoachAnswerProgress({progress}:{progress:AssistantProgress}){
 const percent=progress.total>0?Math.max(0,Math.min(100,progress.done/progress.total*100)):0;
 return <aside className="cg-answer-progress"><div><span><CheckCheck size={18} aria-hidden="true"/>Tiến độ đã lưu</span><strong>{progress.done}/{progress.total}</strong></div><p>{progress.label}</p><div className="cg-progress-track" role="progressbar" aria-label={'Tiến độ '+progress.label} aria-valuemin={0} aria-valuemax={progress.total} aria-valuenow={progress.done} aria-valuetext={progress.done+' trên '+progress.total+' bước đã đánh dấu'}><span style={{width:percent+'%'}}/></div><small>{progress.parked?progress.parked+' bước đang tạm cất. ':''}Theo các bước còn giữ trong Việc.</small></aside>;
}

export function CoachAnswerChoices({choices,onOpen,onPrompt,onSelect,selectedIndex,disabled=false,label='Chọn điều phù hợp lúc này'}:{choices:AssistantChoice[];onOpen:(action:AssistantAction)=>void;onPrompt?:(prompt:string)=>void;onSelect?:(index:number)=>void;selectedIndex?:number;disabled?:boolean;label?:string}){
 return <div className="cg-answer-choices" role="group" aria-label={label}>{choices.map((choice,index)=>{
  const app=ASSISTANT_APPS.find(app=>app.id===choice.action.appId||app.id===choice.action.destination);
  const selected=selectedIndex===index;
  const art=coachIconArt(app?.icon);
  const content=<><span className={'cg-choice-icon'+(art?' has-art':' cg-tone-'+iconTone(app?.icon))}>{art?<Art src={art} size={44}/>:<Icon name={app?.icon||'sparkles'} size={21}/>}</span><span className="cg-choice-copy"><span className="cg-choice-meta">{app?coachAttachToolTitle(app.id):'Trong app'}{(selected||choice.sourceIds.length>0)&&<small>{selected?<><Check size={13} aria-hidden="true"/>Đã chọn</>:'Từ bản ghi'}</small>}</span><strong>{choice.title}</strong><span className="cg-choice-note">{choice.note}</span>{!onSelect&&<span className="cg-choice-open">{homeAppActionLabel(choice.action)}</span>}</span>{!onSelect&&<span className="cg-choice-pill" aria-hidden="true">{homeAppActionLabel(choice.action).split(' ')[0]}</span>}</>;
  return onSelect?<div key={index} className="cg-record-choice" data-selected={selected||undefined}><div className="cg-answer-choice">{content}</div><div className="cg-choice-actions"><button type="button" className="cg-choice-ask" disabled={disabled} aria-pressed={selected} onClick={()=>onSelect(index)} aria-label={'Hỏi Cò Vàng về '+choice.title+', '+choice.note}><MessageCircle size={17} aria-hidden="true"/>Hỏi Cò Vàng</button><button type="button" className="cg-choice-launch" onClick={()=>onOpen(choice.action)} aria-label={homeAppActionLabel(choice.action)+': '+choice.title+', '+choice.note}>{homeAppActionLabel(choice.action)}</button></div></div>:<button type="button" key={index} className="cg-answer-choice" disabled={disabled&&!!choice.prompt} onClick={()=>choice.prompt&&onPrompt?onPrompt(choice.prompt):onOpen(choice.action)}>{content}</button>;
 })}</div>;
}

/** Biểu tượng lời chào theo buổi: mặt trời nhỏ buổi sáng, mặt trời trưa và chiều (vàng), mặt trăng tối và khuya (tím). */
const DAYPART_ICON={morning:SunMedium,noon:Sun,afternoon:Sun,evening:Moon,night:Moon} as const;

export function CoachModeOptions({mode,onMode,examples=[],onExample,disabled=false,defaultMode,onDefaultOpen,children}:{mode:string;onMode:(mode:string)=>void;examples?:string[];onExample?:(question:string)=>void;disabled?:boolean;defaultMode?:string;onDefaultOpen?:()=>void;children?:ReactNode}){
 const current=ASSISTANT_MODES.find(item=>item.id===mode)||ASSISTANT_MODES[0];
 const fallback=ASSISTANT_MODES.find(item=>item.id===defaultMode)||ASSISTANT_MODES[0];
 return <section id="cg-mode-options" className="cg-mode-content cg-mode-142" aria-label="Cách Cò Vàng hỗ trợ"><p className="cg-sheet-caption">Áp dụng cho câu hỏi tiếp theo. Nội dung bạn đang nhập vẫn được giữ.</p>
  <div className="cg-mode-grid" role="group" aria-label="Cách hỗ trợ">{ASSISTANT_MODES.map(item=>{const art=coachModeArt(item.id);return <button key={item.id} type="button" data-mode={item.id} aria-pressed={mode===item.id} aria-label={item.title+': '+item.note} onClick={()=>onMode(item.id)}>{art?<Art src={art} size={40}/>:<span className="cg-mode-icon"><Icon name={item.icon}/></span>}<strong>{item.title}</strong></button>;})}</div>
  <div className="cg-mode-about" data-mode={current.id} aria-live="polite"><h4>{current.title}</h4><p>{COACH_MODE_ABOUT[current.id as keyof typeof COACH_MODE_ABOUT]}</p>{onExample&&examples.length>0&&<div className="cg-mode-examples" role="group" aria-label={'Hỏi thử theo cách '+current.title}>{examples.map(question=><button key={question} type="button" disabled={disabled} onClick={()=>onExample(question)}>{question}</button>)}</div>}</div>
  {(onDefaultOpen||children)&&<div className="cg-mode-settings">{onDefaultOpen&&<button type="button" className="cg-mode-default-link" onClick={onDefaultOpen}><span>Mặc định khi mở chat</span><strong>{fallback.title}</strong><ChevronRight size={17} aria-hidden="true"/></button>}{children}</div>}
 </section>;
}

export function CoachDefaultMode({value,onChange,onBack}:{value:string;onChange:(mode:string)=>void;onBack:()=>void}){
 const chosen=COACH_DEFAULT_MODE_IDS.includes(value)?value:'help';
 return <section id="cg-mode-default" className="cg-mode-default" aria-label="Mặc định khi mở chat">
  <button type="button" className="cg-mode-back" onClick={onBack}><ChevronRight size={17} aria-hidden="true" style={{transform:'scaleX(-1)'}}/><span>Cách hỗ trợ</span></button>
  <p className="cg-sheet-caption">Cách này được chọn sẵn khi bạn mở Trợ lý hoặc bắt đầu chat mới.</p>
  <div className="cg-mode-radios" role="radiogroup" aria-label="Cách hỗ trợ mặc định">{ASSISTANT_MODES.filter(item=>COACH_DEFAULT_MODE_IDS.includes(item.id)).map(item=>{const art=coachModeArt(item.id);return <button key={item.id} type="button" role="radio" data-mode={item.id} aria-checked={chosen===item.id} onClick={()=>onChange(item.id)}>{art?<Art src={art} size={36}/>:<span className="cg-mode-icon"><Icon name={item.icon}/></span>}<span>{item.title}</span><i aria-hidden="true"/></button>;})}</div>
  <p className="cg-mode-default-note"><Info size={16} aria-hidden="true"/>Sự cố không đặt làm mặc định; luôn mở được từ bảng Cách hỗ trợ.</p>
 </section>;
}

const SOURCE_STATE_LABEL={ready:'Có dữ liệu',empty:'Chưa ghi',disabled:'Đã tắt',conflict:'Cần chọn bản',unavailable:'Chưa cập nhật',loading:'Đang mở'} as const;
/** Mẫu 134 "Bản đồ nguồn": Cò Vàng ở giữa nối tới các công cụ; nét liền đang dùng, nét đứt đã tắt.
 * Chạm một công cụ để bật/tắt riêng và xem điều được xem, không được xem. */
export function CoachDataPanel({context,onPreferences,onOpen,sourcesOff=[],onSourcesOff}:{context:AssistantContext;onPreferences:Props['onPreferences'];onOpen:Props['onOpen'];sourcesOff?:string[];onSourcesOff?:(ids:string[])=>void}){
 const [selected,setSelected]=useState<string|null>(null);
 const tools=context.sources.filter(source=>COACH_DATA_SCOPES.some(scope=>scope.id===source.scope)&&source.id!=='coach'),used=tools.filter(source=>source.state==='ready').length;
 const nodes=coachDataMapNodes(context) as typeof ASSISTANT_APPS,layout=coachDataMapLayout(nodes.length),W=340,H=300,CX=W/2,CY=H/2-6;
 const scopeOn=(scope:string|null)=>!!scope&&context.preferences[scope as AssistantScope];
 const toolOn=(id:string,scope:string|null)=>scopeOn(scope)&&!sourcesOff.includes(id);
 const toggleTool=(id:string)=>onSourcesOff?.(toggleCoachSourceOff(sourcesOff,id));
 const setScope=(scope:string,on:boolean)=>onPreferences({...context.preferences,[scope]:on});
 const pick=nodes.find(app=>app.id===selected),pickSource=pick&&context.sources.find(source=>source.id===pick.id),reads=pick?coachSourceReads(pick.id):null;
 const scopeShort=(scope:string|null)=>COACH_DATA_SCOPES.find(item=>item.id===scope)?.short||'';
 const art=(icon:string,size:number)=>{const src=coachIconArt(icon);return src?<Art src={src} size={size}/>:<Icon name={icon} size={22}/>;};
 return <section id="cg-data" className="cg-data-panel cg-data-map-panel" aria-label="Dữ liệu được phép dùng">
  <p className="cg-sheet-caption">Những nơi Cò Vàng được xem để trả lời. Chạm vào một công cụ để xem chi tiết.</p>
  <div className="cg-data-map" role="group" aria-label={'Bản đồ nguồn: '+(context.ready?used+' công cụ có dữ liệu':'đang mở dữ liệu')}>
   <svg viewBox={'0 0 '+W+' '+H} aria-hidden="true" focusable="false">{nodes.map((app,index)=>{const on=toolOn(app.id,app.scope);return <line key={app.id} x1={CX} y1={CY} x2={layout[index].x} y2={layout[index].y} className={on?'is-on':'is-off'}/>;})}</svg>
   <span className="cg-data-center" aria-hidden="true"><img src="/co-vang-head-v1.webp" alt="" width={56} height={56}/></span>
   {nodes.map((app,index)=>{const on=toolOn(app.id,app.scope),{x,y}=layout[index];return <button key={app.id} type="button" className="cg-data-node" data-on={on||undefined} aria-pressed={selected===app.id} style={{left:(x/W*100)+'%',top:(y/H*100)+'%'}} onClick={()=>setSelected(current=>current===app.id?null:app.id)} aria-label={coachAttachToolTitle(app.id)+': '+(on?'đang dùng':'đã tắt')+'. Xem chi tiết'}><span className="cg-data-node-art">{art(app.icon,40)}</span><span className="cg-data-node-label">{coachAttachToolTitle(app.id)}</span></button>;})}
  </div>
  <p className="cg-data-legend" aria-hidden="true"><span><i/>Đang dùng</span><span><i className="is-off"/>Đã tắt</span></p>
  <div className="cg-data-scopes" role="group" aria-label="Nhóm dữ liệu">{COACH_DATA_SCOPES.map(scope=><button key={scope.id} type="button" role="switch" aria-checked={scopeOn(scope.id)} onClick={()=>setScope(scope.id,!scopeOn(scope.id))} aria-label={'Sử dụng dữ liệu '+scope.title}><span>{scope.short}</span><i/></button>)}</div>
  <details className="cg-sources cg-data-all"><summary>Tất cả nguồn <span>{tools.length}</span></summary><div>{COACH_DATA_SCOPES.map(scope=><section key={scope.id} aria-label={scope.short}><h4>{scope.short}</h4>{tools.filter(source=>source.scope===scope.id).map(source=>{const on=toolOn(source.id,source.scope);return <div key={source.id} className="cg-data-row" data-source-state={source.state}><button type="button" className="cg-data-row-open" onClick={()=>onOpen(source.action)}><strong>{coachAttachToolTitle(source.id)}</strong><small>{SOURCE_STATE_LABEL[source.state]}{source.state==='ready'?' · '+source.summary:''}</small></button>{onSourcesOff&&<button type="button" role="switch" className="cg-data-switch" aria-checked={on} disabled={!scopeOn(scope.id)} onClick={()=>toggleTool(source.id)} aria-label={'Cho Cò Vàng xem '+coachAttachToolTitle(source.id)}><i/></button>}</div>;})}</section>)}</div></details>
  <p className="cg-data-caption"><ShieldCheck size={16} aria-hidden="true"/>Câu trả lời tạo ngay trong app; chưa gửi dữ liệu tới dịch vụ AI bên ngoài. Thay đổi áp dụng từ câu hỏi tiếp theo; lịch sử đã lưu vẫn được giữ.</p>
  {pick&&reads&&<div className="cg-data-detail" role="region" aria-label={'Chi tiết '+coachAttachToolTitle(pick.id)}>
   <div className="cg-data-detail-head"><span className="cg-data-node-art">{art(pick.icon,44)}</span><span><strong>{coachAttachToolTitle(pick.id)}</strong><small>Nhóm {scopeShort(pick.scope)} · {pickSource?(pickSource.state==='ready'?pickSource.summary:SOURCE_STATE_LABEL[pickSource.state]):''}</small></span>
    {onSourcesOff&&<button type="button" role="switch" className="cg-data-switch" aria-checked={toolOn(pick.id,pick.scope)} disabled={!scopeOn(pick.scope)} onClick={()=>toggleTool(pick.id)} aria-label={'Cho Cò Vàng xem '+coachAttachToolTitle(pick.id)}><i/></button>}
    <button type="button" className="cg-data-detail-close" onClick={()=>setSelected(null)} aria-label="Đóng chi tiết"><X size={16} aria-hidden="true"/></button></div>
   {!scopeOn(pick.scope)&&<p className="cg-data-detail-note">Nhóm {scopeShort(pick.scope)} đang tắt. <button type="button" onClick={()=>setScope(pick.scope as string,true)}>Bật nhóm</button></p>}
   <div className="cg-data-reads"><div className="is-yes"><h5>Có xem</h5><p>{reads.yes}</p></div><div className="is-no"><h5>Không bao giờ xem</h5><p>{reads.no}</p></div></div>
   <button type="button" className="cg-data-open" onClick={()=>onOpen(pick.action)}>Mở {coachAttachToolTitle(pick.id)}</button>
  </div>}
 </section>;
}

const ATTACH_STATE_NOTE:Record<string,string>={disabled:'Bạn đang tắt phần dữ liệu này cho Cò Vàng.',conflict:'Phần này đang có hai bản dữ liệu khác nhau. Mở công cụ để chọn bản trước.',loading:'Đang mở dữ liệu…',unavailable:'Phần này chưa sẵn sàng.'};
const toolArt=(appId:string)=>coachIconArt(COACH_ATTACH_TOOLS.find(tool=>tool.id===appId)?.icon);

export function CoachAttachmentCard({item,onRemove}:{item:AssistantAttachment;onRemove?:()=>void}){
 const art=toolArt(item.appId);
 return <div className="cg-attached" data-attached={item.appId+':'+item.recordId}>
  <span className="cg-attached-art">{art?<Art src={art} size={40}/>:<Paperclip size={18} aria-hidden="true"/>}</span>
  <span className="cg-attached-copy"><small>{coachAttachToolTitle(item.appId)}</small><strong>{item.title}</strong>{!item.value&&item.meta&&<small>{item.meta}</small>}</span>
  {item.suggested?<em className="cg-suggested-tag"><Sparkle size={12} strokeWidth={2.4} aria-hidden="true"/>Đề xuất</em>:item.value&&<b className="cg-attached-value">{item.value}</b>}
  {onRemove&&<button type="button" className="cg-attached-remove" onClick={onRemove} aria-label={'Bỏ đính kèm '+item.title}><X size={16} aria-hidden="true"/></button>}
 </div>;
}

/** The "Làm ngay trong trò chuyện" choice waiting in the composer. */
export function CoachQuickChip({id,onRemove}:{id:CoachQuickToolId;onRemove:()=>void}){
 const tool=coachQuickTool(id);if(!tool)return null;
 return <div className="cg-quick-chip"><span className="cg-quick-chip-art"><Art src={tool.art} size={26}/></span><span className="cg-quick-chip-copy"><small>Công cụ đang dùng</small><strong>{tool.label}</strong></span><button type="button" onClick={onRemove} aria-label={'Bỏ công cụ '+tool.label}><X size={15} strokeWidth={2.4} aria-hidden="true"/></button></div>;
}

export function CoachAttachPanel({attachables,attached,tab,onTab,onAttach,onData,onTools,onOpen}:{attachables:CoachAttachables;attached:AssistantAttachment[];tab:string;onTab:(tab:string)=>void;onAttach:(list:AssistantAttachment[])=>void;onData:()=>void;onTools:()=>void;onOpen:(action:AssistantAction)=>void}){
 const [picked,setPicked]=useState<AssistantAttachment[]>(attached);
 const tool=COACH_ATTACH_TOOLS.find(item=>item.id===tab)||COACH_ATTACH_TOOLS[0],list=attachables[tool.id]||{state:'loading',items:[],total:0};
 const full=picked.length>=COACH_ATTACH_LIMIT;
 const toggle=(item:AssistantAttachment)=>setPicked(current=>current.some(row=>sameCoachAttachment(row,item))?current.filter(row=>!sameCoachAttachment(row,item)):current.length>=COACH_ATTACH_LIMIT?current:[...current,item]);
 const changed=picked.length!==attached.length||picked.some(item=>!attached.some(row=>sameCoachAttachment(row,item)));
 const suggestions=list.suggestions||[],openTool=()=>onOpen(assistantApp(tool.id)?.action||{label:'Mở',appId:tool.id});
 // Mục bạn đã lưu luôn đứng trước; đề xuất có nhãn nhỏ và không phải dữ liệu của bạn.
 const row=(item:AssistantAttachment)=>{const on=picked.some(value=>sameCoachAttachment(value,item));return <li key={item.recordId} data-suggested={item.suggested||undefined}><button type="button" role="checkbox" aria-checked={on} disabled={!on&&full} onClick={()=>toggle(item)}><span className="cg-attach-check" aria-hidden="true">{on&&<Check size={16} strokeWidth={3}/>}</span><span className="cg-attach-copy"><strong>{item.title}</strong><small>{item.meta}</small></span>{item.suggested?<em className="cg-suggested-tag"><Sparkle size={12} strokeWidth={2.4} aria-hidden="true"/>Đề xuất</em>:item.value&&<b>{item.value}</b>}</button></li>;};
 return <section id="cg-attach" className="cg-attach-panel" aria-label="Đính kèm vào câu hỏi">
  <p className="cg-sheet-caption">Chọn mục cụ thể để Cò Vàng trả lời đúng chuyện bạn hỏi.</p>
  <div className="cg-attach-tabs" role="tablist" aria-label="Công cụ">{COACH_ATTACH_TOOLS.map(item=>{const art=toolArt(item.id),count=picked.filter(row=>row.appId===item.id).length;return <button key={item.id} type="button" role="tab" id={'cg-attach-tab-'+item.id} aria-selected={item.id===tool.id} aria-controls="cg-attach-list" onClick={()=>onTab(item.id)}>{art?<Art src={art} size={28}/>:<Icon name={item.icon} size={18}/>}<span>{item.title}</span>{count>0&&<i aria-label={count+' mục đã chọn'}>{count}</i>}</button>;})}</div>
  <div id="cg-attach-list" className="cg-attach-list" role="tabpanel" aria-labelledby={'cg-attach-tab-'+tool.id}>
   {!!list.items.length&&<ul>{list.items.map(row)}</ul>}
   {!list.items.length&&<div className="cg-attach-empty" role="status"><p>{ATTACH_STATE_NOTE[list.state]||tool.empty+(suggestions.length?' Chọn một đề xuất để hỏi Cò Vàng, hoặc thêm trong '+tool.title+'.':'')}</p>{list.state==='disabled'?<button type="button" onClick={onData}>Xem Dữ liệu được phép dùng</button>:!suggestions.length&&<button type="button" onClick={openTool}>Mở {tool.title}</button>}</div>}
   {list.total>list.items.length&&<p className="cg-attach-more">Đang hiện {list.items.length}/{list.total} mục gần nhất.</p>}
   {!!suggestions.length&&<ul className="cg-attach-suggestions" aria-label={'Đề xuất trong '+tool.title}>{suggestions.map(row)}</ul>}
   {!list.items.length&&!!suggestions.length&&<button type="button" className="cg-attach-open" onClick={openTool}>Mở {tool.title} để thêm</button>}
  </div>
  <div className="cg-attach-foot">
   {full&&<p className="cg-attach-limit" role="status">Đính kèm tối đa {COACH_ATTACH_LIMIT} mục cho một câu hỏi.</p>}
   <button type="button" className="cg-attach-submit" disabled={!picked.length&&!changed} onClick={()=>onAttach(picked)}>{picked.length?'Đính kèm '+picked.length+' mục':attached.length?'Bỏ đính kèm':'Chọn mục để đính kèm'}</button>
   <button type="button" className="cg-attach-tools" onClick={onTools}>Mở trang công cụ khác</button>
  </div>
 </section>;
}

type HubApp=(typeof ASSISTANT_APPS)[number];
const hubSummary=(context:AssistantContext,app:HubApp)=>context.facts.find(fact=>fact.sourceId===app.id)?.text||context.sources.find(source=>source.id===app.id&&source.state==='ready')?.summary||app.note;

/** Mẫu 124: Công cụ gợi ý theo chuyện đang nói, làm ngay trong trò chuyện, và tìm để hỏi về công cụ khác. */
export function CoachToolsHub({context,related,inConversation,privateMode,query,onQuery,onAsk,onQuick,onApps,onOpen,renderAppIcon}:{context:AssistantContext;related:HubApp[];inConversation:boolean;privateMode:boolean;query:string;onQuery:(value:string)=>void;onAsk:(app:HubApp)=>void;onQuick?:(id:CoachQuickToolId)=>void;onApps:()=>void;onOpen:(action:AssistantAction)=>void;renderAppIcon?:Props['renderAppIcon']}){
 const found=query.trim()?coachToolGroups(query,'Tất cả').flatMap(group=>group.apps).filter(app=>app.id!=='coach'):[];
 const art=(app:HubApp,size:number)=>{const src=coachIconArt(app.icon);return src?<Art src={src} size={size}/>:renderAppIcon?.(app.id)||<Icon name={app.icon} size={22}/>;};
 return <section id="cg-tools-hub" className="cg-hub" aria-label="Công cụ">
  <p className="cg-sheet-caption">{privateMode?'Đang trò chuyện riêng tư: Cò Vàng không xem dữ liệu trong app.':inConversation?'Gợi ý theo chuyện bạn đang nói với Cò Vàng.':'Gợi ý theo lúc này và dữ liệu bạn cho phép.'}</p>
  {!privateMode&&!!related.length&&<section className="cg-hub-section" aria-labelledby="cg-hub-related"><h4 id="cg-hub-related">{inConversation?'Liên quan đến chuyện này':'Gợi ý lúc này'}</h4>
   <div className="cg-hub-related">{related.map(app=><div key={app.id} className="cg-hub-card" data-app-id={app.id}><span className="cg-hub-art">{art(app,52)}</span><span className="cg-hub-copy"><strong>{coachAttachToolTitle(app.id)}</strong><small>{hubSummary(context,app)}</small></span><button type="button" disabled={!context.ready} onClick={()=>onAsk(app)} aria-label={(inConversation?'Hỏi tiếp về ':'Hỏi Cò Vàng về ')+coachAttachToolTitle(app.id)}>{inConversation?'Hỏi tiếp':'Hỏi'}</button></div>)}</div>
  </section>}
  {onQuick&&<section className="cg-hub-section" aria-labelledby="cg-hub-quick"><h4 id="cg-hub-quick">Làm ngay trong trò chuyện</h4>
   <div className="cg-hub-quick">{COACH_QUICK_TOOLS.map(tool=><button key={tool.id} type="button" onClick={()=>onQuick(tool.id as CoachQuickToolId)}><Art src={tool.art} size={46}/><span>{tool.label}</span></button>)}</div>
  </section>}
  <section className="cg-hub-section" aria-labelledby="cg-hub-other"><h4 id="cg-hub-other">Công cụ khác</h4>
   <label className="cg-hub-search"><Search size={19} aria-hidden="true"/><span className="coach-input-label">Tìm và hỏi về công cụ</span><input type="search" placeholder="Tìm và hỏi về công cụ…" value={query} maxLength={120} onChange={event=>onQuery(event.target.value)}/></label>
   {query.trim()&&<div className="cg-hub-results" role="region" aria-label="Kết quả tìm công cụ">{found.length?found.slice(0,6).map(app=><div key={app.id} className="cg-hub-row" data-app-id={app.id}><span className="cg-hub-art is-small">{art(app,36)}</span><span className="cg-hub-copy"><strong>{coachAttachToolTitle(app.id)}</strong><small>{app.note}</small></span><button type="button" className="cg-hub-ask" disabled={!context.ready} onClick={()=>onAsk(app)} aria-label={'Hỏi Cò Vàng về '+coachAttachToolTitle(app.id)}>Hỏi</button><button type="button" className="cg-hub-open" onClick={()=>onOpen(app.action)} aria-label={homeAppActionLabel(app.action)}>Mở</button></div>):<p className="cg-empty" role="status">Chưa tìm thấy công cụ. Thử từ ngắn hơn.</p>}</div>}
  </section>
  <button type="button" className="cg-hub-all" onClick={onApps}><LayoutGrid size={18} aria-hidden="true"/><span>Mở trang công cụ</span></button>
 </section>;
}

/** Tất cả công cụ: cùng kiểu với Công cụ; mỗi công cụ hỏi được ngay trong trò chuyện, Mở để vào trang của công cụ. */
export function CoachToolsPanel({context,appQuery,appGroup,onFilter,onOpen,onAsk,onBack,renderAppIcon,scrollTopRef,onScroll,children}:{context:AssistantContext;appQuery:string;appGroup:string;onFilter:(patch:{appQuery?:string;appGroup?:string})=>void;onOpen:Props['onOpen'];onAsk?:(app:HubApp)=>void;onBack?:()=>void;renderAppIcon?:Props['renderAppIcon'];scrollTopRef?:{current:number};onScroll?:(top:number)=>void;children?:ReactNode}){
 const results=useRef<HTMLDivElement>(null),search=useRef<HTMLInputElement>(null);
 const groups=coachToolGroups(appQuery,appGroup),count=groups.reduce((total,group)=>total+group.apps.length,0),filtered=!!appQuery||appGroup!=='Tất cả';
 // Vị trí cuộn đã nhớ được đọc trong effect (K3), không truyền giá trị ref khi vẽ.
 useEffect(()=>{if(results.current)results.current.scrollTop=scrollTopRef?.current||0;},[appQuery,appGroup,scrollTopRef]);
 const art=(app:HubApp)=>{const src=coachIconArt(app.icon);return src?<Art src={src} size={40}/>:renderAppIcon?.(app.id)||<Icon name={app.icon} size={22}/>;};
 return <section ref={results} id="cg-apps" className="cg-connections cg-all-tools" aria-label="Công cụ trong Tôi Tự Lập" onScroll={event=>onScroll?.(Math.max(0,event.currentTarget.scrollTop))}>
  <p className="cg-sheet-caption">{onAsk?'Chọn Hỏi để Cò Vàng trả lời ngay trong trò chuyện, hoặc Mở để vào trang công cụ.':'Chọn công cụ để mở trang của công cụ.'}</p>
  <label className="cg-hub-search"><Search size={19} aria-hidden="true"/><span className="coach-input-label">Tìm và hỏi về công cụ</span><input ref={search} type="search" placeholder="Tìm và hỏi về công cụ…" value={appQuery} maxLength={120} onChange={event=>onFilter({appQuery:event.target.value})}/></label>
  <div className="cg-all-groups" role="group" aria-label="Nhóm công cụ">{['Tất cả',...ASSISTANT_GROUPS].map(group=><button key={group} type="button" aria-pressed={appGroup===group} onClick={()=>onFilter({appGroup:group})}>{group}</button>)}</div>
  <div className="cg-connections-summary"><span role="status" aria-live="polite">{count} công cụ</span>{filtered&&<button type="button" onClick={()=>{onFilter({appQuery:'',appGroup:'Tất cả'});search.current?.focus();}}>Xóa bộ lọc</button>}</div>
  {!filtered&&children}
  <div className="cg-app-results" role="region" aria-label="Kết quả tìm công cụ" tabIndex={count?0:undefined}>
   {groups.map(group=><section key={group.name} className="cg-app-group" aria-label={group.name}><h4>{group.name}<span>{group.apps.length}</span></h4><div className="cg-all-list">{group.apps.map(app=>{
    const source=context.sources.find(source=>source.id===app.id),state=coachToolStatus(source),title=coachAttachToolTitle(app.id);
    return <div key={app.id} className="cg-hub-row cg-all-row"><span className="cg-hub-art is-small">{art(app)}</span><span className="cg-hub-copy"><strong>{title}</strong><small>{hubSummary(context,app)}</small>{state&&<span className="cg-app-state"><Icon name={state.icon} size={14}/>{state.label}</span>}</span>
     {onAsk&&<button type="button" className="cg-hub-ask" data-ask={app.id} disabled={!context.ready} onClick={()=>onAsk(app)} aria-label={'Hỏi Cò Vàng về '+title}>Hỏi</button>}
     <button type="button" className={onAsk?'cg-hub-open':'cg-hub-open is-only'} data-app-id={app.id} data-source-state={state?source?.state:undefined} onClick={()=>onOpen(app.action)} aria-label={homeAppActionLabel(app.action)}>Mở</button></div>;
   })}</div></section>)}
   {!count&&<p className="cg-empty" role="status">Chưa tìm thấy trong {appGroup==='Tất cả'?'các công cụ':`nhóm ${appGroup}`}. Thử từ ngắn hơn hoặc xóa bộ lọc.</p>}
  </div>
  {onBack&&<button type="button" className="cg-hub-all" onClick={onBack}><ChevronRight size={18} aria-hidden="true" style={{transform:'scaleX(-1)'}}/><span>Về Công cụ</span></button>}
 </section>;
}

/** N5: mép mờ của hàng gợi ý cuộn ngang chỉ hiện ở phía còn gợi ý bị che (data-more="start end"). */
function useScrollEdges(){
 const stop=useRef<(()=>void)|null>(null);
 return useCallback((node:HTMLDivElement|null)=>{
  stop.current?.();stop.current=null;
  if(!node)return;
  const update=()=>{const rest=node.scrollWidth-node.clientWidth-node.scrollLeft;node.dataset.more=[node.scrollLeft>4?'start':'',rest>4?'end':''].filter(Boolean).join(' ');};
  update();
  node.addEventListener('scroll',update,{passive:true});
  const resize=typeof ResizeObserver==='function'?new ResizeObserver(update):null;
  resize?.observe(node);
  const change=typeof MutationObserver==='function'?new MutationObserver(update):null;
  change?.observe(node,{childList:true,subtree:true,characterData:true});
  stop.current=()=>{node.removeEventListener('scroll',update);resize?.disconnect();change?.disconnect();};
 },[]);
}

export function CoachWorkspace({dataRequest=0,defaultMode,onDefaultMode,sourcesOff=[],onSourcesOff,onQuickTool,attachables,attached=[],onAttach,startComposerHost,context,messages,mode,onMode,onSend,onOpen,onPreferences,onHistory,onNew,activeQuickId,onQuick,renderDraft,renderAppIcon,notify,initialView,onViewChange,toolbarHost,contextHost,suggestHost,revealId=null,onRevealed,floatHost,editingId=null,onEditQuestion,onAllowSource,allowNote=null,onUndoAllow,onQuote,answerLength='medium',onAnswerLength,privateMode=false,onPrivateMode,onLike,onListen,listeningId=null}:Props){
 const [view,setView]=useState<CoachWorkspaceView>(()=>initialView||{dataOpen:false,connectionsOpen:false,modesOpen:false,appQuery:'',appGroup:'Tất cả'});
 const {dataOpen,connectionsOpen,modesOpen,appQuery,appGroup}=view;
 const toolScrollRef=useRef(initialView?.toolsScrollTop||0);
 // K3: giữ hàm mới nhất trong effect, không gán ref khi vẽ.
 const rememberRef=useRef(onViewChange);useEffect(()=>{rememberRef.current=onViewChange;});
 useEffect(()=>{rememberRef.current?.({...view,toolsScrollTop:toolScrollRef.current});},[view]);
 const updateView=(patch:Partial<CoachWorkspaceView>)=>{if(patch.appQuery!==undefined||patch.appGroup!==undefined)toolScrollRef.current=0;setView(current=>({...current,...patch}));};
 const canAttach=!!attachables&&!!onAttach&&!privateMode;
 const panel=view.attachOpen&&canAttach?'attach':view.appsOpen?'apps':connectionsOpen?'tools':dataOpen?'data':view.modeDefaultOpen&&onDefaultMode?'mode-default':modesOpen?'modes':view.addOpen?'add':null;
 // Mở “Dữ liệu được phép dùng” khi được yêu cầu từ menu “…” (mỗi lần số tăng là một lần mở).
 const [seenDataRequest,setSeenDataRequest]=useState(dataRequest);
 if(dataRequest!==seenDataRequest){setSeenDataRequest(dataRequest);setView(current=>({...current,dataOpen:true,connectionsOpen:false,modesOpen:false,addOpen:false,attachOpen:false,appsOpen:false,modeDefaultOpen:false}));}
 const closePanel=()=>updateView({dataOpen:false,connectionsOpen:false,modesOpen:false,addOpen:false,attachOpen:false,appsOpen:false,modeDefaultOpen:false});
 const openPanel=(next:'tools'|'apps'|'data'|'modes'|'add'|'attach'|'mode-default')=>updateView({dataOpen:next==='data',connectionsOpen:next==='tools',modesOpen:next==='modes',addOpen:next==='add',attachOpen:next==='attach',appsOpen:next==='apps',modeDefaultOpen:next==='mode-default'});
 const openFromPanel=(action:AssistantAction)=>{closePanel();onOpen(action);};
 // Sending may start a new conversation that restores the remembered view, so record the closed sheet first.
 const askInChat=(prompt:string)=>{const closed={...view,dataOpen:false,connectionsOpen:false,modesOpen:false,addOpen:false,attachOpen:false,appsOpen:false,modeDefaultOpen:false};setView(closed);rememberRef.current?.({...closed,toolsScrollTop:toolScrollRef.current});onSend(prompt);};
 const suggestions=useMemo(()=>{
  const list=assistantSuggestions(context,mode) as AssistantSuggestion[];
  // Recorded concerns lead; quiet-hour choices retain their original order.
  if(mode!=='help'||!context.ready||context.daily?.quiet)return list;
  const first=list.find(item=>context.alerts.some(alert=>alert.id===item.id));
  return first?[first,...list.filter(item=>item.id!==first.id)]:list;
 },[context,mode]);
 const startSuggestions=coachStartSuggestions(suggestions,context);
 const dayLabel=coachDayLongLabel(context.day),daypart=coachDaypart(context.time) as keyof typeof DAYPART_ICON|null;
 const modeArt=coachModeArt(mode);
 const turns=messages.filter(message=>message.id!==1),isNew=turns.length===0;
 const thread=assistantThreadContext(messages);
 const currentMode=ASSISTANT_MODES.find(item=>item.id===mode)||ASSISTANT_MODES[0];
 const dataSources=context.sources.filter(source=>source.scope!==null&&source.id!=='coach');
 const used=dataSources.filter(source=>source.state==='ready').length;
 const latest=turns.findLast(message=>message.role==='assistant');
 // Mẫu 212: câu trả lời vừa gửi (trang chính báo mã qua revealId) hiện sau thẻ “đang xem dữ liệu” khoảng một giây.
 // Sự cố và sức khỏe không phải chờ; trang chính không báo mã khi máy bật giảm chuyển động.
 const [tick,setTick]=useState({id:0,step:0});
 const revealCount=latest&&revealId===latest.id&&!privateMode&&latest.detail?coachSourceReferences(latest.detail.sourceIds,context).slice(0,COACH_REVEAL_MAX_SOURCES).length:0;
 const revealSteps=latest&&revealId===latest.id?coachRevealSteps(revealCount):0;
 const revealStep=tick.id===revealId?tick.step:0;
 const revealing=!!latest&&revealId===latest.id&&!safetyVisible(latest)&&revealStep<revealSteps;
 // Mẫu 243: nút nổi trên ô nhắn theo vị trí đang đọc.
 const conversationRef=useRef<HTMLElement>(null),latestIdRef=useRef<number|undefined>(undefined);
 const [jump,setJump]=useState<{kind:'latest'|'top';id:number}|null>(null);
 // Mẫu 244: menu của câu hỏi. Mẫu 254: thẻ nguồn đang tắt đã chọn Trả lời chung.
 const [turnMenu,setTurnMenu]=useState<{id:number;place:'above'|'below'}|null>(null);
 const menuRef=useRef<HTMLDivElement>(null),menuBubbleRef=useRef<HTMLElement|null>(null);
 const [keptGeneral,setKeptGeneral]=useState<number[]>([]);
 const revealedRef=useRef(onRevealed);
 useEffect(()=>{revealedRef.current=onRevealed;});
 useEffect(()=>{
  if(!revealing||revealId===null)return;
  const timer=window.setTimeout(()=>{if(revealStep+1>=revealSteps)revealedRef.current?.();setTick({id:revealId,step:revealStep+1});},COACH_REVEAL_STEP_MS);
  return()=>window.clearTimeout(timer);
 },[revealing,revealId,revealStep,revealSteps]);
 const setDisclosureOpen=(field:'openAnswerIds'|'openSourceIds'|'openDetailIds'|'closedSourceIds',id:number,open:boolean)=>setView(current=>{
  const previous=current[field]||[];
  const ids=previous.filter(value=>turns.some(message=>message.role==='assistant'&&message.id===value));
  const next=open?[...ids.filter(value=>value!==id),id]:ids.filter(value=>value!==id);
  return previous.length===next.length&&previous.every((value,index)=>value===next[index])?current:{...current,[field]:next};
 });
 const hubConversation=[...new Set([...(latest?.detail?.choices||[]).map(choice=>choice.action.appId||choice.action.destination),...(latest?.detail?.sourceIds||[]),...(latest?distinctActions(latest).map(action=>action.appId||action.destination):[])])].flatMap(id=>{const app=assistantApp(id);return app&&app.id!=='coach'?[app]:[];});
 const startRelated=[...new Set([...context.alerts.flatMap(alert=>alert.sourceIds),...(context.daily?.sourceIds||[])])].flatMap(id=>{const app=assistantApp(id);return app&&app.id!=='coach'&&context.sources.some(source=>source.id===id&&source.state==='ready')?[app]:[];});
 const hubRelated=(isNew||!hubConversation.length?startRelated:hubConversation).slice(0,isNew?2:3);
 const copy=async(message:AssistantMessage)=>{
  const text=[message.detail?.title,message.text,...(message.detail?.steps||[]),...(message.detail?.choices||[]).map(choice=>choice.title+' — '+choice.note),...(message.detail?.outline?assistantOutlineLines(message.detail.outline):[])].filter(Boolean).join('\n');
  try{await navigator.clipboard.writeText(text);notify('Đã sao chép câu trả lời');}catch{notify('Chưa sao chép được. Bạn có thể chạm giữ để chọn chữ.');}
 };
 const startTiles=[...startSuggestions.primary,...startSuggestions.extra].slice(0,4);
 useEffect(()=>{latestIdRef.current=latest?.id;});
 useEffect(()=>{
  const section=conversationRef.current,pane=section?.closest('.mini-app-scroll') as HTMLElement|null;
  if(!section||!pane)return;
  let frame=0;
  const measure=()=>{
   frame=0;const box=pane.getBoundingClientRect();
   const answers=[...section.querySelectorAll<HTMLElement>('[data-coach-message]')].map(element=>{const rect=element.getBoundingClientRect();return {id:Number(element.dataset.coachMessage),top:rect.top,bottom:rect.bottom};});
   const next=coachJumpTarget({top:box.top,bottom:box.bottom},answers,latestIdRef.current) as {kind:'latest'|'top';id:number}|null;
   setJump(current=>current?.kind===next?.kind&&current?.id===next?.id?current:next);
  };
  const schedule=()=>{if(!frame)frame=window.requestAnimationFrame(measure);};
  schedule();
  pane.addEventListener('scroll',schedule,{passive:true});window.addEventListener('resize',schedule);
  const observer=typeof ResizeObserver==='function'?new ResizeObserver(schedule):null;observer?.observe(section);
  return()=>{if(frame)window.cancelAnimationFrame(frame);pane.removeEventListener('scroll',schedule);window.removeEventListener('resize',schedule);observer?.disconnect();};
 },[isNew]);
 const calm=()=>!!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches||document.documentElement.dataset.reduceMotion==='true';
 const jumpTo=(target:{kind:'latest'|'top';id:number})=>{
  const section=conversationRef.current,pane=section?.closest('.mini-app-scroll') as HTMLElement|null;
  const answer=section?.querySelector<HTMLElement>(`[data-coach-message="${target.id}"]`);if(!pane||!answer)return;
  const question=answer.previousElementSibling as HTMLElement|null,element=target.kind==='latest'&&question?.classList.contains('user')?question:answer;
  pane.scrollTo({top:pane.scrollTop+element.getBoundingClientRect().top-pane.getBoundingClientRect().top-12,behavior:calm()?'instant':'smooth'});
 };
 const openTurnMenu=(id:number,bubble:HTMLElement)=>{
  const pane=bubble.closest('.mini-app-scroll')?.getBoundingClientRect(),rect=bubble.getBoundingClientRect();
  menuBubbleRef.current=bubble;setTurnMenu({id,place:pane&&rect.bottom+130>pane.bottom?'above':'below'});
 };
 const closeTurnMenu=(refocus=true)=>{setTurnMenu(null);if(refocus)menuBubbleRef.current?.focus();};
 useEffect(()=>{
  if(!turnMenu)return;
  menuRef.current?.querySelector<HTMLButtonElement>('button')?.focus();
  const outside=(event:PointerEvent)=>{if(!menuRef.current?.contains(event.target as Node))setTurnMenu(null);};
  document.addEventListener('pointerdown',outside,true);
  return()=>document.removeEventListener('pointerdown',outside,true);
 },[turnMenu]);
 // Mẫu 263: chọn một đoạn trong câu trả lời để hỏi tiếp hoặc sao chép. Thanh nằm dưới đoạn chọn để không đè menu của iPhone.
 const [quoteBar,setQuoteBar]=useState<{text:string;answerId:number;top:number;left:number}|null>(null);
 const quoteHide=useRef<number|null>(null),quotePressing=useRef(false);
 useEffect(()=>{
  const section=conversationRef.current;if(!section||!onQuote)return;
  let frame=0;
  const element=(node:Node|null|undefined)=>node?(node.nodeType===1?node as Element:node.parentElement):null;
  const read=()=>{
   frame=0;
   const selection=document.getSelection(),raw=selection&&!selection.isCollapsed&&selection.rangeCount?selection.toString():'';
   const answer=element(selection?.anchorNode)?.closest('.coach-answer'),turn=answer?.closest<HTMLElement>('[data-coach-message]');
   const text=cleanCoachQuote(raw);
   if(text.length<2||!answer||!turn||!section.contains(turn)||!answer.contains(element(selection?.focusNode))){
    if(quotePressing.current||quoteHide.current!==null)return;
    quoteHide.current=window.setTimeout(()=>{quoteHide.current=null;if(!quotePressing.current)setQuoteBar(null);},260);
    return;
   }
   if(quoteHide.current!==null){window.clearTimeout(quoteHide.current);quoteHide.current=null;}
   const rect=selection!.getRangeAt(0).getBoundingClientRect(),box=section.getBoundingClientRect(),pane=section.closest('.mini-app-scroll')?.getBoundingClientRect();
   const below=!pane||rect.bottom+64<pane.bottom;
   setQuoteBar({text,answerId:Number(turn.dataset.coachMessage),top:below?rect.bottom-box.top+14:rect.top-box.top-58,left:Math.min(Math.max(rect.left+rect.width/2-box.left,128),box.width-128)});
  };
  const onChange=()=>{if(!frame)frame=window.requestAnimationFrame(read);};
  document.addEventListener('selectionchange',onChange);
  return()=>{document.removeEventListener('selectionchange',onChange);if(frame)window.cancelAnimationFrame(frame);if(quoteHide.current!==null){window.clearTimeout(quoteHide.current);quoteHide.current=null;}};
 },[onQuote,isNew]);
 const askAboutQuote=()=>{if(!quoteBar)return;const quote={text:quoteBar.text,answerId:quoteBar.answerId};quotePressing.current=false;setQuoteBar(null);document.getSelection()?.removeAllRanges();onQuote?.(quote);};
 const copyQuote=async()=>{if(!quoteBar)return;const text=quoteBar.text;quotePressing.current=false;setQuoteBar(null);document.getSelection()?.removeAllRanges();try{await navigator.clipboard.writeText(text);notify('Đã sao chép đoạn đã chọn');}catch{notify('Chưa sao chép được đoạn này.');}};
 const copyQuestion=async(text:string)=>{try{await navigator.clipboard.writeText(text);notify('Đã sao chép câu hỏi');}catch{notify('Chưa sao chép được. Bạn có thể chọn chữ trong ô nhắn sau khi Sửa.');}};
 // Mẫu 213: gợi ý hỏi tiếp của câu trả lời mới nhất nằm ngay trên ô nhắn, vuốt ngang được.
 const followEdges=useScrollEdges();
 const followUps=!isNew&&latest&&!revealing&&!(latest.quickRequest&&activeQuickId===latest.id)?latest.detail?.followUps||[]:[];
 const followRow=followUps.length&&latest?<div ref={followEdges} className="cg-follow-row" role="group" aria-label="Gợi ý hỏi tiếp">{followUps.map(prompt=><button key={prompt} type="button" disabled={!context.ready} onClick={()=>onSend(prompt,latest.id)}><Art src={coachFollowUpArt(prompt,latest.detail?.mode)} size={30}/><span>{prompt}</span></button>)}</div>:null;
 const suggestionTile=(suggestion:AssistantSuggestion)=>{
  const art=coachIconArt(suggestion.icon);
  return <button key={suggestion.id} type="button" className="cg-suggestion" disabled={!context.ready} onClick={()=>onSend(suggestion.prompt)} data-suggestion={suggestion.id} aria-label={suggestion.title+'. '+suggestion.note}>
   <span className={'cg-suggestion-icon'+(art?' has-art':' cg-tone-'+iconTone(suggestion.icon))}>{art?<Art src={art} size={40}/>:<Icon name={suggestion.icon} size={20}/>}</span>
   <strong>{coachTileLabel(suggestion,context.time)}</strong>
  </button>;
 };
 const toolbar=<div className="cg-toolbar">
   <button type="button" className="cg-tools-trigger" onClick={()=>openPanel('tools')} aria-label="Công cụ: gợi ý liên quan, làm ngay trong trò chuyện, tìm công cụ" aria-haspopup="dialog" aria-expanded={panel==='tools'||panel==='apps'} aria-controls={panel==='tools'?'cg-tools-hub':panel==='apps'?'cg-apps':undefined}><LayoutGrid size={18} aria-hidden="true"/><span>Công cụ</span></button>
   <div className="cg-thread-controls"><button id="cg-history-trigger" type="button" onClick={onHistory} aria-label="Xem lịch sử trò chuyện" title="Lịch sử trò chuyện"><History size={20} aria-hidden="true"/></button>{onPrivateMode&&<button type="button" className="cg-private-toggle" aria-pressed={privateMode} onClick={()=>onPrivateMode(!privateMode)} aria-label={privateMode?"Tắt trò chuyện riêng tư":"Bật trò chuyện riêng tư: không lưu lịch sử, không xem dữ liệu trong app"} title="Trò chuyện riêng tư"><Lock size={19} aria-hidden="true"/></button>}<button type="button" className="cg-new-thread" onClick={onNew} aria-label="Bắt đầu trò chuyện mới"><Plus size={20} aria-hidden="true"/><span>Chat mới</span></button></div>
  </div>;
 const contextControls=<div className="cg-context-controls" role="group" aria-label="Cho câu hỏi tiếp theo">
   <button type="button" className="cg-mode-trigger" onClick={()=>openPanel('modes')} aria-label={'Đổi cách hỗ trợ: '+currentMode.title} aria-haspopup="dialog" aria-expanded={panel==='modes'||panel==='mode-default'} aria-controls={panel==='modes'?'cg-mode-options':panel==='mode-default'?'cg-mode-default':undefined}><span className={'cg-context-icon'+(modeArt?' has-art':'')}>{modeArt?<Art src={modeArt} size={30}/>:<Icon name={currentMode.icon} size={18}/>}</span><span className="cg-context-copy"><small>Cách hỗ trợ</small><strong>{currentMode.title}</strong></span><ChevronDown size={15} aria-hidden="true"/></button>
   <button type="button" className="cg-add-trigger" onClick={()=>openPanel('add')} aria-label="Thêm cho câu hỏi: đính kèm từ công cụ, cách hỗ trợ, dữ liệu" aria-haspopup="dialog" aria-expanded={panel==='add'} aria-controls={panel==='add'?'cg-add':undefined}><Plus size={20} aria-hidden="true"/></button>
  </div>;
 return <div className="mini-app-content coach-app coach-workspace">
  {toolbarHost?createPortal(toolbar,toolbarHost):toolbar}
  {panel&&<LifeDialog className={'cg-sheet cg-'+panel+'-sheet'} title={panel==='attach'?'Đính kèm vào câu hỏi':panel==='tools'?'Công cụ':panel==='apps'?'Tất cả công cụ':panel==='data'?'Dữ liệu được phép dùng':panel==='add'?'Thêm cho câu hỏi':panel==='mode-default'?'Mặc định khi mở chat':'Cách hỗ trợ'} initialFocus="panel" onClose={closePanel}>
   {panel==='attach'&&attachables&&onAttach?<CoachAttachPanel attachables={attachables} attached={attached} tab={view.attachTab||COACH_ATTACH_TOOLS.find(tool=>attached.some(item=>item.appId===tool.id))?.id||COACH_ATTACH_TOOLS.find(tool=>attachables[tool.id]?.items.length)?.id||'money'} onTab={attachTab=>setView(current=>({...current,attachTab}))} onAttach={list=>{closePanel();onAttach(list);}} onData={()=>openPanel('data')} onTools={()=>openPanel('apps')} onOpen={openFromPanel}/>
   :panel==='add'?<section id="cg-add" className="cg-add-panel" aria-label="Thêm cho câu hỏi"><p className="cg-sheet-caption">Chọn điều Cò Vàng cần biết trước khi trả lời.</p>
    {canAttach?<button type="button" onClick={()=>openPanel('attach')}><span className="cg-add-icon"><Paperclip size={21} aria-hidden="true"/></span><span><strong>Đính kèm từ công cụ</strong><small>{attached.length?attached.length+' mục đang đính kèm':'Khoản tiền, việc, lời nhắc, giấy tờ'}</small></span><ChevronRight size={18} aria-hidden="true"/></button>:<button type="button" onClick={()=>openPanel('tools')}><span className="cg-add-icon"><LayoutGrid size={22} aria-hidden="true"/></span><span><strong>Công cụ trong app</strong><small>Mở nhanh Ví tự lập, Lịch, Soạn đồ…</small></span><ChevronRight size={18} aria-hidden="true"/></button>}
    <button type="button" onClick={()=>openPanel('modes')}><span className="cg-add-icon">{modeArt?<Art src={modeArt} size={34}/>:<Icon name={currentMode.icon}/>}</span><span><strong>Cách hỗ trợ</strong><small>Đang chọn: {currentMode.title}</small></span><ChevronRight size={18} aria-hidden="true"/></button>
    {privateMode?<p className="cg-private-note"><Lock size={16} aria-hidden="true"/>Đang trò chuyện riêng tư: Cò Vàng không xem dữ liệu trong app.</p>:<button type="button" onClick={()=>openPanel('data')}><span className="cg-add-icon"><ShieldCheck size={22} aria-hidden="true"/></span><span><strong>Dữ liệu được phép dùng</strong><small>{context.ready?used+' nguồn có bản ghi':'Đang mở…'}</small></span><ChevronRight size={18} aria-hidden="true"/></button>}
   </section>:panel==='modes'?<CoachModeOptions mode={mode} onMode={onMode} examples={coachModeExamples(suggestions)} onExample={askInChat} disabled={!context.ready} defaultMode={defaultMode} onDefaultOpen={onDefaultMode?()=>openPanel('mode-default'):undefined}>{privateMode?<p className="cg-private-note"><Lock size={16} aria-hidden="true"/>Đang trò chuyện riêng tư: Cò Vàng không xem dữ liệu trong app.</p>:<button type="button" className="cg-mode-data-link" onClick={()=>openPanel('data')}><span>Dữ liệu được phép dùng</span><strong>{context.ready?used+' nguồn':'Đang mở…'}</strong><ChevronRight size={17} aria-hidden="true"/></button>}</CoachModeOptions>:panel==='mode-default'&&onDefaultMode?<CoachDefaultMode value={defaultMode||'help'} onChange={onDefaultMode} onBack={()=>openPanel('modes')}/>:panel==='data'?<CoachDataPanel context={context} onPreferences={onPreferences} onOpen={openFromPanel} sourcesOff={sourcesOff} onSourcesOff={onSourcesOff}/>:panel==='tools'?<CoachToolsHub context={context} related={hubRelated} inConversation={!isNew} privateMode={privateMode} query={view.hubQuery||''} onQuery={hubQuery=>setView(current=>({...current,hubQuery}))} onAsk={app=>askInChat(app.prompt)} onQuick={onQuickTool?id=>{closePanel();onQuickTool(id);}:undefined} onApps={()=>openPanel('apps')} onOpen={openFromPanel} renderAppIcon={renderAppIcon}/>:<CoachToolsPanel context={context} appQuery={appQuery} appGroup={appGroup} onFilter={updateView} onOpen={openFromPanel} onAsk={app=>askInChat(app.prompt)} onBack={()=>openPanel('tools')} renderAppIcon={renderAppIcon} scrollTopRef={toolScrollRef} onScroll={top=>{toolScrollRef.current=top;rememberRef.current?.({...view,toolsScrollTop:top});}}/>}
  </LifeDialog>}

  {isNew?<>
   <section className="cg-hero" aria-label="Trợ lý Cò Vàng"><img src="/onboarding/co-vang-welcome-v167.webp" alt="" width={132} height={132} decoding="async"/><h2>Mình giúp gì cho bạn?</h2>{dayLabel&&<p className="cg-greet" data-part={daypart||undefined}><strong>{coachGreeting(context.time)}!</strong>{daypart&&(()=>{const Mark=DAYPART_ICON[daypart];return <Mark className="cg-greet-icon" size={18} strokeWidth={2.2} aria-hidden="true"/>;})()}<span>{dayLabel}</span></p>}{privateMode&&<p className="cg-private-hint"><Lock size={14} aria-hidden="true"/>Trò chuyện riêng tư: không lưu, không xem dữ liệu</p>}</section>
   {startComposerHost&&<div className="cg-start-composer" ref={startComposerHost}/>}
   {onAnswerLength&&<div className="cg-length"><span id="cg-length-label">Cò Vàng trả lời</span><div className="cg-length-options" role="radiogroup" aria-labelledby="cg-length-label">{COACH_ANSWER_LENGTH_OPTIONS.map(option=><button key={option.id} type="button" role="radio" aria-checked={answerLength===option.id} onClick={()=>onAnswerLength(option.id as CoachAnswerLength)}>{option.label}</button>)}</div></div>}
   <section className="cg-start" aria-label="Gợi ý để bắt đầu">
    <h3 className="coach-input-label">{mode!=='help'?currentMode.title+' cùng Cò Vàng':'Gợi ý lúc này'}</h3>
    {!context.ready&&<p className="cg-loading" role="status">Đang mở dữ liệu của bạn…</p>}
    <div className="cg-suggestions">{startTiles.map(suggestionTile)}</div>
   </section>
  </>:<>
   <section ref={conversationRef} className="cg-conversation" aria-label="Cuộc trò chuyện với Cò Vàng">{turnMenu&&<div className="cg-turn-shade" aria-hidden="true"/>}{quoteBar&&<div className="cg-quote-bar" role="toolbar" aria-label="Đoạn đã chọn trong câu trả lời" style={{top:quoteBar.top,left:quoteBar.left}} onPointerDown={()=>{quotePressing.current=true;}} onPointerCancel={()=>{quotePressing.current=false;}}><button type="button" onMouseDown={event=>event.preventDefault()} onClick={askAboutQuote}><Quote size={16} aria-hidden="true"/>Hỏi về đoạn này</button><button type="button" onMouseDown={event=>event.preventDefault()} onClick={()=>void copyQuote()}><Copy size={16} aria-hidden="true"/>Sao chép</button></div>}
    {privateMode&&<p className="cg-private-banner" role="note"><Lock size={16} aria-hidden="true"/>Riêng tư: cuộc trò chuyện này sẽ xoá khi bạn rời trang</p>}
    <div className="coach-chat-thread" role="log" aria-label="Cuộc trò chuyện" aria-relevant="additions">{turns.map(message=>{
     const actions=distinctActions(message).map(action=>({...action,label:homeAppActionLabel(action)})),hasDraft=!!message.quickRequest&&activeQuickId===message.id;
     const needsSafetyVisible=safetyVisible(message);
     const picked=messages.findLast(item=>item.role==='user'&&item.replyTo===message.id&&item.selectedChoice!==undefined);
     const selectedIndex=picked&&assistantRecordSelection(messages,message.id,picked.selectedChoice)?picked.selectedChoice:undefined;
     const summary=coachShortAnswer(message),shortView=answerLength==='short'&&!!message.detail&&!hasDraft&&!needsSafetyVisible&&!message.quickRequest;
     const detailOpen=!!view.openDetailIds?.includes(message.id),collapsedShort=shortView&&!detailOpen;
     const longView=answerLength==='long',sourcesOpen=longView?!view.closedSourceIds?.includes(message.id):!!view.openSourceIds?.includes(message.id);
     const toggleSources=(open:boolean)=>longView?setDisclosureOpen('closedSourceIds',message.id,!open):setDisclosureOpen('openSourceIds',message.id,open);
     const quickTool=message.role==='user'?coachQuickTool(message.tool):null;
     const blocked=message.role==='assistant'&&onAllowSource&&!privateMode&&!keptGeneral.includes(message.id)?coachBlockedSource(message,context):null;
     const offCard=blocked&&onAllowSource?<CoachSourceOffCard sourceId={blocked} onAllow={()=>onAllowSource(blocked,coachQuestionBefore(messages,message.id),message.id)} onKeep={()=>setKeptGeneral(current=>[...current,message.id])}/>:null;
     const compareTable=message.role==='assistant'&&message.detail?.compare?<CoachCompareTable compare={message.detail.compare} disabled={!context.ready} onPick={prompt=>onSend(prompt,message.id)}/>:null;
     const outline=message.role==='assistant'?message.detail?.outline:undefined;
     const outlineView=(summaryOnly:boolean)=>outline?outline.layout==='tree'?<CoachOutlineTree outline={outline} id={message.id}/>:<CoachOutlineTimed outline={outline} summaryOnly={summaryOnly}/>:null;
     const allowHere=!!allowNote&&message.role==='assistant'&&message.id===latest?.id&&message.id>allowNote.after;
     const content=message.role==='assistant'&&revealing&&message.id===revealId?<CoachThinking detail={message.detail} context={context} step={revealStep} privateMode={privateMode}/>:message.role==='user'?<><span className="coach-turn-name">Bạn</span>{quickTool&&<span className="cg-turn-tool"><Art src={quickTool.art} size={24}/>{quickTool.label}</span>}{!!message.attachments?.length&&<div className="cg-attached-list" role="group" aria-label="Mục đính kèm">{message.attachments.map(item=><CoachAttachmentCard key={item.appId+':'+item.recordId} item={item}/>)}</div>}{message.checklist?<div className="coach-bubble"><p>{message.text}</p><ChecklistChatCard attachment={message.checklist} onOpen={onOpen}/></div>:<CoachQuestionBubble text={message.text} quote={message.quote} editing={editingId===message.id} onMenu={bubble=>openTurnMenu(message.id,bubble)}/>}{message.edited&&editingId!==message.id&&<span className="cg-edited">Đã sửa</span>}{turnMenu?.id===message.id&&<div ref={menuRef} className="cg-turn-menu" role="menu" aria-label="Thao tác với câu hỏi" data-place={turnMenu.place} onKeyDown={event=>{if(event.key==='Escape'){event.preventDefault();closeTurnMenu();}else if(event.key==='ArrowDown'||event.key==='ArrowUp'){event.preventDefault();const items=[...event.currentTarget.querySelectorAll<HTMLButtonElement>('button')],index=items.indexOf(document.activeElement as HTMLButtonElement);items[(index+(event.key==='ArrowDown'?1:items.length-1))%items.length]?.focus();}}}>{onEditQuestion&&coachQuestionEditable(message)&&<button type="button" role="menuitem" onClick={()=>{closeTurnMenu(false);onEditQuestion(message);}}><Pencil size={18} aria-hidden="true"/>Sửa rồi hỏi lại</button>}<button type="button" role="menuitem" onClick={()=>{closeTurnMenu();void copyQuestion(message.text);}}><Copy size={18} aria-hidden="true"/>Sao chép</button></div>}</>:<>
      <article className={'coach-answer'+(message.detail?.mode==='write'&&!hasDraft?' is-writing':'')+(answerLength==='long'?' is-long':'')+(shortView?' is-short':'')}>
       <div className="coach-answer-header"><span className="cg-answer-avatar"><img src="/co-vang-head-v1.webp" alt="" width={32} height={32}/></span><strong>Cò Vàng</strong></div>
       {hasDraft?<>{needsSafetyVisible?<>{message.detail&&<h3 className="cg-answer-title">{message.detail.title}</h3>}<p className="coach-answer-text">{message.text}</p>{!!message.detail?.steps.length&&<ol className="cg-answer-steps">{message.detail.steps.map((step,index)=><li key={index}><span>{index+1}</span><p>{step}</p></li>)}</ol>}</>:message.detail&&<><h3 className="cg-answer-title">{message.detail.title}</h3><p className="coach-answer-text cg-draft-lead">{message.text}</p></>}{renderDraft(message)}</>:<>
       {shortView&&<><p className="cg-short-lead">{summary.lead}</p><SeenLine detail={message.detail} context={context}/>{offCard}{compareTable}{outlineView(!detailOpen)}{summary.hasMore&&<div className="cg-short-meta"><span className="cg-short-tag"><AlignLeft size={13} aria-hidden="true"/>Trả lời ngắn</span><button type="button" className="cg-short-more" aria-expanded={detailOpen} onClick={()=>setDisclosureOpen('openDetailIds',message.id,!detailOpen)}>{detailOpen?'Thu gọn':'Xem chi tiết'}{detailOpen?<ChevronUp size={16} aria-hidden="true"/>:<ChevronDown size={16} aria-hidden="true"/>}</button></div>}</>}
       {collapsedShort?<>
        {!!message.detail?.choices?.length?<div className="cg-short-choices" role="group" aria-label={message.detail.mode==='check'?'Chọn mục đã lưu':'Chọn điều phù hợp lúc này'}>{message.detail.choices.map((choice,index)=>{const app=ASSISTANT_APPS.find(item=>item.id===choice.action.appId||item.id===choice.action.destination),art=coachIconArt(app?.icon);return <button type="button" key={index} className={index===0?'is-first':undefined} disabled={!context.ready} onClick={()=>choice.prompt?onSend(choice.prompt,message.id):onOpen(choice.action)} aria-label={homeAppActionLabel(choice.action)+': '+choice.title}>{art?<Art src={art} size={28}/>:<Icon name={app?.icon||'sparkles'} size={17}/>}<span>{choice.title}</span></button>;})}</div>
        :actions[0]&&<div className="coach-answer-footer"><button type="button" className="coach-open-action" onClick={()=>onOpen(actions[0])}>{actions[0].label}<ArrowRight size={18} aria-hidden="true"/></button></div>}
       </>:<>
       {!shortView&&message.detail&&<><h3 className="cg-answer-title">{message.detail.title}</h3><SeenLine detail={message.detail} context={context}/></>}{!shortView&&offCard}{(!shortView||summary.hasMore)&&!blocked&&<p className="coach-answer-text">{message.text}</p>}
       {message.detail?.progress&&<CoachAnswerProgress progress={message.detail.progress}/>}
       {!!message.detail?.choices?.length&&<CoachAnswerChoices choices={message.detail.choices} onOpen={onOpen} onPrompt={prompt=>onSend(prompt,message.id)} disabled={!context.ready} selectedIndex={selectedIndex} onSelect={message.detail.choices.length>1&&message.detail.choices.every((_,index)=>assistantRecordSelection(messages,message.id,index))?(index)=>onSend('Hỏi về mục này',message.id,index):undefined} label={message.detail.mode==='check'?'Chọn mục đã lưu':'Chọn điều phù hợp lúc này'}/>}
       {!shortView&&compareTable}
       {!shortView&&outlineView(false)}
       {!!message.detail?.steps.length&&!message.detail.compare&&!message.detail.outline&&<ol className="cg-answer-steps">{message.detail.steps.map((step,index)=><li key={index}><span>{index+1}</span><p>{step}</p></li>)}</ol>}
       {(!!actions.length||message.quickRequest)&&<div className="coach-answer-footer">{message.quickRequest?<button type="button" className="coach-open-action" onClick={()=>onQuick(message.id)}>Xem bản chuẩn bị</button>:actions[0]&&<button type="button" className={'coach-open-action'+(message.detail?.choices?.length?' is-link':'')} onClick={()=>onOpen(actions[0])}>{actions[0].label}<ArrowRight size={18} aria-hidden="true"/></button>}
        {!!(message.quickRequest?actions:actions.slice(1)).length&&<details className="cg-other-actions"><summary>Thao tác khác<ChevronDown size={16} aria-hidden="true"/></summary><div>{(message.quickRequest?actions:actions.slice(1)).map((action,index)=><button key={index} type="button" className="cg-secondary-action" onClick={()=>onOpen(action)}>{action.label}</button>)}</div></details>}
       </div>}
       {message.detail&&<CoachAnswerSources id={message.id} detail={message.detail} context={context} open={sourcesOpen} onToggle={toggleSources} onOpen={onOpen} onRefresh={message.quickRequest?undefined:()=>onSend('Cập nhật lại',message.id)}/>}
       </>}
       </>}
       {(!hasDraft||needsSafetyVisible)&&<div className="cg-answer-acts"><button type="button" className="coach-copy-action" onClick={()=>copy(message)} aria-label="Sao chép câu trả lời" title="Sao chép"><Copy size={18} aria-hidden="true"/></button>{onListen&&<button type="button" className="coach-copy-action cg-listen" aria-pressed={listeningId===message.id} onClick={()=>onListen(message)} aria-label={listeningId===message.id?'Dừng đọc câu trả lời':'Nghe câu trả lời'} title={listeningId===message.id?'Dừng':'Nghe'}>{listeningId===message.id?<Square size={16} aria-hidden="true" fill="currentColor"/>:<Volume2 size={18} aria-hidden="true"/>}</button>}{message.detail&&!message.quickRequest&&<button type="button" className="coach-copy-action" disabled={!context.ready} onClick={()=>onSend('Cập nhật lại',message.id)} aria-label="Cập nhật câu trả lời này" title="Cập nhật"><RefreshCw size={18} aria-hidden="true"/></button>}{onLike&&<button type="button" className="coach-copy-action cg-like" aria-pressed={!!message.liked} onClick={()=>onLike(message.id)} aria-label="Câu trả lời hữu ích" title="Hữu ích"><Heart size={18} aria-hidden="true" fill={message.liked?'currentColor':'none'}/></button>}</div>}
      </article>
      {!!message.detail?.followUps.length&&message.id===latest?.id&&!(followRow&&suggestHost)&&<div className="cg-follow-ups" role="group" aria-label="Tiếp tục câu chuyện">{message.detail.followUps.map(prompt=><button key={prompt} type="button" onClick={()=>onSend(prompt,message.id)} disabled={!context.ready}>{prompt}</button>)}</div>}
     </>;
     return <div key={message.id} data-coach-message={message.role==='assistant'?message.id:undefined} data-menu-open={turnMenu?.id===message.id||undefined} className={'coach-turn '+message.role}><div className="coach-turn-content">{allowHere&&allowNote&&<p className="cg-allow-note" role="status"><Check size={16} strokeWidth={2.8} aria-hidden="true"/><span>Đã bật {coachAttachToolTitle(allowNote.sourceId)}, mình hỏi lại giúp bạn</span>{onUndoAllow&&<button type="button" onClick={onUndoAllow}>Hoàn tác</button>}</p>}{content}</div></div>;
    })}</div>
   </section>
  </>}
  {contextHost?createPortal(contextControls,contextHost):contextControls}
  {suggestHost&&followRow&&createPortal(followRow,suggestHost)}
  {floatHost&&!isNew&&jump&&!revealing&&!turnMenu&&createPortal(<button type="button" className="cg-jump" data-kind={jump.kind} onClick={()=>jumpTo(jump)}>{jump.kind==='latest'?<><i aria-hidden="true"/>Câu trả lời mới nhất<ArrowDown size={16} strokeWidth={2.4} aria-hidden="true"/></>:<><ArrowUp size={16} strokeWidth={2.4} aria-hidden="true"/>Lên đầu câu trả lời</>}</button>,floatHost)}
 </div>;
}
