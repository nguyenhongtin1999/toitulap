import test from 'node:test';
import assert from 'node:assert/strict';
import { checkLifeChange } from '../lib/life-spaces.ts';
import { GENERATED_ENTRY, advanceRecur, cashForecast, costBasis, firstRecurDate, monthCost, moneyYear, processRecurring, recurChange, recurEntryId, runwaySettingsChange, runwayView, settleOccurrence } from '../lib/cash-plan.ts';
import { smartSuggestions } from '../lib/coach.ts';

const T = '2026-12-03';
const store = (space, changes, items = []) => {
  const map = new Map(items.map(i => [i.id, i]));
  for (const c of changes) { const r = checkLifeChange(space, c); assert.equal(r.ok, true, space + ' ' + JSON.stringify(c).slice(0, 240) + ' ' + (r.reason ?? '')); if (r.change.deleted) map.delete(c.id); else map.set(c.id, r.change); }
  return [...map.values()];
};
const recur = (extra) => ({ kind: 'expense', title: 'Phí gym', amount: 400_000, category: 'Sức khỏe', note: '', frequency: 'monthly', dayOfMonth: 1, weekday: null, nextDate: '2026-10-01', mode: 'auto', active: true, lastDate: null, ...extra });
const exp = (id, day, amount, category = 'Ăn uống') => ({ id, kind: 'expense', day, data: { amount, category, note: '', method: null, emotion: null } });

test('recurring items: validation, dates, auto recording is idempotent, confirm waits', () => {
  assert.equal(checkLifeChange('money', recurChange('rcsamplerec001', recur({ category: 'Lương' }))).ok, false, 'an expense needs an expense category');
  assert.equal(checkLifeChange('money', recurChange('rcsamplerec001', recur({ frequency: 'weekly', weekday: null }))).ok, false);
  assert.equal(advanceRecur('2026-01-28', { frequency: 'monthly', dayOfMonth: 28 }), '2026-02-28');
  assert.equal(advanceRecur('2026-12-05', { frequency: 'monthly', dayOfMonth: 5 }), '2027-01-05');
  assert.equal(firstRecurDate(T, { frequency: 'monthly', dayOfMonth: 1, weekday: null }), '2027-01-01');
  assert.equal(firstRecurDate(T, { frequency: 'monthly', dayOfMonth: 10, weekday: null }), '2026-12-10');
  assert.equal(firstRecurDate(T, { frequency: 'weekly', dayOfMonth: null, weekday: 1 }), '2026-12-07', '3/12/2026 is a Thursday');

  let money = store('money', [
    recurChange('rcsamplerec001', recur()),
    recurChange('rcsamplerec002', recur({ kind: 'income', title: 'Lương', amount: 15_000_000, category: 'Lương', dayOfMonth: 5, nextDate: '2026-12-05' })),
    recurChange('rcsamplerec003', recur({ title: 'Tiền điện thoại', amount: 120_000, category: 'Hóa đơn', dayOfMonth: 2, nextDate: '2026-12-02', mode: 'confirm' })),
  ]);
  const run = processRecurring(money, T);
  assert.equal(run.recorded, 3, 'gym for October, November, December');
  assert.deepEqual(run.pending.map(p => [p.row.r.title, p.dates]), [['Tiền điện thoại', ['2026-12-02']]]);
  money = store('money', run.changes, money);
  const gymEntries = money.filter(i => i.kind === 'expense');
  assert.deepEqual(gymEntries.map(e => e.day).sort(), ['2026-10-01', '2026-11-01', '2026-12-01']);
  assert.ok(gymEntries.every(e => GENERATED_ENTRY.test(e.id) && e.data.note === 'Định kỳ: Phí gym'));
  assert.equal(money.find(i => i.id === 'rcsamplerec001').data.nextDate, '2027-01-01');
  assert.equal(processRecurring(money, T).recorded, 0, 'nothing left to record the same day');
  // Recording the same occurrence again (another device) lands on the same id.
  assert.equal(recurEntryId('rcsamplerec001', '2026-11-01', 'expense'), gymEntries.find(e => e.day === '2026-11-01').id);

  const phone = { id: 'rcsamplerec003', r: money.find(i => i.id === 'rcsamplerec003').data };
  const settled = settleOccurrence(phone, true);
  assert.equal(settled.length, 2); assert.equal(settled[0].day, '2026-12-02'); assert.equal(settled[1].data.nextDate, '2027-01-02');
  const skipped = settleOccurrence(phone, false);
  assert.equal(skipped.length, 1); assert.equal(skipped[0].data.lastDate, null);
  money = store('money', settled, money);
  assert.ok(smartSuggestions({ money: store('money', [recurChange('rcsamplerec003', phone.r)], money) }, T).some(s => s.key === 'recur-confirm'));
});

