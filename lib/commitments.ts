// Hóa đơn hằng tháng, đăng ký, trả góp, nợ & cho vay, hũ tiết kiệm: pure views over the money space.
import type { Bill, BillPayment, CreditCard, Debt, Expense, Installment, LifeChange, LifeItem, RecurItem, SavingsJar, Subscription } from './life-spaces.ts';
import { expenseChange } from './ledger.ts';

export type { Bill, BillPayment, Debt, Installment, SavingsJar, Subscription } from './life-spaces.ts';

const rid = (prefix: string) => prefix + Array.from(crypto.getRandomValues(new Uint8Array(12)), b => (b % 36).toString(36)).join('');
const of = <T>(items: readonly LifeItem[], kind: string) => items.filter(item => item.kind === kind).map(item => ({ id: item.id, data: item.data as unknown as T }));
const pad = (n: number) => String(n).padStart(2, '0');
const utc = (day: string) => Date.UTC(Number(day.slice(0, 4)), Number(day.slice(5, 7)) - 1, Number(day.slice(8, 10)));
export const daysBetween = (from: string, to: string) => Math.round((utc(to) - utc(from)) / 86_400_000);
export const monthOfDay = (day: string) => day.slice(0, 7);
export function addMonths(month: string, step: number) {
  const index = Number(month.slice(0, 4)) * 12 + Number(month.slice(5, 7)) - 1 + step;
  return `${Math.floor(index / 12)}-${pad(index % 12 + 1)}`;
}
// The due date of a monthly day in one month; 31 becomes the month's last day.
export function dueInMonth(dueDay: number, month: string) {
  const last = new Date(Date.UTC(Number(month.slice(0, 4)), Number(month.slice(5, 7)), 0)).getUTCDate();
  return `${month}-${pad(Math.min(dueDay, last))}`;
}
export function addCycle(day: string, cycle: Subscription['cycle'], step = 1) {
  const months = cycle === 'yearly' ? 12 * step : step;
  const day0 = Number(day.slice(8, 10)), month = addMonths(day.slice(0, 7), months);
  return dueInMonth(day0, month);
}

export type DueState = { date: string; daysLeft: number; label: string; tone: 'late' | 'today' | 'soon' | 'later' | 'done' };
export function dueState(date: string, today: string, done = false): DueState {
  const daysLeft = daysBetween(today, date);
  if (done) return { date, daysLeft, label: 'Đã trả', tone: 'done' };
  if (daysLeft < 0) return { date, daysLeft, label: `Quá hạn ${-daysLeft} ngày`, tone: 'late' };
  if (daysLeft === 0) return { date, daysLeft, label: 'Hạn hôm nay', tone: 'today' };
  return { date, daysLeft, label: daysLeft === 1 ? 'Hạn ngày mai' : `Còn ${daysLeft} ngày`, tone: daysLeft <= 3 ? 'soon' : 'later' };
}

