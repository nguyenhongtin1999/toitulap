import type {Ref} from 'react';
import {ArrowUpRight,Check,ChevronRight,ClipboardCheck,Clock3,Layers3,Plus} from 'lucide-react';
import {incidentArt} from '../lib/incident-art';
import {INCIDENT_FOLLOWUP_STATUS} from '../lib/incident-followup-record.mjs';
import {filterIncidentTickets,incidentTicketCounts,incidentTicketEntries,type IncidentTicketFilter} from '../lib/incident-tickets';
import type {Incident,IncidentTab,IncidentTicket} from '../lib/incident-types';

export type IncidentTicketShelfProps={ticketIds:readonly string[];tickets:Readonly<Record<string,IncidentTicket>>;filter:IncidentTicketFilter;ready:boolean;onFilter:(filter:IncidentTicketFilter)=>void;onOpen:(incident:Incident,tab:IncidentTab)=>void;onChooseIncident:()=>void;headingRef?:Ref<HTMLHeadingElement>};
const filters=[['all','Tất cả'],['active','Còn việc'],['reviewed','Đã kiểm tra'],['unplanned','Chưa ghi']] as const;
export function IncidentTicketShelf({ticketIds,tickets,filter,ready,onFilter,onOpen,onChooseIncident,headingRef}:IncidentTicketShelfProps){
 const entries=incidentTicketEntries(ticketIds,tickets),counts=incidentTicketCounts(entries),shown=filterIncidentTickets(entries,filter);
 return <section className="it-shelf" aria-labelledby="incident-ticket-shelf-title">
  <header><span className="it-shelf-sticker" aria-hidden="true"><ClipboardCheck size={23}/></span><div><small>GIỮ MẠCH VIỆC ĐANG XỬ LÝ</small><h3 ref={headingRef} tabIndex={-1} id="incident-ticket-shelf-title">Phiếu của bạn</h3><p>{!ready?'Đang tải phiếu…':counts.all?`${counts.all} phiếu · ${counts.active} việc còn theo dõi`:'Giữ việc đã làm và điều cần kiểm tra lại.'}</p></div></header>
  {ready&&counts.all>0?<><nav className="it-shelf-filters" aria-label="Lọc phiếu theo việc theo dõi">{filters.map(([value,label])=><button type="button" key={value} aria-pressed={filter===value} onClick={()=>onFilter(value)}>{label}<span>{counts[value]}</span></button>)}</nav>
   <p className="it-shelf-count" role="status" aria-live="polite" aria-atomic="true">{shown.length} phiếu{filter==='active'?' có việc cần làm hoặc đang chờ phản hồi':filter==='reviewed'?' có việc bạn đã ghi kết quả':filter==='unplanned'?' chưa ghi việc kiểm tra lại':' trong không gian của bạn'}.</p>
   {shown.length>0?<ul className="it-shelf-list" aria-label="Các phiếu của bạn">{shown.map(({incident,ticket,followup,done,caseLabel})=><li key={incident.id}><button type="button" className="it-shelf-row" data-status={followup?.status||'unplanned'} onClick={()=>{if(ready)onOpen(incident,'ticket');}}><span className="it-shelf-art" aria-hidden="true"><img src={incidentArt(incident.id)} alt="" width={54} height={54} loading="lazy" decoding="async"/></span><span className="it-shelf-copy"><strong>{incident.title}</strong>{caseLabel&&<span className="it-shelf-case">{caseLabel}</span>}<span className="it-shelf-badge">{followup?.status==='reviewed'?<Check size={12} aria-hidden="true"/>:followup?<Clock3 size={12} aria-hidden="true"/>:<Layers3 size={12} aria-hidden="true"/>}{followup?INCIDENT_FOLLOWUP_STATUS[followup.status]:'Chưa ghi việc theo dõi'}</span><span className="it-shelf-task">{followup?.task||'Mở phiếu để ghi phản hồi và chọn việc cần kiểm tra.'}</span><small>{done>0&&<>{done} bước đã lưu trước đây<span aria-hidden="true"> · </span></>}Xem phản hồi & việc tiếp theo</small></span><ChevronRight size={16} aria-hidden="true"/></button></li>)}</ul>:<div className="it-shelf-empty"><Layers3 size={25} aria-hidden="true"/><p>Chưa có phiếu trong nhóm này.</p><button type="button" onClick={()=>onFilter('all')}>Xem tất cả phiếu<ArrowUpRight size={14} aria-hidden="true"/></button></div>}
   <p className="it-shelf-note">Bộ lọc theo việc bạn đã ghi; trạng thái an toàn được theo dõi riêng.</p>
  </>:ready&&<div className="it-shelf-empty"><p>Chọn một sự cố rồi tạo phiếu khi bạn cần lưu lại.</p><button type="button" onClick={onChooseIncident}><Plus size={16} aria-hidden="true"/>Chọn sự cố</button></div>}
 </section>;
}
