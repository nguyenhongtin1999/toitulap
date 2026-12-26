import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { balanceAfter, calendarDays, dayBrief, roundIdeas, weekStart } from '../lib/wallet-panel.ts';
import { billViews, dueSoon, recurSoon, repeatChanges, subViews } from '../lib/commitments.ts';
import { EXPENSE_CATEGORIES, EXPENSE_EMOTIONS, PAYMENT_METHODS, normalizeBill, normalizeRecur, normalizeSubscription } from '../lib/life-spaces.ts';
import { cashProjection, readAmount } from '../lib/everyday-math.mjs';
import { regularPictures, walletDueList } from '../lib/wallet-due.ts';
import { PICTURES } from '../lib/wallet-picture.ts';
import { WALLET_APPS } from '../content/wallet-guides.ts';

const src = path => readFileSync(new URL('../' + path, import.meta.url), 'utf8');
const TODAY = '2026-12-25';   // Thứ Sáu

test('Gõ vài chữ số thì mời số tròn; gõ đủ hoặc gõ chữ thì trả lại hàng cộng nhanh', () => {
  assert.deepEqual(roundIdeas('35'), [35_000, 350_000, 3_500_000, 35_000_000]); assert.deepEqual(roundIdeas('999'), [999_000, 9_990_000, 99_900_000, 999_000_000]);
  for (const value of ['', '0', '1000', '35000', '35k', '1tr2']) assert.deepEqual(roundIdeas(value), [], value);
  assert.deepEqual(roundIdeas('500', 200_000_000), [500_000, 5_000_000, 50_000_000], 'không mời số vượt giới hạn');
});

test('Ngày viết gọn và tờ lịch cuộn dọc: tuần bắt đầu từ Thứ Hai, ngày đang chọn luôn có trên lịch', () => {
  assert.equal(dayBrief('2026-12-28', TODAY), 'T2 28/12'); assert.equal(dayBrief('2027-01-10', TODAY), 'CN 10/1', 'sang năm mới nhưng còn gần thì không cần ghi năm'); assert.equal(dayBrief('2027-12-01', TODAY), 'T4 1/12/2027');
  assert.equal(weekStart(TODAY), '2026-12-21'); assert.equal(weekStart('2026-12-27'), '2026-12-21'); assert.equal(weekStart('2026-12-28'), '2026-12-28');
  const next = calendarDays(TODAY, 'next'), past = calendarDays(TODAY, 'past');
  for (const days of [next, past, calendarDays(TODAY, 'next', '2029-03-15'), calendarDays(TODAY, 'past', '2020-02-29'), calendarDays(TODAY, 'next', '2026-08-01')]) {
    assert.equal(days.length % 7, 0); assert.equal(new Date(days[0] + 'T00:00:00Z').getUTCDay(), 1); assert.ok(days.includes(TODAY)); assert.equal(new Set(days).size, days.length);
  }
  assert.equal(next[0], '2026-10-26'); assert.ok(next.includes('2027-12-31')); assert.equal(past.at(-1), '2026-12-27'); assert.ok(past.includes('2025-01-01'));
  assert.ok(calendarDays(TODAY, 'next', '2029-03-15').includes('2029-03-15')); assert.ok(calendarDays(TODAY, 'past', '2020-02-29').includes('2020-02-29'));
});

test('Sau khoản này còn: cộng trừ đúng các khoản tới hạn trước hoặc cùng ngày, sửa khoản cũ không tính hai lần', () => {
  const line = (id, title, amount, day, kind, paid = false) => ({ id, title, amount, day, kind, paid });
  const finance = { balance: '12500000', end: '2026-12-26', lines: [line('a', 'Tiền nước', '120000', '2026-12-21', 'expense'), line('b', 'Lương', '9500000', '2026-12-28', 'income'), line('c', 'Tiền nhà', '3200000', '2026-12-30', 'expense'), line('d', 'Đã trả', '700000', '2026-12-26', 'expense', true), line('e', 'Quà', '', '2026-12-27', 'expense')] };
  // Kỳ tính kết thúc 26/12 không được giấu khoản sau ngày đó.
  const points = cashProjection({ ...finance, end: '' }), balance = readAmount(finance.balance);
  assert.equal(balanceAfter(balance, points, { id: 'moi', day: '2026-12-25', amount: -500_000 }), 12_500_000 - 120_000 - 500_000);
  assert.equal(balanceAfter(balance, points, { id: 'moi', day: '2026-12-28', amount: -500_000 }), 12_500_000 - 120_000 + 9_500_000 - 500_000);
  assert.equal(balanceAfter(balance, points, { id: 'c', day: '2026-12-30', amount: -4_000_000 }), 12_500_000 - 120_000 + 9_500_000 - 4_000_000, 'đang sửa tiền nhà: bỏ số cũ');
  assert.equal(balanceAfter(null, [], { id: 'moi', day: TODAY, amount: -1 }), null, 'chưa nhập số dư thì không đoán');
});

