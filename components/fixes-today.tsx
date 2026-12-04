'use client';
// GĐ11.6 · Làm tiếp: bài Gỡ rối nhanh chỉ lên Hôm nay vào đúng ngày người dùng đã hẹn làm tiếp hoặc hỏi lại.
// Không hẹn thì không hiện; bài đã đánh dấu xử lý xong cũng không hiện.
import { useMemo, useState } from 'react';
import { CalendarClock, ChevronRight } from 'lucide-react';
import { useLifeSpace } from './use-life-space';
import { fixChange, fixFollowsDue, fixStates, snoozeFixFollow } from '../lib/quick-fixes';

const shortDay = (day: string) => `${Number(day.slice(8, 10))}/${Number(day.slice(5, 7))}`;

export function FixFollowTodayCard({ today, onOpen }: { today: string; onOpen: (app: string, view?: string) => void }) {
  const space = useLifeSpace('fixes');
  const [notice, setNotice] = useState('');
  const due = useMemo(() => fixFollowsDue(fixStates(space.items), today), [space.items, today]);
  if (!space.ready || !due.length) return null;
  const snooze = (index: number) => {
    const row = due[index];
    const result = space.apply([fixChange(row.fix, snoozeFixFollow(row.state, today))]);
    setNotice(result.ok ? `Đã dời “${row.fix.title}” sang ngày mai.` : result.reason || 'Chưa lưu được.');
  };
  return <div className="today-daily-card fixes-today">
    <header><span><CalendarClock size={17} aria-hidden="true" />Hẹn làm tiếp hôm nay</span><strong>{due.length}</strong></header>
    <ul>{due.slice(0, 3).map((row, i) => <li key={row.fix.ref} data-overdue={row.late > 0 || undefined}>
      <button type="button" className="fixes-today-open" onClick={() => onOpen('fixes', 'fix:' + row.fix.ref)}>
        <span>{row.fix.title}<small className="today-daily-sub">{row.follow.kind === 'waiting' ? `Chờ phản hồi từ ${shortDay(row.follow.since)}, hỏi lại hôm nay` : 'Bạn đã hẹn làm tiếp'}{row.late > 0 ? ` · quá hẹn ${row.late} ngày` : ''}</small></span>
        <ChevronRight size={16} aria-hidden="true" />
      </button>
      <button type="button" className="life-text-button fixes-today-snooze" aria-label={`Dời “${row.fix.title}” sang ngày mai`} onClick={() => snooze(i)}>Để mai</button>
    </li>)}</ul>
    {due.length > 3 && <p className="today-daily-more">Còn {due.length - 3} việc hẹn khác trong Gỡ rối nhanh.</p>}
    <button type="button" className="today-daily-open" onClick={() => onOpen('fixes')}>Mở Gỡ rối nhanh<ChevronRight size={16} aria-hidden="true" /></button>
    {notice && <p className="day-visually-hidden" role="status">{notice}</p>}
  </div>;
}
