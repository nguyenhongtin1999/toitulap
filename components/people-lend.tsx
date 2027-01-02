'use client';
// Phần Mượn của trang Liên lạc: món nào đang ở chỗ ai, thanh từ ngày cho mượn tới ngày hẹn, nhắn hỏi cho khéo, đánh dấu đã trả.
// Cách tính ở lib/circle.ts và lib/people-look.ts, kiểu dáng ở app/people-bento.css (ScreenBench · Color Bento, MIT © 2026 ScreenBench).
import { useMemo, useState } from 'react';
import { Check, MessageCircle, Pencil, Plus, Undo2 } from 'lucide-react';
import { Close, Feet, Field, Head, Panel, Progress, Row, Title, order } from './bento-parts';
import { Art, ArtTile, DayPick, Lines, PersonRow, Pill, Toggle, TopCard, WhoPick, percent, type Desk } from './people-parts';
import { lentChange, lentReturnChange, lentSummary, lentViews, type LentView } from '../lib/circle';
import { addDays } from '../lib/health-records';
import { lendForm, lendFormOf, readLendForm } from '../lib/people-forms';
import { askBacks, dayMonth, fullDay, itemArt, lentSpan, lentTone, lentWords, lower, units } from '../lib/people-look';

/** Từ ngày cho mượn tới ngày hẹn. Trễ hẹn thì phần đỏ là những ngày quá hẹn, mốc ngày hẹn nằm đúng chỗ trên thanh. */
function LentBar({ view, today }: { view: LentView; today: string }) {
  const span = lentSpan(view, today), from = `Mượn ${dayMonth(view.data.borrowedDate)}`;
  if (!span) return <p className="px-ends"><span>{from}</span><span>Chưa hẹn ngày trả</span></p>;
  const due = `Hẹn ${dayMonth(view.data.dueDate!)}`;
  return view.overdue ? <div><span className="px-late" style={percent('--due', span.due)} aria-hidden="true"><b /></span><p className="px-ends" data-late style={percent('--at', Math.min(66, Math.max(40, span.due)))}><span>{from}</span><span>{due}</span><span>Nay</span></p></div>
    : <div><Progress percent={span.done} tone={lentTone(view)} /><p className="px-ends"><span>{from}</span><span>{due}</span></p></div>;
}
const settle = (desk: Desk, view: LentView) => desk.save([lentReturnChange(view, desk.today)], `Đã nhận lại ${lower(view.data.itemName)}.`, true);
export const LentRow = ({ view, desk, i }: { view: LentView; desk: Desk; i?: number }) => <Row i={i} picture={<ArtTile name={itemArt(view.data.itemName)} tone={view.returned ? undefined : lentTone(view)} />} title={view.data.itemName} note={`${view.data.borrower}, ${lower(lentWords(view))}`} onClick={() => desk.open({ kind: 'lend', id: view.id })} />;

