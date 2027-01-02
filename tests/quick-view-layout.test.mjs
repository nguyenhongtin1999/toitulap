import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { APP_LIBRARY_GROUPS } from '../lib/app-library.ts';
import { checkLifeChange, LIFE_SPACES } from '../lib/life-spaces.ts';
import { LIFE_BOOK_LABELS } from '../lib/life-backup.ts';
import { DESK_HIT, DESK_RING, DESK_ROWS, DESK_VB, RING, deskLayout, ringLabelLines, ringLabelWidth, ringLayout } from '../lib/desk-ring.ts';
import { MINI_APP_DIRECTORY } from '../content/mini-app-directory.ts';
import { BOARD_CORNERS, DESK_ONLY_CORNERS, QUICK_CORNERS } from '../lib/quick-corners.ts';
import { findAppQuickAction } from '../lib/app-quick-actions.ts';
import { arrangeAreas, canMove, EMPTY_QUICK_LAYOUT, isDefaultLayout, moveArea, quickLayoutChange, readQuickLayout, toggleHidden, togglePin } from '../lib/quick-layout.ts';

// Xem nhanh, đợt 3: tuỳ chỉnh Các góc sống, tải riêng khỏi gói chính, tự cập nhật.
const src = path => readFileSync(new URL('../' + path, import.meta.url), 'utf8');
// Tuỳ chỉnh bảng ghim, ẩn và xếp các góc có thẻ trong Tổng quan hôm nay (không có Tâm trạng, góc chỉ ở trên bàn).
const KEYS = BOARD_CORNERS.map(corner => corner.key);
const view = layout => arrangeAreas(layout, KEYS).map(row => (row.pinned ? '*' : '') + row.key + (row.hidden ? '-' : '')).join(' ');

