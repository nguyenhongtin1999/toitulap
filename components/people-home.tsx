'use client';
// Hai phần đầu của trang Liên lạc. Mọi người: thẻ hỏi thăm từng người tới lượt, lưới vòng nhịp, vài ngày sắp tới.
// Ngày quan trọng: đếm ngược tới dịp gần nhất rồi cả năm xếp theo tháng. Cách tính và câu chữ ở lib/people-look.ts.
// Kiểu dáng ở app/people-bento.css (ScreenBench · Color Bento, MIT © 2026 ScreenBench).
import { useMemo, useRef, useState, type MouseEvent } from 'react';
import { Check, ChevronRight, Gift, MessageCircle, Plus, Search } from 'lucide-react';
import { Head, More, Row, Title, order } from './bento-parts';
import { HabitArticlePanel } from './habit-parts';
import { ArticleLink } from './life-article';
import { Art, ArtTile, CallButton, DateRow, Ring, TopCard, WriteButton, tick, type Desk } from './people-parts';
import { giftViews } from '../lib/circle';
import type { Person } from '../lib/life-spaces';
import type { DateView } from '../lib/people';
import { DATE_LABELS } from '../lib/people';
import { DATE_LOOK, RELATION_LOOK, byMonth, byTurn, callName, dateWords, giftFor, leftWords, rhythmText, turnText, units, upper } from '../lib/people-look';

/** Mở biểu mẫu quà đã điền sẵn người và dịp. */
export const planGift = (desk: Desk, { date, person, next }: DateView) => desk.open({ kind: 'gift-form', id: null, start: { recipient: person ?? '', personId: date.personId, occasion: date.title, occasionDate: next } });

// ---------------------------------------------------------------- Mọi người
const STARTERS: readonly [string, Person['relation'], number][] = [['Mẹ', 'family', 7], ['Ba', 'family', 14], ['Bạn thân', 'friend', 14], ['Ông bà', 'family', 30]];
const MANY = 24;

function TurnCard({ desk }: { desk: Desk }) {
  const sorted = byTurn(desk.people), due = sorted.filter(view => view.due), [at, setAt] = useState(0), last = useRef(0);
  const i = due.length ? at % due.length : 0, view = due[i] ?? sorted.find(v => v.person.cycleDays);
  if (!view) return <TopCard tone="violet" tag="Chưa đặt nhịp" title="Bao lâu hỏi thăm một lần?" text="Chọn nhịp cho từng người, tới lượt app nhắc bạn." art="phone" action={<button type="button" className="tq-main" onClick={() => desk.open({ kind: 'person-form', id: sorted[0]!.id })}>Đặt cho {callName(sorted[0]!.person.name)}</button>} />;
  // Ghi xong thì thẻ sang người kế tiếp ngay, nên chạm hai lần liền tay chỉ tính lần đầu.
  const done = (event: MouseEvent) => { if (event.timeStamp - last.current < 700) return; last.current = event.timeStamp; tick(desk, view); };
  return <TopCard tone="violet" art="phone"
    tag={due.length > 1 ? <button type="button" className="tq-tag px-next" aria-label={`Tới lượt, ${i + 1} trên ${due.length}. Xem người kế tiếp`} onClick={() => setAt((i + 1) % due.length)}>Tới lượt, {i + 1} trên {due.length}<ChevronRight size={16} strokeWidth={3} aria-hidden="true" /></button> : due.length ? 'Tới lượt' : 'Đúng nhịp'}
    title={`${due.length ? 'Hỏi thăm' : 'Kế tiếp là'} ${callName(view.person.name)}`}
    text={`${!view.due ? `${turnText(view)} tới lượt` : view.last === null ? 'Chưa ghi lần nào' : `${units(`${view.daysSince} ngày`)} rồi`}, ${rhythmText(view.person.cycleDays)}.`}
    acts={<><CallButton view={view} desk={desk} /><WriteButton view={view} desk={desk} /><button type="button" className="hk-round" aria-label={`Ghi đã liên lạc với ${view.person.name}`} onClick={done}><Check size={21} strokeWidth={2.6} aria-hidden="true" /></button></>} />;
}

