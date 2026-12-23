// Trang Đăng nhập (mẫu 377 Vàng thương hiệu) và trang Tài khoản (mẫu 734 Nắng tan vào trang), giao diện tối theo mẫu 764 Trời sao: dựng thật từng bước rồi kiểm tra chữ, nút, màu và kiểu.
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
async function load(entry) {
  const runtime = new URL('../.sites-runtime/', import.meta.url);
  await mkdir(runtime, { recursive: true });
  const dir = await mkdtemp(new URL('account-pages-', runtime));
  try {
    const outfile = dir + '/page.mjs';
    await build({ entryPoints: [new URL('../components/' + entry, import.meta.url).pathname], outfile, bundle: true, platform: 'node', format: 'esm', packages: 'external', jsx: 'automatic', logLevel: 'warning',
      plugins: [{ name: 'stubs', setup(api) {
        api.onResolve({ filter: /^\.\.?\// }, args => args.path in STUBS ? { path: args.path, namespace: 'stub' } : undefined);
        api.onLoad({ filter: /.*/, namespace: 'stub' }, args => ({ contents: STUBS[args.path], loader: 'js' }));
      } }] });
    return await import(outfile);
  } finally { await rm(dir, { recursive: true, force: true }); }
}
const noop = () => {};
const { AccountPanel } = await load('account-panel.tsx'), { KeyTagStill } = await load('key-tag.tsx');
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
  assert.match(html, /<header class="brand-hero has-tabs">.*?<div class="key-stage" data-mode="wait" aria-hidden="true"><div class="key-still"><\/div><canvas><\/canvas><i class="key-hook"><\/i><\/div>.*?<\/header>/s);
  // Trên cùng là logo chữ của app: một màu theo chữ của trang, không viền, trình đọc màn hình vẫn đọc tên app.
  assert.match(html, /<nav class="auth-topbar"[^>]*><button[^>]*>.*?<\/button><span><svg class="auth-logo" viewBox="0 0 [\d.]+ 100" role="img" aria-label="Tôi Tự Lập"><path fill="currentColor" d="M[^"]+Z"><\/path><\/svg><\/span><\/nav>/s); assert.doesNotMatch(html.match(/<svg class="auth-logo".*?<\/svg>/s)[0], /stroke|filter/);
  for (const label of ['Quay lại ứng dụng', 'Chào mừng bạn trở lại|Mở cửa vào không gian của riêng bạn.', 'Tiếp tục với Google', 'hoặc sử dụng', 'Số điện thoại', 'Mật khẩu', 'Quên mật khẩu?', 'Hiện mật khẩu', 'Khám phá trước, đăng nhập sau', 'Dữ liệu xem thử chỉ lưu trên trình duyệt này.']) assert.ok(words.includes(label), label);
  assert.match(html, /<h1 id="account-title">[^<]+<\/h1><p class="hero-note">[^<]+<\/p><\/header><div class="account-surface has-tabs">/);
  // Hai thẻ kiểu bìa hồ sơ theo mẫu 586: phần nhô (thẻ i) chỉ để nhìn; mỗi thẻ có ô biểu tượng, tên, lời dẫn và báo bên nào đang chọn.
  assert.match(html, /<div class="auth-tabs" role="group" aria-label="Chọn đăng nhập hoặc đăng ký"><i aria-hidden="true"><\/i><button type="button" aria-pressed="true"><span><svg[^>]*lucide-key-round[^>]*aria-hidden="true">.*?<\/svg><\/span><strong>Đăng nhập<\/strong> <small>Đã có tài khoản<\/small><\/button><button type="button" aria-pressed="false"><span><svg[^>]*lucide-user-round-plus[^>]*aria-hidden="true">.*?<\/svg><\/span><strong>Đăng ký<\/strong> <small>Lần đầu đến đây<\/small><\/button><\/div>/s);
  assert.match(html, /class="account-primary account-wide auth-submit">Đăng nhập<\/button>/);
  assert.equal(html.match(/account-primary/g).length, 1);
  assert.match(html, /autoComplete="email"/i);
  assert.match(html, /autoComplete="current-password"/i);
  // Thẻ ở trên đã đủ để chuyển qua lại nên không lặp thêm dòng "Chưa có tài khoản?".
  assert.doesNotMatch(html, /auth-switch|member-photo/);
});

