'use client';
// Phần Việc nhà của trang Ở ghép: mỗi góc nhà một thẻ màu, ghi rõ tới lượt ai, hôm nào; xong là tự chuyển sang người kế; phía dưới là
// Bảng phân công (roommate-board.tsx). Cùng bảng của một việc và bảng thêm, sửa việc. Kiểu dáng ở app/roommate-bento.css (ScreenBench · Color Bento, MIT © 2026 ScreenBench).
import { useState } from 'react';
import { Check, MessageCircle, Pencil, Plus, Repeat2 } from 'lucide-react';
import { Close, Feet, Field, Head, Hero, Options, order } from './bento-parts';
import { TurnBoard } from './roommate-board';
import { Ahead, Art, ArtTile, DoneButton, Go, Out, Panel, People, Starts, Who, finish, swapWithNext, type Desk } from './roommate-parts';
import { myTurns, saveTurn, turnAhead, waitsForMe, type TurnView } from '../lib/shared-home';
import { artOf, readTurnForm, turnForm, turnFormOf, type TurnForm } from '../lib/shared-home-forms';
import { CHORES, CHORE_ORDER, CHORE_STARTS, REPEATS, called, calledLow, dayMonth, lower, personLook, repeatName, turnNote, turnWhen, units, upper } from '../lib/shared-home-look';
import { shiftDay } from '../lib/habits';

function Room({ view, desk, i }: { view: TurnView; desk: Desk; i: number }) {
  const { house, hour } = desk, look = CHORES[view.turn.art];
  return <li className="og-room" data-tone={look.tone} style={order(i)}><button type="button" className="og-open" onClick={() => desk.open({ kind: 'turn', id: view.id })}><small>{look.place}</small><strong>{view.turn.title}</strong><span><Who house={house} name={view.who} />{called(house, view.who)}, {lower(turnWhen(view, hour))}</span></button><Art name={look.art} size={120} />
    {waitsForMe(view) && <div className="og-acts"><DoneButton desk={desk} view={view} />{view.people.length > 1 && <button type="button" className="tq-soft" onClick={() => swapWithNext(desk, view)}><Repeat2 size={19} strokeWidth={2.3} aria-hidden="true" />Đổi lượt</button>}</div>}</li>;
}
export function ChoresPart({ desk }: { desk: Desk }) {
  const { turns } = desk, mine = myTurns(turns).length, own = <Out title="Việc nhà của riêng bạn" note="Việc không cần chia, sổ lần cuối làm" onClick={desk.openChores} />;
  // Mới có một hai việc thì gợi ý thêm những việc nhà nào cũng có mà chưa ghi.
  const ideas = turns.length < 3 ? CHORE_STARTS.filter(([, art]) => !turns.some(view => view.turn.art === art)) : [], more = ideas.length > 0 && <Starts title="Nhà nào cũng có" rows={ideas.map(([title, art, repeat]) => ({ title, note: repeatName(repeat), art: CHORES[art].art, tone: CHORES[art].tone, onClick: () => desk.open({ kind: 'turn-form', id: null, start: { title, repeat } }) }))} />;
  if (!turns.length) return <>
    <Head note="Chưa có việc nào" title="Việc nhà" />
    <Hero tone="coral" tag="Bắt đầu" title="Chia việc, khỏi nhìn nhau" text="Ghi việc một lần. Xong là tự chuyển sang người kế." art={<Art name="broom" size={172} />} action={<button type="button" className="tq-main" onClick={() => desk.open({ kind: 'turn-form', id: null })}><Plus size={19} strokeWidth={2.4} aria-hidden="true" />Thêm việc nhà</button>} />
    {more}
    {own}
  </>;
  return <><Head note={mine ? units(`Hôm nay tới lượt bạn, ${mine} việc`) : 'Hôm nay không tới lượt bạn'} title="Việc nhà" /><ul className="og-rooms">{turns.map((view, i) => <Room key={view.id} view={view} desk={desk} i={i} />)}</ul><TurnBoard desk={desk} />{more}{own}</>;
}

