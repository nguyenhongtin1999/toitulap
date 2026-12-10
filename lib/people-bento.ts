// Giữ liên lạc theo mẫu Bento Sống (ScreenBench · Color Bento & Soft Wallet, MIT © 2026 ScreenBench).
// Chỉ tổng hợp người, lần liên lạc và ngày quan trọng người dùng đã ghi; không đoán thêm.
import type { DateView, PersonView } from './people.ts';

const WEEKDAYS = ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'];
const shift = (day: string, n: number) => { const d = new Date(day + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };

/** 7 ngày tới, tính cả hôm nay; mỗi ngày kèm tên các dịp đã ghi rơi vào ngày đó (âm lịch đã đổi ra dương lịch). */
export function weekAhead(dates: readonly DateView[], today: string) {
  return Array.from({ length: 7 }, (_, i) => {
    const day = shift(today, i);
    return { day, label: WEEKDAYS[new Date(day + 'T12:00:00Z').getUTCDay()]!, number: Number(day.slice(8, 10)), today: i === 0, marks: dates.filter(d => d.next === day).map(d => d.date.title) };
  });
}

/** Chu kỳ hỏi thăm: đã qua bao nhiêu ngày so với chu kỳ đã chọn. Không đặt chu kỳ hoặc chưa ghi lần nào thì không có tỉ lệ. */
export function cycleProgress(view: Pick<PersonView, 'person' | 'daysSince' | 'due'>) {
  const cycle = view.person.cycleDays;
  if (!cycle) return { ratio: null, text: 'Không đặt chu kỳ' };
  if (view.daysSince === null) return { ratio: 1, text: 'Chưa hỏi thăm lần nào' };
  return { ratio: Math.min(1, view.daysSince / cycle), text: `${view.daysSince}/${cycle} ngày` };
}

/** Người nên hỏi thăm trước: người quá chu kỳ lâu nhất; nếu ai cũng đúng nhịp thì người sắp tới hạn nhất. */
export function nextCheckIn(people: readonly PersonView[]) {
  const due = people.filter(p => p.due);
  if (due.length) return { view: due[0]!, due: true, others: due.length - 1, daysLeft: 0 };
  const upcoming = people.filter(p => p.person.cycleDays > 0 && p.daysSince !== null)
    .map(p => ({ view: p, daysLeft: p.person.cycleDays - p.daysSince! }))
    .sort((a, b) => a.daysLeft - b.daysLeft || a.view.person.name.localeCompare(b.view.person.name, 'vi'))[0];
  return upcoming ? { view: upcoming.view, due: false, others: 0, daysLeft: upcoming.daysLeft } : null;
}

/** Chữ cái đầu để làm ảnh đại diện: hai chữ cuối của tên, viết hoa. */
export const initialsOf = (name: string) => name.trim().split(/\s+/).filter(Boolean).slice(-2).map(word => word[0]).join('').toLocaleUpperCase('vi-VN') || '?';
