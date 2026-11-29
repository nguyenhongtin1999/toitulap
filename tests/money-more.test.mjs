import test from 'node:test';
import assert from 'node:assert/strict';
import { checkLifeChange } from '../lib/life-spaces.ts';
import { c52Target, c52View, deleteEvent, deleteEventItem, eventChange, eventItemChange, eventViews, investChange, investValueChange, investViews, linkExpense, markWeek, netWorth, newC52, noSpendView, pensionRate, renewSaving, retirementPlan, settleMonth, shiftChange, shiftMinutes, shiftMonth, shiftPay, sideChange, sideViews, snapshotChange, snapshots, toggleNoSpend, unsettleMonth, weekAmount, assetChange, placeChange } from '../lib/money-more.ts';

const T = '2026-11-29';
const apply = (items, changes) => {
  const map = new Map(items.map(i => [i.id, i]));
  for (const c of changes) { const r = checkLifeChange('money', c); assert.equal(r.ok, true, JSON.stringify(c) + ' ' + (r.reason ?? '')); if (r.change.deleted) map.delete(c.id); else map.set(c.id, r.change); }
  return [...map.values()];
};
const expense = (id, day, amount, extra = {}) => ({ id, kind: 'expense', day, data: { amount, category: 'Ăn uống', note: '', method: null, emotion: null, ...extra } });

test('no-spend days toggle and count a streak', () => {
  let items = apply([], [toggleNoSpend([], '2026-11-27'), toggleNoSpend([], '2026-11-28'), expense('xaaaaaaaaaa1', T, 30000)]);
  let v = noSpendView(items, T);
  assert.deepEqual([v.streak, v.best, v.thisMonth, v.todayMarked, v.spentToday], [2, 2, 2, false, 1]);
  items = apply(items, [toggleNoSpend(items, '2026-11-28')]);
  v = noSpendView(items, T);
  assert.deepEqual([v.streak, v.total], [0, 1]);
});

test('52-week challenge amounts, progress and the linked jar', () => {
  assert.equal(c52Target(10000), 13_780_000);
  assert.equal(weekAmount({ mode: 'asc', base: 10000 }, 3), 30000);
  assert.equal(weekAmount({ mode: 'desc', base: 10000 }, 1), 520000);
  const jar = { id: 'jaaaaaaaaaa1', kind: 'jar', day: null, data: { name: 'Quỹ 52 tuần', target: 13_780_000, saved: 0, deadline: null, note: '' } };
  const start = newC52({ mode: 'asc', base: 10000, jarId: 'jaaaaaaaaaa1', autoRecord: true, startDate: '2026-11-02', marked: [] });
  let items = apply([], [jar, start]);
  const id = start.id;
  items = apply(items, markWeek(items, id, items.find(i => i.id === id).data, 1));
  items = apply(items, markWeek(items, id, items.find(i => i.id === id).data, 3));
  assert.equal(items.find(i => i.id === 'jaaaaaaaaaa1').data.saved, 40000);
  const v = c52View(id, items.find(i => i.id === id).data, T);
  assert.deepEqual([v.saved, v.current, v.behind, v.next], [40000, 4, [2, 4], 2]);
  items = apply(items, markWeek(items, id, items.find(i => i.id === id).data, 3));
  assert.equal(items.find(i => i.id === 'jaaaaaaaaaa1').data.saved, 10000, 'unmarking takes the amount back');
  assert.equal(checkLifeChange('money', { ...start, data: { ...start.data, startDate: '2026-11-03' } }).ok, false, 'must start on a Monday');
});

