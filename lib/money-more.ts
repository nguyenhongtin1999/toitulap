// Tiền bổ sung trong Ví tự lập: ngày không chi, thử thách 52 tuần, tài sản ròng, đầu tư,
// kế hoạch hưu trí, thu nhập phụ & ca làm thêm, ngân sách sự kiện. Ported from the package;
// every figure is worked out from what the person typed, nothing is fetched or advised.
import type { Asset, Challenge52, Debt, EventBudget, EventItem, Expense, Income, Investment, InvestValue, LifeChange, LifeItem, NetWorthSnapshot, RetireProfile, SavingsJar, ShiftSettlement, SideSource, WorkPlace, WorkShift } from './life-spaces.ts';
import { addDays } from './health-records.ts';

const of = <T>(items: readonly LifeItem[], kind: string) => items.filter(item => item.kind === kind).map(item => ({ id: item.id, day: item.day, data: item.data as unknown as T }));
const rid = (prefix: string, n = 12) => prefix + Array.from(crypto.getRandomValues(new Uint8Array(n)), b => (b % 36).toString(36)).join('');
const compact = (day: string) => day.replace(/-/g, '');
const daysBetween = (from: string, to: string) => Math.round((Date.parse(to + 'T00:00:00Z') - Date.parse(from + 'T00:00:00Z')) / 86400000);
const put = <T>(id: string, kind: string, day: string | null, data: T): LifeChange => ({ id, kind, day, data: data as unknown as Record<string, unknown> });
export const mondayOf = (day: string) => addDays(day, -((new Date(day + 'T00:00:00Z').getUTCDay() + 6) % 7));

// ---------- Ngày không chi tiêu ----------
export const noSpendId = (day: string) => `ns-${compact(day)}`;
export function toggleNoSpend(items: readonly LifeItem[], day: string): LifeChange {
  return items.some(i => i.id === noSpendId(day)) ? { id: noSpendId(day), deleted: true } : put(noSpendId(day), 'nospend', day, { note: '' });
}
export function noSpendView(items: readonly LifeItem[], today: string) {
  const days = new Set(of<unknown>(items, 'nospend').map(r => r.day!));
  const spentDays = new Map<string, number>();
  for (const e of of<Expense>(items, 'expense')) spentDays.set(e.day!, (spentDays.get(e.day!) ?? 0) + 1);
  let streak = 0;
  for (let d = days.has(today) ? today : addDays(today, -1); days.has(d); d = addDays(d, -1)) streak++;
  let best = 0;
  for (const d of days) { if (days.has(addDays(d, -1))) continue; let run = 0; for (let x = d; days.has(x); x = addDays(x, 1)) run++; best = Math.max(best, run); }
  const month = today.slice(0, 7);
  return { marked: days, streak, best, total: days.size, thisMonth: [...days].filter(d => d.startsWith(month)).length, todayMarked: days.has(today), spentToday: spentDays.get(today) ?? 0, spentOn: (day: string) => spentDays.get(day) ?? 0 };
}

// ---------- Thử thách 52 tuần ----------
export const weekAmount = (c: Pick<Challenge52, 'mode' | 'base'>, week: number) => c.base * (c.mode === 'asc' ? week : 53 - week);
export const c52Target = (base: number) => base * 1378; // 1 + 2 + … + 52
export function c52View(id: string, c: Challenge52, today: string) {
  const saved = c.marked.reduce((s, w) => s + weekAmount(c, w), 0), target = c52Target(c.base);
  const current = Math.min(53, Math.max(0, Math.floor(daysBetween(c.startDate, today) / 7) + 1));
  const behind = Array.from({ length: Math.min(52, current) }, (_, i) => i + 1).filter(w => !c.marked.includes(w));
  const next = Array.from({ length: 52 }, (_, i) => i + 1).find(w => !c.marked.includes(w)) ?? null;
  return { id, c, saved, target, progress: Math.round(saved / target * 1000) / 10, current, behind, next, done: c.marked.length === 52, endDate: addDays(c.startDate, 52 * 7 - 1) };
}
export const c52Views = (items: readonly LifeItem[], today: string) => of<Challenge52>(items, 'c52').map(r => c52View(r.id, r.data, today)).sort((a, b) => Number(a.done) - Number(b.done) || b.c.startDate.localeCompare(a.c.startDate));
export const newC52 = (c: Challenge52): LifeChange => put(rid('c52-', 10), 'c52', null, c);
export const c52Change = (id: string, c: Challenge52): LifeChange => put(id, 'c52', null, c);
// Marking a week can also move the same amount into the linked jar (and back when unmarked).
export function markWeek(items: readonly LifeItem[], id: string, c: Challenge52, week: number): LifeChange[] {
  const on = !c.marked.includes(week);
  const changes: LifeChange[] = [put(id, 'c52', null, { ...c, marked: on ? [...c.marked, week].sort((a, b) => a - b) : c.marked.filter(w => w !== week) })];
  const jar = c.autoRecord && c.jarId ? items.find(i => i.id === c.jarId && i.kind === 'jar') : null;
  if (jar) { const j = jar.data as unknown as SavingsJar; changes.push(put(jar.id, 'jar', null, { ...j, saved: Math.max(0, j.saved + (on ? 1 : -1) * weekAmount(c, week)) })); }
  return changes;
}

