// Giai đoạn 10.2 · Tiền dài hạn và Tết: nhắc cập nhật đầu tư, biến động và phân bổ danh mục, mục tiêu
// tự do tài chính, mô phỏng lãi kép, ước tính thuế TNCN và hạn quyết toán, thưởng Tết, Trung tâm Tết,
// tiết kiệm cho chuyến đi. Ported from the package's investment, FI, compound, IncomeTaxBlock,
// TaxSettlementBlock, getTetBonus and TetHubCard features, with the tax rules updated to 2026.
import { BONUS_KEYS, type BonusApplied, type Debt, type EventBudget, type Expense, type GiftPlan, type Income, type LifeChange, type LifeItem, type SavingsJar, type TetBonus, type TripInfo, type YearChecklist } from './life-spaces.ts';
import { addDebtPayment, debtChange, debtViews, jarChange } from './commitments.ts';
import { shiftMonth, stripVi } from './ledger.ts';
import { lunarToSolar, lunarYearName } from './lunar.ts';
import { investViews, netWorth } from './money-more.ts';
import { addDays, dailyLiving, dayDiff, weekdayOf } from './money-insights.ts';

type Row<T> = { id: string; day: string | null; data: T };
const of = <T>(items: readonly LifeItem[], kind: string): Row<T>[] => items.filter(item => item.kind === kind).map(item => ({ id: item.id, day: item.day, data: item.data as unknown as T }));
const pct1 = (part: number, whole: number) => whole ? Math.round(part / whole * 1000) / 10 : 0;
const pad = (n: number) => String(n).padStart(2, '0');

// ---------- Sổ đầu tư: nhắc cập nhật, biến động tháng, phân bổ theo loại ----------
// Gửi tiết kiệm không cần cập nhật giá trị (lãi đã biết trước), nên không bị nhắc.
export const STALE_DAYS = 30;
export function investExtras(items: readonly LifeItem[], today: string) {
  const views = investViews(items, today).filter(v => v.inv.status === 'active');
  const stale = views.filter(v => v.inv.kind !== 'savings' && dayDiff(v.updated, today) > STALE_DAYS)
    .map(v => ({ id: v.id, name: v.inv.name, updated: v.updated, days: dayDiff(v.updated, today) })).sort((a, b) => b.days - a.days);
  const at = (v: typeof views[number], day: string) => {
    if (v.inv.startDate > day) return null;
    return [...v.history].reverse().find(h => h.day <= day)?.value ?? v.inv.principal;
  };
  const start = today.slice(0, 7) + '-01';
  const startValue = views.reduce((s, v) => s + (at(v, start) ?? 0), 0), currentValue = views.reduce((s, v) => s + (at(v, today) ?? 0), 0);
  const newThisMonth = views.filter(v => v.inv.startDate > start).length;
  const kinds = new Map<string, { kind: string; value: number; count: number }>();
  for (const v of views) { const k = kinds.get(v.inv.kind) ?? { kind: v.inv.kind, value: 0, count: 0 }; k.value += v.value; k.count += 1; kinds.set(v.inv.kind, k); }
  const total = [...kinds.values()].reduce((s, k) => s + k.value, 0);
  const allocation = [...kinds.values()].filter(k => k.value > 0).map(k => ({ ...k, pct: pct1(k.value, total) })).sort((a, b) => b.value - a.value);
  return {
    stale, count: views.length,
    month: { start, startValue, currentValue, diff: currentValue - startValue, diffPct: startValue ? Math.round((currentValue - startValue) / startValue * 1000) / 10 : null, newThisMonth, hasData: views.length > 0 },
    allocation, total, concentrated: allocation.length > 0 && allocation[0]!.pct > 70 && views.length > 1 ? allocation[0]! : null,
  };
}