test('investments, net worth and monthly snapshots', () => {
  const inv = investChange('vaaaaaaaaaa1', { name: 'Sổ tiết kiệm 6 tháng', kind: 'savings', principal: 50_000_000, startDate: '2026-06-05', note: '', status: 'active', closedValue: null, closedDate: null, maturityDate: '2026-12-05', interestRate: 4.7, termMonths: 6 });
  const gold = investChange('vbbbbbbbbbb1', { name: 'Vàng 2 chỉ', kind: 'gold', principal: 16_000_000, startDate: '2025-01-10', note: '', status: 'active', closedValue: null, closedDate: null, maturityDate: '2026-01-01', interestRate: 5, termMonths: 3 });
  let items = apply([], [inv, gold, investValueChange('vbbbbbbbbbb1', '2026-11-01', 30_000_000)]);
  const [first, second] = investViews(items, T);
  assert.equal(first.id, 'vaaaaaaaaaa1');
  assert.equal(first.maturityIn, 6);
  assert.deepEqual([second.value, second.gain, second.gainPct, second.inv.maturityDate], [30_000_000, 14_000_000, 87.5, null], 'only savings keep a maturity date');
  items = apply(items, [renewSaving('vaaaaaaaaaa1', first.inv)]);
  assert.equal(investViews(items, T)[0].inv.maturityDate, '2027-06-05');
  items = apply(items, [
    { id: 'jaaaaaaaaaa1', kind: 'jar', day: null, data: { name: 'Quỹ', target: 10_000_000, saved: 4_000_000, deadline: null, note: '' } },
    assetChange('naaaaaaaaaa1', { name: 'Xe máy', kind: 'vehicle', amount: 20_000_000, note: '' }),
    { id: 'daaaaaaaaaa1', kind: 'debt', day: null, data: { title: 'Vay bạn', kind: 'owe', counterparty: 'Nam', total: 5_000_000, dueDate: null, rate: null, note: '', payments: [{ day: '2026-11-01', amount: 1_000_000 }] } },
    { id: 'dbbbbbbbbbb1', kind: 'debt', day: null, data: { title: 'Cho mượn', kind: 'lent', counterparty: 'An', total: 2_000_000, dueDate: null, rate: null, note: '', payments: [] } },
  ]);
  const nw = netWorth(items, T);
  assert.deepEqual(nw, { jars: 4_000_000, assets: 20_000_000, investments: 80_000_000, debts: 4_000_000, net: 100_000_000 });
  items = apply(items, [snapshotChange('2026-10', { ...nw, net: nw.net }), snapshotChange('2026-11', nw)]);
  assert.deepEqual(snapshots(items).map(s => s.month), ['2026-10', '2026-11']);
  assert.equal(checkLifeChange('money', snapshotChange('2026-11', { ...nw, net: 1 })).ok, false, 'net must add up');
});

test('pension rate follows the 2024 social insurance law', () => {
  for (const [gender, years, rate] of [['female', 14, 0], ['female', 15, 45], ['female', 20, 55], ['female', 30, 75], ['female', 35, 75], ['male', 15, 40], ['male', 19, 44], ['male', 20, 45], ['male', 25, 55], ['male', 35, 75], ['male', 17.5, 42.5]]) assert.equal(pensionRate(gender, years), rate, `${gender} ${years}`);
  const plan = retirementPlan({ birthYear: 1999, gender: 'male', yearsContributed: 4, avgSalary: 12_000_000, retirementAge: 62, desiredMonthly: 10_000_000, stillContributing: true }, T, 50_000_000);
  // 27 tuổi, còn 35 năm đóng => 39 năm => 45 + 19×2 = 83 → 75%
  assert.deepEqual([plan.age, plan.yearsTo, plan.totalYears, plan.rate, plan.pension, plan.gap, plan.gapTotal], [27, 35, 39, 75, 9_000_000, 1_000_000, 240_000_000]);
  assert.equal(plan.perMonth, 453000);
  const short = retirementPlan({ birthYear: 1970, gender: 'female', yearsContributed: 8, avgSalary: 8_000_000, retirementAge: 60, desiredMonthly: 6_000_000, stillContributing: false }, T, 0);
  assert.deepEqual([short.eligible, short.pension, short.gap], [false, 0, 6_000_000]);
});

