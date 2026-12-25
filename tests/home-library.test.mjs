// Kho mẫu Màn hình chính ở Quản trị nội dung, mục Màn hình chính: mười hai mẫu, mười ba hình, dựng từ dữ liệu truyền vào, tải riêng khi mở mục, app chưa dùng mẫu nào.
import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { mkdir, mkdtemp, rm } from 'node:fs/promises';
import test from 'node:test';
import { build } from 'esbuild';
import { parseHTML } from 'linkedom';
import postcss from 'postcss';
import { act, createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';

const read = path => readFileSync(new URL('../' + path, import.meta.url), 'utf8');
const NAMES = { 962: 'Ngày đầy nắng', 964: 'Tuần trên con sóng', 965: 'Ba khối màu', 966: 'Bình minh', 970: 'Bìa ba ngăn', 974: 'Sáng, chiều, tối', 978: 'Thư sáng', 980: 'Mảng nghiêng', 982: 'Hàng ô tròn', 986: 'Phố nhà ống', 988: 'Mái hiên', 989: 'Ô ăn quan' };
const SHELF = Object.entries(NAMES).flatMap(([id, name]) => id === '966' ? [[id, name], [id, 'Bình minh, vào buổi tối']] : [[id, name]]);
async function load(...entries) {
  const runtime = new URL('../.sites-runtime/', import.meta.url); await mkdir(runtime, { recursive: true });
  const dir = await mkdtemp(new URL('home-library-', runtime));
  try {
    const outfile = dir + '/page.mjs', contents = entries.map(entry => `export * from ${JSON.stringify(new URL('../components/' + entry, import.meta.url).pathname)};`).join('\n');
    await build({ stdin: { contents, resolveDir: new URL('..', import.meta.url).pathname, loader: 'ts' }, outfile, bundle: true, platform: 'node', format: 'esm', packages: 'external', jsx: 'automatic', loader: { '.css': 'empty' }, logLevel: 'warning' });
    return await import(outfile);
  } finally { await rm(dir, { recursive: true, force: true }); }
}
const { window, document } = parseHTML('<html><body><div id="root"></div></body></html>');
Object.assign(globalThis, { window, document, HTMLElement: window.HTMLElement, IS_REACT_ACT_ENVIRONMENT: true, ResizeObserver: class { observe() {} disconnect() {} } });
const { HOME_DESIGNS, HOME_SHELF, HOME_SIZE, HomeDesignPage, HomeLibrary, isEvening } = await load('home-library.tsx', 'home-designs.tsx');

// Dữ liệu khác hẳn dữ liệu mẫu của kho, để thấy chữ trên mẫu lấy từ nơi dùng.
const Icon = props => createElement('svg', { ...props, 'data-icon': true });
const CARDS = ['Một', 'Hai', 'Ba', 'Bốn', 'Năm', 'Sáu', 'Bảy', 'Tám', 'Chín', 'Mười'].map(name => ({ name: `Thẻ ${name}`, art: '/fix-art/an-v4.webp', Icon }));
const POWER = { title: 'Đóng tiền điện', brief: 'Đóng tiền điện', short: 'Tiền điện', time: '20:15', when: 'Tối nay, 20:15', wait: 'Còn 6 giờ nữa', art: '/fix-art/t-shared-bill.webp', artLarge: '/fix-art/t-shared-bill.webp' };
const WASH = { title: 'Giặt đồ trước khi ngủ', brief: 'Giặt đồ tối nay', short: 'Giặt đồ', time: '9 phút', soft: true, when: 'Cần 9 phút', art: '/fix-art/t-goals.webp', artLarge: '/fix-art/t-goals.webp' };
function sample(more = {}) {
  const calls = [], log = name => (...args) => calls.push([name, ...args.filter(Number.isInteger)]);
  return { calls, data: {
    hello: ['Chào', 'buổi chiều'], hour: 14, count: 3, tasks: [POWER, WASH], card: 0, today: { weekday: 'Thứ Hai', short: 'T2', day: 4, month: 1, year: 2027 },
    week: [['T6', 1], ['T7', 2], ['CN', 3], ['T2', 4], ['T3', 5], ['T4', 6], ['T5', 7]].map(([short, day]) => ({ short, day, marked: day === 6 })),
    parts: [{ name: 'Sáng', lines: ['Đi học'] }, { name: 'Chiều', lines: ['Rảnh tay'] }, { name: 'Tối', lines: ['Đóng tiền điện', '20:15'], art: POWER.artLarge }],
    sheets: [[{ title: 'Đóng tiền điện', time: '20:15' }], [{ title: 'Trả sách', time: '10:00' }, { title: 'Mua kem đánh răng' }], [{ title: 'Về quê', time: 'Thứ Sáu' }]],
    cards: CARDS, avatar: createElement('i', { 'data-photo': true }),
    onQuickView: log('nhanh'), onRecent: log('gần đây'), onProfile: log('hồ sơ'), onTask: log('việc'), onSheet: log('giấy'), onDay: log('lịch'), onCard: log('thẻ'), ...more,
  } };
}
const by = id => HOME_DESIGNS.find(design => design.id === id), markup = (id, more) => renderToStaticMarkup(createElement(HomeDesignPage, { design: by(id), data: sample(more).data }));
/** Chữ đọc được: chữ trên trang và tên riêng của nút. */
const words = html => html.replace(/<br\/>/g, ' ').replace(/<(?:button|section|div)[^>]*? aria-label="([^"]+)"[^>]*>/g, '|$1|').replace(/<!-- -->/g, '').replace(/<[^>]+>/g, '|').replace(/\|+/g, '|');
const ids = html => [...html.matchAll(/ id="([^"]+)"/g)].map(found => found[1]), refs = html => [...html.matchAll(/url\(#([^)]+)\)/g)].map(found => found[1]);

