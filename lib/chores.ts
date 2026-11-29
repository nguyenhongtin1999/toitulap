// Việc nhà định kỳ và Lần cuối làm. Rules follow the package's listChores/toggleChore and
// listLastDone, except that a monthly chore moves to the same date next month instead of +30 days.
import type { Chore, LastDone, LifeChange, LifeItem } from './life-spaces.ts';
import { dayDiff, shiftDay } from './habits.ts';
export type { Chore, LastDone } from './life-spaces.ts';

export const REPEAT_LABELS: Record<Chore['repeat'], string> = { none: 'Một lần', daily: 'Hằng ngày', weekly: 'Hằng tuần', monthly: 'Hằng tháng' };
export const LAST_DONE_PRESETS = [
  { name: 'Đổi lõi lọc nước', category: 'Nhà cửa', suggestedDays: 90 },
  { name: 'Vệ sinh máy lạnh', category: 'Nhà cửa', suggestedDays: 180 },
  { name: 'Vệ sinh máy giặt', category: 'Nhà cửa', suggestedDays: 90 },
  { name: 'Giặt rèm cửa', category: 'Nhà cửa', suggestedDays: 180 },
  { name: 'Vệ sinh tủ lạnh', category: 'Nhà cửa', suggestedDays: 30 },
  { name: 'Thay ga giường', category: 'Nhà cửa', suggestedDays: 14 },
  { name: 'Cắt tóc', category: 'Cá nhân', suggestedDays: 30 },
  { name: 'Khám sức khỏe định kỳ', category: 'Cá nhân', suggestedDays: 365 },
] as const satisfies readonly Pick<LastDone, 'name' | 'category' | 'suggestedDays'>[];
export const CHORE_SUGGESTIONS = [
  { title: 'Đổ rác', area: 'Nhà ở', repeat: 'daily' },
  { title: 'Rửa bát', area: 'Bếp', repeat: 'daily' },
  { title: 'Lau nhà', area: 'Nhà ở', repeat: 'weekly' },
  { title: 'Giặt đồ', area: 'Giặt ủi', repeat: 'weekly' },
  { title: 'Cọ nhà vệ sinh', area: 'Phòng tắm', repeat: 'weekly' },
  { title: 'Dọn tủ lạnh', area: 'Bếp', repeat: 'monthly' },
] as const satisfies readonly Pick<Chore, 'title' | 'area' | 'repeat'>[];

export function nextDue(repeat: Chore['repeat'], base: string) {
  if (repeat === 'daily') return shiftDay(base, 1);
  if (repeat === 'weekly') return shiftDay(base, 7);
  if (repeat !== 'monthly') return base;
  const [y = 1970, m = 1, d = 1] = base.split('-').map(Number);
  const last = new Date(y, m + 1, 0).getDate();
  const target = new Date(y, m, Math.min(d, last));
  return `${target.getFullYear()}-${String(target.getMonth() + 1).padStart(2, '0')}-${String(target.getDate()).padStart(2, '0')}`;
}

export const choreDoneToday = (chore: Chore, today: string) => chore.repeat === 'none' ? chore.doneDate !== null : chore.lastDoneDate === today;

// Done ⇄ not done. A repeating chore moves its due date forward and can be undone the same day.
export function toggleChore(chore: Chore, today: string): Chore {
  if (chore.repeat === 'none') return chore.doneDate
    ? { ...chore, doneDate: null, lastDoneDate: chore.prevLastDoneDate, prevLastDoneDate: null }
    : { ...chore, doneDate: today, prevLastDoneDate: chore.lastDoneDate, lastDoneDate: today };
  if (chore.lastDoneDate === today) return { ...chore, dueDate: chore.prevDueDate, lastDoneDate: chore.prevLastDoneDate, prevDueDate: null, prevLastDoneDate: null };
  const base = chore.dueDate && chore.dueDate >= today ? chore.dueDate : today;
  return { ...chore, prevDueDate: chore.dueDate, prevLastDoneDate: chore.lastDoneDate, lastDoneDate: today, dueDate: nextDue(chore.repeat, base) };
}

export type ChoreView = { id: string; chore: Chore; done: boolean; overdueDays: number; dueToday: boolean; due: boolean };
export function choreViews(items: readonly LifeItem[], today: string): ChoreView[] {
  return items.filter(item => item.kind === 'chore').map(item => {
    const chore = item.data as unknown as Chore, done = choreDoneToday(chore, today);
    const overdueDays = !done && chore.dueDate && chore.dueDate < today ? dayDiff(chore.dueDate, today) : 0;
    const dueToday = !done && chore.dueDate === today;
    return { id: item.id, chore, done, overdueDays, dueToday, due: !done && (overdueDays > 0 || dueToday) };
  }).sort((a, b) => {
    if (a.done !== b.done) return a.done ? 1 : -1;
    if (!a.done) return (a.chore.dueDate ?? '9999') < (b.chore.dueDate ?? '9999') ? -1 : (a.chore.dueDate ?? '9999') > (b.chore.dueDate ?? '9999') ? 1 : a.chore.order - b.chore.order;
    return (b.chore.lastDoneDate ?? '') < (a.chore.lastDoneDate ?? '') ? -1 : 1;
  });
}

export type LastDoneView = { id: string; item: LastDone; daysSince: number | null; overdue: boolean; overdueDays: number };
export function lastDoneViews(items: readonly LifeItem[], today: string): LastDoneView[] {
  return items.filter(item => item.kind === 'lastdone').map(row => {
    const item = row.data as unknown as LastDone;
    const daysSince = item.lastDoneDate !== null ? Math.max(0, dayDiff(item.lastDoneDate, today)) : null;
    const overdueDays = daysSince !== null ? Math.max(0, daysSince - item.suggestedDays) : 0;
    return { id: row.id, item, daysSince, overdue: overdueDays > 0, overdueDays };
  }).sort((a, b) => {
    if (a.overdue !== b.overdue) return a.overdue ? -1 : 1;
    if (a.overdue && b.overdue) return b.overdueDays - a.overdueDays;
    const aNever = a.daysSince === null ? 1 : 0, bNever = b.daysSince === null ? 1 : 0;
    if (aNever !== bNever) return bNever - aNever;
    return (b.daysSince ?? 0) - (a.daysSince ?? 0);
  });
}

const rid = (prefix: string) => prefix + Array.from(crypto.getRandomValues(new Uint8Array(12)), b => (b % 36).toString(36)).join('');
export const newChoreId = () => rid('c');
export const newLastDoneId = () => rid('l');
export const choreChange = (id: string, chore: Chore): LifeChange => ({ id, kind: 'chore', day: null, data: chore as unknown as Record<string, unknown> });
export const lastDoneChange = (id: string, item: LastDone): LifeChange => ({ id, kind: 'lastdone', day: null, data: item as unknown as Record<string, unknown> });
