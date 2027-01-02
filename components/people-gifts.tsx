'use client';
// Phần Quà của trang Liên lạc. Sẽ tặng: mỗi món một thẻ màu với ba chặng ý tưởng, đã mua, đã tặng; dự tính của năm; dịp sắp tới chưa có quà.
// Đã nhận: ai tặng gì, đã cảm ơn chưa. Cách tính ở lib/circle.ts và lib/people-look.ts, kiểu dáng ở app/people-bento.css
// (ScreenBench · Color Bento, MIT © 2026 ScreenBench).
import { useMemo, useState } from 'react';
import { Check, Gift, Heart, Pencil, Plus, ShoppingBag } from 'lucide-react';
import { Close, Feet, Field, Head, Panel, Progress, Row, Title, order } from './bento-parts';
import { planGift } from './people-home';
import { Art, ArtTile, DayPick, Face, Lines, Options, PersonRow, Pill, Steps, Toggle, TopCard, WhoPick, type Desk } from './people-parts';
import { GIFT_OCCASIONS, giftChange, giftStatusChange, giftViews, giftYear, gotChange, gotThankChange, gotViews, type GiftGot, type GiftView } from '../lib/circle';
import { vnd } from '../lib/ledger';
import { giftForm, giftFormOf, gotForm, readGiftForm, readGotForm, type GiftForm } from '../lib/people-forms';
import { DATE_LOOK, GIFT_STEPS, brief, callName, datesWithoutGift, dayMonth, dayWords, giftNext, giftStep, giftTitle, giftWhen, leftWords, lower, thankYous, units, weekdayOf } from '../lib/people-look';

type GotView = { id: string; data: GiftGot };
const NEXT = { bought: ['Đã mua', ShoppingBag], given: ['Đã tặng', Gift] } as const;
/** Sang chặng kế tiếp: ý tưởng thành đã mua, đã mua thành đã tặng. */
const step = (desk: Desk, view: GiftView, to: 'bought' | 'given') => desk.save([giftStatusChange(view, to)], to === 'given' ? `Đã tặng quà cho ${callName(view.data.recipient)}.` : `Đã mua quà cho ${callName(view.data.recipient)}.`, true);
function NextButton({ view, desk, then }: { view: GiftView; desk: Desk; then?: () => void }) {
  const to = giftNext(view.data.status); if (!to) return null;
  const [name, Icon] = NEXT[to];
  return <button type="button" className="tq-main" aria-label={`${name} quà cho ${view.data.recipient}`} onClick={() => { if (step(desk, view, to)) then?.(); }}><Icon size={19} strokeWidth={2.3} aria-hidden="true" />{name}</button>;
}
export const GiftRow = ({ view, desk, i }: { view: GiftView; desk: Desk; i?: number }) => { const look = desk.giftLook(view.id), { data } = view; return <Row i={i} picture={<ArtTile name={look.art} tone={data.status === 'given' ? undefined : look.tone} />} title={giftTitle(data)} note={`${data.idea || 'Chưa ghi món'}${data.actual !== null ? `, ${brief(data.actual)}` : ''}`} side={data.status === 'given' ? view.overBudget ? <Pill>Vượt dự tính</Pill> : undefined : <Pill>{giftWhen(view)}</Pill>} onClick={() => desk.open({ kind: 'gift', id: view.id })} />; };
export const GotRow = ({ view, desk, i }: { view: GotView; desk: Desk; i?: number }) => <Row i={i} picture={<Face name={view.data.giver} tone={desk.toneOf(desk.people.find(p => p.person.name === view.data.giver)?.id ?? null)} />} title={view.data.giftName} note={`${view.data.giver} tặng, ${dayMonth(view.data.receivedDate)}`} side={view.data.thanked ? <Pill state="done"><Check size={14} strokeWidth={3} aria-hidden="true" />Đã cảm ơn</Pill> : <Pill state="due">Chưa cảm ơn</Pill>} onClick={() => desk.open({ kind: 'got', id: view.id })} />;