// Bills: one payment per bill per month.
export const billPayId = (billId: string, month: string) => `bp-${billId}-${month.replace('-', '')}`;
export type BillView = { id: string; bill: Bill; payment: BillPayment | null; paidDay: string | null; due: DueState };
export function billViews(items: readonly LifeItem[], today: string, month = monthOfDay(today)): BillView[] {
  const pays = new Map(items.filter(item => item.kind === 'billpay').map(item => [item.id, { payment: item.data as unknown as BillPayment, day: item.day }]));
  return of<Bill>(items, 'bill').map(({ id, data }) => {
    const paid = pays.get(billPayId(id, month));
    return { id, bill: data, payment: paid?.payment ?? null, paidDay: paid?.day ?? null, due: dueState(dueInMonth(data.dueDay, month), today, !!paid) };
  }).sort(byDue);
}
/** `day`: ngày thật sự trả, có thể trước hôm nay. */
export function payBill(view: BillView, day: string, amount = view.bill.amount): LifeChange[] {
  const month = view.due.date.slice(0, 7), expenseId = rid('x');
  return [
    expenseChange(expenseId, day, { amount, category: view.bill.category, note: `${view.bill.name} tháng ${Number(month.slice(5))}`, method: null, emotion: null }),
    { id: billPayId(view.id, month), kind: 'billpay', day, data: { billId: view.id, month, amount, expenseId } },
  ];
}
/** Sửa lần trả đã ghi của tháng này. Khoản chi ghi kèm trong Thu chi đổi theo và giữ nguyên ghi chú, cách trả; tháng chỉ đánh dấu “đã trả” thì vẫn không thêm khoản chi nào. */
export function editBillPayment(items: readonly LifeItem[], view: BillView, day: string, amount: number, category: Expense['category']): LifeChange[] {
  if (!view.payment) return [];
  const { month, expenseId } = view.payment, old = expenseId ? items.find(item => item.id === expenseId) : undefined;
  return [{ id: billPayId(view.id, month), kind: 'billpay', day, data: { ...view.payment, amount } }, ...(old ? [expenseChange(old.id, day, { ...(old.data as unknown as Expense), amount, category })] : [])];
}
/** Khoản chi vừa sửa hoặc xoá ở Thu chi mà do “Đã trả” một hóa đơn ghi ra: lần trả của hóa đơn đổi theo, để hai nơi không nói hai số khác nhau. */
export function followExpense(items: readonly LifeItem[], expenseId: string, now: { amount: number; day: string } | null): LifeChange[] {
  return items.filter(item => item.kind === 'billpay' && (item.data as unknown as BillPayment).expenseId === expenseId).map(item => { const pay = item.data as unknown as BillPayment; return { id: item.id, kind: 'billpay', day: now?.day ?? item.day, data: now ? { ...pay, amount: now.amount } : { ...pay, expenseId: null } }; });
}
export const unpayBill = (view: BillView): LifeChange[] => view.payment ? [
  { id: billPayId(view.id, view.payment.month), deleted: true },
  ...(view.payment.expenseId ? [{ id: view.payment.expenseId, deleted: true as const }] : []),
] : [];

// Subscriptions: the next date that matters is the trial end while trialing.
export type SubView = { id: string; sub: Subscription; due: DueState | null; monthly: number };
export function subViews(items: readonly LifeItem[], today: string): SubView[] {
  return of<Subscription>(items, 'sub').map(({ id, data }) => ({
    id, sub: data,
    due: data.status === 'cancelled' ? null : dueState(data.status === 'trial' && data.trialEnd ? data.trialEnd : data.nextRenewal, today),
    monthly: data.status === 'active' ? data.cycle === 'yearly' ? Math.round(data.amount / 12) : data.amount : 0,
  })).sort((a, b) => (a.due ? 0 : 1) - (b.due ? 0 : 1) || (a.due && b.due ? a.due.date.localeCompare(b.due.date) : a.sub.name.localeCompare(b.sub.name, 'vi')));
}
// Paid one renewal: write the expense and move the next renewal one cycle forward.
export function renewSub(view: SubView, today: string): LifeChange[] {
  let next = addCycle(view.sub.nextRenewal, view.sub.cycle);
  while (next <= today) next = addCycle(next, view.sub.cycle);
  return [
    expenseChange(null, today, { amount: view.sub.amount, category: view.sub.category, note: view.sub.name, method: null, emotion: null }),
    subChange(view.id, { ...view.sub, status: 'active', nextRenewal: next }),
  ];
}
export const subChange = (id: string | null, sub: Subscription): LifeChange => ({ id: id ?? rid('s'), kind: 'sub', day: null, data: sub as unknown as Record<string, unknown> });