// ---------- Mục tiêu tự do tài chính (quy tắc 25 lần chi phí một năm) ----------
// Cơ sở: chi phí một ngày sống trung bình của 3 tháng trọn gần nhất có dữ liệu; chưa có thì dùng tháng này.
export function financialFreedom(items: readonly LifeItem[], today: string) {
  const month = today.slice(0, 7);
  const full = [1, 2, 3].map(i => dailyLiving(items, shiftMonth(month, -i), today)).filter(x => !!x?.hasData).map(x => x!.daily);
  const now = dailyLiving(items, month, today);
  const daily = full.length ? Math.round(full.reduce((s, d) => s + d, 0) / full.length / 1000) * 1000 : now?.hasData ? now.daily : null;
  if (!daily) return null;
  const yearly = daily * 365, target = yearly * 25, net = netWorth(items, today).net, remaining = Math.max(0, target - net);
  // Để dành trung bình mỗi tháng = thu − chi của 3 tháng trọn gần nhất có ghi chép.
  const months = [1, 2, 3].map(i => shiftMonth(month, -i)).map(m => {
    const got = of<Income>(items, 'income').filter(r => r.day!.startsWith(m)).reduce((s, r) => s + r.data.amount, 0);
    const spent = of<Expense>(items, 'expense').filter(r => r.day!.startsWith(m)).reduce((s, r) => s + r.data.amount, 0);
    return { got, spent };
  }).filter(m => m.got || m.spent);
  const monthlySaving = months.length ? Math.round(months.reduce((s, m) => s + m.got - m.spent, 0) / months.length) : null;
  const years = remaining && monthlySaving && monthlySaving > 0 ? Math.round(remaining / (monthlySaving * 12) * 10) / 10 : null;
  return { daily, basis: full.length ? `${full.length} tháng trọn gần nhất` : 'tháng này', yearly, target, net, remaining, pct: Math.max(0, Math.min(100, pct1(net, target))), monthlySaving, years, targetYear: years !== null ? Number(today.slice(0, 4)) + Math.ceil(years) : null, reached: net >= target };
}

// ---------- Lãi kép (thuần tính toán, không lưu) ----------
// Lãi gộp hằng tháng; khoản góp thêm vào cuối mỗi tháng; lãi suất giả định không đổi.
export function compound(input: { principal: number; monthly: number; ratePct: number; years: number; goal?: number | null }) {
  const months = Math.max(1, Math.min(40, Math.round(input.years))) * 12, r = Math.max(0, input.ratePct) / 100 / 12;
  let balance = input.principal, contributed = input.principal, goalMonth: number | null = input.goal && input.principal >= input.goal ? 0 : null;
  const rows: { year: number; balance: number; contributed: number; interest: number }[] = [];
  for (let m = 1; m <= months; m++) {
    balance = balance * (1 + r) + input.monthly;
    contributed += input.monthly;
    if (input.goal && goalMonth === null && balance >= input.goal) goalMonth = m;
    if (m % 12 === 0) rows.push({ year: m / 12, balance: Math.round(balance), contributed, interest: Math.round(balance) - contributed });
  }
  const final = Math.round(balance);
  return { final, contributed, interest: final - contributed, rows, goalMonth };
}

// ---------- Thuế thu nhập cá nhân từ tiền lương, tiền công (cá nhân cư trú) ----------
// Luật Thuế TNCN số 109/2025/QH15 (biểu lũy tiến 5 bậc) và Nghị quyết 110/2025/UBTVQH15 (giảm trừ gia
// cảnh), áp dụng từ kỳ tính thuế năm 2026. Mốc theo thu nhập tính thuế mỗi tháng.
export const TAX_BRACKETS: readonly [number, number][] = [[10_000_000, 5], [30_000_000, 10], [60_000_000, 20], [100_000_000, 30], [Infinity, 35]];
export const SELF_DEDUCTION = 15_500_000;
export const DEPENDENT_DEDUCTION = 6_200_000;
/** Lương cao hơn mức này thì phần BHXH và BHYT (9,5%) không tăng thêm: 20 lần mức 2,53 triệu, áp dụng từ 1/7/2026. */
export const INSURANCE_CAP = 50_600_000;
/** Phần bảo hiểm bắt buộc người lao động đóng mỗi tháng: BHXH 8% và BHYT 1,5% tính tới mức trần, cộng BHTN 1%. */
export const insuranceOf = (gross: number) => Math.round((Math.min(gross, INSURANCE_CAP) * 9.5 + gross) / 100);
export function incomeTax(input: { gross: number; dependents: number; insurance: number }) {
  const deduction = SELF_DEDUCTION + Math.max(0, input.dependents) * DEPENDENT_DEDUCTION;
  const taxable = Math.max(0, input.gross - input.insurance - deduction);
  let lower = 0, tax = 0;
  const rows = TAX_BRACKETS.map(([upper, rate], i) => {
    const part = Math.max(0, Math.min(taxable, upper) - lower), amount = Math.round(part * rate / 100);
    const row = { step: i + 1, from: lower, to: upper, rate, part, amount };
    lower = upper; tax += amount;
    return row;
  });
  const net = input.gross - input.insurance - tax;
  return { gross: input.gross, insurance: input.insurance, deduction, taxable, tax, rows, effective: input.gross ? Math.round(tax / input.gross * 1000) / 10 : 0, net, netYear: net * 12, taxYear: tax * 12 };
}

