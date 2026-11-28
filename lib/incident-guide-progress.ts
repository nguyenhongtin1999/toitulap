import {INCIDENT_PLAYBOOKS} from '../content/incident-playbooks';
import {INCIDENT_ACTION_DEFINITIONS} from '../content/incident-action-definitions';
import {incidentActionView, validActionSession} from './incident-action-engine';
import {incidentActionKey, type IncidentActionRecords, type IncidentActionStatus} from './incident-action-types';

export const INCIDENT_ACTION_STATUS_LABELS: Record<IncidentActionStatus, string> = {
  active: 'Đang xử lý', paused: 'Đã tạm dừng', waiting: 'Đang chờ phản hồi',
  resolved: 'Bạn đã xác nhận giải quyết xong', unresolved: 'Cần hỗ trợ thêm', stopped: 'Đã dừng xử lý',
};
export type IncidentGuideProgressEntry = {caseId: string; label: string; status: IncidentActionStatus; safety: boolean; done: number; total: number; changed: boolean; unavailable: boolean};

/** A read-only projection. Notes and tool input never enter the compact ticket view. */
export function incidentGuideProgress(incidentId: string, records: Readonly<IncidentActionRecords>): IncidentGuideProgressEntry[] {
  if (!Object.hasOwn(INCIDENT_PLAYBOOKS, incidentId)) return [];
  return INCIDENT_PLAYBOOKS[incidentId].branches.flatMap(branch => {
    const key = incidentActionKey(incidentId, branch.id), session = Object.hasOwn(records, key) ? records[key] : undefined;
    if (!validActionSession(session) || session.incidentId !== incidentId || session.caseId !== branch.id) return [];
    const view = incidentActionView(INCIDENT_ACTION_DEFINITIONS[key], session);
    return [{caseId: branch.id, label: branch.label, status: session.status, safety: session.mode === 'safety', done: view.done, total: view.snapshot.workflowNodes.length, changed: view.changed, unavailable: !!view.problem}];
  });
}
