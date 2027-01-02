'use client';
// Các bảng của người và ngày trong trang Liên lạc: xem một người, ghi lần liên lạc, soạn tin nhắn, thêm và sửa người, xem và sửa ngày, tìm.
// Câu viết sẵn chỉ để gợi ý; gọi hay nhắn đều do người dùng bấm gửi trong máy của mình. Kiểm tra dữ liệu ở lib/people-forms.ts,
// kiểu dáng ở app/people-bento.css (ScreenBench · Color Bento, MIT © 2026 ScreenBench).
import { useMemo, useState } from 'react';
import { CakeSlice, Check, Copy, Ellipsis, Gift, HandHelping, MessageCircle, NotebookPen, Pencil, Phone, Search, Send, Users, X, type LucideIcon } from 'lucide-react';
import { Close, Feet, Field, Panel, Row } from './bento-parts';
import { planGift } from './people-home';
import { GiftRow, GotRow } from './people-gifts';
import { LentRow } from './people-lend';
import { Art, ArtTile, CallButton, DateRow, DayParts, DayPick, LastTalk, Lines, LookPick, Options, PersonRow, Ring, Toggle, WhoPick, type Desk, type Sheet } from './people-parts';
import { giftViews, gotViews, lentViews } from '../lib/circle';
import { CONTACT_KINDS, DATE_KINDS, PERSON_RELATIONS, type ContactLog, type ImportantDate, type LifeChange } from '../lib/life-spaces';
import { lunarYearName } from '../lib/lunar';
import { CONTACT_LABELS, CYCLE_OPTIONS, DATE_LABELS, RELATION_LABELS, contactChange, dateChange, deletePerson, personChange, type PersonView } from '../lib/people';
import { dateForm, dateFormOf, personForm, personFormOf, readDateForm, readPersonForm, type DateForm, type LogForm, type PersonForm } from '../lib/people-forms';
import { CONTACT_PAST, DATE_LOOK, GIFT_STEPS, RELATION_LOOK, askBacks, birthdayWishes, brief, byTurn, callName, dateTitle, dateWords, dayMonth, dayWords, didText, giftFor, giftStep, lastTalk, lastText, leftWords, lentWords, lower, matcher, openers, rhythmText, smsLink, thankYous, turnText, units, upper } from '../lib/people-look';

const CONTACT_ICONS: Record<ContactLog['kind'], LucideIcon> = { call: Phone, message: MessageCircle, meet: Users, other: Ellipsis };
const FIRST_LOGS = 4;

