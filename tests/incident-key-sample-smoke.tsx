import assert from 'node:assert/strict';
import {act} from 'react';
import {parseHTML} from 'linkedom';
import {indexedDB} from 'fake-indexeddb';
import {IncidentGuidedDetail} from '../components/incident-guided-detail';
import {INCIDENT_BY_ID} from '../content/incident-catalog';
import {INCIDENT_ACTION_DEFINITIONS} from '../content/incident-action-definitions';
import {emptyIncidentWorkspace} from '../lib/incident-followup';
import {readIncidentActions, saveIncidentAction} from '../lib/incident-action-repository';
import {KEY_INSIDE_CONFIRM_LABELS} from '../lib/incident-guide-presentation';

const {window, document} = parseHTML('<html><body><div class="iphone-shell" data-theme="light"><section class="mini-app-screen"><header class="mini-app-header"></header><div class="mini-app-scroll"><div class="account-underlay" id="root"></div></div></section></div></body></html>');
Object.assign(globalThis, {window, document, HTMLElement: window.HTMLElement, Element: window.Element, Node: window.Node, Event: window.Event, CustomEvent: window.CustomEvent, indexedDB, IS_REACT_ACT_ENVIRONMENT: true});
Object.defineProperty(globalThis, 'navigator', {value: {onLine: true, userAgent: 'local-dom-test'}, configurable: true});
Object.defineProperty(globalThis, 'BroadcastChannel', {value: undefined, configurable: true});
window.HTMLElement.prototype.scrollIntoView = () => {};
// Reproduce the measured fixed-header overlap; actual geometry is checked in the browser.
window.HTMLElement.prototype.getBoundingClientRect = function () {
  const top = this.classList.contains('mini-app-header') ? 72 : this.classList.contains('mini-app-scroll') ? 24 : 0;
  const height = this.classList.contains('mini-app-header') ? 66 : this.classList.contains('incident-detail-tabs') ? 58 : 0;
  return {top, bottom: top + height, height, left: 0, right: 0, width: 0, x: 0, y: top, toJSON() {return {};}};
};
window.HTMLElement.prototype.getClientRects = () => [] as unknown as DOMRectList;
window.matchMedia = () => ({matches: true, addEventListener() {}, removeEventListener() {}}) as unknown as MediaQueryList;
const {createRoot} = await import('react-dom/client');
let root = createRoot(document.getElementById('root')!);
const owner = 'guide-test-owner', key = 'key:inside';
const definition = INCIDENT_ACTION_DEFINITIONS[key];
const tick = () => new Promise(resolve => setTimeout(resolve, 8));
async function waitFor(check: () => boolean, label: string) {
  for (let i = 0; i < 100; i++) {await act(async () => {await tick();}); if (check()) return;}
  throw new Error('Sample DOM state not reached: ' + label + '\n' + document.getElementById('root')?.textContent);
}
// linkedom has no <details>: open one the way a tap on its summary would (toggle event).
async function openDetails(element: Element | null, label: string) {
  assert.ok(element, label);
  if (!Object.getOwnPropertyDescriptor(element, 'open')) Object.defineProperty(element, 'open', {configurable: true, get() {return (this as Element).hasAttribute('open');}, set(value) {if (value) (this as Element).setAttribute('open', ''); else (this as Element).removeAttribute('open');}});
  await act(async () => {element!.setAttribute('open', ''); element!.dispatchEvent(new window.Event('toggle')); await tick();});
}
async function click(element: Element | null, label: string) {
  assert.ok(element, label);
  await act(async () => {element!.dispatchEvent(new window.Event('click', {bubbles: true})); await tick();});
}
async function render(incidentId = 'key', caseId = 'inside') {
  await act(async () => {root.render(<IncidentGuidedDetail owner={owner} onCoach={() => {}} incident={INCIDENT_BY_ID[incidentId]} tab="guide" ready initialWorkspace={emptyIncidentWorkspace(incidentId, caseId)} onTab={() => {}} onCreate={() => {}} onToggle={() => {}} onUpdate={() => {}} onSave={async () => {}} onDownload={() => {}} onHelp={() => {}} onDraft={() => {}} onNote={() => {}} onOpenTool={() => {}}/>); await tick();});
}
const stage = (index: number) => document.querySelectorAll('.il-stage')[index];
const confirm = (index: number) => stage(index)?.querySelector('.iflow-confirm') || null;
await render();
await waitFor(() => !!confirm(0) && !confirm(0)!.hasAttribute('disabled'), 'ready');
assert.ok(document.querySelector('[data-guide-presentation]'));
assert.equal(document.querySelectorAll('.guide-criterion').length, 3);
assert.equal(document.querySelectorAll('.guide-criterion[open]').length, 0, 'secondary criteria start collapsed');
assert.equal(document.querySelectorAll('.io-obstacle').length, 0, 'only relevant fallback is revealed when needed');
assert.equal(confirm(0)!.textContent, KEY_INSIDE_CONFIRM_LABELS[0]);
await click(document.querySelector('.guide-jump'), 'jump to first action');
assert.equal((stage(0).querySelector('summary') as HTMLElement).style.scrollMarginTop, '188px', 'step jump clears the app header and sticky tabs');
assert.deepEqual(await readIncidentActions(owner), {}, 'jumping/reading does not create a result');
assert.equal(stage(0).querySelector('.il-route-next'), null, 'the next step is not previewed twice');
await openDetails(stage(1), 'preview next action');
assert.ok(stage(1).hasAttribute('open'));
assert.ok(confirm(1)!.hasAttribute('disabled'));
assert.ok(stage(1).querySelector('.iflow-caption'));
assert.deepEqual(await readIncidentActions(owner), {}, 'previewing is never a confirmation');
await click(stage(0).querySelector('.iflow-cannot'), 'cannot perform first action');
await waitFor(() => !!document.querySelector('.io-obstacle[open]'), 'fallback opened');
assert.equal(document.querySelectorAll('.io-obstacle[open]').length, 1);
assert.equal(document.querySelectorAll('.iflow-fallback').length, 0, 'canonical fallback is not repeated');
assert.equal((await readIncidentActions(owner))[key].completedNodeIds.length, 0);
await click(confirm(0), 'confirm first action');
await waitFor(() => document.querySelectorAll('.il-stage[data-action-done]').length === 1, 'first saved');
assert.ok(stage(1).hasAttribute('open'));
assert.match(stage(0).querySelector('summary')!.textContent!, /ĐÃ LÀM/);
assert.equal(confirm(1)!.textContent, KEY_INSIDE_CONFIRM_LABELS[1]);
await click(document.querySelector('.il-route-shortcuts button'), 'open original tool');
await waitFor(() => !!document.querySelector('.ip-tool[open]'), 'tool open');
assert.match(document.querySelector('.ip-tool .ip-caption')!.textContent!, /giữ khi tải lại/, 'draft copy matches durable device behavior');
assert.equal((await readIncidentActions(owner))[key].completedNodeIds.length, 1);
await click(document.querySelector('.guide-session-actions button'), 'pause near the progress indicator');
await waitFor(() => !!document.querySelector('.iflow-status'), 'paused');
const saved = (await readIncidentActions(owner))[key];
const toolDraft = {values: {authority: 'Người hỗ trợ thử nghiệm', method: 'Chìa dự phòng · 18:00', scope: 'Mô phỏng kiểm tra', result: ''}, checked: [], ground: 0, message: 'Tin nháp chỉ để kiểm thử'};
await saveIncidentAction(owner, definition, {id: 'saved-tool-for-reload', type: 'tool_draft', toolDraft}, saved.revision);
await act(async () => {root.unmount(); await tick();}); root = createRoot(document.getElementById('root')!);
await render();
await waitFor(() => !!document.querySelector('.iflow-status'), 'paused record restored after reload');
assert.equal(document.querySelectorAll('.il-stage[data-action-done]').length, 1);
assert.equal((document.querySelector('[data-ip-field="authority"]') as HTMLTextAreaElement).value, toolDraft.values.authority);
await click(document.querySelector('button[aria-label="Sửa Người đồng ý mở cửa"]'), 'edit a restored tool field');
assert.equal((document.querySelector('[data-ip-field="authority"]')!.closest('.ip-field') as HTMLElement).style.scrollMarginTop, '188px', 'editing a tool field keeps its label below both fixed layers');
await click(document.querySelector('.iflow-status>button'), 'resume');
await waitFor(() => !!confirm(1) && !confirm(1)!.hasAttribute('disabled'), 'next action ready');
await click(confirm(1), 'confirm agreed method and costs');
await waitFor(() => document.querySelectorAll('.il-stage[data-action-done]').length === 2, 'second saved');
assert.equal(confirm(2)!.textContent, KEY_INSIDE_CONFIRM_LABELS[2]);
await click(confirm(2), 'confirm door and keys checked');
await waitFor(() => !!document.querySelector('.iflow-outcomes'), 'outcomes');
assert.match(document.querySelector('.iflow-outcomes h3')!.textContent!, /Bạn đã vào lại phòng chưa/);
assert.equal((await readIncidentActions(owner))[key].status, 'active', 'three actions do not auto-resolve');
await click(document.querySelectorAll('.iflow-outcomes button')[1], 'waiting for external response');
await waitFor(() => document.querySelector('.iflow-status')?.textContent?.includes('Đang chờ') || false, 'waiting state');
assert.equal((await readIncidentActions(owner))[key].status, 'waiting');
await click(document.querySelector('.iflow-status>button'), 'resume after response');
await waitFor(() => document.querySelectorAll('.iflow-outcomes button').length === 3, 'outcome choices return');
await click(document.querySelector('.iflow-outcomes .incident-detail-primary'), 'explicitly resolve');
await waitFor(() => (document.querySelector('.iflow-status')?.textContent || '').includes('giải quyết xong'), 'resolved');
assert.equal((await readIncidentActions(owner))[key].status, 'resolved');
const rolloutCases: {caseId: string; branchIndex: number; title: string; first: string; final: string; outcome: string; values: Record<string, string>; field: string; fallbackStage: number}[] = [
  {caseId: 'missing', branchIndex: 1, title: 'Từng bước làm lại chìa, thẻ', first: 'Đã liệt kê chìa, thẻ và người phụ trách', final: 'Đã kiểm tra chìa mới và thẻ cũ', outcome: 'Chìa, thẻ đã được xử lý đủ chưa?', values: {lost: 'MISSING_KEY_TEST', manager: 'MISSING_MANAGER_TEST', plan: 'Mô phỏng cấp lại', result: ''}, field: 'lost', fallbackStage: 2},
  {caseId: 'locksmith', branchIndex: 2, title: 'Từng bước chốt giá với thợ', first: 'Đã rõ phí khi làm hoặc dừng', final: 'Đã thử khóa và đối chiếu khoản thu', outcome: 'Khóa và khoản thu đã rõ chưa?', values: {fee0: '0', fee1: '150000', fee2: '50000'}, field: 'fee0', fallbackStage: 1},
];
for (const scenario of rolloutCases) {
  const caseKey = 'key:' + scenario.caseId, caseDefinition = INCIDENT_ACTION_DEFINITIONS[caseKey];
  await click(document.querySelectorAll('.ip-branch-options button')[scenario.branchIndex], 'switch to ' + scenario.caseId);
  await waitFor(() => !!confirm(0) && !confirm(0)!.hasAttribute('disabled'), 'new case ready');
  assert.ok(document.querySelector('[data-guide-presentation]'));
  assert.equal(document.querySelector('#il-route-title')!.textContent, scenario.title);
  assert.equal(document.querySelectorAll('.il-stage[data-action-done]').length, 0, 'no progress leaks between cases');
  assert.equal(confirm(0)!.textContent, scenario.first);
  assert.equal(document.querySelectorAll('.guide-criterion[open]').length, 0);
  await click(document.querySelector('.guide-jump'), 'jump to new case action');
  assert.equal((stage(0).querySelector('summary') as HTMLElement).style.scrollMarginTop, '188px');
  if (!stage(1).hasAttribute('open')) await openDetails(stage(1), 'preview new case second step');
  assert.ok(confirm(1)!.hasAttribute('disabled'));
  assert.equal((await readIncidentActions(owner))[caseKey], undefined, 'reading a new case creates no completion');
  await click(confirm(0), 'confirm first case-specific action');
  await waitFor(() => document.querySelectorAll('.il-stage[data-action-done]').length === 1, 'case first action saved');
  await click(document.querySelector('.il-route-shortcuts button'), 'open this case tool');
  assert.ok(Array.from(document.querySelectorAll('.ip-tool .ip-caption')).some(item => /giữ khi tải lại/.test(item.textContent || '')));
  if (scenario.caseId === 'locksmith') {
    assert.equal((document.querySelector('[data-ip-field="fee0"]') as HTMLInputElement).value, '', 'unknown fee is never silently changed to zero');
    assert.ok(!document.querySelector('.ip-result'), 'no total before all reported fees are entered');
  }
  await click(document.querySelector('.guide-session-actions button'), 'pause this case');
  await waitFor(() => !!document.querySelector('.iflow-status'), 'case paused');
  const beforeReload = (await readIncidentActions(owner))[caseKey];
  const caseDraft = {values: scenario.values, checked: [], ground: 0, message: 'DRAFT_' + scenario.caseId};
  await saveIncidentAction(owner, caseDefinition, {id: 'draft-' + scenario.caseId, type: 'tool_draft', toolDraft: caseDraft}, beforeReload.revision);
  await act(async () => {root.unmount(); await tick();}); root = createRoot(document.getElementById('root')!);
  await render('key', scenario.caseId);
  await waitFor(() => !!document.querySelector('.iflow-status'), 'case pause restored');
  assert.equal(document.querySelectorAll('.il-stage[data-action-done]').length, 1);
  assert.equal((document.querySelector('[data-ip-field="' + scenario.field + '"]') as HTMLInputElement).value, scenario.values[scenario.field]);
  if (scenario.caseId === 'locksmith') assert.match(document.querySelector('.ip-result')!.textContent!, /200\.000/, 'known zero and reported fees produce the exact quote total');
  await click(document.querySelector('.iflow-status>button'), 'resume this case');
  await waitFor(() => !!confirm(1) && !confirm(1)!.hasAttribute('disabled'), 'case second action ready');
  if (scenario.fallbackStage === 1) {
    await click(stage(1).querySelector('.iflow-cannot'), 'cannot accept extra drilling yet');
    await waitFor(() => !!document.querySelector('.io-obstacle[open]'), 'relevant price obstacle revealed');
    assert.equal(document.querySelectorAll('.io-obstacle[open]').length, 1);
    assert.equal(document.querySelectorAll('.iflow-fallback').length, 0, 'no duplicated price fallback');
  }
  await click(confirm(1), 'confirm second case-specific action');
  await waitFor(() => document.querySelectorAll('.il-stage[data-action-done]').length === 2, 'case second action saved');
  if (scenario.fallbackStage === 2) {
    await click(stage(2).querySelector('.iflow-cannot'), 'old card access remains uncertain');
    await waitFor(() => !!document.querySelector('.io-obstacle[open]'), 'old card obstacle revealed');
    assert.equal(document.querySelectorAll('.io-obstacle[open]').length, 1);
    assert.equal(document.querySelectorAll('.iflow-fallback').length, 0, 'no duplicated access fallback');
  }
  assert.equal(confirm(2)!.textContent, scenario.final);
  await click(confirm(2), 'confirm final case-specific action');
  await waitFor(() => !!document.querySelector('.iflow-outcomes'), 'case outcome question');
  assert.equal(document.querySelector('.iflow-outcomes h3')!.textContent, scenario.outcome);
  assert.equal((await readIncidentActions(owner))[caseKey].status, 'active', 'completion never implies external success');
  await click(document.querySelectorAll('.iflow-outcomes button')[1], 'wait for remaining work');
  await waitFor(() => document.querySelector('.iflow-status')?.textContent?.includes('Đang chờ') || false, 'case waiting');
  assert.equal((await readIncidentActions(owner))[caseKey].status, 'waiting');
  await click(document.querySelector('.iflow-status>button'), 'resume case outcome');
  await waitFor(() => document.querySelectorAll('.iflow-outcomes button').length === 3, 'case outcome choices restored');
  await click(document.querySelector('.iflow-outcomes .incident-detail-primary'), 'explicit case resolution');
  await waitFor(() => document.querySelector('.iflow-status')?.textContent?.includes('giải quyết xong') || false, 'case resolved');
  assert.equal((await readIncidentActions(owner))[caseKey].toolDraft?.message, caseDraft.message, 'each case retains its own draft');
  assert.equal((await readIncidentActions(owner))[key].toolDraft?.values.authority, toolDraft.values.authority, 'original sample draft remains intact');
}
await click(document.querySelectorAll('.ip-branch-options button')[0], 'return to the sample');
await waitFor(() => document.querySelectorAll('.il-stage[data-action-done]').length === 3, 'saved sample still intact');
assert.equal((await readIncidentActions(owner))[key].toolDraft?.values.authority, toolDraft.values.authority);
await act(async () => {root.unmount(); await tick();}); root = createRoot(document.getElementById('root')!);
await render('money', 'bridge');
await waitFor(() => !!confirm(0) && !confirm(0)!.hasAttribute('disabled'), 'unrelated incident ready');
assert.ok(document.querySelector('[data-guide-presentation]'), 'other topics use their own guide presentation');
assert.equal(document.querySelectorAll('.guide-criterion').length, 3);
assert.equal(confirm(0)!.textContent, 'Đã có ngày nhận tiền hoặc ngày hỏi lại');
assert.equal(document.querySelectorAll('.il-stage[data-action-done]').length, 0);
assert.ok(!document.body.textContent!.includes('MISSING_KEY_TEST'));
await act(async () => {root.unmount();});
console.log('Verified all three key/lock cases: contextual confirmations and outcomes, non-mutating preview, exact reported quote including zero versus unknown, single canonical fallback, header-aware jumps, separate durable drafts/progress, pause/reload/resume, waiting and explicit resolution; unrelated incident receives its own labels with no progress/draft leakage. Browser geometry remains a live check.');