export type GiftSide = 'give' | 'got';
export function GiftsPart({ desk, side, onSide }: { desk: Desk; side: GiftSide; onSide: (side: GiftSide) => void }) {
  const { items, today, dates } = desk, gifts = useMemo(() => giftViews(items, today), [items, today]), got = useMemo(() => gotViews(items), [items]), [all, setAll] = useState(false);
  const active = gifts.filter(view => view.data.status !== 'given'), given = gifts.filter(view => view.data.status === 'given'), thanks = got.filter(view => !view.data.thanked).length;
  const year = giftYear(gifts, today.slice(0, 4)), missing = datesWithoutGift(dates, gifts);
  const head = <Head note={side === 'got' ? got.length ? thanks ? units(`${thanks} món chưa cảm ơn`) : 'Đã cảm ơn đủ' : 'Chưa ghi món nào' : active.length ? units(`${active.length} món sắp tặng`) : 'Chưa có món nào'} title="Quà tặng"
    side={<div className="tq-switch" role="group" aria-label="Loại quà"><button type="button" aria-pressed={side === 'give'} onClick={() => onSide('give')}>Sẽ tặng</button><button type="button" aria-pressed={side === 'got'} aria-label={thanks ? `Đã nhận, ${thanks} món chưa cảm ơn` : 'Đã nhận'} onClick={() => onSide('got')}>Đã nhận{thanks > 0 && <b className="px-badge" aria-hidden="true">{thanks}</b>}</button></div>} />;
  if (side === 'got') return <>{head}
    {got.length ? <ul className="tq-list">{got.map((view, i) => <GotRow key={view.id} i={Math.min(i, 9)} view={view} desk={desk} />)}</ul>
      : <TopCard tone="pink" tag="Bắt đầu" title="Ghi món quà bạn nhận" text="Để nhớ cảm ơn, và lần sau đáp lễ cho vừa." art="gift-blue" action={<button type="button" className="tq-main" onClick={() => desk.open({ kind: 'got-form', id: null })}><Plus size={19} strokeWidth={2.4} aria-hidden="true" />Ghi quà đã nhận</button>} />}
    {got.length > 0 && <p className="tq-note">Lần sau tới dịp của họ, mở lại đây để chọn món đáp lễ cho vừa.</p>}
  </>;
  return <>{head}
    {!active.length && <TopCard tone="blue" tag={given.length ? 'Đã tặng hết' : 'Bắt đầu'} title="Chuẩn bị quà trước mỗi dịp" text="Ghi ý tưởng và số tiền dự tính, tới dịp khỏi cuống." art="gift-violet" action={<button type="button" className="tq-main" onClick={() => desk.open({ kind: 'gift-form', id: null })}><Plus size={19} strokeWidth={2.4} aria-hidden="true" />Thêm quà</button>} />}
    {active.length > 0 && <ul className="px-stack">{active.map((view, i) => { const look = desk.giftLook(view.id), { data } = view; return <li key={view.id} className="px-gift" data-tone={look.tone} style={order(Math.min(i, 8))}>
      <button type="button" className="px-open" onClick={() => desk.open({ kind: 'gift', id: view.id })}><span><small>{data.occasion}, {lower(giftWhen(view))}</small><strong data-long={data.recipient.length > 22 || undefined}>{data.recipient}</strong><em>{data.idea || 'Chưa có ý tưởng'}{data.actual !== null ? `, đã\u00a0chi\u00a0${brief(data.actual)}` : data.budget ? `, dự\u00a0tính\u00a0${brief(data.budget)}` : ''}</em></span><Art name={look.art} size={104} /></button>
      <Steps step={giftStep(data.status)} names={GIFT_STEPS} />
      <NextButton view={view} desk={desk} />
    </li>; })}</ul>}
    {year.budget > 0 && <section className="tq-card px-year"><p><strong>Dự tính năm {today.slice(0, 4)}</strong><strong>{vnd(year.budget)}</strong></p><Progress percent={year.spent / year.budget * 100} tone="green" /><p><span>Đã chi {vnd(year.spent)}</span><span>Đã tặng {year.given} trên {units(`${year.count} món`)}</span></p>{year.overBudget > 0 && <p>{units(`${year.overBudget} món`)} chi nhiều hơn dự tính.</p>}</section>}
    {missing.length > 0 && <section aria-labelledby="px-missing"><Title id="px-missing">Dịp sắp tới chưa có quà</Title><ul className="tq-list">{missing.map((view, i) => <Row key={view.id} i={i} picture={<ArtTile name={DATE_LOOK[view.date.kind].art} tone={DATE_LOOK[view.date.kind].tone} />} title={view.date.title} note={`${weekdayOf(view.next)} ${dayMonth(view.next)}, ${lower(leftWords(view.daysLeft))}`} side={<em className="px-plus" aria-hidden="true"><Plus size={19} strokeWidth={2.6} /></em>} onClick={() => planGift(desk, view)} />)}</ul></section>}
    {given.length > 0 && <section aria-labelledby="px-given"><Title id="px-given">Đã tặng</Title><ul className="tq-list">{(all ? given : given.slice(0, 5)).map((view, i) => <GiftRow key={view.id} i={i} view={view} desk={desk} />)}</ul>
      {!all && given.length > 5 && <button type="button" className="tq-plain hk-wide" onClick={() => setAll(true)}>Xem thêm {units(`${given.length - 5} món`)}</button>}</section>}
  </>;
}

