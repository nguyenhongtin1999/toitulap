'use client';
import {ChevronDown,ClipboardList,CornerDownRight,MessageCircle,PenLine} from 'lucide-react';
import type {IncidentMessageScenario,IncidentObstacle} from '../lib/incident-playbook-types';

type Props={incidentId:string;caseId:string;stage:number;stepNumber?:number;items:IncidentObstacle[];opened:readonly string[];ready:boolean;scenario:IncidentMessageScenario;matchedId?:string;matchedLabel?:string;onToggle:(id:string,open:boolean)=>void;onDraft:(text:string,scenario?:IncidentMessageScenario)=>void;onTrack?:(obstacleId:string)=>void};

/** Only the selected case's obstacles appear, beside the stage they can block. */
export function IncidentStageObstacles({incidentId,caseId,stage,stepNumber=stage+1,items,opened,ready,scenario,matchedId,matchedLabel='ĐOẠN BẠN TÌM',onToggle,onDraft,onTrack}:Props){
 const current=items.filter(item=>item.stage===stage);
 if(!current.length)return null;
 return <div className="io-obstacles" role="group" aria-label={'Vướng mắc có thể gặp ở bước '+stepNumber}>
  {current.map(item=><details key={item.id} className="io-obstacle" data-il-found={item.id===matchedId||undefined} open={opened.includes(item.id)} onToggle={event=>{
   if(event.target!==event.currentTarget)return;
   const open=event.currentTarget.open;if(open!==opened.includes(item.id))onToggle(item.id,open);
  }}>
   <summary data-il-target={'obstacle-'+item.id}><span className="io-icon" aria-hidden="true"><CornerDownRight size={17}/></span><span><small>{item.id===matchedId?matchedLabel:'NẾU BẠN ĐANG VƯỚNG'}</small><strong>{item.title}</strong></span><ChevronDown size={17} aria-hidden="true"/></summary>
   <div className="io-body">{item.actions?<ul className="il-actions-list" aria-label="Việc cần làm khi bị vướng">{item.actions.map(action=><li key={action}>{action}</li>)}</ul>:<p>{item.next}</p>}
    <div className="io-question"><h4 id={'io-'+incidentId+'-'+caseId+'-'+item.id}><MessageCircle size={15} aria-hidden="true"/>Có thể hỏi</h4><blockquote aria-labelledby={'io-'+incidentId+'-'+caseId+'-'+item.id}>{item.ask}</blockquote><button type="button" disabled={!ready} onClick={()=>{if(ready)onDraft(item.ask,scenario);}}><PenLine size={16} aria-hidden="true"/>Chỉnh câu hỏi ở Soạn lời</button><small>{item.ask.includes('[')?'Điền phần trong ngoặc rồi tự gửi qua kênh phù hợp.':'Sửa cách xưng hô cho phù hợp rồi tự gửi qua kênh đã chọn.'}</small></div>
    <p className="io-expect"><strong>Cần được trả lời rõ</strong>{item.expect}</p>
    {onTrack&&<button type="button" className="ifp-track" disabled={!ready} onClick={()=>{if(ready)onTrack(item.id);}}><ClipboardList size={16} aria-hidden="true"/>Theo dõi điểm này</button>}
   </div>
  </details>)}
 </div>;
}
