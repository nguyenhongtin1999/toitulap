// Kho mẫu panel ở Quản trị nội dung, mục Panel: mười bốn mẫu, mỗi mẫu ba panel, dựng từ dữ liệu truyền vào, bấm thử và kéo thử được, tải riêng khi mở mục, app chưa dùng mẫu nào.
import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { mkdir, mkdtemp, rm } from 'node:fs/promises';
import test from 'node:test';
import { build } from 'esbuild';
import { parseHTML } from 'linkedom';
import postcss from 'postcss';
import { act, createElement, useState } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { ASSISTANT_APPS } from '../lib/assistant-catalog.mjs';

const read = path => readFileSync(new URL('../' + path, import.meta.url), 'utf8');
const NAMES = { 156: 'Tấm vé', 157: 'Bàn phím số', 158: 'Ô ghép', 159: 'Hình nổi', 160: 'Biên lai', 164: 'Thẻ tiền', 166: 'Vòng quay', 170: 'Kệ đồ', 171: 'Vuốt thẻ', 172: 'Vòng hạn mức', 183: 'Cột hôm nay', 187: 'Bảng giờ bay', 191: 'Ảnh lấy liền', 195: 'Chữ lớn' };
const FILES = { 156: 'ticket', 157: 'keypad', 158: 'tiles', 159: 'figure', 160: 'receipt', 164: 'card', 166: 'wheel', 170: 'shelf', 171: 'swipe', 172: 'ring', 183: 'columns', 187: 'flaps', 191: 'photos', 195: 'words' }, IDS = Object.keys(NAMES);
async function load(...entries) {
  const runtime = new URL('../.sites-runtime/', import.meta.url); await mkdir(runtime, { recursive: true });
  const dir = await mkdtemp(new URL('panel-library-', runtime));
  try {
    const outfile = dir + '/page.mjs', contents = entries.map(entry => `export * from ${JSON.stringify(new URL('../components/' + entry, import.meta.url).pathname)};`).join('\n');
    await build({ stdin: { contents, resolveDir: new URL('..', import.meta.url).pathname, loader: 'ts' }, outfile, bundle: true, platform: 'node', format: 'esm', packages: 'external', jsx: 'automatic', loader: { '.css': 'empty' }, logLevel: 'warning' });
    return await import(outfile);
  } finally { await rm(dir, { recursive: true, force: true }); }
}
const { window, document } = parseHTML('<html><body><div id="root"></div></body></html>');
class InputElement {}
Object.assign(globalThis, { window, document, HTMLElement: window.HTMLElement, HTMLInputElement: InputElement, IS_REACT_ACT_ENVIRONMENT: true, ResizeObserver: class { observe() {} disconnect() {} }, getComputedStyle: () => ({ marginBottom: '0px' }) });
Object.assign(window.HTMLElement.prototype, { getBoundingClientRect: () => ({ width: 100, height: 100, top: 0, left: 0 }), setPointerCapture() {}, focus() {} }); Object.defineProperty(window.HTMLElement.prototype, 'offsetWidth', { get: () => 100, configurable: true });
const { PANEL_DESIGNS, PANEL_SAMPLE, PanelLibrary, billOf, brief, capped, dayAt, longOf, money, spell, spendOf } = await load('panel-library.tsx', 'panel-designs.tsx', 'panel-kit.tsx');

// Dữ liệu khác hẳn dữ liệu ví dụ của kho, để thấy chữ trên mẫu lấy từ nơi dùng.
const Icon = props => createElement('svg', { ...props, 'data-icon': true }), ART = '/panel-designs/bill-v1.webp', noop = () => {};
const kind = (id, name, tone, total, limit) => ({ id, name, art: ART, tone, total, limit });
const SPEND = { today: new Date(2027, 1, 1), brand: 'Quỹ lớp', clock: '08:05', categories: [kind('a', 'Đồ dùng', 'sky', 90_000, 100_000), kind('b', 'Liên hoan', 'pink', 250_000), kind('c', 'Quỹ chung', 'mint', 0)], sources: [kind('x', 'Đóng quỹ', 'aqua', 600_000), kind('y', 'Bán giấy vụn', 'peach', 0)],
  pays: [{ id: 'p', name: 'Thủ quỹ', short: 'TQ', Icon }, { id: 'q', name: 'Lớp trưởng', short: 'LT', Icon }], week: [-6, -5, -4, -3, -2, -1].map((offset, index) => ({ offset, amount: index * 12_000, art: ART })), often: [{ name: 'Phô tô đề', category: 'a', amount: 15_000, note: 'Tuần nào cũng có' }, { name: 'Nước uống', category: 'b', amount: 40_000, note: 'Hôm qua có mua' }], shots: [{ name: 'Bút dạ', amount: 24_000, art: ART, tone: 'sky' }] };