// Ngày nghỉ dùng để dời hạn nộp hồ sơ: cuối tuần, Giỗ Tổ (10/3 âm lịch), 30/4, 1/5, và ngày nghỉ bù khi
// lễ trùng cuối tuần (Bộ luật Lao động 2019). Chỉ dùng cho hạn quyết toán tháng 3 – tháng 5.
function springHolidays(year: number) {
  const fixed = [lunarToSolar(10, 3, year), `${year}-04-30`, `${year}-05-01`].filter((d): d is string => !!d);
  const off = new Set(fixed);
  for (const d of [...fixed].sort()) {
    if (weekdayOf(d) < 5) continue;
    let bu = addDays(d, 1);
    while (weekdayOf(bu) >= 5 || off.has(bu)) bu = addDays(bu, 1);
    off.add(bu);
  }
  return off;
}
export function nextWorkingDay(day: string) {
  const off = springHolidays(Number(day.slice(0, 4)));
  let d = day;
  while (weekdayOf(d) >= 5 || off.has(d)) d = addDays(d, 1);
  return d;
}
// Hạn quyết toán của năm thuế Y (nộp trong năm Y+1), theo Nghị định 252/2026/NĐ-CP: tổ chức trả thu nhập
// quyết toán thay (ủy quyền) chậm nhất ngày cuối tháng thứ 3; cá nhân tự quyết toán chậm nhất ngày cuối
// tháng thứ 4; trùng ngày nghỉ thì lùi sang ngày làm việc liền kề sau đó.
export function settlementDeadlines(taxYear: number) {
  const make = (legal: string) => { const actual = nextWorkingDay(legal); return { legal, actual, moved: actual !== legal }; };
  return { taxYear, company: make(`${taxYear + 1}-03-31`), self: make(`${taxYear + 1}-04-30`) };
}
export function currentSettlement(today: string) {
  const year = Number(today.slice(0, 4)), last = settlementDeadlines(year - 1);
  const d = today <= last.self.actual ? last : settlementDeadlines(year);
  return { ...d, companyDays: dayDiff(today, d.company.actual), selfDays: dayDiff(today, d.self.actual) };
}
export const TAX_PAPERS = [
  ['khau-tru', 'Chứng từ khấu trừ thuế từ nơi trả thu nhập'],
  ['thu-nhap', 'Bảng lương hoặc xác nhận thu nhập cả năm'],
  ['phu-thuoc', 'Hồ sơ người phụ thuộc (nếu có)'],
  ['giam-tru', 'Chứng từ giảm trừ khác: từ thiện, bảo hiểm hưu trí tự nguyện…'],
  ['mst', 'Mã số thuế và tài khoản thuế điện tử (eTax Mobile)'],
  ['hoan-thue', 'Tài khoản ngân hàng nhận tiền hoàn thuế'],
] as const;
export const taxCheckId = (taxYear: number) => `tc-${taxYear}`;
export const checklistOf = (items: readonly LifeItem[], id: string) => (items.find(i => i.id === id)?.data as unknown as YearChecklist | undefined)?.done ?? [];
export function toggleCheck(items: readonly LifeItem[], id: string, kind: 'taxcheck' | 'tetprep', key: string): LifeChange {
  const done = checklistOf(items, id), next = done.includes(key) ? done.filter(k => k !== key) : [...done, key];
  return { id, kind, day: null, data: { done: next } };
}

