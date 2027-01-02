'use client';
// Phần “Bài học”: việc tới hẹn nhìn lại ở đầu trang, những điều đã rút ra, mong và thực tế của từng quyết định, nhịp tổng kết tuần;
// bảng xem, ghi và sửa quyết định, thống kê theo chủ đề, tổng kết một tuần.
import { useState } from 'react';
import { Check, ChevronDown, Clock, Pencil, Plus, Quote, Star, Undo2 } from 'lucide-react';
import { Art, ArtTile, Chips, Close, Feet, Field, Head, Hero, More, Panel, Progress, Stars, Title, order, type Desk } from './memory-parts';
import { addDays } from '../lib/health-records';
import type { Decision } from '../lib/life-spaces';
import { compareOrder, dayMonth, fullDay, lessonTone, lessonsOf, lower, topicLook, units } from '../lib/memory-look';
import { DECISION_TOPICS, decisionChange, decisions, mondayOf, topicLabel, weekChange, weekToReview, weeks } from '../lib/reflect';
import { lessonFocus, weekRhythm } from '../lib/reflect-bento';
import { comma, decisionTopicStats } from '../lib/wellbeing-more';

type Choice = ReturnType<typeof decisions>['rows'][number];
type Week = ReturnType<typeof weeks>[number];
const SHOWN = 4, LATEST = 3;

export function LessonsPart({ desk, weekFirst }: { desk: Desk; weekFirst: boolean }) {
  const { items, today, open } = desk, book = decisions(items, today), reviews = weeks(items), rhythm = weekRhythm(reviews.map(w => w.monday), today);
  const lessons = lessonsOf(book.rows, reviews), choices = compareOrder(book.rows), [all, setAll] = useState(false), shown = all ? choices : choices.slice(0, Math.max(SHOWN, book.due.length));
  const focus = lessonFocus(book.due, weekToReview(items, today), weekFirst), stats = decisionTopicStats(items);
  return <>
    <Head note={book.rows.length || reviews.length ? units(`${book.rows.length} quyết định, ${reviews.length} tuần đã tổng kết`) : 'Từ quyết định và từng tuần'} title="Bài học" />
    {focus?.kind === 'decision' ? <Hero tone="blue" tag="Tới hẹn nhìn lại" title={focus.item.d.title} text={`Ghi ngày ${fullDay(focus.item.decidedOn)}${focus.more ? `, thêm ${focus.more} quyết định tới hẹn` : ''}`} art={<Art name="signpost" size={172} />} action={<button type="button" className="tq-main" onClick={() => open({ kind: 'decision', id: focus.item.id })}><Undo2 size={19} strokeWidth={2.4} aria-hidden="true" />Nhìn lại</button>} />
      : focus?.kind === 'week' ? <Hero tone="blue" tag={focus.monday === mondayOf(today) ? 'Cuối tuần' : 'Tuần trước'} title={`Tổng kết tuần ${dayMonth(focus.monday)}`} text="Năm phút: ba điều làm tốt, một điều chưa tốt, một bài học." art={<Art name="journal" size={172} />} action={<button type="button" className="tq-main" onClick={() => open({ kind: 'week', monday: focus.monday })}><Pencil size={18} strokeWidth={2.4} aria-hidden="true" />Viết tổng kết</button>} />
      : <Hero tone="blue" tag="Bài học" title="Mỗi quyết định là một bài học" text="Ghi mình chọn gì, vì sao, rồi hẹn ngày nhìn lại." art={<Art name="signpost" size={172} />} action={<button type="button" className="tq-main" onClick={() => open({ kind: 'decision-form', id: null })}><Plus size={20} strokeWidth={2.5} aria-hidden="true" />Ghi quyết định</button>} />}
    {lessons.length > 0 && <section aria-labelledby="hk-lessons"><Title id="hk-lessons">Điều mình rút ra</Title>
      <ul className="hk-quotes">{lessons.map((lesson, i) => <li key={lesson.key} style={order(Math.min(i, 8))}><button type="button" data-tone={lessonTone(i)} onClick={() => open(lesson.decision ? { kind: 'decision', id: lesson.decision } : { kind: 'week', monday: lesson.week! })}><Quote size={26} aria-hidden="true" /><strong data-long={lesson.text.length > 90 || undefined}>{lesson.text}</strong><small>{lesson.from}</small></button></li>)}</ul></section>}
    {choices.length > 0 && <section aria-labelledby="hk-compare"><Title id="hk-compare" side={stats.total >= 2 && <More onClick={() => open({ kind: 'topics' })}>{book.average !== null ? `Tự chấm ${comma(book.average)}/5` : 'Theo chủ đề'}</More>}>Mong và thực tế</Title>
      <ul className="hk-compares">{shown.map((choice, i) => <li key={choice.id} style={order(Math.min(i, 8))}><Compare choice={choice} onOpen={() => open({ kind: 'decision', id: choice.id })} /></li>)}</ul>
      {shown.length < choices.length && <button type="button" className="tq-plain hk-wide" onClick={() => setAll(true)}><ChevronDown size={19} strokeWidth={2.4} aria-hidden="true" />{units(`Xem thêm ${choices.length - shown.length} quyết định`)}</button>}</section>}
    <section className="tq-card"><header><div><h3>Tổng kết tuần</h3><p>{!reviews.length ? 'Cuối tuần dành năm phút ghi ba điều tốt, một điều chưa tốt, một bài học.' : rhythm.streak ? units(`${rhythm.streak} tuần liền, ${rhythm.doneCount} trên 8 tuần gần nhất`) : units(`${rhythm.doneCount} trên 8 tuần gần nhất`)}</p></div></header>
      <ul className="hk-rhythm">{rhythm.weeks.map((w, i) => <li key={w.monday} style={order(i)}><button type="button" data-done={w.done || undefined} data-now={w.current || undefined} aria-label={`Tuần ${dayMonth(w.monday)}: ${w.done ? 'đã tổng kết' : 'chưa tổng kết'}`} onClick={() => open({ kind: 'week', monday: w.monday })}><i>{w.done ? <Check size={18} strokeWidth={3} aria-hidden="true" /> : w.current && <Pencil size={15} strokeWidth={2.5} aria-hidden="true" />}</i><small>{w.current ? 'Nay' : dayMonth(w.monday)}</small></button></li>)}</ul></section>
    {reviews.length > 0 && <WeekList rows={reviews.slice(0, LATEST)} desk={desk} />}
    {reviews.length > LATEST && <button type="button" className="tq-plain hk-wide" onClick={() => open({ kind: 'weeks' })}>{units(`Xem cả ${reviews.length} tuần`)}</button>}
  </>;
}