const BILL = { today: SPEND.today, brand: 'Quỹ lớp', blank: ART, left: offset => 1_000_000 - offset * 1_000, ideas: [{ name: 'Tiền cọc sân', amount: 200_000, last: 180_000, art: ART, tone: 'violet' }, { name: 'Thuê loa', amount: 90_000, art: ART, tone: 'gray' }], incomes: [{ name: 'Quỹ tháng 2', amount: 700_000, art: ART, tone: 'mint' }], due: [{ name: 'In kỷ yếu', short: 'Kỷ yếu', amount: 450_000, offset: 0, late: 2, art: ART, tone: 'late' }, { name: 'Mua cúp', amount: 60_000, offset: 4, art: ART, tone: 'yellow' }] };
const PAGES = { place: 'Quỹ lớp', groups: [['Trong tuần', 'Tuần', 'sky'], ['Theo tháng', 'Tháng', 'mint'], ['Khác nữa', 'Khác', 'peach']].map(([name, short, tone], group) => ({ name, short, tone, pages: [1, 2, 3].map(index => ({ id: `t${group}${index}`, name: `Trang ${group}${index}`, note: `Ghi chú ${group}${index}`, art: ART, opens: 30 - group * 9 - index })) })) };
const DRAFT = { kind: 'out', amount: 15_000, category: 'a', name: 'Giấy màu', offset: 0, pay: 'p' }, OWED = { kind: 'out', amount: 200_000, name: 'Tiền cọc sân', offset: 2, monthly: false };
const spendProps = (value = {}, more = {}) => ({ data: SPEND, value: { ...DRAFT, ...value }, onChange: noop, onSave: noop, onClose: noop, ...more }), billProps = (value = {}, more = {}) => ({ data: BILL, value: { ...OWED, ...value }, onChange: noop, onSave: noop, onClose: noop, ...more }), pagesProps = (more = {}) => ({ data: PAGES, page: 't02', onPage: noop, onClose: noop, ...more });
const by = id => PANEL_DESIGNS.find(design => design.id === id), draw = (Panel, props) => renderToStaticMarkup(createElement(Panel, props)).replace(/<link [^>]*>/g, ''), body = html => parseHTML(`<html><body>${html}</body></html>`).document;
/** Chữ đọc được trên panel, kể cả tên riêng của nút và chữ trong ô nhập. */
const words = html => html.replace(/<!-- -->/g, '').replace(/<\/?\w+([^>]*)>/g, (_, attributes) => `|${[...attributes.matchAll(/ (?:aria-label|value)="([^"]*)"/g)].map(found => found[1]).join('|')}|`).replace(/\|+/g, '|');

test('kho giữ đủ mười bốn mẫu đã chọn, đúng số, đúng tên; trang gợi ý dùng lại là trang có thật trong app', () => {
  assert.deepEqual(PANEL_DESIGNS.map(({ id, name }) => [id, name]), Object.entries(NAMES)); const titles = ASSISTANT_APPS.map(({ title }) => title);
  for (const { id, note, uses } of PANEL_DESIGNS) {
    assert.ok(note.length >= 40 && note.length < 90 && note.endsWith('.'), `${id} ${note.length}`); assert.ok(!uses.endsWith('.') && uses.length < 80, id); let named = uses.slice(0, uses.indexOf(':')); const pages = [];
    while (named) { const page = titles.filter(title => named.startsWith(title)).sort((a, b) => b.length - a.length)[0]; assert.ok(page, `${id}: ${named}`); pages.push(page); named = named.slice(page.length).replace(/^, /, ''); } assert.ok(pages.length >= 2, id);
  }
  assert.deepEqual(PANEL_DESIGNS.filter(({ veil }) => veil).map(({ id, veil }) => [id, veil]), [['156', 'blur'], ['160', 'blur'], ['171', 'deep']]);
});

test('viết số tiền và ngày: 35.000, 35K, 1,29tr, 1tỷ, 35 nghìn; số có trần, ngày sang tháng, sang năm đúng thứ', () => {
  assert.deepEqual([0, 35_000, 1_290_000, 999_999_999].map(money), ['0', '35.000', '1.290.000', '999.999.999']); assert.deepEqual([0, 500, 35_000, 1_290_000, 10_000_000, 999_999_999].map(brief), ['0', '500', '35K', '1,29tr', '10tr', '1tỷ']);
  assert.deepEqual([0, 500, 35_000, 1_290_000, 999_999_999].map(spell), ['', '500 đồng', '35 nghìn', '1,29 triệu', '1 tỷ']); assert.deepEqual([-5, 12.6, 5e12].map(capped), [0, 13, 999_999_999]); assert.deepEqual([0, 35_000, 500_000, 3_200_000, 12_000_000, 128_500_000].map(longOf), [0, 0, 1, 2, 3, 3]);
  const today = new Date(2026, 11, 25), at = offset => { const { name, short, date, wait, year } = dayAt(today, offset); return [name, short, date, wait, year]; };
  assert.deepEqual([-1, 0, 1, 2, 7].map(at), [['Hôm qua', 'T5', '24/12', '1 ngày trước', 2026], ['Hôm nay', 'T6', '25/12', 'hôm nay', 2026], ['Ngày mai', 'T7', '26/12', 'còn 1 ngày', 2026], ['Chủ Nhật', 'CN', '27/12', 'còn 2 ngày', 2026], ['Thứ Sáu', 'T6', '1/1', 'còn 7 ngày', 2027]]);
});

