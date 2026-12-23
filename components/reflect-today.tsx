'use client';
// Thẻ Ký ức & bài học (Nhìn lại) trên Hôm nay, tách khỏi reflect-workspace.tsx để màn ứng dụng tải riêng, còn thẻ Hôm nay vẫn nằm trong gói chính.
import { BookHeart, ChevronRight } from 'lucide-react';
import { useLifeSpace } from './use-life-space';
import { useMoneyBook } from './use-money-book';
import { TodayTileCard, type TodayTile } from './motion-expand';
import { reflectTodayRows } from '../lib/reflect-today';

// Hôm nay: letters to open, decisions to look back on, the weekly review, "ngày này năm xưa".
// Góc Nhìn lại trên Hôm nay: dùng chung cho thẻ đứng riêng và ô trong lưới bento.
export function useReflectTodayTile(today: string, onOpen: (view?: 'month' | 'year') => void): TodayTile | null {
  const space = useLifeSpace('reflect'), money = useMoneyBook(), habits = useLifeSpace('habits'), goals = useLifeSpace('goals');
  if (!space.ready || !money.ready || !habits.ready || !goals.ready) return null;
  const rows = reflectTodayRows({ reflect: space.items, money: money.items, habits: habits.items, goals: goals.items }, today);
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