// ---------------------------------------------------------------- Một người
export function PersonPanel({ id, desk }: { id: string; desk: Desk }) {
  const view = desk.people.find(v => v.id === id), [all, setAll] = useState(false);
  if (!view) return null;
  const { person, birthday, logs } = view, talk = lastTalk(view), name = person.name;
  const held = lentViews(desk.items, desk.today).filter(row => !row.returned && (row.data.personId === id || row.data.borrower === name));
  const log = () => desk.open({ kind: 'log', id }), drop = (row: PersonView['logs'][number]) => desk.save([{ id: row.id, deleted: true }], `Đã bỏ lần ${dayMonth(row.day)}.`, true);
  return <Panel title={name} className="px-person" tone={desk.toneOf(id)} cover={{ tag: RELATION_LABELS[person.relation], note: upper(rhythmText(person.cycleDays)), art: <Art name={RELATION_LOOK[person.relation].art} size={134} /> }} onClose={desk.back}
    footer={<><button type="button" className="tq-soft" onClick={() => desk.open({ kind: 'person-form', id })}><Pencil size={18} strokeWidth={2.3} aria-hidden="true" />Sửa</button><button type="button" className="tq-main" onClick={log}><Check size={19} strokeWidth={2.5} aria-hidden="true" />Ghi đã liên lạc</button></>}>
    <div className="px-ways"><CallButton view={view} desk={desk} className="px-way" /><button type="button" className="px-way" aria-label={`Nhắn cho ${name}`} onClick={() => desk.open({ kind: 'write', about: 'person', id })}><MessageCircle size={19} strokeWidth={2.3} aria-hidden="true" />Nhắn</button><button type="button" className="px-way" data-main onClick={log}><Check size={19} strokeWidth={2.7} aria-hidden="true" />Đã liên lạc</button></div>
    <div className="px-status"><Ring view={view} tone={desk.toneOf(id)} /><p><strong>{view.due ? view.overdueDays ? units(`Quá hẹn ${view.overdueDays} ngày`) : view.last ? 'Tới lượt hôm nay' : 'Chưa hỏi thăm lần nào' : person.cycleDays ? `${turnText(view)} tới lượt` : 'Không đặt nhắc'}</strong><small>{lastText(view)}</small></p></div>
    {talk && <LastTalk title={`Lần trước, ${dayMonth(talk.day)}`} text={talk.log.note} />}
    <h4 className="hk-sub">Câu mở lời</h4>
    <Lines label="Câu mở lời" lines={openers(view).slice(0, 3)} onPick={text => desk.open({ kind: 'write', about: 'person', id, text })} />
    {(birthday || person.note || person.phone || held.length > 0) && <><h4 className="hk-sub">Nhớ giúp bạn</h4><ul className="px-keep">
      {birthday && <li><button type="button" onClick={() => desk.open({ kind: 'date', id: birthday.id })}><CakeSlice size={19} strokeWidth={2.2} aria-hidden="true" /><span>Sinh nhật {dayMonth(birthday.next)}{birthday.date.lunar ? ` (${birthday.date.dayOfMonth}/${birthday.date.month} âm lịch)` : ''}, {lower(leftWords(birthday.daysLeft))}</span></button></li>}
      {held.map(row => <li key={row.id}><button type="button" onClick={() => desk.open({ kind: 'lend', id: row.id })}><HandHelping size={19} strokeWidth={2.2} aria-hidden="true" /><span>Đang giữ {lower(row.data.itemName)}, {lower(lentWords(row))}</span></button></li>)}
      {person.note && <li><NotebookPen size={19} strokeWidth={2.2} aria-hidden="true" /><span>{person.note}</span></li>}
      {person.phone && <li><Phone size={19} strokeWidth={2.2} aria-hidden="true" /><span>{person.phone}</span></li>}</ul></>}
    <h4 className="hk-sub">Các lần liên lạc</h4>
    {logs.length ? <><ol className="px-logs">{(all ? logs : logs.slice(0, FIRST_LOGS)).map(row => { const Icon = row.log.kind === 'other' ? Check : CONTACT_ICONS[row.log.kind]; return <li key={row.id}><i aria-hidden="true"><Icon size={17} strokeWidth={2.4} /></i><span><strong>{dayWords(row.day, desk.today)}</strong><small>{row.log.note || upper(CONTACT_PAST[row.log.kind])}</small></span><button type="button" aria-label={`Bỏ lần ${dayMonth(row.day)}`} onClick={() => drop(row)}><X size={17} strokeWidth={2.3} aria-hidden="true" /></button></li>; })}</ol>
      {!all && logs.length > FIRST_LOGS && <button type="button" className="tq-soft tq-full" onClick={() => setAll(true)}>Xem đủ {units(`${logs.length} lần`)}</button>}</>
      : <p className="tq-note">Chưa ghi lần nào. Gọi hay nhắn xong, ghi lại một dòng để lần sau hỏi tiếp.</p>}
  </Panel>;
}

export function LogPanel({ id, how = 'call', desk }: { id: string; how?: ContactLog['kind']; desk: Desk }) {
  const view = desk.people.find(v => v.id === id), [form, setForm] = useState<LogForm>({ kind: how, day: desk.today, note: '' });
  if (!view) return null;
  const save = () => { if (desk.save([contactChange(id, form.day, form.kind, form.note.trim())], `Đã ghi: ${didText(form.kind, view.person.name)}.`, true)) desk.back(); };
  return <Panel title={`Đã liên lạc với ${callName(view.person.name)}`} className="hk-form" onClose={desk.back} footer={<><Close onClick={desk.back}>Huỷ</Close><button type="button" className="tq-main" onClick={save}><Check size={19} strokeWidth={2.5} aria-hidden="true" />Lưu</button></>}>
    <div className="px-ways" data-count="4" role="group" aria-label="Cách liên lạc">{CONTACT_KINDS.map(kind => { const Icon = CONTACT_ICONS[kind]; return <button type="button" key={kind} className="px-way" aria-pressed={form.kind === kind} onClick={() => setForm({ ...form, kind })}><Icon size={22} strokeWidth={2.2} aria-hidden="true" />{CONTACT_LABELS[kind]}</button>; })}</div>
    <DayPick label="Hôm nào" value={form.day} today={desk.today} onPick={day => setForm(now => ({ ...now, day }))} />
    <Field label="Nói chuyện gì, để lần sau hỏi tiếp"><textarea rows={3} maxLength={200} value={form.note} placeholder="Hỏi thăm sức khoẻ, hẹn cuối tuần" onChange={event => setForm({ ...form, note: event.target.value })} /></Field>
  </Panel>;
}

