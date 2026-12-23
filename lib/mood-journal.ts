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

/** Điều người dùng đang chọn trong Tâm trạng: cảm xúc theo thứ tự chạm, mức sức và một dòng ghi. */
export type MoodDraft = { moods: readonly string[]; labels: Record<string, string>; energy: string; note: string };
const ENERGY_LEVEL: Record<string, number> = { 'Ít sức': 2, 'Vừa sức': 3, 'Còn dư sức': 5 };
/**
 * Lựa chọn trong Tâm trạng → dòng Nhật ký cảm xúc của hôm nay. Mỗi ngày một dòng nên cảm xúc chạm đầu tiên là cảm xúc chính,
 * các cảm xúc khác nằm trong ghi chú; ghi chú đã lưu trước đó trong ngày được giữ lại. null: chưa chọn cảm xúc nào để lưu.
 */
export function checkinEntry(draft: MoodDraft, saved: MoodEntry | null): MoodEntry | null {
  const picked = draft.moods.filter((id): id is MoodEntry['feeling'] => (MOOD_FEELINGS as readonly string[]).includes(id)), feeling = picked[0] ?? saved?.feeling;
  if (!feeling) return null;
  const others = picked.slice(1).map(id => draft.labels[id]).filter(Boolean), before = saved?.note ?? '';
  const lines = [before, others.length ? `Cũng thấy: ${others.join(', ').toLocaleLowerCase('vi-VN')}` : '', draft.note.trim()].filter((line, i) => line && (i === 0 || !before.includes(line)));
  return { feeling, energy: ENERGY_LEVEL[draft.energy] ?? saved?.energy ?? null, note: lines.join('\n').slice(0, 600) };
}
/** Dòng vừa lưu đã chứa đủ điều đang chọn, nên rời trang không cần hỏi lại. */
export const coversDraft = (entry: MoodEntry, draft: MoodDraft) => (!draft.moods.length || draft.moods.includes(entry.feeling)) && (!draft.energy || entry.energy !== null) && entry.note.includes(draft.note.trim().slice(0, 500));
