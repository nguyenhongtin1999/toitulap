// Kho nền cho đầu trang Đăng nhập ở Quản trị nội dung, mục Trang đăng nhập, nhóm Đăng nhập. Nhóm Tài khoản kiểm tra ở account-backdrops.test.mjs.
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { mkdir, mkdtemp, rm } from 'node:fs/promises';
import test from 'node:test';
import { build } from 'esbuild';
import postcss from 'postcss';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';

const read = path => readFileSync(new URL('../' + path, import.meta.url), 'utf8');
const NAMES = { 623: 'Hoạ tiết chìa khoá', 627: 'Trống đồng', 631: 'Vịnh sớm', 637: 'Đầm sen', 640: 'Kẻ ca rô', 643: 'Đêm thả đèn', 645: 'Xuân hoa mai', 649: 'Oải hương', 650: 'Mây bông', 658: 'Kệ sách và mèo', 659: 'Thành phố buổi chiều', 662: 'Hoa văn logo' };
const WHITE = ['643', '645'], FOLDER = new URL('../public/auth-backdrops/', import.meta.url);
async function load(entry) {
  const runtime = new URL('../.sites-runtime/', import.meta.url);
  await mkdir(runtime, { recursive: true });
  const dir = await mkdtemp(new URL('auth-backdrops-', runtime));
  try {
    const outfile = dir + '/page.mjs';
    await build({ entryPoints: [new URL('../components/' + entry, import.meta.url).pathname], outfile, bundle: true, platform: 'node', format: 'esm', packages: 'external', jsx: 'automatic', loader: { '.css': 'empty' }, logLevel: 'warning' });
    return await import(outfile);
  } finally { await rm(dir, { recursive: true, force: true }); }
}
const { AUTH_BACKDROPS, BackdropPage, backdropArt } = await load('auth-backdrops.tsx'), { AuthPageLibrary } = await load('auth-page-library.tsx');
const noop = () => {}, data = Object.fromEntries(['onBack', 'onSubmit', 'onGoogle', 'onEmail', 'onPhone', 'onForgot', 'onRegister', 'onGuest'].map(name => [name, noop]));
const page = (backdrop, side, theme, head = false) => renderToStaticMarkup(createElement(BackdropPage, { backdrop, side, theme, head, data })).replaceAll('&quot;', '"');
const art = id => read('public' + backdropArt(id));
const light = hex => { const value = [1, 3, 5].map(at => parseInt(hex.slice(at, at + 2), 16) / 255).map(part => part <= .04045 ? part / 12.92 : ((part + .055) / 1.055) ** 2.4); return .2126 * value[0] + .7152 * value[1] + .0722 * value[2]; };
const ratio = (a, b) => { const [x, y] = [light(a), light(b)]; return (Math.max(x, y) + .05) / (Math.min(x, y) + .05); };

