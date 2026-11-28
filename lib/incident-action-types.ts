import type {IncidentToolDraft} from './incident-tools';
export type IncidentActionMode = 'everyday' | 'priority' | 'safety';
export type IncidentSafetyKind = 'general' | 'fire' | 'gas' | 'flood' | 'medical' | 'violence';
export type IncidentActionStatus = 'active' | 'paused' | 'waiting' | 'resolved' | 'unresolved' | 'stopped';
export type IncidentPublicationStatus = 'draft' | 'in_review' | 'published' | 'quarantined' | 'withdrawn' | 'expired';

export type IncidentActionNode = {
  nodeId: string;
  nodeType: 'action';
  title: string;
  instruction: string[];
  prerequisites: string[];
  completionCriteria: string;
  fallbackActions: string[];
  linkedTool: boolean;
};

export type IncidentActionDefinition = {
  incidentId: string;
  caseId: string;
  title: string;
  caseLabel: string;
  summary: string;
  category: string;
  riskLevel: 'everyday' | 'priority';
  entryConditions: string[];
  workflowNodes: IncidentActionNode[];
  fallbackActions: string[];
  linkedTools: {target: string; label: string}[];
  sourceReferences: {label: string; url: string; scope: string}[];
  result: string;
  avoid: string;
  contentVersion: string;
  reviewedAt: string;
  expiresAt: string | null;
  publicationStatus: IncidentPublicationStatus;
};

export type IncidentActionEvent = {id: string; type: string; nodeId?: string; at: number; contentVersion: string};
export type IncidentActionSession = {
  schema: 1;
  incidentId: string;
  caseId: string;
  revision: number;
  status: IncidentActionStatus;
  mode: IncidentActionMode;
  safetyKind?: IncidentSafetyKind;
  currentNodeId: string;
  completedNodeIds: string[];
  unableNodeIds: string[];
  note: string;
  toolDraft?: IncidentToolDraft;
  snapshot: IncidentActionDefinition;
  previousSnapshots: IncidentActionDefinition[];
  events: IncidentActionEvent[];
  createdAt: number;
  updatedAt: number;
};
export type IncidentActionRecords = Record<string, IncidentActionSession>;
export type IncidentActionCommand = {
  id: string;
  type: 'start' | 'complete' | 'revisit' | 'cannot' | 'pause' | 'resume' | 'wait' | 'resolve' | 'unresolved' | 'stop' | 'note' | 'tool_draft' | 'safety' | 'leave_safety' | 'refresh_content';
  nodeId?: string;
  note?: string;
  toolDraft?: IncidentToolDraft;
  safetyKind?: IncidentSafetyKind;
};
export const incidentActionKey = (incidentId: string, caseId: string) => incidentId + ':' + caseId;