// ---------- Đầu tư ----------
export const INVEST_LABELS = { savings: 'Gửi tiết kiệm', gold: 'Vàng', stocks: 'Chứng khoán', fund: 'Quỹ', other: 'Khác' } as const;
export const ASSET_LABELS = { cash: 'Tiền mặt', bank: 'Tài khoản ngân hàng', gold: 'Vàng, trang sức', vehicle: 'Xe', property: 'Nhà, đất', other: 'Khác' } as const;
export const investValueId = (investId: string, day: string) => `vv-${investId}-${compact(day)}`;
export function investViews(items: readonly LifeItem[], today: string) {
  const values = of<InvestValue>(items, 'investvalue');
  return of<Investment>(items, 'invest').map(({ id, data }) => {
    const history = values.filter(v => v.data.investId === id).map(v => ({ day: v.day!, value: v.data.value })).sort((a, b) => a.day.localeCompare(b.day));
    const value = data.status === 'closed' ? data.closedValue ?? 0 : history.at(-1)?.value ?? data.principal;
    const gain = value - data.principal;
    const maturityIn = data.status === 'active' && data.maturityDate ? daysBetween(today, data.maturityDate) : null;
    return { id, inv: data, history, value, gain, gainPct: data.principal ? Math.round(gain / data.principal * 1000) / 10 : null, maturityIn, updated: history.at(-1)?.day ?? data.startDate };
  }).sort((a, b) => Number(a.inv.status === 'closed') - Number(b.inv.status === 'closed') || (a.maturityIn ?? 9999) - (b.maturityIn ?? 9999) || b.value - a.value);
}
export const investChange = (id: string | null, inv: Investment): LifeChange => put(id ?? rid('v'), 'invest', null, inv);
export const investValueChange = (investId: string, day: string, value: number): LifeChange => put(investValueId(investId, day), 'investvalue', day, { investId, value });
export const deleteInvest = (items: readonly LifeItem[], id: string): LifeChange[] => [{ id, deleted: true }, ...of<InvestValue>(items, 'investvalue').filter(v => v.data.investId === id).map(v => ({ id: v.id, deleted: true as const }))];
export function addMonths(day: string, months: number) {
  const [y = 1970, m = 1, d = 1] = day.split('-').map(Number), last = new Date(Date.UTC(y, m - 1 + months + 1, 0)).getUTCDate();
  return new Date(Date.UTC(y, m - 1 + months, Math.min(d, last))).toISOString().slice(0, 10);
}
// Gia hạn sổ tiết kiệm: đẩy ngày đáo hạn thêm đúng một kỳ hạn.
export const renewSaving = (id: string, inv: Investment): LifeChange | null => inv.maturityDate && inv.termMonths ? investChange(id, { ...inv, maturityDate: addMonths(inv.maturityDate, inv.termMonths) }) : null;