// Installments: period k is due on the k-th due day strictly after the start date.
export function installmentDue(inst: Pick<Installment, 'dueDay' | 'startDate'>, period: number) {
  const startMonth = inst.startDate.slice(0, 7);
  const first = dueInMonth(inst.dueDay, startMonth) > inst.startDate ? startMonth : addMonths(startMonth, 1);
  return dueInMonth(inst.dueDay, addMonths(first, period - 1));
}
export type InstallmentView = { id: string; inst: Installment; next: number | null; due: DueState | null; behind: number; remaining: number; endDate: string };
export function installmentViews(items: readonly LifeItem[], today: string): InstallmentView[] {
  return of<Installment>(items, 'installment').map(({ id, data }) => {
    const next = data.paidPeriods < data.periods ? data.paidPeriods + 1 : null;
    let expected = 0;
    while (expected < data.periods && installmentDue(data, expected + 1) <= today) expected += 1;
    return { id, inst: data, next, due: next ? dueState(installmentDue(data, next), today) : null, behind: Math.max(0, expected - data.paidPeriods), remaining: (data.periods - data.paidPeriods) * (data.perPeriod + (data.fee ?? 0)), endDate: installmentDue(data, data.periods) };
  }).sort((a, b) => (a.due ? 0 : 1) - (b.due ? 0 : 1) || (a.due && b.due ? a.due.date.localeCompare(b.due.date) : 0));
}
export function payInstallment(view: InstallmentView, today: string): LifeChange[] {
  if (!view.next) return [];
  return [
    expenseChange(null, today, { amount: view.inst.perPeriod + (view.inst.fee ?? 0), category: view.inst.category, note: `${view.inst.name} · kỳ ${view.next}/${view.inst.periods}`, method: null, emotion: null }),
    installmentChange(view.id, { ...view.inst, paidPeriods: view.next }),
  ];
}
export const installmentChange = (id: string | null, inst: Installment): LifeChange => ({ id: id ?? rid('g'), kind: 'installment', day: null, data: inst as unknown as Record<string, unknown> });

// Debts and loans.
export type DebtView = { id: string; debt: Debt; paid: number; remaining: number; done: boolean; due: DueState | null };
export function debtViews(items: readonly LifeItem[], today: string): DebtView[] {
  return of<Debt>(items, 'debt').map(({ id, data }) => {
    const paid = data.payments.reduce((sum, row) => sum + row.amount, 0), remaining = data.total - paid, done = remaining <= 0;
    return { id, debt: data, paid, remaining, done, due: !done && data.dueDate ? dueState(data.dueDate, today) : null };
  }).sort((a, b) => Number(a.done) - Number(b.done) || (a.due ? 0 : 1) - (b.due ? 0 : 1) || (a.due && b.due ? a.due.date.localeCompare(b.due.date) : b.remaining - a.remaining));
}
// Two common orders for paying several debts: highest interest first, or smallest balance first.
export function debtOrder(views: readonly DebtView[], by: 'rate' | 'small') {
  return views.filter(view => view.debt.kind === 'owe' && !view.done).slice().sort((a, b) => by === 'rate' ? (b.debt.rate ?? -1) - (a.debt.rate ?? -1) || a.remaining - b.remaining : a.remaining - b.remaining);
}
export const debtChange = (id: string | null, debt: Debt): LifeChange => ({ id: id ?? rid('d'), kind: 'debt', day: null, data: debt as unknown as Record<string, unknown> });
export function addDebtPayment(view: DebtView, day: string, amount: number): LifeChange | string {
  if (amount > view.remaining) return `Số này lớn hơn phần còn lại (${view.remaining.toLocaleString('vi-VN')} ₫).`;
  if (view.debt.payments.length >= 60) return 'Khoản này đã có 60 lần ghi. Gộp bớt trong phần sửa trước khi ghi tiếp.';
  return debtChange(view.id, { ...view.debt, payments: [...view.debt.payments, { day, amount }].sort((a, b) => a.day.localeCompare(b.day)) });
}

// Savings jars: how much a month still needed to fill by the chosen date.
export type JarView = { id: string; jar: SavingsJar; progress: number; left: number; monthsLeft: number | null; perMonth: number | null; full: boolean };
export function jarViews(items: readonly LifeItem[], today: string): JarView[] {
  return of<SavingsJar>(items, 'jar').map(({ id, data }) => {
    const left = Math.max(0, data.target - data.saved), full = left === 0;
    const monthsLeft = data.deadline && !full ? Math.max(1, Math.ceil(daysBetween(today, data.deadline) / 30.44)) : null;
    return { id, jar: data, progress: Math.min(100, Math.floor(data.saved / data.target * 100)), left, monthsLeft, perMonth: monthsLeft ? Math.ceil(left / monthsLeft / 1000) * 1000 : null, full };
  }).sort((a, b) => Number(a.full) - Number(b.full) || (a.jar.deadline ?? '9999').localeCompare(b.jar.deadline ?? '9999'));
}
export const jarChange = (id: string | null, jar: SavingsJar): LifeChange => ({ id: id ?? rid('j'), kind: 'jar', day: null, data: jar as unknown as Record<string, unknown> });
export function billChange(id: string | null, bill: Bill): LifeChange { return { id: id ?? rid('b'), kind: 'bill', day: null, data: bill as unknown as Record<string, unknown> }; }
/** Thêm một hóa đơn hằng tháng. `settled`: người dùng nói tháng này đã trả rồi, nên hóa đơn mới không báo quá hạn ngay; chỉ đánh dấu, không ghi thêm khoản chi nào. */
export function newBill(bill: Bill, today: string, settled = false): LifeChange[] {
  const change = billChange(null, bill), month = monthOfDay(today), due = dueInMonth(bill.dueDay, month);
  return settled ? [change, { id: billPayId(change.id, month), kind: 'billpay', day: due < today ? due : today, data: { billId: change.id, month, amount: bill.amount, expenseId: null } }] : [change];
}

