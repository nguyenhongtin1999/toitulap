import test from 'node:test';
import assert from 'node:assert/strict';
import { checkLifeChange } from '../lib/life-spaces.ts';
import { expenseChange, incomeChange } from '../lib/ledger.ts';
import { debtChange, jarChange } from '../lib/commitments.ts';
import { investChange, investValueChange } from '../lib/money-more.ts';
import {
  DEFAULT_BONUS, TAX_PAPERS, applyBonusPart, averageSalary, bonusChange, bonusView, checklistOf, compound, currentSettlement, financialFreedom, incomeTax, investExtras,
  longBadgeCounts, nextWorkingDay, receiveBonus, settlementDeadlines, taxCheckId, tetEvent, tetGifts, tetInfo, toggleCheck, tripSavings, tripWith, unreceiveBonus,
} from '../lib/money-long.ts';
import { addGroupExpense, balances, canSaveMembers, deleteGroup, groupChange, groupViews, parseMembers, removeGroupExpense, settleChange, shares, splitBadgeCounts, transfers } from '../lib/split-groups.ts';

const T = '2026-12-03';
const store = (changes, items = [], space = 'money') => {
  const map = new Map(items.map(i => [i.id, i]));
  for (const c of changes) {
    const r = checkLifeChange(space, c);
    assert.equal(r.ok, true, JSON.stringify(c).slice(0, 220) + ' ' + (r.reason ?? ''));
    if (r.change.deleted) map.delete(c.id); else map.set(r.change.id, r.change);
  }
  return [...map.values()];
};
const spend = (day, amount) => expenseChange(null, day, { amount, category: 'Ăn uống', note: '', method: null, emotion: null });
const earn = (day, amount, source = 'Lương') => incomeChange(null, day, { amount, source, note: '' });
const event = (id, data) => ({ id, kind: 'event', day: null, data: { note: '', closed: false, ...data } });

test('2026 personal income tax: 5 brackets, 15,5tr + 6,2tr deductions', () => {
  // Worked examples published for 2026: 30tr gross, 3tr insurance, no dependants → 650.000 đ; 20tr, 2,1tr insurance → 120.000 đ.
  assert.equal(incomeTax({ gross: 30_000_000, dependents: 0, insurance: 3_000_000 }).tax, 650_000);
  assert.equal(incomeTax({ gross: 20_000_000, dependents: 0, insurance: 2_100_000 }).tax, 120_000);
  assert.equal(incomeTax({ gross: 30_000_000, dependents: 1, insurance: 3_150_000 }).tax, 257_500);
  const top = incomeTax({ gross: 135_500_000, dependents: 0, insurance: 0 }); // taxable 120tr
  assert.deepEqual(top.rows.map(r => r.amount), [500_000, 2_000_000, 6_000_000, 12_000_000, 7_000_000]);
  assert.equal(top.tax, 27_500_000);
  const none = incomeTax({ gross: 15_000_000, dependents: 0, insurance: 1_575_000 });
  assert.deepEqual([none.taxable, none.tax, none.net], [0, 0, 13_425_000]);
  assert.equal(incomeTax({ gross: 40_000_000, dependents: 2, insurance: 0 }).deduction, 27_900_000);
});

test('settlement deadlines move past holidays and compensatory days off', () => {
  // Tax year 2025: 30/4 and 1/5/2026 are holidays, 2–3/5 a weekend → Monday 4/5/2026 (as published).
  assert.deepEqual(settlementDeadlines(2025).self, { legal: '2026-04-30', actual: '2026-05-04', moved: true });
  // Tax year 2026: 30/4/2027 is a Friday holiday, 1/5 a Saturday holiday (day off moved to Monday 3/5) → Tuesday 4/5/2027.
  assert.deepEqual(settlementDeadlines(2026).self, { legal: '2027-04-30', actual: '2027-05-04', moved: true });
  assert.deepEqual(settlementDeadlines(2026).company, { legal: '2027-03-31', actual: '2027-03-31', moved: false });
  assert.equal(nextWorkingDay('2027-03-27'), '2027-03-29'); // Saturday → Monday
  const now = currentSettlement(T);
  assert.equal(now.taxYear, 2026);
  assert.equal(now.companyDays, 118);
  assert.equal(currentSettlement('2027-05-04').taxYear, 2026);
  assert.equal(currentSettlement('2027-05-05').taxYear, 2027);
  assert.equal(currentSettlement('2026-02-01').taxYear, 2025);
});

