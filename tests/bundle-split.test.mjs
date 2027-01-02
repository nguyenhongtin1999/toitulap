import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync, readFileSync} from 'node:fs';
import {dirname, join, relative} from 'node:path';
import {fileURLToPath} from 'node:url';

/* Gói nhẹ hơn: thư viện 3D, Gỡ rối nhanh, trang hướng dẫn sự cố và giao diện Trợ lý không nằm trong gói chính.
 * Bài này dò các lệnh nhập tĩnh từ điểm khởi động; nhập động import(...) và nhập kiểu (import type) không tính. */
const ROOT = fileURLToPath(new URL('..', import.meta.url));
const read = path => readFileSync(join(ROOT, path), 'utf8');
const CODE = /\.(?:tsx?|mjs|js)$/;
const STATIC_IMPORT = /^\s*(?:import|export)\s+(?!type\b)(?:([^'";]*?)\sfrom\s*)?['"]([^'"]+)['"]/gm;
// import {type A, type B} from '…' chỉ nhập kiểu: trình dựng bỏ hẳn dòng này.
const typesOnly = clause => /^\{[^}]*\}$/.test(clause?.trim() ?? '') && clause.trim().slice(1, -1).split(',').map(part => part.trim()).filter(Boolean).every(part => part.startsWith('type '));

function resolveImport(from, spec) {
  const base = join(dirname(from), spec.replace(/\?.*$/, ''));
  for (const candidate of [base, ...['.ts', '.tsx', '.mjs', '.js'].map(ext => base + ext), ...['.ts', '.tsx', '.mjs', '.js'].map(ext => join(base, 'index' + ext))])
    if (existsSync(candidate) && CODE.test(candidate)) return candidate;
  return null;
}

/** Các tệp và gói ngoài mà điểm khởi động nhập tĩnh, trực tiếp hay gián tiếp. */
function staticGraph(entry) {
  const files = new Set(), packages = new Set(), stack = [join(ROOT, entry)];
  while (stack.length) {
    const file = stack.pop();
    if (files.has(file)) continue;
    files.add(file);
    for (const [, clause, spec] of readFileSync(file, 'utf8').matchAll(STATIC_IMPORT)) {
      if (typesOnly(clause)) continue;
      if (!spec.startsWith('.')) { packages.add(spec); continue; }
      const next = resolveImport(file, spec);
      if (next) stack.push(next);
    }
  }
  return {files: new Set([...files].map(file => relative(ROOT, file))), packages};
}

const APP_SCREEN_FILES = ['task-hub', 'wallet-workspace', 'pantry-workspace', 'task-board', 'clothing-workspace', 'house-workspace', 'health-workspace', 'wellbeing-workspace', 'laundry-workspace', 'papers-workspace', 'shopping-workspace', 'habit-workspace', 'transport-workspace', 'moving-workspace', 'pet-workspace', 'explore-workspace', 'pause-buy-workspace', 'roommate-workspace', 'life-tools', 'mental-math',
  // Đợt 3: thẻ Hôm nay của bốn ứng dụng này đã sang *-today.tsx.
  'progress-workspace', 'reflect-workspace', 'growth-workspace', 'people-workspace',
  // Trang Checklist, và phần Khám phá ở trang 2 của Màn hình chính.
  'home-checklist', 'home-explore',
  // Gợi ý theo khung giờ của trang Hôm nay.
  'today-picks'].map(name => `components/${name}.tsx`);
const LAZY_FILES = [
  'components/fixes-workspace.tsx', 'lib/quick-fixes.ts', 'content/quick-fixes.ts', 'content/fix-slips.ts', 'lib/fix-tools.ts',
  'components/incident-guided-detail.tsx', 'components/incident-detail-page.tsx', 'components/lost-prep.tsx',
  'components/coach-workspace.tsx', 'components/coach-composer.tsx',
  // Đợt 2: màn của từng ứng dụng.
  ...APP_SCREEN_FILES,
  // Các tấm trượt lên và nội dung gợi ý Hôm nay, hơn 700 mục: chỉ tải cùng trang gợi ý.
  'components/today-picks-sheets.tsx', 'content/today-picks.ts', 'content/today-places.ts', 'content/today-questions.ts', 'lib/today-picks.ts',
];

for (const entry of ['web-pages/main.tsx', 'mobile/main.tsx']) {
  test(`gói chính (${entry}) không nhập tĩnh thư viện 3D, Gỡ rối nhanh, hướng dẫn sự cố và giao diện Trợ lý`, () => {
    const graph = staticGraph(entry);
    assert.ok(graph.files.has('app/page.tsx'), 'dò được tới trang chính');
    assert.ok(graph.files.size > 300, 'dò được phần lớn mã của app');
    assert.ok(![...graph.packages].some(spec => spec === 'three' || spec.startsWith('three/')), 'three.js chỉ tải khi mở mô hình 3D');
    for (const file of LAZY_FILES) assert.ok(!graph.files.has(file), file + ' tải riêng khi cần');
    // Danh sách sự cố, thẻ SOS và tìm kiếm sự cố vẫn mở được ngay.
    for (const file of ['components/incident-catalog-page.tsx', 'components/incident-sos-card.tsx', 'components/incident-search-dialog.tsx'])
      assert.ok(graph.files.has(file), file + ' vẫn nằm trong gói chính');
  });
}

test('3D: màn hình chỉ cần phần góc nhìn, không cần three.js; phần đặt camera vẫn dùng được như cũ', async () => {
  for (const view of ['lib/mini-fridge-3d-view.mjs', 'lib/mini-kitchen-view.mjs']) assert.doesNotMatch(read(view), /from 'three'/, view);
  assert.match(read('components/mini-fridge-3d-viewport.tsx'), /from '\.\.\/lib\/mini-fridge-3d-view\.mjs';/);
  assert.match(read('components/mini-kitchen-viewport.tsx'), /from '\.\.\/lib\/mini-kitchen-view\.mjs';/);
  const fridgeView = await import('../lib/mini-fridge-3d-view.mjs'), fridgeCamera = await import('../lib/mini-fridge-3d-camera.mjs');
  const kitchenView = await import('../lib/mini-kitchen-view.mjs'), kitchenCamera = await import('../lib/mini-kitchen-camera.mjs');
  for (const name of ['MINI_FRIDGE_3D_HOME', 'MINI_FRIDGE_3D_PIVOT', 'MINI_FRIDGE_3D_VIEWS', 'MINI_FRIDGE_3D_BOUNDS', 'normalizeMiniFridge3DCamera'])
    assert.equal(fridgeCamera[name], fridgeView[name], name);
  for (const name of ['KITCHEN_3D_HOME', 'KITCHEN_3D_PIVOT', 'KITCHEN_3D_BOUNDS', 'normalizeKitchenCamera'])
    assert.equal(kitchenCamera[name], kitchenView[name], name);
  assert.equal(typeof fridgeCamera.configureMiniFridgeCamera, 'function');
  assert.equal(typeof kitchenCamera.configureKitchenCamera, 'function');
});

test('Gỡ rối nhanh và hướng dẫn sự cố: tải sẵn lúc máy rảnh, có màn chờ, thử lại khi lỗi mạng', () => {
  const page = read('app/page.tsx'), lazy = read('components/lazy-section.tsx'), loader = read('lib/module-loader.ts');
  assert.match(page, /const fixesUiLoader=moduleLoader\(\(\)=>import\("\.\.\/components\/fixes-workspace"\)\);/);
  assert.match(page, /const incidentDetailLoader=moduleLoader\(\(\)=>import\("\.\.\/components\/incident-detail-ui"\)\);/);
  assert.match(page, /const fixesUi=useLazyModule\(fixesUiLoader,activeApp==="fixes"\);/);
  // Hướng dẫn sự cố luôn tải sẵn, kể cả khi bật Tiết kiệm dữ liệu.
  assert.match(page, /const incidentDetailUi=useLazyModule\(incidentDetailLoader,activeApp==="incident"&&incidentScreen\.kind==='detail','always'\);/);
  assert.match(lazy, /if \(loaded \|\| \(!open && \(!prefetch \|\| \(prefetch !== 'always' && saveDataOn\(\)\)\)\)\) return;/, 'bật Tiết kiệm dữ liệu thì chỉ tải khi mở');
  assert.match(read('app/coach-ui-loader.tsx'), /if\(saveDataOn\(\)\)return;/);
  assert.match(page, /if\(id==="fixes"\)return !fixesUi\.module\?<LazySectionWaiting name="Gỡ rối nhanh" failures=\{fixesUi\.failures\} onRetry=\{fixesUi\.retry\}\/>:<fixesUi\.module\.FixesWorkspace /);
  // Hướng dẫn sự cố chưa mở được thì vẫn nhắc số khẩn cấp.
  assert.match(page, /<LazySectionWaiting name="hướng dẫn sự cố" failures=\{incidentDetailUi\.failures\} onRetry=\{incidentDetailUi\.retry\} note="Nếu đang nguy hiểm, hãy gọi ngay 113 hoặc 115\."\/>/);
  assert.match(page, /<incidentDetailUi\.module\.IncidentGuidedDetail prep=\{LOST_INCIDENTS\.includes\(activeIncident\.id\)\?<incidentDetailUi\.module\.LostPrepPanel\/>:undefined\}/);
  assert.match(read('components/incident-detail-ui.tsx'), /export \{ IncidentGuidedDetail \} from '\.\/incident-guided-detail';\nexport \{ LostPrepPanel \} from '\.\/lost-prep';/);
  assert.match(loader, /\(error: unknown\) => \{ pending = null; throw error; \}/, 'tải lỗi thì lần sau thử lại');
  assert.match(lazy, /requestIdleCallback\(callback, \{ timeout: LAZY_PREFETCH_MS \* 2 \}\)/);
  assert.match(lazy, /window\.setTimeout\(callback, LAZY_PREFETCH_MS\)/);
  assert.match(lazy, /const cancel = whenIdle\(start\);/);
  assert.match(lazy, /Đang mở \{name\}…/);
  assert.match(lazy, /Chưa mở được \{name\}\. Kiểm tra kết nối mạng rồi thử lại\./);
  assert.match(lazy, />Thử lại</);
  assert.match(lazy, />Tải lại ứng dụng</);
  assert.match(read('app/globals.css'), /\.lazy-section-waiting \{/);
});

test('moduleLoader: tải một lần, lỗi thì thử lại được', async () => {
  const {moduleLoader} = await import('../lib/module-loader.ts');
  let calls = 0, fail = true;
  const loader = moduleLoader(async () => { calls++; if (fail) throw new Error('mất mạng'); return {ok: true}; });
  assert.equal(loader.peek(), null);
  await assert.rejects(loader.load(), /mất mạng/);
  fail = false;
  const [a, b] = await Promise.all([loader.load(), loader.load()]);
  assert.equal(a, b);
  assert.equal(calls, 2, 'lần lỗi và một lần tải lại, không tải trùng');
  assert.deepEqual(loader.peek(), {ok: true});
  await loader.load();
  assert.equal(calls, 2);
});

test('Đợt 2: màn của từng ứng dụng tải riêng, dùng y như màn gốc, tải sẵn lần lượt lúc máy rảnh', () => {
  const screens = read('app/app-screens.tsx'), page = read('app/page.tsx');
  for (const file of APP_SCREEN_FILES) {
    assert.match(screens, new RegExp('moduleLoader\\(\\(\\)=>import\\("\\.\\./' + file.replace('.tsx', '') + '"\\)\\)'), file);
    assert.doesNotMatch(page, new RegExp('^import (?!type |\\{ ?type )[^\\n]*from ["\']\\.\\./' + file.replace('.tsx', '') + '["\']', 'm'), file + ' không còn nhập thẳng ở trang chính');
  }
  // Trang chính vẽ các màn y như trước; chỉ chỗ nhập đổi sang app/app-screens.tsx.
  assert.match(page, /\} from "\.\/app-screens";/);
  assert.match(page, /usePrefetchAppScreens\(\);/);
  assert.match(screens, /if\(!Screen\)return <LazySectionWaiting name=\{appTitle\(appId\)\} failures=\{failures\} onRetry=\{\(\)=>setAttempt\(value=>value\+1\)\}\/>;/);
  assert.match(screens, /if\(saveDataOn\(\)\)return;/, 'bật Tiết kiệm dữ liệu thì chỉ tải khi mở');
  assert.match(screens, /cancel=whenIdle\(\(\)=>\{SCREENS\[APP_SCREEN_PREFETCH_ORDER\[index\]\]\.load\(\)\.catch\(\(\)=>undefined\)\.finally\(\(\)=>next\(index\+1\)\);\}\);/, 'tải lần lượt, mỗi lần một gói, lúc máy rảnh');
  assert.match(screens, /^ {2}tasks:moduleLoader/m, 'Việc được tải sẵn trước tiên');
});

test('Đợt 2: tên trên màn chờ lấy từ danh bạ ứng dụng', async () => {
  const {MINI_APP_DIRECTORY} = await import('../content/mini-app-directory.ts');
  const screens = read('app/app-screens.tsx');
  const ids = [...screens.matchAll(/lazyScreen\("(\w+)",screen=>screen\.\w+(?:,"(\w+)")?\)/g)].map(([, key, app]) => app || key);
  assert.equal(ids.length, 29);
  for (const id of ids.filter(id => id !== 'lifeTools')) assert.ok(MINI_APP_DIRECTORY.some(app => app.id === id && app.shortTitle), id);
});

test('Đợt 3: thẻ Hôm nay của Điểm Tự Lập, Ký ức & bài học, Học & mục tiêu, Giữ liên lạc nằm ở tệp riêng trong gói chính', () => {
  const today = read('components/today-life-cards.tsx');
  for (const [hook, file] of [['usePeopleTodayTile', 'people-today'], ['useGrowthTodayTile', 'growth-today'], ['useReflectTodayTile', 'reflect-today'], ['SelfScoreTodayCard', 'progress-today']]) {
    assert.match(today, new RegExp(`import \\{ ${hook} \\} from '\\./${file}';`), hook);
    assert.match(read(`components/${file}.tsx`), new RegExp(`export function ${hook}\\(`), hook);
  }
  // Màn Điểm Tự Lập dùng lại phần tính điểm của thẻ, không chép hai nơi.
  assert.match(read('components/progress-workspace.tsx'), /import \{ useScoreBooks \} from '\.\/progress-today';/); assert.match(read('components/progress-week.tsx'), /import \{ useScoreCardShown \} from '\.\/progress-today';/);
  for (const file of ['people', 'growth', 'reflect']) assert.doesNotMatch(read(`components/${file}-workspace.tsx`), /TodayTileCard/, file);
  const graph = staticGraph('web-pages/main.tsx');
  for (const file of ['progress-today', 'people-today', 'growth-today', 'reflect-today']) assert.ok(graph.files.has(`components/${file}.tsx`), file + ' vẫn trong gói chính');
});
