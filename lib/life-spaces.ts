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

export const LIFE_SPACES: Record<string, SpaceRule> = {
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
