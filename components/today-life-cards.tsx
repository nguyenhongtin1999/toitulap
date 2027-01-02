'use client';
import { useMemo, useState } from 'react';
import { Check, ChevronRight, Flame, History, NotebookPen, Repeat, Sparkles } from 'lucide-react';
import { LifeDialog } from './life-dialog';
import { LifeSyncCard } from './life-sync-card';
import { useLifeSpace } from './use-life-space';
import { habitViews, toggleCheck } from '../lib/habits';
import { choreChange, choreViews, lastDoneViews, toggleChore } from '../lib/chores';
import { EVENING_KINDS, emptyEvening, eveningChange, eveningDone, eveningFor, recentEvenings, suggestedKind, type EveningEntry, type EveningKind } from '../lib/evening';
import { choreMeta } from './chore-board';
import { QuickLog } from './quick-log';
import { DueSoonCard, type DueTarget } from './commitments-workspace';
import { openHealthTab, useHealthTodayTile } from './health-records';
import { WaterEnergyTodayCard } from './wellness-panel';
import { usePeopleTodayTile } from './people-today';
import { useGrowthTodayTile } from './growth-today';
import { useReflectTodayTile } from './reflect-today';
import { SelfScoreTodayCard } from './progress-today';
import { MorningBriefingCard } from './morning-briefing';
import type { BriefMark } from '../lib/briefing';
import { CoachTodayCard } from './coach-card';
import { DayBlocksCard } from './day-blocks';
import { RecurringRunner } from './cash-plan-panels';
import { SickTodayCard } from './health-more';
import { MealTodayCard } from './home-more';
import { FixFollowTodayCard } from './fixes-today';
import { HabitRingWidget } from './motion-widgets';
import { BentoToday, TodayTileCard, type TodayTile } from './motion-expand';

