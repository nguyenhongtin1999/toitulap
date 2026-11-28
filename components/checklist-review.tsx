'use client';
import {Check,ChevronDown,Clock3,ListChecks,Minus,TriangleAlert} from 'lucide-react';
import {CHECKLIST_ITEM_STATES,CHECKLIST_STATE_LABELS,checklistItemState,checklistProgress,checklistReviewLabel} from '../lib/checklists.mjs';
import {checklistToolTarget,type ChecklistToolTarget} from '../lib/checklist-tools';
import {checklistActionSpec} from '../lib/checklist-outcomes.mjs';
import type {ChecklistOutcome} from './checklist-actions';
import type {ReactNode} from 'react';

export type ChecklistItemState='unchecked'|'checked'|'needs_action'|'waiting'|'not_applicable';
export type ReviewItem={id:string;label:string;action?:'note'|'task'|'reminder';done?:boolean;state?:ChecklistItemState;answer?:'yes'|'no'|'skip';reviewedAt?:number;note?:string;outcome?:ChecklistOutcome};
type ReviewTemplate={id:string;title:string;tool:string;kind?:string;minutes:number;items:ReviewItem[]};
type ReviewRun={kind?:string;items:ReviewItem[]};
const icons={unchecked:ListChecks,checked:Check,needs_action:TriangleAlert,waiting:Clock3,not_applicable:Minus};

export function ChecklistReviewItem({item,disabled=false,onToggle,onState,onAction,children}:{item:ReviewItem;disabled?:boolean;onToggle:()=>void;onState:(state:ChecklistItemState)=>void;onAction?:()=>void;children?:ReactNode}){
 const state=checklistItemState(item) as ChecklistItemState,Icon=icons[state],action=checklistActionSpec(item),requiresAction=!!action?.required&&!!onAction;
 return <div className="ck-review-item" data-item-state={state}>
  <button type="button" className={'ck-checkline'+(state==='checked'?' is-checked':'')} role={requiresAction?undefined:'checkbox'} aria-checked={requiresAction?undefined:state==='checked'} disabled={disabled} onClick={requiresAction?onAction:onToggle}>
   <span className="ck-box" aria-hidden="true">{state!=='unchecked'&&<Icon size={17}/>}</span><span>{item.label}</span>
  </button>
  <details className="ck-state-picker"><summary aria-label={'Trạng thái '+item.label+': '+CHECKLIST_STATE_LABELS[state]}><Icon size={14}/><span>{requiresAction&&state==='checked'?(item.outcome?'Đã lưu kết quả':'Dấu tích cũ · chưa có kết quả lưu'):CHECKLIST_STATE_LABELS[state]}</span><ChevronDown size={14}/></summary>
   <div role="group" aria-label={'Chọn trạng thái cho '+item.label}>{(CHECKLIST_ITEM_STATES as ChecklistItemState[]).map(value=>{
    const StateIcon=icons[value];return <button key={value} type="button" disabled={disabled||requiresAction&&value==='checked'&&!item.outcome} aria-pressed={state===value} onClick={event=>{onState(value);event.currentTarget.closest('details')?.removeAttribute('open');}}><StateIcon size={15}/>{requiresAction&&value==='checked'?'Đã có kết quả lưu':CHECKLIST_STATE_LABELS[value]}</button>;
   })}</div>
  </details>
  {action&&onAction&&<button className="ck-item-action-button" disabled={disabled} onClick={onAction}>{item.outcome? action.kind==='packing'?'Ghi nhận món khác':action.multiple?'Thêm kết quả khác':'Chỉnh trong công cụ':action.button}</button>}
  {children}
 </div>;
}

export function ChecklistReviewSnapshot({run}:{run:ReviewRun}){
 return <div className="ck-detail-items">{run.items.map(item=>{
  const state=(run.kind==='survey'?(item.answer==='yes'?'checked':item.answer==='no'?'needs_action':item.answer==='skip'?'not_applicable':'unchecked'):checklistItemState(item)) as ChecklistItemState,Icon=icons[state];
  const label=run.kind==='survey'?({yes:'Có',no:'Chưa',skip:'Không áp dụng'}[item.answer||'yes']||'Chưa trả lời'):CHECKLIST_STATE_LABELS[state];
  return <div key={item.id} className="ck-checkline ck-readonly" data-item-state={state}><span className="ck-box" aria-hidden="true">{state!=='unchecked'&&<Icon size={17}/>}</span><span>{item.label}<small className="ck-answer-label">{run.kind==='survey'&&!item.answer?'Chưa trả lời':label}</small>{item.note&&<small className="ck-snapshot-memory">{item.note}</small>}{item.outcome&&<small className="ck-snapshot-memory">{item.outcome.summary}</small>}</span></div>;
 })}</div>;
}