test('tax and Tết checklists are stored per year', () => {
  let items = store([toggleCheck([], taxCheckId(2026), 'taxcheck', 'mst')]);
  items = store([toggleCheck(items, taxCheckId(2026), 'taxcheck', 'khau-tru')], items);
  assert.deepEqual(checklistOf(items, 'tc-2026'), ['mst', 'khau-tru']);
  items = store([toggleCheck(items, taxCheckId(2026), 'taxcheck', 'mst')], items);
  assert.deepEqual(checklistOf(items, 'tc-2026'), ['khau-tru']);
  assert.equal(checkLifeChange('money', { id: 'tc-2026', kind: 'taxcheck', day: null, data: { done: ['Bad Key'] } }).ok, false);
  assert.equal(longBadgeCounts(items, T).taxReady, 0);
  for (const [k] of TAX_PAPERS) if (!checklistOf(items, 'tc-2026').includes(k)) items = store([toggleCheck(items, 'tc-2026', 'taxcheck', k)], items);
  assert.equal(longBadgeCounts(items, T).taxReady, 1);
});

test('Tết 2027 countdown, official days off and the "during Tết" window', () => {
  const t = tetInfo(T);
  assert.deepEqual([t.day, t.eve, t.days, t.name, t.weekday, t.season], ['2027-02-06', '2027-02-05', 65, 'Đinh Mùi', 5, true]);
  assert.deepEqual([t.official.from, t.official.to, t.official.days], ['2027-02-04', '2027-02-10', 7]);
  assert.equal(tetInfo('2027-02-09').during, true); // mùng 4
  assert.equal(tetInfo('2027-02-11').day, '2028-01-26');
  assert.equal(tetInfo('2027-02-11').official, null);
  assert.equal(tetInfo('2026-09-01').season, false);
});

test('Tết gifts and budget are found in the Tết season', () => {
  const gift = (id, occasion, occasionDate, status, budget, actual = null) => ({ id, kind: 'gift', day: null, data: { recipient: 'Mẹ', personId: null, occasion, occasionDate, idea: '', budget, actual, status, note: '' } });
  const people = [gift('g1', 'Tết', '2027-02-01', 'bought', 500_000, 450_000), gift('g2', 'Tết', null, 'pending', 300_000), gift('g3', 'Sinh nhật', '2027-05-01', 'pending', 200_000), gift('g4', 'Quà cuối năm', '2026-12-20', 'given', 200_000, 200_000)];
  assert.deepEqual(tetGifts(people, 2027), { total: 3, done: 2, budget: 1_000_000, actual: 650_000 });
  const items = [event('eaaaaaaaaaa1', { name: 'Tết 2026', eventDate: '2026-02-17', closed: true }), event('eaaaaaaaaaa2', { name: 'Tết Đinh Mùi', eventDate: '2027-02-06' }), event('eaaaaaaaaaa3', { name: 'Cưới Lan', eventDate: '2027-01-10' })];
  assert.equal(tetEvent(items, 2027).id, 'eaaaaaaaaaa2');
  assert.equal(tetEvent(items, 2028), null);
});