// ---------------------------------------------------------------- Soạn tin nhắn
type Draft = { title: string; person: PersonView | null; lines: string[]; /** Nhắn xong thì mở bảng ghi lần liên lạc; đòi đồ hay cảm ơn thì quay về bảng trước. */ logs: boolean };
function draftOf(desk: Desk, about: Extract<Sheet, { kind: 'write' }>['about'], id: string): Draft | null {
  const byName = (name: string) => desk.people.find(v => v.person.name === name) ?? null, byId = (person: string | null) => person ? desk.people.find(v => v.id === person) ?? null : null;
  if (about === 'person') { const person = byId(id); return person && { title: `Nhắn cho ${callName(person.person.name)}`, person, lines: openers(person), logs: true }; }
  if (about === 'date') { const person = byId(desk.dates.find(v => v.id === id)?.date.personId ?? null); return person && { title: `Chúc mừng ${callName(person.person.name)}`, person, lines: birthdayWishes(person.person.name, person.person.relation), logs: true }; }
  if (about === 'lend') { const row = lentViews(desk.items, desk.today).find(v => v.id === id); return row ? { title: `Nhắn hỏi ${callName(row.data.borrower)}`, person: byId(row.data.personId) ?? byName(row.data.borrower), lines: askBacks(row.data.borrower, row.data.itemName), logs: false } : null; }
  const row = gotViews(desk.items).find(v => v.id === id); return row ? { title: `Cảm ơn ${callName(row.data.giver)}`, person: byName(row.data.giver), lines: thankYous(row.data.giver, row.data.giftName), logs: false } : null;
}
export function WritePanel({ about, id, start, desk }: { about: Extract<Sheet, { kind: 'write' }>['about']; id: string; start?: string; desk: Desk }) {
  const draft = draftOf(desk, about, id), [text, setText] = useState(start ?? draft?.lines[0] ?? ''), [copied, setCopied] = useState(false);
  if (!draft) return null;
  const { person, lines } = draft, phone = person?.person.phone ?? '', talk = about === 'person' && person ? lastTalk(person) : null, others = lines.filter(line => line !== text).slice(0, 3);
  const shares = typeof navigator.share === 'function', apple = /iPhone|iPad|iPod|Mac/.test(navigator.userAgent), ready = text.trim();
  const sent = () => draft.logs && person ? desk.swap({ kind: 'log', id: person.id, how: 'message' }) : desk.back();
  const copy = async () => { try { await navigator.clipboard.writeText(ready); setCopied(true); setTimeout(() => setCopied(false), 2400); } catch { desk.notify('Chưa chép được. Nhấn giữ vào câu để chép.'); } };
  const copier = (className: string) => <button type="button" className={className} disabled={!ready} onClick={copy}>{copied ? <Check size={18} strokeWidth={2.6} aria-hidden="true" /> : <Copy size={18} strokeWidth={2.3} aria-hidden="true" />}<span role="status">{copied ? 'Đã chép' : 'Chép'}</span></button>;
  return <Panel title={draft.title} className="hk-form" onClose={desk.back} footer={phone
    // Thẻ <a> phải còn nguyên tới lúc máy mở app tin nhắn, nên sang bảng ghi ở khung hình kế tiếp.
    ? <>{copier('tq-soft')}<a className="tq-main" href={smsLink(phone, ready, apple)} onClick={() => requestAnimationFrame(sent)}><Send size={18} strokeWidth={2.4} aria-hidden="true" />Mở tin nhắn</a></>
    : shares ? <>{copier('tq-soft')}<button type="button" className="tq-main" disabled={!ready} onClick={() => { navigator.share({ text: ready }).then(sent, () => {}); }}><Send size={18} strokeWidth={2.4} aria-hidden="true" />Gửi qua app khác</button></>
      : <><Close onClick={desk.back} />{copier('tq-main')}</>}>
    <label className="px-draft"><span>Sửa lại theo ý bạn</span><textarea rows={3} maxLength={400} value={text} onChange={event => setText(event.target.value)} /></label>
    {others.length > 0 && <div className="hk-fill"><p className="hk-label">Đổi câu khác</p><Lines label="Đổi câu khác" arrow={false} lines={others} onPick={setText} /></div>}
    {talk && <LastTalk title={`Lần trước, ${dayMonth(talk.day)}`} text={talk.log.note} />}
  </Panel>;
}

