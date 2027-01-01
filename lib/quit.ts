// Cai thói quen xấu và thời gian màn hình (ported from the package's quitStats, getScreenTime
// and setScreenLimit). A slip restarts the current run from the next day; earlier clean days stay.
import type { LifeChange, LifeItem, QuitHabit, QuitLog, ScreenLimit, ScreenLog } from './life-spaces.ts';
export type { QuitHabit, QuitLog } from './life-spaces.ts';
import { addDays } from './health-records.ts';

const of = <T>(items: readonly LifeItem[], kind: string) => items.filter(item => item.kind === kind).map(item => ({ id: item.id, day: item.day, data: item.data as unknown as T }));
const rid = (prefix: string) => prefix + Array.from(crypto.getRandomValues(new Uint8Array(12)), b => (b % 36).toString(36)).join('');
const compact = (day: string) => day.replace(/-/g, '');
const daysBetween = (from: string, to: string) => Math.round((Date.parse(to + 'T00:00:00Z') - Date.parse(from + 'T00:00:00Z')) / 86400000);

export const QUIT_IDEAS: [string, number][] = [['Trà sữa', 35_000], ['Thuốc lá', 30_000], ['Lướt điện thoại khuya', 0], ['Đặt đồ ăn khuya', 60_000], ['Nước ngọt', 15_000], ['Mua sắm online lúc buồn', 0]];

export function quitStats(id: string, habit: QuitHabit, logs: readonly { id: string; day: string | null; data: QuitLog }[], today: string) {
  const mine = logs.filter(l => l.data.quitId === id);
  const slips = new Set(mine.filter(l => l.data.kind === 'slip' && l.day! >= habit.startDate && l.day! <= today).map(l => l.day!));
  const start = habit.startDate <= today ? habit.startDate : today;
  const totalDays = habit.startDate > today ? 0 : daysBetween(start, today) + 1;
  let clean = 0, best = 0, run = 0;
  for (let i = 0; i < totalDays; i++) {
    if (slips.has(addDays(start, i))) { run = 0; continue; }
    clean++; run++; best = Math.max(best, run);
  }
  let current = 0;
  if (habit.startDate <= today && !slips.has(today)) for (let d = today; d >= start && !slips.has(d); d = addDays(d, -1)) current++;
  const sorted = [...slips].sort();
  return {
    started: habit.startDate <= today, currentStreak: current, bestStreak: best, cleanDays: clean, totalDays, moneySaved: clean * habit.dailyCost,
    cravings: mine.filter(l => l.data.kind === 'craving').length, cravingsToday: mine.filter(l => l.data.kind === 'craving' && l.day === today).length,
    slips: slips.size, slipDays: sorted, lastSlip: sorted.at(-1) ?? null, slippedToday: slips.has(today),
    recent: mine.filter(l => l.day).sort((a, b) => b.day!.localeCompare(a.day!)).slice(0, 8),
  };
}
export function quitViews(items: readonly LifeItem[], today: string) {
  const logs = of<QuitLog>(items, 'log');
  return of<QuitHabit>(items, 'quit').map(q => ({ id: q.id, habit: q.data, ...quitStats(q.id, q.data, logs, today) }))
    .sort((a, b) => Number(a.habit.archived) - Number(b.habit.archived) || a.habit.startDate.localeCompare(b.habit.startDate) || a.habit.name.localeCompare(b.habit.name, 'vi'));
}
export const quitChange = (id: string | null, habit: QuitHabit): LifeChange => ({ id: id ?? rid('q'), kind: 'quit', day: null, data: habit as unknown as Record<string, unknown> });
export const quitLogChange = (quitId: string, day: string, kind: QuitLog['kind'], note = ''): LifeChange => ({ id: rid('u'), kind: 'log', day, data: { quitId, kind, note } });
export const deleteQuit = (items: readonly LifeItem[], quitId: string): LifeChange[] => [{ id: quitId, deleted: true }, ...of<QuitLog>(items, 'log').filter(l => l.data.quitId === quitId).map(l => ({ id: l.id, deleted: true as const }))];

// Thời gian màn hình: số phút mỗi ngày người dùng tự ghi, so với giới hạn tự đặt (mặc định 5 tiếng).
export const SCREEN_DEFAULT_LIMIT = 300;
export const screenId = (day: string) => `sc-${compact(day)}`;
export const screenChange = (day: string, minutes: number | null): LifeChange => minutes === null ? { id: screenId(day), deleted: true } : { id: screenId(day), kind: 'screen', day, data: { minutes } };
export const limitChange = (minutes: number): LifeChange => ({ id: 'sc-limit', kind: 'limit', day: null, data: { minutes } });
export const screenLimit = (items: readonly LifeItem[]) => (items.find(i => i.id === 'sc-limit')?.data as unknown as ScreenLimit | undefined)?.minutes ?? SCREEN_DEFAULT_LIMIT;
export function screenWeek(items: readonly LifeItem[], today: string) {
  const byDay = new Map(of<ScreenLog>(items, 'screen').map(r => [r.day!, r.data.minutes]));
  const limit = screenLimit(items);
  const days = Array.from({ length: 14 }, (_, i) => { const day = addDays(today, i - 13); return { day, minutes: byDay.get(day) ?? null }; });
  const last7 = days.slice(-7).filter(d => d.minutes !== null), prev7 = days.slice(0, 7).filter(d => d.minutes !== null);
  const avg = (rows: typeof last7) => rows.length ? Math.round(rows.reduce((s, d) => s + d.minutes!, 0) / rows.length) : null;
  return { days, limit, today: byDay.get(today) ?? null, yesterday: byDay.get(addDays(today, -1)) ?? null, avg7: avg(last7), avgPrev7: avg(prev7), logged7: last7.length, over7: last7.filter(d => d.minutes! > limit).length };
}
export const hoursText = (minutes: number) => minutes < 60 ? `${minutes} phút` : `${Math.floor(minutes / 60)} giờ${minutes % 60 ? ` ${minutes % 60} phút` : ''}`;
// "2g30", "2:30", "150", "2.5h" → phút
export function parseMinutes(raw: string): number | null {
  const t = raw.trim().toLowerCase().replace(/\s+/g, '').replace(',', '.');
  if (!t) return null;
  let m = /^(\d{1,2})[:g h](\d{1,2})(p|phút)?$/.exec(t.replace('giờ', 'g'));
  if (m) return Number(m[1]) * 60 + Number(m[2]);
  m = /^(\d{1,2}(?:\.\d+)?)(g|h|giờ)$/.exec(t);
  if (m) return Math.round(Number(m[1]) * 60);
  m = /^(\d{1,4})(p|phút)?$/.exec(t);
  return m ? Number(m[1]) : null;
}
