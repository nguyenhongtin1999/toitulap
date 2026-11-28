import {INCIDENT_BY_ID} from '../content/incident-catalog';
import {incidentTicketCase} from './incident-branch';
import {readIncidentFollowup} from './incident-followup';
import type {Incident,IncidentFollowup,IncidentTicket} from './incident-types';

export type IncidentTicketFilter='all'|'active'|'reviewed'|'unplanned';
export type IncidentTicketEntry={incident:Incident;ticket:IncidentTicket;followup:IncidentFollowup|null;done:number;caseLabel?:string};
/** Display only real catalogue records. Count known steps once; never infer safety. */
export function incidentTicketEntries(ids:readonly string[],tickets:Readonly<Record<string,IncidentTicket>>):IncidentTicketEntry[]{
 const seen=new Set<string>(),entries:IncidentTicketEntry[]=[];
 for(const id of ids){
  if(seen.has(id)||!Object.hasOwn(INCIDENT_BY_ID,id)||!Object.hasOwn(tickets,id))continue;seen.add(id);
  const incident=INCIDENT_BY_ID[id],ticket=tickets[id];
  if(!ticket||ticket.incidentId!==id||!Array.isArray(ticket.completedSteps)||!ticket.completedSteps.every(step=>typeof step==='string')||typeof ticket.safe!=='boolean'||!['contact','evidence','checkpoint'].every(key=>typeof ticket[key as keyof IncidentTicket]==='string'))continue;
  entries.push({incident,ticket,followup:readIncidentFollowup(ticket),caseLabel:incidentTicketCase(ticket)?.label,done:incident.steps.filter(step=>ticket.completedSteps.includes(step)).length});
 }
 return entries;
}
export function filterIncidentTickets(entries:readonly IncidentTicketEntry[],filter:IncidentTicketFilter){
 return entries.filter(entry=>filter==='active'?!!entry.followup&&entry.followup.status!=='reviewed':filter==='reviewed'?entry.followup?.status==='reviewed':filter==='unplanned'?!entry.followup:true);
}
export function incidentTicketCounts(entries:readonly IncidentTicketEntry[]){
 return {all:entries.length,active:filterIncidentTickets(entries,'active').length,reviewed:filterIncidentTickets(entries,'reviewed').length,unplanned:filterIncidentTickets(entries,'unplanned').length};
}
