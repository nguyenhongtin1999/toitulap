import {INCIDENTS} from './incident-catalog';
import {INCIDENT_PLAYBOOKS} from './incident-playbooks';
import type {IncidentActionDefinition} from '../lib/incident-action-types';
import {incidentActionKey} from '../lib/incident-action-types';

// Adapt the existing published library. Never duplicate the canonical instructions.
// The original review date is retained; interface work does not constitute a new content review.
export const INCIDENT_ACTION_DEFINITIONS: Record<string, IncidentActionDefinition> = Object.fromEntries(
  INCIDENTS.flatMap(incident => INCIDENT_PLAYBOOKS[incident.id].branches.map(branch => {
    const book = INCIDENT_PLAYBOOKS[incident.id];
    const priority = incident.id === 'phone' || incident.id === 'scam' && branch.id !== 'credentials';
    const nodeIds = (branch.workflow || []).map((_, index) => `${incident.id}:${branch.id}:action-${index + 1}`);
    const definition: IncidentActionDefinition = {
      incidentId: incident.id, caseId: branch.id, title: incident.title, caseLabel: branch.label,
      summary: branch.title, category: incident.category, riskLevel: priority ? 'priority' : 'everyday',
      entryConditions: branch.actions,
      workflowNodes: (branch.workflow || []).map((step, index) => ({
        nodeId: nodeIds[index], nodeType: 'action', title: step.title,
        instruction: step.actions || [step.body], prerequisites: priority || index === 0 ? [] : [nodeIds[index - 1]],
        completionCriteria: step.check,
        fallbackActions: (branch.obstacles || []).filter(item => item.stage === index).flatMap(item => item.actions || [item.next]),
        linkedTool: index === (branch.toolAt ?? 1),
      })),
      fallbackActions: [branch.finish?.fallback || book.resolution.next],
      linkedTools: book.related.map(tool => ({target: tool.target, label: tool.label})),
      sourceReferences: book.sources.map(source => ({...source})),
      result: branch.finish?.result || book.resolution.checks.join(' '), avoid: branch.finish?.avoid || incident.avoid,
      contentVersion: 'life-2026-11-28.sab-1', reviewedAt: '2026-11-28', expiresAt: null, publicationStatus: 'published',
    };
    // Contact the bank before collecting supplementary details. Independent actions remain accessible.
    if (incident.id === 'scam' && branch.id === 'money-sent') definition.workflowNodes = [definition.workflowNodes[1], definition.workflowNodes[0], definition.workflowNodes[2]];
    return [incidentActionKey(incident.id, branch.id), definition];
  }))
);
