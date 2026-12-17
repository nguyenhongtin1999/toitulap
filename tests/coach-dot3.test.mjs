import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

/* Đợt 3 (K2, K4): phần Trợ lý tách khỏi trang chính và giao diện của nó được tải riêng khi cần. */
const read = path => readFileSync(new URL('../' + path, import.meta.url), 'utf8');
const page = read('app/page.tsx');
const controller = read('app/coach-controller.tsx');
const loader = read('app/coach-ui-loader.tsx');
const ui = read('components/coach-ui.tsx');
const COACH_UI = ['CoachWorkspace', 'CoachAttachmentCard', 'CoachQuickChip', 'CoachComposer', 'CoachHistoryPanel', 'CoachMoreMenu', 'CoachCleanupSheet', 'CoachDataUseSheet', 'CoachDeleteSheet', 'CoachNewsSheet', 'CoachNoticesSheet', 'CoachRenameSheet', 'CoachTipsSheet', 'CoachTodaySheet', 'CoachVoiceSheet', 'CoachTour'];

test('K2: trạng thái và cách xử lý của Trợ lý nằm ở app/coach-controller.tsx', () => {
  assert.match(controller, /export function useCoachState\(navigationOwner:string,navigationOwnerRef:React\.MutableRefObject<string>\)\{/);
  assert.match(controller, /export function useCoachActions\(state:CoachState,app:CoachAppDeps\)\{/);
  for (const name of ['const sendCoach', 'const buildCoachContext', 'const selectCoachConversation', 'const listenCoachAnswer', 'const coachMoreActions'])
    assert.ok(controller.includes(name) && !page.includes(name), name + ' chỉ có trong controller');
  assert.match(page, /const coachState=useCoachState\(navigationOwner,navigationOwnerRef\);/);
  assert.match(page, /\}=useCoachActions\(coachState,\{/);
  assert.match(page, /from "\.\/coach-controller";/);
  // Thứ tự gọi giữ như cũ: trạng thái khai báo trước, cách xử lý sau phần dữ liệu mà nó dùng.
  assert.ok(page.indexOf('useCoachState(') < page.indexOf('useCoachActions('));
});

test('K4: trang chính không nhập thẳng giao diện Trợ lý; gói coach-ui được tải khi cần', () => {
  for (const file of ['coach-workspace', 'coach-composer', 'coach-history-panel', 'coach-more-menu', 'coach-tour'])
    assert.doesNotMatch(page, new RegExp('from "\\.\\./components/' + file + '"'), file + ' không còn nằm trong gói chính');
  // coach-more-sheets chỉ còn được nhập kiểu dữ liệu, không kéo mã vào gói chính.
  assert.match(page, /import \{type CoachVoiceSettings\} from "\.\.\/components\/coach-more-sheets";/);
  assert.doesNotMatch(controller, /import \{(?!type )[^}]*\} from "\.\.\/components\/coach-(?:workspace|more-sheets)"/);
  for (const name of COACH_UI) {
    assert.match(ui, new RegExp('\\b' + name + '\\b'), name + ' có trong gói coach-ui');
    assert.match(loader, new RegExp('\\b' + name + ':nothing\\b'), name + ' có chỗ chờ khi gói chưa về');
    assert.doesNotMatch(page, new RegExp('<' + name + '[\\s/>]'), name + ' được vẽ qua CoachUi');
  }
  assert.match(loader, /import\("\.\.\/components\/coach-ui"\)/);
  assert.match(loader, /satisfies Record<keyof CoachUi,\(\)=>null>/);
  assert.match(page, /const coachUi=useCoachUi\(activeApp==="coach"\);const CoachUi=coachUi\.ui;/);
  assert.match(page, /if \(id === "coach"\) return !coachUi\.ready \? <CoachUiWaiting failures=\{coachUi\.failures\} onRetry=\{coachUi\.retry\}\/> : <CoachUi\.CoachWorkspace/);
});

test('K4: tải sẵn lúc máy rảnh, thử lại khi lỗi mạng và báo rõ khi chưa mở được', () => {
  assert.match(loader, /requestIdleCallback\(start,\{timeout:COACH_UI_PREFETCH_MS\*2\}\)/);
  assert.match(loader, /window\.setTimeout\(start,COACH_UI_PREFETCH_MS\)/);
  assert.match(loader, /\(error:unknown\)=>\{pendingCoachUi=null;throw error;\}/, 'tải lỗi thì lần sau thử lại');
  assert.match(loader, /Đang mở Cò Vàng…/);
  assert.match(loader, /Chưa mở được Trợ lý\. Kiểm tra kết nối mạng rồi thử lại\./);
  assert.match(loader, />Thử lại</);
  assert.match(loader, />Tải lại ứng dụng</);
  const css = read('app/coach-workspace.css');
  assert.match(css, /\.app-coach \.coach-ui-waiting \{/);
  assert.match(css, /\.app-coach \.coach-ui-waiting button:focus-visible \{outline:3px solid var\(--cg-accent\)/);
});