// ---------- Tết ----------
// Lịch nghỉ chính thức đã công bố cho cán bộ, công chức, viên chức. Doanh nghiệp được chọn phương án riêng.
export const TET_OFFICIAL: Record<number, { from: string; to: string; days: number; source: string }> = {
  2027: { from: '2027-02-04', to: '2027-02-10', days: 7, source: 'Thông báo 11483/TB-BNV ngày 9/10/2026 của Bộ Nội vụ' },
};
// Tết gần nhất chưa qua hẳn: từ mùng 1 tới mùng 5 vẫn tính là "đang Tết".
export function tetInfo(today: string) {
  const year = Number(today.slice(0, 4));
  for (const lunarYear of [year - 1, year, year + 1]) {
    const day = lunarToSolar(1, 1, lunarYear);
    if (!day || addDays(day, 4) < today) continue;
    const days = dayDiff(today, day);
    return { lunarYear, name: lunarYearName(lunarYear), day, eve: addDays(day, -1), days, during: days <= 0, weekday: weekdayOf(day), official: TET_OFFICIAL[lunarYear] ?? null, season: days <= 90 };
  }
  return null;
}
export const WEEKDAY_NAMES = ['Thứ Hai', 'Thứ Ba', 'Thứ Tư', 'Thứ Năm', 'Thứ Sáu', 'Thứ Bảy', 'Chủ Nhật'] as const;
export const TET_PREP = [
  ['ngan-sach', 'Đặt ngân sách Tết'],
  ['ve-que', 'Mua vé hoặc lên lịch về quê'],
  ['qua', 'Lên danh sách quà biếu'],
  ['li-xi', 'Đổi tiền mới, chuẩn bị bao lì xì'],
  ['hoa-don', 'Trả hoá đơn, đóng các khoản trước kỳ nghỉ'],
  ['don-nha', 'Dọn nhà cuối năm'],
  ['nho-trong', 'Nhờ người trông nhà, tưới cây nếu vắng lâu'],
  ['do-tet', 'Mua đồ Tết, đồ cúng'],
] as const;
export const tetPrepId = (lunarYear: number) => `tp-${lunarYear}`;
// Mùa quà Tết: từ 1/12 năm trước tới 28/2 năm Tết (giống cách tính của gói), hoặc dịp có chữ "Tết".
const tetGiftList = (people: readonly LifeItem[], lunarYear: number) => { const from = `${lunarYear - 1}-12-01`, to = `${lunarYear}-02-28`; return of<GiftPlan>(people, 'gift').filter(g => g.data.occasionDate ? g.data.occasionDate >= from && g.data.occasionDate <= to : stripVi(g.data.occasion).includes('tet')); };
export function tetGifts(people: readonly LifeItem[], lunarYear: number) {
  const gifts = tetGiftList(people, lunarYear);
  return { total: gifts.length, done: gifts.filter(g => g.data.status !== 'pending').length, budget: gifts.reduce((s, g) => s + g.data.budget, 0), actual: gifts.reduce((s, g) => s + (g.data.actual ?? 0), 0) };
}
/** Từng món quà của mùa Tết ấy: món chưa mua đứng trước, rồi theo ngày tặng. */
export const tetGiftRows = (people: readonly LifeItem[], lunarYear: number) => tetGiftList(people, lunarYear).map(g => ({ id: g.id, ...g.data })).sort((a, b) => Number(a.status !== 'pending') - Number(b.status !== 'pending') || (a.occasionDate ?? '9999').localeCompare(b.occasionDate ?? '9999') || a.recipient.localeCompare(b.recipient, 'vi'));
// Ngân sách Tết là sự kiện chưa đóng có tên chứa "Tết", ưu tiên sự kiện có ngày trong mùa Tết này.
export function tetEvent(items: readonly LifeItem[], lunarYear: number) {
  const from = `${lunarYear - 1}-11-01`, to = `${lunarYear}-03-31`;
  const list = of<EventBudget>(items, 'event').filter(e => stripVi(e.data.name).includes('tet') && (e.data.eventDate ? e.data.eventDate >= from && e.data.eventDate <= to : !e.data.closed));
  return list.sort((a, b) => Number(!a.data.eventDate) - Number(!b.data.eventDate))[0] ?? null;
}

