// Kế hoạch tiền (ported from the package's recurring_items, getRunway, getCashflowForecast and
// getMoneyYear): thu/chi định kỳ tự ghi, đường băng tài chính, dự báo 30 ngày với số tiền an toàn
// chi mỗi ngày, và lịch tiền 12 tháng tới. Every figure comes from what the person typed; the
// balance is the cash and bank accounts in Tài sản ròng, so there is one place to update it.
import type { Asset, Bill, BillPayment, Debt, EventBudget, EventItem, Expense, LifeChange, LifeItem, Lease, Policy, RecurItem, RunwaySettings, SavingsJar, Subscription, Vehicle, VehiclePaper } from './life-spaces.ts';
import { checkLifeChange } from './life-spaces.ts';
import { addDays } from './health-records.ts';
import { installmentDue, installmentViews } from './commitments.ts';
import { investViews } from './money-more.ts';

type Row<T> = { id: string; day: string | null; data: T };
const of = <T>(items: readonly LifeItem[] | undefined, kind: string): Row<T>[] => (items ?? []).filter(i => i.kind === kind).map(i => ({ id: i.id, day: i.day, data: i.data as unknown as T }));
const rid = (prefix: string) => prefix + Array.from(crypto.getRandomValues(new Uint8Array(12)), b => (b % 36).toString(36)).join('');
const compact = (day: string) => day.replace(/-/g, '');
const ymd = (y: number, m0: number, d: number) => new Date(Date.UTC(y, m0, d)).toISOString().slice(0, 10);
const monthAdd = (month: string, n: number) => ymd(Number(month.slice(0, 4)), Number(month.slice(5, 7)) - 1 + n, 1).slice(0, 7);
const daysIn = (month: string) => new Date(Date.UTC(Number(month.slice(0, 4)), Number(month.slice(5, 7)), 0)).getUTCDate();
const onDay = (month: string, dom: number) => `${month}-${String(Math.min(Math.max(1, dom), daysIn(month))).padStart(2, '0')}`;
const round1 = (v: number) => Math.round(v * 10) / 10;
export const vndText = (n: number) => n.toLocaleString('vi-VN') + ' đ';

// ---------------------------------------------------------------- Thu/chi định kỳ tự ghi
export type RecurRow = { id: string; r: RecurItem };
export const recurRows = (items: readonly LifeItem[]): RecurRow[] => of<RecurItem>(items, 'recur').map(x => ({ id: x.id, r: x.data }))
  .sort((a, b) => Number(b.r.active) - Number(a.r.active) || a.r.nextDate.localeCompare(b.r.nextDate) || a.r.title.localeCompare(b.r.title, 'vi'));
