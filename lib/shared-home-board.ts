// Bảng phân công của trang Ở ghép: một tuần của cả nhà và một tháng của từng người, vừa để biết sắp tới lượt ai, vừa để xem lại ai đã làm gì.
// Lượt đã làm lấy từ sổ lượt việc nhà, lượt sắp tới tính theo vòng xoay (lib/shared-home.ts); câu chữ nằm ở lib/shared-home-look.ts.
import { dayDiff, monthGrid, shiftDay, weekStart } from './habits.ts';
import type { HouseTurn, LifeItem } from './life-spaces.ts';
import { firstTurnDay, sameName, slotAfter, turnSlots, type House, type TurnSlot, type TurnView } from './shared-home.ts';
import { REPEATS, choreArt } from './shared-home-look.ts';

// ---------------------------------------------------------------- Tuần của cả nhà
const WEEKS_AHEAD = 6;
export const weekDays = (today: string, shift: number) => Array.from({ length: 7 }, (_, i) => shiftDay(weekStart(today), shift * 7 + i));
/** Lùi được tới tuần đầu tiên có ghi, xem trước được sáu tuần. */
export const weekRange = (home: readonly LifeItem[], today: string) => [Math.min(0, Math.round(dayDiff(weekStart(today), weekStart(firstTurnDay(home) ?? today)) / 7)), WEEKS_AHEAD] as const;
/** Một hàng của bảng: bảy ô cho bảy ngày; `open` là còn chi tiết để mở, việc đã xoá mà tuần ấy có người làm thì vẫn hiện; `next` là lượt kế khi tuần đang xem không có lượt nào. */
export type BoardRow = { id: string; title: string; art: HouseTurn['art']; open: boolean; cells: TurnSlot[][]; next: TurnSlot | null };
const often = (view: TurnView) => REPEATS.findIndex(([repeat]) => repeat === view.turn.repeat);
/** Việc làm thường xuyên đứng trên, cùng nhịp thì theo tên, nên bảng không đổi chỗ mỗi lần xong một lượt. */
export function boardRows(home: readonly LifeItem[], turns: readonly TurnView[], days: readonly string[], today: string): BoardRow[] {
  const last = days.at(-1)!, slots = turnSlots(home, turns, days[0]!, last, today), cellsOf = (id: string) => days.map(day => slots.filter(slot => slot.turnId === id && slot.day === day));
  const rows = [...turns].sort((a, b) => often(a) - often(b) || a.turn.title.localeCompare(b.turn.title, 'vi')).map((view): BoardRow => { const cells = cellsOf(view.id); return { id: view.id, title: view.turn.title, art: view.turn.art, open: true, cells, next: last < today || cells.some(cell => cell.length) ? null : slotAfter(view, last, today) }; });
  const gone = new Map(slots.filter(slot => !turns.some(view => view.id === slot.turnId)).map(slot => [slot.turnId, slot.title]));
  return [...rows, ...[...gone].map(([id, title]): BoardRow => ({ id, title, art: choreArt(title), open: false, cells: cellsOf(id), next: null }))];
}
/** Người có tên trong hàng chú thích: cả nhà, kèm người đã dọn đi mà tuần ấy có làm. */
export const boardPeople = (house: House, rows: readonly BoardRow[]) => rows.flatMap(row => row.cells.flat()).reduce<string[]>((names, { who }) => names.some(name => sameName(name, who)) ? names : [...names, who], [...house.people]);

// ---------------------------------------------------------------- Tháng của từng người
export const monthOf = (day: string) => day.slice(0, 7);
export const shiftMonth = (month: string, by: number) => { const at = Number(month.slice(0, 4)) * 12 + Number(month.slice(5, 7)) - 1 + by; return `${Math.floor(at / 12)}-${String(at % 12 + 1).padStart(2, '0')}`; };
export const monthName = (month: string) => `Tháng\u00a0${Number(month.slice(5, 7))}/${month.slice(0, 4)}`;
/** Từ tháng đầu tiên có ghi tới hai tháng nữa. */
export const monthRange = (home: readonly LifeItem[], today: string) => [monthOf([firstTurnDay(home) ?? today, today].sort()[0]!), shiftMonth(monthOf(today), 2)] as const;
/** Một tháng của một người: ô ngày xếp từ Thứ Hai, lượt theo ngày, việc nào đã làm mấy lần, và lượt gần nhất còn đang chờ trong tháng. */
export function personMonth(home: readonly LifeItem[], turns: readonly TurnView[], name: string, month: string, today: string) {
  const cells = monthGrid(Number(month.slice(0, 4)), Number(month.slice(5, 7)) - 1), days = cells.filter(day => day !== null), slots = turnSlots(home, turns, days[0]!, days.at(-1)!, today).filter(slot => sameName(slot.who, name));
  const on = (day: string) => slots.filter(slot => slot.day === day), done = slots.filter(slot => slot.done), waiting = slots.find(slot => !slot.done), chores = new Map<string, { title: string; art: HouseTurn['art']; times: number }>();
  for (const slot of done) { const turn = turns.find(view => view.id === slot.turnId)?.turn, title = turn?.title ?? slot.title, chore = chores.get(slot.turnId) ?? { title, art: turn?.art ?? choreArt(title), times: 0 }; chores.set(slot.turnId, { ...chore, times: chore.times + 1 }); }
  return { cells, on, total: done.length, chores: [...chores.values()].sort((a, b) => b.times - a.times || a.title.localeCompare(b.title, 'vi')), next: waiting ? on(waiting.day).filter(slot => !slot.done) : [] };
}
