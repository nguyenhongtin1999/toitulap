import {INCIDENT_PLAYBOOKS} from '../content/incident-playbooks';
import {INCIDENT_FOLLOWUPS} from '../content/incident-followups';
import {incidentGuideProgress} from './incident-guide-progress';
import {validIncidentFollowup} from './incident-followup-record.mjs';
import {validIncidentCaseId} from './incident-context-record.mjs';
import type {IncidentActionRecords} from './incident-action-types';
import type {IncidentFollowupEditor} from './incident-followup';
import type {IncidentFollowup} from './incident-types';

/** Prepare a reviewable draft from public case copy, without saving or copying guide notes. */
export function incidentGuideFollowupDraft(incidentId: string, caseId: string, records: Readonly<IncidentActionRecords>, current: IncidentFollowup | null): IncidentFollowupEditor {
  const entry = incidentGuideProgress(incidentId, records).find(entry => entry.caseId === caseId);
  if (!entry || entry.safety || entry.changed || entry.unavailable || !['waiting', 'unresolved'].includes(entry.status)) throw new Error('Mở lại hướng dẫn để kiểm tra tiến độ trước khi ghi việc cần hỏi lại.');
  if (current && (!validIncidentFollowup(current) || current.caseId !== undefined && !validIncidentCaseId(incidentId, current.caseId))) throw new Error('Việc đang theo dõi chưa hợp lệ. Mở lại phiếu để kiểm tra.');
  if (current?.caseId === caseId) return {expected: {...current}, value: {...current}};
  const index = INCIDENT_PLAYBOOKS[incidentId].branches.findIndex(branch => branch.id === caseId);
  const task = INCIDENT_FOLLOWUPS[incidentId]?.tasks[index];
  if (!task || task.length > 240) throw new Error('Chưa có gợi ý phù hợp. Bạn có thể tự ghi việc trong phiếu.');
  return {expected: current ? {...current} : null, value: {task, contact: '', status: entry.status === 'waiting' ? 'waiting' : 'todo', outcome: '', caseId}, ...(current ? {replacesCurrent: true} : {})};
}
