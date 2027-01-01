// Ví · Ba thẻ cuối trang chính: Công cụ của bạn, Sổ tay tiền nhỏ, Ví là sổ ghi chép (thiết kế lại ngày 1/1/2027).
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { mkdir, mkdtemp, rm } from 'node:fs/promises';
import { build } from 'esbuild';
import { parseHTML } from 'linkedom';
import { act, createElement } from 'react';
import { MAIN_TOOLS, MORE_TOOLS, regularCount, toolLines } from '../lib/wallet-tools.ts';
import { PICTURES, pictureIn } from '../lib/wallet-picture.ts';
import { WALLET_APPS, WALLET_GUIDES } from '../content/wallet-guides.ts';

const src = path => readFileSync(new URL('../' + path, import.meta.url), 'utf8');
const NONE = { reserves: 0, planned: false, waiting: 0, short: false, regular: 0, spent: 0, dishes: 0, people: 2, progress: null, saved: 0 };
const said = ({ text, more = '' }) => text + more;

const { window, document } = parseHTML('<html><body><div id="root"></div></body></html>');
Object.assign(globalThis, { window, document, HTMLElement: window.HTMLElement, IS_REACT_ACT_ENVIRONMENT: true });
const { createRoot } = await import('react-dom/client');
const { WalletHomeMore } = await (async () => {
  const runtime = new URL('../.sites-runtime/', import.meta.url); await mkdir(runtime, { recursive: true });
  const dir = await mkdtemp(new URL('wallet-home-more-', runtime));
  try {
    const outfile = dir + '/page.mjs';
    // Dòng lưu cần cả kho dữ liệu của app; ở đây chỉ cần biết nó có mặt và đúng nhóm.
    const fake = { name: 'dong-luu', setup(b) { b.onResolve({ filter: /\/life-workspace$/ }, () => ({ path: 'luu', namespace: 'gia' })); b.onLoad({ filter: /.*/, namespace: 'gia' }, () => ({ loader: 'tsx', resolveDir: new URL('..', import.meta.url).pathname, contents: 'export const LifeSaveStatus = ({ group }: { group: string }) => <div className="life-save" data-group={group}>Đã lưu</div>; export const useLife = () => ({}); export const LifeDialog = () => null;' })); } };
    await build({ entryPoints: [new URL('../components/wallet-home-more.tsx', import.meta.url).pathname], outfile, bundle: true, platform: 'node', format: 'esm', packages: 'external', jsx: 'automatic', loader: { '.css': 'empty' }, plugins: [fake], logLevel: 'warning' });
    return await import(outfile);
  } finally { await rm(dir, { recursive: true, force: true }); }
})();
function show(counts = NONE) {
  const seen = { open: [], guide: [] }, box = document.createElement('div'); document.body.append(box);
  const root = createRoot(box); act(() => root.render(createElement(WalletHomeMore, { lines: toolLines({ ...NONE, ...counts }), guides: WALLET_GUIDES.slice(0, 3), total: WALLET_GUIDES.length, onOpen: id => seen.open.push(id), onGuide: guide => seen.guide.push(guide.id) })));
  return { box, seen, close: () => act(() => root.unmount()) };
}
const press = button => act(() => button.dispatchEvent(new window.Event('click', { bubbles: true })));

