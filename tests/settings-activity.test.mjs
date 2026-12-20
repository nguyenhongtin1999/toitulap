import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = path => readFileSync(new URL('../' + path, import.meta.url), 'utf8');
const menu = read('components/personal-menu.tsx'), page = read('app/page.tsx'), css = read('app/globals.css');

test('Bộ nhanh liệt kê mọi công cụ theo nhóm của Thư viện ứng dụng, có ô tìm, giữ giới hạn 4', () => {
  assert.doesNotMatch(menu, /item\.kind === "Công cụ"/);
  assert.match(menu, /export type QuickToolGroup = \{ title: string; apps: \{ id: string; title: string; note: string \}\[\] \};/);
  assert.match(menu, /const toolGroups = tools\.map\(group => \(\{ \.\.\.group, apps: group\.apps\.filter\(app => normalize\(`\$\{app\.title\} \$\{app\.note\}`\)\.includes\(normalize\(toolQuery\.trim\(\)\)\)\) \}\)\)\.filter\(group => group\.apps\.length\);/);
  assert.match(menu, /disabled=\{!active && quickFavorites\.length >= 4\}/);
  assert.match(menu, /aria-label="Tìm công cụ"/);
  assert.match(page, /const QUICK_TOOL_GROUPS: QuickToolGroup\[\] = APP_LIBRARY_GROUPS\.map\(group => \(\{ title: group\.title, apps: group\.ids\.filter\(id => id in appById\)/);
  assert.match(page, /tools=\{QUICK_TOOL_GROUPS\}/);
});

test('Giao diện có đủ Sáng, Tối và Tự động ngay trong trang', () => {
  assert.match(menu, /\{ id: "auto", label: "Tự động", Icon: SunMoon \}/);
  assert.doesNotMatch(menu, /Chế độ Tự động nằm trong Trung tâm điều khiển/);
  assert.match(css, /\.personal-appearance \{ display: grid; grid-template-columns: repeat\(3,minmax\(0,1fr\)\);/);
  assert.match(css, /\.personal-theme-preview\.preview-auto \{/);
});

test('tên trang trùng tên dòng mở ra nó; chữ thống nhất "đã xem", "xoá", "sức khoẻ"', () => {
  for (const [view, title] of [['offline', 'Nội dung ngoại tuyến'], ['data', 'Dữ liệu của bạn'], ['about', 'Về Tôi Tự Lập'], ['start', 'Hướng dẫn bắt đầu']]) {
    assert.match(menu, new RegExp(`${view}: "${title}"`));
    assert.match(menu, new RegExp(`title: "${title}"`));
  }
  assert.match(menu, /note: "Xem, đánh dấu đã xem và quản lý nhắc việc"/);
  assert.doesNotMatch(menu.replace('["XOÁ", "XÓA"]', '').replace('kiểu mới (XÓA)', ''), /[Xx]óa|XÓA/);
  assert.doesNotMatch(menu, /sức khỏe/);
  assert.match(menu, /guide\.category\.replace\("Sức khỏe", "Sức khoẻ"\)/);
  assert.match(menu, /title="Trung tâm trợ giúp" note="Câu hỏi thường gặp, góp ý và báo lỗi"/);
  assert.doesNotMatch(read('components/checklist-surveys.tsx'), /xóa/);
});

test('không còn tiêu đề mục viết hoa, không đánh số cho ba tình huống không theo thứ tự', () => {
  const caps = /<Section title="[A-ZÀ-ỸĐ][A-ZÀ-ỸĐ &]{3,}"|<h3>[A-ZÀ-ỸĐ][A-ZÀ-ỸĐ :&·]{4,}[^a-zà-ỹđ<]*<\/h3>|<span>[A-ZÀ-ỸĐ][A-ZÀ-ỸĐ ]{4,}<\/span>/;
  for (const path of ['components/personal-menu.tsx', 'components/life-backup.tsx', 'components/content-pack.tsx', 'components/data-restore.tsx', 'components/offline-kit-export.tsx', 'components/privacy-information.tsx'])
    assert.doesNotMatch(read(path), caps, path);
  assert.doesNotMatch(read('app/privacy-information.css'), /uppercase/);
  assert.match(read('components/privacy-information.tsx'), /<span>Thông tin dữ liệu · \{PRIVACY_PUBLICATION\.reviewedAt\}<\/span>/);
  assert.match(css, /\.personal-section > h3, \.personal-section-heading h3 \{ color: var\(--personal-muted\); font-size: 14px; letter-spacing: 0;/);
  assert.doesNotMatch(menu, /<span>0[1-3]<\/span>/);
  assert.match(menu, /<span className="personal-start-icon" aria-hidden="true"><ListChecks size=\{19\} \/><\/span>/);
  assert.doesNotMatch(menu, /personal-caption/);
});

test('mở trang con đưa con trỏ vào tiêu đề; quay lại về đúng dòng vừa mở và vị trí cuộn', () => {
  assert.match(menu, /data-row=\{title\}/);
  assert.match(menu, /const remember = \(title: string\) => \{ lastRow\.current = \{ title, top: root\.current\?\.closest<HTMLElement>\("\.mini-app-scroll"\)\?\.scrollTop \?\? 0 \}; \};/);
  assert.match(menu, /scroller\?\.scrollTo\(\{ top: back\?\.top \?\? 0 \}\);/);
  assert.match(menu, /querySelector<HTMLElement>\(`\[data-row="\$\{CSS\.escape\(back\.title\)\}"\]`\)\?\.focus\(\{ preventScroll: true \}\)/);
  assert.match(menu, /const heading = anchor\?\.querySelector<HTMLElement>\("h1, h2, h3"\) \?\? anchor \?\? root\.current\?\.querySelector<HTMLElement>\("h1, h2, h3"\);/);
  assert.match(menu, /onClick=\{\(\) => \{ remember\(item\.title\); open\(\); \}\}/);
});

test('vùng chạm đủ 44px: nút đầu trang, cả dòng công tắc, nút xoá, nhãn mục lục và email', () => {
  assert.match(css, /\.app-utility-menu \.mini-app-header \.round-icon-button \{ width: 44px; height: 44px; \}/);
  assert.match(menu, /function ToggleRow\(/);
  assert.match(menu, /<button type="button" role="switch" aria-checked=\{on\} aria-labelledby=\{`\$\{id\}-title`\} aria-describedby=\{`\$\{id\}-note`\} className="personal-toggle-row"/);
  assert.doesNotMatch(menu, /<div className="personal-toggle-row">/);
  assert.match(css, /\.personal-danger-button \{ display: flex; align-items: center; gap: 8px; min-height: 44px;/);
  const privacy = read('app/privacy-information.css');
  assert.match(privacy, /\.privacy-information nav a\{display:inline-flex;align-items:center;min-height:44px;/);
  assert.match(privacy, /\.privacy-operator dd a,\.privacy-information li a\{display:inline-flex;align-items:center;min-height:44px\}/);
});

test('góp ý gửi được qua email soạn sẵn tới địa chỉ hỗ trợ, có sao chép; phiên bản trùng package.json', () => {
  assert.match(menu, /const feedbackMail = \(\) => `mailto:\$\{PRIVACY_PUBLICATION\.supportEmail\}\?subject=\$\{encodeURIComponent\(`Tôi Tự Lập: \$\{feedbackType\}`\)\}&body=\$\{encodeURIComponent\(feedbackText\(\)\)\}`;/);
  assert.match(menu, /Gửi qua email/);
  assert.match(menu, /navigator\.clipboard\.writeText\(feedbackText\(\)\)/);
  assert.doesNotMatch(menu, /Chưa có kênh tiếp nhận trực tiếp/);
  const version = JSON.parse(read('package.json')).version;
  assert.match(read('lib/app-version.ts'), new RegExp(`export const APP_VERSION = '${version.replace(/\./g, '\\.')}';`));
});

test('xác nhận xoá nhận cả hai cách đặt dấu; câu hỏi về thông báo và giao diện theo bản hiện tại', () => {
  assert.match(menu, /const deleteConfirmed = \["XOÁ", "XÓA"\]\.includes\(deleteWord\.normalize\("NFC"\)\.trim\(\)\.toLocaleUpperCase\("vi"\)\);/);
  assert.match(menu, /disabled=\{!deleteConfirmed\}/);
  assert.match(menu, /lời nhắc vừa tới giờ hiện ở Dynamic Island đầu màn hình/);
  assert.match(menu, /Loại thông báo, giờ yên lặng và nội dung trên màn khoá chỉnh trong Cài đặt thông báo/);
  assert.match(menu, /Mở Giao diện trong Cài đặt và hoạt động để chọn Sáng, Tối hoặc Tự động theo điện thoại/);
});


test('Đợt 2 phần 1: trang Khoá ứng dụng bằng mã dùng đúng luồng mã PIN; huỷ thì quay về Cài đặt', () => {
  assert.match(menu, /"lock" \| "coach" \| "home"/);
  assert.match(menu, /lock: "Khoá ứng dụng bằng mã", coach: "Trợ lý Cò Vàng", home: "Màn hình chính"/);
  assert.match(menu, /onClick=\{onLock\}><LockKeyhole size=\{17\} aria-hidden="true" \/>\{lockEnabled \? "Khoá ngay" : "Đặt mã PIN"\}/);
  assert.match(menu, /onClick=\{\(\) => onManagePin\("change"\)\}>Đổi mã<\/button><button type="button" onClick=\{\(\) => onManagePin\("disable"\)\}>Tắt khoá/);
  assert.match(page, /onLock=\{\(\) => \{ pinFromSettings\.current = true; startScreenLock\(\); \}\}/);
  assert.match(page, /onCancel=\{\(\) => \{ screenLock\.cancelFlow\(\); if \(!pinFromSettings\.current\) setOverlay\("control"\); pinFromSettings\.current = false; \}\}/);
});

test('Đợt 2 phần 1: trang Trợ lý Cò Vàng dùng chung cài đặt với Trợ lý', () => {
  assert.match(menu, /COACH_VOICE_LANGS\.map\(item => <button key=\{item\.id\} type="button" role="radio" aria-checked=\{coachVoice\.lang === item\.id\}/);
  assert.match(menu, /title="Tự gửi khi ngừng nói"/);
  assert.match(menu, /title="Đọc to câu trả lời"/);
  assert.match(menu, /COACH_NOTICE_OPTIONS\.map\(option => <ToggleRow/);
  assert.match(page, /coachVoice=\{coachVoice\} onCoachVoice=\{changeCoachVoice\} coachNotices=\{coachNoticePrefs\} onCoachNotices=\{changeCoachNotices\}/);
});

test('Đợt 2 phần 1: Màn hình chính mở được widget, ứng dụng và hình nền', () => {
  assert.match(menu, /title: "Màn hình chính", note: "Widget, ứng dụng và hình nền", onClick: \(\) => onView\("home"\)/);
  assert.match(menu, /onClick=\{\(\) => onHomeApps\("wallpaper"\)\}/);
  assert.match(page, /onHomeApps=\{\(tab\) => requestHealthExit\(\(\) => \{ setMenuOpen\(false\); setActiveApp\(null\); setHomePage\(0\); setHomeAppsTab\(tab\); setHomeAppsOpen\(true\); \}\)\}/);
  assert.match(read('components/home-app-grid.tsx'), /const \[tab,setTab\]=useState<'apps'\|'wallpaper'>\(initialTab\?\?'apps'\);/);
});

test('Đợt 2 phần 1: tìm trong cài đặt ra cả mục bên trong trang con và mở tới đúng chỗ', () => {
  const block = menu.slice(menu.indexOf('const SETTINGS_SPOTS'), menu.indexOf('];', menu.indexOf('const SETTINGS_SPOTS')));
  const spots = [...block.matchAll(/\{ title: "([^"]+)", where: "([^"]+)", view: "([a-z]+)"(?:, anchor: "([^"]+)")?, words: "([^"]+)" \}/g)].map(m => ({ title: m[1], where: m[2], view: m[3], anchor: m[4], words: m[5] }));
  assert.ok(spots.length >= 15);
  const fold = value => value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[đĐ]/g, 'd').toLocaleLowerCase('vi');
  for (const query of ['micro', 'mã khoá', 'PIN', 'chặn', 'xoá tài khoản', 'sao lưu', 'Cò Vàng', 'giọng nói', 'hình nền'])
    assert.ok(spots.some(spot => fold(`${spot.title} ${spot.where} ${spot.words}`).includes(fold(query))), query);
  for (const spot of spots.filter(spot => spot.anchor)) assert.match(menu, new RegExp(`id="${spot.anchor}"`), spot.anchor);
  assert.match(menu, /const openSpot = \(spot: SettingsSpot\) => \{ remember\(spot\.title\); pendingAnchor\.current = spot\.anchor \?\? null; onView\(spot\.view\); \};/);
  assert.match(menu, /<Section title="Trong các trang cài đặt">/);
});


test('mẫu 2.1.A: bảy nhóm theo việc cần chỉnh, lối tắt mở app thành hàng nút ở cuối, vẫn tìm được', () => {
  const block = menu.slice(menu.indexOf('const menuGroups'), menu.indexOf('const shortcuts'));
  const titles = [...block.matchAll(/\{ title: "([^"]+)", items: \[/g)].map(m => m[1]);
  assert.deepEqual(titles, ['Thông báo', 'Hiển thị', 'Trợ lý Cò Vàng', 'Bảo mật', 'Dữ liệu', 'Hoạt động của bạn', 'Quản trị', 'Trợ giúp']);
  assert.doesNotMatch(menu, /Cá nhân hóa cách hỗ trợ|Cách bạn dùng Tôi Tự Lập|Trợ giúp và thông tin/);
  for (const name of ['Việc và mục tiêu', 'Nhịp hôm nay', 'Ghi nhanh', 'Thư viện công cụ']) {
    assert.doesNotMatch(block, new RegExp(`title: "${name}"`), name);
    assert.match(menu.slice(menu.indexOf('const shortcuts')), new RegExp(`title: "${name}"`), name);
  }
  assert.match(menu, /<div className="settings-shortcut-chips">\{shortcuts\.map\(item => <button key=\{item\.title\} type="button" data-row=\{item\.title\}/);
  assert.match(menu, /const visibleShortcuts = query \? shortcuts\.filter/);
  assert.match(css, /\.settings-shortcut-chips > button \{ display: inline-flex; min-height: 44px;/);
  assert.match(css, /@media \(hover: hover\) \{\n  \.settings-directory \.personal-row:hover/);
});