test('kho giữ đủ mười hai mẫu đã chọn, 966 có thêm bản buổi tối, đúng số, đúng tên, có lời tả ngắn', () => {
  assert.deepEqual(HOME_DESIGNS.map(({ id, name }) => [id, name]), Object.entries(NAMES)); assert.deepEqual(HOME_SHELF.map(({ id, name }) => [id, name]), SHELF);
  for (const { key, note } of HOME_SHELF) assert.ok(note.length >= 40 && note.length < 110 && note.endsWith('.'), `${key} ${note.length}`);
  assert.equal(new Set(HOME_SHELF.map(({ key }) => key)).size, 13); assert.deepEqual(HOME_DESIGNS.filter(({ evening }) => evening).map(({ id }) => id), ['966']); assert.deepEqual(HOME_SIZE, { width: 414, height: 896 });
  // Bản buổi tối dùng cùng mẫu, chỉ khác giờ, lời chào và việc.
  const [day, night] = HOME_SHELF.filter(({ id }) => id === '966'); assert.equal(day.design, night.design); assert.ok(!isEvening(day.data.hour) && isEvening(night.data.hour)); assert.deepEqual([day.data.hello[1], night.data.hello[1]], ['buổi sáng', 'buổi tối']);
});

test('mẫu nào cũng dựng từ dữ liệu truyền vào, đủ lời chào, việc và ba nút đầu trang; hình có sẵn trong app', () => {
  const expected = {
    962: ['|Hôm nay có 3 việc|', '|20:15|Đóng tiền điện|', '|Gợi ý, 9 phút|Giặt đồ trước khi ngủ|', 'Thứ Hai, 4 tháng 1. Mở Lịch nhỏ'], 964: ['|Tháng 1, năm 2027|', '|T6|1|T7|2|CN|3|T2|4|T3|5|T4|6|T5|7|', '|Đóng tiền điện|20:15|'],
    965: ['|20:15|Đóng tiền điện|', '|3 việc|hôm nay|', '|Giặt đồ|9 phút|'], 966: ['|Đóng tiền điện|20:15|', '|Giặt đồ trước khi ngủ|9 phút|'], 970: ['|Hôm nay|', '|Ngày mai|', '|Tuần này|', '|Đóng tiền điện|20:15|'],
    974: ['|Sáng|Đi học|', '|Chiều|Rảnh tay|', '|Tối|Đóng tiền điện|20:15|'], 978: ['|Tối nay, 20:15|Nhớ đóng tiền điện nhé!|', '|4.1|'], 980: ['|20:15|Đóng tiền điện|', '|4|tháng 1|', '|3 việc|hôm nay|', '|Giặt đồ tối nay|9 phút|'],
    982: ['|Tối nay, 20:15|Đóng tiền điện|Còn 6 giờ nữa|', '|Thẻ Mười|'], 986: ['|Đóng tiền điện|Tối nay, 20:15|', '|Thẻ Mười|'], 988: ['|Hôm nay có|', '|Đóng tiền điện|20:15|', '|Giặt đồ tối nay|9 phút|'], 989: ['|Đóng tiền điện|Tối nay, 20:15|', '|4|T2|3|việc|', '|Thẻ Mười|'],
  };
  for (const { id } of HOME_DESIGNS) {
    const html = markup(id), said = words(html);
    assert.ok(html.startsWith(`<div class="hmd hmd${id}">`), id); assert.match(said, /\|Chào buổi chiều\|/, id); for (const phrase of expected[id]) assert.ok(said.includes(phrase), `${id} thiếu ${phrase}`);
    for (const name of ['|Mở Xem nhanh|', '|Hoạt động gần đây|', '|Mở trang cá nhân của tôi|']) assert.ok(said.includes(name), id); assert.ok(html.includes('data-photo'), id);
    // Không sót chữ của dữ liệu mẫu trong kho, không số lỗi, không ô nhập; nút nào cũng có tên.
    assert.doesNotMatch(html, /Nộp tiền nhà|Soạn đồ|Thứ Sáu, |NaN|undefined|Infinity|<(?:input|form|textarea|script)\b/, id);
    const page = parseHTML(`<html><body>${html}</body></html>`).document, buttons = [...page.querySelectorAll('button')]; assert.ok(buttons.length > 5, id);
    for (const button of buttons) { assert.equal(button.getAttribute('type'), 'button', id); assert.ok((button.getAttribute('aria-label') || button.textContent).trim().length > 1, `${id} có nút không tên`); }
    // Lật được mười thẻ: bằng hai mũi tên, hoặc bấm thẳng vào thẻ.
    if (['982', '986', '989'].includes(id)) assert.equal(buttons.filter(button => /^Thẻ (?:Một|Hai|Ba|Bốn|Năm|Sáu|Bảy|Tám|Chín|Mười)$/.test(button.getAttribute('aria-label') || button.textContent)).length, 10, id);
    else { assert.ok(said.includes('|Thẻ trước|') && said.includes('|Thẻ tiếp theo|') && said.includes('|Thẻ 1 trên 10|'), id); assert.equal(page.querySelectorAll('.hmd-pager i').length, 10, id); }
    for (const [, src] of html.matchAll(/ (?:src|href)="(\/[^"]+)"/g)) assert.ok(existsSync(new URL('../public' + src, import.meta.url)), `${id} ${src}`);
    // Vẽ hai lần trên một trang: tên mặt cắt và màu chuyển không trùng, tên nào dùng cũng có thật.
    const twice = renderToStaticMarkup(createElement('div', null, ...[0, 1].map(key => createElement(HomeDesignPage, { key, design: by(id), data: sample().data })))), own = ids(twice); assert.equal(new Set(own).size, own.length, id); for (const name of refs(twice)) assert.ok(own.includes(name), `${id} #${name}`);
  }
});

