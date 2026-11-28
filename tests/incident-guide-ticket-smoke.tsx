import assert from 'node:assert/strict';
import {act, useState} from 'react';
import {parseHTML} from 'linkedom';
import {indexedDB} from 'fake-indexeddb';
import {IncidentGuidedDetail} from '../components/incident-guided-detail';
import {IncidentGuideProgress} from '../components/incident-guide-progress';
import {INCIDENTS} from '../content/incident-catalog';
import {INCIDENT_PLAYBOOKS} from '../content/incident-playbooks';
import {INCIDENT_ACTION_DEFINITIONS} from '../content/incident-action-definitions';
import {incidentGuideProgress} from '../lib/incident-guide-progress';
import {emptyIncidentWorkspace} from '../lib/incident-followup';
import {applyIncidentAction} from '../lib/incident-action-engine';
import {incidentGuideStageOrder} from '../lib/incident-guide-presentation';
import {readIncidentActions, saveIncidentAction} from '../lib/incident-action-repository';
import type {IncidentActionRecords} from '../lib/incident-action-types';
import type {Incident, IncidentTab, IncidentTicket} from '../lib/incident-types';

const {window, document} = parseHTML('<html><body><div class="iphone-shell" data-theme="light"><div id="root"></div></div></body></html>');
Object.assign(globalThis, {window, document, HTMLElement: window.HTMLElement, Element: window.Element, Node: window.Node, Event: window.Event, CustomEvent: window.CustomEvent, indexedDB, IS_REACT_ACT_ENVIRONMENT: true});
Object.defineProperty(globalThis, 'navigator', {value: {onLine: false, userAgent: 'guide-ticket-regression'}, configurable: true});
Object.defineProperty(globalThis, 'BroadcastChannel', {value: undefined, configurable: true});
window.HTMLElement.prototype.scrollIntoView = () => {};
window.HTMLElement.prototype.getClientRects = () => [] as unknown as DOMRectList;
window.matchMedia = () => ({matches: true, addEventListener() {}, removeEventListener() {}}) as unknown as MediaQueryList;
const {createRoot} = await import('react-dom/client');
let root = createRoot(document.getElementById('root')!);
const tick = () => new Promise(resolve => setTimeout(resolve, 5));
async function waitFor(check: () => boolean, label: string) {
  for (let i = 0; i < 100; i++) {await act(async () => {await tick();}); if (check()) return;}
  throw new Error(label + '\n' + document.getElementById('root')?.textContent);
}
async function click(el: Element | null) {assert.ok(el); await act(async () => {el.dispatchEvent(new window.Event('click', {bubbles: true})); await tick();});}
let creates = 0, changes = 0;
const draftsOpened: string[] = [];
const arrivals: {tab: IncidentTab; caseId?: string}[] = [];
function Harness({incident, owner, ticket, initialTab = 'guide'}: {incident: Incident; owner: string; ticket?: IncidentTicket; initialTab?: IncidentTab}) {
  const [tab, setTab] = useState<IncidentTab>(initialTab), [workspace, setWorkspace] = useState(emptyIncidentWorkspace(incident.id, INCIDENT_PLAYBOOKS[incident.id].branches[2].id));
  return <IncidentGuidedDetail owner={owner} incident={incident} tab={tab} ticket={ticket} ready initialWorkspace={workspace} onWorkspaceChange={setWorkspace}
    onTab={(tab, caseId) => {arrivals.push({tab, caseId}); setTab(tab);}} onCreate={() => {creates++;}} onToggle={() => {changes++;}} onUpdate={() => {changes++;}} onFollowupSave={() => {changes++; return {ok: true, message: 'saved'};}}
    onSave={async () => {changes++;}} onDownload={() => {}} onHelp={() => {}} onDraft={draft => {draftsOpened.push(draft);}} onNote={() => {}} onOpenTool={() => {}} onCoach={() => {}}/>;
}
async function mount(node: React.ReactNode) {await act(async () => {root.unmount(); await tick();}); root = createRoot(document.getElementById('root')!); await act(async () => {root.render(node); await tick();});}
let cases = 0;
for (const incident of INCIDENTS) {
  const owner = 'ticket-bridge-' + incident.id, branches = INCIDENT_PLAYBOOKS[incident.id].branches;
  for (const [index, branch] of branches.entries()) {
    const key = incident.id + ':' + branch.id, definition = INCIDENT_ACTION_DEFINITIONS[key];
    let records = await saveIncidentAction(owner, definition, {id: key + ':start', type: 'start'}, 0);
    for (const node of definition.workflowNodes) records = await saveIncidentAction(owner, definition, {id: node.nodeId, type: 'complete', nodeId: node.nodeId}, records[key].revision);
    records = await saveIncidentAction(owner, definition, {id: key + ':note', type: 'note', note: 'PRIVATE_NOTE_' + key}, records[key].revision);
    const toolDraft = {...emptyIncidentWorkspace(incident.id, branch.id).tool, message: 'PRIVATE_TOOL_' + key};
    records = await saveIncidentAction(owner, definition, {id: key + ':draft', type: 'tool_draft', toolDraft}, records[key].revision);
    await saveIncidentAction(owner, definition, {id: key + ':result', type: index === 0 ? 'wait' : index === 1 ? 'unresolved' : 'resolve'}, records[key].revision);
  }
  const before = await readIncidentActions(owner);
  const ticket: IncidentTicket = {incidentId: incident.id, caseId: branches[0].id, completedSteps: [incident.steps[0]], safe: true, contact: 'PRIVATE_LEGACY_CONTACT', evidence: 'PRIVATE_LEGACY_EVIDENCE', checkpoint: 'PRIVATE_LEGACY_TIME', followup: {caseId: branches[0].id, task: 'PRIVATE_SAVED_TASK', contact: 'PRIVATE_FOLLOWUP_CONTACT', status: 'reviewed', outcome: 'PRIVATE_RECORDED_RESPONSE'}};
  const oldTicket = JSON.stringify(ticket);
  // The tab remains useful before any separate exchange ticket has been created.
  await mount(<Harness incident={incident} owner={owner}/>);
  await waitFor(() => !!document.querySelector('.iflow-ticket-link') && !document.querySelector('.iflow-ticket-link')!.hasAttribute('disabled'), 'ticket entry ready');
  await click(document.querySelector('.iflow-ticket-link'));
  await waitFor(() => document.querySelectorAll('.iflow-ticket-progress li').length === 3, 'all saved branches visible without a ticket');
  assert.ok(document.querySelector('.incident-detail-empty'));
  assert.equal(creates, 0, 'opening guide progress never creates a legacy ticket');
  for (const [index, branch] of branches.entries()) {
    const rows = document.querySelectorAll('.iflow-ticket-progress li');
    assert.equal(rows[index].getAttribute('data-case-id'), branch.id);
    assert.equal(rows[index].getAttribute('data-status'), index === 0 ? 'waiting' : index === 1 ? 'unresolved' : 'resolved');
    assert.match(rows[index].textContent!, /3\/3/);
    assert.ok(!document.querySelector('.iflow-ticket-progress')!.textContent!.includes('PRIVATE_'), 'compact progress does not include private notes, tool input or ticket fields');
    await click(rows[index].querySelector('button'));
    await waitFor(() => document.querySelector('[data-view="guide"]') !== null, 'return to guide');
    const order = incidentGuideStageOrder(INCIDENT_ACTION_DEFINITIONS[incident.id + ':' + branch.id]);
    assert.equal(document.querySelector('.il-stage')!.id, `il-${incident.id}-${branch.id}-stage-${order[0]}`, 'return opens the selected branch even when another case was viewed before');
    assert.equal(arrivals.at(-1)?.caseId, branch.id);
    // Verify the controlled draft through its reviewed handoff here; native
    // textarea restoration also needs an in-browser check after branch changes.
    const draftCount = draftsOpened.length;
    await click([...document.querySelectorAll('.ip-message button')].find(button => button.textContent === 'Mở ở Soạn lời') || null);
    await waitFor(() => draftsOpened.length === draftCount + 1, 'reviewed draft handoff');
    assert.equal(draftsOpened.at(-1), 'PRIVATE_TOOL_' + incident.id + ':' + branch.id);
    await click(document.querySelector('.iflow-ticket-link'));
    await waitFor(() => document.querySelectorAll('.iflow-ticket-progress li').length === 3, 'return to progress list');
    cases++;
  }
  assert.deepEqual(await readIncidentActions(owner), before, 'navigation never resumes, resolves or edits saved guide actions');
  document.querySelector('.iphone-shell')!.setAttribute('data-theme', 'dark');
  await mount(<Harness incident={incident} owner={owner} ticket={ticket} initialTab="ticket"/>);
  await waitFor(() => document.querySelectorAll('.iflow-ticket-progress li').length === 3, 'coexist with old ticket');
  assert.ok(document.querySelector('.ic-context')!.textContent!.includes(branches[0].label));
  assert.ok(document.querySelector('.ip-followup-saved')!.textContent!.includes('PRIVATE_SAVED_TASK'));
  await click(document.querySelector('.ic-context button'));
  await waitFor(() => !!document.querySelector('[data-view="guide"]'), 'saved ticket context returns to guide');
  assert.ok(document.querySelector('.il-stage')!.id.startsWith(`il-${incident.id}-${branches[0].id}-stage-`), 'legacy ticket case wins over another previously viewed guide');
  assert.equal(arrivals.at(-1)?.caseId, branches[0].id);
  assert.deepEqual(await readIncidentActions(owner), before);
  assert.equal(JSON.stringify(ticket), oldTicket, 'guide progress never relabels or overwrites a saved exchange ticket');
  await mount(<Harness incident={incident} owner={'different-owner-' + incident.id} initialTab="ticket"/>);
  await waitFor(() => !document.querySelector('.iflow-ticket-progress'), 'another owner sees no guide records');
  assert.ok(!document.body.textContent!.includes('PRIVATE_'));
}
assert.equal(cases, 36); assert.equal(creates, 0); assert.equal(changes, 0);
const definition = INCIDENT_ACTION_DEFINITIONS['key:inside'];
const session = applyIncidentAction(definition, undefined, {id: 'start', type: 'start'}), records: IncidentActionRecords = {'key:inside': session};
assert.equal(incidentGuideProgress('__proto__', records).length, 0);
assert.equal(incidentGuideProgress('rent', records).length, 0);
assert.equal(incidentGuideProgress('key', Object.create(records)).length, 0, 'inherited keys are ignored');
assert.equal(incidentGuideProgress('key', {'key:missing': session}).length, 0, 'mis-keyed sessions are ignored');
assert.equal(incidentGuideProgress('key', {'key:inside': {...session, status: 'unknown' as never}}).length, 0);
const partial = applyIncidentAction(definition, session, {id: 'wait', type: 'wait'});
assert.equal(incidentGuideProgress('key', {'key:inside': partial})[0].done, 0, 'waiting never implies completion');
const safety = applyIncidentAction(definition, session, {id: 'danger', type: 'safety', safetyKind: 'general'});
let opened = '', reloaded = 0;
await mount(<IncidentGuideProgress incidentId="key" records={{'key:inside': safety}} ready saving={false} error="" onReload={() => {}} onGuide={id => {opened = id;}}/>);
assert.match(document.querySelector('.iflow-ticket-state')!.textContent!, /trợ giúp an toàn/);
await click(document.querySelector('.iflow-ticket-progress li>button')); assert.equal(opened, 'inside');
await mount(<IncidentGuideProgress incidentId="key" records={records} ready={false} saving error="" onReload={() => {}} onGuide={() => {throw new Error('must not navigate');}}/>);
assert.equal(document.querySelectorAll('.iflow-ticket-progress li').length, 0);
await mount(<IncidentGuideProgress incidentId="key" records={{}} ready saving={false} error="Không đọc được tiến độ" onReload={() => {reloaded++;}} onGuide={() => {}}/>);
assert.equal(document.querySelectorAll('.iflow-ticket-progress li').length, 0);
await click(document.querySelector('.iflow-error button')); assert.equal(reloaded, 1);
await act(async () => {root.unmount();});
console.log('Verified all 36 exact guide↔ticket routes, visible waiting/unresolved/resolved progress before ticket creation, saved guide drafts, read-only navigation, legacy follow-up and safety preservation, owner isolation, malformed/inherited keys, loading and read-error recovery. Native geometry requires a live browser check.');
