'use client';
// Thẻ Học & mục tiêu trên Hôm nay, tách khỏi growth-workspace.tsx để màn ứng dụng tải riêng, còn thẻ Hôm nay vẫn nằm trong gói chính.
import { useMemo, useState } from 'react';
import { BookOpen, Check, GraduationCap, Layers } from 'lucide-react';
import { useLifeSpace } from './use-life-space';
import { bookViews, challengeViews, dueCards, toggleCheckin } from '../lib/growth';
import { TodayTileCard, type TodayTile } from './motion-expand';

// Hôm nay: cards to review, today's challenge ticks, the book in progress.
// Góc Học & mục tiêu trên Hôm nay: dùng chung cho thẻ đứng riêng và ô trong lưới bento.
export function useGrowthTodayTile(today: string, onOpen: () => void): TodayTile | null {
  const learning = useLifeSpace('learning'), goals = useLifeSpace('goals');
  const view = useMemo(() => ({ due: dueCards(learning.items, null, today).length, reading: bookViews(learning.items).find(b => b.book.status === 'reading') ?? null, challenges: challengeViews(goals.items, today).filter(c => c.challenge.status === 'active' && c.started && !c.over) }), [learning.items, goals.items, today]);
  const [notice, setNotice] = useState('');
  if (!learning.ready || !goals.ready || (!view.due && !view.challenges.length && !view.reading)) return null;
  const left = view.challenges.filter(c => !c.checkedToday).length;
  return {
    id: 'growth', className: 'growth-today', title: 'Học & mục tiêu', short: 'Học & mục tiêu', icon: GraduationCap, colors: ['#FFC94D', '#FF8A1F'],
    line: [view.due ? `${view.due} thẻ cần ôn` : '', view.challenges.length ? (left ? `${left} thử thách chưa điểm danh` : 'Đã điểm danh thử thách') : '', !view.due && !view.challenges.length && view.reading ? `Đang đọc ${view.reading.book.title}` : ''].filter(Boolean).join(' · '),
    body: <>
    <ul>{view.challenges.map(c => <li key={c.id}><button type="button" className="dose-row" aria-pressed={c.checkedToday} onClick={() => { const r = goals.apply([toggleCheckin(c.id, c.challenge, today)]); setNotice(r.ok ? '' : r.reason); }}><span className="dose-box">{c.checkedToday && <Check size={16} aria-hidden="true" />}</span><span><strong>{c.challenge.title}</strong><small>Ngày {c.dayNo}/{c.challenge.days}</small></span></button></li>)}
      {view.due > 0 && <li><button type="button" className="health-today-visit" onClick={onOpen}><Layers size={16} aria-hidden="true" /><span><strong>{view.due} thẻ cần ôn</strong><small>Vài phút là xong</small></span></button></li>}
      {view.reading && <li><button type="button" className="health-today-visit" onClick={onOpen}><BookOpen size={16} aria-hidden="true" /><span><strong>{view.reading.book.title}</strong><small>{view.reading.progress !== null ? `Đã đọc ${view.reading.progress}%` : 'Đang đọc'}</small></span></button></li>}</ul>
    {notice && <p className="habits-error" role="alert">{notice}</p>}
    </>,
    openLabel: 'Mở Học & mục tiêu', onOpen,
  };
}
export function GrowthTodayCard({ today, onOpen }: { today: string; onOpen: () => void }) {
  const tile = useGrowthTodayTile(today, onOpen);
  return tile ? <TodayTileCard tile={tile} /> : null;
}
