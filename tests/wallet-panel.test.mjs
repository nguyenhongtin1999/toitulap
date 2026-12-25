import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { addAmount, amountWords, dayCells, dayWords, editAmount, frequentExpenses, groupDigits, monthEnd, settleAmount, thousandfold, typedAmount, weekEnd } from '../lib/wallet-panel.ts';
import { INCOME_IDEAS, RESERVE_IDEAS, dueMark } from '../lib/wallet-due.ts';
import { linePicture } from '../lib/wallet-picture.ts';
import { billViews, dueSoon, newBill } from '../lib/commitments.ts';
import { ledgerMatches, ledgerRecent } from '../lib/money-book.ts';
import { monthSummary } from '../lib/ledger.ts';
import { WALLET_APPS } from '../content/wallet-guides.ts';

const src = path => readFileSync(new URL('../' + path, import.meta.url), 'utf8');
const TODAY = '2026-12-25';   // Thứ Sáu
const expense = (id, day, amount, note, category = 'Ăn uống') => ({ id, kind: 'expense', day, data: { amount, category, note, method: null, emotion: null } });

test('Ô tiền: tự chấm hàng nghìn khi gõ, vẫn nhận “35k”, “1tr2”, số dán kèm dấu chấm và chữ đ', () => {
  assert.deepEqual(['', '5', '500', '5000', '12500000', '200000000'].map(groupDigits), ['', '5', '500', '5.000', '12.500.000', '200.000.000']);
  assert.deepEqual(['12.500.000 ₫', '3 200 000đ', '0050', '0', '35k', '1tr2', '1,5tr'].map(v => typedAmount(v)), ['12500000', '3200000', '50', '0', '35k', '1tr2', '1,5tr']);
  // Lưu khi ô còn con trỏ: “35k” phải thành số, chữ không đọc được thì thành trống chứ không lưu nguyên chữ.
  assert.deepEqual(['35k', '1,5tr', '12500000', '', '0', 'abc'].map(settleAmount), ['35000', '1500000', '12500000', '', '0', '']);
  assert.equal(typedAmount('123456789012'), '1234567890', 'quá số chữ số cho phép thì dừng, không nhận thêm');
  assert.equal(typedAmount('2.000.000.009', 9), '200000000');
  assert.deepEqual([500, 35_000, 12_500_000, 1_234_567, 1_200_000_000].map(amountWords), ['', '35 nghìn', '12,5 triệu', 'khoảng 1,23 triệu', '1,2 tỷ']); assert.equal(amountWords(null), '');
});

test('Ô tiền: sửa giữa số không làm con trỏ nhảy, xoá trúng dấu chấm thì xoá luôn chữ số trước nó', () => {
  // “12.500.000”: gõ thêm 9 vào sau “12” → 129.500.000, sau con trỏ còn sáu chữ số.
  assert.deepEqual(editAmount('12500000', '129.500.000', 3), { value: '129500000', after: 6 });
  // Bấm xoá ngay sau dấu chấm đầu: trình duyệt chỉ bỏ dấu chấm (“12500.000”), phải hiểu là xoá số 2.
  assert.deepEqual(editAmount('12500000', '12500.000', 2), { value: '1500000', after: 6 });
  assert.deepEqual(editAmount('5000', '.000', 0), { value: '0', after: 1 });
  assert.deepEqual(editAmount('', '35k', 3), { value: '35k', after: 0 });
  // Dán lại đúng số đang có, không kèm dấu chấm: giữ nguyên, không mất chữ số nào.
  assert.deepEqual(editAmount('12500000', '12500000', 8), { value: '12500000', after: 0 }); assert.deepEqual(editAmount('35000', '35000', 5), { value: '35000', after: 0 });
});

test('Nút cộng nhanh và nút ba số 0 không vượt giới hạn của ô', () => {
  assert.equal(addAmount('', 50_000), '50000'); assert.equal(addAmount('35k', 10_000), '45000'); assert.equal(addAmount('199900000', 500_000, 200_000_000), '200000000');
  assert.equal(thousandfold('35'), '35000'); assert.equal(thousandfold(''), null); assert.equal(thousandfold('0'), null); assert.equal(thousandfold('250000', 200_000_000), null);
});

