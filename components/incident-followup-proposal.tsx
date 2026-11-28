'use client';
import {useEffect,useRef} from 'react';
import {ArrowRight,ChevronDown,ClipboardList} from 'lucide-react';
import {INCIDENT_PLAYBOOKS} from '../content/incident-playbooks';
import {readIncidentFollowupProposal,type IncidentFollowupProposal as Proposal} from '../lib/incident-followup-proposal';
import {INCIDENT_FOLLOWUP_STATUS} from '../lib/incident-followup-record.mjs';
import {incidentFollowupProposalDraft,type IncidentFollowupEditor} from '../lib/incident-followup';
import type {IncidentFollowup} from '../lib/incident-types';

type Props={incidentId:string;proposal:Proposal;current:IncidentFollowup|null;draft?:IncidentFollowupEditor;ready:boolean;onUse:()=>void;onResume:()=>void;onCancel:()=>void};
const snapshot=(value:IncidentFollowup)=><dl><div><dt>Việc</dt><dd>{value.task||'Chưa ghi nội dung'}</dd></div><div><dt>Trạng thái</dt><dd>{INCIDENT_FOLLOWUP_STATUS[value.status]}</dd></div>{value.contact&&<div><dt>Đầu mối</dt><dd>{value.contact}</dd></div>}{value.outcome&&<div><dt>Phản hồi</dt><dd>{value.outcome}</dd></div>}</dl>;

/** Review public guidance alongside existing work before choosing an editable draft. */
export function IncidentFollowupProposal({incidentId,proposal,current,draft,ready,onUse,onResume,onCancel}:Props){
 const title=useRef<HTMLHeadingElement>(null),valid=readIncidentFollowupProposal(incidentId,proposal);
 useEffect(()=>{
  const move=()=>{const node=title.current;if(!node)return;const tabs=node.closest('.il-page')?.querySelector('.incident-detail-tabs')?.getBoundingClientRect().height??0;node.style.scrollMarginTop=Math.ceil(tabs+16)+'px';node.focus({preventScroll:true});node.scrollIntoView({block:'start',behavior:'auto'});};
  if(typeof window.requestAnimationFrame!=='function'){move();return;}
  let second:number|undefined;const first=window.requestAnimationFrame(()=>{second=window.requestAnimationFrame(move);});
  return()=>{window.cancelAnimationFrame(first);if(second!==undefined)window.cancelAnimationFrame(second);};
 },[incidentId,proposal.caseId,proposal.obstacleId]);
 if(!valid)return null;
 const branch=INCIDENT_PLAYBOOKS[incidentId].branches.find(b=>b.id===valid.caseId)!,obstacle=branch.obstacles!.find(item=>item.id===valid.obstacleId)!,next=incidentFollowupProposalDraft(incidentId,valid,current);
 return <section className="ifp-review ip-glass" aria-labelledby="ifp-title"><header className="ip-section-title"><div><span>TỪ ĐIỂM VƯỚNG BẠN ĐANG XEM</span><h2 ref={title} tabIndex={-1} id="ifp-title">Chuẩn bị việc cần theo dõi</h2></div><ClipboardList size={24} aria-hidden="true"/></header>
  <p className="ifp-source"><small>{branch.label}</small><strong>{obstacle.title}</strong></p>
  <div className="ifp-next"><span>GỢI Ý ĐỂ BẠN SỬA</span><p>{next.value.task}</p><small>Bạn chọn trạng thái và người hoặc nơi cần hỏi ở bước tiếp theo. Gợi ý này chưa phải phản hồi đã nhận.</small></div>
  {current&&<div className="ifp-current"><strong>Phiếu đang theo dõi một việc</strong>{snapshot(current)}<p>Nếu dùng gợi ý mới, bạn sẽ xem và sửa trước. Chọn “Lưu thay việc hiện tại” ở bước sau sẽ thay nội dung, người hoặc nơi cần hỏi và phản hồi của việc này.</p></div>}
  {draft&&<details className="ifp-draft"><summary><span>Bạn có nháp chưa lưu<strong>{draft.value.task||'Chưa ghi nội dung'}</strong></span><ChevronDown size={16} aria-hidden="true"/></summary>{snapshot(draft.value)}</details>}
  <div className="ip-actions">{draft?<><button type="button" disabled={!ready} onClick={()=>{if(ready)onResume();}}>Tiếp tục nháp đang có</button><button type="button" disabled={!ready} onClick={()=>{if(ready)onUse();}}>Bỏ nháp cũ, dùng gợi ý mới<ArrowRight size={16} aria-hidden="true"/></button></>:<button type="button" disabled={!ready} onClick={()=>{if(ready)onUse();}}>Sửa gợi ý này<ArrowRight size={16} aria-hidden="true"/></button>}<button type="button" onClick={onCancel}>Về điểm vướng</button></div>
  <p className="ip-caption">Phiếu chỉ thay đổi khi bạn xác nhận lưu ở bước tiếp theo.</p>
 </section>;
}