export function LendPart({ desk }: { desk: Desk }) {
  const { items, today } = desk, views = useMemo(() => lentViews(items, today), [items, today]), sum = lentSummary(views), [all, setAll] = useState(false);
  const out = views.filter(view => !view.returned), back = views.filter(view => view.returned), add = <button type="button" className="tq-main" onClick={() => desk.open({ kind: 'lend-form', id: null })}><Plus size={19} strokeWidth={2.4} aria-hidden="true" />Ghi món cho mượn</button>;
  return <>
    <Head note={sum.overdue ? units(`${sum.overdue} món quá hẹn trả`) : sum.out ? units(`${sum.out} món đang cho mượn`) : 'Không có món nào ở ngoài'} title="Đồ cho mượn" />
    {!views.length ? <TopCard tone="sun" tag="Bắt đầu" title="Ai đang giữ đồ của bạn?" text="Ghi món đồ, người mượn và ngày hẹn trả. Tới hẹn, app nhắc bạn." art="box" action={add} />
      : !out.length ? <TopCard tone="sun" tag="Đã về đủ" title="Đồ về đủ cả" text="Không còn món nào ở chỗ bạn bè." art="box" action={add} />
        : <TopCard low tone="sun" tag={sum.overdue ? 'Cần đòi khéo' : 'Đang cho mượn'} title={units(`${sum.out} món đang ở chỗ bạn bè`)} text={`${[sum.overdue && units(`${sum.overdue} món quá hẹn`), sum.dueSoon && units(`${sum.dueSoon} món sắp tới hẹn`)].filter(Boolean).join(', ') || 'Chưa món nào tới hẹn trả'}.`} art="box" />}
    {out.length > 0 && <ul className="px-stack">{out.map((view, i) => <li key={view.id} className="tq-card px-lent" style={order(Math.min(i, 8))}>
      <button type="button" className="px-open" onClick={() => desk.open({ kind: 'lend', id: view.id })}><ArtTile name={itemArt(view.data.itemName)} tone={lentTone(view)} size={68} /><span><Pill state={view.overdue ? 'due' : undefined}>{lentWords(view)}</Pill><strong data-long={view.data.itemName.length > 30 || undefined}>{view.data.itemName}</strong><small>{view.data.borrower} đang giữ</small></span></button>
      <LentBar view={view} today={today} />
      <div className="px-two"><button type="button" className="tq-soft" aria-label={`Nhắn hỏi ${view.data.borrower} về ${lower(view.data.itemName)}`} onClick={() => desk.open({ kind: 'write', about: 'lend', id: view.id })}><MessageCircle size={18} strokeWidth={2.3} aria-hidden="true" />Nhắn hỏi</button><button type="button" className="tq-main" aria-label={`Đã trả ${lower(view.data.itemName)}`} onClick={() => settle(desk, view)}><Check size={19} strokeWidth={2.5} aria-hidden="true" />Đã trả</button></div>
    </li>)}</ul>}
    {back.length > 0 && <section aria-labelledby="px-back"><Title id="px-back">Đã trả</Title><ul className="tq-list">{(all ? back : back.slice(0, 5)).map((view, i) => <LentRow key={view.id} i={i} view={view} desk={desk} />)}</ul>
      {!all && back.length > 5 && <button type="button" className="tq-plain hk-wide" onClick={() => setAll(true)}>Xem thêm {units(`${back.length - 5} món`)}</button>}</section>}
    {!out.length && !views.length ? null : <p className="tq-note">Tới hẹn trả app nhắc bạn, không tự nhắn cho ai.</p>}
  </>;
}

export function LentPanel({ id, desk }: { id: string; desk: Desk }) {
  const view = lentViews(desk.items, desk.today).find(v => v.id === id);
  if (!view) return null;
  const { data } = view, person = desk.people.find(p => p.id === data.personId), { returned } = view;
  return <Panel title={data.itemName} tone={returned ? 'lilac' : lentTone(view)} cover={{ tag: returned ? 'Đã trả' : lentWords(view), note: `${data.borrower} ${returned ? 'đã trả' : 'đang giữ'}`, art: <Art name={itemArt(data.itemName)} size={122} /> }} onClose={desk.back}
    footer={<><button type="button" className="tq-soft" onClick={() => desk.open({ kind: 'lend-form', id })}><Pencil size={18} strokeWidth={2.3} aria-hidden="true" />Sửa</button>{returned
      ? <button type="button" className="tq-main" onClick={() => desk.save([lentReturnChange(view, null)], `${data.itemName} chuyển lại thành đang cho mượn.`, true)}><Undo2 size={18} strokeWidth={2.4} aria-hidden="true" />Chưa trả lại</button>
      : <button type="button" className="tq-main" onClick={() => { if (settle(desk, view)) desk.back(); }}><Check size={19} strokeWidth={2.5} aria-hidden="true" />Đã trả</button>}</>}>
    {returned ? <p className="tq-say">Mượn {fullDay(data.borrowedDate)}, trả {fullDay(data.returnedDate!)}. {lentWords(view)}.</p> : <LentBar view={view} today={desk.today} />}
    {data.note && <section className="tq-box"><h4>Lúc cho mượn</h4><p>{data.note}</p></section>}
    {!returned && <><h4 className="hk-sub">Nhắn hỏi khéo</h4><Lines label="Nhắn hỏi khéo" lines={askBacks(data.borrower, data.itemName)} onPick={text => desk.open({ kind: 'write', about: 'lend', id, text })} /></>}
    {person && <ul className="tq-list"><PersonRow view={person} desk={desk} /></ul>}
  </Panel>;
}

