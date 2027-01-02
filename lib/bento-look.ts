// Màu và câu chữ ngắn dùng chung cho các trang kiểu Bento (Ký ức, Liên lạc, Ở ghép). Màu nền của từng tông nằm ở app/habit-bento.css và
// app/reflect-bento.css, giao diện sáng và tối mỗi nơi một sắc.
import { dayDiff, shiftDay } from './habits.ts';

export type BentoTone = 'violet' | 'yellow' | 'blue' | 'coral' | 'mint' | 'pink' | 'sun' | 'green' | 'lilac';

const UNITS = /(\d[\d.,]*) (ngày|phút|giờ|lần|ký ức|việc|người|món|dịp|tuần|tháng|năm|tuổi|bước|thư|triệu|trang|buổi|cuốn|quyết định|đêm|điều|khoản|lượt|chuyện)(?!\p{L})/gu;
/** Số và đơn vị đứng liền nhau, không tách thành hai dòng. */
export const units = (text: string) => text.replace(UNITS, '$1\u00a0$2').replace(/(^|[^\p{L}])(tháng|năm|tuần|ngày) (\d)/giu, '$1$2\u00a0$3');
export const upper = (text: string) => text.charAt(0).toLocaleUpperCase('vi') + text.slice(1);
export const lower = (text: string) => /^\p{Lu}{2}/u.test(text) ? text : text.charAt(0).toLocaleLowerCase('vi') + text.slice(1);
export const dayMonth = (day: string) => `${Number(day.slice(8, 10))}/${Number(day.slice(5, 7))}`;
export const fullDay = (day: string) => `${dayMonth(day)}/${day.slice(0, 4)}`;
/** Ô chỉ nhận chữ số: bỏ ký tự khác, cắt đúng số chữ số. */
export const onlyDigits = (text: string, length: number) => text.replace(/\D/g, '').slice(0, length);
const WEEKDAYS = ['Chủ nhật', 'Thứ Hai', 'Thứ Ba', 'Thứ Tư', 'Thứ Năm', 'Thứ Sáu', 'Thứ Bảy'];
export const weekdayOf = (day: string) => WEEKDAYS[new Date(`${day}T12:00:00Z`).getUTCDay()]!;
/** Ngày viết cho người đọc: gần thì gọi tên, xa quá nửa năm thì ghi đủ ngày tháng năm. */
export function dayWords(day: string, today: string) {
  const away = dayDiff(today, day);
  return away === 0 ? 'Hôm nay' : away === 1 ? 'Ngày mai' : away === -1 ? 'Hôm qua' : Math.abs(away) > 180 ? fullDay(day) : `${weekdayOf(day)} ${dayMonth(day)}`;
}
/** Ba ngày gần nhất để chọn nhanh: hôm nay, hôm qua, hôm kia gọi theo thứ. */
export const recentDays = (today: string): [string, string][] => [[today, 'Hôm nay'], [shiftDay(today, -1), 'Hôm qua'], [shiftDay(today, -2), weekdayOf(shiftDay(today, -2))]];
/** Chữ cái đại diện của một người: chữ đầu của tên gọi. */
export const letterOf = (name: string) => (name.trim().split(/\s+/).at(-1) || '?').charAt(0).toLocaleUpperCase('vi');
/** Cách viết tên giữa câu: “quà cho mẹ”, “quà cho Hân”. */
export const callName = (name: string) => /^(Mẹ|Má|Ba|Bố|Cha|Bà|Ông|Anh|Chị|Cậu|Dì|Cô|Chú|Bác|Thím|Mợ|Dượng)(\s|$)/.test(name) ? lower(name) : name;
