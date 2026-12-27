// Ví · Sửa lại, đổi lại, hoàn tác và nhập số (soát ngày 27/12/2026): những điều người dùng đã lưu phải sửa được ngay tại chỗ, và sửa ở trang này thì trang kia không nói số cũ.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { checkLifeChange } from '../lib/life-spaces.ts';
import { emptyFinance } from '../lib/everyday.ts';
import { validEverydayRecord } from '../lib/everyday-records.mjs';
import { guessExpenseCategory, parseMoneyToken, parseQuickLog } from '../lib/ledger.ts';
import { editAmount, groupDigits } from '../lib/wallet-panel.ts';
import { revertFinance, whyNotSaved } from '../lib/money-undo.ts';
import { activeBudget, applyBudgetCommand, fundBalance, newBudgetDraft } from '../lib/wallet-budget.mjs';
import { billChange, billViews, debtChange, editBillPayment, followExpense, jarChange, payBill } from '../lib/commitments.ts';
import { c52Change, followIncome, markWeek, newC52, placeChange, settleMonth, shiftChange, shiftMonth } from '../lib/money-more.ts';
import { applyBonusPart, bonusView, receiveBonus, unapplyBonusPart, unreceiveBonus } from '../lib/money-long.ts';
import { isStrayTap } from '../components/use-steady-taps.ts';
import { inSight } from '../lib/in-sight.ts';
import { addGroupExpense, canSaveMembers, editGroupExpense, groupChange, groupViews, saveGroup, settleChange } from '../lib/split-groups.ts';

const TODAY = '2026-12-25', src = path => readFileSync(new URL('../' + path, import.meta.url), 'utf8');
/** Ghi như app ghi: thay đổi nào cũng phải qua được bước kiểm trước khi lưu. */
const store = (items, changes) => {
  const map = new Map(items.map(i => [i.id, i]));
  for (const c of changes) { const r = checkLifeChange('money', c); assert.equal(r.ok, true, `${JSON.stringify(c).slice(0, 200)} ${r.reason ?? ''}`); if (r.change.deleted) map.delete(c.id); else map.set(c.id, r.change); }
  return [...map.values()];
};
const find = (items, id) => items.find(i => i.id === id);

test('Số tiền viết kiểu nào cũng đọc đúng: tỷ, rưỡi, củ, số viết cách, số có phần xu của app ngân hàng', () => {
  const read = text => parseMoneyToken(text)?.amount ?? null;
  for (const [text, amount] of [['1,5 tỷ', 1_500_000_000], ['1 tỷ 2', 1_200_000_000], ['2 triệu rưỡi', 2_500_000], ['35 nghìn rưỡi', 35_500], ['2 trăm nghìn', 200_000], ['5 chục nghìn', 50_000], ['2 củ', 2_000_000], ['1 250 000', 1_250_000], ['1.250.000,00', 1_250_000], ['1,250,000.00 VND', 1_250_000], ['1250000.00', 1_250_000], ['2tr5', 2_500_000], ['12,5k', 12_500]]) assert.equal(read(text), amount, text);
  assert.equal(read('mua 2 củ khoai 15k'), 15_000, 'củ khoai không phải tiền'); assert.equal(read('2 ly trà sữa 50000'), 50_000, 'số ly không phải số tiền'); assert.equal(read('3 tỷ'), null, 'quá 2 tỷ thì không nhận');
});

test('Ghi nhanh: không cần gõ chữ “chi”, “chi 35 cơm trưa” là 35 nghìn, số quá lớn thì nói đúng lý do', () => {
  const lunch = parseQuickLog('cơm trưa 35k'); assert.deepEqual([lunch.kind, lunch.expense.amount, lunch.expense.category, lunch.expense.note], ['expense', 35_000, 'Ăn uống', 'cơm trưa']);
  assert.equal(parseQuickLog('chi 35 cơm trưa').expense.amount, 35_000); assert.equal(parseQuickLog('thu 500 làm thêm').income.amount, 500_000);
  assert.match(parseQuickLog('chi 5 tỷ mua nhà').summary, /tới 2 tỷ/); for (const text of ['đi bộ 20 phút', 'mai 20/12 gặp bạn', 'chạy 5km']) assert.equal(parseQuickLog(text).kind, 'unknown', text);
  // Danh mục đoán theo cả từ: “vé xem phim” không thành “vé xe”, “phòng” không thành “phở”.
  assert.deepEqual(['mua 2 vé xem phim', 'vé xe về quê', 'phòng khách sạn', 'phở, trà đá', 'đổ xăng, gửi xe', 'grabbike đi làm'].map(guessExpenseCategory), ['Giải trí', 'Đi lại', 'Khác', 'Ăn uống', 'Đi lại', 'Đi lại']);
});

