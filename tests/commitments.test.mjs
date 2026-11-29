import test from 'node:test';
import assert from 'node:assert/strict';
import { addCycle, billChange, billViews, debtChange, debtOrder, debtViews, addDebtPayment, dueInMonth, dueSoon, installmentChange, installmentDue, installmentViews, jarChange, jarViews, monthlyCommitments, payBill, payInstallment, renewSub, subChange, subViews, unpayBill } from '../lib/commitments.ts';
import { checkLifeChange } from '../lib/life-spaces.ts';

const T = '2026-11-29';
const bill = (extra = {}) => ({ name: 'Tiền điện', amount: 800000, dueDay: 30, category: 'Hóa đơn', note: '', payeeName: '', payeeBank: '', payeeAccount: '', payeeContent: '', ...extra });
const sub = (extra = {}) => ({ name: 'Netflix', kind: 'service', amount: 260000, cycle: 'monthly', nextRenewal: '2026-12-02', category: 'Giải trí', note: '', status: 'active', trialEnd: null, registrar: '', autoRenew: false, ...extra });
const inst = (extra = {}) => ({ name: 'Điện thoại', platform: 'spaylater', total: 6000000, perPeriod: 1000000, periods: 6, dueDay: 10, startDate: '2026-09-20', fee: 20000, paidPeriods: 1, category: 'Mua sắm', note: '', ...extra });
const debt = (extra = {}) => ({ title: 'Vay mua xe', kind: 'owe', counterparty: 'Anh Nam', total: 10000000, dueDate: '2026-12-01', rate: null, note: '', payments: [], ...extra });
const apply = (items, changes) => { const map = new Map(items.map(item => [item.id, item])); for (const c of changes) { if (c.deleted) map.delete(c.id); else map.set(c.id, c); } return [...map.values()]; };

test('dates: months clamp to their last day and cycles roll over years', () => {
  assert.equal(dueInMonth(31, '2026-02'), '2026-02-28');
  assert.equal(dueInMonth(31, '2028-02'), '2028-02-29');
  assert.equal(addCycle('2026-01-31', 'monthly'), '2026-02-28');
  assert.equal(addCycle('2026-12-15', 'monthly'), '2027-01-15');
  assert.equal(addCycle('2026-03-01', 'yearly'), '2027-03-01');
  // First installment period: the first due day strictly after the start date.
  assert.equal(installmentDue({ dueDay: 10, startDate: '2026-09-20' }, 1), '2026-10-10');
  assert.equal(installmentDue({ dueDay: 25, startDate: '2026-09-20' }, 1), '2026-09-25');
  assert.equal(installmentDue({ dueDay: 10, startDate: '2026-09-20' }, 6), '2027-03-10');
});

test('paying a bill writes one expense and unmarking removes both', () => {
  let items = [billChange('belectric0001', bill()), billChange('bwater0000001', bill({ name: 'Tiền nước', amount: 120000, dueDay: 5 }))];
  let views = billViews(items, T);
  assert.deepEqual(views.map(v => [v.bill.name, v.due.label]), [['Tiền nước', 'Quá hạn 24 ngày'], ['Tiền điện', 'Hạn ngày mai']]);
  const pay = payBill(views[1], T, 812000);
  for (const c of pay) assert.equal(checkLifeChange('money', c).ok, true, JSON.stringify(c));
  items = apply(items, pay);
  views = billViews(items, T);
  const paid = views.find(v => v.id === 'belectric0001');
  assert.deepEqual([paid.due.tone, paid.payment.amount, paid.paidDay], ['done', 812000, T]);
  assert.equal(items.filter(i => i.kind === 'expense')[0].data.note, 'Tiền điện tháng 11');
  // Next month starts unpaid again.
  assert.equal(billViews(items, '2026-12-01').find(v => v.id === 'belectric0001').payment, null);
  items = apply(items, unpayBill(paid));
  assert.equal(items.some(i => i.kind === 'expense' || i.kind === 'billpay'), false);
});

test('subscriptions renew forward and trials show their end date', () => {
  let items = [subChange('snetflix00001', sub()), subChange('sicloud000001', sub({ name: 'iCloud+', amount: 590000, cycle: 'yearly', nextRenewal: '2027-05-01' })), subChange('sspotify00001', sub({ name: 'Spotify', status: 'trial', trialEnd: '2026-11-30' })), subChange('sold000000001', sub({ name: 'Cũ', status: 'cancelled' }))];
  const views = subViews(items, T);
  assert.deepEqual(views.map(v => v.sub.name), ['Spotify', 'Netflix', 'iCloud+', 'Cũ']);
  assert.equal(views[0].due.date, '2026-11-30');
  assert.deepEqual(views.map(v => v.monthly), [0, 260000, 49167, 0]);
  const renewed = renewSub(views[1], T);
  for (const c of renewed) assert.equal(checkLifeChange('money', c).ok, true);
  items = apply(items, renewed);
  assert.equal(subViews(items, T).find(v => v.id === 'snetflix00001').sub.nextRenewal, '2027-01-02');
  // A renewal date long past moves to the first date after today.
  assert.equal(renewSub({ ...views[1], sub: sub({ nextRenewal: '2026-08-02' }) }, T)[1].data.nextRenewal, '2026-12-02');
  assert.equal(checkLifeChange('money', subChange(null, sub({ status: 'trial', trialEnd: null }))).ok, false);
});