// Daily check-ins brought over from the package: habits to tick, chores that are due,
// and the evening writing card. Each part keeps its own storage choice.
export function TodayDailyCards({ onOpenApp, today, marks, onOpenMark, onOpenHabits, onOpenChores, onOpenMoney, onOpenHealth, onOpenPeople, onOpenGrowth, onOpenReflect, onOpenProgress, onOpenQuit }: { onOpenApp?: (app: string, view?: string) => void; today: string; marks?: readonly BriefMark[]; onOpenMark?: (kind: BriefMark['kind'], id: string) => void; onOpenHabits: () => void; onOpenChores: () => void; onOpenMoney: (target: DueTarget) => void; onOpenHealth: () => void; onOpenPeople: (view?: 'lend' | 'gifts') => void; onOpenGrowth: () => void; onOpenReflect: (view?: 'month' | 'year') => void; onOpenProgress: () => void; onOpenQuit: () => void }) {
  const habits = useLifeSpace('habits'), chores = useLifeSpace('chores');
  const [notice, setNotice] = useState('');
  const habitList = useMemo(() => habitViews(habits.items, today), [habits.items, today]);
  const dueChores = useMemo(() => choreViews(chores.items, today).filter(view => view.due || (view.done && view.chore.lastDoneDate === today)), [chores.items, today]);
  const overdueLast = useMemo(() => lastDoneViews(chores.items, today).filter(view => view.overdue), [chores.items, today]);
  // Các góc chỉ hiện khi hôm nay có việc; từ hai góc trở lên thì gom thành lưới bento (Motionary · cards.bento-expand).
  const corners = [
    useHealthTodayTile(today, onOpenHealth),
    usePeopleTodayTile(today, () => onOpenPeople()),
    useGrowthTodayTile(today, onOpenGrowth),
    useReflectTodayTile(today, view => onOpenReflect(view)),
  ].filter((tile): tile is TodayTile => tile !== null);
  if (!habits.ready || !chores.ready) return null;
  const done = habitList.filter(view => view.doneToday).length;
  const say = (result: { ok: boolean; reason?: string }, message: string) => setNotice(result.ok ? message : result.reason || 'Chưa lưu được.');
  return <section className="today-daily" aria-label="Việc hằng ngày">
    <MorningBriefingCard today={today} marks={marks} onOpen={(target, id) => target === 'task' || target === 'reminder' ? onOpenMark?.(target, id ?? '') : target === 'habits' ? onOpenHabits() : target === 'health' ? onOpenHealth() : target === 'workout' ? (openHealthTab('workout'), onOpenHealth()) : target === 'growth' ? onOpenGrowth() : target === 'quit' ? onOpenQuit() : target === 'lend' || target === 'gifts' ? onOpenPeople(target) : onOpenMoney(target)} />
    {onOpenApp && <CoachTodayCard today={today} onOpen={onOpenApp} />}
    <RecurringRunner />
    <SickTodayCard today={today} />
    <MealTodayCard today={today} />
    <DayBlocksCard today={today} />
    <QuickLog today={today} compact />
    <DueSoonCard today={today} onOpen={onOpenMoney} scope="all" />
    {onOpenApp && <FixFollowTodayCard today={today} onOpen={onOpenApp} />}
    {corners.length > 1 ? <BentoToday tiles={corners} /> : corners.map(tile => <TodayTileCard key={tile.id} tile={tile} />)}
    <WaterEnergyTodayCard today={today} onOpen={() => { openHealthTab('water'); onOpenHealth(); }} />
    <SelfScoreTodayCard today={today} onOpen={onOpenProgress} />
    {habitList.length ? <div className="today-daily-card habits-today">
      <HabitRingWidget done={done} total={habitList.length} best={Math.max(0, ...habitList.map(view => view.streak))} onOpen={onOpenHabits} />
      <ul>{habitList.map(view => <li key={view.id} data-tone={view.habit.tone}>
        <button type="button" className="today-daily-check" aria-pressed={view.doneToday} aria-label={`${view.doneToday ? 'Bỏ đánh dấu' : 'Đánh dấu đã làm'} ${view.habit.name}`} onClick={() => say(habits.apply([toggleCheck(view.id, today, view.doneToday)]), view.doneToday ? `Đã bỏ đánh dấu “${view.habit.name}”.` : `Đã đánh dấu “${view.habit.name}”.`)}>{view.doneToday && <Check size={16} strokeWidth={3} aria-hidden="true" />}</button>
        <span>{view.habit.name}</span>{view.streak > 0 && <small><Flame size={13} aria-hidden="true" />{view.streak}</small>}
      </li>)}</ul>
      <button type="button" className="today-daily-open" onClick={onOpenHabits}>Mở Thói quen<ChevronRight size={16} aria-hidden="true" /></button>
    </div> : <button type="button" className="today-daily-invite" onClick={onOpenHabits}><Repeat size={18} aria-hidden="true" /><span><strong>Giữ một thói quen nhỏ</strong><small>Điểm danh mỗi ngày, xem chuỗi ngày liên tiếp.</small></span><ChevronRight size={16} aria-hidden="true" /></button>}
    {(dueChores.length > 0 || overdueLast.length > 0) && <div className="today-daily-card chores-today">
      <header><span><Sparkles size={17} aria-hidden="true" />Việc nhà đến hạn</span><strong>{dueChores.filter(view => !view.done).length}</strong></header>
      <ul>{dueChores.map(view => <li key={view.id} data-overdue={view.overdueDays > 0 || undefined}>
        <button type="button" className="today-daily-check" aria-pressed={view.done} aria-label={`${view.done ? 'Bỏ đánh dấu' : 'Đánh dấu xong'} ${view.chore.title}`} onClick={() => say(chores.apply([choreChange(view.id, toggleChore(view.chore, today))]), view.done ? `Đã bỏ đánh dấu “${view.chore.title}”.` : `Đã xong “${view.chore.title}”.`)}>{view.done && <Check size={16} strokeWidth={3} aria-hidden="true" />}</button>
        <span>{view.chore.title}<small className="today-daily-sub">{choreMeta(view)}</small></span>
      </li>)}
      {overdueLast.slice(0, 2).map(view => <li key={view.id} data-overdue><History size={16} aria-hidden="true" className="today-daily-icon" /><span>{view.item.name}<small className="today-daily-sub">Quá gợi ý {view.overdueDays} ngày</small></span></li>)}</ul>
      <button type="button" className="today-daily-open" onClick={onOpenChores}>Mở Việc nhà<ChevronRight size={16} aria-hidden="true" /></button>
    </div>}
    {notice && <p className="day-visually-hidden" role="status">{notice}</p>}
  </section>;
}

