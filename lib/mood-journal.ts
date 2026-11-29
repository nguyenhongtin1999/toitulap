// Nhật ký cảm xúc: one saved check-in a day, shown back as a simple month strip and counts.
import type { LifeChange, LifeItem, MoodEntry } from './life-spaces.ts';
import { MOOD_FEELINGS } from './life-spaces.ts';
import { addDays } from './health-records.ts';

export type { MoodEntry } from './life-spaces.ts';
export const moodEntryId = (day: string) => `md-${day.replace(/-/g, '')}`;
export const moodEntryChange = (day: string, entry: MoodEntry): LifeChange => ({ id: moodEntryId(day), kind: 'entry', day, data: entry as unknown as Record<string, unknown> });
export function moodDays(items: readonly LifeItem[], today: string, days = 28) {
  const byDay = new Map(items.filter(item => item.kind === 'entry').map(item => [item.day!, item.data as unknown as MoodEntry]));
  const rows = Array.from({ length: days }, (_, i) => { const day = addDays(today, -(days - 1 - i)); return { day, entry: byDay.get(day) ?? null }; });
  const logged = rows.filter(row => row.entry);
  const counts = MOOD_FEELINGS.map(feeling => ({ feeling, count: logged.filter(row => row.entry!.feeling === feeling).length })).filter(row => row.count).sort((a, b) => b.count - a.count);
  const energies = logged.map(row => row.entry!.energy).filter((n): n is number => n !== null);
  return { rows, logged: logged.length, counts, energy: energies.length ? Math.round(energies.reduce((s, n) => s + n, 0) / energies.length * 10) / 10 : null, today: byDay.get(today) ?? null };
}
