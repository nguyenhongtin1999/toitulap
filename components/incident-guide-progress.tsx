import {CheckCircle2, ChevronRight, CircleHelp, ClipboardCheck, Clock3, PenLine, ShieldAlert} from 'lucide-react';
import type {IncidentActionRecords} from '../lib/incident-action-types';
import {incidentGuideProgress, INCIDENT_ACTION_STATUS_LABELS} from '../lib/incident-guide-progress';

export function IncidentGuideProgress({incidentId, records, ready, error, saving, onReload, onGuide, onFollowup, onResumeDraft, draftLabel, followupError}: {
  incidentId: string; records: Readonly<IncidentActionRecords>; ready: boolean; error: string; saving: boolean;
  onReload: () => void; onGuide: (caseId: string) => void;
  onFollowup?: (caseId: string) => void; onResumeDraft?: () => void; draftLabel?: string; followupError?: string;
}) {
  const entries = ready ? incidentGuideProgress(incidentId, records) : [];
  if (ready && !entries.length && !error) return null;
  return <section className="iflow-ticket-progress ip-glass" aria-labelledby="iflow-ticket-progress-title">
    <header><ClipboardCheck size={22} aria-hidden="true"/><div><span>VIỆC ĐÃ GHI TRONG HƯỚNG DẪN</span><h2 id="iflow-ticket-progress-title">Tiến độ hướng dẫn</h2></div></header>
    {!ready && !error && <p role="status">Đang đọc tiến độ trên thiết bị…</p>}
    {error && <div className="iflow-error" role="alert"><p>{error}</p><button type="button" disabled={saving} onClick={onReload}>Đọc lại tiến độ</button></div>}
    {entries.length > 0 && <><ul aria-label="Tiến độ theo từng tình huống">{entries.map(entry => {
      const Icon = entry.safety ? ShieldAlert : entry.status === 'resolved' ? CheckCircle2 : entry.status === 'unresolved' ? CircleHelp : Clock3;
      return <li key={entry.caseId} data-case-id={entry.caseId} data-status={entry.status} data-safety={entry.safety || undefined}>
        <h3>{entry.label}</h3>
        <span className="iflow-ticket-state"><Icon size={17} aria-hidden="true"/>{entry.safety ? 'Đang mở trợ giúp an toàn' : INCIDENT_ACTION_STATUS_LABELS[entry.status]}</span>
        <p><strong>{entry.done}/{entry.total}</strong> bước bạn đã xác nhận</p>
        {(entry.unavailable || entry.changed) && <small className="iflow-ticket-review">{entry.unavailable ? 'Hướng dẫn đang được rà soát. Mở để xem thông báo và trợ giúp.' : 'Hướng dẫn đã đổi. Xem lại trước khi tiếp tục.'}</small>}
        <button type="button" disabled={!ready || saving} aria-label={'Mở lại hướng dẫn: ' + entry.label} onClick={() => {if (ready && !saving) onGuide(entry.caseId);}}>Mở lại đúng tình huống<ChevronRight size={16} aria-hidden="true"/></button>
        {onFollowup && !entry.safety && !entry.changed && !entry.unavailable && ['waiting', 'unresolved'].includes(entry.status) && <button type="button" className="iflow-guide-followup" disabled={!ready || saving || !!error} aria-label={'Ghi việc theo dõi: ' + entry.label} onClick={() => {if (ready && !saving && !error) onFollowup(entry.caseId);}}><PenLine size={16} aria-hidden="true"/>Ghi việc cần hỏi lại</button>}
      </li>;
    })}</ul><p className="iflow-caption">Tiến độ được giữ trên thiết bị này. Mở hướng dẫn để xem ghi chú, công cụ và cập nhật kết quả.</p></>}
    {followupError && <p className="ip-action-error" role="alert">{followupError}</p>}
    {onResumeDraft && <div className="iflow-followup-draft"><p>Nháp đang mở · {draftLabel || 'Chưa liên kết tình huống'}</p><button type="button" className="incident-detail-secondary" disabled={!ready || saving} onClick={onResumeDraft}><PenLine size={16} aria-hidden="true"/>Tiếp tục bản nháp</button><small>Hoàn tất hoặc chọn “Huỷ sửa” trước khi chuẩn bị việc khác.</small></div>}
  </section>;
}
