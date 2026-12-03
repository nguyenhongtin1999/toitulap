import test from 'node:test';
import assert from 'node:assert/strict';
import { checkLifeChange } from '../lib/life-spaces.ts';
import { budgetChange, expenseChange, incomeChange } from '../lib/ledger.ts';
import { billPayId } from '../lib/commitments.ts';
import {
  budgetProposal, dailyLiving, dailyLivingView, decideWish, emotionNudge, emotionReport, envelopes, incomeYear, methodReport, moneyBadgeCounts, moneyLeaks,
  monthBudgetChange, monthBudgetView, monthCsv, newWish, periodCompare, proposalChanges, undoWish, weekdaySpending, weeklyBudget, wishStats, wishViews,
} from '../lib/money-insights.ts';

const T = '2026-12-03'; // thứ năm
const store = (changes, items = []) => {
  const map = new Map(items.map(i => [i.id, i]));
  for (const c of changes) {
    const r = checkLifeChange('money', c);
    assert.equal(r.ok, true, JSON.stringify(c).slice(0, 200) + ' ' + (r.reason ?? ''));
    if (r.change.deleted) map.delete(c.id); else map.set(r.change.id, r.change);
  }
  return [...map.values()];
};
const spend = (day, amount, category = 'Ăn uống', note = '', extra = {}) => expenseChange(null, day, { amount, category, note, method: null, emotion: null, ...extra });
const bill = (id, name, amount, dueDay = 10) => ({ id, kind: 'bill', day: null, data: { name, amount, dueDay, category: 'Hóa đơn', note: '', payeeName: '', payeeBank: '', payeeAccount: '', payeeContent: '' } });
const pay = (billId, month, amount, expenseId = null, day = month + '-10') => ({ id: billPayId(billId, month), kind: 'billpay', day, data: { billId, month, amount, expenseId } });

test('month budget and wish items are checked before saving', () => {
  assert.equal(checkLifeChange('money', monthBudgetChange(5_000_000)).ok, true);
  assert.equal(checkLifeChange('money', { id: 'mbudget', kind: 'mbudget', day: T, data: { limit: 5 } }).ok, false);
  assert.equal(checkLifeChange('money', { id: 'mbudget', kind: 'mbudget', day: null, data: { limit: 0 } }).ok, false);
  assert.equal(checkLifeChange('money', monthBudgetChange(null)).ok, true);
  const now = Date.parse('2026-12-03T10:00:00+07:00');
  const wish = newWish({ name: '  Tai nghe  ', price: 890_000, reason: 'nghe nhạc' }, now, T);
  assert.equal(checkLifeChange('money', wish).ok, true);
  assert.equal(wish.data.name, 'Tai nghe');
  assert.equal(wish.data.waitHours, 48);
  for (const bad of [{ waitHours: 12 }, { price: 0 }, { addedAt: 1000 }, { decision: 'maybe' }, { decision: 'bought', decidedOn: null }, { category: 'Xe' }])
    assert.equal(checkLifeChange('money', { ...wish, data: { ...wish.data, ...bad } }).ok, false, JSON.stringify(bad));
  // A stray expense id on an undecided wish is dropped, not trusted.
  assert.equal(checkLifeChange('money', { ...wish, data: { ...wish.data, expenseId: 'xabcdefghijk' } }).change.data.expenseId, null);
});

test('month budget shows what is left per day', () => {
  const items = store([monthBudgetChange(6_200_000), spend('2026-12-01', 400_000), spend('2026-12-02', 200_000), spend('2026-11-30', 999_000)]);
  const v = monthBudgetView(items, T);
  assert.deepEqual([v.spent, v.remaining, v.daysLeft, v.perDay, v.tone], [600_000, 5_600_000, 29, 193_000, 'ok']);
  assert.equal(monthBudgetView(store([]), T), null);
});

