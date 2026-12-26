import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { emptyFinance } from '../lib/everyday.ts';
import { validEverydayRecord } from '../lib/everyday-records.mjs';
import { checkLifeChange } from '../lib/life-spaces.ts';
import { expenseChange, incomeChange, monthRows, monthSummary } from '../lib/ledger.ts';
import { addEnvelopeExpense, isWalletRecord, ledgerMatches, moneyBook, spendingBetween, spendingBook, walletRecordLine, walletRecords } from '../lib/money-book.ts';
import { quickSummary } from '../lib/quick-summary.ts';
import { buildAssistantContext } from '../lib/assistant-context.mjs';
import { activeBudget, applyBudgetCommand, budgetCycleSummary, newBudgetDraft } from '../lib/wallet-budget.mjs';

// Ví có hai nơi lưu khoản đã chi: Sổ chi tiêu và bảng tiền (Kỳ này, Dòng tiền, Đi chợ, Cò Vàng). Người dùng chỉ thấy một sổ.
const T = '2026-12-23', src = path => readFileSync(new URL('../' + path, import.meta.url), 'utf8');
const line = (id, patch = {}) => ({ id, title: 'Khoản ' + id, amount: '100000', day: '2026-12-20', kind: 'expense', paid: true, ...patch });
const finance = (lines, extra = {}) => ({ ...emptyFinance(), lines, ...extra });
const spend = (day, amount, category = 'Ăn uống', note = '') => { const c = expenseChange(null, day, { amount, category, note, method: null, emotion: null }); return { id: c.id, kind: c.kind, day: c.day, data: c.data }; };
const earn = (day, amount, source = 'Lương', note = '') => { const c = incomeChange(null, day, { amount, source, note }); return { id: c.id, kind: c.kind, day: c.day, data: c.data }; };

test('ghi ở đâu thì “Đã chi”, thẻ Chi tháng, trang Chi đã ghi, Xem nhanh và Cò Vàng cũng ra một con số', () => {
  const f = finance([line('a', { title: 'Tiền điện' }), line('plan', { paid: false }), line('old', { day: '2026-11-30' })]);
  const own = [spend(T, 35_000, 'Ăn uống', 'cơm trưa')];
  const all = moneyBook(own, f), book = spendingBook(f, own, T);
  assert.equal(monthSummary(all, '2026-12', T).spent, 135_000);
  assert.equal(book.total, 135_000); assert.equal(book.count, 2);
  assert.equal(spendingBook(f, all, T).total, 135_000, 'đưa danh sách đã gộp vào cũng không cộng hai lần');
  assert.equal(spendingBook(f, own, T, 'all').total, 235_000);
  assert.deepEqual(spendingBetween(f, own, '2026-12-21', '2026-12-27'), { total: 35_000, count: 1, unknown: 0 });
  const values = { finance: f, shopping: { items: [] }, pantry: { items: [], meals: [] }, papers: { items: [], dossiers: {} }, packing: { items: [] }, home: { sessions: {} }, diary: { entries: [], reminders: [] }, moving: { rooms: [], costs: [], handover: [], updatedAt: 0 }, writing: { draft: '' }, clothing: null };
  const none = { garage: [], home: [], papers: [], health: [], people: [], petcare: [], learning: [], goals: [], reflect: [], habits: [], chores: [], mood: [] };
  assert.match(quickSummary(values, [], Date.parse(T + 'T09:00:00+07:00'), { books: { ...none, money: all } }).stats.money.detail, /Chi tháng này: 135\.000/);
  const week = buildAssistantContext({ at: Date.parse(T + 'T09:00:00+07:00'), ready: true, values: { finance: f }, ledger: own, tasks: [] }).week;
  assert.deepEqual([week.spentCount, week.spentVnd], [1, 35_000]);
});