test('hạn mức và số dự tính: còn bao nhiêu, vượt bao nhiêu, mục chưa đặt hạn mức, tiền vào thì cộng', () => {
  const at = value => spendOf(SPEND, { ...DRAFT, ...value }); assert.deepEqual([at({}).now, at({}).then, at({}).slim], ['Hạn mức còn 10.000 ₫', 'Vượt hạn mức 5.000 ₫', 'Vượt hạn mức 10K']); assert.deepEqual([at({ amount: 4_000 }).then, at({ amount: 4_000 }).after], ['Ghi xong, hạn mức còn 6.000 ₫', 6_000]);
  assert.deepEqual([at({ category: 'b' }).then, at({ category: 'c' }).then, at({ category: 'c' }).slim], ['Tháng 2 đã chi 250.000 ₫', 'Tháng 2 chưa chi mục này', 'Tháng này chưa chi']); const income = at({ kind: 'in' }); assert.deepEqual([income.income, income.category.id, income.limit, income.then, income.words.save], [true, 'x', 0, 'Tháng 2 đã thu 600.000 ₫', 'Lưu khoản thu']); assert.equal(at({ pay: 'q' }).nextPay, 'p');
  const bill = value => billOf(BILL, { ...OWED, ...value }); assert.deepEqual([bill({}).left, bill({}).after, bill({}).sum], [998_000, 798_000, 710_000]); assert.deepEqual([bill({ kind: 'in', name: 'Quỹ tháng 2', amount: 700_000 }).after, bill({ name: 'Mua cúp', amount: 60_000 }).due.length, bill({ name: 'Tự đặt' }).idea.art], [1_698_000, 1, ART]);
});

test('mẫu nào cũng dựng từ dữ liệu truyền vào, đủ số tiền, tên khoản, mọi trang; nút nào cũng có tên', () => {
  const amount = (id, value) => id === '187' ? String(value).padStart(8, '0') : money(value), shown = (id, page) => id === '187' ? [...page.querySelectorAll('.pnl-flap b')].map(node => node.textContent).join('') : id === '166' ? page.querySelector('[data-of=money] [aria-pressed=true]').textContent : id === '171' ? page.querySelector('strong').textContent.replace(/\s*₫/, '') : (page.querySelector('.pnl-amount .pnl-num') ?? page.querySelector('.pnl-amount')).textContent.replace(/\s*₫/, '');
  for (const { id, Spend, Bill, Pages } of PANEL_DESIGNS) {
    const all = { spend: draw(Spend, spendProps()), income: draw(Spend, spendProps({ kind: 'in', category: 'y', name: 'Bán báo cũ', amount: 3_200_000 })), bill: draw(Bill, billProps()), owed: draw(Bill, billProps({ kind: 'in', name: 'Quỹ tháng 2', amount: 700_000, offset: 5 })), pages: draw(Pages, pagesProps()) };
    for (const [part, html] of Object.entries(all)) {
      const page = body(html), said = words(html); assert.ok(html.startsWith(`<section class="pnl `) && page.querySelector('section').classList.contains(`pnl${id}`) && page.querySelector('section').getAttribute('aria-label'), `${id} ${part}`);
      assert.doesNotMatch(html.replace(/ placeholder="[^"]*"/g, ''), /Cơm trưa|Ăn uống|Tiền điện|Sổ chi tiêu|Ví tự lập|NaN|undefined|Infinity|<(?:form|textarea|script)\b/, `${id} ${part}`);
      const buttons = [...page.querySelectorAll('button')]; assert.ok(buttons.length > 3, `${id} ${part}`); for (const button of buttons) { assert.equal(button.getAttribute('type'), 'button', id); assert.ok((button.getAttribute('aria-label') || button.textContent).trim(), `${id} ${part} có nút không tên`); }
      for (const input of page.querySelectorAll('input')) assert.ok(input.getAttribute('aria-label') || input.closest('label')?.textContent.trim(), `${id} ${part} có ô nhập không tên`); assert.ok(said.includes('|Đóng|'), `${id} ${part}`);
      for (const [, src] of html.matchAll(/(?: src="|url\()(\/[^")]+)/g)) assert.ok(existsSync(new URL('../public' + src, import.meta.url)), `${id} ${src}`); for (const image of page.querySelectorAll('img.pnl-art')) assert.equal(image.getAttribute('decoding'), 'sync', id);
    }
    if (id !== '171') {
      assert.equal(shown(id, body(all.spend)), amount(id, 15_000), id); assert.equal(shown(id, body(all.income)), amount(id, 3_200_000), id); assert.equal(shown(id, body(all.bill)), amount(id, 200_000), id);
      assert.ok(words(all.spend).includes('Giấy màu') && words(all.spend).includes('Đồ dùng'), id); assert.ok(words(all.income).includes('Bán giấy vụn'), id); assert.ok(words(all.bill).includes('Tiền cọc sân'), id); assert.ok(words(all.owed).includes('Quỹ tháng 2'), id);
    } else { assert.equal(shown(id, body(all.spend)), '15.000'); assert.ok(words(all.spend).includes('Phô tô đề') && words(all.spend).includes('Đồ dùng, hôm nay')); assert.ok(words(all.bill).includes('|Trễ|2 ngày|') && words(all.bill).includes('Mua cúp')); }
    // Panel chuyển trang: đang ở trang nào thì trang đó được đánh dấu; mẫu 164, 171, 172 mở từng nhóm, mẫu 166 cuộn từng trang.
    const pages = body(all.pages), seen = words(all.pages); if (['164', '171', '172'].includes(id)) { assert.ok(seen.includes('Trang 01') && seen.includes('Trang 03')); assert.ok(PAGES.groups.every(({ name, short }) => seen.includes(name) || seen.includes(short)), id); } else if (id === '166') assert.ok(seen.includes('|Mở |Trang 02|') || seen.includes('|Mở Trang 02|'), seen.slice(-80)); else for (const { pages: list } of PAGES.groups) for (const { name } of list) if (id !== '159') assert.ok(seen.includes(name), `${id} thiếu ${name}`);
    if (id !== '166') assert.equal(pages.querySelectorAll('[aria-current=page]').length, 1, id);
  }
});