test('Dán số vào ô tiền: đọc ngay thành số, phần xu bỏ đi; gõ từng phím thì vẫn như thường', () => {
  const paste = (text, before = '') => editAmount(before, text, text.length).value;
  for (const [text, value] of [['1,250,000.00 VND', '1250000'], ['1250000.00', '1250000'], ['Số dư: 12,500,000 VND', '12500000'], ['1.250.000 ₫', '1250000'], ['1 250 000', '1250000'], ['2 triệu rưỡi', '2500000'], ['35k', '35000'], ['-5000', '5000']]) assert.equal(paste(text), value, text);
  assert.equal(paste('1250000.00', '1250000'), '1250000', 'dán đè lên số đang có cũng không thành số gấp trăm lần');
  // Gõ từng phím “12,5tr”: chữ đang gõ dở được giữ nguyên tới khi rời ô.
  let shown = ''; for (const key of '12,5tr') { const now = /^\d*$/.test(shown) ? groupDigits(shown) : shown; shown = editAmount(shown, now + key, now.length + 1).value; } assert.equal(shown, '12,5tr');
  let typed = ''; for (const key of '12500000') { const now = groupDigits(typed); typed = editAmount(typed, now + key, now.length + 1).value; } assert.equal(typed, '12500000');
});

test('Hoàn tác bảng tiền: chỉ trả lại phần vừa đổi, việc làm sau đó ở phần khác vẫn còn', () => {
  const line = (id, amount, more = {}) => ({ id, title: id, amount: String(amount), day: '2026-12-28', kind: 'expense', paid: false, ...more });
  const before = { ...emptyFinance(), balance: '5000000', lines: [line('nha', 3_200_000), line('mang', 220_000), line('dien', 480_000)] };
  // Xoá một khoản, rồi thêm khoản khác và đổi số dư: hoàn tác việc xoá đưa khoản về đúng chỗ cũ, hai việc sau còn nguyên.
  const cut = { ...before, lines: before.lines.filter(l => l.id !== 'mang') }, later = { ...cut, balance: '4500000', lines: [...cut.lines, line('nuoc', 90_000)] };
  const back = revertFinance(later, before, cut); assert.deepEqual(back.lines.map(l => l.id), ['nha', 'mang', 'dien', 'nuoc']); assert.equal(back.balance, '4500000');
  // Sửa một khoản, sau đó sửa khoản khác: chỉ khoản đầu về số cũ.
  const edit = { ...before, lines: before.lines.map(l => l.id === 'dien' ? { ...l, amount: '520000' } : l) }, more = { ...edit, lines: edit.lines.map(l => l.id === 'nha' ? { ...l, amount: '3300000' } : l) };
  assert.deepEqual(revertFinance(more, before, edit).lines.map(l => l.amount), ['3300000', '220000', '480000']);
  const added = { ...before, lines: [...before.lines, line('moi', 10_000)] }; assert.deepEqual(revertFinance(added, before, added).lines, before.lines);
  assert.equal(revertFinance({ ...before, balance: '9' }, before, { ...before, balance: '9' }).balance, '5000000'); assert.ok(validEverydayRecord('ttl-life-finance-v1', back));
});