// What is fixed every month, and what is still unpaid this month.
export function monthlyCommitments(items: readonly LifeItem[], today: string) {
  const bills = billViews(items, today), subs = subViews(items, today), insts = installmentViews(items, today);
  const month = monthOfDay(today);
  const subsDue = subs.filter(view => view.sub.status === 'active' && view.due && view.due.date.startsWith(month));
  // Periods due by the end of this month and not yet marked paid (late ones included).
  const owedBy = (view: InstallmentView) => { let n = view.inst.paidPeriods; while (n < view.inst.periods && installmentDue(view.inst, n + 1) <= dueInMonth(31, month)) n += 1; return n - view.inst.paidPeriods; };
  const instsDue = insts.map(view => ({ view, owed: owedBy(view) })).filter(row => row.owed > 0);
  const fixed = bills.reduce((sum, view) => sum + view.bill.amount, 0) + subs.reduce((sum, view) => sum + view.monthly, 0) + insts.filter(view => view.next).reduce((sum, view) => sum + view.inst.perPeriod + (view.inst.fee ?? 0), 0);
  const unpaid = bills.filter(view => !view.payment).reduce((sum, view) => sum + view.bill.amount, 0) + subsDue.reduce((sum, view) => sum + view.sub.amount, 0) + instsDue.reduce((sum, row) => sum + (row.view.inst.perPeriod + (row.view.inst.fee ?? 0)) * row.owed, 0);
  const paid = bills.reduce((sum, view) => sum + (view.payment?.amount ?? 0), 0);
  const unpaidCount = bills.filter(view => !view.payment).length + subsDue.length + instsDue.length;
  return { fixed, unpaid, unpaidCount, paid, bills, subs, insts };
}

// Everything due within a few days (or late), for Hôm nay and the Ví home card.
export type DueItem = { key: string; title: string; amount: number; due: DueState; tool: 'recurring' | 'debt'; kind: 'bill' | 'sub' | 'trial' | 'installment' | 'owe' | 'lent' | 'card' | 'recur'; category?: Bill['category'] };
// The next date on or after `today` on day-of-month `dom` (1–28, so every month has that day).
export function nextMonthDay(today: string, dom: number) {
  const at = (m: number) => new Date(Date.UTC(Number(today.slice(0, 4)), m, dom)).toISOString().slice(0, 10), m = Number(today.slice(5, 7)) - 1;
  return at(m) >= today ? at(m) : at(m + 1);
}
export function dueSoon(items: readonly LifeItem[], today: string, horizon = 3): DueItem[] {
  const near = (due: DueState | null): due is DueState => !!due && due.tone !== 'done' && due.daysLeft <= horizon;
  const out: DueItem[] = [];
  for (const view of billViews(items, today)) if (near(view.due)) out.push({ key: view.id, title: view.bill.name, amount: view.bill.amount, due: view.due, tool: 'recurring', kind: 'bill', category: view.bill.category });
  for (const view of subViews(items, today)) if (near(view.due)) out.push({ key: view.id, title: view.sub.status === 'trial' ? `${view.sub.name} hết dùng thử` : view.sub.name, amount: view.sub.amount, due: view.due, tool: 'recurring', kind: view.sub.status === 'trial' ? 'trial' : 'sub', category: view.sub.category });
  for (const view of installmentViews(items, today)) if (near(view.due)) out.push({ key: view.id, title: `${view.inst.name} · kỳ ${view.next}`, amount: view.inst.perPeriod + (view.inst.fee ?? 0), due: view.due, tool: 'recurring', kind: 'installment', category: view.inst.category });
  for (const view of debtViews(items, today)) if (near(view.due)) out.push({ key: view.id, title: view.debt.kind === 'owe' ? `Trả ${view.debt.counterparty || view.debt.title}` : `${view.debt.counterparty || view.debt.title} hẹn trả`, amount: view.remaining, due: view.due, tool: 'debt', kind: view.debt.kind });
  // Credit cards with a balance: the next due day (as the person entered it).
  for (const item of items) if (item.kind === 'ccard') {
    const card = item.data as unknown as CreditCard, due = card.debt > 0 ? dueState(nextMonthDay(today, card.dueDay), today) : null;
    if (near(due)) out.push({ key: item.id, title: `Trả thẻ ${card.bank} ••${card.last4}`, amount: card.debt, due, tool: 'recurring', kind: 'card' });
  }
  return out.sort((a, b) => a.due.date.localeCompare(b.due.date) || a.title.localeCompare(b.title, 'vi'));
}