/** Dựng một panel có trạng thái thật trong trang giả, trả về cách bấm, gõ, kéo và mọi lần gọi ra ngoài. */
async function stage(id, part, value = {}) {
  const { createRoot } = await import('react-dom/client'), host = document.getElementById('root'), root = createRoot(host), calls = [], log = name => (...args) => calls.push([name, ...args.filter(arg => !arg?.nativeEvent)]), now = {};
  const { Spend, Bill, Pages } = by(id), start = part === 'spend' ? { ...DRAFT, ...value } : part === 'bill' ? { ...OWED, ...value } : 't02';
  function Live() {
    const [state, setState] = useState(start), change = patch => setState(old => ({ ...old, ...patch })); now.value = state;
    if (part === 'pages') return createElement(Pages, pagesProps({ page: state, onPage: page => { log('trang')(page); setState(page); }, onClose: log('đóng'), onSearch: log('tìm') }));
    const more = { onChange: change, onSave: log('lưu'), onClose: log('đóng'), onRecent: log('vừa ghi'), onPhoto: log('chụp'), onEdit: log('sửa'), onQuick: log('nhanh'), onPaid: log('trả'), onCalendar: log('lịch') };
    return part === 'spend' ? createElement(Spend, { ...spendProps(), ...more, value: state }) : createElement(Bill, { ...billProps(), ...more, value: state });
  }
  await act(async () => root.render(createElement(Live)));
  const all = selector => [...host.querySelectorAll(selector)], one = selector => { const node = host.querySelector(selector); assert.ok(node, `${id} ${selector}`); return node; };
  const send = (node, type, more = {}) => act(async () => { const event = new window.Event(type, { bubbles: true, cancelable: true }); Object.assign(event, more); node.dispatchEvent(event); }), press = node => { assert.ok(node, id); return send(node, 'click'); };
  const labelled = text => { const node = all('button').find(button => (button.getAttribute('aria-label') || button.textContent).includes(text)); assert.ok(node, `${id} không có nút ${text}`); return node; };
  const drag = async (node, dx, dy, last = 'pointerup') => { await send(node, 'pointerdown', { pointerId: 7, clientX: 50, clientY: 300, button: 0 }); for (let i = 1; i <= 4; i++) await send(node, 'pointermove', { pointerId: 7, clientX: 50 + dx * i / 4, clientY: 300 + dy * i / 4 }); await send(node, last, { pointerId: 7, clientX: 50 + dx, clientY: 300 + dy }); };
  return { now, calls, all, one, press, labelled, drag, send, wait: ms => act(async () => { await new Promise(done => setTimeout(done, ms)); }), end: () => act(async () => root.unmount()) };
}