test('Công cụ: đủ mười tám trang của Ví, mỗi trang đúng một ô; hai, ba hay bốn cột thì hàng cuối cũng đủ ô', () => {
  assert.deepEqual([...MAIN_TOOLS, ...MORE_TOOLS].sort(), WALLET_APPS.map(app => app.id).sort()); assert.equal(MAIN_TOOLS.length, 6); assert.equal(MORE_TOOLS.length, 12);
  for (const columns of [2, 3]) assert.equal(MAIN_TOOLS.length % columns, 0); for (const columns of [3, 4]) assert.equal(MORE_TOOLS.length % columns, 0);
  const { box, seen, close } = show(), main = [...box.querySelectorAll('.wh-main button')], rest = [...box.querySelectorAll('.wh-rest button')];
  for (const button of [...main, ...rest]) press(button); assert.deepEqual(seen.open, [...MAIN_TOOLS, ...MORE_TOOLS], 'chạm ô nào mở đúng trang ấy');
  // Ô có thể viết tên ngắn, nhưng trình đọc màn hình đọc đủ tên trang và trang ấy để làm gì.
  [...main, ...rest].forEach((button, i) => { const app = WALLET_APPS.find(a => a.id === seen.open[i]); assert.ok(button.getAttribute('aria-label').startsWith(`Mở ${app.title}. ${app.note}`), app.id); assert.ok(button.querySelector('img[alt=""][aria-hidden="true"]'), app.id); });
  const pictures = main.map(button => button.querySelector('img').getAttribute('src')); assert.equal(new Set(pictures).size, 6, 'sáu ô lớn mỗi ô một hình'); for (const top of ['savings', 'wallet']) assert.ok(!pictures.includes(PICTURES[top].src), 'không lặp hình ở thẻ Theo ghi chép ngay bên trên');
  assert.equal(new Set([...box.querySelectorAll('.wh-main > li')].map(li => li.dataset.tone)).size, 6, 'sáu màu khác nhau'); close();
});

test('Dòng tình trạng chỉ đếm điều đã ghi; chưa ghi gì thì nói trang để làm gì, không hiện số 0', () => {
  const empty = toolLines(NONE); for (const id of MAIN_TOOLS) { assert.ok(said(empty[id]).length >= 9 && said(empty[id]).length <= 14, id); assert.doesNotMatch(said(empty[id]), /\d/, id); assert.ok(!empty[id].alert); }
  const full = toolLines({ reserves: 1, planned: true, waiting: 5, short: false, regular: 2, spent: 16, dishes: 3, people: 4, progress: 32, saved: 2 });
  assert.deepEqual(MAIN_TOOLS.map(id => said(full[id])), ['1 khoản dành', '5 khoản chờ', '2 khoản mỗi kỳ', '16 khoản chi', '3 món, 4 người', 'Đạt 32%']);
  assert.equal(said(toolLines({ ...NONE, planned: true }).budget), 'Đang có kỳ'); assert.equal(said(toolLines({ ...NONE, saved: 2 }).fund), '2 lần ghi'); assert.equal(said(toolLines({ ...NONE, progress: 0 }).fund), 'Đạt 0%', 'đã đặt mục tiêu mà chưa cất gì vẫn là một con số thật');
  // Có ngày thiếu tiền thì báo điều đó trước, kể cả khi còn nhiều khoản chờ.
  assert.deepEqual(toolLines({ ...NONE, waiting: 9, short: true }).cash, { text: 'Có ngày thiếu', alert: true });
  // Số lớn: câu không dài quá chỗ của ô, phần nói thêm tự bỏ.
  const many = toolLines({ reserves: 140, planned: true, waiting: 280, short: false, regular: 48, spent: 1280, dishes: 24, people: 12, progress: 100, saved: 99 }); for (const id of MAIN_TOOLS) assert.ok(said(many[id]).length <= 14, `${id}: ${said(many[id])}`); assert.equal(said(many.bill), '24 món'); assert.equal(said(many.recurring), '48 khoản');
  const item = (kind, data = {}) => ({ id: kind, kind, day: null, data }); assert.equal(regularCount([item('bill'), item('sub', { status: 'active' }), item('sub', { status: 'cancelled' }), item('installment', { paidPeriods: 3, periods: 12 }), item('installment', { paidPeriods: 12, periods: 12 }), item('ccard'), item('expense')]), 4);
  const { box, close } = show({ waiting: 5, regular: 2, short: true }); assert.equal(box.querySelectorAll('em[data-alert]').length, 1); assert.match(box.querySelector('em[data-alert]').closest('button').getAttribute('aria-label'), /^Mở Dòng tiền\. .*Có ngày thiếu$/); close();
});

