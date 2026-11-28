import type {IncidentPlaybook} from './incident-playbook-types';
import type {IncidentTicket} from './incident-types';
import {INCIDENT_PLAYBOOKS} from '../content/incident-playbooks';
import {incidentTicketCaseId} from './incident-context-record.mjs';
/** Use the selected case's tool consistently in forms, validation and exports. */
export function incidentBranchBook(book:IncidentPlaybook,branchId:string):IncidentPlaybook{
 const branch=book.branches.find(b=>b.id===branchId);
 return branch?.tool?{...book,tool:branch.tool}:book;
}
export function incidentTicketCase(ticket?:IncidentTicket){
 if(!ticket||!Object.hasOwn(INCIDENT_PLAYBOOKS,ticket.incidentId))return undefined;
 const caseId=incidentTicketCaseId(ticket);
 return caseId?INCIDENT_PLAYBOOKS[ticket.incidentId].branches.find(branch=>branch.id===caseId):undefined;
}