/** Một quyết định: điều mình mong đứng cạnh điều đã xảy ra, dưới cùng là số sao tự chấm và bài học. */
function Compare({ choice: { d, due }, onOpen }: { choice: Choice; onOpen: () => void }) {
  const look = topicLook(d.topic), real = d.outcome || (d.reviewedOn ? 'Chưa ghi' : due ? 'Chuyện đã ra sao rồi?' : d.reviewOn ? `Hẹn nhìn lại ngày ${fullDay(d.reviewOn)}` : 'Chưa nhìn lại');
  return <button type="button" className="hk-compare" onClick={onOpen}>
    <span className="hk-compare-top"><ArtTile name={look.art} tone={look.tone} /><span><strong>{d.title}</strong><small>{d.decision}</small></span></span>
    <span className="hk-compare-pair"><span><small>Mình mong</small>{d.expected || 'Chưa ghi'}</span><span data-state={d.reviewedOn ? 'real' : due ? 'due' : 'wait'}><small>Thực tế</small>{real}</span></span>
    {due ? <span className="tq-mark hk-compare-go"><Pencil size={17} strokeWidth={2.5} aria-hidden="true" />Ghi lại kết quả</span> : (d.rating !== null || d.lesson) && <span className="hk-compare-end">{d.rating !== null && <Stars value={d.rating} />}{d.lesson && <b>{d.lesson}</b>}</span>}
  </button>;
}
const WeekList = ({ rows, desk }: { rows: readonly Week[]; desk: Desk }) => <ul className="tq-list">{rows.map(({ id, monday, review }, i) => { const lines = review.good.length ? review.good : [review.notGood || review.nextFocus].filter(Boolean), title = review.lesson || lines[0]!; return <li key={id} className="tq-row" style={order(Math.min(i, 9))}><button type="button" className="tq-idea" onClick={() => desk.open({ kind: 'week', monday })}><span className="hk-day" aria-label={`Tuần ${dayMonth(monday)}`}><b>{Number(monday.slice(8))}</b>tháng {Number(monday.slice(5, 7))}</span><span><strong>{title}</strong><small>{lines.filter(line => line !== title).map((line, n) => n ? lower(line) : line).join(', ')}</small></span></button></li>; })}</ul>;
export const WeeksPanel = ({ desk }: { desk: Desk }) => { const rows = weeks(desk.items); return <Panel title="Các tuần đã tổng kết" onClose={desk.back} footer={<Close onClick={desk.back} />}><WeekList rows={rows} desk={desk} /></Panel>; };