// ---------------------------------------------------------------- Quà sẽ tặng
export function GiftPanel({ id, desk }: { id: string; desk: Desk }) {
  const view = giftViews(desk.items, desk.today).find(v => v.id === id);
  if (!view) return null;
  const { data } = view, look = desk.giftLook(id), person = desk.people.find(p => p.id === data.personId), over = view.overBudget ? data.actual! - data.budget : 0;
  return <Panel title={`Quà cho ${callName(data.recipient)}`} tone={look.tone} cover={{ tag: giftWhen(view), note: `${data.occasion}${data.occasionDate ? `, ${dayWords(data.occasionDate, desk.today).toLocaleLowerCase('vi')}` : ''}`, art: <Art name={look.art} size={122} /> }} onClose={desk.back}
    footer={<><button type="button" className="tq-soft" onClick={() => desk.open({ kind: 'gift-form', id })}><Pencil size={18} strokeWidth={2.3} aria-hidden="true" />Sửa</button>{giftNext(data.status) ? <NextButton view={view} desk={desk} then={desk.back} /> : <button type="button" className="tq-main" onClick={desk.back}>Xong</button>}</>}>
    <Steps step={giftStep(data.status)} names={GIFT_STEPS} />
    <dl className="hk-four"><div><dt>Ý tưởng</dt><dd className="px-idea">{data.idea || 'Chưa có'}</dd></div><div><dt>{data.actual !== null ? 'Đã chi' : 'Dự tính'}</dt><dd className="px-idea">{data.actual !== null ? vnd(data.actual) : data.budget ? vnd(data.budget) : 'Chưa ghi'}</dd></div></dl>
    {over > 0 ? <p className="tq-note">Nhiều hơn dự tính {vnd(over)}.</p> : data.actual !== null && data.budget > 0 && <p className="tq-note">Dự tính {vnd(data.budget)}.</p>}
    {data.note && <section className="tq-box"><h4>Ghi chú</h4><p>{data.note}</p></section>}
    {person && <ul className="tq-list"><PersonRow view={person} desk={desk} /></ul>}
  </Panel>;
}

