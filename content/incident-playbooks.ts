import type {IncidentPlaybook} from '../lib/incident-playbook-types';
import {INCIDENT_LIFE_GUIDES} from './incident-life-cases';
import {INCIDENT_OBSTACLES} from './incident-obstacles';
import {INCIDENT_CASE_PREP} from './incident-case-prep';
export const INCIDENT_REVIEWED_AT='28/11/2026';
/** Everyday / recovery workflows. Stable incident IDs preserve existing records. */
export const INCIDENT_PLAYBOOKS:Record<string,IncidentPlaybook>=Object.fromEntries(Object.entries(INCIDENT_LIFE_GUIDES).map(([id,guide])=>{
 const first=guide.cases[0];
 return [id,{reviewedAt:INCIDENT_REVIEWED_AT,intro:guide.intro,escalation:{title:'Phạm vi sử dụng',signals:[],action:guide.boundary},branches:guide.cases.map(branch=>({...branch,...INCIDENT_CASE_PREP[id]?.[branch.id],obstacles:INCIDENT_OBSTACLES[id]?.[branch.id]||[]})),steps:first.workflow.map(({body,check})=>({body,check})) as IncidentPlaybook['steps'],avoid:[first.finish.avoid],resolution:{checks:[first.finish.result],next:first.finish.fallback,prevent:guide.prevent},tool:first.tool,message:first.message,related:guide.related,sources:guide.sources}];
})) as Record<string,IncidentPlaybook>;