export function PeoplePart({ desk, onDates }: { desk: Desk; onDates: () => void }) {
  const { people, dates } = desk, due = people.filter(view => view.due).length;
  // Thứ tự các vòng giữ yên trong lúc đang xem: ghi xong thì thấy vòng của người đó đầy lại ngay tại chỗ, không nhảy đi đâu.
  const [ids, setIds] = useState(() => byTurn(people).map(view => view.id)), [all, setAll] = useState(false), fresh = people.filter(view => !ids.includes(view.id)).map(view => view.id);
  if (fresh.length) setIds([...fresh, ...ids]);
  if (!people.length) return <>
    <Head note="Chưa có ai trong danh bạ" title="Liên lạc" />
    <TopCard tone="violet" tag="Bắt đầu" title="Thêm người bạn muốn giữ liên lạc" text="Chọn bao lâu hỏi thăm một lần. Tới lượt, app nhắc bạn." art="phone" action={<button type="button" className="tq-main" onClick={() => desk.open({ kind: 'person-form', id: null })}><Plus size={19} strokeWidth={2.4} aria-hidden="true" />Thêm người đầu tiên</button>} />
    <Title>Bắt đầu với ai?</Title>
    <ul className="tq-list">{STARTERS.map(([name, relation, cycleDays], i) => <Row key={name} i={i} picture={<ArtTile name={RELATION_LOOK[relation].art} tone={RELATION_LOOK[relation].tone} />} title={name} note={`Hỏi thăm ${rhythmText(cycleDays).slice(4)}`} side={<em className="px-add">Thêm</em>} onClick={() => desk.open({ kind: 'person-form', id: null, start: { name, relation, cycleDays } })} />)}</ul>
    <Quiet />
  </>;
  const rings = [...fresh, ...ids].flatMap(id => people.find(view => view.id === id) ?? []), shown = all || rings.length <= MANY ? rings : rings.slice(0, MANY - 4);
  return <>
    <Head note={due ? units(`${due} người tới lượt hỏi thăm`) : people.some(view => view.person.cycleDays) ? 'Ai cũng đúng nhịp' : units(`${people.length} người trong danh bạ`)} title="Liên lạc" side={<button type="button" className="hk-round" aria-label="Tìm người, ngày, món đồ" onClick={() => desk.open({ kind: 'search' })}><Search size={21} strokeWidth={2.3} aria-hidden="true" /></button>} />
    <TurnCard desk={desk} />
    <section className="tq-card"><header><div><h3>Nhịp của mọi người</h3><p>Vòng vơi dần theo ngày, liên lạc xong thì đầy lại</p></div></header>
      <ul className="px-rings">{shown.map((view, i) => <li key={view.id} style={order(Math.min(i, 12))}><button type="button" onClick={() => desk.open({ kind: 'person', id: view.id })}><Ring view={view} tone={desk.toneOf(view.id)} /><strong>{view.person.name}</strong><small data-due={view.due || undefined}>{turnText(view)}</small></button></li>)}</ul>
      {shown.length < rings.length && <button type="button" className="tq-soft hk-wide px-rest" onClick={() => setAll(true)}>Xem đủ {units(`${rings.length} người`)}</button>}
    </section>
    {dates.length > 0 && <><Title side={<More onClick={onDates} label="Xem hết ngày quan trọng">Xem hết</More>}>Ngày sắp tới</Title>
      <ul className="px-dips">{dates.slice(0, 5).map((view, i) => { const look = DATE_LOOK[view.date.kind]; return <li key={view.id} style={order(i)}><button type="button" data-tone={look.tone} onClick={() => desk.open({ kind: 'date', id: view.id })}><Art name={look.art} size={108} /><strong>{view.date.title}</strong><small>{leftWords(view.daysLeft)}</small></button></li>; })}</ul></>}
    <Quiet />
  </>;
}
const Quiet = () => <p className="tq-note">App nhắc khi tới lượt, không tự gọi hay nhắn cho ai.</p>;

// ---------------------------------------------------------------- Ngày quan trọng
export function DatesPart({ desk }: { desk: Desk }) {
  const { dates, items, today } = desk, [near, ...rest] = dates, gifts = useMemo(() => giftViews(items, today), [items, today]);
  const ready = near && giftFor(near, gifts), wish = near?.date.kind === 'birthday' && !near.daysLeft && desk.people.some(view => view.id === near.date.personId);
  return <>
    <Head note={near ? units(`${dates.length} dịp trong năm`) : 'Chưa có ngày nào'} title="Ngày quan trọng" />
    {near ? <TopCard tone={DATE_LOOK[near.date.kind].tone} art={DATE_LOOK[near.date.kind].art} tag={DATE_LABELS[near.date.kind]} big={<p className="px-days" data-word={!near.daysLeft || undefined}><strong>{near.daysLeft || 'Hôm nay'}</strong>{near.daysLeft ? ' ngày nữa' : ''}</p>} title={near.date.title} text={upper(dateWords(near))}
      acts={<>{wish ? <button type="button" className="tq-main" onClick={() => desk.open({ kind: 'write', about: 'date', id: near.id })}><MessageCircle size={19} strokeWidth={2.3} aria-hidden="true" />Gửi lời chúc</button> : near.date.kind !== 'memorial' && <button type="button" className="tq-main" onClick={() => ready ? desk.open({ kind: 'gift', id: ready.id }) : planGift(desk, near)}><Gift size={19} strokeWidth={2.3} aria-hidden="true" />{ready ? 'Xem quà' : 'Chuẩn bị quà'}</button>}<button type="button" className="tq-soft" onClick={() => desk.open({ kind: 'date', id: near.id })}>Xem</button></>} />
      : <TopCard tone="pink" tag="Bắt đầu" title="Sinh nhật, ngày giỗ, kỷ niệm" text="Ghi được cả ngày âm lịch, mỗi năm app tự đổi ra ngày dương." art="cake" action={<button type="button" className="tq-main" onClick={() => desk.open({ kind: 'date-form', id: null })}><Plus size={19} strokeWidth={2.4} aria-hidden="true" />Thêm một ngày</button>} />}
    {byMonth(rest, today).map(month => <section key={month.key} aria-labelledby={`px-month-${month.key}`}><Title id={`px-month-${month.key}`}>{month.title}</Title><ul className="tq-list">{month.views.map((view, i) => <DateRow key={view.id} i={i} view={view} desk={desk} />)}</ul></section>)}
    <ArticleLink id="ngay-quan-trong" Panel={HabitArticlePanel} />
    <p className="tq-note">Ngày âm lịch đổi theo lịch Việt Nam. Giỗ ngày 30 rơi vào tháng thiếu thì tính ngày 29.</p>
  </>;
}
