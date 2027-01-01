// Thói quen theo mẫu Bento Sống (ScreenBench · Color Bento & Soft Wallet, MIT © 2026 ScreenBench).
// Chỉ tổng hợp những ngày người dùng đã đánh dấu; không đoán thêm.
import { HABIT_SUGGESTIONS, shiftDay, type HabitView } from './habits.ts';
import { HABIT_TONES, type HabitTone } from './life-spaces.ts';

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

const WEEKDAYS = ['Chủ Nhật', 'Thứ Hai', 'Thứ Ba', 'Thứ Tư', 'Thứ Năm', 'Thứ Sáu', 'Thứ Bảy'] as const;
/** Ngày ngắn: 31/12. */
export const shortDay = (day: string) => `${Number(day.slice(8, 10))}/${Number(day.slice(5, 7))}`;
/** Ngày kèm thứ: Thứ Năm, 31/12. */
export const namedDay = (day: string) => `${WEEKDAYS[new Date(day + 'T12:00:00').getDay()]}, ${shortDay(day)}`;
/** Thứ trong tuần, thứ Hai là 0. */
export const weekdayIndex = (day: string) => (new Date(day + 'T12:00:00').getDay() + 6) % 7;

/** Tên đặt giữa câu thì hạ chữ đầu: “uống đủ nước”. Chữ viết tắt như IELTS giữ nguyên. */
export function inSentence(name: string) {
  const [first = '', second = ''] = [...name];
  const shouting = second !== second.toLocaleLowerCase('vi');
  return shouting ? name : first.toLocaleLowerCase('vi') + name.slice(first.length);
}

/** Giữ số và đơn vị trên cùng một dòng: “15 phút” không bị ngắt giữa chừng. */
export const joinUnits = (name: string) => name.replace(/(\d) (phút|giờ|tiếng|trang|ly|cốc|km|bước|lần|cái|từ)(?!\p{L})/gu, '$1\u00a0$2');

// Màu sẵn cho từng gợi ý, để danh sách gợi ý và thói quen vừa thêm có cùng màu.
const SUGGESTED: readonly HabitTone[] = ['yellow', 'blue', 'violet', 'coral', 'mint', 'blue', 'violet', 'yellow'];
export const suggestionTone = (name: string): HabitTone | null => SUGGESTED[HABIT_SUGGESTIONS.indexOf(name as typeof HABIT_SUGGESTIONS[number])] ?? null;
/** Màu chọn sẵn cho thói quen mới: màu đang ít dùng nhất, để các viên trên tờ lịch dễ phân biệt. */
export function freshTone(used: readonly HabitTone[]): HabitTone {
  const times = (tone: HabitTone) => used.filter(item => item === tone).length;
  return HABIT_TONES.reduce((best, tone) => times(tone) < times(best) ? tone : best);
}

export type QuitDay = { day: string; state: 'before' | 'clean' | 'slip'; today: boolean };
/** Dải ngày gần đây của một việc đang cai: trước ngày bắt đầu, không trượt, hoặc trượt. */
export function quitDays(startDate: string, slips: ReadonlySet<string>, today: string, days = 14): QuitDay[] {
  return Array.from({ length: days }, (_, i) => {
    const day = shiftDay(today, i - days + 1);
    return { day, state: day < startDate ? 'before' : slips.has(day) ? 'slip' : 'clean', today: day === today };
  });
}