export function GiftFormPanel({ id, start, desk }: { id: string | null; start?: Partial<GiftForm>; desk: Desk }) {
  const view = id ? giftViews(desk.items, desk.today).find(v => v.id === id) : undefined, [form, setForm] = useState(() => view ? giftFormOf(view.id, view.data) : giftForm(start)), [error, setError] = useState('');
  const set = (part: Partial<GiftForm>) => { setForm(now => ({ ...now, ...part })); setError(''); };
  const save = () => {
    const read = readGiftForm(form);
    if ('error' in read) { setError(read.error); return; }
    if (desk.save([giftChange(form.id, read.gift)], form.id ? 'Đã lưu.' : `Đã thêm quà cho ${callName(read.gift.recipient)}.`)) desk.back();
  };
  return <Panel title={form.id ? 'Sửa quà' : 'Quà sẽ tặng'} className="hk-form" error={error} onClose={desk.back} footer={form.id
    ? <Feet ask="Xoá món quà này khỏi sổ?" onRemove={() => desk.save([{ id: form.id!, deleted: true }], `Đã xoá quà cho ${callName(form.recipient)}.`, true)}><button type="button" className="tq-main" onClick={save}>Lưu</button></Feet>
    : <><Close onClick={desk.back}>Huỷ</Close><button type="button" className="tq-main" onClick={save}>Lưu</button></>}>
    <div className="hk-fill"><Field label="Tặng ai" className="tq-field-name"><input maxLength={60} value={form.recipient} placeholder="Mẹ, bạn An" onChange={event => set({ recipient: event.target.value, personId: null })} /></Field>
      <WhoPick desk={desk} label="Người trong danh bạ" value={form.personId} onPick={person => set(person ? { personId: person.id, recipient: person.person.name } : { personId: null })} /></div>
    <div className="hk-fill"><Field label="Dịp"><input maxLength={60} value={form.occasion} placeholder="Sinh nhật mẹ, Tết" onChange={event => set({ occasion: event.target.value })} /></Field>
      <div className="hk-chips" role="group" aria-label="Dịp thường gặp">{GIFT_OCCASIONS.map(name => <button type="button" key={name} aria-pressed={form.occasion === name} onClick={() => set({ occasion: name })}>{name}</button>)}</div></div>
    <Field label="Ngày của dịp, không bắt buộc"><input type="date" value={form.occasionDate} onChange={event => set({ occasionDate: event.target.value })} /></Field>
    <Field label="Ý tưởng quà"><input maxLength={120} value={form.idea} placeholder="Khăn len, sách nấu ăn" onChange={event => set({ idea: event.target.value })} /></Field>
    <div className="tq-pair"><Field label="Dự tính"><input inputMode="numeric" value={form.budget} placeholder="300k" onChange={event => set({ budget: event.target.value })} /></Field><Field label="Đã chi"><input inputMode="numeric" value={form.actual} placeholder="Chưa mua" onChange={event => set({ actual: event.target.value })} /></Field></div>
    <Options label="Đang ở bước nào" options={[['pending', GIFT_STEPS[0]], ['bought', GIFT_STEPS[1]], ['given', GIFT_STEPS[2]]] as const} value={form.status} onPick={status => set({ status })} />
    <Field label="Ghi chú, không bắt buộc"><textarea rows={2} maxLength={300} value={form.note} placeholder="Cỡ áo, màu thích, chỗ mua" onChange={event => set({ note: event.target.value })} /></Field>
  </Panel>;
}

