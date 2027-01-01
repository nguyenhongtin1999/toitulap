// Kho hình ở Quản trị nội dung, mục Hình minh hoạ: đủ hình, đúng mã, đúng số mẫu; tìm và lọc được; xem lớn, đổi nền, thêm viền, lưu về máy; chỉ tải khi mở mục.
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { mkdir, mkdtemp, rm } from 'node:fs/promises';
import test from 'node:test';
import { build } from 'esbuild';
import { parseHTML } from 'linkedom';
import postcss from 'postcss';
import { act, createElement } from 'react';

const read = path => readFileSync(new URL('../' + path, import.meta.url), 'utf8');
async function load(...entries) {
  const runtime = new URL('../.sites-runtime/', import.meta.url); await mkdir(runtime, { recursive: true });
  const dir = await mkdtemp(new URL('art-library-', runtime));
  try {
    const outfile = dir + '/page.mjs', contents = entries.map(entry => `export * from ${JSON.stringify(new URL('../' + entry, import.meta.url).pathname)};`).join('\n');
    await build({ stdin: { contents, resolveDir: new URL('..', import.meta.url).pathname, loader: 'ts' }, outfile, bundle: true, platform: 'node', format: 'esm', packages: 'external', jsx: 'automatic', loader: { '.css': 'empty' }, logLevel: 'warning' });
    return await import(outfile);
  } finally { await rm(dir, { recursive: true, force: true }); }
}
const { window, document } = parseHTML('<html><body><div id="root"></div></body></html>');
Object.assign(globalThis, { window, document, HTMLElement: window.HTMLElement, IS_REACT_ACT_ENVIRONMENT: true });
const { ART_GROUPS, ART_LIBRARY, ArtLibrary, artFileName, artLarge, artSmall, madeFor, searchArt } = await load('lib/art-library.ts', 'components/art-library.tsx');

const folder = new URL('../public/art-library/', import.meta.url), webp = dir => readdirSync(new URL(dir, folder)).filter(name => name.endsWith('.webp')).sort();
/** Cỡ ảnh đọc từ đầu tệp WebP. */
function sizeOf(url) {
  const data = readFileSync(url), kind = data.toString('latin1', 12, 16);
  if (kind === 'VP8X') return [1 + data.readUIntLE(24, 3), 1 + data.readUIntLE(27, 3)];
  if (kind === 'VP8 ') return [data.readUInt16LE(26) & 0x3fff, data.readUInt16LE(28) & 0x3fff];
  const bits = data.readUInt32LE(21); return [1 + (bits & 0x3fff), 1 + (bits >>> 14 & 0x3fff)];
}
const by = code => ART_LIBRARY.find(piece => piece.code === code), names = list => list.map(({ name }) => name);

test('đủ 141 hình, mã H1 tới H141 theo thứ tự; tên và tệp không trùng; số mẫu nằm trong 278 đến 442', () => {
  assert.equal(ART_LIBRARY.length, 141); assert.deepEqual(ART_LIBRARY.map(({ code }) => code), Array.from({ length: 141 }, (_, index) => `H${index + 1}`));
  for (const field of ['file', 'name']) assert.equal(new Set(ART_LIBRARY.map(piece => piece[field])).size, 141, field);
  for (const { code, name, file, from, group, marks } of ART_LIBRARY) {
    assert.match(file, /^[a-z]+(?:-[a-z]+)*$/, code); assert.ok(name.length >= 4 && name.length <= 30 && name === name.normalize('NFC'), `${code} ${name}`); assert.ok(from.length && from.every((number, index) => number >= 278 && number <= 442 && (!index || number > from[index - 1])), `${code} ${from}`);
    assert.equal(marks.includes('tile'), group === 'textures', code); if (marks.includes('rim')) assert.ok(!marks.some(mark => mark !== 'rim'), code); if (marks.includes('scene')) assert.ok(marks.includes('solid'), code);
  }
  assert.deepEqual(Object.fromEntries(ART_GROUPS.map(({ id }) => [id, ART_LIBRARY.filter(({ group }) => group === id).length])), { wallets: 15, money: 14, friends: 14, locks: 11, nature: 12, travel: 12, play: 13, desk: 12, things: 13, scenes: 3, flat: 17, textures: 5 });
  // Mã đã nhắc trong app và trong lời giới thiệu thì phải còn đúng hình.
  assert.deepEqual(['H1', 'H41', 'H44', 'H46', 'H120', 'H141'].map(code => by(code).name), ['Ví xanh và tiền', 'Mèo thần tài', 'Ổ khóa tím', 'Ổ khóa xanh, mở', 'Bánh vòng hai vị', 'Giấy in xốp']); assert.deepEqual(by('H46').from, [441]);
});

