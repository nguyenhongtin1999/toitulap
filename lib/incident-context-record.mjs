import {validIncidentFollowup} from './incident-followup-record.mjs';

/** Small shared registry for the account normalizer; no client UI dependency. */
export const INCIDENT_CASE_IDS=Object.freeze(Object.fromEntries(Object.entries({
 scam:['money-sent','credentials','suspicious'],key:['inside','missing','locksmith'],
 money:['bridge','food','bills'],overload:['right-now','too-many','lasting'],
 power:['gas','electric','water'],late:['not-left','on-way','missed'],
 phone:['iphone','android','unavailable'],'lost-documents':['identity','licence','other'],
 vehicle:['bike','car','service'],rent:['before-due','overdue','bill-error'],
 'fire-flood':['fire','flood','after'],'sick-alone':['mild','worse','alone'],
}).map(([id,cases])=>[id,Object.freeze(cases)])));
export const validIncidentCaseId=(incidentId,caseId)=>typeof incidentId==='string'&&Object.hasOwn(INCIDENT_CASE_IDS,incidentId)&&typeof caseId==='string'&&INCIDENT_CASE_IDS[incidentId].includes(caseId);
/** Invalid optional context must never erase the underlying evidence or task. */
export function normalizeIncidentCase(value,incidentId){
 if(!Object.hasOwn(value,'caseId')||validIncidentCaseId(incidentId,value.caseId))return value;
 const {caseId,...original}=value;return original;
}
/** An explicitly linked follow-up takes precedence over the original creation context. */
export function incidentTicketCaseId(ticket){
 if(!ticket||typeof ticket.incidentId!=='string')return undefined;
 if(validIncidentFollowup(ticket.followup)&&validIncidentCaseId(ticket.incidentId,ticket.followup.caseId))return ticket.followup.caseId;
 return validIncidentCaseId(ticket.incidentId,ticket.caseId)?ticket.caseId:undefined;
}