/** Khoản chi định kỳ loại hỏi trước khi ghi (tab Tự ghi, ví dụ khoản lặp mỗi tuần): kỳ sắp tới, hoặc kỳ đã qua mà chưa xác nhận.
    Chỉ thẻ Sắp đến hạn ở Ví dùng; loại tự ghi thì không cần nhắc. */
export function recurSoon(items: readonly LifeItem[], today: string, horizon = 7): DueItem[] {
  return of<RecurItem>(items, 'recur').filter(({ data }) => data.active && data.kind === 'expense' && data.mode === 'confirm')
    .map(({ id, data }): DueItem => ({ key: id, title: data.title, amount: data.amount, due: dueState(data.nextDate, today), tool: 'recurring', kind: 'recur', category: data.category as Bill['category'] }))
    .filter(row => row.due.daysLeft <= horizon);
}

export type RepeatEvery = 'week' | 'month' | 'year';
/** Khoản sắp chi lặp lại, thêm từ bảng Khoản sắp chi: mỗi tháng là một hóa đơn, mỗi năm là một đăng ký trả theo năm, mỗi tuần là khoản định kỳ hỏi
    trước khi ghi. Ngày đã chọn là kỳ đầu tiên; kỳ đầu rơi vào tháng sau thì hóa đơn tháng này coi như xong, không báo quá hạn. */
export function repeatChanges({ title, amount, day, every }: { title: string; amount: number; day: string; every: RepeatEvery }, category: Bill['category'], today: string): LifeChange[] {
  const name = title.trim().slice(0, 60);
  if (every === 'month') return newBill({ name, amount, dueDay: Number(day.slice(8, 10)), category, note: '', payeeName: '', payeeBank: '', payeeAccount: '', payeeContent: '' }, today, monthOfDay(day) > monthOfDay(today));
  if (every === 'year') return [subChange(null, { name, kind: 'service', amount, cycle: 'yearly', nextRenewal: day, category, note: '', status: 'active', trialEnd: null, registrar: '', autoRenew: false })];
  const weekly: RecurItem = { kind: 'expense', title: title.trim().slice(0, 80), amount, category, note: '', frequency: 'weekly', dayOfMonth: null, weekday: new Date(day + 'T00:00:00Z').getUTCDay(), nextDate: day, mode: 'confirm', active: true, lastDate: null };
  return [{ id: rid('rc'), kind: 'recur', day: null, data: weekly as unknown as Record<string, unknown> }];
}

const byDue = (a: BillView, b: BillView) => Number(!!a.payment) - Number(!!b.payment) || a.due.date.localeCompare(b.due.date) || a.bill.name.localeCompare(b.bill.name, 'vi');
export const PLATFORM_LABELS: Record<Installment['platform'], string> = { spaylater: 'SPayLater', ewallet: 'Ví trả sau', credit: 'Thẻ tín dụng', app: 'App cho vay', store: 'Cửa hàng', other: 'Khác' };
