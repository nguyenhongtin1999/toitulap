// Ví · Phần tính cho các bảng tấm vé (components/wallet-ticket.tsx, wallet-ticket-form.tsx): số tiền tự chấm hàng nghìn khi gõ,
// dải bảy ngày để chọn nhanh, và những khoản hay ghi. Chỉ tính và đọc, không lưu gì.
import type { Expense, ExpenseTemplate, LifeItem } from './life-spaces.ts';
import { amountOf, shiftMonth, stripVi } from './ledger.ts';
import { dueInMonth, monthOfDay } from './commitments.ts';
import { addDay, dayMonth, daysUntil, weekdayName, weekdayShort } from './wallet-widget.ts';

/** Viết hoa chữ đầu cho ghi chú người dùng gõ thường, để danh sách đọc đều nhau. */
export const upperFirst = (text: string) => text.charAt(0).toLocaleUpperCase('vi-VN') + text.slice(1);

/** Chấm hàng nghìn cho một chuỗi toàn chữ số: “12500000” thành “12.500.000”. */
export const groupDigits = (digits: string) => digits.replace(/\B(?=(\d{3})+(?!\d))/g, '.');

/** Nội dung ô tiền sau mỗi lần gõ. Chỉ có số (kể cả dấu chấm, chữ đ dán kèm) thì trả về chữ số; có chữ hoặc dấu phẩy thập phân
    (“35k”, “1tr2”, “1,5tr”) thì giữ nguyên để người dùng gõ nốt, đọc thành số khi rời ô. */
export function typedAmount(raw: string, digits = 10): string {
  const bare = raw.replace(/[\s.₫đĐ]/g, '');
  return /^\d*$/.test(bare) ? bare.replace(/^0+(?=\d)/, '').slice(0, digits) : raw.slice(0, 16);
}

/** Có đúng một ký tự vừa thêm hoặc vừa xoá so với số đang hiện: người dùng đang gõ, không phải dán cả đoạn. */
function oneKey(shown: string, raw: string): boolean {
  const [long, short] = raw.length > shown.length ? [raw, shown] : [shown, raw];
  if (long.length - short.length !== 1) return false;
  let at = 0; while (at < short.length && long[at] === short[at]) at++;
  return long.slice(at + 1) === short.slice(at);
}
/** Sửa giữa số đang có dấu chấm: trả về chữ số mới và số chữ số đứng sau con trỏ, để đặt lại con trỏ đúng chỗ sau khi chấm lại.
    Xoá trúng dấu chấm thì xoá luôn chữ số đứng trước nó, nếu không người dùng bấm xoá mà không thấy gì đổi.
    Dán cả đoạn (“Số dư: 1,250,000.00 VND”, “1250000.00”) thì đọc ngay thành số, phần xu bỏ đi, không để thành số lớn gấp trăm lần. */
export function editAmount(before: string, raw: string, caret: number, digits = 10): { value: string; after: number } {
  const after = raw.slice(caret).replace(/\D/g, '').length, shown = /^\d*$/.test(before) ? groupDigits(before) : before;
  if (raw.trim().length > 1 && !oneKey(shown, raw) && !/^[\s\d]*(?:\.\d{3})*[\s₫đĐ]*$/.test(raw)) { const sum = amountOf(raw); if (sum !== null && (sum >= 1000 || /\p{L}/u.test(raw))) return { value: String(sum).slice(0, Math.max(digits, 12)), after: 0 }; }
  let value = typedAmount(raw, digits);
  // Chỉ mất đúng một dấu chấm và còn chữ số sau con trỏ mới là xoá trúng dấu chấm; dán lại cùng số ấy không có dấu chấm thì giữ nguyên.
  if (/^\d+$/.test(before) && value === before && after > 0 && raw.length === groupDigits(before).length - 1) {
    const at = value.length - after;
    if (at > 0) value = value.slice(0, at - 1) + value.slice(at);
  }
  return { value, after: Math.min(after, value.length) };
}

/** Đổi chữ đang gõ dở (“35k”) thành chữ số lúc lưu; không đọc được thì trả về chuỗi trống. Cần vì bấm Lưu trên iPhone không làm ô nhập mất con trỏ,
    nên phần đổi số khi rời ô chưa kịp chạy. */
export const settleAmount = (value: string) => /^\d*$/.test(value) ? value : String(amountOf(value) ?? '');

