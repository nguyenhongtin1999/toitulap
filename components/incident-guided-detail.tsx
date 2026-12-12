'use client';
import {useRef, useState} from 'react';
import {MessageCircle, ArrowUpRight} from 'lucide-react';
import {IncidentDetailPage, type IncidentDetailPageProps} from './incident-detail-page';
import {useIncidentActions} from './use-incident-actions';
import {LifeDialog} from './life-dialog';
import {INCIDENT_ACTION_DEFINITIONS} from '../content/incident-action-definitions';
import {INCIDENT_PLAYBOOKS} from '../content/incident-playbooks';
import {incidentActionView, detectIncidentSafety} from '../lib/incident-action-engine';
import {incidentActionKey, type IncidentActionCommand, type IncidentSafetyKind} from '../lib/incident-action-types';
import type {IncidentDetailActionFlow} from '../lib/incident-detail-action-flow';
import {readIncidentActions} from '../lib/incident-action-repository';
import type {IncidentWorkspace} from '../lib/incident-followup';

type Props = IncidentDetailPageProps & {owner: string; onCoach: (context: string) => void};
export function IncidentGuidedDetail({owner, onCoach, ...props}: Props) {
  const incidentId = props.incident.id;
  const [caseId, setCaseId] = useState(props.initialWorkspace?.branchId || INCIDENT_PLAYBOOKS[incidentId].branches[0].id);
  const [safety, setSafety] = useState<IncidentSafetyKind | null>(null);
  const [coachReview, setCoachReview] = useState(false), [includeNote, setIncludeNote] = useState(false);
  const store = useIncidentActions(owner, props.ready);
  const definition = INCIDENT_ACTION_DEFINITIONS[incidentActionKey(incidentId, caseId)];
  const session = store.records[incidentActionKey(incidentId, caseId)];
  const view = incidentActionView(definition, session);
  const lastTool = useRef({caseId, text: JSON.stringify(props.initialWorkspace?.tool || null)});
  const act = (action: Omit<IncidentActionCommand, 'id'>) => store.execute(definition, action);
  const stageFor = (id: string) => Number(id.split('action-').at(-1)) - 1;
  const nodeFor = (index: number) => definition.workflowNodes.find(node => node.nodeId === `${incidentId}:${caseId}:action-${index + 1}`);
  const recent = Object.values(store.records).filter(item => item.incidentId === incidentId && item.caseId !== caseId && !['resolved', 'stopped'].includes(item.status)).sort((a, b) => b.updatedAt - a.updatedAt)[0];
  const danger = (kind: IncidentSafetyKind) => {setSafety(kind); setCoachReview(false); void act({type: 'safety', safetyKind: kind});};
  const remember = (workspace: IncidentWorkspace) => {
    props.onWorkspaceChange?.(workspace);
    const text = JSON.stringify(workspace.tool), previous = lastTool.current;
    lastTool.current = {caseId: workspace.branchId, text};
    if (workspace.branchId !== caseId) {setCaseId(workspace.branchId); setSafety(null); return;}
    if (previous.caseId !== caseId || previous.text === text || !store.ready || text === JSON.stringify(session?.toolDraft)) return;
    // Only a changed tool draft is persisted; opening disclosures is not an action result.
    void act({type: 'tool_draft', toolDraft: workspace.tool});
  };
  const flow: IncidentDetailActionFlow = {
    caseId, definition, session, ready: store.ready, saving: store.saving, error: store.error,
    problem: view.problem, changed: view.changed, done: view.done, currentStage: stageFor(view.current.nodeId), complete: view.complete,
    safetyKind: safety || (session?.mode === 'safety' ? session.safetyKind || 'general' : null),
    restoreKey: caseId + ':' + (session?.createdAt || 'new'), toolDraft: session?.toolDraft,
    resumeCase: recent ? {id: recent.caseId, label: recent.snapshot.caseLabel} : undefined,
    available: index => {const node = nodeFor(index); return !!node && (!session || session.status === 'active') && node.prerequisites.every(id => session?.completedNodeIds.includes(id));},
    confirm: async index => {
      const node = nodeFor(index); if (!node || store.saving || !store.ready) return {ok: false};
      if (!await act({type: 'complete', nodeId: node.nodeId})) return {ok: false};
      const saved = (await readIncidentActions(owner))[incidentActionKey(incidentId, caseId)];
      return {ok: true, nextStage: saved && saved.completedNodeIds.length < definition.workflowNodes.length ? stageFor(saved.currentNodeId) : undefined};
    },
    cannot: async index => {const node = nodeFor(index); return !!node && await act({type: 'cannot', nodeId: node.nodeId});},
    pause: () => act({type: 'pause'}), resume: () => act({type: 'resume'}), wait: () => act({type: 'wait'}),
    resolve: () => act({type: 'resolve'}), unresolved: () => act({type: 'unresolved'}), stop: () => act({type: 'stop'}),
    refresh: () => act({type: 'refresh_content'}), reload: store.reload,
    saveNote: note => {void act({type: 'note', note}); const kind = detectIncidentSafety(note); if (kind) danger(kind);},
    safety: danger,
    leaveSafety: async () => {if (!session || await act({type: 'leave_safety'})) setSafety(null);},
    reviewCoach: () => {setIncludeNote(false); setCoachReview(true);},
  };
  const context = [
    'Tôi đang xử lý: ' + definition.title + ' — ' + definition.caseLabel + '.',
    'Bước đang xem: ' + view.current.title + '.',
    'Tôi đã xác nhận: ' + (view.snapshot.workflowNodes.filter(node => session?.completedNodeIds.includes(node.nodeId)).map(node => node.title).join('; ') || 'chưa có bước nào') + '.',
    'Giúp tôi hiểu bước tiếp theo hoặc soạn lời nhắn. Không tự xác nhận đã gọi, đã gửi yêu cầu hoặc đã giải quyết xong.',
    ...(includeNote && session?.note ? ['Ghi chú tôi chọn chia sẻ: ' + session.note] : []),
  ].join('\n');
  return <>
    <IncidentDetailPage {...props} ready={props.ready&&store.ready} onWorkspaceChange={remember} actionFlow={flow} actionRecords={store.records}
      onDraft={async (...args) => {await store.settle(); props.onDraft(...args);}}
      onNote={async body => {await store.settle(); props.onNote(body);}}
      onOpenTool={async target => {await store.settle(); props.onOpenTool(target);}}
      onOpenFix={props.onOpenFix && (async ref => {await store.settle(); props.onOpenFix!(ref);})}/>
    {coachReview && <LifeDialog title="Nhờ Cò Vàng theo tình huống" className="wb-panel iflow-coach-sheet" scrollBody onClose={() => setCoachReview(false)}>
      <p className="life-caption">Xem lại tình huống và các bước bạn đã xác nhận trước khi chuyển sang Cò Vàng.</p><pre>{context}</pre>
      {session?.note && <label><input type="checkbox" checked={includeNote} onChange={event => setIncludeNote(event.target.checked)}/>Kèm ghi chú của tôi</label>}
      <button type="button" className="life-primary" onClick={async () => {await store.settle(); onCoach(context);}}><MessageCircle size={18} aria-hidden="true"/>Mở bản nháp với Cò Vàng<ArrowUpRight size={17} aria-hidden="true"/></button>
    </LifeDialog>}
  </>;
}