let turn = 0;
const run = (f, type, patch = {}) => applyBudgetCommand(f, { id: `op-${++turn}`, at: 1_793_091_600_000 + turn, expectedRevision: f.budget?.revision ?? 0, type, ...patch });
const planned = () => { const old = emptyFinance(), draft = newBudgetDraft(old, '2026-12-15', null, 'ky-1'); draft.endDate = '2027-01-14'; draft.sourceVnd = 6_000_000; draft.envelopes.forEach((e, i) => { e.plannedVnd = [600_000, 2_000_000, 850_000, 850_000, 850_000, 850_000][i]; }); return run(old, 'apply', { draft, excludesFund: true }); };
test('Hoàn tác kế hoạch của kỳ: trả lại được khi chưa có thay đổi nào sau đó, có rồi thì nói là không được chứ không đè lên', () => {
  const before = planned(), hu = activeBudget(before).envelopes, after = run(before, 'transfer', { destinationId: hu[2].id, sources: [{ id: hu[1].id, amountVnd: 100_000 }] });
  const back = revertFinance(after, before, after); assert.deepEqual(activeBudget(back).envelopes.map(e => e.plannedVnd), hu.map(e => e.plannedVnd)); assert.ok(back.budget.revision > after.budget.revision, 'số thứ tự vẫn đi tới'); assert.equal(run(back, 'reconcile', { amountVnd: 5_000_000, excludesFund: true }).budget.cycles.length, 1, 'làm tiếp được');
  assert.equal(revertFinance(run(after, 'reconcile', { amountVnd: 5_000_000, excludesFund: true }), before, after), null);
});
test('Quỹ: sửa được từng lần ghi, quỹ không bao giờ âm; dùng lâu cũng không bị “đầy lịch sử”', () => {
  let f = planned(); f = run(f, 'fund', { kind: 'contribution', amountVnd: 600_000, day: TODAY, note: 'lương' }); f = run(f, 'fund', { kind: 'use', amountVnd: 200_000, day: TODAY, note: 'sửa xe' });
  const [use, put] = f.fund.entries; assert.equal(fundBalance(f), 400_000);
  f = run(f, 'edit-fund', { entryId: use.id, kind: 'use', amountVnd: 250_000, day: '2026-12-24', note: 'sửa xe máy' }); assert.equal(fundBalance(f), 350_000); assert.deepEqual([f.fund.entries[0].id, f.fund.entries[0].day, f.fund.entries[0].note], [use.id, '2026-12-24', 'sửa xe máy']);
  assert.throws(() => run(f, 'edit-fund', { entryId: put.id, kind: 'contribution', amountVnd: 100_000, day: TODAY, note: '' }), /Sửa lần lấy ra trước/); assert.throws(() => run(f, 'edit-fund', { entryId: use.id, kind: 'use', amountVnd: 700_000, day: TODAY, note: '' }), /vượt số quỹ/); assert.throws(() => run(f, 'edit-fund', { entryId: 'khong-co', kind: 'use', amountVnd: 1, day: TODAY, note: '' }), /không còn/);
  const hu = activeBudget(f).envelopes[0].id; f = run(f, 'edit-fund', { entryId: put.id, kind: 'contribution', amountVnd: 600_000, day: TODAY, note: '', envelopeId: hu }); assert.equal(f.fund.entries.find(e => e.id === put.id).budget.envelopeId, hu); f = run(f, 'edit-fund', { entryId: put.id, kind: 'contribution', amountVnd: 600_000, day: TODAY, note: '', envelopeId: null }); assert.equal(f.fund.entries.find(e => e.id === put.id).budget, undefined);
  for (let i = 0; i < 700; i++) f = run(f, 'reconcile', { amountVnd: 5_000_000 + i, excludesFund: true }); assert.equal(f.budget.commands.length, 300); assert.equal(activeBudget(f).balanceSnapshotVnd, 5_000_699); const last = f.budget.commands.at(-1);
  assert.equal(applyBudgetCommand(f, { id: last, at: 1, expectedRevision: 0, type: 'reconcile', amountVnd: 1, excludesFund: true }), f, 'lệnh vừa chạy gửi lại thì không chạy lần hai');
});
test('Không lưu được thì nói đúng lý do: đủ số khoản khác với hết bộ nhớ', () => {
  const f = emptyFinance(), many = n => Array.from({ length: n }, (_, i) => ({ id: `l${i}` }));
  assert.match(whyNotSaved({ ...f, lines: many(201) }), /200 khoản/); assert.match(whyNotSaved({ ...f, outing: { ...f.outing, lines: many(81) } }), /80 khoản/); assert.match(whyNotSaved({ ...f, bill: { ...f.bill, lines: many(101) } }), /100 món/); assert.match(whyNotSaved(f), /bộ nhớ của trình duyệt/);
});

