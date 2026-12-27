// Khung điền của các bảng tấm vé trong Ví: dựng thật bằng React rồi bấm thử, không cần trình duyệt.
import assert from 'node:assert/strict';
import { mkdir, mkdtemp, rm } from 'node:fs/promises';
import test from 'node:test';
import { build } from 'esbuild';
import { parseHTML } from 'linkedom';
import { act, createElement, useState } from 'react';

const { window, document } = parseHTML('<html><body><div class="iphone-shell"></div></body></html>');
// Trong linkedom mọi ô nhập cùng một lớp chung, nên nhận ra theo tên thẻ.
const kindOf = name => class { static [Symbol.hasInstance](el) { return el?.localName === name; } };
Object.assign(globalThis, { window, document, HTMLElement: window.HTMLElement, Element: window.Element, HTMLInputElement: kindOf('input'), HTMLTextAreaElement: kindOf('textarea'), IS_REACT_ACT_ENVIRONMENT: true, getComputedStyle: () => ({ paddingTop: '0px', paddingBottom: '0px', zoom: '1' }), requestAnimationFrame: run => (run(), 0), cancelAnimationFrame() {} });
let active = null; const hold = element => { active = element; };
Object.assign(window.HTMLElement.prototype, { getBoundingClientRect: () => ({ width: 100, height: 100, top: 0, bottom: 100, left: 0, right: 100 }), getClientRects: () => [{}], scrollTo() {}, focus() { hold(this); }, blur() { hold(null); } });
Object.defineProperty(document, 'activeElement', { get: () => active, configurable: true }); window.scrollTo = () => {};

async function load(...entries) {
  const runtime = new URL('../.sites-runtime/', import.meta.url); await mkdir(runtime, { recursive: true });
  const dir = await mkdtemp(new URL('wallet-ticket-form-', runtime));
  try {
    const outfile = dir + '/page.mjs', contents = entries.map(entry => `export * from ${JSON.stringify(new URL('../components/' + entry, import.meta.url).pathname)};`).join('\n');
    // Hộp thoại dùng hai phần của cả app (tài khoản, nút quay lại của điện thoại); ở đây chỉ cần chúng đứng yên.
    const quiet = { name: 'quiet', setup(b) { b.onResolve({ filter: /\/(account-provider|use-system-back)$/ }, ({ path }) => ({ path, namespace: 'quiet' })); b.onLoad({ filter: /.*/, namespace: 'quiet' }, () => ({ contents: 'export const useAccount = () => ({ isMember: false }); export const useSystemBack = () => {};', loader: 'js' })); } };
    await build({ stdin: { contents, resolveDir: new URL('..', import.meta.url).pathname, loader: 'ts' }, outfile, bundle: true, platform: 'node', format: 'esm', packages: 'external', jsx: 'automatic', loader: { '.css': 'empty' }, logLevel: 'warning', plugins: [quiet] });
    return await import(outfile);
  } finally { await rm(dir, { recursive: true, force: true }); }
}
const { TicketForm, categoryField, dayField, ideas, noteField } = await load('wallet-ticket-form.tsx');
const { createRoot } = await import('react-dom/client');

const TODAY = '2026-12-25', Icon = props => createElement('svg', { ...props, 'data-icon': true });
const all = selector => [...document.querySelectorAll('.wt ' + selector)], one = selector => all(selector)[0], said = () => one('.wt-say')?.textContent ?? '';
const nameOf = el => (el.getAttribute('aria-label') || el.textContent).replace(/\s+/g, ' ').trim();
const button = text => { const found = all('button').find(b => nameOf(b).startsWith(text)) ?? all('button').find(b => nameOf(b).includes(text)); assert.ok(found, `không thấy nút “${text}” trong: ${all('button').map(nameOf).join(' | ')}`); return found; };
const press = async el => { await act(async () => { el.dispatchEvent(new window.Event('click', { bubbles: true })); }); };
/** Dòng nào của danh sách đang mở phần chọn ở dưới. */
const opened = () => all('.wt-fold').filter(f => f.hasAttribute('data-open')).map(f => f.previousElementSibling.querySelector('span').textContent);
async function show(render) {
  const place = document.createElement('div'), root = createRoot(place); active = null; document.body.append(place);
  await act(async () => root.render(createElement(render)));
  return async () => { await act(async () => root.unmount()); place.remove(); };
}
const BASE = { title: 'Thêm hóa đơn', tag: 'Hóa đơn', Icon, tone: 'yellow', onClose() {} };