export function ChecklistReviewResult({run,template,onOpen,resolveTool,blocker,outcomes,onAction}:{run:ReviewRun;template:ReviewTemplate;onOpen:(target:ChecklistToolTarget)=>void;resolveTool?:(itemId:string)=>ChecklistToolTarget|null;blocker?:string;outcomes?:{saved:number;pending:number;missing:number;changed:number;required:number;unresolved:number};onAction?:(itemId:string)=>void}){
 const p=checklistProgress(run,template),survey=(run.kind||template.kind)==='survey',pending=p.needsAction+p.waiting;
 const tone=blocker||pending||outcomes?.unresolved?'attention':p.unreviewed?'progress':p.skipped?'neutral':'complete',Icon=blocker||pending||outcomes?.unresolved?TriangleAlert:p.unreviewed?ListChecks:p.skipped?Minus:Check;
 const issues=survey?run.items.filter(i=>i.answer==='no'):run.items.filter(i=>['needs_action','waiting'].includes(checklistItemState(i))||checklistActionSpec(i)?.required&&!i.outcome&&checklistItemState(i)!=='not_applicable');
 const description=survey?(p.unreviewed?`Còn ${p.unreviewed} câu chưa trả lời.`:p.needsAction?'Các câu chọn “Chưa” được giữ bên dưới để bạn xem lại.':p.skipped?'Các câu không áp dụng được ghi riêng.':'Bạn đã trả lời đủ các câu hỏi.'):
  p.unreviewed?`Còn ${p.unreviewed} mục chưa kiểm tra. Bạn có thể đóng và tiếp tục sau.`:outcomes?.unresolved?'Đã xem hết các mục. Kết quả đã lưu và việc thực tế còn chờ được giữ riêng bên dưới.':pending?'Đã xem hết các mục. Những mục dưới đây vẫn cần bạn xử lý hoặc kiểm tra lại.':p.skipped===p.total?'Bạn đã chọn Không áp dụng cho tất cả các mục; chưa xác nhận thực hiện việc nào.':p.skipped?'Các mục không áp dụng được ghi riêng. Dấu tích chỉ ghi nhận việc bạn đã kiểm tra.':'Đã ghi nhận các mục bạn kiểm tra. Đây là xác nhận của bạn tại thời điểm kiểm tra.';
 const title=blocker?'Cần kiểm tra lại':p.unreviewed?survey?'Đang trả lời':'Đang kiểm tra':pending||outcomes?.unresolved?'Cần tiếp tục':p.skipped===p.total?'Không có mục áp dụng':survey?'Đã trả lời đủ':'Đã kiểm tra đủ';
 const renderIssue=(item:ReviewItem)=>{
  const target=resolveTool?resolveTool(item.id):checklistToolTarget(template,item),label=survey?'Chưa':CHECKLIST_STATE_LABELS[checklistItemState(item) as ChecklistItemState],action=checklistActionSpec(item);
  return <li key={item.id}><div><span className="ck-issue-state">{action?.required&&!item.outcome?'Chưa lưu kết quả':label}</span><strong>{item.label}</strong></div>{action&&onAction?<button type="button" onClick={()=>onAction(item.id)}>{action.button}</button>:target?<button type="button" onClick={()=>onOpen(target)}>Mở {target.label}</button>:<small>Kiểm tra trực tiếp, rồi cập nhật trạng thái mục này.</small>}</li>;
 };
 return <section className="ck-review-result" data-result={tone} aria-label="Kết quả lượt kiểm tra">
  <header><span className="ck-result-icon"><Icon size={19} aria-hidden="true"/></span><div className="ck-result-heading"><span>{survey?'Kết quả khảo sát':'Kết quả lượt này'}</span><h4>{title}</h4></div><span className="ck-result-count" aria-label={`${p.reviewed} trên ${p.total} mục ${survey?'đã trả lời':'đã kiểm tra'}`}>{p.reviewed}<span>/{p.total}</span></span></header>
  <span className="ck-result-status" role="status" aria-atomic="true">{checklistReviewLabel(run,template)}</span>
  <p>{blocker||description}</p>
  {!survey&&outcomes&&(outcomes.saved>0||outcomes.changed>0||outcomes.missing>0)&&<div className="ck-result-metrics" aria-label="Kết quả đã liên kết">{outcomes.saved>0&&<span><Check size={14} aria-hidden="true"/>{outcomes.saved} kết quả đã lưu</span>}{outcomes.unresolved>0&&<span>Còn {outcomes.unresolved} việc chưa xong</span>}{outcomes.changed>0&&<span>{outcomes.changed} kết quả đã đổi</span>}{outcomes.missing>0&&<span>{outcomes.missing} liên kết cần kiểm tra</span>}</div>}
  {issues.length>0&&<ul>{issues.slice(0,2).map(renderIssue)}</ul>}
  {issues.length>2&&<details className="ck-result-more"><summary>Xem thêm {issues.length-2} mục<ChevronDown size={16} aria-hidden="true"/></summary><ul>{issues.slice(2).map(renderIssue)}</ul></details>}
  {survey&&!p.unreviewed&&<p className="ck-result-footnote">“Chưa” và “Không áp dụng” không được tính thành “Có”.</p>}
 </section>;
}