const BILL = { name: 'Tiền điện', amount: 480_000, dueDay: 28, category: 'Hóa đơn', note: '', payeeName: '', payeeBank: '', payeeAccount: '', payeeContent: '' };
test('Hóa đơn: chọn được ngày đã trả, sửa lần trả thì khoản chi đổi theo, sửa hay xoá khoản chi thì hóa đơn đổi theo', () => {
  let items = store([], [billChange('btiendien00001', BILL)]), view = () => billViews(items, TODAY)[0];
  items = store(items, payBill(view(), '2026-12-23', 512_000)); const id = view().payment.expenseId; assert.deepEqual([view().paidDay, view().payment.amount, find(items, id).day, find(items, id).data.amount], ['2026-12-23', 512_000, '2026-12-23', 512_000]);
  // Người dùng đã ghi thêm cách trả ở Thu chi: sửa lần trả không làm mất.
  items = store(items, [{ ...find(items, id), data: { ...find(items, id).data, method: 'transfer', note: 'điện tháng 12' } }]);
  items = store(items, editBillPayment(items, view(), '2026-12-24', 498_000, 'Nhà ở')); assert.deepEqual([view().paidDay, view().payment.amount], ['2026-12-24', 498_000]); assert.deepEqual([find(items, id).day, find(items, id).data.amount, find(items, id).data.category, find(items, id).data.method, find(items, id).data.note], ['2026-12-24', 498_000, 'Nhà ở', 'transfer', 'điện tháng 12']); assert.equal(items.filter(i => i.kind === 'expense').length, 1);
  items = store(items, followExpense(items, id, { amount: 500_000, day: '2026-12-22' })); assert.deepEqual([view().paidDay, view().payment.amount], ['2026-12-22', 500_000]);
  items = store(items, [{ id, deleted: true }, ...followExpense(items, id, null)]); assert.equal(view().payment.expenseId, null, 'khoản chi đã xoá thì hóa đơn vẫn là đã trả, chỉ không còn trỏ tới khoản không có'); assert.deepEqual(editBillPayment(items, view(), TODAY, 1000, 'Hóa đơn').map(c => c.kind), ['billpay']);
  assert.deepEqual(followExpense(items, 'xkhongcodau01', null), []);
});

test('Làm thêm: nơi làm đổi tên thì ca cũ hiện tên mới; sửa hay xoá khoản lương ở Thu chi thì phần đã chốt đổi theo', () => {
  const place = { name: 'Quán Mộc', hourlyRate: 25_000, sideId: null, note: '' }, shift = { placeId: 'pquanmoc00001', placeName: 'Quán Mộc', start: '18:00', end: '22:00', rate: 25_000, bonus: 0, note: '' };
  let items = store([], [placeChange('pquanmoc00001', place)]); items = store(items, [shiftChange('fca00000000001', '2026-12-20', shift)]);
  items = store(items, [placeChange('pquanmoc00001', { ...place, name: 'Quán Mộc cơ sở 2' })]); assert.equal(shiftMonth(items, '2026-12').rows[0].shift.placeName, 'Quán Mộc cơ sở 2'); assert.equal(shiftMonth(items.filter(i => i.kind !== 'place'), '2026-12').rows[0].shift.placeName, 'Quán Mộc', 'nơi làm đã xoá thì giữ tên lúc ghi ca');
  items = store(items, settleMonth('pquanmoc00001', place, 'Quán Mộc', '2026-12', 100_000, TODAY)); const income = items.find(i => i.kind === 'income').id, settled = () => shiftMonth(items, '2026-12').places[0].settled;
  items = store(items, followIncome(items, income, 120_000)); assert.equal(settled().amount, 120_000); items = store(items, [{ id: income, deleted: true }, ...followIncome(items, income, null)]); assert.equal(settled(), null, 'xoá khoản lương thì tháng ấy chốt lại được'); assert.deepEqual(followIncome(items, 'ikhongcodau01', 1), []);
});