// ---------------------------------------------------------------- Thêm và sửa người
export function PersonFormPanel({ id, start, desk }: { id: string | null; start?: Partial<PersonForm>; desk: Desk }) {
  const view = id ? desk.people.find(v => v.id === id) : undefined, [form, setForm] = useState(() => view ? personFormOf(view) : personForm(start)), [error, setError] = useState('');
  const set = (part: Partial<PersonForm>) => { setForm(now => ({ ...now, ...part })); setError(''); };
  const save = () => {
    const read = readPersonForm(form);
    if ('error' in read) { setError(read.error); return; }
    const change = personChange(form.id, read.person), old = view?.birthday, changes: LifeChange[] = [change], { birthday } = read;
    // Tên ngày sinh nhật tự điền thì đi theo tên người; tên bạn tự đặt thì giữ nguyên.
    const own = old && ![`Sinh nhật ${view.person.name}`, dateTitle('birthday', view.person.name)].includes(old.date.title);
    if (birthday) changes.push(dateChange(old?.id ?? null, { title: own ? old.date.title : dateTitle('birthday', read.person.name), kind: 'birthday', ...birthday, leap: birthday.lunar && !!old?.date.leap && old.date.month === birthday.month, remindDays: old?.date.remindDays ?? 3, personId: change.id, note: old?.date.note ?? '' }));
    else if (old) changes.push({ id: old.id, deleted: true });
    if (desk.save(changes, form.id ? 'Đã lưu.' : `Đã thêm ${callName(read.person.name)}.`)) desk.back();
  };
  return <Panel title={form.id ? 'Sửa thông tin' : 'Thêm người'} className="hk-form" error={error} onClose={desk.back} footer={form.id
    ? <Feet ask={`Xoá ${callName(view?.person.name ?? form.name)} và các lần liên lạc đã ghi? Ngày quan trọng vẫn giữ.`} onRemove={() => desk.save(deletePerson(desk.items, form.id!), `Đã xoá ${callName(view?.person.name ?? form.name)}. Ngày quan trọng vẫn giữ.`, true)}><button type="button" className="tq-main" onClick={save}>Lưu</button></Feet>
    : <><Close onClick={desk.back}>Huỷ</Close><button type="button" className="tq-main" onClick={save}>Lưu</button></>}>
    <Field label="Tên hoặc cách bạn gọi" className="tq-field-name"><input maxLength={60} value={form.name} placeholder="Mẹ, anh Hai, Linh" onChange={event => set({ name: event.target.value })} /></Field>
    <LookPick label="Quan hệ" options={PERSON_RELATIONS.map(key => [key, RELATION_LABELS[key], RELATION_LOOK[key]] as const)} value={form.relation} onPick={relation => set({ relation })} />
    <Options label="Bao lâu hỏi thăm một lần" options={[...CYCLE_OPTIONS.slice(1), CYCLE_OPTIONS[0]].map(([days, name]) => [days as number, name] as const)} value={form.cycleDays} onPick={cycleDays => set({ cycleDays })} />
    <Field label="Số điện thoại, không bắt buộc"><input inputMode="tel" autoComplete="off" maxLength={20} value={form.phone} placeholder="Để bấm là gọi, nhắn được ngay" onChange={event => set({ phone: event.target.value })} /></Field>
    <DayParts legend="Sinh nhật, không bắt buộc" value={form} onChange={set}><Toggle on={form.lunar} onPick={lunar => set({ lunar })}>Theo âm lịch</Toggle></DayParts>
    <Field label="Ghi chú, không bắt buộc"><textarea rows={2} maxLength={300} value={form.note} placeholder="Thích gì, đang lo chuyện gì" onChange={event => set({ note: event.target.value })} /></Field>
  </Panel>;
}