// ---------- Lương tháng 13 & thưởng Tết ----------
export const BONUS_LABELS: Record<typeof BONUS_KEYS[number], string> = { savings: 'Bỏ hũ tiết kiệm', gifts: 'Quà & lì xì Tết', debt: 'Trả nợ', spending: 'Tiêu Tết & tự thưởng' };
export const DEFAULT_BONUS: TetBonus = { months: 1, shares: { savings: 40, gifts: 25, debt: 20, spending: 15 }, received: null, receivedOn: null, applied: {} };
export const bonusId = (lunarYear: number) => `tb-${lunarYear}`;
export const bonusChange = (lunarYear: number, plan: TetBonus): LifeChange => ({ id: bonusId(lunarYear), kind: 'tetbonus', day: null, data: plan as unknown as Record<string, unknown> });
// Lương trung bình: các khoản thu nguồn "Lương" của tối đa 6 tháng gần nhất có ghi lương (tính cả tháng này).
export function averageSalary(items: readonly LifeItem[], today: string) {
  const month = today.slice(0, 7), byMonth = new Map<string, number>();
  for (const r of of<Income>(items, 'income')) { const m = r.day!.slice(0, 7); if (r.data.source === 'Lương' && m <= month) byMonth.set(m, (byMonth.get(m) ?? 0) + r.data.amount); }
  const recent = [...byMonth.entries()].sort((a, b) => b[0].localeCompare(a[0])).slice(0, 6);
  return recent.length ? { average: Math.round(recent.reduce((s, [, v]) => s + v, 0) / recent.length), months: recent.length } : null;
}
export function bonusView(items: readonly LifeItem[], today: string, lunarYear: number) {
  const saved = items.find(i => i.id === bonusId(lunarYear))?.data as unknown as TetBonus | undefined;
  const plan = saved ?? DEFAULT_BONUS, salary = averageSalary(items, today);
  const expected = salary ? Math.round(salary.average * plan.months / 1000) * 1000 : null, effective = plan.received ?? expected ?? 0;
  const parts = BONUS_KEYS.map(key => ({ key, label: BONUS_LABELS[key], share: plan.shares[key], amount: Math.round(effective * plan.shares[key] / 100), applied: plan.applied[key] ?? null }));
  const shareTotal = BONUS_KEYS.reduce((s, k) => s + plan.shares[k], 0);
  return { plan, saved: !!saved, salary, expected, effective, parts, shareTotal, unallocated: Math.max(0, 100 - shareTotal) };
}
export function receiveBonus(lunarYear: number, plan: TetBonus, amount: number, day: string): LifeChange | string {
  if (plan.received !== null) return 'Đã chốt số thưởng rồi. Muốn sửa, bỏ chốt trước.';
  return bonusChange(lunarYear, { ...plan, received: amount, receivedOn: day });
}
// Bỏ chốt chỉ được khi chưa áp dụng phần nào, để số trong hũ và khoản nợ không lệch với kế hoạch.
export function unreceiveBonus(lunarYear: number, plan: TetBonus): LifeChange | string {
  if (Object.keys(plan.applied).length) return 'Có phần thưởng đã làm xong. Chạm dấu tích để bỏ từng phần trước, rồi mới bỏ chốt.';
  return bonusChange(lunarYear, { ...plan, received: null, receivedOn: null });
}
// Áp dụng một phần: tiết kiệm cộng vào hũ đã chọn; trả nợ ghi một lần trả (không quá số còn nợ);
// quà Tết và tiêu Tết chỉ đánh dấu đã phân bổ. Mỗi phần chỉ áp dụng một lần.
export function applyBonusPart(items: readonly LifeItem[], today: string, lunarYear: number, key: typeof BONUS_KEYS[number], targetId: string | null): { ok: true; changes: LifeChange[]; amount: number } | { ok: false; reason: string } {
  const view = bonusView(items, today, lunarYear), part = view.parts.find(p => p.key === key)!;
  if (view.plan.received === null) return { ok: false, reason: 'Chốt số thưởng thật đã nhận trước khi áp dụng.' };
  if (part.applied) return { ok: false, reason: 'Phần này đã áp dụng rồi.' };
  if (part.amount <= 0) return { ok: false, reason: 'Phần này đang là 0 đ.' };
  const changes: LifeChange[] = [];
  let applied: BonusApplied = { day: today, amount: part.amount, target: '' };
  if (key === 'savings') {
    const jar = of<SavingsJar>(items, 'jar').find(j => j.id === targetId);
    if (!jar) return { ok: false, reason: 'Chọn một hũ tiết kiệm.' };
    changes.push(jarChange(jar.id, { ...jar.data, saved: jar.data.saved + part.amount }));
    applied = { ...applied, target: jar.data.name };
  } else if (key === 'debt') {
    const debt = debtViews(items, today).find(d => d.id === targetId && d.debt.kind === 'owe' && !d.done);
    if (!debt) return { ok: false, reason: 'Chọn một khoản nợ còn đang trả.' };
    const amount = Math.min(part.amount, debt.remaining), change = addDebtPayment(debt, today, amount);
    if (typeof change === 'string') return { ok: false, reason: change };
    changes.push(change);
    applied = { day: today, amount, target: (debt.debt as Debt).title };
  }
  changes.push(bonusChange(lunarYear, { ...view.plan, applied: { ...view.plan.applied, [key]: applied } }));
  return { ok: true, changes, amount: applied.amount };
}
/** Bỏ dấu một phần đã làm (chọn nhầm hũ, nhầm khoản nợ): số ấy được lấy lại khỏi hũ hoặc khỏi các lần trả nợ rồi phần thưởng mở lại. Hũ, khoản nợ đã xoá hay đổi tên thì chỉ bỏ dấu. */
export function unapplyBonusPart(items: readonly LifeItem[], today: string, lunarYear: number, key: typeof BONUS_KEYS[number]): { changes: LifeChange[]; from: string | null } {
  const { plan } = bonusView(items, today, lunarYear), part = plan.applied[key], changes: LifeChange[] = [], applied = { ...plan.applied }; delete applied[key];
  let from: string | null = null;
  if (part && key === 'savings') {
    const jar = of<SavingsJar>(items, 'jar').find(j => j.data.name === part.target);
    if (jar) { changes.push(jarChange(jar.id, { ...jar.data, saved: Math.max(0, jar.data.saved - part.amount) })); from = `hũ ${jar.data.name}`; }
  } else if (part && key === 'debt') {
    const debt = of<Debt>(items, 'debt').find(d => d.data.title === part.target), at = debt ? debt.data.payments.findIndex(p => p.day === part.day && p.amount === part.amount) : -1;
    if (debt && at >= 0) { changes.push(debtChange(debt.id, { ...debt.data, payments: debt.data.payments.filter((_, i) => i !== at) })); from = `khoản nợ ${debt.data.title}`; }
  }
  return { changes: [...changes, bonusChange(lunarYear, { ...plan, applied })], from };
}

