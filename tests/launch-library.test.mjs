// Kho màn hình khởi động ở Quản trị nội dung, mục Màn hình khởi động: tám mẫu chạy thử được, tải riêng khi mở mục, app chưa dùng mẫu nào.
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
const NAMES = { 777: 'Lỗ khoá', 870: 'Tường chữ', 882: 'Hoa mai nở', 892: 'Khối chữ rơi', 909: 'Con lắc Newton', 918: 'Khung biến hình', 937: 'Cửa vẽ phấn', 944: 'Rẽ mây' }, FOLDER = new URL('../public/launch-designs/', import.meta.url);
/** Gộp các tệp vào một gói để mọi phần dùng chung một bản mã. */
async function load(...entries) {
  const runtime = new URL('../.sites-runtime/', import.meta.url); await mkdir(runtime, { recursive: true });
  const dir = await mkdtemp(new URL('launch-library-', runtime));
  try {
    const outfile = dir + '/page.mjs', contents = entries.map(entry => `export * from ${JSON.stringify(new URL('../components/' + entry, import.meta.url).pathname)};`).join('\n');
    await build({ stdin: { contents, resolveDir: new URL('..', import.meta.url).pathname, loader: 'ts' }, outfile, bundle: true, platform: 'node', format: 'esm', packages: 'external', jsx: 'automatic', loader: { '.css': 'empty' }, logLevel: 'warning' });
    return await import(outfile);
  } finally { await rm(dir, { recursive: true, force: true }); }
}
const { window, document } = parseHTML('<html><body><div id="root"></div></body></html>'); Object.assign(globalThis, { window, document, HTMLElement: window.HTMLElement, IS_REACT_ACT_ENVIRONMENT: true });
const { LAUNCH_DESIGNS, LAUNCH_SHELF, LaunchLibrary, LaunchKeyhole, LAUNCH_PIECES, FULL_NAME, LETTERS, Stage, launchArt, W, H, HEADER } = await load('launch-library.tsx', 'launch-designs.ts', 'launch-keyhole.tsx', 'launch-kit.ts', 'launch-screen.tsx');
const canvas = () => document.createElementNS('http://www.w3.org/2000/svg', 'svg'), open = (design, theme) => { const svg = canvas(), draw = design.build(new Stage(svg, theme)); return { svg, draw }; };
const ids = html => [...html.matchAll(/ id="([^"]+)"/g)].map(found => found[1]), refs = html => [...html.matchAll(/(?:url\(#|href="#)([^")]+)/g)].map(found => found[1]);
/** Phần nhìn thấy được: bỏ những nhóm đang ẩn hẳn. */
const visible = svg => { const copy = svg.cloneNode(true); for (const node of [...copy.querySelectorAll('*')]) if (node.getAttribute('display') === 'none' || node.hasAttribute('opacity') && !Number(node.getAttribute('opacity'))) node.remove(); return copy.outerHTML; };

test('kho giữ đủ tám mẫu đã chọn, đúng số, đúng tên, có lời tả ngắn', () => {
  assert.deepEqual(LAUNCH_SHELF.map(({ id, name }) => [id, name]), Object.entries(NAMES)); assert.deepEqual(LAUNCH_DESIGNS.map(({ id }) => id), Object.keys(NAMES).slice(1));
  for (const { id, note } of LAUNCH_SHELF) assert.ok(note.length > 40 && note.length < 110 && note.endsWith('.'), id);
  for (const { id, seconds, still } of LAUNCH_DESIGNS) assert.ok(seconds > 4 && seconds < 5.5 && still > 1 && still <= 3.2, id);
  // Tám chữ và cả tên app ghép từ đúng mười hai mảnh của màn hình khởi động đang chạy.
  assert.equal(FULL_NAME, LAUNCH_PIECES.join('')); assert.equal([...LETTERS.map(letter => letter.shape).join('')].sort().join(''), [...FULL_NAME].sort().join(''));
});