// ---------- Tài sản ròng ----------
export function netWorth(items: readonly LifeItem[], today: string): NetWorthSnapshot {
  const jars = of<SavingsJar>(items, 'jar').reduce((s, j) => s + j.data.saved, 0);
  const assets = of<Asset>(items, 'asset').reduce((s, a) => s + a.data.amount, 0);
  const investments = investViews(items, today).filter(v => v.inv.status === 'active').reduce((s, v) => s + v.value, 0);
  const debts = of<Debt>(items, 'debt').filter(d => d.data.kind === 'owe').reduce((s, d) => s + Math.max(0, d.data.total - d.data.payments.reduce((x, p) => x + p.amount, 0)), 0);
  return { jars, assets, investments, debts, net: jars + assets + investments - debts };
}
export const snapshotChange = (month: string, nw: NetWorthSnapshot): LifeChange => put(`nw-${month.replace('-', '')}`, 'networth', null, nw);
export const snapshots = (items: readonly LifeItem[]) => of<NetWorthSnapshot>(items, 'networth').map(s => ({ month: `${s.id.slice(3, 7)}-${s.id.slice(7, 9)}`, ...s.data })).sort((a, b) => a.month.localeCompare(b.month));
export const assetChange = (id: string | null, asset: Asset): LifeChange => put(id ?? rid('n'), 'asset', null, asset);

// ---------- Kế hoạch hưu trí ----------
// Luật Bảo hiểm xã hội 2024 (số 41/2024/QH15, Điều 66, BHXH bắt buộc): nữ 45% ứng với 15 năm,
// mỗi năm thêm 2%; nam từ 15 đến dưới 20 năm là 40% cộng 1% mỗi năm, từ 20 năm là 45% cộng 2%
// mỗi năm; tối đa 75%. Cần tối thiểu 15 năm đóng để hưởng lương hưu hằng tháng.
export function pensionRate(gender: RetireProfile['gender'], years: number) {
  if (years < 15) return 0;
  const rate = gender === 'female' ? 45 + (years - 15) * 2 : years < 20 ? 40 + (years - 15) : 45 + (years - 20) * 2;
  return Math.min(75, Math.round(rate * 10) / 10);
}
export const RETIRE_DEFAULT_AGE = { male: 62, female: 60 } as const;
export function retirementPlan(p: RetireProfile, today: string, saved: number) {
  const year = Number(today.slice(0, 4)), age = Math.max(0, year - p.birthYear);
  const yearsTo = p.retirementAge - age, reached = yearsTo <= 0;
  const totalYears = Math.round((p.yearsContributed + (p.stillContributing && !reached ? yearsTo : 0)) * 2) / 2;
  const eligible = totalYears >= 15, rate = pensionRate(p.gender, totalYears);
  const pension = eligible ? Math.round(p.avgSalary * rate / 100) : 0;
  const gap = Math.max(0, p.desiredMonthly - pension);
  const gapTotal = gap * 12 * 20; // rút dần trong 20 năm sau hưu, chưa tính lãi và trượt giá
  const remaining = Math.max(0, gapTotal - saved), months = Math.max(0, yearsTo * 12);
  return { age, retireYear: p.birthYear + p.retirementAge, yearsTo, reached, totalYears, eligible, rate, pension, cover: p.desiredMonthly ? Math.round(pension / p.desiredMonthly * 100) : null, gap, gapTotal, saved, remaining, perMonth: months ? Math.ceil(remaining / months / 1000) * 1000 : null, progress: gapTotal ? Math.min(100, Math.round(saved / gapTotal * 100)) : 100 };
}
export const retireChange = (p: RetireProfile): LifeChange => put('rt-profile', 'retire', null, p);