// ---------------------------------------------------------------- Một việc
export function TurnPanel({ id, desk }: { id: string; desk: Desk }) {
  const view = desk.turns.find(row => row.id === id), { house, hour, today } = desk;
  if (!view) return null;
  const { turn, who, people } = view, name = called(house, who), next = turnAhead(view, 1, today).who, done = () => { if (finish(desk, view)) desk.back(); };
  return <Panel title={turn.title} tone={personLook(house, who).tone} cover={{ tag: turnWhen(view, hour), note: `Tới lượt ${calledLow(house, who)}`, art: <Art name={CHORES[turn.art].art} size={128} /> }} onClose={desk.back}
    footer={view.mine ? <><Close onClick={desk.back}>Để sau</Close><button type="button" className="tq-main" onClick={done}><Check size={19} strokeWidth={2.5} aria-hidden="true" />Xong rồi</button></>
      : <><button type="button" className="tq-soft" onClick={() => desk.open({ kind: 'write', title: `Nhắc ${calledLow(house, who)}`, text: turnNote(view, hour) })}><MessageCircle size={18} strokeWidth={2.3} aria-hidden="true" />Nhắc nhẹ</button><button type="button" className="tq-main" onClick={done}><Check size={19} strokeWidth={2.5} aria-hidden="true" />{name.length > 8 ? 'Làm rồi' : `${name} làm rồi`}</button></>}>
    {people.length > 1 ? <><h4 className="hk-sub">Ai tới lượt</h4><Ahead desk={desk} view={view} when={(day, step) => step ? dayMonth(day) : turnWhen(view, hour)} /><p className="tq-say">{repeatName(turn.repeat)} một người, xong là tự chuyển sang người kế.</p>
      <Go Icon={Repeat2} title={`Đổi lượt với ${calledLow(house, next)}`} note={`${upper(calledLow(house, next))} làm trước, ${calledLow(house, who)} làm lượt sau`} onClick={() => { if (swapWithNext(desk, view)) desk.back(); }} /></>
      : <p className="tq-say">{repeatName(turn.repeat)} {calledLow(house, who)} làm một lần, chưa chia với ai.</p>}
    <Go Icon={Pencil} title="Sửa việc này" note="Tên, bao lâu một lần, ai cùng làm" onClick={() => desk.open({ kind: 'turn-form', id })} />
  </Panel>;
}

// ---------------------------------------------------------------- Thêm, sửa việc
export function TurnFormPanel({ id, start, desk }: { id: string | null; start?: Partial<TurnForm>; desk: Desk }) {
  const { house, today } = desk, view = id ? desk.turns.find(row => row.id === id) : undefined, [form, setForm] = useState<TurnForm>(() => view ? turnFormOf(house, view) : turnForm(house, today, start)), [error, setError] = useState('');
  const set = (part: Partial<TurnForm>) => { setForm(now => ({ ...now, ...part })); setError(''); }, title = view?.turn.title ?? form.title;
  const toggle = (name: string) => { const people = form.people.includes(name) ? form.people.filter(other => other !== name) : [...house.people].filter(other => other === name || form.people.includes(other)); set({ people, first: people.includes(form.first) ? form.first : people[0] ?? form.first }); };
  const save = () => { const read = readTurnForm(form); if ('error' in read) { setError(read.error); return; } if (desk.save(saveTurn(view ?? null, house, read), id ? 'Đã lưu.' : `Đã thêm ${lower(read.title)}.`)) { desk.show('chores'); desk.back(); } };
  const days = [[today, 'Hôm nay'], [shiftDay(today, 1), 'Ngày mai']] as const, shown = days.some(([day]) => day === form.due) ? days : [...days, [form.due, `Ngày ${dayMonth(form.due)}`] as const];
  return <Panel title={id ? 'Sửa việc nhà' : 'Thêm việc nhà'} className="hk-form" error={error} onClose={desk.back} footer={id
    ? <Feet ask={`Xoá ${lower(title)}? Lịch xoay vòng của việc này mất theo.`} onRemove={() => desk.save({ home: [{ id, deleted: true }] }, `Đã xoá ${lower(title)}.`)}><button type="button" className="tq-main" onClick={save}>Lưu</button></Feet>
    : <><Close onClick={desk.back}>Huỷ</Close><button type="button" className="tq-main" onClick={save}><Check size={19} strokeWidth={2.5} aria-hidden="true" />Lưu</button></>}>
    <Field label="Việc gì" className="tq-field-name"><input maxLength={60} value={form.title} placeholder="Rửa chén, tưới cây" onChange={event => set({ title: event.target.value })} /></Field>
    <div className="hk-fill"><p className="hk-label">Chọn hình</p><div className="px-looks" role="group" aria-label="Chọn hình">{CHORE_ORDER.map(art => <button type="button" key={art} aria-pressed={artOf(form) === art} onClick={() => set({ art })}><ArtTile name={CHORES[art].art} tone={CHORES[art].tone} size={60} /><small>{CHORES[art].name}</small></button>)}</div></div>
    <Options label="Bao lâu một lần" options={REPEATS} value={form.repeat} onPick={repeat => set({ repeat })} />
    {house.people.length > 1 && <People desk={desk} label="Ai cùng làm" value={form.people} onPick={toggle} />}
    {form.people.length > 1 && <Options label={id ? 'Đang tới lượt ai' : 'Ai làm trước, rồi xoay vòng'} options={form.people.map(name => [name, called(house, name)] as const)} value={form.first} onPick={first => set({ first })} />}
    <Options label={id ? 'Lượt này hẹn hôm nào' : 'Bắt đầu hôm nào'} options={shown} value={form.due} onPick={due => set({ due })} />
  </Panel>;
}