test('danh sách có dòng gập: luôn đúng một dòng mở; chưa có tên thì mời đặt tên, có tên rồi thì mở phần chọn ngày', async () => {
  let state;
  function Sheet() {
    const [form, setForm] = useState({ name: '', day: '', note: '' }); state = form;
    return createElement(TicketForm, { ...BASE, lead: 'Hóa đơn gì?', rows: [{ kind: 'text', name: 'name', tone: 'yellow', Icon, label: 'Hóa đơn', value: form.name, placeholder: 'tiền mạng…', ideas: ideas([['Tiền điện', 'power'], ['Tiền nước', 'water']]), onChange: name => setForm({ ...form, name }) }, dayField('Hạn trả', form.day, day => setForm({ ...form, day }), TODAY, { fold: true, optional: true, empty: 'Chưa có hạn' }), noteField(form.note, note => setForm({ ...form, note }), 'mã khách hàng…')] });
  }
  const close = await show(Sheet); assert.deepEqual(opened(), ['Hóa đơn']); assert.equal(all('.wt-row').length, 3);
  await press(button('Tiền nước')); assert.equal(state.name, 'Tiền nước'); await press(button('Tiền nước')); assert.equal(state.name, '', 'chạm lại gợi ý đang chọn thì bỏ');
  await press(button('Tiền điện')); await press(button('Hạn trả')); assert.deepEqual(opened(), ['Hạn trả'], 'mở dòng này thì dòng kia khép'); assert.ok(one('.wt-list').textContent.includes('Chưa có hạn'));
  const day = all('.wt-days button').find(b => b.textContent.includes('28')); await press(day); assert.equal(state.day, '2026-12-28'); await press(all('.wt-days button').find(b => b.textContent.includes('28'))); assert.equal(state.day, '', 'chạm lại ngày đang chọn thì bỏ ngày');
  await press(button('Hạn trả')); assert.deepEqual(opened(), ['Hóa đơn'], 'khép dòng này thì dòng còn lại mở, vé không đổi chiều cao'); await close();
});

test('bấm lưu khi còn thiếu: báo ngay trên phần xé, chạm vào lời báo thì tới đúng ô, đủ rồi mới lưu', async () => {
  let saved = 0;
  function Sheet() {
    const [amount, setAmount] = useState(''), [account, setAccount] = useState('');
    return createElement(TicketForm, { ...BASE, lead: 'Tiền nhà', amount: { label: 'Số tiền', value: amount, onChange: setAmount }, save: 'Lưu hóa đơn', onSave: () => { saved++; },
      rows: [categoryField('Nhà ở', () => {}), { kind: 'page', name: 'bank', tone: 'violet', Icon, label: 'Thông tin chuyển khoản', rows: [{ kind: 'text', name: 'account', tone: 'yellow', Icon, label: 'Số tài khoản', value: account, placeholder: 'số', onChange: setAccount }] }],
      checks: [{ bad: !amount, text: 'Nhập số tiền trước khi lưu.', at: 'amount' }, false, { bad: !account, text: 'Nhập số tài khoản.', at: 'account' }] });
  }
  const close = await show(Sheet); await press(one('.wt-save')); assert.equal(saved, 0); assert.match(said(), /Nhập số tiền trước khi lưu\./); assert.equal(one('.wt-say').closest('[role="alert"]') !== null, true, 'trình đọc màn hình đọc ngay lời báo');
  await press(one('.wt-say')); assert.equal(said(), ''); assert.equal(active?.getAttribute('aria-label'), 'Số tiền', 'con trỏ về đúng ô số tiền');
  await press(button('+500K')); await press(one('.wt-save')); assert.equal(saved, 0); assert.match(said(), /Nhập số tài khoản\./);
  await press(one('.wt-say')); assert.equal(active?.getAttribute('aria-label'), 'Số tài khoản', 'ô nằm trong trang chi tiết thì mở trang ấy ra'); assert.ok(!one('.wt-list').textContent.includes('Ghi vào mục'));
  await close();
});

test('lựa chọn lớn thay chỗ danh sách: chọn xong thì tự về; đổi bước thì mọi phần đang mở khép lại', async () => {
  let state;
  function Sheet() {
    const [form, setForm] = useState({ category: 'Nhà ở', step: 0 }); state = { form, setForm };
    return createElement(TicketForm, { ...BASE, view: form.step, big: 'Chi cho việc gì?', rows: [categoryField(form.category, category => setForm({ ...form, category })), { kind: 'fact', name: 'sum', tone: 'mint', Icon, label: 'Tháng 12 sẽ chi', value: '5.350.000 ₫' }], before: createElement('p', { className: 'rieng' }, 'Phần riêng'), notes: ['Một lời nhắc.', false, { warn: 'Điều cần xem lại.' }] });
  }
  const close = await show(Sheet); assert.equal(all('.wt-note').length, 2); assert.equal(all('.wt-note[data-warn]').length, 1);
  await press(button('Ghi vào mục')); assert.equal(all('.wt-tiles button').length, 9, 'đủ chín danh mục'); assert.ok(!one('.wt-list').textContent.includes('Tháng 12 sẽ chi'));
  await press(button('Mua sắm')); assert.equal(state.form.category, 'Mua sắm'); assert.equal(all('.wt-tiles').length, 0); assert.ok(one('.wt-list').textContent.includes('Tháng 12 sẽ chi'));
  await press(button('Ghi vào mục')); await act(async () => state.setForm({ ...state.form, step: 1 })); assert.equal(all('.wt-tiles').length, 0, 'sang bước khác thì phần đang chọn khép lại'); await close();
});