// ---------- Tiết kiệm cho chuyến đi ----------
export function tripSavings(ev: EventBudget, today: string) {
  const t = ev.trip;
  if (!t?.savingsTarget) return null;
  const pct = Math.min(100, Math.floor(t.saved / t.savingsTarget * 100)), left = Math.max(0, t.savingsTarget - t.saved);
  const daysTo = ev.eventDate ? dayDiff(today, ev.eventDate) : null;
  // Còn 0–30 ngày tới ngày đi mà mới để dành dưới 80% thì nhắc nhẹ (so sánh nguyên để tránh sai số %).
  const behind = !ev.closed && daysTo !== null && daysTo >= 0 && daysTo <= 30 && 5 * t.saved < 4 * t.savingsTarget;
  return { target: t.savingsTarget, saved: t.saved, pct, left, daysTo, behind, full: left === 0 };
}
export const tripWith = (ev: EventBudget, patch: Partial<TripInfo>): EventBudget => ({ ...ev, trip: { destination: '', endDate: null, savingsTarget: null, saved: 0, ...ev.trip, ...patch } });
export const tripNights = (ev: EventBudget) => ev.eventDate && ev.trip?.endDate ? dayDiff(ev.eventDate, ev.trip.endDate) : null;

// Huy hiệu GĐ10.2.
export function longBadgeCounts(items: readonly LifeItem[], today: string) {
  const fi = financialFreedom(items, today), trips = of<EventBudget>(items, 'event').filter(e => e.data.trip);
  const bonus = of<TetBonus>(items, 'tetbonus'), checks = of<YearChecklist>(items, 'taxcheck');
  return {
    fiPct: fi ? Math.floor(fi.pct) : 0,
    tripTargets: trips.filter(t => t.data.trip!.savingsTarget).length,
    tripFull: trips.filter(t => t.data.trip!.savingsTarget && t.data.trip!.saved >= t.data.trip!.savingsTarget).length,
    bonusPlans: bonus.length,
    taxReady: checks.filter(c => TAX_PAPERS.every(([k]) => c.data.done.includes(k))).length,
  };
}
export const isoDate = (day: string) => `${Number(day.slice(8, 10))}/${Number(day.slice(5, 7))}/${day.slice(0, 4)}`;
export const monthsFromNow = (today: string, months: number) => { const d = new Date(Date.UTC(Number(today.slice(0, 4)), Number(today.slice(5, 7)) - 1 + months, 1)); return `${pad(d.getUTCMonth() + 1)}/${d.getUTCFullYear()}`; };