test('Nhóm chia tiền: đổi tên thì các khoản cũ mang tên mới, vẫn chưa cho bớt người còn trong khoản chi; sửa khoản chung và lần trả giữ đúng chỗ', () => {
  const group = { name: 'Phòng 302', kind: 'house', members: ['Mình', 'Lan', 'Huy'], me: 'Mình', note: '' }; let items = store([], [groupChange('kgphong302abc', group)]); const view = () => groupViews(items)[0];
  items = store(items, addGroupExpense(view(), '2026-12-20', { title: 'Tiền mạng', amount: 300_000, payer: 'Lan', participants: ['Mình', 'Lan', 'Huy'], logMine: true, category: 'Hóa đơn' })); items = store(items, [settleChange('kgphong302abc', '2026-12-21', 'Huy', 'Lan', 100_000)]);
  const mine = () => items.find(i => i.kind === 'expense'); assert.equal(mine().data.amount, 100_000);
  assert.equal(canSaveMembers(view(), ['Mình', 'Lan Anh', 'Huy']), null); assert.match(canSaveMembers(view(), ['Mình', 'Huy']), /Không bớt được Lan/);
  items = store(items, saveGroup(view(), { ...group, members: ['Mình', 'Lan Anh', 'Huy', 'Tú'] })); assert.equal(view().expenses[0].data.payer, 'Lan Anh'); assert.deepEqual(view().expenses[0].data.participants, ['Mình', 'Lan Anh', 'Huy']); assert.equal(view().settles[0].data.to, 'Lan Anh'); assert.deepEqual(view().balances.map(b => [b.name, Math.round(b.balance)]), [['Mình', -100_000], ['Lan Anh', 100_000], ['Huy', 0], ['Tú', 0]]);
  // Sửa khoản chung: phần mình trong Thu chi đổi theo, giữ ghi chú người dùng đã tự sửa; tắt “Ghi phần mình” thì khoản ấy được bỏ.
  items = store(items, [{ ...mine(), data: { ...mine().data, note: 'mạng quý 4', method: 'cash' } }]); items = store(items, editGroupExpense(items, view(), view().expenses[0], '2026-12-22', { title: 'Tiền mạng', amount: 360_000, payer: 'Mình', participants: ['Mình', 'Lan Anh', 'Huy'], logMine: true })); assert.deepEqual([mine().data.amount, mine().data.note, mine().data.method, mine().data.category, mine().day], [120_000, 'mạng quý 4', 'cash', 'Hóa đơn', '2026-12-22']); assert.equal(view().expenses.length, 1);
  items = store(items, editGroupExpense(items, view(), view().expenses[0], '2026-12-22', { title: 'Tiền mạng', amount: 360_000, payer: 'Mình', participants: ['Mình', 'Lan Anh', 'Huy'], logMine: false })); assert.equal(mine(), undefined); assert.equal(view().expenses[0].data.expenseId, null);
  items = store(items, [settleChange('kgphong302abc', '2026-12-23', 'Huy', 'Lan Anh', 80_000, view().settles[0].id)]); assert.deepEqual([view().settles.length, view().settles[0].data.amount, view().settles[0].day], [1, 80_000, '2026-12-23']);
});