test('Tết bonus: average salary, plan, receive, apply to a jar and a debt once', () => {
  let items = store([...['2026-06', '2026-07', '2026-08', '2026-09', '2026-10', '2026-11'].map(m => earn(`${m}-05`, 12_000_000)), earn('2026-05-05', 8_000_000), earn('2026-11-20', 2_000_000, 'Làm thêm'),
    jarChange('jsamplejar0001', { name: 'Quỹ dự phòng', target: 30_000_000, saved: 5_000_000, deadline: null, note: '' }),
    debtChange('dsampledebt001', { title: 'Vay chị Hai', kind: 'owe', counterparty: 'Chị Hai', total: 3_000_000, dueDate: null, rate: null, note: '', payments: [{ day: '2026-10-01', amount: 1_000_000 }] })]);
  assert.deepEqual(averageSalary(items, T), { average: 12_000_000, months: 6 });
  let v = bonusView(items, T, 2027);
  assert.deepEqual([v.saved, v.expected, v.effective, v.shareTotal], [false, 12_000_000, 12_000_000, 100]);
  assert.deepEqual(v.parts.map(p => p.amount), [4_800_000, 3_000_000, 2_400_000, 1_800_000]);
  assert.equal(applyBonusPart(items, T, 2027, 'savings', 'jsamplejar0001').ok, false); // not received yet
  items = store([bonusChange(2027, { ...DEFAULT_BONUS, months: 1.5, shares: { savings: 50, gifts: 20, debt: 20, spending: 0 } })], items);
  v = bonusView(items, T, 2027);
  assert.deepEqual([v.expected, v.unallocated], [18_000_000, 10]);
  items = store([receiveBonus(2027, v.plan, 15_000_000, '2027-01-20')], items);
  assert.equal(typeof receiveBonus(2027, bonusView(items, T, 2027).plan, 1, T), 'string');
  const save = applyBonusPart(items, T, 2027, 'savings', 'jsamplejar0001');
  assert.equal(save.amount, 7_500_000);
  items = store(save.changes, items);
  assert.equal(items.find(i => i.id === 'jsamplejar0001').data.saved, 12_500_000);
  assert.equal(applyBonusPart(items, T, 2027, 'savings', 'jsamplejar0001').ok, false);
  const debt = applyBonusPart(items, T, 2027, 'debt', 'dsampledebt001');
  assert.equal(debt.amount, 2_000_000); // 20% of 15tr is 3tr, but only 2tr is still owed
  items = store(debt.changes, items);
  assert.equal(items.find(i => i.id === 'dsampledebt001').data.payments.length, 2);
  assert.equal(applyBonusPart(items, T, 2027, 'spending', null).ok, false); // 0%
  const gifts = applyBonusPart(items, T, 2027, 'gifts', null);
  items = store(gifts.changes, items);
  v = bonusView(items, T, 2027);
  assert.deepEqual(Object.keys(v.plan.applied).sort(), ['debt', 'gifts', 'savings']);
  assert.equal(v.plan.applied.debt.target, 'Vay chị Hai');
  assert.equal(typeof unreceiveBonus(2027, v.plan), 'string');
  assert.equal(longBadgeCounts(items, T).bonusPlans, 1);
  assert.equal(checkLifeChange('money', bonusChange(2027, { ...DEFAULT_BONUS, months: 1.3 })).ok, false);
  assert.equal(checkLifeChange('money', bonusChange(2027, { ...DEFAULT_BONUS, received: 5 })).ok, false);
});