test('khung nào vẽ ra cũng sạch: số đủ, mặt cắt và màu chuyển đều có thật, mở nhiều mẫu cùng lúc không trùng tên', () => {
  const all = [];
  for (const design of LAUNCH_DESIGNS) for (const theme of ['light', 'dark']) {
    const { svg, draw } = open(design, theme);
    for (let time = 0; time <= design.seconds + .001; time += .11) { draw(time); const html = svg.outerHTML; assert.doesNotMatch(html, /NaN|undefined|Infinity|null/, `${design.id} ${theme} ${time.toFixed(2)}`); if (time < .1) { const own = new Set(ids(html)); for (const name of refs(html)) assert.ok(own.has(name), `${design.id} #${name}`); } }
    assert.doesNotMatch(svg.outerHTML, /<filter|mix-blend|<script|<foreignObject|\bon\w+=/, design.id); assert.ok(svg.querySelectorAll('*').length < 520, design.id); all.push(...ids(svg.outerHTML));
  }
  assert.equal(new Set(all).size, all.length);
});

test('vẽ theo thời gian: quay về giây cũ thì ra đúng hình cũ; lúc đầu chưa thấy app, lúc cuối app hiện đủ và tên app nằm đúng chỗ logo', () => {
  for (const design of LAUNCH_DESIGNS) for (const theme of ['light', 'dark']) {
    const { svg, draw } = open(design, theme), key = /launch-\d+-/g, at = time => { draw(time); return visible(svg).replace(key, ''); }, first = at(design.still); at(design.seconds); assert.ok(at(design.still) === first, `${design.id} ${theme} vẽ lại ra hình khác`);
    // Lúc đầu app còn bị che: 870 che bằng mười một hàng chữ, 882 và 892 bằng khuôn chưa mở, các mẫu còn lại chưa vẽ trang.
    const shut = () => [...svg.querySelectorAll('clipPath>path')].some(node => node.getAttribute('d') === 'M0 0'), start = at(0);
    if (design.id === '870') assert.equal(svg.querySelectorAll('g>rect[width="430"]').length, 11); else if (['882', '892'].includes(design.id)) assert.ok(shut(), design.id); else assert.ok(!start.includes('/launch-designs/'), design.id);
    const last = at(design.seconds); assert.ok(last.includes(launchArt(theme).home), design.id); if (design.id !== '870') assert.ok(!shut(), design.id);
    assert.ok(last.includes(`translate(${HEADER.x.toFixed(2)} ${HEADER.y.toFixed(2)}) scale(${HEADER.k})`) || design.id === '892', design.id);
  }
  // 892: tám khối đáp xuống đúng tám ô đầu của lưới ứng dụng, bốn ô còn lại hiện sau.
  const { svg, draw } = open(LAUNCH_DESIGNS[2], 'light'); draw(LAUNCH_DESIGNS[2].seconds); const tiles = [...svg.querySelectorAll('image')].filter(node => node.getAttribute('href').includes('tiles-')); assert.equal(tiles.length, 24);
  const spots = [...new Set(tiles.map(node => node.parentNode.parentNode))].map(node => node.getAttribute('transform').match(/^translate\(([\d.]+) ([\d.]+)\)/).slice(1).map(Number)).sort((a, b) => a[1] - b[1] || a[0] - b[0]);
  assert.deepEqual(spots.map(([x, y]) => [Math.round(x), Math.round(y)]), Array.from({ length: 12 }, (_, i) => [Math.round(60.375 + i % 4 * 97.75), Math.round(381.61 + Math.floor(i / 4) * 81)]));
});

