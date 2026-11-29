// Viết buổi tối: four short ways to close the day, kept as one record per day.
import type { EveningEntry, LifeChange, LifeItem } from './life-spaces.ts';
export type { EveningEntry } from './life-spaces.ts';

export const EVENING_KINDS = [
  { id: 'oneLine', label: 'Một dòng', prompt: 'Một dòng cho hôm nay', placeholder: 'Hôm nay là ngày…' },
  { id: 'gratitude', label: 'Ba điều tốt', prompt: 'Ba điều tốt đã xảy ra hôm nay', placeholder: 'Một điều tốt…' },
  { id: 'learned', label: 'Học được', prompt: 'Hôm nay mình học được', placeholder: 'Điều mình rút ra…' },
  { id: 'note', label: 'Ghi lại', prompt: 'Điều muốn ghi lại hôm nay', placeholder: 'Viết thoải mái, chỉ bạn đọc…' },
] as const;
export type EveningKind = typeof EVENING_KINDS[number]['id'];

export const eveningId = (day: string) => `e${day}`;
export const emptyEvening = (): EveningEntry => ({ note: '', gratitude: [], oneLine: '', learned: '' });
export const eveningDone = (entry: EveningEntry | null, kind: EveningKind) => !!entry && (kind === 'gratitude' ? entry.gratitude.length > 0 : !!entry[kind]);

// The suggested part rotates one step per day, as in the package's evening card.
export function suggestedKind(day: string): EveningKind {
  const [y = 1970, m = 1, d = 1] = day.split('-').map(Number);
  const dayOfYear = Math.floor((Date.UTC(y, m - 1, d) - Date.UTC(y, 0, 1)) / 86400000);
  return EVENING_KINDS[dayOfYear % EVENING_KINDS.length].id;
}

export function eveningFor(items: readonly LifeItem[], day: string): EveningEntry | null {
  const found = items.find(item => item.id === eveningId(day));
  return found ? found.data as unknown as EveningEntry : null;
}
export const recentEvenings = (items: readonly LifeItem[], limit = 30) => items
  .filter(item => item.kind === 'entry' && item.day)
  .sort((a, b) => (b.day! < a.day! ? -1 : 1))
  .slice(0, limit)
  .map(item => ({ day: item.day!, entry: item.data as unknown as EveningEntry }));

// Saving an empty entry removes the day's record.
export function eveningChange(day: string, entry: EveningEntry): LifeChange {
  const clean = { note: entry.note.trim(), gratitude: entry.gratitude.map(line => line.trim()).filter(Boolean).slice(0, 3), oneLine: entry.oneLine.trim(), learned: entry.learned.trim() };
  return clean.note || clean.gratitude.length || clean.oneLine || clean.learned
    ? { id: eveningId(day), kind: 'entry', day, data: clean }
    : { id: eveningId(day), deleted: true };
}