test('installments know the next period, how far behind, and what is left', () => {
  let items = [installmentChange('gphone0000001', inst())];
  let [view] = installmentViews(items, T);
  // Periods due 10/10 and 10/11; only one is marked paid.
  assert.deepEqual([view.next, view.due.date, view.due.tone, view.behind, view.remaining, view.endDate], [2, '2026-11-10', 'late', 1, 5 * 1020000, '2027-03-10']);
  const pay = payInstallment(view, T);
  assert.equal(pay[0].data.amount, 1020000); assert.equal(pay[0].data.note, 'Điện thoại · kỳ 2/6');
  items = apply(items, pay);
  [view] = installmentViews(items, T);
  assert.deepEqual([view.next, view.due.date, view.behind], [3, '2026-12-10', 0]);
  const done = installmentViews([installmentChange('gdone00000001', inst({ paidPeriods: 6 }))], T)[0];
  assert.deepEqual([done.next, done.due, done.remaining], [null, null, 0]);
  assert.deepEqual(payInstallment(done, T), []);
  assert.equal(checkLifeChange('money', installmentChange(null, inst({ paidPeriods: 7 }))).ok, false);
});

test('debts track payments, refuse overpaying and suggest an order', () => {
  const items = [
    debtChange('dbike00000001', debt({ payments: [{ day: '2026-10-01', amount: 4000000 }] })),
    debtChange('dcard00000001', debt({ title: 'Thẻ tín dụng', counterparty: '', total: 3000000, dueDate: null, rate: 30 })),
    debtChange('dloan00000001', debt({ title: 'Cho Lan mượn', kind: 'lent', counterparty: 'Lan', total: 500000, dueDate: '2026-11-20' })),
    debtChange('ddone00000001', debt({ title: 'Đã xong', total: 100000, dueDate: null, payments: [{ day: '2026-11-01', amount: 100000 }] })),
  ];
  for (const c of items) assert.equal(checkLifeChange('money', c).ok, true);
  const views = debtViews(items, T);
  assert.deepEqual(views.map(v => v.debt.title), ['Cho Lan mượn', 'Vay mua xe', 'Thẻ tín dụng', 'Đã xong']);
  assert.deepEqual([views[1].paid, views[1].remaining, views[1].due.label], [4000000, 6000000, 'Còn 2 ngày']);
  assert.equal(views[3].done, true);
  assert.deepEqual(debtOrder(views, 'rate').map(v => v.debt.title), ['Thẻ tín dụng', 'Vay mua xe']);
  assert.deepEqual(debtOrder(views, 'small').map(v => v.debt.title), ['Thẻ tín dụng', 'Vay mua xe']);
  assert.equal(typeof addDebtPayment(views[1], T, 7000000), 'string');
  const ok = addDebtPayment(views[1], T, 6000000);
  assert.equal(checkLifeChange('money', ok).ok, true);
  assert.equal(debtViews([ok], T)[0].done, true);
  assert.equal(checkLifeChange('money', debtChange(null, debt({ total: 100, payments: [{ day: T, amount: 101 }] }))).ok, false);
});

test('jars show the monthly amount still needed', () => {
  const views = jarViews([jarChange('jtrip00000001', { name: 'Đi Đà Lạt', target: 6000000, saved: 1500000, deadline: '2027-03-01', note: '' }), jarChange('jfull00000001', { name: 'Xong', target: 100000, saved: 100000, deadline: null, note: '' })], T);
  assert.deepEqual([views[0].progress, views[0].left, views[0].monthsLeft, views[0].perMonth], [25, 4500000, 4, 1125000]);
  assert.equal(views[1].full, true);
  assert.equal(checkLifeChange('money', jarChange(null, { name: 'A', target: 1, saved: 0, deadline: null, note: '' })).ok, true);
});

test('monthly totals and the due-soon list cover every kind', () => {
  const items = [
    billChange('belectric0001', bill()),
    subChange('snetflix00001', sub()),
    subChange('sspotify00001', sub({ name: 'Spotify', status: 'trial', trialEnd: '2026-11-30' })),
    installmentChange('gphone0000001', inst()),
    debtChange('dbike00000001', debt()),
  ];
  const m = monthlyCommitments(items, T);
  assert.equal(m.fixed, 800000 + 260000 + 1020000);
  // Unpaid this month: the bill and the late installment period (Netflix renews in December).
  assert.deepEqual([m.unpaid, m.unpaidCount], [800000 + 1020000, 2]);
  const soon = dueSoon(items, T);
  assert.deepEqual(soon.map(d => [d.kind, d.due.label]), [['installment', 'Quá hạn 19 ngày'], ['trial', 'Hạn ngày mai'], ['bill', 'Hạn ngày mai'], ['owe', 'Còn 2 ngày'], ['sub', 'Còn 3 ngày']]);
  assert.equal(soon[1].title, 'Spotify hết dùng thử');
  assert.deepEqual(dueSoon(items, T, 1).map(d => d.kind), ['installment', 'trial', 'bill']);
});
