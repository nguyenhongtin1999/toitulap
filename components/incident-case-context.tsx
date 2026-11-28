import {ChevronRight,Route} from 'lucide-react';
import {incidentTicketCase} from '../lib/incident-branch';
import type {IncidentTicket} from '../lib/incident-types';

export function IncidentCaseContext({ticket,onGuide}:{ticket:IncidentTicket;onGuide:(caseId?:string)=>void}){
 const linked=incidentTicketCase(ticket);
 return <section className="ic-context ip-glass" aria-labelledby="ic-context-title" data-case-id={linked?.id}>
  <header><span aria-hidden="true"><Route size={22}/></span><div><small>{linked?'TÌNH HUỐNG ĐÃ CHỌN':'TIẾP TỤC ĐÚNG TÌNH HUỐNG'}</small><h2 id="ic-context-title">{linked?.label||'Chưa chọn trường hợp'}</h2></div></header>
  <p>{linked?linked.title:'Khi ghi hoặc chỉnh sửa việc theo dõi, bạn có thể chọn trường hợp phù hợp để lần sau mở lại đúng hướng dẫn.'}</p>
  <button type="button" onClick={()=>onGuide(linked?.id)}>{linked?'Mở hướng dẫn này':'Xem các trường hợp'}<ChevronRight size={16} aria-hidden="true"/></button>
 </section>;
}
