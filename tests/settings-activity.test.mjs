import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = path => readFileSync(new URL('../' + path, import.meta.url), 'utf8');
const menu = read('components/personal-menu.tsx'), page = read('app/page.tsx'), css = read('app/globals.css');

test('Bộ nhanh liệt kê mọi công cụ theo nhóm của Thư viện ứng dụng, có ô tìm, giữ giới hạn 4', () => {
  const quick = read('components/quick-set.tsx');
  assert.doesNotMatch(menu, /item\.kind === "Công cụ"/);
  assert.match(quick, /export const QUICK_SET_LIMIT = 4;/);
  assert.match(quick, /export type QuickTool = \{ id: string; title: string; short: string; note: string; words: string \};/);
  assert.match(quick, /aria-label="Tìm công cụ"/);
  assert.match(menu, /<QuickSet tools=\{tools\} picked=\{quickFavorites\} onToggle=\{onToggleQuickFavorite\} onReplace=\{onReplaceQuickFavorite\} renderAppIcon=\{renderAppIcon\} \/>/);
  // Lối vào Thư viện ứng dụng và chỗ lưu vẫn ở cuối trang Bộ nhanh.
  assert.match(menu, /<MenuRow Icon=\{LayoutGrid\} title="Thư viện ứng dụng" note="Xem và mở mọi công cụ của app" tint="blue" onClick=\{onAppLibrary\} \/>/);
  assert.match(menu, /<Note>Bộ nhanh được lưu trong \{storagePlace\}\.<\/Note>/);
  assert.match(page, /const QUICK_TOOL_GROUPS: QuickToolGroup\[\] = APP_LIBRARY_GROUPS\.map\(group => \(\{ title: group\.title, apps: group\.ids\.filter\(id => id in appById\)/);
  assert.match(page, /tools=\{QUICK_TOOL_GROUPS\}/);
  // Đổi công cụ khi đã đủ bốn: giữ nguyên vị trí, không vượt giới hạn, không trùng.
  assert.match(page, /if \(!quickFavorites\.includes\(from\) \|\| quickFavorites\.includes\(to\)\) return;\n    setQuickFavorites\(current => current\.map\(item => item === from \? to : item\)\);/);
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
  assert.match(menu, /const remember = \(title: string\) => \{ rowMemory\.current\[view\] = \{ title, top: root\.current\?\.closest<HTMLElement>\("\.mini-app-scroll"\)\?\.scrollTop \?\? 0 \}; \};/);
  assert.match(menu, /const back = rowMemory\.current\[view\] \?\? null;\n    delete rowMemory\.current\[view\];/);
  assert.match(menu, /scroller\?\.scrollTo\(\{ top: back\?\.top \?\? 0 \}\);/);
  assert.match(menu, /const target = root\.current\?\.querySelector<HTMLElement>\(`\[data-row="\$\{CSS\.escape\(back\.title\)\}"\]`\);/);
  assert.match(menu, /if \(holder && !holder\.open\) \{ holder\.open = true; scroller\?\.scrollTo\(\{ top: back\.top \}\); \}\n        target\?\.focus\(\{ preventScroll: true \}\); return;/);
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
  const spots = [...block.matchAll(/\{ title: "([^"]+)", where: "([^"]+)", view: "([a-z-]+)"(?:, anchor: "([^"]+)")?, words: "([^"]+)" \}/g)].map(m => ({ title: m[1], where: m[2], view: m[3], anchor: m[4], words: m[5] }));
  assert.ok(spots.length >= 15);
  const fold = value => value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[đĐ]/g, 'd').toLocaleLowerCase('vi');
  for (const query of ['micro', 'mã khoá', 'PIN', 'chặn', 'xoá tài khoản', 'sao lưu', 'Cò Vàng', 'giọng nói', 'hình nền'])
    assert.ok(spots.some(spot => fold(`${spot.title} ${spot.where} ${spot.words}`).includes(fold(query))), query);
  const pages = menu + read('components/restore-hub.tsx');
  for (const spot of spots.filter(spot => spot.anchor)) assert.match(pages, new RegExp(`id="${spot.anchor}"`), spot.anchor);
  assert.match(menu, /const openSpot = \(spot: SettingsSpot\) => go\(spot\.view, spot\.title, spot\.anchor\);/);
  assert.match(menu, /const go = \(to: PersonalView, title: string, anchor\?: string\) => \{ remember\(title\); pendingAnchor\.current = anchor \?\? null; onView\(to\); \};/);
  assert.match(menu, /<Section title="Trong các trang cài đặt">/);
});


test('mẫu 2.1.A: bảy nhóm theo việc cần chỉnh; phần Lối tắt ở cuối trang đã bỏ', () => {
  const block = menu.slice(menu.indexOf('const menuGroups'), menu.indexOf('const toolGroups'));
  const titles = [...block.matchAll(/\{ title: "([^"]+)", tint: (?:"[a-z]+"(?: as Tint)?), items: \[/g)].map(m => m[1]);
  assert.deepEqual(titles, ['Thông báo', 'Hiển thị', 'Trợ lý Cò Vàng', 'Bảo mật', 'Dữ liệu', 'Hoạt động của bạn', 'Quản trị', 'Trợ giúp']);
  assert.doesNotMatch(menu, /Cá nhân hóa cách hỗ trợ|Cách bạn dùng Tôi Tự Lập|Trợ giúp và thông tin/);
  // Bốn nút mở app ở cuối trang và nhóm cùng tên khi tìm đều đã bỏ; Ghi nhanh vẫn mở từ Xem nhanh và Trung tâm điều khiển, Thư viện mở từ trang Bộ nhanh.
  for (const name of ['Việc và mục tiêu', 'Nhịp hôm nay', 'Ghi nhanh', 'Thư viện công cụ']) assert.doesNotMatch(menu, new RegExp(`title: "${name}"`), name);
  assert.doesNotMatch(menu, /Lối tắt|settings-shortcut|visibleShortcuts|const shortcuts|onCapture/);
  assert.doesNotMatch(css, /settings-shortcut/);
  assert.match(page, /onCapture=\{\(\)=>openIdea\("Xem nhanh"\)\}/);
  assert.match(menu, /title="Thư viện ứng dụng" note="[^"]+" tint="blue" onClick=\{onAppLibrary\}/);
  assert.match(css, /@media \(hover: hover\) \{\n  \.settings-directory \.personal-row:hover/);
});


test('mẫu 2.9.B: ô biểu tượng nền nhạt theo màu nhóm, nhãn trạng thái, một kiểu đầu trang cho trang con', () => {
  const block = menu.slice(menu.indexOf('const menuGroups'), menu.indexOf('const toolGroups'));
  const tints = [...block.matchAll(/\{ title: "([^"]+)", tint: "([a-z]+)"/g)].map(m => `${m[1]}:${m[2]}`);
  assert.deepEqual(tints, ['Thông báo:coral', 'Hiển thị:blue', 'Trợ lý Cò Vàng:yellow', 'Bảo mật:mint', 'Dữ liệu:violet', 'Hoạt động của bạn:orange', 'Quản trị:ink', 'Trợ giúp:ink']);
  assert.match(menu, /<span className=\{`personal-row-icon personal-\$\{tone\}`\} data-tint=\{tint\}>/);
  assert.match(menu, /tint=\{group\.tint\} onClick=\{\(\) => \{ remember\(item\.title\); open\(\); \}\}/);
  // Nhãn trạng thái bên phải: số loại thông báo đang bật, ngôn ngữ Cò Vàng, Trợ năng, Đã lưu.
  assert.match(menu, /badge: noticeBadge, onClick: onNotificationSettings/);
  assert.match(menu, /const noticeKinds = NOTICE_TYPES\.filter\(type => !\(isPlayEdition\(\) && "play" in type && type\.play === false\)\);/);
  assert.match(menu, /badge: coachLanguage,/);
  assert.match(menu, /badge: TEXT_SIZES\.find\(item => item\.id === currentSize\)\?\.badge \|\| \(reduceMotion \? "Đang bật" : undefined\),/);
  assert.match(page, /noticeCategories=\{noticePrefs\.categories\}/);
  // Mỗi màu có bản sáng và bản tối; ô trong menu 32px.
  for (const tint of ['coral', 'blue', 'yellow', 'mint', 'violet', 'orange', 'ink', 'danger']) {
    assert.match(css, new RegExp(`\\.personal-menu \\[data-tint="${tint}"\\] \\{ --tint-bg: #[0-9a-f]{6}; --tint-fg: #[0-9a-f]{6}; \\}`), tint);
    assert.match(css, new RegExp(`html\\[data-theme="dark"\\] \\.iphone-shell\\) \\.personal-menu \\[data-tint="${tint}"\\] \\{ --tint-bg: rgba`), tint);
  }
  assert.match(css, /\.personal-menu \.settings-directory \.personal-row-icon\[data-tint\] \{ width: 32px; height: 32px; border-radius: 10px; \}/);
  // Trang con dùng chung PageHead, không còn kiểu đầu trang cũ.
  assert.match(menu, /function PageHead\(/);
  assert.doesNotMatch(menu, /personal-page-intro|personal-intro-icon|personal-offline-hero/);
  for (const title of ['Giao diện của bạn', 'Bộ nhanh của bạn', 'Khoá ứng dụng bằng mã', 'Trợ lý Cò Vàng', 'Màn hình chính', 'Dễ đọc, dễ dùng.', 'Bắt đầu từ việc nhỏ.', 'Mất mạng, vẫn có hướng dẫn.', 'Quyền riêng tư của bạn', 'Người đã chặn', 'Quyền truy cập', 'Dữ liệu, bạn giữ quyền.', 'Bắt đầu lại', 'Trước khi xoá tài khoản', 'Cần một chút trợ giúp?', 'Giấy phép phần mềm'])
    assert.match(menu, new RegExp(`<PageHead Icon=\\{[A-Za-z0-9]+\\} tint="[a-z]+"(?: eyebrow=\\{\x60[^\x60]+\x60\\})? title="${title.replace(/[.?]/g, '\\$&')}"`), title);
});

test('mẫu 2.9: Trợ giúp chia câu hỏi theo chủ đề, có nút mở đúng trang; quay lại về trang trước', () => {
  const groups = [...menu.matchAll(/\{ title: "([^"]+)", items: \[\n    \{ q: /g)].map(m => m[1]);
  assert.deepEqual(groups, ['Bắt đầu', 'Thông báo', 'Hiển thị và quyền', 'Bảo mật và dữ liệu', 'Trợ lý Cò Vàng']);
  for (const label of ['Mở Hướng dẫn bắt đầu', 'Mở Đã lưu', 'Mở Cài đặt thông báo', 'Mở Giao diện', 'Mở Khoá ứng dụng bằng mã', 'Mở Khôi phục và nhập', 'Mở Trợ lý Cò Vàng'])
    assert.match(menu, new RegExp(`go: \\{ label: "${label}"`), label);
  assert.match(menu, /const openFaq = \(item: Faq\) => \{ if \(!item\.go\) return; if \(item\.go\.to === "notice-settings"\) \{ remember\(item\.q\); \(onNotificationSettings \?\? onNotifications\)\(\); \} else go\(item\.go\.to, item\.q, item\.go\.anchor\); \};/);
  assert.match(menu, /<button type="button" className="personal-faq-link" data-row=\{item\.q\} onClick=\{\(\) => openFaq\(item\)\}>/);
  // Nút quay lại: trang trước trong lượt mở, nếu không có thì trang cha, cuối cùng là menu.
  assert.match(page, /const personalBack:PersonalView=personalTrail\.at\(-1\)\?\?PERSONAL_PARENTS\[personalView\]\?\?'menu';/);
  assert.match(page, /setPersonalTrail\(trail=>next==='menu'\?\[\]:\[\.\.\.trail,personalView\]\.slice\(-12\)\);/);
  assert.match(page, /\{setPersonalTrail\(trail=>trail\.slice\(0,-1\)\);setPersonalView\(personalBack\);\}/);
  assert.match(page, /closeLabel=\{utilityFromProfile\?"Về trang cá nhân":personalView === "menu" \? "Quay lại màn hình trước" : `Về \$\{PERSONAL_TITLES\[personalBack\]\}`\}/);
  assert.match(page, /setPersonalView\('data-account'\)/);
  assert.match(menu, /export const PERSONAL_PARENTS: Partial<Record<PersonalView, PersonalView>> = \{ "data-clear": "data", "data-account": "data", blocked: "privacy", permissions: "privacy", licenses: "about" \};/);
});

test('mẫu 2.6.A: trang Dữ liệu một trang theo thứ tự, khôi phục ở một chỗ có xem trước, phần Xoá ở cuối', () => {
  const data = menu.slice(menu.indexOf('{view === "data" && <>'), menu.indexOf('{view === "data-clear" && <>'));
  const order = ['personal-overview', 'id="settings-export"', '<LifeBooksBackup part="backup" />', 'Đồng hồ khi làm một việc giữ riêng', '<RestoreHub />', '<div id="settings-pack"><ContentPackPanel /></div>', 'personal-danger-zone'];
  let at = -1;
  for (const mark of order) { const next = data.indexOf(mark); assert.ok(next > at, mark); at = next; }
  assert.match(data, /go\("data-clear", "Xoá dữ liệu ứng dụng"\)/);
  assert.match(data, /go\("data-account", "Xoá tài khoản đăng nhập"\)/);
  assert.match(menu, /function storageGroups\(/);
  assert.match(menu, /if \(Object\.values\(books\)\.some\(rows => rows\.length\)\) add\("Sổ ghi chép", size\(books\)\);/);
  // Xoá dữ liệu và xoá tài khoản là hai trang xác nhận riêng.
  const clear = menu.slice(menu.indexOf('{view === "data-clear" && <>'), menu.indexOf('{view === "data-account" && <>'));
  assert.match(clear, /const deleteConfirmed|deleteConfirmed/);
  assert.match(clear, /id="settings-clear"/);
  assert.match(menu, /\{view === "data-account" && <>[\s\S]*?<AccountDeletion\/>/);
  // RestoreHub: một nút chọn tệp, tự nhận ra bản sao các sổ hay tệp xuất dữ liệu.
  const hub = read('components/restore-hub.tsx');
  assert.match(hub, /const onlyBooks = !!raw && typeof raw === 'object' && \(raw as \{ kind\?: unknown \}\)\.kind === 'life-books';/);
  assert.match(hub, /if \(!onlyBooks\) \{ try \{ backup = parseBackup\(text, admin\); \}/);
  assert.match(hub, /<LifeBooksBackup key=\{`books-\$\{picked\.id\}`\} part="restore" preset=\{picked\.books\} \/>/);
  assert.match(hub, /<DataRestore key=\{`data-\$\{picked\.id\}`\} preset=\{picked\.backup\} \/>/);
  const life = read('components/life-backup.tsx'), restore = read('components/data-restore.tsx');
  assert.match(life, /const \[synced, setSynced\] = useState\(!member\);/);
  assert.match(life, /const ready = synced && chosen\.length > 0/);
  assert.match(life, /if \(part === 'backup'\) return article;/);
  assert.match(restore, /useState<ReturnType<typeof parseBackup>\|null>\(preset\?\?null\)/);
});

test('mẫu 2.7.B: Quyền riêng tư có bốn ô thao tác, tóm tắt, từng nhóm dữ liệu mở ra xem và liên hệ', () => {
  const privacy = menu.slice(menu.indexOf('{view === "privacy" && <>'), menu.indexOf('{view === "blocked" && <>'));
  for (const tile of ['Người đã chặn', 'Quyền micro', 'Xuất dữ liệu', 'Xoá dữ liệu']) assert.match(privacy, new RegExp(`<strong>${tile}</strong>`), tile);
  assert.ok(privacy.indexOf('personal-tiles') < privacy.indexOf('personal-summary'));
  assert.ok(privacy.indexOf('personal-summary') < privacy.indexOf('Từng nhóm dữ liệu'));
  assert.match(privacy, /PRIVACY_DATA\.map\(row =>/);
  assert.match(privacy, /PRIVACY_LIMITS\.map\(text =>/);
  assert.match(privacy, /PRIVACY_SOURCES\.map/);
  assert.match(privacy, /href=\{`mailto:\$\{PRIVACY_PUBLICATION\.supportEmail\}`\}/);
  assert.doesNotMatch(menu, /<PrivacyInformation/);
  // Người đã chặn và quyền truy cập là trang con; vẫn đọc được Điều khoản từ đây.
  assert.match(menu, /\{view === "blocked" && <>[\s\S]*?<BlockedList owner=/);
  assert.match(menu, /\{view === "permissions" && <>[\s\S]*?id="settings-mic"/);
  assert.match(menu, /view === "privacy" \|\| view === "coach" \|\| view === "permissions"/);
  for (const url of ['https://firebase.google.com/support/privacy', 'https://open-meteo.com/en/terms', 'https://policies.google.com/privacy', 'https://www.spotify.com/legal/privacy-policy/']) assert.ok(menu.includes(url), url);
  assert.match(css, /\.personal-tiles \{ display: grid; grid-template-columns: repeat\(2, minmax\(0, 1fr\)\); gap: 10px; \}/);
  assert.match(css, /\.personal-acc-body li a \{ display: flex; align-items: center; min-height: 44px;/);
});

test('mẫu 2.8.A: Về Tôi Tự Lập có logo thật, phiên bản, Có gì mới, nguyên tắc, pháp lý, giấy phép và liên hệ', () => {
  const about = menu.slice(menu.indexOf('{view === "about" && <>'), menu.indexOf('{view === "licenses" && <>'));
  assert.match(about, /src="\/toi-tu-lap-logo-v9-light\.webp"/);
  assert.match(about, /src="\/toi-tu-lap-logo-v7-dark\.webp"/);
  assert.match(about, /<li>Phiên bản \{APP_VERSION\}<\/li><li>Cập nhật \{RELEASE_NOTES\[0\]\?\.date\}<\/li>/);
  assert.match(about, /id="settings-news"/);
  assert.match(about, /Vừa sức, không thúc ép/);
  for (const row of ['Điều khoản sử dụng', 'Quyền riêng tư', 'Giấy phép phần mềm', 'Email hỗ trợ', 'Trung tâm trợ giúp']) assert.match(about, new RegExp(`title="${row}"`), row);
  assert.doesNotMatch(menu, /personal-brand-mark">t\./);
  const notes = read('content/release-notes.ts'), version = read('lib/app-version.ts');
  assert.match(notes, new RegExp(`version: '${version.match(/APP_VERSION = '([^']+)'/)[1].replace(/\./g, '\\.')}'`));
  // Mỗi giấy phép mở toàn văn trong public/licenses: năm giấy phép MIT, rồi tới phần tách nền, ảnh và người mẫu của Mặc gì.
  const files = [...menu.matchAll(/file: "\/licenses\/([a-z-]+\.txt)"/g)].map(m => m[1]);
  assert.deepEqual(files, ['three.txt', 'cannon-es.txt', 'colorfigures.txt', 'motionary.txt', 'screenbench.txt', 'cutout-model.txt', 'libwebp.txt', 'clothing-photos.txt', 'clothing-figures.txt']);
  for (const file of files.slice(0, 5)) assert.match(read(`public/licenses/${file}`), /Permission is hereby granted, free of charge/);
  assert.match(read('public/licenses/cutout-model.txt'), /Copyright 2020 Xuebin Qin[\s\S]+Changes made for Tôi Tự Lập[\s\S]+Apache License\s+Version 2\.0/);
  assert.match(read('public/licenses/libwebp.txt'), /Copyright \(c\) 2010, Google Inc\.[\s\S]+Redistributions in binary form must reproduce/);
  assert.match(read('public/licenses/clothing-photos.txt'), /CC0 1\.0[\s\S]+Creative Commons Legal Code/);
  assert.match(read('public/licenses/clothing-figures.txt'), /MakeHuman[\s\S]+CC0 1\.0[\s\S]+Public License Fallback/);
  assert.match(read('public/licenses/motionary.txt'), /Copyright \(c\) 2026 Feiyu \(Alan\) Chang/);
});

test('Đợt 3, 3.1: cỡ chữ cho toàn app, ba mức, lưu theo tài khoản, áp dụng ngay khi mở app', () => {
  const size = read('lib/text-size.ts'), data = read('lib/account-data.mjs'), layout = read('app/layout.tsx'), boot = read('web-pages/index.html');
  assert.match(size, /\{ id: 'default', label: 'Vừa', badge: '' \},\n  \{ id: 'large', label: 'Lớn', badge: 'Chữ lớn' \},\n  \{ id: 'xlarge', label: 'Rất lớn', badge: 'Chữ rất lớn' \},/);
  assert.match(size, /return legacyLarge === 'true' \? 'large' : 'default';/);
  assert.equal(data.match(/'ttl-os-menu-large-text','ttl-os-text-size'/g).length, 2);
  for (const file of [layout, boot]) assert.match(file, /document\.documentElement\.dataset\.reduceMotion=localStorage\.getItem\("ttl-device-reduce-motion"\)\|\|localStorage\.getItem\("ttl-os-reduce-motion"\)\|\|"false";document\.documentElement\.dataset\.textSize=localStorage\.getItem\("ttl-device-text-size"\)\|\|"default"/);
  assert.match(page, /const apply = \(\) => applyDisplayPrefs\(textSize\(appStorage\.getItem\(TEXT_SIZE_KEY\), appStorage\.getItem\("ttl-os-menu-large-text"\)\), appStorage\.getItem\("ttl-os-reduce-motion"\) === "true"\);/);
  assert.match(page, /return subscribeAppStorage\(key => \{ if \(key === TEXT_SIZE_KEY/);
  // Trợ năng: nhóm chọn ba mức, phím mũi tên đổi mức; không còn chữ lớn riêng cho phần cài đặt.
  assert.match(menu, /<div className="personal-text-size" role="radiogroup" aria-label="Cỡ chữ cho toàn app" onKeyDown=\{moveTextSize\}>/);
  assert.doesNotMatch(menu, /largeMenuText|Chữ lớn trong phần cài đặt|data-text-size=/);
  assert.doesNotMatch(css, /\.personal-menu\[data-text-size="large"\]/);
  // Phóng phần nội dung của trang; thanh đáy Bento giữ cỡ cũ; Giảm chuyển động đi qua cùng một chỗ.
  assert.match(css, /html\[data-text-size="large"\] \{ --ttl-text-zoom: 1\.12; --ttl-text-unzoom: \.8929; \}/);
  assert.match(css, /html\[data-text-size="xlarge"\] \{ --ttl-text-zoom: 1\.25; --ttl-text-unzoom: \.8; \}/);
  assert.match(css, /:is\(\.mini-app-scroll > :not\(\.mini-app-spacer\), \.life-editor > :not\(\.life-editor-scroll-body\), \.life-editor-scroll-body > \*/);
  assert.match(css, /\.mini-app-scroll \.bd-wrap \{ zoom: var\(--ttl-text-unzoom\); \}/);
  assert.match(menu, /applyDisplayPrefs\(currentSize, next\)/);
  assert.match(menu, /\{ title: "Cỡ chữ", where: "Trợ năng", view: "accessibility", anchor: "settings-text-size"/);
  assert.match(menu, /id="settings-text-size"/);
});

test('Đợt 3, 3.3: báo nhẹ một lần sau khi cập nhật, dẫn tới Có gì mới; người mới không bị báo', () => {
  assert.match(page, /const RELEASE_SEEN_KEY = "ttl-release-seen-v1";/);
  assert.match(page, /if \(seen === null && onboardedHere\.current\) \{ try \{ localStorage\.setItem\(RELEASE_SEEN_KEY, latest\.version\); \}/);
  assert.match(page, /if \(!hydrated \|\| !latest \|\| isLocked \|\| screenLock\.flow \|\| onboardingOpen \|\| account\.accountScreen\) return;/);
  assert.match(page, /releaseToast && releaseToast === toast \? \{ label: "Xem có gì mới" \}/);
  assert.match(page, /if \(releaseToast && releaseToast === toast\) \{ setReleaseToast\(""\); setToast\(""\); openUtilityMenu\("about"\); return; \}/);
  assert.match(read('content/release-notes.ts'), /Cỡ chữ cho toàn app trong Trợ năng/);
});

test('Đợt 3, 3.2: Thiết bị đã đăng nhập: xem các máy, đăng xuất từng máy có hỏi lại, máy bị đăng xuất tự về chế độ khách', () => {
  const devices = read('components/account-devices.tsx'), provider = read('components/account-provider.tsx'), panel = read('components/account-panel.tsx'), client = read('lib/account-sessions-client.ts');
  // Lối vào: một hàng trong nhóm Bảo mật, ô tìm cài đặt và câu hỏi thường gặp.
  assert.match(menu, /\{ Icon: MonitorSmartphone, title: "Thiết bị đã đăng nhập", note: account\.isMember \? "Xem và đăng xuất từ xa các máy khác" : "Đăng nhập để xem các máy dùng tài khoản", onClick: \(\) => onView\("devices"\) \}/);
  assert.match(menu, /\{ title: "Đăng xuất máy khác", where: "Thiết bị đã đăng nhập", view: "devices"/);
  assert.match(menu, /q: "Làm sao đăng xuất tài khoản trên máy khác\?", a: "Mở Thiết bị đã đăng nhập/);
  assert.match(menu, /\{view === "devices" && <>\n      <PageHead Icon=\{MonitorSmartphone\} tint="mint" title="Thiết bị đã đăng nhập"/);
  // Máy đang dùng không có nút tự đăng xuất; máy khác phải xác nhận; nút cho tất cả chỉ khi có từ hai máy khác.
  assert.match(devices, /if \(!account\.isMember\) return <section className="personal-signins-guest">/);
  assert.match(devices, /\{item\.current \? <em>Máy này<\/em> : confirm !== item\.id && <button type="button" className="personal-signin-out"/);
  assert.match(devices, /\{confirm === item\.id && <div className="personal-confirm">/);
  assert.match(devices, /\{others\.length > 1 && \(confirm === 'others'/);
  assert.match(devices, /useEffect\(\(\) => \{ if \(confirm\) cancelRef\.current\?\.focus\(\); \}, \[confirm\]\);/);
  // Máy bị đăng xuất từ xa: lời đáp 401 báo cho tài khoản, thay đổi chưa gửi được cất lại trên máy, rồi về chế độ khách.
  assert.match(client, /if \(isRevokedReply\(response\.status, body\)\) announceRevoked\(\);/);
  assert.match(provider, /window\.addEventListener\(SESSION_REVOKED_EVENT,handle\)/);
  assert.match(provider, /persistPending\(\);pending\.current=\{\};\n    try\{await authAction\(logoutIdentity\);\}/);
  assert.match(provider, /if\(member\.current\)enterGuest\(\);/);
  assert.match(panel, /\{a\.connectionError!==SESSION_REVOKED_MESSAGE&&<button/);
  // Quyền riêng tư và Có gì mới nói rõ phần dữ liệu mới.
  assert.match(read('content/privacy-catalog.ts'), /loại máy, trình duyệt và thời điểm của từng lần đăng nhập/);
  assert.match(read('content/release-notes.ts'), /Thiết bị đã đăng nhập: xem các máy đang dùng tài khoản/);
  assert.match(css, /\.personal-signin-out \{ flex: none; min-height: 44px;/);
});

test('thẻ tài khoản dùng mẫu 351 (thẻ trắng, ba ô có biểu tượng trên viền, ảnh có viền trắng với bóng rất nhẹ), thẻ xem thử dùng mẫu 194 (mẫu 132 có trình chiếu cách đăng nhập và các điều có khi đăng nhập); các mẫu 1, 2, 3, 4, 5, 10, 41, 43, 47, 103, 113, 132, 141, 142, 183, 194, 351 nằm trong Quản trị nội dung › Thẻ tài khoản', () => {
  const provider = read('components/account-provider.tsx'), designs = read('components/account-card-designs.tsx'), library = read('components/account-card-library.tsx');
  const workspace = read('components/editorial-workspace.tsx'), accounts = read('app/accounts.css'), editorial = read('app/quan-tri/noi-dung/editorial.css');
  // App dùng mẫu 351 cho thẻ tài khoản và mẫu 194 cho thẻ xem thử, cùng một kho mẫu.
  assert.match(designs, /export const LIVE_ACCOUNT_CARD = \{ member: '351', guest: '194' \} as const;/);
  // Mẫu 351: đủ ba thông tin Đăng nhập, Lưu gần nhất, Trạng thái theo đúng thứ tự; nhãn Đã xác minh, nhãn Admin và nút Quản lý tài khoản.
  assert.match(designs, /\{ id: '351', name: 'Biểu tượng trên viền', note: '[^']+', Member: Member351, Guest: Guest194 \}/);
  const card351 = designs.slice(designs.indexOf('function Member351('), designs.indexOf('/** Các mẫu đã thiết kế'));
  assert.deepEqual([...card351.matchAll(/<\/span>([^<]+)<\/dt><dd>(.+?)<\/dd>/g)].map(m => [m[1], m[2]]),
    [['Đăng nhập', '{data.provider}'], ['Lưu gần nhất', '{data.savedAt}'], ['Trạng thái', '<span role="status">{data.syncTitle}</span>']]);
  assert.match(card351, /<BadgeCheck size=\{16\} aria-hidden="true"\/>Đã xác minh<\/span>/);
  assert.match(card351, /\{data\.admin && <span className="acd351-role">Admin<\/span>\}/);
  assert.match(card351, /<SyncDetail data=\{data\}\/>\s*<button type="button" className="acd351-manage" onClick=\{data\.onManage\}>Quản lý tài khoản<\/button>/);
  // Ảnh đại diện nằm trên vành trắng 4 điểm có bóng xám rất nhẹ: không vòng vàng, không quầng sáng, ở cả hai giao diện. Mẫu 183 trong kho vẫn giữ quầng sáng của nó.
  const dark = "\n:is(.iphone-shell[data-theme=dark],html[data-theme=dark] .iphone-shell,.acl-stage[data-theme=dark]) ";
  assert.match(accounts, /\n\.acd351-photo \{ position:relative; flex:none; padding:4px; border-radius:50%; background:#fff; box-shadow:0 0 0 \.75px #1e293b17,0 1px 3px #1e293b12,0 5px 16px #1e293b1a; \}/);
  assert.match(accounts, /\n\.acd351-av \{ width:62px; height:62px; font-size:20px; \}\n\.acd351-av:has\(img,svg\) \{ background:#eef1f6; \}/);
  assert.ok(accounts.includes(dark + '.acd351-photo { box-shadow:0 5px 18px #00000047; }'));
  assert.ok(!accounts.includes(dark + '.acd351-av'));
  assert.match(accounts, /\n\.acd183 \.acd3-av \{ border-color:#fff; box-shadow:0 0 0 5px #ffffff73,0 0 22px 5px #ffcf2b99; \}/);
  // Biểu tượng tròn nằm ngay trên viền ô (nửa trên, nửa dưới viền); màu tím, lam, xanh lá; biểu tượng đồng bộ đổi màu theo trạng thái ở cả hai giao diện.
  assert.match(accounts, /\n\.acd351-ic \{ position:absolute; top:-16px; left:50%; display:grid; place-items:center; width:32px; height:32px; margin-left:-16px; border-radius:50%; box-shadow:0 0 0 4px var\(--a351-surface\); \}/);
  assert.deepEqual(['key', 'clock', 'sync'].map(k => accounts.match(new RegExp(`\\n\\.acd351-ic-${k} \\{ background:(#[0-9a-f]{6}); color:(#[0-9a-f]{6}); \\}`)).slice(1)), [['#ece5ff', '#6535d6'], ['#e0ebff', '#1f5fd0'], ['#dcf5e6', '#14713a']]);
  assert.match(accounts, /\n\.acd351:not\(\.sync-saved\) \.acd351-ic-sync \{ background:var\(--sync-bg\); color:var\(--sync-color\); \}/);
  assert.ok(accounts.includes(dark + '.acd351.sync-saved .acd351-ic-sync { background:#1d4a34; color:#a6edc3; }'));
  assert.ok(!accounts.includes(dark + '.acd351-ic-sync {'));
  // Nhãn có hàng riêng phía trên tên nên tên dài không bị che; nút cao từ 44 điểm; chữ lớn hoặc màn hình rất hẹp thì ba ô xếp thành ba dòng.
  assert.match(accounts, /\n\.acd351-tag \{ position:absolute; top:14px; right:14px;[^}]*height:28px;/);
  // Ảnh và khối tên, email căn giữa cùng một trục ngang, có hay không có nhãn Admin; tên bắt đầu dưới nhãn Đã xác minh.
  assert.match(accounts, /\n\.acd351-top \{ display:flex; align-items:center; gap:16px; padding-top:14px; \}\n\.acd351-top\.is-admin \{ padding-bottom:8px; \}/);
  assert.match(card351, /<div className=\{cx\('acd351-top', data\.admin && 'is-admin'\)\}>/);
  assert.match(accounts, /\n\.acd351-id \{ flex:1; min-width:0; \}/);
  const so = (sel, prop) => Number(accounts.match(new RegExp(`\\n${sel} \\{[^}]*?[ ;]${prop}:(\\d+(?:\\.\\d+)?)`))[1]);
  const anh = so('\\.acd351-av', 'width') + 2 * so('\\.acd351-photo', 'padding');
  const chu = so('\\.acd351-id>strong', 'font-size') * so('\\.acd351-id>strong', 'line-height') + so('\\.acd351-id>span', 'margin-top') + so('\\.acd351-id>span', 'font-size') * so('\\.acd351-id>span', 'line-height');
  const tenTop = so('\\.acd351', 'padding') + so('\\.acd351-top', 'padding-top') + (anh - chu) / 2;
  assert.ok(tenTop >= so('\\.acd351-tag', 'top') + so('\\.acd351-tag', 'height') + 2, `tên cách nhãn Đã xác minh ${tenTop}`);
  assert.match(accounts, /\n\.acd351-manage \{[^}]*min-height:48px;[^}]*background:linear-gradient\(180deg,#ffe25a 0%,#ffd51e 60%,#ffcb14 100%\); color:#2a2104; box-shadow:inset 0 1px 0 #ffffffa6,0 4px 12px #eba50033;/);
  assert.match(accounts, /html:is\(\[data-text-size="large"\],\[data-text-size="xlarge"\]\) \.acd351-tiles \{ grid-template-columns:1fr; margin-top:14px; \}/);
  assert.match(accounts, /@media\(max-width:359px\) \{\n  \.acd351-tiles \{ grid-template-columns:1fr; margin-top:14px; \}/);
  // Mẫu 194: thẻ xem thử mẫu 132 (lớp acd132, cùng phần chữ và hai nút) có trình chiếu hai trang dưới chữ Tôi Tự Lập, mỗi trang 4 giây; không có chấm trang.
  assert.match(designs, /export const GUEST_SLIDE_MS = 4000;/);
  assert.doesNotMatch(designs + accounts, /acd194-next|acd194-dot/);
  assert.match(designs, /<GuestCard id="194" className=\{cx\('acd2 acd132', className\)\}>[\s\S]*?<div className="acd194-col"><b aria-hidden="true">Tôi Tự Lập<\/b><GuestSlides\/><\/div>[\s\S]*?<Guest2Main data=\{data\}\/>/);
  // Trang đầu là cách đăng nhập: Google, Apple, email, điện thoại (biểu tượng Apple nằm giữa Google và email); trang sau có nhãn Bảo mật dữ liệu.
  assert.match(designs, /const \[slide, setSlide\] = useState\(0\);/);
  // Biểu tượng Apple tô đặc màu đen, đứng giữa chữ G của Google và biểu tượng email.
  // Apple: máy Apple dùng ký tự U+F8FF của phông hệ thống (không vẽ logo); máy khác không có ký tự này nên dùng quả táo tô đặc.
  assert.match(designs, /<GoogleG\/><\/span><span className="acd194-way acd194-apple">\{appleMark \? <span className="acd194-apple-mark">\{APPLE_MARK\}<\/span> : <Apple size=\{15\} fill="currentColor" strokeWidth=\{1\.6\}\/>\}<\/span>\s*<span className="acd194-way"><Mail size=\{14\}/);
  assert.match(designs, /export const APPLE_MARK = '\\uF8FF';/);
  assert.match(designs, /const \[appleMark\] = useState\(\(\) => hasAppleMark\(\)\);/);
  const appleUa = new RegExp(designs.match(/return \/([^/]+)\/\.test\(ua\);/)[1]);
  for (const ua of ['Mozilla/5.0 (iPhone; CPU iPhone OS 26_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.1 Mobile/15E148 Safari/604.1',
    'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.1 Safari/605.1.15']) assert.ok(appleUa.test(ua), ua);
  for (const ua of ['Mozilla/5.0 (Linux; Android 15; Pixel 9) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Mobile Safari/537.36',
    'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Safari/537.36', 'Node.js/24', '']) assert.ok(!appleUa.test(ua), ua);
  assert.match(accounts, /\.acd194-apple>svg \{ color:#000;/);
  assert.match(accounts, /\.acd194-apple-mark \{ display:block; font:400 18px\/1 system-ui,-apple-system,BlinkMacSystemFont,"Helvetica Neue",Helvetica,sans-serif; color:#000;/);
  assert.ok(designs.indexOf('Google, Apple, email hoặc điện thoại') < designs.indexOf('Bảo mật dữ liệu'));
  assert.deepEqual([...designs.matchAll(/<span className="acd194-chip"><\w+ size=\{12\} aria-hidden="true"\/>([^<]+)<\/span>/g)].map(m => m[1]), ['Bảo mật dữ liệu', 'Dùng nhiều máy', 'Đồng bộ tự động', 'Lưu ảnh']);
  // Tự chuyển chỉ khi tab đang hiện; dừng khi rê chuột lên trình chiếu; giảm chuyển động thì vẫn đổi trang nhưng không có hiệu ứng.
  assert.match(designs, /if \(held\) return;/);
  assert.match(designs, /if \(document\.visibilityState !== 'hidden'\)/);
  assert.match(designs, /aria-roledescription="trình chiếu" aria-label="Đăng nhập và lợi ích" aria-live="off"/);
  assert.match(accounts, /@media\(prefers-reduced-motion:reduce\) \{ \.acd194-slide\.is-on\.is-moving,\.acd194-slide\.is-out \{ animation:none; \}/);
  assert.match(accounts, /html\[data-reduce-motion="true"\] :is\(\.acd194-slide\.is-on\.is-moving,\.acd194-slide\.is-out\) \{ animation:none; \}/);
  assert.match(designs, /\{ id: '194', name: 'Dải chanh trình chiếu', note: '[^']+', Member: Member183, Guest: Guest194 \}/);
  // Ô tìm trong cài đặt: nền trắng như các nhóm, viền xanh xám nhạt, chữ gợi ý 15px; khi gõ viền chỉ đậm hơn cùng tông xám, không tím, không quầng; nút xoá đủ 44px; có bản tối.
  const globals = read('app/globals.css');
  assert.match(globals, /\.settings-directory \.settings-search \{ --ss-bg: rgba\(255,255,255,\.9\); --ss-line: #dde3ee; --ss-icon: #5f6b85; --ss-hint: #6b7385; --ss-focus: #b9c3d5;\n/);
  assert.match(globals, /\.settings-directory \.settings-search input::placeholder \{ color: var\(--ss-hint\); font-size: 15px; opacity: 1; \}/);
  assert.match(globals, /\.settings-directory \.settings-search:focus-within \{ outline: none; border-color: var\(--ss-focus\); \}/);
  const searchCss = globals.slice(globals.indexOf('/* Ô tìm trong cài đặt:'), globals.indexOf('.settings-search-count'));
  assert.ok(searchCss.length > 500);
  assert.doesNotMatch(searchCss, /--ss-ring|#7c6cf0|#a99bff|0 0 0 3px/);
  assert.match(searchCss, /--ss-focus: rgba\(255,255,255,\.26\); box-shadow: none; \}/);
  assert.match(globals, /html\[data-theme="dark"\] \.iphone-shell\) \.settings-directory \.settings-search \{ --ss-bg: rgba\(29,36,48,\.95\);/);
  // Chữ gợi ý ở chế độ tối phải thắng quy tắc placeholder chung (#707a90 quá mờ trên nền tối của ô).
  assert.match(globals, /html\[data-theme="dark"\] \.iphone-shell\) \.settings-directory \.settings-search input::placeholder \{ color: var\(--ss-hint\); \}/);
  assert.match(globals, /\.settings-search > button \{ display: grid; place-items: center; min-width: 44px; min-height: 44px;/);
  // Mẫu 183: dùng chung nền vàng chanh của mẫu 142 (lớp acd142) và phần ruột mẫu 3 có thêm ba biểu tượng trước tên ô.
  assert.match(designs, /return <MemberCard id="183" data=\{data\} className=\{cx\('acd3 acd142', className\)\}><Member3Body data=\{data\} icons\/><\/MemberCard>;/);
  assert.match(designs, /\{ id: '183', name: 'Hào quang', note: '[^']+', Member: Member183, Guest: Guest132 \}/);
  assert.match(designs, /<dt>\{icons && <KeyRound className="acd3-ic acd3-ic-key" \{\.\.\.ic\}\/>\}Đăng nhập<\/dt>/);
  assert.match(designs, /<dt>\{icons && <Clock3 className="acd3-ic acd3-ic-clock" \{\.\.\.ic\}\/>\}Lưu gần nhất<\/dt>/);
  // Biểu tượng của ô Trạng thái là biểu tượng đồng bộ thật (mây có dấu tích, đang đồng bộ, mây gạch) nên không báo sai khi chưa đồng bộ.
  assert.match(designs, /<dt>\{icons && <data\.SyncIcon className="acd3-ic acd3-ic-sync" \{\.\.\.ic\}\/>\}Trạng thái<\/dt>/);
  // Nhãn Đã xác minh nền trắng, dấu xanh lá; ảnh viền trắng có quầng sáng vàng; biểu tượng tím, lam, xanh lá; chữ lớn thì ba ô tự xuống dòng.
  assert.match(accounts, /\.acd183 \.acd3-tag \{ background:#fff; color:#2a1f03; box-shadow:0 0 12px #ffd51e80; \}/);
  assert.match(accounts, /\.acd183 \.acd3-tag>svg \{ color:#15803d; \}/);
  assert.match(accounts, /\.acd183 \.acd3-av \{ border-color:#fff; box-shadow:0 0 0 5px #ffffff73,0 0 22px 5px #ffcf2b99; \}/);
  assert.deepEqual(['key', 'clock', 'sync'].map(k => accounts.match(new RegExp(`\\n\\.acd183 \\.acd3-ic-${k} \\{ color:(#[0-9a-f]{6}); \\}`))[1]), ['#7c3aed', '#2563eb', '#15803d']);
  assert.match(accounts, /\.acd183:not\(\.sync-saved\) \.acd3-ic-sync \{ color:var\(--sync-color\); \}/);
  assert.match(accounts, /html:is\(\[data-text-size="large"\],\[data-text-size="xlarge"\]\) \.acd183 \.acd3-fields \{ display:flex; flex-wrap:wrap; gap:8px 14px; \}/);
  assert.match(accounts, /\.acl-stage\[data-theme=dark\]\) \.acd183 \.acd3-tag>svg \{ color:#166534; \}/);
  assert.match(accounts, /\.acl-stage\[data-theme=dark\]\) \.acd183:is\(\.sync-error,\.sync-conflict\) \.acd3-ic-sync \{ color:#7f1d1d; \}/);
  // Mẫu 142: thẻ tài khoản mẫu 141 với đúng nền vàng chanh của dải thẻ xem thử mẫu 132 (cùng màu, cùng hướng), ở cả giao diện sáng và tối.
  assert.match(designs, /return <MemberCard id="142" data=\{data\} className=\{cx\('acd3', className\)\}><Member3Body data=\{data\}\/><\/MemberCard>;/);
  assert.match(designs, /\{ id: '142', name: 'Thẻ ví vàng chanh', note: '[^']+', Member: Member142, Guest: Guest132 \}/);
  const bandLight = accounts.match(/\.acd132 \.acd2-band \{[^}]*?(linear-gradient\(112deg,#fffacc[^)]*\)); \}/)[1];
  const bandDark = accounts.match(/\.acd132 \.acd2-band \{ color:#1d1f04;\s*background:[^}]*?(linear-gradient\(135deg,#eedd70[^)]*\)); \}/)[1];
  assert.equal(accounts.match(/\.acd142 \.acd3-pass \{ box-shadow:[^;]+;\s*background:[^}]*?(linear-gradient\(112deg,[^)]*\)); \}/)[1], bandLight);
  assert.equal(accounts.match(/\.acd142 \.acd3-pass \{ color:#1f1803;[^}]*?(linear-gradient\(135deg,[^)]*\)); \}/)[1], bandDark);
  // Mẫu 132 và 141 dùng lại đúng phần ruột của mẫu 3 (thẻ ví) và mẫu 2 (dải có Cò Vàng); chỉ khác màu.
  for (const id of ['132', '141']) {
    assert.match(designs, new RegExp(`return <MemberCard id="${id}" data=\\{data\\} className=\\{cx\\('acd3', className\\)\\}><Member3Body data=\\{data\\}/></MemberCard>;`));
    assert.match(designs, new RegExp(`return <GuestCard id="${id}" className=\\{cx\\('acd2', className\\)\\}><Guest2Body data=\\{data\\}/></GuestCard>;`));
  }
  assert.match(designs, /return <MemberCard id="3" data=\{data\} className=\{className\}><Member3Body data=\{data\}\/><\/MemberCard>;/);
  assert.match(designs, /return <GuestCard id="2" className=\{className\}><Guest2Body data=\{data\}\/><\/GuestCard>;/);
  // Mẫu 141: vàng vừa (nhẹ hơn bản gốc, đậm hơn các mẫu vàng nhạt); ở giao diện tối thành vàng ánh kim dịu, chữ màu nâu đậm.
  assert.match(accounts, /\.acd141 \.acd3-pass \{ box-shadow:inset 0 1px 0 #ffffff99,0 6px 16px #e0a4002e;\s*background:radial-gradient\(circle at 90% -10%,#ffffff80 0 22%,#fff0 22\.5%\),radial-gradient\(circle at 106% 34%,#ffffff42 0 30%,#fff0 30\.5%\),linear-gradient\(135deg,#fff0ad 0%,#ffe68c 50%,#ffdb68 100%\); \}/);
  assert.match(accounts, /\.acl-stage\[data-theme=dark\]\) \.acd141 \.acd3-pass \{ color:#1f1803;[^}]*linear-gradient\(135deg,#f3da74 0%,#e8c85b 50%,#dbb547 100%\); \}/);
  assert.match(accounts, /\.acl-stage\[data-theme=dark\]\) :is\(\.acd141,\.acd142\) \.acd3-fields dt \{ color:#3d3008; \}/);
  // Mẫu 132: dải vàng chanh nhạt có vệt sáng chéo và Cò Vàng; giao diện tối dùng vàng chanh ánh kim.
  assert.match(accounts, /\.acd132 \.acd2-band \{ color:#1f2205; background:linear-gradient\(112deg,#fff0 36%,#ffffff80 36\.5%,#ffffff80 43%,#fff0 43\.5%\),linear-gradient\(112deg,#fffacc 0%,#fdf3a6 55%,#f8ec86 100%\); \}/);
  assert.match(accounts, /\.acd132\.acd2 \{ border-color:#ebe9c6; box-shadow:0 10px 26px #a0960014; \}/);
  assert.match(accounts, /\.acl-stage\[data-theme=dark\]\) \.acd132 \.acd2-band \{ color:#1d1f04;\s*background:[^}]*linear-gradient\(135deg,#eedd70 0%,#e3cf5a 55%,#d6bf48 100%\); \}/);
  assert.match(accounts, /\.acd132 \.acd3-fields dt \{ color:#17784f; \}/);
  // Mẫu 103 gom tên app, ảnh, ba thông tin và nút quản lý vào một tấm kính của mẫu 43; nền loang chỉ còn là khung.
  assert.match(designs, /<MemberCard id="103" data=\{data\} className=\{cx\('acd43', className\)\}>\s*<div className="acd43-glass"><Head43 data=\{data\}\/><Who43 data=\{data\}\/><SyncDetail data=\{data\}\/><Manage43 data=\{data\}\/><\/div>/);
  assert.match(accounts, /\.acd43\.acd103 \{ --a103-press:#21302a0d; --a103-tag-bg:#f3f0fd; padding:10px; \}/);
  assert.match(accounts, /\.acd103 \.acd43-manage \{ width:calc\(100% \+ 28px\); margin:10px -14px 0; padding:0 12px 0 14px; border-top:1px solid var\(--a43-hair\); border-radius:0 0 15px 15px; \}/);
  assert.match(accounts, /\.acl-stage\[data-theme=dark\]\) \.acd103 \{ --a103-press:#ffffff12; --a103-tag-bg:#ffffff12; \}/);
  // Mẫu 113 là mẫu 43 thêm viền chuyển màu cho tấm kính: dùng chung phần ruột và lớp acd43.
  assert.match(designs, /return <MemberCard id="113" data=\{data\} className=\{cx\('acd43', className\)\}><Member43Body data=\{data\}\/><\/MemberCard>;/);
  assert.match(accounts, /\.acd113 \{ --a113-ring:conic-gradient\(from 210deg,#b9a7ff,#8fdcb9,#ffd66b,#ffb38a,#b9a7ff\); \}/);
  assert.match(accounts, /\.acd113 \.acd43-glass \{ position:relative; border-color:transparent; \}/);
  assert.match(accounts, /\.acl-stage\[data-theme=dark\]\) \.acd113 \{ --a113-ring:conic-gradient\(from 210deg,#9c86ff,#5cc79a,#e8b93c,#e08a5c,#9c86ff\); \}/);
  assert.match(provider, /return <LiveMemberCard className="account-summary" data=\{\{name:displayName,contact,provider,savedAt,savedClock,status:a\.status,syncTitle:sync\.title,syncDetail:sync\.detail,SyncIcon:sync\.Icon,/);
  assert.match(provider, /return <LiveGuestCard className="account-summary" data=\{\{onLogin:\(\)=>void a\.navigate\('login'\),onRegister:\(\)=>void a\.navigate\('register'\)\}\}\/>;/);
  assert.deepEqual([...designs.matchAll(/\{ id: '(\d+)', name: '([^']+)'/g)].map(m => m[1] + ' ' + m[2]),
    ['1 Nắng góc', '2 Dải nắng', '3 Thẻ ví', '4 Gọn như Cài đặt', '5 Ba ô thông tin', '10 Hồ sơ ở giữa', '41 Thẻ ví loang tinh chỉnh', '43 Kính nổi', '47 Viền loang', '103 Kính trọn thẻ', '113 Kính viền loang', '132 Vàng chanh', '141 Vàng vừa', '142 Thẻ ví vàng chanh', '183 Hào quang', '194 Dải chanh trình chiếu', '351 Biểu tượng trên viền']);
  // Thẻ xem thử mẫu 43 (vẫn giữ trong kho): nhãn Chưa đăng nhập trên nền loang, Cò Vàng và lời mời đăng nhập trong tấm kính; nút Đăng nhập vàng chữ màu mực.
  assert.match(designs, /<div className="acd43-head"><span className="acd43-brand">Tôi Tự Lập<\/span><span className="acd43-tag">Chưa đăng nhập<\/span><\/div>\s*<div className="acd43-glass">/);
  assert.match(designs, /<img className="acd43-mascot" src="\/co-vang-head-v1\.webp" alt="" width=\{54\} height=\{54\}/);
  // Thẻ xem thử mẫu 41 (thẻ màu loang) vẫn giữ trong kho để dùng lại.
  assert.match(designs, /<div className="acd41-pass">\s*<div className="acd41-head"><span className="acd41-brand">Tôi Tự Lập<\/span><span className="acd41-tag">Chưa đăng nhập<\/span><\/div>/);
  assert.match(designs, /<img className="acd41-mascot" src="\/co-vang-head-v1\.webp" alt="" width=\{56\} height=\{56\}/);
  // Thẻ xem thử mẫu 3 (thẻ vàng nhạt) vẫn giữ trong kho để dùng lại.
  assert.match(designs, /<div className="acd3-pass acd3-blank">\s*<div className="acd3-head"><span className="acd3-brand">Tôi Tự Lập<\/span><span className="acd3-tag">Chưa đăng nhập<\/span><\/div>/);
  assert.match(designs, /<img className="acd3-mascot" src="\/co-vang-head-v1\.webp" alt="" width=\{54\} height=\{54\}/);
  assert.match(designs, /<button type="button" className="acd-btn acd-sun" onClick=\{data\.onLogin\}>/);
  assert.match(accounts, /\.acd-sun \{ background:linear-gradient\(180deg,#ffe04f 0%,#ffd51e 55%,#ffc912 100%\); color:#2a2104;/);
  const cardCss = accounts.split('\n').filter(line => /\.acd|account-summary/.test(line)).join('\n');
  assert.doesNotMatch(cardCss, /#3154ee|#2144dc|#4264f5/i);
  // Thẻ xem thử mẫu 2 (dải vàng có Cò Vàng) vẫn giữ trong kho để dùng lại.
  assert.match(designs, /<div className="acd2-band" aria-hidden="true"><b>Tôi Tự Lập<\/b>/);
  assert.match(designs, /<img className="acd2-mascot" src="\/island-co-vang\.webp"/);
  // Thẻ tài khoản mẫu 43 (và mẫu 47, 41, 3 trong kho): nhãn Admin cho quản trị, cách đăng nhập, lần lưu, trạng thái đồng bộ đọc cho trình đọc màn hình.
  assert.match(designs, /\{data\.admin && <span className="acd43-tag">Admin<\/span>\}<span className="acd43-tag"><BadgeCheck size=\{15\} aria-hidden="true"\/>Đã xác minh<\/span>/);
  // Mẫu 43: tấm kính mờ trên nền màu loang ở cả giao diện sáng và tối.
  assert.match(accounts, /\.acd43-glass \{ padding:15px 14px 13px; border:1px solid var\(--a43-glass-line\); border-radius:16px; background:var\(--a43-glass\); box-shadow:var\(--a43-glass-shadow\); -webkit-backdrop-filter:blur\(10px\); backdrop-filter:blur\(10px\); \}/);
  assert.match(accounts, /--a43-mesh:radial-gradient\(65% 85% at 0% 0%,#e9e2ff 0%,#e9e2ff00 72%\)/);
  assert.match(accounts, /\.acl-stage\[data-theme=dark\]\) \.acd43 \{ --a43-ink:#f4f6ff;/);
  assert.match(designs, /\{data\.admin && <span className="acd47-tag">Admin<\/span>\}<span className="acd47-tag"><BadgeCheck size=\{15\} aria-hidden="true"\/>Đã xác minh<\/span>/);
  // Mẫu 47: thẻ trong có viền chuyển màu 2px; ảnh đại diện nằm trong vòng màu cùng tông, ở cả giao diện sáng và tối.
  assert.match(designs, /<span className="acd47-ring"><Avatar data=\{data\} className="acd47-av"\/><\/span>/);
  assert.match(accounts, /--a47-ring:conic-gradient\(from 210deg,#b9a7ff,#8fdcb9,#ffd66b,#ffb38a,#b9a7ff\);/);
  assert.match(accounts, /\.acd47-pass \{ position:relative; padding:15px 16px 13px; border:2px solid transparent; border-radius:15px; background:linear-gradient\(var\(--a47-fill\),var\(--a47-fill\)\) padding-box,var\(--a47-ring\) border-box; \}/);
  assert.match(accounts, /\.acl-stage\[data-theme=dark\]\) \.acd47 \{ --a47-ink:#f4f6ff;/);
  assert.match(designs, /\{data\.admin && <span className="acd41-tag">Admin<\/span>\}<span className="acd41-tag"><BadgeCheck size=\{15\} aria-hidden="true"\/>Đã xác minh<\/span>/);
  assert.match(designs, /\{data\.admin && <span className="acd3-tag">Admin<\/span>\}<span className="acd3-tag"><BadgeCheck size=\{15\} aria-hidden="true"\/>Đã xác minh<\/span>/);
  // Nền màu loang của mẫu 41 ở cả giao diện sáng và tối; chữ phụ trên nền loang đậm hơn chữ xám thường.
  assert.match(accounts, /--a41-mesh:radial-gradient\(65% 85% at 0% 0%,#e9e2ff 0%,#e9e2ff00 72%\),radial-gradient\(60% 85% at 100% 0%,#d6f3e6 0%,#d6f3e600 72%\),radial-gradient\(75% 90% at 55% 125%,#fff0bd 0%,#fff0bd00 72%\),#f8f8fb;/);
  assert.match(accounts, /\.acl-stage\[data-theme=dark\]\) \.acd41 \{ --a41-ink:#f4f6ff;/);
  assert.match(accounts, /--a41-sub:#4a5263;/);
  assert.match(designs, /<dt>Trạng thái<\/dt><dd><span role="status">\{data\.syncTitle\}<\/span><\/dd>/);
  assert.match(designs, /return data\.status === 'saved' \? null : <p className="acd-detail">/);
  // Trang Quản trị nội dung có mục Thẻ tài khoản; khung xem trước tự mang màu sáng hoặc tối; dữ liệu mẫu không có email thật.
  assert.match(workspace, /<button type="button" aria-pressed=\{current === "cards"\} onClick=\{\(\) => choose\("cards"\)\}><IdCard size=\{17\}\/> Thẻ tài khoản<\/button>/);
  assert.match(workspace, /<AccountCardLibrary navigation=\{tabs\("cards"\)\}\/>/);
  assert.match(library, /<div className="acl-stage" data-theme=\{theme\} inert><design\.Member data=\{member\}\/><\/div>/);
  assert.deepEqual([...library.matchAll(/[\w.+-]+@[\w-]+\.[\w.]+/g)].map(m => m[0]), ['ban@example.com']);
  assert.match(accounts, /:is\(\.iphone-shell\[data-theme=dark\],html\[data-theme=dark\] \.iphone-shell,\.acl-stage\[data-theme=dark\]\) \.acd \{/);
  // Nút đủ lớn để bấm.
  assert.match(accounts, /\.acd-btn \{ display:inline-flex; align-items:center; justify-content:center; gap:8px; min-height:50px;/);
  assert.match(accounts, /\.acd3-manage \{ display:flex; align-items:center; justify-content:space-between; gap:10px; width:100%; min-height:50px;/);
  assert.match(accounts, /\.acd41-manage \{ display:flex; align-items:center; justify-content:space-between; gap:10px; width:100%; min-height:50px;/);
  assert.match(accounts, /\.acd41 \.acd-btn \{ min-height:48px;/);
  assert.match(accounts, /\.acd47-manage \{ display:flex; align-items:center; justify-content:space-between; gap:10px; width:100%; min-height:50px;/);
  assert.match(accounts, /\.acd43-manage \{ display:flex; align-items:center; justify-content:space-between; gap:10px; width:100%; min-height:50px;/);
  assert.match(accounts, /\.acd43 \.acd-btn \{ min-height:48px;/);
  assert.match(editorial, /\.ce-desk-nav button \{\n  display:inline-flex; align-items:center; justify-content:center; gap:7px; min-height:44px;/);
  assert.match(editorial, /\.acl-seg button \{ display:inline-flex; align-items:center; justify-content:center; gap:6px; min-height:44px;/);
});