test('mẫu đổi theo giờ: nắng trong số ngày của 962 dâng dần rồi đầy lúc chín giờ tối, trời của 966 tối từ sáu giờ chiều', () => {
  const level = hour => Number(markup('962', { hour }).match(/fill="#15181f" d="M-?[\d.]+ ([\d.]+)C/)[1]), hours = [0, 5, 8, 11, 14, 17, 20, 21, 23].map(level);
  hours.forEach((value, i) => { if (i) assert.ok(value <= hours[i - 1], String(hours)); }); assert.equal(level(21), 46); assert.ok(level(5) > 95 && level(5) < 110);
  for (const [hour, night] of [[4, true], [5, false], [12, false], [17.9, false], [18, true], [23, true]]) { const html = markup('966', { hour }); assert.equal(isEvening(hour), night); assert.equal(html.includes('<div class="hmd hmd966" data-evening="true">'), night, String(hour)); assert.equal(html.includes('#ffe9ad'), night); assert.equal(html.includes('stroke="#15181f"'), !night); }
});

test('thẻ đang xem đổi đúng chỗ: một ô được chọn, căn nhà sáng đèn và mũi nhọn của bong bóng đi theo', () => {
  for (const id of ['982', '986', '989']) for (const card of [0, 4, 9]) {
    const page = parseHTML(`<html><body>${markup(id, { card })}</body></html>`).document, chosen = [...page.querySelectorAll('[role=group][aria-label="Mười thẻ"] button')].map(button => button.getAttribute('aria-pressed')); assert.deepEqual(chosen, CARDS.map((_, i) => String(i === card)), id);
    if (id === '982') { assert.equal(page.querySelectorAll('.hmd-notch').length, 1); assert.ok(page.querySelector('[aria-pressed=true] .hmd-notch')); }
    if (id !== '986') continue;
    const tail = Number(page.querySelector('.hmd-tail').getAttribute('style').match(/left:([\d.]+)px/)[1]), middle = 14 + card * 38.6 + 19.3; assert.ok(Math.abs(14 + tail + 13 - middle) < 1.5, `${card} ${tail}`);
    const walls = [...page.querySelectorAll('rect[height="132"]')]; assert.equal(walls.length, 1); assert.equal(walls[0].getAttribute('fill'), '#ffc71a'); assert.ok(Math.abs(Number(walls[0].getAttribute('x')) + 18.1 - middle) < .2);
  }
});

test('bấm được như trong app: lật thẻ vòng tròn, mở việc, đổi trang giấy của bìa ba ngăn', async () => {
  const { createRoot } = await import('react-dom/client'), host = document.getElementById('root'), root = createRoot(host), one = selector => { const node = host.querySelector(selector); assert.ok(node, selector); return node; }, press = node => act(async () => { node.dispatchEvent(new window.Event('click', { bubbles: true })); });
  const show = async (id, more) => { const { calls, data } = sample(more); await act(async () => root.render(createElement(HomeDesignPage, { key: `${id}${more?.card ?? 0}`, design: by(id), data }))); return calls; };
  for (const id of ['962', '964', '965', '966', '970', '974', '978', '980', '988']) { const calls = await show(id); await press(one('[aria-label="Thẻ trước"]')); await press(one('[aria-label="Thẻ tiếp theo"]')); assert.deepEqual(calls, [['thẻ', 9], ['thẻ', 1]], id); }
  assert.deepEqual(await show('965', { card: 9 }).then(async calls => { await press(one('[aria-label="Thẻ tiếp theo"]')); return calls; }), [['thẻ', 0]]);
  let calls = await show('966'); for (const node of host.querySelectorAll('.hmd-row')) await press(node); for (const node of host.querySelectorAll('.hmd-keys button')) await press(node); assert.deepEqual(calls, [['việc', 0], ['việc', 1], ['nhanh'], ['gần đây'], ['hồ sơ']]);
  calls = await show('989'); await press(host.querySelectorAll('.hmd-pits button')[6]); assert.deepEqual(calls, [['thẻ', 6]]);
  calls = await show('970'); const cover = () => host.querySelector('.hmd-folder svg>path:last-child').getAttribute('fill'), titles = () => [...host.querySelectorAll('.hmd-sheet strong')].map(node => node.textContent), tabs = () => [...host.querySelectorAll('.hmd-tabs button')];
  assert.deepEqual([cover(), titles()], ['#ffc71a', ['Đóng tiền điện']]); await press(tabs()[1]); assert.deepEqual([cover(), titles()], ['#ffd3ad', ['Trả sách', 'Mua kem đánh răng']]); await press(host.querySelectorAll('.hmd-sheet button')[1]); await press(tabs()[2]); assert.deepEqual([cover(), titles()], ['#cfe0ff', ['Về quê']]);
  assert.deepEqual(tabs().map(node => node.getAttribute('aria-pressed')), ['false', 'false', 'true']); assert.deepEqual(calls, [['giấy', 1, 1]]); await act(async () => root.unmount());
});

test('mở mục thấy mười ba hình chỉ để xem; chạm một hình thì xem đúng cỡ, đi được mẫu trước, mẫu sau, ẩn thanh điều khiển và đóng', async () => {
  window.HTMLElement.prototype.showModal = function () { this.setAttribute('open', ''); }; window.HTMLElement.prototype.close = function () { this.removeAttribute('open'); this.dispatchEvent(new window.Event('close')); }; window.HTMLElement.prototype.focus = () => {};
  const { createRoot } = await import('react-dom/client'), root = createRoot(document.getElementById('root')), all = selector => [...document.querySelectorAll(selector)], one = selector => { const node = document.querySelector(selector); assert.ok(node, selector); return node; }, press = node => act(async () => { assert.ok(node); node.dispatchEvent(new window.Event('click', { bubbles: true })); });
  await act(async () => root.render(createElement(HomeLibrary, { navigation: createElement('nav', { id: 'tabs' }) })));
  assert.ok(document.getElementById('tabs')); assert.match(one('.ce-heading').textContent, /App vẫn dùng Màn hình chính hiện tại, chưa dùng mẫu nào trong kho\./); assert.match(one('.hml-hint').textContent, /Việc và ngày giờ trong hình là ví dụ/);
  assert.deepEqual(all('.hml-item h2').map(node => node.textContent), SHELF.map(pair => pair.join(' '))); assert.deepEqual(all('.hml-open').map(node => node.getAttribute('aria-label')), SHELF.map(([id, name]) => `Xem đúng cỡ mẫu ${id}, ${name}`)); assert.equal(all('.hml-canvas[inert][aria-hidden=true]').length, 13); assert.equal(all('.hml-stage[data-short]').length, 13);
  // Phần giữ nguyên của trang là một ảnh chung; bản buổi tối có logo một màu.
  assert.equal(all('.hml-frame[src="/home-designs/frame-v1.webp"]').length, 13); assert.equal(all('.hml-logo').length, 12); assert.equal(all('.hml-top[data-night] .hml-name').length, 1);
  const title = () => `${one('#hml-view-title').textContent} | ${one('#hml-view-count').textContent}`, hidden = () => one('.hml-bar').hasAttribute('data-hidden') && one('.hml-bar').hasAttribute('inert');
  await press(all('.hml-open')[4]); assert.ok(one('.hml-view').hasAttribute('open')); assert.equal(title(), 'Bình minh, vào buổi tối | Mẫu 966 · 5 trên 13'); assert.equal(all('.hml-view .hml-stage:not([data-short])').length, 1); assert.ok(one('.hml-view .hmd966[data-evening]'));
  await press(one('.hml-view-scroll')); assert.ok(hidden()); await press(one('.hml-view-scroll')); assert.ok(!hidden()); await press(one('[aria-label="Mẫu sau"]')); assert.equal(title(), 'Bìa ba ngăn | Mẫu 970 · 6 trên 13'); for (let i = 0; i < 6; i++) await press(one('[aria-label="Mẫu trước"]')); assert.equal(title(), 'Ô ăn quan | Mẫu 989 · 13 trên 13');
  const key = name => act(async () => { const event = new window.Event('keydown', { bubbles: true }); event.key = name; one('.hml-view').dispatchEvent(event); }); await key('ArrowRight'); assert.equal(title(), 'Ngày đầy nắng | Mẫu 962 · 1 trên 13'); await key('ArrowLeft'); assert.equal(title(), 'Ô ăn quan | Mẫu 989 · 13 trên 13');
  await press(one('.hml-view [aria-label="Đóng"]')); assert.equal(all('.hml-view').length, 0); await act(async () => root.unmount());
});

test('kho chỉ tải khi mở mục Màn hình chính, không đi cùng app; chữ đủ to, chỗ bấm đủ lớn, ảnh đủ nhẹ', () => {
  const workspace = read('components/editorial-workspace.tsx'), designs = read('components/home-designs.tsx'), library = read('components/home-library.tsx'), css = read('app/home-designs.css'), frame = read('app/home-library.css');
  assert.match(workspace, /<button type="button" aria-pressed=\{current === "homes"\} onClick=\{\(\) => choose\("homes"\)\}><House size=\{17\}\/> Màn hình chính<\/button>/); assert.match(workspace, /\{homesOpened && <div hidden=\{view !== "homes"\} inert=\{view !== "homes"\}>\s*<Homes navigation=\{tabs\("homes"\)\}\/>/);
  assert.match(workspace, /import\("\.\/home-library"\)\.then\(/); assert.doesNotMatch(workspace, /from "\.\/home-/);
  const users = readdirSync(new URL('../components/', import.meta.url)).filter(name => /\.tsx?$/.test(name) && /["'`][./]*(?:app)?\/home-(?:library|designs)(?:\.css)?["'`]/.test(read('components/' + name))); assert.deepEqual(users.sort(), ['editorial-workspace.tsx', 'home-library.tsx']);
  for (const path of ['app/layout.tsx', 'app/page.tsx', 'app/quan-tri/noi-dung/page.tsx', 'web-pages/app-styles.ts', 'mobile/app-styles.ts', 'components/home-highlights.tsx']) assert.doesNotMatch(read(path), /home-(?:library|designs)/, path);
  // Dữ liệu mẫu không mang tên, email hay số điện thoại của ai.
  assert.doesNotMatch(designs + library, /[\w.+-]+@[\w-]+\.\w|\b0\d{8,}\b|Nguyễn/);
  // Kiểu của mẫu nằm trong lớp .hmd, của mục nằm trong lớp .hml; mẫu nào cũng có kiểu riêng.
  const sheet = postcss.parse(css); sheet.walkRules(rule => { for (const selector of rule.selectors) assert.match(selector, /^(?:\.hmd(?:\d{3})?(?:[-. :[]|$)|:is\(\.hmd\d{3}(?:,\.hmd\d{3})*\) )/, selector); }); postcss.parse(frame).walkRules(rule => { for (const selector of rule.selectors) assert.match(selector, /^\.hml(?:[-. :[]|$)/, selector); });
  for (const id of Object.keys(NAMES)) assert.ok(css.includes(`\n.hmd${id} .hmd-ground {`), id);
  // Chữ từ 14 điểm trở lên, cả chữ vẽ trong hình.
  sheet.walkDecls('font-size', ({ value }) => assert.ok(parseFloat(value) >= 14 && value.endsWith('px'), value)); for (const [, size] of designs.matchAll(/fontSize="([\d.]+)"/g)) assert.ok(Number(size) >= 14, size);
  assert.match(css, /\.hmd \.hmd-keys button \{[^}]*width:44px; height:44px;/); assert.match(css, /\.hmd \.hmd-pager button \{ position:relative;[^}]*width:28px; height:28px;/); assert.match(css, /\.hmd-pager button::after \{ content:""; position:absolute; inset:-8px; \}/); assert.match(frame, /\.hml-round \{[^}]*width:44px; height:44px;/);
  assert.match(frame, /\.hml-canvas \{[^}]*width:414px; height:896px; transform:scale\(var\(--hml-scale,\.44\)\); transform-origin:0 0; \}/);
  // Ảnh phần giữ nguyên của trang: gấp đôi khung vẽ, nền trong suốt.
  const folder = new URL('../public/home-designs/', import.meta.url); assert.deepEqual(readdirSync(folder).sort(), ['frame-v1.webp', 'ground-v1.webp']); assert.ok(statSync(new URL('ground-v1.webp', folder)).size < 3000); const file = readFileSync(new URL('frame-v1.webp', folder)); assert.ok(statSync(new URL('frame-v1.webp', folder)).size < 140_000); assert.equal(file.toString('latin1', 12, 16), 'VP8X'); assert.ok(file[20] & 16); assert.deepEqual([file.readUIntLE(24, 3) + 1, file.readUIntLE(27, 3) + 1], [828, 1792]);
});
