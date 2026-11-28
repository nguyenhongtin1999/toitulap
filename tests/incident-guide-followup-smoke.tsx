import assert from 'node:assert/strict';
import {act, useState} from 'react';
import {parseHTML} from 'linkedom';
import {indexedDB} from 'fake-indexeddb';
import {INCIDENTS, INCIDENT_BY_ID} from '../content/incident-catalog';
import {INCIDENT_PLAYBOOKS} from '../content/incident-playbooks';
import {INCIDENT_FOLLOWUPS} from '../content/incident-followups';
import {INCIDENT_ACTION_DEFINITIONS} from '../content/incident-action-definitions';
import {IncidentGuidedDetail} from '../components/incident-guided-detail';
import {incidentGuideFollowupDraft} from '../lib/incident-guide-followup';
import {applyIncidentAction} from '../lib/incident-action-engine';
import {readIncidentActions, saveIncidentAction} from '../lib/incident-action-repository';
import {emptyIncidentWorkspace, prepareIncidentFollowupSave, type IncidentFollowupEditor, type IncidentWorkspace} from '../lib/incident-followup';
import type {IncidentActionRecords} from '../lib/incident-action-types';
import type {IncidentFollowup, IncidentTab, IncidentTicket} from '../lib/incident-types';

let drafts = 0;
for (const incident of INCIDENTS) for (const [index, branch] of INCIDENT_PLAYBOOKS[incident.id].branches.entries()) {
  const key = incident.id + ':' + branch.id, definition = INCIDENT_ACTION_DEFINITIONS[key];
  let session = applyIncidentAction(definition, undefined, {id: 'start', type: 'start'});
  session = applyIncidentAction(definition, session, {id: 'note', type: 'note', note: 'PRIVATE_GUIDE_NOTE'});
  session = applyIncidentAction(definition, session, {id: 'tool', type: 'tool_draft', toolDraft: {...emptyIncidentWorkspace(incident.id, branch.id).tool, message: 'PRIVATE_GUIDE_TOOL'}});
  for (const status of ['waiting', 'unresolved'] as const) {
    const record = applyIncidentAction(definition, session, {id: status, type: status === 'waiting' ? 'wait' : 'unresolved'});
    const records: IncidentActionRecords = {[key]: record}, before = JSON.stringify(records);
    const draft = incidentGuideFollowupDraft(incident.id, branch.id, records, null);
    assert.deepEqual(draft, {expected: null, value: {task: INCIDENT_FOLLOWUPS[incident.id].tasks[index], contact: '', status: status === 'waiting' ? 'waiting' : 'todo', outcome: '', caseId: branch.id}});
    assert.ok(!JSON.stringify(draft).includes('PRIVATE_GUIDE_'));
    assert.equal(JSON.stringify(records), before);
    assert.equal(record.completedNodeIds.length, 0, 'preparing a follow-up never completes guide actions');
    const current: IncidentFollowup = {task: 'PRIVATE_SAVED_TASK', contact: 'PRIVATE_SAVED_CONTACT', status: 'reviewed', outcome: 'PRIVATE_RECORDED_RESULT', caseId: branch.id};
    const edit = incidentGuideFollowupDraft(incident.id, branch.id, records, current);
    assert.deepEqual(edit, {expected: current, value: current}, 'same-case work retains even an independently reviewed result');
    assert.notEqual(edit.value, current); assert.notEqual(edit.expected, current);
    const other = INCIDENT_PLAYBOOKS[incident.id].branches.find(item => item.id !== branch.id)!;
    const old = {...current, caseId: other.id};
    const replacement = incidentGuideFollowupDraft(incident.id, branch.id, records, old);
    assert.equal(replacement.replacesCurrent, true);
    assert.deepEqual(replacement.expected, old);
    assert.equal(replacement.value.contact, ''); assert.equal(replacement.value.outcome, '');
    const ticket: IncidentTicket = {incidentId: incident.id, caseId: other.id, followup: old, completedSteps: [incident.steps[0]], safe: true, contact: 'PRIVATE_ORIGINAL_CONTACT', evidence: 'PRIVATE_ORIGINAL_EVIDENCE', checkpoint: 'PRIVATE_ORIGINAL_TIME'};
    const original = JSON.stringify(ticket);
    const saved = prepareIncidentFollowupSave('owner', 'owner', {[incident.id]: ticket}, {...replacement, incidentId: incident.id})[incident.id];
    assert.deepEqual(saved, {...ticket, caseId: branch.id, followup: replacement.value});
    assert.equal(JSON.stringify(ticket), original);
    assert.throws(() => prepareIncidentFollowupSave('owner', 'other-owner', {[incident.id]: ticket}, {...replacement, incidentId: incident.id}));
    assert.throws(() => prepareIncidentFollowupSave('owner', 'owner', {[incident.id]: {...ticket, followup: {...old, task: 'Changed elsewhere'}}}, {...replacement, incidentId: incident.id}), /thay đổi/);
    assert.throws(() => incidentGuideFollowupDraft(incident.id, branch.id, records, {...current, caseId: 'foreign-case'}));
    assert.throws(() => incidentGuideFollowupDraft(incident.id, branch.id, Object.create(records), null));
    assert.throws(() => incidentGuideFollowupDraft(incident.id, branch.id, {[key]: {...record, mode: 'safety', safetyKind: 'general'}}, null));
    assert.throws(() => incidentGuideFollowupDraft(incident.id, branch.id, {[key]: {...record, snapshot: {...record.snapshot, contentVersion: 'previous-reviewed-version'}}}, null));
    drafts++;
  }
  for (const status of ['active', 'paused', 'resolved', 'stopped'] as const) assert.throws(() => incidentGuideFollowupDraft(incident.id, branch.id, {[key]: {...session, status}}, null));
  const oldPublication = definition.publicationStatus;
  try {definition.publicationStatus = 'withdrawn'; assert.throws(() => incidentGuideFollowupDraft(incident.id, branch.id, {[key]: {...session, status: 'waiting'}}, null));}
  finally {definition.publicationStatus = oldPublication;}
}
assert.equal(drafts, 72);
assert.throws(() => incidentGuideFollowupDraft('__proto__', 'inside', {}, null));

