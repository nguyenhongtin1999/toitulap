// Item-level personal spaces kept per account (habits first). The same rules run on the
// device before saving and on the server before storing, so neither side trusts the other.

export type LifeChange = { id: string; kind: string; day: string | null; data: Record<string, unknown> } | { id: string; deleted: true };
export type LifeItem = { id: string; kind: string; day: string | null; data: Record<string, unknown> };

type KindRule = {
  idPattern: RegExp;
  maxItems: number;
  maxBytes: number;
  normalize: (id: string, day: string | null, data: unknown) => Record<string, unknown> | null;
};
type SpaceRule = { kinds: Record<string, KindRule> };

export const LIFE_ITEM_ID = /^[a-z0-9][a-z0-9._-]{0,79}$/;
export const LIFE_DAY = /^\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/;
export const LIFE_BATCH_MAX = 200;

const obj = (value: unknown): value is Record<string, unknown> => !!value && typeof value === 'object' && !Array.isArray(value);
const text = (value: unknown, max: number) => typeof value === 'string' ? value.trim().slice(0, max) : '';
const validDay = (value: unknown): value is string => {
  if (typeof value !== 'string' || !LIFE_DAY.test(value)) return false;
  const date = new Date(value + 'T00:00:00Z');
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
};

export const HABIT_TONES = ['mint', 'blue', 'yellow', 'coral', 'violet'] as const;
export type HabitTone = typeof HABIT_TONES[number];
export type Habit = {
  name: string; note: string; tone: HabitTone; weeklyTarget: number | null;
  ifTrigger: string; ifAction: string; dailyTarget: number | null; dailyUnit: string;
  adaptReduced: boolean; origDailyTarget: number | null; adaptDismissedUntil: string | null;
  createdDay: string; order: number;
};
export const HABIT_ID = /^h[a-z0-9]{10,32}$/;
export const HABIT_CHECK_ID = /^(h[a-z0-9]{10,32})\.(\d{4}-\d{2}-\d{2})$/;

const amount = (value: unknown) => typeof value === 'number' && Number.isFinite(value) && value >= 0.5 && value <= 100000 ? Math.round(value * 100) / 100 : null;

export function normalizeHabit(_id: string, day: string | null, data: unknown): Habit | null {
  if (day !== null || !obj(data)) return null;
  const name = text(data.name, 80);
  if (!name || !HABIT_TONES.includes(data.tone as HabitTone) || !validDay(data.createdDay)) return null;
  const weekly = data.weeklyTarget === null || data.weeklyTarget === undefined ? null : Number.isInteger(data.weeklyTarget) && (data.weeklyTarget as number) >= 1 && (data.weeklyTarget as number) <= 7 ? data.weeklyTarget as number : undefined;
  if (weekly === undefined) return null;
  const dailyTarget = data.dailyTarget === null || data.dailyTarget === undefined ? null : amount(data.dailyTarget);
  if (data.dailyTarget != null && dailyTarget === null) return null;
  const origDailyTarget = data.origDailyTarget === null || data.origDailyTarget === undefined ? null : amount(data.origDailyTarget);
  const order = Number.isInteger(data.order) && (data.order as number) >= 0 && (data.order as number) <= 100000 ? data.order as number : 0;
  return {
    name, note: text(data.note, 200), tone: data.tone as HabitTone, weeklyTarget: weekly,
    ifTrigger: text(data.ifTrigger, 120), ifAction: text(data.ifAction, 120),
    dailyTarget, dailyUnit: dailyTarget === null ? '' : text(data.dailyUnit, 20),
    adaptReduced: dailyTarget !== null && data.adaptReduced === true && origDailyTarget !== null,
    origDailyTarget: dailyTarget !== null && data.adaptReduced === true ? origDailyTarget : null,
    adaptDismissedUntil: validDay(data.adaptDismissedUntil) ? data.adaptDismissedUntil : null,
    createdDay: data.createdDay as string, order,
  };
}

export function normalizeHabitCheck(id: string, day: string | null, data: unknown) {
  const match = HABIT_CHECK_ID.exec(id);
  if (!match || !validDay(day) || match[2] !== day || !obj(data) || data.habitId !== match[1]) return null;
  return { habitId: match[1] };
}

// Việc nhà định kỳ và Lần cuối làm (ported from the package's chores and last_done_items).
export const CHORE_AREAS = ['Nhà ở', 'Bếp', 'Phòng tắm', 'Giặt ủi', 'Sân vườn', 'Cá nhân', 'Khác'] as const;
export const CHORE_REPEATS = ['none', 'daily', 'weekly', 'monthly'] as const;
export const LAST_DONE_CATEGORIES = ['Nhà cửa', 'Cá nhân', 'Xe cộ', 'Khác'] as const;
export type Chore = {
  title: string; area: typeof CHORE_AREAS[number]; repeat: typeof CHORE_REPEATS[number];
  dueDate: string | null; doneDate: string | null; lastDoneDate: string | null;
  prevDueDate: string | null; prevLastDoneDate: string | null; createdDay: string; order: number;
};
export type LastDone = { name: string; category: typeof LAST_DONE_CATEGORIES[number]; suggestedDays: number; lastDoneDate: string | null; note: string };
export const CHORE_ID = /^c[a-z0-9]{10,32}$/;
export const LAST_DONE_ID = /^l[a-z0-9]{10,32}$/;
const dayOrNull = (value: unknown): string | null | undefined => value === null || value === undefined ? null : validDay(value) ? value : undefined;

export function normalizeChore(_id: string, day: string | null, data: unknown): Chore | null {
  if (day !== null || !obj(data)) return null;
  const title = text(data.title, 120);
  if (!title || !CHORE_AREAS.includes(data.area as Chore['area']) || !CHORE_REPEATS.includes(data.repeat as Chore['repeat']) || !validDay(data.createdDay)) return null;
  const days = ['dueDate', 'doneDate', 'lastDoneDate', 'prevDueDate', 'prevLastDoneDate'].map(key => dayOrNull(data[key]));
  if (days.some(value => value === undefined)) return null;
  const [dueDate, doneDate, lastDoneDate, prevDueDate, prevLastDoneDate] = days as (string | null)[];
  const order = Number.isInteger(data.order) && (data.order as number) >= 0 && (data.order as number) <= 100000 ? data.order as number : 0;
  return { title, area: data.area as Chore['area'], repeat: data.repeat as Chore['repeat'], dueDate, doneDate: data.repeat === 'none' ? doneDate : null, lastDoneDate, prevDueDate, prevLastDoneDate, createdDay: data.createdDay as string, order };
}
export function normalizeLastDone(_id: string, day: string | null, data: unknown): LastDone | null {
  if (day !== null || !obj(data)) return null;
  const name = text(data.name, 120), lastDoneDate = dayOrNull(data.lastDoneDate);
  if (!name || !LAST_DONE_CATEGORIES.includes(data.category as LastDone['category']) || lastDoneDate === undefined) return null;
  if (!Number.isInteger(data.suggestedDays) || (data.suggestedDays as number) < 1 || (data.suggestedDays as number) > 3650) return null;
  return { name, category: data.category as LastDone['category'], suggestedDays: data.suggestedDays as number, lastDoneDate, note: text(data.note, 300) };
}

// Viết buổi tối: one record per day with four optional parts (note, three good things, one line, learned).
export type EveningEntry = { note: string; gratitude: string[]; oneLine: string; learned: string };
export const EVENING_ID = /^e(\d{4}-\d{2}-\d{2})$/;
export function normalizeEvening(id: string, day: string | null, data: unknown): EveningEntry | null {
  const match = EVENING_ID.exec(id);
  if (!match || !validDay(day) || match[1] !== day || !obj(data)) return null;
  const gratitude = Array.isArray(data.gratitude) ? data.gratitude.slice(0, 3).map(item => text(item, 200)).filter(Boolean) : [];
  const entry = { note: text(data.note, 1500), gratitude, oneLine: text(data.oneLine, 200), learned: text(data.learned, 300) };
  return entry.note || entry.gratitude.length || entry.oneLine || entry.learned ? entry : null;
}

// Sổ chi tiêu (ported from the package's expenses, incomes, category_budgets, expense_templates).
export const EXPENSE_CATEGORIES = ['Ăn uống', 'Đi lại', 'Nhà ở', 'Mua sắm', 'Hóa đơn', 'Sức khỏe', 'Học tập', 'Giải trí', 'Khác'] as const;
export const CATEGORY_SLUGS: Record<typeof EXPENSE_CATEGORIES[number], string> = { 'Ăn uống': 'an-uong', 'Đi lại': 'di-lai', 'Nhà ở': 'nha-o', 'Mua sắm': 'mua-sam', 'Hóa đơn': 'hoa-don', 'Sức khỏe': 'suc-khoe', 'Học tập': 'hoc-tap', 'Giải trí': 'giai-tri', 'Khác': 'khac' };
export const INCOME_SOURCES = ['Lương', 'Thưởng', 'Làm thêm', 'Kinh doanh', 'Được tặng', 'Khác'] as const;
export const PAYMENT_METHODS = ['cash', 'transfer', 'card', 'ewallet'] as const;
export const EXPENSE_EMOTIONS = ['vui', 'binh-thuong', 'buon', 'cang-thang', 'buon-chan', 'tu-thuong', 'ap-luc-xa-hoi'] as const;
export type Expense = { amount: number; category: typeof EXPENSE_CATEGORIES[number]; note: string; method: typeof PAYMENT_METHODS[number] | null; emotion: typeof EXPENSE_EMOTIONS[number] | null; eventId?: string; eventItemId?: string };
export type Income = { amount: number; source: typeof INCOME_SOURCES[number]; note: string; sideId?: string };
export type CategoryBudget = { category: typeof EXPENSE_CATEGORIES[number]; limit: number };
export type ExpenseTemplate = { name: string; amount: number; category: typeof EXPENSE_CATEGORIES[number]; note: string; uses: number };
export const EXPENSE_ID = /^x[a-z0-9]{10,32}$/;
export const INCOME_ID = /^i[a-z0-9]{10,32}$/;
export const TEMPLATE_ID = /^t[a-z0-9]{10,32}$/;
export const BUDGET_ID = /^bud-([a-z-]{3,12})$/;
const vnd = (value: unknown) => Number.isSafeInteger(value) && (value as number) >= 1 && (value as number) <= 2_000_000_000 ? value as number : null;
const inList = <T extends readonly string[]>(list: T, value: unknown): value is T[number] => typeof value === 'string' && (list as readonly string[]).includes(value);

export function normalizeExpense(_id: string, day: string | null, data: unknown): Expense | null {
  if (!validDay(day) || !obj(data)) return null;
  const amount = vnd(data.amount);
  if (amount === null || !inList(EXPENSE_CATEGORIES, data.category)) return null;
  const method = data.method == null ? null : inList(PAYMENT_METHODS, data.method) ? data.method : undefined;
  const emotion = data.emotion == null ? null : inList(EXPENSE_EMOTIONS, data.emotion) ? data.emotion : undefined;
  if (method === undefined || emotion === undefined) return null;
  // Optional link to an event budget (only kept when the event id is well formed).
  const link = typeof data.eventId === 'string' && EVENT_ID.test(data.eventId) ? { eventId: data.eventId, ...(typeof data.eventItemId === 'string' && EVENT_ITEM_ID.exec(data.eventItemId)?.[1] === data.eventId ? { eventItemId: data.eventItemId } : {}) } : {};
  return { amount, category: data.category, note: text(data.note, 200), method, emotion, ...link };
}
export function normalizeIncome(_id: string, day: string | null, data: unknown): Income | null {
  if (!validDay(day) || !obj(data)) return null;
  const amount = vnd(data.amount);
  return amount !== null && inList(INCOME_SOURCES, data.source) ? { amount, source: data.source, note: text(data.note, 200), ...(typeof data.sideId === 'string' && SIDE_ID.test(data.sideId) ? { sideId: data.sideId } : {}) } : null;
}
export function normalizeBudget(id: string, day: string | null, data: unknown): CategoryBudget | null {
  const match = BUDGET_ID.exec(id);
  if (!match || day !== null || !obj(data) || !inList(EXPENSE_CATEGORIES, data.category) || CATEGORY_SLUGS[data.category] !== match[1]) return null;
  const limit = vnd(data.limit);
  return limit === null ? null : { category: data.category, limit };
}
export function normalizeTemplate(_id: string, day: string | null, data: unknown): ExpenseTemplate | null {
  if (day !== null || !obj(data)) return null;
  const name = text(data.name, 60), amount = vnd(data.amount);
  if (!name || amount === null || !inList(EXPENSE_CATEGORIES, data.category)) return null;
  const uses = Number.isSafeInteger(data.uses) && (data.uses as number) >= 0 ? Math.min(data.uses as number, 1_000_000) : 0;
  return { name, amount, category: data.category, note: text(data.note, 200), uses };
}

// Hóa đơn, đăng ký, trả góp, nợ và hũ tiết kiệm (ported from bills, bill_payments, subscriptions,
// installments, debts and savings_jars). A paid bill or a paid period also writes a normal expense.
export const INSTALLMENT_PLATFORMS = ['spaylater', 'ewallet', 'credit', 'app', 'store', 'other'] as const;
export type Bill = { name: string; amount: number; dueDay: number; category: typeof EXPENSE_CATEGORIES[number]; note: string; payeeName: string; payeeBank: string; payeeAccount: string; payeeContent: string };
export type BillPayment = { billId: string; month: string; amount: number; expenseId: string | null };
export type Subscription = { name: string; kind: 'service' | 'domain'; amount: number; cycle: 'monthly' | 'yearly'; nextRenewal: string; category: typeof EXPENSE_CATEGORIES[number]; note: string; status: 'active' | 'trial' | 'cancelled'; trialEnd: string | null; registrar: string; autoRenew: boolean };
export type Installment = { name: string; platform: typeof INSTALLMENT_PLATFORMS[number]; total: number; perPeriod: number; periods: number; dueDay: number; startDate: string; fee: number | null; paidPeriods: number; category: typeof EXPENSE_CATEGORIES[number]; note: string };
export type DebtPayment = { day: string; amount: number };
export type Debt = { title: string; kind: 'owe' | 'lent'; counterparty: string; total: number; dueDate: string | null; rate: number | null; note: string; payments: DebtPayment[] };
export type SavingsJar = { name: string; target: number; saved: number; deadline: string | null; note: string };
export const BILL_ID = /^b[a-z0-9]{10,32}$/;
export const BILL_PAY_ID = /^bp-(b[a-z0-9]{10,32})-(\d{4})(\d{2})$/;
export const SUB_ID = /^s[a-z0-9]{10,32}$/;
export const INSTALLMENT_ID = /^g[a-z0-9]{10,32}$/;
export const DEBT_ID = /^d[a-z0-9]{10,32}$/;
export const JAR_ID = /^j[a-z0-9]{10,32}$/;
const dueDayOf = (value: unknown) => Number.isInteger(value) && (value as number) >= 1 && (value as number) <= 31 ? value as number : null;
const vnd0 = (value: unknown) => Number.isSafeInteger(value) && (value as number) >= 0 && (value as number) <= 2_000_000_000 ? value as number : null;
const optDay = (value: unknown) => value == null || value === '' ? null : validDay(value) ? value : undefined;

export function normalizeBill(_id: string, day: string | null, data: unknown): Bill | null {
  if (day !== null || !obj(data)) return null;
  const name = text(data.name, 60), amount = vnd(data.amount), dueDay = dueDayOf(data.dueDay);
  if (!name || amount === null || dueDay === null || !inList(EXPENSE_CATEGORIES, data.category)) return null;
  return { name, amount, dueDay, category: data.category, note: text(data.note, 200), payeeName: text(data.payeeName, 80), payeeBank: text(data.payeeBank, 60), payeeAccount: text(data.payeeAccount, 40), payeeContent: text(data.payeeContent, 120) };
}
export function normalizeBillPayment(id: string, day: string | null, data: unknown): BillPayment | null {
  const match = BILL_PAY_ID.exec(id);
  if (!match || !validDay(day) || !obj(data)) return null;
  const month = `${match[2]}-${match[3]}`, amount = vnd(data.amount);
  if (data.billId !== match[1] || data.month !== month || !/^\d{4}-(0[1-9]|1[0-2])$/.test(month) || amount === null) return null;
  const expenseId = data.expenseId == null ? null : typeof data.expenseId === 'string' && EXPENSE_ID.test(data.expenseId) ? data.expenseId : undefined;
  return expenseId === undefined ? null : { billId: match[1], month, amount, expenseId };
}
export function normalizeSubscription(_id: string, day: string | null, data: unknown): Subscription | null {
  if (day !== null || !obj(data)) return null;
  const name = text(data.name, 60), amount = vnd(data.amount), trialEnd = optDay(data.trialEnd);
  if (!name || amount === null || !inList(['service', 'domain'] as const, data.kind) || !inList(['monthly', 'yearly'] as const, data.cycle) || !validDay(data.nextRenewal)) return null;
  if (!inList(EXPENSE_CATEGORIES, data.category) || !inList(['active', 'trial', 'cancelled'] as const, data.status) || trialEnd === undefined) return null;
  if (data.status === 'trial' && trialEnd === null) return null;
  return { name, kind: data.kind, amount, cycle: data.cycle, nextRenewal: data.nextRenewal, category: data.category, note: text(data.note, 200), status: data.status, trialEnd, registrar: data.kind === 'domain' ? text(data.registrar, 60) : '', autoRenew: data.autoRenew === true };
}
export function normalizeInstallment(_id: string, day: string | null, data: unknown): Installment | null {
  if (day !== null || !obj(data)) return null;
  const name = text(data.name, 60), total = vnd(data.total), perPeriod = vnd(data.perPeriod), dueDay = dueDayOf(data.dueDay), fee = data.fee == null ? null : vnd0(data.fee);
  const periods = Number.isInteger(data.periods) && (data.periods as number) >= 1 && (data.periods as number) <= 120 ? data.periods as number : null;
  if (!name || total === null || perPeriod === null || dueDay === null || periods === null || fee === undefined || (data.fee != null && fee === null)) return null;
  if (!inList(INSTALLMENT_PLATFORMS, data.platform) || !validDay(data.startDate) || !inList(EXPENSE_CATEGORIES, data.category)) return null;
  const paid = Number.isInteger(data.paidPeriods) && (data.paidPeriods as number) >= 0 && (data.paidPeriods as number) <= periods ? data.paidPeriods as number : null;
  return paid === null ? null : { name, platform: data.platform, total, perPeriod, periods, dueDay, startDate: data.startDate, fee, paidPeriods: paid, category: data.category, note: text(data.note, 200) };
}
export function normalizeDebt(_id: string, day: string | null, data: unknown): Debt | null {
  if (day !== null || !obj(data)) return null;
  const title = text(data.title, 80), total = vnd(data.total), dueDate = optDay(data.dueDate);
  const rate = data.rate == null ? null : typeof data.rate === 'number' && Number.isFinite(data.rate) && data.rate >= 0 && data.rate <= 200 ? Math.round(data.rate * 100) / 100 : undefined;
  if (!title || total === null || !inList(['owe', 'lent'] as const, data.kind) || dueDate === undefined || rate === undefined || !Array.isArray(data.payments) || data.payments.length > 60) return null;
  const payments: DebtPayment[] = [];
  for (const row of data.payments) { if (!obj(row) || !validDay(row.day) || vnd(row.amount) === null) return null; payments.push({ day: row.day, amount: row.amount as number }); }
  if (payments.reduce((sum, row) => sum + row.amount, 0) > total) return null;
  return { title, kind: data.kind, counterparty: text(data.counterparty, 60), total, dueDate, rate, note: text(data.note, 200), payments };
}
export function normalizeJar(_id: string, day: string | null, data: unknown): SavingsJar | null {
  if (day !== null || !obj(data)) return null;
  const name = text(data.name, 60), target = vnd(data.target), saved = vnd0(data.saved), deadline = optDay(data.deadline);
  return !name || target === null || saved === null || deadline === undefined ? null : { name, target, saved, deadline, note: text(data.note, 200) };
}

// Sổ sức khoẻ (ported from medications, medication_logs, appointments, vaccinations, health_metrics,
// symptom_logs and the sleep columns of wellness_logs). Records only what the person types; no advice.
export const MED_SLOTS = ['sang', 'trua', 'chieu', 'toi'] as const;
export const APPOINTMENT_KINDS = ['kham', 'taikham', 'xetnghiem', 'nhakhoa', 'khac'] as const;
export const METRIC_TYPES = ['weight', 'bp', 'glucose', 'pulse', 'temp'] as const;
export type MedSlot = typeof MED_SLOTS[number];
export type Medication = { name: string; dosage: string; slots: MedSlot[]; startDate: string; endDate: string | null; expiry: string | null; note: string; active: boolean; times?: Partial<Record<MedSlot, string>> };
export type MedLog = { medId: string; slot: MedSlot };
export type Appointment = { title: string; kind: typeof APPOINTMENT_KINDS[number]; time: string | null; place: string; note: string; done: boolean };
export type Vaccination = { name: string; dose: string; place: string; nextDate: string | null; note: string };
export type HealthMetric = { type: typeof METRIC_TYPES[number]; value: number; value2: number | null; time: string | null; note: string };
export type Symptom = { name: string; severity: number; endDate: string | null; medication: string; note: string };
export type SleepLog = { bed: string | null; wake: string | null; quality: number | null; napMinutes: number | null; note: string };
export const MED_ID = /^m[a-z0-9]{10,32}$/;
export const MED_LOG_ID = /^ml-(m[a-z0-9]{10,32})-(\d{4})(\d{2})(\d{2})-(sang|trua|chieu|toi)$/;
export const APPOINTMENT_ID = /^a[a-z0-9]{10,32}$/;
export const VACCINE_ID = /^v[a-z0-9]{10,32}$/;
export const METRIC_ID = /^h[a-z0-9]{10,32}$/;
export const SYMPTOM_ID = /^y[a-z0-9]{10,32}$/;
export const SLEEP_ID = /^sl-(\d{4})(\d{2})(\d{2})$/;
const CLOCK = /^([01]\d|2[0-3]):[0-5]\d$/;
const clock = (value: unknown) => value == null || value === '' ? null : typeof value === 'string' && CLOCK.test(value) ? value : undefined;
const level = (value: unknown, min = 1, max = 5) => value == null ? null : Number.isInteger(value) && (value as number) >= min && (value as number) <= max ? value as number : undefined;
const idDay = (match: RegExpExecArray | null, from = 1) => match ? `${match[from]}-${match[from + 1]}-${match[from + 2]}` : null;
const METRIC_RANGES: Record<typeof METRIC_TYPES[number], { min: number; max: number; step: number; second?: { min: number; max: number } }> = {
  weight: { min: 2, max: 400, step: 0.1 }, bp: { min: 50, max: 260, step: 1, second: { min: 30, max: 200 } }, glucose: { min: 1, max: 40, step: 0.1 }, pulse: { min: 20, max: 250, step: 1 }, temp: { min: 30, max: 45, step: 0.1 },
};
const measured = (value: unknown, min: number, max: number, step: number) => typeof value === 'number' && Number.isFinite(value) && value >= min && value <= max ? (step < 1 ? Math.round(value * 10) / 10 : Math.round(value)) : null;