test('weekly budget takes only the days of this week inside this month', () => {
  const items = store([monthBudgetChange(3_100_000), budgetChange('Ăn uống', 1_550_000), spend('2026-11-30', 500_000), spend('2026-12-01', 120_000), spend('2026-12-03', 180_000, 'Mua sắm')]);
  const w = weeklyBudget(items, T);
  assert.deepEqual([w.from, w.to, w.weekDays, w.passed, w.daysLeft], ['2026-12-01', '2026-12-06', 6, 3, 4]);
  assert.equal(w.total.allocation, 600_000); // 3,1tr × 6/31
  assert.equal(w.total.expected, 300_000);
  assert.equal(w.total.spent, 300_000); // Monday 30/11 belongs to November's share
  assert.equal(w.total.pace, 'onpace');
  assert.equal(w.total.perDay, 75_000);
  const food = w.categories.find(c => c.category === 'Ăn uống');
  assert.deepEqual([food.allocation, food.spent, food.pace], [300_000, 120_000, 'behind']);
  const busy = store([spend('2026-12-03', 450_000)], items);
  assert.equal(weeklyBudget(busy, T).total.pace, 'over');
  const ahead = store([spend('2026-12-02', 160_000)], items);
  assert.equal(weeklyBudget(ahead, T).total.pace, 'ahead');
  const calm = store([monthBudgetChange(31_000_000)], items);
  assert.equal(weeklyBudget(calm, T).total.pace, 'behind');
  assert.equal(weeklyBudget(store([]), T), null);
  // Category limits alone still give a weekly view.
  assert.equal(weeklyBudget(store([budgetChange('Đi lại', 600_000)]), T).total, null);
});

test('envelopes refill every month and turn low at 80%', () => {
  const items = store([budgetChange('Ăn uống', 1_000_000), budgetChange('Giải trí', 500_000), budgetChange('Đi lại', 300_000),
    spend('2026-12-01', 850_000), spend('2026-12-02', 600_000, 'Giải trí'), spend('2026-11-20', 900_000, 'Đi lại')]);
  const e = envelopes(items, '2026-12');
  assert.deepEqual(e.list.map(x => [x.category, x.balance, x.tone]), [['Ăn uống', 150_000, 'low'], ['Đi lại', 300_000, 'ok'], ['Giải trí', -100_000, 'over']]);
  assert.deepEqual([e.funded, e.left, e.low, e.over], [1_800_000, 450_000, 1, 1]);
});

test('next month proposal rounds up the 3-month average and explains skipped categories', () => {
  const items = store([budgetChange('Đi lại', 500_000), budgetChange('Học tập', 300_000),
    spend('2026-09-05', 1_000_000), spend('2026-10-05', 1_100_000), spend('2026-11-05', 1_234_000),
    spend('2026-11-07', 400_000, 'Giải trí'), spend('2026-08-30', 9_000_000, 'Đi lại'), spend('2026-12-01', 5_000_000, 'Đi lại')]);
  const p = budgetProposal(items, T);
  assert.equal(p.target, '2027-01');
  assert.deepEqual(p.months, ['2026-09', '2026-10', '2026-11']);
  const food = p.lines.find(l => l.category === 'Ăn uống');
  assert.deepEqual([food.average, food.proposed, food.current, food.withData], [1_111_333, 1_120_000, null, 3]);
  const fun = p.lines.find(l => l.category === 'Giải trí');
  assert.equal(fun.proposed, null);
  assert.match(fun.reason, /1 trong 3 tháng/);
  const travel = p.lines.find(l => l.category === 'Đi lại');
  assert.equal(travel.proposed, null); // August and December are outside the window
  assert.match(travel.reason, /chưa có khoản chi/);
  assert.deepEqual(p.ready.map(l => l.category), ['Ăn uống']);
  const after = store(proposalChanges(p.ready), items);
  assert.equal(after.find(i => i.id === 'bud-an-uong').data.limit, 1_120_000);
  assert.equal(after.find(i => i.id === 'bud-di-lai').data.limit, 500_000);
});