test('runway: living cost from three full months, buffer from cash, jars and investments', () => {
  const money = store('money', [
    exp('xsampleexp0901', '2026-09-10', 9_000_000), exp('xsampleexp1001', '2026-10-10', 9_300_000), exp('xsampleexp1101', '2026-11-10', 6_000_000),
    { id: 'bsamplebill001', kind: 'bill', day: null, data: { name: 'Tiền nhà', amount: 3_000_000, dueDay: 5, category: 'Nhà ở', note: '', payeeName: '', payeeBank: '', payeeAccount: '', payeeContent: '' } },
    { id: 'bp-bsamplebill001-202611', kind: 'billpay', day: '2026-11-05', data: { billId: 'bsamplebill001', month: '2026-11', amount: 3_000_000, expenseId: 'xsampleexp1101' } },
    { id: 'nsampleasset01', kind: 'asset', day: null, data: { name: 'Vietcombank', kind: 'bank', amount: 30_000_000, note: '' } },
    { id: 'nsampleasset02', kind: 'asset', day: null, data: { name: 'Xe máy', kind: 'vehicle', amount: 20_000_000, note: '' } },
    { id: 'jsamplejar0001', kind: 'jar', day: null, data: { name: 'Dự phòng', target: 50_000_000, saved: 10_000_000, deadline: null, note: '' } },
    { id: 'vsampleinv0001', kind: 'invest', day: null, data: { name: 'Quỹ mở', kind: 'fund', principal: 20_000_000, startDate: '2026-01-10', note: '', status: 'active', closedValue: null, closedDate: null, maturityDate: null, interestRate: null, termMonths: null } },
  ]);
  assert.deepEqual(monthCost(money, '2026-09'), { month: '2026-09', expenses: 9_000_000, bills: 3_000_000, total: 12_000_000, dailyCost: 400_000 });
  assert.equal(monthCost(money, '2026-11').total, 6_000_000, 'a bill paid through an expense is not counted twice');
  const basis = costBasis(money, T);
  assert.deepEqual(basis.months, ['2026-11', '2026-10', '2026-09']);
  assert.equal(basis.dailyCost, Math.round((400_000 + 396_774 + 200_000) / 3));
  let v = runwayView(money, T);
  assert.equal(v.cash, 30_000_000, 'only cash and bank accounts count as cash');
  assert.equal(v.buffer, 60_000_000);
  assert.equal(v.months, Math.round(60_000_000 / (basis.dailyCost * 30) * 10) / 10);
  assert.equal(v.goal.months, 6); assert.equal(v.goal.reached, v.months >= 6);
  assert.ok(v.cut.months > v.months);
  const half = store('money', [runwaySettingsChange({ factor: 50, cutPercent: 30, goalMonths: 3 })], money);
  v = runwayView(half, T);
  assert.equal(v.investCounted, 10_000_000); assert.equal(v.buffer, 50_000_000); assert.equal(v.goal.months, 3);
  assert.equal(checkLifeChange('money', runwaySettingsChange({ factor: 70, cutPercent: 30, goalMonths: 3 })).ok, false);
});