export function EveningCard({ today, notify }: { today: string; notify: (message: string) => void }) {
  const space = useLifeSpace('evening');
  const saved = useMemo(() => eveningFor(space.items, today), [space.items, today]);
  const [kind, setKind] = useState<EveningKind>(() => suggestedKind(today));
  const [draft, setDraft] = useState<{ day: string; entry: EveningEntry } | null>(null);
  const [history, setHistory] = useState(false);
  if (!space.ready) return null;
  const entry = draft?.day === today ? draft.entry : saved ?? emptyEvening();
  const meta = EVENING_KINDS.find(item => item.id === kind)!;
  const edit = (next: Partial<EveningEntry>) => setDraft({ day: today, entry: { ...entry, ...next } });
  const changed = !!draft && draft.day === today && JSON.stringify(draft.entry) !== JSON.stringify(saved ?? emptyEvening());
  const save = () => {
    const result = space.apply([eveningChange(today, entry)]);
    if (!result.ok) { notify(result.reason); return; }
    setDraft(null); notify('Đã lưu phần viết hôm nay.');
  };
  const doneCount = EVENING_KINDS.filter(item => eveningDone(saved, item.id)).length;
  const gratitude = [0, 1, 2].map(i => entry.gratitude[i] ?? '');
  return <section className="today-evening" aria-labelledby="today-evening-title">
    <header><span><NotebookPen size={18} aria-hidden="true" /><strong id="today-evening-title">Viết buổi tối</strong></span><small>{doneCount ? `Đã viết ${doneCount}/4 phần hôm nay` : 'Vài dòng để khép lại ngày'}</small></header>
    <div className="life-chips" role="group" aria-label="Chọn phần muốn viết">{EVENING_KINDS.map(item => <button type="button" key={item.id} className={kind === item.id ? 'selected' : ''} aria-pressed={kind === item.id} onClick={() => setKind(item.id)}>{eveningDone(saved, item.id) && <Check size={14} aria-hidden="true" />}{item.label}</button>)}</div>
    <label className="today-evening-field"><span>{meta.prompt}</span>
      {kind === 'gratitude' ? <span className="today-evening-lines">{gratitude.map((line, i) => <input key={i} maxLength={200} value={line} placeholder={`${i + 1}. ${meta.placeholder}`} aria-label={`Điều tốt thứ ${i + 1}`} onChange={e => { const next = [...gratitude]; next[i] = e.target.value; edit({ gratitude: next }); }} />)}</span>
        : kind === 'note' ? <textarea rows={4} maxLength={1500} value={entry.note} placeholder={meta.placeholder} onChange={e => edit({ note: e.target.value })} />
          : <input maxLength={kind === 'learned' ? 300 : 200} value={entry[kind]} placeholder={meta.placeholder} onChange={e => edit({ [kind]: e.target.value })} />}
    </label>
    <div className="life-actions"><button type="button" className="life-text-button" onClick={() => setHistory(true)}><History size={15} aria-hidden="true" />Các ngày trước</button><button type="button" className="life-primary" disabled={!changed} onClick={save}>Lưu</button></div>
    {history && <LifeDialog title="Các ngày đã viết" onClose={() => setHistory(false)} className="habits-sheet" scrollBody>
      {recentEvenings(space.items).length ? <ol className="evening-history">{recentEvenings(space.items).map(({ day, entry: row }) => <li key={day}>
        <strong>{new Date(day + 'T12:00:00').toLocaleDateString('vi-VN', { weekday: 'long', day: '2-digit', month: '2-digit', year: 'numeric' })}</strong>
        {row.oneLine && <p>“{row.oneLine}”</p>}
        {row.gratitude.length > 0 && <p><em>Ba điều tốt:</em> {row.gratitude.join(' · ')}</p>}
        {row.learned && <p><em>Học được:</em> {row.learned}</p>}
        {row.note && <p className="evening-note">{row.note}</p>}
      </li>)}</ol> : <p className="life-caption">Chưa có ngày nào. Phần bạn viết sẽ hiện ở đây.</p>}
      <LifeSyncCard space={space} what="phần viết buổi tối" stored="Những dòng bạn viết buổi tối" notify={notify} />
    </LifeDialog>}
  </section>;
}