export const recurChange = (id: string | null, r: RecurItem): LifeChange => ({ id: id ?? rid('rc'), kind: 'recur', day: null, data: r as unknown as Record<string, unknown> });
export function advanceRecur(date: string, r: Pick<RecurItem, 'frequency' | 'dayOfMonth'>) {
  return r.frequency === 'weekly' ? addDays(date, 7) : onDay(monthAdd(date.slice(0, 7), 1), r.dayOfMonth ?? Number(date.slice(8, 10)));
}
// First date on or after `from` that the item falls on.
export function firstRecurDate(from: string, r: Pick<RecurItem, 'frequency' | 'dayOfMonth' | 'weekday'>) {
  if (r.frequency === 'weekly') { const wd = new Date(from + 'T00:00:00Z').getUTCDay(); return addDays(from, ((r.weekday ?? wd) - wd + 7) % 7); }
  const here = onDay(from.slice(0, 7), r.dayOfMonth ?? 1);
  return here >= from ? here : onDay(monthAdd(from.slice(0, 7), 1), r.dayOfMonth ?? 1);
}
// The entry an occurrence turns into. Its id is fixed by item and date, so recording the same
// occurrence twice (two devices, a retry) never makes a second entry.
export const recurEntryId = (id: string, date: string, kind: RecurItem['kind']) => `${kind === 'income' ? 'i' : 'x'}r${id.slice(2, 14)}${compact(date)}`;
export const GENERATED_ENTRY = /^[xi]r[a-z0-9]{10,12}\d{8}$/;
function entryFor(row: RecurRow, date: string): LifeChange {
  const note = (`Định kỳ: ${row.r.title}` + (row.r.note ? ` · ${row.r.note}` : '')).slice(0, 200);
  return row.r.kind === 'income'
    ? { id: recurEntryId(row.id, date, 'income'), kind: 'income', day: date, data: { amount: row.r.amount, source: row.r.category, note } }
    : { id: recurEntryId(row.id, date, 'expense'), kind: 'expense', day: date, data: { amount: row.r.amount, category: row.r.category, note, method: null, emotion: null } };
}
// Dates from nextDate up to today that are due (at most 60, like the package).
export function dueDates(r: RecurItem, today: string) {
  const out: string[] = [];
  for (let d = r.nextDate; d <= today && out.length < 60; d = advanceRecur(d, r)) out.push(d);
  return out;
}
// Auto items: record every due occurrence and move nextDate on. Confirm items wait in `pending`.
export function processRecurring(items: readonly LifeItem[], today: string) {
  const changes: LifeChange[] = [], pending: { row: RecurRow; dates: string[] }[] = [];
  let recorded = 0;
  for (const row of recurRows(items)) {
    if (!row.r.active) continue;
    const dates = dueDates(row.r, today);
    if (!dates.length) continue;
    if (row.r.mode === 'confirm') { pending.push({ row, dates }); continue; }
    for (const d of dates) changes.push(entryFor(row, d));
    recorded += dates.length;
    changes.push(recurChange(row.id, { ...row.r, nextDate: advanceRecur(dates[dates.length - 1], row.r), lastDate: dates[dates.length - 1] }));
  }
  return { changes, recorded, pending };
}
// One waiting occurrence: record it (or skip it) and move on to the next date.
export function settleOccurrence(row: RecurRow, record: boolean): LifeChange[] {
  const date = row.r.nextDate, next = recurChange(row.id, { ...row.r, nextDate: advanceRecur(date, row.r), lastDate: record ? date : row.r.lastDate });
  return record ? [entryFor(row, date), next] : [next];
}
export const recurMonthly = (r: RecurItem) => r.frequency === 'weekly' ? Math.round(r.amount * 52 / 12) : r.amount;
export const WEEKDAY_LABELS = ['Chủ nhật', 'Thứ hai', 'Thứ ba', 'Thứ tư', 'Thứ năm', 'Thứ sáu', 'Thứ bảy'];
export const recurWhen = (r: RecurItem) => r.frequency === 'weekly' ? `${WEEKDAY_LABELS[r.weekday ?? 0]} hằng tuần` : `Ngày ${r.dayOfMonth} hằng tháng`;
export function checkRecurChanges(changes: readonly LifeChange[]) {
  for (const c of changes) { const r = checkLifeChange('money', c); if (!r.ok) return r.reason; }
  return null;
}