test('bấm được như trong app: cộng nhanh, đổi mục, đổi ngày, đổi cách trả, lặp lại, lưu, đóng', async () => {
  for (const id of IDS.filter(id => id !== '171')) {
    const spend = await stage(id, 'spend');
    if (id === '157') { for (const key of ['7', '000']) await spend.press(spend.all('.pnl-keys button').find(button => button.textContent === key)); assert.equal(spend.now.value.amount, 150_007_000); await spend.press(spend.labelled('Xoá một số')); assert.equal(spend.now.value.amount, 15_000_700); }
    else if (id === '166') { await spend.press(spend.all('[data-of=money] button').find(button => button.textContent === '20.000')); assert.equal(spend.now.value.amount, 20_000); }
    else if (id === '187') { for (const name of ['Tăng hàng 10.000', 'Giảm hàng 1.000']) await spend.press(spend.one(`[aria-label="${name}"]`)); assert.equal(spend.now.value.amount, 24_000); }
    else { await spend.press(spend.all('.pnl-adds button')[1]); assert.equal(spend.now.value.amount, 65_000, id); }
    if (id === '159') await spend.press(spend.labelled('Sau')); else { if (['157', '158', '160'].includes(id)) await spend.press(spend.labelled('Đồ dùng')); await spend.press(spend.labelled('Liên hoan')); } assert.equal(spend.now.value.category, 'b', id);
    await spend.press(spend.labelled('Đóng')); await spend.press(spend.all('.pnl-save').at(-1)); assert.deepEqual(spend.calls.map(([name]) => name), ['đóng', 'lưu'], id); await spend.end();
    const bill = await stage(id, 'bill'); if (id === '158') await bill.press(bill.labelled('Tới một ngày')); else if (id === '166') await bill.press(bill.all('[data-of=day] button').find(button => button.textContent.startsWith('Thứ Năm'))); else if (id === '157') { await bill.press(bill.labelled('Đến hạn')); await bill.press(bill.labelled('Thứ Năm 4/2')); } else await bill.press(bill.labelled(id === '195' ? 'Thứ Năm' : 'Thứ Năm 4/2')); assert.equal(bill.now.value.offset, 3, id);
    if (id === '156') await bill.press(bill.labelled('Lặp lại')); await bill.press(bill.all('button').find(button => /Mỗi tháng|mỗi tháng|Lặp lại|Một lần/.test(button.textContent) && button.getAttribute('aria-pressed') !== 'true')); assert.equal(bill.now.value.monthly, true, id); await bill.press(bill.all('.pnl-save').at(-1)); assert.equal(bill.calls.at(-1)[0], 'lưu', id); await bill.end();
  }
  const again = await stage('156', 'spend'); await again.press(again.labelled('Ghi tiếp')); assert.deepEqual(again.calls, [['lưu', true]]); await again.end();
  const photo = await stage('191', 'spend', { photo: '/panel-designs/bill-v1.webp' }); assert.ok(photo.one('.pnl-shot')); await photo.press(photo.labelled('Chụp')); assert.deepEqual(photo.calls, [['chụp']]); await photo.press(photo.labelled('Liên hoan')); assert.equal(photo.now.value.photo, undefined); assert.equal(photo.all('.pnl-shot').length, 0); await photo.end();
  for (const id of IDS) { const pages = await stage(id, 'pages'); if (id === '166') { await pages.press(pages.all('.pnl-groups button')[1]); await pages.press(pages.one('.pnl-save')); assert.deepEqual(pages.calls, [['trang', 't11']]); } else { if (['171', '172'].includes(id)) await pages.press(pages.all('.pnl-groups button')[1]); else if (id === '164') await pages.press(pages.labelled('Theo tháng')); await pages.press(pages.labelled('Trang 12')); assert.deepEqual(pages.calls, [['trang', 't12']], id); } await pages.end(); }
});

test('gõ số tiền bằng bàn phím của máy: bỏ chữ, chặn ở mức cao nhất, xoá hết thì về 0', async () => {
  for (const id of ['156', '158', '159', '160', '164', '170', '172', '183', '191', '195']) {
    const spend = await stage(id, 'spend'), input = spend.one('.pnl-amount input'), props = () => input[Object.keys(input).find(key => key.startsWith('__reactProps'))]; assert.equal(props().inputMode, 'numeric', id);
    for (const [text, amount] of [['1.250.000 đ', 1_250_000], ['99999999999', 999_999_999], ['', 0]]) { await act(async () => props().onChange({ target: { value: text } })); assert.equal(spend.now.value.amount, amount, id); } await spend.end();
  }
});