test('daily living cost counts each bill once', () => {
  const x = 'xpaidelectric1';
  const items = store([spend('2026-11-10', 1_500_000, 'Hóa đơn', 'Điện tháng 11', {}), spend('2026-11-03', 3_000_000)]);
  const withBills = [...items, bill('belectric0001', 'Điện', 1_200_000), bill('bwater0000001', 'Nước', 150_000),
    { id: x, kind: 'expense', day: '2026-11-10', data: { amount: 1_350_000, category: 'Hóa đơn', note: 'Điện tháng 11', method: null, emotion: null } },
    pay('belectric0001', '2026-11', 1_350_000, x)];
  const nov = dailyLiving(withBills, '2026-11', T);
  // Fixed: electricity paid 1,35tr + water not paid yet 150k = 1,5tr / 30 days. Flexible: 1,5tr + 3tr (the bill's own expense is skipped).
  assert.deepEqual([nov.fixed, nov.flexible, nov.fixedDaily, nov.flexibleDaily, nov.daily], [1_500_000, 4_500_000, 50_000, 150_000, 200_000]);
  const dec = dailyLiving(store([spend('2026-12-02', 300_000)], withBills), '2026-12', T);
  assert.equal(dec.flexibleDaily, 100_000); // 300k over 3 days so far, not 31
  assert.equal(dec.partial, true);
  const view = dailyLivingView(store([spend('2026-12-02', 300_000)], withBills), '2026-12', T);
  assert.equal(view.prev, 200_000);
  assert.equal(view.average3, 200_000);
  assert.equal(dailyLiving(withBills, '2027-01', T), null);
});

test('same-period comparison clamps to the shorter month and explains a rise', () => {
  const items = store([spend('2026-10-31', 100_000), spend('2026-11-15', 200_000), spend('2026-11-30', 900_000)]);
  const late = periodCompare(store([spend('2026-12-31', 50_000)], items), '2026-12-31');
  assert.equal(late.cutDay, 30);
  assert.equal(late.before, 1_100_000);
  const one = periodCompare(store([spend('2026-12-02', 120_000), spend('2026-12-03', 2_000_000, 'Mua sắm', 'máy giặt'), spend('2026-11-02', 100_000)], items), T);
  assert.deepEqual([one.now, one.before, one.diff], [2_120_000, 100_000, 2_020_000]);
  assert.equal(one.diffPct, 2020);
  assert.equal(one.riser.category, 'Mua sắm');
  assert.match(one.note, /một khoản/);
  const many = periodCompare(store(['01', '02', '03'].map(d => spend(`2026-12-${d}`, 90_000, 'Ăn uống', 'trà sữa')).concat(spend('2026-11-02', 50_000))), T);
  assert.match(many.note, /chi lặp lại/);
  const less = periodCompare(store([spend('2026-12-02', 50_000), spend('2026-11-02', 300_000)]), T);
  assert.match(less.note, /ít hơn cùng kỳ/);
  assert.equal(periodCompare(store([spend('2026-12-02', 50_000)]), T).diffPct, null);
});

test('weekday spending averages over how many times each weekday came up', () => {
  const items = store([spend('2026-11-28', 600_000), spend('2026-11-21', 300_000), spend('2026-11-24', 90_000), spend('2026-10-06', 60_000), spend('2026-11-29', 30_000), spend('2026-12-01', 30_000)]);
  const w = weekdaySpending(items, T);
  assert.equal(w.from, '2026-10-01');
  const sat = w.days[5];
  assert.equal(sat.occurrences, 9); // 3/10 → 28/11
  assert.equal(sat.average, 100_000);
  assert.equal(w.top.label, 'Thứ bảy');
  assert.match(w.note, /Cuối tuần/);
  assert.equal(w.ready, true);
  assert.equal(weekdaySpending(store([spend('2026-12-01', 1000)]), T).ready, false);
  // Rent paid through a bill lands on its due date and is not a spending habit.
  const rent = 'xrentpaidoct01';
  const withRent = [...items, { id: rent, kind: 'expense', day: '2026-10-05', data: { amount: 4_500_000, category: 'Nhà ở', note: 'Tiền nhà', method: null, emotion: null } }, pay('brent00000001', '2026-10', 4_500_000, rent)];
  assert.equal(weekdaySpending(withRent, T).top.label, 'Thứ bảy');
});