test('khoản ở bảng tiền vào sổ một lần, trừ phần hoàn, đúng danh mục, và chỉ để đọc', () => {
  const f = finance([
    line('dien', { title: 'Tiền điện', amount: '420000' }),
    line('cho', { title: 'Đi chợ 20/12', kitchenItems: ['k1'] }),
    line('chon', { title: 'Khoản chung', note: 'Học tập' }),
    line('hoan', { title: 'Áo khoác', amount: '500000' }),
    line('r', { kind: 'refund', title: 'Hoàn · Áo khoác', amount: '200000', refundFor: 'hoan', day: T }),
    line('hoanhet', { title: 'Giày', amount: '300000' }),
    line('r2', { kind: 'refund', title: 'Hoàn · Giày', amount: '300000', refundFor: 'hoanhet' }),
    line('thieu', { amount: '' }), line('khongngay', { day: '' }),
    line('luong', { kind: 'income', title: 'Lương tháng 12', amount: '9000000' }),
    line('danh', { kind: 'reserve' }),
  ]);
  const before = JSON.stringify(f), rows = walletRecords(f), of = id => rows.find(r => r.id === 'vi:' + id)?.data;
  assert.deepEqual(rows.map(r => walletRecordLine(r.id)), ['dien', 'cho', 'chon', 'hoan', 'luong']);
  assert.ok(rows.every(r => isWalletRecord(r.id)));
  assert.deepEqual([of('dien').category, of('cho').category, of('chon').category, of('hoan').amount], ['Hóa đơn', 'Ăn uống', 'Học tập', 300_000]);
  assert.deepEqual([of('dien').place, of('cho').place, of('luong').source], ['Dòng tiền', 'Đi chợ', 'Lương']);
  assert.ok(rows.every(r => !checkLifeChange('money', r).ok), 'kho Sổ chi tiêu không nhận mã của dòng chỉ đọc, nên không thể nhân đôi');
  assert.equal(JSON.stringify(f), before);
  const book = spendingBook(f, [], T);
  assert.equal(book.total, monthSummary(moneyBook([], f), '2026-12', T).spent);
  assert.deepEqual([book.unknown, book.undated, book.refunded], [1, 1, 500_000]);
  assert.equal(monthRows(moneyBook([], f), '2026-12').flatMap(d => d.rows).length, 5);
});

test('bảng tiền trống thì giữ nguyên danh sách cũ; chưa mở xong dữ liệu cũng không lỗi', () => {
  const own = [spend(T, 1000)];
  assert.equal(moneyBook(own, emptyFinance()), own); assert.equal(moneyBook(own, null), own);
  assert.deepEqual(spendingBook(emptyFinance(), [], T), { rows: [], groups: [], total: 0, count: 0, unknown: 0, undated: 0, refunded: 0 });
});

test('Ghi chi chọn một phần của kỳ: khoản đã chi vào đúng hũ, giữ danh mục, dữ liệu vẫn hợp lệ', () => {
  const draft = newBudgetDraft(emptyFinance(), '2026-12-01', null, 'cycle-one');
  draft.endDate = '2026-12-31'; draft.sourceVnd = 6_000_000; draft.envelopes.forEach(e => { e.plannedVnd = 1_000_000; });
  const f = applyBudgetCommand(emptyFinance(), { id: 'op-1', at: 1, expectedRevision: 0, type: 'apply', draft, excludesFund: true, acceptShortfall: true });
  const cycle = activeBudget(f), food = cycle.envelopes.find(e => e.key === 'groceries');
  const next = addEnvelopeExpense(f, { title: ' cơm trưa ', amount: 35_000, day: T, envelopeId: food.id, category: 'Ăn uống' }, 'x1', 7);
  assert.deepEqual(next.lines.at(-1), { id: 'x1', title: 'cơm trưa', amount: '35000', day: T, kind: 'expense', paid: true, note: 'Ăn uống', budget: { cycleId: cycle.id, envelopeId: food.id } });
  assert.ok(validEverydayRecord('ttl-life-finance-v1', next));
  assert.equal(next.updatedAt, 7); assert.equal(next.balance, f.balance, 'số dư không tự trừ');
  assert.equal(budgetCycleSummary(next).envelopes.find(e => e.key === 'groceries').used, 35_000, 'hũ thấy khoản vừa chi');
  assert.equal(addEnvelopeExpense(f, { title: '', amount: 1, day: T, envelopeId: food.id, category: 'Đi lại' }, 'x2', 7).lines.at(-1).title, 'Đi lại');
  assert.throws(() => addEnvelopeExpense(f, { title: '', amount: 1, day: T, envelopeId: 'gone', category: 'Khác' }, 'x3', 7), /không còn trong kỳ này/);
  assert.throws(() => addEnvelopeExpense({ ...f, lines: Array.from({ length: 200 }, (_, i) => line('l' + i)) }, { title: '', amount: 1, day: T, envelopeId: food.id, category: 'Khác' }, 'x4', 7), /200 khoản/);
  const book = spendingBook(next, [spend(T, 20_000)], T);
  assert.deepEqual(book.groups.map(g => [g.name, g.total]), [[food.name, 35_000], ['Ghi trong Sổ chi tiêu', 20_000]]);
});

