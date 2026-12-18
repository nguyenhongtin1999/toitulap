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
  // Lưới Các góc sống (Mẫu 100) có nút Tuỳ chỉnh; góc ghim có dấu ghim ở cả ô lưới và nhãn trên bàn; ẩn hết thì có lời chỉ cách bày lại.
  assert.match(page, /aria-haspopup="dialog" onClick=\{\(\)=>setCustomizing\(true\)\}><SlidersHorizontal size=\{16\} aria-hidden="true"\/>Tuỳ chỉnh<\/button>/);
  assert.match(page, /Bạn đang ẩn mọi góc sống/);
  assert.match(desk, /Bàn đang trống/);
  assert.match(page, /Đang ẩn \{hiddenCount\} góc\. Chạm Tuỳ chỉnh để hiện lại\./);
  assert.match(page, /\{area\.pinned&&<Pin size=\{14\} strokeWidth=\{2\.4\} aria-hidden="true"\/>\}/);
  assert.match(desk, /\{area\.pinned&&<Pin size=\{11\} strokeWidth=\{2\.6\} aria-hidden="true"\/>\}/);
  // Lưới và mặt bàn theo cùng thứ tự ghim và sắp xếp.
  assert.match(page, /const areas:DeskArea\[\]=arranged\.filter\(area=>!area\.hidden\)\.map\(/);
  assert.match(page, /\{areas\.length>0\?<ul className="qv-tiles">\{areas\.map\(area=>/);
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
  assert.match(dialog, /if\(underlay\)underlay\.inert=wasInert\|\|Array\.from\(host\.querySelectorAll\('\[role=dialog\]\[aria-modal=true\]'\)\)\.some\(modal=>modal!==section&&!underlay\.contains\(modal\)\);/);
});

test('Xem nhanh theo Mẫu 100: Cần để ý có lọc nhanh, Nên làm tiếp với Xong và Để mai; Các góc sống là lưới 2 cột', () => {
  const page = src('components/today-view.tsx'), css = src('app/today-view.css'), main = src('app/page.tsx'), desk = src('components/quick-desk.tsx');
  // Lọc theo mốc: tất cả, trễ, hôm nay, sắp tới; mỗi nút có số và trạng thái bấm.
  assert.match(page, /const FILTERS=\[\['all','Tất cả'\],\['late','Trễ'\],\['now','Hôm nay'\],\['soon','Sắp tới'\]\] as const;/);
  assert.match(page, /<button key=\{key\} type="button" aria-pressed=\{filter===key\} onClick=\{\(\)=>\{setFilter\(key\);setAllAttention\(false\);\}\}>\{label\}<b>\{byFilter\[key\]\.length\}<\/b><\/button>/);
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
  // Các góc sống: lưới 2 cột, tên ngắn như nhãn trên bàn, góc lẻ cuối cùng trải hết hàng.
  assert.match(css, /\.qv-tiles \{ list-style:none;display:grid;grid-template-columns:repeat\(2,minmax\(0,1fr\)\);/);
  assert.match(css, /\.qv-tiles>li:last-child:nth-child\(odd\) \{ grid-column:1\/-1; \}/);
  assert.match(page, /<b>\{deskName\(area\.key\)\?\?area\.title\}<\/b><small>\{area\.line\}<\/small>/);
  assert.match(desk, /export const deskName=\(key:string\):string\|undefined=>SPOTS\[key\]\?\.name;/);
  for (const rule of ['.qv-filters>button {', '.qv-next-actions>button {', '.qv-attention-more,.qv-attn-today {', '.qv-corners-head>button {']) assert.match(css.slice(css.indexOf(rule)), /^[^}]*min-height:44px/, rule);
});

test('Xem nhanh Mẫu 100.4.72.19: bức tường có đồng hồ, tivi báo thời tiết bằng sọc màu và nhiễu sóng, tờ lịch; thanh thao tác ở cuối', () => {
  const page = src('components/today-view.tsx'), wall = src('components/quick-wall.tsx'), css = src('app/today-view.css');
  // Tivi: có bản tin thì phát bản tin (cũ thì ghi giờ của tin); không tải được thì nhiễu sóng; tải lâu thì sọc màu; vừa mở thì màn hình tối.
  assert.match(page, /const tvState:TvState=w\?\(weatherOld\?'old':'live'\):weatherError\?'off':weatherLoading&&slowWeather\?'bars':'warm';/);
  assert.match(page, /const timer=setTimeout\(\(\)=>setSlowWeather\(true\),1000\);return\(\)=>clearTimeout\(timer\);/);
  assert.match(page, /onRetry=\{\(\)=>\{setSlowWeather\(true\);void reloadWeather\(\);\}\}/);
  assert.match(wall, /<span className="qv-tv-tag">\{old\?`Tin lúc \$\{bulletin\.time\}`:'Bản tin thời tiết'\}<\/span>/);
  assert.match(wall, /<b aria-hidden="true"><WifiOff size=\{13\}\/>Mất sóng<\/b><small aria-hidden="true">Chưa tải được bản tin<\/small><button type="button" aria-label="Thử tải lại bản tin thời tiết" onClick=\{\(\)=>\{screen\.current\?\.focus\(\);onRetry\(\);\}\}>Thử lại<\/button>/);
  assert.match(wall, /<span className="qv-tv-plate" aria-hidden="true"><RefreshCw size=\{13\}\/>Đang tải bản tin<\/span>/);
  assert.match(wall, /<feTurbulence type="fractalNoise" baseFrequency="0\.85" numOctaves="2" stitchTiles="stitch"\/>/);
  // Trạng thái luôn có chữ cho trình đọc màn hình (một vùng trạng thái giữ nguyên chỗ); tranh tivi, đồng hồ và sọc màu chỉ để nhìn.
  assert.match(wall, /const status=state==='off'\?'Mất sóng\. Chưa tải được bản tin thời tiết\.':state==='bars'\?'Đang tải bản tin thời tiết\.':state==='warm'\?'Đang mở bản tin thời tiết\.':'';/);
  assert.equal((wall.match(/role="status"/g) || []).length, 1);
  assert.match(wall, /<span className="qv-sr-only" role="status">\{status\}<\/span>/);
  assert.match(wall, /<svg className="qv-tv-ant" viewBox="0 0 70 24" aria-hidden="true" focusable="false">/);
  assert.match(wall, /<svg className="qv-clock-face" viewBox="0 0 80 80" aria-hidden="true" focusable="false">/);
  // Bản tin mở Tiện ích (đổi thành phố), đồng hồ mở Tài khoản, tờ lịch mở Lịch.
  assert.match(page, /onWeather=\{\(\)=>finish\(props\.onUtilities\)\}/);
  assert.match(page, /onClock=\{\(\)=>\{finish\(\(\)=>\{props\.onClose\(\);void account\.navigate\(account\.isMember\?'account':'login'\);\}\);\}\}/);
  assert.match(page, /onCalendar=\{\(\)=>finish\(\(\)=>props\.onOpen\('calendar'\)\)\}/);
  assert.match(page, /calendarLabel=\{`\$\{weekday\}, \$\{dayOfMonth\} tháng \$\{monthNumber\}\. Mở Lịch`\}/);
  // Thanh thao tác cuối trang nằm ngoài vùng cuộn (không dùng sticky): Cò Vàng, Làm mới, Ghi nhanh, Sự Cố.
  assert.match(page, /<\/div>\n\s*<nav className="qv-dock" aria-label="Thao tác nhanh">/);
  for (const label of ['aria-label="Nhờ trợ lý Cò Vàng"', 'aria-label="Làm mới nội dung Xem nhanh"', 'aria-label="Ghi nhanh một điều cần nhớ"', "props.onOpen('incident')"]) assert.ok(page.slice(page.indexOf('<nav className="qv-dock"')).includes(label), label);
  // Thanh đầu chỉ còn nút quay lại, tên trang và thông báo; phần cũ đã gỡ.
  assert.match(css, /\.tv-header \{ position:relative;z-index:2;display:grid;grid-template-columns:44px minmax\(0,1fr\) 44px;/);
  assert.doesNotMatch(page, /qv-now|qv-chip|qv-capture|tv-help-link|qv-desk-note|qv-coach/);
  for (const name of ['.qv-now', '.qv-chip', '.qv-capture', '.tv-help-link', '.qv-desk-note', '.qv-attn-tally', '.qv-corner-grid']) assert.equal(css.includes(name), false, name);
  // Nút nhỏ trên màn hình tivi vẫn có vùng chạm khoảng 44px; thanh thao tác cao tối thiểu 52px.
  assert.match(css, /\.qv-tv-plate\.is-off>button \{ position:relative;min-height:28px;/);
  assert.match(css, /\.qv-tv-plate\.is-off>button::after \{ content:"";position:absolute;inset:-8px -6px; \}/);
  assert.match(css, /\.qv-dock>button \{[^}]*min-height:52px;/);
  // Màn hình hẹp: thu gọn bức tường, bỏ núm vặn tivi.
  assert.match(css, /@container \(max-width:360px\) \{[^\n]*\.qv-tv-knobs \{ display:none; \}/);
});
