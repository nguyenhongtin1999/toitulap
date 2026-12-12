'use client';
import {useEffect, useId, useRef, useState} from 'react';
import {Check, CheckCircle2, ChevronDown, ChevronRight, ClipboardCheck, Clock3, CircleHelp, Pause, Play, ShieldAlert, SlidersHorizontal, Sparkles} from 'lucide-react';
import type {IncidentDetailActionFlow} from '../lib/incident-detail-action-flow';
import {incidentGuidePresentation} from '../lib/incident-guide-presentation';
import {INCIDENT_ACTION_STATUS_LABELS as STATUS} from '../lib/incident-guide-progress';

const OUTCOME = {
  waiting: {Icon: Clock3, detail: 'Các bước đã làm được giữ. Khi có phản hồi, bạn có thể cập nhật kết quả tại đây.', action: 'Cập nhật kết quả'},
  unresolved: {Icon: CircleHelp, detail: 'Các bước đã làm được giữ. Bạn có thể tìm người hỗ trợ hoặc cập nhật kết quả khi có tiến triển.', action: 'Cập nhật kết quả'},
  resolved: {Icon: CheckCircle2, detail: 'Bạn đã xác nhận việc này đã ổn. Nếu tình hình thay đổi, bạn có thể mở lại để cập nhật.', action: 'Mở lại để cập nhật'},
  paused: {Icon: Pause, detail: 'Các bước đã ghi vẫn được giữ. Tiếp tục khi bạn sẵn sàng đối chiếu và ghi kết quả.', action: 'Tiếp tục ghi kết quả'},
  stopped: {Icon: Pause, detail: 'Phiên xử lý đã dừng, bản ghi vẫn được giữ. Bạn có thể mở lại khi cần cập nhật kết quả.', action: 'Mở lại để cập nhật'},
};

/** `progress={false}`: tiến độ đã hiện ở đầu trang nên thanh này chỉ giữ trạng thái và nút tạm dừng/chờ. */
export function IncidentFlowToolbar({flow, onCase, onHelp, progress = true}: {flow: IncidentDetailActionFlow; onCase: (id: string) => void; onHelp: () => void; progress?: boolean}) {
  const presentation = incidentGuidePresentation(flow.definition.incidentId, flow.caseId), guided = !!presentation;
  return <div className="iflow-toolbar">
    {flow.error && <div className="iflow-error" role="alert"><p>{flow.error}</p><button type="button" onClick={() => void flow.reload()}>Đọc lại tiến độ</button></div>}
    {flow.problem ? <div className="iflow-error"><p>{flow.problem}</p><button type="button" onClick={onHelp}>Chọn kênh trợ giúp</button></div> : flow.changed ? <div className="iflow-notice"><p>Hướng dẫn đã đổi. Bản cũ và các bước bạn đã ghi vẫn được giữ.</p><button type="button" disabled={flow.saving} onClick={() => void flow.refresh()}>Xem bản hiện tại để tiếp tục</button></div> : <>
      {progress && <><div className="iflow-progress-row"><span className="iflow-progress-count"><CheckCircle2 size={16} aria-hidden="true"/><strong>{flow.done}/{flow.definition.workflowNodes.length}</strong> bước bạn xác nhận</span><small role="status">{flow.saving ? 'Đang lưu…' : flow.session ? 'Đã lưu trên thiết bị' : 'Xác nhận sau khi thực hiện'}</small></div>
      <div className="iflow-track" aria-hidden="true">{flow.definition.workflowNodes.map(node => <i key={node.nodeId} data-done={flow.session?.completedNodeIds.includes(node.nodeId) || undefined}/>)}</div></>}
      {guided && flow.session?.status === 'active' && <div className="guide-session-actions"><button type="button" disabled={flow.saving} onClick={() => void flow.pause()}><Pause size={15} aria-hidden="true"/>Tạm dừng</button>{!flow.complete && <button type="button" disabled={flow.saving} onClick={() => void flow.wait()}><Clock3 size={15} aria-hidden="true"/>{presentation?.waitingLabel||'Chờ phản hồi'}</button>}</div>}
      {flow.session && flow.session.status !== 'active' && <div className="iflow-status" role={flow.complete ? undefined : 'status'}><div><Clock3 size={18} aria-hidden="true"/><span><strong>{STATUS[flow.session.status]}</strong><small>{flow.session.status === 'waiting' ? 'Quay lại khi có phản hồi từ nơi nhận.' : 'Các bước đã ghi vẫn được giữ.'}</small></span></div><button type="button" disabled={flow.saving} onClick={() => void flow.resume()}><Play size={15} aria-hidden="true"/>Tiếp tục</button></div>}
      {flow.definition.riskLevel === 'priority' && <p className="iflow-priority"><Clock3 size={15} aria-hidden="true"/>Ưu tiên việc chặn thiệt hại. Bạn có thể mở các bước độc lập theo thứ tự cần làm.</p>}
      {flow.resumeCase && <button type="button" className="iflow-resume-case" disabled={flow.saving} onClick={() => onCase(flow.resumeCase!.id)}><span>Tiếp tục việc đã lưu<small>{flow.resumeCase.label}</small></span><ChevronRight size={16} aria-hidden="true"/></button>}
    </>}
  </div>;
}

