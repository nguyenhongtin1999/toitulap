import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { APP_LIBRARY_GROUPS } from '../lib/app-library.ts';
import { checkLifeChange, LIFE_SPACES } from '../lib/life-spaces.ts';
import { LIFE_BOOK_LABELS } from '../lib/life-backup.ts';
import { arrangeAreas, canMove, EMPTY_QUICK_LAYOUT, isDefaultLayout, moveArea, quickLayoutChange, readQuickLayout, toggleHidden, togglePin } from '../lib/quick-layout.ts';

// Xem nhanh, đợt 3: tuỳ chỉnh Các góc sống, tải riêng khỏi gói chính, tự cập nhật.
const src = path => readFileSync(new URL('../' + path, import.meta.url), 'utf8');
const KEYS = APP_LIBRARY_GROUPS.map(group => group.key);
const view = layout => arrangeAreas(layout, KEYS).map(row => (row.pinned ? '*' : '') + row.key + (row.hidden ? '-' : '')).join(' ');

test('every life corner has a short stable key', () => {
  assert.deepEqual(KEYS, ['day', 'money', 'home', 'care', 'notes', 'growth', 'travel', 'fixes', 'connect']);
  assert.ok(KEYS.every(key => /^[a-z]{2,16}$/.test(key)));
});

test('pinned corners come first, then the rest, each in the order you set', () => {
  assert.equal(view(EMPTY_QUICK_LAYOUT), KEYS.join(' '));
  let layout = togglePin(EMPTY_QUICK_LAYOUT, KEYS, 'travel');
  assert.equal(view(layout), '*travel day money home care notes growth fixes connect');
  layout = togglePin(layout, KEYS, 'money');
  assert.equal(view(layout), '*travel *money day home care notes growth fixes connect', 'ghim thêm thì xếp sau các góc đã ghim');
  layout = moveArea(layout, KEYS, 'money', -1);
  assert.equal(view(layout), '*money *travel day home care notes growth fixes connect');
  const rows = arrangeAreas(layout, KEYS);
  assert.equal(canMove(rows, 'day', -1), false, 'góc chưa ghim không vượt lên trên góc đã ghim');
  assert.equal(canMove(rows, 'travel', 1), false);
  assert.equal(moveArea(layout, KEYS, 'day', -1), layout);
  layout = togglePin(layout, KEYS, 'money');
  assert.equal(view(layout), '*travel money day home care notes growth fixes connect', 'bỏ ghim thì đứng đầu các góc còn lại');
});

test('hiding unpins a corner, pinning shows it again, and the default stores nothing', () => {
  let layout = togglePin(EMPTY_QUICK_LAYOUT, KEYS, 'care');
  layout = toggleHidden(layout, KEYS, 'care');
  assert.equal(view(layout), 'care- day money home notes growth travel fixes connect');
  assert.deepEqual(layout.pinned, []);
  layout = togglePin(layout, KEYS, 'care');
  assert.equal(view(layout), '*care day money home notes growth travel fixes connect');
  layout = toggleHidden(toggleHidden(EMPTY_QUICK_LAYOUT, KEYS, 'fixes'), KEYS, 'fixes');
  assert.ok(isDefaultLayout(layout));
  assert.deepEqual(quickLayoutChange(layout), { id: 'layout', deleted: true });
  // Đổi rồi đổi lại đúng thứ tự gốc cũng không lưu gì.
  assert.ok(isDefaultLayout(moveArea(moveArea(EMPTY_QUICK_LAYOUT, KEYS, 'home', 1), KEYS, 'home', -1)));
});

test('the saved layout passes the same rule on the device and the server, and odd rows are ignored', () => {
  assert.ok(Object.hasOwn(LIFE_SPACES, 'quickview'));
  assert.equal(LIFE_BOOK_LABELS.quickview, 'Cách sắp xếp Xem nhanh');
  const layout = toggleHidden(togglePin(EMPTY_QUICK_LAYOUT, KEYS, 'growth'), KEYS, 'day');
  const checked = checkLifeChange('quickview', quickLayoutChange(layout));
  assert.equal(checked.ok, true);
  assert.deepEqual(readQuickLayout([checked.change]), layout);
  assert.equal(checkLifeChange('quickview', { id: 'other', kind: 'layout', day: null, data: layout }).ok, false);
  assert.equal(checkLifeChange('quickview', { id: 'layout', kind: 'layout', day: '2026-12-17', data: layout }).ok, false);
  assert.deepEqual(checkLifeChange('quickview', { id: 'layout', kind: 'layout', day: null, data: { order: ['day', 'day', 'Bad', 3], pinned: [], hidden: [] } }).change.data, { order: ['day'], pinned: [], hidden: [] });
  // Góc không còn trong app bị bỏ qua; góc mới thêm sau này đứng cuối theo thứ tự của app.
  const old = readQuickLayout([{ id: 'layout', kind: 'layout', day: null, data: { order: ['connect', 'gone'], pinned: ['gone', 'fixes'], hidden: ['gone'] } }]);
  assert.equal(view(old), '*fixes connect day money home care notes growth travel');
  assert.deepEqual(readQuickLayout([{ id: 'layout', kind: 'layout', day: null, data: { order: 'x' } }]), EMPTY_QUICK_LAYOUT);
});

