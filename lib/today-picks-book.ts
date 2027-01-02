// Sổ nhớ nhỏ của trang Hôm nay, chỉ nằm trên máy này: đã chọn gì theo từng ngày và khung giờ, và những gợi ý người dùng bảo đừng nhắc nữa.
// Nhớ để hôm sau không mời lại đúng món vừa ăn, và để đổi khung rồi quay lại vẫn thấy thứ đã chọn. Không phải điểm danh, không gửi đi đâu.
import { daysBetween, isPickSlot, shiftDay } from './today-picks.ts';
import type { PickSlot, QuestionId } from './today-picks.ts';

export type PicksBook = { v: 1; /** ngày → khung giờ → câu → mã gợi ý, câu chọn sau cùng đứng cuối. */ days: Record<string, Partial<Record<PickSlot, Record<string, string>>>>; hidden: string[] };
export const PICKS_KEEP_DAYS = 10, PICKS_MAX_HIDDEN = 400;
export const picksBookKey = (owner: string) => `ttl-today-picks-v1:${owner}`;
export const emptyPicksBook = (): PicksBook => ({ v: 1, days: {}, hidden: [] });
const isDay = (value: string) => /^\d{4}-\d{2}-\d{2}$/.test(value), isId = (value: unknown): value is string => typeof value === 'string' && /^[a-z0-9_-]{1,40}$/i.test(value);

/** Đọc lại sổ; bản hỏng hay lạ thì bỏ phần lạ, không làm trang đứng. */
export function readPicksBook(text: string | null): PicksBook {
  let raw: unknown; try { raw = JSON.parse(text || 'null'); } catch { return emptyPicksBook(); }
  if (!raw || typeof raw !== 'object' || (raw as PicksBook).v !== 1) return emptyPicksBook();
  const { days, hidden } = raw as { days?: unknown; hidden?: unknown }, book = emptyPicksBook();
  if (days && typeof days === 'object') for (const [day, slots] of Object.entries(days).filter(([day]) => isDay(day)).sort((a, b) => b[0].localeCompare(a[0])).slice(0, PICKS_KEEP_DAYS)) {
    if (!slots || typeof slots !== 'object') continue;
    const kept = Object.entries(slots as Record<string, unknown>).flatMap(([slot, rows]) => isPickSlot(slot) && rows && typeof rows === 'object' ? [[slot, Object.fromEntries(Object.entries(rows as Record<string, unknown>).filter(([question, pick]) => isId(question) && isId(pick)).slice(0, 24))] as const] : []).filter(([, rows]) => Object.keys(rows).length > 0);
    if (kept.length) book.days[day] = Object.fromEntries(kept);
  }
  if (Array.isArray(hidden)) book.hidden = [...new Set(hidden.filter(isId))].slice(-PICKS_MAX_HIDDEN);
  return book;
}
const tidy = (book: PicksBook, today: string): PicksBook => ({ ...book, days: Object.fromEntries(Object.entries(book.days).filter(([day]) => daysBetween(day, today) < PICKS_KEEP_DAYS)) });
const without = <T extends object>(row: T, key: string): T => Object.fromEntries(Object.entries(row).filter(([name]) => name !== key)) as T;
export const chosenIn = (book: PicksBook, day: string, slot: PickSlot): Record<string, string> => book.days[day]?.[slot] ?? {};
/** Chọn, đổi hoặc bỏ chọn (pick là null) một câu. Câu vừa chọn đứng cuối. */
export function setChosen(book: PicksBook, day: string, slot: PickSlot, question: QuestionId, pick: string | null): PicksBook {
  const rows = without(chosenIn(book, day, slot), question), slots = without(book.days[day] ?? {}, slot), days = without(book.days, day);
  if (pick) rows[question] = pick;
  if (Object.keys(rows).length) slots[slot] = rows;
  if (Object.keys(slots).length) days[day] = slots;
  return tidy({ ...book, days }, day);
}
export const setHidden = (book: PicksBook, pick: string, off: boolean): PicksBook => ({ ...book, hidden: off ? [...book.hidden.filter(id => id !== pick), pick].slice(-PICKS_MAX_HIDDEN) : book.hidden.filter(id => id !== pick) });
/** Đã chọn cách đây mấy ngày, tính từ hôm qua trở về trước. */
export function recentPicks(book: PicksBook, today: string): Map<string, number> {
  const out = new Map<string, number>();
  for (let ago = PICKS_KEEP_DAYS - 1; ago >= 1; ago--) for (const rows of Object.values(book.days[shiftDay(today, -ago)] ?? {})) for (const pick of Object.values(rows ?? {})) out.set(pick, ago);
  return out;
}