test('Sổ tay tiền nhỏ: ba bài mở đầu đọc được ngay, nút bên phải mở cả sổ tay', () => {
  const { box, seen, close } = show(), books = [...box.querySelectorAll('.wh-books button')]; assert.equal(books.length, 3); books.forEach(press); assert.deepEqual(seen.guide, WALLET_GUIDES.slice(0, 3).map(g => g.id));
  books.forEach((book, i) => { const g = WALLET_GUIDES[i]; const title = book.querySelector('b').textContent; assert.equal(title.replaceAll('\u00a0', ' '), g.title); assert.match(title, /\u00a0\S+$/, 'hai chữ cuối đi liền nhau'); assert.equal(book.querySelector('em').textContent, `${g.steps.length} bước`); assert.ok(book.getAttribute('aria-label').includes(g.note), 'lời dẫn của bài vẫn được đọc'); });
  const all = box.querySelector('.wh-guides .wh-new'); assert.equal(all.textContent, `Xem cả ${WALLET_GUIDES.length} bài`); press(all); assert.deepEqual(seen.open, ['learn']); close();
  assert.match(src('components/wallet-workspace.tsx'), /if\(id==='learn'\)\{setGuideFilter\('all'\);setLearnQuery\(''\);\}open\(id\);/, 'nói xem cả thì mở ra phải đủ bài, không còn lọc theo trang xem trước đó');
});

test('Thẻ cuối nói rõ Ví là sổ ghi chép, có nơi đang lưu và nguồn số liệu; trang chính không lặp lại chân trang chung', () => {
  const { box, close } = show(), card = box.querySelector('.wh-about'); assert.match(card.textContent, /Ví là sổ ghi chép của bạn/); assert.match(card.textContent, /Không liên kết ngân hàng, không giữ tiền, không thanh toán thay bạn\./);
  assert.equal(card.querySelector('.life-save').dataset.group, 'finance'); assert.equal(card.querySelector('details > summary').textContent, 'Về công cụ này'); assert.match(card.querySelector('details > p').textContent, /do bạn nhập, không lấy từ tài khoản ngân hàng/); close();
  const wallet = src('components/wallet-workspace.tsx'); assert.match(wallet, /\{view!=='home'&&<WorkspaceFooter group="finance"\/>\}/);
  // Phần cũ đã bỏ hẳn, không còn kiểu dáng thừa.
  for (const file of ['components/wallet-workspace.tsx', 'app/wallet-genz.css', 'app/wallet-os.css', 'app/wallet-budget.css']) assert.doesNotMatch(src(file), /wallet-genz-tool|wallet-genz-mini|wallet-genz-guide|wallet-os-mini-widgets|wallet-os-note|wallet-os-section|wallet-guide-shelf/, file); assert.ok(!existsSync(new URL('../components/wallet-genz.tsx', import.meta.url)));
});

test('Hình trên các ô: vừa khung, to đều nhau, hình ở ô lớn và bìa sổ sát góc trái dưới', () => {
  const { box, close } = show(), frames = [...box.querySelectorAll('.wh-box')]; assert.equal(frames.length, 6 + 12 + 3 + 1);
  for (const frame of frames) {
    const at = Object.fromEntries([...frame.getAttribute('style').matchAll(/--(\w+): ?([-.\d]+)/g)].map(m => [m[1], Number(m[2])])), file = frame.querySelector('img').getAttribute('src'), [id, { width, box: [left, top, right, bottom] }] = Object.entries(PICTURES).find(([, p]) => p.src === file);
    const k = at.pw / width, [l, t, r, b] = [at.px + left * k, at.py + top * k, at.px + right * k, at.py + bottom * k], size = (r - l) * (b - t), corner = !!frame.closest('.wh-main, .wh-books');
    assert.ok(l >= -.1 && t >= -.1 && r <= at.bw + .1 && b <= at.bh + .1, id); assert.ok(size > at.bw * at.bh * .5, `${id}: ${Math.round(size)} trong khung ${at.bw}×${at.bh}`);
    if (corner) assert.ok(Math.abs(l) < .1 && Math.abs(b - at.bh) < .1, id); else assert.ok(Math.abs(l + r - at.bw) < .2 && Math.abs(t + b - at.bh) < .2, id);
  }
  close(); const { width, left, top } = pictureIn('safe', [330, 262], 1e9); assert.deepEqual([width, left, top], [330, 0, 0], 'khung đúng bằng hình thì giữ nguyên cỡ');
});

