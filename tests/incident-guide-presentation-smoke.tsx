import assert from 'node:assert/strict';
import {act} from 'react';
import {parseHTML} from 'linkedom';
import {indexedDB} from 'fake-indexeddb';
import {IncidentGuidedDetail} from '../components/incident-guided-detail';
import {INCIDENTS, INCIDENT_BY_ID} from '../content/incident-catalog';
import {INCIDENT_PLAYBOOKS} from '../content/incident-playbooks';
import {INCIDENT_ACTION_DEFINITIONS} from '../content/incident-action-definitions';
import {INCIDENT_GUIDE_PRESENTATIONS, incidentGuidePresentation, incidentGuideStageOrder} from '../lib/incident-guide-presentation';
import {emptyIncidentWorkspace} from '../lib/incident-followup';
import {readIncidentActions, saveIncidentAction} from '../lib/incident-action-repository';

const keys = INCIDENTS.flatMap(incident => INCIDENT_PLAYBOOKS[incident.id].branches.map(branch => incident.id + ':' + branch.id));
assert.equal(keys.length, 36);
assert.deepEqual(Object.keys(INCIDENT_GUIDE_PRESENTATIONS).sort(), [...keys].sort(), 'every canonical case and only canonical cases receive presentation copy');
assert.equal(incidentGuidePresentation('unknown', 'unknown'), undefined);
assert.equal(incidentGuidePresentation('key', '__proto__'), undefined);
for (const key of keys) {
  const copy = INCIDENT_GUIDE_PRESENTATIONS[key];
  assert.equal(copy.confirmations.length, 3);
  assert.equal(new Set(copy.confirmations).size, 3, key + ' has distinct action confirmations');
  for (const value of [copy.routeTitle, copy.toolLabel, copy.messageLabel, copy.outcomeTitle, copy.outcomeDetail, ...copy.confirmations]) {
    assert.ok(value.trim().length > 5, key);
    assert.ok(!value.includes('['), key + ' has no unfinished copy placeholder');
  }
  assert.ok(copy.confirmations.every(label => label.startsWith('Đã ') && label !== 'Tôi đã thực hiện'));
}
assert.deepEqual(incidentGuideStageOrder(INCIDENT_ACTION_DEFINITIONS['scam:money-sent']), [1, 0, 2], 'bank contact stays ahead of supplementary receipt collection');