// ---------------------------------------------------------------- Chi phí sống & đường băng
// Chi phí sống một tháng: mọi khoản chi đã ghi cộng hóa đơn tháng đó chưa đánh dấu trả (bill paid
// with a linked expense is already in the expenses; one paid without an expense adds its amount).
export function monthCost(items: readonly LifeItem[], month: string) {
  const expenses = of<Expense>(items, 'expense').filter(e => e.day?.startsWith(month)).reduce((s, e) => s + e.data.amount, 0);
  const pays = new Map(of<BillPayment>(items, 'billpay').filter(p => p.data.month === month).map(p => [p.data.billId, p.data]));
  const bills = of<Bill>(items, 'bill').reduce((s, b) => { const pay = pays.get(b.id); return s + (pay ? (pay.expenseId ? 0 : pay.amount) : b.data.amount); }, 0);
  return { month, expenses, bills, total: expenses + bills, dailyCost: Math.round((expenses + bills) / daysIn(month)) };
}
// Trung bình chi phí một ngày của 3 tháng trọn vẹn gần nhất có dữ liệu; không có thì dùng tháng này.
export function costBasis(items: readonly LifeItem[], today: string) {
  const month = today.slice(0, 7), used = [1, 2, 3].map(i => monthCost(items, monthAdd(month, -i))).filter(m => m.total > 0);
  if (used.length) { const daily = Math.round(used.reduce((s, m) => s + m.dailyCost, 0) / used.length); return { dailyCost: daily, monthlyCost: daily * 30, months: used.map(m => m.month) }; }
  const cur = monthCost(items, month);
  return { dailyCost: cur.dailyCost, monthlyCost: cur.dailyCost * 30, months: cur.total ? [month] : [] };
}
export const RUNWAY_DEFAULTS: RunwaySettings = { factor: 100, cutPercent: 20, goalMonths: 6 };
export const runwaySettings = (items: readonly LifeItem[]): RunwaySettings => (items.find(i => i.id === 'rw-settings')?.data as unknown as RunwaySettings | undefined) ?? RUNWAY_DEFAULTS;
export const runwaySettingsChange = (s: RunwaySettings): LifeChange => ({ id: 'rw-settings', kind: 'runway', day: null, data: s as unknown as Record<string, unknown> });
export const runwaySnapChange = (month: string, months: number): LifeChange => ({ id: `rw-${month.replace('-', '')}`, kind: 'runwaysnap', day: null, data: { months } });
export const runwayHistory = (items: readonly LifeItem[]) => of<{ months: number }>(items, 'runwaysnap').map(s => ({ month: `${s.id.slice(3, 7)}-${s.id.slice(7, 9)}`, months: s.data.months })).sort((a, b) => a.month.localeCompare(b.month)).slice(-24);
// Tiền dùng được ngay: các mục Tiền mặt và Tài khoản ngân hàng trong Tài sản ròng.
export const liquidAssets = (items: readonly LifeItem[]) => of<Asset>(items, 'asset').filter(a => a.data.kind === 'cash' || a.data.kind === 'bank').map(a => ({ id: a.id, a: a.data }));
export function runwayView(items: readonly LifeItem[], today: string) {
  const settings = runwaySettings(items), basis = costBasis(items, today), liquid = liquidAssets(items);
  const cash = liquid.reduce((s, x) => s + x.a.amount, 0), jars = of<SavingsJar>(items, 'jar').reduce((s, j) => s + j.data.saved, 0);
  const invest = investViews(items, today).filter(v => v.inv.status === 'active').reduce((s, v) => s + v.value, 0), investCounted = Math.round(invest * settings.factor / 100);
  const buffer = cash + jars + investCounted, d = basis.dailyCost;
  const months = d > 0 ? round1(buffer / (d * 30)) : null, days = d > 0 ? Math.floor(buffer / d) : null;
  const cutDaily = d * (100 - settings.cutPercent) / 100, cutMonths = cutDaily > 0 ? round1(buffer / (cutDaily * 30)) : null, cutDays = cutDaily > 0 ? Math.floor(buffer / cutDaily) : null;
  const goalTarget = d > 0 ? Math.round(settings.goalMonths * basis.monthlyCost) : null, shortfall = goalTarget !== null ? Math.max(0, goalTarget - buffer) : 0;
  return {
    settings, basis, hasCash: liquid.length > 0, cash, jars, invest, investCounted, buffer, months, days, until: days !== null ? addDays(today, days) : null,
    cut: { monthlyCost: Math.round(basis.monthlyCost * (100 - settings.cutPercent) / 100), months: cutMonths, extra: months !== null && cutMonths !== null ? round1(cutMonths - months) : null, until: cutDays !== null ? addDays(today, cutDays) : null },
    goal: { months: settings.goalMonths, target: goalTarget, shortfall, perMonth: shortfall ? Math.ceil(shortfall / 12) : 0, reached: months !== null && months >= settings.goalMonths },
    history: runwayHistory(items),
  };
}
// Words for the runway number, from "chưa có đệm" up to a long runway.
export function runwayNote(months: number | null) {
  if (months === null) return 'Ghi chi tiêu vài tuần để app tính được chi phí sống mỗi tháng.';
  if (months < 1) return 'Khoản đệm chưa đủ một tháng sống. Bắt đầu từ mục tiêu nhỏ: đủ một tháng.';
  if (months < 3) return 'Đủ cho vài tháng. Nhiều người đặt mốc 3–6 tháng chi phí sống cho quỹ dự phòng.';
  if (months < 6) return 'Khoản đệm khá vững. Mốc 6 tháng giúp yên tâm hơn nếu thu nhập gián đoạn.';
  return 'Đường băng dài: đủ thời gian để tìm việc mới hay nghỉ ngơi khi cần.';
}

