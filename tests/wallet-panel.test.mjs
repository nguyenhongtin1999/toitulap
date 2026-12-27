import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { addAmount, dayCells, dayWords, editAmount, frequentExpenses, groupDigits, monthEnd, nextDueDay, savingSteps, settleAmount, typedAmount, weekEnd } from '../lib/wallet-panel.ts';
import { INCOME_IDEAS, RESERVE_IDEAS, dueMark } from '../lib/wallet-due.ts';
import { PICTURES, linePicture } from '../lib/wallet-picture.ts';
import { billViews, dueSoon, newBill } from '../lib/commitments.ts';
import { ledgerMatches, ledgerRecent } from '../lib/money-book.ts';
import { monthSummary } from '../lib/ledger.ts';
import { WALLET_APPS, WALLET_GUIDES } from '../content/wallet-guides.ts';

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
});

test('Ô tiền: sửa giữa số không làm con trỏ nhảy, xoá trúng dấu chấm thì xoá luôn chữ số trước nó', () => {
  // “12.500.000”: gõ thêm 9 vào sau “12” → 129.500.000, sau con trỏ còn sáu chữ số.
  assert.deepEqual(editAmount('12500000', '129.500.000', 3), { value: '129500000', after: 6 });
  // Bấm xoá ngay sau dấu chấm đầu: trình duyệt chỉ bỏ dấu chấm (“12500.000”), phải hiểu là xoá số 2.
  assert.deepEqual(editAmount('12500000', '12500.000', 2), { value: '1500000', after: 6 });
  assert.deepEqual(editAmount('5000', '.000', 0), { value: '0', after: 1 });
  assert.deepEqual(editAmount('35', '35k', 3), { value: '35k', after: 0 }, 'gõ từng phím thì giữ chữ đang gõ dở'); assert.deepEqual(editAmount('', '35k', 3), { value: '35000', after: 0 }, 'dán cả đoạn thì đọc ngay thành số');
  // Dán lại đúng số đang có, không kèm dấu chấm: giữ nguyên, không mất chữ số nào.
  assert.deepEqual(editAmount('12500000', '12500000', 8), { value: '12500000', after: 0 }); assert.deepEqual(editAmount('35000', '35000', 5), { value: '35000', after: 0 });
});

