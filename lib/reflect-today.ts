// Các dòng của góc Nhìn lại: thẻ Hôm nay và Xem nhanh dùng chung một cách tính.
import type { LifeItem } from './life-spaces.ts';
import { monthlyRitual, ritualDue, yearEndGuide } from './review.ts';
import { reflectToday } from './reflect.ts';

export type ReflectRow = { key: string; title: string; detail: string; view?: 'month' | 'year' };
export type ReflectBooks = { reflect: readonly LifeItem[]; money: readonly LifeItem[]; habits: readonly LifeItem[]; goals: readonly LifeItem[] };

// Letters to open, decisions to look back on, the weekly review, "ngày này năm xưa",
// the start-of-month ritual (first week) and the year-end review (15/12 to 10/1).
export function reflectTodayRows(books: ReflectBooks, today: string): ReflectRow[] {
  const view = reflectToday(books.reflect, today);
  const md = today.slice(5), yearEndYear = md >= '12-15' ? today.slice(0, 4) : md <= '01-10' ? String(Number(today.slice(0, 4)) - 1) : null;
  const guide = yearEndYear ? yearEndGuide({ reflect: books.reflect, goals: books.goals }, yearEndYear) : null;
  const ritual = { money: books.money, habits: books.habits, reflect: books.reflect };
  return [
    ...(ritualDue(ritual, today) ? [{ key: 'ritual', title: 'Nghi thức đầu tháng', detail: `${monthlyRitual(ritual, today.slice(0, 7), today).done}/4 bước · nhìn lại, ngân sách, hoá đơn, trọng tâm`, view: 'month' as const }] : []),
    ...(guide && guide.pct < 100 ? [{ key: 'yearend', title: `Tổng kết năm ${guide.year}`, detail: `Đã xong ${guide.pct}% · tiền bạc, dọn nhà, quà Tết, tầm nhìn ${guide.next}`, view: 'year' as const }] : []),
    ...view.memories.slice(0, 1).map(m => ({ key: m.id, title: `Ngày này năm ${m.data.year}: ${m.data.title}`, detail: '' })),
    ...view.letters.map(l => ({ key: l.id, title: `Thư đã đến ngày mở: ${l.letter.title}`, detail: '' })),
    ...view.decisions.slice(0, 2).map(d => ({ key: d.id, title: `Nhìn lại: ${d.d.title}`, detail: 'Quyết định đến hẹn' })),
    ...(view.week ? [{ key: 'week', title: 'Tổng kết tuần', detail: '5 phút: điều tốt, bài học, tuần sau' }] : []),
  ];
}
