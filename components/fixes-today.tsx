'use client';
// GĐ11.6 · Làm tiếp: bài Gỡ rối nhanh chỉ lên Hôm nay vào đúng ngày người dùng đã hẹn làm tiếp hoặc hỏi lại.
// Không hẹn thì không hiện; bài đã đánh dấu xử lý xong cũng không hiện.
// Nhiều việc thì xếp thành chồng thông báo (Motionary · cards.notification-stack), chạm để xoè thành danh sách.
import { useMemo, useState } from 'react';
import { CalendarClock, ChevronRight } from 'lucide-react';
import { useLifeSpace } from './use-life-space';
import { quickFixesLoader } from '../lib/quick-fixes-loader';
import { useLazyModule } from './lazy-section';
import { NotifyStack, type NotifyItem } from './motion-cards';

const shortDay = (day: string) => `${Number(day.slice(8, 10))}/${Number(day.slice(5, 7))}`;

export function FixFollowTodayCard({ today, onOpen }: { today: string; onOpen: (app: string, view?: string) => void }) {
  const space = useLifeSpace('fixes');
  const [notice, setNotice] = useState('');
  const [expanded, setExpanded] = useState(false);
  // Dữ liệu Gỡ rối nhanh nằm ngoài gói chính: chỉ tải khi sổ có bài đã lưu hay đang làm, vì chỉ khi đó mới có hẹn làm tiếp.
  const fixes = useLazyModule(quickFixesLoader, space.ready && space.items.some(item => item.kind === 'fix'), false).module;
  const due = useMemo(() => fixes ? fixes.fixFollowsDue(fixes.fixStates(space.items), today) : [], [fixes, space.items, today]);
  if (!space.ready || !fixes || !due.length) return null;
  const snooze = (index: number) => {
    const row = due[index];
    const result = space.apply([fixes.fixChange(row.fix, fixes.snoozeFixFollow(row.state, today))]);
    setNotice(result.ok ? `Đã dời “${row.fix.title}” sang ngày mai.` : result.reason || 'Chưa lưu được.');
  };
  const shown = due.slice(0, 4), many = shown.length > 1;
  const items: NotifyItem[] = shown.map((row, i) => ({
    key: row.fix.ref, title: row.fix.title, late: row.late > 0,
    sub: `${row.follow.kind === 'waiting' ? `Chờ phản hồi từ ${shortDay(row.follow.since)}, hỏi lại hôm nay` : 'Bạn đã hẹn làm tiếp'}${row.late > 0 ? ` · quá hẹn ${row.late} ngày` : ''}`,
    openLabel: `Mở “${row.fix.title}” trong Gỡ rối nhanh`, onOpen: () => onOpen('fixes', 'fix:' + row.fix.ref),
    snoozeLabel: `Dời “${row.fix.title}” sang ngày mai`, onSnooze: () => snooze(i),
  }));
  return <div className="today-daily-card fixes-today">
    <header><span><CalendarClock size={17} aria-hidden="true" />Hẹn làm tiếp hôm nay</span>{many ? <button type="button" className="mc-notify-pill" aria-expanded={expanded} onClick={() => setExpanded(!expanded)}><span data-on={!expanded || undefined}>{due.length} việc</span><span data-on={expanded || undefined}>Thu gọn</span></button> : <strong>{due.length}</strong>}</header>
    <NotifyStack items={items} expanded={expanded} onToggle={() => setExpanded(true)} icon={<CalendarClock size={16} strokeWidth={2.4} />} />
    {due.length > 4 && <p className="today-daily-more">Còn {due.length - 4} việc hẹn khác trong Gỡ rối nhanh.</p>}
    <button type="button" className="today-daily-open" onClick={() => onOpen('fixes')}>Mở Gỡ rối nhanh<ChevronRight size={16} aria-hidden="true" /></button>
    {notice && <p className="day-visually-hidden" role="status">{notice}</p>}
  </div>;
}