test('payment method report compares with last month', () => {
  const items = store([
    spend('2026-12-01', 100_000, 'Ăn uống', '', { method: 'cash' }), spend('2026-11-02', 50_000, 'Ăn uống', '', { method: 'cash' }),
    spend('2026-11-03', 80_000, 'Ăn uống', '', { method: 'card' }), spend('2026-12-02', 70_000, 'Ăn uống', '', { method: 'transfer' }), spend('2026-12-02', 30_000)]);
  const r = methodReport(items, '2026-12', T);
  const by = Object.fromEntries(r.rows.map(x => [x.key, x]));
  assert.deepEqual([by.cash.diff, by.cash.diffPct], [50_000, 100]);
  assert.deepEqual([by.card.total, by.card.diff, by.card.diffPct], [0, -80_000, -100]);
  assert.equal(by.transfer.diffPct, null);
  assert.equal(by.none.label, 'Chưa ghi cách trả');
  assert.equal(r.taggedPct, 85);
  // The running month is compared with the same days of last month, not the whole month.
  const later = store([spend('2026-11-20', 900_000, 'Ăn uống', '', { method: 'cash' })], items);
  assert.equal(methodReport(later, '2026-12', T).rows.find(x => x.key === 'cash').prevTotal, 50_000);
  assert.equal(methodReport(later, '2026-11', T).rows.find(x => x.key === 'cash').prevTotal, 0);
  assert.equal(methodReport(later, '2026-12', '2027-01-05').samePeriod, false);
});

test('emotion report and the gentle nudge after a big sad purchase', () => {
  const items = store([
    spend('2026-12-01', 600_000, 'Mua sắm', '', { emotion: 'buon' }), spend('2026-12-02', 100_000, 'Ăn uống', '', { emotion: 'binh-thuong' }),
    spend('2026-12-02', 300_000, 'Giải trí', '', { emotion: 'vui' }), spend('2026-12-02', 50_000), spend('2026-10-10', 400_000, 'Mua sắm', '', { emotion: 'cang-thang' }), spend('2026-09-10', 999_000, 'Mua sắm', '', { emotion: 'buon' })]);
  const r = emotionReport(items, '2026-12');
  assert.equal(r.now.top, 'buon');
  assert.deepEqual([r.now.taggedTotal, r.now.untaggedTotal, r.now.negativeTotal, r.now.negativePct], [1_000_000, 50_000, 600_000, 60]);
  assert.equal(r.three.negativeTotal, 1_000_000); // September is outside the 3-month window
  assert.equal(r.notes.length, 3);
  assert.match(emotionNudge({ amount: 500_000, emotion: 'buon-chan' }), /Danh sách chờ mua/);
  assert.equal(emotionNudge({ amount: 499_000, emotion: 'buon' }), null);
  assert.equal(emotionNudge({ amount: 900_000, emotion: 'tu-thuong' }), null);
});

test('income year compares the same months of last year', () => {
  const inc = (day, amount, source = 'Lương') => incomeChange(null, day, { amount, source, note: '' });
  const items = store([inc('2026-01-05', 10_000_000), inc('2026-03-05', 12_000_000), inc('2026-03-20', 2_000_000, 'Làm thêm'), inc('2025-03-05', 9_000_000), inc('2025-12-05', 20_000_000)]);
  const y = incomeYear(items, '2026', '2026-04-02');
  assert.equal(y.total, 24_000_000);
  assert.deepEqual([y.nowPart, y.prevPart, y.deltaPct], [24_000_000, 9_000_000, 166.7]);
  assert.equal(y.best.index, 3);
  assert.equal(y.worst.index, 1);
  assert.equal(y.average, 12_000_000);
  assert.deepEqual(y.sources.map(s => [s.source, s.pct]), [['Lương', 91.7], ['Làm thêm', 8.3]]);
  assert.deepEqual(y.years, ['2026', '2025']);
  assert.equal(incomeYear(items, '2025', T).deltaPct, null);
  // The month still running is left out of the comparison and of best/worst.
  const april = store([inc('2026-04-01', 500_000, 'Khác')], items);
  const a = incomeYear(april, '2026', '2026-04-02');
  assert.equal(a.worst.index, 1);
  assert.equal(a.nowPart, 24_000_000);
});