export function IncidentFlowStepAction({flow, index, onConfirmed, onFallback}: {flow: IncidentDetailActionFlow; index: number; onConfirmed: (index?: number) => void; onFallback: () => void}) {
  const [busy, setBusy] = useState(false);
  const id = `${flow.definition.incidentId}:${flow.caseId}:action-${index + 1}`;
  const done = !!flow.session?.completedNodeIds.includes(id);
  const disabled = busy || flow.saving || !flow.ready || !!flow.problem || flow.changed;
  const presentation = incidentGuidePresentation(flow.definition.incidentId, flow.caseId);
  return <div className="iflow-step-actions">
    {done ? <p className="iflow-step-done"><CheckCircle2 size={17} aria-hidden="true"/>Bạn đã xác nhận thực hiện bước này.</p> : <>
      <button type="button" className="incident-detail-primary iflow-confirm" disabled={disabled || !flow.available(index)} onClick={async () => {if (busy) return; setBusy(true); try {const result = await flow.confirm(index); if (result.ok) onConfirmed(result.nextStage);} finally {setBusy(false);}}}><Check size={18} aria-hidden="true"/>{busy ? 'Đang lưu…' : presentation ? presentation.confirmations[index] : 'Tôi đã thực hiện'}<ChevronRight size={17} aria-hidden="true"/></button>
      <button type="button" className="incident-detail-text-action iflow-cannot" disabled={disabled || !flow.available(index)} onClick={async () => {if (await flow.cannot(index)) onFallback();}}><CircleHelp size={16} aria-hidden="true"/>Chưa thực hiện được</button>
      {!flow.available(index) && (!flow.session || flow.session.status === 'active') && flow.definition.riskLevel !== 'priority' && <p className="iflow-caption">Bạn có thể xem trước. Xác nhận bước trước để ghi tiếp tiến độ.</p>}
    </>}
  </div>;
}

function IncidentFlowNote({flow}: {flow: IncidentDetailActionFlow}) {
  const [draft, setDraft] = useState(flow.session?.note || '');
  return <details className="iflow-note"><summary>Ghi chú cho việc đang xử lý<small>{draft === (flow.session?.note || '') ? 'Không bắt buộc' : 'Chưa lưu xong'}</small></summary><label>Điều cần nhớ<textarea rows={3} maxLength={2000} value={draft} onChange={event => {setDraft(event.target.value); flow.saveNote(event.target.value);}} placeholder="Việc đang chờ, điều muốn hỏi lại…"/></label><p className="iflow-caption">Lưu riêng trên thiết bị. Không ghi mật khẩu, mã OTP hoặc số giấy tờ đầy đủ.</p>{draft !== (flow.session?.note || '') && <button type="button" onClick={() => flow.saveNote(draft)}>Lưu lại ghi chú</button>}</details>;
}