test('kéo được: vòng quay, vòng hạn mức, cột hôm nay, thẻ vuốt; máy giành lại thao tác thì không tính', async () => {
  const wheel = await stage('166', 'spend'); await wheel.drag(wheel.one('[data-of=money]'), 0, -38 * 2 - 9); assert.equal(wheel.now.value.amount, 25_000); await wheel.drag(wheel.one('[data-of=kind]'), 0, -38 - 9); assert.equal(wheel.now.value.category, 'b'); await wheel.drag(wheel.one('[data-of=kind]'), 0, 400); assert.equal(wheel.now.value.category, 'a'); await wheel.drag(wheel.one('[data-of=day]'), 0, 38 * 3 + 9); assert.equal(wheel.now.value.offset, -3); await wheel.drag(wheel.one('[data-of=money]'), 0, 900); assert.equal(wheel.now.value.amount, 5_000); await wheel.end();
  // Danh sách ngắn thì không vòng lại, danh sách dài thì vòng; không dòng nào hiện hai lần.
  const { Spend } = by('166'), rows = props => [...body(draw(Spend, props)).querySelectorAll('[data-of=kind] button')].map(node => node.textContent), short = rows(spendProps()), long = rows({ ...PANEL_SAMPLE.spend }); assert.deepEqual(short, ['Đồ dùng', 'Liên hoan', 'Quỹ chung']); assert.equal(long.length, 7); assert.equal(new Set(long).size, 7); assert.ok(long.includes('Khác') && long.includes('Nhà ở'));
  const ring = await stage('172', 'spend'); await ring.drag(ring.one('.pnl-ring'), -46 - 9, 0); assert.equal(ring.now.value.category, 'b'); await ring.drag(ring.one('.pnl-ring'), 46 * 2 + 9, 0); assert.equal(ring.now.value.category, 'c'); await ring.end();
  const columns = await stage('183', 'spend'), pull = columns.one('.pnl-today'); await columns.drag(pull, 0, -98); assert.equal(columns.now.value.amount, 180_000); await columns.drag(pull, 0, 300); assert.equal(columns.now.value.amount, 0); await columns.send(pull, 'keydown', { key: 'ArrowUp' }); assert.equal(columns.now.value.amount, 1_000); assert.equal(columns.one('[role=slider]').getAttribute('aria-valuenow'), '1000'); await columns.end();
  const deck = await stage('171', 'spend'), top = () => deck.one('.pnl-card:not([inert]) h4').textContent, card = () => deck.one('.pnl-card:not([inert])'); await deck.press(deck.labelled('Thêm 5 nghìn')); await deck.drag(card(), 60, 0); await deck.wait(280); assert.equal(top(), 'Phô tô đề'); await deck.drag(card(), 160, 0, 'pointercancel'); await deck.wait(280); assert.deepEqual([top(), deck.calls], ['Phô tô đề', []]);
  await deck.drag(card(), 160, 4); await deck.wait(280); assert.deepEqual([top(), deck.calls.map(([name, item]) => [name, item.name, item.amount])], ['Nước uống', [['nhanh', 'Phô tô đề', 20_000]]]); await deck.drag(card(), -160, 4); await deck.wait(280); assert.equal(top(), 'Phô tô đề'); assert.equal(deck.calls.length, 1); await deck.end();
  const owed = await stage('171', 'bill'); await owed.press(owed.labelled('Đã trả')); await owed.wait(280); assert.deepEqual(owed.calls.map(([name, item]) => [name, item.name]), [['trả', 'In kỷ yếu']]); await owed.end();
});

test('mở mục thấy mười bốn hình chỉ để xem, đổi được loại panel và giao diện; chạm một hình thì bấm thử được, đi mẫu trước, mẫu sau, rồi đóng', async () => {
  window.HTMLElement.prototype.showModal = function () { this.setAttribute('open', ''); }; window.HTMLElement.prototype.close = function () { this.removeAttribute('open'); this.dispatchEvent(new window.Event('close')); };
  const { createRoot } = await import('react-dom/client'), root = createRoot(document.getElementById('root')), all = selector => [...document.querySelectorAll(selector)], one = selector => { const node = document.querySelector(selector); assert.ok(node, selector); return node; }, press = node => act(async () => { assert.ok(node); node.dispatchEvent(new window.Event('click', { bubbles: true })); });
  await act(async () => root.render(createElement(PanelLibrary, { navigation: createElement('nav', { id: 'tabs' }) })));
  assert.ok(document.getElementById('tabs')); assert.match(one('.ce-heading').textContent, /Trang Ví vẫn dùng panel hiện tại, app chưa dùng mẫu nào trong kho\./); assert.match(one('.pml-hint').textContent, /bấm lưu không ghi vào Ví của bạn/);
  assert.deepEqual(all('.pml-item h2').map(node => node.textContent), Object.entries(NAMES).map(pair => pair.join(' '))); assert.deepEqual(all('.pml-open').map(node => node.getAttribute('aria-label')), Object.entries(NAMES).map(([id, name]) => `Bấm thử mẫu ${id}, ${name}`)); assert.equal(all('.pml-canvas[inert][aria-hidden=true] .pnl-host[data-still]').length, 14); assert.ok(all('.pml-uses').every(node => /^Hợp với .+\.$/.test(node.textContent)));
  const parts = () => all('.pml-grid .pnl').map(node => node.getAttribute('aria-label')); assert.equal(parts().filter(name => name === 'Ghi khoản chi').length, 14); await press(all('.acl-seg button')[2]); assert.equal(parts().filter(name => name === 'Chuyển trang').length, 14); await press(all('.acl-seg button')[1]); assert.ok(!parts().includes('Chuyển trang') && !parts().includes('Ghi khoản chi'));
  await press(all('.acl-seg button')[4]); assert.equal(all('.pml-thumb[data-theme=dark] .pnl-host[data-theme=dark]').length, 14); assert.equal(all('.pml-page[src="/panel-designs/wallet-dark-v1.webp"]').length, 14); await press(all('.acl-seg button')[3]); await press(all('.acl-seg button')[0]); assert.equal(all('.pml-page[src="/panel-designs/wallet-v1.webp"]').length, 14);
  const title = () => `${one('#pml-view-title').textContent} | ${one('#pml-view-count').textContent}`, inside = selector => one(`.pml-stage ${selector}`), said = () => one('.pml-said').textContent;
  await press(all('.pml-open')[3]); assert.ok(one('.pml-view').hasAttribute('open')); assert.equal(title(), 'Hình nổi | Mẫu 159 · 4 trên 14'); assert.equal(all('.pml-stage [inert]').length, 0); await press(all('.pml-stage .pnl-adds button')[0]); assert.match(inside('.pnl-amount').textContent, /^45\.000/); await press(inside('.pnl-save')); assert.equal(said(), 'Đã ghi 45.000 ₫, Ăn uống');
  // Đổi sang thu thì tên khoản đổi theo; số tiền đang nhập giữ nguyên khi sang mẫu khác.
  await press(inside('.pnl-flip')); assert.equal(inside('.pnl-card input').getAttribute('value'), 'Lương tháng 12'); await press(inside('.pnl-flip')); await press(one('[aria-label="Mẫu sau"]')); assert.equal(title(), 'Biên lai | Mẫu 160 · 5 trên 14'); assert.match(inside('.pnl-amount').textContent, /^45\.000/); assert.equal(said(), '');
  await press(all('.pml-pick button')[1]); await press(inside('.pnl-save')); assert.equal(said(), 'Đã thêm Tiền điện, 500.000 ₫'); await press(all('.pml-pick button')[2]); await press(all('.pml-stage .pnl-page')[1]); assert.equal(said(), 'Mở Dòng tiền'); assert.equal(inside('.pnl-page[aria-current=page] span').textContent, 'Dòng tiền');
  await press(one('[aria-label="Xem giao diện tối"]')); assert.equal(one('.pml-stage').getAttribute('data-theme'), 'dark'); await press(one('[aria-label="Xem giao diện sáng"]')); for (let i = 0; i < 5; i++) await press(one('[aria-label="Mẫu trước"]')); assert.equal(title(), 'Chữ lớn | Mẫu 195 · 14 trên 14');
  const key = (name, prevented) => act(async () => { const event = new window.Event('keydown', { bubbles: true, cancelable: true }); event.key = name; if (prevented) event.preventDefault(); one('.pml-view').dispatchEvent(event); }); await key('ArrowRight'); assert.equal(title(), 'Tấm vé | Mẫu 156 · 1 trên 14'); await key('ArrowLeft'); assert.equal(title(), 'Chữ lớn | Mẫu 195 · 14 trên 14');
  // Mẫu 191: chạm Chụp thì đổi ảnh, tên và số tiền; đóng panel là về danh sách.
  await press(all('.pml-pick button')[0]); await press(one('[aria-label="Mẫu trước"]')); await press(inside('.pnl-camera')); assert.equal(inside('.pnl-front input').getAttribute('value'), 'Cơm trưa'); const shot = inside('.pnl-shot').getAttribute('src'); await press(inside('.pnl-camera')); assert.notEqual(inside('.pnl-shot').getAttribute('src'), shot); assert.equal(inside('.pnl-front input').getAttribute('value'), 'Bún bò'); await press(inside('.pnl-close')); assert.equal(all('.pml-view').length, 0); await act(async () => root.unmount());
});

