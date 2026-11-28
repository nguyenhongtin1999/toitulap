import type {IncidentPlaybook} from '../lib/incident-playbook-types';
import {INCIDENT_LIFE_GUIDES} from './incident-life-cases';
/** One authoritative case definition drives the guide and editable handoff. */
export const INCIDENT_CASE_MESSAGES:Record<string,Record<string,IncidentPlaybook['message']>>=Object.fromEntries(Object.entries(INCIDENT_LIFE_GUIDES).map(([id,guide])=>[id,Object.fromEntries(guide.cases.map(c=>[c.id,c.message]))]));
