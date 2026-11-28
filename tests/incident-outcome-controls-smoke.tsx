import assert from 'node:assert/strict';
import {act} from 'react';
import {parseHTML} from 'linkedom';
import {IncidentFlowFooter} from '../components/incident-flow-controls';
import {INCIDENT_ACTION_DEFINITIONS} from '../content/incident-action-definitions';
import {applyIncidentAction} from '../lib/incident-action-engine';
import type {IncidentDetailActionFlow} from '../lib/incident-detail-action-flow';
import type {IncidentActionStatus} from '../lib/incident-action-types';

const {window, document} = parseHTML('<html><body><div id="root"></div></body></html>');
Object.assign(globalThis, {window, document, HTMLElement: window.HTMLElement, Element: window.Element, Node: window.Node, Event: window.Event, IS_REACT_ACT_ENVIRONMENT: true});
let focused: Element | null = null;
window.HTMLElement.prototype.focus = function () {focused = this;};
const {createRoot} = await import('react-dom/client');
const root = createRoot(document.getElementById('root')!);
const definition = INCIDENT_ACTION_DEFINITIONS['key:inside'];
let session = applyIncidentAction(definition, undefined, {id: 'start', type: 'start'});
for (const node of definition.workflowNodes) session = applyIncidentAction(definition, session, {id: node.nodeId, type: 'complete', nodeId: node.nodeId});
let calls = 0, help = 0, fail = false, overrides: Partial<IncidentDetailActionFlow> = {};
const setStatus = async (status: IncidentActionStatus) => {
  calls++;
  if (fail) return false;
  session = {...session, status}; draw(); return true;
};
function draw() {
  const flow: IncidentDetailActionFlow = {
    caseId: 'inside', definition, session, ready: true, saving: false, error: '', problem: null, changed: false,
    done: 3, currentStage: 2, complete: true, safetyKind: null, restoreKey: 'fixture', available: () => false,
    confirm: async () => ({ok: false}), cannot: async () => false, pause: () => setStatus('paused'),
    resume: () => setStatus('active'), wait: () => setStatus('waiting'), resolve: () => setStatus('resolved'),
    unresolved: () => setStatus('unresolved'), stop: () => setStatus('stopped'), refresh: async () => false,
    saveNote: () => {}, safety: () => {}, leaveSafety: async () => {}, reload: async () => {}, reviewCoach: () => {},
    ...overrides,
  };
  root.render(<IncidentFlowFooter flow={flow} onHelp={() => {help++;}}/>);
}
const render = async () => {await act(async () => {draw();});};
const card = () => document.querySelector('.iflow-outcomes')!;
async function click(button: Element | null) {
  assert.ok(button); await act(async () => {button.dispatchEvent(new window.Event('click', {bubbles: true}));});
}
await render();
assert.equal(calls, 0, 'viewing the question does not create a result');
assert.equal(focused, null, 'mounting does not move focus');
for (const blocked of [{ready: false}, {saving: true}, {problem: 'Nội dung cần rà soát'}, {changed: true}]) {
  overrides = blocked; await render();
  assert.equal(card().getAttribute('aria-busy'), blocked.saving ? 'true' : null);
  assert.ok([...card().querySelectorAll('button')].every(button => button.hasAttribute('disabled')));
  await click(card().querySelector('button'));
  assert.equal(calls, 0, 'unavailable result controls never dispatch a change');
}
overrides = {}; await render();
fail = true;
await click(card().querySelectorAll('button')[1]);
assert.equal(session.status, 'active', 'failed save does not claim waiting');
assert.equal(card().querySelector('[role="status"]'), null);
assert.equal(focused, null, 'failed save keeps focus on the original action');
overrides = {error: 'Không lưu được. Vui lòng thử lại.'}; await render();
assert.equal(card().querySelector('.iflow-outcome-error')!.textContent, overrides.error, 'save error is also visible at the result location');
fail = false; overrides = {}; await render();
await click(card().querySelectorAll('button')[1]);
assert.equal(card().getAttribute('data-outcome-status'), 'waiting');
assert.equal(focused, card().querySelector('.iflow-outcome-summary'), 'local result choice retains a keyboard destination');
await click(card().querySelector('.iflow-update-outcome'));
assert.equal(session.status, 'active');
assert.equal(focused, card().querySelector('button'), 'local update focuses the first result choice');
focused = null;
for (const status of ['paused', 'stopped', 'waiting', 'unresolved', 'resolved'] as const) {
  session = {...session, status}; await render();
  assert.equal(card().getAttribute('data-outcome-status'), status);
  assert.equal(focused, null, 'external or restored status does not steal focus');
  const before: number = calls;
  overrides = {saving: true}; await render();
  assert.ok(card().querySelector('.iflow-update-outcome')!.hasAttribute('disabled'));
  await click(card().querySelector('.iflow-update-outcome'));
  assert.equal(calls, before);
  overrides = {};
}
assert.equal(help, 0, 'displaying support never contacts anyone');
overrides = {complete: false}; await render();
assert.equal(document.querySelector('.iflow-outcomes'), null, 'partial progress never offers a final outcome');
await act(async () => {root.unmount();});
console.log('Verified result-card save/readiness/content guards, truthful failure feedback, paused/stopped states, scoped keyboard focus, passive restoration and no automatic support action.');