test('Chọn ngày: bảy ngày gần nhất, cuối tháng, cuối tuần và lời đọc ngày', () => {
  assert.deepEqual(dayCells(TODAY, 'next').map(c => `${c.top} ${c.date}`), ['Nay 25', 'Mai 26', 'CN 27', 'T2 28', 'T3 29', 'T4 30', 'T5 31']);
  assert.deepEqual(dayCells(TODAY, 'past').map(c => `${c.top} ${c.date}`), ['T7 19', 'CN 20', 'T2 21', 'T3 22', 'T4 23', 'Qua 24', 'Nay 25']);
  assert.deepEqual(dayCells('2027-02-06', 'next', false).slice(0, 3).map(c => c.top), ['T7', 'CN', 'T2'], 'dải ngày không bắt đầu từ hôm nay thì không ghi Nay, Mai');
  assert.equal(monthEnd('2026-12-25'), '2026-12-31'); assert.equal(monthEnd('2026-12-31', 1), '2027-01-31'); assert.equal(monthEnd('2027-01-31', 1), '2027-02-28'); assert.equal(monthEnd('2028-01-31', 1), '2028-02-29');
  assert.equal(weekEnd('2026-12-25'), '2026-12-27'); assert.equal(weekEnd('2026-12-27'), '2027-01-03', 'Chủ nhật thì tính Chủ nhật sau');
  assert.deepEqual([['2026-12-25'], ['2026-12-26'], ['2026-12-28'], ['2026-12-21'], ['2027-01-05'], ['2026-12-24', 'past'], ['2026-12-20', 'past']].map(([d, side]) => dayWords(d, TODAY, side)),
    ['Thứ Sáu 25/12, hôm nay', 'Thứ Bảy 26/12, ngày mai', 'Thứ Hai 28/12, còn 3 ngày', 'Thứ Hai 21/12, trễ 4 ngày', 'Thứ Ba 5/1/2027, còn 11 ngày', 'Thứ Năm 24/12, hôm qua', 'Chủ Nhật 20/12, 5 ngày trước']);
  // Nhãn vé ở đầu bảng nói đúng như ô Sắp đến hạn.
  assert.deepEqual(['2026-12-21', TODAY, '2026-12-26', '2026-12-28', '2027-01-10'].map(d => dueMark(d, TODAY)).map(m => `${m.tone}: ${m.ticket.join(' ')}`), ['late: Trễ 4 ngày', 'today: Hôm nay 25/12', 'soon: Ngày mai 26/12', 'soon: Thứ Hai 28/12', 'soon: Còn 16 ngày']);
});

test('Khoản hay ghi: mẫu người dùng tạo đứng trước, rồi tới khoản đã ghi từ hai lần; chưa đủ thì để trống', () => {
  const items = [expense('x1', '2026-12-24', 38_000, 'Cơm trưa'), expense('x2', '2026-12-20', 35_000, 'cơm trưa'), expense('x3', '2026-12-22', 29_000, 'cà phê', 'Giải trí'), expense('x4', '2026-12-10', 25_000, 'Cà phê'), expense('x5', '2026-12-23', 50_000, 'cà phê'), expense('x6', '2026-12-01', 90_000, 'rửa xe', 'Đi lại'), expense('x7', '2026-09-01', 10_000, 'gửi xe'), expense('x8', '2026-09-02', 10_000, 'gửi xe'),
    { id: 't1', kind: 'template', day: null, data: { name: 'Đổ xăng', amount: 60_000, category: 'Đi lại', note: '', uses: 3 } }];
  const rows = frequentExpenses(items, TODAY);
  assert.deepEqual(rows.map(r => r.title), ['Đổ xăng', 'cà phê', 'Cơm trưa'], 'khoản một lần và khoản quá 60 ngày không được mời');
  assert.deepEqual(rows.slice(1).map(r => r.amount), [50_000, 38_000], 'lấy số tiền của lần gần nhất'); assert.equal(rows[0].template, 't1');
  assert.deepEqual(frequentExpenses([], TODAY), []); assert.deepEqual(frequentExpenses([expense('x1', TODAY, 1000, '')], TODAY), []);
});

test('Thêm khoản lặp mỗi tháng: tạo đúng một hóa đơn; đã trả tháng này thì không báo quá hạn và không ghi thêm khoản chi', () => {
  const bill = { name: 'Tiền nhà', amount: 3_200_000, dueDay: 5, category: 'Nhà ở', note: '', payeeName: '', payeeBank: '', payeeAccount: '', payeeContent: '' };
  const plain = newBill(bill, TODAY); assert.equal(plain.length, 1); assert.equal(plain[0].kind, 'bill');
  const settled = newBill(bill, TODAY, true); assert.deepEqual(settled.map(c => c.kind), ['bill', 'billpay']); assert.equal(settled[1].data.expenseId, null); assert.equal(settled[1].day, '2026-12-05');
  assert.equal(billViews(plain, TODAY)[0].due.daysLeft, -20); assert.ok(billViews(settled, TODAY)[0].payment);
  assert.equal(dueSoon(settled, TODAY, 14).some(d => d.due.daysLeft < 0), false); assert.equal(monthSummary(settled, '2026-12', TODAY).spent, 0);
});