const {window, document} = parseHTML('<html><body><div class="iphone-shell"><section class="mini-app-screen"><header class="mini-app-header"></header><div class="mini-app-scroll"><div id="root"></div></div></section></div></body></html>');
Object.assign(globalThis, {window, document, HTMLElement: window.HTMLElement, Element: window.Element, Node: window.Node, Event: window.Event, CustomEvent: window.CustomEvent, indexedDB, IS_REACT_ACT_ENVIRONMENT: true});
Object.defineProperty(globalThis, 'navigator', {value: {onLine: false, userAgent: 'guide-followup-regression'}, configurable: true});
Object.defineProperty(globalThis, 'BroadcastChannel', {value: undefined, configurable: true});
let focused: Element | null = null;
window.HTMLElement.prototype.focus = function () {focused = this;};
window.HTMLElement.prototype.scrollIntoView = () => {};
window.HTMLElement.prototype.getClientRects = () => [] as unknown as DOMRectList;
window.HTMLElement.prototype.getBoundingClientRect = function () {
  const top = this.classList.contains('mini-app-header') ? 72 : this.classList.contains('mini-app-scroll') ? 24 : 0;
  const height = this.classList.contains('mini-app-header') ? 66 : this.classList.contains('incident-detail-tabs') ? 58 : 0;
  return {top, bottom: top + height, height, left: 0, right: 0, width: 0, x: 0, y: top, toJSON() {return {};}};
};
window.matchMedia = () => ({matches: true, addEventListener() {}, removeEventListener() {}}) as unknown as MediaQueryList;
const {createRoot} = await import('react-dom/client');
let root = createRoot(document.getElementById('root')!);
const tick = () => new Promise(resolve => setTimeout(resolve, 5));
async function waitFor(check: () => boolean, label: string) {for (let i = 0; i < 100; i++) {await act(async () => {await tick();}); if (check()) return;} throw new Error(label + '\n' + document.body.textContent);}
async function click(el: Element | null) {assert.ok(el); await act(async () => {el.dispatchEvent(new window.Event('click', {bubbles: true})); await tick();});}
const button = (text: string) => [...document.querySelectorAll('button')].find(el => el.textContent === text) || null;
const owner = 'guide-followup-owner', incident = INCIDENT_BY_ID.key;
for (const [index, branch] of INCIDENT_PLAYBOOKS.key.branches.entries()) {
  const key = 'key:' + branch.id, definition = INCIDENT_ACTION_DEFINITIONS[key];
  const records = await saveIncidentAction(owner, definition, {id: 'start', type: 'start'}, 0);
  await saveIncidentAction(owner, definition, {id: 'result', type: index === 0 ? 'wait' : index === 1 ? 'unresolved' : 'pause'}, records[key].revision);
}
let currentTicket: IncidentTicket | undefined, lastWorkspace: IncidentWorkspace | undefined, saves = 0, creates = 0, failSave = false;
function Harness({ticket, workspace}: {ticket?: IncidentTicket; workspace?: IncidentWorkspace}) {
  const [tab, setTab] = useState<IncidentTab>('ticket'), [kept, setKept] = useState(ticket), [draft, setDraft] = useState(workspace || emptyIncidentWorkspace('key', 'locksmith'));
  currentTicket = kept; lastWorkspace = draft;
  return <IncidentGuidedDetail owner={owner} incident={incident} tab={tab} ticket={kept} ready initialWorkspace={draft} onWorkspaceChange={setDraft} onTab={setTab}
    onCreate={() => {creates++;}} onFollowupSave={request => {saves++; if (failSave) return {ok: false, message: 'Mô phỏng không lưu được'}; try {const next = prepareIncidentFollowupSave(owner, owner, kept ? {key: kept} : {}, {...request, incidentId: 'key'}); setKept(next.key); return {ok: true, message: 'saved'};} catch (error) {return {ok: false, message: (error as Error).message};}}}
    onToggle={() => {}} onUpdate={() => {}} onSave={async () => {}} onDownload={() => {}} onHelp={() => {}} onDraft={() => {}} onNote={() => {}} onOpenTool={() => {}} onCoach={() => {}}/>;
}
async function mount(node: React.ReactNode) {await act(async () => {root.unmount();}); root = createRoot(document.getElementById('root')!); await act(async () => {root.render(node); await tick();}); await waitFor(() => document.querySelectorAll('.iflow-ticket-progress li').length === 3, 'saved guide entries ready');}
const before = await readIncidentActions(owner);
await mount(<Harness/>);
assert.equal(document.querySelectorAll('.iflow-guide-followup').length, 2, 'only pending guide outcomes offer follow-up drafting');
await click(document.querySelector('[data-case-id="inside"] .iflow-guide-followup'));
await waitFor(() => !!document.querySelector('.ip-followup-editor'), 'draft editor opens without ticket');
assert.equal(currentTicket, undefined); assert.equal(creates, 0); assert.equal(saves, 0);
assert.equal(lastWorkspace!.followup!.value.caseId, 'inside');
assert.equal(lastWorkspace!.followup!.value.status, 'waiting');
assert.equal(lastWorkspace!.followup!.value.task, INCIDENT_FOLLOWUPS.key.tasks[0]);
assert.equal(document.querySelectorAll('.iflow-guide-followup').length, 0, 'other cases cannot replace an open draft');
assert.equal(focused, document.querySelector('.ip-followup-editor h3'));
assert.equal((focused as unknown as HTMLElement).style.scrollMarginTop, '188px');
const openDraft = JSON.stringify(lastWorkspace!.followup);
await click(document.querySelector('[data-case-id="missing"]>button'));
await click(button('Phiếu của tôi'));
await click(button('Tiếp tục bản nháp'));
assert.equal(JSON.stringify(lastWorkspace!.followup), openDraft, 'another guide detour preserves the full pending editor');
assert.equal(focused, document.querySelector('.ip-followup-editor h3'));
await click(button('Huỷ sửa'));
assert.equal(currentTicket, undefined); assert.equal(saves, 0);
await click(document.querySelector('[data-case-id="missing"] .iflow-guide-followup'));
assert.equal(lastWorkspace!.followup!.value.status, 'todo', 'unresolved guide work does not claim a provider response is pending');
await click(button('Lưu việc & tạo phiếu'));
await waitFor(() => !!document.querySelector('.ip-followup-saved'), 'explicit save creates one ticket and follow-up');
assert.equal(saves, 1); assert.equal(currentTicket!.caseId, 'missing');
assert.deepEqual(await readIncidentActions(owner), before, 'drafting/saving a separate follow-up never changes guide progress');