// ---------------------------------------------------------------- Quà đã nhận
export function GotPanel({ id, desk }: { id: string; desk: Desk }) {
  const view = gotViews(desk.items).find(v => v.id === id);
  if (!view) return null;
  const { data } = view, person = desk.people.find(p => p.person.name === data.giver);
  return <Panel title={data.giftName} tone="pink" cover={{ tag: data.thanked ? 'Đã cảm ơn' : 'Chưa cảm ơn', note: `${data.giver} tặng${data.occasion ? `, ${lower(data.occasion)}` : ''}, ${dayMonth(data.receivedDate)}`, art: <Art name="gift-blue" size={122} /> }} onClose={desk.back}
    footer={<><button type="button" className="tq-soft" onClick={() => desk.open({ kind: 'got-form', id })}><Pencil size={18} strokeWidth={2.3} aria-hidden="true" />Sửa</button>{data.thanked ? <button type="button" className="tq-main" onClick={desk.back}>Xong</button>
      : <button type="button" className="tq-main" onClick={() => { if (desk.save([gotThankChange(view, true)], `Đã cảm ơn ${callName(data.giver)}.`, true)) desk.back(); }}><Heart size={18} strokeWidth={2.4} aria-hidden="true" />Đã cảm ơn</button>}</>}>
    {data.thanked ? <p className="tq-say">Bạn đã cảm ơn. Lần sau tới dịp của họ, mở lại đây để chọn món đáp lễ cho vừa.</p>
      : <><h4 className="hk-sub">Nhắn cảm ơn</h4><Lines label="Nhắn cảm ơn" lines={thankYous(data.giver, data.giftName)} onPick={text => desk.open({ kind: 'write', about: 'got', id, text })} /></>}
    {data.note && <section className="tq-box"><h4>Ghi chú</h4><p>{data.note}</p></section>}
    {person && <ul className="tq-list"><PersonRow view={person} desk={desk} /></ul>}
  </Panel>;
}

export function GotFormPanel({ id, desk }: { id: string | null; desk: Desk }) {
  const view = id ? gotViews(desk.items).find(v => v.id === id) : undefined, [form, setForm] = useState(() => view ? { id: view.id, ...view.data } : gotForm(desk.today)), [error, setError] = useState('');
  const set = (part: Partial<typeof form>) => { setForm(now => ({ ...now, ...part })); setError(''); };
  const save = () => {
    const read = readGotForm(form);
    if ('error' in read) { setError(read.error); return; }
    if (desk.save([gotChange(form.id, read.gift)], form.id ? 'Đã lưu.' : `Đã ghi quà từ ${callName(read.gift.giver)}.`)) desk.back();
  };
  return <Panel title={form.id ? 'Sửa quà đã nhận' : 'Quà đã nhận'} className="hk-form" error={error} onClose={desk.back} footer={form.id
    ? <Feet ask={`Xoá ${lower(view?.data.giftName ?? 'món này')} khỏi sổ?`} onRemove={() => desk.save([{ id: form.id!, deleted: true }], `Đã xoá ${lower(form.giftName)}.`, true)}><button type="button" className="tq-main" onClick={save}>Lưu</button></Feet>
    : <><Close onClick={desk.back}>Huỷ</Close><button type="button" className="tq-main" onClick={save}>Lưu</button></>}>
    <Field label="Món quà" className="tq-field-name"><input maxLength={80} value={form.giftName} placeholder="Bình giữ nhiệt, hộp bánh" onChange={event => set({ giftName: event.target.value })} /></Field>
    <div className="hk-fill"><Field label="Ai tặng"><input maxLength={60} value={form.giver} placeholder="Chị Thảo, bạn An" onChange={event => set({ giver: event.target.value })} /></Field>
      <WhoPick desk={desk} label="Người trong danh bạ" value={desk.people.find(p => p.person.name === form.giver)?.id ?? null} onPick={person => set({ giver: person?.person.name ?? '' })} /></div>
    <Field label="Dịp, không bắt buộc"><input maxLength={60} value={form.occasion} placeholder="Sinh nhật, tân gia" onChange={event => set({ occasion: event.target.value })} /></Field>
    <DayPick label="Nhận hôm nào" value={form.receivedDate} today={desk.today} onPick={receivedDate => set({ receivedDate })} />
    <Toggle on={form.thanked} onPick={thanked => set({ thanked })}>Đã cảm ơn người tặng</Toggle>
    <Field label="Ghi chú, không bắt buộc"><textarea rows={2} maxLength={300} value={form.note} placeholder="Để lần sau đáp lễ cho vừa" onChange={event => set({ note: event.target.value })} /></Field>
  </Panel>;
}
