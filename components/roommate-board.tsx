'use client';
// Bảng phân công của phần Việc nhà trong trang Ở ghép: mỗi việc một hàng, mỗi ngày một cột, mỗi lượt một chấm mang màu của người làm.
// Lùi từng tuần để xem lại, chạm một tên thì chỉ còn lượt của người đó, và mở được lịch cả tháng của từng người.
// Cách tính ở lib/shared-home-board.ts, kiểu dáng ở app/roommate-bento.css (ScreenBench · Color Bento, MIT © 2026 ScreenBench).
import { useId, useLayoutEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import { Check, ChevronLeft, ChevronRight, MessageCircle } from 'lucide-react';
import { Close } from './bento-parts';
import { Art, ArtTile, Panel, type Desk } from './roommate-parts';
import { sameName, seatOf, turnsDone, type House, type TurnSlot } from '../lib/shared-home';
import { boardPeople, boardRows, monthName, monthOf, monthRange, personMonth, shiftMonth, weekDays, weekRange, type BoardRow } from '../lib/shared-home-board';
import { CHORES, aheadNote, aheadSay, called, calledLow, dayMonth, daySay, letterOf, lower, personLook, shortChore, shortDay, shortName, slotSay, units, weekWords, whenWords } from '../lib/shared-home-look';
import { dayWords } from '../lib/bento-look';
import { WEEKDAY_SHORT, dayDiff } from '../lib/habits';

/** Màu của một người; người không còn trong nhóm thì để màu trung tính. */
const toneOf = (house: House, name: string) => seatOf(house, name) === null ? undefined : personLook(house, name).tone;
/** Chấm của một lượt: sắp tới là chữ cái trên màu đậm, đã làm là dấu kiểm trên màu nhạt. */
const Mark = ({ house, slot }: { house: House; slot: TurnSlot }) => <i className="og-mark" data-tone={toneOf(house, slot.who)} data-done={slot.done || undefined} data-late={slot.late || undefined} aria-hidden="true">{slot.done ? <Check size={16} strokeWidth={3.2} /> : letterOf(called(house, slot.who))}</i>;
type Step = { label: string; off: boolean; onClick: () => void };
const Arrow = ({ Icon, label, off, onClick }: Step & { Icon: typeof ChevronLeft }) => <button type="button" aria-label={label} disabled={off} onClick={onClick}><Icon size={20} strokeWidth={2.4} aria-hidden="true" /></button>;

export function TurnBoard({ desk }: { desk: Desk }) {
  const title = useId(), { home, house, turns, today, hour } = desk, [shift, setShift] = useState(0), [one, setOne] = useState<string | null>(null);
  const [from, until] = useMemo(() => weekRange(home, today), [home, today]), at = Math.max(from, Math.min(until, shift));
  const days = useMemo(() => weekDays(today, at), [today, at]), rows = useMemo(() => boardRows(home, turns, days, today), [home, turns, days, today]);
  const names = boardPeople(house, rows), only = names.find(name => one !== null && sameName(name, one)) ?? null, pick = (name: string) => setOne(only === name ? null : name), now = days.indexOf(today), done = only ? turnsDone(home, only, today) : 0;
  /** Một ô của bảng: cùng ngày có mấy người làm thì các chấm nhỏ lại và đứng chồng lên nhau; đang xem riêng một người thì lượt của người khác chỉ còn một điểm xám. */
  const cell = (slots: readonly TurnSlot[]) => {
    const mine = only ? slots.filter(slot => sameName(slot.who, only)).slice(-1) : slots.slice(-3);
    return slots.length > 0 && mine.length === 0 ? <i className="og-speck" /> : mine.map((slot, i) => <button type="button" key={i} className="og-slot" aria-label={slotSay(house, slot, today)} aria-pressed={only !== null} onClick={() => pick(names.find(name => sameName(name, slot.who))!)}><Mark house={house} slot={slot} /></button>);
  };
  const chore = (row: BoardRow) => { const face = <><Art name={CHORES[row.art].art} size={42} /><small>{shortChore(row.title)}</small></>; return row.open ? <button type="button" aria-label={row.title} onClick={() => desk.open({ kind: 'turn', id: row.id })}>{face}</button> : <span>{face}</span>; };
  return <section className="og-board" aria-labelledby={title}>
    <header><div><h3 id={title}>Bảng phân công</h3><p aria-live="polite">{dayMonth(days[0]!)} tới {dayMonth(days[6]!)}</p></div>
      <div className="og-week" role="group" aria-label="Chọn tuần"><Arrow Icon={ChevronLeft} label="Tuần trước" off={at <= from} onClick={() => setShift(at - 1)} /><button type="button" aria-label={at ? `${weekWords(at)}, chạm để về tuần này` : undefined} onClick={() => setShift(0)}>{weekWords(at)}</button><Arrow Icon={ChevronRight} label="Tuần sau" off={at >= until} onClick={() => setShift(at + 1)} /></div></header>
    <div className="og-table" role="table" aria-label="Việc nhà theo ngày">{now >= 0 && <i className="og-today" style={{ ['--at' as string]: now } as CSSProperties} aria-hidden="true" />}
      <div className="og-days" role="row"><span role="columnheader"><span className="life-sr-only">Việc</span></span>{days.map(day => <b key={day} role="columnheader" aria-label={dayWords(day, today)} aria-current={day === today ? 'date' : undefined}>{shortDay(day)}<small>{Number(day.slice(8))}</small></b>)}</div>
      {rows.map(row => <div key={row.id} className="og-chore" role="row"><div role="rowheader">{chore(row)}</div>{row.next && !only ? <p role="cell" aria-colspan={7}>{shortName(called(house, row.next.who))}, {lower(whenWords(dayDiff(today, row.next.day), row.next.day, hour))}</p> : row.cells.map((slots, i) => <div key={days[i]} role="cell" data-many={!only && slots.length > 1 || undefined}>{cell(slots)}</div>)}</div>)}
    </div>
    <div className="og-names" role="group" aria-label="Xem riêng một người">{names.map(name => <button type="button" key={name} aria-pressed={only === name} onClick={() => pick(name)}><i data-tone={toneOf(house, name)} aria-hidden="true" />{shortName(called(house, name))}</button>)}</div>
    {only && <button type="button" className="og-tally" onClick={() => desk.open({ kind: 'month', name: only })}><span>{done ? <><b>{units(`${done} lượt`)}</b> trong {units('30 ngày')} qua</> : 'Chưa có lượt nào xong'}</span><em>Cả tháng<ChevronRight size={17} strokeWidth={2.4} aria-hidden="true" /></em></button>}
  </section>;
}

// ---------------------------------------------------------------- Lịch tháng của từng người
export function MonthPanel({ name: first, desk }: { name: string; desk: Desk }) {
  const { home, house, turns, today, hour } = desk, [name, setName] = useState(first), [month, setMonth] = useState(monthOf(today)), [day, setDay] = useState<string | null>(null);
  const names = house.people.some(other => sameName(other, name)) ? house.people : [...house.people, name], [from, until] = monthRange(home, today), { cells, on, total, chores, next } = useMemo(() => personMonth(home, turns, name, month, today), [home, turns, name, month, today]);
  // Nhà đông thì hàng tên vuốt ngang: người đang xem luôn nằm trong tầm mắt.
  const strip = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => { const row = strip.current, on = row?.querySelector<HTMLElement>('[aria-pressed="true"]'); if (row && on) row.scrollLeft = on.offsetLeft - (row.clientWidth - on.offsetWidth) / 2; }, [name]);
  const go = (by: number) => { setMonth(shiftMonth(month, by)); setDay(null); }, me = sameName(name, house.me), thisMonth = monthOf(today), number = units(`tháng ${Number(month.slice(5))}`);
  // Lượt kế để soạn câu nhắn: tìm trong tháng này, rồi tới hai tháng nữa.
  const coming = useMemo(() => [0, 1, 2].map(by => personMonth(home, turns, name, shiftMonth(thisMonth, by), today).next).find(slots => slots.length) ?? [], [home, turns, name, thisMonth, today]);
  return <Panel title={`Lịch của ${calledLow(house, name)}`} tone={toneOf(house, name)} picture={<ArtTile name={personLook(house, name).art} tone={toneOf(house, name)} />} onClose={desk.back}
    footer={me || !coming.length ? <button type="button" className="tq-main" onClick={desk.back}>Đóng</button> : <><Close onClick={desk.back} /><button type="button" className="tq-main" onClick={() => desk.open({ kind: 'write', title: `Nhắn ${calledLow(house, name)}`, text: aheadNote(coming, today, hour) })}><MessageCircle size={18} strokeWidth={2.3} aria-hidden="true" />Nhắn {shortName(called(house, name))}</button></>}>
    {names.length > 1 && <div className="og-pick" ref={strip} role="group" aria-label="Xem lịch của ai">{names.map(other => <button type="button" key={other} aria-pressed={sameName(other, name)} onClick={() => { setName(other); setDay(null); }}>{shortName(called(house, other))}</button>)}</div>}
    <div className="og-month"><header><Arrow Icon={ChevronLeft} label="Tháng trước" off={month <= from} onClick={() => go(-1)} /><h4 aria-live="polite">{monthName(month)}</h4><Arrow Icon={ChevronRight} label="Tháng sau" off={month >= until} onClick={() => go(1)} /></header>
      <div>{WEEKDAY_SHORT.map(word => <b key={word} aria-hidden="true">{word}</b>)}{cells.map((at, i) => { if (!at) return <span key={i} />; const slots = on(at); return <button type="button" key={at} aria-label={`${dayWords(at, today)}${slots.length ? `, ${lower(daySay(house, name, slots))}` : ''}`} aria-pressed={day === at} aria-current={at === today ? 'date' : undefined} onClick={() => setDay(day === at ? null : at)}><small>{Number(at.slice(8))}</small>{slots.length > 0 && <Mark house={house} slot={slots.at(-1)!} />}</button>; })}</div></div>
    <div className="og-recap" aria-live="polite">{day ? <><p>{dayWords(day, today)}</p><strong>{daySay(house, name, on(day))}</strong></>
      : month >= thisMonth ? <><p>{month > thisMonth ? `Lượt đầu trong ${number}` : total ? units(`Đã xong ${total} lượt, lượt kế`) : 'Lượt kế'}</p><strong>{next.length ? aheadSay(next, today, hour) : 'Chưa tới lượt việc nào'}</strong></>
        : total ? <><p><b>{units(`${total} lượt`)}</b> đã xong trong {number}</p><ul>{chores.map(({ title, art, times }) => <li key={title}><Art name={CHORES[art].art} size={42} /><small>{units(`${times} lần`)}</small><span className="life-sr-only">{title}</span></li>)}</ul></>
          : <><p>{monthName(month)}</p><strong>{called(house, name)} chưa có lượt nào xong</strong></>}</div>
  </Panel>;
}