// ---------- Thu nhập phụ & ca làm thêm ----------
export const SIDE_LABELS = { freelance: 'Làm tự do', sales: 'Bán hàng', content: 'Sáng tạo nội dung', tutor: 'Gia sư, dạy thêm', other: 'Khác' } as const;
const minutesOf = (clock: string) => Number(clock.slice(0, 2)) * 60 + Number(clock.slice(3, 5));
export const shiftMinutes = (s: Pick<WorkShift, 'start' | 'end'>) => (minutesOf(s.end) - minutesOf(s.start) + 1440) % 1440 || 1440;
export const shiftPay = (s: Pick<WorkShift, 'start' | 'end' | 'rate' | 'bonus'>) => Math.round(shiftMinutes(s) / 60 * s.rate) + s.bonus;
export const sideChange = (id: string | null, side: SideSource): LifeChange => put(id ?? rid('o'), 'side', null, side);
export const placeChange = (id: string | null, place: WorkPlace): LifeChange => put(id ?? rid('p'), 'place', null, place);
export const shiftChange = (id: string | null, day: string, shift: WorkShift): LifeChange => put(id ?? rid('f'), 'shift', day, shift);
export const settleId = (placeId: string, month: string) => `st-${placeId}-${month.replace('-', '')}`;
export function shiftMonth(items: readonly LifeItem[], month: string) {
  const settled = new Map(of<ShiftSettlement>(items, 'settle').map(s => [s.id, s.data]));
  const places = new Map(of<WorkPlace>(items, 'place').map(p => [p.id, p.data]));
  const rows = of<WorkShift>(items, 'shift').filter(s => s.day!.startsWith(month)).map(s => ({ id: s.id, day: s.day!, shift: { ...s.data, /* Nơi làm đổi tên thì các ca cũ hiện tên mới; nơi đã xoá thì giữ tên lúc ghi ca. */ placeName: places.get(s.data.placeId)?.name ?? s.data.placeName }, minutes: shiftMinutes(s.data), pay: shiftPay(s.data) })).sort((a, b) => b.day.localeCompare(a.day) || b.shift.start.localeCompare(a.shift.start));
  const byPlace = new Map<string, { placeId: string; name: string; minutes: number; pay: number; count: number }>();
  for (const r of rows) { const p = byPlace.get(r.shift.placeId) ?? { placeId: r.shift.placeId, name: places.get(r.shift.placeId)?.name ?? r.shift.placeName, minutes: 0, pay: 0, count: 0 }; p.minutes += r.minutes; p.pay += r.pay; p.count++; byPlace.set(r.shift.placeId, p); }
  return { rows, places: [...byPlace.values()].map(p => ({ ...p, settled: settled.get(settleId(p.placeId, month)) ?? null })), minutes: rows.reduce((s, r) => s + r.minutes, 0), pay: rows.reduce((s, r) => s + r.pay, 0) };
}
// "Chốt thành khoản thu": the month's pay for one place becomes one income in the ledger.
export function settleMonth(placeId: string, place: WorkPlace | undefined, name: string, month: string, amount: number, day: string): LifeChange[] {
  const incomeId = rid('i');
  return [put(incomeId, 'income', day, { amount, source: 'Làm thêm', note: `Ca làm tháng ${Number(month.slice(5))}/${month.slice(0, 4)} · ${name}`, ...(place?.sideId ? { sideId: place.sideId } : {}) } satisfies Income), put(settleId(placeId, month), 'settle', null, { incomeId, amount } satisfies ShiftSettlement)];
}
/** Khoản thu do chốt lương ghi ra vừa được sửa hoặc xoá ở Thu chi: phần đã chốt đổi theo số mới, hoặc mở lại để chốt lần nữa. */
export const followIncome = (items: readonly LifeItem[], incomeId: string, amount: number | null): LifeChange[] => items.filter(i => i.kind === 'settle' && (i.data as unknown as ShiftSettlement).incomeId === incomeId).map(i => amount === null ? { id: i.id, deleted: true as const } : put(i.id, 'settle', null, { incomeId, amount } satisfies ShiftSettlement));
export const unsettleMonth = (placeId: string, month: string, s: ShiftSettlement): LifeChange[] => [{ id: s.incomeId, deleted: true }, { id: settleId(placeId, month), deleted: true }];
export function sideViews(items: readonly LifeItem[], today: string) {
  const month = today.slice(0, 7), year = today.slice(0, 4);
  const incomes = of<Income>(items, 'income').filter(i => i.data.sideId);
  return of<SideSource>(items, 'side').map(({ id, data }) => {
    const mine = incomes.filter(i => i.data.sideId === id);
    const monthTotal = mine.filter(i => i.day!.startsWith(month)).reduce((s, i) => s + i.data.amount, 0);
    const yearTotal = mine.filter(i => i.day!.startsWith(year)).reduce((s, i) => s + i.data.amount, 0);
    // 3 tháng gần nhất để thấy nguồn nào đều, nguồn nào thất thường.
    const last3 = [0, 1, 2].map(k => { const m = new Date(Date.UTC(Number(year), Number(month.slice(5)) - 1 - k, 1)).toISOString().slice(0, 7); return mine.filter(i => i.day!.startsWith(m)).reduce((s, i) => s + i.data.amount, 0); });
    return { id, side: data, monthTotal, yearTotal, last3, count: mine.length };
  }).sort((a, b) => b.yearTotal - a.yearTotal || a.side.name.localeCompare(b.side.name, 'vi'));
}

