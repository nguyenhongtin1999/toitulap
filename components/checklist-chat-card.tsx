'use client';
import {Check,ChevronDown,Clock3,Minus,TriangleAlert} from 'lucide-react';
import {ChecklistLibraryCard,type ChecklistCardTemplate} from './checklist-card';
import {checklistAnalysisSpec} from '../lib/checklist-analysis.mjs';
import {validChecklistChatAttachment,checklistChatAction} from '../lib/checklist-chat.mjs';
import type {ChecklistChatAttachment} from '../lib/checklist-chat';
import type {AssistantAction} from '../lib/assistant-types';

const states={checked:{icon:Check,label:'Đã kiểm tra'},needs_action:{icon:TriangleAlert,label:'Cần xử lý'},waiting:{icon:Clock3,label:'Đang chờ'},not_applicable:{icon:Minus,label:'Không áp dụng'}};
const date=new Intl.DateTimeFormat('vi-VN',{timeZone:'Asia/Ho_Chi_Minh',day:'2-digit',month:'2-digit',year:'numeric',hour:'2-digit',minute:'2-digit'});
const usefulness={useful:'Có ích',partly:'Một phần',not_useful:'Chưa có ích'};

export function ChecklistChatCard({attachment,onOpen}:{attachment:ChecklistChatAttachment;onOpen:(action:AssistantAction)=>void}){
 if(!validChecklistChatAttachment(attachment))return null;
 const survey=attachment.kind==='survey',feedback=attachment.feedback,catalog=checklistAnalysisSpec(attachment.templateId)!.template as ChecklistCardTemplate;
 const template:ChecklistCardTemplate={id:attachment.templateId,title:attachment.title,description:attachment.description,group:attachment.group,cadence:attachment.cadence,style:attachment.style,minutes:attachment.minutes,kind:catalog.kind,tool:catalog.tool,items:attachment.items};
 const run={kind:attachment.kind,items:attachment.items.map(item=>({...item,done:survey||['checked','not_applicable'].includes(item.state)}))};
 const outcomes={saved:attachment.items.filter(item=>item.result).length,unresolved:survey?0:attachment.items.filter(item=>['needs_action','waiting'].includes(item.state)).length};
 const open=()=>onOpen(checklistChatAction(attachment) as AssistantAction);
 return <ChecklistLibraryCard template={template} run={run} outcomes={outcomes} onOpen={open} className="cg-checklist-card" runId={attachment.runId} ariaLabel={'Checklist đã chuyển: '+attachment.title}>
  <details className="cg-checklist-content"><summary><span>Toàn bộ checklist · {attachment.items.length} mục</span><ChevronDown size={16} aria-hidden="true"/></summary>
   <p className="cg-checklist-description">{attachment.description}</p>
   <ol>{attachment.items.map(item=>{const state=states[item.state],StateIcon=state.icon,label=survey?({yes:'Có',no:'Chưa',skip:'Không áp dụng'}[item.answer as 'yes'|'no'|'skip']):item.result&&item.state==='checked'?'Đã lưu kết quả':state.label;
    return <li key={item.id} data-state={item.state}><StateIcon size={16} aria-hidden="true"/><div><strong>{item.label}</strong><span className="cg-checklist-state">{label}</span>{item.note&&<p><span>Ghi chú: </span>{item.note}</p>}{item.result&&<p><span>Kết quả đã lưu: </span>{item.result}</p>}</div></li>;
   })}</ol>
   {feedback&&<section className="cg-checklist-benefit" aria-label="Ghi nhận của bạn"><strong>Ghi nhận của bạn</strong>{feedback.usefulness&&<p>{usefulness[feedback.usefulness]}</p>}{feedback.note&&<p>{feedback.note}</p>}{feedback.overlookedIds?.length? <p>Phát hiện bỏ sót: {attachment.items.filter(item=>feedback.overlookedIds?.includes(item.id)).map(item=>item.label).join('; ')}.</p>:null}{feedback.resolvedIds?.length?<p>Đã xử lý: {attachment.items.filter(item=>feedback.resolvedIds?.includes(item.id)).map(item=>item.label).join('; ')}.</p>:null}{feedback.reprepared!==undefined&&<p>Chuẩn bị lại: {feedback.reprepared} lần</p>}{feedback.timeSavedMinutes!==undefined&&<p>Thời gian tiết kiệm: {feedback.timeSavedMinutes} phút</p>}{feedback.moneySavedVnd!==undefined&&<p>Tiền tiết kiệm: {feedback.moneySavedVnd.toLocaleString('vi-VN')} đ</p>}</section>}
  </details>
  <footer><time dateTime={new Date(attachment.updatedAt).toISOString()}>Bản ghi · {date.format(attachment.updatedAt)}</time><button type="button" onClick={open}>Mở nội dung checklist</button></footer>
 </ChecklistLibraryCard>;
}