test('ba mẫu mở lối vào app: khung 918 nở kín màn hình, trang Hôm nay của 937 nằm trọn trong lòng cửa rồi lớn dần tới cỡ thật, 937 và 944 kết thúc khi Cò Vàng đã vào ô Trợ lý', () => {
  const by = id => LAUNCH_DESIGNS.find(design => design.id === id), numbers = text => text.match(/-?[\d.]+/g).map(Number), hidden = node => { for (let at = node; at?.getAttribute; at = at.parentNode) if (at.getAttribute('display') === 'none' || at.getAttribute('opacity') === '0.000') return true; return false; };
  for (const theme of ['light', 'dark']) {
    // 918: mỗi lúc chỉ vẽ căn phòng đang thấy; cuối cùng khung rộng hơn màn hình.
    const frame = open(by('918'), theme), rooms = () => [0, 344, 688, 1032].filter(x => !hidden(frame.svg.querySelector(`g[transform="translate(${x} 0) rotate(0) scale(1)"]`))); frame.draw(.5); assert.deepEqual(rooms(), [0]); frame.draw(1.1); assert.deepEqual(rooms(), [344]); frame.draw(2.3); assert.deepEqual(rooms(), [1032]); frame.draw(4.7); assert.deepEqual(rooms(), []); assert.ok([...frame.svg.querySelectorAll('clipPath>path')].some(node => node.getAttribute('d') === 'M-9 -9H423V905H-9Z'));
    // 937: cửa cao từ 247 tới 664, rộng 178 điểm, vòm bán kính 89 có tâm ở độ cao 336.
    const door = open(by('937'), theme), page = [...door.svg.querySelectorAll('image')].find(node => node.getAttribute('href') === launchArt(theme).home).parentNode, plane = () => { const [, y, size] = numbers(page.getAttribute('transform')); return { size, top: y - H / 2 * size, bottom: y + H / 2 * size, half: W / 2 * size }; }, sizes = [];
    door.draw(1.5); assert.ok(hidden(page)); door.draw(3.1); assert.ok(!hidden(page)); const { top, bottom, half } = plane(); assert.ok(half < 89 && bottom < 664 && Math.hypot(half, 336 - top) < 89, `${half} ${top} ${bottom}`);
    for (let time = 3.3; time < 4.5; time += .02) { door.draw(time); sizes.push(plane().size); } sizes.forEach((size, i) => { if (i) assert.ok(size >= sizes[i - 1] && size - sizes[i - 1] < .045, String(size)); }); assert.equal(sizes.at(-1), 1);
    for (const id of ['937', '944']) {
      const { svg, draw } = open(by(id), theme), tile = [...svg.querySelectorAll('svg')].filter(node => node.getAttribute('x') === '172' && node.getAttribute('y') === '802').at(-1), birds = [...svg.querySelectorAll('path')].filter(node => node.getAttribute('d')?.startsWith('M-16-70C')); assert.equal(birds.length, id === '937' ? 1 : 2);
      draw(by(id).still); assert.ok(hidden(tile)); assert.ok(birds.some(node => !hidden(node))); draw(by(id).seconds); assert.ok(!hidden(tile)); assert.ok(birds.every(hidden));
    }
  }
  // Các mảnh của trang Hôm nay: nằm gọn trong tấm ảnh, không chồng lên nhau, tấm ảnh đúng cỡ gấp đôi.
  const { svg } = open(by('944'), 'light'), cells = [...svg.querySelectorAll('svg')].map(node => numbers(node.getAttribute('viewBox'))), [sheet] = [...svg.querySelectorAll('svg>image')].map(node => [Number(node.getAttribute('width')), Number(node.getAttribute('height'))]); assert.equal(cells.length, 47);
  cells.forEach(([x, y, width, height], i) => { assert.ok(x >= 0 && y >= 0 && x + width <= sheet[0] && y + height <= sheet[1]); for (const [ox, oy, w, h] of cells.slice(i + 1)) assert.ok(x >= ox + w || ox >= x + width || y >= oy + h || oy >= y + height, `${x} ${y}`); });
  for (const theme of ['light', 'dark']) { const file = readFileSync(new URL(launchArt(theme).pieces.split('/').pop(), FOLDER)); assert.equal(file.toString('latin1', 12, 16), 'VP8X'); assert.deepEqual([file.readUIntLE(24, 3) + 1, file.readUIntLE(27, 3) + 1], sheet.map(size => size * 2)); }
});

