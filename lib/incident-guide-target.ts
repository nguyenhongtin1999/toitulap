import {INCIDENT_PLAYBOOKS} from '../content/incident-playbooks';
import type {IncidentWorkspace} from './incident-followup';

export type IncidentGuideTarget={stage:0|1|2;obstacleId?:string};
export type IncidentGuideLaunch={owner:string;incidentId:string;caseId:string;nonce:number;target:IncidentGuideTarget;source?:'search'|'return'};

/** Public content locations only; never turn arbitrary input into a DOM selector. */
export function readIncidentGuideTarget(id:string,caseId:string,value:unknown):IncidentGuideTarget|undefined{
 if(!Object.hasOwn(INCIDENT_PLAYBOOKS,id)||!value||typeof value!=='object'||Array.isArray(value))return;
 const branch=INCIDENT_PLAYBOOKS[id].branches.find(b=>b.id===caseId),v=value as Record<string,unknown>;
 if(!branch||Object.keys(v).some(key=>!['stage','obstacleId'].includes(key))||!Number.isInteger(v.stage)||!branch.workflow?.[v.stage as number])return;
 const stage=v.stage as 0|1|2;
 if(v.obstacleId!==undefined&&(typeof v.obstacleId!=='string'||!branch.obstacles?.some(item=>item.id===v.obstacleId&&item.stage===stage)))return;
 return {stage,...(typeof v.obstacleId==='string'?{obstacleId:v.obstacleId}:{})};
}
export const incidentGuideTargetKey=(target:IncidentGuideTarget):`obstacle-${string}`|`stage-${number}`=>target.obstacleId?`obstacle-${target.obstacleId}`:`stage-${target.stage}`;

/** Opening a found passage changes only the selected case's disclosure state. */
export function prepareIncidentGuideTarget(id:string,workspace:IncidentWorkspace,value:unknown):IncidentWorkspace{
 const target=readIncidentGuideTarget(id,workspace.branchId,value);if(!target)return workspace;
 const view=workspace.views?.[workspace.branchId]||{stages:[0],tool:false,message:false,related:false};
 return {...workspace,views:{...workspace.views,[workspace.branchId]:{...view,stages:[...new Set([...view.stages,target.stage])],...(target.obstacleId?{obstacles:[...new Set([...(view.obstacles||[]),target.obstacleId])]}:{})}}};
}
/** Owner-scoped, single-launch metadata is never added to persisted work. */
export function incidentGuideLaunchForOwner(value:IncidentGuideLaunch|null|undefined,owner:string):IncidentGuideLaunch|undefined{
 if(!value||value.owner!==owner||!Number.isSafeInteger(value.nonce)||value.nonce<1||value.source!==undefined&&!['search','return'].includes(value.source))return;
 const target=readIncidentGuideTarget(value.incidentId,value.caseId,value.target);
 return target?{...value,target}:undefined;
}
