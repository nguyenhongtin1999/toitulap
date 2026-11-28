// Habit rules ported from the Muse Spaces build of Tôi Tự Lập (listHabits, computeStreak,
// habitAdaptInfo) so streaks and suggestions behave the same after the move.
import type { Habit, LifeChange, LifeItem } from './life-spaces.ts';
export type { Habit } from './life-spaces.ts';

export const HABIT_SUGGESTIONS = ['Dậy sớm', 'Uống đủ nước', 'Đọc sách 15 phút', 'Tập thể dục', 'Dọn phòng', 'Học tiếng Anh', 'Không lướt điện thoại trước khi ngủ', 'Viết nhật ký'] as const;
export const HABIT_TONE_LABELS = { mint: 'Xanh lá', blue: 'Xanh dương', yellow: 'Vàng', coral: 'Cam đất', violet: 'Tím' } as const;
export const WEEKDAY_SHORT = ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'] as const;

const pad = (n: number) => String(n).padStart(2, '0');
export const dayKey = (date: Date) => `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
export function shiftDay(day: string, days: number) {
  const [y = 1970, m = 1, d = 1] = day.split('-').map(Number);
  return dayKey(new Date(y, m - 1, d + days));
}
export function dayDiff(from: string, to: string) {
  const [a = 1970, b = 1, c = 1] = from.split('-').map(Number), [x = 1970, y = 1, z = 1] = to.split('-').map(Number);
  return Math.round((Date.UTC(x, y - 1, z) - Date.UTC(a, b - 1, c)) / 86400000);
}
export function weekStart(day: string) {
  const [y = 1970, m = 1, d = 1] = day.split('-').map(Number);
  return shiftDay(day, -((new Date(y, m - 1, d).getDay() + 6) % 7));
}

export function computeStreak(dates: ReadonlySet<string>, today: string) {
  let cursor = dates.has(today) ? today : shiftDay(today, -1);
  let streak = 0;
  while (dates.has(cursor)) { streak++; cursor = shiftDay(cursor, -1); }
  return streak;
}
export function longestStreak(dates: ReadonlySet<string>) {
  let best = 0;
  for (const day of dates) {
    if (dates.has(shiftDay(day, -1))) continue;
    let run = 0, cursor = day;
    while (dates.has(cursor)) { run++; cursor = shiftDay(cursor, 1); }
    best = Math.max(best, run);
  }
  return best;
}

export type AdaptSuggestion = { kind: 'shrink' | 'restore'; suggestedTarget: number; reason: 'streak' | 'rate' | 'recover' };
export function adaptSuggestion(habit: Habit, dates: ReadonlySet<string>, today: string): AdaptSuggestion | null {
  if (habit.dailyTarget === null || (habit.adaptDismissedUntil !== null && today < habit.adaptDismissedUntil)) return null;
  let last7 = 0;
  for (let i = 0; i < 7; i++) if (dates.has(shiftDay(today, -i))) last7++;
  const rate7 = last7 / 7;
  if (habit.adaptReduced && habit.origDailyTarget !== null) return rate7 >= 0.8 ? { kind: 'restore', suggestedTarget: habit.origDailyTarget, reason: 'recover' } : null;
  if (habit.dailyTarget < 2) return null;
  const hasHistory = dates.size >= 3 || dayDiff(habit.createdDay, today) >= 6;
  const broken = computeStreak(dates, today) === 0 && dates.size > 0;
  if (!hasHistory || !(broken || rate7 < 0.5)) return null;
  const suggestedTarget = Math.max(1, Math.round(habit.dailyTarget / 2));
  return suggestedTarget < habit.dailyTarget ? { kind: 'shrink', suggestedTarget, reason: broken ? 'streak' : 'rate' } : null;
}

export type HabitView = {
  id: string; habit: Habit; dates: Set<string>; doneToday: boolean; streak: number; best: number;
  weekDone: number; week: { day: string; label: string; done: boolean; future: boolean }[]; total: number; adapt: AdaptSuggestion | null;
};

export function habitViews(items: readonly LifeItem[], today: string): HabitView[] {
  const dates = new Map<string, Set<string>>();
  for (const item of items) if (item.kind === 'check' && item.day) {
    const id = item.data.habitId as string;
    if (!dates.has(id)) dates.set(id, new Set());
    dates.get(id)!.add(item.day);
  }
  const start = weekStart(today);
  return items.filter(item => item.kind === 'habit').map(item => {
    const habit = item.data as unknown as Habit, set = dates.get(item.id) ?? new Set<string>();
    const week = WEEKDAY_SHORT.map((label, i) => { const day = shiftDay(start, i); return { day, label, done: set.has(day), future: day > today }; });
    return { id: item.id, habit, dates: set, doneToday: set.has(today), streak: computeStreak(set, today), best: longestStreak(set), weekDone: week.filter(d => d.done).length, week, total: set.size, adapt: adaptSuggestion(habit, set, today) };
  }).sort((a, b) => a.habit.order - b.habit.order || a.habit.createdDay.localeCompare(b.habit.createdDay) || a.id.localeCompare(b.id));
}

// Month grid starting on Monday; null cells pad the first and last weeks.
export function monthGrid(year: number, month: number) {
  const first = new Date(year, month, 1), days = new Date(year, month + 1, 0).getDate();
  const lead = (first.getDay() + 6) % 7, cells: (string | null)[] = Array(lead).fill(null);
  for (let d = 1; d <= days; d++) cells.push(`${year}-${pad(month + 1)}-${pad(d)}`);
  while (cells.length % 7) cells.push(null);
  return cells;
}

export function newHabitId() {
  const bytes = crypto.getRandomValues(new Uint8Array(12));
  return 'h' + Array.from(bytes, b => (b % 36).toString(36)).join('');
}
export const checkId = (habitId: string, day: string) => `${habitId}.${day}`;
export const toggleCheck = (habitId: string, day: string, done: boolean): LifeChange =>
  done ? { id: checkId(habitId, day), deleted: true } : { id: checkId(habitId, day), kind: 'check', day, data: { habitId } };
export const habitChange = (id: string, habit: Habit): LifeChange => ({ id, kind: 'habit', day: null, data: habit as unknown as Record<string, unknown> });
// Removing a habit also removes every day it was checked.
export const removeHabit = (id: string, dates: Iterable<string>): LifeChange[] => [{ id, deleted: true }, ...Array.from(dates, day => ({ id: checkId(id, day), deleted: true as const }))];
