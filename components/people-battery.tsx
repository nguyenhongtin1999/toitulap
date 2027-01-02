'use client';
// Phần Pin của trang Liên lạc: sau mỗi buổi gặp tự chấm mình được nạp hay bị rút pin. Hai ô đầu là pin của tuần và số buổi so với mục tiêu,
// rồi năm mức để chạm ghi ngay, mỗi kiểu gặp một ô màu, các buổi gần đây. Cách tính ở lib/circle.ts, kiểu dáng ở app/people-bento.css
// (ScreenBench · Color Bento, MIT © 2026 ScreenBench).
import { useMemo, useState } from 'react';
import { Minus, Plus } from 'lucide-react';
import { Close, Feet, Field, Head, More, Panel, Row, Title, order } from './bento-parts';
import { Art, ArtTile, DayPick, LookPick, TopCard, percent, type Desk } from './people-parts';
import { ENERGY_LEVELS, SOCIAL_KIND_LABELS, energyText, socialChange, socialGoalChange, socialStats, type SocialLog } from '../lib/circle';
import type { BentoTone } from '../lib/bento-look';
import { readMeetForm, type MeetForm } from '../lib/people-forms';
import { MEET_LOOK, batteryOf, dayMonth, dayWords, lower, units, weekBattery, weekWords } from '../lib/people-look';

type Meet = ReturnType<typeof socialStats>['recent'][number];
const KINDS = Object.keys(SOCIAL_KIND_LABELS) as SocialLog['kind'][];
const levelName = (energy: number) => ENERGY_LEVELS.find(([value]) => value === energy)![1];
const toneOf = (net: number): BentoTone => net > 0 ? 'green' : net < 0 ? 'coral' : 'sun';

/** Năm cục pin từ cạn tới đầy; chạm một cục là chọn mức đó. */
const Levels = ({ value, onPick }: { value?: number; onPick: (energy: number) => void }) => <div className="px-levels" role="group" aria-label="Sau buổi gặp, pin của bạn">{ENERGY_LEVELS.map(([energy, name], i) => <button type="button" key={energy} style={order(i)} aria-pressed={value === undefined ? undefined : value === energy} onClick={() => onPick(energy)}><Art name={batteryOf(energy)} size={56} /><small>{name.split(', ').flatMap((part, n, all) => n < all.length - 1 ? [`${part},`, <br key={part} />] : [part])}</small></button>)}</div>;
const MeetRow = ({ view, desk, i }: { view: Meet; desk: Desk; i?: number }) => <Row i={i} picture={<ArtTile name={MEET_LOOK[view.data.kind].art} tone={MEET_LOOK[view.data.kind].tone} />} title={view.data.title} note={`${dayWords(view.day!, desk.today)}, ${lower(levelName(view.data.energy)).replace('nạp pin', 'nạp\u00a0pin')}`} side={<em className="px-level" data-level={view.data.energy}>{energyText(view.data.energy)}</em>} onClick={() => desk.open({ kind: 'meet-form', id: view.id })} />;

export function BatteryPart({ desk }: { desk: Desk }) {
  const { items, today } = desk, stats = useMemo(() => socialStats(items, today), [items, today]), { weeklyGoal: goal, count, byKind } = stats, week = weekWords(stats.text);
  const aim = (next: number) => desk.save([socialGoalChange(next)]), kinds = [...byKind].sort((a, b) => b.avg - a.avg), most = stats.mostCharging && `gặp ${lower(SOCIAL_KIND_LABELS[stats.mostCharging])} nạp pin nhiều nhất`, least = stats.mostDraining && `gặp ${lower(SOCIAL_KIND_LABELS[stats.mostDraining])} hao pin nhất`;
  return <>
    <Head note={`Tuần này, từ ${dayMonth(stats.weekStart)}`} title="Pin xã hội" />
    {stats.total ? <><div className="px-tiles">
      <section className="px-tile px-charge" data-tone={toneOf(stats.net)}><Art name={weekBattery(stats.net)} size={136} /><h3>{week.title}</h3></section>
      <section className="px-tile px-goal" aria-label={`Gặp tuần này ${count} trên ${goal} buổi`}><small>Gặp tuần này</small><p><strong>{count}</strong>/{goal} buổi</p><span className="px-cells" aria-hidden="true">{Array.from({ length: Math.min(7, Math.max(goal, count)) }, (_, i) => <i key={i} data-on={i < count || undefined} />)}</span>
        <div><button type="button" className="hk-round" aria-label="Giảm mục tiêu mỗi tuần" disabled={goal <= 1} onClick={() => aim(goal - 1)}><Minus size={19} strokeWidth={2.5} aria-hidden="true" /></button><small>Mục tiêu</small><button type="button" className="hk-round" aria-label="Tăng mục tiêu mỗi tuần" disabled={goal >= 14} onClick={() => aim(goal + 1)}><Plus size={19} strokeWidth={2.5} aria-hidden="true" /></button></div></section>
    </div>{week.note && <p className="tq-note">{week.note}</p>}</>
      : <TopCard tone="green" tag="Bắt đầu" title="Gặp ai thì bạn vui hơn?" text="Tự chấm sau mỗi buổi. Vài tuần là thấy kiểu gặp nào hợp với mình." art="battery-4" action={<button type="button" className="tq-main" onClick={() => desk.open({ kind: 'meet-form', id: null })}><Plus size={19} strokeWidth={2.4} aria-hidden="true" />Ghi buổi gặp</button>} />}
    <section className="tq-card"><header><div><h3>Buổi vừa rồi thế nào?</h3><p>Chạm một mức để ghi</p></div></header><Levels onPick={energy => desk.open({ kind: 'meet-form', id: null, energy })} /></section>
    {kinds.length > 0 && <section aria-labelledby="px-kinds"><Title id="px-kinds">Kiểu gặp nào hợp với bạn</Title>
      <ul className="px-tiles">{kinds.map((row, i) => { const look = MEET_LOOK[row.kind]; return <li key={row.kind} className="px-tile px-kind" data-tone={look.tone} style={order(i)}><h4>{SOCIAL_KIND_LABELS[row.kind]}</h4><small>{units(`${row.count} buổi`)}</small><strong>{energyText(row.avg)}</strong><Art name={look.art} size={116} /></li>; })}</ul>
      {kinds.length > 1 && (most || least) && <p className="tq-note">{[most, least].filter(Boolean).join(', ').replace(/^g/, 'G')}.</p>}</section>}
    {stats.total > 0 && <section aria-labelledby="px-meets"><Title id="px-meets" side={<More onClick={() => desk.open({ kind: 'meets' })} label="Xem hết các buổi gặp">Xem hết</More>}>Các buổi gần đây</Title><ul className="tq-list">{stats.recent.slice(0, 5).map((view, i) => <MeetRow key={view.id} i={i} view={view} desk={desk} />)}</ul></section>}
  </>;
}