test('Kiểu dáng: nặng hơn phần xoá kiểu nút chung, chữ đủ to, đủ tương phản cả sáng lẫn tối, cùng mốc co giãn với thẻ Sắp đến hạn', () => {
  const css = src('app/wallet-home-more.css').replace(/\/\*[^]*?\*\//g, ''), home = src('app/wallet-home-cards.css');
  assert.doesNotMatch(css, /@container|\d(?:vw|dvw|cqw)\b|gradient\([^)]*px/, 'Safari không phóng các đơn vị này theo cỡ chữ lớn');
  for (const [, list] of css.matchAll(/(?:^|[}{])\s*([^{}@]+)\{[^{}]*\}/g)) if (!/^\s*(?::is\([^{]*\) )?\.wallet-genz\.bento \.wh\s*$/.test(list)) assert.match(list, /\.wallet-genz\.bento \.wh(?: |-guides \{?$|-guides\s*$)/, list);
  for (const [, base, step] of css.matchAll(/font-size: calc\(([.\d]+)rem - var\(--step\) \* ([.\d]+)rem\)/g)) assert.ok((base - 2 * step) * 16 >= 12, `${base} ${step}`); for (const [, size] of css.matchAll(/font-size: ([.\d]+)rem/g)) assert.ok(size * 16 >= 12, size);
  for (const [, rule] of css.matchAll(/\{([^{}]*transition:[^{}]*)\}/g)) assert.ok(css.slice(0, css.indexOf(rule)).lastIndexOf('@media (prefers-reduced-motion: no-preference)') > 0, rule);
  // Ô lớn còn hai cột, sổ tay thành hàng ngang: đúng lúc thẻ Sắp đến hạn còn hai ô một hàng.
  for (const [width, size] of [[401, 'xlarge'], [343, 'large']]) { const at = css.indexOf(`@media (max-width: ${width}px) {\n  html[data-text-size="${size}"]`), block = css.slice(at, css.indexOf('\n}', at)); assert.ok(at > 0, size); assert.match(block, /--main: 2;/); assert.match(block, /\.wh-books \{ grid-template-columns: minmax\(0, 1fr\); \}/); assert.ok(home.includes(`@media (max-width: ${width}px) {\n  html[data-text-size="${size}"] .wallet-genz.bento .wh .wh-tickets`), size); }
  const read = text => Object.fromEntries([...text.matchAll(/(--wh-[a-z0-9-]+): (#[0-9A-Fa-f]{6})/g)].map(m => [m[1], m[2]])), half = text => [text.slice(0, text.indexOf('[data-theme="dark"]')), text.slice(text.indexOf('[data-theme="dark"]'))].map(read), [[light, dark], [lightHome, darkHome]] = [half(css), half(home.replace(/\/\*[^]*?\*\//g, ''))];
  assert.deepEqual(Object.keys(light).filter(k => !dark[k]), [], 'màu nào cũng có bản cho nền tối');
  const lum = hex => { const c = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255).map(v => v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4); return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]; }, ratio = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
  for (const [name, v] of [['sáng', { ...lightHome, ...light }], ['tối', { ...darkHome, ...dark }]]) for (const [ink, paper, min] of [['--wh-lilac-ink', '--wh-lilac', 7], ['--wh-on-lilac-do', '--wh-lilac-do', 7], ['--wh-cover-ink', '--wh-cover', 7], ['--wh-cover-soft', '--wh-cover', 4.5], ['--wh-ink', '--wh-slip', 7], ['--wh-red', '--wh-c-sky', 4.5], ['--wh-t-mint', '--wh-c-mint', 4.5], ['--wh-soft', '--wh-paper', 4.5]]) assert.ok(ratio(v[ink], v[paper]) >= min, `${name}: ${ink} trên ${paper} = ${ratio(v[ink], v[paper]).toFixed(2)}`);
});