// ---------------------------------------------------------------- Ngày quan trọng
export function DatePanel({ id, desk }: { id: string; desk: Desk }) {
  const view = desk.dates.find(v => v.id === id);
  if (!view) return null;
  const { date } = view, look = DATE_LOOK[date.kind], person = desk.people.find(v => v.id === date.personId), gift = giftFor(view, giftViews(desk.items, desk.today));
  return <Panel title={date.title} tone={look.tone} cover={{ tag: DATE_LABELS[date.kind], note: upper(dateWords(view)), art: <Art name={look.art} size={122} /> }} onClose={desk.back}
    footer={<><button type="button" className="tq-soft" onClick={() => desk.open({ kind: 'date-form', id })}><Pencil size={18} strokeWidth={2.3} aria-hidden="true" />Sửa</button><button type="button" className="tq-main" onClick={desk.back}>Đã rõ</button></>}>
    <p className="hk-days"><strong>{view.daysLeft || 'Hôm nay'}</strong>{view.daysLeft ? ' ngày nữa' : ''}</p>
    {date.note && <section className="tq-box"><h4>Ghi chú</h4><p>{date.note}</p></section>}
    {gift ? <ul className="tq-list"><Row picture={<ArtTile name={desk.giftLook(gift.id).art} tone={desk.giftLook(gift.id).tone} />} title={gift.data.idea || 'Quà chưa có ý tưởng'} note={`${GIFT_STEPS[giftStep(gift.data.status)]}${gift.data.actual !== null ? `, đã chi ${brief(gift.data.actual)}` : gift.data.budget ? `, dự tính ${brief(gift.data.budget)}` : ''}`} onClick={() => desk.open({ kind: 'gift', id: gift.id })} /></ul> : date.kind !== 'memorial' && <button type="button" className="tq-soft tq-full" onClick={() => planGift(desk, view)}><Gift size={19} strokeWidth={2.3} aria-hidden="true" />Chuẩn bị quà cho dịp này</button>}
    {date.kind === 'birthday' && person && <><h4 className="hk-sub">Lời chúc gợi ý</h4><Lines label="Lời chúc gợi ý" lines={birthdayWishes(person.person.name, person.person.relation)} onPick={text => desk.open({ kind: 'write', about: 'date', id, text })} /></>}
    {person && <ul className="tq-list"><PersonRow view={person} desk={desk} /></ul>}
    <p className="tq-note">{date.remindDays ? `Nhắc trước ${units(`${date.remindDays} ngày`)}.` : 'Nhắc đúng ngày.'}</p>
  </Panel>;
}

const TITLE_HINT: Record<ImportantDate['kind'], string> = { birthday: 'Sinh nhật mẹ', anniversary: 'Ngày cưới ba mẹ', memorial: 'Giỗ ông nội', other: 'Cả nhà về quê' };
export function DateFormPanel({ id, start, desk }: { id: string | null; start?: Partial<DateForm>; desk: Desk }) {
  const view = id ? desk.dates.find(v => v.id === id) : undefined, [form, setForm] = useState(() => view ? dateFormOf(view) : dateForm(start)), [error, setError] = useState('');
  const set = (part: Partial<DateForm>) => { setForm(now => ({ ...now, ...part })); setError(''); };
  const auto = (kind: ImportantDate['kind'], personId: string | null) => { const person = desk.people.find(v => v.id === personId); return person ? dateTitle(kind, person.person.name) : ''; };
  // Chọn người hay đổi loại thì tên dịp tự điền theo, trừ khi bạn đã tự đặt tên.
  const put = (part: Partial<DateForm>) => set({ ...part, title: !form.title.trim() || form.title === auto(form.kind, form.personId) ? auto(part.kind ?? form.kind, part.personId === undefined ? form.personId : part.personId) : form.title });
  const save = () => {
    const read = readDateForm(form);
    if ('error' in read) { setError(read.error); return; }
    if (desk.save([dateChange(form.id, read.date)], form.id ? 'Đã lưu.' : `Đã thêm ${lower(read.date.title)}.`)) desk.back();
  };
  const year = Number(form.year);
  return <Panel title={form.id ? 'Sửa ngày quan trọng' : 'Ngày quan trọng'} className="hk-form" error={error} onClose={desk.back} footer={form.id
    ? <Feet ask={`Xoá ${lower(view?.date.title ?? 'ngày này')}?`} onRemove={() => desk.save([{ id: form.id!, deleted: true }], `Đã xoá ${lower(view?.date.title ?? form.title)}.`, true)}><button type="button" className="tq-main" onClick={save}>Lưu</button></Feet>
    : <><Close onClick={desk.back}>Huỷ</Close><button type="button" className="tq-main" onClick={save}>Lưu</button></>}>
    <LookPick label="Loại ngày" options={DATE_KINDS.map(kind => [kind, DATE_LABELS[kind], DATE_LOOK[kind]] as const)} value={form.kind} onPick={kind => put({ kind })} />
    {desk.people.length > 0 && <div className="hk-fill"><p className="hk-label">Của ai, không bắt buộc</p><WhoPick desk={desk} label="Của ai" value={form.personId} onPick={person => put({ personId: person?.id ?? null })} /></div>}
    <Field label="Tên dịp" className="tq-field-name"><input maxLength={80} value={form.title} placeholder={TITLE_HINT[form.kind]} onChange={event => set({ title: event.target.value })} /></Field>
    <DayParts legend="Ngày, tháng, năm gốc nếu nhớ" value={form} onChange={set}><Toggle on={form.lunar} onPick={lunar => set({ lunar, leap: lunar && form.leap })}>Theo âm lịch</Toggle>
      {form.lunar && <Toggle on={form.leap} onPick={leap => set({ leap })}>Tháng nhuận của năm gốc</Toggle>}{form.lunar && year >= 1900 && year <= 2100 && <p className="tq-note">Năm {year} là năm {lunarYearName(year)}.</p>}</DayParts>
    <Options label="Nhắc trước" options={[0, 1, 3, 7, 14, 30].map(days => [days, days ? units(`${days} ngày`) : 'Đúng ngày'] as const)} value={form.remindDays} onPick={remindDays => set({ remindDays })} />
    <Field label="Ghi chú, không bắt buộc"><textarea rows={2} maxLength={200} value={form.note} placeholder="Mua gì, chuẩn bị gì" onChange={event => set({ note: event.target.value })} /></Field>
  </Panel>;
}