test('Nút cộng nhanh không vượt giới hạn của ô', () => {
  assert.equal(addAmount('', 50_000), '50000'); assert.equal(addAmount('35k', 10_000), '45000'); assert.equal(addAmount('199900000', 500_000, 200_000_000), '200000000');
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

test('Bậc thang để dành: bậc đầu là số đang có, bậc cuối đúng bằng mục tiêu, tháng cuối đúng tháng đã chọn', () => {
  assert.deepEqual(savingSteps(1_250_000, 5_000_000, 3, '2027-03'), [{ top: 'Đang có', sum: 1_250_000 }, { top: 'Tháng 1', sum: 2_500_000 }, { top: 'Tháng 2', sum: 3_750_000 }, { top: 'Tháng 3', sum: 5_000_000 }]);
  // Dài hơn bốn tháng thì vẫn chỉ bốn mốc, cách đều; dài hơn một năm thì ghi kèm năm.
  assert.deepEqual(savingSteps(0, 12_000_000, 12, '2027-12').map(s => `${s.top} ${s.sum}`), ['Đang có 0', 'Tháng 3 3000000', 'Tháng 6 6000000', 'Tháng 9 9000000', 'Tháng 12 12000000']);
  assert.deepEqual(savingSteps(0, 24_000_000, 24, '2028-12').map(s => s.top), ['Đang có', 'Tháng 6/27', 'Tháng 12/27', 'Tháng 6/28', 'Tháng 12/28']);
  // Chưa biết bao lâu thì chia đều bốn mốc; đã đủ hoặc quá mục tiêu thì không vẽ bậc cao hơn mục tiêu.
  assert.deepEqual(savingSteps(0, 1_000_000, null).map(s => `${s.top} ${s.sum}`), ['Đang có 0', 'Mốc 1 250000', 'Mốc 2 500000', 'Mốc 3 750000', 'Đủ 1000000']);
  for (const [saved, target, months] of [[9_000_000, 5_000_000, 3], [-1, 100, 0], [0, 0, null]]) { const steps = savingSteps(saved, target, months, '2027-03'); assert.equal(steps.at(-1).sum, target); assert.ok(steps.every((s, i) => s.sum >= 0 && s.sum <= target && (!i || s.sum >= steps[i - 1].sum)), JSON.stringify(steps)); }
});

test('Hạn trả mỗi tháng: chưa qua thì lấy tháng này, đã qua thì sang tháng sau, tháng ngắn thì lấy ngày cuối', () => {
  assert.equal(nextDueDay(28, TODAY), '2026-12-28'); assert.equal(nextDueDay(25, TODAY), TODAY, 'đúng hôm nay thì vẫn là hôm nay'); assert.equal(nextDueDay(5, TODAY), '2027-01-05');
  assert.equal(nextDueDay(31, '2027-02-10'), '2027-02-28'); assert.equal(nextDueDay(31, '2028-02-10'), '2028-02-29');
});

const PANELS = { 'wallet-line-panels': 2, 'wallet-browse-panels': 3, 'ledger-entry': 1, 'commitment-panels': 10, 'ledger-panels': 7, 'saving-panels': 8, 'work-event-panels': 10, 'share-panels': 7, 'budget-period-panels': 15, 'wallet-fund-workspace': 2, 'wallet-budget-extras': 3, 'wallet-budget-workspace': 1, 'wallet-shared-panels': 4 };
test('Mọi bảng của Ví đều là tấm vé: đủ nhãn, hình và màu theo loại việc; không trang nào còn hộp thoại kiểu cũ', () => {
  const places = ['commitments-workspace', 'cash-plan-panels', 'saving-wealth', 'wish-list', 'sidejob-event', 'split-groups', 'money-long', 'ledger-workspace', 'ledger-insights', 'bill-workspace', 'wallet-jars', 'wallet-page-kit', 'wallet-workspace', ...Object.keys(PANELS)];
  for (const file of places) assert.doesNotMatch(src(`components/${file}.tsx`), /<LifeDialog|<WalletPanel |<select\b|type="date"/, file);
  for (const [file, count] of Object.entries(PANELS)) {
    const text = src(`components/${file}.tsx`), opened = [...text.matchAll(/<(?:TicketForm|WalletTicket) /g)]; assert.equal(opened.length, count, file);
    // Hình lấy từ kho chung nên tên hình phải có thật.
    for (const [, id] of text.matchAll(/\bpicture[=:] ?\{?["']([a-z]+)["']/g)) assert.ok(id in PICTURES, `${file}: ${id}`);
    for (const [, tone] of text.matchAll(/<(?:TicketForm|WalletTicket) [^>]*?tone="([a-z]+)"/g)) assert.ok(['blue', 'yellow', 'green', 'lilac'].includes(tone), `${file}: ${tone}`);
  }
  for (const { src: file } of Object.values(PICTURES)) assert.ok(existsSync(new URL('../public' + file, import.meta.url)), file);
  // Khung cũ đã bỏ hẳn, không để lại tệp mồ côi.
  assert.ok(!existsSync(new URL('../components/wallet-panel.tsx', import.meta.url))); assert.ok(!existsSync(new URL('../app/wallet-panel.css', import.meta.url)));
});

test('Khung điền: xoá luôn hỏi lại, thiếu gì báo trước khi lưu, ô nhập đủ to để iPhone không phóng màn hình', () => {
  const form = src('components/wallet-ticket-form.tsx'), css = src('app/wallet-ticket-parts.css');
  // Chạm Xoá chỉ hiện câu hỏi; phải chạm thêm lần nữa vào câu hỏi thì mới xoá.
  assert.match(form, /remove \? \{ label: 'Xoá',[^\n]*onClick: \(\) => setSay\(\{ text: remove\.ask, fix: remove\.run \}\) \}/);
  for (const file of Object.keys(PANELS)) for (const [line] of src(`components/${file}.tsx`).matchAll(/remove=\{[^\n]*/g)) assert.match(line, /ask: [`'"]Chạm vào đây để |ask: \w/, `${file}: ${line.slice(0, 120)}`);
  // Ô nhập ghi cỡ chữ hai lần, vì trên máy chạm app-viewport.css đặt lại cỡ chữ của mọi ô nhập theo biến này.
  for (const [, rule] of css.matchAll(/(?:^|\})[^{}]*\binput(?:\[[^\]]*\])? \{([^}]*)\}/g)) for (const [, size] of rule.matchAll(/(?<!input-)font-size:([\d.]+)px/g)) { assert.ok(Number(size) >= 16, rule); assert.ok(rule.includes(`--app-input-font-size:${size}px`), rule); }
  assert.match(css, /@media \(prefers-reduced-motion:reduce\)/); assert.doesNotMatch(css, /@container|\dcq[wi]/);
});

test('Bảng dùng chung với trang khác: Ví mở bản tấm vé, trang khác giữ hộp thoại cũ', () => {
  const shared = src('components/wallet-shared-panels.tsx');
  for (const name of ['ArticleTicket', 'CollectionTicket', 'SyncTicket', 'TaskTicket']) assert.match(shared, new RegExp(`export function ${name}\\(`));
  const wallet = readdirSync(new URL('../components/', import.meta.url)).filter(name => name.endsWith('.tsx') && /<(?:ArticleLink|LifeSyncCard|CollectionSaveButton)\b/.test(src('components/' + name)) && /from '\.\/wallet-shared-panels'/.test(src('components/' + name)));
  assert.ok(wallet.length >= 3, wallet.join());
  for (const name of wallet) for (const [tag] of src('components/' + name).matchAll(/<(?:ArticleLink|LifeSyncCard|CollectionSaveButton)\b[^>]*/g)) assert.match(tag, /Panel=\{(?:ArticleTicket|SyncTicket|CollectionTicket)\}/, `${name}: ${tag}`);
  // Đề nghị thêm việc từ Ví dùng bản tấm vé, tải riêng theo gói của trang Ví; nơi khác vẫn dùng bảng chung.
  const page = src('app/page.tsx'); assert.match(page, /const TaskPanel = taskProposal\?\.wallet \? WalletTaskPanel : LifeTaskPreview;/); assert.match(page, /onTask=\{\(title,source\)=>proposeTasks\(\[title\],source,true\)\}/);
});

test('Sổ tay: bài nào cũng có bài tiếp theo, nhãn nút nhắc trong bài còn đúng', () => {
  const workspace = src('components/wallet-workspace.tsx'); assert.match(workspace, /\?\?WALLET_GUIDES\.find\(\(x,i\)=>i>here&&x\.app!==g\.app\)\?\?WALLET_GUIDES\[0\]!/);
  const ids = WALLET_GUIDES.map(g => g.id); assert.equal(new Set(ids).size, ids.length);
  const code = readdirSync(new URL('../components/', import.meta.url)).filter(name => name.endsWith('.tsx')).map(name => src('components/' + name)).join('\n');
  for (const label of ['Mẫu riêng', 'Theo món', 'Tỷ lệ', 'Ai trả phần nấy', 'Cất vào', 'Chép sổ', 'Nhắc tôi xem lại quỹ', 'Gắn khoản đã ghi', 'Đã trả được', 'Kỳ đầu, kỳ cuối', 'Gia hạn kỳ mới', 'Chốt, bán', 'Ghi phần mình vào sổ', 'Đã chi rồi']) if (WALLET_GUIDES.some(g => [...g.steps, ...g.check].some(text => text.includes(`“${label}”`)))) assert.ok(code.includes(label), label);
});
