import type {IncidentActionCommand, IncidentActionDefinition, IncidentActionNode, IncidentActionSession, IncidentSafetyKind} from './incident-action-types';

const statuses = new Set(['active', 'paused', 'waiting', 'resolved', 'unresolved', 'stopped']);
const safetyKinds = new Set(['general', 'fire', 'gas', 'flood', 'medical', 'violence']);
const copy = <T,>(value: T): T => JSON.parse(JSON.stringify(value));
const text = (value: unknown, max = 3000): value is string => typeof value === 'string' && value.length <= max;
const strings = (value: unknown, max = 30): value is string[] => Array.isArray(value) && value.length <= max && value.every(item => text(item));
const validToolDraft = (draft: IncidentActionSession['toolDraft']) => !!draft && typeof draft.values === 'object' && draft.values !== null && !Array.isArray(draft.values) && Object.keys(draft.values).length <= 30 && Object.entries(draft.values).every(([key, value]) => text(key, 80) && text(value, 500)) && strings(draft.checked, 30) && Number.isFinite(draft.ground) && draft.ground >= 0 && text(draft.message, 4000);

export function validActionDefinition(value: unknown): value is IncidentActionDefinition {
  const d = value as IncidentActionDefinition;
  if (!d || !text(d.incidentId, 60) || !text(d.caseId, 60) || !text(d.title) || !text(d.caseLabel) || !text(d.summary) || !text(d.category) || !text(d.contentVersion, 100) || !text(d.reviewedAt, 30) || !['everyday', 'priority'].includes(d.riskLevel)) return false;
  if (!['draft', 'in_review', 'published', 'quarantined', 'withdrawn', 'expired'].includes(d.publicationStatus) || d.expiresAt !== null && (!text(d.expiresAt, 50) || !Number.isFinite(Date.parse(d.expiresAt)))) return false;
  if (!Array.isArray(d.workflowNodes) || !d.workflowNodes.length || d.workflowNodes.length > 12 || !strings(d.entryConditions) || !strings(d.fallbackActions) || !text(d.result) || !text(d.avoid)) return false;
  const ids = d.workflowNodes.map(node => node?.nodeId);
  if (new Set(ids).size !== ids.length) return false;
  if (!d.workflowNodes.every(node => node && text(node.nodeId, 160) && node.nodeType === 'action' && text(node.title) && strings(node.instruction) && node.instruction.length > 0 && text(node.completionCriteria) && strings(node.fallbackActions) && typeof node.linkedTool === 'boolean' && strings(node.prerequisites) && node.prerequisites.every(id => ids.includes(id) && id !== node.nodeId))) return false;
  // A dependency cycle must not strand the user in an unfinishable workflow.
  const reached = new Set<string>();
  for (let pass = 0; pass < ids.length; pass++) for (const node of d.workflowNodes) if (node.prerequisites.every(id => reached.has(id))) reached.add(node.nodeId);
  return reached.size === ids.length && Array.isArray(d.linkedTools) && d.linkedTools.length <= 12 && d.linkedTools.every(tool => text(tool.target, 80) && text(tool.label)) && Array.isArray(d.sourceReferences) && d.sourceReferences.length <= 20 && d.sourceReferences.every(source => text(source.label) && text(source.scope) && text(source.url, 2000) && /^https:\/\//.test(source.url));
}

export function validActionSession(value: unknown): value is IncidentActionSession {
  const s = value as IncidentActionSession;
  if (!s || s.schema !== 1 || !validActionDefinition(s.snapshot) || s.incidentId !== s.snapshot.incidentId || s.caseId !== s.snapshot.caseId || !Number.isSafeInteger(s.revision) || s.revision < 1 || !statuses.has(s.status) || !['everyday', 'priority', 'safety'].includes(s.mode) || s.safetyKind !== undefined && !safetyKinds.has(s.safetyKind)) return false;
  const ids = s.snapshot.workflowNodes.map(node => node.nodeId);
  if (s.toolDraft !== undefined && !validToolDraft(s.toolDraft)) return false;
  if (!Array.isArray(s.completedNodeIds) || !s.snapshot.workflowNodes.filter(node => s.completedNodeIds.includes(node.nodeId)).every(node => node.prerequisites.every(id => s.completedNodeIds.includes(id)))) return false;
  return ids.includes(s.currentNodeId) && strings(s.completedNodeIds) && strings(s.unableNodeIds) && new Set(s.completedNodeIds).size === s.completedNodeIds.length && new Set(s.unableNodeIds).size === s.unableNodeIds.length && [...s.completedNodeIds, ...s.unableNodeIds].every(id => ids.includes(id)) && text(s.note, 2000) && Number.isFinite(s.createdAt) && Number.isFinite(s.updatedAt) && s.updatedAt >= s.createdAt && Array.isArray(s.previousSnapshots) && s.previousSnapshots.length <= 4 && s.previousSnapshots.every(validActionDefinition) && Array.isArray(s.events) && s.events.length <= 128 && s.events.every(event => event && text(event.id, 120) && text(event.type, 40) && text(event.contentVersion, 100) && Number.isFinite(event.at));
}

export function actionContentProblem(definition: IncidentActionDefinition, now = Date.now()): string | null {
  if (!validActionDefinition(definition)) return 'Lộ trình chưa đủ thông tin. Dùng danh bạ trợ giúp hoặc hướng dẫn dự phòng.';
  if (definition.publicationStatus !== 'published') return 'Hướng dẫn này đang được rà soát hoặc đã được rút. Tạm ngừng các bước cũ và dùng trợ giúp phù hợp.';
  if (definition.expiresAt && Date.parse(definition.expiresAt) <= now) return 'Hướng dẫn đã quá hạn rà soát. Tạm ngừng các bước cũ và liên hệ nơi hỗ trợ.';
  return null;
}

export function incidentActionView(definition: IncidentActionDefinition, session?: IncidentActionSession, now = Date.now()): {problem: string | null; changed: boolean; snapshot: IncidentActionDefinition; available: IncidentActionNode[]; current: IncidentActionNode; complete: boolean; done: number} {
  const problem = actionContentProblem(definition, now);
  const unavailableSnapshot = {...definition, workflowNodes: [], caseLabel: 'Hướng dẫn đang được kiểm tra'};
  if (!validActionDefinition(definition)) {
    const current = {nodeId: 'unavailable', nodeType: 'action' as const, title: 'Hướng dẫn chưa sẵn sàng', instruction: [], prerequisites: [], completionCriteria: '', fallbackActions: [], linkedTool: false};
    return {problem, changed: false, snapshot: unavailableSnapshot, available: [], current, complete: false, done: 0};
  }
  const changed = !!session && session.snapshot.contentVersion !== definition.contentVersion;
  const snapshot = session?.snapshot || definition;
  const completed = new Set(session?.completedNodeIds || []);
  const available = snapshot.workflowNodes.filter(node => node.prerequisites.every(id => completed.has(id)));
  const current = snapshot.workflowNodes.find(node => node.nodeId === session?.currentNodeId) || snapshot.workflowNodes[0];
  return {problem, changed, snapshot, available, current, complete: snapshot.workflowNodes.every(node => completed.has(node.nodeId)), done: completed.size};
}

export function applyIncidentAction(definition: IncidentActionDefinition, current: IncidentActionSession | undefined, command: IncidentActionCommand, now = Date.now()): IncidentActionSession {
  if (!command.id || command.id.length > 120 || !Number.isFinite(now)) throw new Error('Thao tác chưa hợp lệ.');
  if (current && !validActionSession(current)) throw new Error('Phiên đang lưu chưa hợp lệ. Bản gốc vẫn được giữ.');
  if (current && (current.incidentId !== definition.incidentId || current.caseId !== definition.caseId)) throw new Error('Tình huống đã đổi. Mở lại đúng nhánh trước khi tiếp tục.');
  if (current?.events.some(event => event.id === command.id)) return current;
  if (current && command.type === 'start') return current;
  const problem = actionContentProblem(definition, now);
  // Safety handoff is always reachable, including with expired/withdrawn content.
  if (problem && !['safety', 'pause', 'stop', 'note'].includes(command.type)) throw new Error(problem);
  // An explicit first confirmation/edit creates and saves its session atomically.
  if (!current && !['start', 'safety', 'complete', 'cannot', 'note', 'tool_draft'].includes(command.type)) throw new Error('Chọn tình huống trước khi ghi kết quả.');
  if (current && current.snapshot.contentVersion !== definition.contentVersion && !['safety', 'pause', 'stop', 'note', 'refresh_content'].includes(command.type)) throw new Error('Nội dung đã đổi. Xem bản hiện tại trước khi tiếp tục.');
  const s: IncidentActionSession = current ? copy(current) : {
    schema: 1, incidentId: definition.incidentId, caseId: definition.caseId, revision: 0,
    status: 'active', mode: definition.riskLevel, currentNodeId: definition.workflowNodes[0]?.nodeId || '',
    completedNodeIds: [], unableNodeIds: [], note: '', snapshot: copy(definition), previousSnapshots: [], events: [], createdAt: now, updatedAt: now,
  };
  const node = s.snapshot.workflowNodes.find(item => item.nodeId === command.nodeId);
  switch (command.type) {
    case 'start': break;
    case 'complete': {
      if (!node || s.mode === 'safety' || s.status !== 'active') throw new Error('Bước này chưa thể xác nhận.');
      if (s.completedNodeIds.includes(node.nodeId)) return current!;
      if (!node.prerequisites.every(id => s.completedNodeIds.includes(id))) throw new Error('Cần làm bước trước hoặc chọn hướng hỗ trợ khác.');
      s.completedNodeIds.push(node.nodeId); s.unableNodeIds = s.unableNodeIds.filter(id => id !== node.nodeId);
      const next = s.snapshot.workflowNodes.find(item => !s.completedNodeIds.includes(item.nodeId) && item.prerequisites.every(id => s.completedNodeIds.includes(id)));
      if (next) s.currentNodeId = next.nodeId;
      break;
    }
    case 'revisit':
      if (!node || s.mode === 'safety') throw new Error('Bước không còn sẵn có.');
      if (!node.prerequisites.every(id => s.completedNodeIds.includes(id))) throw new Error('Bước này cần kết quả của bước trước.');
      s.currentNodeId = node.nodeId; break;
    case 'cannot':
      if (!node || s.status !== 'active' || s.mode === 'safety') throw new Error('Bước đã thay đổi.');
      if (!s.unableNodeIds.includes(node.nodeId)) s.unableNodeIds.push(node.nodeId);
      break;
    case 'pause': s.status = 'paused'; break;
    case 'resume': s.status = 'active'; break;
    case 'wait': s.status = 'waiting'; break;
    case 'resolve':
      if (s.mode === 'safety' || !s.snapshot.workflowNodes.every(item => s.completedNodeIds.includes(item.nodeId))) throw new Error('Kiểm tra các bước và kết quả thực tế trước khi xác nhận.');
      s.status = 'resolved'; break;
    case 'unresolved': s.status = 'unresolved'; break;
    case 'stop': s.status = 'stopped'; break;
    case 'note':
      if (!text(command.note, 2000)) throw new Error('Ghi chú tối đa 2.000 ký tự.');
      s.note = command.note; break;
    case 'tool_draft':
      if (!validToolDraft(command.toolDraft)) throw new Error('Bản nháp công cụ chưa hợp lệ.');
      s.toolDraft = copy(command.toolDraft); break;
    case 'safety':
      if (command.safetyKind && !safetyKinds.has(command.safetyKind)) throw new Error('Loại trợ giúp chưa hợp lệ.');
      s.mode = 'safety'; s.safetyKind = command.safetyKind || 'general'; break;
    case 'leave_safety': s.mode = definition.riskLevel; delete s.safetyKind; s.status = 'paused'; break;
    case 'refresh_content':
      s.previousSnapshots = [...s.previousSnapshots, s.snapshot].slice(-4); s.snapshot = copy(definition);
      delete s.toolDraft;
      s.currentNodeId = definition.workflowNodes[0].nodeId; s.completedNodeIds = []; s.unableNodeIds = []; s.status = 'active';
      if (s.mode !== 'safety') s.mode = definition.riskLevel;
      break;
    default: throw new Error('Thao tác chưa được hỗ trợ.');
  }
  s.revision++; s.updatedAt = Math.max(now, s.updatedAt);
  s.events = [...s.events, {id: command.id, type: command.type, ...(command.nodeId ? {nodeId: command.nodeId} : {}), at: now, contentVersion: s.snapshot.contentVersion}].slice(-128);
  if (!validActionSession(s)) throw new Error('Chưa thể lưu bước này. Vui lòng thử lại.');
  return s;
}

export function detectIncidentSafety(query: string): IncidentSafetyKind | null {
  const q = query.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[đĐ]/g, 'd').toLowerCase()
    .replace(/khong (con |co )?(nguy hiem|chay|khoi|ro gas|mui gas|kho tho)/g, ' ');
  if (/mui (gas|ga)\b|ro (ri )?(gas|ga)\b|binh (gas|ga) (xi|ro)/.test(q)) return 'gas';
  if (/dang chay|chay nha|co khoi|khoi day|mac ket.*lua/.test(q)) return 'fire';
  if (/nuoc dang|ngap.*dien|mac ket.*ngap/.test(q)) return 'flood';
  if (/kho tho|khong (the )?tho|bat tinh|ngung tho|can cap cuu/.test(q)) return 'medical';
  if (/dang bi (danh|tan cong)|bao luc dang|bi de doa tinh mang/.test(q)) return 'violence';
  return null;
}
