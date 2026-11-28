import {INCIDENT_PLAYBOOKS} from '../content/incident-playbooks';

export type IncidentFollowupProposal={caseId:string;obstacleId:string};
/** A proposal identifies public guidance, never private text or a completed action. */
export function readIncidentFollowupProposal(id:string,value:unknown):IncidentFollowupProposal|undefined{
 if(!Object.hasOwn(INCIDENT_PLAYBOOKS,id)||!value||typeof value!=='object'||Array.isArray(value))return;
 const p=value as Record<string,unknown>;
 if(Object.keys(p).some(key=>!['caseId','obstacleId'].includes(key))||typeof p.caseId!=='string'||typeof p.obstacleId!=='string')return;
 const branch=INCIDENT_PLAYBOOKS[id].branches.find(b=>b.id===p.caseId);
 return branch?.obstacles?.some(item=>item.id===p.obstacleId)?{caseId:p.caseId,obstacleId:p.obstacleId}:undefined;
}