// ---------------------------------------------------------------- Xem và nhìn lại một quyết định
export function DecisionPanel({ id, desk }: { id: string; desk: Desk }) {
  const choice = decisions(desk.items, desk.today).rows.find(r => r.id === id);
  return choice ? <DecisionView key={id} choice={choice} desk={desk} /> : null;
}
function DecisionView({ choice, desk }: { choice: Choice; desk: Desk }) {
  const { id, d, decidedOn, due } = choice, look = topicLook(d.topic), [back, put] = useState({ outcome: d.outcome, rating: d.rating, lesson: d.lesson }), [early, setEarly] = useState(false), [error, setError] = useState(''), setBack = (next: typeof back) => { put(next); setError(''); }, reviewing = due || !!d.reviewedOn || early;
  const save = () => {
    const outcome = back.outcome.trim(), lesson = back.lesson.trim(), filled = !!outcome || !!lesson || back.rating !== null;
    // Chưa ghi gì thì chưa tính là đã nhìn lại; xoá hết những gì đã ghi thì trở về chưa nhìn lại.
    if (!filled && !d.reviewedOn) { setError('Ghi chuyện đã ra sao, chấm sao hoặc viết một bài học.'); return; }
    if (desk.apply([decisionChange(id, decidedOn, { ...d, outcome, rating: back.rating, lesson, reviewedOn: filled ? d.reviewedOn ?? desk.today : null })], 'Đã lưu quyết định.')) desk.back();
  };
  return <Panel title={d.title} tone={look.tone} cover={{ tag: due ? 'Tới hẹn nhìn lại' : d.reviewedOn ? `Nhìn lại ${fullDay(d.reviewedOn)}` : d.reviewOn ? `Hẹn ${fullDay(d.reviewOn)}` : 'Chưa hẹn ngày', note: `${topicLabel(d.topic)}, ngày ${fullDay(decidedOn)}`, art: <Art name={look.art} size={116} /> }} className="hk-form" error={error} onClose={desk.back}
    footer={<Feet ask="Xoá quyết định này? Xoá rồi không lấy lại được." onRemove={() => { if (desk.apply([{ id, deleted: true }], 'Đã xoá.')) desk.back(); }}>{reviewing ? <button type="button" className="tq-main" onClick={save}>Lưu</button> : <button type="button" className="tq-main" onClick={desk.back}>Đóng</button>}</Feet>}>
    <div className="hk-choice"><dl>{([['Mình chọn', d.decision], ['Vì sao', d.reason], ['Mình mong', d.expected]] as const).filter(([, text]) => text).map(([label, text]) => <div key={label}><dt>{label}</dt><dd>{text}</dd></div>)}</dl><button type="button" className="tq-soft tq-small" onClick={() => desk.open({ kind: 'decision-form', id })}><Pencil size={16} strokeWidth={2.4} aria-hidden="true" />Sửa</button></div>
    {reviewing ? <>
      <Field label="Thực tế đã ra sao"><textarea rows={2} maxLength={600} value={back.outcome} placeholder="Chuyện diễn ra như thế nào" onChange={event => setBack({ ...back, outcome: event.target.value })} /></Field>
      <div><p className="hk-label" id="hk-rate">Lựa chọn này đúng tới đâu</p><div className="hk-rate" role="group" aria-labelledby="hk-rate">{[1, 2, 3, 4, 5].map(n => <button type="button" key={n} aria-label={`${n} sao`} aria-pressed={back.rating === n} data-on={n <= (back.rating ?? 0) || undefined} onClick={() => setBack({ ...back, rating: back.rating === n ? null : n })}><Star size={31} strokeWidth={1.9} aria-hidden="true" /></button>)}</div></div>
      <Field label="Bài học"><textarea rows={2} maxLength={400} value={back.lesson} placeholder="Lần sau mình sẽ" onChange={event => setBack({ ...back, lesson: event.target.value })} /></Field>
    </> : <><p className="tq-line"><Clock size={21} aria-hidden="true" /><span>{d.reviewOn ? `Tới ngày ${fullDay(d.reviewOn)} trang này sẽ nhắc bạn ghi lại kết quả và bài học.` : 'Chưa hẹn ngày nhìn lại. Chạm Sửa để chọn ngày.'}</span></p><button type="button" className="tq-soft tq-full" onClick={() => setEarly(true)}>Nhìn lại ngay bây giờ</button></>}
  </Panel>;
}