test('Thưởng Tết: bỏ dấu một phần đã làm thì số trong hũ và khoản nợ về như trước; bỏ hết mới bỏ chốt được', () => {
  let items = store([], [jarChange('jquytet000001', { name: 'Quỹ Tết', target: 10_000_000, saved: 1_000_000, deadline: null, note: '' }), debtChange('dvayanhnam001', { title: 'Vay anh Nam', kind: 'owe', counterparty: 'Anh Nam', total: 5_000_000, dueDate: null, rate: null, note: '', payments: [] })]);
  items = store(items, [receiveBonus(2027, bonusView(items, TODAY, 2027).plan, 10_000_000, TODAY)]); const plan = () => bonusView(items, TODAY, 2027).plan;
  const save = applyBonusPart(items, TODAY, 2027, 'savings', 'jquytet000001'); items = store(items, save.changes); assert.equal(find(items, 'jquytet000001').data.saved, 1_000_000 + save.amount); const debt = applyBonusPart(items, TODAY, 2027, 'debt', 'dvayanhnam001'); items = store(items, debt.changes); assert.equal(find(items, 'dvayanhnam001').data.payments.length, 1);
  assert.match(unreceiveBonus(2027, plan()), /Chạm dấu tích để bỏ từng phần trước/);
  const undo = unapplyBonusPart(items, TODAY, 2027, 'savings'); items = store(items, undo.changes); assert.equal(undo.from, 'hũ Quỹ Tết'); assert.equal(find(items, 'jquytet000001').data.saved, 1_000_000); assert.equal(plan().applied.savings, undefined); assert.ok(plan().applied.debt);
  items = store(items, unapplyBonusPart(items, TODAY, 2027, 'debt').changes); assert.equal(find(items, 'dvayanhnam001').data.payments.length, 0); assert.equal(typeof unreceiveBonus(2027, plan()), 'object');
  // Hũ đã xoá trước đó: chỉ bỏ dấu, không báo lỗi.
  items = store(items, applyBonusPart(items, TODAY, 2027, 'savings', 'jquytet000001').changes); items = store(items, [{ id: 'jquytet000001', deleted: true }]); const lone = unapplyBonusPart(items, TODAY, 2027, 'savings'); assert.equal(lone.from, null); assert.equal(lone.changes.length, 1);
});

test('Thử thách 52 tuần: đổi hũ mà không mất các tuần đã đánh dấu', () => {
  let items = store([], [jarChange('jhucu0000001', { name: 'Hũ cũ', target: 13_780_000, saved: 0, deadline: null, note: '' }), newC52({ mode: 'asc', base: 10_000, jarId: 'jhucu0000001', autoRecord: true, startDate: '2026-11-02', marked: [] })]); const id = items.find(i => i.kind === 'c52').id, c = () => find(items, id).data;
  items = store(items, markWeek(items, id, c(), 1)); items = store(items, [c52Change(id, { ...c(), jarId: null })]); assert.deepEqual([c().marked, c().jarId, items.filter(i => i.kind === 'c52').length], [[1], null, 1]);
});