test('đăng ký, quên mật khẩu, xác minh email và đặt tên dùng chung đầu trang vàng có thẻ chìa khoá', () => {
  const steps = [
    [{ accountScreen: 'register' }, 'Bắt đầu theo cách bạn|Nhận chìa khoá không gian của riêng bạn.', 'Tạo tài khoản', 'Ít nhất 12 ký tự'],
    [{ accountScreen: 'reset' }, 'Lấy lại mật khẩu|Nhận liên kết đặt lại qua email.', 'Gửi liên kết khôi phục', 'Đã nhớ mật khẩu?'],
    [{ session: { kind: 'unverified', identity: { email: 'ngoc@example.com', provider: 'password' } } }, 'Chỉ còn một bước nữa|Xác minh email để mở không gian của bạn.', 'Gửi email xác minh', 'Tôi đã xác minh'],
    [{ session: { kind: 'unregistered', identity: { name: 'Bảo Ngọc', email: 'ngoc@example.com', provider: 'password' } } }, 'Rất vui được gặp bạn|Bạn muốn được gọi là gì?', 'Tạo tài khoản', 'Đã xác minh, Email và mật khẩu'],
  ];
  for (const [over, title, button, extra] of steps) {
    const html = show(over), words = text(html);
    assert.match(html, /<header class="brand-hero(?: has-tabs)?">.*?class="key-stage"/s, title); assert.equal(/brand-hero has-tabs/.test(html), /class="auth-tabs/.test(html), title);
    for (const label of [title, button]) assert.ok(words.includes(label), title + ': ' + label);
    assert.ok((words + html).includes(extra), title + ': ' + extra);
    assert.equal(html.match(/<h1 /g).length, 1, title);
    assert.match(html, /<h1 id="account-title">/, title);
  }
  assert.match(show(steps[0][0]), /account-surface has-tabs is-right".*?class="auth-tabs is-register".*?aria-pressed="false"><span><svg.*?<\/svg><\/span><strong>Đăng nhập<.*?aria-pressed="true"><span><svg.*?<\/svg><\/span><strong>Đăng ký</s);
  for (const [over] of steps.slice(1)) { assert.doesNotMatch(show(over), /auth-tabs|has-tabs/); assert.match(show(over), /class="account-surface is-plain"/); }
  assert.match(show(steps[0][0]), /autoComplete="new-password"/i);
});

test('app Android chưa có Google, mất kết nối và dịch vụ chưa mở đều có chỗ riêng và nút thử lại', () => {
  assert.doesNotMatch(show({}, {}, true), /auth-google|auth-divider/);
  assert.match(show({}, {}, true), /class="auth-tabs".*?<\/div><div class="auth-methods"/s);
  const down = show({ connectionError: 'Chưa kết nối được.' });
  assert.match(down, /class="account-inline-alert" role="alert">.*?Chưa kết nối được\..*?Kết nối lại<\/button>/s);
  assert.match(down, /account-surface has-tabs".*?role="alert".*?class="auth-tabs"/s, 'báo mất kết nối nằm trong tấm trắng, hai thẻ vẫn ở trên');
  const closed = show({ authReady: false });
  assert.match(closed, /class="auth-service-notice" role="status">.*?Thử lại<\/button>/s);
  assert.match(closed, /class="auth-google" disabled=""/);
});

test('trang Tài khoản theo mẫu 734: ảnh tròn giữa vòng nắng; ba dòng và ô thông tin giữ kiểu của mẫu 389', () => {
  const html = show(member({ role: 'admin' }, { appearance: { avatar: 'data:image/webp;base64,AAAA' } })), words = text(html);
  assert.match(html, /<section[^>]*class="account-panel auth-page is-member" role="dialog"/);
  assert.match(html, /<header class="brand-hero is-member">.*?<\/header><div class="account-surface is-member"><div class="member-photo"><img[^>]*alt="Ảnh đại diện của tôi"/s);
  for (const label of ['Tài khoản', 'Trần Bảo Ngọc', 'Admin', 'Đã đồng bộ', 'Hồ sơ cá nhân', 'Nội dung đã lưu', 'Dữ liệu của tôi', 'Quản lý và xuất dữ liệu', 'Đăng nhập bằng', 'Google', 'Tham gia', '21/10/2026', 'Tải bản dự phòng', 'Đăng xuất', 'Hồ sơ và dữ liệu riêng theo tài khoản']) assert.ok(words.includes(label), label);
  assert.match(html, /<h1 id="account-title" class="member-name">Trần Bảo Ngọc<\/h1>/);
  assert.match(html, /class="member-contact">ngoc<wbr\/>@example\.com<\/p>/);
  assert.doesNotMatch(html, /key-stage|account-primary|auth-tabs/);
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
/** Màu nhìn thấy khi đặt một màu trong suốt lên nền. */
const over = (hex, base) => { const [top, under] = [full(hex), full(base)], share = top.length > 7 ? parseInt(top.slice(7), 16) / 255 : 1; return '#' + [1, 3, 5].map(at => Math.round(parseInt(top.slice(at, at + 2), 16) * share + parseInt(under.slice(at, at + 2), 16) * (1 - share)).toString(16).padStart(2, '0')).join(''); };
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
  // Hai trang dùng chung các vòng nắng của mẫu 614: ban ngày là nền vàng, chữ đậm; giao diện tối là trời đêm, chữ sáng.
  const hero = rule('.brand-hero'), night = rule(DARK + '.brand-hero'), rings = token => Object.entries(token).filter(([name]) => /^--sun-\d$/.test(name)).map(([, value]) => value);
  assert.deepEqual(rings(hero), ['#fff9df', '#ffefa6', '#ffe678', '#ffde52', '#ffd73a', '#ffd12a', '#ffcb1c', '#ffc50f', '#ffc008']); assert.equal(rings(night).length, 9); assert.equal(rule('.brand-hero.is-member').background, undefined);
  for (const ring of [rings(hero), rings(night)]) for (let i = 1; i < ring.length; i++) assert.ok(light(ring[i]) < light(ring[i - 1]), 'càng gần thẻ càng sáng');
  for (const token of [hero, night]) for (const sun of rings(token)) { assert.ok(ratio(token['--ap-ink'], sun) >= 7, sun); assert.ok(ratio(token['--ap-focus'], sun) >= 4.5, sun); }
  // Tiêu đề phụ, tên và lời dẫn của thẻ chưa chọn nằm trên các vòng nắng; thẻ đang chọn nằm trên tấm trắng.
  for (const selector of ['.hero-note', '.auth-tabs button']) for (const [theme, token] of [['', hero], [DARK, night]]) for (const sun of rings(token)) assert.ok(ratio(rule(theme + selector).color, theme ? over('#ffd98a2b', sun) : sun) >= 4.5, `${theme}${selector} trên ${sun}`);
  assert.equal(rule('.auth-tabs small').color, undefined); for (const theme of ['', DARK]) assert.equal(rule(theme + '.auth-tabs button[aria-pressed=true]').color, 'var(--ap-ink)'); assert.equal(rule('.auth-tabs button[aria-pressed=true] small').color, 'var(--ap-sub)');
  // Ô biểu tượng: bên đang chọn tô vàng đúng họ màu nút của app, bên kia nền trắng hoặc kính mờ; nét biểu tượng luôn rõ.
  for (const theme of ['', DARK]) {
    const off = rule(theme + '.auth-tabs button>span'), on = rule(theme + '.auth-tabs button[aria-pressed=true]>span'), gold = rule(theme + '.auth-tabs button>span::before').background;
    assert.match(gold, /^linear-gradient\(180deg,#ff[de][0-9a-f]{3},#ffc[0-9a-f]{3}\)$/); for (const sun of rings(theme ? night : hero)) assert.ok(ratio(off.color, over(off.background, sun)) >= 4.5, theme + 'ô bên kia');
    for (const yellow of [on.background, ...gold.match(/#[0-9a-f]{6}/g)]) assert.ok(ratio(on.color, yellow) >= 7, theme + 'ô đang chọn trên ' + yellow);
  }
  assert.equal(rule('.auth-tabs button>span::before').opacity, '0'); assert.equal(rule('.auth-tabs button[aria-pressed=true]>span::before').opacity, '1');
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

test('hai thẻ Đăng nhập, Đăng ký: phần nhô liền với tấm trắng, trượt sang bên được chọn, không đẩy trang tràn ngang', () => {
  const px = value => parseFloat(value), tabs = rule('.auth-tabs'), raised = rule('.auth-tabs>i'), page = rule('.account-surface.has-tabs'), plain = rule('.account-surface');
  // Mép trên của phần trắng nằm cùng một chỗ dù có hai thẻ hay không, nên đổi bước thì đầu trang không nhảy.
  assert.equal(px(rule('.brand-hero.has-tabs')['min-height']) + px(page['margin-top']) - 68, px(rule('.brand-hero')['min-height']) + px(plain['margin-top']));
  assert.equal(tabs.position, 'absolute'); assert.equal(tabs.overflow, 'hidden'); assert.equal(px(tabs.height), 69); assert.equal(px(rule('.auth-tabs button')['min-height']), 68); assert.equal(tabs.bottom, 'calc(100% - 1px)');
  assert.equal(raised.background, 'var(--ap-page)'); assert.equal(raised.background, plain.background); assert.equal(raised.width, '50%'); assert.equal(rule('.auth-tabs.is-register>i').transform, 'translateX(100%)');
  assert.equal(page['border-radius'], '0 28px 0 0'); assert.equal(rule('.account-surface.has-tabs.is-right')['border-radius'], '28px 0 0 0');
});

test('nền vòng nắng mẫu 614: các vòng cùng tâm với thẻ chìa khoá, thu nhỏ cùng với thẻ, chừa phần tai thỏ, không tải ảnh', () => {
  const hero = rule('.brand-hero'), hook = rule('.key-hook'), px = value => +value.match(/([\d.]+)px/)[1];
  assert.match(hero.background, /^radial-gradient\(circle at var\(--sun-x\) var\(--sun-y\),var\(--sun-0\) /); assert.doesNotMatch(hero.background, /url\(/);
  // Tám vòng lớn dần, mỗi mép chỉ mềm nửa điểm.
  const edges = [...hero.background.matchAll(/calc\((\d+)px\*var\(--sun-k\)\)/g)].map(found => +found[1]); assert.deepEqual(edges, [92, 128, 170, 220, 280, 352, 440, 560]); assert.deepEqual([...hero.background.matchAll(/calc\((\d+)px\*var\(--sun-k\) \+ \.5px\)/g)].map(found => +found[1]), edges);
  // Tâm vòng cách móc treo một đoạn cố định, nên thẻ nhỏ đi bao nhiêu thì đoạn đó ngắn lại bấy nhiêu.
  const narrow = css.match(/@media\(max-width:374px\) \{ \.brand-hero \{ --sun-x:calc\(100% - ([\d.]+)px\); --sun-y:calc\(([\d.]+)px \+ env\(safe-area-inset-top,0px\)\); --sun-k:([\d.]+); \} \.key-stage \{ --key-scale:([\d.]+); \} \.key-hook \{ top:calc\(([\d.]+)px \+ env\(safe-area-inset-top,0px\)\); right:([\d.]+)px; \}/).slice(1).map(Number), [x, y, size, key, top, right] = narrow;
  assert.equal(size, key); assert.ok(Math.abs((px(hero['--sun-x']) - px(hook.right)) * size - (x - right)) < .1); assert.ok(Math.abs((px(hero['--sun-y']) - px(hook.top)) * size - (y - top)) < .1);
  assert.match(css, /@media\(max-width:600px\) \{.*?\.brand-hero \{ --sun-y:calc\(120px \+ env\(safe-area-inset-top,0px\)\); \}/);
});

test('trang Tài khoản mẫu 734: vòng nắng cùng tâm với ảnh đại diện, tan hẳn vào nền trang trước ba dòng; tên và email đọc rõ ở mọi chỗ', () => {
  const num = value => parseFloat(value), hero = rule('.brand-hero.is-member'), photo = rule('.member-photo'), page = rule('.account-surface.is-member'), height = num(hero['min-height']), middle = height + num(hero['margin-bottom']), across = num(photo.width), inside = across - 2 * num(photo.padding);
  assert.deepEqual([hero['--sun-x'], num(hero['--sun-y']), photo.left, num(photo.top), num(photo['margin-left']), num(photo.height)], ['50%', middle, '50%', -across / 2, -across / 2, across]);
  for (const selector of ['.member-photo>img[data-avatar-photo]', '.member-photo>:is(span,svg)']) assert.deepEqual([rule(selector).width, rule(selector).height], [inside + 'px', inside + 'px'], selector);
  assert.deepEqual([page['margin-top'], page.background], ['0', 'none']); assert.ok(num(page.padding) > across / 2, 'tên nằm dưới ảnh'); assert.ok(num(rule('.auth-topbar').height) - (middle - across / 2) <= 5, 'ảnh không chạm tiêu đề trang');
  assert.equal(rule('.member-photo>svg').overflow, 'visible', 'hình người không bị ô tròn xén hai vai');
  const letters = rule('.member-photo>:is(span,svg)'); for (const gold of letters.background.match(/#[0-9a-f]{6}/g)) assert.ok(ratio(letters.color, gold) >= 7, 'hai chữ cái trên ' + gold);
  // Nền thật ở từng điểm: vòng nắng, rồi lớp nhạt dần đo từ đáy lên (bỏ qua phần sáng thêm ở hai góc, vốn chỉ làm chữ rõ hơn).
  const parts = value => { const digits = value.length < 6 ? [...value.slice(1)].map(digit => digit + digit).join('') : value.slice(1); return [0, 2, 4, 6].map(at => at < digits.length ? parseInt(digits.slice(at, at + 2), 16) : 255); };
  const edges = [...rule('.brand-hero').background.matchAll(/calc\((\d+)px\*var\(--sun-k\)\)/g)].map(found => found[1] * hero['--sun-k']), line = value => num(value['font-size']) * num(value['line-height'] || rule('.auth-page')['line-height']);
  const name = rule('.member-name'), contact = rule('.member-contact'), top = middle + num(page.padding) + num(name['margin-top']), under = top + line(name) + num(contact['margin-top']), rows = under + line(contact) + 12 + 28 + 18;
  for (const theme of ['', DARK]) {
    const tokens = { ...rule('.auth-page'), ...(theme && rule(DARK + '.auth-page')), ...(theme && rule(DARK + '.auth-page.is-member')) }, suns = { ...rule('.brand-hero'), ...(theme && rule(DARK + '.brand-hero')) };
    const stops = [...rule(theme + '.brand-hero.is-member::before').background.split('linear-gradient(180deg,')[1].matchAll(/(#[0-9a-f]+) calc\(100% - (\d+)px\)/g)].map(found => ({ at: height - found[2], color: parts(found[1]) })), last = stops.at(-1);
    assert.equal(stops[0].color[3], 0); assert.deepEqual(last.color, parts(tokens['--ap-page'])); assert.ok(last.at <= rows, `tan hết ở ${last.at}, ba dòng bắt đầu ở ${rows}`);
    for (let i = 1; i < stops.length; i++) assert.ok(stops[i].at > stops[i - 1].at && stops[i].color[3] > stops[i - 1].color[3], 'nhạt dần đều');
    const paint = (x, y) => {
      const ring = suns['--sun-' + edges.filter(edge => edge < Math.hypot(x, y - middle)).length], sun = parts(theme ? over('#ffd98a26', ring) : ring), next = stops.findIndex(stop => stop.at > y); if (next < 0) return tokens['--ap-page']; if (!next) return suns['--sun-0'];
      const [a, b] = [stops[next - 1], stops[next]], part = (y - a.at) / (b.at - a.at), [p, q] = [a.color[3] / 255 * (1 - part), b.color[3] / 255 * part];
      return '#' + [0, 1, 2].map(i => Math.round(a.color[i] * p + b.color[i] * q + sun[i] * (1 - p - q)).toString(16).padStart(2, '0')).join('');
    };
    for (const [token, from, to] of [['--ap-ink', top, top + line(name)], ['--ap-sub', under, under + line(contact)]]) for (let y = from; y <= to; y += 2) for (let x = 0; x <= 200; x += 8) { const paper = paint(x, y); assert.ok(ratio(tokens[token], paper) >= 4.5, `${theme ? 'tối' : 'sáng'} ${token} tại ${x}, ${y.toFixed(0)} trên ${paper}: ${ratio(tokens[token], paper).toFixed(2)}`); }
  }
});

test('giao diện tối theo mẫu 764: trời sao vẽ sẵn trong tệp kiểu, không ngôi nào nằm sau chữ hay nút; vòng sáng tan vào nền trang; ba ô biểu tượng tô màu tươi', () => {
  const sky = selector => { const { background } = rule(DARK + selector), art = decodeURIComponent(background.match(/^url\("data:image\/svg\+xml,([^"]+)"\) 50% calc\(var\(--sun-y\) - (\d+)px\) no-repeat,radial-gradient\(circle at var\(--sun-x\) var\(--sun-y\),#ffd98a/)[1]); assert.match(art, /^<svg [^>]*width='414' height='340'>.*<\/svg>$/); assert.ok(background.length < 2600, 'gọn nhẹ'); return [...art.matchAll(/(?:M|translate\()([\d.]+) ([\d.]+)(?:h\.01|\))/g)].map(found => [+found[1], +found[2]]); };
  // Chỗ có chữ và nút trên khung 414 điểm: trái, trên, phải, dưới. Nút quay lại và ảnh đại diện là hình tròn.
  const back = [40, 36, 22], clear = (stars, boxes, rounds) => { assert.ok(stars.length > 36, stars.length + ' ngôi'); for (const [x, y] of stars) { for (const [left, top, right, bottom] of boxes) assert.ok(x < left || x > right || y < top || y > bottom, `sao ${x}, ${y}`); for (const [cx, cy, r] of rounds) assert.ok(Math.hypot(x - cx, y - cy) > r + 1, `sao ${x}, ${y}`); } };
  clear(sky('.brand-hero::after'), [[167, 24, 247, 48], [20, 82, 222, 206], [0, 222, 414, 340]], [back]); clear(sky('.brand-hero.is-member::after'), [[160, 24, 254, 48], [81, 190, 333, 312]], [back, [207, 126, 58]]);
  // Nền trang Tài khoản trùng với màu ngoài cùng của vòng sáng, sẫm hơn tấm nền của trang Đăng nhập.
  const page = rule(DARK + '.auth-page.is-member')['--ap-page']; assert.equal(page, rule(DARK + '.brand-hero')['--sun-8']); assert.ok(light(page) < light(rule(DARK + '.auth-page')['--ap-page']));
  // Lớp sao không che nút: nằm dưới tiêu đề và chỉ có ở giao diện tối.
  sheet.walkRules(node => { if (/brand-hero(?:\.is-member)?::after/.test(node.selector)) assert.ok(node.selector.startsWith(DARK)); }); assert.equal(rule(DARK + '.brand-hero.is-member::before')['z-index'], '1'); assert.ok(+rule('.auth-topbar')['z-index'] > 1);
  // Ba ô biểu tượng: nét đủ rõ trên cả đoạn màu nằm sau nó, sáng hơn hẳn nền của ba dòng.
  const raise = rule(DARK + '.auth-page')['--ap-raise']; for (const [tone, ink] of [['is-sun', '#2f2403'], ['is-pink', '#fff'], ['is-sky', '#fff']]) { const { background, color } = rule(DARK + '.account-settings-group .' + tone), [top, bottom] = background.match(/^linear-gradient\(180deg,(#[0-9a-f]{6}),(#[0-9a-f]{6})\)$/).slice(1); assert.equal(color, ink); for (const share of ['40', '80', 'c0']) assert.ok(ratio(color, over(bottom + share, top)) >= 3, tone); assert.ok(ratio(top, raise) >= 5 && ratio(bottom, raise) >= 3, tone); }
  // Bóng của thẻ chìa khoá màu đen, đậm hơn; ảnh dự phòng cũng có bản bóng đen, cùng cỡ với bản ban ngày.
  assert.equal(rule(DARK + '.key-stage')['--key-shadow'], '0 0 0 .57'); assert.equal(rule('.key-stage')['--key-shadow'], undefined); assert.match(read('components/key-tag.tsx'), /getPropertyValue\('--key-shadow'\)/); assert.match(read('components/key-tag.tsx'), /new MutationObserver\(\(\) => fit\.current\(\)\).*attributeFilter: \['data-theme'\]/s);
  const file = rule(DARK + '.key-art').content.match(/^url\("(\/account-art\/key-tag-night-v1\.webp)"\)$/)[1], [art, day] = [file, '/account-art/key-tag-v5.webp'].map(name => readFileSync(new URL('../public' + name, import.meta.url))); assert.ok(art.length < 60 * 1024); assert.equal(art.toString('latin1', 24, 30), day.toString('latin1', 24, 30));
});

test('thẻ chìa khoá nằm trên cùng nhưng chỉ thẻ và chìa nhận ngón tay; bật Giảm chuyển động thì ảnh dự phòng đứng yên', () => {
  const stage = rule('.key-stage'), grip = rule('.key-grip>i'); assert.equal(stage['pointer-events'], 'none'); assert.equal(stage.overflow, 'hidden');
  assert.ok(+stage['z-index'] > +rule('.account-surface')['z-index'] && +stage['z-index'] < +rule('.auth-topbar')['z-index'], 'thẻ đi trước tấm trắng, sau nút quay lại');
  assert.deepEqual([grip['pointer-events'], grip['touch-action'], grip.cursor], ['auto', 'none', 'grab']);
  assert.equal(rule('.key-swing').visibility, 'hidden'); assert.match(rule('.key-swing.is-ready').animation, /^key-drop [\d.]+s both$/);
  // Ảnh dự phòng cũng xuống tới chỗ sau đúng nửa giây như thẻ 3D.
  let landing = 0; sheet.walkAtRules('keyframes', at => { if (at.params === 'key-drop') landing = parseFloat(at.nodes[1].selector); }); assert.ok(Math.abs(landing / 100 * parseFloat(rule('.key-swing.is-ready').animation.split(' ')[1]) - .5) < .01, 'chạm chỗ sau nửa giây');
  sheet.walkDecls(/^animation/, decl => { if (/infinite/.test(decl.value)) assert.equal(decl.parent.selector, '.auth-spinner'); });
  assert.match(css, /@media\(prefers-reduced-motion:reduce\) \{ \.key-swing\.is-ready,\.auth-spinner \{ animation:none; \} \.auth-input-wrap,\.auth-tabs>i,\.auth-tabs button,\.auth-tabs button>span,\.auth-tabs button>span::before,\.account-surface\.has-tabs \{ transition:none; \} \}/);
  assert.match(css, /html\[data-reduce-motion="true"\] :is\(\.auth-tabs>i,\.auth-tabs button,\.auth-tabs button>span,\.account-surface\.has-tabs\),html\[data-reduce-motion="true"\] \.auth-tabs button>span::before \{ transition:none; \}/);
  assert.match(css, /html\[data-reduce-motion="true"\] :is\(\.key-swing\.is-ready,\.auth-spinner\) \{ animation:none; \}/);
  // Bộ vẽ và hình in nằm sẵn trong app, không kéo theo thư viện 3D hay ảnh nào; dựng sẵn từ thẻ tài khoản của khách; máy không vẽ được thì có ảnh dự phòng.
  const source = read('components/key-tag.tsx');
  assert.match(source, /^import \{ createKeyTag3D \} from '\.\.\/lib\/key-tag-3d\.mjs';$/m); assert.doesNotMatch(source, /three|import\(/); assert.match(source, /createKeyTagMotion\(\{ calm: wantsCalm\(\) \}\)/); assert.match(source, /catch \{ giveUp\(\); \}/); assert.deepEqual([...source.matchAll(/\/account-art\/[\w-]+\.webp/g)].map(String), ['/account-art/key-tag-v5.webp', '/account-art/key-tag-blank-v3.webp']); assert.deepEqual(source.match(/new Image\(\)|\.src = [^;]+/g), ['new Image()', '.src = PERSON'], 'hình in lấy từ mã, không tải qua mạng');
  assert.match(source, /requestAnimationFrame\(\(\) => \{ opening = 0; setTimeout\(start\); \}\)/, 'trang hiện ra trước rồi mới dựng thẻ');
  assert.match(read('components/account-provider.tsx'), /useEffect\(\(\)=>\{if\(!a\.isMember\)preloadKeyTag\(\);\},\[a\.isMember\]\);/);
});

test('ảnh dự phòng của thẻ gọn nhẹ, đủ nét cho màn hình gấp ba, in được tên; đầu trang chừa thêm phần tai thỏ', () => {
  const size = file => { const data = readFileSync(new URL('../public/account-art/' + file, import.meta.url)), kb = data.length / 1024; assert.equal(data.toString('latin1', 0, 4) + data.toString('latin1', 8, 12), 'RIFFWEBP'); assert.equal(data.toString('latin1', 12, 16), 'VP8X'); assert.ok(data[20] & 16, file + ' phải có nền trong suốt'); return { kb, width: 1 + data.readUIntLE(24, 3), height: 1 + data.readUIntLE(27, 3) }; };
  const art = size('key-tag-v5.webp'), blank = size('key-tag-blank-v3.webp');
  assert.deepEqual([art.width, art.height, blank.width, blank.height], [169 * 3, 296 * 3, 76 * 3, 42 * 3]);
  assert.ok(art.kb < 70 && blank.kb < 8, [art, blank].map(item => item.kb.toFixed(0) + ' KB').join(', '));
  const box = rule('.key-art'), patch = rule('.key-blank'); assert.deepEqual([box.width, box.height, patch.width, patch.height], ['169px', '296px', '76px', '42px']);
  const frame = rule('.key-still'), room = parseFloat(rule('.key-swing').inset.split(' ')[3]); assert.equal(parseFloat(frame.width) - room, parseFloat(box.width)); assert.ok(room > 296 * Math.sin(7 * Math.PI / 180), 'thẻ nghiêng nhiều nhất cũng không chạm mép khung cắt');
  assert.match(css, /@media\(max-width:600px\) \{ \.brand-hero \{ min-height:calc\(244px \+ env\(safe-area-inset-top,0px\)\);.*?\.brand-hero\.has-tabs \{ min-height:calc\(314px \+ env\(safe-area-inset-top,0px\)\); \} \.brand-hero\.is-member \{ --sun-y:calc\(126px \+ env\(safe-area-inset-top,0px\)\); min-height:calc\(340px \+ env\(safe-area-inset-top,0px\)\); \}.*?\.key-stage \{ height:calc\(330px \+ env\(safe-area-inset-top,0px\)\); \} \.key-hook \{ top:calc\(50px \+ env\(safe-area-inset-top,0px\)\); \} \.key-still \{ top:calc\(env\(safe-area-inset-top,0px\) - 74px\); \}/);
  const still = name => renderToStaticMarkup(createElement(KeyTagStill, { name }));
  assert.match(still(), /<div class="key-swing"><img class="key-art" src="\/account-art\/key-tag-v5\.webp" alt="" width="169" height="296"[^>]*><\/div>$/); assert.doesNotMatch(still(''), /key-blank/);
  assert.match(still('Bảo Ngọc'), /<img class="key-blank" src="\/account-art\/key-tag-blank-v3\.webp"[^>]*><b>Bảo Ngọc<\/b>/); assert.match(still('Thảo Nguyên'), /<b class="is-long">Thảo Nguyên<\/b>/);
  // Thẻ chỉ ghi hai chữ cuối của tên đang gõ, và chỉ ở bước đặt tên.
  assert.match(read('components/account-panel.tsx'), /const tagName=a\.session\.kind==='unregistered'\?name\.trim\(\)\.split\(\/\\s\+\/\)\.slice\(-2\)\.join\(' '\):undefined;/); assert.match(read('components/account-panel.tsx'), /<KeyTag name=\{tagName\} side=\{tabbed\?registering\?'right':'left':undefined\}\/>/);
});

test('kiểu của hai trang nằm riêng một tệp, nạp ngay sau accounts.css ở cả ba bản dựng', () => {
  for (const file of ['app/layout.tsx', 'mobile/app-styles.ts', 'web-pages/app-styles.ts']) assert.match(read(file), /import ["'][./a-z]*\/accounts\.css["'];\s*import ["'][./a-z]*\/account-pages\.css["'];/, file);
  assert.doesNotMatch(read('app/accounts.css'), /\.(?:auth-|account-settings-group|account-surface \{|account-tabs|account-logout)/);
});
