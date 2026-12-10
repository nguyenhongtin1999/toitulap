// Thói quen theo mẫu Bento Sống (ScreenBench · Color Bento & Soft Wallet, MIT © 2026 ScreenBench).
// Chỉ tổng hợp những ngày người dùng đã đánh dấu; không đoán thêm.
import { shiftDay, type HabitView } from './habits.ts';

type Views = readonly Pick<HabitView, 'doneToday' | 'weekDone' | 'dates' | 'habit'>[];

/** Dòng phụ ở đầu trang: số thói quen và số lần trong tuần so với mục tiêu tuần (không đặt thì tính mỗi ngày). */
export function habitWeek(views: Views) {
  const done = views.reduce((n, v) => n + v.weekDone, 0), target = views.reduce((n, v) => n + (v.habit.weeklyTarget ?? 7), 0);
  return { count: views.length, done, target, today: views.filter(v => v.doneToday).length };
}

/** 30 ngày gần đây, cũ trước: số thói quen đã làm mỗi ngày; "all" khi đủ mọi thói quen đang có. */
export function recentDays(views: Views, today: string, days = 30) {
  return Array.from({ length: days }, (_, i) => {
    const day = shiftDay(today, i - days + 1), count = views.filter(v => v.dates.has(day)).length;
    return { day, count, level: count === 0 ? 'none' : views.length > 0 && count >= views.length ? 'all' : 'some', today: day === today } as const;
  });
}