test('every life corner has a short stable key', () => {
  assert.deepEqual(QUICK_CORNERS.map(corner => corner.key), ['day', 'money', 'home', 'care', 'notes', 'mood', 'growth', 'travel', 'fixes', 'connect']);
  assert.ok(QUICK_CORNERS.every(corner => /^[a-z]{2,16}$/.test(corner.key)));
  assert.deepEqual(KEYS, ['day', 'money', 'home', 'care', 'notes', 'growth', 'travel', 'fixes', 'connect']);
  assert.deepEqual(DESK_ONLY_CORNERS.map(corner => corner.key), ['mood']);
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
  // Lưới Các góc sống (Mẫu 100) có nút Tuỳ chỉnh; góc ghim có dấu ghim ở cả ô lưới và nhãn trên bàn; ẩn hết thì có lời chỉ cách bày lại.
  assert.match(page, /aria-haspopup="dialog" onClick=\{\(\)=>setCustomizing\(true\)\}><SlidersHorizontal size=\{16\} aria-hidden="true"\/>Tuỳ chỉnh<\/button>/);
  assert.match(page, /Bạn đang ẩn mọi góc sống/);
  assert.match(desk, /Bàn đang trống/);
  assert.match(page, /Đang ẩn \{hiddenCount\} góc\. Chạm Tuỳ chỉnh để hiện lại\./);
  assert.match(page, /\{area\.pinned&&<Pin size=\{14\} strokeWidth=\{2\.4\} aria-hidden="true"\/>\}/);
  assert.match(desk, /\{area\.pinned&&<Pin size=\{11\} strokeWidth=\{2\.6\} aria-hidden="true"\/>\}/);
  // Lưới và mặt bàn theo cùng thứ tự ghim và sắp xếp; mặt bàn bày thêm tách cà phê Tâm trạng, luôn hiện,
  // không có thẻ trong lưới và không có dòng trong Tuỳ chỉnh bảng.
  assert.match(page, /const areas:DeskArea\[\]=arranged\.filter\(area=>!area\.hidden\)\.map\(\(\{key,pinned\}\)=>toArea\(key,pinned\)\);/);
  assert.match(page, /const deskAreas:DeskArea\[\]=\[\.\.\.areas,\.\.\.DESK_ONLY_CORNERS\.map\(corner=>toArea\(corner\.key,false\)\)\];/);
  assert.match(page, /\{areas\.length>0\?<ul className="qv-tiles">\{areas\.map\(area=>/);
  assert.match(page, /<QuickDesk areas=\{deskAreas\} /);
  assert.match(page, /const peekArea=peek\?deskAreas\.find\(area=>area\.key===peek\):undefined,/);
  assert.match(page, /<QuickViewCustomize areas=\{AREA_KEYS\.map\(key=>/);
  assert.match(page, /const AREA_KEYS=BOARD_CORNERS\.map\(corner=>corner\.key\);/);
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
  // Sổ chi tiêu đọc qua useMoneyBook (gộp khoản ghi ở phần khác của Ví), vẫn là kho money.
  const read = [...sources.matchAll(/useLifeSpace\('([a-z]+)'\)|= useMoneyBook\(\)/g)].map(m => m[1] ?? 'money');
  assert.deepEqual(listed, read);
  assert.match(sources, /const stops = QUICK_SPACES\.map\(space => lifeStoreFor\(space, owner, member\)\.subscribe\(call\)\);\n\s*stops\.push\(subscribeAppStorage\(call\)\);/);
});

test('Xem nhanh mặt bàn (mẫu 62.17): mười góc là mười đồ vật trong khung bo góc, nút đọc được, bản Play không vẽ hộp thuốc', () => {
  const desk = src('components/quick-desk.tsx'), page = src('components/today-view.tsx'), css = src('app/today-view.css');
  // Mỗi góc sống của Xem nhanh có một chỗ trên bàn (vùng chạm, tâm nhãn, tên ngắn).
  const spots = [...desk.slice(desk.indexOf('const SPOTS'), desk.indexOf('export const DESK_KEYS')).matchAll(/\n  ([a-z]+):\{hit:DESK_HIT\.\1,/g)].map(m => m[1]);
  assert.deepEqual([...spots].sort(), QUICK_CORNERS.map(corner => corner.key).sort());
  // Tranh chỉ để nhìn; nút có tên gồm tên góc, số mục cần để ý và dòng tình trạng như thẻ cũ.
  assert.match(desk, /<svg className="qv-desk-art" viewBox=\{`\$\{VB\.x\} \$\{VB\.y\} \$\{VB\.w\} \$\{VB\.h\}`\} aria-hidden="true" focusable="false">/);
  assert.match(desk, /const label=`\$\{area\.title\}\$\{ready&&area\.count\?`, \$\{area\.count\} mục cần để ý`:''\}\. \$\{area\.line\}`;/);
  assert.match(page, /hot:items\.some\(item=>item\.days<=0\)/);
  // Mở một góc: hộp thoại có việc cần để ý của góc và từng ứng dụng; chọn mục nào thì đóng hộp thoại rồi mới mở.
  assert.match(page, /const pick=\(action:\(\)=>void\)=>\{setCorner\(null\);finish\(action\);\};/);
  assert.match(page, /<LifeDialog title=\{open\.title\} onClose=\{\(\)=>setCorner\(null\)\} scrollBody className="qv-corner-dialog">/);
  // Bản Google Play không có phần Y tế: góc Chăm sóc vẽ hộp cơm thay cho hộp chia thuốc.
  assert.match(desk, /case 'care':return play\?<LunchBox\/>:<PillBox today=\{date\?\.weekday\}\/>;/);
  // Đồ vật vẽ phẳng, nhìn thẳng từ trên xuống. Bóng đổ là một bản sao lệch của hình, quầng sáng là dải màu: không dùng bộ lọc để nét vẽ sắc trên mọi trình duyệt.
  assert.match(desk, /const Shade=\(\{x=1\.6,y=2\.6,o=\.2,children\}:[^)]*\)=><g className="dk-cast" transform=\{`translate\(\$\{x\} \$\{y\}\)`\} opacity=\{o\}>/);
  assert.match(desk, /<ellipse key=\{area\.key\} className="dk-halo" [^>]*fill=\{`url\(#\$\{halo\}\)`\}\/>/);
  assert.doesNotMatch(desk, /<filter|feDropShadow|feGaussianBlur| filter=|linearGradient/);
  assert.doesNotMatch(css.slice(css.indexOf('.qv-desk {'), css.indexOf('/* Mở một góc:')), /dk-[a-z-]+ \{[^}]*filter:/);
  assert.match(css, /\.qv-desk-art \.dk-cast \{ fill:#3c2814;stroke:#3c2814;stroke-width:0; \}/);
  // Giữ đúng các món trên bàn: ví có ba đồng xu, vé gửi xe số 0371, ba con vít; hộp chia thuốc bật nắp ngăn của hôm nay (Thứ hai đứng đầu).
  assert.match(desk, /const COINS=\[\[93,25,9\.5\],\[103,42,9\],\[89,51,8\]\] as const;/);
  assert.match(desk, /<text x="31" y="7\.4" className="dk-tk">Vé gửi xe<\/text>/);
  assert.match(desk, /<text x="26\.6" y="26\.4" className="dk-tk-no">0371<\/text>/);
  // Thẻ ôn từ vựng: thẻ trên cùng ghi từ mới và nghĩa, các thẻ xâu chung một khoen ở góc.
  assert.match(desk, /<text x="31" y="21\.6" className="dk-word">Hello<\/text><text x="31" y="28\.8" className="dk-mean">xin chào<\/text>/);
  assert.match(desk, /weekday=\(new Date\(Date\.UTC\(year,month-1,day\)\)\.getUTCDay\(\)\+6\)%7;/);
  // Ví có ba tờ tiền ló ra ở miệng ví; góc bàn không còn chiếc lá.
  assert.match(desk, /const NOTES=\[\[8,7\.4,-4,'#cfe0fb','#7fa3e0',11\.4\],\[21,8,2\.5,'#f9cfe0','#e08fb3',23\.6\],\[29,9,-1\.5,'#c9ecdc','#7cc4a6',33\]\] as const;/);
  assert.doesNotMatch(desk, /Leaf/);
  assert.match(desk, /WEEK_SHORT=\['T2','T3','T4','T5','T6','T7','CN'\]/);
  assert.match(page, /play=\{isPlayEdition\(\)\}/);
  // Mặt bàn cùng tỉ lệ với mẫu, nằm dưới bậu gỗ trong khung bo góc của căn phòng; chữ nhỏ không giãn chữ.
  assert.match(desk, /const VB=\{x:0,y:0,w:382,h:320\};/);
  assert.match(css, /\.qv-desk-stage \{ position:relative;aspect-ratio:382\/320;overflow:hidden; \}/);
  assert.match(css, /\.qv-room \{[^}]*border-radius:26px;overflow:hidden;/);
  assert.match(page, /<div className="qv-sill" aria-hidden="true"\/>\n\s*<QuickDesk /);
  assert.doesNotMatch(css, /qv-sheet|position:sticky/);
  assert.doesNotMatch(css.slice(css.indexOf('.qv-desk {'), css.indexOf('/* Mở một góc:')), /letter-spacing|uppercase/);
});

test('closing a dialog opened from Xem nhanh hands the screen back instead of leaving it untouchable', () => {
  // Xem nhanh is a modal overlay inside the app underlay; a dialog on top makes the underlay inert while open.
  // On close, only dialogs outside the underlay (stacked dialogs) keep it inert.
  const dialog = src('components/life-dialog.tsx');
  assert.match(dialog, /if\(underlay\)releaseUnderlay\(underlay,\(\)=>Array\.from\(host\.querySelectorAll\('\[role=dialog\]\[aria-modal=true\]'\)\)\.some\(modal=>modal!==section&&!underlay\.contains\(modal\)\)\);/);
  assert.match(dialog, /underlay\.inert=hold\.before\|\|keep\(\);/);
});

test('Xem nhanh: nền như trang Thông báo; Cần để ý có bảng bốn ô số để lọc, Nên làm tiếp với Xong và Để mai, các dòng như thẻ thông báo; Các góc sống là lưới 3 cột có nhãn tình trạng', () => {
  const page = src('components/today-view.tsx'), css = src('app/today-view.css'), main = src('app/page.tsx'), desk = src('components/quick-desk.tsx'), globals = src('app/globals.css');
  // Nền trang giống hệt nền sáng của Thông báo (ánh vàng góc trên bên phải, ánh tím nhạt bên trái); giao diện tối cũng theo nền tối của Thông báo.
  const flat = text => text.replace(/\s+/g, '');
  const noticeLight = globals.slice(globals.indexOf('.notifications-overlay .notification-wallpaper {'));
  const noticeDark = globals.slice(globals.indexOf('.iphone-shell[data-theme="dark"] .notifications-overlay .notification-wallpaper {'));
  const lightBg = flat(noticeLight.slice(noticeLight.indexOf('background:') + 11, noticeLight.indexOf(';', noticeLight.indexOf('background:'))));
  const darkBg = flat(noticeDark.slice(noticeDark.indexOf('background:') + 11, noticeDark.indexOf(';', noticeDark.indexOf('background:'))));
  assert.ok(lightBg.startsWith('radial-gradient(circleat92%0%,rgba(255,213,30,.19)'), lightBg);
  assert.ok(flat(css).includes('.today-hub-overlay{') && flat(css).includes('background:' + lightBg + ';'), 'nền sáng như Thông báo');
  assert.ok(flat(css).includes('background:' + darkBg + ';}'), 'nền tối như Thông báo');
  assert.match(css, /\.tv-header \{[^}]*background:none; \}/);
  // Tên mục và Mở Hôm nay nằm ngoài thẻ như Các góc sống.
  assert.match(page, /<section className="qv-section qv-attention" aria-labelledby="qv-attention-title">\s*<div className="qv-attn-head"><h3 id="qv-attention-title">Cần để ý<\/h3><button type="button" className="qv-attn-today"/);
  // Bảng số tối như thẻ tổng quan của Thông báo: bốn ô (Tất cả, Trễ, Hôm nay, Sắp tới) vừa tóm tắt vừa lọc; ô đang chọn màu vàng, chữ đậm màu.
  assert.match(page, /const FILTERS=\[\['all','Tất cả'\],\['late','Trễ'\],\['now','Hôm nay'\],\['soon','Sắp tới'\]\] as const;/);
  assert.match(page, /\{FILTERS\.map\(\(\[key,label\]\)=>\{const Mark=FILTER_ICON\[key\];return <button key=\{key\} type="button" data-tone=\{key\} aria-pressed=\{filter===key\} aria-label=\{`\$\{label\}, \$\{byFilter\[key\]\.length\} mục`\} onClick=\{\(\)=>\{setFilter\(key\);setAllAttention\(false\);\}\}><b>\{byFilter\[key\]\.length\}<\/b><span>\{label\}<\/span><Mark size=\{15\} strokeWidth=\{2\.3\} aria-hidden="true"\/><\/button>;\}\)\}/);
  assert.match(css, /\.qv-filters \{ display:grid;grid-template-columns:repeat\(4,minmax\(0,1fr\)\);[^}]*background:var\(--qv-board\);/);
  // Bảng số sáng là thẻ trắng (ô xanh xám nhạt, số màu mực); tối vẫn là bảng tối như thẻ tổng quan của Thông báo.
  assert.match(css, /--qv-board:var\(--qv-card\);--qv-board-line:var\(--qv-card-line\);--qv-board-shadow:var\(--qv-card-shadow\);--qv-board-tile:#f1f4f9;--qv-board-num:var\(--tv-ink\);/);
  assert.match(css, /--qv-board:linear-gradient\(135deg,#293247,#20283a 75%\);[^}]*--qv-board-tile:rgba\(255,255,255,\.07\);--qv-board-num:#fff;--qv-board-label:#b8c3d4;/);
  assert.match(css, /\.qv-filters>button\[aria-pressed="true"\] \{ background:#ffdb43;color:#29220b;/);
  assert.doesNotMatch(page, /qv-ratio|qv-widget|className="qv-all"/);
  // Nên làm tiếp và các dòng như thẻ thông báo: mốc ở trên, tên việc, rồi nguồn; nút chính màu mực, chữ đặc.
  assert.match(page, /<span className="qv-next-text"><small data-tone=\{tone\}><Mark size=\{13\} strokeWidth=\{2\.3\} aria-hidden="true"\/>\{item\.when\}\{oldest\?', lâu nhất trong các việc trễ':''\}<\/small><strong>\{item\.title\}<\/strong>\{item\.sub&&<span>\{item\.sub\}<\/span>\}<\/span>/);
  assert.match(css, /\.qv-attention \.qv-attn-row \{ display:grid;grid-template-columns:40px minmax\(0,1fr\) 16px;grid-template-areas:"icon when go" "icon text go";/);
  assert.match(css, /\.qv-next-actions>button\.is-primary \{ border-color:var\(--tv-ink\);background:var\(--tv-ink\);color:var\(--qv-on-ink\); \}/);
  assert.match(css, /--qv-on-ink:#fff;/);
  assert.match(css, /--qv-on-ink:#0a0c11;/);
  // Nên làm tiếp: mục đầu danh sách (trễ lâu nhất lên trước), Việc khác để đổi; sau đó hai dòng, rồi Xem cả N mục.
  assert.match(page, /const listed=byFilter\[filter\],next=filter==='all'&&listed\.length\?listed\[skip%listed\.length\]:null;/);
  assert.match(page, /\{oldest\?', lâu nhất trong các việc trễ':''\}/);
  assert.match(page, /'Xem cả '\+listed\.length\+' mục'/);
  // Việc trong Việc: Xong và Để mai lưu ngay qua cùng cách lưu của app; mục khác chỉ có nút Mở.
  assert.match(page, /canSave=\{next\.kind==='task'&&!!props\.onTaskAction\}/);
  assert.match(page, /onDone=\{\(\)=>taskStep\(\{type:'complete',id:next\.ref\},`Đã đánh dấu xong: \$\{next\.title\}\.`\)\}/);
  assert.match(page, /onLater=\{\(\)=>taskStep\(\{type:'schedule',id:next\.ref,dueOn:shiftDay\(today,1\)\},`Đã dời sang ngày mai: \$\{next\.title\}\.`\)\}/);
  assert.match(page, /setRefreshMessage\(saved\?done:'Chưa lưu được thay đổi\. Bạn có thể thử lại\.'\)/);
  assert.match(main, /onTaskAction=\{action=>\{try\{return saveQuickTasks\(applyTaskAction\(quickCaptures,action\)\.items\);\}catch\{return false;\}\}\}/);
  // Mỗi dòng vẫn có biểu tượng ứng dụng và mốc kèm biểu tượng trạng thái; hộp thoại của một góc dùng cùng kiểu dòng.
  assert.match(page, /const Mark=item\.days<0\?CircleAlert:item\.days>0\?CalendarClock:Clock3,icon=props\.appCatalog\.find\(app=>app\.id===item\.app\)\?\.icon;/);
  assert.match(page, /<ul className="qv-attn-list qv-attn-card">\{cornerItems\(open\.key\)\.map\(item=><li key=\{item\.key\}>\{attentionRow\(item,true\)\}<\/li>\)\}<\/ul>/);
  assert.match(page, /onClick=\{\(\)=>inCorner\?pick\(\(\)=>openAttention\(item\)\):finish\(\(\)=>openAttention\(item\)\)\}/);
  // Màu trạng thái chỉ ở biểu tượng, chữ giữ màu chữ.
  assert.match(css, /\.qv-attn-when \{[^}]*color:var\(--tv-muted\)/);
  assert.match(css, /:is\(\.qv-attn-when,\.qv-next-text small\)\[data-tone="late"\]>svg \{ color:var\(--qv-mark-late\); \}/);
  // Các góc sống: lưới 3 cột như 9 món trên bàn; tên ngắn như nhãn trên bàn, số việc lớn, dòng tình hình và nhãn tình trạng có biểu tượng.
  assert.match(css, /\.qv-tiles \{ list-style:none;display:grid;grid-template-columns:repeat\(3,minmax\(0,1fr\)\);/);
  assert.doesNotMatch(css, /\.qv-tiles>li:last-child:nth-child\(odd\)|qv-corner-glyph/);
  assert.match(page, /<b>\{deskName\(area\.key\)\?\?area\.title\}<\/b>\{area\.pinned&&<Pin size=\{14\} strokeWidth=\{2\.4\} aria-hidden="true"\/>\}<\/span>/);
  assert.match(page, /<strong>\{ready\?\(area\.count>99\?'99\+':area\.count\):'–'\}<\/strong><small>\{area\.line\}<\/small>\{ready&&<span className="qv-tile-state" data-state=\{state\}><State size=\{13\} strokeWidth=\{2\.4\} aria-hidden="true"\/>\{STATE_LABEL\[state\]\}<\/span>\}/);
  assert.match(page, /const STATE_LABEL:Record<CornerState,string>=\{late:'Việc trễ',now:'Hôm nay',soon:'Sắp tới',calm:'Yên ổn'\};/);
  assert.match(page, /const cornerState=\(key:string\):CornerState=>\{const items=cornerItems\(key\);return items\.some\(item=>item\.days<0\)\?'late':items\.some\(item=>item\.days===0\)\?'now':items\.length\?'soon':'calm';\};/);
  assert.match(desk, /export const deskName=\(key:string\):string\|undefined=>SPOTS\[key\]\?\.name;/);
  for (const rule of ['.qv-filters>button {', '.qv-next-actions>button {', '.qv-attention-more,.qv-attn-today {', '.qv-corners-head>button {']) assert.match(css.slice(css.indexOf(rule)), /^[^}]*min-height:44px/, rule);
});

test('Xem nhanh Mẫu 100.4.72.19: bức tường có đồng hồ, tivi báo thời tiết bằng sọc màu và nhiễu sóng, tờ lịch; thanh thao tác ở cuối', () => {
  const page = src('components/today-view.tsx'), wall = src('components/quick-wall.tsx'), css = src('app/today-view.css');
  // Tivi: có bản tin thì phát bản tin (cũ thì ghi giờ của tin); không tải được thì nhiễu sóng; tải lâu thì sọc màu; vừa mở thì màn hình tối.
  assert.match(page, /const tvState:TvState=w\?\(weatherOld\?'old':'live'\):weatherError\?'off':weatherLoading&&slowWeather\?'bars':'warm';/);
  assert.match(page, /const timer=setTimeout\(\(\)=>setSlowWeather\(true\),1000\);return\(\)=>clearTimeout\(timer\);/);
  assert.match(page, /onRetry:\(\)=>\{setSlowWeather\(true\);void reloadWeather\(\);\}/);
  assert.match(wall, /<span className="qv-tv-tag">\{old\?`Tin lúc \$\{bulletin\.time\}`:'Bản tin thời tiết'\}<\/span>/);
  assert.match(wall, /<b aria-hidden="true"><WifiOff size=\{13\}\/>Mất sóng<\/b><small aria-hidden="true">Chưa tải được bản tin<\/small><button type="button" aria-label="Thử tải lại bản tin thời tiết" onClick=\{\(\)=>\{screen\.current\?\.focus\(\);onRetry\(\);\}\}>Thử lại<\/button>/);
  assert.match(wall, /<span className="qv-tv-plate" aria-hidden="true"><RefreshCw size=\{13\}\/>Đang tải bản tin<\/span>/);
  assert.match(wall, /<feTurbulence type="fractalNoise" baseFrequency="0\.85" numOctaves="2" stitchTiles="stitch"\/>/);
  // Trạng thái luôn có chữ cho trình đọc màn hình (một vùng trạng thái giữ nguyên chỗ); tranh tivi, đồng hồ và sọc màu chỉ để nhìn.
  assert.match(wall, /const status=state==='off'\?'Mất sóng\. Chưa tải được bản tin thời tiết\.':state==='bars'\?'Đang tải bản tin thời tiết\.':state==='warm'\?'Đang mở bản tin thời tiết\.':'';/);
  const screen = wall.slice(wall.indexOf('function TvScreen('), wall.indexOf('function TvSet('));
  assert.equal((screen.match(/role="status"/g) || []).length, 1);
  assert.match(screen, /<span className="qv-sr-only" role="status">\{status\}<\/span>/);
  assert.match(screen, /noise='qv-tv-noise-'\+useId\(\)\.replace\(\/:\/g,''\)/);
  assert.match(wall, /<svg className="qv-tv-ant" viewBox="0 0 70 24" aria-hidden="true" focusable="false">/);
  assert.match(wall, /<svg className="qv-clock-face" viewBox="0 0 80 80" aria-hidden="true" focusable="false">/);
  // Bản tin mở Tiện ích (đổi thành phố), đồng hồ mở Tài khoản, tờ lịch mở Lịch.
  assert.match(page, /onOpen:\(\)=>finish\(props\.onUtilities\)/);
  assert.match(page, /sync:\{top:clockTop,bottom:clockBottom,label:clockLabel,onOpen:\(\)=>\{finish\(\(\)=>\{props\.onClose\(\);void account\.navigate\(account\.isMember\?'account':'login'\);\}\);\}\}/);
  assert.match(page, /tet:tetDayName\(today\),onOpen:\(\)=>finish\(\(\)=>props\.onOpen\('calendar'\)\)/);
  assert.match(wall, /const label=`\$\{date\.weekday\}, \$\{date\.day\} tháng \$\{date\.monthNumber\}\$\{tetName\?`, \$\{tetName\}`:lunar\?`, âm lịch \$\{date\.lunar\}`:''\}\. Mở Lịch`;/);
  // Không có thanh thao tác cuối trang; nút Làm mới nằm trên thanh đầu, ngay trước nút Thông báo như ban đầu.
  assert.doesNotMatch(page, /qv-dock|Nhờ trợ lý Cò Vàng|Ghi nhanh một điều cần nhớ/);
  assert.equal(css.includes('.qv-dock'), false);
  assert.match(page, /<h2 id="today-hub-title">Xem nhanh<\/h2><button className=\{'tv-icon qv-refresh'\+\(refreshing\?' is-refreshing':''\)\} aria-label="Làm mới nội dung Xem nhanh" aria-busy=\{refreshing\} disabled=\{refreshing\|\|!props\.ready\} onClick=\{\(\)=>void refreshAll\(\)\}><RefreshCw size=\{20\}\/><\/button><button className="tv-icon tv-notification"/);
  assert.match(css, /\.qv-refresh\.is-refreshing>svg \{ animation:qv-refresh-spin/);
  // Thanh đầu: nút quay lại, tên trang, Làm mới, Thông báo; phần cũ đã gỡ.
  assert.match(css, /\.tv-header \{ position:relative;z-index:2;display:grid;grid-template-columns:44px minmax\(0,1fr\) 44px 44px 44px;/);
  // Đầu trang như Thông báo và Trung tâm điều khiển: biểu tượng vàng cạnh tên trang; Làm mới, Thông báo, rồi nút đóng ngoài cùng bên phải.
  assert.match(page, /<header className="tv-header qv-header"><span className="qv-emblem" aria-hidden="true"><Zap size=\{21\} strokeWidth=\{2\}\/><\/span><h2 id="today-hub-title">Xem nhanh<\/h2>/);
  assert.match(page, /<button className="tv-icon qv-close" aria-label="Đóng Xem nhanh" onClick=\{\(\)=>finish\(props\.onClose\)\}><X size=\{20\}\/><\/button><\/header>/);
  assert.match(css, /\.qv-emblem \{[^}]*border-radius:16px;background:#ffdb43;color:#302508;/);
  assert.doesNotMatch(page, /aria-label="Về màn hình chính"/);
  assert.doesNotMatch(page, /qv-now|qv-chip|qv-capture|tv-help-link|qv-desk-note|qv-coach/);
  for (const name of ['.qv-now', '.qv-chip', '.qv-capture', '.tv-help-link', '.qv-desk-note', '.qv-attn-tally', '.qv-corner-grid']) assert.equal(css.includes(name), false, name);
  // Nút nhỏ trên màn hình tivi vẫn có vùng chạm khoảng 44px.
  assert.match(css, /\.qv-tv-plate\.is-off>button \{ position:relative;min-height:28px;/);
  assert.match(css, /\.qv-tv-plate\.is-off>button::after \{ content:"";position:absolute;inset:-8px -6px; \}/);
  // Màn hình hẹp: thu gọn bức tường, bỏ núm vặn tivi.
  assert.match(css, /@container \(max-width:360px\) \{[^\n]*\.qv-tv-knobs \{ display:none; \}/);
});

test('Tivi có 4 kênh dữ liệu thật (giá xăng, giờ đi ngủ, việc trước Tết, ngày đặc biệt), rồi các kênh người quản trị đã đưa lên từ mục Kênh tivi', async () => {
  const { aqiLevel, aqiScale, bedtime, dryingPlan, laundrySky, nextOccasion, uvLevel, yearLeft } = await import('../lib/quick-wall.ts');
  const page = src('components/today-view.tsx'), wall = src('components/quick-wall.tsx'), shows = src('components/quick-tv-shows.tsx'), channels = src('components/quick-tv-channels.ts'), css = src('app/today-view.css');
  // Ngày 19/12/2026: năm 2026 còn 12 ngày; dịp kế tiếp là Giáng sinh 25/12 (còn 6 ngày); dịp âm lịch đổi theo từng năm (Trung thu 2027 là 15/9).
  assert.deepEqual(yearLeft('2026-12-19'), { year: 2026, days: 12 });
  assert.deepEqual(yearLeft('2026-12-31'), { year: 2026, days: 0 });
  assert.deepEqual(nextOccasion('2026-12-19'), { name: 'Giáng sinh', short: 'Giáng sinh', day: '2026-12-25', days: 6, gift: 'khăn len, thiệp', motif: 'tree' });
  assert.equal(nextOccasion('2026-12-26').name, 'Lễ Tình nhân');
  assert.deepEqual([nextOccasion('2027-09-01').name, nextOccasion('2027-09-01').day], ['Tết Trung thu', '2027-09-15']);
  assert.equal(nextOccasion('2027-03-08').days, 0);
  // Giờ nên ngủ: chưa đặt Giờ sinh hoạt thì lùi 8 tiếng từ giờ dậy 6:30; đã đặt giờ ngủ thì theo giờ đã đặt.
  assert.deepEqual(bedtime(null, 9, 5), { sleep: '22:30', wake: '06:30', hours: 8, left: 805, late: null, custom: false });
  assert.deepEqual(bedtime({ wakeAt: '05:30', sleepAt: '22:00' }, 21, 0), { sleep: '22:00', wake: '05:30', hours: 7.5, left: 60, late: null, custom: true });
  assert.equal(bedtime({ wakeAt: '07:00', sleepAt: '' }, 23, 10).late, 10);
  // Phơi đồ: trời khô thì nhắc phơi trước 14 giờ, chiều thì cất trước 17 giờ; mưa hay trời tối thì giữ lời nhắc cất đồ có sẵn.
  const days = [{ day: '2026-12-19', code: 0 }, { day: '2026-12-20', code: 61 }];
  assert.deepEqual(dryingPlan({ code: 0, isDay: true, forecastDay: '2026-12-19', forecast: days }, 9), { headline: 'Nắng tốt', line: 'Phơi trước 14 giờ', small: 'Ngày mai: có mưa', tone: 'good' });
  assert.equal(dryingPlan({ code: 2, isDay: true, forecastDay: '2026-12-19', forecast: days }, 15).line, 'Cất đồ trước 17 giờ');
  assert.deepEqual(dryingPlan({ code: 61, isDay: true, forecastDay: '2026-12-19', forecast: days }, 9).headline, 'Đang mưa');
  assert.equal(dryingPlan({ code: 0, isDay: true, forecastDay: '2026-12-19', forecast: days }, 9, { dryBefore: 11, takeInBefore: 16 }).line, 'Phơi trước 11 giờ');
  assert.equal(dryingPlan({ code: 0, isDay: true, forecastDay: '2026-12-19', forecast: days }, 12, { dryBefore: 11, takeInBefore: 16 }).line, 'Cất đồ trước 16 giờ');
  // Thang VN_AQI (Quyết định 1459/QĐ-TCMT) và thang UV của WHO.
  assert.deepEqual([50, 51, 100, 101, 150, 151, 200, 201, 300, 301].map(n => aqiLevel(n).name), ['Tốt', 'Trung bình', 'Trung bình', 'Kém', 'Kém', 'Xấu', 'Xấu', 'Rất xấu', 'Rất xấu', 'Nguy hại']);
  assert.deepEqual([2, 3, 5, 6, 7, 8, 10, 11].map(uvLevel), ['thấp', 'trung bình', 'trung bình', 'cao', 'cao', 'rất cao', 'rất cao', 'cực cao']);
  // Vạch chỉ trên cột màu thang VN_AQI: AQI 132 nằm ở mức Kém (khoảng 2,64 trên 6 mức); cảnh của kênh Phơi đồ theo thời tiết lúc này.
  assert.equal(Math.round(aqiScale(132) * 100), 264);
  assert.deepEqual([aqiScale(0), aqiScale(50), aqiScale(500), aqiScale(800)], [0, 1, 6, 6]);
  assert.deepEqual([laundrySky(0, true), laundrySky(3, true), laundrySky(45, true), laundrySky(61, true), laundrySky(1, false)], ['sun', 'cloud', 'cloud', 'rain', 'night']);
  // Tivi trong app: 4 kênh có dữ liệu thật, chạy sau Bản tin thời tiết và Đếm ngày Tết; không có số liệu mẫu trong app.
  // Sau đó là các kênh người quản trị đã đưa lên tivi (đọc từ máy chủ, dựng với dữ liệu thật, tự ẩn khi thiếu dữ liệu).
  // Giá xăng chưa cập nhật được thì có nhãn "Tham khảo".
  assert.deepEqual([...channels.matchAll(/list\.push\(\{id:'(\w+)'/g)].map(m => m[1]), ['fuel', 'sleep', 'pretet', 'occasion']);
  assert.doesNotMatch(channels, /badge:'Mẫu'|SAMPLE/);
  assert.match(channels, /for\(const row of published\)\{/);
  assert.match(channels, /badge:live\?undefined:'Tham khảo'/);
  assert.match(page, /channels:tvChannels,/);
  assert.match(wall, /const channels:TvChannel\[\]=\[\.\.\.\(newYear\?\['weather','tet'\]:\['weather'\]\),\.\.\.infos\.map\(info=>info\.id\)\],count=channels\.length;/);
  assert.match(wall, /import \{InfoScreen,type TvInfo\} from '\.\/quick-tv-shows';/);
  assert.match(wall, /export function TvPreview\(\{info\}:\{info:TvInfo\}\) \{/);
  assert.match(shows, /<button type="button" className="qv-tv-open" data-show=\{info\.show\.kind\} onClick=\{info\.onOpen\} aria-label=\{info\.label\}>/);
  assert.equal((shows.match(/className="qv-tv-glass"/g) || []).length, 1);
  // Mỗi kênh một chương trình riêng; cảnh vẽ chỉ để nhìn và ẩn hẳn trên màn hình hẹp.
  const body = shows.slice(shows.indexOf('function ShowBody('), shows.indexOf('export function InfoScreen('));
  assert.deepEqual([...body.matchAll(/case '(\w+)':return/g)].map(m => m[1]), ['air', 'laundry', 'fuel', 'sleep', 'year', 'payday', 'pretet', 'occasion', 'football', 'gold']);
  assert.match(shows, /<svg className="qv-tv-scene" data-part=\{show\.kind\} viewBox="0 0 160 104" preserveAspectRatio="xMaxYMid slice" aria-hidden="true" focusable="false">/);
  assert.match(css, /@container qv-screen \(max-width:150px\) \{\n  \.qv-tv-screen\.is-info \.qv-info-art \{ display:none; \}/);
  assert.doesNotMatch(channels, /[Gg]ọi (?:thêm )?115(?!\d| vẫn được|')/);
  assert.match(css, /\.qv-tv-badge \{ flex:0 1 auto;min-width:0;overflow:hidden;text-overflow:ellipsis;padding:0 4px;border:1px solid rgba\(255,255,255,\.8\);/);
});

test('Tivi trên tường: cảnh nền theo buổi và kiểu trời, kênh Đếm ngày Tết, 8 giây tự chuyển kênh hoặc bấm núm vặn', async () => {
  const { tetCountdown, tvDaypart, tvScenePart, tvSky } = await import('../lib/quick-wall.ts');
  const page = src('components/today-view.tsx'), wall = src('components/quick-wall.tsx'), css = src('app/today-view.css');
  // Buổi: sáng từ 5 giờ, trưa từ 11 giờ, chiều từ 14 giờ, tối từ 18 giờ; trời đã tối (biểu tượng mặt trăng) thì luôn là cảnh tối.
  assert.deepEqual([4, 5, 10, 11, 13, 14, 17, 18, 23].map(tvDaypart), ['toi', 'sang', 'sang', 'trua', 'trua', 'chieu', 'chieu', 'toi', 'toi']);
  assert.deepEqual([tvScenePart(8, false), tvScenePart(18, true), tvScenePart(12, true), tvScenePart(4, true)], ['toi', 'chieu', 'trua', 'sang']);
  assert.deepEqual([0, 1, 2, 3, 45, 48, 51, 61, 80, 82, 71, 85, 95, 99].map(tvSky), ['clear', 'clear', 'cloud', 'overcast', 'fog', 'fog', 'rain', 'rain', 'rain', 'rain', 'snow', 'snow', 'storm', 'storm']);
  // Mùng 1 Tết Đinh Mùi là thứ Bảy 6/2/2027: ngày 19/12/2026 còn 49 ngày; từ mùng 1 đến mùng 7 là lời chúc năm mới.
  assert.deepEqual(tetCountdown('2026-12-19'), { name: 'Đinh Mùi', day: '2027-02-06', days: 49, festive: null, year: 'Bính Ngọ' });
  assert.equal(tetCountdown('2027-02-05').days, 1);
  assert.deepEqual(tetCountdown('2027-02-06'), { name: 'Mậu Thân', day: '2028-01-26', days: 354, festive: 'Mùng 1 Tết', year: 'Đinh Mùi' });
  assert.equal(tetCountdown('2027-02-12').festive, 'Mùng 7 Tết');
  assert.equal(tetCountdown('2027-02-13').festive, null);
  assert.match(page, /newYear:tetCount\?\{\.\.\.tetCount,onOpen:\(\)=>finish\(\(\)=>props\.onOpen\('calendar'\)\)\}:null,/);
  // Chữ của bản tin giữ nguyên; cảnh chỉ để nhìn và nằm dưới chữ.
  assert.match(wall, /\{\(state==='live'\|\|old\)&&bulletin&&<TvScene part=\{tvScenePart\(hour,bulletin\.isDay\)\} sky=\{tvSky\(bulletin\.code\)\}\/>\}/);
  assert.match(wall, /<svg className="qv-tv-scene" data-part=\{part\} data-sky=\{sky\} viewBox="0 0 160 104" preserveAspectRatio="xMaxYMid slice" aria-hidden="true" focusable="false">/);
  assert.match(wall, /<span className="qv-tv-count">Còn <b>\{count\.days\}<\/b> <span>ngày<\/span><\/span><span className="qv-tv-city">nữa là đến Tết<\/span>/);
  assert.match(wall, /aria-label=\{label\}>\s*<span className="qv-tv-tag">\{count\.festive\?'Mừng năm mới':'Đếm ngày Tết'\}<\/span>/);
  // Tự chuyển sau 8 giây khi bản tin đã có; dừng khi giảm chuyển động, khi dùng bàn phím hoặc rê chuột trong tivi, khi trang ẩn.
  assert.match(wall, /if\(reduce\|\|held\|\|hover\|\|count<2\|\|!stable\)return;/);
  assert.match(wall, /if\(document\.visibilityState==='visible'\)\{setPrev\(index%count\);setIndex\(\(index\+1\)%count\);setTune\(value=>value\+1\);\}else setCycle\(value=>value\+1\);\},8000\);/);
  // Bấm núm vặn (hoặc núm nhỏ trên nóc tivi) để chuyển kênh; trình đọc màn hình đọc tên kênh mới.
  assert.match(wall, /<button type="button" className="qv-tv-knobs" data-turn=\{at\} aria-label=\{label\} onClick=\{turn\}>/);
  assert.match(wall, /\{count>1&&<button type="button" className="qv-tv-dial" aria-label=\{label\} onClick=\{turn\}\/>\}/);
  assert.match(wall, /const label=`Chuyển kênh\. Đang xem \$\{nameOf\(channel\)\}`/);
  assert.match(wall, /setSaid\(`Kênh \$\{to\+1\}: \$\{nameOf\(channels\[to\]\)\}`\)/);
  assert.match(wall, /<span className="qv-sr-only" aria-live="polite">\{said\}<\/span>/);
  // Vùng chạm 44px: núm vặn 24px rộng thêm 7px bên trái, 13px bên phải; núm trên nóc 16x11px nới ra 44x44px.
  assert.match(css, /button\.qv-tv-knobs::before \{ content:"";position:absolute;inset:0 -13px 0 -7px; \}/);
  assert.match(css, /\.qv-tv-dial \{ position:absolute;top:13px;right:16%;z-index:1;display:none;width:16px;height:11px;/);
  assert.match(css, /\.qv-tv-dial::before \{ content:"";position:absolute;inset:-27px -14px -6px; \}/);
  assert.match(css, /\.qv-wallarea:not\(\[data-left="clock"\]\) \.qv-tv-dial \{ display:block; \}/);
  assert.match(css, /@container \(max-width:360px\) \{[^\n]*\.qv-tv-knobs \{ display:none; \}\.qv-tv-dial \{ display:block; \}/);
  // Vừa mở trang, khi màn hình có hình lần đầu, tivi bật lên như đèn hình đời cũ (hình bung ra từ một vạch sáng), chạy một lần.
  assert.match(wall, /const tuning=!reduce&&tune!==settled,booting=!booted&&!reduce&&tune===0&&weather\.state!=='warm';/);
  assert.match(wall, /<div className="qv-tv-slot" data-tuning=\{tuning\|\|undefined\} data-boot=\{booting\|\|undefined\} onAnimationEnd=\{event=>\{if\(event\.animationName==='qv-tv-power'\)setBooted\(true\);\}\}>\{screenOf\(channel\)\}/);
  assert.match(css, /@keyframes qv-tv-power \{ 0%,12% \{ transform:scale\(1,\.014\);filter:brightness\(3\);opacity:0; \} 16% \{ transform:scale\(1,\.014\)/);
  // Chuyển kênh (0,75 giây): hình kênh cũ mất màu rồi chìm vào nhiễu màu, hình mới hiện đen trắng rồi màu về sau. Hình kênh cũ là bản sao chỉ để
  // nhìn, đè lên hình mới; nhiễu vẽ lại khoảng 30 khung mỗi giây; chạy xong (hoặc quá 1,6 giây) thì gỡ. Giảm chuyển động thì bật và đổi kênh ngay.
  assert.match(wall, /useEffect\(\(\)=>\{if\(!tuning\)return;const timer=window\.setTimeout\(\(\)=>setSettled\(tune\),1600\);return\(\)=>window\.clearTimeout\(timer\);\},\[tuning,tune\]\);/);
  assert.match(wall, /\{tuning&&<div key=\{'prev'\+tune\} className="qv-tv-prev" aria-hidden="true" inert>\{screenOf\(channels\[prev%count\]\)\}<\/div>\}/);
  assert.match(wall, /\{tuning&&<TvNoise key=\{'noise'\+tune\} onDone=\{\(\)=>setSettled\(tune\)\}\/>\}/);
  assert.match(wall, /const loop=\(time:number\)=>\{if\(time-last>=32\)\{last=time;paint\(\);\}frame=requestAnimationFrame\(loop\);\};/);
  assert.match(wall, /return\(\)=>cancelAnimationFrame\(frame\);/);
  assert.match(wall, /onAnimationEnd=\{event=>\{if\(event\.animationName==='qv-tv-noise-clock'\)onDone\(\);\}\}/);
  // Chập chờn rất nhẹ (độ sáng mỗi khung đổi trong khoảng ±5%), không nháy mạnh.
  assert.match(wall, /gain=\.95\+Math\.random\(\)\*\.1;/);
  assert.equal((wall.match(/className="qv-tv-glass"/g) || []).length, 2);
  assert.match(css, /\.qv-tv-slot\[data-tuning\]>\.qv-tv-screen::before,\.qv-tv-slot\[data-boot\]>\.qv-tv-screen::before \{ content:"";position:absolute;inset:0;background:#030507; \}/);
  assert.match(css, /\.qv-tv-prev \{ position:absolute;inset:0;pointer-events:none; \}/);
  assert.match(css, /\.qv-tv-noise \{ position:absolute;inset:3px;z-index:3;overflow:hidden;border-radius:17px\/13px;pointer-events:none; \}/);
  const motion = css.slice(css.indexOf('@media (prefers-reduced-motion:no-preference) {\n  .qv-tv-slot[data-boot]'));
  const block = motion.slice(0, motion.indexOf('\n}\n'));
  assert.match(block, /\.qv-tv-slot\[data-boot\]>\.qv-tv-screen>\.qv-tv-glass \{ animation:qv-tv-power \.8s \.25s linear both; \}/);
  assert.match(block, /\.qv-tv-noise \{ animation:qv-tv-noise-clock \.75s linear; \}/);
  assert.match(block, /\.qv-tv-noise>canvas \{ animation:qv-tv-color-snow \.75s linear both; \}/);
  assert.match(block, /\.qv-tv-slot\[data-tuning\]>\.qv-tv-prev \.qv-tv-glass \{ animation:qv-tv-color-out \.75s linear both; \}/);
  assert.match(block, /\.qv-tv-slot\[data-tuning\]>\.qv-tv-screen>\.qv-tv-glass \{ animation:qv-tv-color-in \.75s linear both; \}/);
  assert.match(css, /@keyframes qv-tv-color-in \{ 0%,68% \{ filter:saturate\(0\) brightness\(1\.08\); \} 74% \{ filter:saturate\(1\.6\)/);
  for (const name of ['qv-tvs-drift', 'qv-tvs-twinkle', 'qv-tvs-fall', 'qv-tvs-snowfall']) assert.equal((css.match(new RegExp('animation:' + name + ' ')) || []).length, 1, name);
  assert.equal(/qv-tv-tune|qv-tv-static|qv-tv-settle|qv-fx\d|qv-tv-ghost|TV_EFFECTS|TV_NOISE|qv-nz|qv-n[1-5]-|qv-tv-crt|qv-tv-demo|data-fx|qv-tv-dot\b(?!s)/.test(css + wall), false);
  // Chữ dưới đồng hồ: "Đồng bộ lúc …" (chế độ khách hiện hai dòng "Đồng bộ" và "lúc 08:05"), đang làm mới thì vẫn là "Đang cập nhật".
  assert.match(page, /const clockTop=refreshing\?'Đang cập nhật':account\.isMember\?sync:'Đồng bộ',clockBottom=refreshing\?'':\(account\.isMember\?'':'lúc '\)\+timeLabel\(checkedAt\);/);
  assert.match(page, /\$\{refreshing\?'Đang cập nhật':'Đồng bộ lúc '\+timeLabel\(checkedAt\)\}/);
  assert.doesNotMatch(page, /'Cập nhật lúc '|:'Cập nhật',/);
});

test('Bức tường Xem nhanh: lưu kiểu tường và đồ treo trong sổ quickview, lựa chọn lạ dùng mặc định', async () => {
  const { DEFAULT_WALL, WALL_STYLES, isDefaultWall, quickWallChange, readQuickWall } = await import('../lib/quick-wall.ts');
  assert.deepEqual(LIFE_SPACES.quickview.kinds.wall && { max: LIFE_SPACES.quickview.kinds.wall.maxItems }, { max: 1 });
  assert.deepEqual(readQuickWall([]), DEFAULT_WALL);
  const look = { style: 'terrazzo', tet: 'off', left: 'zodiac', center: 'window', top: 'shelf', lunar: true };
  const change = quickWallChange(look);
  assert.deepEqual(change, { id: 'wall', kind: 'wall', day: null, data: look });
  assert.equal(checkLifeChange('quickview', change).ok, true);
  assert.deepEqual(readQuickWall([{ id: 'wall', kind: 'wall', day: null, data: look }]), look);
  // Kiểu có ở bản app mới hơn: giữ khi lưu, app này dùng mặc định cho món đó.
  assert.deepEqual(readQuickWall([{ id: 'wall', kind: 'wall', day: null, data: { ...look, style: 'marble', left: 'cuckoo' } }]), { ...look, style: 'plain', left: 'clock' });
  for (const bad of [{ ...look, lunar: 'yes' }, { ...look, style: 'Gạch' }, { ...look, top: 7 }, null]) assert.equal(checkLifeChange('quickview', { id: 'wall', kind: 'wall', day: null, data: bad }).ok, false);
  assert.equal(checkLifeChange('quickview', { id: 'wall', kind: 'wall', day: '2026-12-17', data: look }).ok, false);
  // Trở về mặc định thì xoá mục đã lưu.
  assert.equal(isDefaultWall(DEFAULT_WALL), true);
  assert.deepEqual(quickWallChange(DEFAULT_WALL), { id: 'wall', deleted: true });
  assert.deepEqual(WALL_STYLES.map(style => style.key), ['plain', 'pastel', 'hoian', 'brick', 'tile', 'terrazzo', 'wood', 'bamboo']);
  // Đã bỏ Gạch thông gió, Đá ong, Nhà tập thể; ai đã chọn các kiểu này thì về tường mặc định.
  for (const gone of ['breeze', 'laterite', 'flat']) assert.equal(readQuickWall([{ id: 'wall', kind: 'wall', day: null, data: { ...look, style: gone } }]).style, 'plain', gone);
});

test('Bức tường Xem nhanh: canh giờ, can chi, ngày âm và dịp Tết tính đúng trên máy', async () => {
  const { CANH, canhOf, canhStart, dayCanChi, lunarShort, nextTet, tetDayName, tetShown, DEFAULT_WALL } = await import('../lib/quick-wall.ts');
  assert.deepEqual([23, 0, 1, 9, 10, 11, 13, 22].map(hour => CANH[canhOf(hour)]), ['Tý', 'Tý', 'Sửu', 'Tỵ', 'Tỵ', 'Ngọ', 'Mùi', 'Hợi']);
  assert.deepEqual([0, 5, 6, 11].map(canhStart), [23, 9, 11, 21]);
  assert.equal(dayCanChi('2026-12-17'), 'Ất Sửu');
  assert.equal(dayCanChi('2000-01-01'), 'Mậu Ngọ');
  assert.equal(lunarShort('2026-12-17'), '9/11');
  assert.deepEqual(['2027-01-29', '2027-01-30', '2027-02-05', '2027-02-06', '2027-02-12', '2027-02-13'].map(tetDayName), [null, '23 tháng Chạp', '29 Tết', 'Mùng 1 Tết', 'Mùng 7 Tết', null]);
  assert.deepEqual(nextTet('2026-12-17'), { name: 'Đinh Mùi', day: '2027-02-06' });
  assert.equal(tetShown(DEFAULT_WALL, '2026-12-17'), false);
  assert.equal(tetShown(DEFAULT_WALL, '2027-02-06'), true);
  assert.equal(tetShown({ ...DEFAULT_WALL, tet: 'on' }, '2026-12-17'), true);
  assert.equal(tetShown({ ...DEFAULT_WALL, tet: 'off' }, '2027-02-06'), false);
});

test('Bức tường Xem nhanh: nhắc phơi đồ, bảng phấn và lời đọc của đài lấy từ dữ liệu thật', async () => {
  const { chalkMenu, dryingHint, radioScript } = await import('../lib/quick-wall.ts');
  const day = '2026-12-17', forecast = code => [{ day, code }];
  assert.deepEqual(dryingHint({ code: 2, isDay: true, forecastDay: day, forecast: forecast(2) }), { text: 'Phơi đồ được', tone: 'good' });
  assert.equal(dryingHint({ code: 61, isDay: true, forecastDay: day, forecast: forecast(61) }).text, 'Đang mưa, nhớ cất đồ');
  assert.equal(dryingHint({ code: 1, isDay: false, forecastDay: day, forecast: forecast(1) }).text, 'Trời tối, nên cất đồ');
  assert.equal(dryingHint({ code: 2, isDay: true, forecastDay: day, forecast: forecast(80) }).text, 'Có mưa, để ý cất đồ');
  assert.equal(dryingHint({ code: 45, isDay: true, forecastDay: day, forecast: forecast(45) }).text, 'Trời ẩm, đồ lâu khô');
  const pantry = { items: [
    { title: 'Trứng', expiry: '2026-12-30', used: false }, { title: 'Sữa chua', expiry: '2026-12-18', used: false },
    { title: 'Rau cải', expiry: '2026-12-19', used: false }, { title: 'Bánh mì', expiry: '2026-12-17', used: true }, { title: 'Muối', expiry: '', used: false },
  ], meals: [{ title: 'Cơm gà', day: '2026-12-15', status: 'eaten' }] };
  assert.deepEqual(chalkMenu(pantry, day), { soon: [{ title: 'Sữa chua', note: 'hạn ngày mai' }, { title: 'Rau cải', note: 'hạn ngày kia' }], meal: 'Chưa lên lịch bữa, chạm để chọn' });
  assert.equal(chalkMenu({ items: [{ title: 'Đậu', expiry: '2026-12-16', used: false }], meals: [] }, day).soon[0].note, 'đã quá hạn');
  assert.equal(chalkMenu({ items: [], meals: [{ title: 'Canh chua', day, status: 'planned', slot: 'trua' }] }, day).meal, 'Bữa trưa: Canh chua');
  const script = radioScript({ date: 'thứ năm, ngày 17 tháng 12', weather: { city: 'Cần Thơ', temp: 27, name: 'Có mây', max: 31, min: 25 }, late: 3, now: 7, soon: 0, next: { title: 'Mua thuốc dị ứng', when: 'Quá 5 ngày' }, timed: [{ title: 'Tập thể dục', time: '06:30' }, { title: 'Họp nhóm', time: '19:00' }] });
  assert.equal(script, 'Hôm nay là thứ năm, ngày 17 tháng 12. Thời tiết Cần Thơ 27 độ, có mây, cao nhất 31 độ, thấp nhất 25 độ. Bạn có 3 việc trễ và 7 việc hôm nay. Nên làm tiếp: Mua thuốc dị ứng, quá 5 ngày. Việc có giờ hôm nay: Tập thể dục lúc 6 giờ 30, Họp nhóm lúc 19 giờ.');
  assert.match(radioScript({ date: 'thứ năm', weather: null, late: 0, now: 0, soon: 0, next: null, timed: [] }), /Chưa có bản tin thời tiết\. Chưa có việc cần để ý\.$/);
});

test('Bảng Tuỳ chỉnh bức tường: nút cọ sơn ở góc tường, chia Nền tường và Đồ trên tường, xem trước ngay', () => {
  const page = src('components/today-view.tsx'), wall = src('components/quick-wall.tsx'), panel = src('components/quick-wall-custom.tsx'), css = src('app/today-view.css');
  assert.match(wall, /\{onCustomize&&<button type="button" className="qv-brush" aria-label="Tuỳ chỉnh bức tường" aria-haspopup="dialog" onClick=\{onCustomize\}>/);
  assert.match(page, /<QuickWall look=\{wallLook\} tet=\{tetOn\} data=\{wallData\} onCustomize=\{\(\)=>setWallEditing\(true\)\}\/>/);
  assert.match(page, /<section className="qv-room" data-wall=\{wallLook\.style\} data-peek=\{peekArea\?'':undefined\} aria-label="Hôm nay">/);
  // Kệ treo Bộ nhanh thay các biểu tượng Bộ nhanh ở cuối trang; thẻ cuối trang chỉ còn nút Ghi nhanh. Sự Cố đã có dòng riêng dưới thẻ.
  assert.match(page, /footApps=wallLook\.top==='shelf'\?\[\]:props\.quickApps\.filter\(app=>app\.id!=='incident'\);/);
  // Bảng chọn: ảnh xem trước không bấm được, hai phần, sáu nhóm lựa chọn; mỗi nhóm là nút chọn một.
  assert.match(panel, /<LifeDialog title="Tuỳ chỉnh bức tường" onClose=\{onClose\} scrollBody className="qv-custom-dialog qv-wall-dialog"/);
  // Ảnh xem trước dựng đúng khổ trang (lớp của trang, bề ngang của trang) rồi thu nhỏ đều bằng transform.
  // Không dùng zoom: bức tường bị dựng rộng hơn trang làm tivi bị kéo dài, Safari nâng cỡ chữ nhỏ làm chữ xuống hàng.
  assert.match(panel, /<WallPreview page=\{page\}>\{preview\}<\/WallPreview>/);
  assert.match(panel, /<div className="qv-wall-preview" aria-hidden="true" inert><div ref=\{frame\} className="qv-wall-frame"><div ref=\{stage\} className="today-hub-overlay qv-wall-stage"><div className="tv-scroll qv-scroll">\{children\}<\/div><\/div><\/div><\/div>/);
  assert.match(panel, /set\.style\.width=\(host\?\.clientWidth\|\|box\.clientWidth\)\+'px';/);
  assert.match(panel, /scale\(\$\{scale\}\)/);
  assert.match(page, /<QuickWallCustomize look=\{wallLook\} today=\{today\} page=\{root\}/);
  assert.doesNotMatch(css, /zoom:\.\d/);
  assert.match(css, /\.today-hub-overlay\.qv-wall-stage \{ position:absolute;top:0;left:0;display:block;width:100%;background:none;animation:none;transform-origin:0 0; \}/);
  assert.deepEqual([...panel.matchAll(/<h3 className="qv-wall-part">([^<]+)<\/h3>/g)].map(m => m[1]), ['Nền tường', 'Đồ trên tường']);
  assert.deepEqual([...panel.matchAll(/legend="([^"]+)"/g)].map(m => m[1]), ['Trang trí ngày Tết', 'Treo phía trên', 'Bên trái', 'Ở giữa']);
  assert.match(panel, /<legend>Kiểu tường<\/legend>/);
  assert.match(panel, /<legend>Bên phải<\/legend>/);
  assert.match(panel, /<input type="radio" name=\{name\} value=\{option\.key\} checked=\{value===option\.key\} onChange=\{\(\)=>onPick\(option\.key\)\}\/>/);
  assert.match(panel, /<input type="checkbox" role="switch" checked=\{look\.lunar\} onChange=\{event=>set\('lunar',event\.target\.checked\)\}\/>/);
  assert.match(panel, /<LifeSyncCard space=\{space\} what="cách bày bức tường"/);
  // Mỗi kiểu tường có màu riêng cho giao diện sáng và tối; tường hoa văn đặt chữ trên tấm biển nhỏ.
  for (const gone of ['flat', 'breeze', 'laterite']) assert.equal(css.includes(`[data-wall="${gone}"]`), false, gone);
  for (const style of ['plain', 'pastel', 'hoian', 'brick', 'tile', 'terrazzo', 'wood', 'bamboo']) {
    assert.ok(css.includes(`\n[data-wall="${style}"] {`), style);
    assert.ok(css.includes(`.iphone-shell) [data-wall="${style}"] {`), style + ' dark');
  }
  assert.match(css, /\[data-wall="tile"\] \{[^}]*--qv-cap-bg:rgba\(255,253,248,\.93\)/);
  // Nút nhỏ có vùng chạm đủ lớn; nút cọ sơn không đè lên tờ lịch.
  assert.match(css, /\.qv-brush::after \{ content:"";position:absolute;inset:-5px; \}/);
  assert.match(css, /\.qv-radio-play::after \{ content:"";position:absolute;inset:-6px -4px; \}/);
  assert.match(css, /\.qv-wallarea:not\(\[data-top="shelf"\]\):not\(\[data-top="chalk"\]\):not\(\[data-tet\]\) \.qv-calbox \{ padding-top:34px; \}/);
  // Đài đọc bằng giọng có sẵn của máy và dừng khi đóng Xem nhanh.
  assert.match(wall, /utterance\.lang='vi-VN'/);
  assert.match(wall, /useEffect\(\(\)=>\(\)=>\{if\(mine\.current&&typeof window!=='undefined'\)window\.speechSynthesis\?\.cancel\(\);\},\[\]\);/);
});

test('Đài nhỏ đọc tin và Kệ treo Bộ nhanh vẽ đúng như Mẫu 100.4.28 và Mẫu 100.4.12', () => {
  const wall = src('components/quick-wall.tsx'), css = src('app/today-view.css');
  // Đài: thân cam nâu bo góc, loa tròn có bốn vạch, mặt số tối ghi giờ màu xanh, hai núm, ăng-ten; nút Nghe tóm tắt nền tối; giờ cập nhật bên dưới.
  assert.match(wall, /<svg className="qv-radio-set" viewBox="0 0 96 66" aria-hidden="true" focusable="false">/);
  assert.match(wall, /<rect x="2" y="10" width="92" height="54" rx="11" className="qv-rd-body"\/>/);
  assert.match(wall, /<circle cx="26" cy="37" r="16" className="qv-rd-speaker"\/>\{\[-8,-3,2,7\]\.map/);
  assert.match(wall, /<rect x="48" y="20" width="40" height="18" rx="4" className="qv-rd-dial"\/><text x="68" y="33\.5" className="qv-rd-time">\{two\(hour\)\}:\{two\(minute\)\}<\/text>/);
  assert.match(wall, /<Play size=\{13\} strokeWidth=\{2\.6\} aria-hidden="true"\/>/);
  for (const rule of ['.qv-radio-set .qv-rd-body { fill:#c46b4a; }', '.qv-radio-set .qv-rd-speaker { fill:#8a4630; }', '.qv-radio-set .qv-rd-dial { fill:#1d2433; }', '.qv-radio-set .qv-rd-knob { fill:#f1e2cf; }']) assert.ok(css.includes(rule), rule);
  assert.match(css, /\.qv-radio-play \{[^}]*min-height:32px;[^}]*background:#1d2433;color:#fff;/);
  assert.match(css, /\.qv-wallarea\[data-left="radio"\] \{ --qv-left:110px; \}/);
  // Kệ: ứng dụng 44px đứng trên tấm kệ gỗ dày 12px tràn bề ngang, tên ngay dưới kệ, ô cuối là Tất cả.
  assert.match(wall, /<nav className="qv-shelf" aria-label="Kệ Bộ nhanh"><span className="qv-shelf-plank" aria-hidden="true"\/>/);
  assert.match(wall, /<span className="qv-shelf-icon">\{app\.icon\}<\/span><span className="qv-shelf-name">\{app\.name\}<\/span>/);
  assert.match(css, /\.qv-shelf-plank \{ position:absolute;left:0;right:0;top:44px;height:12px;[^}]*linear-gradient\(180deg,#d4aa76,#b98a55\)/);
  assert.match(css, /\.qv-shelf button \{ display:grid;grid-template-rows:44px auto;row-gap:17px;/);
  // Nút cọ sơn đứng ở đầu phải của kệ, không che ứng dụng.
  assert.match(css, /\.qv-wallarea\[data-top="shelf"\]:not\(\[data-tet\]\) \.qv-brush \{ top:22px; \}/);
  assert.match(css, /\.qv-wallarea\[data-top="shelf"\] \.qv-shelf>ul \{ padding-right:40px; \}/);
});

test('Chạm vật mở ngăn (Mẫu 62.2.2 + 62.2.11 + 62.2.18): vầng sáng ấm, nút thao tác quanh đồ vật và tờ phiếu in ra', () => {
  const desk = src('components/quick-desk.tsx'), view = src('components/today-view.tsx'), css = src('app/today-view.css'), page = src('app/page.tsx'), ring = src('lib/desk-ring.ts');
  // Chạm đồ vật thì mở hoặc đóng; ô Các góc sống vẫn mở hộp thoại Cả góc. Đồ vật báo trạng thái mở và trỏ tới tờ phiếu.
  assert.match(view, /open=\{peek\} ring=\{peekArea\?\{label:`Thao tác cho góc \$\{peekArea\.title\}`,buttons:ringButtons\}:undefined\} onOpen=\{key=>setPeek\(current=>current===key\?null:key\)\}/);
  assert.match(view, /<ul className="qv-tiles">[^\n]*onClick=\{\(\)=>setCorner\(area\.key\)\}/);
  assert.match(desk, /data-key=\{area\.key\} aria-label=\{label\} aria-expanded=\{open===area\.key\} aria-controls=\{open===area\.key\?'qv-peek':undefined\}/);
  // 62.2.2: không còn vòng vàng; vầng sáng ấm theo hình bầu dục của đồ vật, xa dần thì tối dần; tường tối dần theo.
  assert.doesNotMatch(desk + css, /qv-dim-ring|ffda39;stroke-width/);
  assert.match(desk, /<radialGradient id=\{glow\} gradientUnits="userSpaceOnUse" cx="0" cy="0" r="2" gradientTransform=/);
  assert.match(desk, /<stop offset="0" stopColor="#ffcf70" stopOpacity="\.16"\/>[\s\S]*<stop offset="1" stopColor="#0a0c16" stopOpacity="\.6"\/>/);
  assert.match(css, /\.qv-desk-glow \{ position:absolute;inset:0;z-index:3;[^}]*pointer-events:none;/);
  assert.match(css, /\.qv-room\[data-peek\] \.qv-desk::before \{ content:"";[^}]*background:linear-gradient\(180deg,rgba\(10,12,22,\.5\),rgba\(10,12,22,\.42\)\);/);
  // 62.2.11: nút tròn 50px quanh đồ vật, nhãn quay ra ngoài; nút mở ứng dụng nền vàng; Cả góc mở hộp thoại.
  assert.match(desk, /<div className="qv-ring" role="group" aria-label=\{ring\?\.label\}>/);
  assert.match(desk, /className=\{'qv-ring-btn'\+\(button\.main\?' is-main':''\)\} data-side=\{slot\.side\}/);
  assert.match(css, /\.qv-ring-btn \{ position:absolute;width:50px;height:50px;/);
  assert.match(css, /\.qv-ring-btn\.is-main>i \{ background:#ffda39;color:#1d1a0a; \}/);
  assert.match(view, /\{key:'all',label:'Cả góc',popup:true,icon:<LayoutGrid size=\{21\} strokeWidth=\{2\.3\}\/>,onClick:\(\)=>\{setPeek\(null\);setCorner\(peekArea\.key\);\}\}/);
  assert.match(view, /label:`Mở \$\{peekMain\.name\.replace\(\/ \/g,'\\u00a0'\)\}`,main:true/);
  assert.match(view, /ringPlan\.quick\.filter\(quick=>props\.onQuickAction&&apps\.has\(quick\.app\)&&findAppQuickAction\(quick\.app,quick\.key\)\)/);
  assert.match(page, /onQuickAction=\{\(app,key\)=>runAppQuickAction\(app as MiniAppId,key\)\}/);
  assert.match(ring, /money: \{ main: \['money', 'shopping'\], quick: \[\{ app: 'money', key: 'cash', label: 'Thu chi' \}, \{ app: 'money', key: 'budget', label: 'Ngân sách' \}\] \}/);
  // Bản Google Play: góc Chăm sóc là hộp cơm, mở Ăn uống trước.
  assert.match(ring, /care: \{ main: \['health', 'meal', 'clothing'\], play: \['meal', 'health', 'clothing'\]/);
  assert.match(view, /peekMain=\(\(isPlayEdition\(\)&&ringPlan\?\.play\)\|\|ringPlan\?\.main\)\?\.map/);
  assert.match(desk, /export const deskObject=\(key:string,play:boolean\):string\|undefined=>key==='care'&&play\?'Hộp cơm':SPOTS\[key\]\?\.object;/);
  // 62.2.18: tờ phiếu in ra từ khe dưới bàn: tên góc và giờ in, tối đa 3 dòng, dòng tóm tắt, mép răng cưa, Cất phiếu.
  assert.match(desk, /<div id="qv-peek" className="qv-slip" role="region" aria-labelledby="qv-peek-title" tabIndex=\{-1\}>/);
  assert.match(desk, /<b id="qv-peek-title">Phiếu góc \{title\}<\/b><span>\{printed\}<\/span>/);
  // Phiếu chui ra từ phía dưới mép bàn: đầu phiếu khuất sau mép bàn (căn phòng nằm trên), sát mép bàn mà không che đồ vật; mép bàn đổ bóng lên giấy.
  assert.doesNotMatch(desk + css, /qv-slip-printer|qv-slip-slot/);
  assert.match(css, /\.qv-slip \{[^}]*position:relative;z-index:1;margin:-16px 30px 0;/);
  assert.match(css, /\.qv-room\[data-peek\] \{ position:relative;z-index:2; \}/);
  assert.match(css, /\.qv-slip-paper \{ padding:30px 16px 8px;background:linear-gradient\(180deg,var\(--qv-paper-shade\) 16px,transparent 40px\),var\(--qv-paper\);/);
  assert.match(css, /@keyframes qv-slip-in \{ from \{ transform:translateY\(-100%\); \} to \{ transform:none; \} \}/);
  assert.match(desk, /<svg className="qv-slip-teeth" viewBox="0 0 100 4" preserveAspectRatio="none" aria-hidden="true" focusable="false"><polygon points=\{TEETH\}\/><\/svg>/);
  assert.match(desk, /<button type="button" className="qv-slip-close" onClick=\{onClose\}>Cất phiếu<\/button>/);
  assert.match(desk, /Chạm đồ vật khác để đổi góc, chạm ra ngoài để cất phiếu\./);
  assert.match(view, /const PEEK_ROWS=3;/);
  assert.match(view, /printed=\{`\$\{dayMonth\(at\)\}, \$\{timeLabel\(at\)\}`\}/);
  assert.match(view, /return `\$\{pick\('day'\)\}\/\$\{pick\('month'\)\}`;/);
  assert.match(view, /lateDays<0\?\['Việc trễ lâu nhất',`\$\{-lateDays\} ngày`\]:\['Mốc gần nhất',nearest\.when\]/);
  assert.match(css, /\.qv-slip-row \{ display:flex;align-items:center;gap:10px;width:100%;min-height:56px;/);
  assert.match(css, /\.qv-slip-close \{ min-height:44px;/);
  // Phiếu trống: dòng báo chưa có việc màu vàng, có dấu tích; giấy sáng chữ vàng đậm trên nền vàng nhạt để đủ tương phản, giao diện tối chữ vàng.
  assert.match(view, /<p className="qv-slip-empty"><CircleCheck size=\{18\} strokeWidth=\{2\.4\} aria-hidden="true"\/>\{SLIP_EMPTY\[peekArea\.key\]\?\?'Góc này chưa có việc cần để ý\.'\}<\/p>/);
  assert.match(css, /\.qv-slip-empty \{[^}]*background:var\(--qv-hi-soft\);[^}]*color:var\(--qv-hi-ink\);/);
  assert.match(css, /--qv-hi-soft:#fff6d1;--qv-hi-line:#efd986;--qv-hi-ink:#8a6400;/);
  assert.match(css, /--qv-hi-soft:#342c15;--qv-hi-line:#5a4a1c;--qv-hi-ink:#ffd77d;/);
  // Chạm ra ngoài, Cất phiếu, nút quay lại hoặc Esc đóng trước rồi mới đóng Xem nhanh; mở thì tiêu điểm tới nút đầu tiên, đóng thì về đồ vật.
  assert.match(view, /if\(\(event\.target as Element\|null\)\?\.closest\?\.\('#qv-peek,\.qv-desk-spot,\.qv-ring'\)\)return;setPeek\(null\);/);
  assert.match(view, /first=document\.querySelector<HTMLElement>\('\.qv-ring-btn'\)\?\?slip/);
  assert.match(view, /useSystemBack\(root,\(\)=>\{if\(peekRef\.current\)\{closePeek\(\);return;\}finish\(props\.onClose\);\}\);/);
  assert.match(view, /if\(event\.key==='Escape'\)\{event\.preventDefault\(\);if\(peekRef\.current\)\{closePeek\(\);return;\}finish\(props\.onClose\);\}/);
  assert.match(view, /\.qv-desk-spot\[data-key="\$\{key\}"\]`\)\?\.focus\(\{preventScroll:true\}\)/);
});

test('Tách cà phê là góc Tâm trạng: tách khỏi Ghi chép trong Xem nhanh, Thư viện ứng dụng giữ nguyên chín nhóm', () => {
  const desk = src('components/quick-desk.tsx'), page = src('components/today-view.tsx');
  const notes = APP_LIBRARY_GROUPS.find(group => group.key === 'notes');
  assert.deepEqual([...notes.ids], ['notes', 'journal', 'mood', 'reflect'], 'Thư viện ứng dụng không đổi');
  const corner = key => QUICK_CORNERS.find(item => item.key === key);
  assert.deepEqual([...corner('notes').ids], ['notes', 'journal', 'reflect']);
  assert.equal(corner('notes').title, 'Ghi chép & ký ức');
  assert.deepEqual({ ...corner('mood'), ids: [...corner('mood').ids] }, { key: 'mood', title: 'Tâm trạng', note: 'Gọi tên cảm xúc, nghỉ một nhịp', ids: ['mood'] });
  // Mỗi ứng dụng thuộc đúng một góc; góc nào cũng có ứng dụng trong Thư viện.
  const ids = QUICK_CORNERS.flatMap(item => item.ids);
  assert.equal(new Set(ids).size, ids.length);
  assert.deepEqual([...ids].sort(), APP_LIBRARY_GROUPS.flatMap(group => group.ids).sort());
  // Trên bàn: nhãn Tâm trạng, đồ vật là tách cà phê, luôn nằm trên bàn.
  assert.match(desk, /mood:\{hit:DESK_HIT\.mood,tag:\[323,214\],name:'Tâm trạng',object:'Tách cà phê'\},/);
  assert.match(desk, /case 'mood':return <Coffee\/>;/);
  assert.equal((desk.match(/<Coffee\/>/g) || []).length, 1);
  // Vòng thao tác: mở Tâm trạng, hai tác vụ nhanh có sẵn của ứng dụng, Cả góc; phiếu không nhắc phải ghi mỗi ngày.
  assert.deepEqual(DESK_RING.mood.main, ['mood']);
  assert.deepEqual(DESK_RING.mood.quick.map(quick => quick.key), ['feelings', 'relax']);
  for (const quick of DESK_RING.mood.quick) assert.ok(findAppQuickAction(quick.app, quick.key), quick.key);
  assert.deepEqual(DESK_RING.notes.main, ['notes', 'journal', 'reflect']);
  assert.match(page, /'mood:feelings':SmilePlus,'mood:relax':Coffee,/);
  assert.match(page, /mood:\{icon:Smile,colors:\['#F2B275','#C9774A'\]\},/);
  assert.match(page, /const SLIP_EMPTY:Record<string,string>=\{mood:'Góc này không có việc phải làm\. Ghé khi bạn muốn\.'\};/);
  // Tổng quan hôm nay và Tuỳ chỉnh bảng không có Tâm trạng: cách sắp xếp đã lưu (kể cả bản từng ghim hay ẩn Tâm trạng) chỉ xếp chín góc,
  // không mất ghim hay góc đã ẩn; tách cà phê vẫn ở trên bàn.
  assert.ok(!KEYS.includes('mood'));
  const saved = { order: ['connect', 'day', 'money', 'home', 'care', 'notes', 'mood', 'growth', 'travel', 'fixes'], pinned: ['day', 'mood'], hidden: ['fixes', 'mood'] };
  assert.equal(arrangeAreas(saved, KEYS).map(row => (row.pinned ? '*' : '') + row.key + (row.hidden ? '-' : '')).join(' '), '*day connect money home care notes growth travel fixes-');
});

test('Vùng chạm của các đồ vật không chồng lên nhau và không chạm nhãn của góc khác', () => {
  const desk = src('components/quick-desk.tsx');
  const tags = Object.fromEntries([...desk.matchAll(/\n  ([a-z]+):\{hit:DESK_HIT\.\1,tag:\[(\d+),(\d+)\],name:'([^']+)'/g)].map(m => [m[1], { x: +m[2], y: +m[3], name: m[4] }]));
  const box = ([x, y, w, h]) => [x, y, x + w, y + h], cross = (a, b) => a[0] < b[2] && b[0] < a[2] && a[1] < b[3] && b[1] < a[3];
  const keys = Object.keys(DESK_HIT);
  for (let i = 0; i < keys.length; i++) for (let j = i + 1; j < keys.length; j++) assert.ok(!cross(box(DESK_HIT[keys[i]]), box(DESK_HIT[keys[j]])), `${keys[i]} và ${keys[j]} chồng nhau`);
  // Nhãn rộng theo chữ 12px đậm (11,5px khi mặt bàn hẹp), cao 22px; tính rộng tay ở mặt bàn hẹp nhất (334px) và ở khổ thường.
  // Số đỏ (mục cần để ý) nằm ở góc trên bên phải nhãn: lệch lên 10px, lố sang phải 14px, rộng 20px (khi hẹp: 9px, 11px, 18px).
  // Góc Tâm trạng không có mục cần để ý (Tổng quan không có cảnh báo nào của ứng dụng Tâm trạng) nên nhãn này không mang số.
  assert.doesNotMatch(src('lib/quick-summary.ts'), /app:'mood'/);
  for (const W of [334, 378]) {
    const unit = DESK_VB.w / W, small = W <= 360;
    const pill = key => { const { x, y, name } = tags[key], half = (name.length * (small ? 7.1 : 7.4) + (small ? 16 : 20)) * unit / 2, tall = 11 * unit; return [x - half, y - tall, x + half, y + tall]; };
    const badge = key => { const [, top, right] = pill(key), [up, out, size] = small ? [9, 11, 18] : [10, 14, 20]; return [right + (out - size) * unit, top - up * unit, right + out * unit, top + (size - up) * unit]; };
    for (const key of keys) {
      const own = pill(key), marks = key === 'mood' ? [own] : [own, badge(key)];
      assert.ok(own[0] >= 0 && own[2] <= DESK_VB.w, `${W} nhãn ${key} nằm ngoài mặt bàn`);
      for (const part of marks) for (const other of keys) if (other !== key) {
        assert.ok(!cross(part, box(DESK_HIT[other])), `${W} nhãn ${key} chạm vùng chạm của ${other}`);
        assert.ok(!cross(part, pill(other)), `${W} nhãn ${key} chạm nhãn ${other}`);
      }
    }
  }
});

test('Nút quanh đồ vật luôn nằm gọn trên mặt bàn, không đè lên đồ vật và không chồng nhau', () => {
  const name = id => MINI_APP_DIRECTORY.find(app => app.id === id)?.shortTitle ?? id;
  const hit = (a, b, m = 0) => !(a[2] + m <= b[0] || b[2] + m <= a[0] || a[3] + m <= b[1] || b[3] + m <= a[1]);
  assert.deepEqual(Object.keys(DESK_HIT), ['day', 'growth', 'connect', 'mood', 'money', 'care', 'notes', 'home', 'travel', 'fixes']);
  for (const W of [334, 378]) {
    const s = W / DESK_VB.w, H = W * DESK_VB.h / DESK_VB.w, r = RING.button / 2;
    for (const [key, box] of Object.entries(DESK_HIT)) {
      const plan = DESK_RING[key], labels = [`Mở ${name(plan.main[0]).replace(/ /g, '\u00a0')}`, ...plan.quick.map(quick => quick.label), 'Cả góc'];
      const slots = ringLayout(W, box, labels), own = [box[0] * s + 6, box[1] * s + 6, (box[0] + box[2]) * s - 6, (box[1] + box[3]) * s - 6], rects = [];
      assert.equal(slots.length, labels.length);
      slots.forEach((p, i) => {
        const width = ringLabelWidth(labels[i]), cell = p.cell ?? RING.rowLabel, wrap = Math.min(width, cell), tall = ringLabelLines(labels[i], cell) * RING.line + 6;
        const circle = [p.x - r, p.y - r, p.x + r, p.y + r];
        const label = p.side === 'r' ? [p.x + r + RING.gap, p.y - 12, p.x + r + RING.gap + width, p.y + 12] : p.side === 'l' ? [p.x - r - RING.gap - width, p.y - 12, p.x - r - RING.gap, p.y + 12] : [p.x - wrap / 2, p.y + r + 4, p.x + wrap / 2, p.y + r + 4 + tall];
        for (const part of [circle, label]) {
          assert.ok(part[0] >= 0 && part[1] >= 0 && part[2] <= W && part[3] <= H, `${W} ${key} ${labels[i]} nằm ngoài mặt bàn`);
          assert.ok(!hit(part, own), `${W} ${key} ${labels[i]} đè lên đồ vật`);
        }
        rects.push(circle, label);
      });
      for (let i = 0; i < rects.length; i++) for (let j = i + 1; j < rects.length; j++) if (i >> 1 !== j >> 1) assert.ok(!hit(rects[i], rects[j], 2), `${W} ${key}: nút ${i >> 1} và ${j >> 1} chồng nhau`);
    }
  }
});

test('Ẩn góc thì các món phía sau lần lượt dồn lên lấp chỗ trống trên bàn, mọi cách ẩn đều gọn và bấm được', () => {
  const desk = src('components/quick-desk.tsx');
  const tags = Object.fromEntries([...desk.matchAll(/\n  ([a-z]+):\{hit:DESK_HIT\.\1,tag:\[(\d+),(\d+)\],name:'([^']+)'/g)].map(m => [m[1], { tag: [+m[2], +m[3]], name: m[4] }]));
  const all = DESK_ROWS.flat(), board = BOARD_CORNERS.map(corner => corner.key);
  assert.deepEqual([...all].sort(), QUICK_CORNERS.map(corner => corner.key).sort());
  // Bàn đủ mười món: mọi món ở đúng chỗ gốc.
  for (const [key, spot] of Object.entries(deskLayout(all, tags))) assert.deepEqual(spot, { hit: DESK_HIT[key], tag: tags[key].tag, dx: 0, dy: 0 }, key);
  const rowOf = spots => key => spots[key].tag[1];
  // Ẩn Chăm sóc (hộp thuốc): tách cà phê dời vào giữa hàng giữa, chùm chìa khoá lên cuối hàng giữa, hàng dưới còn vé xe, thẻ ôn, tua vít.
  const noCare = deskLayout(all.filter(key => key !== 'care'), tags), line = rowOf(noCare);
  assert.equal(noCare.care, undefined);
  for (const key of ['day', 'connect', 'notes']) assert.deepEqual(noCare[key], { hit: DESK_HIT[key], tag: tags[key].tag, dx: 0, dy: 0 }, key);
  assert.equal(noCare.mood.dy, 0); assert.ok(noCare.mood.dx < 0, 'tách cà phê dời sang trái');
  assert.equal(noCare.home.dy, -90, 'chùm chìa khoá lên hàng giữa');
  assert.ok(noCare.money.hit[0] < noCare.mood.hit[0] && noCare.mood.hit[0] < noCare.home.hit[0]);
  assert.equal(line('home'), line('money'));
  for (const key of ['travel', 'growth', 'fixes']) assert.equal(noCare[key].dy, 0, key);
  assert.ok(noCare.travel.hit[0] < noCare.growth.hit[0] && noCare.growth.hit[0] < noCare.fixes.hit[0]);
  // Ẩn món ở hàng dưới: hai hàng trên giữ nguyên chỗ.
  const noFixes = deskLayout(all.filter(key => key !== 'fixes'), tags);
  for (const key of ['day', 'connect', 'notes', 'money', 'care']) assert.deepEqual([noFixes[key].dx, noFixes[key].dy], [0, 0], key);
  // Mọi cách ẩn các góc của Tổng quan (tách cà phê luôn ở trên bàn), ở mặt bàn hẹp nhất và khổ thường: đủ món, vùng chạm không chồng nhau,
  // nhãn và số đỏ nằm trong bàn, không chạm vùng chạm hay nhãn khác; nút quanh từng món nằm trong bàn, không đè lên món đó, không chồng nhau.
  const cross = (a, b, m = 0) => a[0] < b[2] + m && b[0] < a[2] + m && a[1] < b[3] + m && b[1] < a[3] + m, box = ([x, y, w, h]) => [x, y, x + w, y + h];
  const name = id => MINI_APP_DIRECTORY.find(app => app.id === id)?.shortTitle ?? id;
  for (let mask = 0; mask < 1 << board.length; mask++) {
    const shown = ['mood', ...board.filter((_, i) => !(mask >> i & 1))];
    for (const W of [334, 378]) {
      const spots = deskLayout(shown, tags, W), keys = Object.keys(spots), unit = DESK_VB.w / W, small = W <= 360, at = `${W} [${shown}]`;
      assert.deepEqual([...keys].sort(), [...shown].sort(), at);
      const pill = key => { const [x, y] = spots[key].tag, half = (tags[key].name.length * (small ? 7.1 : 7.4) + (small ? 16 : 20)) * unit / 2, tall = 11 * unit; return [x - half, y - tall, x + half, y + tall]; };
      const badge = key => { const [, top, right] = pill(key), [up, out, size] = small ? [9, 11, 18] : [10, 14, 20]; return [right + (out - size) * unit, top - up * unit, right + out * unit, top + (size - up) * unit]; };
      for (let i = 0; i < keys.length; i++) for (let j = i + 1; j < keys.length; j++) assert.ok(!cross(box(spots[keys[i]].hit), box(spots[keys[j]].hit)), `${at}: ${keys[i]} và ${keys[j]} chồng nhau`);
      const s = W / DESK_VB.w, H = W * DESK_VB.h / DESK_VB.w, r = RING.button / 2;
      for (const key of keys) {
        const [x, y, w, h] = spots[key].hit;
        assert.ok(x >= 0 && y >= 0 && x + w <= DESK_VB.w && y + h <= DESK_VB.h, `${at}: ${key} ra ngoài bàn`);
        for (const part of key === 'mood' ? [pill(key)] : [pill(key), badge(key)]) {
          assert.ok(part[0] >= 0 && part[1] >= 0 && part[2] <= DESK_VB.w && part[3] <= DESK_VB.h, `${at}: nhãn ${key} ra ngoài bàn`);
          for (const other of keys) if (other !== key) {
            assert.ok(!cross(part, box(spots[other].hit)), `${at}: nhãn ${key} chạm vùng chạm của ${other}`);
            assert.ok(!cross(part, pill(other)), `${at}: nhãn ${key} chạm nhãn ${other}`);
          }
        }
        const plan = DESK_RING[key], labels = [`Mở ${name(plan.main[0]).replace(/ /g, '\u00a0')}`, ...plan.quick.map(quick => quick.label), 'Cả góc'];
        const own = [x * s + 6, y * s + 6, (x + w) * s - 6, (y + h) * s - 6], rects = [];
        for (const [i, p] of ringLayout(W, spots[key].hit, labels).entries()) {
          const width = ringLabelWidth(labels[i]), cell = p.cell ?? RING.rowLabel, tall = ringLabelLines(labels[i], cell) * RING.line + 6;
          const circle = [p.x - r, p.y - r, p.x + r, p.y + r];
          const label = p.side === 'r' ? [p.x + r + RING.gap, p.y - 12, p.x + r + RING.gap + width, p.y + 12] : p.side === 'l' ? [p.x - r - RING.gap - width, p.y - 12, p.x - r - RING.gap, p.y + 12] : [p.x - Math.min(width, cell) / 2, p.y + r + 4, p.x + Math.min(width, cell) / 2, p.y + r + 4 + tall];
          for (const part of [circle, label]) {
            assert.ok(part[0] >= 0 && part[1] >= 0 && part[2] <= W && part[3] <= H, `${at}: nút ${labels[i]} của ${key} ra ngoài bàn`);
            assert.ok(!cross(part, own), `${at}: nút ${labels[i]} đè lên ${key}`);
          }
          rects.push(circle, label);
        }
        for (let i = 0; i < rects.length; i++) for (let j = i + 1; j < rects.length; j++) if (i >> 1 !== j >> 1) assert.ok(!cross(rects[i], rects[j], 2), `${at}: nút của ${key} chồng nhau`);
      }
    }
  }
  // Còn hai hàng thì dàn đều theo chiều cao bàn; còn một hàng thì đặt lệch lên, phía dưới còn chỗ cho nút.
  const two = deskLayout(['day', 'connect', 'notes', 'money', 'mood'], tags), one = deskLayout(['mood'], tags);
  assert.ok(two.day.dy > 0 && two.mood.dy > two.day.dy);
  assert.ok(one.mood.hit[1] > 0 && one.mood.hit[1] < DESK_VB.h - one.mood.hit[1] - one.mood.hit[3]);
  // Mặt bàn vẽ đồ vật, vầng sáng, vùng chạm, nhãn và vòng nút theo chỗ đã xếp.
  assert.match(desk, /const place=deskLayout\(shown\.map\(area=>area\.key\),SPOTS,stageW\|\|378\),lit=open\?place\[open\]:undefined;/);
  assert.match(desk, /<g key=\{area\.key\} className="dk-obj" transform=\{dx\|\|dy\?`translate\(\$\{r2\(dx\)\} \$\{r2\(dy\)\}\)`:undefined\}>/);
  assert.match(desk, /const \{name\}=SPOTS\[area\.key\]!,\{hit:\[x,y,w,h\],tag:\[tx,ty\]\}=place\[area\.key\]!;/);
  assert.match(desk, /\{shown\.filter\(area=>area\.hot\)\.map\(area=>\{const \[x,y,w,h\]=place\[area\.key\]!\.hit;/);
  assert.match(desk, /ringLayout\(stageW,lit\.hit,buttons\.map\(button=>button\.label\)\)/);
});

test('Bộ nhanh theo Mẫu 9 "Bảng số liệu": nút Ghi nhanh vàng kèm số ghi chú, biểu tượng Bộ nhanh 46px, dòng mở Sự Cố', () => {
  const page = src('components/today-view.tsx'), css = src('app/today-view.css'), main = src('app/page.tsx');
  // Thẻ cuối trang: Ghi nhanh (mở ô ghi nhanh của app), rồi từng ứng dụng trong Bộ nhanh (tối đa 4), mỗi ứng dụng dùng đúng biểu tượng chung của app.
  assert.match(page, /<div className="qv-foot" data-count=\{footApps\.length\}><button type="button" className="qv-foot-note" aria-label=\{ideasSaved\?`Ghi nhanh, \$\{ideasSaved\} ghi chú ý tưởng đã lưu`:'Ghi nhanh'\} onClick=\{props\.onCapture\}><Plus size=\{19\} strokeWidth=\{2\.6\} aria-hidden="true"\/>Ghi nhanh\{ideasSaved>0&&<small>\{ideasSaved\}<\/small>\}<\/button>/);
  assert.match(page, /\{footApps\.map\(app=><button key=\{app\.id\} type="button" className="qv-foot-app" aria-label=\{app\.name\} onClick=\{\(\)=>finish\(\(\)=>props\.onOpen\(app\.id\)\)\}>\{app\.icon\}<\/button>\)\}<\/div>/);
  assert.match(page, /const ideasSaved=props\.items\.filter\(item=>item\.kind==='idea'&&!item\.deletedAt&&!item\.archivedAt&&!item\.promoted\)\.length/);
  // Ghi nhanh mở Ghi chú ý tưởng (giấy vàng) thay cho bảng Ghi nhanh cũ, ở mọi nơi; cùng một bản nháp với thẻ Ý tưởng ở Tiện ích.
  const utilities = src('components/home-utilities.tsx'), control = src('components/control-center.tsx');
  // Ở Xem nhanh, giấy mở ngay trên trang; đóng hoặc lưu xong vẫn ở Xem nhanh. Khi giấy mở, Esc và Tab thuộc về tờ giấy.
  assert.match(main, /onCapture=\{\(\)=>openIdea\("Xem nhanh"\)\}/);
  assert.match(page, /if\(document\.querySelector\('\.life-editor-backdrop,\.pn-backdrop'\)\)return;/);
  assert.match(main, /if \(shortcut === "capture"\) \{ setOverlay\(null\); openIdea\("Trung tâm điều khiển"\); \}/);
  assert.match(main, /\{!isLocked && !screenLock\.flow && ideaOpen && <PaperNoteDialog value=\{ideaDraft\} onChange=\{setIdeaDraft\} onClose=\{\(\) => setIdeaOpen\(false\)\} onSave=\{note => hydrated && clockReady && saveWidgetIdea\(note, ideaSource\)\}/);
  assert.doesNotMatch(main, /capture-sheet|lockCaptureOpen|captureDraft|QUICK CAPTURE/);
  assert.match(utilities, /<button className="uw-note-capture" onClick=\{onIdea\} disabled=\{!ready\}>/);
  assert.doesNotMatch(utilities, /PaperNoteDialog/);
  assert.match(control, /<strong>Ghi nhanh<\/strong><small>Ghi chú ý tưởng<\/small>/);
  // Bộ nhanh mặc định: Hôm nay, Việc, Ví, Trợ lý; bộ mặc định cũ chưa đổi được chuyển sang bộ mới.
  assert.match(main, /const DEFAULT_QUICK_FAVORITES: MiniAppId\[\] = \["today", "tasks", "money", "coach"\];/);
  assert.match(main, /savedQuickFavorites = parsed\.join\(","\) === OLD_DEFAULT_QUICK_FAVORITES \? DEFAULT_QUICK_FAVORITES :/);
  assert.match(main, /quickFavorites\.length >= 4/);
  // Dòng dưới thẻ: Có sự cố cần xử lý? Mở Sự Cố (nút cao 44px).
  assert.match(page, /<p className="qv-sos"><ShieldAlert size=\{17\} aria-hidden="true"\/>Có sự cố cần xử lý\?<button type="button" onClick=\{\(\)=>finish\(\(\)=>props\.onOpen\('incident'\)\)\}>Mở Sự Cố<\/button><\/p>/);
  assert.doesNotMatch(page, /Bộ nhanh của bạn|tv-quick-apps/);
  // Số đo và màu theo mẫu gốc.
  assert.match(css, /\.qv-foot \{ display:flex;align-items:center;justify-content:space-between;padding:10px;border:1px solid var\(--qv-card-line\);border-radius:20px;/);
  assert.match(css, /\.qv-foot-note \{[^}]*height:46px;[^}]*padding:0 14px 0 12px;[^}]*border-radius:14px;background:#ffda39;color:#192239;font-size:15px;font-weight:650;/);
  assert.match(css, /\.qv-foot-note>small \{ margin-left:2px;padding:1px 7px;border-radius:9px;background:rgba\(25,34,57,\.12\);font-size:12px;font-weight:700;/);
  assert.match(css, /\.qv-foot-app \.app-glyph \{ width:46px!important;height:46px!important;border:0!important;border-radius:14px!important;/);
  assert.match(css, /\.qv-sos \{[^}]*justify-content:center;[^}]*color:var\(--tv-muted\);font-size:14px;/);
  assert.match(css, /\.qv-sos>button \{ min-height:44px;/);
  assert.equal(css.includes('.tv-quick-apps'), false);
});

test('Tổng quan hôm nay: tên mới của phần Các góc sống; bảng tuỳ chỉnh tên Tuỳ chỉnh bảng', () => {
  const page = src('components/today-view.tsx'), custom = src('components/quick-view-custom.tsx'), desk = src('components/quick-desk.tsx');
  assert.match(page, /<h3 id="qv-corners-title">Tổng quan hôm nay<\/h3>/);
  assert.match(custom, /<LifeDialog title="Tuỳ chỉnh bảng" onClose=\{onClose\} scrollBody className="qv-custom-dialog"/);
  assert.match(custom, /stored="Cách ghim, ẩn và sắp xếp các góc trong Tổng quan hôm nay"/);
  assert.match(desk, /Chạm Tuỳ chỉnh ở Tổng quan hôm nay bên dưới để bày lại đồ\./);
  assert.doesNotMatch(page + custom + desk, /Tổng quan đời sống|Tuỳ chỉnh tổng quan/);
  assert.doesNotMatch(page + custom + desk, />Các góc sống<\/h3>\s*<button|title="Tuỳ chỉnh Các góc sống"|stored="[^"]*Các góc sống"|ở Các góc sống bên dưới/);
});