test('Khoản sắp chi lặp lại: tuần, tháng, năm đều thành bản ghi hợp lệ và hiện ở Sắp đến hạn đúng ngày đã chọn', () => {
  const draft = { title: '  Tiền nước  ', amount: 60_000, day: '2026-12-30' }, add = every => repeatChanges({ ...draft, every }, 'Hóa đơn', TODAY);
  const [week, ...more] = add('week'); assert.equal(more.length, 0); assert.equal(week.kind, 'recur');
  assert.deepEqual(week.data, { kind: 'expense', title: 'Tiền nước', amount: 60_000, category: 'Hóa đơn', note: '', frequency: 'weekly', dayOfMonth: null, weekday: 3, nextDate: '2026-12-30', mode: 'confirm', active: true, lastDate: null });
  assert.ok(normalizeRecur(week.id, null, week.data), 'kho dữ liệu nhận khoản mỗi tuần');
  const [due] = recurSoon([week], TODAY); assert.equal(due.kind, 'recur'); assert.equal(due.due.date, '2026-12-30'); assert.equal(due.due.daysLeft, 5);
  assert.equal(walletDueList([], [due], TODAY)[0].title, 'Tiền nước'); assert.deepEqual(regularPictures([week]), ['water'], 'gợi ý không mời lại đúng khoản này');
  // Khoản thu, khoản tự ghi, khoản đã tắt hoặc còn xa thì không nhắc.
  for (const patch of [{ kind: 'income', category: 'Lương' }, { mode: 'auto' }, { active: false }, { nextDate: '2027-01-20' }]) assert.deepEqual(recurSoon([{ ...week, data: { ...week.data, ...patch } }], TODAY), [], JSON.stringify(patch));

  const month = add('month'); assert.deepEqual(month.map(c => c.kind), ['bill']); assert.ok(normalizeBill(month[0].id, null, month[0].data)); assert.equal(month[0].data.dueDay, 30); assert.equal(billViews(month, TODAY)[0].due.date, '2026-12-30');
  // Kỳ đầu rơi vào tháng sau: tháng này coi như xong, không báo quá hạn.
  const later = repeatChanges({ ...draft, day: '2027-01-05', every: 'month' }, 'Nhà ở', TODAY); assert.deepEqual(later.map(c => c.kind), ['bill', 'billpay']); assert.equal(dueSoon(later, TODAY, 14).some(d => d.due.daysLeft < 0), false);

  const [year] = add('year'); assert.equal(year.kind, 'sub'); assert.ok(normalizeSubscription(year.id, null, year.data)); assert.equal(subViews([year], TODAY)[0].due.date, '2026-12-30'); assert.equal(year.data.cycle, 'yearly');
  // Tên dài vẫn vừa giới hạn của từng loại bản ghi.
  for (const every of ['week', 'month', 'year']) { const [item] = repeatChanges({ title: 'Tiền '.repeat(30), amount: 1000, day: TODAY, every }, 'Khác', TODAY); assert.ok((item.kind === 'recur' ? normalizeRecur : item.kind === 'bill' ? normalizeBill : normalizeSubscription)(item.id, null, item.data), every); }
});

