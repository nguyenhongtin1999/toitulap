'use client';
// Thẻ Ký ức & bài học (Nhìn lại) trên Hôm nay, tách khỏi reflect-workspace.tsx để màn ứng dụng tải riêng, còn thẻ Hôm nay vẫn nằm trong gói chính.
import { BookHeart, ChevronRight } from 'lucide-react';
import { monthlyRitual, ritualDue, yearEndGuide } from '../lib/review';
import { useLifeSpace } from './use-life-space';
import { TodayTileCard, type TodayTile } from './motion-expand';
import { reflectToday } from '../lib/reflect';

// Hôm nay: letters to open, decisions to look back on, the weekly review, "ngày này năm xưa".
// Góc Nhìn lại trên Hôm nay: dùng chung cho thẻ đứng riêng và ô trong lưới bento.
export function useReflectTodayTile(today: string, onOpen: (view?: 'month' | 'year') => void): TodayTile | null {
  const space = useLifeSpace('reflect'), money = useLifeSpace('money'), habits = useLifeSpace('habits'), goals = useLifeSpace('goals');
  if (!space.ready || !money.ready || !habits.ready || !goals.ready) return null;
  const view = reflectToday(space.items, today);
  // Đầu tháng trong tuần đầu; tổng kết cuối năm từ 15/12 tới 10/1.
  const md = today.slice(5), yearEndYear = md >= '12-15' ? today.slice(0, 4) : md <= '01-10' ? String(Number(today.slice(0, 4)) - 1) : null;
  const guide = yearEndYear ? yearEndGuide({ reflect: space.items, goals: goals.items }, yearEndYear) : null;
  const rows: { key: string; title: string; detail: string; view?: 'month' | 'year' }[] = [
    ...(ritualDue({ money: money.items, habits: habits.items, reflect: space.items }, today) ? [{ key: 'ritual', title: 'Nghi thức đầu tháng', detail: `${monthlyRitual({ money: money.items, habits: habits.items, reflect: space.items }, today.slice(0, 7), today).done}/4 bước · nhìn lại, ngân sách, hoá đơn, trọng tâm`, view: 'month' as const }] : []),
    ...(guide && guide.pct < 100 ? [{ key: 'yearend', title: `Tổng kết năm ${guide.year}`, detail: `Đã xong ${guide.pct}% · tiền bạc, dọn nhà, quà Tết, tầm nhìn ${guide.next}`, view: 'year' as const }] : []),
    ...view.memories.slice(0, 1).map(m => ({ key: m.id, title: `Ngày này năm ${m.data.year}: ${m.data.title}`, detail: '' })),
    ...view.letters.map(l => ({ key: l.id, title: `Thư đã đến ngày mở: ${l.letter.title}`, detail: '' })),
    ...view.decisions.slice(0, 2).map(d => ({ key: d.id, title: `Nhìn lại: ${d.d.title}`, detail: 'Quyết định đến hẹn' })),
    ...(view.week ? [{ key: 'week', title: 'Tổng kết tuần', detail: '5 phút: điều tốt, bài học, tuần sau' }] : []),
  ];
  if (!rows.length) return null;
  return {
    id: 'reflect', className: 'people-today', title: 'Nhìn lại', short: 'Nhìn lại', icon: BookHeart, colors: ['#7C8BFF', '#B07BFF'],
    line: rows[0]!.title + (rows.length > 1 ? ` · thêm ${rows.length - 1}` : ''),
    body: <>
    <ul>{rows.map(r => <li key={r.key}><button type="button" onClick={() => onOpen(r.view)}><span className="due-soon-text"><strong>{r.title}</strong>{r.detail && <small>{r.detail}</small>}</span><ChevronRight size={16} aria-hidden="true" /></button></li>)}</ul>
    </>,
    openLabel: 'Mở Nhìn lại', onOpen: () => onOpen(rows[0]!.view),
  };
}
export function ReflectTodayCard({ today, onOpen }: { today: string; onOpen: (view?: 'month' | 'year') => void }) {
  const tile = useReflectTodayTile(today, onOpen);
  return tile ? <TodayTileCard tile={tile} /> : null;
}