test('hình nào cũng có bản nhỏ và bản lớn trong app, đúng cỡ đã ghi, đủ nét để dùng lại và đủ nhẹ; không có tệp thừa', () => {
  const files = ART_LIBRARY.map(({ file }) => `${file}-v1.webp`).sort(); assert.deepEqual(webp('./'), files); assert.deepEqual(webp('large/'), files); let small = 0, large = 0;
  for (const piece of ART_LIBRARY) {
    const near = new URL('../public' + artSmall(piece), import.meta.url), far = new URL('../public' + artLarge(piece), import.meta.url), weight = [near, far].map(url => statSync(url).size); small += weight[0]; large += weight[1];
    assert.deepEqual(sizeOf(far), [piece.width, piece.height], piece.code); assert.ok(weight[0] < 90_000 && weight[1] < 260_000, `${piece.code} ${weight}`);
    if (!piece.marks.includes('tile')) assert.ok(Math.max(piece.width, piece.height) >= 560, `${piece.code} ${piece.width}x${piece.height}`);
    const [width, height] = sizeOf(near); assert.ok(Math.max(width, height) >= 320 && Math.abs(Math.log(width / height / (piece.width / piece.height))) < .12 || piece.marks.includes('tile'), `${piece.code} ${width}x${height}`);
  }
  assert.ok(small < 2_000_000, `nhỏ ${small}`); assert.ok(large < 9_000_000, `lớn ${large}`);
});

test('tìm theo tên có dấu hay không dấu, từ gần nghĩa, mã và số mẫu; lọc thêm theo nhóm', () => {
  assert.deepEqual(names(searchArt('mèo')), ['Mèo thần tài', 'Mèo thần tài che mắt']); assert.deepEqual(searchArt('MEO  than'), searchArt('mèo thần')); assert.deepEqual(names(searchArt('khoá xanh')), names(searchArt('khóa xanh')));
  assert.deepEqual(names(searchArt('mẫu 441')), ['Ổ khóa tím', 'Ổ khóa xanh, đóng', 'Ổ khóa xanh, mở', 'Ổ khóa hồng, đóng', 'Ổ khóa hồng, mở']); assert.deepEqual(searchArt('441'), searchArt('mau 441')); assert.deepEqual(names(searchArt('h41')), ['Mèo thần tài']); assert.deepEqual(names(searchArt('41')), ['Mèo thần tài']);
  assert.deepEqual(names(searchArt('donut')), ['Bánh vòng hai vị']); assert.ok(searchArt('tết').length >= 2); assert.ok(searchArt('heo').every(({ name, find }) => /heo/i.test(name + find))); assert.equal(searchArt('').length, 141); assert.equal(searchArt('  ', 'locks').length, 11); assert.deepEqual(names(searchArt('hoa vàng', 'locks')), ['Két sắt tím và hoa vàng']);
  for (const nothing of ['zzz', 'mẫu 999', 'h999', 'mèo xanh']) assert.deepEqual(searchArt(nothing), [], nothing);
  assert.equal(artFileName(by('H41')), 'H41-meo-than-tai.png'); assert.equal(new Set(ART_LIBRARY.map(artFileName)).size, 141); assert.ok(ART_LIBRARY.every(piece => /^H\d+(?:-[a-z0-9]+)+\.png$/.test(artFileName(piece))));
  assert.equal(madeFor(by('H1')), 'Mẫu 278, 292, 319, 349'); assert.equal(madeFor(by('H1'), 2), 'Mẫu 278, 292…'); assert.equal(madeFor(by('H6'), 2), 'Mẫu 378, 382, 388');
});

