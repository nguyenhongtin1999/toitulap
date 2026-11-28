import {ClipboardList,Pencil} from 'lucide-react';
import type {IncidentResultFact} from '../lib/incident-result-facts';

export function IncidentResultBreakdown({id,facts,record,ready,onEdit}:{id:string;facts:readonly IncidentResultFact[];record:boolean;ready:boolean;onEdit:(field:string)=>void}){
 if(!facts.length)return null;
 return <section className="ir-breakdown" data-record={record||undefined} aria-labelledby={id}>
  <header><span aria-hidden="true"><ClipboardList size={17}/></span><h3 id={id}>{record?'Tóm tắt thông tin':'Chi tiết từng khoản'}</h3></header>
  <dl>{facts.map(fact=><div className="ir-fact" key={fact.id} data-missing={fact.missing||undefined}>
   <dt>{fact.label}</dt><dd><div className="ir-fact-value"><span>{fact.value}</span>{fact.hint&&<small>{fact.hint}</small>}</div>{fact.field&&<button type="button" disabled={!ready} aria-label={'Sửa '+fact.label} title={'Sửa '+fact.label} onClick={()=>{if(ready)onEdit(fact.field!);}}><Pencil size={15} aria-hidden="true"/></button>}</dd>
  </div>)}</dl>
 </section>;
}
