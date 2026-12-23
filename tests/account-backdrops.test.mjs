// Kho nền cho đầu trang Tài khoản ở Quản trị nội dung, mục Trang đăng nhập, nhóm Tài khoản.
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { mkdir, mkdtemp, rm } from 'node:fs/promises';
import test from 'node:test';
import { build } from 'esbuild';
import { parseHTML } from 'linkedom';
import postcss from 'postcss';
import { act, createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';

const read = path => readFileSync(new URL('../' + path, import.meta.url), 'utf8');
const NAMES = { 678: 'Đêm trăng rằm', 680: 'Phố lồng đèn', 684: 'Mèo trên kệ', 685: 'Vườn hướng dương', 687: 'Mai đào', 688: 'Đầm sen', 691: 'Đồi oải hương', 692: 'Cây cầu chiều' };
const FOLDER = new URL('../public/account-backdrops/', import.meta.url), sheet = postcss.parse(read('app/account-backdrops.css'));
async function load(entry) {
  const runtime = new URL('../.sites-runtime/', import.meta.url);
  await mkdir(runtime, { recursive: true });
  const dir = await mkdtemp(new URL('account-backdrops-', runtime));
  try {
    const outfile = dir + '/page.mjs';
    await build({ entryPoints: [new URL('../components/' + entry, import.meta.url).pathname], outfile, bundle: true, platform: 'node', format: 'esm', packages: 'external', jsx: 'automatic', loader: { '.css': 'empty' }, logLevel: 'warning' });
    return await import(outfile);
  } finally { await rm(dir, { recursive: true, force: true }); }
}
const { ACCOUNT_BACKDROPS, AccountBackdropPage, accountBackdropArt } = await load('account-backdrops.tsx');
const noop = () => {}, data = { ...Object.fromEntries(['onBack', 'onProfile', 'onSaved', 'onData', 'onExport', 'onLogout'].map(name => [name, noop])), name: 'Nguyễn Minh An', contact: 'ban@example.com', provider: 'Google', joined: '21/10/2026', status: 'Đã đồng bộ', admin: false, avatar: createElement('svg', { id: 'photo' }) };
const page = (backdrop, over = {}, more = {}) => renderToStaticMarkup(createElement(AccountBackdropPage, { backdrop, theme: 'light', data: { ...data, ...more }, ...over })).replaceAll('&quot;', '"');
const art = id => read('public' + accountBackdropArt(id)), by = id => ACCOUNT_BACKDROPS.find(backdrop => backdrop.id === id);
const rule = (selector, from = sheet) => { const found = []; from.walkRules(node => { if (node.parent.type === 'root' && node.selector === selector) found.push(node); }); assert.equal(found.length, 1, selector); return Object.fromEntries(found[0].nodes.filter(node => node.type === 'decl').map(node => [node.prop, node.value])); };
const full = hex => hex.length === 4 ? '#' + [...hex.slice(1)].map(digit => digit + digit).join('') : hex;
const light = hex => { const value = [1, 3, 5].map(at => parseInt(full(hex).slice(at, at + 2), 16) / 255).map(part => part <= .04045 ? part / 12.92 : ((part + .055) / 1.055) ** 2.4); return .2126 * value[0] + .7152 * value[1] + .0722 * value[2]; };
const ratio = (a, b) => { const [x, y] = [light(a), light(b)]; return (Math.max(x, y) + .05) / (Math.min(x, y) + .05); };

test('kho giữ đủ tám nền trang Tài khoản đã chọn, đúng tên, có ghi chú và số liệu để dùng lại', () => {
  assert.deepEqual(ACCOUNT_BACKDROPS.map(backdrop => [backdrop.id, backdrop.name]), Object.entries(NAMES));
  for (const { id, note, dusk, tall, ink, tail } of ACCOUNT_BACKDROPS) {
    assert.ok(note.length > 30 && note.endsWith('.'), id); assert.match(dusk, /^#[0-9a-f]{6}$/, id);
    assert.deepEqual([tall, ink, tail], [id === '678' || undefined, id === '678' ? 'white' : undefined, id === '684' || undefined], id);
  }
});

test('hình nền là SVG phẳng, tự đủ, không bộ lọc hay chế độ hoà màu, vừa khung đầu trang và có phần tai thỏ', () => {
  for (const { id, tall } of ACCOUNT_BACKDROPS) {
    const svg = art(id), height = tall ? 402 : 250; assert.ok(svg.startsWith('<svg ') && svg.endsWith('</svg>'), id); assert.match(svg, new RegExp(`^<svg [^>]*width="414" height="${height}" viewBox="0 -66 414 ${height}"`), id);
    assert.equal(rule(tall ? '.ap.aab[data-tall] .aab-hero' : '.ap .aab-hero')['background-size'], `414px ${height}px`, id);
    assert.doesNotMatch(svg, /<(?:filter|script|text|image|foreignObject|style|animate)|mix-blend|\bon\w+=|href="(?!#)/, id);
    const ids = [...svg.matchAll(/ id="([^"]+)"/g)].map(found => found[1]); assert.equal(new Set(ids).size, ids.length, id);
    for (const [, name] of svg.matchAll(/(?:url\(|href=")#([^")]+)/g)) assert.ok(ids.includes(name), `${id} #${name}`);
  }
  assert.equal(rule('.ap .aab-hero')['background-position'], 'center -66px'); assert.equal(rule('.ap.aab[data-theme=dark] .aab-hero')['background-blend-mode'], 'multiply,normal');
});

test('chữ đọc rõ ở cả hai giao diện: trên hình, trên tấm trắng, trong hai nhãn và ba dòng', () => {
  const dim = (hex, shade) => '#' + [1, 3, 5].map(at => Math.round(parseInt(full(hex).slice(at, at + 2), 16) * parseInt(shade.slice(at, at + 2), 16) / 255).toString(16).padStart(2, '0')).join('');
  const day = rule('.ap.aab'), night = { ...day, ...rule('.ap.aab[data-theme=dark]') }, white = rule('.ap.aab[data-ink=white]');
  for (const { id, dusk, ink } of ACCOUNT_BACKDROPS) {
    const svg = art(id), base = svg.match(/<rect[^>]* fill="url\(#([^)]+)\)"/)[1], stops = [...svg.match(new RegExp(`<(linear|radial)Gradient id="${base}".*?</\\1Gradient>`, 's'))[0].matchAll(/stop-color="(#[0-9a-f]{3,6})"/g)].map(found => found[1]); assert.ok(stops.length >= 3, id);
    for (const stop of stops.flatMap(colour => [full(colour), dim(colour, dusk)])) for (const text of ink ? [white['--aab-top'], white['--aab-name'], white['--aab-contact']] : [day['--aab-top']]) assert.ok(ratio(text, stop) >= 4.5, `${id}: ${text} trên ${stop}`);
  }
  const base = rule('.ap', postcss.parse(read('app/auth-page-designs.css')));
  for (const [theme, token] of [['sáng', { ...base, ...day }], ['tối', { ...base, ...night }], ['nền đậm', { ...night, ...white }]]) {
    for (const [text, paper] of [['--ap-ink', '--aab-page'], ['--ap-sub', '--aab-page'], ['--ap-sub', '--aab-raise'], ['--aab-red', '--aab-raise'], ['--ap-ink', '--aab-facts'], ['--aab-facts-ink', '--aab-facts'], ...['chip', 'ok'].map(name => [`--aab-${name}-ink`, `--aab-${name}`])]) assert.ok(ratio(token[text], token[paper]) >= 4.5, `${theme}: ${text} trên ${paper} = ${ratio(token[text], token[paper]).toFixed(2)}`);
  }
  // Ba ô biểu tượng: ban ngày nền nhạt một màu, giao diện tối chuyển màu tươi. Nét luôn rõ hơn mức 3:1 dành cho hình.
  for (const token of [day, night]) for (const name of ['gold', 'pink', 'sky']) for (const paper of token['--aab-' + name].match(/#[0-9a-f]{6}/g)) assert.ok(ratio(token[`--aab-${name}-ink`], paper) >= (paper === token['--aab-' + name] ? 4.5 : 2.6), `${name} trên ${paper}`);
  // Hai bộ chọn mạnh bằng nhau nên phần nền đậm phải đứng sau giao diện tối.
  const css = read('app/account-backdrops.css'); assert.ok(css.indexOf('.ap.aab[data-ink=white] {') > css.indexOf('.ap.aab[data-theme=dark] {'));
});

test('trang mẫu gắn đúng hình; đủ ảnh hoặc chữ cái tên, hai nhãn, ba dòng, ô thông tin và hai nút; chỉ 684 có đuôi mèo', () => {
  const words = html => html.replace(/<[^>]+>/g, '|').replace(/\|+/g, '|');
  for (const backdrop of ACCOUNT_BACKDROPS) {
    const { id, dusk, tall, ink, tail } = backdrop, html = page(backdrop), url = `url("/account-backdrops/${id}-v1.svg")`;
    assert.ok(html.startsWith(`<section class="ap aab" data-theme="light"${ink ? ' data-ink="white"' : ''}${tall ? ' data-tall="true"' : ''} aria-label="Trang Tài khoản"><header class="aab-hero" style="background-image:${url}">`), id);
    assert.ok(page(backdrop, { theme: 'dark' }).includes(`style="background-image:linear-gradient(${dusk},${dusk}),${url}"`), id); assert.equal(html.includes('class="aab-tail"'), Boolean(tail), id);
    assert.equal(words(html), '|Tài khoản|MA|Nguyễn Minh An|ban@example.com|Thành viên|Đã đồng bộ|Hồ sơ cá nhân|Tên, avatar và giới thiệu|Nội dung đã lưu|Tiếp tục những điều bạn quan tâm|Dữ liệu của tôi|Quản lý và xuất dữ liệu|Đăng nhập bằng|Google|Tham gia|21/10/2026|Tải bản dự phòng|Đăng xuất|Hồ sơ và dữ liệu riêng theo tài khoản|', id);
    // Hình nhỏ trong danh sách dừng ngay dưới hai nhãn.
    assert.equal(words(page(backdrop, { head: true })), '|Tài khoản|MA|Nguyễn Minh An|ban@example.com|Thành viên|Đã đồng bộ|', id); assert.doesNotMatch(html, /<(?:input|form|textarea)\b/);
  }
  assert.match(page(by('680'), { photo: true }), /<span class="aab-photo"><span><svg id="photo"><\/svg><\/span><\/span>/); assert.match(page(by('680'), {}, { name: '' }), /<span class="aab-photo"><span><svg[^>]*lucide-user-round/);
  assert.match(page(by('680'), {}, { admin: true }), /<span class="ap-chip ap-chip-admin"><svg.*?<\/svg>Admin<\/span>/s);
});

test('nhóm Tài khoản mở từ nút chọn nhóm, đổi được sáng tối, xem đúng cỡ khi chưa có và khi đã có ảnh', async () => {
  const { window, document } = parseHTML('<html><body><div id="root"></div></body></html>'); Object.assign(globalThis, { window, document, HTMLElement: window.HTMLElement, IS_REACT_ACT_ENVIRONMENT: true, ResizeObserver: class { observe() {} disconnect() {} } });
  window.HTMLElement.prototype.showModal = function () { this.setAttribute('open', ''); }; window.HTMLElement.prototype.focus = noop;
  const { createRoot } = await import('react-dom/client'), { AuthPageLibrary } = await load('auth-page-library.tsx'), root = createRoot(document.getElementById('root'));
  const all = selector => [...document.querySelectorAll(selector)], click = node => act(async () => { assert.ok(node); node.dispatchEvent(new window.Event('click', { bubbles: true })); }), pressed = selector => all(selector).filter(node => node.getAttribute('aria-pressed') === 'true').map(node => node.textContent), press = label => click(all('.apl-groups button,.acl-seg button,.apl-view-seg button').find(node => node.textContent.trim() === label));
  await act(async () => root.render(createElement(AuthPageLibrary))); assert.equal(all('.apl-back').length, 12); assert.equal(all('.aab').length, 0);
  await press('Tài khoản 8 nền'); assert.deepEqual(pressed('.apl-groups button'), ['Tài khoản 8 nền']); assert.deepEqual(all('.apl-back h2').map(node => node.textContent), Object.entries(NAMES).map(([id, name]) => `${id} ${name}`)); assert.equal(all('.apl-stage.is-head.is-account>.apl-canvas[inert]>.aab').length, 8);
  assert.match(document.querySelector('.apl-hint').textContent, /khi chưa có và khi đã có ảnh đại diện\.$/); assert.deepEqual(all('.apl-open').map(node => node.getAttribute('aria-label')), Object.entries(NAMES).map(([id, name]) => `Xem đúng cỡ nền ${id}, ${name}`));
  await press('Tối'); assert.ok(all('.aab').every(node => node.getAttribute('data-theme') === 'dark'));
  await click(all('.apl-open')[2]); assert.equal(document.querySelector('#apl-view-title').textContent, 'Mẫu 684 · Mèo trên kệ'); assert.deepEqual(all('.apl-view .aab-photo').map(node => node.textContent), ['MA', '']); assert.deepEqual(pressed('.apl-view-seg button'), ['Chưa có ảnh']); assert.equal(all('.apl-view .aab-tail').length, 2);
  await press('Có ảnh'); assert.deepEqual(all('.apl-view-pages>div').map(node => node.hasAttribute('data-shown')), [false, true]); await click(document.querySelector('.apl-view-theme')); assert.ok(all('.apl-view .aab').every(node => node.getAttribute('data-theme') === 'light'));
  await click(document.querySelector('[aria-label="Mẫu sau"]')); assert.equal(document.querySelector('#apl-view-title').textContent, 'Mẫu 685 · Vườn hướng dương');
  await press('Cả trang 20 mẫu'); assert.equal(all('.apl-design').length, 20); assert.equal(all('.apl-back').length, 0); await act(async () => root.unmount());
});

test('kho nền chỉ tải khi người quản trị mở mục, đủ nhẹ; phần dưới giữ đúng kiểu của trang đang chạy', () => {
  const files = readdirSync(FOLDER).sort(), sizes = files.map(name => statSync(new URL(name, FOLDER)).size); assert.deepEqual(files, Object.keys(NAMES).map(id => `${id}-v1.svg`)); assert.ok(Math.max(...sizes) < 40_000 && sizes.reduce((sum, size) => sum + size, 0) < 140_000, sizes.join(' '));
  const users = readdirSync(new URL('../components/', import.meta.url)).filter(name => name.endsWith('.tsx') && /["'`][./]*\/account-backdrops/.test(read('components/' + name))); assert.deepEqual(users.sort(), ['account-backdrops.tsx', 'auth-page-library.tsx']);
  for (const path of ['app/layout.tsx', 'app/page.tsx', 'app/account-pages.css', 'app/quan-tri/noi-dung/page.tsx', 'web-pages/app-styles.ts', 'mobile/app-styles.ts']) assert.doesNotMatch(read(path), /account-backdrops/, path);
  sheet.walkRules(node => { for (const selector of node.selectors) assert.match(selector, /^\.ap(?:\.aab| \.aab-)/, selector); });
  const live = postcss.parse(read('app/account-pages.css')), dark = ':is(.iphone-shell[data-theme=dark],html[data-theme=dark] .iphone-shell) ', same = (mine, theirs, names) => { const [a, b] = [rule(mine), rule(theirs, live)]; for (const name of names) assert.equal(a[name], b[name], `${mine} ${name}`); };
  same('.ap .aab-rows', '.account-settings-group', ['border-radius', 'overflow']); same('.ap .aab-rows .ap-row', '.account-settings-group>button', ['min-height', 'padding']); same('.ap .aab-facts', '.member-facts', ['grid-template-columns', 'margin', 'padding', 'border-radius']); same('.ap .aab-facts dt', '.member-facts dt', ['font-size']); same('.ap .aab-facts dd', '.member-facts dd', ['font-size', 'font-weight']);
  same('.ap .aab-actions', '.member-actions', ['grid-template-columns', 'gap']); same('.ap .aab-actions button', '.auth-page .member-actions .account-secondary', ['gap', 'min-height', 'padding', 'font-size']); same('.ap .aab-foot', '.member-foot', ['gap', 'margin-top', 'font-size']);
  const day = rule('.ap.aab'), night = rule('.ap.aab[data-theme=dark]'), pair = (token, name) => [token[`--aab-${name}`], token[`--aab-${name}-ink`]], colours = (selector, from = live) => { const { background, color } = rule(selector, from); return [background, color]; };
  for (const [name, tone] of [['gold', 'is-sun'], ['pink', 'is-pink'], ['sky', 'is-sky']]) assert.deepEqual(pair(day, name), colours('.account-settings-group .' + tone), name); assert.deepEqual(pair(day, 'chip'), colours('.member-chip.is-basic')); assert.deepEqual(pair(day, 'ok'), colours('.member-chip.is-ok'));
  for (const [name, tone] of [['gold', 'is-sun'], ['pink', 'is-pink'], ['sky', 'is-sky']]) assert.deepEqual(pair(night, name), colours(dark + '.account-settings-group .' + tone), name);
  for (const [mine, theirs] of [['--aab-page', '--ap-page'], ['--aab-raise', '--ap-raise'], ['--ap-line', '--ap-line'], ['--ap-sub', '--ap-sub'], ['--aab-red', '--ap-red']]) assert.equal(night[mine], rule(dark + '.auth-page', live)[theirs], mine);
  assert.deepEqual([day['--aab-facts'], night['--aab-facts']], [rule('.member-facts', live).background, rule(dark + '.member-facts', live).background]);
});