// ---------------------------------------------------------------- Dự báo 30 ngày & số an toàn chi
type Flow = { label: string; amount: number; kind: 'in' | 'out' };
export function cashForecast(items: readonly LifeItem[], today: string) {
  const liquid = liquidAssets(items), start = liquid.reduce((s, x) => s + x.a.amount, 0), end = addDays(today, 29);
  // Chi thường ngày: 30 ngày qua, bỏ các khoản do trả hóa đơn hay định kỳ sinh ra (đã tính riêng theo lịch).
  const fromBills = new Set(of<BillPayment>(items, 'billpay').map(p => p.data.expenseId).filter(Boolean));
  const recent = of<Expense>(items, 'expense').filter(e => e.day! >= addDays(today, -29) && e.day! <= today && !fromBills.has(e.id) && !GENERATED_ENTRY.test(e.id));
  const avgDaily = Math.round(recent.reduce((s, e) => s + e.data.amount, 0) / 30);
  const flows = new Map<string, Flow[]>();
  const add = (day: string, f: Flow) => { const d = day < today ? today : day; if (d > end) return; flows.set(d, [...(flows.get(d) ?? []), f]); };
  for (const row of recurRows(items)) if (row.r.active) for (let d = row.r.nextDate, n = 0; d <= end && n < 40; d = advanceRecur(d, row.r), n++) add(d, { label: row.r.title, amount: row.r.amount, kind: row.r.kind === 'income' ? 'in' : 'out' });
  const paid = new Set(of<BillPayment>(items, 'billpay').map(p => `${p.data.billId}:${p.data.month}`));
  for (const b of of<Bill>(items, 'bill')) for (const m of [today.slice(0, 7), monthAdd(today.slice(0, 7), 1)]) { const due = onDay(m, b.data.dueDay); if (due >= today && !paid.has(`${b.id}:${m}`)) add(due, { label: b.data.name, amount: b.data.amount, kind: 'out' }); }
  for (const v of installmentViews(items, today)) for (let p = v.inst.paidPeriods + 1; p <= v.inst.periods; p++) { const due = installmentDue(v.inst, p); if (due > end) break; add(due, { label: `Trả góp ${v.inst.name}`, amount: v.inst.perPeriod + (v.inst.fee ?? 0), kind: 'out' }); }
  for (const s of of<Subscription>(items, 'sub')) if (s.data.status === 'active' && s.data.nextRenewal >= today && s.data.nextRenewal <= end) add(s.data.nextRenewal, { label: `Gia hạn ${s.data.name}`, amount: s.data.amount, kind: 'out' });
  let balance = start, min = Infinity, minDay: string | null = null, firstNegative: string | null = null, totalIn = 0, totalOut = 0;
  const days = Array.from({ length: 30 }, (_, i) => {
    const day = addDays(today, i), list = flows.get(day) ?? [];
    const inflow = list.filter(f => f.kind === 'in').reduce((s, f) => s + f.amount, 0), out = list.filter(f => f.kind === 'out').reduce((s, f) => s + f.amount, 0);
    balance += inflow - out - avgDaily; totalIn += inflow; totalOut += out;
    if (balance < min) { min = balance; minDay = day; }
    if (balance < 0 && !firstNegative) firstNegative = day;
    return { day, balance, inflow, out, flows: list };
  });
  // Số tiền an toàn chi mỗi ngày tới kỳ thu tiếp theo: mức chi đều s sao cho mọi ngày trước kỳ thu
  // đều không âm (s × (t+1) ≤ số dư + thu − khoản cố định tới ngày t), làm tròn xuống.
  const payday = days.findIndex((d, i) => i > 0 && d.inflow > 0), spanEnd = payday > 0 ? payday - 1 : days.length - 1;
  let cumIn = 0, cumOut = 0, safe = Infinity;
  for (let t = 0; t <= spanEnd; t++) { cumIn += days[t].inflow; cumOut += days[t].out; safe = Math.min(safe, Math.floor((start + cumIn - cumOut) / (t + 1))); }
  return {
    hasBalance: liquid.length > 0, start, avgDaily, days, min: Number.isFinite(min) ? min : start, minDay: minDay as string | null, firstNegative: firstNegative as string | null, totalIn, totalOut,
    safePerDay: Math.max(0, Number.isFinite(safe) ? safe : 0), nextIncome: payday > 0 ? days[payday].day : null, daysToIncome: payday > 0 ? payday : null,
    upcoming: days.flatMap(d => d.flows.map(f => ({ day: d.day, ...f }))).slice(0, 12),
  };
}

