// Trang Đăng nhập và trang Tài khoản theo mẫu 377 Vàng thương hiệu: dựng thật từng bước rồi kiểm tra chữ, nút, màu và kiểu.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { mkdir, mkdtemp, rm } from 'node:fs/promises';
import test from 'node:test';
import { build } from 'esbuild';
import postcss from 'postcss';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';

const read = path => readFileSync(new URL('../' + path, import.meta.url), 'utf8');
const css = read('app/account-pages.css'), sheet = postcss.parse(css);
const STUBS = {
  './account-provider': 'export const useAccount=()=>globalThis.__account;export const AccountSyncNotice=()=>null;',
  './membership-plans': 'export const MembershipPlans=()=>null;',
  './use-system-back': 'export const useSystemBack=()=>{};',
  '../lib/app-storage': "export const appStorage={getItem:()=>JSON.stringify(globalThis.__profile||{})};export const readGuestRecords=()=>({});",
  '../lib/native-session': 'export const nativePlatform=()=>globalThis.__native||false;export const nativeGoogleAvailable=()=>false;',
  '../lib/firebase-client': ['loginGoogle', 'loginEmail', 'registerEmail', 'sendVerification', 'refreshVerifiedUser', 'resetEmailPassword', 'requestPhoneCode', 'confirmPhoneCode', 'clearPhoneChallenge', 'authErrorMessage', 'normalizePhone'].map(name => `export const ${name}=()=>{};`).join(''),
};
async function loadPanel() {
  const runtime = new URL('../.sites-runtime/', import.meta.url);
  await mkdir(runtime, { recursive: true });
  const dir = await mkdtemp(new URL('account-pages-', runtime));
  try {
    const outfile = dir + '/panel.mjs';
    await build({ entryPoints: [new URL('../components/account-panel.tsx', import.meta.url).pathname], outfile, bundle: true, platform: 'node', format: 'esm', packages: 'external', jsx: 'automatic', logLevel: 'warning',
      plugins: [{ name: 'stubs', setup(api) {
        api.onResolve({ filter: /^\.\.?\// }, args => args.path in STUBS ? { path: args.path, namespace: 'stub' } : undefined);
        api.onLoad({ filter: /.*/, namespace: 'stub' }, args => ({ contents: STUBS[args.path], loader: 'js' }));
      } }] });
    return (await import(outfile)).AccountPanel;
  } finally { await rm(dir, { recursive: true, force: true }); }
}
const noop = () => {};
const AccountPanel = await loadPanel();
const show = (over = {}, profile = {}, native = false) => {
  globalThis.__profile = profile; globalThis.__native = native;
  globalThis.__account = { accountScreen: 'login', session: { kind: 'guest' }, isMember: false, authReady: true, authBusy: false, connectionError: '', status: 'saved', error: '', appearance: { avatar: '' }, navigate: noop, closeAccount: noop, retrySession: noop, ...over };
  return renderToStaticMarkup(createElement(AccountPanel, { onProfile: noop, onData: noop, onSaved: noop }));
};
const member = (account = {}, over = {}) => ({ isMember: true, accountScreen: 'account', session: { kind: 'member', account: { name: 'Trần Bảo Ngọc', email: 'ngoc@example.com', provider: 'google.com', role: 'member', createdAt: Date.UTC(2026, 9, 21, 5), ...account } }, ...over });
const text = html => html.replace(/<button[^>]*? aria-label="([^"]+)"[^>]*>/g, '|$1|').replace(/<[^>]+>/g, '|').replace(/\|+/g, '|').replaceAll('\u00a0', ' ').replaceAll('\n', ' ');

test('trang Đăng nhập theo mẫu 377: đầu trang vàng giữ thẻ treo chìa khoá, hai thẻ Đăng nhập và Đăng ký, một nút vàng', () => {
  const html = show(), words = text(html);
  assert.match(html, /<section[^>]*class="account-panel auth-page" role="dialog" aria-modal="true" aria-labelledby="account-title"/);
  assert.match(html, /<header class="brand-hero">.*?<div class="key-set" aria-hidden="true"><div class="key-swing"><img class="key-art" src="\/account-art\/key-tag-v1\.webp" alt="" width="172" height="296"[^>]*><\/div><\/div>.*?<\/header>/s);
  for (const label of ['Quay lại ứng dụng', 'Chào mừng bạn trở lại', 'Tiếp tục với Google', 'hoặc sử dụng', 'Số điện thoại', 'Mật khẩu', 'Quên mật khẩu?', 'Hiện mật khẩu', 'Khám phá trước, đăng nhập sau', 'Dữ liệu xem thử chỉ lưu trên trình duyệt này.']) assert.ok(words.includes(label), label);
  assert.match(html, /<div class="auth-tabs" role="group" aria-label="Chọn đăng nhập hoặc đăng ký"><button type="button" aria-pressed="true">Đăng nhập<\/button><button type="button" aria-pressed="false">Đăng ký<\/button><\/div>/);
  assert.match(html, /class="account-primary account-wide auth-submit">Đăng nhập<\/button>/);
  assert.equal(html.match(/account-primary/g).length, 1);
  assert.match(html, /autoComplete="email"/i);
  assert.match(html, /autoComplete="current-password"/i);
  // Thẻ ở trên đã đủ để chuyển qua lại nên không lặp thêm dòng "Chưa có tài khoản?".
  assert.doesNotMatch(html, /auth-switch|member-photo/);
});

test('đăng ký, quên mật khẩu, xác minh email và đặt tên dùng chung đầu trang vàng có thẻ chìa khoá', () => {
  const steps = [
    [{ accountScreen: 'register' }, 'Bắt đầu theo cách bạn', 'Tạo tài khoản', 'Ít nhất 12 ký tự'],
    [{ accountScreen: 'reset' }, 'Lấy lại mật khẩu', 'Gửi liên kết khôi phục', 'Đã nhớ mật khẩu?'],
    [{ session: { kind: 'unverified', identity: { email: 'ngoc@example.com', provider: 'password' } } }, 'Chỉ còn một bước nữa', 'Gửi email xác minh', 'Tôi đã xác minh'],
    [{ session: { kind: 'unregistered', identity: { name: 'Bảo Ngọc', email: 'ngoc@example.com', provider: 'password' } } }, 'Rất vui được gặp bạn', 'Tạo tài khoản', 'Đã xác minh, Email và mật khẩu'],
  ];
  for (const [over, title, button, extra] of steps) {
    const html = show(over), words = text(html);
    assert.match(html, /<header class="brand-hero">.*?class="key-set"/s, title);
    for (const label of [title, button]) assert.ok(words.includes(label), title + ': ' + label);
    assert.ok((words + html).includes(extra), title + ': ' + extra);
    assert.equal(html.match(/<h1 /g).length, 1, title);
    assert.match(html, /<h1 id="account-title">/, title);
  }
  assert.match(show(steps[0][0]), /class="auth-tabs is-register".*?aria-pressed="false">Đăng nhập<.*?aria-pressed="true">Đăng ký</s);
  for (const [over] of steps.slice(1)) assert.doesNotMatch(show(over), /auth-tabs/);
  // Bước đặt tên: mảng nhãn trống che chữ trong ảnh, hai chữ cuối của tên đang gõ nằm trên thẻ. Các bước khác giữ nguyên ảnh.
  const naming = name => show({ session: { kind: 'unregistered', identity: { name, email: 'ngoc@example.com', provider: 'password' } } });
  assert.match(naming('Bảo Ngọc'), /<img class="key-blank is-on" src="\/account-art\/key-tag-blank-v1\.webp"[^>]*><b>Bảo Ngọc<\/b>/);
  assert.match(naming('Nguyễn Trần Thảo Nguyên'), /<b class="is-long">Thảo Nguyên<\/b>/);
  assert.match(naming(''), /<img class="key-blank" [^>]*><\/div><\/div>/);
  for (const [over] of steps.slice(0, 3)) assert.doesNotMatch(show(over), /key-blank/);
  assert.match(show(steps[0][0]), /autoComplete="new-password"/i);
});

test('app Android chưa có Google, mất kết nối và dịch vụ chưa mở đều có chỗ riêng và nút thử lại', () => {
  assert.doesNotMatch(show({}, {}, true), /auth-google|auth-divider/);
  assert.match(show({}, {}, true), /class="auth-tabs".*?<\/div><div class="auth-methods"/s);
  const down = show({ connectionError: 'Chưa kết nối được.' });
  assert.match(down, /class="account-inline-alert" role="alert">.*?Chưa kết nối được\..*?Kết nối lại<\/button>/s);
  assert.match(down, /account-surface is-plain/);
  const closed = show({ authReady: false });
  assert.match(closed, /class="auth-service-notice" role="status">.*?Thử lại<\/button>/s);
  assert.match(closed, /class="auth-google" disabled=""/);
});

test('trang Tài khoản theo mẫu 377: ảnh tròn trên mép tấm trắng; ba dòng và ô thông tin giữ kiểu của mẫu 389', () => {
  const html = show(member({ role: 'admin' }, { appearance: { avatar: 'data:image/webp;base64,AAAA' } })), words = text(html);
  assert.match(html, /<header class="brand-hero is-member">.*?<\/header><div class="account-surface is-member"><div class="member-photo"><img[^>]*alt="Ảnh đại diện của tôi"/s);
  for (const label of ['Tài khoản', 'Trần Bảo Ngọc', 'Admin', 'Đã đồng bộ', 'Hồ sơ cá nhân', 'Nội dung đã lưu', 'Dữ liệu của tôi', 'Quản lý và xuất dữ liệu', 'Đăng nhập bằng', 'Google', 'Tham gia', '21/10/2026', 'Tải bản dự phòng', 'Đăng xuất', 'Hồ sơ và dữ liệu riêng theo tài khoản']) assert.ok(words.includes(label), label);
  assert.match(html, /<h1 id="account-title" class="member-name">Trần Bảo Ngọc<\/h1>/);
  assert.match(html, /class="member-contact">ngoc<wbr\/>@example\.com<\/p>/);
  assert.doesNotMatch(html, /key-set|account-primary|auth-tabs/);
  // Chưa có ảnh: hai chữ cái của tên. Tên trong hồ sơ được ưu tiên.
  assert.match(show(member(), { name: 'Lê Minh Khôi' }), /class="member-photo"><span aria-hidden="true">MK<\/span>/);
  assert.match(show(member({ name: '' })), /class="member-photo"><svg[^>]*lucide-user-round/);
  for (const [status, tone, label] of [['saved', 'is-ok', 'Đã đồng bộ'], ['pending', 'is-wait', 'Đang lưu…'], ['saving', 'is-wait', 'Đang lưu…'], ['error', 'is-bad', 'Cần kiểm tra đồng bộ'], ['conflict', 'is-bad', 'Cần kiểm tra đồng bộ']]) {
    assert.match(show(member({}, { status })), new RegExp(`class="member-chip ${tone}" role="status">.*?${label}</span>`, 's'), status);
  }
  // Ba dòng: thẻ bo tròn, ô biểu tượng vuông bo góc màu vàng, hồng, xanh. Ô thông tin nền vàng nhạt.
  assert.match(html, /<section class="account-settings-group"[^>]*><button><span class="is-sun">.*?<button><span class="is-pink">.*?<button><span class="is-sky">.*?<dl class="member-facts">/s);
  assert.equal(rule('.account-settings-group')['border-radius'], '20px');
  assert.equal(rule('.account-settings-group>button>span')['border-radius'], '12px');
  for (const [tone, background, color] of [['is-sun', '#fff1c2', '#7a5600'], ['is-pink', '#ffe3f0', '#b3266f'], ['is-sky', '#e1edff', '#1d5fc4']]) assert.deepEqual(rule('.account-settings-group .' + tone), { background, color });
  assert.equal(rule('.member-facts').background, '#fff6d2');
});

const rule = selector => { const found = []; sheet.walkRules(node => { if (node.parent.type === 'root' && node.selector === selector) found.push(node); }); assert.equal(found.length, 1, selector); return Object.fromEntries(found[0].nodes.filter(node => node.type === 'decl').map(node => [node.prop, node.value])); };
const DARK = ':is(.iphone-shell[data-theme=dark],html[data-theme=dark] .iphone-shell) ';
const light = hex => { const value = [1, 3, 5].map(at => parseInt(hex.slice(at, at + 2), 16) / 255).map(part => part <= .04045 ? part / 12.92 : ((part + .055) / 1.055) ** 2.4); return .2126 * value[0] + .7152 * value[1] + .0722 * value[2]; };
const full = hex => hex.length === 4 ? '#' + [...hex.slice(1)].map(digit => digit + digit).join('') : hex;
const ratio = (a, b) => { const [x, y] = [light(full(a)), light(full(b))]; return (Math.max(x, y) + .05) / (Math.min(x, y) + .05); };

test('nút chính màu vàng, không còn màu xanh; chữ đọc rõ ở giao diện sáng và tối', () => {
  const cta = rule('.auth-page .account-primary');
  assert.match(cta.background, /^linear-gradient\(180deg,#ffe25a 0%,#ffd51e 60%,#ffcb14 100%\)$/);
  assert.ok(ratio(cta.color, '#ffcb14') >= 7);
  assert.doesNotMatch(css, /account-blue|#3154ee|#9ab0ff/i);
  for (const [name, token] of [['sáng', rule('.auth-page')], ['tối', rule(DARK + '.auth-page')]]) {
    for (const [ink, paper] of [['--ap-ink', '--ap-page'], ['--ap-sub', '--ap-page'], ['--ap-sub', '--ap-field'], ['--ap-sub', '--ap-seg'], ['--ap-hint', '--ap-field'], ['--ap-red', '--ap-raise'], ['--ap-ink', '--ap-seg-on']]) assert.ok(ratio(token[ink], token[paper]) >= 4.5, `${name}: ${ink} trên ${paper} = ${ratio(token[ink], token[paper]).toFixed(2)}`);
    assert.ok(ratio(token['--ap-focus'], token['--ap-page']) >= 3, name + ': viền khi chọn');
  }
  // Đầu trang giữ màu vàng của app ở cả hai giao diện; tiêu đề và viền chọn nút quay lại luôn đậm.
  const hero = rule('.brand-hero');
  assert.equal(hero.background, 'linear-gradient(165deg,#ffe25a,#ffd51e 55%,#ffc60d)');
  for (const gradient of [hero.background, rule(DARK + '.brand-hero').background]) for (const yellow of gradient.match(/#[0-9a-f]{6}/g)) { assert.ok(ratio(hero['--ap-ink'], yellow) >= 7, yellow); assert.ok(ratio(hero['--ap-focus'], yellow) >= 4.5, yellow); }
  const pairs = [['.member-chip.is-admin'], ['.member-chip.is-basic'], ['.member-chip.is-ok'], ['.member-chip.is-wait'], ['.member-chip.is-bad'], [DARK + '.member-chip.is-admin'], [DARK + '.member-chip.is-wait'], [DARK + '.member-chip.is-bad'], [DARK + '.account-inline-error'], [DARK + '.account-success'], ['.account-inline-error'], ['.account-success']];
  for (const [selector] of pairs) { const { background, color } = rule(selector); assert.ok(ratio(background, color) >= 4.5, selector); }
});

test('nút đủ lớn để chạm, chữ nhỏ nhất 12,5 điểm, ô nhập 16 điểm để iPhone không tự phóng to', () => {
  for (const selector of ['.auth-tabs button', '.auth-google', '.auth-methods button', '.auth-field-heading>button,.auth-switch>button,.auth-otp-heading>button', '.account-guest-option button', ':is(.account-inline-alert,.auth-service-notice) button', '.account-settings-group>button', '.auth-page .member-actions .account-secondary', '.auth-page .account-primary', '.auth-page .account-danger']) assert.ok(parseFloat(rule(selector)['min-height']) >= 44, selector);
  for (const selector of ['.auth-topbar>button', '.auth-input-wrap button']) { const { width, height } = rule(selector); assert.ok(parseFloat(width) >= 44 && parseFloat(height) >= 44, selector); }
  sheet.walkDecls('font-size', decl => { const px = decl.value.match(/^([\d.]+)px$/); if (px) assert.ok(+px[1] >= 12.5, decl.parent.selector + ' ' + decl.value); });
  assert.equal(rule('.auth-input-wrap input')['font-size'], '16px');
  assert.doesNotMatch(css, /text-transform:uppercase/);
});

test('thẻ chìa khoá chỉ đung đưa một lần khi mở trang và đứng yên khi bật Giảm chuyển động', () => {
  assert.match(rule('.key-set.is-ready .key-swing').animation, /^key-swing 2s /);
  sheet.walkDecls(/^animation/, decl => { if (/infinite/.test(decl.value)) assert.equal(decl.parent.selector, '.auth-spinner'); });
  assert.match(css, /@media\(prefers-reduced-motion:reduce\) \{ \.key-set\.is-ready \.key-swing,\.auth-spinner \{ animation:none; \} \.auth-input-wrap,\.auth-tabs::after,\.key-swing \{ transition:none; \} \}/);
  assert.match(css, /html\[data-reduce-motion="true"\] \.auth-tabs::after,html\[data-reduce-motion="true"\] \.key-swing \{ transition:none; \}/);
  assert.match(css, /html\[data-reduce-motion="true"\] :is\(\.key-set\.is-ready \.key-swing,\.auth-spinner\) \{ animation:none; \}/);
});

test('ảnh thẻ chìa khoá 3D gọn nhẹ, nền trong suốt, đủ nét cho màn hình gấp ba; đầu trang chừa thêm phần tai thỏ', () => {
  const size = file => { const data = readFileSync(new URL('../public/account-art/' + file, import.meta.url)); assert.equal(data.toString('latin1', 0, 4) + data.toString('latin1', 8, 16), 'RIFFWEBPVP8X'); assert.ok(data[20] & 16, file + ' phải có nền trong suốt'); return { kb: data.length / 1024, width: 1 + data.readUIntLE(24, 3), height: 1 + data.readUIntLE(27, 3) }; };
  const art = size('key-tag-v1.webp'), blank = size('key-tag-blank-v1.webp');
  assert.deepEqual([art.width, art.height, blank.width, blank.height], [172 * 3, 296 * 3, 76 * 3, 42 * 3]);
  assert.ok(art.kb < 70 && blank.kb < 8, `${art.kb.toFixed(0)} KB, ${blank.kb.toFixed(0)} KB`);
  const box = rule('.key-art'), patch = rule('.key-blank'); assert.deepEqual([box.width, box.height, patch.width, patch.height], ['172px', '296px', '76px', '42px']);
  assert.match(css, /@media\(max-width:600px\) \{ \.brand-hero \{ min-height:calc\(238px \+ env\(safe-area-inset-top,0px\)\);.*?\.brand-hero\.is-member \{ min-height:calc\(158px \+ env\(safe-area-inset-top,0px\)\); \}.*?\.key-set \{ top:calc\(env\(safe-area-inset-top,0px\) - 74px\); \}/);
});

test('kiểu của hai trang nằm riêng một tệp, nạp ngay sau accounts.css ở cả ba bản dựng', () => {
  for (const file of ['app/layout.tsx', 'mobile/app-styles.ts', 'web-pages/app-styles.ts']) assert.match(read(file), /import ["'][./a-z]*\/accounts\.css["'];\s*import ["'][./a-z]*\/account-pages\.css["'];/, file);
  assert.doesNotMatch(read('app/accounts.css'), /\.(?:auth-|account-settings-group|account-surface \{|account-tabs|account-logout)/);
});
