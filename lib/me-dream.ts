// Thời gian cho mình (ported from me_time_logs) và nhật ký giấc mơ (ported from dream_logs).
import type { Dream, LifeChange, LifeItem, MeTime } from './life-spaces.ts';
import { DREAM_TAGS } from './life-spaces.ts';
import { addDays } from './health-records.ts';
import { mondayOf } from './self-score.ts';

type Row<T> = { id: string; day: string; data: T };
const of = <T>(items: readonly LifeItem[], kind: string): Row<T>[] => items.filter(i => i.kind === kind && i.day).map(i => ({ id: i.id, day: i.day!, data: i.data as unknown as T }));
const rid = (prefix: string) => prefix + Array.from(crypto.getRandomValues(new Uint8Array(12)), b => (b % 36).toString(36)).join('');

export const ME_TIME_SUGGESTIONS = ['Đọc sách', 'Nghe nhạc', 'Đi dạo', 'Thiền', 'Nghe podcast', 'Vẽ vời', 'Tắm thư giãn', 'Gọi cho bạn'] as const;
export const ME_TIME_MINUTES = [10, 15, 20, 30, 45, 60] as const;
export const meTimeChange = (id: string | null, day: string, m: MeTime): LifeChange => ({ id: id ?? rid('mt'), kind: 'metime', day, data: m as unknown as Record<string, unknown> });
export const meTimeRows = (items: readonly LifeItem[]) => of<MeTime>(items, 'metime').sort((a, b) => b.day.localeCompare(a.day) || b.id.localeCompare(a.id));
// This week (thứ Hai → Chủ nhật): minutes per day, plus what filled the last 30 days most.
export function meTimeWeek(items: readonly LifeItem[], today: string) {
  const rows = meTimeRows(items), monday = mondayOf(today);
  const week = Array.from({ length: 7 }, (_, i) => { const day = addDays(monday, i); return { day, minutes: rows.filter(r => r.day === day).reduce((s, r) => s + r.data.minutes, 0), future: day > today }; });
  const since = addDays(today, -29), byActivity = new Map<string, number>();
  for (const r of rows) if (r.day >= since && r.day <= today) byActivity.set(r.data.activity, (byActivity.get(r.data.activity) ?? 0) + r.data.minutes);
  const total = week.reduce((s, d) => s + d.minutes, 0);
  return { week, total, daysWith: week.filter(d => d.minutes > 0).length, top: [...byActivity].sort((a, b) => b[1] - a[1]).slice(0, 3).map(([activity, minutes]) => ({ activity, minutes })), recent: rows.slice(0, 12) };
}
// Words for the week's total, kept gentle: no target, nothing to fail.
export function meTimeNote(total: number, daysWith: number) {
  if (!total) return 'Tuần này chưa ghi khoảng nào cho mình. 10 phút không làm gì cho ai cũng tính.';
  if (daysWith >= 4) return `Bạn đã dành thời gian cho mình ${daysWith} ngày trong tuần. Nhịp nghỉ đang đều.`;
  return 'Mỗi ngày một khoảng nhỏ là đủ. Thêm một khoảng vào ngày bận nhất có thể giúp tuần dễ thở hơn.';
}

export const dreamChange = (id: string | null, day: string, d: Dream): LifeChange => ({ id: id ?? rid('dr'), kind: 'dream', day, data: d as unknown as Record<string, unknown> });
export function dreamRows(items: readonly LifeItem[], filter: { tag?: string | null; query?: string } = {}) {
  const q = (filter.query ?? '').trim().toLowerCase();
  return of<Dream>(items, 'dream').filter(r => (!filter.tag || (r.data.tags as string[]).includes(filter.tag)) && (!q || r.data.text.toLowerCase().includes(q)))
    .sort((a, b) => b.day.localeCompare(a.day) || b.id.localeCompare(a.id));
}
export function dreamTagStats(items: readonly LifeItem[]) {
  const counts = new Map<string, number>();
  for (const r of of<Dream>(items, 'dream')) for (const t of r.data.tags) counts.set(t, (counts.get(t) ?? 0) + 1);
  return DREAM_TAGS.map(tag => ({ tag, count: counts.get(tag) ?? 0 })).filter(t => t.count).sort((a, b) => b.count - a.count);
}
