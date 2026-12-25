// Đoạn mã canh lúc mở app: mã không về được, mất mạng, mạng chậm, React gỡ cả trang. Chạy đúng đoạn mã đặt trong trang, trên một trang giả.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { parseHTML } from 'linkedom';
import postcss from 'postcss';
import { LAUNCH_GUARD } from '../lib/launch-guard.ts';
import { wakeLaunchGuard } from '../lib/launch-theme.ts';

const read = path => readFileSync(new URL('../' + path, import.meta.url), 'utf8');
const HOME = 'https://app.test/', FILES = ['/assets/index-a1.js', '/assets/page-B_2-.js', '/assets/style-c3.css'];
const PAGE = `<html><head><link rel="stylesheet" href="${FILES[2]}"/><link rel="modulepreload" href="${FILES[1]}"/></head><body><script>import("${FILES[0]}")</script><script>push("HL[\\"${FILES[2]}\\"]")</script></body></html>`;
const LAUNCH = '<div class="os-page launch" data-phase="show"><div class="launch-name"></div></div>';

/** Trang giả vừa đủ: sự kiện, mạng, bộ nhớ phiên, đồng hồ đều do bài kiểm tra điều khiển. */
function open(t, { body = LAUNCH, theme = 'light', memory = new Map(), blocked = false, online = true, sheet = { cssRules: [1] } } = {}) {
  t.mock.timers.enable({ apis: ['setTimeout', 'Date'], now: 1_800_000_000_000 });
  const { window, document } = parseHTML(`<html data-theme="${theme}" data-launch="${theme}"><head><link rel="stylesheet" href="${HOME}assets/style-c3.css"></head><body>${body}<script id="_R_"></script></body></html>`);
  document.querySelector('link').sheet = sheet;
  const heard = {}, asked = [], missing = new Set(), hung = new Set(), remembered = new Set(), state = { reloads: 0, down: false };
  const listen = target => { target.addEventListener = (type, run) => (heard[type] ||= []).push(run); target.removeEventListener = (type, run) => { heard[type] = (heard[type] ?? []).filter(item => item !== run); }; };
  const w = {
    navigator: { onLine: online }, location: { href: HOME, origin: 'https://app.test', reload: () => { state.reloads++; } }, performance: { getEntriesByName: () => [1] }, AbortController, MutationObserver: window.MutationObserver,
    sessionStorage: { getItem: key => { if (blocked) throw new Error('khoá'); return memory.get(key) ?? null; }, setItem: (key, value) => { if (blocked) throw new Error('khoá'); memory.set(key, value); } },
    fetch: async (url, { cache, signal }) => {
      const path = new URL(url, HOME).pathname; asked.push([path, cache]);
      if (state.down || !w.navigator.onLine) throw new TypeError('Load failed');
      if (hung.has(path)) await new Promise((_, stop) => signal.addEventListener('abort', () => stop(new Error('bỏ'))));
      if (path === '/') return new Response(PAGE);
      return missing.has(path) || remembered.has(path) && cache !== 'reload' ? new Response('Not found', { status: 404 }) : new Response('ok');
    },
  };
  listen(w); listen(document); new Function('window', 'document', LAUNCH_GUARD)(w, document);
  const settle = async () => { for (let i = 0; i < 120; i++) await Promise.resolve(); await new Promise(done => setImmediate(done)); };
  const say = async (type, event = {}) => { for (const run of [...heard[type] ?? []]) run(event); await settle(); };
  const wait = async time => { for (let left = time; left > 0; left -= 100) { t.mock.timers.tick(Math.min(100, left)); await settle(); } };
  const panel = () => document.querySelector('#launch-guard'), shown = () => !!panel(), words = () => shown() ? [...panel().children].map(node => node.textContent) : [];
  return { w, document, state, asked, missing, hung, remembered, memory, heard, say, wait, settle, panel, shown, words, press: async () => { panel().querySelector('button').onclick({}); await settle(); }, broken: () => say('unhandledrejection', { reason: new TypeError('Importing a module script failed.') }), clear: async () => { for (const node of [...document.body.children]) if (node.tagName !== 'SCRIPT') node.remove(); await settle(); } };
}