const {window, document} = parseHTML('<html><body><div class="iphone-shell" data-theme="light"><section class="mini-app-screen"><header class="mini-app-header"></header><div class="mini-app-scroll"><div class="account-underlay" id="root"></div></div></section></div></body></html>');
Object.assign(globalThis, {window, document, HTMLElement: window.HTMLElement, Element: window.Element, Node: window.Node, Event: window.Event, CustomEvent: window.CustomEvent, indexedDB, IS_REACT_ACT_ENVIRONMENT: true});
Object.defineProperty(globalThis, 'navigator', {value: {onLine: false, userAgent: 'local-dom-regression'}, configurable: true});
Object.defineProperty(globalThis, 'BroadcastChannel', {value: undefined, configurable: true});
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
let helpRequests = 0;
const tick = () => new Promise(resolve => setTimeout(resolve, 5));
async function waitFor(check: () => boolean | Promise<boolean>, label: string) {
  for (let i = 0; i < 100; i++) {await act(async () => {await tick();}); if (await check()) return;}
  throw new Error(label + '\n' + document.getElementById('root')?.textContent);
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
async function mount(incidentId: string, caseId: string, owner: string, theme = 'light') {
  await act(async () => {root.unmount(); await tick();});
  root = createRoot(document.getElementById('root')!);
  document.querySelector('.iphone-shell')!.setAttribute('data-theme', theme);
  await act(async () => {root.render(<IncidentGuidedDetail owner={owner} onCoach={() => {}} incident={INCIDENT_BY_ID[incidentId]} tab="guide" ready initialWorkspace={emptyIncidentWorkspace(incidentId, caseId)} onTab={() => {}} onCreate={() => {}} onToggle={() => {}} onUpdate={() => {}} onSave={async () => {}} onDownload={() => {}} onHelp={() => {helpRequests++;}} onDraft={() => {}} onNote={() => {}} onOpenTool={() => {}}/>); await tick();});
  await waitFor(() => !!document.querySelector('[data-guide-presentation]') && !document.querySelector('.iflow-progress-row')?.textContent?.includes('Đang lưu'), 'ready ' + incidentId + ':' + caseId);
}
const stages = () => [...document.querySelectorAll('.il-stage')];
const confirm = (ordinal: number) => stages()[ordinal].querySelector('.iflow-confirm');
let confirmations = 0, fallbacks = 0;
for (const incident of INCIDENTS) for (const branch of INCIDENT_PLAYBOOKS[incident.id].branches) {
  const key = incident.id + ':' + branch.id, owner = 'guide-rollout-' + key;
  const definition = INCIDENT_ACTION_DEFINITIONS[key], copy = INCIDENT_GUIDE_PRESENTATIONS[key];
  const order = incidentGuideStageOrder(definition);
  await mount(incident.id, branch.id, owner);
  await waitFor(() => !!confirm(0) && !confirm(0)!.hasAttribute('disabled'), 'first action ready ' + key);
  assert.equal(document.querySelector('#il-route-title')!.textContent, copy.routeTitle);
  assert.equal(stages().length, 3);
  assert.equal(document.querySelectorAll('.guide-criterion').length, 3);
  assert.equal(document.querySelectorAll('.guide-criterion[open]').length, 0);
  assert.equal(document.querySelectorAll('.io-obstacle').length, 0, 'fallbacks stay contextual ' + key);
  assert.equal(document.querySelectorAll('.incident-detail-hero').length, 1);
  assert.equal(document.querySelectorAll('.sab-board,.sab-center,.sab-reference').length, 0);
  assert.deepEqual(stages().map(stage => stage.id), order.map(index => `il-${incident.id}-${branch.id}-stage-${index}`), 'engine order, stable saved IDs ' + key);
  assert.equal((await readIncidentActions(owner))[key], undefined);
  await click(document.querySelector('.guide-jump'), 'jump ' + key);
  assert.equal((stages()[0].querySelector('summary') as HTMLElement).style.scrollMarginTop, '188px');
  assert.match(stages()[0].querySelector('summary')!.textContent!, /ĐANG LÀM ·\s*BƯỚC 1 \/ 3/);
  assert.equal(stages()[0].querySelector('.il-route-next'), null, 'no duplicate preview of the next step ' + key);
  if (!stages()[1].hasAttribute('open')) await openDetails(stages()[1], 'preview ' + key);
  assert.ok(stages()[1].hasAttribute('open'));
  assert.equal(confirm(1)!.hasAttribute('disabled'), definition.riskLevel !== 'priority', 'priority actions stay independently available ' + key);
  assert.equal((await readIncidentActions(owner))[key], undefined, 'preview never creates a completion ' + key);

  for (let ordinal = 0; ordinal < 3; ordinal++) {
    const index = order[ordinal], source = branch.workflow![index];
    const stage = stages()[ordinal];
    if (!stage.hasAttribute('open')) await click(stage.querySelector('summary'), 'open active step');
    await waitFor(() => !!confirm(ordinal) && !confirm(ordinal)!.hasAttribute('disabled'), 'confirmation available ' + key);
    assert.equal(confirm(ordinal)!.textContent, copy.confirmations[index], 'case-specific confirmation stays mapped to canonical stage ' + key);
    for (const action of source.actions || [source.body]) assert.ok(stage.textContent!.includes(action), 'canonical instruction retained ' + key);
    assert.equal(stage.querySelector('.guide-criterion p')!.textContent, source.check);
    await click(stage.querySelector('.iflow-cannot'), 'cannot ' + key + ':' + ordinal);
    const obstacles = (branch.obstacles || []).filter(item => item.stage === index);
    await waitFor(() => obstacles.length ? stage.querySelectorAll('.io-obstacle[open]').length === obstacles.length : !!stage.querySelector('.iflow-fallback'), 'fallback ' + key);
    assert.equal(stage.querySelectorAll('.iflow-fallback').length, obstacles.length ? 0 : 1, 'canonical fallback is not duplicated ' + key);
    assert.equal((await readIncidentActions(owner))[key].completedNodeIds.length, ordinal);
    if (obstacles.length) assert.equal(stage.querySelector('.io-obstacles')!.getAttribute('aria-label'), 'Vướng mắc có thể gặp ở bước ' + (ordinal + 1));
    fallbacks++;
    await click(confirm(ordinal), 'confirm ' + key + ':' + ordinal);
    await waitFor(() => document.querySelectorAll('.il-stage[data-action-done]').length === ordinal + 1, 'saved ' + key);
    const saved = (await readIncidentActions(owner))[key];
    assert.ok(saved.completedNodeIds.includes(definition.workflowNodes[ordinal].nodeId));
    assert.equal(saved.status, 'active', 'performing a step never implies external resolution ' + key);
    confirmations++;

    if (ordinal === 0) {
      await click(document.querySelector('.il-route-shortcuts button'), 'open canonical tool ' + key);
      assert.ok(document.querySelector('.ip-tool[open]'));
      assert.ok([...document.querySelectorAll('.ip-tool .ip-caption')].some(item => /giữ khi tải lại/.test(item.textContent || '')));
      assert.equal((await readIncidentActions(owner))[key].completedNodeIds.length, 1);
      await click(document.querySelector('.guide-session-actions button'), 'pause ' + key);
      await waitFor(() => document.querySelector('.iflow-status')?.textContent?.includes('Đã tạm dừng') || false, 'paused ' + key);
      const paused = (await readIncidentActions(owner))[key];
      const draft = {...emptyIncidentWorkspace(incident.id, branch.id).tool, message: 'PRIVATE_CASE_DRAFT_' + key};
      await saveIncidentAction(owner, definition, {id: 'seed-draft-' + key, type: 'tool_draft', toolDraft: draft}, paused.revision);
      const other = INCIDENT_PLAYBOOKS[incident.id].branches.find(item => item.id !== branch.id)!;
      await mount(incident.id, other.id, owner, 'dark');
      await waitFor(() => !!confirm(0) && !confirm(0)!.hasAttribute('disabled'), 'other branch ready ' + key);
      assert.equal(document.querySelectorAll('.il-stage[data-action-done]').length, 0);
      assert.ok(!document.body.textContent!.includes(draft.message), 'private draft never leaks to another branch ' + key);
      assert.equal((await readIncidentActions(owner))[incident.id + ':' + other.id], undefined);
      await mount(incident.id, branch.id, owner, 'dark');
      await waitFor(() => document.querySelector('.iflow-status')?.textContent?.includes('Đã tạm dừng') || false, 'pause restored ' + key);
      assert.equal(document.querySelectorAll('.il-stage[data-action-done]').length, 1);
      assert.equal((document.querySelector('.ip-message textarea') as HTMLTextAreaElement).value, draft.message);
      await click(document.querySelector('.iflow-status>button'), 'resume ' + key);
    }
  }

  await waitFor(() => !!document.querySelector('.iflow-outcomes'), 'outcomes ' + key);
  assert.equal(document.querySelector('.iflow-outcomes h3')!.textContent, copy.outcomeTitle);
  assert.equal((await readIncidentActions(owner))[key].status, 'active');
  await click(document.querySelectorAll('.iflow-outcomes button')[1], 'waiting ' + key);
  await waitFor(() => document.querySelector('.iflow-status')?.textContent?.includes('Đang chờ') || false, 'waiting saved ' + key);
  assert.equal((await readIncidentActions(owner))[key].status, 'waiting');
  assert.equal(document.querySelector('.iflow-outcomes h3')!.textContent, 'Đang chờ phản hồi', 'selected result is visible at the question location ' + key);
  assert.equal(document.querySelectorAll('.iflow-outcomes [role="status"]').length, 1);
  assert.equal(document.querySelector('.iflow-toolbar .iflow-status')!.hasAttribute('role'), false, 'avoid duplicate result announcements ' + key);
  await mount(incident.id, branch.id, owner, 'light');
  await waitFor(() => document.querySelector('.iflow-outcomes')?.getAttribute('data-outcome-status') === 'waiting', 'waiting outcome restored at footer ' + key);
  const beforeUpdate = (await readIncidentActions(owner))[key];
  assert.equal((document.querySelector('.ip-message textarea') as HTMLTextAreaElement).value, 'PRIVATE_CASE_DRAFT_' + key);
  await click(document.querySelector('.iflow-update-outcome'), 'locally update outcome ' + key);
  await waitFor(() => document.querySelectorAll('.iflow-outcomes button').length === 3, 'outcome choices restored ' + key);
  assert.equal(document.querySelector('.iflow-outcomes h3')!.textContent, copy.outcomeTitle, 'original case question returns ' + key);
  assert.deepEqual((await readIncidentActions(owner))[key].completedNodeIds, beforeUpdate.completedNodeIds, 'updating outcome does not repeat or remove actions ' + key);
  assert.deepEqual((await readIncidentActions(owner))[key].toolDraft, beforeUpdate.toolDraft, 'updating outcome preserves private tool draft ' + key);
  await click(document.querySelectorAll('.iflow-outcomes button')[2], 'still needs help ' + key);
  await waitFor(() => document.querySelector('.iflow-status')?.textContent?.includes('Cần hỗ trợ thêm') || false, 'unresolved saved ' + key);
  assert.equal((await readIncidentActions(owner))[key].status, 'unresolved');
  await mount(incident.id, branch.id, owner, 'dark');
  await waitFor(() => document.querySelector('.iflow-outcomes')?.getAttribute('data-outcome-status') === 'unresolved', 'unresolved result restored ' + key);
  assert.equal(document.querySelector('.iflow-outcomes h3')!.textContent, 'Cần hỗ trợ thêm');
  const helpButton = [...document.querySelectorAll('.iflow-outcomes button')].find(button => button.textContent === 'Tìm người hỗ trợ');
  assert.equal([...document.querySelectorAll('.iflow-footer button')].filter(button => button.textContent === 'Tìm người hỗ trợ').length, 1, 'single help entry next to selected result ' + key);
  const helpBefore = helpRequests, recordBeforeHelp = (await readIncidentActions(owner))[key];
  await click(helpButton || null, 'open help choices ' + key);
  assert.equal(helpRequests, helpBefore + 1);
  assert.deepEqual((await readIncidentActions(owner))[key], recordBeforeHelp, 'opening support never changes or resolves the case ' + key);
  await click(document.querySelector('.iflow-update-outcome'), 'locally update after help ' + key);
  await waitFor(() => document.querySelectorAll('.iflow-outcomes button').length === 3, 'resolution choice restored ' + key);
  await click(document.querySelector('.iflow-outcomes .incident-detail-primary'), 'explicit resolution ' + key);
  await waitFor(() => document.querySelector('.iflow-status')?.textContent?.includes('giải quyết xong') || false, 'resolved ' + key);
  assert.equal((await readIncidentActions(owner))[key].status, 'resolved');
  await mount(incident.id, branch.id, owner);
  await waitFor(() => document.querySelector('.iflow-outcomes')?.getAttribute('data-outcome-status') === 'resolved', 'resolved result restored ' + key);
  assert.equal(document.querySelector('.iflow-outcomes h3')!.textContent, 'Bạn đã xác nhận giải quyết xong');
  assert.equal(document.querySelectorAll('.iflow-outcomes button').length, 1, 'only explicit reopening is available after resolution ' + key);
  await click(document.querySelector('.iflow-update-outcome'), 'reopen resolved result ' + key);
  await waitFor(() => document.querySelectorAll('.iflow-outcomes button').length === 3, 'explicit reopening restores choices ' + key);
  assert.equal((await readIncidentActions(owner))[key].status, 'active');
  assert.deepEqual((await readIncidentActions(owner))[key].completedNodeIds, beforeUpdate.completedNodeIds);
  assert.deepEqual((await readIncidentActions(owner))[key].toolDraft, beforeUpdate.toolDraft);
  await click(document.querySelector('.iflow-outcomes .incident-detail-primary'), 'confirm result again ' + key);
  await waitFor(() => document.querySelector('.iflow-outcomes')?.getAttribute('data-outcome-status') === 'resolved', 'explicitly resolved again ' + key);
  if (!document.querySelector('.iflow-session-options')) await click(document.querySelector('.iflow-options-toggle'), 'session options ' + key);
  await click(document.querySelector('.iflow-session-options button:last-child'), 'urgent help ' + key);
  await waitFor(() => !!document.querySelector('a[href="tel:112"]'), 'safety gate ' + key);
  await waitFor(async () => (await readIncidentActions(owner))[key].mode === 'safety', 'safety mode saved ' + key);
  assert.equal(document.querySelectorAll('.il-workflow').length, 0, 'urgent assistance takes precedence ' + key);
  await click([...document.querySelectorAll('.sab-safety button')].find(button => button.textContent?.includes('Tôi đã ở nơi an toàn')) || null, 'safe return ' + key);
  await waitFor(() => document.querySelectorAll('.il-stage[data-action-done]').length === 3, 'progress survives safety mode ' + key);
}
// Old canonical IDs remain meaningful when the first visual action is reordered.
const legacyDefinition = INCIDENT_ACTION_DEFINITIONS['scam:money-sent'];
await saveIncidentAction('legacy-priority', legacyDefinition, {id: 'old-receipt', type: 'complete', nodeId: 'scam:money-sent:action-1'}, 0);
await mount('scam', 'money-sent', 'legacy-priority');
await waitFor(() => document.querySelectorAll('.il-stage[data-action-done]').length === 1, 'legacy progress restored');
assert.equal(stages()[0].id, 'il-scam-money-sent-stage-1');
assert.ok(!stages()[0].hasAttribute('data-action-done'), 'old receipt confirmation never becomes a bank confirmation');
assert.ok(stages()[1].hasAttribute('data-action-done'));
assert.match(stages()[0].textContent!, /Gọi ngân hàng của bạn yêu cầu tra soát/);
await mount('scam', 'money-sent', 'another-owner');
await waitFor(() => !!confirm(0) && !confirm(0)!.hasAttribute('disabled'), 'another owner ready');
assert.equal(document.querySelectorAll('.il-stage[data-action-done]').length, 0);
await act(async () => {root.unmount();});
console.log(`Verified 36 canonical cases, ${confirmations} durable action confirmations, ${fallbacks} contextual fallback paths, both themes, preview without completion, priority order with stable legacy IDs, per-case drafts, pause/reload/resume, locally visible waiting/unresolved/explicit resolution restored after remount, local result updates and explicit reopening without lost progress/drafts, non-mutating support entry, owner isolation and emergency gates. DOM geometry stubs require live browser follow-up.`);
