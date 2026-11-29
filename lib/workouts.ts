// Sổ tập luyện (ported from the package's workout templates, logs, packages and week templates):
// a weekly plan, what was actually done, and session packs that count down by themselves.
import type { LifeChange, LifeItem, WorkoutLog, WorkoutPackage, WorkoutPlan } from './life-spaces.ts';
export type { WorkoutLog, WorkoutPackage, WorkoutPlan } from './life-spaces.ts';
import { addDays } from './health-records.ts';

type Row<T> = { id: string; day: string | null; data: T };
const of = <T>(items: readonly LifeItem[], kind: string): Row<T>[] => items.filter(item => item.kind === kind).map(item => ({ id: item.id, day: item.day, data: item.data as unknown as T }));
const rid = (prefix: string) => prefix + Array.from(crypto.getRandomValues(new Uint8Array(12)), b => (b % 36).toString(36)).join('');
const diff = (from: string, to: string) => Math.round((Date.parse(to + 'T00:00:00Z') - Date.parse(from + 'T00:00:00Z')) / 86400000);
const weekday = (day: string) => new Date(day + 'T00:00:00Z').getUTCDay();
export const mondayOf = (day: string) => addDays(day, -((weekday(day) + 6) % 7));

export const WORKOUT_KIND_LABELS: Record<WorkoutPlan['kind'], string> = { 'chay-bo': 'Chạy bộ', gym: 'Gym / tạ', yoga: 'Yoga', 'dap-xe': 'Đạp xe', boi: 'Bơi', 'the-luc': 'Thể lực tại nhà', 'di-bo': 'Đi bộ', khac: 'Khác' };
export const WEEKDAY_LABELS = ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'];
export const weekdaysText = (days: readonly number[]) => days.length === 7 ? 'Mỗi ngày' : days.length ? [...days].sort((a, b) => ((a + 6) % 7) - ((b + 6) % 7)).map(d => WEEKDAY_LABELS[d]).join(', ') : 'Chưa chọn ngày';
// Mẫu tuần: a few starting plans, each turned into plan rows in one go.
export const WEEK_PRESETS: { name: string; plans: WorkoutPlan[] }[] = [
  { name: 'Người mới: đi bộ + giãn cơ', plans: [{ name: 'Đi bộ nhanh', kind: 'di-bo', weekdays: [1, 3, 5], minutes: 30, note: '' }, { name: 'Giãn cơ tại nhà', kind: 'the-luc', weekdays: [0], minutes: 20, note: '' }] },
  { name: 'Chạy bộ + gym', plans: [{ name: 'Chạy bộ sáng', kind: 'chay-bo', weekdays: [1, 4], minutes: 30, note: '' }, { name: 'Gym toàn thân', kind: 'gym', weekdays: [2, 6], minutes: 60, note: '' }] },
  { name: 'Yoga nhẹ nhàng', plans: [{ name: 'Yoga buổi tối', kind: 'yoga', weekdays: [1, 3, 5, 0], minutes: 30, note: '' }] },
];