// ---------------------------------------------------------------- Tìm
export function SearchPanel({ desk }: { desk: Desk }) {
  const [query, setQuery] = useState(''), { items, today, people, dates } = desk, asked = query.trim() !== '';
  const books = useMemo(() => ({ lent: lentViews(items, today), gifts: giftViews(items, today), got: gotViews(items) }), [items, today]), hit = useMemo(() => matcher(query), [query]);
  const found = {
    people: byTurn(people).filter(v => !asked || hit(v.person.name, v.person.note, v.person.phone, RELATION_LABELS[v.person.relation], ...v.logs.map(row => row.log.note))),
    dates: dates.filter(v => hit(v.date.title, v.date.note, v.person ?? '', DATE_LABELS[v.date.kind])), lent: books.lent.filter(v => hit(v.data.itemName, v.data.borrower, v.data.note)),
    gifts: books.gifts.filter(v => hit(v.data.recipient, v.data.occasion, v.data.idea, v.data.note)), got: books.got.filter(v => hit(v.data.giftName, v.data.giver, v.data.occasion, v.data.note)),
  };
  const count = Object.values(found).reduce((sum, list) => sum + list.length, 0);
  return <Panel title="Tìm trong Liên lạc" className="hk-search" focus="field" onClose={desk.back} top={<label className="hk-find"><Search size={21} strokeWidth={2.3} aria-hidden="true" /><input aria-label="Tìm trong Liên lạc" enterKeyHint="search" autoComplete="off" value={query} placeholder="Tên, dịp, món đồ, chuyện đã kể" onChange={event => setQuery(event.target.value)} /></label>}>
    {asked && <p className="tq-note" role="status">{count ? `Tìm thấy ${count}\u00a0mục.` : 'Không thấy gì khớp. Thử một chữ khác xem sao.'}</p>}
    {found.people.length > 0 && <ul className="tq-list" aria-label="Người">{found.people.map((view, i) => <PersonRow key={view.id} i={Math.min(i, 9)} view={view} desk={desk} />)}</ul>}
    {asked && found.dates.length > 0 && <section><h4 className="hk-sub">Ngày quan trọng</h4><ul className="tq-list">{found.dates.map(view => <DateRow key={view.id} view={view} desk={desk} />)}</ul></section>}
    {asked && found.lent.length > 0 && <section><h4 className="hk-sub">Đồ cho mượn</h4><ul className="tq-list">{found.lent.map(view => <LentRow key={view.id} view={view} desk={desk} />)}</ul></section>}
    {asked && found.gifts.length > 0 && <section><h4 className="hk-sub">Quà sẽ tặng, đã tặng</h4><ul className="tq-list">{found.gifts.map(view => <GiftRow key={view.id} view={view} desk={desk} />)}</ul></section>}
    {asked && found.got.length > 0 && <section><h4 className="hk-sub">Quà đã nhận</h4><ul className="tq-list">{found.got.map(view => <GotRow key={view.id} view={view} desk={desk} />)}</ul></section>}
  </Panel>;
}