test('đoạn canh nằm ngay trong trang của app chính và bản khách, đọc được trọn vẹn; bản Android không cần', () => {
  assert.doesNotThrow(() => new Function(LAUNCH_GUARD)); assert.doesNotMatch(LAUNCH_GUARD, /<\/script|<!--|\n|\/\/ /i); assert.ok(LAUNCH_GUARD.length < 8200, `nặng ${LAUNCH_GUARD.length} ký tự`);
  assert.match(read('app/layout.tsx'), /document\.head\.prepend\(t\)\}catch\(e\)\{\}`,\n\s+\}\}\n\s+\/>\n\s+<script dangerouslySetInnerHTML=\{\{ __html: LAUNCH_GUARD \}\} \/>\n\s+<\/head>/);
  const guest = read('web-pages/index.html'); assert.equal(guest.split('<!-- launch-guard -->').length, 2); assert.ok(guest.indexOf('launch-tint') < guest.indexOf('<!-- launch-guard -->') && guest.indexOf('<!-- launch-guard -->') < guest.indexOf('</head>'));
  assert.match(read('web-pages/vite.config.ts'), /html\.replace\("<!-- launch-guard -->", \(\) => `<script>\$\{LAUNCH_GUARD\}<\/script>`\)/); assert.match(read('web-pages/vite.config.ts'), /plugins: \[react\(\), launchGuard\]/);
  assert.doesNotMatch(read('mobile/index.html'), /launch-guard/); assert.match(read('components/launch-screen.tsx'), /if \(wakeLaunchGuard\(\)\) clear\.current = performance\.now\(\) \+ CLOSE;/);
  for (const path of ['components/launch-screen.tsx', 'lib/launch-theme.ts']) assert.doesNotMatch(read(path), /from '[^']*launch-guard'/, 'đoạn canh không được lẫn vào mã của app');
});

test('mã không về được: hỏi lại máy chủ, đủ mọi tệp rồi mới mở lại đúng một lần', async t => {
  const page = open(t); page.missing.add(FILES[1]); await page.broken(); await page.broken(); assert.equal(page.shown(), false);
  await page.wait(800); assert.equal(page.asked.length, 0); await page.wait(200); assert.deepEqual(page.asked[0], ['/', 'no-store']); assert.equal(page.state.reloads, 0, 'còn thiếu tệp thì chưa mở lại');
  page.missing.clear(); page.asked.length = 0; await page.wait(2600); assert.equal(page.state.reloads, 1); assert.deepEqual(new Set(page.asked.map(([path]) => path)), new Set(['/', ...FILES])); assert.match(page.memory.get('ttl-launch-retry'), /^1:\d+$/);
  await page.wait(4000); assert.equal(page.state.reloads, 1); assert.equal(page.shown(), false);
});

test('Safari nhớ nhầm là không có tệp: tải thẳng từ máy chủ rồi mới mở lại', async t => {
  const page = open(t); page.remembered.add(FILES[0]); await page.broken(); await page.wait(1000);
  assert.deepEqual(page.asked.filter(([path]) => path === FILES[0]), [[FILES[0], 'default'], [FILES[0], 'reload']]); assert.equal(page.state.reloads, 1);
});

test('thiếu tệp mãi: ba lần lặng lẽ rồi hiện bảng, tám giây thử lại một lần, không hỏi máy chủ vô hạn; bấm nút thì thử ngay', async t => {
  const page = open(t); for (const file of FILES) page.missing.add(file); await page.broken(); await page.wait(7300); assert.equal(page.shown(), false); await page.wait(300);
  assert.deepEqual(page.words(), ['Chưa tải được app', 'Mạng có thể vừa chập chờn.\nBạn thử tải lại nhé.', 'Tải lại']); assert.equal(page.panel().getAttribute('role'), 'alert'); assert.equal(page.document.documentElement.getAttribute('data-launch-held'), '');
  const words = page.panel().querySelector('h1').firstChild, before = page.asked.length; await page.wait(8100); assert.ok(page.asked.length > before && page.asked.length <= before + 8, 'một lượt chỉ hỏi vài tệp'); assert.ok(page.panel().querySelector('h1').firstChild === words, 'không thay chữ để trình đọc màn hình khỏi đọc lại');
  await page.wait(120_000); const total = page.asked.filter(([path]) => path === '/').length; assert.ok(total <= 14, `${total} lượt`); await page.wait(60_000); assert.equal(page.asked.filter(([path]) => path === '/').length, total); assert.equal(page.state.reloads, 0);
  await page.press(); assert.equal(page.state.reloads, 0); assert.equal(page.words()[2], 'Tải lại'); page.missing.clear(); await page.press(); assert.equal(page.state.reloads, 1);
});

test('kết nối treo: không đứng ở "Đang thử lại…" mãi, tệp tới được thì mở lại', async t => {
  const page = open(t); page.hung.add(FILES[1]); await page.wait(9100); assert.equal(page.words()[0], 'App mở lâu hơn thường lệ'); await page.press(); assert.equal(page.words()[2], 'Đang thử lại…'); assert.equal(page.panel().querySelector('button').disabled, true);
  await page.wait(25_100); assert.deepEqual(page.words(), ['Chưa tải được app', 'Mạng có thể vừa chập chờn.\nBạn thử tải lại nhé.', 'Tải lại']); assert.equal(page.panel().querySelector('button').disabled, false); page.hung.clear(); await page.press(); assert.equal(page.state.reloads, 1);
});

test('mất mạng: báo ngay, không mở lại trang; có mạng lại hoặc quay lại app thì tự mở tiếp', async t => {
  const page = open(t); page.w.navigator.onLine = false; await page.broken(); assert.deepEqual(page.words(), ['Bạn đang mất mạng', 'Có mạng lại là app tự mở tiếp.', 'Thử lại']);
  await page.press(); assert.equal(page.words()[2], 'Thử lại'); assert.equal(page.panel().querySelector('button').disabled, false); await page.wait(30_000); assert.equal(page.state.reloads, 0);
  page.document.hidden = false; await page.say('visibilitychange'); assert.equal(page.state.reloads, 0, 'quay lại nhưng vẫn mất mạng'); page.w.navigator.onLine = true; await page.say('online'); assert.equal(page.state.reloads, 1);
});

test('mạng chậm: chín giây thì báo; app chạy được thì bảng lùi xuống và đoạn canh nghỉ', async t => {
  const page = open(t); await page.wait(8900); assert.equal(page.shown(), false); await page.wait(200); assert.equal(page.words()[0], 'App mở lâu hơn thường lệ'); await page.say('online'); assert.equal(page.state.reloads, 0, 'đang tải thì không cắt ngang');
  const before = globalThis.window; globalThis.window = page.w; try { assert.equal(wakeLaunchGuard(), true); assert.equal(wakeLaunchGuard(), true); } finally { globalThis.window = before; }
  assert.equal(page.panel().getAttribute('data-closing'), ''); assert.equal(page.document.documentElement.hasAttribute('data-launch-held'), false); await page.wait(400); assert.equal(page.shown(), false);
  assert.deepEqual([page.heard.error, page.heard.unhandledrejection], [[], []]); await page.broken(); await page.wait(30_000); assert.equal(page.state.reloads, 0); assert.equal(page.asked.length, 0);
});

test('app mở bình thường: đoạn canh không làm gì', async t => {
  const page = open(t); await page.wait(1200); assert.equal(page.w.__ttlLaunchWake(), false); page.document.body.prepend(page.document.createElement('main')); page.document.querySelector('.launch').remove(); await page.wait(40_000);
  assert.equal(page.asked.length, 0); assert.equal(page.state.reloads, 0); assert.equal(page.shown(), false); assert.equal(page.memory.size, 0);
});

for (const [when, awake] of [['lúc đang mở', false], ['khi app đã chạy', true]]) test(`React gỡ cả trang ${when}: hiện lại màn hình khởi động rồi mở lại`, async t => {
  const page = open(t, { theme: 'dark' }), root = page.document.documentElement; if (awake) { page.w.__ttlLaunchWake(); root.removeAttribute('data-launch'); }
  await page.clear(); assert.ok(!!page.document.querySelector('.launch[data-spare]')); assert.equal(root.getAttribute('data-launch'), 'dark'); assert.equal(root.getAttribute('data-launch-bare'), ''); assert.equal(page.shown(), false);
  await page.wait(1000); assert.equal(page.state.reloads, 1);
});

for (const [why, plan] of [['app hỏng lặp lại', { memory: new Map([['ttl-launch-retry', '2:1799999990000']]) }], ['trình duyệt chặn bộ nhớ', { blocked: true }]]) test(`${why}: không tự mở lại mãi, chỉ hiện bảng để người dùng bấm`, async t => {
  const page = open(t, plan); await page.clear(); await page.wait(1000); assert.equal(page.state.reloads, 0); assert.equal(page.words()[0], 'Chưa tải được app'); await page.wait(60_000); assert.equal(page.state.reloads, 0); await page.press(); assert.equal(page.state.reloads, 1);
});

test('tệp kiểu dáng không tải được: che trang chưa có kiểu, không dùng lại màn hình khởi động trần trụi', async t => {
  const page = open(t, { sheet: null }), root = page.document.documentElement; assert.equal(root.getAttribute('data-launch-bare'), ''); assert.equal(!!page.document.querySelector('[data-spare]'), false);
  assert.equal(page.w.__ttlLaunchWake(), false); await page.wait(1000); assert.equal(page.state.reloads, 1, 'app chạy được nhưng chưa có kiểu thì vẫn phải mở lại');
});

test('bản khách: trang còn trống vì mã chưa về thì vẫn có bảng báo; đã vẽ rồi mà mất sạch thì mở lại', async t => {
  const page = open(t, { body: '<div id="root"></div>' }); for (const file of FILES) page.missing.add(file);
  await page.say('error', { target: { tagName: 'SCRIPT', src: HOME + 'assets/index-a1.js' } }); await page.wait(7700); assert.equal(page.words()[0], 'Chưa tải được app'); assert.equal(page.document.documentElement.hasAttribute('data-launch-bare'), false);
  t.mock.timers.reset(); const next = open(t, { body: '<div id="root"></div>' }), app = next.document.createElement('main'); next.document.querySelector('#root').append(app); await next.settle(); next.w.__ttlLaunchWake(); app.remove(); await next.settle(); await next.wait(1000); assert.equal(next.state.reloads, 1);
});

test('không đụng tới trang không có màn hình khởi động, lỗi của tiện ích trình duyệt và lời hứa hỏng không liên quan', async t => {
  const page = open(t, { body: '<main><h1>Quyền riêng tư</h1></main>', sheet: null }); await page.broken(); await page.wait(40_000); assert.deepEqual([page.asked.length, page.state.reloads, page.shown(), page.document.documentElement.hasAttribute('data-launch-bare')], [0, 0, false, false]);
  t.mock.timers.reset(); const app = open(t); await app.say('unhandledrejection', { reason: new TypeError('Load failed') }); await app.say('error', { target: { tagName: 'SCRIPT', src: 'https://khac.test/x.js' } }); await app.say('error', { target: { tagName: 'IMG', src: HOME + 'x.webp' } }); await app.wait(5000); assert.equal(app.asked.length, 0);
});

test('bảng báo cùng kiểu với bảng của app: màu, bo góc, cỡ chữ, nút đủ lớn; tôn trọng giảm chuyển động', () => {
  const sheet = postcss.parse(JSON.parse(LAUNCH_GUARD.match(/style\.textContent=("(?:[^"\\]|\\.)*")/)[1])), app = postcss.parse(read('app/launch-screen.css'));
  const rule = (from, selector) => { const found = {}; from.walkRules(node => { if (node.selector === selector && node.parent.type === 'root') node.walkDecls(line => { found[line.prop] = line.value.replace(/^var\([^,]+,(.+)\)$/, '$1'); }); }); return found; };
  const same = (mine, theirs, names) => { for (const name of names) assert.equal(rule(sheet, mine)[name], rule(app, theirs)[name], `${mine} ${name}`); };
  same('#launch-guard', '.launch-help', ['position', 'right', 'bottom', 'left', 'gap', 'padding', 'border-radius', 'background', 'color', 'box-shadow', 'text-align', 'transition'].filter(name => name !== 'position')); same('#launch-guard[data-closing]', '.launch-help[data-closing]', ['transform', 'opacity']);
  same('#launch-guard h1', '.launch-help h1', ['font-size', 'font-weight', 'line-height', 'letter-spacing']); same('#launch-guard p', '.launch-help p', ['margin', 'max-width', 'color', 'font-size', 'line-height']); same('#launch-guard button', '.launch-primary', ['min-height', 'padding', 'border-radius', 'background', 'box-shadow', 'color', 'font-size', 'font-weight']);
  const night = rule(app, 'html:is([data-launch~=dark],[data-theme=dark]:not([data-launch])) .launch'), mine = rule(sheet, 'html[data-launch~=dark] #launch-guard'); assert.deepEqual([mine.background, mine.color, rule(sheet, 'html[data-launch~=dark] #launch-guard p').color], [night['--help'], night['--help-ink'], night['--help-sub']]);
  assert.equal(rule(sheet, 'html[data-launch-bare]').background, rule(app, '.launch')['--launch-base']); assert.equal(rule(sheet, 'html[data-launch-bare][data-launch~=dark]').background, night['--launch-base']);
  assert.equal(rule(sheet, 'html[data-launch~=calm] #launch-guard').animation, 'none'); assert.match(sheet.toString(), /@media \(prefers-reduced-motion:reduce\)\{#launch-guard\{animation:none;transition:none\}\}/); assert.match(read('app/launch-screen.css'), /:is\(html\[data-launch-held\] \.launch,\.launch\[data-stuck\]\) \.launch-name \{/);
});
