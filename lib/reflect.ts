// Ký ức & bài học: memories, letters to the future, decision journal and weekly reviews.
import type { Decision, FutureLetter, LifeChange, LifeItem, Memory, WeekReview } from './life-spaces.ts';
import { daysBetween } from './commitments.ts';
import { addDays } from './health-records.ts';

export type { Decision, FutureLetter, Memory, WeekReview } from './life-spaces.ts';
const rid = (prefix: string) => prefix + Array.from(crypto.getRandomValues(new Uint8Array(12)), b => (b % 36).toString(36)).join('');
const of = <T>(items: readonly LifeItem[], kind: string) => items.filter(i => i.kind === kind).map(i => ({ id: i.id, day: i.day, data: i.data as unknown as T }));
export const photoUrl = (id: string) => `/api/account/memory-photo?id=${id}`;
export const DECISION_TOPICS: [string, string][] = [['money', 'Tiền'], ['work', 'Công việc'], ['study', 'Học tập'], ['home', 'Nhà ở'], ['health', 'Sức khoẻ'], ['relationship', 'Các mối quan hệ'], ['other', 'Khác']];
export const topicLabel = (id: string) => DECISION_TOPICS.find(([k]) => k === id)?.[1] ?? id;

export const memoryChange = (id: string | null, memory: Memory): LifeChange => ({ id: id ?? rid('m'), kind: 'memory', day: null, data: memory as unknown as Record<string, unknown> });
export const memoryWhen = (m: Pick<Memory, 'year' | 'month' | 'dayOfMonth' | 'approx'>) => m.year === null ? 'Chưa rõ thời gian' : m.approx ? `Khoảng năm ${m.year}` : m.month === null ? `Năm ${m.year}` : m.dayOfMonth === null ? `Tháng ${m.month}/${m.year}` : `${m.dayOfMonth}/${m.month}/${m.year}`;
const sortKey = (m: Memory) => m.year === null ? '' : `${m.year}-${String(m.month ?? 0).padStart(2, '0')}-${String(m.dayOfMonth ?? 0).padStart(2, '0')}`;
// Newest first, grouped by year; undated memories at the end.
export function memoryYears(items: readonly LifeItem[], query = '') {
  const q = query.trim().toLocaleLowerCase('vi');
  const rows = of<Memory>(items, 'memory').filter(r => !q || [r.data.title, r.data.story, r.data.people, r.data.place].join(' ').toLocaleLowerCase('vi').includes(q)).sort((a, b) => sortKey(b.data).localeCompare(sortKey(a.data)) || a.data.title.localeCompare(b.data.title, 'vi'));
  const groups = new Map<string, typeof rows>();
  for (const r of rows) { const key = r.data.year === null ? 'Chưa rõ năm' : String(r.data.year); groups.set(key, [...(groups.get(key) ?? []), r]); }
  return [...groups.entries()].map(([year, list]) => ({ year, list }));
}
// "Ngày này năm xưa": exact day and month in an earlier year.
export const onThisDay = (items: readonly LifeItem[], today: string) => of<Memory>(items, 'memory').filter(r => !r.data.approx && r.data.month === Number(today.slice(5, 7)) && r.data.dayOfMonth === Number(today.slice(8, 10)) && r.data.year !== null && r.data.year < Number(today.slice(0, 4)));
export const allPhotoIds = (items: readonly LifeItem[]) => of<Memory>(items, 'memory').flatMap(r => r.data.photos);
// Before saving to the account is turned off, photos (which only live in the account) are removed from the memories.
export const withoutPhotos = (items: readonly LifeItem[]): LifeChange[] => of<Memory>(items, 'memory').filter(r => r.data.photos.length).map(r => memoryChange(r.id, { ...r.data, photos: [] }));

export const letterChange = (id: string | null, writtenOn: string, letter: FutureLetter): LifeChange => ({ id: id ?? rid('l'), kind: 'letter', day: writtenOn, data: letter as unknown as Record<string, unknown> });
export function letters(items: readonly LifeItem[], today: string) {
  const rows = of<FutureLetter>(items, 'letter').map(r => ({ id: r.id, writtenOn: r.day!, letter: r.data, ready: r.data.openOn <= today, daysLeft: daysBetween(today, r.data.openOn) }));
  return { sealed: rows.filter(r => !r.ready).sort((a, b) => a.letter.openOn.localeCompare(b.letter.openOn)), ready: rows.filter(r => r.ready && !r.letter.opened), opened: rows.filter(r => r.ready && r.letter.opened).sort((a, b) => b.letter.openOn.localeCompare(a.letter.openOn)) };
}

export const decisionChange = (id: string | null, decidedOn: string, d: Decision): LifeChange => ({ id: id ?? rid('d'), kind: 'decision', day: decidedOn, data: d as unknown as Record<string, unknown> });
export function decisions(items: readonly LifeItem[], today: string) {
  const rows = of<Decision>(items, 'decision').map(r => ({ id: r.id, decidedOn: r.day!, d: r.data, due: !r.data.reviewedOn && !!r.data.reviewOn && r.data.reviewOn <= today })).sort((a, b) => Number(b.due) - Number(a.due) || b.decidedOn.localeCompare(a.decidedOn));
  const rated = rows.filter(r => r.d.rating !== null);
  return { rows, due: rows.filter(r => r.due), average: rated.length ? Math.round(rated.reduce((s, r) => s + r.d.rating!, 0) / rated.length * 10) / 10 : null };
}

export const mondayOf = (day: string) => { const dow = new Date(day + 'T00:00:00Z').getUTCDay(); return addDays(day, dow === 0 ? -6 : 1 - dow); };
export const weekId = (monday: string) => `w-${monday.replace(/-/g, '')}`;
export const weekChange = (monday: string, review: WeekReview): LifeChange => ({ id: weekId(monday), kind: 'week', day: monday, data: review as unknown as Record<string, unknown> });
export const weeks = (items: readonly LifeItem[]) => of<WeekReview>(items, 'week').map(r => ({ id: r.id, monday: r.day!, review: r.data })).sort((a, b) => b.monday.localeCompare(a.monday));
// The week to review: on Saturday and Sunday, this week; early in the week, last week if it was not written.
export function weekToReview(items: readonly LifeItem[], today: string) {
  const dow = new Date(today + 'T00:00:00Z').getUTCDay(), thisMonday = mondayOf(today), lastMonday = addDays(thisMonday, -7);
  const done = new Set(weeks(items).map(w => w.monday));
  if ((dow === 0 || dow === 6) && !done.has(thisMonday)) return thisMonday;
  if (dow >= 1 && dow <= 2 && !done.has(lastMonday)) return lastMonday;
  return null;
}

export function reflectToday(items: readonly LifeItem[], today: string) {
  return { memories: onThisDay(items, today), letters: letters(items, today).ready, decisions: decisions(items, today).due, week: weekToReview(items, today) };
}