const legacy: IncidentTicket = {incidentId: 'key', caseId: 'missing', completedSteps: [incident.steps[0]], safe: true, contact: 'PRIVATE_LEGACY_CONTACT', evidence: 'PRIVATE_LEGACY_EVIDENCE', checkpoint: 'PRIVATE_LEGACY_TIME', followup: {caseId: 'missing', task: 'PRIVATE_OLD_TASK', contact: 'PRIVATE_OLD_CONTACT', status: 'reviewed', outcome: 'PRIVATE_OLD_RESPONSE'}};
await mount(<Harness ticket={legacy}/>);
await click(document.querySelector('[data-case-id="inside"] .iflow-guide-followup'));
assert.ok(document.querySelector('.ifp-replace-note'));
assert.ok(document.querySelector('.ip-followup-saved')!.textContent!.includes('PRIVATE_OLD_RESPONSE'));
assert.deepEqual(currentTicket, legacy, 'replacement is only a draft until explicitly saved');
assert.equal(lastWorkspace!.followup!.replacesCurrent, true);
assert.equal(lastWorkspace!.followup!.value.contact, '');
assert.equal(lastWorkspace!.followup!.value.outcome, '');
failSave = true;
await click(button('Lưu thay việc hiện tại'));
assert.match(document.querySelector('.ip-action-error')!.textContent!, /không lưu được/);
assert.deepEqual(currentTicket, legacy);
assert.ok(lastWorkspace!.followup, 'failed save keeps the draft');
failSave = false;
await click(button('Huỷ sửa'));
assert.deepEqual(currentTicket, legacy);
await click(document.querySelector('[data-case-id="inside"] .iflow-guide-followup'));
await click(button('Lưu thay việc hiện tại'));
assert.deepEqual(currentTicket, {...legacy, caseId: 'inside', followup: {caseId: 'inside', task: INCIDENT_FOLLOWUPS.key.tasks[0], contact: '', status: 'waiting', outcome: ''}});
assert.deepEqual(await readIncidentActions(owner), before);

const retained: IncidentFollowupEditor = {expected: null, value: {caseId: 'missing', task: 'PRIVATE_UNSAVED_TASK', contact: 'PRIVATE_UNSAVED_CONTACT', status: 'todo', outcome: 'PRIVATE_UNSAVED_RESPONSE'}};
await mount(<Harness workspace={{...emptyIncidentWorkspace('key', 'inside'), followup: retained}}/>);
assert.equal(document.querySelectorAll('.iflow-guide-followup').length, 0);
await click(button('Tiếp tục bản nháp'));
assert.deepEqual(lastWorkspace!.followup, retained);
assert.equal(creates, 0);
await act(async () => {root.unmount();});
console.log('Verified 72 contextual review drafts across 36 cases, pending-only actions, exact case/status/task, no private guide copying or automatic saves, protected open drafts, explicit create/replace, preserved legacy fields and independent safety, stale/owner guards, save failure recovery and header-aware editor focus. Native textarea/scroll/touch need live verification.');
