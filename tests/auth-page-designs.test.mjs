// Kho mẫu cho hai trang Đăng nhập và Tài khoản ở Quản trị nội dung, mục Trang đăng nhập.
import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { mkdir, mkdtemp, rm } from 'node:fs/promises';
import test from 'node:test';
import { build } from 'esbuild';
import postcss from 'postcss';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';

const read = path => readFileSync(new URL('../' + path, import.meta.url), 'utf8');
const NAMES = { 387: 'Biểu tượng bóng', 393: 'Ánh bạc', 414: 'Dải màu', 419: 'Bức tường biểu tượng', 424: 'Vòng chọn', 425: 'Widget nghiêng', 429: 'Tia sáng', 434: 'Thẻ ánh cầu vồng', 435: 'Sân khấu 3D', 437: 'Ống màu 3D', 439: 'Khối lập phương', 443: 'Vòng thẻ 3D', 452: 'Bóng bay', 459: 'Lông xù', 463: 'Máy ảnh lấy liền', 467: 'Thuỷ tinh màu', 472: 'Thêu trên vải jean', 478: 'Chrome lỏng', 488: 'Chậu cây', 490: 'Kẹo dẻo' };
const noop = () => {}, today = { weekday: 'Thứ Ba', day: 22, index: 2 };
const signIn = { onBack: noop, onSubmit: noop, onGoogle: noop, onEmail: noop, onPhone: noop, onForgot: noop, onRegister: noop, onGuest: noop, today };
const account = { name: 'Trần Bảo Ngọc', contact: 'ngoc@example.com', provider: 'Google', joined: '03/02/2026', status: 'Đang lưu', admin: false, avatar: createElement('i', { 'data-photo': true }), onBack: noop, onProfile: noop, onSaved: noop, onData: noop, onExport: noop, onLogout: noop, today };

async function loadDesigns() {
  const runtime = new URL('../.sites-runtime/', import.meta.url);
  await mkdir(runtime, { recursive: true });
  const dir = await mkdtemp(new URL('auth-page-designs-', runtime));
  try {
    const outfile = dir + '/designs.mjs';
    await build({ entryPoints: [new URL('../components/auth-page-designs.tsx', import.meta.url).pathname], outfile, bundle: true, platform: 'node', format: 'esm', packages: 'external', jsx: 'automatic', logLevel: 'warning' });
    return (await import(outfile)).AUTH_PAGE_DESIGNS;
  } finally { await rm(dir, { recursive: true, force: true }); }
}
// Chữ đọc được trên trang; nút có tên riêng (aria-label) thì tính thêm tên đó, như trình đọc màn hình.
const text = html => html.replace(/<br\/>/g, ' ').replace(/<button[^>]*? aria-label="([^"]+)"[^>]*>/g, '|$1|').replace(/<[^>]+>/g, '|').replace(/\|+/g, '|');