test('mẫu 777 vẽ được ngay từ máy chủ, sáng và tối, đứng yên khi chỉ xem hình nhỏ; hai bản trên một trang không lẫn mặt cắt', () => {
  const html = theme => renderToStaticMarkup(createElement('div', null, createElement(LaunchKeyhole, { theme, play: false }), createElement(LaunchKeyhole, { theme, play: true })));
  for (const theme of ['light', 'dark']) {
    const page = html(theme); assert.equal(page.split(`<svg class="lk" data-theme="${theme}"`).length - 1, 2); assert.equal(page.split('data-still="true"').length - 1, 1);
    const own = ids(page); assert.equal(own.length, 14); assert.equal(new Set(own).size, 14); for (const name of refs(page)) assert.ok(own.includes(name), name);
  }
  const sheet = postcss.parse(read('app/launch-keyhole.css')), live = postcss.parse(read('app/launch-screen.css')), frames = css => { const names = []; css.walkAtRules('keyframes', rule => { names.push(rule.params); }); return names; };
  sheet.walkRules(rule => { if (rule.parent.type === 'root') for (const selector of rule.selectors) assert.match(selector, /^\.lk(?:[-. [:]|$)/, selector); });
  // Tên chuyển động không đè lên màn hình khởi động đang chạy.
  for (const name of frames(sheet)) { assert.match(name, /^lk-/); assert.ok(!frames(live).includes(name), name); } assert.match(read('app/launch-keyhole.css'), /\n\.lk\[data-still\] \* \{ animation:none!important; \}/);
});

test('mở mục thấy tám hình đứng yên, đổi được sáng tối; chạm một hình thì chạy thử, chạy xong hiện thanh điều khiển, đi được mẫu trước, mẫu sau và đóng', async () => {
  let calm = false, wide = false, clock = 0, queue = []; const noop = () => {};
  window.matchMedia = query => ({ matches: query.includes('reduced-motion') ? calm : wide, addEventListener: noop, removeEventListener: noop });
  Object.assign(globalThis, { requestAnimationFrame: run => queue.push(run), cancelAnimationFrame: id => { queue[id - 1] = noop; }, Image: class { decode() { return Promise.resolve(); } } });
  window.HTMLElement.prototype.showModal = function () { this.setAttribute('open', ''); }; window.HTMLElement.prototype.close = function () { this.removeAttribute('open'); this.dispatchEvent(new window.Event('close')); }; window.HTMLElement.prototype.focus = noop;
  const { createRoot } = await import('react-dom/client'), root = createRoot(document.getElementById('root')), all = selector => [...document.querySelectorAll(selector)], one = selector => { const node = document.querySelector(selector); assert.ok(node, selector); return node; };
  const click = node => act(async () => { assert.ok(node); node.dispatchEvent(new window.Event('click', { bubbles: true })); }), pass = seconds => act(async () => { for (let i = 0; i < seconds * 20; i++) { clock += 50; const now = queue; queue = []; for (const run of now) run(clock); await null; } }), title = () => one('#lsl-view-title').textContent, hidden = () => one('.lsl-bar').hasAttribute('data-hidden');
  await act(async () => root.render(createElement(LaunchLibrary, { navigation: createElement('nav', { id: 'tabs' }) })));
  assert.ok(document.getElementById('tabs')); assert.match(one('.ce-heading').textContent, /App đang chạy mẫu 850 Nắng dâng đầy chữ, chưa dùng mẫu nào trong kho\./); assert.match(read('components/launch-screen.tsx'), /Màn hình khởi động "Nắng dâng đầy chữ" \(mẫu 850\)/);
  assert.deepEqual(all('.lsl-item h2').map(node => node.textContent), Object.entries(NAMES).map(([id, name]) => `${id} ${name}`)); assert.deepEqual(all('.lsl-open').map(node => node.getAttribute('aria-label')), Object.entries(NAMES).map(([id, name]) => `Chạy thử mẫu ${id}, ${name}`));
  assert.equal(all('.lsl-stage[inert][aria-hidden=true]').length, 8); assert.equal(all('.lk[data-still]').length, 1); await pass(1); assert.ok(all('.lsl-stage').every(node => node.getAttribute('data-theme') === 'light'));
  await click(all('.acl-seg button')[1]); assert.ok(all('.lsl-stage').every(node => node.getAttribute('data-theme') === 'dark')); await click(all('.acl-seg button')[0]);
  // Chạy thử: thanh điều khiển ẩn trong lúc chạy, tới lúc vào app thì hiện lại.
  await click(all('.lsl-open')[1]); assert.equal(title(), 'Mẫu 870 · Tường chữ'); assert.ok(one('.lsl-view').hasAttribute('open')); assert.equal(all('.lsl-view .lsl-stage').length, 1); assert.ok(hidden()); assert.ok(one('.lsl-bar').hasAttribute('inert')); await pass(3); assert.ok(hidden()); await pass(2.4); assert.ok(!hidden()); assert.equal(one('.lsl-replay').textContent.trim(), 'Chạy lại');
  await click(one('.lsl-tap')); assert.ok(hidden()); assert.equal(one('.lsl-tap').getAttribute('aria-label'), 'Hiện thanh điều khiển'); await click(one('.lsl-tap')); assert.ok(!hidden()); await click(one('.lsl-replay')); assert.ok(hidden()); await pass(5.4); assert.ok(!hidden());
  await click(one('[aria-label="Mẫu trước"]')); assert.equal(title(), 'Mẫu 777 · Lỗ khoá'); assert.equal(all('.lsl-view .lk').length, 1); assert.equal(all('.lsl-view .lk[data-still]').length, 0); assert.ok(one('.lsl-view .lsl-stage>svg').outerHTML.includes(launchArt('light').home));
  await click(one('[aria-label="Mẫu trước"]')); assert.equal(title(), 'Mẫu 944 · Rẽ mây'); await click(one('[aria-label="Mẫu sau"]')); assert.equal(title(), 'Mẫu 777 · Lỗ khoá'); await click(all('.lsl-pick button')[1]); assert.deepEqual(all('.lsl-stage').map(node => node.getAttribute('data-theme')), Array(9).fill('dark'));
  await click(one('.lsl-view [aria-label="Đóng"]')); assert.equal(all('.lsl-view').length, 0);
  // Máy bật giảm chuyển động: chỉ đứng yên, bấm Chạy thử mới chạy.
  calm = true; await click(all('.lsl-open')[2]); assert.ok(!hidden()); assert.equal(one('.lsl-replay').textContent.trim(), 'Chạy thử'); await click(one('[aria-label="Mẫu sau"]')); assert.ok(!hidden()); await click(one('.lsl-replay')); assert.ok(hidden()); await click(one('.lsl-view [aria-label="Đóng"]'));
  // Máy tính: sáng và tối cạnh nhau, thanh điều khiển luôn hiện.
  calm = false; wide = true; await act(async () => root.unmount()); const desk = createRoot(document.getElementById('root')); await act(async () => desk.render(createElement(LaunchLibrary))); await click(all('.lsl-open')[4]); assert.deepEqual(all('.lsl-view .lsl-stage').map(node => node.getAttribute('data-theme')), ['light', 'dark']); assert.ok(!hidden()); assert.equal(all('.lsl-pick,.lsl-tap').length, 0); await act(async () => desk.unmount());
});

test('kho chỉ tải khi mở mục Màn hình khởi động, không đi cùng app; ảnh đủ nhẹ; nút đủ lớn để chạm', () => {
  const workspace = read('components/editorial-workspace.tsx'), css = read('app/launch-library.css'), files = readdirSync(FOLDER).sort(), sizes = files.map(name => statSync(new URL(name, FOLDER)).size);
  assert.match(workspace, /<button type="button" aria-pressed=\{current === "launches"\} onClick=\{\(\) => choose\("launches"\)\}><Rocket size=\{17\}\/> Màn hình khởi động<\/button>/); assert.match(workspace, /\{launchesOpened && <div hidden=\{view !== "launches"\} inert=\{view !== "launches"\}>\s*<Launches navigation=\{tabs\("launches"\)\}\/>/);
  assert.match(workspace, /import\("\.\/launch-library"\)\.then\(/); assert.doesNotMatch(workspace, /from "\.\/launch/);
  const users = readdirSync(new URL('../components/', import.meta.url)).filter(name => /\.tsx?$/.test(name) && /["'`][./]*\/launch-(?:library|designs|openings|pieces|cast|kit|keyhole)["'`]/.test(read('components/' + name))); assert.deepEqual(users.sort(), ['editorial-workspace.tsx', 'launch-cast.ts', 'launch-designs.ts', 'launch-keyhole.tsx', 'launch-library.tsx', 'launch-openings.ts', 'launch-pieces.ts']);
  for (const path of ['app/layout.tsx', 'app/page.tsx', 'app/quan-tri/noi-dung/page.tsx', 'web-pages/app-styles.ts', 'mobile/app-styles.ts', 'components/launch-screen.tsx', 'app/launch-screen.css']) assert.doesNotMatch(read(path), /launch-(?:library|designs|openings|pieces|cast|kit|keyhole)/, path);
  assert.deepEqual(files, ['light', 'dark'].flatMap(theme => Object.values(launchArt(theme)).map(path => path.split('/').pop())).sort()); assert.ok(Math.max(...sizes) < 135_000 && sizes.reduce((sum, size) => sum + size, 0) < 440_000, sizes.join(' '));
  postcss.parse(css).walkRules(rule => { for (const selector of rule.selectors) assert.match(selector, /^\.lsl(?:[-. :]|$)/, selector); });
  assert.match(css, /\.lsl-round \{[^}]*width:44px; height:44px;/); assert.match(css, /\.lsl-pick button \{[^}]*min-height:44px;/); assert.match(css, /\.lsl-replay \{[^}]*min-height:48px;/); assert.ok(css.includes(`aspect-ratio:${W}/${H}`));
});