test('money leaks: forgotten subscriptions, small repeats and rising bills', () => {
  const sub = (id, name, amount, nextRenewal, cycle = 'monthly', status = 'active') => ({ id, kind: 'sub', day: null, data: { name, kind: 'service', amount, cycle, nextRenewal, category: 'Giải trí', note: '', status, trialEnd: null, registrar: '', autoRenew: true } });
  const base = [spend('2026-09-01', 10_000), sub('snetflix00001', 'Netflix', 260_000, '2026-12-20'), sub('sspotify00001', 'Spotify', 59_000, '2026-12-15'), sub('scloud0000001', 'iCloud', 590_000, '2027-02-20', 'yearly'), sub('sold00000001', 'Gym', 500_000, '2026-12-10', 'monthly', 'cancelled')];
  const items = store([spend('2026-11-15', 59_000, 'Giải trí', 'Spotify'),
    ...['2026-11-10', '2026-11-14', '2026-11-20', '2026-11-28', '2026-12-02'].map(d => spend(d, 45_000, 'Ăn uống', 'Trà sữa')),
    spend('2026-11-11', 300_000, 'Ăn uống', 'Ăn lẩu'), spend('2026-11-12', 300_000, 'Ăn uống', 'Ăn lẩu'), spend('2026-11-13', 300_000, 'Ăn uống', 'Ăn lẩu'), spend('2026-11-14', 300_000, 'Ăn uống', 'Ăn lẩu'),
  ], [...base, bill('belectric0001', 'Điện', 800_000), pay('belectric0001', '2026-10', 700_000), pay('belectric0001', '2026-11', 820_000)]);
  const leaks = moneyLeaks(items, T);
  assert.deepEqual(leaks.map(l => l.kind).sort(), ['bill', 'repeat', 'sub']);
  const netflix = leaks.find(l => l.kind === 'sub');
  assert.match(netflix.title, /Netflix/);
  assert.equal(netflix.yearly, 3_120_000);
  const tea = leaks.find(l => l.kind === 'repeat');
  assert.deepEqual([tea.monthly, tea.yearly], [225_000, 2_700_000]);
  const power = leaks.find(l => l.kind === 'bill');
  assert.deepEqual([power.monthly, power.yearly], [120_000, 1_440_000]);
  assert.match(power.title, /17,1%/);
  // A book that only started recently says nothing about subscriptions yet.
  assert.equal(moneyLeaks(store([spend('2026-11-30', 10_000)], [sub('snetflix00001', 'Netflix', 260_000, '2026-12-20')]), T).length, 0);
});

test('month CSV has every section and quotes commas', () => {
  const items = store([spend('2026-12-01', 35_000, 'Ăn uống', 'cơm, canh', { method: 'cash', emotion: 'vui' }), incomeChange(null, '2026-12-02', { amount: 9_000_000, source: 'Lương', note: '' })],
    [bill('belectric0001', 'Điện', 800_000, 31), { id: 'jhuconghieu001', kind: 'jar', day: null, data: { name: 'Quỹ dự phòng', target: 10_000_000, saved: 2_000_000, deadline: null, note: '' } },
      { id: 'dloan00000001', kind: 'debt', day: null, data: { title: 'Mượn Lan', kind: 'owe', counterparty: 'Lan', total: 1_000_000, dueDate: '2026-12-30', rate: null, note: '', payments: [{ day: '2026-11-01', amount: 400_000 }] } }]);
  const csv = monthCsv(items, '2026-12', T);
  assert.ok(csv.startsWith('﻿Báo cáo tháng 12/2026'));
  for (const part of ['Tổng thu,9000000', 'Tổng chi,35000', 'Còn lại,8965000', '2026-12-01,Ăn uống,"cơm, canh",Tiền mặt,Vui vẻ,35000', 'Điện,2026-12-31,Chưa trả,800000,', 'Quỹ dự phòng,2000000,10000000', 'Mượn Lan,Mình nợ,Lan,1000000,600000,2026-12-30'])
    assert.ok(csv.includes(part), part);
});