test('mở mục thấy đủ hình theo nhóm; lọc, tìm, xóa tìm; chạm một hình thì xem lớn, đổi nền, bật tắt viền, qua lại, lưu về máy', async () => {
  const { createRoot } = await import('react-dom/client');
  // Trình duyệt giả: ảnh tải xong ngay, khung vẽ ghi lại từng lệnh.
  const drawn = [], saved = [], shared = [], dropped = []; let broken = false, coarse = false;
  const pen = canvas => ({ drawImage: (...args) => { canvas.count = (canvas.count ?? 0) + 1; canvas.last = args.slice(1); }, fillRect() {} });
  const create = document.createElement.bind(document);
  document.createElement = (tag, ...rest) => {
    const node = create(tag, ...rest);
    if (tag === 'canvas') { Object.defineProperties(node, { width: { value: 0, writable: true }, height: { value: 0, writable: true } }); const context = pen(node); node.getContext = () => context; node.toBlob = (done, type) => { drawn.push({ width: node.width, height: node.height, count: node.count, at: node.last }); done(new Blob(['x'], { type })); }; }
    if (tag === 'a') node.click = () => saved.push([node.getAttribute('href') ?? node.href, node.getAttribute('download') ?? node.download]);
    return node;
  };
  globalThis.Image = class { set src(value) { this.url = value; const piece = ART_LIBRARY.find(item => artLarge(item) === value); assert.ok(piece, value); this.naturalWidth = piece.width; this.naturalHeight = piece.height; } decode() { return broken ? Promise.reject(new Error('mạng')) : Promise.resolve(); } };
  let serial = 0; URL.createObjectURL = file => `blob:${++serial}:${file.name}`; URL.revokeObjectURL = url => dropped.push(url);
  window.matchMedia = () => ({ matches: coarse }); const before = Object.getOwnPropertyDescriptor(globalThis, 'navigator'); Object.defineProperty(globalThis, 'navigator', { configurable: true, value: { canShare: ({ files }) => files.length === 1, share: async ({ files }) => { shared.push(files[0].name); } } });
  window.HTMLElement.prototype.showModal = function () { this.setAttribute('open', ''); }; window.HTMLElement.prototype.close = function () { this.removeAttribute('open'); this.dispatchEvent(new window.Event('close')); }; window.HTMLElement.prototype.focus = () => {};

  const root = createRoot(document.getElementById('root')), all = selector => [...document.querySelectorAll(selector)], one = selector => { const node = document.querySelector(selector); assert.ok(node, selector); return node; };
  const press = node => act(async () => { assert.ok(node); node.dispatchEvent(new window.Event('click', { bubbles: true })); }), chip = text => all('.arl-groups button').find(node => node.textContent.startsWith(text));
  const type = value => act(async () => { const input = one('.arl-find input'); Object.getOwnPropertyDescriptor(Object.getPrototypeOf(input), 'value')?.set?.call(input, value); input.setAttribute('value', value); const key = Object.keys(input).find(name => name.startsWith('__reactProps$')); input[key].onChange({ target: { value } }); });
  await act(async () => root.render(createElement(ArtLibrary, { navigation: createElement('nav', { id: 'tabs' }) })));
  assert.ok(document.getElementById('tabs')); assert.match(one('.ce-heading').textContent, /141 hình tạo mới trong lúc làm mẫu 278 đến 442/); assert.equal(all('.arl-item').length, 141); assert.deepEqual(all('.arl-group h2').map(node => node.textContent), ART_GROUPS.map(({ id, name }) => `${name} ${ART_LIBRARY.filter(({ group }) => group === id).length} hình`));
  assert.equal(all('.arl-item h3')[40].textContent, 'H41 Mèo thần tài'); assert.equal(all('.arl-open')[40].getAttribute('aria-label'), 'Xem hình H41, Mèo thần tài'); assert.ok(all('.arl-open img').every(node => node.getAttribute('loading') === 'lazy' && node.getAttribute('alt') === '')); assert.equal(all('.arl-view').length, 0); assert.equal(drawn.length, 0);

  await press(chip('Khóa và két')); assert.equal(all('.arl-item').length, 11); assert.equal(chip('Khóa và két').getAttribute('aria-pressed'), 'true'); assert.equal(chip('Tất cả').textContent, 'Tất cả141');
  await type('441'); assert.equal(all('.arl-item').length, 5); assert.equal(chip('Khóa và két').textContent, 'Khóa và két5'); assert.ok(chip('Ví và túi').hasAttribute('disabled'));
  await type('không có đâu'); assert.equal(all('.arl-item').length, 0); assert.match(one('.arl-none').textContent, /Không có hình nào khớp “không có đâu”\./); await press(one('.arl-none button')); assert.equal(all('.arl-item').length, 141); assert.equal(chip('Tất cả').getAttribute('aria-pressed'), 'true');

  // Xem lớn: hình nào ở mẫu có viền thì mở ra đã có viền.
  const title = () => `${one('#arl-view-title').textContent} | ${one('#arl-view-count').textContent}`, rim = () => one('.arl-rim').getAttribute('aria-pressed'), facts = () => one('.arl-facts').textContent, H41 = by('H41');
  await type('441'); await press(all('.arl-open')[0]); assert.ok(one('.arl-view').hasAttribute('open')); assert.equal(title(), 'Ổ khóa tím | Mã H44 · 1 trên 5'); await press(one('[aria-label="Hình trước"]')); assert.equal(title(), 'Ổ khóa hồng, mở | Mã H48 · 5 trên 5'); await press(one('[aria-label="Hình sau"]')); assert.equal(title(), 'Ổ khóa tím | Mã H44 · 1 trên 5'); await press(one('[aria-label="Đóng"]')); assert.equal(all('.arl-view').length, 0);
  await type(''); await press(all('.arl-open')[40]); assert.equal(rim(), 'true'); const edge = Math.max(H41.width, H41.height) * .021, room = Math.ceil(edge) + 2, last = drawn.at(-1); assert.deepEqual([last.width, last.height, last.count, last.at], [H41.width + room * 2, H41.height + room * 2, 37, [room, room]]);
  assert.match(one('.arl-large').getAttribute('src'), /^blob:\d+:H41-meo-than-tai\.png$/); assert.equal(facts(), `Mẫu 442. PNG ${last.width} × ${last.height}, nền trong suốt`);
  await press(one('.arl-rim')); assert.equal(rim(), 'false'); assert.deepEqual([drawn.at(-1).width, drawn.at(-1).height, drawn.at(-1).count], [H41.width, H41.height, 1]);
  assert.equal(one('.arl-room').getAttribute('data-tone'), 'violet'); await press(all('.arl-pick button')[2]); assert.deepEqual([one('.arl-room').getAttribute('data-back'), one('.arl-room').getAttribute('data-tone')], ['dark', null]);
  // Máy tính tải tệp về, điện thoại mở bảng gửi.
  await press(one('.arl-save')); assert.match(saved.at(-1)[0], /^blob:/); assert.equal(saved.at(-1)[1], 'H41-meo-than-tai.png'); assert.equal(facts(), 'Đã tải H41-meo-than-tai.png'); coarse = true; await press(one('.arl-save')); assert.deepEqual([shared, saved.length], [['H41-meo-than-tai.png'], 1]);
  const key = name => act(async () => { const event = new window.Event('keydown', { bubbles: true }); event.key = name; one('.arl-view').dispatchEvent(event); }); await key('ArrowRight'); assert.match(title(), /^Mèo thần tài che mắt/); assert.equal(rim(), 'true'); await key('ArrowLeft'); assert.match(title(), /^Mèo thần tài \|/); assert.equal(rim(), 'false');
  const swipe = (start, end, stop = 'pointerup') => act(async () => { for (const [name, clientX] of [['pointerdown', start], [stop, end]]) { const event = new window.Event(name, { bubbles: true }); Object.assign(event, { clientX, isPrimary: true }); one('.arl-room').dispatchEvent(event); } }); await swipe(300, 180); assert.match(title(), /^Mèo thần tài che mắt/); await swipe(180, 300); assert.match(title(), /^Mèo thần tài \|/); await swipe(200, 230); await swipe(300, 100, 'pointercancel'); assert.match(title(), /^Mèo thần tài \|/); await press(one('[aria-label="Đóng"]'));

  // Ảnh kín khung và ô chất liệu không có nền trong suốt để đổi, nên không hiện hai nút đó; ô chất liệu thì lát kín khung.
  await press(all('.arl-open')[116]); assert.equal(all('.arl-picks').length, 0); assert.ok(!facts().includes('trong suốt')); await press(one('[aria-label="Đóng"]')); await press(all('.arl-open')[136]); assert.equal(all('.arl-picks').length, 0); assert.match(one('.arl-tile').getAttribute('style'), /texture-leather-v1\.webp/); assert.match(one('.arl-save').textContent, /Lưu ô chất liệu/); assert.match(facts(), /252 × 252, nền trong suốt$/); await press(one('[aria-label="Đóng"]'));
  // Mất mạng thì báo và thử lại được.
  broken = true; await press(all('.arl-open')[0]); assert.match(one('.arl-fail').textContent, /Chưa tải được hình/); assert.ok(one('.arl-save').hasAttribute('disabled')); broken = false; await press(one('.arl-fail button')); assert.equal(all('.arl-fail').length, 0); assert.ok(!one('.arl-save').hasAttribute('disabled')); await press(one('[aria-label="Đóng"]'));
  await act(async () => root.unmount()); await new Promise(done => setTimeout(done, 450)); assert.equal(dropped.length, serial, 'ảnh tạm phải được dọn'); document.createElement = create; if (before) Object.defineProperty(globalThis, 'navigator', before);
});

