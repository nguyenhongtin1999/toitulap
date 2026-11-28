'use client';
import {Bell,BriefcaseBusiness,CalendarDays,Check,Heart,House,ListChecks,MessageCircle,ShieldCheck,Sun,Wallet,type LucideIcon} from 'lucide-react';
import type {ReactNode} from 'react';
import {CHECKLIST_CADENCES} from '../content/checklist-catalog.mjs';
import {checklistItemState,checklistProgress,checklistRunIsReviewed} from '../lib/checklists.mjs';

type CardItem={id:string;label:string;done?:boolean;state?:string;answer?:string};
export type ChecklistCardTemplate={id:string;title:string;description:string;group:string;cadence:string;style:string;minutes:number;tool?:string;kind?:string;items:CardItem[]};
type CardRun={kind?:string;confirmedAt?:number;items:CardItem[]};
const kindLabels:Record<string,string>={checklist:'Checklist',survey:'Khảo sát',reminder:'Nhắc nhở',event:'Sự kiện'};
const cadenceLabels:Record<string,string>=CHECKLIST_CADENCES;
const groupIcons:Record<string,LucideIcon>={'Đời sống':Sun,'Nhà & bếp':House,'Công việc':BriefcaseBusiness,'Tiền bạc':Wallet,'Cá nhân':Heart,'An toàn':ShieldCheck};
const artPositions={morning:0,work:1,outing:2,evening:3,home:4,survey:5,money:6,safety:7,event:8} as const;
type CardVisual={theme:keyof typeof artPositions;label:string;photo?:'morning'|'focus'};
const templateVisuals:Record<string,CardVisual>={
 'day-start':{theme:'morning',label:'Khởi động',photo:'morning'},'leave-home':{theme:'outing',label:'Đồ cần mang'},
 'work-start':{theme:'work',label:'Vào nhịp',photo:'focus'},'close-day':{theme:'evening',label:'Cất ngày lại'},
 'weekly-reset':{theme:'home',label:'Dọn một vòng'},'study-session':{theme:'work',label:'Góc tập trung',photo:'focus'},
 'trip-bag':{theme:'outing',label:'Chuẩn bị đi'},'before-send':{theme:'safety',label:'Trước khi gửi'},'documents-check':{theme:'safety',label:'Cất đúng chỗ'},
};
export function checklistCardVisual(t:ChecklistCardTemplate):CardVisual{
 if(t.kind==='survey')return{theme:'survey',label:'Hiểu mình'};
 if(t.kind==='event'||t.kind==='reminder')return{theme:'event',label:t.kind==='event'?'Trước giờ hẹn':'Nhớ mốc này'};
 if(templateVisuals[t.id])return templateVisuals[t.id];
 if(t.group==='Tiền bạc')return{theme:'money',label:'Kiểm tra lại khoản chi'};
 if(t.group==='An toàn'||t.tool==='documents')return{theme:'safety',label:'Kiểm tra kỹ'};
 if(t.tool==='pack'||t.tool==='transport')return{theme:'outing',label:'Chuẩn bị đi'};
 if(t.tool==='meal')return{theme:'morning',label:'Chuẩn bị bữa'};
 if(t.group==='Nhà & bếp')return{theme:'home',label:'Gọn góc sống'};
 if(t.group==='Công việc')return{theme:'work',label:'Vào nhịp'};
 if(t.group==='Cá nhân')return{theme:'evening',label:'Một khoảng nghỉ'};
 return{theme:'morning',label:'Kiểm tra nhanh'};
}
export function ChecklistArt({template}:{template:ChecklistCardTemplate}){
 const visual=checklistCardVisual(template),artIndex=artPositions[visual.theme];
 return <div className={'ck-card-art'+(visual.photo?' ck-photo-art':'')} aria-hidden="true">
  {visual.photo&&<img className="ck-art-photo" src={'/checklist-art/'+visual.photo+'-v1.webp'} alt="" loading="lazy" decoding="async" width={1536} height={1024}/>}
  <span className="ck-art-sticker" style={{backgroundPosition:`${(artIndex%3)*50}% ${Math.floor(artIndex/3)*50}%`}}/>
  <span className="ck-art-label">{visual.label}</span>
 </div>;
}