test('tìm trong Ví thấy cả khoản ở Sổ chi tiêu, gõ không dấu, mới nhất trước', () => {
  const items = [spend('2026-12-01', 30_000, 'Ăn uống', 'Cơm trưa'), spend('2026-12-09', 40_000, 'Ăn uống', 'cơm gà'), earn('2026-12-05', 1, 'Lương')];
  assert.deepEqual(ledgerMatches(items, 'com').map(r => r.title), ['Cơm gà', 'Cơm trưa']);
  assert.deepEqual(ledgerMatches(items, 'luong').map(r => [r.kind, r.title]), [['income', 'Lương']]);
  assert.deepEqual(ledgerMatches(items, '  '), []);
});

test('mọi nút Ghi chi, Ghi thu của Ví mở cùng một biểu mẫu khoản đã chi; Dòng tiền nói rõ là khoản sắp chi', () => {
  const wallet = src('components/wallet-workspace.tsx'), finance = src('components/finance-workspace.tsx'), ledger = src('components/ledger-workspace.tsx'), entry = src('components/ledger-entry.tsx'), lines = src('components/wallet-line-panels.tsx');
  // Ô danh mục ở Sổ chi tiêu mở cùng biểu mẫu ấy, chỉ chọn sẵn danh mục.
  assert.match(wallet, /const record=\(kind:LedgerEntry\['kind'\],start\?:Partial<Pick<LedgerEntry,'category'>>\)=>\{setPanel\(null\);setEntry\(\{\.\.\.newEntry\(kind,today\),\.\.\.start\}\);\};/);
  assert.match(wallet, /onExpense=\{\(\)=>record\('expense'\)\} onIncome=\{\(\)=>record\('income'\)\}/);
  assert.match(wallet, /add=\{\{label:'Ghi chi',onClick:\(\)=>record\('expense'\)\}\}/);
  assert.match(wallet, /\{id:'ledger',label:'Thu chi',icon:NotebookPen\}/);
  assert.match(wallet, /onRecord=\{record\} onOpenEntry=\{openEntry\}/);
  assert.match(ledger, /onEntry\(newEntry\('expense', today\)\)/);
  assert.match(ledger, /if \(isWalletRecord\(row\.id\)\) onOpenRecord\(walletRecordLine\(row\.id\)\); else onEntry\(entryOf\(row\)\);/);
  // Nhãn, tên bảng và nút lưu đều ghép từ cùng một chữ nên luôn nói giống nhau; dòng cuối nói khoản này tính vào đâu.
  assert.match(lines, /noun = reserve \? 'khoản cần dành' : `khoản \$\{paid \? \(income \? 'đã thu' : 'đã chi'\) : income \? 'sắp thu' : 'sắp chi'\}`/); assert.match(lines, /title=\{isNew \? `Thêm \$\{noun\}`/); assert.match(lines, /save=\{isNew \? `Lưu \$\{noun\}`/);
  for (const words of ['Đã chi rồi', 'Đã nhận tiền', 'Tính vào Đã chi', 'Tính vào Đã thu']) assert.ok(lines.includes(words), words);
  assert.match(finance, /\{lineEditor&&<LinePanel /);
  assert.doesNotMatch(finance + wallet + lines, /Đã phát sinh|đã phát sinh/);
  assert.match(entry, /Số dư là số bạn tự nhập, không tự đổi theo\./);
  // Nơi chỉ xem thì đọc sổ chung; nơi ghi, sửa vẫn dùng kho riêng của mình.
  for (const file of ['coach-card', 'progress-today', 'review-panels', 'reflect-today', 'wellbeing-health', 'saving-wealth', 'ledger-workspace']) assert.match(src(`components/${file}.tsx`), /useMoneyBook\(\)/, file);
  for (const file of ['quick-log', 'vehicle-book', 'split-groups', 'sidejob-event', 'wish-list', 'commitments-workspace']) assert.doesNotMatch(src(`components/${file}.tsx`), /useMoneyBook/, file);
});