test('Tìm kiếm: khoản vừa ghi mới nhất trước, gõ không dấu vẫn thấy', () => {
  const items = [expense('a', '2026-12-20', 145_000, 'đi chợ'), expense('b', '2026-12-24', 35_000, ''), { id: 'c', kind: 'income', day: '2026-12-22', data: { amount: 500_000, source: 'Làm thêm', note: 'dạy kèm' } }];
  assert.deepEqual(ledgerRecent(items).map(r => r.title), ['Ăn uống', 'Dạy kèm', 'Đi chợ']); assert.deepEqual(ledgerRecent(items, 1).map(r => r.id), ['b']);
  assert.deepEqual(ledgerMatches(items, 'di cho').map(r => r.id), ['a']); assert.deepEqual(ledgerMatches(items, 'lam them').map(r => r.kind), ['income']); assert.deepEqual(ledgerMatches(items, '  '), []);
});

test('Gợi ý tên khoản: hình trên gợi ý đúng là hình sau khi chọn', () => {
  for (const { title, picture } of INCOME_IDEAS) assert.equal(linePicture({ title, income: true }), picture, title);
  for (const { title, picture } of RESERVE_IDEAS) assert.equal(linePicture({ title, income: false }), picture, title);
  // Phần lấy từ Chia tiền, Đi chơi hay món đang cân nhắc cũng có hình đúng nghĩa; “phòng” trong “Dự phòng” không thành tiền phòng.
  assert.deepEqual(['Phần chia · Mình', 'Phần đi chơi của tôi', 'Tai nghe chống ồn', 'Dự phòng', 'Tiền phòng'].map(title => linePicture({ title, income: false })), ['friends', 'friends', 'fun', 'savings', 'rent']);
});

test('Bảng Chuyển hướng trang đủ mọi trang của Ví, mỗi trang đúng một lần, hàng nào cũng đủ hai ô', () => {
  const source = src('components/wallet-browse-panels.tsx'), groups = [...source.matchAll(/\{ title: '[^']+', pages: \[([^\]]+)\] \}/g)].map(m => [...m[1].matchAll(/'([a-z]+)'/g)].map(x => x[1]));
  assert.equal(groups.length, 4); assert.deepEqual(groups.flat().sort(), WALLET_APPS.map(a => a.id).sort()); assert.ok(groups.every(g => g.length % 2 === 0));
});

test('Mọi bảng nhập của Ví dùng chung một khung: đầu bảng có hình, nút chính ở chân bảng, không còn ô ngày hay ô tiền kiểu cũ', () => {
  const files = ['wallet-line-panels', 'wallet-browse-panels', 'ledger-entry', 'commitments-workspace', 'cash-plan-panels', 'saving-wealth', 'wish-list', 'sidejob-event', 'split-groups', 'money-long', 'ledger-workspace', 'ledger-insights', 'wallet-fund-workspace', 'wallet-budget-extras', 'wallet-budget-workspace'];
  let panels = 0;
  for (const file of files) {
    const text = src(`components/${file}.tsx`); assert.doesNotMatch(text, /<LifeDialog/, file);
    for (const m of text.matchAll(/<WalletPanel [^]*?(?:picture|photo)=/g)) { panels++; assert.ok(!m[0].slice(13).includes('<WalletPanel'), `${file}: bảng thiếu hình`); }
    assert.equal((text.match(/<WalletPanel /g) ?? []).length, (text.match(/<WalletPanel [^]*?(?:picture|photo)=/g) ?? []).length, file);
  }
  assert.ok(panels >= 50, String(panels));
  // Kiểu dáng nạp ở cả app chính lẫn bản khách.
  assert.match(src('app/layout.tsx'), /wallet-panel\.css/); assert.match(src('web-pages/app-styles.ts'), /wallet-panel\.css/);
  // Nút Bộ sưu tập ở chân bảng không được đẩy nút chính ra ngoài mép.
  assert.match(src('app/wallet-panel.css'), /\.wp-actions > \.cs-save-button \{ flex: 1 1 0; width: auto;/);
  // iPhone tự phóng to màn hình khi chữ trong ô nhập nhỏ hơn 16px.
  assert.match(src('app/wallet-panel.css'), /:is\(input:not\(\[type="checkbox"\], \[type="radio"\], \[type="date"\]\), select, textarea\) \{[^}]*font-size: 1\.0625rem;/);
  assert.match(src('app/wallet-panel.css'), /\.iphone-shell \.wp\.wb-panel button \{ align-items: normal;/);
});