/** A single card presentation for the library and a transferred chat snapshot. */
export function ChecklistLibraryCard({template:t,run,onOpen,outcomes={saved:0,unresolved:0},bookmark,context,children,className='',ariaLabel,runId,compact=false}:{template:ChecklistCardTemplate;run?:CardRun|null;onOpen:()=>void;outcomes?:{saved:number;unresolved:number};bookmark?:ReactNode;context?:ReactNode;children?:ReactNode;className?:string;ariaLabel?:string;runId?:string;compact?:boolean}){
 const p=checklistProgress(run,t),isSurvey=t.kind==='survey',isSchedule=t.kind==='event'||t.kind==='reminder',preview=compact?(run?.items||t.items).slice(0,5):run?.items||t.items,Heading=compact?'h5':'h3';
 const Icon=t.kind==='event'?CalendarDays:t.kind==='reminder'?Bell:groupIcons[t.group]||ListChecks,widget=['widget','dark'].includes(t.style),planner=t.style==='planner',paper=['newspaper','lined','ticket'].includes(t.style);
 return <article className={'ck-card ck-illustrated ck-'+t.style+(isSurvey?' ck-survey':'')+(run?.confirmedAt?' ck-confirmed':'')+(className?' '+className:'')} data-checklist-style={t.style} data-art-theme={checklistCardVisual(t).theme} data-pending={p.needsAction+p.waiting>0||undefined} data-checklist-run={runId} data-group={t.group} aria-label={ariaLabel}>
  <header className="ck-card-meta"><span className="ck-card-glyph"><Icon size={18} strokeWidth={1.8}/></span>{p.reviewed>0&&<span className="ck-run-status" data-pending={p.needsAction+p.waiting+outcomes.unresolved>0||undefined}>{isSurvey&&checklistRunIsReviewed(run)?'Đã trả lời':outcomes.unresolved||p.needsAction?'Chưa hoàn tất':p.waiting?'Đang chờ':p.skipped===p.total?'Không áp dụng':checklistRunIsReviewed(run)?'Đã kiểm tra':'Đang kiểm tra'}</span>}{bookmark}</header>
  <button type="button" className="ck-card-open" aria-label={(isSurvey?'Trả lời khảo sát: ':isSchedule?'Mở nội dung lịch: ':'Dùng checklist: ')+t.title} onClick={onOpen}>
   <ChecklistArt template={t}/><span className="ck-card-category">{(t.kind?kindLabels[t.kind]:t.group)+' · '+cadenceLabels[t.cadence]}</span><Heading>{t.title}</Heading>
   <div className={'ck-card-preview'+(widget?' ck-widget-preview':'')} aria-hidden="true">
    {isSchedule?<div className="ck-schedule-preview"><Icon size={26}/><span>{t.kind==='event'?'Theo lịch của bạn':'Một lần xem lại'}<small>{t.description}</small></span></div>:widget?<><span className="ck-ring"><svg viewBox="0 0 64 64"><circle className="ck-ring-track" cx="32" cy="32" r="27"/><circle className="ck-ring-fill" cx="32" cy="32" r="27" strokeDasharray="169.65" strokeDashoffset={169.65*(1-p.reviewed/p.total)}/></svg><b>{p.reviewed}<small>/{p.total}</small></b></span><span className="ck-widget-label"><ListChecks size={20}/><span>{isSurvey?'câu trả lời':'mục đã xem'}</span></span></>:
    planner?<div className="ck-mini-week"><span className="ck-plan-label">TIẾN ĐỘ KIỂM TRA</span><div>{preview.map((item,i)=><span key={item.id} data-item-state={checklistItemState(item)} className={checklistItemState(item)==='checked'?'is-filled':''}>{String(i+1).padStart(2,'0')}<i/></span>)}</div></div>:
    isSurvey?<div className="ck-survey-preview"><span><MessageCircle size={17}/>{t.items.length} câu hỏi ngắn</span><div><span>Có</span><span>Chưa</span></div></div>:
    t.style==='soft'?<div className="ck-soft-preview"><span>{cadenceLabels[t.cadence]}</span><div>{preview.map(i=><i key={i.id} data-item-state={checklistItemState(i)} className={checklistItemState(i)==='checked'?'is-filled':''}/>)}</div></div>:
    <div className={'ck-mini-list'+(paper?' ck-paper-list':'')}>{preview.slice(0,2).map(i=><span key={i.id}><i data-item-state={checklistItemState(i)} className={checklistItemState(i)==='checked'?'is-filled':''}>{checklistItemState(i)==='checked'&&<Check size={10}/>}</i><span>{i.label}</span></span>)}</div>}
   </div>
   {context}{outcomes.saved>0&&<span className="ck-card-context">Đã lưu {outcomes.saved} kết quả{outcomes.unresolved?' · '+outcomes.unresolved+' việc còn chờ':''}</span>}
   <span className="ck-card-footer"><span>{p.reviewed}/{p.total} {isSurvey?'câu':'mục đã xem'}{t.minutes>0&&' · '+t.minutes+'′'}</span><strong>{checklistRunIsReviewed(run)?'Xem kết quả':p.reviewed?'Tiếp tục':isSurvey?'Trả lời':isSchedule?'Xem thử':'Kiểm tra'}</strong></span>
  </button>
  {children}
 </article>;
}
