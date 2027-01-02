'use client';
// Phần “Thư”: hòm thư 3D ở đầu trang, những phong bì đang khoá chờ tới ngày mở, thư đã đọc; bảng đọc thư, xem thư đang khoá và viết thư.
import { useState } from 'react';
import { Lock, MailOpen, Pencil } from 'lucide-react';
import { Art, ArtTile, Close, Feet, Field, Head, Hero, Panel, Progress, Row, Title, long, order, type Desk } from './memory-parts';
import { addDays } from '../lib/health-records';
import { fullDay, letterTone, timeLeft, units } from '../lib/memory-look';
import { letterChange, letters } from '../lib/reflect';
import { letterJourney } from '../lib/reflect-bento';

type Mail = ReturnType<typeof letters>['ready'][number];
/** Mở thư tới ngày: đánh dấu đã đọc rồi mở bảng đọc. */
const openLetter = (mail: Mail, desk: Desk) => { if (desk.apply([letterChange(mail.id, mail.writtenOn, { ...mail.letter, opened: true })])) desk.open({ kind: 'letter', id: mail.id }); };

export function LettersPart({ desk }: { desk: Desk }) {
  const { ready, sealed, opened } = letters(desk.items, desk.today), first = ready[0], write = () => desk.open({ kind: 'letter-form' });
  return <>
    <Head note={ready.length ? units(`${ready.length} thư`) + ' tới ngày mở' : 'Gửi mình của mai sau'} title="Thư tương lai" />
    {first ? <Hero tone="sun" tag="Tới ngày mở" title={first.letter.title} text={`Bạn viết ngày ${fullDay(first.writtenOn)}`} art={<Art name="mailbox" size={172} />} action={<button type="button" className="tq-main" onClick={() => openLetter(first, desk)}><MailOpen size={19} strokeWidth={2.3} aria-hidden="true" />Mở thư</button>} />
      : <Hero tone="sun" tag={sealed.length ? units(`${sealed.length} thư`) + ' đang khoá' : 'Thư tương lai'} title="Viết cho mình của mai sau" text="Điều đang lo, điều đang mong. Tới ngày hẹn mới mở được." art={<Art name="mailbox" size={172} />} action={<button type="button" className="tq-main" onClick={write}><Pencil size={18} strokeWidth={2.4} aria-hidden="true" />Viết thư</button>} />}
    {ready.length > 1 && <ul className="tq-list" aria-label="Thư tới ngày mở khác">{ready.slice(1).map((mail, i) => <Row key={mail.id} i={i} picture={<ArtTile name="letter" tone={letterTone(i)} />} title={mail.letter.title} note={`Viết ngày ${fullDay(mail.writtenOn)}`} side={<span className="tq-mark">Mở</span>} onClick={() => openLetter(mail, desk)} />)}</ul>}
    {sealed.length > 0 && <section aria-labelledby="hk-mail"><Title id="hk-mail">Bưu thiếp đang trên đường</Title>
      <ul className="hk-mails">{sealed.map((mail, i) => { const left = timeLeft(mail.daysLeft); return <li key={mail.id} style={order(Math.min(i, 8))}><button type="button" className="hk-mail" data-tone={letterTone(i)} onClick={() => desk.open({ kind: 'sealed', id: mail.id })}><i aria-hidden="true"><Lock size={19} strokeWidth={2.5} /></i><span><strong>{mail.letter.title}</strong><small>Mở ngày {fullDay(mail.letter.openOn)}</small></span><em><b>{left.value}</b>{left.unit}</em></button></li>; })}</ul></section>}
    {opened.length > 0 && <section aria-labelledby="hk-opened"><Title id="hk-opened">Đã đọc</Title><ul className="tq-list">{opened.map((mail, i) => <Row key={mail.id} i={Math.min(i, 9)} picture={<ArtTile name="letter-open" tone="lilac" />} title={mail.letter.title} note={`Viết ${fullDay(mail.writtenOn)}, mở ${fullDay(mail.letter.openOn)}`} onClick={() => desk.open({ kind: 'letter', id: mail.id })} />)}</ul></section>}
    <p className="tq-note">Thư khoá trong app tới đúng ngày mở. Đây là thư cho chính bạn, không gửi cho ai.</p>
  </>;
}