test('kho chỉ tải khi mở mục Hình minh hoạ, app không kèm theo; kiểu nằm gọn trong lớp riêng, chỗ bấm đủ lớn, chữ đủ to', () => {
  const workspace = read('components/editorial-workspace.tsx'); assert.match(workspace, /<button type="button" aria-pressed=\{current === "art"\} onClick=\{\(\) => choose\("art"\)\}><Shapes size=\{17\}\/> Hình minh hoạ<\/button>/); assert.match(workspace, /\{artOpened && <div hidden=\{view !== "art"\} inert=\{view !== "art"\}>\s*<Art navigation=\{tabs\("art"\)\}\/>/); assert.match(workspace, /import\("\.\/art-library"\)\.then\(/); assert.doesNotMatch(workspace, /from "\.\/art-library"/);
  // Từng hình trong kho thì trang khác lấy dùng lại được; chỉ danh sách và giao diện của kho là không được đi cùng app.
  const users = ['app', 'components', 'lib', 'web-pages', 'mobile'].flatMap(dir => readdirSync(new URL(`../${dir}/`, import.meta.url)).filter(name => /\.(?:tsx?|mjs|css)$/.test(name)).map(name => `${dir}/${name}`)).filter(path => /["'`/](?:app\/)?art-library(?:\.css)?["'`/]/.test(read(path).replace(/\/art-library\/[a-z0-9-]+\.webp/g, ''))); assert.deepEqual(users.sort(), ['components/art-library.tsx', 'components/editorial-workspace.tsx', 'lib/art-library.ts']);
  const css = read('app/art-library.css'); postcss.parse(css).walkRules(rule => { for (const selector of rule.selectors) assert.match(selector, /^\.arl(?:[-. :[]|$)/, selector); });
  postcss.parse(css).walkDecls('font-size', ({ value, parent }) => assert.ok(parseFloat(value) >= .78 && value.endsWith('rem'), `${parent.selector} ${value}`));
  for (const rule of [/\.arl-round \{[^}]*width:44px; height:44px;/, /\.arl-save \{[^}]*min-height:50px;/, /\.arl-rim \{[^}]*min-height:46px;/, /\.arl-room \{[^}]*touch-action:pan-y;/]) assert.match(css, rule);
});