/** Cộng nhanh vào số đang có; không vượt giới hạn của ô. */
export const addAmount = (value: string, step: number, max = 2_000_000_000) => String(Math.min(max, (amountOf(value) ?? 0) + step));
/** Ngày cuối tháng của `day`, hoặc của tháng sau đó `step` tháng. */
export const monthEnd = (day: string, step = 0) => new Date(Date.UTC(Number(day.slice(0, 4)), Number(day.slice(5, 7)) + step, 0)).toISOString().slice(0, 10);
/** Chủ nhật tới; hôm nay là Chủ nhật thì lấy Chủ nhật tuần sau, để “Hết tuần” luôn còn ngày. */
export const weekEnd = (day: string) => addDay(day, 7 - new Date(day + 'T00:00:00Z').getUTCDay());

/** Ngày đến hạn gần nhất của một khoản trả vào ngày cố định mỗi tháng; đã qua thì sang tháng sau. */
export const nextDueDay = (dueDay: number, today: string) => { const now = dueInMonth(dueDay, monthOfDay(today)); return now >= today ? now : dueInMonth(dueDay, shiftMonth(monthOfDay(today), 1)); };

/** Các bậc để dành (mẫu 271): bậc đầu là số đang có, bậc cuối là mục tiêu, mỗi bậc giữa là số cần có cuối tháng ấy. `months` là số tháng còn lại, `last` là tháng cuối;
    nhiều hơn bốn tháng thì lấy bốn mốc cách đều. Chưa biết bao lâu (`months` null) thì chia thành bốn mốc bằng nhau. */
export type SavingStep = { top: string; sum: number };
export function savingSteps(saved: number, target: number, months: number | null, last = ''): SavingStep[] {
  const have = Math.max(0, Math.min(saved, target)), n = months === null ? 4 : Math.max(1, months), at = n <= 4 ? Array.from({ length: n }, (_, i) => i + 1) : [1, 2, 3, 4].map(q => Math.round(n * q / 4)), each = (target - have) / n;
  const name = (i: number) => { if (months === null) return i === n ? 'Đủ' : `Mốc ${i}`; const month = shiftMonth(last, i - n); return `Tháng ${Number(month.slice(5))}${n > 12 ? `/${month.slice(2, 4)}` : ''}`; };
  return [{ top: 'Đang có', sum: have }, ...at.map(i => ({ top: name(i), sum: i === n ? target : have + each * i }))];
}

/** Gõ gọn vài chữ số (35) thì mời luôn các số tròn hay gặp (35 nghìn, 350 nghìn, 3,5 triệu, 35 triệu) thay cho hàng cộng nhanh. */
export function roundIdeas(value: string, max = 2_000_000_000): number[] {
  const now = /^\d+$/.test(value) ? Number(value) : 0;
  return now > 0 && now < 1000 ? [1e3, 1e4, 1e5, 1e6].map(step => now * step).filter(sum => sum <= max) : [];
}

export type DaySide = 'next' | 'past';
export type DayCell = { day: string; top: string; date: number };
/** Bảy ngày để chạm chọn: từ hôm nay trở đi cho khoản sắp tới, hoặc tới hôm nay cho khoản đã qua. */
export function dayCells(today: string, side: DaySide, relative = true): DayCell[] {
  return Array.from({ length: 7 }, (_, i) => {
    const day = addDay(today, side === 'next' ? i : i - 6), gap = daysUntil(today, day);
    return { day, top: !relative ? weekdayShort(day) : gap === 0 ? 'Nay' : gap === 1 ? 'Mai' : gap === -1 ? 'Qua' : weekdayShort(day), date: Number(day.slice(8)) };
  });
}
/** Ngày đang chọn, nói bằng lời: “Thứ Hai 28/12, còn 3 ngày”. Khác năm thì ghi cả năm. */
export function dayWords(day: string, today: string, side: DaySide = 'next', relative = true): string {
  const gap = daysUntil(today, day), full = `${weekdayName(day)} ${dayMonth(day)}${day.slice(0, 4) === today.slice(0, 4) ? '' : `/${day.slice(0, 4)}`}`;
  if (!relative) return full;
  const near = gap === 0 ? 'hôm nay' : gap === 1 ? 'ngày mai' : gap === -1 && side === 'past' ? 'hôm qua' : gap > 0 ? `còn ${gap} ngày` : side === 'past' ? `${-gap} ngày trước` : `trễ ${-gap} ngày`;
  return `${full}, ${near}`;
}