test('kho giữ đủ mười hai nền đã chọn, mỗi nền có ghi chú và số liệu để dùng lại', () => {
  assert.deepEqual(AUTH_BACKDROPS.map(backdrop => [backdrop.id, backdrop.name]), Object.entries(NAMES));
  for (const { id, note, dusk, shadow, shade, ink } of AUTH_BACKDROPS) {
    assert.ok(note.length > 30 && note.endsWith('.'), id); for (const colour of [dusk, shadow]) assert.match(colour, /^#[0-9a-f]{6}$/, id);
    // Bóng thẻ: lớp bóng vẽ sẵn ở mức gấp đôi, nên độ đậm không được quá 2. Nền đậm cần bóng đậm hơn hẳn mới thấy.
    assert.ok(shade >= .7 && shade <= 2, id); assert.equal(ink, WHITE.includes(id) ? 'white' : undefined, id); if (ink) assert.ok(shade > 1.5, id);
  }
});

test('hình nền là SVG phẳng, tự đủ, không bộ lọc hay chế độ hoà màu, đúng khung 414 × 380 có phần tai thỏ', () => {
  for (const { id } of AUTH_BACKDROPS) {
    const svg = art(id); assert.match(svg, /^<svg [^>]*width="414" height="380" viewBox="0 -66 414 380"/, id); assert.ok(svg.endsWith('</svg>'), id);
    assert.doesNotMatch(svg, /<(?:filter|script|text|image|foreignObject|style|animate)|mix-blend|on\w+=|href="(?!#)/, id);
    const ids = [...svg.matchAll(/ id="([^"]+)"/g)].map(found => found[1]); assert.equal(new Set(ids).size, ids.length, id);
    for (const [, name] of svg.matchAll(/(?:url\(|href=")#([^")]+)/g)) assert.ok(ids.includes(name), `${id} #${name}`);
  }
});

test('chữ trên nền đọc rõ ở cả hai giao diện: nền sáng chữ đậm, nền đậm chữ trắng', () => {
  const dim = (hex, by) => '#' + [1, 3, 5].map(at => Math.round(parseInt(hex.slice(at, at + 2), 16) * parseInt(by.slice(at, at + 2), 16) / 255).toString(16).padStart(2, '0')).join(''), full = hex => hex.length === 4 ? '#' + [...hex.slice(1)].map(digit => digit + digit).join('') : hex;
  for (const { id, dusk, ink } of AUTH_BACKDROPS) {
    const svg = art(id), base = svg.match(/<rect[^>]* fill="url\(#([^)]+)\)"/)?.[1] ?? svg.match(/fill="url\(#([^)]+)\)"[^>]*d="M-10[ -]/)?.[1]; assert.ok(base, id);
    const stops = [...svg.match(new RegExp(`<(linear|radial)Gradient id="${base}".*?</\\1Gradient>`, 's'))[0].matchAll(/stop-color="(#[0-9a-f]{3,6})"/g)].map(found => full(found[1])); assert.ok(stops.length >= 3, id);
    for (const stop of stops.flatMap(colour => [colour, dim(colour, dusk)])) assert.ok(ratio(ink ? '#ffffff' : '#4a3d05', stop) >= 4.5, `${id} trên ${stop}`);
  }
});

test('trang mẫu gắn đúng hình, đúng bên đang chọn; giao diện tối nhân thêm một màu; không có ô nhập thật', () => {
  const words = html => html.replace(/<[^>]+>/g, '|').replace(/\|+/g, '|').replaceAll('\n', ' ');
  for (const backdrop of AUTH_BACKDROPS) {
    const { id, dusk, shadow, shade, ink } = backdrop, sign = page(backdrop, 'signin', 'light'), up = page(backdrop, 'signup', 'light'), dark = page(backdrop, 'signin', 'dark'), url = `url("/auth-backdrops/${id}-v1.svg")`;
    assert.ok(sign.startsWith(`<section class="ap apb" data-theme="light"${ink ? ' data-ink="white"' : ''} aria-label="Trang Đăng nhập"><header class="apb-hero" style="background-image:${url}">`), id);
    assert.ok(up.startsWith('<section class="ap apb"') && up.includes('aria-label="Trang Đăng ký"') && up.includes(`style="background-image:${url}"`), id);
    assert.ok(dark.includes(`data-theme="dark"`) && dark.includes(`style="background-image:linear-gradient(${dusk},${dusk}),${url}"`), id);
    assert.ok(sign.includes(`<i class="apb-shade" style="background:${shadow};opacity:${shade / 2}`), id); assert.match(sign, /<img class="apb-tag" src="\/auth-backdrops\/key-tag-v1\.webp" alt="" width="169" height="296"/); assert.match(sign, /<svg class="apb-logo"[^>]*aria-label="Tôi Tự Lập">/);
    for (const label of ['|Chào mừng bạn trở lại|Mở cửa vào không gian của riêng bạn.|', '|Đăng nhập|Đã có tài khoản|', '|Đăng ký|Lần đầu đến đây|', '|Quên mật khẩu?|']) assert.ok(words(sign).includes(label), id + label);
    for (const label of ['|Bắt đầu theo cách bạn|Nhận chìa khoá không gian của riêng bạn.|', '|Tên hiển thị|', '|Tạo tài khoản|']) assert.ok(words(up).includes(label), id + label);
    assert.deepEqual([...sign.matchAll(/aria-pressed="(\w+)"><span>/g)].map(found => found[1]), ['true', 'false']); assert.deepEqual([...up.matchAll(/aria-pressed="(\w+)"><span>/g)].map(found => found[1]), ['false', 'true']); assert.match(up, /class="apb-sheet is-right"/);
    // Hình nhỏ trong danh sách chỉ cần đầu trang và hai thẻ.
    assert.doesNotMatch(page(backdrop, 'signin', 'light', true), /ap-google|ap-cta|ap-guest/); assert.doesNotMatch(sign + up, /<(?:input|form|textarea)\b/);
  }
});

test('nhóm Đăng nhập mở sẵn trong mục Trang đăng nhập, có nút đổi sáng tối và mở xem đúng cỡ; bên cạnh là tám nền Tài khoản và hai mươi mẫu cả trang', () => {
  const html = renderToStaticMarkup(createElement(AuthPageLibrary)), library = read('components/auth-page-library.tsx'), frame = read('app/auth-page-library.css');
  const pick = (on, label, count) => `<button type="button" aria-pressed="${on}"><strong>${label}</strong> <small>${count}</small></button>`;
  assert.ok(html.includes(`<div class="acl-seg apl-groups" role="group" aria-label="Nhóm mẫu">${pick(true, 'Đăng nhập', '12 nền')}${pick(false, 'Tài khoản', '8 nền')}${pick(false, 'Cả trang', '20 mẫu')}</div><div class="acl-seg" role="group" aria-label="Giao diện xem trước">`));
  assert.equal(html.match(/<section class="apl-back"/g).length, 12); assert.doesNotMatch(html, /apl-design/); assert.equal(html.match(/<div class="apl-stage is-head is-signin">/g).length, 12);
  for (const [id, name] of Object.entries(NAMES)) { assert.ok(html.includes(`aria-label="Xem đúng cỡ nền ${id}, ${name}"`), id); assert.ok(html.replaceAll('<!-- -->', '').includes(`<h2 id="apl-back-${id}"><b>${id}</b> ${name}</h2>`), id); }
  // Khung xem đúng cỡ dùng chung cho ba nhóm; chỉ hai nhóm nền có nút đổi sáng, tối.
  assert.match(library, /onTheme=\{backdrops \? setTheme : undefined\}/); assert.match(library, /aria-label=\{theme === "dark" \? "Xem giao diện sáng" : "Xem giao diện tối"\}/); assert.match(library, /backdrops = group !== "pages";/); assert.match(library, /<PageViewer shelf=\{shelf\}/);
  assert.match(frame, /\.apl-grid \{ display:grid; grid-template-columns:repeat\(auto-fill,minmax\(min\(calc\(50% - 7px\),250px\),1fr\)\);/, 'điện thoại luôn hai cột');
});

test('kho nền chỉ tải khi người quản trị mở mục; tệp nào cũng được dùng và đủ nhẹ; đầu trang mẫu đúng cỡ trang đang chạy', () => {
  const files = readdirSync(FOLDER).sort(); assert.deepEqual(files, [...Object.keys(NAMES).map(id => `${id}-v1.svg`), 'key-tag-shadow-v1.webp', 'key-tag-v1.webp']);
  const sizes = files.map(name => statSync(new URL(name, FOLDER)).size); assert.ok(Math.max(...sizes) < 80_000 && sizes.reduce((sum, size) => sum + size, 0) < 300_000, sizes.join(' '));
  const users = readdirSync(new URL('../components/', import.meta.url)).filter(name => name.endsWith('.tsx') && /["'`][./]*\/auth-backdrops/.test(read('components/' + name))); assert.deepEqual(users.sort(), ['account-backdrops.tsx', 'auth-backdrops.tsx', 'auth-page-library.tsx']);
  for (const path of ['app/layout.tsx', 'app/page.tsx', 'app/account-pages.css', 'app/quan-tri/noi-dung/page.tsx', 'web-pages/app-styles.ts', 'mobile/app-styles.ts']) assert.doesNotMatch(read(path), /auth-backdrops/, path);
  assert.deepEqual([...new Set([...read('components/auth-backdrops.tsx').matchAll(/[\w.+-]+@[\w-]+\.[\w.]+/g)].map(found => found[0]))], ['ban@example.com']);
  const sheet = postcss.parse(read('app/auth-backdrops.css')), live = read('app/account-pages.css'); sheet.walkRules(rule => { for (const selector of rule.selectors) assert.match(selector, /^\.ap(?:\.apb| \.apb-| \.is-right \.apb-)/, selector); });
  const rule = selector => { const found = []; sheet.walkRules(node => { if (node.selector === selector) found.push(node); }); assert.equal(found.length, 1, selector); return Object.fromEntries(found[0].nodes.filter(node => node.type === 'decl').map(node => [node.prop, node.value])); };
  assert.match(live, new RegExp(`\\.brand-hero\\.has-tabs \\{ min-height:${rule('.ap .apb-hero').height}; \\}`)); assert.match(live, new RegExp(`\\.auth-logo \\{ display:block; width:${rule('.ap .apb-logo').width};`)); assert.match(live, new RegExp(`\\.brand-hero h1 \\{[^}]*,${rule('.ap .apb-hero h1')['font-size']}\\);`)); assert.match(live, new RegExp(`\\.account-surface\\.has-tabs \\{ margin-top:${rule('.ap .apb-sheet')['margin-top']};`)); assert.match(live, new RegExp(`\\.auth-tabs \\{[^}]*height:${rule('.ap .apb-tabs').height};`));
  assert.equal(rule('.ap.apb[data-theme=dark] .apb-hero')['background-blend-mode'], 'multiply,normal');
});