/** Bốn tuần gần đây và 30 buổi mới nhất. */
export function MeetsPanel({ desk }: { desk: Desk }) {
  const stats = socialStats(desk.items, desk.today), peak = Math.max(1, ...stats.weeks.map(week => week.count));
  return <Panel title="Các buổi gặp" onClose={desk.back} footer={<Close onClick={desk.back} />}>
    <section className="tq-box"><h4>Bốn tuần gần đây</h4><ol className="px-weeks">{stats.weeks.map((week, i) => <li key={week.start} data-now={i === 3 || undefined} aria-label={`Tuần từ ${dayMonth(week.start)}: ${week.count} buổi, pin ${energyText(week.net)}`}><span>{week.count > 0 && <i data-tone={toneOf(week.net)} style={{ ...percent('--h', week.count / peak * 100), ...order(i) }}>{week.count}</i>}</span><small>{i === 3 ? 'Tuần này' : dayMonth(week.start)}</small></li>)}</ol><p>Cột là số buổi gặp, màu theo pin của tuần: xanh là nạp, vàng là đi ngang, hồng cam là hao.</p></section>
    {stats.recent.length ? <ul className="tq-list">{stats.recent.map((view, i) => <MeetRow key={view.id} i={Math.min(i, 9)} view={view} desk={desk} />)}</ul> : <p className="tq-say">Chưa ghi buổi gặp nào.</p>}
    {stats.total > stats.recent.length && <p className="tq-note">Đang hiện {units(`${stats.recent.length} buổi`)} mới nhất trong {units(`${stats.total} buổi`)} đã ghi.</p>}
  </Panel>;
}

export function MeetFormPanel({ id, energy, desk }: { id: string | null; energy?: number; desk: Desk }) {
  const view = id ? socialStats(desk.items, desk.today).recent.find(v => v.id === id) : undefined;
  const [form, setForm] = useState<MeetForm>(() => view ? { id: view.id, day: view.day!, ...view.data } : { id: null, title: '', day: desk.today, kind: 'friends', energy: energy ?? 0, note: '' }), [error, setError] = useState('');
  const set = (part: Partial<MeetForm>) => { setForm(now => ({ ...now, ...part })); setError(''); };
  const save = () => {
    const read = readMeetForm(form);
    if ('error' in read) { setError(read.error); return; }
    if (desk.save([socialChange(form.id, form.day, read.log)], form.id ? 'Đã lưu.' : 'Đã ghi buổi gặp.')) desk.back();
  };
  return <Panel title={form.id ? 'Buổi gặp' : 'Ghi buổi gặp'} className="hk-form" error={error} onClose={desk.back} footer={form.id
    ? <Feet ask="Xoá buổi gặp này?" onRemove={() => desk.save([{ id: form.id!, deleted: true }], 'Đã xoá buổi gặp.', true)}><button type="button" className="tq-main" onClick={save}>Lưu</button></Feet>
    : <><Close onClick={desk.back}>Huỷ</Close><button type="button" className="tq-main" onClick={save}>Lưu</button></>}>
    <div className="hk-fill"><p className="hk-label">Sau buổi đó, pin của bạn</p><Levels value={form.energy} onPick={next => set({ energy: next })} /></div>
    <Field label="Buổi gặp nào" className="tq-field-name"><input maxLength={80} value={form.title} placeholder="Cà phê với nhóm đại học" onChange={event => set({ title: event.target.value })} /></Field>
    <LookPick label="Gặp ai" options={KINDS.map(kind => [kind, SOCIAL_KIND_LABELS[kind], MEET_LOOK[kind]] as const)} value={form.kind} onPick={kind => set({ kind })} />
    <DayPick label="Hôm nào" value={form.day} today={desk.today} onPick={day => set({ day })} />
    <Field label="Ghi chú, không bắt buộc"><textarea rows={2} maxLength={300} value={form.note} placeholder="Điều làm bạn vui hoặc mệt" onChange={event => set({ note: event.target.value })} /></Field>
  </Panel>;
}