/** Ngày viết gọn cho một dòng hẹp: “T2 28/12”; cách hôm nay từ nửa năm trở lên thì ghi cả năm. */
export const dayBrief = (day: string, today: string) => `${weekdayShort(day)} ${dayMonth(day)}${day.slice(0, 4) !== today.slice(0, 4) && Math.abs(daysUntil(today, day)) > 180 ? `/${day.slice(0, 4)}` : ''}`;
/** Thứ Hai của tuần chứa `day`. */
export const weekStart = (day: string) => addDay(day, -((new Date(day + 'T00:00:00Z').getUTCDay() + 6) % 7));
/** Các ngày của tờ lịch cuộn dọc, từ Thứ Hai tới Chủ Nhật. Khoản sắp tới: lùi lại tám tuần (khoản đã trễ) và tới hơn một năm sau.
    Khoản đã qua: hai năm trước cho tới tuần này. Ngày đang chọn nằm ngoài khoảng ấy thì lịch kéo dài tới đúng ngày đó. */
export function calendarDays(today: string, side: DaySide, value = ''): string[] {
  const here = weekStart(today), far = side === 'next' ? [addDay(here, -56), addDay(here, 7 * 57 - 1)] as const : [addDay(here, -7 * 104), addDay(here, 6)] as const;
  const from = value && value < far[0] ? weekStart(value) : far[0], to = value > far[1] ? addDay(weekStart(value), 6) : far[1];
  return Array.from({ length: daysUntil(from, to) + 1 }, (_, i) => addDay(from, i));
}
/** Số dư dự tính cuối ngày `day` khi có thêm khoản đang nhập: số dư đang có, cộng trừ mọi khoản ở Dòng tiền tới hạn trong khoảng ấy.
    `points` là các khoản đã ghi (`amount` có dấu); khoản đang sửa thì bỏ bản cũ ra để không tính hai lần. Chưa nhập số dư thì chưa nói được. */
export function balanceAfter(balance: number | null, points: readonly { id: string; day: string; amount: number }[], line: { id: string; day: string; amount: number }): number | null {
  return balance === null ? null : points.reduce((sum, p) => p.id !== line.id && p.day <= line.day ? sum + p.amount : sum, balance + line.amount);
}

/** Khoản hay ghi: mẫu chi người dùng tự tạo đứng trước, rồi tới khoản có cùng ghi chú đã ghi từ hai lần trong 60 ngày qua, lấy số tiền
    và danh mục của lần gần nhất. Chưa đủ thì trả về danh sách trống, không bịa ra gợi ý. */
export type Frequent = { key: string; title: string; amount: number; category: Expense['category']; method: Expense['method']; template: string | null };
export function frequentExpenses(items: readonly LifeItem[], today: string, limit = 6): Frequent[] {
  const since = addDay(today, -60), groups = new Map<string, { count: number; last: string; row: Frequent }>(), name = (text: string) => stripVi(text).replace(/\s+/g, ' ');
  for (const item of items) {
    if (item.kind !== 'expense' || !item.day || item.day < since || item.day > today) continue;
    const e = item.data as unknown as Expense, title = e.note.trim(), key = name(title);
    if (!key || title.length > 28) continue;
    const old = groups.get(key), row: Frequent = { key, title, amount: e.amount, category: e.category, method: e.method, template: null };
    groups.set(key, { count: (old?.count ?? 0) + 1, last: old && old.last > item.day ? old.last : item.day, row: old && old.last > item.day ? old.row : row });
  }
  const templates = items.filter(item => item.kind === 'template').map(item => ({ id: item.id, t: item.data as unknown as ExpenseTemplate })).sort((a, b) => b.t.uses - a.t.uses || a.t.name.localeCompare(b.t.name, 'vi'))
    .map(({ id, t }): Frequent => ({ key: name(t.name), title: t.name, amount: t.amount, category: t.category, method: null, template: id }));
  const had = new Set(templates.map(t => t.key));
  return [...templates, ...[...groups.values()].filter(g => g.count > 1 && !had.has(g.row.key)).sort((a, b) => b.count - a.count || b.last.localeCompare(a.last)).map(g => g.row)].slice(0, limit);
}