test('30-day forecast and safe daily spending until the next payday', () => {
  const money = store('money', [
    { id: 'nsampleasset01', kind: 'asset', day: null, data: { name: 'Ví', kind: 'cash', amount: 3_000_000, note: '' } },
    exp('xsampleexp1201', '2026-11-20', 3_000_000),
    recurChange('rcsamplerec002', recur({ kind: 'income', title: 'Lương', amount: 15_000_000, category: 'Lương', dayOfMonth: 10, nextDate: '2026-12-10' })),
    { id: 'bsamplebill001', kind: 'bill', day: null, data: { name: 'Tiền nhà', amount: 3_000_000, dueDay: 5, category: 'Nhà ở', note: '', payeeName: '', payeeBank: '', payeeAccount: '', payeeContent: '' } },
  ]);
  const f = cashForecast(money, T);
  assert.equal(f.avgDaily, 100_000);
  assert.equal(f.nextIncome, '2026-12-10'); assert.equal(f.daysToIncome, 7);
  assert.equal(f.days[2].out, 3_000_000, 'rent on the 5th');
  assert.equal(f.firstNegative, '2026-12-05', '3tr − 3 ngày chi − tiền nhà');
  // Until the 9th: 3tr on hand, rent 3tr on day index 2 → nothing safe to spend.
  assert.equal(f.safePerDay, 0);
  const richer = store('money', [{ id: 'nsampleasset01', kind: 'asset', day: null, data: { name: 'Ví', kind: 'cash', amount: 10_000_000, note: '' } }], money);
  const g = cashForecast(richer, T);
  assert.equal(g.safePerDay, Math.floor((10_000_000 - 3_000_000) / 7));
  assert.equal(g.firstNegative, null);
  assert.ok(smartSuggestions({ money }, T).some(s => s.key === 'cash-negative'));
  assert.ok(!smartSuggestions({ money: richer }, T).some(s => s.key === 'cash-negative'));
});

test('money year: twelve months of known big payments and the heavy month warning', () => {
  const money = store('money', [
    { id: 'bsamplebill001', kind: 'bill', day: null, data: { name: 'Internet', amount: 250_000, dueDay: 15, category: 'Hóa đơn', note: '', payeeName: '', payeeBank: '', payeeAccount: '', payeeContent: '' } },
    { id: 'ssamplesub0001', kind: 'sub', day: null, data: { name: 'Tên miền', kind: 'domain', amount: 450_000, cycle: 'yearly', nextRenewal: '2027-03-20', category: 'Hóa đơn', note: '', status: 'active', trialEnd: null, registrar: '', autoRenew: false } },
    { id: 'esampleevt0001', kind: 'event', day: null, data: { name: 'Tết', eventDate: '2027-02-06', note: '', closed: false } },
    { id: 'ei-esampleevt0001-a1b2', kind: 'eventitem', day: null, data: { eventId: 'esampleevt0001', name: 'Lì xì', planned: 6_000_000, sort: 0 } },
  ]);
  const papers = store('papers', [{ id: 'bsamplepol0001', kind: 'policy', day: null, data: { kind: 'health', company: 'Bảo Việt', number: '', yearlyFee: 2_400_000, renewal: '2026-01-15', claimsPhone: '', note: '', active: true } }]);
  const garage = store('garage', [
    { id: 'vsampleveh0001', kind: 'vehicle', day: null, data: { name: 'Vision', type: 'motorbike', plate: '', currentKm: null, kmOn: null, note: '' } },
    { id: 'psamplepap0001', kind: 'vpaper', day: null, data: { vehicleId: 'vsampleveh0001', kind: 'insurance', expiry: '2027-06-01', fee: 66_000, note: '' } },
  ]);
  const y = moneyYear({ money, papers, garage }, T);
  assert.equal(y.months.length, 12); assert.equal(y.months[0].month, '2026-12'); assert.equal(y.months[11].month, '2027-11');
  const jan = y.months[1];
  assert.deepEqual(jan.entries.map(e => e.label), ['Bảo hiểm Bảo Việt', 'Hóa đơn Internet']);
  assert.equal(jan.total, 2_650_000);
  assert.equal(y.months[2].total, 6_250_000, 'Tết in February');
  assert.equal(y.heaviest.month, '2027-02');
  assert.ok(y.months[6].entries.some(e => e.label === 'Bảo hiểm xe bắt buộc Vision' && e.amount === 66_000));
  assert.equal(y.heavyNext?.month, '2027-01', 'January is well above the monthly average');
  assert.ok(smartSuggestions({ money, papers, garage }, T).some(s => s.key === 'heavy-month'));
});
