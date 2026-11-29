import test from 'node:test';
import assert from 'node:assert/strict';
import { parseMoneyToken, parseQuickLog, monthSummary, monthRows, shiftMonth, expenseChange, incomeChange, budgetChange, templateChange, templatesOf, expenseHistory } from '../lib/ledger.ts';
import { checkLifeChange } from '../lib/life-spaces.ts';

const spend = (amount, category, note = '', day = '2026-11-29', id = undefined) => expenseChange(id ?? null, day, { amount, category, note, method: null, emotion: null });

test('money words are read the way people type them', () => {
  const cases = [['35k', 35000], ['35 nghìn', 35000], ['35 ngàn', 35000], ['1tr2', 1200000], ['1,5tr', 1500000], ['2 triệu', 2000000], ['1.200.000', 1200000], ['45000', 45000], ['500k', 500000]];
  for (const [text, amount] of cases) assert.equal(parseMoneyToken(`chi ${text} cơm`)?.amount, amount, text);
  assert.equal(parseMoneyToken('chi cơm trưa'), null);
});

test('quick log understands spending, income and habit check-ins without saving anything', () => {
  const lunch = parseQuickLog('chi 35k cơm trưa');
  assert.equal(lunch.kind, 'expense');
  assert.deepEqual([lunch.expense.amount, lunch.expense.category, lunch.expense.note], [35000, 'Ăn uống', 'cơm trưa']);
  const power = parseQuickLog('Chi 1tr2 tiền điện');
  assert.deepEqual([power.kind, power.expense.amount, power.expense.category], ['expense', 1200000, 'Hóa đơn']);
  const grab = parseQuickLog('chi 60k grab đi làm');
  assert.equal(grab.expense.category, 'Đi lại');
  const extra = parseQuickLog('thu 500k làm thêm');
  assert.deepEqual([extra.kind, extra.income.amount, extra.income.source], ['income', 500000, 'Làm thêm']);
  assert.equal(parseQuickLog('chi cơm trưa').kind, 'unknown');
  assert.equal(parseQuickLog('hôm nay trời đẹp').kind, 'unknown');
  const habits = [{ id: 'hread12345678', name: 'Đọc sách' }, { id: 'hwalk12345678', name: 'Đi bộ 20 phút' }];
  const read = parseQuickLog('điểm danh đọc sách', habits);
  assert.deepEqual([read.kind, read.habitId], ['habit', 'hread12345678']);
  assert.equal(parseQuickLog('xong đi bộ', habits).habitId, 'hwalk12345678');
  assert.equal(parseQuickLog('điểm danh đọc sách', []).kind, 'unknown');
  // A note the person filed under another category before is remembered.
  const history = expenseHistory([spend(30000, 'Giải trí', 'trà sữa'), spend(35000, 'Giải trí', 'trà sữa trân châu')]);
  assert.equal(parseQuickLog('chi 30k trà sữa', [], history).expense.category, 'Giải trí');
  assert.equal(parseQuickLog('chi 30k trà sữa', [], history.slice(0, 1)).expense.category, 'Ăn uống');
});

test('month summary totals spending, income, limits and compares with last month', () => {
  const items = [
    spend(50000, 'Ăn uống', 'phở', '2026-11-02'),
    spend(3200000, 'Ăn uống', 'đi chợ', '2026-11-10'),
    spend(200000, 'Đi lại', 'xăng', '2026-11-29'),
    spend(1000000, 'Ăn uống', '', '2026-10-15'),
    incomeChange(null, '2026-11-05', { amount: 12000000, source: 'Lương', note: '' }),
    budgetChange('Ăn uống', 3000000),
    budgetChange('Sức khỏe', 500000),
  ];
  const s = monthSummary(items, '2026-11', '2026-11-29');
  assert.deepEqual([s.spent, s.income, s.count, s.days, s.lastMonthSpent], [3450000, 12000000, 4, 29, 1000000]);
  assert.equal(s.dailyAverage, Math.round(3450000 / 29));
  assert.deepEqual(s.categories.map(row => [row.category, row.spent, row.limit]), [['Ăn uống', 3250000, 3000000], ['Đi lại', 200000, null], ['Sức khỏe', 0, 500000]]);
  assert.equal(s.overBudget, 1);
  // A whole past month counts all of its days; a future month counts none.
  assert.equal(monthSummary(items, '2026-10', '2026-11-29').days, 31);
  assert.equal(monthSummary(items, '2026-12', '2026-11-29').days, 0);
  assert.deepEqual([shiftMonth('2026-01', -1), shiftMonth('2026-12', 1)], ['2025-12', '2027-01']);
  const days = monthRows(items, '2026-11');
  assert.deepEqual(days.map(day => day.day), ['2026-11-29', '2026-11-10', '2026-11-05', '2026-11-02']);
  assert.equal(days[0].spent, 200000);
  assert.equal(days[2].rows[0].kind, 'income');
  const same = monthRows([spend(1, 'Khác', 'trước', '2026-11-29'), spend(2, 'Khác', 'sau', '2026-11-29')], '2026-11');
  assert.deepEqual(same[0].rows.map(row => row.title), ['sau', 'trước']);
});

test('templates sort by use and every money change passes the server rules', () => {
  const items = [templateChange(null, { name: 'Gửi xe', amount: 5000, category: 'Đi lại', note: '', uses: 2 }), templateChange(null, { name: 'Cà phê', amount: 25000, category: 'Ăn uống', note: '', uses: 9 })];
  assert.deepEqual(templatesOf(items).map(row => row.template.name), ['Cà phê', 'Gửi xe']);
  const changes = [...items, spend(35000, 'Ăn uống', 'cơm'), incomeChange(null, '2026-11-01', { amount: 1, source: 'Khác', note: '' }), budgetChange('Học tập', 900000), budgetChange('Học tập', null)];
  for (const change of changes) assert.equal(checkLifeChange('money', change).ok, true, JSON.stringify(change));
  const bad = [
    spend(0, 'Ăn uống'),
    spend(35000, 'Không có'),
    expenseChange(null, '2026-02-30', { amount: 1, category: 'Khác', note: '', method: null, emotion: null }),
    expenseChange(null, '2026-11-29', { amount: 1, category: 'Khác', note: '', method: 'bitcoin', emotion: null }),
    { ...budgetChange('Học tập', 900000), id: 'bud-x' },
    { ...spend(35000, 'Ăn uống'), id: 'bad-id' },
    { ...incomeChange(null, '2026-11-01', { amount: 1, source: 'Lương', note: '' }), kind: 'expense' },
  ];
  for (const change of bad) assert.equal(checkLifeChange('money', change).ok, false, JSON.stringify(change));
  const long = checkLifeChange('money', spend(35000, 'Ăn uống', 'x'.repeat(260)));
  assert.equal(long.ok && long.change.data.note.length, 200);
  // Money items live only in the money space.
  assert.equal(checkLifeChange('habits', spend(35000, 'Ăn uống')).ok, false);
});