test('Xem nhanh shows corners in your order, with a pin mark, and a way back when every corner is hidden', () => {
  const page = src('components/today-view.tsx'), custom = src('components/quick-view-custom.tsx'), desk = src('components/quick-desk.tsx');
  assert.match(page, /const layoutSpace=useLifeSpace\(QUICK_LAYOUT_SPACE\),layout=useMemo\(\(\)=>readQuickLayout\(layoutSpace\.items\),\[layoutSpace\.items\]\)/);
  // Lưới Các góc sống (Mẫu 4) có nút Tuỳ chỉnh; góc ghim có dấu ghim ở cả ô lưới và nhãn trên bàn; ẩn hết thì có lời chỉ cách bày lại.
  assert.match(page, /aria-haspopup="dialog" onClick=\{\(\)=>setCustomizing\(true\)\}><SlidersHorizontal size=\{16\} aria-hidden="true"\/>Tuỳ chỉnh<\/button>/);
  assert.match(page, /Bạn đang ẩn mọi góc sống/);
  assert.match(desk, /Bàn đang trống/);
  assert.match(page, /Đang ẩn \{hiddenCount\} góc\. Chạm Tuỳ chỉnh để hiện lại\./);
  assert.match(page, /\{area\.pinned&&<Pin size=\{14\} strokeWidth=\{2\.4\} aria-hidden="true"\/>\}/);
  assert.match(desk, /\{area\.pinned&&<Pin size=\{11\} strokeWidth=\{2\.6\} aria-hidden="true"\/>\}/);
  // Lưới và mặt bàn theo cùng thứ tự ghim và sắp xếp.
  assert.match(page, /const areas:DeskArea\[\]=arranged\.filter\(area=>!area\.hidden\)\.map\(/);
  assert.match(page, /\{areas\.length>0\?<ul className="qv-corner-grid">\{areas\.map\(area=>/);
  // Hộp thoại: nút ghim có trạng thái, mũi tên có tên rõ, công tắc hiện/ẩn, lưu vào tài khoản theo cách chung của app.
  assert.match(custom, /aria-pressed=\{row\.pinned\} aria-label=\{`Ghim \$\{area\.title\} lên đầu`\}/);
  assert.match(custom, /aria-label=\{`Đưa \$\{area\.title\} lên`\} disabled=\{!canMove\(rows,row\.key,-1\)\}/);
  assert.match(custom, /role="switch" data-control="show" checked=\{!row\.hidden\} aria-label=\{`Hiện \$\{area\.title\}`\}/);
  assert.match(custom, /<LifeSyncCard space=\{space\} what="cách sắp xếp Xem nhanh"/);
  assert.match(custom, /onChange\(EMPTY_QUICK_LAYOUT\);setNote\('Đã đặt lại như ban đầu\.'\)/);
});

test('Xem nhanh loads on its own: not in the main bundle, waiting screen with Thử lại, idle prefetch', () => {
  const page = src('app/page.tsx'), lazy = src('components/quick-view-lazy.tsx'), view = src('components/today-view.tsx');
  assert.match(page, /import \{ TodayView, preloadQuickView, usePrefetchQuickView \} from "\.\.\/components\/quick-view-lazy";/);
  assert.match(page, /usePrefetchQuickView\(\);/);
  assert.match(page, /<button className="today-view-button" onPointerDown=\{preloadQuickView\} onClick=\{\(\) => setOverlay\("todayView"\)\}/);
  assert.match(lazy, /export const quickViewLoader=moduleLoader\(\(\)=>import\('\.\/today-view'\)\);/);
  assert.match(lazy, /import type \* as QuickView from '\.\/today-view';/);
  assert.match(lazy, /if\(quickViewLoader\.peek\(\)\|\|saveDataOn\(\)\)return;\n\s*return whenIdle\(preloadQuickView\);/);
  assert.match(lazy, /<LazySectionWaiting name="Xem nhanh" failures=\{failures\} onRetry=\{onRetry\}\/>/);
  // Không chỗ nào khác trong gói chính nhập thẳng Xem nhanh hay phần chỉ Xem nhanh dùng.
  for (const file of ['app/page.tsx', 'components/home-explore.tsx', 'components/home-utilities.tsx', 'components/today-life-cards.tsx']) {
    assert.doesNotMatch(src(file), /from ['"][./]*(components\/)?(today-view|quick-view-sources|quick-view-custom)['"]/, file);
  }
  // CSS của Xem nhanh đi cùng gói riêng; nhóm cộng đồng (dùng cả ở Khám phá) và màn chờ vẫn ở gói chính.
  assert.match(view, /\nimport '\.\.\/app\/today-view\.css';\n/);
  for (const [file, prefix] of [['app/layout.tsx', '\\./'], ['web-pages/app-styles.ts', '\\.\\./app/']]) {
    assert.doesNotMatch(src(file), /today-view\.css/, file);
    assert.match(src(file), new RegExp(`import "${prefix}community-groups\\.css";`), file);
  }
  assert.doesNotMatch(src('app/today-view.css'), /\.cg-|community-group-hub/);
  assert.match(src('app/community-groups.css'), /\.cg-group-list>button \{/);
  assert.match(src('app/globals.css'), /\.quick-view-waiting > header button \{display:grid;place-items:center;width:44px;height:44px;/);
});

test('Xem nhanh updates itself when you come back or the data changes', () => {
  const view = src('components/today-view.tsx'), sources = src('components/quick-view-sources.ts');
  assert.match(view, /const back=\(\)=>\{if\(document\.visibilityState!=='visible'\)return;readChecklists\(\);if\(stale\(\)\)void reloadWeather\(\);setCheckedAt\(Date\.now\(\)\);\};/);
  assert.match(view, /document\.addEventListener\('visibilitychange',back\);window\.addEventListener\('pageshow',back\);window\.addEventListener\('online',online\);/);
  assert.match(view, /const WEATHER_FRESH_MS=30\*60_000;/);
  assert.match(view, /useQuickChanges\(\(\)=>setCheckedAt\(Date\.now\(\)\)\);/);
  assert.match(view, /aria-label="Làm mới nội dung Xem nhanh"/, 'nút làm mới vẫn giữ');
  // Theo dõi đúng những kho mà Xem nhanh đọc, cộng các ghi chép cũ.
  const listed = JSON.parse(sources.match(/export const QUICK_SPACES = (\[[^\]]*\])/)[1].replace(/'/g, '"'));
  const read = [...sources.matchAll(/useLifeSpace\('([a-z]+)'\)/g)].map(m => m[1]);
  assert.deepEqual(listed, read);
  assert.match(sources, /const stops = QUICK_SPACES\.map\(space => lifeStoreFor\(space, owner, member\)\.subscribe\(call\)\);\n\s*stops\.push\(subscribeAppStorage\(call\)\);/);
});

test('Xem nhanh mặt bàn (mẫu 62.17): chín góc là chín đồ vật trong khung bo góc, nút đọc được, bản Play không vẽ hộp thuốc', () => {
  const desk = src('components/quick-desk.tsx'), page = src('components/today-view.tsx'), css = src('app/today-view.css');
  // Mỗi góc của Thư viện ứng dụng có một chỗ trên bàn (vùng chạm, tâm nhãn, tên ngắn).
  const spots = [...desk.slice(desk.indexOf('const SPOTS'), desk.indexOf('export const DESK_KEYS')).matchAll(/\n  ([a-z]+):\{hit:\[/g)].map(m => m[1]);
  assert.deepEqual([...spots].sort(), APP_LIBRARY_GROUPS.map(group => group.key).sort());
  // Tranh chỉ để nhìn; nút có tên gồm tên góc, số mục cần để ý và dòng tình trạng như thẻ cũ.
  assert.match(desk, /<svg className="qv-desk-art" viewBox=\{`\$\{VB\.x\} \$\{VB\.y\} \$\{VB\.w\} \$\{VB\.h\}`\} aria-hidden="true" focusable="false">/);
  assert.match(desk, /const label=`\$\{area\.title\}\$\{ready&&area\.count\?`, \$\{area\.count\} mục cần để ý`:''\}\. \$\{area\.line\}`;/);
  assert.match(page, /hot:items\.some\(item=>item\.days<=0\)/);
  // Mở một góc: hộp thoại có việc cần để ý của góc và từng ứng dụng; chọn mục nào thì đóng hộp thoại rồi mới mở.
  assert.match(page, /const pick=\(action:\(\)=>void\)=>\{setCorner\(null\);finish\(action\);\};/);
  assert.match(page, /<LifeDialog title=\{open\.title\} onClose=\{\(\)=>setCorner\(null\)\} scrollBody className="qv-corner-dialog">/);
  // Bản Google Play không có phần Y tế: góc Chăm sóc vẽ hộp cơm thay cho hộp chia thuốc.
  assert.match(desk, /case 'care':return play\?<LunchBox\/>:<PillBox\/>;/);
  assert.match(page, /play=\{isPlayEdition\(\)\}/);
  // Mặt bàn nằm trong khung bo góc cùng tỉ lệ với mẫu, có một câu giải thích; chữ nhỏ không giãn chữ.
  assert.match(desk, /const VB=\{x:0,y:0,w:382,h:320\};/);
  assert.match(css, /\.qv-desk-stage \{ position:relative;aspect-ratio:382\/320;border-radius:26px;overflow:hidden;/);
  assert.match(page, /<p className="qv-desk-note">Mỗi món đồ trên bàn là một góc sống\./);
  assert.doesNotMatch(css, /qv-sheet|position:sticky/);
  assert.doesNotMatch(css.slice(css.indexOf('.qv-desk {'), css.indexOf('/* Mở một góc:')), /letter-spacing|uppercase/);
});

test('closing a dialog opened from Xem nhanh hands the screen back instead of leaving it untouchable', () => {
  // Xem nhanh is a modal overlay inside the app underlay; a dialog on top makes the underlay inert while open.
  // On close, only dialogs outside the underlay (stacked dialogs) keep it inert.
  const dialog = src('components/life-dialog.tsx');
  assert.match(dialog, /if\(underlay\)underlay\.inert=wasInert\|\|Array\.from\(host\.querySelectorAll\('\[role=dialog\]\[aria-modal=true\]'\)\)\.some\(modal=>modal!==section&&!underlay\.contains\(modal\)\);/);
});

test('Xem nhanh combines Mẫu 4: Cần để ý is one widget with late, today and soon counts; Các góc sống is a three-column grid', () => {
  const page = src('components/today-view.tsx'), css = src('app/today-view.css');
  // Đầu thẻ đếm trễ, hôm nay, sắp tới theo mốc ngày; mỗi dòng có biểu tượng ứng dụng và mốc kèm biểu tượng trạng thái.
  assert.match(page, /const tally=\[\{key:'late',label:'trễ',Mark:CircleAlert,n:attention\.filter\(item=>item\.days<0\)\.length\}/);
  assert.match(page, /const Mark=item\.days<0\?CircleAlert:item\.days>0\?CalendarClock:Clock3,icon=props\.appCatalog\.find\(app=>app\.id===item\.app\)\?\.icon;/);
  assert.match(page, /'Xem cả '\+attention\.length\+' mục'/);
  // Hộp thoại của một góc dùng cùng kiểu dòng.
  assert.match(page, /<ul className="qv-attn-list qv-attn-card">\{cornerItems\(open\.key\)\.map\(item=><li key=\{item\.key\}>\{attentionRow\(item,true\)\}<\/li>\)\}<\/ul>/);
  assert.match(page, /onClick=\{\(\)=>inCorner\?pick\(\(\)=>openAttention\(item\)\):finish\(\(\)=>openAttention\(item\)\)\}/);
  // Màu trạng thái chỉ ở biểu tượng, chữ giữ màu chữ; lưới 3 cột ô vuông.
  assert.match(css, /\.qv-attn-when \{[^}]*color:var\(--tv-muted\)/);
  assert.match(css, /\.qv-attn-when\[data-tone="late"\]>svg,\.qv-attn-tally>\[data-tone="late"\]>svg \{ color:var\(--qv-mark-late\); \}/);
  assert.match(css, /\.qv-corner-grid \{ list-style:none;display:grid;grid-template-columns:repeat\(3,minmax\(0,1fr\)\);/);
  assert.match(css, /\.qv-corner-grid button \{[^}]*aspect-ratio:1;/);
  for (const rule of ['.qv-attention-more,.qv-attn-today {', '.qv-corners-head>button {']) assert.match(css.slice(css.indexOf(rule)), /^[^}]*min-height:44px/, rule);
});
