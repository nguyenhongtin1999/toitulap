'use client';
import { useMemo, useState } from 'react';
import { ChevronDown, ChevronRight, Newspaper, SlidersHorizontal } from 'lucide-react';
import { LifeDialog } from './life-dialog';
import { useLifeSpace } from './use-life-space';
import { useDeviceToggle } from './device-toggle';
import { useMealWater } from './wellness-panel';
import { BRIEF_GROUPS, morningBriefing, type BriefGroup, type BriefMark, type BriefTarget } from '../lib/briefing';
import { KIT_ITEMS } from '../content/home-book';

const KIT_INFO = Object.fromEntries(Object.entries(KIT_ITEMS).map(([k, v]) => [k, { name: v.name, recommended: v.recommended }]));
const dateText = (day: string) => new Date(day + 'T12:00:00').toLocaleDateString('vi-VN', { weekday: 'long', day: 'numeric', month: 'numeric' });

function useGroupToggles() {
  const streak = useDeviceToggle('ttl-brief-streak-v1'), deadlines = useDeviceToggle('ttl-brief-deadlines-v1'), health = useDeviceToggle('ttl-brief-health-v1');
  const challenge = useDeviceToggle('ttl-brief-challenge-v1'), ifthen = useDeviceToggle('ttl-brief-ifthen-v1'), quit = useDeviceToggle('ttl-brief-quit-v1');
  const all: Record<BriefGroup, readonly [boolean, (on: boolean) => void]> = { streak, deadlines, health, challenge, ifthen, quit };
  return all;
}

// Bản tin sáng ở đầu Hôm nay: vài việc quan trọng nhất, theo thứ tự ưu tiên cố định.
export function MorningBriefingCard({ today, marks, onOpen }: { today: string; marks?: readonly BriefMark[]; onOpen: (target: BriefTarget, recordId?: string) => void }) {
  const habits = useLifeSpace('habits'), money = useLifeSpace('money'), garage = useLifeSpace('garage'), home = useLifeSpace('home'), papers = useLifeSpace('papers'), goals = useLifeSpace('goals'), health = useLifeSpace('health'), quit = useLifeSpace('quit'), people = useLifeSpace('people');
  const groups = useGroupToggles();
  const water = useMealWater();
  const [open, setOpen] = useDeviceToggle('ttl-brief-open-v1');
  const [settings, setSettings] = useState(false);
  const hour = new Date().getHours();
  const offKey = BRIEF_GROUPS.filter(([g]) => !groups[g][0]).map(([g]) => g).join(',');
  const items = useMemo(() => morningBriefing({ habits: habits.items, money: money.items, garage: garage.items, home: home.items, papers: papers.items, goals: goals.items, health: health.items, quit: quit.items, people: people.items, water: water.rows, waterGoal: water.goal, marks }, today, hour, new Set(offKey.split(',').filter(Boolean) as BriefGroup[]), KIT_INFO),
    [habits.items, money.items, garage.items, home.items, papers.items, goals.items, health.items, quit.items, people.items, water.rows, water.goal, marks, today, hour, offKey]);
  const offCount = offKey ? offKey.split(',').length : 0;
  if (![habits, money, garage, home, papers, goals, health, quit, people].every(s => s.ready)) return null;
  const title = hour < 12 ? 'Bản tin sáng' : 'Bản tin hôm nay';
  return <section className="today-daily-card briefing" aria-labelledby="briefing-title" data-open={open || undefined}>
    <header><button type="button" className="briefing-toggle" aria-expanded={open} onClick={() => setOpen(!open)}><span id="briefing-title"><Newspaper size={17} aria-hidden="true" />{title}</span><small>{items.length ? `${items.length} điều nên làm` : 'Hôm nay nhẹ nhàng'}</small><ChevronDown size={16} aria-hidden="true" /></button>
      <button type="button" className="briefing-settings" aria-label="Chọn nội dung bản tin" onClick={() => setSettings(true)}><SlidersHorizontal size={16} aria-hidden="true" /></button></header>
    {open && <>
      <p className="briefing-date">{dateText(today)}</p>
      {items.length ? <ol className="briefing-list">{items.map((item, i) => <li key={item.group}><button type="button" onClick={() => onOpen(item.target, item.recordId)}><b>{i + 1}</b><span><strong>{item.title}</strong><small>{item.text}</small></span><ChevronRight size={16} aria-hidden="true" /></button></li>)}</ol>
        : <p className="life-caption">{offCount === BRIEF_GROUPS.length ? 'Bạn đã tắt mọi phần của bản tin. Chạm nút điều chỉnh để bật lại.' : 'Không có hạn chót, chuỗi cần giữ hay việc gấp nào. Chọn một việc nhỏ cho mình nhé.'}</p>}
    </>}
    {settings && <LifeDialog title="Nội dung bản tin" onClose={() => setSettings(false)} className="habits-sheet" footer={<div className="life-actions"><button type="button" className="life-primary" onClick={() => setSettings(false)}>Xong</button></div>}>
      <p className="life-caption">Chọn phần muốn thấy. Lựa chọn giữ trên máy này.</p>
      {BRIEF_GROUPS.map(([group, label]) => <label key={group} className="commit-check"><input type="checkbox" checked={groups[group][0]} onChange={e => groups[group][1](e.target.checked)} />{label}</label>)}
    </LifeDialog>}
  </section>;
}
