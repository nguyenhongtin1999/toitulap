// Màu và câu chữ ngắn dùng chung cho các trang kiểu Bento (Ký ức, Liên lạc). Màu nền của từng tông nằm ở app/habit-bento.css và
// app/reflect-bento.css, giao diện sáng và tối mỗi nơi một sắc.
export type BentoTone = 'violet' | 'yellow' | 'blue' | 'coral' | 'mint' | 'pink' | 'sun' | 'green' | 'lilac';

const UNITS = /(\d[\d.,]*) (ngày|phút|giờ|lần|ký ức|việc|người|món|dịp|tuần|tháng|năm|tuổi|bước|thư|triệu|trang|buổi|cuốn|quyết định)(?!\p{L})/gu;
/** Số và đơn vị đứng liền nhau, không tách thành hai dòng. */
export const units = (text: string) => text.replace(UNITS, '$1\u00a0$2').replace(/(^|[^\p{L}])(tháng|năm|tuần|ngày) (\d)/giu, '$1$2\u00a0$3');
export const lower = (text: string) => /^\p{Lu}{2}/u.test(text) ? text : text.charAt(0).toLocaleLowerCase('vi') + text.slice(1);
export const dayMonth = (day: string) => `${Number(day.slice(8, 10))}/${Number(day.slice(5, 7))}`;
export const fullDay = (day: string) => `${dayMonth(day)}/${day.slice(0, 4)}`;
/** Ô chỉ nhận chữ số: bỏ ký tự khác, cắt đúng số chữ số. */
export const onlyDigits = (text: string, length: number) => text.replace(/\D/g, '').slice(0, length);