export function LetterPanel({ id, desk }: { id: string; desk: Desk }) {
  const { ready, opened } = letters(desk.items, desk.today), mail = [...ready, ...opened].find(l => l.id === id);
  if (!mail) return null;
  return <Panel title={mail.letter.title} className="hk-letter" onClose={desk.back} top={<div className="hk-letter-top"><Art name="letter-open" size={84} /><p>Bạn viết ngày {fullDay(mail.writtenOn)}</p></div>}
    footer={<Feet ask="Xoá thư này? Xoá rồi không lấy lại được." onRemove={() => { if (desk.apply([{ id, deleted: true }], 'Đã xoá thư.')) desk.back(); }}><button type="button" className="tq-main" onClick={() => desk.open({ kind: 'letter-form' })}><Pencil size={18} strokeWidth={2.4} aria-hidden="true" />Viết cho năm sau</button></Feet>}>
    <article className="hk-read"><h4 data-long={long(mail.letter.title)}>{mail.letter.title}</h4><p className="hk-story">{mail.letter.body}</p><p className="hk-sign">Mình của năm {mail.writtenOn.slice(0, 4)}</p></article>
  </Panel>;
}

export function SealedPanel({ id, desk }: { id: string; desk: Desk }) {
  const { sealed } = letters(desk.items, desk.today), at = sealed.findIndex(l => l.id === id), mail = sealed[at];
  if (!mail) return null;
  const tone = letterTone(at);
  return <Panel title={mail.letter.title} tone={tone} cover={{ tag: 'Thư đang khoá', note: `Mở ngày ${fullDay(mail.letter.openOn)}`, art: <Art name="letter" size={116} /> }} onClose={desk.back} footer={<button type="button" className="tq-main" onClick={desk.back}>Đã hiểu</button>}>
    <p className="hk-days"><strong>{mail.daysLeft.toLocaleString('vi-VN')}</strong> ngày nữa</p>
    <div><Progress percent={Math.max(3, letterJourney(mail.writtenOn, mail.letter.openOn, desk.today))} tone={tone} large /><p className="hk-ends"><span>Viết {fullDay(mail.writtenOn)}</span><span>Mở {fullDay(mail.letter.openOn)}</span></p></div>
    <p className="tq-say">Thư chỉ mở được khi tới ngày. Lúc đó trang Ký ức và trang Hôm nay sẽ nhắc bạn.</p>
  </Panel>;
}

const WAITS: [number, string][] = [[30, '1 tháng'], [180, '6 tháng'], [365, '1 năm'], [1095, '3 năm']];
export function LetterFormPanel({ desk }: { desk: Desk }) {
  const { today } = desk, [title, setTitle] = useState(''), [body, setBody] = useState(''), [openOn, setOpenOn] = useState(addDays(today, 365)), [error, setError] = useState('');
  const save = () => {
    const letter = { title: title.trim(), body: body.trim(), openOn, opened: false };
    if (!letter.title || !letter.body) { setError('Đặt tiêu đề và viết vài dòng.'); return; }
    if (!openOn || openOn <= today) { setError('Ngày mở phải sau hôm nay.'); return; }
    if (desk.apply([letterChange(null, today, letter)], `Đã khoá thư tới ngày ${fullDay(openOn)}.`)) desk.back();
  };
  return <Panel title="Viết cho mình của mai sau" className="hk-form" picture={<ArtTile name="letter" tone="violet" large />} error={error} onClose={desk.back} footer={<><Close onClick={desk.back}>Huỷ</Close><button type="button" className="tq-main" onClick={save}><Lock size={18} strokeWidth={2.5} aria-hidden="true" />Khoá thư</button></>}>
    <Field label="Tiêu đề, hiện ra lúc thư còn khoá" className="tq-field-name"><input maxLength={100} value={title} placeholder="Gửi mình năm 25 tuổi" onChange={event => { setTitle(event.target.value); setError(''); }} /></Field>
    <Field label="Thư"><textarea rows={6} maxLength={6000} value={body} placeholder="Bây giờ mình đang" onChange={event => { setBody(event.target.value); setError(''); }} /></Field>
    <div className="hk-fill"><p className="hk-label" id="hk-wait">Mở vào lúc nào</p><div className="tq-picks" role="group" aria-labelledby="hk-wait">{WAITS.map(([days, label]) => <button type="button" key={days} aria-pressed={openOn === addDays(today, days)} onClick={() => { setOpenOn(addDays(today, days)); setError(''); }}>{label}</button>)}</div>
      <label className="tq-field"><input type="date" aria-label="Ngày mở" min={addDays(today, 1)} value={openOn} onChange={event => { setOpenOn(event.target.value); setError(''); }} /></label></div>
    <p className="tq-note">Sau khi khoá, bạn không đọc lại được cho tới ngày mở.</p>
  </Panel>;
}
