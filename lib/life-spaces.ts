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
export type Expense = { amount: number; category: typeof EXPENSE_CATEGORIES[number]; note: string; method: typeof PAYMENT_METHODS[number] | null; emotion: typeof EXPENSE_EMOTIONS[number] | null };
export type Income = { amount: number; source: typeof INCOME_SOURCES[number]; note: string };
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
  return { amount, category: data.category, note: text(data.note, 200), method, emotion };
}
export function normalizeIncome(_id: string, day: string | null, data: unknown): Income | null {
  if (!validDay(day) || !obj(data)) return null;
  const amount = vnd(data.amount);
  return amount !== null && inList(INCOME_SOURCES, data.source) ? { amount, source: data.source, note: text(data.note, 200) } : null;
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