test('dữ liệu ví dụ đủ cho cả ba panel, hình có thật trong app, không mang tên hay số điện thoại của ai', () => {
  const { spend, bill, pages } = PANEL_SAMPLE, art = [...spend.data.categories, ...spend.data.sources, ...spend.data.week, ...spend.data.shots, ...bill.data.ideas, ...bill.data.incomes, ...bill.data.due, ...pages.data.groups.flatMap(group => group.pages)].flatMap(item => [item.art, item.artLarge]).filter(Boolean);
  for (const src of [...art, bill.data.blank, spend.value.photo]) assert.ok(existsSync(new URL('../public' + src, import.meta.url)), src); assert.equal(pages.data.groups.flatMap(group => group.pages).length, 18); assert.deepEqual([spend.data.categories.length, spend.data.sources.length, bill.data.ideas.length], [9, 6, 7]); assert.ok(pages.data.groups.some(group => group.pages.some(({ id }) => id === pages.page)));
  assert.doesNotMatch(read('components/panel-library.tsx') + read('components/panel-designs.tsx'), /[\w.+-]+@[\w-]+\.\w|\b0\d{8,}\b|Nguyễn/);
});

test('kho chỉ tải khi mở mục Panel, không đi cùng app; kiểu nằm gọn trong lớp riêng, chữ đủ to, chỗ bấm đủ lớn, hình đủ nhẹ', () => {
  const workspace = read('components/editorial-workspace.tsx'); assert.match(workspace, /<button type="button" aria-pressed=\{current === "panels"\} onClick=\{\(\) => choose\("panels"\)\}><PanelBottom size=\{17\}\/> Panel<\/button>/); assert.match(workspace, /\{panelsOpened && <div hidden=\{view !== "panels"\} inert=\{view !== "panels"\}>\s*<Panels navigation=\{tabs\("panels"\)\}\/>/); assert.match(workspace, /import\("\.\/panel-library"\)\.then\(/); assert.doesNotMatch(workspace, /from "\.\/panel-/);
  const mine = ['kit', 'designs', 'library', ...Object.values(FILES)].map(name => `panel-${name}.tsx`), pattern = new RegExp(`["'\`][./]*(?:app/)?panel-(?:${['kit', 'designs', 'library', ...Object.values(FILES)].join('|')})(?:\\.css)?["'\`]`); const users = readdirSync(new URL('../components/', import.meta.url)).filter(name => /\.tsx?$/.test(name) && pattern.test(read('components/' + name))); assert.deepEqual(users.sort(), ['editorial-workspace.tsx', ...mine.filter(name => name !== 'panel-kit.tsx'), 'panel-kit.tsx'].sort());
  for (const path of ['app/layout.tsx', 'app/page.tsx', 'app/quan-tri/noi-dung/page.tsx', 'web-pages/app-styles.ts', 'mobile/app-styles.ts', 'components/wallet-ticket.tsx']) assert.doesNotMatch(read(path), pattern, path);
  // Mỗi mẫu một tệp, một lớp riêng, một phần cho giao diện tối hoặc màu lấy hết từ bộ chung.
  const rules = (text, run) => postcss.parse(text).walkRules(rule => { if (rule.parent.type !== 'atrule' || !/keyframes$/.test(rule.parent.name)) run(rule); }), sizes = (text, name) => postcss.parse(text).walkDecls('font-size', ({ value, parent }) => { if (!value.endsWith('px')) return assert.match(value, /^(?:\.\d+|1)em$/, `${name} ${value}`); assert.ok(parseFloat(value) >= 13 || parent.selector === '.pnl158 .pnl-leaf em', `${name} ${parent.selector} ${value}`); });
  for (const [id, name] of Object.entries(FILES)) {
    const css = read(`app/panel-${name}.css`), code = read(`components/panel-${name}.tsx`); assert.ok(css.startsWith(`/* Mẫu panel ${id} "${NAMES[id]}" (components/panel-${name}.tsx)`) && code.startsWith(`// Mẫu panel ${id} "${NAMES[id]}": `), id); assert.ok(code.includes(`import "../app/panel-${name}.css";`), id);
    rules(css, rule => { for (const selector of rule.selectors) assert.match(selector, new RegExp(`^(?::is\\(\\.pnl-host,\\.iphone-shell\\)\\[data-theme=dark\\] )?\\.pnl${id}(?:[ .:[>]|$)`), selector); }); sizes(css, name); assert.doesNotMatch(css, /!important|url\(/, id);
    // Ô nhập ghi cỡ chữ hai lần, vì trên máy chạm app-viewport.css đặt lại cỡ chữ của mọi ô nhập theo biến này.
    rules(css, rule => { if (!/\binput\b/.test(rule.selector) || /placeholder/.test(rule.selector)) return; const size = rule.nodes.find(node => node.prop === 'font-size'); if (size) assert.equal(rule.nodes.find(node => node.prop === '--app-input-font-size')?.value, size.value, rule.selector); });
  }
  const kit = read('app/panel-kit.css'), frame = read('app/panel-library.css'); rules(kit, rule => { for (const selector of rule.selectors) assert.match(selector, /^(?::is\(\.pnl(?:,\.pnl \*|-host,\.iphone-shell)\)|:root\[data-reduce-motion=true\] :is\(\.pnl,\.pnl \*\)|\.pnl|\[aria-pressed=true\] \.pnl-toggle)/, selector); }); rules(frame, rule => { for (const selector of rule.selectors) assert.match(selector, /^\.pml(?:[-. :[]|$)/, selector); }); sizes(kit, 'kit');
  assert.match(kit, /\.pnl button \{ align-items:normal;/); assert.match(kit, /@media\(prefers-reduced-motion:reduce\) \{ \.pnl, \.pnl \* \{ animation:none !important; transition:none !important; \} \}/); assert.match(frame, /\.pml-round \{[^}]*width:44px; height:44px;/); assert.match(frame, /\.pml-canvas \{[^}]*width:414px; height:896px; transform:scale\(var\(--pml-scale,\.44\)\); transform-origin:0 0; \}/);
  // Tên màu nào cũng có đủ bản sáng và bản tối.
  for (const tone of ['yellow', 'sky', 'violet', 'mint', 'pink', 'aqua', 'peach', 'gray', 'late']) assert.equal(kit.split(`:is(.pnl,.pnl *)[data-tone=${tone}] { --pnl-tint:`).length, 3, tone);
  // Hình trong kho: đúng những tệp đang dùng, tổng cộng chưa tới một megabyte.
  const folder = new URL('../public/panel-designs/', import.meta.url), files = readdirSync(folder), code = [...mine].map(name => read('components/' + name)).join('\n'); let total = 0; for (const file of files) { const size = statSync(new URL(file, folder)).size; total += size; assert.ok(size < 90_000, `${file} ${size}`); assert.ok(file.startsWith('wallet') || code.includes(`"${file.replace('-v1.webp', '')}"`) || code.includes(`/panel-designs/${file}`), `${file} không ai dùng`); } assert.ok(total < 1_000_000, String(total)); assert.equal(files.length, 37);
});