export function normalizeMedication(_id: string, day: string | null, data: unknown): Medication | null {
  if (day !== null || !obj(data) || !Array.isArray(data.slots)) return null;
  const name = text(data.name, 80), slots = MED_SLOTS.filter(slot => (data.slots as unknown[]).includes(slot)), endDate = optDay(data.endDate), expiry = optDay(data.expiry);
  if (!name || !slots.length || slots.length !== data.slots.length || !validDay(data.startDate) || endDate === undefined || expiry === undefined || (endDate !== null && endDate < data.startDate)) return null;
  // Giờ uống cho từng buổi (hộp thuốc tuần); chỉ giữ giờ của buổi đang chọn.
  const times: Partial<Record<MedSlot, string>> = {};
  if (obj(data.times)) for (const slot of slots) { const t = (data.times as Record<string, unknown>)[slot]; if (typeof t === 'string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(t)) times[slot] = t; }
  return { name, dosage: text(data.dosage, 60), slots, startDate: data.startDate, endDate, expiry, note: text(data.note, 300), active: data.active !== false, ...(Object.keys(times).length ? { times } : {}) };
}
export function normalizeMedLog(id: string, day: string | null, data: unknown): MedLog | null {
  const match = MED_LOG_ID.exec(id);
  if (!match || !validDay(day) || idDay(match, 2) !== day || !obj(data) || data.medId !== match[1] || data.slot !== match[5]) return null;
  return { medId: match[1], slot: match[5] as MedSlot };
}
export function normalizeAppointment(_id: string, day: string | null, data: unknown): Appointment | null {
  if (!validDay(day) || !obj(data)) return null;
  const title = text(data.title, 80), time = clock(data.time);
  if (!title || time === undefined || !inList(APPOINTMENT_KINDS, data.kind)) return null;
  return { title, kind: data.kind, time, place: text(data.place, 120), note: text(data.note, 300), done: data.done === true };
}
export function normalizeVaccination(_id: string, day: string | null, data: unknown): Vaccination | null {
  if (!validDay(day) || !obj(data)) return null;
  const name = text(data.name, 80), nextDate = optDay(data.nextDate);
  if (!name || nextDate === undefined || (nextDate !== null && nextDate <= day)) return null;
  return { name, dose: text(data.dose, 40), place: text(data.place, 120), nextDate, note: text(data.note, 300) };
}
export function normalizeMetric(_id: string, day: string | null, data: unknown): HealthMetric | null {
  if (!validDay(day) || !obj(data) || !inList(METRIC_TYPES, data.type)) return null;
  const range = METRIC_RANGES[data.type], value = measured(data.value, range.min, range.max, range.step), time = clock(data.time);
  const value2 = range.second ? measured(data.value2, range.second.min, range.second.max, 1) : data.value2 == null ? null : undefined;
  if (value === null || time === undefined || value2 === undefined || (range.second && (value2 === null || value2 >= value))) return null;
  return { type: data.type, value, value2: value2 ?? null, time, note: text(data.note, 200) };
}
export function normalizeSymptom(_id: string, day: string | null, data: unknown): Symptom | null {
  if (!validDay(day) || !obj(data)) return null;
  const name = text(data.name, 80), severity = level(data.severity), endDate = optDay(data.endDate);
  if (!name || severity == null || endDate === undefined || (endDate !== null && endDate < day)) return null;
  return { name, severity, endDate, medication: text(data.medication, 120), note: text(data.note, 300) };
}
export function normalizeSleep(id: string, day: string | null, data: unknown): SleepLog | null {
  if (!validDay(day) || idDay(SLEEP_ID.exec(id)) !== day || !obj(data)) return null;
  const bed = clock(data.bed), wake = clock(data.wake), quality = level(data.quality), nap = level(data.napMinutes, 0, 600);
  if (bed === undefined || wake === undefined || quality === undefined || nap === undefined) return null;
  const note = text(data.note, 200);
  if (bed === null && wake === null && quality === null && nap === null && !note) return null;
  return { bed, wake, quality, napMinutes: nap, note };
}

// Nước uống và pin năng lượng (ported from wellness_logs.water_ml and energy_logs): one row a day each.
export type WaterLog = { ml: number };
export type EnergyLog = { morning: number | null; afternoon: number | null; evening: number | null; hours?: Partial<Record<'morning' | 'afternoon' | 'evening', number>> };
export type HealthPref = { waterGoalMl: number };
export const WATER_ID = /^wt-(\d{4})(\d{2})(\d{2})$/;
export const ENERGY_ID = /^en-(\d{4})(\d{2})(\d{2})$/;
export const HEALTH_PREF_ID = /^hp-water$/;
export function normalizeWater(id: string, day: string | null, data: unknown): WaterLog | null {
  if (!validDay(day) || idDay(WATER_ID.exec(id)) !== day || !obj(data)) return null;
  return Number.isInteger(data.ml) && (data.ml as number) >= 0 && (data.ml as number) <= 10000 ? { ml: data.ml as number } : null;
}
export function normalizeEnergy(id: string, day: string | null, data: unknown): EnergyLog | null {
  if (!validDay(day) || idDay(ENERGY_ID.exec(id)) !== day || !obj(data)) return null;
  const morning = level(data.morning), afternoon = level(data.afternoon), evening = level(data.evening);
  if (morning === undefined || afternoon === undefined || evening === undefined || (morning === null && afternoon === null && evening === null)) return null;
  // Giờ đã ghi từng buổi (0–23), chỉ giữ cho buổi có mức: dùng cho biểu đồ năng lượng theo giờ.
  const hours: Partial<Record<'morning' | 'afternoon' | 'evening', number>> = {}, levels = { morning, afternoon, evening };
  if (obj(data.hours)) for (const part of ['morning', 'afternoon', 'evening'] as const) { const h = (data.hours as Record<string, unknown>)[part]; if (levels[part] !== null && Number.isInteger(h) && (h as number) >= 0 && (h as number) <= 23) hours[part] = h as number; }
  return { morning, afternoon, evening, ...(Object.keys(hours).length ? { hours } : {}) };
}
export function normalizeHealthPref(id: string, day: string | null, data: unknown): HealthPref | null {
  if (!HEALTH_PREF_ID.test(id) || day !== null || !obj(data)) return null;
  return Number.isInteger(data.waterGoalMl) && (data.waterGoalMl as number) >= 500 && (data.waterGoalMl as number) <= 6000 ? { waterGoalMl: data.waterGoalMl as number } : null;
}

// Nhật ký cảm xúc: one entry a day (ported from wellness_logs.mood and energy_logs).
export const MOOD_FEELINGS = ['joy', 'steady', 'tired', 'tense', 'sad', 'lonely', 'angry', 'mixed'] as const;
export type MoodEntry = { feeling: typeof MOOD_FEELINGS[number]; energy: number | null; note: string };
export const MOOD_ENTRY_ID = /^md-(\d{4})(\d{2})(\d{2})$/;
export function normalizeMoodEntry(id: string, day: string | null, data: unknown): MoodEntry | null {
  if (!validDay(day) || idDay(MOOD_ENTRY_ID.exec(id)) !== day || !obj(data) || !inList(MOOD_FEELINGS, data.feeling)) return null;
  const energy = level(data.energy);
  return energy === undefined ? null : { feeling: data.feeling, energy, note: text(data.note, 600) };
}

// Giữ liên lạc (ported from contacts, contact_logs and important_dates, with the lunar calendar).
export const PERSON_RELATIONS = ['family', 'friend', 'work', 'other'] as const;
export const CONTACT_KINDS = ['call', 'message', 'meet', 'other'] as const;
export const DATE_KINDS = ['birthday', 'anniversary', 'memorial', 'other'] as const;
export type Person = { name: string; relation: typeof PERSON_RELATIONS[number]; phone: string; cycleDays: number; note: string };
export type ContactLog = { personId: string; kind: typeof CONTACT_KINDS[number]; note: string };
export type ImportantDate = { title: string; kind: typeof DATE_KINDS[number]; month: number; dayOfMonth: number; year: number | null; lunar: boolean; leap: boolean; remindDays: number; personId: string | null; note: string };
export const PERSON_ID = /^p[a-z0-9]{10,32}$/;
export const CONTACT_LOG_ID = /^k[a-z0-9]{10,32}$/;
export const DATE_ID = /^e[a-z0-9]{10,32}$/;
const SOLAR_MAX = [31, 29, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
export function normalizePerson(_id: string, day: string | null, data: unknown): Person | null {
  if (day !== null || !obj(data)) return null;
  const name = text(data.name, 60), phone = text(data.phone, 20), cycle = level(data.cycleDays, 0, 365);
  if (!name || !inList(PERSON_RELATIONS, data.relation) || (phone && !/^[+\d][\d .-]{2,19}$/.test(phone)) || cycle == null) return null;
  return { name, relation: data.relation, phone, cycleDays: cycle, note: text(data.note, 300) };
}
export function normalizeContactLog(_id: string, day: string | null, data: unknown): ContactLog | null {
  if (!validDay(day) || !obj(data) || typeof data.personId !== 'string' || !PERSON_ID.test(data.personId) || !inList(CONTACT_KINDS, data.kind)) return null;
  return { personId: data.personId, kind: data.kind, note: text(data.note, 200) };
}
export function normalizeImportantDate(_id: string, day: string | null, data: unknown): ImportantDate | null {
  if (day !== null || !obj(data) || !inList(DATE_KINDS, data.kind)) return null;
  const title = text(data.title, 80), month = level(data.month, 1, 12), dom = level(data.dayOfMonth, 1, 31), remind = level(data.remindDays, 0, 30);
  const year = data.year == null ? null : level(data.year, 1900, 2100);
  const lunar = data.lunar === true, leap = lunar && data.leap === true;
  const personId = data.personId == null ? null : typeof data.personId === 'string' && PERSON_ID.test(data.personId) ? data.personId : undefined;
  if (!title || month == null || dom == null || remind == null || year === undefined || personId === undefined) return null;
  if (lunar ? dom > 30 : dom > SOLAR_MAX[month - 1]!) return null;
  return { title, kind: data.kind, month, dayOfMonth: dom, year, lunar, leap, remindDays: remind, personId, note: text(data.note, 200) };
}

// Thú cưng: lịch tiêm, tẩy giun, thuốc của bé và thức ăn còn lại (ported from pet_care_schedules,
// pet_medications, pet_medication_logs and pets.food_*). Pets themselves stay in the Thú cưng record.
export const PET_CARE_KINDS = ['vaccine', 'deworm', 'flea', 'checkup', 'other'] as const;
export type PetCareItem = { petId: string; kind: typeof PET_CARE_KINDS[number]; name: string; dueDate: string; doneDate: string | null; repeatMonths: number; note: string };
export type PetMed = { petId: string; name: string; dosesPerDay: number; startDate: string; endDate: string | null; note: string };
export type PetDose = { medId: string; dose: number };
export type PetFood = { petId: string; name: string; stockGrams: number; dailyGrams: number; updatedOn: string };
const PET_REF = /^[a-z0-9][a-z0-9-]{0,63}$/;
export const PET_CARE_ID = /^c[a-z0-9]{10,32}$/;
export const PET_MED_ID = /^q[a-z0-9]{10,32}$/;
export const PET_DOSE_ID = /^pd-(q[a-z0-9]{10,32})-(\d{4})(\d{2})(\d{2})-([1-6])$/;
export const PET_FOOD_ID = /^f[a-z0-9]{10,32}$/;
const petRef = (value: unknown): value is string => typeof value === 'string' && PET_REF.test(value);
export function normalizePetCare(_id: string, day: string | null, data: unknown): PetCareItem | null {
  if (day !== null || !obj(data) || !petRef(data.petId) || !inList(PET_CARE_KINDS, data.kind) || !validDay(data.dueDate)) return null;
  const name = text(data.name, 80), done = optDay(data.doneDate), repeat = level(data.repeatMonths, 0, 36);
  return !name || done === undefined || repeat == null ? null : { petId: data.petId, kind: data.kind, name, dueDate: data.dueDate, doneDate: done, repeatMonths: repeat, note: text(data.note, 200) };
}
export function normalizePetMed(_id: string, day: string | null, data: unknown): PetMed | null {
  if (day !== null || !obj(data) || !petRef(data.petId) || !validDay(data.startDate)) return null;
  const name = text(data.name, 80), doses = level(data.dosesPerDay, 1, 6), end = optDay(data.endDate);
  if (!name || doses == null || end === undefined || (end !== null && end < data.startDate)) return null;
  return { petId: data.petId, name, dosesPerDay: doses, startDate: data.startDate, endDate: end, note: text(data.note, 200) };
}
export function normalizePetDose(id: string, day: string | null, data: unknown): PetDose | null {
  const match = PET_DOSE_ID.exec(id);
  if (!match || !validDay(day) || idDay(match, 2) !== day || !obj(data) || data.medId !== match[1] || data.dose !== Number(match[5])) return null;
  return { medId: match[1], dose: Number(match[5]) };
}
export function normalizePetFood(_id: string, day: string | null, data: unknown): PetFood | null {
  if (day !== null || !obj(data) || !petRef(data.petId) || !validDay(data.updatedOn)) return null;
  const stock = level(data.stockGrams, 0, 100000), daily = level(data.dailyGrams, 1, 5000);
  return stock == null || daily == null ? null : { petId: data.petId, name: text(data.name, 60), stockGrams: stock, dailyGrams: daily, updatedOn: data.updatedOn };
}

// Sổ xe (ported from vehicles, vehicle_services, vehicle_km_milestones, vehicle_registrations, fuel_logs).
export const VEHICLE_TYPES = ['motorbike', 'car', 'ebike', 'bicycle', 'other'] as const;
export const VEHICLE_PAPER_KINDS = ['inspection', 'roadfee', 'insurance', 'license', 'other'] as const;
export type Vehicle = { name: string; type: typeof VEHICLE_TYPES[number]; plate: string; currentKm: number | null; kmOn: string | null; note: string };
export type VehicleService = { vehicleId: string; title: string; km: number | null; cost: number; nextDate: string | null; nextKm: number | null; note: string; expenseId: string | null };
export type KmPlan = { vehicleId: string; name: string; intervalKm: number; lastDoneKm: number | null; note: string };
export type VehiclePaper = { vehicleId: string; kind: typeof VEHICLE_PAPER_KINDS[number]; expiry: string; fee: number | null; note: string };
export type FuelLog = { vehicleId: string; liters: number; amount: number; km: number | null; full: boolean; note: string };
export const VEHICLE_ID = /^v[a-z0-9]{10,32}$/;
const VEHICLE_SERVICE_ID = /^s[a-z0-9]{10,32}$/, KM_PLAN_ID = /^k[a-z0-9]{10,32}$/, VEHICLE_PAPER_ID = /^p[a-z0-9]{10,32}$/, FUEL_ID = /^f[a-z0-9]{10,32}$/;
const km = (value: unknown) => value == null ? null : Number.isInteger(value) && (value as number) >= 0 && (value as number) <= 2_000_000 ? value as number : undefined;
const vehicleRef = (value: unknown): value is string => typeof value === 'string' && VEHICLE_ID.test(value);
export function normalizeVehicle(_id: string, day: string | null, data: unknown): Vehicle | null {
  if (day !== null || !obj(data) || !inList(VEHICLE_TYPES, data.type)) return null;
  const name = text(data.name, 60), current = km(data.currentKm), on = optDay(data.kmOn);
  return !name || current === undefined || on === undefined ? null : { name, type: data.type, plate: text(data.plate, 20), currentKm: current, kmOn: current === null ? null : on, note: text(data.note, 300) };
}
export function normalizeVehicleService(_id: string, day: string | null, data: unknown): VehicleService | null {
  if (!validDay(day) || !obj(data) || !vehicleRef(data.vehicleId)) return null;
  const title = text(data.title, 80), at = km(data.km), cost = vnd0(data.cost), nextDate = optDay(data.nextDate), nextKm = km(data.nextKm);
  const expenseId = data.expenseId == null ? null : typeof data.expenseId === 'string' && EXPENSE_ID.test(data.expenseId) ? data.expenseId : undefined;
  if (!title || at === undefined || cost === null || nextDate === undefined || nextKm === undefined || expenseId === undefined) return null;
  if ((nextDate !== null && nextDate <= day) || (nextKm !== null && at !== null && nextKm <= at)) return null;
  return { vehicleId: data.vehicleId, title, km: at, cost, nextDate, nextKm, note: text(data.note, 300), expenseId };
}
export function normalizeKmPlan(_id: string, day: string | null, data: unknown): KmPlan | null {
  if (day !== null || !obj(data) || !vehicleRef(data.vehicleId)) return null;
  const name = text(data.name, 60), interval = level(data.intervalKm, 100, 100000), last = km(data.lastDoneKm);
  return !name || interval == null || last === undefined ? null : { vehicleId: data.vehicleId, name, intervalKm: interval, lastDoneKm: last, note: text(data.note, 200) };
}
export function normalizeVehiclePaper(_id: string, day: string | null, data: unknown): VehiclePaper | null {
  if (day !== null || !obj(data) || !vehicleRef(data.vehicleId) || !inList(VEHICLE_PAPER_KINDS, data.kind) || !validDay(data.expiry)) return null;
  const fee = data.fee == null ? null : vnd(data.fee);
  return data.fee != null && fee === null ? null : { vehicleId: data.vehicleId, kind: data.kind, expiry: data.expiry, fee, note: text(data.note, 200) };
}
export function normalizeFuel(_id: string, day: string | null, data: unknown): FuelLog | null {
  if (!validDay(day) || !obj(data) || !vehicleRef(data.vehicleId)) return null;
  const liters = typeof data.liters === 'number' && Number.isFinite(data.liters) && data.liters >= 0.1 && data.liters <= 500 ? Math.round(data.liters * 100) / 100 : null;
  const amount = vnd(data.amount), at = km(data.km);
  return liters === null || amount === null || at === undefined ? null : { vehicleId: data.vehicleId, liters, amount, km: at, full: data.full === true, note: text(data.note, 200) };
}

// Sổ nhà (ported from home_repairs, utility_readings, home_handbook_entries, home_safety_checks,
// emergency_kit_items, plants, plant_care_logs and rental_contracts).
export const HOME_INFO_GROUPS = ['power', 'network', 'schedule', 'devices'] as const;
export const SAFETY_KEYS = ['fire-extinguisher', 'smoke-detector', 'electrical', 'gas-valve', 'door-lock', 'medical-kit', 'flashlight'] as const;
export const KIT_KEYS = ['water', 'dry-food', 'meds', 'flashlight', 'power', 'cash', 'documents'] as const;
export const CHECKOUT_KEYS = ['kiem-tra-hu-hong', 'chot-dien-nuoc', 'don-ve-sinh', 'tra-chia-khoa', 'thanh-toan-du', 'nhan-lai-coc', 'chup-anh-ban-giao', 'cap-nhat-dia-chi'] as const;
export type HomeRepair = { area: string; device: string; title: string; cost: number; repairer: string; phone: string; warrantyUntil: string | null; note: string };
export type MeterReading = { kind: 'dien' | 'nuoc'; reading: number; note: string };
export type HomeInfo = { group: typeof HOME_INFO_GROUPS[number]; label: string; value: string; note: string };
export type SafetyCheck = { status: 'ok' | 'fix' | 'missing'; checkedOn: string; note: string };
export type KitItem = { quantity: number | null; expiry: string | null; note: string };
export type Plant = { name: string; waterDays: number; fertDays: number | null; lastWater: string | null; lastFert: string | null; note: string };
export type Lease = { address: string; landlord: string; phone: string; rent: number; deposit: number; startDate: string; endDate: string | null; payDay: number; checks: string[]; note: string };
const REPAIR_ID = /^r[a-z0-9]{10,32}$/, INFO_ID = /^i[a-z0-9]{10,32}$/, PLANT_ID = /^p[a-z0-9]{10,32}$/, LEASE_ID = /^l[a-z0-9]{10,32}$/;
export const METER_ID = /^m-(dien|nuoc)-(\d{4})(\d{2})$/;
export const SAFETY_ID = /^sf-([a-z-]{3,24})$/;
export const KIT_ID = /^kt-([a-z-]{3,24})$/;
const phoneText = (value: unknown) => { const t = text(value, 20); return !t || /^[+\d][\d .-]{2,19}$/.test(t) ? t : undefined; };
export function normalizeRepair(_id: string, day: string | null, data: unknown): HomeRepair | null {
  if (!validDay(day) || !obj(data)) return null;
  const title = text(data.title, 100), cost = vnd0(data.cost), phone = phoneText(data.phone), until = optDay(data.warrantyUntil);
  if (!title || cost === null || phone === undefined || until === undefined || (until !== null && until < day)) return null;
  return { area: text(data.area, 40), device: text(data.device, 60), title, cost, repairer: text(data.repairer, 60), phone, warrantyUntil: until, note: text(data.note, 300) };
}
export function normalizeMeter(id: string, day: string | null, data: unknown): MeterReading | null {
  const match = METER_ID.exec(id);
  if (!match || day !== null || !obj(data) || data.kind !== match[1] || Number(match[3]) < 1 || Number(match[3]) > 12) return null;
  const reading = typeof data.reading === 'number' && Number.isFinite(data.reading) && data.reading >= 0 && data.reading <= 10_000_000 ? Math.round(data.reading * 10) / 10 : null;
  return reading === null ? null : { kind: match[1] as MeterReading['kind'], reading, note: text(data.note, 200) };
}
export function normalizeHomeInfo(_id: string, day: string | null, data: unknown): HomeInfo | null {
  if (day !== null || !obj(data) || !inList(HOME_INFO_GROUPS, data.group)) return null;
  const label = text(data.label, 60), value = text(data.value, 200);
  return !label || !value ? null : { group: data.group, label, value, note: text(data.note, 200) };
}
export function normalizeSafety(id: string, day: string | null, data: unknown): SafetyCheck | null {
  const match = SAFETY_ID.exec(id);
  if (!match || !inList(SAFETY_KEYS, match[1]) || day !== null || !obj(data) || !inList(['ok', 'fix', 'missing'] as const, data.status) || !validDay(data.checkedOn)) return null;
  return { status: data.status, checkedOn: data.checkedOn, note: text(data.note, 200) };
}
export function normalizeKit(id: string, day: string | null, data: unknown): KitItem | null {
  const match = KIT_ID.exec(id);
  if (!match || !inList(KIT_KEYS, match[1]) || day !== null || !obj(data)) return null;
  const quantity = data.quantity == null ? null : Number.isInteger(data.quantity) && (data.quantity as number) >= 0 && (data.quantity as number) <= 100_000_000 ? data.quantity as number : undefined, expiry = optDay(data.expiry);
  return quantity === undefined || expiry === undefined ? null : { quantity, expiry, note: text(data.note, 200) };
}
export function normalizePlant(_id: string, day: string | null, data: unknown): Plant | null {
  if (day !== null || !obj(data)) return null;
  const name = text(data.name, 60), water = level(data.waterDays, 1, 60), fert = data.fertDays == null ? null : level(data.fertDays, 7, 180), lastWater = optDay(data.lastWater), lastFert = optDay(data.lastFert);
  return !name || water == null || fert === undefined || (data.fertDays != null && fert === null) || lastWater === undefined || lastFert === undefined ? null : { name, waterDays: water, fertDays: fert, lastWater, lastFert, note: text(data.note, 200) };
}
export function normalizeLease(_id: string, day: string | null, data: unknown): Lease | null {
  if (day !== null || !obj(data) || !validDay(data.startDate) || !Array.isArray(data.checks)) return null;
  const address = text(data.address, 160), phone = phoneText(data.phone), rent = vnd0(data.rent), deposit = vnd0(data.deposit), end = optDay(data.endDate), payDay = level(data.payDay, 1, 31);
  const checks = CHECKOUT_KEYS.filter(k => (data.checks as unknown[]).includes(k));
  if (!address || phone === undefined || rent === null || deposit === null || end === undefined || payDay == null || checks.length !== data.checks.length || (end !== null && end < data.startDate)) return null;
  return { address, landlord: text(data.landlord, 60), phone, rent, deposit, startDate: data.startDate, endDate: end, payDay, checks, note: text(data.note, 300) };
}

// Giấy tờ: bảo hành, bảo hiểm, thẻ thành viên, tài khoản số (ported from documents.kind=warranty,
// insurance_policies, membership_cards, digital_accounts, digital_trusted_people). Never passwords.
export const POLICY_KINDS = ['health', 'life', 'vehicle', 'home', 'travel', 'other'] as const;
export const ACCOUNT_CATEGORIES = ['mail', 'social', 'bank', 'wallet', 'work', 'cloud', 'shopping', 'other'] as const;
export type Warranty = { name: string; category: string; serial: string; store: string; purchased: string | null; until: string | null; receiptAt: string; note: string };
export type Policy = { kind: typeof POLICY_KINDS[number]; company: string; number: string; yearlyFee: number | null; renewal: string | null; claimsPhone: string; note: string; active: boolean };
export type MemberCard = { name: string; number: string; points: number | null; pointsExpiry: string | null; cardExpiry: string | null; benefits: string; note: string };
export type DigitalAccount = { service: string; login: string; category: typeof ACCOUNT_CATEGORIES[number]; status: 'active' | 'rare' | 'closed'; lastUsed: string | null; wish: '' | 'close' | 'keep' | 'handover'; note: string };
export type TrustedPerson = { name: string; phone: string; role: string };
// Chuẩn bị sẵn khi mất đồ: số tổng đài khoá thẻ, IMEI/seri máy, nơi để bản sao giấy tờ. Chỉ hiện ở Tình huống khẩn.
export type LostInfo = { bankHotline: string; phoneSerial: string; backupDocsLocation: string; note: string };
export const LOST_INFO_ID = /^lost-guide$/;
export function normalizeLostInfo(id: string, day: string | null, data: unknown): LostInfo | null {
  if (!LOST_INFO_ID.test(id) || day !== null || !obj(data)) return null;
  const info: LostInfo = { bankHotline: text(data.bankHotline, 20).replace(/[^0-9+ ]/g, '').trim(), phoneSerial: text(data.phoneSerial, 40), backupDocsLocation: text(data.backupDocsLocation, 120), note: text(data.note, 300) };
  return Object.values(info).some(v => v) ? info : null;
}
const WARRANTY_ID = /^w[a-z0-9]{10,32}$/, POLICY_ID = /^b[a-z0-9]{10,32}$/, CARD_ID = /^c[a-z0-9]{10,32}$/, ACCOUNT_ID = /^a[a-z0-9]{10,32}$/, TRUSTED_ID = /^t[a-z0-9]{10,32}$/;
export function normalizeWarranty(_id: string, day: string | null, data: unknown): Warranty | null {
  if (day !== null || !obj(data)) return null;
  const name = text(data.name, 80), purchased = optDay(data.purchased), until = optDay(data.until);
  if (!name || purchased === undefined || until === undefined || (purchased && until && until < purchased)) return null;
  return { name, category: text(data.category, 40), serial: text(data.serial, 60), store: text(data.store, 80), purchased, until, receiptAt: text(data.receiptAt, 120), note: text(data.note, 300) };
}
export function normalizePolicy(_id: string, day: string | null, data: unknown): Policy | null {
  if (day !== null || !obj(data) || !inList(POLICY_KINDS, data.kind)) return null;
  const company = text(data.company, 80), fee = data.yearlyFee == null ? null : vnd(data.yearlyFee), renewal = optDay(data.renewal), phone = phoneText(data.claimsPhone);
  if (!company || (data.yearlyFee != null && fee === null) || renewal === undefined || phone === undefined) return null;
  return { kind: data.kind, company, number: text(data.number, 40), yearlyFee: fee, renewal, claimsPhone: phone, note: text(data.note, 300), active: data.active !== false };
}
export function normalizeCard(_id: string, day: string | null, data: unknown): MemberCard | null {
  if (day !== null || !obj(data)) return null;
  const name = text(data.name, 60), points = data.points == null ? null : Number.isInteger(data.points) && (data.points as number) >= 0 && (data.points as number) <= 1e9 ? data.points as number : undefined, pe = optDay(data.pointsExpiry), ce = optDay(data.cardExpiry);
  return !name || points === undefined || pe === undefined || ce === undefined ? null : { name, number: text(data.number, 40), points, pointsExpiry: pe, cardExpiry: ce, benefits: text(data.benefits, 200), note: text(data.note, 200) };
}
export function normalizeAccount(_id: string, day: string | null, data: unknown): DigitalAccount | null {
  if (day !== null || !obj(data) || !inList(ACCOUNT_CATEGORIES, data.category) || !inList(['active', 'rare', 'closed'] as const, data.status) || !inList(['', 'close', 'keep', 'handover'] as const, data.wish)) return null;
  const service = text(data.service, 60), last = optDay(data.lastUsed);
  return !service || last === undefined ? null : { service, login: text(data.login, 80), category: data.category, status: data.status, lastUsed: last, wish: data.wish, note: text(data.note, 300) };
}
export function normalizeTrusted(_id: string, day: string | null, data: unknown): TrustedPerson | null {
  if (day !== null || !obj(data)) return null;
  const name = text(data.name, 60), phone = phoneText(data.phone);
  return !name || phone === undefined ? null : { name, phone, role: text(data.role, 160) };
}

// Sổ giá chợ (ported from price_logs).
export const PRICE_UNITS = ['kg', 'lạng', 'quả', 'vỉ', 'hộp', 'gói', 'chai', 'lít', 'bó', 'con', 'cái', 'phần'] as const;
export type PriceLog = { item: string; price: number; unit: typeof PRICE_UNITS[number]; store: string; note: string };
const PRICE_ID = /^p[a-z0-9]{10,32}$/;
export function normalizePrice(_id: string, day: string | null, data: unknown): PriceLog | null {
  if (!validDay(day) || !obj(data) || !inList(PRICE_UNITS, data.unit)) return null;
  const item = text(data.item, 60), price = vnd(data.price);
  return !item || price === null ? null : { item, price, unit: data.unit, store: text(data.store, 60), note: text(data.note, 200) };
}

// Học tập (ported from reading_books, reading_sessions, book_quotes, courses, course_lessons,
// course_practice_logs, flashcard_decks, flashcards).
export const BOOK_STATUSES = ['want', 'reading', 'paused', 'done'] as const;
export const CARD_GRADES = ['again', 'hard', 'good', 'easy'] as const;
export type Book = { title: string; author: string; totalPages: number | null; currentPage: number; status: typeof BOOK_STATUSES[number]; genre: string; rating: number | null; note: string; finishedOn: string | null };
export type ReadSession = { bookId: string; minutes: number; pages: number };
export type BookQuote = { bookId: string; text: string; page: number | null };
export type Course = { title: string; source: string; status: 'active' | 'done'; examDate: string | null; note: string };
export type Lesson = { courseId: string; title: string; order: number; doneOn: string | null };
export type Practice = { courseId: string; minutes: number; note: string };
export type Deck = { name: string; note: string };
export type Flashcard = { deckId: string; front: string; back: string; interval: number; due: string; reviews: number; lastGrade: typeof CARD_GRADES[number] | null };
export const BOOK_ID = /^b[a-z0-9]{10,32}$/, COURSE_ID = /^c[a-z0-9]{10,32}$/, DECK_ID = /^d[a-z0-9]{10,32}$/;
const READ_ID = /^r[a-z0-9]{10,32}$/, QUOTE_ID = /^q[a-z0-9]{10,32}$/, LESSON_ID = /^l[a-z0-9]{10,32}$/, PRACTICE_ID = /^p[a-z0-9]{10,32}$/, CARD_ID2 = /^k[a-z0-9]{10,32}$/;
const ref = (pattern: RegExp) => (value: unknown): value is string => typeof value === 'string' && pattern.test(value);
const count = (value: unknown, max: number) => Number.isInteger(value) && (value as number) >= 0 && (value as number) <= max ? value as number : null;
export function normalizeBook(_id: string, day: string | null, data: unknown): Book | null {
  if (day !== null || !obj(data) || !inList(BOOK_STATUSES, data.status)) return null;
  const title = text(data.title, 120), total = data.totalPages == null ? null : count(data.totalPages, 20000), current = count(data.currentPage, 20000), rating = level(data.rating), finished = optDay(data.finishedOn);
  if (!title || (data.totalPages != null && !total) || current === null || rating === undefined || finished === undefined || (total !== null && current > total)) return null;
  return { title, author: text(data.author, 80), totalPages: total, currentPage: current, status: data.status, genre: text(data.genre, 40), rating, note: text(data.note, 600), finishedOn: finished };
}
export function normalizeReadSession(_id: string, day: string | null, data: unknown): ReadSession | null {
  if (!validDay(day) || !obj(data) || !ref(BOOK_ID)(data.bookId)) return null;
  const minutes = count(data.minutes, 1440), pages = count(data.pages, 3000);
  return minutes === null || pages === null || (minutes === 0 && pages === 0) ? null : { bookId: data.bookId, minutes, pages };
}
export function normalizeQuote(_id: string, day: string | null, data: unknown): BookQuote | null {
  if (!obj(data) || (day !== null && !validDay(day)) || !ref(BOOK_ID)(data.bookId)) return null;
  const quote = text(data.text, 600), page = data.page == null ? null : count(data.page, 20000);
  return !quote || page === null && data.page != null ? null : { bookId: data.bookId, text: quote, page };
}
export function normalizeCourse(_id: string, day: string | null, data: unknown): Course | null {
  if (day !== null || !obj(data) || !inList(['active', 'done'] as const, data.status)) return null;
  const title = text(data.title, 100), exam = optDay(data.examDate);
  return !title || exam === undefined ? null : { title, source: text(data.source, 80), status: data.status, examDate: exam, note: text(data.note, 400) };
}
export function normalizeLesson(_id: string, day: string | null, data: unknown): Lesson | null {
  if (day !== null || !obj(data) || !ref(COURSE_ID)(data.courseId)) return null;
  const title = text(data.title, 120), order = count(data.order, 10000), done = optDay(data.doneOn);
  return !title || order === null || done === undefined ? null : { courseId: data.courseId, title, order, doneOn: done };
}
export function normalizePractice(_id: string, day: string | null, data: unknown): Practice | null {
  if (!validDay(day) || !obj(data) || !ref(COURSE_ID)(data.courseId)) return null;
  const minutes = count(data.minutes, 1440);
  return !minutes ? null : { courseId: data.courseId, minutes, note: text(data.note, 200) };
}
export function normalizeDeck(_id: string, day: string | null, data: unknown): Deck | null {
  if (day !== null || !obj(data)) return null;
  const name = text(data.name, 60);
  return !name ? null : { name, note: text(data.note, 200) };
}
export function normalizeFlashcard(_id: string, day: string | null, data: unknown): Flashcard | null {
  if (day !== null || !obj(data) || !ref(DECK_ID)(data.deckId) || !validDay(data.due)) return null;
  const front = text(data.front, 300), back = text(data.back, 600), interval = count(data.interval, 365), reviews = count(data.reviews, 100000);
  const grade = data.lastGrade == null ? null : inList(CARD_GRADES, data.lastGrade) ? data.lastGrade : undefined;
  return !front || !back || interval === null || reviews === null || grade === undefined ? null : { deckId: data.deckId, front, back, interval, due: data.due, reviews, lastGrade: grade };
}

// Mục tiêu (ported from goals, goal_progress_logs, challenges, bucket_list_items, vision_boards.motto).
export type Goal = { title: string; detail: string; unit: string; target: number | null; current: number; deadline: string | null; done: boolean; archived: boolean };
export type GoalProgress = { goalId: string; value: number };
export type Challenge = { title: string; why: string; days: number; startDate: string; checkins: string[]; status: 'active' | 'done' | 'stopped' };
export type BucketItem = { title: string; category: string; cost: number | null; note: string; doneOn: string | null; reflection: string };
export type YearMotto = { text: string };
export const GOAL_ID = /^g[a-z0-9]{10,32}$/;
export const GOAL_PROGRESS_ID = /^gp-(g[a-z0-9]{10,32})-(\d{4})(\d{2})(\d{2})$/;
const CHALLENGE_ID = /^h[a-z0-9]{10,32}$/, BUCKET_ID = /^w[a-z0-9]{10,32}$/;
export const MOTTO_ID = /^motto-(\d{4})$/;
const amountNum = (value: unknown) => typeof value === 'number' && Number.isFinite(value) && Math.abs(value) <= 1e12 ? Math.round(value * 100) / 100 : null;
export function normalizeGoal(_id: string, day: string | null, data: unknown): Goal | null {
  if (day !== null || !obj(data)) return null;
  const title = text(data.title, 100), target = data.target == null ? null : amountNum(data.target), current = amountNum(data.current), deadline = optDay(data.deadline);
  if (!title || (data.target != null && (target === null || target <= 0)) || current === null || current < 0 || deadline === undefined) return null;
  return { title, detail: text(data.detail, 400), unit: text(data.unit, 20), target, current, deadline, done: data.done === true, archived: data.archived === true };
}
export function normalizeGoalProgress(id: string, day: string | null, data: unknown): GoalProgress | null {
  const match = GOAL_PROGRESS_ID.exec(id);
  if (!match || !validDay(day) || idDay(match, 2) !== day || !obj(data) || data.goalId !== match[1]) return null;
  const value = amountNum(data.value);
  return value === null || value < 0 ? null : { goalId: match[1], value };
}
export function normalizeChallenge(_id: string, day: string | null, data: unknown): Challenge | null {
  if (day !== null || !obj(data) || !validDay(data.startDate) || !Array.isArray(data.checkins) || data.checkins.length > 400 || !inList(['active', 'done', 'stopped'] as const, data.status)) return null;
  const title = text(data.title, 80), days = level(data.days, 3, 365);
  const checkins = [...new Set(data.checkins as unknown[])];
  if (!title || days == null || checkins.length !== data.checkins.length || !checkins.every(d => validDay(d) && (d as string) >= (data.startDate as string))) return null;
  return { title, why: text(data.why, 200), days, startDate: data.startDate, checkins: (checkins as string[]).sort(), status: data.status };
}
export function normalizeBucket(_id: string, day: string | null, data: unknown): BucketItem | null {
  if (day !== null || !obj(data)) return null;
  const title = text(data.title, 100), cost = data.cost == null ? null : vnd(data.cost), done = optDay(data.doneOn);
  return !title || (data.cost != null && cost === null) || done === undefined ? null : { title, category: text(data.category, 40), cost, note: text(data.note, 300), doneOn: done, reflection: text(data.reflection, 300) };
}
export function normalizeMotto(id: string, day: string | null, data: unknown): YearMotto | null {
  if (!MOTTO_ID.test(id) || day !== null || !obj(data)) return null;
  const t = text(data.text, 160);
  return t ? { text: t } : null;
}

// Nhìn lại (ported from memories, future_letters, decisions, weekly_reviews). Memory photos live in the
// account's file store; an item only keeps their ids.
export const MEMORY_TAGS = ['childhood', 'family', 'school', 'friends', 'love', 'homeland', 'milestone', 'other'] as const;
export type MemoryTag = typeof MEMORY_TAGS[number];
export type Memory = { title: string; story: string; year: number | null; month: number | null; dayOfMonth: number | null; approx: boolean; people: string; place: string; photos: string[]; tag?: MemoryTag };
export type FutureLetter = { title: string; body: string; openOn: string; opened: boolean };
export type Decision = { title: string; topic: string; decision: string; reason: string; expected: string; reviewOn: string | null; reviewedOn: string | null; outcome: string; rating: number | null; lesson: string };
export type WeekReview = { good: string[]; notGood: string; lesson: string; nextFocus: string };
const MEMORY_ID = /^m[a-z0-9]{10,32}$/, LETTER_ID = /^l[a-z0-9]{10,32}$/, DECISION_ID = /^d[a-z0-9]{10,32}$/;
export const WEEK_ID = /^w-(\d{4})(\d{2})(\d{2})$/;
export const PHOTO_ID = /^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/;
export function normalizeMemory(_id: string, day: string | null, data: unknown): Memory | null {
  if (day !== null || !obj(data) || !Array.isArray(data.photos) || data.photos.length > 6 || !data.photos.every(p => typeof p === 'string' && PHOTO_ID.test(p))) return null;
  const title = text(data.title, 100), year = data.year == null ? null : level(data.year, 1900, 2100), month = data.month == null ? null : level(data.month, 1, 12), dom = data.dayOfMonth == null ? null : level(data.dayOfMonth, 1, 31);
  if (!title || year === undefined || month === undefined || dom === undefined || (month !== null && year === null) || (dom !== null && month === null)) return null;
  const tag = (MEMORY_TAGS as readonly unknown[]).includes(data.tag) ? data.tag as MemoryTag : 'other';
  return { title, story: text(data.story, 4000), year, month, dayOfMonth: dom, approx: data.approx === true && year !== null, people: text(data.people, 120), place: text(data.place, 120), photos: [...new Set(data.photos as string[])], tag };
}
export function normalizeLetter(_id: string, day: string | null, data: unknown): FutureLetter | null {
  if (!validDay(day) || !obj(data) || !validDay(data.openOn) || (data.openOn as string) <= day) return null;
  const title = text(data.title, 100), body = text(data.body, 6000);
  return !title || !body ? null : { title, body, openOn: data.openOn as string, opened: data.opened === true };
}
export function normalizeDecision(_id: string, day: string | null, data: unknown): Decision | null {
  if (!validDay(day) || !obj(data)) return null;
  const title = text(data.title, 100), review = optDay(data.reviewOn), reviewed = optDay(data.reviewedOn), rating = level(data.rating);
  if (!title || review === undefined || reviewed === undefined || rating === undefined || (review !== null && review <= day)) return null;
  return { title, topic: text(data.topic, 30), decision: text(data.decision, 600), reason: text(data.reason, 600), expected: text(data.expected, 400), reviewOn: review, reviewedOn: reviewed, outcome: text(data.outcome, 600), rating, lesson: text(data.lesson, 400) };
}
export function normalizeWeek(id: string, day: string | null, data: unknown): WeekReview | null {
  if (!validDay(day) || idDay(WEEK_ID.exec(id)) !== day || new Date(day + 'T00:00:00Z').getUTCDay() !== 1 || !obj(data) || !Array.isArray(data.good) || data.good.length > 3) return null;
  const good = (data.good as unknown[]).map(g => text(g, 200)).filter(Boolean);
  const review = { good, notGood: text(data.notGood, 300), lesson: text(data.lesson, 300), nextFocus: text(data.nextFocus, 300) };
  return good.length || review.notGood || review.lesson || review.nextFocus ? review : null;
}

// Tiền bổ sung (ported from no_spend_days, savings_challenges_52, net_worth_assets/snapshots,
// investments/investment_values, retirement profile, income_sources, work_places/work_shifts
// and event_budgets/event_budget_items).
export const NO_SPEND_ID = /^ns-(\d{4})(\d{2})(\d{2})$/;
export const C52_ID = /^c52-[a-z0-9]{8,24}$/;
export const ASSET_ID = /^n[a-z0-9]{10,32}$/;
export const NET_WORTH_ID = /^nw-(\d{4})(\d{2})$/;
export const INVEST_ID = /^v[a-z0-9]{10,32}$/;
export const INVEST_VALUE_ID = /^vv-(v[a-z0-9]{10,32})-(\d{4})(\d{2})(\d{2})$/;
export const RETIRE_ID = /^rt-profile$/;
export const SIDE_ID = /^o[a-z0-9]{10,32}$/;
export const PLACE_ID = /^p[a-z0-9]{10,32}$/;
export const SHIFT_ID = /^f[a-z0-9]{10,32}$/;
export const SETTLE_ID = /^st-(p[a-z0-9]{10,32})-(\d{4})(\d{2})$/;
export const EVENT_ID = /^e[a-z0-9]{10,32}$/;
export const EVENT_ITEM_ID = /^ei-(e[a-z0-9]{10,32})-[a-z0-9]{4,12}$/;
export const ASSET_KINDS = ['cash', 'bank', 'gold', 'vehicle', 'property', 'other'] as const;
export const INVEST_KINDS = ['savings', 'gold', 'stocks', 'fund', 'other'] as const;
export const SIDE_KINDS = ['freelance', 'sales', 'content', 'tutor', 'other'] as const;
export type NoSpendDay = { note: string };
export type Challenge52 = { mode: 'asc' | 'desc'; base: number; jarId: string | null; autoRecord: boolean; startDate: string; marked: number[] };
export type Asset = { name: string; kind: typeof ASSET_KINDS[number]; amount: number; note: string };
export type NetWorthSnapshot = { jars: number; assets: number; investments: number; debts: number; net: number };
export type Investment = { name: string; kind: typeof INVEST_KINDS[number]; principal: number; startDate: string; note: string; status: 'active' | 'closed'; closedValue: number | null; closedDate: string | null; maturityDate: string | null; interestRate: number | null; termMonths: number | null };
export type InvestValue = { investId: string; value: number };
export type RetireProfile = { birthYear: number; gender: 'male' | 'female'; yearsContributed: number; avgSalary: number; retirementAge: number; desiredMonthly: number; stillContributing: boolean };
export type SideSource = { name: string; kind: typeof SIDE_KINDS[number]; note: string };
export type WorkPlace = { name: string; hourlyRate: number; sideId: string | null; note: string };
export type WorkShift = { placeId: string; placeName: string; start: string; end: string; rate: number; bonus: number; note: string };
export type ShiftSettlement = { incomeId: string; amount: number };
// A trip is an event with a return date, a destination and its own savings goal (GĐ10.2).
// tasks: việc cần làm trước chuyến đi (đặt vé, nhờ trông nhà…), tối đa 20 việc.
export type TripTask = { title: string; done: boolean };
export type TripInfo = { destination: string; endDate: string | null; savingsTarget: number | null; saved: number; tasks?: TripTask[] };
export type EventBudget = { name: string; eventDate: string | null; note: string; closed: boolean; trip?: TripInfo };
export type EventItem = { eventId: string; name: string; planned: number; sort: number };
const signedVnd = (value: unknown) => Number.isSafeInteger(value) && Math.abs(value as number) <= 1_000_000_000_000 ? value as number : null;
const order = (value: unknown) => Number.isInteger(value) && (value as number) >= 0 && (value as number) <= 10000 ? value as number : 0;
const mondayDay = (value: unknown) => validDay(value) && new Date(value + 'T00:00:00Z').getUTCDay() === 1;
export function normalizeNoSpend(id: string, day: string | null, data: unknown): NoSpendDay | null {
  return validDay(day) && idDay(NO_SPEND_ID.exec(id)) === day && obj(data) ? { note: text(data.note, 100) } : null;
}
export function normalizeChallenge52(_id: string, day: string | null, data: unknown): Challenge52 | null {
  if (day !== null || !obj(data) || (data.mode !== 'asc' && data.mode !== 'desc') || !mondayDay(data.startDate) || !Array.isArray(data.marked) || data.marked.length > 52) return null;
  const base = Number.isSafeInteger(data.base) && (data.base as number) >= 1000 && (data.base as number) <= 10_000_000 ? data.base as number : null;
  const marked = [...new Set(data.marked as unknown[])];
  if (base === null || marked.length !== data.marked.length || !marked.every(w => Number.isInteger(w) && (w as number) >= 1 && (w as number) <= 52)) return null;
  const jarId = data.jarId == null ? null : typeof data.jarId === 'string' && JAR_ID.test(data.jarId) ? data.jarId : undefined;
  if (jarId === undefined) return null;
  return { mode: data.mode, base, jarId, autoRecord: jarId !== null && data.autoRecord === true, startDate: data.startDate as string, marked: (marked as number[]).sort((a, b) => a - b) };
}
export function normalizeAsset(_id: string, day: string | null, data: unknown): Asset | null {
  if (day !== null || !obj(data)) return null;
  const name = text(data.name, 60), amount = vnd0(data.amount);
  return !name || amount === null || !inList(ASSET_KINDS, data.kind) ? null : { name, kind: data.kind, amount, note: text(data.note, 200) };
}
export function normalizeNetWorth(id: string, day: string | null, data: unknown): NetWorthSnapshot | null {
  if (!NET_WORTH_ID.test(id) || day !== null || !obj(data)) return null;
  const [jars, assets, investments, debts, net] = ['jars', 'assets', 'investments', 'debts', 'net'].map(k => signedVnd(data[k]));
  if ([jars, assets, investments, debts, net].some(v => v === null) || jars! < 0 || assets! < 0 || investments! < 0 || debts! < 0 || net !== jars! + assets! + investments! - debts!) return null;
  return { jars: jars!, assets: assets!, investments: investments!, debts: debts!, net: net! };
}
export function normalizeInvestment(_id: string, day: string | null, data: unknown): Investment | null {
  if (day !== null || !obj(data) || !inList(INVEST_KINDS, data.kind) || !validDay(data.startDate) || (data.status !== 'active' && data.status !== 'closed')) return null;
  const name = text(data.name, 60), principal = vnd0(data.principal);
  const closedValue = data.status === 'closed' ? vnd0(data.closedValue) : null, closedDate = data.status === 'closed' ? optDay(data.closedDate) : null;
  const maturityDate = data.kind === 'savings' ? optDay(data.maturityDate) : null;
  const rate = data.kind !== 'savings' || data.interestRate == null ? null : typeof data.interestRate === 'number' && data.interestRate >= 0 && data.interestRate <= 30 ? Math.round(data.interestRate * 100) / 100 : undefined;
  const term = data.kind !== 'savings' || data.termMonths == null ? null : Number.isInteger(data.termMonths) && (data.termMonths as number) >= 1 && (data.termMonths as number) <= 120 ? data.termMonths as number : undefined;
  if (!name || principal === null || (data.status === 'closed' && (closedValue === null || !closedDate)) || closedDate === undefined || maturityDate === undefined || rate === undefined || term === undefined) return null;
  return { name, kind: data.kind, principal, startDate: data.startDate, note: text(data.note, 300), status: data.status, closedValue, closedDate: closedDate ?? null, maturityDate, interestRate: rate, termMonths: term };
}
export function normalizeInvestValue(id: string, day: string | null, data: unknown): InvestValue | null {
  const match = INVEST_VALUE_ID.exec(id);
  if (!match || !validDay(day) || idDay(match, 2) !== day || !obj(data) || data.investId !== match[1]) return null;
  const value = vnd0(data.value);
  return value === null ? null : { investId: match[1], value };
}
export function normalizeRetire(id: string, day: string | null, data: unknown): RetireProfile | null {
  if (!RETIRE_ID.test(id) || day !== null || !obj(data) || (data.gender !== 'male' && data.gender !== 'female')) return null;
  const birthYear = Number.isInteger(data.birthYear) && (data.birthYear as number) >= 1940 && (data.birthYear as number) <= 2015 ? data.birthYear as number : null;
  const years = typeof data.yearsContributed === 'number' && data.yearsContributed >= 0 && data.yearsContributed <= 50 ? Math.round(data.yearsContributed * 2) / 2 : null;
  const age = Number.isInteger(data.retirementAge) && (data.retirementAge as number) >= 40 && (data.retirementAge as number) <= 75 ? data.retirementAge as number : null;
  const salary = vnd0(data.avgSalary), desired = vnd0(data.desiredMonthly);
  if (birthYear === null || years === null || age === null || salary === null || desired === null) return null;
  return { birthYear, gender: data.gender, yearsContributed: years, avgSalary: salary, retirementAge: age, desiredMonthly: desired, stillContributing: data.stillContributing !== false };
}
export function normalizeSide(_id: string, day: string | null, data: unknown): SideSource | null {
  if (day !== null || !obj(data) || !inList(SIDE_KINDS, data.kind)) return null;
  const name = text(data.name, 60);
  return name ? { name, kind: data.kind, note: text(data.note, 200) } : null;
}
export function normalizePlace(_id: string, day: string | null, data: unknown): WorkPlace | null {
  if (day !== null || !obj(data)) return null;
  const name = text(data.name, 60), rate = vnd(data.hourlyRate);
  const sideId = data.sideId == null ? null : typeof data.sideId === 'string' && SIDE_ID.test(data.sideId) ? data.sideId : undefined;
  return !name || rate === null || rate > 10_000_000 || sideId === undefined ? null : { name, hourlyRate: rate, sideId, note: text(data.note, 200) };
}
export function normalizeShift(_id: string, day: string | null, data: unknown): WorkShift | null {
  if (!validDay(day) || !obj(data) || typeof data.placeId !== 'string' || !PLACE_ID.test(data.placeId)) return null;
  const start = clock(data.start), end = clock(data.end), rate = vnd(data.rate), bonus = vnd0(data.bonus ?? 0), placeName = text(data.placeName, 60);
  return !start || !end || start === end || rate === null || rate > 10_000_000 || bonus === null || !placeName ? null : { placeId: data.placeId, placeName, start, end, rate, bonus, note: text(data.note, 200) };
}
export function normalizeSettlement(id: string, day: string | null, data: unknown): ShiftSettlement | null {
  if (!SETTLE_ID.test(id) || day !== null || !obj(data) || typeof data.incomeId !== 'string' || !INCOME_ID.test(data.incomeId)) return null;
  const amount = vnd(data.amount);
  return amount === null ? null : { incomeId: data.incomeId, amount };
}
export function normalizeEvent(_id: string, day: string | null, data: unknown): EventBudget | null {
  if (day !== null || !obj(data)) return null;
  const name = text(data.name, 80), eventDate = optDay(data.eventDate);
  if (!name || eventDate === undefined) return null;
  const ev: EventBudget = { name, eventDate, note: text(data.note, 300), closed: data.closed === true };
  if (data.trip == null) return ev;
  if (!obj(data.trip)) return null;
  const endDate = optDay(data.trip.endDate), target = data.trip.savingsTarget == null ? null : vnd(data.trip.savingsTarget), saved = vnd0(data.trip.saved ?? 0);
  if (endDate === undefined || (data.trip.savingsTarget != null && target === null) || saved === null || (endDate && eventDate && endDate < eventDate)) return null;
  const trip: TripInfo = { destination: text(data.trip.destination, 80), endDate, savingsTarget: target, saved };
  if (data.trip.tasks != null) {
    if (!Array.isArray(data.trip.tasks) || data.trip.tasks.length > 20) return null;
    const tasks: TripTask[] = [];
    for (const t of data.trip.tasks) { if (!obj(t)) return null; const title = text(t.title, 80); if (!title || tasks.some(x => x.title.toLocaleLowerCase('vi') === title.toLocaleLowerCase('vi'))) return null; tasks.push({ title, done: t.done === true }); }
    if (tasks.length) trip.tasks = tasks;
  }
  return { ...ev, trip };
}
export function normalizeEventItem(id: string, day: string | null, data: unknown): EventItem | null {
  const match = EVENT_ITEM_ID.exec(id);
  if (!match || day !== null || !obj(data) || data.eventId !== match[1]) return null;
  const name = text(data.name, 60), planned = vnd0(data.planned ?? 0);
  return !name || planned === null ? null : { eventId: match[1], name, planned, sort: order(data.sort) };
}

// Cai thói quen xấu và thời gian màn hình (ported from quit_habits, quit_logs, screen_logs).
export type QuitHabit = { name: string; dailyCost: number; startDate: string; note: string; archived: boolean };
export type QuitLog = { quitId: string; kind: 'craving' | 'slip'; note: string };
export type ScreenLog = { minutes: number };
export type ScreenLimit = { minutes: number };
export const QUIT_ID = /^q[a-z0-9]{10,32}$/;
export const QUIT_LOG_ID = /^u[a-z0-9]{10,32}$/;
export const SCREEN_ID = /^sc-(\d{4})(\d{2})(\d{2})$/;
export const SCREEN_LIMIT_ID = /^sc-limit$/;
export function normalizeQuit(_id: string, day: string | null, data: unknown): QuitHabit | null {
  if (day !== null || !obj(data) || !validDay(data.startDate)) return null;
  const name = text(data.name, 60), cost = data.dailyCost == null ? 0 : Number.isSafeInteger(data.dailyCost) && (data.dailyCost as number) >= 0 && (data.dailyCost as number) <= 10_000_000 ? data.dailyCost as number : null;
  return !name || cost === null ? null : { name, dailyCost: cost, startDate: data.startDate, note: text(data.note, 300), archived: data.archived === true };
}
export function normalizeQuitLog(_id: string, day: string | null, data: unknown): QuitLog | null {
  if (!validDay(day) || !obj(data) || typeof data.quitId !== 'string' || !QUIT_ID.test(data.quitId) || (data.kind !== 'craving' && data.kind !== 'slip')) return null;
  return { quitId: data.quitId, kind: data.kind, note: text(data.note, 200) };
}
export function normalizeScreen(id: string, day: string | null, data: unknown): ScreenLog | null {
  if (!validDay(day) || idDay(SCREEN_ID.exec(id)) !== day || !obj(data)) return null;
  return Number.isInteger(data.minutes) && (data.minutes as number) >= 0 && (data.minutes as number) <= 1440 ? { minutes: data.minutes as number } : null;
}
export function normalizeScreenLimit(id: string, day: string | null, data: unknown): ScreenLimit | null {
  if (!SCREEN_LIMIT_ID.test(id) || day !== null || !obj(data)) return null;
  return Number.isInteger(data.minutes) && (data.minutes as number) >= 15 && (data.minutes as number) <= 1440 ? { minutes: data.minutes as number } : null;
}

// Cho mượn đồ, sổ quà tặng và pin xã hội (ported from lent_items, gifts, received_gifts,
// social_battery_logs). They live beside people so a borrower or recipient can be linked.
export const SOCIAL_KINDS = ['friends', 'family', 'colleagues', 'date', 'other'] as const;
export const GIFT_STATUSES = ['pending', 'bought', 'given'] as const;
export type LentItem = { itemName: string; borrower: string; personId: string | null; borrowedDate: string; dueDate: string | null; returnedDate: string | null; note: string };
export type GiftPlan = { recipient: string; personId: string | null; occasion: string; occasionDate: string | null; idea: string; budget: number; actual: number | null; status: typeof GIFT_STATUSES[number]; note: string };
export type GiftGot = { giver: string; occasion: string; giftName: string; receivedDate: string; thanked: boolean; note: string };
export type SocialLog = { title: string; kind: typeof SOCIAL_KINDS[number]; energy: number; note: string };
export type SocialGoal = { weeklyGoal: number };
export const LENT_ID = /^ln[a-z0-9]{10,32}$/;
export const GIFT_ID = /^gf[a-z0-9]{10,32}$/;
export const GIFT_GOT_ID = /^gr[a-z0-9]{10,32}$/;
export const SOCIAL_ID = /^sb[a-z0-9]{10,32}$/;
export const SOCIAL_GOAL_ID = /^sb-goal$/;
const personRef = (value: unknown) => value == null || value === '' ? null : typeof value === 'string' && PERSON_ID.test(value) ? value : undefined;
export function normalizeLent(_id: string, day: string | null, data: unknown): LentItem | null {
  if (day !== null || !obj(data) || !validDay(data.borrowedDate)) return null;
  const itemName = text(data.itemName, 80), borrower = text(data.borrower, 60), personId = personRef(data.personId), dueDate = optDay(data.dueDate), returnedDate = optDay(data.returnedDate);
  if (!itemName || !borrower || personId === undefined || dueDate === undefined || returnedDate === undefined) return null;
  if ((dueDate && dueDate < data.borrowedDate) || (returnedDate && returnedDate < data.borrowedDate)) return null;
  return { itemName, borrower, personId, borrowedDate: data.borrowedDate, dueDate, returnedDate, note: text(data.note, 300) };
}
export function normalizeGift(_id: string, day: string | null, data: unknown): GiftPlan | null {
  if (day !== null || !obj(data) || !inList(GIFT_STATUSES, data.status)) return null;
  const recipient = text(data.recipient, 60), occasion = text(data.occasion, 60), personId = personRef(data.personId), occasionDate = optDay(data.occasionDate);
  const budget = vnd0(data.budget ?? 0), actual = data.actual == null ? null : vnd0(data.actual);
  if (!recipient || !occasion || personId === undefined || occasionDate === undefined || budget === null || (data.actual != null && actual === null)) return null;
  return { recipient, personId, occasion, occasionDate, idea: text(data.idea, 120), budget, actual, status: data.status, note: text(data.note, 300) };
}
export function normalizeGiftGot(_id: string, day: string | null, data: unknown): GiftGot | null {
  if (day !== null || !obj(data) || !validDay(data.receivedDate)) return null;
  const giver = text(data.giver, 60), giftName = text(data.giftName, 80);
  return !giver || !giftName ? null : { giver, occasion: text(data.occasion, 60), giftName, receivedDate: data.receivedDate, thanked: data.thanked === true, note: text(data.note, 300) };
}
export function normalizeSocial(_id: string, day: string | null, data: unknown): SocialLog | null {
  if (!validDay(day) || !obj(data) || !inList(SOCIAL_KINDS, data.kind) || !Number.isInteger(data.energy) || (data.energy as number) < -2 || (data.energy as number) > 2) return null;
  const title = text(data.title, 80);
  return title ? { title, kind: data.kind, energy: data.energy as number, note: text(data.note, 300) } : null;
}
export function normalizeSocialGoal(id: string, day: string | null, data: unknown): SocialGoal | null {
  if (!SOCIAL_GOAL_ID.test(id) || day !== null || !obj(data)) return null;
  return Number.isInteger(data.weeklyGoal) && (data.weeklyGoal as number) >= 1 && (data.weeklyGoal as number) <= 14 ? { weeklyGoal: data.weeklyGoal as number } : null;
}

// Đơn hàng online (ported from online_orders); kept beside the price book.
export const ORDER_STATUSES = ['da-dat', 'dang-giao', 'da-nhan', 'da-huy'] as const;
export type OnlineOrder = { itemName: string; shop: string; price: number; orderDate: string; expectedDate: string | null; status: typeof ORDER_STATUSES[number]; receivedDate: string | null; note: string };
export const ORDER_ID = /^od[a-z0-9]{10,32}$/;
export function normalizeOrder(_id: string, day: string | null, data: unknown): OnlineOrder | null {
  if (day !== null || !obj(data) || !validDay(data.orderDate) || !inList(ORDER_STATUSES, data.status)) return null;
  const itemName = text(data.itemName, 80), price = vnd0(data.price ?? 0), expectedDate = optDay(data.expectedDate), receivedDate = optDay(data.receivedDate);
  if (!itemName || price === null || expectedDate === undefined || receivedDate === undefined) return null;
  return { itemName, shop: text(data.shop, 60), price, orderDate: data.orderDate, expectedDate, status: data.status, receivedDate: data.status === 'da-nhan' ? receivedDate : null, note: text(data.note, 300) };
}

// Món tủ của tôi, sổ quán ngon và tiếp khách (ported from custom_recipes + recipe_stats,
// restaurants and guest_events).
export const EATERY_STATUSES = ['tried', 'want'] as const;
export type MyDish = { name: string; minutes: number | null; cost: number | null; servings: number | null; ingredients: string[]; steps: string[]; note: string; rating: number; cookCount: number; lastCooked: string | null };
export type Eatery = { name: string; area: string; status: typeof EATERY_STATUSES[number]; bestDish: string; rating: number | null; avgPrice: number | null; lastVisit: string | null; wantReason: string; wantSource: string; note: string };
export type HostMenuItem = { ref: string; title: string };
export type HostCheck = { key: string; label: string; done: boolean };
export type HostEvent = { title: string; eventDate: string; guestCount: number; note: string; menu: HostMenuItem[]; checklist: HostCheck[]; shoppingAdded: boolean };
export const DISH_ID = /^d[a-z0-9]{10,32}$/;
export const EATERY_ID = /^r[a-z0-9]{10,32}$/;
export const HOST_ID = /^g[a-z0-9]{10,32}$/;
const HOST_REF = /^(r:[a-z0-9-]{1,40}|d:d[a-z0-9]{10,32})$/;
const HOST_KEY = /^[a-z0-9-]{1,24}$/;
const lines = (value: unknown, maxRows: number, maxLen: number) => Array.isArray(value) ? value.slice(0, maxRows).map(row => text(row, maxLen)).filter(Boolean) : [];
const optInt = (value: unknown, min: number, max: number) => value == null || value === '' ? null : Number.isInteger(value) && (value as number) >= min && (value as number) <= max ? value as number : undefined;
export function normalizeDish(_id: string, day: string | null, data: unknown): MyDish | null {
  if (day !== null || !obj(data)) return null;
  const name = text(data.name, 80), minutes = optInt(data.minutes, 1, 1440), cost = optInt(data.cost, 0, 50_000_000), servings = optInt(data.servings, 1, 50);
  const rating = data.rating == null ? 0 : optInt(data.rating, 0, 5), cookCount = count(data.cookCount ?? 0, 100000), lastCooked = optDay(data.lastCooked);
  if (!name || minutes === undefined || cost === undefined || servings === undefined || rating == null || cookCount === null || lastCooked === undefined) return null;
  return { name, minutes, cost, servings, ingredients: lines(data.ingredients, 30, 80), steps: lines(data.steps, 15, 300), note: text(data.note, 300), rating, cookCount, lastCooked };
}
export function normalizeEatery(_id: string, day: string | null, data: unknown): Eatery | null {
  if (day !== null || !obj(data) || !inList(EATERY_STATUSES, data.status)) return null;
  const name = text(data.name, 80), area = text(data.area, 60), rating = optInt(data.rating, 1, 5), avgPrice = optInt(data.avgPrice, 0, 50_000_000), lastVisit = optDay(data.lastVisit);
  if (!name || !area || rating === undefined || avgPrice === undefined || lastVisit === undefined) return null;
  const tried = data.status === 'tried';
  return { name, area, status: data.status, bestDish: tried ? text(data.bestDish, 80) : '', rating: tried ? rating : null, avgPrice, lastVisit: tried ? lastVisit : null, wantReason: tried ? '' : text(data.wantReason, 160), wantSource: tried ? '' : text(data.wantSource, 80), note: text(data.note, 300) };
}
export function normalizeHost(_id: string, day: string | null, data: unknown): HostEvent | null {
  if (day !== null || !obj(data) || !validDay(data.eventDate) || !Number.isInteger(data.guestCount) || (data.guestCount as number) < 1 || (data.guestCount as number) > 50) return null;
  const title = text(data.title, 80);
  if (!title || !Array.isArray(data.menu) || !Array.isArray(data.checklist)) return null;
  const menu: HostMenuItem[] = [], checklist: HostCheck[] = [];
  for (const row of data.menu.slice(0, 12)) {
    if (!obj(row) || typeof row.ref !== 'string' || !HOST_REF.test(row.ref) || menu.some(m => m.ref === row.ref)) return null;
    const label = text(row.title, 80); if (!label) return null;
    menu.push({ ref: row.ref, title: label });
  }
  for (const row of data.checklist.slice(0, 20)) {
    if (!obj(row) || typeof row.key !== 'string' || !HOST_KEY.test(row.key) || checklist.some(c => c.key === row.key)) return null;
    const label = text(row.label, 120); if (!label) return null;
    checklist.push({ key: row.key, label, done: row.done === true });
  }
  return { title, eventDate: data.eventDate, guestCount: data.guestCount as number, note: text(data.note, 300), menu, checklist, shoppingAdded: data.shoppingAdded === true };
}

// Góc Bình Yên 7 ngày (ported from the package's calm_program_7 setting).
export type CalmDay = { answer: string; completedDate: string };
export type CalmRun = { startDate: string; days: Record<string, CalmDay>; finishedAt: string | null; completedRuns: number; totalAnswers: number };
export const CALM_RUN_ID = /^cm-run$/;
export function normalizeCalmRun(id: string, day: string | null, data: unknown): CalmRun | null {
  if (!CALM_RUN_ID.test(id) || day !== null || !obj(data) || !validDay(data.startDate) || !obj(data.days)) return null;
  const finishedAt = optDay(data.finishedAt), completedRuns = count(data.completedRuns ?? 0, 10000), totalAnswers = count(data.totalAnswers ?? 0, 100000);
  if (finishedAt === undefined || completedRuns === null || totalAnswers === null) return null;
  const days: Record<string, CalmDay> = {};
  for (let n = 1; n <= 7; n++) {
    const row = (data.days as Record<string, unknown>)[String(n)];
    if (row === undefined) continue;
    if (!obj(row) || !validDay(row.completedDate) || row.completedDate < data.startDate) return null;
    const answer = text(row.answer, 600); if (!answer) return null;
    days[String(n)] = { answer, completedDate: row.completedDate };
  }
  for (const key of Object.keys(data.days as object)) if (!/^[1-7]$/.test(key)) return null;
  // Days are done in order: no gaps before the last finished day.
  const done = Object.keys(days).map(Number).sort((a, b) => a - b);
  if (done.some((n, i) => n !== i + 1)) return null;
  if (finishedAt !== null && done.length !== 7) return null;
  return { startDate: data.startDate, days, finishedAt, completedRuns, totalAnswers };
}

// ---- Đợt 7.4 ----
const KEY = /^[a-z0-9]{4,16}$/;
const flags = <K extends string>(value: unknown, keys: readonly K[]) => {
  if (value == null) return {} as Partial<Record<K, boolean>>;
  if (!obj(value)) return null;
  const out: Partial<Record<K, boolean>> = {};
  for (const [k, v] of Object.entries(value)) { if (!(keys as readonly string[]).includes(k) || typeof v !== 'boolean') return null; if (v) out[k as K] = true; }
  return out;
};

// Chờ xem/đọc (ported from watchlist_items).
export const WATCH_KINDS = ['phim', 'sach', 'bai-viet', 'video'] as const;
export const WATCH_PRIORITIES = ['cao', 'thuong', 'thap'] as const;
export type WatchItem = { title: string; kind: typeof WATCH_KINDS[number]; estMinutes: number; priority: typeof WATCH_PRIORITIES[number]; note: string; doneDate: string | null };
export const WATCH_ID = /^wl[a-z0-9]{10,32}$/;
export function normalizeWatch(_id: string, day: string | null, data: unknown): WatchItem | null {
  if (day !== null || !obj(data) || !inList(WATCH_KINDS, data.kind) || !inList(WATCH_PRIORITIES, data.priority)) return null;
  const title = text(data.title, 120), est = count(data.estMinutes ?? 0, 10000), doneDate = optDay(data.doneDate);
  return !title || est === null || doneDate === undefined ? null : { title, kind: data.kind, estMinutes: est, priority: data.priority, note: text(data.note, 300), doneDate };
}

// Dự án cá nhân có mốc (ported from projects, project_milestones, project_tasks), kept as one record.
export type ProjectMilestone = { key: string; title: string };
export type ProjectTask = { key: string; milestone: string | null; title: string; done: boolean; doneDate: string | null };
export type Project = { name: string; description: string; deadline: string | null; status: 'active' | 'done'; doneDate: string | null; milestones: ProjectMilestone[]; tasks: ProjectTask[] };
export const PROJECT_ID = /^pj[a-z0-9]{10,32}$/;
export function normalizeProject(_id: string, day: string | null, data: unknown): Project | null {
  if (day !== null || !obj(data) || (data.status !== 'active' && data.status !== 'done') || !Array.isArray(data.milestones) || !Array.isArray(data.tasks)) return null;
  const name = text(data.name, 80), deadline = optDay(data.deadline), doneDate = optDay(data.doneDate);
  if (!name || deadline === undefined || doneDate === undefined || data.milestones.length > 20 || data.tasks.length > 80) return null;
  const milestones: ProjectMilestone[] = [], tasks: ProjectTask[] = [];
  for (const m of data.milestones) {
    if (!obj(m) || typeof m.key !== 'string' || !KEY.test(m.key) || milestones.some(x => x.key === m.key)) return null;
    const title = text(m.title, 80); if (!title) return null;
    milestones.push({ key: m.key, title });
  }
  for (const t of data.tasks) {
    if (!obj(t) || typeof t.key !== 'string' || !KEY.test(t.key) || tasks.some(x => x.key === t.key)) return null;
    const title = text(t.title, 120), when = optDay(t.doneDate), milestone = t.milestone == null ? null : typeof t.milestone === 'string' && milestones.some(m => m.key === t.milestone) ? t.milestone : undefined;
    if (!title || when === undefined || milestone === undefined) return null;
    const done = t.done === true;
    tasks.push({ key: t.key, milestone, title, done, doneDate: done ? when : null });
  }
  return { name, description: text(data.description, 400), deadline, status: data.status, doneDate: data.status === 'done' ? doneDate : null, milestones, tasks };
}

// Lịch nội dung sáng tạo (ported from content_items).
export const CONTENT_STATUSES = ['idea', 'draft', 'filmed', 'published'] as const;
export type ContentItem = { title: string; platform: string; plannedDate: string | null; status: typeof CONTENT_STATUSES[number]; publishedDate: string | null; note: string };
export const CONTENT_ID = /^ct[a-z0-9]{10,32}$/;
export function normalizeContent(_id: string, day: string | null, data: unknown): ContentItem | null {
  if (day !== null || !obj(data) || !inList(CONTENT_STATUSES, data.status)) return null;
  const title = text(data.title, 120), platform = text(data.platform, 30), plannedDate = optDay(data.plannedDate), publishedDate = optDay(data.publishedDate);
  if (!title || !platform || plannedDate === undefined || publishedDate === undefined) return null;
  return { title, platform, plannedDate, status: data.status, publishedDate: data.status === 'published' ? publishedDate : null, note: text(data.note, 400) };
}

// Bảng tầm nhìn năm (ported from vision_boards, vision_items); the year motto stays in motto-YYYY.
export type VisionItem = { key: string; kind: 'goal' | 'inspiration'; goalId: string | null; title: string; note: string };
export type VisionBoard = { focusNote: string; items: VisionItem[] };
export const VISION_ID = /^vb-(\d{4})$/;
export function normalizeVision(id: string, day: string | null, data: unknown): VisionBoard | null {
  if (!VISION_ID.test(id) || day !== null || !obj(data) || !Array.isArray(data.items) || data.items.length > 24) return null;
  const items: VisionItem[] = [];
  for (const it of data.items) {
    if (!obj(it) || typeof it.key !== 'string' || !KEY.test(it.key) || items.some(x => x.key === it.key) || (it.kind !== 'goal' && it.kind !== 'inspiration')) return null;
    const title = text(it.title, 100), goalId = it.kind === 'goal' ? (typeof it.goalId === 'string' && GOAL_ID.test(it.goalId) ? it.goalId : undefined) : null;
    if (!title || goalId === undefined) return null;
    items.push({ key: it.key, kind: it.kind, goalId, title, note: text(it.note, 300) });
  }
  return { focusNote: text(data.focusNote, 400), items };
}

// Lộ trình 30 ngày (ported from the package's program_30 and program_30_s2 settings).
export type Program30Mark = { note: string; markedDate: string };
export type Program30Run = { startDate: string | null; marks: Record<string, Program30Mark>; finishedAt: string | null; runs: number };
export const PROGRAM30_ID = /^p30-(s1|s2)$/;
export function normalizeProgram30(id: string, day: string | null, data: unknown): Program30Run | null {
  if (!PROGRAM30_ID.test(id) || day !== null || !obj(data) || !obj(data.marks)) return null;
  const startDate = data.startDate == null ? null : validDay(data.startDate) ? data.startDate : undefined, finishedAt = optDay(data.finishedAt), runs = count(data.runs ?? 0, 1000);
  if (startDate === undefined || finishedAt === undefined || runs === null) return null;
  const marks: Record<string, Program30Mark> = {};
  for (const [k, v] of Object.entries(data.marks as Record<string, unknown>)) {
    if (!/^([1-9]|[12]\d|30)$/.test(k) || !obj(v) || !validDay(v.markedDate) || startDate === null || v.markedDate < startDate) return null;
    marks[k] = { note: text(v.note, 300), markedDate: v.markedDate };
  }
  if (startDate === null && finishedAt !== null) return null;
  return { startDate, marks, finishedAt, runs };
}

// Sổ tập luyện (ported from workout_templates, workout_logs, workout_packages).
export const WORKOUT_KINDS = ['chay-bo', 'gym', 'yoga', 'dap-xe', 'boi', 'the-luc', 'di-bo', 'khac'] as const;
export type WorkoutPlan = { name: string; kind: typeof WORKOUT_KINDS[number]; weekdays: number[]; minutes: number; note: string };
export type WorkoutLog = { name: string; kind: typeof WORKOUT_KINDS[number]; minutes: number; planId: string | null; packageId: string | null; note: string };
export type WorkoutPackage = { name: string; total: number; usedBefore: number; expiry: string | null; active: boolean; note: string };
export const WORKOUT_PLAN_ID = /^wp[a-z0-9]{10,32}$/;
export const WORKOUT_LOG_ID = /^wo[a-z0-9]{10,32}$/;
export const WORKOUT_PACKAGE_ID = /^wk[a-z0-9]{10,32}$/;
export function normalizeWorkoutPlan(_id: string, day: string | null, data: unknown): WorkoutPlan | null {
  if (day !== null || !obj(data) || !inList(WORKOUT_KINDS, data.kind) || !Array.isArray(data.weekdays) || data.weekdays.length > 7) return null;
  const name = text(data.name, 60), minutes = count(data.minutes, 600);
  if (!name || !minutes || !data.weekdays.every(d => Number.isInteger(d) && d >= 0 && d <= 6) || new Set(data.weekdays).size !== data.weekdays.length) return null;
  return { name, kind: data.kind, weekdays: [...data.weekdays as number[]].sort((a, b) => a - b), minutes, note: text(data.note, 200) };
}
export function normalizeWorkoutLog(_id: string, day: string | null, data: unknown): WorkoutLog | null {
  if (!validDay(day) || !obj(data) || !inList(WORKOUT_KINDS, data.kind)) return null;
  const name = text(data.name, 60), minutes = count(data.minutes, 1440);
  const planId = data.planId == null ? null : typeof data.planId === 'string' && WORKOUT_PLAN_ID.test(data.planId) ? data.planId : undefined;
  const packageId = data.packageId == null ? null : typeof data.packageId === 'string' && WORKOUT_PACKAGE_ID.test(data.packageId) ? data.packageId : undefined;
  return !name || !minutes || planId === undefined || packageId === undefined ? null : { name, kind: data.kind, minutes, planId, packageId, note: text(data.note, 200) };
}
export function normalizeWorkoutPackage(_id: string, day: string | null, data: unknown): WorkoutPackage | null {
  if (day !== null || !obj(data)) return null;
  const name = text(data.name, 60), total = count(data.total, 1000), usedBefore = count(data.usedBefore ?? 0, 1000), expiry = optDay(data.expiry);
  return !name || !total || usedBefore === null || usedBefore > total || expiry === undefined ? null : { name, total, usedBefore, expiry, active: data.active !== false, note: text(data.note, 200) };
}

// Nghi thức đầu tháng và tổng kết cuối năm (ported from the package's monthly ritual and year-end guide).
export const RITUAL_CHECKS = ['review', 'budget', 'bills'] as const;
export type MonthRitual = { checks: Partial<Record<typeof RITUAL_CHECKS[number], boolean>>; focus: string };
export const RITUAL_ID = /^rt-(\d{4})(0[1-9]|1[0-2])$/;
export function normalizeRitual(id: string, day: string | null, data: unknown): MonthRitual | null {
  if (!RITUAL_ID.test(id) || day !== null || !obj(data)) return null;
  const checks = flags(data.checks, RITUAL_CHECKS);
  return checks ? { checks, focus: text(data.focus, 300) } : null;
}
export const YEAR_END_CHECKS = ['moneyReport', 'budgets', 'gifts', 'dates', 'story'] as const;
export const YEAR_END_ROOMS = ['phong-khach', 'bep', 'phong-ngu', 'phong-tam', 'ban-cong-kho'] as const;
export type YearEnd = { checks: Partial<Record<typeof YEAR_END_CHECKS[number], boolean>>; cleaning: Partial<Record<typeof YEAR_END_ROOMS[number], boolean[]>> };
export const YEAR_END_ID = /^ye-(\d{4})$/;
export function normalizeYearEnd(id: string, day: string | null, data: unknown): YearEnd | null {
  if (!YEAR_END_ID.test(id) || day !== null || !obj(data)) return null;
  const checks = flags(data.checks, YEAR_END_CHECKS);
  if (!checks || (data.cleaning != null && !obj(data.cleaning))) return null;
  const cleaning: YearEnd['cleaning'] = {};
  for (const [room, list] of Object.entries((data.cleaning ?? {}) as Record<string, unknown>)) {
    if (!inList(YEAR_END_ROOMS, room) || !Array.isArray(list) || list.length !== 4 || !list.every(v => typeof v === 'boolean')) return null;
    cleaning[room] = list as boolean[];
  }
  return { checks, cleaning };
}

// ---- Đợt 7.5 ----
// Thử thách theo tuần (ported from weekly_challenge): one record per Monday.
export const WEEKLY_AREAS = ['habits', 'money', 'home', 'health', 'learning'] as const;
export type WeeklyChallenge = { area: typeof WEEKLY_AREAS[number]; status: 'suggested' | 'accepted' | 'declined'; basedOn: 'last' | 'current' };
export const WEEKLY_ID = /^wc-(\d{4})(\d{2})(\d{2})$/;
export function normalizeWeekly(id: string, day: string | null, data: unknown): WeeklyChallenge | null {
  const m = WEEKLY_ID.exec(id);
  if (!m || day !== null || !obj(data) || !inList(WEEKLY_AREAS, data.area) || !['suggested', 'accepted', 'declined'].includes(data.status as string) || (data.basedOn !== 'last' && data.basedOn !== 'current')) return null;
  const monday = `${m[1]}-${m[2]}-${m[3]}`;
  if (!validDay(monday) || new Date(monday + 'T00:00:00Z').getUTCDay() !== 1) return null;
  return { area: data.area, status: data.status as WeeklyChallenge['status'], basedOn: data.basedOn };
}

// Thư của Cò (ported from companion letters): written once for an ended week or month, then kept.
export type CoachLetter = { kind: 'week' | 'month'; periodLabel: string; periodEnd: string; title: string; body: string; score: number | null; createdDate: string; read: boolean };
export const COACH_LETTER_ID = /^cl-(week-\d{8}|month-\d{6})$/;
export function normalizeCoachLetter(id: string, day: string | null, data: unknown): CoachLetter | null {
  const m = COACH_LETTER_ID.exec(id);
  if (!m || day !== null || !obj(data) || (data.kind !== 'week' && data.kind !== 'month') || !m[1]!.startsWith(data.kind) || !validDay(data.periodEnd) || !validDay(data.createdDate)) return null;
  const title = text(data.title, 120), body = text(data.body, 3000), periodLabel = text(data.periodLabel, 60), score = data.score == null ? null : count(data.score, 100);
  if (!title || !body || !periodLabel || (data.score != null && score === null)) return null;
  return { kind: data.kind, periodLabel, periodEnd: data.periodEnd, title, body, score, createdDate: data.createdDate, read: data.read === true };
}

// Quy tắc tự động (ported from automation_rules and automation_log).
export const AUTO_RULES = ['budgetCut', 'pantryShopping', 'billNotice', 'streakRescue'] as const;
export type AutoLogEntry = { rule: typeof AUTO_RULES[number]; key: string; date: string; message: string };
export type AutoState = { rules: Record<typeof AUTO_RULES[number], boolean>; log: AutoLogEntry[]; hidden: boolean };
export const AUTO_STATE_ID = /^ar-state$/;
export function normalizeAutoState(id: string, day: string | null, data: unknown): AutoState | null {
  if (!AUTO_STATE_ID.test(id) || day !== null || !obj(data) || !obj(data.rules) || !Array.isArray(data.log) || data.log.length > 40) return null;
  const rules = {} as AutoState['rules'];
  for (const r of AUTO_RULES) { const v = (data.rules as Record<string, unknown>)[r]; if (typeof v !== 'boolean') return null; rules[r] = v; }
  const log: AutoLogEntry[] = [];
  for (const e of data.log) {
    if (!obj(e) || !inList(AUTO_RULES, e.rule) || !validDay(e.date)) return null;
    const key = text(e.key, 160), message = text(e.message, 400);
    if (!key || !message) return null;
    log.push({ rule: e.rule, key, date: e.date, message });
  }
  return { rules, log, hidden: data.hidden === true };
}

// Khung giờ trong ngày (ported from time_blocks and time_block_templates). Times are HH:MM, 24 giờ.
export const BLOCK_SOURCES = ['habit', 'chore', 'custom'] as const;
export type TimeBlock = { start: string; end: string | null; title: string; source: typeof BLOCK_SOURCES[number]; sourceId: string | null; done: boolean };
export type BlockTemplateRow = { weekday: number; start: string; end: string | null; title: string };
export type BlockTemplate = { name: string; blocks: BlockTemplateRow[] };
export const TIME_BLOCK_ID = /^tb[a-z0-9]{10,32}$/, BLOCK_TEMPLATE_ID = /^tt[a-z0-9]{10,32}$/;
const HHMM = /^([01]\d|2[0-3]):[0-5]\d$/;
// A start, and an end that is either absent or later the same day.
const timeRange = (start: unknown, end: unknown): { start: string; end: string | null } | null => {
  if (typeof start !== 'string' || !HHMM.test(start)) return null;
  if (end == null || end === '') return { start, end: null };
  return typeof end === 'string' && HHMM.test(end) && end > start ? { start, end } : null;
};
export function normalizeTimeBlock(_id: string, day: string | null, data: unknown): TimeBlock | null {
  if (!validDay(day) || !obj(data) || !inList(BLOCK_SOURCES, data.source)) return null;
  const range = timeRange(data.start, data.end), title = text(data.title, 120);
  if (!range || !title) return null;
  const sourceId = data.source !== 'custom' && typeof data.sourceId === 'string' && LIFE_ITEM_ID.test(data.sourceId) ? data.sourceId : null;
  return { ...range, title, source: data.source, sourceId, done: data.done === true };
}
export function normalizeBlockTemplate(_id: string, day: string | null, data: unknown): BlockTemplate | null {
  if (day !== null || !obj(data) || !Array.isArray(data.blocks) || !data.blocks.length || data.blocks.length > 70) return null;
  const name = text(data.name, 60), blocks: BlockTemplateRow[] = [];
  for (const b of data.blocks) {
    if (!obj(b) || !Number.isInteger(b.weekday) || (b.weekday as number) < 0 || (b.weekday as number) > 6) return null;
    const range = timeRange(b.start, b.end), title = text(b.title, 120);
    if (!range || !title) return null;
    blocks.push({ weekday: b.weekday as number, ...range, title });
  }
  return name ? { name, blocks } : null;
}

// Cam kết tuần (ported from weekly_commitments): một câu tự viết, một mảng điểm và mốc cần đạt.
export type WeekCommitment = { text: string; area: typeof WEEKLY_AREAS[number]; target: number };
export const COMMIT_ID = /^ck-(\d{4})(\d{2})(\d{2})$/;
export function normalizeCommitment(id: string, day: string | null, data: unknown): WeekCommitment | null {
  const m = COMMIT_ID.exec(id);
  if (!m || day !== null || !obj(data) || !inList(WEEKLY_AREAS, data.area) || !Number.isInteger(data.target) || (data.target as number) < 30 || (data.target as number) > 100) return null;
  const monday = `${m[1]}-${m[2]}-${m[3]}`, words = text(data.text, 200);
  if (!validDay(monday) || new Date(monday + 'T00:00:00Z').getUTCDay() !== 1 || !words) return null;
  return { text: words, area: data.area, target: data.target as number };
}

// Thẻ tín dụng (ported from credit_cards). Only the last 4 digits are kept, never the full card number.
export type CardPayment = { day: string; amount: number };
export type CreditCard = { bank: string; last4: string; limit: number; statementDay: number; dueDay: number; debt: number; note: string; payments: CardPayment[] };
export const CREDIT_CARD_ID = /^cc[a-z0-9]{10,32}$/;
const monthDay = (value: unknown) => Number.isInteger(value) && (value as number) >= 1 && (value as number) <= 28 ? value as number : null;
export function normalizeCreditCard(_id: string, day: string | null, data: unknown): CreditCard | null {
  if (day !== null || !obj(data) || typeof data.last4 !== 'string' || !/^\d{4}$/.test(data.last4) || !Array.isArray(data.payments) || data.payments.length > 120) return null;
  const bank = text(data.bank, 60), limit = vnd(data.limit), debt = vnd0(data.debt), statementDay = monthDay(data.statementDay), dueDay = monthDay(data.dueDay);
  if (!bank || limit === null || debt === null || statementDay === null || dueDay === null) return null;
  const payments: CardPayment[] = [];
  for (const p of data.payments) { const amount = obj(p) ? vnd(p.amount) : null; if (!obj(p) || !validDay(p.day) || amount === null) return null; payments.push({ day: p.day, amount }); }
  return { bank, last4: data.last4, limit, statementDay, dueDay, debt, note: text(data.note, 200), payments };
}

// Kế hoạch mua món lớn (ported from big_purchase_plans): mục tiêu, mức để dành mỗi tháng và các lần góp.
export type PurchaseAdd = { day: string; amount: number };
export type BigPurchase = { name: string; target: number; monthly: number; startDate: string; note: string; adds: PurchaseAdd[]; boughtDay: string | null };
export const BIG_PURCHASE_ID = /^ml[a-z0-9]{10,32}$/;
export function normalizeBigPurchase(_id: string, day: string | null, data: unknown): BigPurchase | null {
  if (day !== null || !obj(data) || !validDay(data.startDate) || !Array.isArray(data.adds) || data.adds.length > 400) return null;
  const name = text(data.name, 80), target = vnd(data.target), monthly = vnd(data.monthly), boughtDay = optDay(data.boughtDay);
  if (!name || target === null || monthly === null || boughtDay === undefined) return null;
  const adds: PurchaseAdd[] = [];
  let total = 0;
  for (const a of data.adds) {
    if (!obj(a) || !validDay(a.day) || !Number.isSafeInteger(a.amount) || a.amount === 0 || Math.abs(a.amount as number) > 2_000_000_000) return null;
    total += a.amount as number;
    adds.push({ day: a.day, amount: a.amount as number });
  }
  // Lần ghi mới nhất nằm đầu danh sách, nên chỉ xét tổng cuối cùng: rút bớt là một số âm đứng trước các lần góp.
  if (total < 0) return null;
  return { name, target, monthly, startDate: data.startDate, note: text(data.note, 300), adds, boughtDay };
}

// Nhật ký giấc mơ (ported from dream_logs) và thời gian cho mình (ported from me_time_logs).
export const DREAM_TAGS = ['Vui vẻ', 'Bình yên', 'Ấm áp', 'Bay bổng', 'Kỳ lạ', 'Hồi hộp', 'Lo lắng', 'Sợ hãi', 'Buồn', 'Mơ hồ'] as const;
export type Dream = { text: string; tags: typeof DREAM_TAGS[number][] };
export const DREAM_ID = /^dr[a-z0-9]{10,32}$/;
export function normalizeDream(_id: string, day: string | null, data: unknown): Dream | null {
  if (!validDay(day) || !obj(data) || !Array.isArray(data.tags) || data.tags.length > 3) return null;
  const words = text(data.text, 1500), tags = [...new Set(data.tags)];
  return words && tags.every(t => inList(DREAM_TAGS, t)) ? { text: words, tags: tags as Dream['tags'] } : null;
}
export type MeTime = { activity: string; minutes: number; note: string };
export const ME_TIME_ID = /^mt[a-z0-9]{10,32}$/;
export function normalizeMeTime(_id: string, day: string | null, data: unknown): MeTime | null {
  if (!validDay(day) || !obj(data) || !Number.isInteger(data.minutes) || (data.minutes as number) < 1 || (data.minutes as number) > 1440) return null;
  const activity = text(data.activity, 60);
  return activity ? { activity, minutes: data.minutes as number, note: text(data.note, 200) } : null;
}

// Thu/chi định kỳ tự ghi (ported from recurring_items): lương, phí tự trừ… Đến kỳ thì tự ghi
// thành khoản thu/chi thật (mode auto) hoặc chờ bạn xác nhận (mode confirm).
export type RecurItem = { kind: 'expense' | 'income'; title: string; amount: number; category: string; note: string; frequency: 'monthly' | 'weekly'; dayOfMonth: number | null; weekday: number | null; nextDate: string; mode: 'auto' | 'confirm'; active: boolean; lastDate: string | null };
export const RECUR_ID = /^rc[a-z0-9]{10,32}$/;
export function normalizeRecur(_id: string, day: string | null, data: unknown): RecurItem | null {
  if (day !== null || !obj(data) || (data.kind !== 'expense' && data.kind !== 'income') || (data.frequency !== 'monthly' && data.frequency !== 'weekly') || (data.mode !== 'auto' && data.mode !== 'confirm') || !validDay(data.nextDate)) return null;
  const title = text(data.title, 80), amount = vnd(data.amount), lastDate = optDay(data.lastDate);
  const category = data.kind === 'income' ? (inList(INCOME_SOURCES, data.category) ? data.category : null) : (inList(EXPENSE_CATEGORIES, data.category) ? data.category : null);
  if (!title || amount === null || !category || lastDate === undefined) return null;
  const dayOfMonth = data.frequency === 'monthly' ? (Number.isInteger(data.dayOfMonth) && (data.dayOfMonth as number) >= 1 && (data.dayOfMonth as number) <= 28 ? data.dayOfMonth as number : null) : null;
  const weekday = data.frequency === 'weekly' ? (Number.isInteger(data.weekday) && (data.weekday as number) >= 0 && (data.weekday as number) <= 6 ? data.weekday as number : null) : null;
  if (data.frequency === 'monthly' ? dayOfMonth === null : weekday === null) return null;
  return { kind: data.kind, title, amount, category, note: text(data.note, 200), frequency: data.frequency, dayOfMonth, weekday, nextDate: data.nextDate, mode: data.mode, active: data.active !== false, lastDate };
}

// Đường băng tài chính (ported from runway_settings / runway_history): cài đặt và một mốc mỗi tháng.
export type RunwaySettings = { factor: 100 | 80 | 50; cutPercent: number; goalMonths: number };
export const RUNWAY_SETTINGS_ID = /^rw-settings$/, RUNWAY_SNAP_ID = /^rw-(\d{4})(0[1-9]|1[0-2])$/;
export function normalizeRunwaySettings(_id: string, day: string | null, data: unknown): RunwaySettings | null {
  if (day !== null || !obj(data) || (data.factor !== 100 && data.factor !== 80 && data.factor !== 50)) return null;
  if (!Number.isInteger(data.cutPercent) || (data.cutPercent as number) < 0 || (data.cutPercent as number) > 90 || !Number.isInteger(data.goalMonths) || (data.goalMonths as number) < 1 || (data.goalMonths as number) > 60) return null;
  return { factor: data.factor, cutPercent: data.cutPercent as number, goalMonths: data.goalMonths as number };
}
export function normalizeRunwaySnap(_id: string, day: string | null, data: unknown): { months: number } | null {
  return day === null && obj(data) && typeof data.months === 'number' && Number.isFinite(data.months) && data.months >= 0 && data.months <= 9999 ? { months: Math.round(data.months * 10) / 10 } : null;
}

// Chiều cao và cân nặng mục tiêu (ported from health_height_cm / health_weight_goal_kg).
export type BodyProfile = { heightCm: number | null; goalKg: number | null };
export const BODY_ID = /^hp-body$/;
const bounded = (v: unknown, lo: number, hi: number) => v === null ? null : typeof v === 'number' && Number.isFinite(v) && v >= lo && v <= hi ? Math.round(v * 10) / 10 : undefined;
export function normalizeBody(_id: string, day: string | null, data: unknown): BodyProfile | null {
  if (day !== null || !obj(data)) return null;
  const heightCm = bounded(data.heightCm, 100, 250), goalKg = bounded(data.goalKg, 20, 300);
  return heightCm === undefined || goalKg === undefined || (heightCm === null && goalKg === null) ? null : { heightCm, goalKg };
}
// Lịch uống nước theo khung (ported from water_slot_marks + water_* settings).
export type WaterPlan = { wake: string; sleep: string; count: number };
export type WaterSlotMarks = { marks: number[]; ml: number };
export const WATER_PLAN_ID = /^wsch-settings$/, WATER_SLOT_ID = /^wsl-(\d{4})(\d{2})(\d{2})$/;
const HH = /^([01]\d|2[0-3]):[0-5]\d$/;
export function normalizeWaterPlan(_id: string, day: string | null, data: unknown): WaterPlan | null {
  if (day !== null || !obj(data) || typeof data.wake !== 'string' || typeof data.sleep !== 'string' || !HH.test(data.wake) || !HH.test(data.sleep) || data.sleep <= data.wake) return null;
  return Number.isInteger(data.count) && (data.count as number) >= 4 && (data.count as number) <= 12 ? { wake: data.wake, sleep: data.sleep, count: data.count as number } : null;
}
export function normalizeWaterSlots(id: string, day: string | null, data: unknown): WaterSlotMarks | null {
  if (!validDay(day) || idDay(WATER_SLOT_ID.exec(id)) !== day || !obj(data) || !Array.isArray(data.marks) || data.marks.length > 12) return null;
  const marks = [...new Set(data.marks)].filter((m): m is number => Number.isInteger(m) && (m as number) >= 0 && (m as number) < 12).sort((a, b) => a - b);
  return marks.length === data.marks.length && Number.isInteger(data.ml) && (data.ml as number) >= 50 && (data.ml as number) <= 2000 ? { marks, ml: data.ml as number } : null;
}
// Kế hoạch ngày ốm (ported from sick_plan / sick_mode / sick_days settings).
export type SickContact = { name: string; phone: string; relation: string };
export type SickPlan = { contacts: SickContact[]; meds: string; dishIds: string[]; pause: string };
export type SickMode = { since: string | null; days: string[] };
export const SICK_ID = /^sick-(plan|mode)$/;
export function normalizeSick(id: string, day: string | null, data: unknown): SickPlan | SickMode | null {
  if (day !== null || !obj(data)) return null;
  if (id === 'sick-mode') {
    const since = optDay(data.since);
    if (since === undefined || !Array.isArray(data.days) || data.days.length > 400 || !data.days.every(validDay)) return null;
    return { since, days: [...new Set(data.days as string[])].sort() };
  }
  if (!Array.isArray(data.contacts) || data.contacts.length > 5 || !Array.isArray(data.dishIds) || data.dishIds.length > 12) return null;
  const contacts: SickContact[] = [];
  for (const c of data.contacts) { if (!obj(c)) return null; const name = text(c.name, 60); if (!name) return null; contacts.push({ name, phone: text(c.phone, 20).replace(/[^0-9+ ]/g, ''), relation: text(c.relation, 40) }); }
  const dishIds = (data.dishIds as unknown[]).filter((d): d is string => typeof d === 'string' && /^[dr]:[a-z0-9-]{2,40}$/.test(d));
  return dishIds.length === data.dishIds.length ? { contacts, meds: text(data.meds, 600), dishIds, pause: text(data.pause, 300) } : null;
}
// Thẻ khẩn cấp (ported from the package's emergency_info): what a stranger or a medic needs to know.
// It stays in the health book, so it is on this device until the person saves the book to their account.
export const BLOOD_TYPES = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'] as const;
export type EmergencyCard = { bloodType: typeof BLOOD_TYPES[number] | null; allergies: string; conditions: string; medications: string; contactName: string; contactPhone: string; contactRelation: string; note: string };
export const EMERGENCY_ID = /^emg-card$/;
export function normalizeEmergency(id: string, day: string | null, data: unknown): EmergencyCard | null {
  if (!EMERGENCY_ID.test(id) || day !== null || !obj(data)) return null;
  const bloodType = data.bloodType == null || data.bloodType === '' ? null : (BLOOD_TYPES as readonly unknown[]).includes(data.bloodType) ? data.bloodType as EmergencyCard['bloodType'] : undefined;
  if (bloodType === undefined) return null;
  const card: EmergencyCard = { bloodType, allergies: text(data.allergies, 200), conditions: text(data.conditions, 200), medications: text(data.medications, 300), contactName: text(data.contactName, 60), contactPhone: text(data.contactPhone, 20).replace(/[^0-9+ ]/g, '').trim(), contactRelation: text(data.contactRelation, 40), note: text(data.note, 300) };
  return card.bloodType || Object.entries(card).some(([k, v]) => k !== 'bloodType' && v) ? card : null;
}
// Thực đơn tuần (ported from meal_plans): một món cho mỗi buổi của mỗi ngày.
export const MEAL_SLOTS = ['sang', 'trua', 'toi', 'phu'] as const;
export type MealPlanEntry = { ref: string | null; title: string; note: string };
export const MEAL_PLAN_ID = /^mp-(\d{4})(\d{2})(\d{2})-(sang|trua|toi|phu)$/;
export function normalizeMealPlan(id: string, day: string | null, data: unknown): MealPlanEntry | null {
  const m = MEAL_PLAN_ID.exec(id);
  if (!m || !validDay(day) || `${m[1]}-${m[2]}-${m[3]}` !== day || !obj(data)) return null;
  const title = text(data.title, 80), ref = data.ref === null || data.ref === undefined ? null : typeof data.ref === 'string' && /^[dr]:[a-z0-9-]{2,40}$/.test(data.ref) ? data.ref : undefined;
  return title && ref !== undefined ? { ref, title, note: text(data.note, 120) } : null;
}
// Nơi cất đồ quan trọng (ported from storage_items). Không bao giờ hiện ra Hôm nay hay gợi ý.
export const STASH_GROUPS = ['keys', 'docs', 'devices', 'money', 'other'] as const;
export type StashItem = { name: string; place: string; group: typeof STASH_GROUPS[number]; note: string };
export const STASH_ID = /^sc[a-z0-9]{10,32}$/;
export function normalizeStash(_id: string, day: string | null, data: unknown): StashItem | null {
  if (day !== null || !obj(data) || !inList(STASH_GROUPS, data.group)) return null;
  const name = text(data.name, 80), place = text(data.place, 160);
  return name && place ? { name, place, group: data.group, note: text(data.note, 200) } : null;
}
// Dọn sâu theo phòng (ported from deep_clean_rooms / tasks / logs).
export const CLEAN_ROOMS = ['phong-ngu', 'bep', 'phong-tam', 'phong-khach', 'ban-cong'] as const;
export type DeepClean = { cycleMonths: number; lastDone: string | null; tasks: { text: string; done: boolean }[]; logs: string[] };
export const DEEP_CLEAN_ID = /^dc-(phong-ngu|bep|phong-tam|phong-khach|ban-cong)$/;
export function normalizeDeepClean(_id: string, day: string | null, data: unknown): DeepClean | null {
  if (day !== null || !obj(data) || !Number.isInteger(data.cycleMonths) || (data.cycleMonths as number) < 1 || (data.cycleMonths as number) > 24) return null;
  const lastDone = optDay(data.lastDone);
  if (lastDone === undefined || !Array.isArray(data.tasks) || data.tasks.length > 20 || !Array.isArray(data.logs) || data.logs.length > 24 || !data.logs.every(validDay)) return null;
  const tasks: DeepClean['tasks'] = [];
  for (const t of data.tasks) { if (!obj(t)) return null; const words = text(t.text, 80); if (!words) return null; tasks.push({ text: words, done: t.done === true }); }
  return { cycleMonths: data.cycleMonths as number, lastDone, tasks, logs: [...new Set(data.logs as string[])].sort().reverse() };
}

// Giai đoạn 9.3 · Ký ức: năm sinh để chia chặng đời (settings memory_birth_year) và buổi phỏng vấn ký ức cùng Cò (memory_interview).
export type MemoryProfile = { birthYear: number | null };
export const MEMORY_PROFILE_ID = /^mb-settings$/;
export function normalizeMemoryProfile(_id: string, day: string | null, data: unknown): MemoryProfile | null {
  if (day !== null || !obj(data)) return null;
  const birthYear = level(data.birthYear, 1900, 2100);
  return birthYear === undefined ? null : { birthYear };
}
export const INTERVIEW_TOPIC_KEYS = ['childhood', 'family', 'school', 'friends', 'homeland'] as const;
export type InterviewAnswer = { question: string; title: string; answer: string; skipped: boolean };
export type MemoryDraft = { id: string; title: string; story: string; tag: MemoryTag };
export type MemoryInterview = { topic: typeof INTERVIEW_TOPIC_KEYS[number] | null; answers: InterviewAnswer[]; drafts: MemoryDraft[]; sessions: number; created: number; topicsDone: string[] };
export const MEMORY_INTERVIEW_ID = /^mi-state$/;
export function normalizeMemoryInterview(_id: string, day: string | null, data: unknown): MemoryInterview | null {
  if (day !== null || !obj(data) || !Array.isArray(data.answers) || data.answers.length > 6 || !Array.isArray(data.drafts) || data.drafts.length > 12 || !Array.isArray(data.topicsDone)) return null;
  const topic = data.topic == null ? null : (INTERVIEW_TOPIC_KEYS as readonly unknown[]).includes(data.topic) ? data.topic as MemoryInterview['topic'] : undefined;
  const sessions = level(data.sessions, 0, 10000) ?? 0, created = level(data.created, 0, 100000) ?? 0;
  if (topic === undefined) return null;
  const answers: InterviewAnswer[] = [];
  for (const a of data.answers) { if (!obj(a)) return null; const question = text(a.question, 200), title = text(a.title, 100); if (!question || !title) return null; answers.push({ question, title, answer: a.skipped === true ? '' : text(a.answer, 2000), skipped: a.skipped === true }); }
  const drafts: MemoryDraft[] = [];
  for (const d of data.drafts) { if (!obj(d) || typeof d.id !== 'string' || !/^[a-z0-9]{6,20}$/.test(d.id)) return null; const title = text(d.title, 100); if (!title) return null; drafts.push({ id: d.id, title, story: text(d.story, 2000), tag: (MEMORY_TAGS as readonly unknown[]).includes(d.tag) ? d.tag as MemoryTag : 'other' }); }
  const topicsDone = [...new Set((data.topicsDone as unknown[]).filter((t): t is string => (INTERVIEW_TOPIC_KEYS as readonly unknown[]).includes(t)))];
  return { topic, answers: topic ? answers : [], drafts, sessions, created, topicsDone };
}

// Giai đoạn 9.3 · Góc Bình Yên (ported from calm_sessions, calm_week_goal_minutes, calm_quotes, calm_corners).
// Nội dung “thả trôi” không bao giờ được ghi: phiên chỉ có loại, thời lượng, cảm xúc trước và mức bình yên sau.
export const CALM_KINDS = ['breath', 'meditation', 'guided', 'scene'] as const;
export type CalmLog = { kind: typeof CALM_KINDS[number]; seconds: number; moodBefore: number | null; peaceAfter: number | null; detail: string };
export const CALM_LOG_ID = /^cl[a-z0-9]{10,32}$/;
export function normalizeCalmLog(_id: string, day: string | null, data: unknown): CalmLog | null {
  if (!validDay(day) || !obj(data) || !(CALM_KINDS as readonly unknown[]).includes(data.kind) || !Number.isInteger(data.seconds) || (data.seconds as number) < 10 || (data.seconds as number) > 14400) return null;
  const moodBefore = level(data.moodBefore), peaceAfter = level(data.peaceAfter), detail = text(data.detail, 30);
  if (moodBefore === undefined || peaceAfter === undefined || (detail && !/^[a-z0-9-]+$/.test(detail))) return null;
  return { kind: data.kind as CalmLog['kind'], seconds: data.seconds as number, moodBefore, peaceAfter, detail };
}
export type CalmSettings = { weekGoal: number | null };
export const CALM_SETTINGS_ID = /^cg-settings$/;
export function normalizeCalmSettings(_id: string, day: string | null, data: unknown): CalmSettings | null {
  if (day !== null || !obj(data)) return null;
  const weekGoal = level(data.weekGoal, 10, 1000);
  return weekGoal === undefined ? null : { weekGoal };
}
export type CalmQuote = { text: string };
export const CALM_QUOTE_ID = /^cq[a-z0-9]{10,32}$/;
export function normalizeCalmQuote(_id: string, day: string | null, data: unknown): CalmQuote | null {
  if (day !== null || !obj(data)) return null;
  const words = text(data.text, 200);
  return words ? { text: words } : null;
}
export const CALM_SOUNDS = ['rain', 'ocean', 'fire', 'soft', 'fan'] as const;
export const BREATH_KEYS = ['box', '478', 'even'] as const;
// sound2 and pad are the second layer and the soft music pad of a mix; both are optional so older corners still read.
export type CalmCorner = { name: string; sound: typeof CALM_SOUNDS[number]; volume: number; breath: typeof BREATH_KEYS[number]; minutes: number; sound2?: typeof CALM_SOUNDS[number]; pad?: true };
export const CALM_CORNER_ID = /^cc[a-z0-9]{10,32}$/;
export function normalizeCalmCorner(_id: string, day: string | null, data: unknown): CalmCorner | null {
  if (day !== null || !obj(data) || !(CALM_SOUNDS as readonly unknown[]).includes(data.sound) || !(BREATH_KEYS as readonly unknown[]).includes(data.breath)) return null;
  const name = text(data.name, 40), volume = level(data.volume, 5, 100), minutes = level(data.minutes, 1, 120);
  if (!name || volume == null || minutes == null) return null;
  const corner: CalmCorner = { name, sound: data.sound as CalmCorner['sound'], volume, breath: data.breath as CalmCorner['breath'], minutes };
  if (data.sound2 != null && data.sound2 !== '') { if (!(CALM_SOUNDS as readonly unknown[]).includes(data.sound2) || data.sound2 === data.sound) return null; corner.sound2 = data.sound2 as CalmCorner['sound']; }
  if (data.pad === true) corner.pad = true;
  return corner;
}

// Giai đoạn 9.4 · Thư viện tự lập: bài đã đọc và bài lưu để đọc sau (chỉ id bài, ngày đọc).
export type ArticleState = { saved: boolean; readOn: string | null };
export const ARTICLE_STATE_ID = /^ar-[a-z0-9-]{3,60}$/;
export function normalizeArticleState(_id: string, day: string | null, data: unknown): ArticleState | null {
  if (day !== null || !obj(data) || typeof data.saved !== 'boolean') return null;
  const readOn = data.readOn == null ? null : validDay(data.readOn) ? data.readOn as string : undefined;
  if (readOn === undefined || (!data.saved && readOn === null)) return null;
  return { saved: data.saved, readOn };
}

// Giai đoạn 11.1 · Gỡ rối nhanh: bài đã lưu, bước đã làm và ngày đánh dấu đã xử lý (chỉ mã bài, không có nội dung riêng).
// GĐ11.6 · Làm tiếp: ngày hẹn làm tiếp do người dùng chọn ("continue") hoặc ngày hỏi lại khi đang chờ phản hồi ("waiting"),
// và ngày gần nhất tích bước. Không lưu nội dung tin nhắn, số tiền hay dữ liệu của công cụ.
export type FixFollow = { kind: 'continue' | 'waiting'; on: string; since: string };
export type FixState = { saved: boolean; steps: number[]; doneOn: string | null; follow?: FixFollow | null; touchedOn?: string | null };
export const FIX_FOLLOW_MAX_DAYS = 60;
const dayGap = (from: string, to: string) => (Date.parse(to + 'T00:00:00Z') - Date.parse(from + 'T00:00:00Z')) / 86400000;
export function normalizeFixFollow(value: unknown): FixFollow | null | undefined {
  if (value == null) return null;
  if (!obj(value) || (value.kind !== 'continue' && value.kind !== 'waiting') || !validDay(value.on) || !validDay(value.since)) return undefined;
  const gap = dayGap(value.since, value.on);
  return gap >= 0 && gap <= FIX_FOLLOW_MAX_DAYS ? { kind: value.kind, on: value.on, since: value.since } : undefined;
}
export const FIX_STATE_ID = /^fx-(?:r\d{2}-\d{2}|n\d{3})$/;
export const FIX_STEP_MAX = 8;
export function normalizeFixState(_id: string, day: string | null, data: unknown): FixState | null {
  if (day !== null || !obj(data) || typeof data.saved !== 'boolean' || !Array.isArray(data.steps) || data.steps.length > FIX_STEP_MAX) return null;
  const steps = data.steps as unknown[];
  if (!steps.every(s => Number.isInteger(s) && (s as number) >= 0 && (s as number) < FIX_STEP_MAX) || new Set(steps).size !== steps.length) return null;
  const doneOn = data.doneOn == null ? null : validDay(data.doneOn) ? data.doneOn : undefined;
  const follow = normalizeFixFollow(data.follow), touchedOn = data.touchedOn == null ? null : validDay(data.touchedOn) ? data.touchedOn : undefined;
  if (doneOn === undefined || follow === undefined || touchedOn === undefined || (!data.saved && !steps.length && doneOn === null && !follow)) return null;
  return { saved: data.saved, steps: (steps as number[]).slice().sort((a, b) => a - b), doneOn, ...(follow ? { follow } : {}), ...(touchedOn ? { touchedOn } : {}) };
}

// Giai đoạn 11.2 · Phiếu kết quả của một bài gỡ rối: phần người dùng điền theo mẫu (ô điền, ô tích, lựa chọn).
export type SlipState = { values: string[]; checks: number[]; choices: number[]; updatedOn: string };
export const SLIP_STATE_ID = /^fs-r\d{2}-\d{2}$/;
export const SLIP_LIMITS = { blanks: 16, valueChars: 160, checks: 12, choices: 6, options: 8 } as const;
export function normalizeSlipState(_id: string, day: string | null, data: unknown): SlipState | null {
  if (day !== null || !obj(data) || !Array.isArray(data.values) || !Array.isArray(data.checks) || !Array.isArray(data.choices) || !validDay(data.updatedOn)) return null;
  const values = data.values as unknown[], checks = data.checks as unknown[], choices = data.choices as unknown[];
  if (values.length > SLIP_LIMITS.blanks || checks.length > SLIP_LIMITS.checks || choices.length > SLIP_LIMITS.choices) return null;
  if (!values.every(v => typeof v === 'string' && v.length <= SLIP_LIMITS.valueChars)) return null;
  if (!checks.every(c => Number.isInteger(c) && (c as number) >= 0 && (c as number) < SLIP_LIMITS.checks) || new Set(checks).size !== checks.length) return null;
  if (!choices.every(c => Number.isInteger(c) && (c as number) >= -1 && (c as number) < SLIP_LIMITS.options)) return null;
  const clean = (values as string[]).map(v => v.trim());
  if (!clean.some(Boolean) && !checks.length && !(choices as number[]).some(c => c >= 0)) return null;
  return { values: clean, checks: (checks as number[]).slice().sort((a, b) => a - b), choices: choices as number[], updatedOn: data.updatedOn };
}

// Giai đoạn 10.1 · Ngân sách tổng cho cả tháng và danh sách chờ mua (luật chờ 24/48/72 giờ).
export type MonthBudget = { limit: number };
export const MONTH_BUDGET_ID = /^mbudget$/;
export function normalizeMonthBudget(_id: string, day: string | null, data: unknown): MonthBudget | null {
  if (day !== null || !obj(data)) return null;
  const limit = vnd(data.limit);
  return limit === null ? null : { limit };
}
export const WISH_WAITS = [24, 48, 72] as const;
export type Wish = { name: string; price: number; reason: string; category: typeof EXPENSE_CATEGORIES[number]; waitHours: typeof WISH_WAITS[number]; addedAt: number; decision: 'bought' | 'dropped' | null; decidedOn: string | null; expenseId: string | null };
export const WISH_ID = /^wl[a-z0-9]{10,32}$/;
const MS_2020 = 1_577_836_800_000, MS_2100 = 4_102_444_800_000;
export function normalizeWish(_id: string, day: string | null, data: unknown): Wish | null {
  if (!validDay(day) || !obj(data)) return null;
  const name = text(data.name, 80), price = vnd(data.price);
  if (!name || price === null || !inList(EXPENSE_CATEGORIES, data.category) || !(WISH_WAITS as readonly unknown[]).includes(data.waitHours)) return null;
  if (!Number.isSafeInteger(data.addedAt) || (data.addedAt as number) < MS_2020 || (data.addedAt as number) > MS_2100) return null;
  const decision = data.decision == null ? null : data.decision === 'bought' || data.decision === 'dropped' ? data.decision : undefined;
  if (decision === undefined) return null;
  const decidedOn = decision === null ? null : validDay(data.decidedOn) ? data.decidedOn : undefined;
  const expenseId = decision === 'bought' && typeof data.expenseId === 'string' && EXPENSE_ID.test(data.expenseId) ? data.expenseId : null;
  if (decidedOn === undefined) return null;
  return { name, price, reason: text(data.reason, 200), category: data.category, waitHours: data.waitHours as Wish['waitHours'], addedAt: data.addedAt as number, decision, decidedOn, expenseId };
}

// Giai đoạn 10.2 · Thưởng Tết, chuẩn bị Tết, hồ sơ quyết toán thuế và chia tiền nhóm.
export const BONUS_KEYS = ['savings', 'gifts', 'debt', 'spending'] as const;
type BonusKey = typeof BONUS_KEYS[number];
export type BonusApplied = { day: string; amount: number; target: string };
export type TetBonus = { months: number; shares: Record<BonusKey, number>; received: number | null; receivedOn: string | null; applied: Partial<Record<BonusKey, BonusApplied>> };
export const TET_BONUS_ID = /^tb-(20\d\d)$/;
export function normalizeTetBonus(_id: string, day: string | null, data: unknown): TetBonus | null {
  if (day !== null || !obj(data) || !obj(data.shares) || !obj(data.applied ?? {})) return null;
  const months = data.months;
  if (typeof months !== 'number' || months < 0 || months > 5 || Math.round(months * 4) !== months * 4) return null;
  const shares = {} as Record<BonusKey, number>;
  for (const key of BONUS_KEYS) { const v = data.shares[key]; if (!Number.isInteger(v) || (v as number) < 0 || (v as number) > 100) return null; shares[key] = v as number; }
  const received = data.received == null ? null : vnd(data.received), receivedOn = optDay(data.receivedOn);
  if ((data.received != null && received === null) || receivedOn === undefined || (received === null) !== (receivedOn === null)) return null;
  const applied: TetBonus['applied'] = {}, raw = (data.applied ?? {}) as Record<string, unknown>;
  for (const key of BONUS_KEYS) {
    const a = raw[key];
    if (a == null) continue;
    if (!obj(a) || !validDay(a.day) || vnd0(a.amount) === null) return null;
    applied[key] = { day: a.day, amount: a.amount as number, target: text(a.target, 80) };
  }
  return { months, shares, received, receivedOn, applied };
}
// Checklists keyed by year: what is already done before Tết, and which papers are ready for the tax settlement.
export type YearChecklist = { done: string[] };
export const TET_PREP_ID = /^tp-(20\d\d)$/;
export const TAX_CHECK_ID = /^tc-(20\d\d)$/;
export function normalizeChecklist(_id: string, day: string | null, data: unknown): YearChecklist | null {
  if (day !== null || !obj(data) || !Array.isArray(data.done) || data.done.length > 30) return null;
  const done = data.done.filter((k): k is string => typeof k === 'string' && /^[a-z0-9-]{2,24}$/.test(k));
  return done.length === data.done.length ? { done: [...new Set(done)] } : null;
}
export const SPLIT_KINDS = ['house', 'trip', 'party', 'custom'] as const;
export type SplitGroup = { name: string; kind: typeof SPLIT_KINDS[number]; members: string[]; me: string; note: string };
export type SplitExpense = { groupId: string; title: string; amount: number; payer: string; participants: string[]; expenseId: string | null };
export type SplitSettle = { groupId: string; from: string; to: string; amount: number };
export const SPLIT_GROUP_ID = /^kg[a-z0-9]{10,24}$/;
export const SPLIT_EXP_ID = /^kx[a-z0-9]{10,24}$/;
export const SPLIT_SETTLE_ID = /^ks[a-z0-9]{10,24}$/;
const personName = (value: unknown) => typeof value === 'string' && value.trim().length >= 1 && value.trim().length <= 30 ? value.trim() : null;
function names(value: unknown, min: number, max: number) {
  if (!Array.isArray(value) || value.length < min || value.length > max) return null;
  const list = value.map(personName);
  if (list.some(n => n === null)) return null;
  const clean = list as string[];
  return new Set(clean.map(n => n.toLocaleLowerCase('vi'))).size === clean.length ? clean : null;
}
export function normalizeSplitGroup(_id: string, day: string | null, data: unknown): SplitGroup | null {
  if (day !== null || !obj(data) || !inList(SPLIT_KINDS, data.kind)) return null;
  const name = text(data.name, 60), members = names(data.members, 2, 12), me = personName(data.me);
  if (!name || !members || !me || !members.includes(me)) return null;
  return { name, kind: data.kind, members, me, note: text(data.note, 200) };
}
export function normalizeSplitExpense(_id: string, day: string | null, data: unknown): SplitExpense | null {
  if (!validDay(day) || !obj(data) || typeof data.groupId !== 'string' || !SPLIT_GROUP_ID.test(data.groupId)) return null;
  const title = text(data.title, 80), amount = vnd(data.amount), payer = personName(data.payer), participants = names(data.participants, 1, 12);
  if (!title || amount === null || !payer || !participants) return null;
  const expenseId = typeof data.expenseId === 'string' && EXPENSE_ID.test(data.expenseId) ? data.expenseId : null;
  return { groupId: data.groupId, title, amount, payer, participants, expenseId };
}
export function normalizeSplitSettle(_id: string, day: string | null, data: unknown): SplitSettle | null {
  if (!validDay(day) || !obj(data) || typeof data.groupId !== 'string' || !SPLIT_GROUP_ID.test(data.groupId)) return null;
  const from = personName(data.from), to = personName(data.to), amount = vnd(data.amount);
  return from && to && amount !== null && from.toLocaleLowerCase('vi') !== to.toLocaleLowerCase('vi') ? { groupId: data.groupId, from, to, amount } : null;
}

// Ở ghép (trong Sổ nhà): điều cả nhà đã chốt, việc nhà xoay vòng theo người, khoản góp hằng tháng, khách ghé.
// Danh sách người ở cùng và tiền chung nằm ở nhóm chia tiền loại “Ở ghép” của sổ tiền, không chép lại ở đây.
export const HOUSE_TOPICS = ['quiet', 'kitchen', 'bills', 'guests', 'bath', 'shared', 'own', 'leave'] as const;
export const HOUSE_ARTS = ['bin', 'dishes', 'spray', 'bucket', 'broom', 'basket', 'jug', 'fridge', 'plant', 'cook', 'bag', 'house'] as const;
export const HOUSE_REPEATS = ['daily', 'weekly', 'monthly'] as const;
export type HouseTopic = typeof HOUSE_TOPICS[number];
/** Một điều chung. `value` là cách đã chọn trong các cách có sẵn, `text` là câu tự viết (có thì dùng câu này). Bỏ chốt thì vẫn giữ cách đã chọn. */
export type HouseRule = { topic: HouseTopic | 'custom'; title: string; value: string; text: string; agreed: boolean; agreedOn: string | null };
/** Việc xoay vòng: `people` là thứ tự lượt, `at` là người đang tới lượt; `everyone` thì ai mới vào nhà cũng vào vòng. */
export type HouseTurn = { title: string; art: typeof HOUSE_ARTS[number]; repeat: typeof HOUSE_REPEATS[number]; due: string; people: string[]; at: number; everyone: boolean };
/** Một lượt đã xong, ngày làm nằm ở `day`. */
export type HouseDone = { turnId: string; title: string; who: string };
/** Khoản góp hằng tháng: `paidOn` là ngày hạn gần nhất đã đóng, `since` là ngày bắt đầu ghi (hạn trước đó không tính là trễ). */
export type HouseBill = { title: string; amount: number; dueDay: number; payer: string; since: string; paidOn: string | null };
/** Khách ghé, ngày tới nằm ở `day`. */
export type HouseGuest = { name: string; host: string; nights: number };
/** Nhóm chia tiền nào là nhà đang ở, và ai đã dọn đi (vẫn còn trong khoản chung nên không xoá khỏi nhóm). */
export type HouseSetup = { groupId: string | null; away: string[] };
export const HOUSE_RULE_ID = /^hr-(?:([a-z]{3,8})|x[a-z0-9]{10,24})$/;
export const HOUSE_TURN_ID = /^ht[a-z0-9]{10,24}$/;
export const HOUSE_DONE_ID = /^hd[a-z0-9]{10,24}$/;
export const HOUSE_BILL_ID = /^hb[a-z0-9]{10,24}$/;
export const HOUSE_GUEST_ID = /^hg[a-z0-9]{10,24}$/;
export const HOUSE_SETUP_ID = /^hs-home$/;
export function normalizeHouseRule(id: string, day: string | null, data: unknown): HouseRule | null {
  if (day !== null || !obj(data)) return null;
  const own = inList(HOUSE_TOPICS, HOUSE_RULE_ID.exec(id)?.[1]) ? id.slice(3) as HouseTopic : null, title = own ? '' : text(data.title, 40), line = text(data.text, 160);
  if (data.topic !== (own ?? 'custom') || (!own && (!/^hr-x/.test(id) || !title || !line))) return null;
  const value = own && typeof data.value === 'string' && /^[a-z0-9:]{0,12}$/.test(data.value) ? data.value : '', agreed = data.agreed === true;
  if (agreed && !value && !line) return null;
  return { topic: own ?? 'custom', title, value, text: line, agreed, agreedOn: agreed && validDay(data.agreedOn) ? data.agreedOn : null };
}
export function normalizeHouseTurn(_id: string, day: string | null, data: unknown): HouseTurn | null {
  if (day !== null || !obj(data) || !inList(HOUSE_ARTS, data.art) || !inList(HOUSE_REPEATS, data.repeat) || !validDay(data.due)) return null;
  const title = text(data.title, 60), people = names(data.people, 1, 12), at = level(data.at, 0, 11);
  return !title || !people || at == null || at >= people.length ? null : { title, art: data.art, repeat: data.repeat, due: data.due, people, at, everyone: data.everyone === true };
}
export function normalizeHouseDone(_id: string, day: string | null, data: unknown): HouseDone | null {
  if (!validDay(day) || !obj(data) || typeof data.turnId !== 'string' || !HOUSE_TURN_ID.test(data.turnId)) return null;
  const title = text(data.title, 60), who = personName(data.who);
  return title && who ? { turnId: data.turnId, title, who } : null;
}
export function normalizeHouseBill(_id: string, day: string | null, data: unknown): HouseBill | null {
  if (day !== null || !obj(data) || !validDay(data.since)) return null;
  const title = text(data.title, 60), amount = vnd(data.amount), dueDay = dueDayOf(data.dueDay), payer = personName(data.payer), paidOn = optDay(data.paidOn);
  return !title || amount === null || dueDay === null || !payer || paidOn === undefined ? null : { title, amount, dueDay, payer, since: data.since, paidOn };
}
export function normalizeHouseGuest(_id: string, day: string | null, data: unknown): HouseGuest | null {
  if (!validDay(day) || !obj(data)) return null;
  const name = text(data.name, 40), host = personName(data.host), nights = level(data.nights, 0, 60);
  return !name || !host || nights == null ? null : { name, host, nights };
}
export function normalizeHouseSetup(_id: string, day: string | null, data: unknown): HouseSetup | null {
  if (day !== null || !obj(data)) return null;
  const away = Array.isArray(data.away) && !data.away.length ? [] : names(data.away, 1, 12);
  return away && { groupId: typeof data.groupId === 'string' && SPLIT_GROUP_ID.test(data.groupId) ? data.groupId : null, away };
}

// Xem nhanh: cách ghim, ẩn và sắp xếp Các góc sống. Một mục duy nhất; khoá lạ (góc đã đổi tên) được giữ để app bỏ qua.
export const QUICK_LAYOUT_ID = /^layout$/;
export type QuickLayout = { order: string[]; pinned: string[]; hidden: string[] };
const areaKeys = (value: unknown) => Array.isArray(value)
  ? [...new Set(value.filter((key): key is string => typeof key === 'string' && /^[a-z]{2,16}$/.test(key)))].slice(0, 24) : null;
export function normalizeQuickLayout(_id: string, day: string | null, data: unknown): QuickLayout | null {
  if (day !== null || !obj(data)) return null;
  const order = areaKeys(data.order), pinned = areaKeys(data.pinned), hidden = areaKeys(data.hidden);
  return order && pinned && hidden ? { order, pinned, hidden } : null;
}

// Xem nhanh: kiểu tường và đồ treo trên tường (bảng Tuỳ chỉnh bức tường). Một mục duy nhất.
// Lựa chọn lạ (kiểu có ở bản app mới hơn) vẫn được giữ để app bỏ qua và dùng mặc định.
export const QUICK_WALL_ID = /^wall$/;
export type QuickWallSaved = { style: string; tet: string; left: string; center: string; top: string; lunar: boolean };
const wallWord = (value: unknown) => typeof value === 'string' && /^[a-z]{2,16}$/.test(value) ? value : null;
export function normalizeQuickWall(_id: string, day: string | null, data: unknown): QuickWallSaved | null {
  if (day !== null || !obj(data) || typeof data.lunar !== 'boolean') return null;
  const style = wallWord(data.style), tet = wallWord(data.tet), left = wallWord(data.left), center = wallWord(data.center), top = wallWord(data.top);
  return style && tet && left && center && top ? { style, tet, left, center, top, lunar: data.lunar } : null;
}

export const LIFE_SPACES: Record<string, SpaceRule> = {
  money: {
    kinds: {
      expense: { idPattern: EXPENSE_ID, maxItems: 30000, maxBytes: 600, normalize: normalizeExpense },
      income: { idPattern: INCOME_ID, maxItems: 6000, maxBytes: 500, normalize: normalizeIncome },
      budget: { idPattern: BUDGET_ID, maxItems: 9, maxBytes: 200, normalize: normalizeBudget },
      template: { idPattern: TEMPLATE_ID, maxItems: 40, maxBytes: 500, normalize: normalizeTemplate },
      bill: { idPattern: BILL_ID, maxItems: 60, maxBytes: 1200, normalize: normalizeBill },
      billpay: { idPattern: BILL_PAY_ID, maxItems: 3000, maxBytes: 300, normalize: normalizeBillPayment },
      sub: { idPattern: SUB_ID, maxItems: 80, maxBytes: 900, normalize: normalizeSubscription },
      installment: { idPattern: INSTALLMENT_ID, maxItems: 40, maxBytes: 900, normalize: normalizeInstallment },
      debt: { idPattern: DEBT_ID, maxItems: 100, maxBytes: 3600, normalize: normalizeDebt },
      jar: { idPattern: JAR_ID, maxItems: 40, maxBytes: 600, normalize: normalizeJar },
      nospend: { idPattern: NO_SPEND_ID, maxItems: 4000, maxBytes: 160, normalize: normalizeNoSpend },
      c52: { idPattern: C52_ID, maxItems: 5, maxBytes: 600, normalize: normalizeChallenge52 },
      asset: { idPattern: ASSET_ID, maxItems: 100, maxBytes: 400, normalize: normalizeAsset },
      networth: { idPattern: NET_WORTH_ID, maxItems: 600, maxBytes: 200, normalize: normalizeNetWorth },
      invest: { idPattern: INVEST_ID, maxItems: 200, maxBytes: 700, normalize: normalizeInvestment },
      investvalue: { idPattern: INVEST_VALUE_ID, maxItems: 10000, maxBytes: 120, normalize: normalizeInvestValue },
      retire: { idPattern: RETIRE_ID, maxItems: 1, maxBytes: 300, normalize: normalizeRetire },
      side: { idPattern: SIDE_ID, maxItems: 30, maxBytes: 400, normalize: normalizeSide },
      place: { idPattern: PLACE_ID, maxItems: 30, maxBytes: 400, normalize: normalizePlace },
      shift: { idPattern: SHIFT_ID, maxItems: 10000, maxBytes: 400, normalize: normalizeShift },
      settle: { idPattern: SETTLE_ID, maxItems: 2000, maxBytes: 120, normalize: normalizeSettlement },
      event: { idPattern: EVENT_ID, maxItems: 100, maxBytes: 2800, normalize: normalizeEvent },
      eventitem: { idPattern: EVENT_ITEM_ID, maxItems: 2000, maxBytes: 200, normalize: normalizeEventItem },
      ccard: { idPattern: CREDIT_CARD_ID, maxItems: 20, maxBytes: 6000, normalize: normalizeCreditCard },
      bigbuy: { idPattern: BIG_PURCHASE_ID, maxItems: 50, maxBytes: 16000, normalize: normalizeBigPurchase },
      recur: { idPattern: RECUR_ID, maxItems: 60, maxBytes: 900, normalize: normalizeRecur },
      runway: { idPattern: RUNWAY_SETTINGS_ID, maxItems: 1, maxBytes: 200, normalize: normalizeRunwaySettings },
      runwaysnap: { idPattern: RUNWAY_SNAP_ID, maxItems: 600, maxBytes: 80, normalize: normalizeRunwaySnap },
      mbudget: { idPattern: MONTH_BUDGET_ID, maxItems: 1, maxBytes: 60, normalize: normalizeMonthBudget },
      wish: { idPattern: WISH_ID, maxItems: 300, maxBytes: 700, normalize: normalizeWish },
      tetbonus: { idPattern: TET_BONUS_ID, maxItems: 20, maxBytes: 900, normalize: normalizeTetBonus },
      tetprep: { idPattern: TET_PREP_ID, maxItems: 20, maxBytes: 600, normalize: normalizeChecklist },
      taxcheck: { idPattern: TAX_CHECK_ID, maxItems: 20, maxBytes: 600, normalize: normalizeChecklist },
      sgroup: { idPattern: SPLIT_GROUP_ID, maxItems: 60, maxBytes: 900, normalize: normalizeSplitGroup },
      sexp: { idPattern: SPLIT_EXP_ID, maxItems: 3000, maxBytes: 900, normalize: normalizeSplitExpense },
      ssettle: { idPattern: SPLIT_SETTLE_ID, maxItems: 2000, maxBytes: 300, normalize: normalizeSplitSettle },
    },
  },
  learning: {
    kinds: {
      book: { idPattern: BOOK_ID, maxItems: 1000, maxBytes: 1200, normalize: normalizeBook },
      read: { idPattern: READ_ID, maxItems: 20000, maxBytes: 200, normalize: normalizeReadSession },
      quote: { idPattern: QUOTE_ID, maxItems: 3000, maxBytes: 900, normalize: normalizeQuote },
      course: { idPattern: COURSE_ID, maxItems: 200, maxBytes: 800, normalize: normalizeCourse },
      lesson: { idPattern: LESSON_ID, maxItems: 5000, maxBytes: 400, normalize: normalizeLesson },
      practice: { idPattern: PRACTICE_ID, maxItems: 20000, maxBytes: 400, normalize: normalizePractice },
      deck: { idPattern: DECK_ID, maxItems: 100, maxBytes: 400, normalize: normalizeDeck },
      card: { idPattern: CARD_ID2, maxItems: 10000, maxBytes: 1300, normalize: normalizeFlashcard },
      watch: { idPattern: WATCH_ID, maxItems: 1000, maxBytes: 700, normalize: normalizeWatch },
      artread: { idPattern: ARTICLE_STATE_ID, maxItems: 300, maxBytes: 120, normalize: normalizeArticleState },
    },
  },
  goals: {
    kinds: {
      goal: { idPattern: GOAL_ID, maxItems: 200, maxBytes: 900, normalize: normalizeGoal },
      gprog: { idPattern: GOAL_PROGRESS_ID, maxItems: 20000, maxBytes: 150, normalize: normalizeGoalProgress },
      challenge: { idPattern: CHALLENGE_ID, maxItems: 200, maxBytes: 6000, normalize: normalizeChallenge },
      bucket: { idPattern: BUCKET_ID, maxItems: 300, maxBytes: 1000, normalize: normalizeBucket },
      motto: { idPattern: MOTTO_ID, maxItems: 100, maxBytes: 300, normalize: normalizeMotto },
      project: { idPattern: PROJECT_ID, maxItems: 100, maxBytes: 16000, normalize: normalizeProject },
      content: { idPattern: CONTENT_ID, maxItems: 2000, maxBytes: 900, normalize: normalizeContent },
      vision: { idPattern: VISION_ID, maxItems: 100, maxBytes: 12000, normalize: normalizeVision },
      program: { idPattern: PROGRAM30_ID, maxItems: 2, maxBytes: 14000, normalize: normalizeProgram30 },
      weekly: { idPattern: WEEKLY_ID, maxItems: 600, maxBytes: 120, normalize: normalizeWeekly },
      commit: { idPattern: COMMIT_ID, maxItems: 600, maxBytes: 400, normalize: normalizeCommitment },
    },
  },
  reflect: {
    kinds: {
      memory: { idPattern: MEMORY_ID, maxItems: 1000, maxBytes: 9000, normalize: normalizeMemory },
      letter: { idPattern: LETTER_ID, maxItems: 200, maxBytes: 13000, normalize: normalizeLetter },
      decision: { idPattern: DECISION_ID, maxItems: 500, maxBytes: 4500, normalize: normalizeDecision },
      week: { idPattern: WEEK_ID, maxItems: 1000, maxBytes: 2000, normalize: normalizeWeek },
      ritual: { idPattern: RITUAL_ID, maxItems: 1200, maxBytes: 500, normalize: normalizeRitual },
      yearend: { idPattern: YEAR_END_ID, maxItems: 100, maxBytes: 700, normalize: normalizeYearEnd },
      mprofile: { idPattern: MEMORY_PROFILE_ID, maxItems: 1, maxBytes: 200, normalize: normalizeMemoryProfile },
      minterview: { idPattern: MEMORY_INTERVIEW_ID, maxItems: 1, maxBytes: 48000, normalize: normalizeMemoryInterview },
    },
  },
  garage: {
    kinds: {
      vehicle: { idPattern: VEHICLE_ID, maxItems: 10, maxBytes: 600, normalize: normalizeVehicle },
      service: { idPattern: VEHICLE_SERVICE_ID, maxItems: 2000, maxBytes: 700, normalize: normalizeVehicleService },
      kmplan: { idPattern: KM_PLAN_ID, maxItems: 100, maxBytes: 400, normalize: normalizeKmPlan },
      vpaper: { idPattern: VEHICLE_PAPER_ID, maxItems: 100, maxBytes: 400, normalize: normalizeVehiclePaper },
      fuel: { idPattern: FUEL_ID, maxItems: 5000, maxBytes: 400, normalize: normalizeFuel },
    },
  },
  home: {
    kinds: {
      repair: { idPattern: REPAIR_ID, maxItems: 500, maxBytes: 900, normalize: normalizeRepair },
      meter: { idPattern: METER_ID, maxItems: 600, maxBytes: 300, normalize: normalizeMeter },
      info: { idPattern: INFO_ID, maxItems: 120, maxBytes: 600, normalize: normalizeHomeInfo },
      safety: { idPattern: SAFETY_ID, maxItems: 7, maxBytes: 400, normalize: normalizeSafety },
      kit: { idPattern: KIT_ID, maxItems: 7, maxBytes: 400, normalize: normalizeKit },
      plant: { idPattern: PLANT_ID, maxItems: 60, maxBytes: 500, normalize: normalizePlant },
      deepclean: { idPattern: DEEP_CLEAN_ID, maxItems: 5, maxBytes: 3000, normalize: normalizeDeepClean },
      lease: { idPattern: LEASE_ID, maxItems: 10, maxBytes: 1200, normalize: normalizeLease },
      hrule: { idPattern: HOUSE_RULE_ID, maxItems: 40, maxBytes: 600, normalize: normalizeHouseRule },
      hturn: { idPattern: HOUSE_TURN_ID, maxItems: 40, maxBytes: 900, normalize: normalizeHouseTurn },
      hdone: { idPattern: HOUSE_DONE_ID, maxItems: 6000, maxBytes: 260, normalize: normalizeHouseDone },
      hbill: { idPattern: HOUSE_BILL_ID, maxItems: 30, maxBytes: 400, normalize: normalizeHouseBill },
      hguest: { idPattern: HOUSE_GUEST_ID, maxItems: 400, maxBytes: 260, normalize: normalizeHouseGuest },
      hsetup: { idPattern: HOUSE_SETUP_ID, maxItems: 1, maxBytes: 700, normalize: normalizeHouseSetup },
    },
  },
  papers: {
    kinds: {
      warranty: { idPattern: WARRANTY_ID, maxItems: 300, maxBytes: 900, normalize: normalizeWarranty },
      policy: { idPattern: POLICY_ID, maxItems: 60, maxBytes: 800, normalize: normalizePolicy },
      card: { idPattern: CARD_ID, maxItems: 60, maxBytes: 700, normalize: normalizeCard },
      account: { idPattern: ACCOUNT_ID, maxItems: 300, maxBytes: 700, normalize: normalizeAccount },
      trusted: { idPattern: TRUSTED_ID, maxItems: 10, maxBytes: 400, normalize: normalizeTrusted },
      lostinfo: { idPattern: LOST_INFO_ID, maxItems: 1, maxBytes: 900, normalize: normalizeLostInfo },
      stash: { idPattern: STASH_ID, maxItems: 200, maxBytes: 600, normalize: normalizeStash },
    },
  },
  prices: {
    kinds: {
      price: { idPattern: PRICE_ID, maxItems: 10000, maxBytes: 400, normalize: normalizePrice },
      order: { idPattern: ORDER_ID, maxItems: 2000, maxBytes: 800, normalize: normalizeOrder },
    },
  },
  petcare: {
    kinds: {
      care: { idPattern: PET_CARE_ID, maxItems: 600, maxBytes: 600, normalize: normalizePetCare },
      pmed: { idPattern: PET_MED_ID, maxItems: 100, maxBytes: 500, normalize: normalizePetMed },
      pdose: { idPattern: PET_DOSE_ID, maxItems: 10000, maxBytes: 120, normalize: normalizePetDose },
      food: { idPattern: PET_FOOD_ID, maxItems: 20, maxBytes: 300, normalize: normalizePetFood },
    },
  },
  health: {
    kinds: {
      med: { idPattern: MED_ID, maxItems: 60, maxBytes: 800, normalize: normalizeMedication },
      medlog: { idPattern: MED_LOG_ID, maxItems: 20000, maxBytes: 120, normalize: normalizeMedLog },
      appt: { idPattern: APPOINTMENT_ID, maxItems: 500, maxBytes: 800, normalize: normalizeAppointment },
      vax: { idPattern: VACCINE_ID, maxItems: 200, maxBytes: 800, normalize: normalizeVaccination },
      metric: { idPattern: METRIC_ID, maxItems: 10000, maxBytes: 400, normalize: normalizeMetric },
      symptom: { idPattern: SYMPTOM_ID, maxItems: 1000, maxBytes: 900, normalize: normalizeSymptom },
      sleep: { idPattern: SLEEP_ID, maxItems: 4000, maxBytes: 400, normalize: normalizeSleep },
      water: { idPattern: WATER_ID, maxItems: 4000, maxBytes: 60, normalize: normalizeWater },
      energy: { idPattern: ENERGY_ID, maxItems: 4000, maxBytes: 120, normalize: normalizeEnergy },
      pref: { idPattern: HEALTH_PREF_ID, maxItems: 1, maxBytes: 60, normalize: normalizeHealthPref },
      wplan: { idPattern: WORKOUT_PLAN_ID, maxItems: 40, maxBytes: 500, normalize: normalizeWorkoutPlan },
      wlog: { idPattern: WORKOUT_LOG_ID, maxItems: 10000, maxBytes: 500, normalize: normalizeWorkoutLog },
      wpack: { idPattern: WORKOUT_PACKAGE_ID, maxItems: 100, maxBytes: 500, normalize: normalizeWorkoutPackage },
      dream: { idPattern: DREAM_ID, maxItems: 3000, maxBytes: 1800, normalize: normalizeDream },
      body: { idPattern: BODY_ID, maxItems: 1, maxBytes: 120, normalize: normalizeBody },
      waterplan: { idPattern: WATER_PLAN_ID, maxItems: 1, maxBytes: 120, normalize: normalizeWaterPlan },
      waterslot: { idPattern: WATER_SLOT_ID, maxItems: 4000, maxBytes: 160, normalize: normalizeWaterSlots },
      sick: { idPattern: SICK_ID, maxItems: 2, maxBytes: 8000, normalize: normalizeSick },
      emergency: { idPattern: EMERGENCY_ID, maxItems: 1, maxBytes: 1400, normalize: normalizeEmergency },
    },
  },
  mood: {
    kinds: {
      entry: { idPattern: MOOD_ENTRY_ID, maxItems: 4000, maxBytes: 1600, normalize: normalizeMoodEntry },
      calm: { idPattern: CALM_RUN_ID, maxItems: 1, maxBytes: 6000, normalize: normalizeCalmRun },
      metime: { idPattern: ME_TIME_ID, maxItems: 10000, maxBytes: 400, normalize: normalizeMeTime },
      calmlog: { idPattern: CALM_LOG_ID, maxItems: 5000, maxBytes: 300, normalize: normalizeCalmLog },
      calmset: { idPattern: CALM_SETTINGS_ID, maxItems: 1, maxBytes: 200, normalize: normalizeCalmSettings },
      calmquote: { idPattern: CALM_QUOTE_ID, maxItems: 60, maxBytes: 800, normalize: normalizeCalmQuote },
      calmcorner: { idPattern: CALM_CORNER_ID, maxItems: 6, maxBytes: 400, normalize: normalizeCalmCorner },
    },
  },
  people: {
    kinds: {
      person: { idPattern: PERSON_ID, maxItems: 300, maxBytes: 700, normalize: normalizePerson },
      contact: { idPattern: CONTACT_LOG_ID, maxItems: 10000, maxBytes: 400, normalize: normalizeContactLog },
      date: { idPattern: DATE_ID, maxItems: 500, maxBytes: 600, normalize: normalizeImportantDate },
      lend: { idPattern: LENT_ID, maxItems: 500, maxBytes: 800, normalize: normalizeLent },
      gift: { idPattern: GIFT_ID, maxItems: 1000, maxBytes: 900, normalize: normalizeGift },
      gotgift: { idPattern: GIFT_GOT_ID, maxItems: 1000, maxBytes: 700, normalize: normalizeGiftGot },
      social: { idPattern: SOCIAL_ID, maxItems: 5000, maxBytes: 600, normalize: normalizeSocial },
      socialgoal: { idPattern: SOCIAL_GOAL_ID, maxItems: 1, maxBytes: 60, normalize: normalizeSocialGoal },
    },
  },
  coach: {
    kinds: {
      letter: { idPattern: COACH_LETTER_ID, maxItems: 200, maxBytes: 4000, normalize: normalizeCoachLetter },
      auto: { idPattern: AUTO_STATE_ID, maxItems: 1, maxBytes: 20000, normalize: normalizeAutoState },
    },
  },
  kitchen: {
    kinds: {
      dish: { idPattern: DISH_ID, maxItems: 300, maxBytes: 9000, normalize: normalizeDish },
      eatery: { idPattern: EATERY_ID, maxItems: 1000, maxBytes: 1200, normalize: normalizeEatery },
      host: { idPattern: HOST_ID, maxItems: 300, maxBytes: 4000, normalize: normalizeHost },
      mealplan: { idPattern: MEAL_PLAN_ID, maxItems: 6000, maxBytes: 400, normalize: normalizeMealPlan },
    },
  },
  chores: {
    kinds: {
      chore: { idPattern: CHORE_ID, maxItems: 200, maxBytes: 1200, normalize: normalizeChore },
      lastdone: { idPattern: LAST_DONE_ID, maxItems: 100, maxBytes: 1000, normalize: normalizeLastDone },
    },
  },
  evening: {
    kinds: { entry: { idPattern: EVENING_ID, maxItems: 4000, maxBytes: 3600, normalize: normalizeEvening } },
  },
  quit: {
    kinds: {
      quit: { idPattern: QUIT_ID, maxItems: 30, maxBytes: 600, normalize: normalizeQuit },
      log: { idPattern: QUIT_LOG_ID, maxItems: 10000, maxBytes: 400, normalize: normalizeQuitLog },
      screen: { idPattern: SCREEN_ID, maxItems: 4000, maxBytes: 60, normalize: normalizeScreen },
      limit: { idPattern: SCREEN_LIMIT_ID, maxItems: 1, maxBytes: 60, normalize: normalizeScreenLimit },
    },
  },
  plan: {
    kinds: {
      block: { idPattern: TIME_BLOCK_ID, maxItems: 20000, maxBytes: 400, normalize: normalizeTimeBlock },
      tpl: { idPattern: BLOCK_TEMPLATE_ID, maxItems: 20, maxBytes: 9000, normalize: normalizeBlockTemplate },
    },
  },
  fixes: {
    kinds: {
      fix: { idPattern: FIX_STATE_ID, maxItems: 300, maxBytes: 240, normalize: normalizeFixState },
      slip: { idPattern: SLIP_STATE_ID, maxItems: 200, maxBytes: 9000, normalize: normalizeSlipState },
    },
  },
  quickview: {
    kinds: {
      layout: { idPattern: QUICK_LAYOUT_ID, maxItems: 1, maxBytes: 900, normalize: normalizeQuickLayout },
      wall: { idPattern: QUICK_WALL_ID, maxItems: 1, maxBytes: 300, normalize: normalizeQuickWall },
    },
  },
  habits: {
    kinds: {
      habit: { idPattern: HABIT_ID, maxItems: 60, maxBytes: 1600, normalize: normalizeHabit },
      check: { idPattern: HABIT_CHECK_ID, maxItems: 20000, maxBytes: 120, normalize: normalizeHabitCheck },
    },
  },
};

export const isLifeSpace = (space: unknown): space is string => typeof space === 'string' && Object.hasOwn(LIFE_SPACES, space);

// Returns the stored form of one change, or a reason it was refused.
export function checkLifeChange(space: string, change: unknown): { ok: true; change: LifeChange } | { ok: false; reason: string } {
  const rule = LIFE_SPACES[space];
  if (!rule || !obj(change) || typeof change.id !== 'string' || !LIFE_ITEM_ID.test(change.id)) return { ok: false, reason: 'Mục lưu không hợp lệ.' };
  if (change.deleted === true) return Object.values(rule.kinds).some(kind => kind.idPattern.test(change.id as string))
    ? { ok: true, change: { id: change.id, deleted: true } } : { ok: false, reason: 'Mục lưu không hợp lệ.' };
  const kind = typeof change.kind === 'string' && Object.hasOwn(rule.kinds, change.kind) ? rule.kinds[change.kind] : null;
  if (!kind || !kind.idPattern.test(change.id)) return { ok: false, reason: 'Loại mục lưu không hợp lệ.' };
  const day = change.day === undefined || change.day === null ? null : change.day;
  if (day !== null && !validDay(day)) return { ok: false, reason: 'Ngày không hợp lệ.' };
  const data = kind.normalize(change.id, day, change.data);
  if (!data) return { ok: false, reason: 'Nội dung chưa hợp lệ.' };
  if (JSON.stringify(data).length > kind.maxBytes) return { ok: false, reason: 'Nội dung quá dài.' };
  return { ok: true, change: { id: change.id, kind: change.kind as string, day, data } };
}

export const lifeKindLimit = (space: string, kind: string) => LIFE_SPACES[space]?.kinds[kind]?.maxItems ?? 0;