test('trip budgets keep their savings goal and warn when behind close to departure', () => {
  const base = { name: 'Đà Lạt', eventDate: '2026-12-20', note: '', closed: false };
  assert.equal(checkLifeChange('money', event('etripaaaaaa1', tripWith(base, { destination: 'Đà Lạt', endDate: '2026-12-23', savingsTarget: 5_000_000, saved: 3_000_000 }))).ok, true);
  assert.equal(checkLifeChange('money', event('etripaaaaaa1', tripWith(base, { endDate: '2026-12-19' }))).ok, false);
  assert.equal(checkLifeChange('money', event('etripaaaaaa1', { ...base, trip: 'yes' })).ok, false);
  assert.equal(checkLifeChange('money', event('eplainaaaaa1', base)).change.data.trip, undefined);
  const behind = tripSavings(tripWith(base, { savingsTarget: 5_000_000, saved: 3_900_000 }), T);
  assert.deepEqual([behind.pct, behind.left, behind.daysTo, behind.behind], [78, 1_100_000, 17, true]);
  assert.equal(tripSavings(tripWith(base, { savingsTarget: 5_000_000, saved: 4_000_000 }), T).behind, false); // exactly 80%
  assert.equal(tripSavings(tripWith({ ...base, eventDate: '2027-03-01' }, { savingsTarget: 5_000_000, saved: 0 }), T).behind, false);
  assert.equal(tripSavings(tripWith(base, {}), T), null);
  const items = store([event('etripaaaaaa1', tripWith(base, { savingsTarget: 5_000_000, saved: 5_000_000 })), event('etripaaaaaa2', tripWith(base, { savingsTarget: 2_000_000 }))]);
  assert.deepEqual([longBadgeCounts(items, T).tripTargets, longBadgeCounts(items, T).tripFull], [2, 1]);
});

test('investments: stale reminder skips deposits, month change and allocation', () => {
  let items = store([
    investChange('vgoldaaaaaa1', { name: 'Vàng nhẫn', kind: 'gold', principal: 10_000_000, startDate: '2026-08-01', note: '', status: 'active', closedValue: null, closedDate: null, maturityDate: null, interestRate: null, termMonths: null }),
    investChange('vfundaaaaaa1', { name: 'Quỹ mở', kind: 'fund', principal: 2_000_000, startDate: '2026-12-02', note: '', status: 'active', closedValue: null, closedDate: null, maturityDate: null, interestRate: null, termMonths: null }),
    investChange('vsaveaaaaaa1', { name: 'Sổ 6 tháng', kind: 'savings', principal: 20_000_000, startDate: '2026-06-01', note: '', status: 'active', closedValue: null, closedDate: null, maturityDate: '2026-12-01', interestRate: 4.8, termMonths: 6 }),
    investValueChange('vgoldaaaaaa1', '2026-10-15', 11_000_000),
  ]);
  let x = investExtras(items, T);
  assert.deepEqual(x.stale.map(s => [s.name, s.days]), [['Vàng nhẫn', 49]]);
  assert.deepEqual([x.month.startValue, x.month.currentValue, x.month.diff, x.month.newThisMonth], [31_000_000, 33_000_000, 2_000_000, 1]);
  assert.deepEqual(x.allocation.map(a => [a.kind, a.pct]), [['savings', 60.6], ['gold', 33.3], ['fund', 6.1]]);
  assert.equal(x.concentrated, null);
  items = store([investValueChange('vgoldaaaaaa1', '2026-12-03', 60_000_000)], items);
  x = investExtras(items, T);
  assert.equal(x.stale.length, 0);
  assert.equal(x.concentrated.kind, 'gold');
});

test('financial freedom target is 25 years of real living costs', () => {
  const items = store([
    ...['2026-09', '2026-10', '2026-11'].flatMap(m => [spend(`${m}-10`, 6_000_000), earn(`${m}-05`, 10_000_000)]),
    jarChange('jsamplejar0001', { name: 'Hũ', target: 100_000_000, saved: 55_000_000, deadline: null, note: '' }),
  ]);
  const fi = financialFreedom(items, T);
  // Sep/Oct have 30–31 days: (6tr/30 + 6tr/31 + 6tr/30) / 3 ≈ 198.000 đ a day.
  assert.equal(fi.daily, 198_000);
  assert.equal(fi.target, 198_000 * 365 * 25);
  assert.equal(fi.monthlySaving, 4_000_000);
  assert.equal(fi.pct, 3);
  assert.equal(fi.years, Math.round((fi.target - 55_000_000) / 48_000_000 * 10) / 10);
  assert.equal(financialFreedom(store([]), T), null);
});