// ---------------------------------------------------------------- Ghi và sửa quyết định
type DecisionForm = Pick<Decision, 'title' | 'topic' | 'decision' | 'reason' | 'expected'> & { decidedOn: string; reviewOn: string };
const WAITS: [number, string][] = [[30, '1 tháng'], [90, '3 tháng'], [180, '6 tháng'], [365, '1 năm']];
export function DecisionFormPanel({ id, desk }: { id: string | null; desk: Desk }) {
  const old = id ? decisions(desk.items, desk.today).rows.find(r => r.id === id) : undefined, [error, setError] = useState('');
  const [form, setForm] = useState<DecisionForm>(() => old ? { ...old.d, decidedOn: old.decidedOn, reviewOn: old.d.reviewOn ?? '' } : { title: '', topic: 'work', decision: '', reason: '', expected: '', decidedOn: desk.today, reviewOn: addDays(desk.today, 90) });
  const set = (part: Partial<DecisionForm>) => { setForm(f => ({ ...f, ...part })); setError(''); };
  const save = () => {
    const title = form.title.trim(), decision = form.decision.trim();
    if (!title || !decision) { setError('Ghi vấn đề và lựa chọn của bạn.'); return; }
    if (form.reviewOn && form.reviewOn <= form.decidedOn) { setError('Ngày nhìn lại phải sau ngày quyết định.'); return; }
    const kept = old?.d ?? { reviewedOn: null, outcome: '', rating: null, lesson: '' };
    if (desk.apply([decisionChange(id, form.decidedOn, { title, topic: form.topic, decision, reason: form.reason.trim(), expected: form.expected.trim(), reviewOn: form.reviewOn || null, reviewedOn: kept.reviewedOn, outcome: kept.outcome, rating: kept.rating, lesson: kept.lesson })], 'Đã lưu quyết định.')) desk.back();
  };
  return <Panel title={id ? 'Sửa quyết định' : 'Ghi một quyết định'} className="hk-form" picture={<ArtTile name="signpost" tone="blue" large />} error={error} onClose={desk.back} footer={<><Close onClick={desk.back}>Huỷ</Close><button type="button" className="tq-main" onClick={save}>{id ? 'Lưu' : 'Lưu quyết định'}</button></>}>
    <Field label="Mình đang phân vân chuyện gì" className="tq-field-name"><input maxLength={100} value={form.title} placeholder="Có nên chuyển việc không" onChange={event => set({ title: event.target.value })} /></Field>
    <div className="hk-fill"><p className="hk-label">Thuộc về</p><Chips label="Thuộc về">{DECISION_TOPICS.map(([key, label]) => <button type="button" key={key} aria-pressed={form.topic === key} onClick={() => set({ topic: key })}>{label}</button>)}</Chips></div>
    <Field label="Mình chọn"><textarea rows={2} maxLength={600} value={form.decision} onChange={event => set({ decision: event.target.value })} /></Field>
    <Field label="Vì sao"><textarea rows={2} maxLength={600} value={form.reason} onChange={event => set({ reason: event.target.value })} /></Field>
    <Field label="Mình mong điều gì sẽ xảy ra"><textarea rows={2} maxLength={400} value={form.expected} onChange={event => set({ expected: event.target.value })} /></Field>
    <div className="hk-fill"><p className="hk-label" id="hk-look-back">Hẹn nhìn lại</p><div className="tq-picks" role="group" aria-labelledby="hk-look-back">{WAITS.map(([days, label]) => <button type="button" key={days} aria-pressed={form.reviewOn === addDays(form.decidedOn, days)} onClick={() => set({ reviewOn: form.reviewOn === addDays(form.decidedOn, days) ? '' : addDays(form.decidedOn, days) })}>{label}</button>)}</div>
      <div className="tq-pair"><Field label="Ngày quyết định"><input type="date" max={desk.today} value={form.decidedOn} onChange={event => set({ decidedOn: event.target.value || desk.today })} /></Field><Field label="Ngày nhìn lại"><input type="date" value={form.reviewOn} onChange={event => set({ reviewOn: event.target.value })} /></Field></div></div>
  </Panel>;
}