test('wish list waits before a decision, then records the purchase or the money kept', () => {
  const added = Date.parse('2026-12-01T20:00:00+07:00');
  let items = store([newWish({ name: 'Giày chạy', price: 1_200_000, waitHours: 48 }, added, '2026-12-01'), newWish({ name: 'Áo khoác', price: 700_000, waitHours: 24 }, added, '2026-12-01'), newWish({ name: 'Ốp điện thoại', price: 150_000, waitHours: 72 }, added, '2026-12-01')]);
  const now = Date.parse('2026-12-03T10:00:00+07:00'); // 38 giờ sau
  let views = wishViews(items, now);
  assert.deepEqual(views.map(v => [v.wish.name, v.ready]), [['Áo khoác', true], ['Giày chạy', false], ['Ốp điện thoại', false]]);
  const shoes = views.find(v => v.wish.name === 'Giày chạy');
  assert.equal(shoes.left, '10 giờ');
  assert.equal(shoes.progress, 79);
  const blocked = decideWish(shoes, 'dropped', now, T);
  assert.equal(blocked.ok, false);
  assert.match(blocked.reason, /Còn 10 giờ/);
  const coat = views.find(v => v.wish.name === 'Áo khoác');
  const bought = decideWish(coat, 'bought', now, T);
  assert.equal(bought.ok, true);
  items = store(bought.changes, items);
  const expense = items.find(i => i.kind === 'expense');
  assert.deepEqual([expense.day, expense.data.amount, expense.data.category, expense.data.note], [T, 700_000, 'Mua sắm', 'Mua sau 24 giờ chờ: Áo khoác']);
  const later = Date.parse('2026-12-04T21:00:00+07:00');
  views = wishViews(items, later);
  items = store(decideWish(views.find(v => v.wish.name === 'Giày chạy'), 'dropped', later, '2026-12-04').changes, items);
  views = wishViews(items, later);
  assert.equal(decideWish(views.find(v => v.wish.name === 'Giày chạy'), 'bought', later, '2026-12-04').ok, false);
  assert.deepEqual(wishStats(views), { waitingCount: 1, waitingTotal: 150_000, readyCount: 1, escapedCount: 1, escapedTotal: 1_200_000, boughtCount: 1, boughtTotal: 700_000 });
  assert.deepEqual(moneyBadgeCounts(items, '2026-12-04'), { wishes: 3, dropped: 1, escapedTotal: 1_200_000, monthsInBudget: 0 });
  items = store(undoWish(views.find(v => v.wish.name === 'Áo khoác')), items);
  assert.equal(items.some(i => i.kind === 'expense'), false);
  assert.equal(wishStats(wishViews(items, later)).waitingCount, 2);
});

test('a past month within the month budget counts toward the badge', () => {
  const items = store([monthBudgetChange(5_000_000), spend('2026-10-03', 4_000_000), spend('2026-11-03', 6_000_000), spend('2026-12-01', 100_000)]);
  assert.equal(moneyBadgeCounts(items, T).monthsInBudget, 1);
});

test('the five new money badges read the wish list and the month budget', async () => {
  const { badges } = await import('../lib/self-score.ts');
  const added = Date.parse('2026-11-20T20:00:00+07:00');
  let items = store([monthBudgetChange(5_000_000), spend('2026-11-03', 4_000_000), newWish({ name: 'Đèn bàn', price: 1_200_000, waitHours: 24 }, added, '2026-11-20')]);
  items = store(decideWish(wishViews(items, Date.parse(T))[0], 'dropped', Date.parse(T), T).changes, items);
  const got = Object.fromEntries(badges({ money: items }, T, []).filter(b => ['wish-first', 'wish-drop-1', 'wish-drop-5', 'wish-kept-1m', 'month-budget-ok'].includes(b.key)).map(b => [b.key, [b.current, b.target]]));
  assert.deepEqual(got, { 'wish-first': [1, 1], 'wish-drop-1': [1, 1], 'wish-drop-5': [1, 5], 'wish-kept-1m': [1_000_000, 1_000_000], 'month-budget-ok': [1, 1] });
});