test('shifts count overnight hours and settle into one income', () => {
  assert.equal(shiftMinutes({ start: '18:00', end: '22:30' }), 270);
  assert.equal(shiftMinutes({ start: '22:00', end: '02:00' }), 240);
  assert.equal(shiftPay({ start: '22:00', end: '02:00', rate: 25000, bonus: 20000 }), 120000);
  const side = sideChange('oaaaaaaaaaa1', { name: 'Phục vụ quán', kind: 'other', note: '' });
  const place = placeChange('paaaaaaaaaa1', { name: 'Quán cà phê A', hourlyRate: 25000, sideId: 'oaaaaaaaaaa1', note: '' });
  let items = apply([], [side, place,
    shiftChange('faaaaaaaaaa1', '2026-11-20', { placeId: 'paaaaaaaaaa1', placeName: 'Quán cà phê A', start: '18:00', end: '22:00', rate: 25000, bonus: 0, note: '' }),
    shiftChange('faaaaaaaaaa2', '2026-11-22', { placeId: 'paaaaaaaaaa1', placeName: 'Quán cà phê A', start: '08:00', end: '12:30', rate: 25000, bonus: 15000, note: '' })]);
  let m = shiftMonth(items, '2026-11');
  assert.deepEqual([m.minutes, m.pay, m.places[0].count, m.places[0].settled], [510, 227500, 2, null]);
  const changes = settleMonth('paaaaaaaaaa1', place.data, 'Quán cà phê A', '2026-11', m.places[0].pay, T);
  items = apply(items, changes);
  m = shiftMonth(items, '2026-11');
  assert.equal(m.places[0].settled.amount, 227500);
  const income = items.find(i => i.kind === 'income');
  assert.deepEqual([income.data.source, income.data.sideId, income.data.amount], ['Làm thêm', 'oaaaaaaaaaa1', 227500]);
  assert.equal(sideViews(items, T)[0].monthTotal, 227500);
  items = apply(items, unsettleMonth('paaaaaaaaaa1', '2026-11', m.places[0].settled));
  assert.equal(items.some(i => i.kind === 'income' || i.kind === 'settle'), false);
  assert.equal(checkLifeChange('money', { id: 'iaaaaaaaaaa1', kind: 'income', day: T, data: { amount: 1000, source: 'Khác', note: '', sideId: 'bad' } }).change.data.sideId, undefined, 'bad links are dropped');
});

test('event budgets add up linked expenses and deleting keeps the expenses', () => {
  const ev = eventChange('eaaaaaaaaaa1', { name: 'Tết 2027', eventDate: '2027-02-06', note: '', closed: false });
  const gift = eventItemChange('eaaaaaaaaaa1', 'ei-eaaaaaaaaaa1-gift01', { name: 'Quà biếu', planned: 2_000_000, sort: 0 });
  const food = eventItemChange('eaaaaaaaaaa1', 'ei-eaaaaaaaaaa1-food01', { name: 'Đồ ăn Tết', planned: 1_000_000, sort: 1 });
  let items = apply([], [ev, gift, food,
    expense('xaaaaaaaaaa1', '2026-11-20', 1_200_000, { eventId: 'eaaaaaaaaaa1', eventItemId: 'ei-eaaaaaaaaaa1-food01' }),
    expense('xaaaaaaaaaa2', '2026-11-21', 500_000), expense('xaaaaaaaaaa3', '2026-11-22', 300_000, { eventId: 'eaaaaaaaaaa1' })]);
  const x2 = items.find(i => i.id === 'xaaaaaaaaaa2');
  items = apply(items, [linkExpense('xaaaaaaaaaa2', x2.day, x2.data, 'eaaaaaaaaaa1', 'ei-eaaaaaaaaaa1-gift01')]);
  let [v] = eventViews(items, T);
  assert.deepEqual([v.planned, v.spent, v.left, v.loose, v.daysTo], [3_000_000, 2_000_000, 1_000_000, 300_000, 69]);
  assert.deepEqual(v.rows.map(r => [r.item.name, r.spent, r.over]), [['Quà biếu', 500_000, false], ['Đồ ăn Tết', 1_200_000, true]]);
  items = apply(items, deleteEventItem(items, 'eaaaaaaaaaa1', 'ei-eaaaaaaaaaa1-food01'));
  [v] = eventViews(items, T);
  assert.equal(v.loose, 1_500_000, 'expenses of a removed line stay in the event');
  items = apply(items, deleteEvent(items, 'eaaaaaaaaaa1'));
  assert.equal(items.filter(i => i.kind === 'expense').length, 3);
  assert.ok(items.every(i => i.kind !== 'expense' || !('eventId' in i.data)));
  assert.equal(checkLifeChange('money', expense('xbbbbbbbbbb1', T, 1000, { eventId: 'eaaaaaaaaaa1', eventItemId: 'ei-ezzzzzzzzzz9-x0001' })).change.data.eventItemId, undefined, 'a line from another event is dropped');
});