test('xoá luôn hỏi lại một lần; lỗi do nơi lưu trả về hiện trên phần xé và tắt được', async () => {
  let gone = 0, state;
  function Sheet() { const [error, setError] = useState(''); state = setError; return createElement(TicketForm, { ...BASE, big: 'Tiền nhà', error, remove: { ask: 'Chạm vào đây để xoá hóa đơn này.', run: () => { gone++; } } }); }
  const close = await show(Sheet), trash = button('Xoá hóa đơn này'); await press(trash); assert.equal(gone, 0); assert.match(said(), /Chạm vào đây để xoá hóa đơn này\./); await press(one('.wt-say')); assert.equal(gone, 1);
  await act(async () => state('Hũ chỉ còn 2.500.000 ₫.')); assert.match(said(), /Hũ chỉ còn/); await press(one('.wt-say')); assert.equal(said(), ''); await close();
});

test('đang gõ dở mà lỡ chạm ra ngoài thì hỏi một câu; nút X đóng ngay; chưa gõ gì hoặc đã trả về như cũ thì không hỏi', async () => {
  let closed = 0;
  const sheet = more => () => { const [name, setName] = useState('Tiền mạng'); return createElement(TicketForm, { ...BASE, onClose: () => { closed++; }, save: 'Lưu', onSave() {}, rows: [{ kind: 'text', name: 'name', tone: 'yellow', Icon, label: 'Tên', value: name, placeholder: 'tên', onChange: setName }], ...more }); };
  const outside = () => press(document.querySelector('.life-editor-backdrop')), type = async text => { const field = one('input'); await act(async () => { field.dispatchEvent(new window.Event('focusin', { bubbles: true })); field.value = text; field.dispatchEvent(new window.Event('input', { bubbles: true })); }); };
  let close = await show(sheet()); await outside(); assert.equal(closed, 1, 'chưa gõ gì thì đóng luôn'); await close();
  close = await show(sheet()); await type('Tiền mạng nhà'); await outside(); assert.equal(closed, 1); assert.match(one('.wt-leave').textContent, /Bỏ phần vừa nhập\?/); await press(button('Nhập tiếp')); assert.equal(one('.wt-leave'), undefined); await outside(); await press(one('.wt-leave button')); assert.equal(closed, 2);
  await press(button('Đóng')); assert.equal(closed, 3, 'nút X là chủ ý đóng, không hỏi'); await close();
  close = await show(sheet()); await type('Tiền'); await type('Tiền mạng'); await outside(); assert.equal(closed, 4, 'gõ rồi trả về như cũ thì coi như chưa gõ'); await close();
  close = await show(sheet({ save: undefined, onSave: undefined })); await type('x'); await outside(); assert.equal(closed, 5, 'bảng chỉ để xem thì không hỏi'); await close();
});

test('số tiền quá lớn hoặc không đọc được: mọi bảng đều báo ngay tại chỗ và đưa về đúng ô, kể cả ô nằm trong trang chi tiết', async () => {
  let saved = 0;
  const sheet = (sum, fee, digits) => () => createElement(TicketForm, { ...BASE, lead: 'Tiền nhà', amount: { label: 'Số tiền', value: sum, digits, onChange() {} }, save: 'Lưu', onSave: () => { saved++; }, rows: [{ kind: 'page', name: 'more', tone: 'violet', Icon, label: 'Thêm', rows: [{ kind: 'money', name: 'fee', tone: 'mint', Icon, label: 'Phí', value: fee, onChange() {} }] }] });
  let close = await show(sheet('9999999999', '0')); await press(one('.wt-save')); assert.match(said(), /lớn nhất ghi được là 2 tỷ/); await press(one('.wt-say')); assert.equal(active?.getAttribute('aria-label'), 'Số tiền'); await close();
  close = await show(sheet('500000', '9999999999')); await press(one('.wt-save')); assert.match(said(), /2 tỷ/); await press(one('.wt-say')); assert.equal(active?.getAttribute('aria-label'), 'Phí'); await close();
  close = await show(sheet('abc', '')); await press(one('.wt-save')); assert.match(said(), /Chưa đọc được số tiền/); await close(); assert.equal(saved, 0);
  close = await show(sheet('9999999999', '', 11)); await press(one('.wt-save')); assert.equal(saved, 1, 'ô mười một chữ số có nơi lưu riêng'); await close(); close = await show(sheet('0', '')); await press(one('.wt-save')); assert.equal(saved, 2, 'số 0 vẫn là số'); await close();
});