// ---------------------------------------------------------------- Lịch tiền cả năm
export type YearEntry = { day: string; label: string; amount: number | null; source: 'bill' | 'recur' | 'sub' | 'installment' | 'policy' | 'vehicle' | 'lease' | 'event' | 'debt' };
export type MoneyYearBooks = { money?: readonly LifeItem[]; papers?: readonly LifeItem[]; garage?: readonly LifeItem[]; home?: readonly LifeItem[] };
const PAPER_NAMES: Record<VehiclePaper['kind'], string> = { inspection: 'Đăng kiểm', roadfee: 'Phí đường bộ', insurance: 'Bảo hiểm xe bắt buộc', license: 'Giấy phép', other: 'Giấy tờ xe' };
export function moneyYear(b: MoneyYearBooks, today: string) {
  const first = today.slice(0, 7), monthsKeys = Array.from({ length: 12 }, (_, i) => monthAdd(first, i)), last = `${monthsKeys[11]}-31`;
  const entries: YearEntry[] = [];
  const push = (day: string, label: string, amount: number | null, source: YearEntry['source']) => { if (day >= today && day <= last) entries.push({ day, label, amount, source }); };
  const monthly = (dom: number, label: string, amount: number | null, source: YearEntry['source']) => { for (const m of monthsKeys) push(onDay(m, dom), label, amount, source); };
  const nextYear = (d: string) => ymd(Number(d.slice(0, 4)) + 1, Number(d.slice(5, 7)) - 1, Number(d.slice(8, 10)));
  const yearly = (from: string, label: string, amount: number | null, source: YearEntry['source']) => {
    let d = from;
    for (let g = 0; d < today && g < 60; g++) d = nextYear(d);
    for (let g = 0; d <= last && g < 3; g++) { push(d, label, amount, source); d = nextYear(d); }
  };
  const money = b.money ?? [];
  const bills = of<Bill>(money, 'bill');
  for (const x of bills) monthly(x.data.dueDay, `Hóa đơn ${x.data.name}`, x.data.amount, 'bill');
  for (const row of recurRows(money)) if (row.r.active && row.r.kind === 'expense') {
    for (let d = row.r.nextDate, n = 0; d <= last && n < 60; d = advanceRecur(d, row.r), n++) push(d < today ? today : d, `Chi định kỳ ${row.r.title}`, row.r.amount, 'recur');
  }
  for (const s of of<Subscription>(money, 'sub')) if (s.data.status === 'active') {
    if (s.data.cycle === 'yearly') yearly(s.data.nextRenewal, `Gia hạn ${s.data.name}`, s.data.amount, 'sub');
    else monthly(Number(s.data.nextRenewal.slice(8, 10)), `Gia hạn ${s.data.name}`, s.data.amount, 'sub');
  }
  for (const v of installmentViews(money, today)) for (let p = v.inst.paidPeriods + 1; p <= v.inst.periods; p++) { const due = installmentDue(v.inst, p); if (due > last) break; push(due < today ? today : due, `Trả góp ${v.inst.name}`, v.inst.perPeriod + (v.inst.fee ?? 0), 'installment'); }
  const planned = new Map<string, number>();
  for (const it of of<EventItem>(money, 'eventitem')) planned.set(it.data.eventId, (planned.get(it.data.eventId) ?? 0) + it.data.planned);
  for (const e of of<EventBudget>(money, 'event')) if (e.data.eventDate && !e.data.closed) push(e.data.eventDate, `Sự kiện ${e.data.name}`, planned.get(e.id) || null, 'event');
  for (const d of of<Debt>(money, 'debt')) if (d.data.kind === 'owe' && d.data.dueDate) { const left = d.data.total - d.data.payments.reduce((s, p) => s + p.amount, 0); if (left > 0) push(d.data.dueDate < today ? today : d.data.dueDate, `Trả nợ ${d.data.counterparty || d.data.title}`, left, 'debt'); }
  for (const p of of<Policy>(b.papers, 'policy')) if (p.data.active && p.data.renewal) yearly(p.data.renewal, `Bảo hiểm ${p.data.company}`, p.data.yearlyFee, 'policy');
  const vehicles = new Map(of<Vehicle>(b.garage, 'vehicle').map(v => [v.id, v.data.name]));
  for (const p of of<VehiclePaper>(b.garage, 'vpaper')) yearly(p.data.expiry, `${PAPER_NAMES[p.data.kind]} ${vehicles.get(p.data.vehicleId) ?? 'xe'}`, p.data.fee, 'vehicle');
  // Tiền thuê từ hợp đồng chỉ tính khi chưa có hóa đơn nhóm Nhà ở, để không cộng hai lần.
  const rentBill = bills.some(x => x.data.category === 'Nhà ở');
  for (const l of of<Lease>(b.home, 'lease')) {
    if (l.data.rent > 0 && !rentBill) monthly(l.data.payDay, `Tiền thuê nhà`, l.data.rent, 'lease');
    if (l.data.endDate) push(l.data.endDate, 'Hợp đồng thuê nhà hết hạn', null, 'lease');
  }
  const months = monthsKeys.map(month => {
    const list = entries.filter(e => e.day.startsWith(month)).sort((a, c) => a.day.localeCompare(c.day) || a.label.localeCompare(c.label, 'vi'));
    return { month, total: list.reduce((s, e) => s + (e.amount ?? 0), 0), unknown: list.filter(e => e.amount === null).length, entries: list };
  });
  const yearTotal = months.reduce((s, m) => s + m.total, 0), avg = yearTotal / 12;
  const heaviest = months.reduce<(typeof months)[number] | null>((h, m) => m.total > (h?.total ?? 0) ? m : h, null);
  const next = months[1];
  return { months, yearTotal, avg: Math.round(avg), unknown: months.reduce((s, m) => s + m.unknown, 0), heaviest, heavyNext: avg > 0 && next.total >= avg * 1.5 ? next : null };
}
export const monthLabel = (month: string) => `Tháng ${Number(month.slice(5, 7))}/${month.slice(0, 4)}`;
