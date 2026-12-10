// Học & mục tiêu theo màn Kế hoạch của Color Bento (ScreenBench, MIT © 2026 ScreenBench).
// Chỉ chọn và tổng hợp những gì người dùng đã ghi: sách, lần đọc, khoá học, thẻ ghi nhớ, mục tiêu.
import type { bookViews, courseViews, deckViews, goalViews } from './growth.ts';

type Books = ReturnType<typeof bookViews>;
type Courses = ReturnType<typeof courseViews>;
type Decks = ReturnType<typeof deckViews>;
type Goals = ReturnType<typeof goalViews>;
const WEEKDAYS = ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'];

/** Việc học nên làm trước: thẻ đến hạn, rồi cuốn đang đọc, rồi khoá đang học. Không có gì thì trả về null. */
export function learnFocus(books: Books, courses: Courses, decks: Decks) {
  const due = decks.reduce((n, d) => n + d.due, 0);
  if (due > 0) return { kind: 'cards' as const, due, decks: decks.filter(d => d.due > 0).map(d => d.deck.name) };
  const book = books.find(b => b.book.status === 'reading');
  if (book) return { kind: 'book' as const, book };
  const course = courses.find(c => c.course.status === 'active');
  if (course) return { kind: 'course' as const, course };
  return null;
}

/** Cuốn đang đọc cho khối vàng: cuốn đang đọc gần nhất, nếu không thì cuốn tạm dừng hoặc muốn đọc đầu tiên. */
export const featuredBook = (books: Books) => books.find(b => b.book.status === 'reading') ?? books.find(b => b.book.status === 'paused' || b.book.status === 'want') ?? null;

/** Mục tiêu nên nhìn trước: chưa đạt, có hạn gần nhất (kể cả đã quá hạn), rồi mục tiêu chưa đạt đầu tiên. */
export function goalFocus(goals: Goals) {
  const open = goals.filter(g => !g.goal.done && !g.goal.archived);
  return open.filter(g => g.daysLeft !== null).sort((a, b) => a.daysLeft! - b.daysLeft!)[0] ?? open[0] ?? null;
}

/** 7 ngày qua, cũ trước: thứ, ngày, số phút đọc. */
export function readingStrip(days: readonly { day: string; minutes: number }[], today: string) {
  return days.map(d => ({ ...d, label: WEEKDAYS[new Date(d.day + 'T12:00:00Z').getUTCDay()]!, number: Number(d.day.slice(8, 10)), today: d.day === today }));
}