function IncidentFlowOutcomes({flow, onHelp}: {flow: IncidentDetailActionFlow; onHelp: () => void}) {
  const presentation = incidentGuidePresentation(flow.definition.incidentId, flow.caseId);
  const status = flow.session?.status;
  const selected = status && status !== 'active' ? OUTCOME[status] : null;
  const disabled = !flow.ready || flow.saving || !!flow.problem || flow.changed;
  const container = useRef<HTMLDivElement>(null), summary = useRef<HTMLDivElement>(null), localAction = useRef(false);
  useEffect(() => {
    // Keep keyboard focus here only after an action taken in this result card.
    if (!localAction.current) return;
    localAction.current = false;
    (status === 'active' ? container.current?.querySelector('button') : summary.current)?.focus({preventScroll: true});
  }, [status]);
  const update = async (action: () => Promise<boolean>) => {
    localAction.current = true;
    if (!await action()) localAction.current = false;
  };
  return <div ref={container} className="iflow-outcomes" data-outcome-status={status} aria-busy={flow.saving || undefined}>
    <div ref={summary} tabIndex={-1} className="iflow-outcome-summary" role={selected ? 'status' : undefined}>
      <span>{selected ? 'KẾT QUẢ BẠN ĐÃ GHI' : 'SAU KHI ĐỐI CHIẾU KẾT QUẢ'}</span>
      <h3>{selected && <selected.Icon size={21} aria-hidden="true"/>}<span>{selected && status ? STATUS[status] : presentation?.outcomeTitle || 'Việc đã ổn chưa?'}</span></h3>
      <p>{selected?.detail || presentation?.outcomeDetail || 'Đã làm các bước chưa đồng nghĩa sự cố đã được giải quyết.'}</p>
      {selected && <small className="iflow-outcome-retained">{flow.done}/{flow.definition.workflowNodes.length} bước đã xác nhận · Bản ghi vẫn được giữ</small>}
    </div>
    {flow.error && <p className="iflow-outcome-error">{flow.error}</p>}
    {(flow.problem || flow.changed) && <p className="iflow-caption">Xem thông báo ở phần tiến độ trước khi cập nhật kết quả.</p>}
    {status === 'active' && <>
      <button type="button" className="incident-detail-primary" disabled={disabled} onClick={() => void update(flow.resolve)}><CheckCircle2 size={18} aria-hidden="true"/>Tôi xác nhận đã giải quyết</button>
      <button type="button" className="incident-detail-secondary" disabled={disabled} onClick={() => void update(flow.wait)}><Clock3 size={17} aria-hidden="true"/>Đã làm phần mình, đang chờ</button>
      <button type="button" className="incident-detail-secondary" disabled={disabled} onClick={() => void update(flow.unresolved)}><CircleHelp size={17} aria-hidden="true"/>Chưa giải quyết, cần hỗ trợ</button>
    </>}
    {status === 'unresolved' && <button type="button" className="incident-detail-primary" onClick={onHelp}><CircleHelp size={18} aria-hidden="true"/>Tìm người hỗ trợ<ChevronRight size={17} aria-hidden="true"/></button>}
    {selected && <button type="button" className="incident-detail-secondary iflow-update-outcome" disabled={disabled} onClick={() => void update(flow.resume)}><Play size={16} aria-hidden="true"/>{selected.action}</button>}
  </div>;
}

export function IncidentFlowFooter({flow, onHelp, onTicket}: {flow: IncidentDetailActionFlow; onHelp: () => void; onTicket?: () => void}) {
  const guided = !!incidentGuidePresentation(flow.definition.incidentId, flow.caseId);
  const [options, setOptions] = useState(false), optionsId = useId();
  return <section className="iflow-footer" aria-label="Giữ và tiếp tục việc đang xử lý">
    {flow.complete && <IncidentFlowOutcomes flow={flow} onHelp={onHelp}/>}
    {flow.session && onTicket && <button type="button" className="incident-detail-secondary iflow-ticket-link" disabled={!flow.ready || flow.saving} onClick={onTicket}><ClipboardCheck size={18} aria-hidden="true"/>Xem tiến độ trong Phiếu của tôi<ChevronRight size={16} aria-hidden="true"/></button>}
    <div className="iflow-utility-actions" data-row="tools"><button type="button" className="iflow-coach" disabled={!flow.ready || flow.saving} onClick={flow.reviewCoach}><Sparkles size={17} aria-hidden="true"/>Nhờ Cò Vàng</button>{!guided && flow.session?.status === 'active' && <button type="button" disabled={flow.saving} onClick={() => void flow.pause()}><Pause size={16} aria-hidden="true"/>Tạm dừng</button>}{!guided && flow.session?.status === 'active' && !flow.complete && <button type="button" disabled={flow.saving} onClick={() => void flow.wait()}><Clock3 size={16} aria-hidden="true"/>Chờ kết quả</button>}<button type="button" className="iflow-options-toggle" aria-expanded={options} aria-controls={optionsId} onClick={() => setOptions(open => !open)}><SlidersHorizontal size={16} aria-hidden="true"/>Tùy chọn<ChevronDown size={15} aria-hidden="true"/></button></div>
    {options && <div id={optionsId} className="iflow-session-options" role="group" aria-label="Tùy chọn phiên xử lý">{flow.session && !['stopped','resolved'].includes(flow.session.status) && <button type="button" disabled={flow.saving} onClick={() => void flow.stop()}>Dừng xử lý · giữ bản ghi</button>}<button type="button" onClick={() => flow.safety('general')}><ShieldAlert size={16} aria-hidden="true"/>Đang có dấu hiệu nguy hiểm</button></div>}
    {flow.session && <IncidentFlowNote key={flow.restoreKey} flow={flow}/>}
    {!flow.complete && flow.session?.status === 'unresolved' && <button type="button" className="incident-detail-secondary" onClick={onHelp}>Tìm người hỗ trợ<ChevronRight size={17}/></button>}
  </section>;
}
