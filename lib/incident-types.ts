import type {LucideIcon} from 'lucide-react';

export type IncidentCategory='An toàn'|'Mất mát'|'Tiền & nhà'|'Sức khỏe'|'Di chuyển'|'Việc & lịch';
export type Incident={id:string;title:string;Icon:LucideIcon;tone:'yellow'|'blue'|'violet'|'mint'|'coral'|'ink'|'pink';category:IncidentCategory;keywords:string[];first:string;avoid:string;steps:string[]};
export type IncidentFollowup={task:string;contact:string;status:'todo'|'waiting'|'reviewed';outcome:string;caseId?:string};
export type IncidentTicket={incidentId:string;completedSteps:string[];contact:string;evidence:string;checkpoint:string;safe:boolean;followup?:IncidentFollowup;caseId?:string};
export type IncidentTab='guide'|'ticket';
