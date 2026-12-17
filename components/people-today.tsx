'use client';
// Thẻ Giữ liên lạc trên Hôm nay, tách khỏi people-workspace.tsx để màn ứng dụng tải riêng, còn thẻ Hôm nay vẫn nằm trong gói chính.
import { useMemo } from 'react';
import { ChevronRight, Users } from 'lucide-react';
import { useLifeSpace } from './use-life-space';
import { TodayTileCard, type TodayTile } from './motion-expand';
import { dateText, lastText, peopleToday } from '../lib/people';

// Hôm nay: dates in their reminder window and up to three people due for a check-in.
// Góc Giữ liên lạc trên Hôm nay: dùng chung cho thẻ đứng riêng và ô trong lưới bento.
export function usePeopleTodayTile(today: string, onOpen: () => void): TodayTile | null {
  const space = useLifeSpace('people');
  const view = useMemo(() => peopleToday(space.items, today), [space.items, today]);
  if (!space.ready || (!view.dates.length && !view.people.length)) return null;
  const first = view.dates[0], person = view.people[0], more = view.dates.length + view.people.length - 1;
  return {
    id: 'people', className: 'people-today', title: 'Giữ liên lạc', short: 'Giữ liên lạc', icon: Users, colors: ['#4FE3B0', '#5AB8FF'],
    line: (first ? `${first.date.title} · ${first.label}` : `Hỏi thăm ${person!.person.name}`) + (more > 0 ? ` · thêm ${more}` : ''),
    body: <>
    <ul>{view.dates.map(d => <li key={d.id}><button type="button" onClick={onOpen}><span className="due-soon-text"><strong>{d.date.title}</strong><small>{dateText(d.date)}</small></span><span className="due-chip" data-tone={d.daysLeft === 0 ? 'today' : 'soon'}>{d.label}</span></button></li>)}
      {view.people.map(p => <li key={p.id}><button type="button" onClick={onOpen}><span className="due-soon-text"><strong>Hỏi thăm {p.person.name}</strong><small>{lastText(p)}</small></span><ChevronRight size={16} aria-hidden="true" /></button></li>)}</ul>
    </>,
    openLabel: 'Mở Người thân', onOpen,
  };
}
export function PeopleTodayCard({ today, onOpen }: { today: string; onOpen: () => void }) {
  const tile = usePeopleTodayTile(today, onOpen);
  return tile ? <TodayTileCard tile={tile} /> : null;
}