test('compound interest with monthly deposits and a goal', () => {
  const c = compound({ principal: 10_000_000, monthly: 1_000_000, ratePct: 6, years: 2, goal: 30_000_000 });
  assert.deepEqual([c.rows[0].balance, c.final, c.contributed, c.goalMonth], [22_952_340, 36_703_553, 34_000_000, 19]);
  assert.equal(compound({ principal: 5_000_000, monthly: 0, ratePct: 0, years: 3, goal: 1_000_000 }).goalMonth, 0);
  assert.equal(compound({ principal: 0, monthly: 100_000, ratePct: 5, years: 1, goal: 1e12 }).goalMonth, null);
});

test('group splitting: shares, balances, fewest transfers, settling', () => {
  assert.deepEqual(shares(100_001, ['An', 'Bình', 'Chi']), [['An', 33_334], ['Bình', 33_334], ['Chi', 33_333]]);
  const b = balances(['An', 'Bình', 'Chi'], [{ amount: 300_000, payer: 'An', participants: ['An', 'Bình', 'Chi'] }, { amount: 90_000, payer: 'Bình', participants: ['Bình', 'Chi'] }], []);
  assert.deepEqual(b.map(x => [x.name, x.balance]), [['An', 200_000], ['Bình', -55_000], ['Chi', -145_000]]);
  assert.deepEqual(transfers(b), [{ from: 'Chi', to: 'An', amount: 145_000 }, { from: 'Bình', to: 'An', amount: 55_000 }]);
  assert.deepEqual(parseMembers('Bình, chi\nAn; Chi', 'An'), ['An', 'Bình', 'chi']);

  const g = groupChange(null, { name: 'Phòng 302', kind: 'house', members: ['An', 'Bình', 'Chi'], me: 'An', note: '' });
  let items = store([g]);
  let view = groupViews(items)[0];
  items = store(addGroupExpense(view, '2026-12-01', { title: 'Tiền điện', amount: 300_000, payer: 'An', participants: ['An', 'Bình', 'Chi'], logMine: true, category: 'Hóa đơn' }), items);
  const mine = items.find(i => i.kind === 'expense');
  assert.deepEqual([mine.data.amount, mine.data.category], [100_000, 'Hóa đơn']);
  view = groupViews(items)[0];
  items = store(addGroupExpense(view, '2026-12-02', { title: 'Nước', amount: 90_000, payer: 'Bình', participants: ['Bình', 'Chi'], logMine: true }), items);
  assert.equal(items.filter(i => i.kind === 'expense').length, 1); // An is not part of this one
  view = groupViews(items)[0];
  assert.deepEqual([view.total, view.myShare, view.myBalance, view.settled], [390_000, 100_000, 200_000, false]);
  assert.equal(canSaveMembers(view, ['An', 'Bình']), 'Không bớt được Chi vì người này còn trong khoản chi hoặc lần trả.');
  assert.equal(canSaveMembers(view, ['An', 'Bình', 'Chi', 'Dũng']), null);
  items = store(view.transfers.map(t => settleChange(view.id, T, t.from, t.to, t.amount)), items);
  view = groupViews(items)[0];
  assert.equal(view.settled, true);
  assert.deepEqual(splitBadgeCounts(items), { groups: 1, balanced: 1 });
  items = store(removeGroupExpense(view.expenses.find(e => e.data.title === 'Tiền điện')), items);
  assert.equal(items.some(i => i.kind === 'expense'), false);
  items = store(deleteGroup(groupViews(items)[0]), items);
  assert.equal(items.length, 0);
  assert.equal(checkLifeChange('money', groupChange(null, { name: 'X', kind: 'house', members: ['An', 'an'], me: 'An', note: '' })).ok, false);
  assert.equal(checkLifeChange('money', groupChange(null, { name: 'X', kind: 'house', members: ['An', 'Bình'], me: 'Chi', note: '' })).ok, false);
  assert.equal(checkLifeChange('money', settleChange(view.id, T, 'An', 'an', 1000)).ok, false);
});
