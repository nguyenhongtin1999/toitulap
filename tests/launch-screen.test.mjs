// Màn hình khởi động "Nắng dâng đầy chữ": khung hình đầu do máy chủ vẽ, màu trùng nhau ở mọi nơi, ảnh mở app của iPhone, Android, và trình tự vào app.
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { mkdir, mkdtemp, rm } from 'node:fs/promises';
import test from 'node:test';
import { build } from 'esbuild';
import { parseHTML } from 'linkedom';
import postcss from 'postcss';
import { act, createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { launchPixels, readPng } from '../scripts/build-launch-images.mjs';
import { LAUNCH_BASE, LAUNCH_SCREENS, launchImages, whenAppShown } from '../lib/launch-theme.ts';

const read = path => readFileSync(new URL('../' + path, import.meta.url), 'utf8');
async function load(entry) {
  const runtime = new URL('../.sites-runtime/', import.meta.url); await mkdir(runtime, { recursive: true });
  const dir = await mkdtemp(new URL('launch-screen-', runtime));
  try {
    const outfile = dir + '/page.mjs';
    await build({ entryPoints: [new URL('../components/' + entry, import.meta.url).pathname], outfile, bundle: true, platform: 'node', format: 'esm', packages: 'external', jsx: 'automatic', logLevel: 'warning' });
    return await import(outfile);
  } finally { await rm(dir, { recursive: true, force: true }); }
}
const { LaunchScreen, LAUNCH_PIECES, LAUNCH_MOULD } = await load('launch-screen.tsx'), { WORDMARK } = await load('brand-wordmark.tsx');
const css = read('app/launch-screen.css'), sheet = postcss.parse(css), SHELLS = ['app/layout.tsx', 'web-pages/index.html', 'mobile/index.html'].map(read);
const DARK = 'html:is([data-launch~=dark],[data-theme=dark]:not([data-launch]))';
const rule = selector => { const found = {}; sheet.walkRules(node => { if (node.selector === selector && node.parent.type === 'root') node.walkDecls(line => { found[line.prop] = line.value; }); }); return found; };
const light = hex => { const value = [1, 3, 5].map(at => parseInt(hex.slice(at, at + 2), 16) / 255).map(part => part <= .04045 ? part / 12.92 : ((part + .055) / 1.055) ** 2.4); return .2126 * value[0] + .7152 * value[1] + .0722 * value[2]; };
const ratio = (a, b) => { const [x, y] = [light(a), light(b)]; return (Math.max(x, y) + .05) / (Math.min(x, y) + .05); };
const noop = () => {}, props = { waiting: true, error: '', onRetry: async () => {}, onGuest: noop };

test('khung hình đầu do máy chủ vẽ sẵn: tên app, mực màu đang dâng, lời báo cho trình đọc màn hình, chưa có bảng báo', () => {
  const html = renderToStaticMarkup(createElement(LaunchScreen, props));
  assert.match(html, /^<div class="os-page launch" data-phase="show">/); assert.match(html, /<p class="launch-status" role="status">Đang mở không gian của bạn…<\/p>/);
  assert.match(html, /<div class="launch-art" aria-hidden="true">/); assert.doesNotMatch(html, /launch-help|<img|mascot|<button/);
  for (const [name, count] of [['launch-sheet is-', 3], ['launch-ghost', 12], ['launch-wave', 2], ['launch-solid launch-hat', 2], ['launch-drop', 18]]) assert.equal(html.split(`class="${name}`).length - 1, count, name);
  assert.ok(html.length < 26_000, `khung đầu nặng ${html.length} ký tự`);
});

test('mười hai mảnh ghép lại đúng bằng logo chữ; khuôn cắt giữ nguyên cờ của nét tròn để trình duyệt đọc được', () => {
  assert.equal(LAUNCH_PIECES.length, 12); assert.deepEqual(LAUNCH_PIECES.join('').split('M').slice(1).sort(), WORDMARK.split('M').slice(1).sort());
  // Mỗi dấu nặng là hai nửa vòng tròn, mỗi nửa bảy số: hai bán kính, góc, hai cờ, điểm tới.
  const halves = [...LAUNCH_MOULD.matchAll(/a([^A-Za-z]+)/g)].map(match => match[1].trim().split(/\s+/)); assert.deepEqual(halves.map(numbers => numbers.length), [7, 7, 7, 7]);
  for (const half of halves) { assert.equal(half[0], half[1]); assert.match(half.slice(2, 5).join(' '), /^0 [01] [01]$/); }
  const points = LAUNCH_MOULD.replace(/a[^Z]*/g, '').match(/-?\d+(?:\.\d+)?/g).map(Number); assert.ok(Math.max(...points) <= 292 && Math.min(...points) >= -.5, 'nằm trọn trong khung 292 điểm');
});

test('màu nền lúc mở app trùng nhau ở trang web, thanh trạng thái, ảnh iPhone và Android', () => {
  assert.equal(rule('.launch')['--launch-base'], LAUNCH_BASE.light.toLowerCase()); assert.equal(rule(`${DARK} .launch`)['--launch-base'], LAUNCH_BASE.dark.toLowerCase());
  const scripts = SHELLS.map(shell => shell.match(/try\{var m=localStorage[^`<]*catch\(e\)\{\}/)[0]); assert.equal(new Set(scripts).size, 1, 'ba khung trang dùng chung một đoạn mã đầu trang');
  assert.match(scripts[0], /^try\{var m=localStorage\.getItem\("ttl-device-appearance"\)\|\|localStorage\.getItem\("ttl-os-appearance"\)\|\|"light";/);
  assert.ok(scripts[0].includes(`t.id="launch-tint";t.name="theme-color";t.content=d?"${LAUNCH_BASE.dark}":"${LAUNCH_BASE.light}";document.head.prepend(t)`));
  for (const shell of SHELLS.slice(1)) assert.ok(shell.includes(`<style>#root:empty{position:fixed;inset:0;background:${LAUNCH_BASE.light.toLowerCase()}}html[data-launch~=dark] #root:empty{background:${LAUNCH_BASE.dark.toLowerCase()}}</style>`));
  const android = 'mobile/android/app/src/main/', styles = read(android + 'res/values/styles.xml');
  for (const [folder, colour] of [['values', LAUNCH_BASE.light], ['values-night', LAUNCH_BASE.dark]]) {
    const file = read(`${android}res/${folder}/launch_colors.xml`); assert.match(file, new RegExp(`<color name="launch_background">${colour}</color>`)); assert.match(file, /<color name="app_background">#[0-9A-F]{6}</);
    // Ghi chú trong XML không được chứa hai gạch nối liền nhau, nếu không bản Android sẽ không dựng được.
    for (const [, note] of (file + styles).matchAll(/<!--(.*?)-->/gs)) assert.doesNotMatch(note, /--/, folder);
  }
  assert.match(styles, /windowSplashScreenBackground">@color\/launch_background</); assert.match(styles, /windowSplashScreenAnimatedIcon">@android:color\/transparent</); assert.doesNotMatch(styles, /@drawable\/splash|windowBackground/);
  assert.match(read(android + 'java/toitulap/app/MainActivity.java'), /setBackgroundColor\(getColor\(R\.color\.launch_background\)\)/);
});

test('đoạn mã đầu trang: đặt sáng tối và giảm chuyển động trước khung hình đầu, theo máy rồi mới theo cài đặt cũ', () => {
  const script = SHELLS[1].match(/try\{var m=localStorage[^`<]*catch\(e\)\{\}/)[0];
  const run = (saved, system = false) => {
    const { document } = parseHTML('<html><head></head><body></body></html>'), root = document.documentElement;
    new Function('localStorage', 'document', 'matchMedia', script)({ getItem: key => saved[key] ?? null }, document, () => ({ matches: system }));
    return [root.dataset.theme, root.dataset.launch, document.getElementById('launch-tint').getAttribute('content')];
  };
  const DAY = ['light', 'light', LAUNCH_BASE.light], NIGHT = ['dark', 'dark', LAUNCH_BASE.dark];
  assert.deepEqual(run({}), DAY); assert.deepEqual(run({}, true), DAY); assert.deepEqual(run({ 'ttl-os-appearance': 'dark' }), NIGHT);
  assert.deepEqual(run({ 'ttl-device-appearance': 'dark', 'ttl-os-appearance': 'light' }), NIGHT); assert.deepEqual(run({ 'ttl-device-appearance': 'light', 'ttl-os-appearance': 'dark' }), DAY);
  assert.deepEqual(run({ 'ttl-device-appearance': 'auto' }, true), NIGHT); assert.deepEqual(run({ 'ttl-device-appearance': 'auto' }), DAY);
  assert.equal(run({ 'ttl-device-appearance': 'dark', 'ttl-device-reduce-motion': 'true' })[1], 'dark calm');
  const page = read('app/page.tsx'); assert.match(page, /rememberAppearance\(appearanceMode, isDarkAppearance\);\n {2}\}, \[appearanceMode, hydrated, isDarkAppearance\]\);/);
  assert.doesNotMatch(read('mobile/main.tsx'), /dataset\.theme/, 'app Android dùng chung đoạn mã đầu trang');
});

test('ảnh mở app của iPhone: đủ cỡ máy, đúng kích thước, vẽ đúng khung hình đầu', () => {
  const images = launchImages(), guest = [...SHELLS[1].matchAll(/<link rel="apple-touch-startup-image" href="%BASE_URL%([^"]+)" media="([^"]+)" \/>/g)].map(([, url, media]) => ({ url: '/' + url, media }));
  assert.deepEqual(guest, images); assert.match(SHELLS[0], /startupImage: launchImages\(\)/); assert.equal(new Set(images.map(image => image.media)).size, LAUNCH_SCREENS.length);
  const folder = new URL('../public/launch/', import.meta.url); assert.equal(readdirSync(folder).length, LAUNCH_SCREENS.length * 2);
  for (const theme of ['light', 'dark']) for (const [width, height, scale] of LAUNCH_SCREENS) {
    const saved = readPng(readFileSync(new URL(`${theme}-${width * scale}x${height * scale}.png`, folder))), drawn = launchPixels(width, height, scale, theme);
    assert.deepEqual([saved.wide, saved.high, String(saved.palette)], [width * scale, height * scale, String(drawn.palette)]); assert.ok(saved.pixels.equals(drawn.pixels), `${theme} ${width}×${height}`);
  }
});

test('chuyển động nhẹ máy: chỉ dời, phóng và mờ; bật giảm chuyển động thì mọi thứ đứng yên', () => {
  const frames = {}; sheet.walkAtRules('keyframes', node => { frames[node.params] = node; node.walkDecls(line => assert.match(line.prop, /^(?:transform|opacity|animation-timing-function)$/, `${node.params}: ${line.prop}`)); });
  const used = new Set(); sheet.walkDecls(/^animation$/, line => { for (const name of line.value.match(/launch-[a-z-]+/g) ?? []) used.add(name); }); assert.deepEqual([...used].sort(), Object.keys(frames).sort());
  sheet.walkDecls('transition', line => { if (!/none/.test(line.value)) for (const name of line.value.match(/(?:^|,)([a-z]+) /g) ?? []) assert.match(name, /transform|opacity/); });
  // Hai nơi bật giảm chuyển động (cài đặt trong app, cài đặt của máy) phải cho cùng một kết quả.
  const calm = 'html:is([data-launch~=calm],[data-reduce-motion=true])', inApp = {}, bySystem = {};
  sheet.walkRules(node => { const media = node.parent.type === 'atrule' && node.parent.name === 'media' && /reduced-motion/.test(node.parent.params); if (!media && !node.selector.startsWith(calm)) return; const name = node.selector.replace(calm + ' ', '').replace(/^:is\((.*)\)$/, '$1'); (media ? bySystem : inApp)[name] = node.nodes.map(String).join(';'); });
  assert.deepEqual(inApp, bySystem); assert.deepEqual(Object.keys(inApp), ['.launch,.launch *', '.launch-ghost,.launch-ink', '.launch-solid', '.launch[data-phase=leave]']);
  assert.doesNotMatch(css, /uppercase|letter-spacing:\.[0-9]/);
});

test('chữ trong bảng báo đủ rõ ở cả sáng lẫn tối, nút đủ lớn để chạm', () => {
  for (const [panel, ink, sub] of [['#ffffff', '#15181f', '#565d6b'], ['#1b2442', '#f3f5fb', '#b4bed8']]) { assert.ok(ratio(panel, ink) >= 7 && ratio(panel, sub) >= 4.5, panel); assert.ok(css.replaceAll('#fff)', '#ffffff)').includes(panel) && css.includes(ink) && css.includes(sub)); }
  assert.ok(ratio('#ffc70f', '#201800') >= 7); for (const name of ['.launch-primary', '.launch-secondary']) assert.ok(parseInt(rule(name)['min-height']) >= 48, name);
  for (const theme of ['.launch', `${DARK} .launch`]) assert.ok(ratio(rule(theme)['--glow-1'], rule(theme)['--name'].replace(/^#fff$/, '#ffffff')) >= 7, 'tên app nổi rõ trên nền');
});

/** Trang giả đủ để chạy trình tự vào app: có logo ở đầu trang, có bộ chuyển động ghi lại những gì được gọi. */
async function stage(t, { calm = false, covered = false, signIn = false, broken = false, elapsed = 0, guard } = {}) {
  const { window, document } = parseHTML(`<html data-theme="light" data-launch="light${calm ? ' calm' : ''}"><head><meta id="launch-tint"></head><body><div class="app-utility-wordmark"><span class="app-utility-logo app-utility-logo-light"><img src="/logo.webp"></span></div><div class="cover"></div><svg class="auth-logo"><path></path></svg><main id="root"></main></body></html>`);
  if (guard) window.__ttlLaunchWake = guard;
  const played = [], logo = document.querySelector('img'), wordmark = document.querySelector('.app-utility-wordmark'), box = (left, top, width, height) => ({ left, top, width, height, right: left + width, bottom: top + height });
  logo.complete = true; logo.naturalWidth = broken ? 0 : 1080; logo.getBoundingClientRect = () => box(18, 15, 80, 26.67); document.querySelector('.auth-logo').getBoundingClientRect = () => signIn ? box(167, 52, 80, 19.9) : box(0, 0, 0, 0); document.elementsFromPoint = () => [signIn ? document.querySelector('.auth-logo path') : covered ? document.querySelector('.cover') : wordmark];
  Object.assign(window.HTMLElement.prototype, { getAnimations: () => [{ currentTime: elapsed }], animate(frames, options) { played.push([this.getAttribute('class') ?? '', frames, options]); } });
  Object.defineProperty(window.SVGElement?.prototype ?? window.HTMLElement.prototype, 'animate', { configurable: true, value(frames, options) { played.push([this.getAttribute('class') ?? '', frames, options]); } });
  window.HTMLElement.prototype.getBoundingClientRect = () => box(61, 412, 292, 72.6);
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const before = {}, fake = { window, document, Event: window.Event, HTMLElement: window.HTMLElement, IS_REACT_ACT_ENVIRONMENT: true, requestAnimationFrame: run => setTimeout(run, 16), cancelAnimationFrame: clearTimeout, getComputedStyle: () => ({ transform: '', color: 'rgb(21, 24, 31)' }), DOMMatrixReadOnly: class { m42 = 43; } };
  for (const [name, value] of Object.entries(fake)) { before[name] = Object.getOwnPropertyDescriptor(globalThis, name); Object.defineProperty(globalThis, name, { configurable: true, writable: true, value }); }
  const { createRoot } = await import('react-dom/client'), root = createRoot(document.querySelector('#root')), calls = [];
  const show = next => act(async () => root.render(createElement(LaunchScreen, { ...props, onRetry: async () => { calls.push('nối lại'); }, onGuest: () => calls.push('xem thử'), ...next })));
  t.after(async () => { await act(async () => root.unmount()); t.mock.timers.reset(); for (const [name, value] of Object.entries(before)) if (value) Object.defineProperty(globalThis, name, value); else delete globalThis[name]; });
  return { document, wordmark, played, calls, show, wait: async time => { for (let left = time; left > 0; left -= 20) await act(async () => t.mock.timers.tick(Math.min(20, left))); }, phase: () => document.querySelector('.launch')?.dataset.phase ?? 'xong', named: name => played.filter(([node]) => node.split(' ').includes(name)) };
}

test('app sẵn sàng: chạy hết mở đầu, đầy chữ, rút ba lớp màu, tên app bay về đúng chỗ logo rồi trả màn hình cho app', async t => {
  const { document, wordmark, played, show, wait, phase, named } = await stage(t);
  await show({ waiting: true }); assert.equal(phase(), 'show'); await wait(400); await show({ waiting: false }); await wait(700); assert.equal(phase(), 'show', 'chưa đủ thời gian mở đầu');
  await wait(500); assert.equal(phase(), 'leave'); assert.equal(named('launch-sheet').length, 3); assert.equal(named('launch-drop').length, 18); assert.equal(named('launch-hat').filter(([, frames]) => frames.length === 3).length, 2, 'hai chiếc mũ bật lên');
  assert.deepEqual(named('launch-rise')[0][1], [{ transform: 'translateY(43px)' }, { transform: 'translateY(-16px)' }]); assert.equal(wordmark.dataset.landing, undefined);
  await wait(900); assert.equal(wordmark.dataset.landing, '', 'logo thật tạm ẩn trong lúc tên app bay về'); assert.equal(document.querySelector('.launch-real').getAttribute('src'), '/logo.webp');
  // Đích đến: khớp với ảnh logo 80 điểm đặt ở (18, 15).
  const [across, up] = ['launch-across', 'launch-up'].map(name => named(name)[0][1][1].transform), from = { left: 61, top: 412 };
  assert.ok(Math.abs(parseFloat(across.match(/translateX\((.+)px\)/)[1]) - (18 + .01306 * 80 - from.left)) < .01, across); assert.ok(Math.abs(parseFloat(up.match(/translateY\((.+)px\)/)[1]) - (15 + .12917 * 26.67 - from.top)) < .01, up);
  assert.ok(Math.abs(parseFloat(up.match(/scale\((.+)\)/)[1]) - 80 * .97965 / 292) < 1e-4); assert.equal(document.getElementById('launch-tint'), null, 'thanh trạng thái về màu của app');
  await wait(900); assert.equal(phase(), 'xong'); assert.equal(wordmark.dataset.landing, undefined); assert.equal(document.documentElement.dataset.launch, undefined);
  for (const [, frames] of played) for (const frame of frames) for (const name of Object.keys(frame)) assert.match(name, /^(?:transform|opacity|offset|easing)$/);
  // Đổi tài khoản: màn hình khởi động hiện lại từ đầu rồi vào nhanh hơn.
  await show({ waiting: true }); assert.equal(phase(), 'show'); await show({ waiting: false }); await wait(700); assert.equal(phase(), 'leave'); await wait(1900); assert.equal(phase(), 'xong');
});

test('vào thẳng trang Đăng nhập: tên app bay tới logo của trang đó, thẻ chìa khoá đợi app lộ ra mới rơi', async t => {
  const { document, wordmark, show, wait, phase, named } = await stage(t, { signIn: true }), logo = document.querySelector('.auth-logo'), dropped = [];
  await show({ waiting: true }); whenAppShown(() => dropped.push('rơi')); const cancel = whenAppShown(() => dropped.push('đã rời trang')); cancel(); assert.deepEqual(dropped, []);
  await show({ waiting: false }); await wait(2100); assert.equal(phase(), 'leave'); assert.equal(logo.dataset.landing, ''); assert.equal(wordmark.dataset.landing, undefined); assert.equal(document.querySelector('.launch-real'), null); assert.deepEqual(dropped, []);
  assert.match(named('launch-up')[0][1][1].transform, /^translateY\(-360px\) scale\(0\.27397/); assert.equal(named('launch-across')[0][1][1].transform, 'translateX(106px)');
  await wait(800); assert.equal(phase(), 'xong'); assert.equal(logo.dataset.landing, undefined); assert.deepEqual(dropped, ['rơi']); whenAppShown(() => dropped.push('ngay')); assert.deepEqual(dropped, ['rơi', 'ngay'], 'app đã lộ ra thì làm luôn');
  assert.match(read('components/key-tag.tsx'), /const unwait = whenAppShown\(\(\) => \{ opening = requestAnimationFrame/); assert.match(read('components/account-panel.tsx'), /<BrandWordmark className="auth-logo"\/>/);
});

for (const [why, plan] of [['logo bị trang khác che', { covered: true }], ['ảnh logo chưa tải được', { broken: true }]]) test(`${why}: tên app đi lên và mờ dần, không ẩn nhầm logo`, async t => {
  const { document, wordmark, show, wait, phase, named } = await stage(t, plan);
  await show({ waiting: false }); await wait(1300); assert.equal(phase(), 'leave'); await wait(800); assert.equal(document.querySelector('.launch-real'), null); assert.equal(wordmark.dataset.landing, undefined);
  assert.equal(named('launch-up')[0][1][1].opacity, 0); await wait(1000); assert.equal(phase(), 'xong');
});

test('máy bật giảm chuyển động: không diễn gì, vào app ngay khi sẵn sàng', async t => {
  const { played, show, wait, phase } = await stage(t, { calm: true });
  await show({ waiting: false }); await wait(140); assert.equal(phase(), 'leave'); await wait(260); assert.equal(phase(), 'xong'); assert.equal(played.length, 0);
});

test('mạng chậm và mất mạng: có lời báo, nối lại được, luôn có lối xem thử; có mạng lại thì bảng lùi xuống trước khi vào app', async t => {
  const { document, calls, show, wait, phase } = await stage(t), panel = () => document.querySelector('.launch-help'), button = name => [...document.querySelectorAll('.launch-help button')].find(node => node.textContent === name);
  await show({ waiting: true }); await wait(5900); assert.equal(panel(), null); await wait(200); assert.equal(panel().querySelector('h1').textContent, 'Mạng đang chậm'); assert.equal(button('Kết nối lại'), undefined);
  await act(async () => button('Mở chế độ xem thử').click()); assert.deepEqual(calls, ['xem thử']);
  await show({ waiting: true, error: 'Máy chủ tài khoản đang bận.' }); assert.equal(document.querySelector('.launch').dataset.stuck, 'error'); assert.equal(panel().getAttribute('role'), 'alert'); assert.match(panel().textContent, /Chưa kết nối được.*Máy chủ tài khoản đang bận\./);
  await act(async () => button('Kết nối lại').click()); assert.deepEqual(calls, ['xem thử', 'nối lại']);
  await show({ waiting: false }); assert.equal(panel().dataset.closing, 'true'); assert.match(panel().textContent, /Máy chủ tài khoản đang bận\./, 'bảng giữ nguyên chữ trong lúc lùi xuống'); await wait(300); assert.equal(phase(), 'show'); await wait(1100); assert.equal(phase(), 'leave');
});

test('bảng của đoạn canh (lib/launch-guard.ts) đang lùi xuống: chờ xong mới rút màn hình khởi động', async t => {
  let woken = 0; const { show, wait, phase } = await stage(t, { elapsed: 9600, guard: () => { woken++; return true; } });
  await show({ waiting: true }); assert.equal(woken, 1, 'báo cho đoạn canh biết app đã chạy'); await show({ waiting: false }); await wait(360); assert.equal(phase(), 'show'); await wait(260); assert.equal(phase(), 'leave');
});

test('trang không có màn hình khởi động thì trả màu thanh trạng thái về ngay; mọi bản đều nạp kiểu dáng', () => {
  assert.match(read('components/app-viewport-guard.tsx'), /if \(!document\.querySelector\("\.launch"\)\) endLaunchTint\(\);/);
  for (const path of ['app/layout.tsx', 'web-pages/app-styles.ts', 'mobile/app-styles.ts']) assert.match(read(path), /launch-screen\.css/, path);
  assert.match(read('components/account-provider.tsx'), /<LaunchScreen waiting=\{!session\} error=\{loadingError\} onRetry=\{\(\)=>refreshAuthentication\(\)\} onGuest=\{enterGuest\}\/>/);
  assert.match(read('mobile/mobile.css'), /#root \.launch\{height:auto;min-height:0;background:transparent\}/); assert.doesNotMatch(read('app/accounts.css'), /account-loading/);
});