test('Mọi nơi đã lưu đều có lối sửa và nút Hoàn tác; sửa khoản chi giữ nguyên chỗ nó đang gắn', () => {
  const entry = src('components/ledger-entry.tsx'); assert.match(entry, /e\.eventId \? \{ link: \{ eventId: e\.eventId/); assert.match(entry, /i\.sideId \? \{ link: \{ sideId: i\.sideId \} \}/); assert.match(entry, /followExpense\(money\.own, entry\.id!, now\) : followIncome\(money\.own, entry\.id!/);
  // Lời báo của Ví: có nút Hoàn tác, chữ bằng chữ trong trang, cất đi khi mở bảng khác.
  const page = src('app/page.tsx'), css = src('app/wallet-pages.css'); assert.match(page, /<WalletWorkspace [^\n]*notify=\{notifyMoney\}/); assert.match(page, /className="ios-toast" role="status" data-wallet=/); assert.match(css, /\.ios-toast\[data-wallet\] \{[^}]*font-size: 15px;/); assert.match(page, /addEventListener\("ttl-ticket-open", clear\)/); assert.match(src('components/wallet-ticket.tsx'), /dispatchEvent\(new window\.Event\('ttl-ticket-open'\)\)/);
  // Trang nào ghi vào sổ cũng đưa cách hoàn tác cho lời báo, không báo suông.
  for (const file of ['finance-workspace', 'use-money-changes', 'use-wallet-budget', 'ledger-entry']) assert.match(src(`components/${file}.tsx`.replace('use-wallet-budget.tsx', 'use-wallet-budget.ts')), /useFinanceBack|inverseOf/, file);
  // Bảng để nhập thì lỡ chạm ra ngoài phải hỏi trước khi bỏ phần đang gõ.
  assert.match(src('components/wallet-ticket-form.tsx'), /<WalletTicket asks=\{!!onSave\}/); for (const file of ['ledger-entry', 'wallet-line-panels']) assert.match(src(`components/${file}.tsx`), /<WalletTicket asks /, file);
});

test('Chạm đúp: vé vừa đóng hay vừa mở mà lần chạm thứ hai rơi vào thứ khác thì bỏ qua; bấm liên tiếp cùng một nút vẫn tính đủ', () => {
  const save = {}, dock = {}, at = (on, time, x = 200, y = 640) => ({ on, at: time, x, y }), first = at(save, 1000);
  assert.equal(isStrayTap(first, at(dock, 1180)), true, 'chạm Lưu hai lần: lần sau rơi vào thanh dưới cùng'); assert.equal(isStrayTap(first, at(save, 1120)), false, 'nút cộng, trừ bấm nhanh vẫn tính');
  assert.equal(isStrayTap(first, at(dock, 1500)), false, 'nửa giây sau là một lần chạm mới'); assert.equal(isStrayTap(first, at(dock, 1180, 260)), false, 'chạm chỗ khác là chủ ý'); assert.equal(isStrayTap(null, first), false);
  // Cùng một nút mà chữ đã đổi (Đóng kỳ 2 thành Đóng kỳ 3) hoặc là nút ghi tiền bằng một chạm thì chỉ tính một lần, dù ngón tay lệch trong ô.
  assert.equal(isStrayTap({ ...first, sign: 'Đóng kỳ 2' }, { ...at(save, 1200), sign: 'Đóng kỳ 3' }), true); assert.equal(isStrayTap(first, { ...at(save, 1200, 260), once: true }), true); assert.equal(isStrayTap(first, { ...at(save, 1600), once: true }), false, 'nửa giây sau ghi thêm lần nữa được');
  for (const [file, mark] of [['wallet-page-kit', /className="wq-now"[^>]*data-once=""/], ['ledger-workspace', /data-once="" aria-label=\{`Ghi ngay /], ['cash-plan-panels', /data-once="" onClick=\{\(\) => apply\(settleOccurrence\(p\.row, true\)/]]) assert.match(src(`components/${file}.tsx`), mark, file);
  assert.match(src('components/wallet-workspace.tsx'), /useSteadyTaps\(\);/);
});

test('Lời báo trong trang khuất dưới thanh tiêu đề hay thanh trang thì báo bằng thông báo nổi, để nút Hoàn tác lúc nào cũng thấy được', () => {
  // Khung cuộn cao 714, thanh tiêu đề tới 110, thanh trang của Ví từ 636 trên iPhone khung 414.
  const box = (top, bottom, width = 414) => ({ top, bottom, width, height: bottom - top }), node = rect => ({ getBoundingClientRect: () => rect });
  const line = (top, { zoom = 1, old = false, bars = true } = {}) => {
    const k = old ? zoom : 1, page = node(box(-200, 1500, 414 / k)), scroll = { ...node(box(0, 714)), clientWidth: 414, parentElement: { querySelector: () => bars ? node(box(44, 110)) : null }, querySelector: () => bars ? node(box(636, 698)) : null };
    return { ...node(box(top / k, (top + 48) / k)), closest: q => q === '.mini-app-scroll' ? scroll : page };
  };
  assert.deepEqual([-31, 29, 89, 107, 149, 569, 588, 600, 700].map(top => inSight(line(top))), [false, false, false, true, true, true, true, false, false]);
  // Chữ phóng to: Safari bản cũ trả toạ độ chia cho độ phóng, kết quả vẫn phải như nhau.
  for (const zoom of [1.12, 1.25]) for (const top of [29, 89, 149, 569, 600]) assert.equal(inSight(line(top, { zoom, old: true })), inSight(line(top, { zoom })), `${zoom} ${top}`);
  assert.equal(inSight(line(20, { bars: false })), true, 'không có thanh nào đè lên thì tính theo mép khung'); assert.equal(inSight(null), true); assert.equal(inSight({ closest: () => null }), true);
  assert.match(src('components/wallet-page-kit.tsx'), /if \(inSight\(line\.current\)\) notify\?\.\(''\); else notify\?\.\(text, onUndo\);/);
});