// ---------- Ngân sách sự kiện ----------
export const eventChange = (id: string | null, ev: EventBudget): LifeChange => put(id ?? rid('e'), 'event', null, ev);
export const eventItemChange = (eventId: string, id: string | null, item: Omit<EventItem, 'eventId'>): LifeChange => put(id ?? `ei-${eventId}-${rid('', 6)}`, 'eventitem', null, { ...item, eventId });
export function eventViews(items: readonly LifeItem[], today: string) {
  const expenses = of<Expense>(items, 'expense').filter(e => e.data.eventId);
  const lines = of<EventItem>(items, 'eventitem');
  return of<EventBudget>(items, 'event').map(({ id, data }) => {
    const mine = expenses.filter(e => e.data.eventId === id);
    const rows = lines.filter(l => l.data.eventId === id).sort((a, b) => a.data.sort - b.data.sort || a.data.name.localeCompare(b.data.name, 'vi')).map(l => {
      const spent = mine.filter(e => e.data.eventItemId === l.id).reduce((s, e) => s + e.data.amount, 0);
      return { id: l.id, item: l.data, spent, over: l.data.planned > 0 && spent > l.data.planned };
    });
    const loose = mine.filter(e => !e.data.eventItemId || !rows.some(r => r.id === e.data.eventItemId)).reduce((s, e) => s + e.data.amount, 0);
    const planned = rows.reduce((s, r) => s + r.item.planned, 0), spent = mine.reduce((s, e) => s + e.data.amount, 0);
    return { id, ev: data, rows, loose, planned, spent, left: planned - spent, expenses: mine.map(e => ({ id: e.id, day: e.day!, data: e.data })).sort((a, b) => b.day.localeCompare(a.day)), daysTo: data.eventDate ? daysBetween(today, data.eventDate) : null };
  }).sort((a, b) => Number(a.ev.closed) - Number(b.ev.closed) || (a.ev.eventDate ?? '9999').localeCompare(b.ev.eventDate ?? '9999'));
}
const withoutLink = (e: Expense): Expense => { const { eventId: _e, eventItemId: _i, ...rest } = e; void _e; void _i; return rest; };
export const linkExpense = (id: string, day: string, e: Expense, eventId: string | null, itemId: string | null = null): LifeChange =>
  put(id, 'expense', day, eventId ? { ...withoutLink(e), eventId, ...(itemId ? { eventItemId: itemId } : {}) } : withoutLink(e));
// Deleting an event keeps the expenses in the ledger and only drops their link.
export function deleteEvent(items: readonly LifeItem[], id: string): LifeChange[] {
  return [{ id, deleted: true }, ...of<EventItem>(items, 'eventitem').filter(l => l.data.eventId === id).map(l => ({ id: l.id, deleted: true as const })),
    ...of<Expense>(items, 'expense').filter(e => e.data.eventId === id).map(e => linkExpense(e.id, e.day!, e.data, null))];
}
export function deleteEventItem(items: readonly LifeItem[], eventId: string, itemId: string): LifeChange[] {
  return [{ id: itemId, deleted: true }, ...of<Expense>(items, 'expense').filter(e => e.data.eventItemId === itemId).map(e => linkExpense(e.id, e.day!, e.data, eventId))];
}
export const EVENT_IDEAS: [string, string[]][] = [['Tết', ['Quà biếu', 'Lì xì', 'Đồ ăn Tết', 'Về quê', 'Sắm sửa']], ['Đám cưới bạn', ['Phong bì', 'Trang phục', 'Đi lại']], ['Sinh nhật', ['Quà', 'Bánh', 'Ăn uống']], ['Chuyến đi', ['Vé', 'Chỗ ở', 'Ăn uống', 'Vui chơi']]];
export const recentExpenses = (items: readonly LifeItem[], today: string, days = 45) => of<Expense>(items, 'expense').filter(e => e.day! >= addDays(today, -days)).map(e => ({ id: e.id, day: e.day!, data: e.data })).sort((a, b) => b.day.localeCompare(a.day));