// ---------------------------------------------------------------- Mình quyết khéo ở mảng nào
export function TopicsPanel({ desk }: { desk: Desk }) {
  const stats = decisionTopicStats(desk.items), top = Math.max(1, ...stats.topics.map(t => t.count)), { best, weakest } = stats;
  return <Panel title="Quyết định theo chủ đề" onClose={desk.back} footer={<Close onClick={desk.back} />}>
    <ul className="hk-topics">{stats.topics.map((t, i) => { const look = topicLook(t.key); return <li key={t.key} style={order(i)}><ArtTile name={look.art} tone={look.tone} /><div><p><strong>{t.label}</strong><span>{t.average !== null ? <><Star size={15} aria-hidden="true" />{comma(t.average)}</> : 'Chưa chấm'}</span></p><Progress percent={t.count / top * 100} tone={look.tone} /><small>{units(`${t.count} quyết định`)}, {t.reviewed ? `${t.reviewed} đã nhìn lại` : 'chưa nhìn lại'}</small></div></li>; })}</ul>
    <p className="tq-say">{best && weakest && best.key !== weakest.key ? `Bạn tự chấm cao nhất các quyết định về ${lower(best.label)} (${comma(best.average!)}/5), thấp nhất về ${lower(weakest.label)} (${comma(weakest.average!)}/5). Lần tới với ${lower(weakest.label)}, thử đọc lại bài học cũ trước khi chọn.` : `${units(`${stats.total} quyết định`)} ở ${stats.topicCount} chủ đề. Nhìn lại và tự chấm từ 2 quyết định mỗi chủ đề để thấy mình quyết khéo ở mảng nào.`}</p>
  </Panel>;
}

// ---------------------------------------------------------------- Tổng kết một tuần
const GOOD = ['Một việc mình đã làm được', 'Một việc nữa', 'Và một việc nữa'];
export function WeekPanel({ monday, desk }: { monday: string; desk: Desk }) {
  const old = weeks(desk.items).find(w => w.monday === monday)?.review, [error, setError] = useState('');
  const [form, setForm] = useState(() => ({ good: [...(old?.good ?? []), '', '', ''].slice(0, 3), notGood: old?.notGood ?? '', lesson: old?.lesson ?? '', nextFocus: old?.nextFocus ?? '' }));
  const set = (part: Partial<typeof form>) => { setForm(f => ({ ...f, ...part })); setError(''); };
  const save = () => {
    const review = { good: form.good.map(text => text.trim()).filter(Boolean), notGood: form.notGood.trim(), lesson: form.lesson.trim(), nextFocus: form.nextFocus.trim() };
    if (!review.good.length && !review.notGood && !review.lesson && !review.nextFocus) { setError('Ghi ít nhất một dòng.'); return; }
    if (desk.apply([weekChange(monday, review)], 'Đã lưu tổng kết tuần.')) desk.back();
  };
  return <Panel title={`Tuần ${dayMonth(monday)} tới ${dayMonth(addDays(monday, 6))}`} className="hk-form" error={error} onClose={desk.back} footer={<><Close onClick={desk.back}>Huỷ</Close><button type="button" className="tq-main" onClick={save}>Lưu</button></>}>
    <fieldset className="hk-goods"><legend>Ba điều làm tốt</legend>{form.good.map((text, i) => <label key={i}><i aria-hidden="true">{text.trim() ? <Check size={15} strokeWidth={3} /> : i + 1}</i><input aria-label={`Điều làm tốt ${i + 1}`} maxLength={200} value={text} placeholder={GOOD[i]} onChange={event => set({ good: form.good.map((x, j) => j === i ? event.target.value : x) })} /></label>)}</fieldset>
    <Field label="Một điều chưa tốt"><textarea rows={1} maxLength={300} value={form.notGood} onChange={event => set({ notGood: event.target.value })} /></Field>
    <Field label="Bài học"><textarea rows={2} maxLength={300} value={form.lesson} onChange={event => set({ lesson: event.target.value })} /></Field>
    <Field label="Trọng tâm tuần sau"><textarea rows={1} maxLength={300} value={form.nextFocus} onChange={event => set({ nextFocus: event.target.value })} /></Field>
  </Panel>;
}