test('kho mẫu trang đăng nhập giữ đủ hai mươi mẫu đã chọn, mỗi mẫu có trang Đăng nhập và trang Tài khoản với đủ thao tác', async () => {
  const designs = await loadDesigns();
  assert.deepEqual(designs.map(design => [design.id, design.name]), Object.entries(NAMES));
  for (const { id, note, SignIn, Account } of designs) {
    assert.ok(note.length > 30, id);
    const login = renderToStaticMarkup(createElement(SignIn, { data: signIn })), member = renderToStaticMarkup(createElement(Account, { data: account }));
    const loginText = text(login), memberText = text(member);
    assert.ok(login.startsWith(`<section class="ap ap${id} is-signin" aria-label="Trang Đăng nhập">`), id);
    assert.ok(member.startsWith(`<section class="ap ap${id} is-account" aria-label="Trang Tài khoản">`), id);
    // Trang Đăng nhập: email và mật khẩu, Google, số điện thoại, quên mật khẩu, đăng ký, xem thử.
    assert.match(loginText, /Chào mừng bạn trở lại/, id);
    assert.match(login, /<button type="button" class="ap-cta">Đăng nhập<\/button>/, id);
    for (const word of [/\|(?:Tiếp tục với )?Google\|/, /ố điện thoại\|/, /\|Quên mật khẩu\?\|/, /\|Đăng ký\|/, /\|Khám phá trước, đăng nhập sau\|/, /\|Dữ liệu xem thử chỉ lưu trên trình duyệt này\.\|/]) assert.match(loginText, word, `${id} ${word}`);
    // Trang Tài khoản lấy đúng dữ liệu truyền vào: tên, liên hệ, ảnh, cách đăng nhập, ngày tham gia; nhãn Admin chỉ hiện với quản trị.
    for (const word of ['|Trần Bảo Ngọc|', '|ngoc@example.com|', '|Hồ sơ cá nhân|', 'Nội dung đã lưu|', '|Dữ liệu của tôi|', 'dự phòng|', '|Đăng xuất|', '|Đang lưu|', 'Google', '03/02/2026']) assert.ok(memberText.includes(word), `${id} thiếu ${word}`);
    assert.ok(member.includes('data-photo'), id);
    assert.ok(!memberText.includes('Admin'), id);
    assert.ok(text(renderToStaticMarkup(createElement(Account, { data: { ...account, admin: true } }))).includes('|Admin|'), id);
    // Không có ô nhập thật, để trình duyệt không tự điền email hay mật khẩu của người quản trị vào trang mẫu.
    assert.doesNotMatch(login + member, /<(?:input|form|textarea)\b/, id);
    // Ảnh nào cũng có sẵn trong app; mã màu chuyển trong SVG không trùng khi vẽ hai lần.
    for (const [, src] of (login + member).matchAll(/<img[^>]*src="([^"]+)"/g)) assert.ok(src.startsWith('/') && existsSync(new URL('../public' + src, import.meta.url)), `${id} ${src}`);
    const twice = renderToStaticMarkup(createElement('div', null, createElement(SignIn, { data: signIn }), createElement(SignIn, { data: signIn })));
    const ids = [...twice.matchAll(/ id="([^"]+)"/g)].map(match => match[1]);
    assert.equal(new Set(ids).size, ids.length, id);
    for (const [, target] of twice.matchAll(/url\(#([^)]+)\)/g)) assert.ok(ids.includes(target), `${id} ${target}`);
  }
});

test('hình 3D dựng riêng cho kho mẫu: tệp nào cũng được dùng, đủ nhẹ, và chỉ kho mẫu dùng', () => {
  const folder = new URL('../public/auth-art/', import.meta.url), files = readdirSync(folder).sort(), designs = read('components/auth-page-designs.tsx');
  assert.deepEqual([...new Set([...designs.matchAll(/'\/auth-art\/([\w.-]+)'/g)].map(match => match[1]))].sort(), files);
  assert.equal(files.length, 56);
  assert.ok(files.reduce((total, name) => total + statSync(new URL(name, folder)).size, 0) < 1_300_000);
  for (const name of files) assert.ok(statSync(new URL(name, folder)).size < 110_000, name);
  for (const name of readdirSync(new URL('../components/', import.meta.url)).filter(name => name.endsWith('.tsx') && name !== 'auth-page-designs.tsx')) assert.doesNotMatch(read('components/' + name), /\/auth-art\//, name);
});

test('mẫu 443: thẻ rút gọn chữ vẫn có tên đầy đủ, thẻ khuất và bóng phản chiếu không đọc thành nút', async () => {
  const { SignIn, Account } = (await loadDesigns()).find(design => design.id === '443');
  const login = renderToStaticMarkup(createElement(SignIn, { data: signIn })), member = renderToStaticMarkup(createElement(Account, { data: account }));
  assert.equal(login.match(/<button type="button" class="ap-slide-card[^"]*"/g).length, 3);
  assert.equal(member.match(/<button type="button" class="ap-slide-card[^"]*"/g).length, 3);
  assert.match(member, /aria-label="Nội dung đã lưu"[^>]*>(?:(?!<\/button>).)*<strong>Đã lưu<\/strong>/);
  assert.match(member, /aria-label="Dữ liệu của tôi"[^>]*>(?:(?!<\/button>).)*<strong>Dữ liệu<\/strong>/);
  assert.equal(member.match(/<div class="ap-slide" [^>]*aria-hidden="true">/g).length, 2);
  const mirrors = [...(login + member).matchAll(/<div class="ap-slide-mirror" aria-hidden="true">(.*?)<\/div><\/div>/g)].map(match => match[1]);
  assert.equal(mirrors.length, 8);
  for (const mirror of mirrors) assert.doesNotMatch(mirror, /<button|<strong/);
});

test('mẫu có bốn mục xếp thành hàng: nhãn hai dòng khớp đúng mục, thông tin tài khoản lấy từ dữ liệu thật', async () => {
  const designs = await loadDesigns(), read4 = id => renderToStaticMarkup(createElement(designs.find(design => design.id === id).Account, { data: account }));
  // Bốn nút theo đúng thứ tự Hồ sơ, Nội dung đã lưu, Dữ liệu, Bản dự phòng ở mọi mẫu dùng chung danh sách này.
  for (const [id, menu] of [['463', 'ap-cam-menu'], ['472', 'ap-patch-menu'], ['478', 'ap-chrome-menu'], ['488', 'ap-plant-tags']]) {
    const block = read4(id).split(`<div class="${menu}">`)[1].split('</div>')[0];
    assert.deepEqual([...block.matchAll(/<b>(.*?)<br\/>(.*?)<\/b>/g)].map(match => match[1] + ' ' + match[2]), ['Hồ sơ cá nhân', 'Nội dung đã lưu', 'Dữ liệu của tôi', 'Bản dự phòng'], id);
  }
  for (const id of ['478', '488']) assert.match(read4(id), /<dl class="ap-facts"><div><dt>Đăng nhập bằng<\/dt><dd>Google<\/dd><\/div><div><dt>Thành viên từ<\/dt><dd>03\/02\/2026<\/dd><\/div><\/dl>\s*<button type="button" class="ap-logout">Đăng xuất<\/button>/, id);
  // Bản vẽ có dòng "Sao lưu gần nhất" để minh hoạ; app chưa có dữ liệu đó nên kho mẫu không hiện.
  for (const { id } of designs) assert.doesNotMatch(read4(id), /[Ss]ao lưu/, id);
});

test('kho mẫu trang đăng nhập chỉ nằm ở Quản trị nội dung, không tải cùng app và không mang dữ liệu thật', () => {
  const designs = read('components/auth-page-designs.tsx'), library = read('components/auth-page-library.tsx'), workspace = read('components/editorial-workspace.tsx');
  const css = read('app/auth-page-designs.css'), frame = read('app/auth-page-library.css');
  // Mục mới trong Quản trị nội dung, mở lần đầu mới dựng.
  assert.match(workspace, /<button type="button" aria-pressed=\{current === "pages"\} onClick=\{\(\) => choose\("pages"\)\}><LogIn size=\{17\}\/> Trang đăng nhập<\/button>/);
  assert.match(workspace, /\{pagesOpened && <div hidden=\{view !== "pages"\} inert=\{view !== "pages"\}>\s*<AuthPages navigation=\{tabs\("pages"\)\}\/>/);
  // App chưa dùng mẫu nào: kho mẫu cùng hai tệp kiểu chỉ tải khi mở mục này, tải hỏng thì có nút Thử lại.
  const users = readdirSync(new URL('../components/', import.meta.url)).filter(name => name.endsWith('.tsx') && /["'][./]+(?:app\/)?auth-page-/.test(read('components/' + name)));
  assert.deepEqual(users.sort(), ['account-backdrops.tsx', 'auth-backdrops.tsx', 'auth-page-library.tsx', 'editorial-workspace.tsx']);
  assert.match(workspace, /import\("\.\/auth-page-library"\)\.then\(/);
  assert.doesNotMatch(workspace, /from "\.\/auth-page/);
  assert.match(workspace, /"Chưa tải được kho mẫu\. Kiểm tra mạng rồi thử lại\."/);
  assert.match(library, /import "\.\.\/app\/auth-page-designs\.css";\nimport "\.\.\/app\/auth-page-library\.css";/);
  for (const path of ['app/layout.tsx', 'app/page.tsx', 'app/app-screens.tsx', 'app/quan-tri/noi-dung/page.tsx', 'web-pages/app-styles.ts', 'mobile/main.tsx']) assert.doesNotMatch(read(path), /auth-page/, path);
  assert.deepEqual([...new Set([...(designs + library).matchAll(/[\w.+-]+@[\w-]+\.[\w.]+/g)].map(match => match[0]))], ['ban@example.com']);
  // Mọi kiểu nằm trong lớp .ap nên không lan ra trang quản trị; mẫu nào cũng có kiểu riêng.
  postcss.parse(css).walkRules(rule => { for (const selector of rule.selectors) assert.match(selector, /^\.ap(?:[ .:]|$)/, selector); });
  postcss.parse(frame).walkRules(rule => { for (const selector of rule.selectors) assert.match(selector, /^\.apl[-. :]/, selector); });
  for (const id of Object.keys(NAMES)) assert.ok(css.includes(`\n.ap.ap${id} .ap-`), id);
  // Lớp nền vẽ bằng ::before, ::after không chặn nút, để mẫu dùng lại được ngay.
  assert.match(css, /\n\.ap::before, \.ap::after \{ pointer-events:none; \}/);
  // Trang mẫu chỉ để xem; nút phủ mở trang đúng cỡ và có tên đọc được. Thanh điều khiển đủ lớn để chạm.
  assert.match(library, /<div className="apl-canvas" inert aria-hidden="true">/);
  assert.match(library, /className="apl-open" aria-label=\{`Xem đúng cỡ \$\{PAGE_NAMES\[page\]\}, mẫu \$\{design\.id\}`\}/);
  assert.match(library, /<dialog ref=\{dialog\} className="apl-view" aria-labelledby="apl-view-title" onClose=\{onClose\}/);
  assert.match(frame, /\.apl-round \{[^}]*width:44px; height:44px;/);
  assert.match(frame, /\.apl-view-seg button \{ min-height:44px;/);
  assert.match(frame, /\.apl-canvas \{[^}]*width:414px; height:800px; transform:scale\(var\(--apl-scale,\.42\)\); transform-origin:0 0; \}/);
});
