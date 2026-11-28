'use client';
import {useEffect,useRef,useState} from 'react';
import {Check,ChevronDown,ClipboardList,Clock3,MessageCircle,PenLine,Plus,UserRound} from 'lucide-react';
import {INCIDENT_PLAYBOOKS} from '../content/incident-playbooks';
import {INCIDENT_FOLLOWUPS} from '../content/incident-followups';
import {validIncidentCaseId} from '../lib/incident-context-record.mjs';
import {incidentCaseMessage} from '../lib/incident-tools';
import type {IncidentMessageScenario} from '../lib/incident-playbook-types';
import {INCIDENT_FOLLOWUP_STATUS,incidentFollowupProblem} from '../lib/incident-followup-record.mjs';
import {incidentFollowupMessage,type IncidentActionResult,type IncidentFollowupEditor} from '../lib/incident-followup';
import type {Incident,IncidentFollowup} from '../lib/incident-types';
import {guideScrollMargin} from '../lib/incident-guide-presentation';

export type IncidentFollowupBoardProps={incident:Incident;branchId:string;followup:IncidentFollowup|null;editing?:IncidentFollowupEditor;ready:boolean;creating?:boolean;resumeNonce?:number;onEditing:(value:IncidentFollowupEditor|undefined)=>void;onSave:(request:IncidentFollowupEditor)=>IncidentActionResult;onDraft:(text:string,scenario?:IncidentMessageScenario)=>void};
export function IncidentFollowupBoard({incident,branchId,followup,editing,ready,creating=false,resumeNonce=0,onEditing,onSave,onDraft}:IncidentFollowupBoardProps){
 const [error,setError]=useState(''),title=useRef<HTMLHeadingElement>(null),editorTitle=useRef<HTMLHeadingElement>(null),wasEditing=useRef(false);
 const book=INCIDENT_PLAYBOOKS[incident.id],prompts=INCIDENT_FOLLOWUPS[incident.id],id='ip-followup-'+incident.id;
 useEffect(()=>{if(editing){const target=editorTitle.current,root=target?.closest<HTMLElement>('.incident-detail');if(root&&target)target.style.scrollMarginTop=guideScrollMargin(root,root.querySelector('.incident-detail-tabs')?.getBoundingClientRect().height||0)+'px';target?.focus({preventScroll:true});target?.scrollIntoView({block:'start',behavior:'auto'});}else if(wasEditing.current){title.current?.focus({preventScroll:true});}wasEditing.current=!!editing;},[!!editing,resumeNonce]);
 const start=(task?:string,reviewed=false,caseId?:string)=>{
  if(!ready)return;setError('');
  onEditing({expected:followup?{...followup}:null,value:followup?{...followup,...(reviewed?{status:'reviewed' as const}:{})}:{task:task||'',contact:'',status:'todo',outcome:'',...(validIncidentCaseId(incident.id,caseId)?{caseId}:{})}});
 };
 const selected=Math.max(0,book.branches.findIndex(branch=>branch.id===branchId));
 const suggestion=(index:number)=>{const branch=book.branches[index];return <button type="button" key={branch.id} data-branch-id={branch.id} data-suggested={index===selected||undefined} disabled={!ready} onClick={()=>start(prompts.tasks[index],false,branch.id)}><Plus size={15} aria-hidden="true"/><span><small>{index===selected?'Đang chọn · '+branch.label:branch.label}</small><strong>{prompts.tasks[index]}</strong></span></button>;};
 const change=(patch:Partial<IncidentFollowup>)=>{if(!ready||!editing)return;setError('');onEditing({...editing,value:{...editing.value,...patch}});};
 const save=()=>{
  if(!ready||!editing)return;
  const problem=incidentFollowupProblem(editing.value);if(problem){setError(problem);return;}
  const result=onSave({value:{...editing.value},expected:editing.expected?{...editing.expected}:null,...(editing.replacesCurrent?{replacesCurrent:true}:{})});
  if(result.ok){setError('');onEditing(undefined);}else setError(result.message);
 };
 return <section className="ip-followup-board ip-glass" aria-labelledby={id}>
  <header className="ip-section-title"><div><span>MỘT VIỆC CỤ THỂ ĐỂ ĐI TIẾP</span><h2 ref={title} tabIndex={-1} id={id}>Việc cần kiểm tra lại</h2></div><span className="ip-stamp" aria-hidden="true"><ClipboardList size={22}/></span></header>
  {followup?<div className="ip-followup-saved" data-status={followup.status}><span className="ip-followup-badge">{followup.status==='reviewed'?<Check size={14} aria-hidden="true"/>:<Clock3 size={14} aria-hidden="true"/>}{INCIDENT_FOLLOWUP_STATUS[followup.status]}</span><h3>{followup.task}</h3><dl><div><dt><UserRound size={13} aria-hidden="true"/>Người hoặc nơi cần hỏi</dt><dd>{followup.contact||'Bạn chưa ghi người hoặc nơi cần hỏi.'}</dd></div>{followup.outcome&&<div><dt><MessageCircle size={13} aria-hidden="true"/>Kết quả / phản hồi</dt><dd>{followup.outcome}</dd></div>}</dl>
   {!editing&&<div className="ip-actions"><button type="button" disabled={!ready} onClick={()=>start()}><PenLine size={15} aria-hidden="true"/>Chỉnh sửa việc</button>{followup.status!=='reviewed'&&<button type="button" disabled={!ready} onClick={()=>start(undefined,true)}><Check size={15} aria-hidden="true"/>Ghi kết quả</button>}{followup.status==='waiting'&&<button type="button" disabled={!ready} onClick={()=>{if(ready)onDraft(incidentFollowupMessage(incident,followup),validIncidentCaseId(incident.id,followup.caseId)?incidentCaseMessage(incident.id,followup.caseId!,book.message).scenario:'support');}}><MessageCircle size={15} aria-hidden="true"/>Soạn tin hỏi lại</button>}</div>}
  </div>:!editing&&<div className="ip-followup-start"><p>Gợi ý theo tình huống bạn đang xem. Mở để sửa người hoặc nơi cần hỏi, nội dung và trạng thái trước khi lưu.</p><div className="ip-followup-suggestions" role="group" aria-label="Gợi ý việc theo dõi theo tình huống">{suggestion(selected)}</div><details className="il-other-followups"><summary>Chọn việc của tình huống khác<ChevronDown size={16} aria-hidden="true"/></summary><div className="ip-followup-suggestions">{book.branches.map((_,index)=>index!==selected?suggestion(index):null)}</div></details><button type="button" className="incident-detail-text-action" disabled={!ready} onClick={()=>start()}><PenLine size={15} aria-hidden="true"/>Tự ghi việc khác</button></div>}
  {editing&&<div className="ip-followup-editor"><h3 ref={editorTitle} tabIndex={-1}>{editing.replacesCurrent?'Chuẩn bị thay việc đang theo dõi':followup?'Cập nhật việc theo dõi':'Ghi một việc muốn kiểm tra'}</h3>{editing.replacesCurrent&&<p className="ifp-replace-note">Bản đã lưu ở trên vẫn được giữ đến khi bạn chọn “Lưu thay việc hiện tại”. Khi lưu, nội dung, người hoặc nơi cần hỏi và phản hồi trong mục này sẽ được thay bằng phần bạn đang sửa.</p>}{creating&&<p className="ifp-create-note">Chưa có phiếu cho sự cố này. Lưu việc sẽ tạo phiếu và giữ nội dung bạn xác nhận.</p>}<label className="ip-field"><span>Việc cần kiểm tra lại</span><textarea rows={3} maxLength={240} value={editing.value.task} disabled={!ready} onChange={e=>change({task:e.target.value})} placeholder={prompts.tasks[Math.max(0,book.branches.findIndex(branch=>branch.id===branchId))]}/></label>
   <label className="ip-field ic-case-field"><span>Chọn tình huống của việc này · tuỳ chọn</span><select value={editing.value.caseId||''} disabled={!ready} onChange={e=>change({caseId:e.target.value||undefined})}><option value="">Chưa liên kết</option>{book.branches.map(branch=><option key={branch.id} value={branch.id}>{branch.label}</option>)}</select><small>Chọn trường hợp của việc này để mở lại đúng hướng dẫn. Nội dung chỉ đổi khi bạn lưu.</small></label>
   <fieldset className="ip-followup-states"><legend>Trạng thái của việc này</legend><div>{(['todo','waiting','reviewed'] as const).map(status=><button type="button" key={status} aria-pressed={editing.value.status===status} disabled={!ready} onClick={()=>change({status})}>{status==='reviewed'?<Check size={14} aria-hidden="true"/>:<Clock3 size={14} aria-hidden="true"/>}{INCIDENT_FOLLOWUP_STATUS[status]}</button>)}</div></fieldset>
   <label className="ip-field"><span>Người hoặc nơi cần hỏi · tuỳ chọn</span><input maxLength={160} value={editing.value.contact} disabled={!ready} onChange={e=>change({contact:e.target.value})} placeholder={prompts.contact}/></label><label className="ip-field"><span>Kết quả / phản hồi{editing.value.status==='reviewed'?' · cần ghi':' · tuỳ chọn'}</span><textarea rows={3} maxLength={600} aria-required={editing.value.status==='reviewed'} value={editing.value.outcome} disabled={!ready} onChange={e=>change({outcome:e.target.value})} placeholder={prompts.outcome}/></label>
   {error&&<p className="ip-action-error" role="alert">{error}</p>}<div className="ip-actions"><button type="button" onClick={()=>{setError('');onEditing(undefined);}}>Huỷ sửa</button><button type="button" disabled={!ready} onClick={save}><Check size={16} aria-hidden="true"/>{editing.replacesCurrent?'Lưu thay việc hiện tại':creating?'Lưu việc & tạo phiếu':'Lưu việc theo dõi'}</button></div><p className="ip-caption">Nháp được giữ khi chuyển ứng dụng trong phiên này. Chỉ nội dung bạn xác nhận lưu mới được giữ vào phiếu.</p>
  </div>}
  <p className="ip-caption">“Đã kiểm tra” chỉ ghi kết quả của việc này; bạn tự đánh giá trạng thái an toàn của sự cố.</p>
 </section>;
}