export function workoutWeek(items: readonly LifeItem[], today: string) {
  const plans = of<WorkoutPlan>(items, 'wplan'), logs = of<WorkoutLog>(items, 'wlog').filter(l => l.day);
  const start = mondayOf(today), end = addDays(start, 6);
  const week = logs.filter(l => l.day! >= start && l.day! <= end);
  const plannedSessions = plans.reduce((s, p) => s + p.data.weekdays.length, 0), plannedMinutes = plans.reduce((s, p) => s + p.data.weekdays.length * p.data.minutes, 0);
  const days = Array.from({ length: 7 }, (_, i) => addDays(start, i)).map(day => ({ day, label: WEEKDAY_LABELS[weekday(day)]!, minutes: week.filter(l => l.day === day).reduce((s, l) => s + l.data.minutes, 0), planned: plans.filter(p => p.data.weekdays.includes(weekday(day))).length, future: day > today }));
  // Today's planned sessions not logged yet (a log from the plan, or any log of the same kind, counts).
  const todayLogs = logs.filter(l => l.day === today);
  const dueToday = plans.filter(p => p.data.weekdays.includes(weekday(today)) && !todayLogs.some(l => l.data.planId === p.id || (!l.data.planId && l.data.kind === p.data.kind)));
  // Weeks in a row with at least one session, counting this week only once it has one.
  let streak = 0;
  for (let w = week.length ? start : addDays(start, -7); logs.some(l => l.day! >= w && l.day! <= addDays(w, 6)); w = addDays(w, -7)) streak++;
  const month = today.slice(0, 7), monthLogs = logs.filter(l => l.day!.startsWith(month));
  const byKind = (Object.keys(WORKOUT_KIND_LABELS) as WorkoutPlan['kind'][]).map(kind => ({ kind, minutes: monthLogs.filter(l => l.data.kind === kind).reduce((s, l) => s + l.data.minutes, 0), count: monthLogs.filter(l => l.data.kind === kind).length })).filter(k => k.count).sort((a, b) => b.minutes - a.minutes);
  return {
    weekStart: start, sessions: week.length, minutes: week.reduce((s, l) => s + l.data.minutes, 0), plannedSessions, plannedMinutes, days, dueToday, streak,
    monthSessions: monthLogs.length, monthMinutes: monthLogs.reduce((s, l) => s + l.data.minutes, 0), byKind,
    recent: [...logs].sort((a, b) => b.day!.localeCompare(a.day!) || b.id.localeCompare(a.id)).slice(0, 20), plans: plans.sort((a, b) => a.data.name.localeCompare(b.data.name, 'vi')),
  };
}
export function packageViews(items: readonly LifeItem[], today: string) {
  const logs = of<WorkoutLog>(items, 'wlog');
  return of<WorkoutPackage>(items, 'wpack').map(p => {
    const used = p.data.usedBefore + logs.filter(l => l.data.packageId === p.id).length, left = Math.max(0, p.data.total - used);
    const daysLeft = p.data.expiry ? diff(today, p.data.expiry) : null, expired = daysLeft !== null && daysLeft < 0;
    // Sessions per week needed to use the rest before the expiry date.
    const perWeek = left && daysLeft !== null && daysLeft >= 0 ? Math.round(left / Math.max(1, (daysLeft + 1) / 7) * 10) / 10 : null;
    return { ...p, used, left, daysLeft, expired, perWeek, usable: p.data.active && !expired && left > 0 };
  }).sort((a, b) => Number(b.usable) - Number(a.usable) || (a.data.expiry ?? '9999').localeCompare(b.data.expiry ?? '9999'));
}
export const planChange = (id: string | null, plan: WorkoutPlan): LifeChange => ({ id: id ?? rid('wp'), kind: 'wplan', day: null, data: plan as unknown as Record<string, unknown> });
export const logChange = (id: string | null, day: string, log: WorkoutLog): LifeChange => ({ id: id ?? rid('wo'), kind: 'wlog', day, data: log as unknown as Record<string, unknown> });
export const packChange = (id: string | null, pack: WorkoutPackage): LifeChange => ({ id: id ?? rid('wk'), kind: 'wpack', day: null, data: pack as unknown as Record<string, unknown> });
export const logFromPlan = (plan: Row<WorkoutPlan>, day: string, packageId: string | null = null) => logChange(null, day, { name: plan.data.name, kind: plan.data.kind, minutes: plan.data.minutes, planId: plan.id, packageId, note: '' });
// Deleting a plan keeps the logged sessions, only their link goes.
export const deletePlan = (items: readonly LifeItem[], planId: string): LifeChange[] => [{ id: planId, deleted: true }, ...of<WorkoutLog>(items, 'wlog').filter(l => l.data.planId === planId).map(l => logChange(l.id, l.day!, { ...l.data, planId: null }))];
export const deletePack = (items: readonly LifeItem[], packId: string): LifeChange[] => [{ id: packId, deleted: true }, ...of<WorkoutLog>(items, 'wlog').filter(l => l.data.packageId === packId).map(l => logChange(l.id, l.day!, { ...l.data, packageId: null }))];
// Workout minutes per week, Monday first, for records.
export function workoutWeeks(items: readonly LifeItem[]) {
  const weeks = new Map<string, number>();
  for (const l of of<WorkoutLog>(items, 'wlog')) if (l.day) { const w = mondayOf(l.day); weeks.set(w, (weeks.get(w) ?? 0) + l.data.minutes); }
  return weeks;
}