test('Ba bảng hình tấm vé: Ghi khoản chi, Khoản sắp chi, Chuyển trang dùng chung một khung', () => {
  const entry = src('components/ledger-entry.tsx'), line = src('components/wallet-line-panels.tsx'), browse = src('components/wallet-browse-panels.tsx'), ticket = src('components/wallet-ticket.tsx');
  for (const [name, text] of Object.entries({ entry, line, browse })) assert.equal((text.match(/<WalletTicket /g) ?? []).length, 1, name);
  assert.match(ticket, /<LifeDialog presentation="card" className=\{className \? `wt \$\{className\}` : 'wt'\} title=\{title\} tone=\{tone\} initialFocus="panel"/);
  // Khung hộp thoại phải theo dõi bàn phím cho tấm vé, nếu không nút lưu nằm dưới bàn phím iPhone.
  assert.match(src('components/life-dialog.tsx'), /name==='wt'/);
  // Danh mục, cách trả, cảm xúc: đủ mọi lựa chọn mà kho dữ liệu nhận.
  const list = (text, name) => text.slice(text.indexOf(`const ${name}:`), text.indexOf('];', text.indexOf(`const ${name}:`)));
  for (const c of EXPENSE_CATEGORIES) assert.ok(list(entry, 'CATEGORIES').includes(`'${c}'`), c); assert.match(list(entry, 'CATEGORIES'), /'Khác'$/, 'Khác đứng cuối');
  for (const m of PAYMENT_METHODS) assert.ok(list(entry, 'METHODS').includes(`id: '${m}'`), m); for (const e of [...EXPENSE_EMOTIONS, 'none']) assert.ok(list(entry, 'MOODS').includes(`id: '${e}'`), e);
  for (const file of entry.match(/\/wallet-cards\/[a-z0-9-]+\.webp/g)) { const at = new URL('../public' + file, import.meta.url); assert.ok(existsSync(at), file); assert.ok(statSync(at).size < 26_000, `${file} nặng`); }
  // Xoá luôn hỏi lại một lần; ẩn số tiền thì không dòng nào lộ số.
  for (const text of [entry, line]) assert.match(text, /Chạm vào đây để xoá/); assert.match(entry, /hidden \? '••••' : vnd\(value\)/); assert.match(line, /hidden \? '••••' : vnd\(Math\.abs\(left\)\)/); assert.match(entry, /note: hidden \? undefined : compactMoney/);
  // Mỗi trang một hình, trong cùng nhóm không trùng hình.
  const pictures = Object.fromEntries([...browse.slice(browse.indexOf('const PAGE_PICTURES')).split(';')[0].matchAll(/(\w+): '(\w+)'/g)].map(m => [m[1], m[2]]));
  assert.deepEqual(Object.keys(pictures).sort(), WALLET_APPS.map(a => a.id).sort()); assert.ok(Object.values(pictures).every(id => id in PICTURES)); assert.equal(new Set(Object.values(pictures)).size, WALLET_APPS.length);
});

test('Kiểu dáng tấm vé: chừa chỗ cho bóng của hình, tôn trọng giảm chuyển động, không dùng thứ Safari tính khác', () => {
  const css = src('app/wallet-ticket.css'), ticket = src('components/wallet-ticket.tsx');
  assert.equal(css.match(/--art-edge:(\d+)px/)[1], ticket.match(/const EDGE = (\d+);/)[1], 'lề hình dán ở CSS và ở component phải bằng nhau');
  // cqw và @container cho số khác nhau giữa Chrome và Safari khi cỡ chữ lớn phóng bằng zoom.
  assert.doesNotMatch(css, /@container|\dcq[wi]/); assert.match(css, /@media \(prefers-reduced-motion:reduce\)/); assert.match(css, /html\[data-reduce-motion="true"\]/);
  // Safari trên iPhone xếp nội dung nút lên mép trên nếu không ghi rõ; iPhone phóng to màn hình khi ô nhập nhỏ hơn 16px.
  assert.match(css, /\.wt button \{[^}]*align-items:center;/); assert.match(css, /--app-input-font-size:16\.5px/);
  // Giao diện tối của app tô lại chữ mọi ô nhập theo --ink: số tiền trên cuống vé phải giữ màu của cuống.
  assert.match(css, /\.wt-figure \{ --ink:var\(--figure\);/);
});