export function LendFormPanel({ id, desk }: { id: string | null; desk: Desk }) {
  const { today } = desk, view = id ? lentViews(desk.items, today).find(v => v.id === id) : undefined;
  const [form, setForm] = useState(() => view ? lendFormOf(view.id, view.data) : lendForm(today)), [error, setError] = useState('');
  const set = (part: Partial<typeof form>) => { setForm(now => ({ ...now, ...part })); setError(''); };
  const terms: [string, string][] = [['', 'Chưa hẹn'], ...[7, 14, 30].map(n => [addDays(form.borrowedDate, n), `Sau ${n}\u00a0ngày`] as [string, string])], [free, setFree] = useState(() => !terms.some(([day]) => day === form.dueDate));
  // Đổi ngày cho mượn thì “sau 7 ngày” vẫn là sau 7 ngày, không đứng lại ở ngày cũ.
  const lentOn = (day: string) => { const kept = free ? -1 : terms.findIndex(([due]) => due === form.dueDate); set({ borrowedDate: day, dueDate: kept > 0 ? addDays(day, [0, 7, 14, 30][kept]!) : form.dueDate }); };
  const save = () => {
    const read = readLendForm(form);
    if ('error' in read) { setError(read.error); return; }
    if (desk.save([lentChange(form.id, read.item)], form.id ? 'Đã lưu.' : `Đã ghi: ${read.item.borrower} mượn ${lower(read.item.itemName)}.`)) desk.back();
  };
  return <Panel title={form.id ? 'Sửa món cho mượn' : 'Cho mượn đồ'} className="hk-form" error={error} onClose={desk.back} footer={form.id
    ? <Feet ask={`Xoá ${lower(view?.data.itemName ?? 'món này')} khỏi sổ?`} onRemove={() => desk.save([{ id: form.id!, deleted: true }], `Đã xoá ${lower(form.itemName)}.`, true)}><button type="button" className="tq-main" onClick={save}>Lưu</button></Feet>
    : <><Close onClick={desk.back}>Huỷ</Close><button type="button" className="tq-main" onClick={save}>Lưu</button></>}>
    <div className="px-item"><ArtTile name={itemArt(form.itemName)} tone="blue" size={68} /><Field label="Món đồ" className="tq-field-name"><input maxLength={80} value={form.itemName} placeholder="Máy khoan, sách, lều" onChange={event => set({ itemName: event.target.value })} /></Field></div>
    <div className="hk-fill"><Field label="Ai mượn"><input maxLength={60} value={form.borrower} placeholder="Tên người mượn" onChange={event => set({ borrower: event.target.value, personId: null })} /></Field>
      <WhoPick desk={desk} label="Người trong danh bạ" value={form.personId} onPick={person => set(person ? { personId: person.id, borrower: person.person.name } : { personId: null })} /></div>
    <DayPick label="Cho mượn hôm nào" value={form.borrowedDate} today={today} onPick={lentOn} />
    <div className="hk-fill"><p className="hk-label">Hẹn trả</p><div className="hk-chips" role="group" aria-label="Hẹn trả">{terms.map(([day, name]) => <button type="button" key={name} aria-pressed={!free && form.dueDate === day} onClick={() => { setFree(false); set({ dueDate: day }); }}>{name}</button>)}<button type="button" aria-pressed={free} onClick={() => setFree(true)}>Ngày khác</button></div>
      {free && <Field label="Chọn ngày hẹn trả"><input type="date" min={form.borrowedDate} value={form.dueDate} onChange={event => set({ dueDate: event.target.value })} /></Field>}</div>
    {form.id && <div className="hk-fill"><Toggle on={form.returnedDate !== null} onPick={on => set({ returnedDate: on ? today : null })}>Đã trả lại</Toggle>{form.returnedDate !== null && <DayPick label="Trả hôm nào" value={form.returnedDate} today={today} min={form.borrowedDate} onPick={day => set({ returnedDate: day })} />}</div>}
    <Field label="Ghi chú, không bắt buộc"><textarea rows={2} maxLength={300} value={form.note} placeholder="Tình trạng lúc cho mượn, phụ kiện" onChange={event => set({ note: event.target.value })} /></Field>
  </Panel>;
}
