'use client';
import { useMemo, useState } from 'react';
import { BatteryMedium, CalendarHeart, Check, ChevronRight, Gift, Handshake, MessageCircle, Phone, Plus, Users } from 'lucide-react';
import type { QuickViewLaunch } from '../lib/app-quick-actions';
import { LifeDialog } from './life-dialog';
import { LifeSyncCard } from './life-sync-card';
import { useLifeSpace } from './use-life-space';
import { TodayTileCard, type TodayTile } from './motion-expand';
import { CONTACT_KINDS, DATE_KINDS, PERSON_RELATIONS, type ContactLog, type ImportantDate, type LifeChange, type Person } from '../lib/life-spaces';
import { CONTACT_LABELS, CYCLE_OPTIONS, DATE_LABELS, RELATION_LABELS, contactChange, cycleLabel, dateChange, dateText, dateViews, deletePerson, lastText, peopleToday, personChange, personViews, type DateView, type PersonView } from '../lib/people';
import { lunarToSolar, lunarYearName, solarToLunar } from '../lib/lunar';
import { dayKey } from '../lib/habits';
import { BatteryPanel, GiftPanel, LendPanel } from './people-more';
import { ArticleLink } from './life-article';
import { cycleProgress, initialsOf, nextCheckIn, weekAhead } from '../lib/people-bento';

const shortDate = (day: string) => `${Number(day.slice(8, 10))}/${Number(day.slice(5, 7))}`;
type PersonForm = { id: string | null; name: string; relation: Person['relation']; phone: string; cycleDays: number; note: string; bdDay: string; bdMonth: string; bdYear: string; bdLunar: boolean; error: string };
type DateForm = { id: string | null; title: string; kind: ImportantDate['kind']; day: string; month: string; year: string; lunar: boolean; leap: boolean; remindDays: number; personId: string; note: string; error: string };
type LogForm = { view: PersonView; kind: ContactLog['kind']; day: string; note: string };
type PeopleTab = 'people' | 'dates' | 'lend' | 'gifts' | 'battery';
const PEOPLE_TABS: [PeopleTab, string][] = [['people', 'Mọi người'], ['dates', 'Ngày quan trọng'], ['lend', 'Cho mượn'], ['gifts', 'Quà'], ['battery', 'Pin xã hội']];
// Thanh đáy: chữ ngắn cho mục đang mở, tên đầy đủ đọc cho trình đọc màn hình.
const DOCK: Record<PeopleTab, [string, typeof Users]> = { people: ['Mọi người', Users], dates: ['Ngày', CalendarHeart], lend: ['Cho mượn', Handshake], gifts: ['Quà', Gift], battery: ['Pin', BatteryMedium] };
const TILE_TONE: Record<Person['relation'], string> = { family: 'peach', friend: 'sky', work: 'lilac', other: 'mint' };
const phoneOf = (phone: string) => phone.replace(/[ .-]/g, '');
const intOr = (raw: string) => raw.trim() ? Number(raw) : null;

function birthdayOf(form: PersonForm): { ok: true; date: Pick<ImportantDate, 'month' | 'dayOfMonth' | 'year' | 'lunar'> | null } | { ok: false } {
  if (!form.bdDay.trim() && !form.bdMonth.trim()) return { ok: true, date: null };
  const day = intOr(form.bdDay), month = intOr(form.bdMonth), year = intOr(form.bdYear);
  if (!day || !month || month > 12 || day > (form.bdLunar ? 30 : 31) || (year !== null && (year < 1900 || year > 2100))) return { ok: false };
  return { ok: true, date: { dayOfMonth: day, month, year, lunar: form.bdLunar } };
}

export function PeopleWorkspace({ notify, initialQuick }: { notify: (message: string) => void; initialQuick?: QuickViewLaunch | null }) {
  const space = useLifeSpace('people');
  const today = dayKey(new Date());
  const people = useMemo(() => personViews(space.items, today), [space.items, today]);
  const dates = useMemo(() => dateViews(space.items, today), [space.items, today]);
  const blankPerson = (): PersonForm => ({ id: null, name: '', relation: 'family', phone: '', cycleDays: 30, note: '', bdDay: '', bdMonth: '', bdYear: '', bdLunar: false, error: '' });
  const blankDate = (): DateForm => ({ id: null, title: '', kind: 'birthday', day: '', month: '', year: '', lunar: false, leap: false, remindDays: 3, personId: '', note: '', error: '' });
  const [tab, setTab] = useState<PeopleTab>(() => PEOPLE_TABS.some(([id]) => id === initialQuick?.view) ? initialQuick!.view as PeopleTab : 'people');
  const [personForm, setPersonForm] = useState<PersonForm | null>(() => initialQuick?.view === 'new' ? blankPerson() : null);
  const [dateForm, setDateForm] = useState<DateForm | null>(null);
  const [log, setLog] = useState<LogForm | null>(null);
  const [detail, setDetail] = useState<string | null>(null);
  if (!space.ready) return <div className="mini-app-content life-app people-app"><p role="status">Đang mở danh bạ…</p></div>;
  const apply = (changes: LifeChange[], message: string) => { const r = space.apply(changes); notify(r.ok ? message : r.reason); return r.ok; };
  const due = people.filter(p => p.due);
  const soon = dates.filter(d => d.daysLeft <= 30);
  const lunarToday = solarToLunar(today);
  const open = detail ? people.find(p => p.id === detail) ?? null : null;
  const next = nextCheckIn(people), week = weekAhead(dates, today);
  const longToday = new Date(today + 'T12:00:00Z').toLocaleDateString('vi-VN', { weekday: 'long', day: 'numeric', month: 'numeric', timeZone: 'UTC' }).replace(/^./, c => c.toLocaleUpperCase('vi-VN'));

  const savePerson = () => {
    if (!personForm) return;
    const name = personForm.name.trim(), phone = personForm.phone.trim(), bd = birthdayOf(personForm);
    if (!name) { setPersonForm({ ...personForm, error: 'Nhập tên.' }); return; }
    if (phone && !/^[+\d][\d .-]{2,19}$/.test(phone)) { setPersonForm({ ...personForm, error: 'Số điện thoại chỉ gồm chữ số, dấu cách, dấu chấm hoặc gạch.' }); return; }
    if (!bd.ok) { setPersonForm({ ...personForm, error: 'Ngày sinh chưa đúng: ngày, tháng và năm (nếu có).' }); return; }
    const change = personChange(personForm.id, { name, relation: personForm.relation, phone, cycleDays: personForm.cycleDays, note: personForm.note.trim() });
    const existing = personForm.id ? dates.find(d => d.date.personId === personForm.id && d.date.kind === 'birthday') : undefined;
    const changes: LifeChange[] = [change];
    if (bd.date) changes.push(dateChange(existing?.id ?? null, { title: `Sinh nhật ${name}`, kind: 'birthday', ...bd.date, leap: false, remindDays: existing?.date.remindDays ?? 3, personId: change.id, note: existing?.date.note ?? '' }));
    else if (existing) changes.push({ id: existing.id, deleted: true });
    if (apply(changes, personForm.id ? 'Đã lưu.' : `Đã thêm ${name}.`)) setPersonForm(null);
  };
  const saveDate = () => {
    if (!dateForm) return;
    const title = dateForm.title.trim(), day = intOr(dateForm.day), month = intOr(dateForm.month), year = intOr(dateForm.year);
    if (!title || !day || !month || month > 12 || day > (dateForm.lunar ? 30 : 31)) { setDateForm({ ...dateForm, error: 'Nhập tên dịp, ngày và tháng.' }); return; }
    if (dateForm.lunar && dateForm.leap && year !== null && !lunarToSolar(day, month, year, true)) { setDateForm({ ...dateForm, error: `Năm ${year} không có tháng ${month} nhuận.` }); return; }
    const change = dateChange(dateForm.id, { title, kind: dateForm.kind, month, dayOfMonth: day, year, lunar: dateForm.lunar, leap: dateForm.lunar && dateForm.leap, remindDays: dateForm.remindDays, personId: dateForm.personId || null, note: dateForm.note.trim() });
    const r = space.apply([change]);
    if (!r.ok) { setDateForm({ ...dateForm, error: 'Ngày tháng chưa hợp lệ, ví dụ 30/2 dương lịch không có.' }); return; }
    notify(dateForm.id ? 'Đã lưu.' : `Đã thêm ${title}.`); setDateForm(null);
  };
  const editDate = (view: DateView) => setDateForm({ id: view.id, title: view.date.title, kind: view.date.kind, day: String(view.date.dayOfMonth), month: String(view.date.month), year: view.date.year ? String(view.date.year) : '', lunar: view.date.lunar, leap: view.date.leap, remindDays: view.date.remindDays, personId: view.date.personId ?? '', note: view.date.note, error: '' });
  const editPerson = (view: PersonView) => setPersonForm({ id: view.id, ...view.person, bdDay: view.birthday ? String(view.birthday.date.dayOfMonth) : '', bdMonth: view.birthday ? String(view.birthday.date.month) : '', bdYear: view.birthday?.date.year ? String(view.birthday.date.year) : '', bdLunar: view.birthday?.date.lunar ?? false, error: '' });

  return <div className="mini-app-content life-app people-app">
    {/* Bento Sống theo màn Kế hoạch của Color Bento (ScreenBench, MIT © 2026 ScreenBench): hàng chào, khối tím có tranh 3D,
        dải ngày, lưới 2 cột (người cần hỏi thăm, dịp sắp tới, ba nút nhanh), hàng trắng cho từng người, thanh đáy viên đen. */}
    <header className="px-head bento">
      <span className="px-head-badge" aria-hidden="true"><Users size={20} /></span>
      <div><h2>Giữ liên lạc</h2><p>{longToday} · {lunarToday.day}/{lunarToday.month} âm lịch</p></div>
      <button type="button" className="px-add" aria-label={tab === 'dates' ? 'Thêm ngày quan trọng' : 'Thêm người'} onClick={() => tab === 'dates' ? setDateForm(blankDate()) : setPersonForm(blankPerson())}><Plus size={21} aria-hidden="true" /></button>
    </header>

    <section className="px-hero bento" aria-labelledby="people-now-title">
      <div className="px-hero-text">
        <h3 id="people-now-title">{!next ? (people.length ? <>Ai cũng<br />đúng nhịp</> : <>Thêm người<br />thân đầu tiên</>) : next.due ? <>Hỏi thăm<br />{next.view.person.name}</> : <>Sắp tới lượt<br />{next.view.person.name}</>}</h3>
        <p>{!next ? (people.length ? 'Chưa ai đặt chu kỳ hỏi thăm.' : 'Bố mẹ, anh chị em, bạn thân… App nhắc khi đến lúc, không tự gửi gì.') : next.due ? `${lastText(next.view)} · ${cycleLabel(next.view.person.cycleDays).toLowerCase()}` : `Còn ${next.daysLeft} ngày · ${cycleLabel(next.view.person.cycleDays).toLowerCase()}`}</p>
        {people.length > 0 ? <span className="px-stack" aria-label={due.length ? `${due.length} người đến lúc hỏi thăm` : `${people.length} người`}>
          {(due.length ? due : people).slice(0, 3).map(view => <span key={view.id} aria-hidden="true">{initialsOf(view.person.name)}</span>)}
          {(due.length || people.length) > 3 && <span className="px-stack-more" aria-hidden="true">+{(due.length || people.length) - 3}</span>}
        </span> : <button type="button" className="px-cta" onClick={() => setPersonForm(blankPerson())}><Plus size={16} aria-hidden="true" />Thêm người</button>}
      </div>
      <img className="px-hero-art" src="/record-art/calendar-desk-v1.webp" alt="" aria-hidden="true" decoding="async" />
    </section>

    {tab === 'people' && <section aria-label="Mọi người" className="people-section px-section bento">
      <div className="px-week" role="list" aria-label="7 ngày tới">{week.map(cell => <span role="listitem" key={cell.day} data-today={cell.today || undefined} aria-label={`${cell.label} ${shortDate(cell.day)}${cell.marks.length ? ': ' + cell.marks.join(', ') : ''}`}><small>{cell.label}</small><b>{cell.number}</b>{cell.marks.length > 0 && <i aria-hidden="true" />}</span>)}</div>

      {(next || soon.length > 0) && <>
        <div className="px-subhead"><h3>Người thân</h3>{people.length > 0 && <span>Đúng nhịp {people.length - due.length}/{people.length}</span>}</div>
        <div className="px-bento">
          {next ? <button type="button" className="px-feature" data-due={next.due || undefined} onClick={() => setDetail(next.view.id)}>
            <span className="px-tag">{RELATION_LABELS[next.view.person.relation]}</span>
            <strong>{next.view.person.name}</strong>
            <small>{next.view.last === null ? 'Chưa ghi lần liên lạc nào' : `Lần cuối ${next.view.daysSince === 0 ? 'hôm nay' : `${next.view.daysSince} ngày trước`}`}<br />{cycleLabel(next.view.person.cycleDays)}</small>
            <span className="px-feature-foot"><span className="px-mini-avatar" aria-hidden="true">{initialsOf(next.view.person.name)}</span><span><small>{next.due ? 'Đến lúc hỏi thăm' : 'Lượt kế tiếp'}</small><b>{next.due ? (next.view.last === null ? 'Chưa hỏi thăm' : next.view.overdueDays ? `Quá ${next.view.overdueDays} ngày` : 'Đúng hôm nay') : `Còn ${next.daysLeft} ngày`}</b></span></span>
          </button> : <button type="button" className="px-feature" onClick={() => setPersonForm(blankPerson())}><span className="px-tag">Bắt đầu</span><strong>Thêm người thân</strong><small>Chọn bao lâu muốn hỏi thăm một lần.</small></button>}
          {soon[0] ? <button type="button" className="px-event" data-kind={soon[0].date.kind} onClick={() => editDate(soon[0]!)}>
            <span className="px-tag">{DATE_LABELS[soon[0].date.kind]}</span>
            <strong>{soon[0].date.title}</strong>
            <small>{shortDate(soon[0].next)}{soon[0].date.lunar ? ` · ${dateText(soon[0].date)}` : ''}<br />{soon[0].label}</small>
          </button> : <button type="button" className="px-event" onClick={() => { setTab('dates'); setDateForm(blankDate()); }}><span className="px-tag">Ngày quan trọng</span><strong>Thêm một dịp</strong><small>Sinh nhật, ngày giỗ, kỷ niệm…</small></button>}
          <div className="px-quick" role="group" aria-label={next ? `Liên lạc nhanh với ${next.view.person.name}` : 'Liên lạc nhanh'}>
            {next?.view.person.phone ? <><a aria-label={`Gọi ${next.view.person.name}`} href={`tel:${phoneOf(next.view.person.phone)}`}><Phone size={19} aria-hidden="true" /></a><a aria-label={`Nhắn tin cho ${next.view.person.name}`} href={`sms:${phoneOf(next.view.person.phone)}`}><MessageCircle size={19} aria-hidden="true" /></a></>
              : <button type="button" aria-label={next ? `Xem ${next.view.person.name}` : 'Thêm người'} onClick={() => next ? setDetail(next.view.id) : setPersonForm(blankPerson())}>{next ? <ChevronRight size={20} aria-hidden="true" /> : <Plus size={19} aria-hidden="true" />}</button>}
            <button type="button" aria-label={next ? `Ghi đã liên lạc với ${next.view.person.name}` : 'Thêm ngày quan trọng'} onClick={() => next ? setLog({ view: next.view, kind: 'call', day: today, note: '' }) : setDateForm(blankDate())}>{next ? <Check size={20} strokeWidth={2.6} aria-hidden="true" /> : <CalendarHeart size={19} aria-hidden="true" />}</button>
          </div>
        </div>
      </>}

      {people.filter(view => view.id !== next?.view.id).length > 0 && <ul className="px-rows">{people.filter(view => view.id !== next?.view.id).map(view => {
        const cycle = cycleProgress(view);
        return <li key={view.id} className="px-row" data-tone={TILE_TONE[view.person.relation]}>
          <button type="button" className="px-row-open" onClick={() => setDetail(view.id)}>
            <span className="px-row-avatar" aria-hidden="true">{initialsOf(view.person.name)}</span>
            <span className="px-row-text"><strong>{view.person.name} · {RELATION_LABELS[view.person.relation]}</strong><small>{view.last === null ? `Chưa liên lạc · ${cycleLabel(view.person.cycleDays).toLowerCase()}` : `${lastText(view)} · ${cycle.text}`}</small></span>
          </button>
          {view.due ? <button type="button" className="px-pill" onClick={() => setLog({ view, kind: 'call', day: today, note: '' })} aria-label={`Ghi đã liên lạc với ${view.person.name}`}>Hỏi thăm</button>
            : <span className="px-row-note">{view.person.cycleDays && view.daysSince !== null ? `Còn ${view.person.cycleDays - view.daysSince} ngày` : 'Không nhắc'}</span>}
        </li>;
      })}</ul>}
      {soon.length > 1 && <>
        <div className="px-subhead"><h3>Ngày sắp tới</h3><button type="button" onClick={() => setTab('dates')}>Tất cả<ChevronRight size={14} aria-hidden="true" /></button></div>
        <ul className="px-dates">{soon.slice(1, 4).map(view => <DateTile key={view.id} view={view} onOpen={() => editDate(view)} />)}</ul>
      </>}
    </section>}

    {tab === 'dates' && <section aria-label="Ngày quan trọng" className="people-section">
      <ul className="px-dates bento">{dates.map(view => <DateTile key={view.id} view={view} onOpen={() => editDate(view)} />)}</ul>
      {!dates.length && <p className="commit-empty">Sinh nhật, ngày cưới, ngày giỗ ông bà… Ghi được cả ngày âm lịch, app tự đổi ra ngày dương mỗi năm.</p>}
      <ArticleLink id="ngay-quan-trong" />
      <p className="life-caption">Ngày âm lịch đổi theo lịch Việt Nam (múi giờ +7). Giỗ ngày 30 rơi vào tháng thiếu thì tính ngày 29.</p>
    </section>}

    {tab === 'lend' && <LendPanel space={space} today={today} notify={notify} />}
    {tab === 'gifts' && <GiftPanel space={space} today={today} notify={notify} />}
    {tab === 'battery' && <BatteryPanel space={space} today={today} notify={notify} />}

    <LifeSyncCard space={space} what="danh bạ giữ liên lạc" stored="Tên, số điện thoại, lần liên lạc, ngày quan trọng, đồ cho mượn, quà tặng và pin xã hội bạn đã ghi" notify={notify} />

    <nav className="px-dock-wrap bento" aria-label="Phần"><div className="px-dock">{PEOPLE_TABS.map(([id, label]) => { const [short, Icon] = DOCK[id]; return <button type="button" key={id} aria-label={label} aria-current={tab === id ? 'page' : undefined} onClick={() => setTab(id)}><Icon size={21} aria-hidden="true" /><span aria-hidden="true">{short}</span></button>; })}</div></nav>

    {open && <LifeDialog title={open.person.name} onClose={() => setDetail(null)} className="habits-sheet" scrollBody footer={<div className="life-actions"><button type="button" className="life-secondary" onClick={() => { setDetail(null); editPerson(open); }}>Sửa</button><button type="button" className="life-primary" onClick={() => { setDetail(null); setLog({ view: open, kind: 'call', day: today, note: '' }); }}>Ghi đã liên lạc</button></div>}>
      <p className="life-caption">{RELATION_LABELS[open.person.relation]} · {cycleLabel(open.person.cycleDays)}{open.person.phone ? ` · ${open.person.phone}` : ''}</p>
      {open.birthday && <p>🎂 Sinh nhật {dateText(open.birthday.date)} · {open.birthday.label.toLowerCase()}</p>}
      {open.person.note && <p>{open.person.note}</p>}
      <h4 className="ledger-subhead">Các lần liên lạc</h4>
      {open.logs.length ? <ul className="ledger-template-list">{open.logs.slice(0, 30).map(row => <li key={row.id}><span>{shortDate(row.day)}/{row.day.slice(0, 4)} · {CONTACT_LABELS[row.log.kind]}{row.log.note ? ` · ${row.log.note}` : ''}</span><button type="button" className="life-text-button" onClick={() => apply([{ id: row.id, deleted: true }], 'Đã bỏ lần ghi này.')}>Bỏ</button></li>)}</ul> : <p className="life-caption">Chưa có lần nào.</p>}
    </LifeDialog>}

    {log && <LifeDialog title={`Đã liên lạc với ${log.view.person.name}`} onClose={() => setLog(null)} className="habits-sheet" footer={<div className="life-actions"><button type="button" className="life-secondary" onClick={() => setLog(null)}>Huỷ</button><button type="button" className="life-primary" onClick={() => { if (apply([contactChange(log.view.id, log.day, log.kind, log.note.trim())], `Đã ghi: ${CONTACT_LABELS[log.kind].toLowerCase()} ${log.view.person.name}.`)) setLog(null); }}>Lưu</button></div>}>
      <div className="life-chips" role="group" aria-label="Cách liên lạc">{CONTACT_KINDS.map(k => <button type="button" key={k} aria-pressed={log.kind === k} className={log.kind === k ? 'selected' : ''} onClick={() => setLog({ ...log, kind: k })}>{CONTACT_LABELS[k]}</button>)}</div>
      <label>Ngày<input type="date" max={today} value={log.day} onChange={e => setLog({ ...log, day: e.target.value || today })} /></label>
      <label>Nói chuyện gì (tuỳ chọn)<input maxLength={200} value={log.note} placeholder="Hỏi thăm sức khoẻ, hẹn cuối tuần…" onChange={e => setLog({ ...log, note: e.target.value })} /></label>
    </LifeDialog>}

    {personForm && <LifeDialog title={personForm.id ? 'Sửa' : 'Thêm người'} onClose={() => setPersonForm(null)} className="habits-sheet" scrollBody footer={<div className="life-actions">{personForm.id ? <button type="button" className="life-secondary" onClick={() => { if (apply(deletePerson(space.items, personForm.id!), `Đã xoá ${personForm.name}. Các ngày quan trọng vẫn giữ.`)) setPersonForm(null); }}>Xoá</button> : <button type="button" className="life-secondary" onClick={() => setPersonForm(null)}>Huỷ</button>}<button type="button" className="life-primary" onClick={savePerson}>Lưu</button></div>}>
      <label>Tên hoặc cách bạn gọi<input maxLength={60} value={personForm.name} placeholder="Mẹ, anh Hai, Linh…" onChange={e => setPersonForm({ ...personForm, name: e.target.value, error: '' })} /></label>
      <div className="life-chips" role="group" aria-label="Quan hệ">{PERSON_RELATIONS.map(r => <button type="button" key={r} aria-pressed={personForm.relation === r} className={personForm.relation === r ? 'selected' : ''} onClick={() => setPersonForm({ ...personForm, relation: r })}>{RELATION_LABELS[r]}</button>)}</div>
      <label>Bao lâu muốn hỏi thăm một lần<select value={personForm.cycleDays} onChange={e => setPersonForm({ ...personForm, cycleDays: Number(e.target.value) })}>{CYCLE_OPTIONS.map(([d, label]) => <option key={d} value={d}>{label}</option>)}</select></label>
      <label>Số điện thoại (tuỳ chọn)<input inputMode="tel" maxLength={20} value={personForm.phone} onChange={e => setPersonForm({ ...personForm, phone: e.target.value, error: '' })} /></label>
      <fieldset className="life-scale"><legend>Sinh nhật (tuỳ chọn)</legend>
        <div className="people-date"><input aria-label="Ngày sinh" inputMode="numeric" placeholder="Ngày" value={personForm.bdDay} onChange={e => setPersonForm({ ...personForm, bdDay: e.target.value.replace(/\D/g, '').slice(0, 2), error: '' })} /><input aria-label="Tháng sinh" inputMode="numeric" placeholder="Tháng" value={personForm.bdMonth} onChange={e => setPersonForm({ ...personForm, bdMonth: e.target.value.replace(/\D/g, '').slice(0, 2), error: '' })} /><input aria-label="Năm sinh" inputMode="numeric" placeholder="Năm" value={personForm.bdYear} onChange={e => setPersonForm({ ...personForm, bdYear: e.target.value.replace(/\D/g, '').slice(0, 4), error: '' })} /></div>
        <label className="commit-check"><input type="checkbox" checked={personForm.bdLunar} onChange={e => setPersonForm({ ...personForm, bdLunar: e.target.checked })} />Theo âm lịch</label>
      </fieldset>
      <label>Ghi chú<input maxLength={300} value={personForm.note} placeholder="Thích gì, đang lo chuyện gì…" onChange={e => setPersonForm({ ...personForm, note: e.target.value })} /></label>
      {personForm.error && <p className="habits-error" role="alert">{personForm.error}</p>}
    </LifeDialog>}

    {dateForm && <LifeDialog title={dateForm.id ? 'Sửa ngày quan trọng' : 'Ngày quan trọng'} onClose={() => setDateForm(null)} className="habits-sheet" scrollBody footer={<div className="life-actions">{dateForm.id ? <button type="button" className="life-secondary" onClick={() => { if (apply([{ id: dateForm.id!, deleted: true }], 'Đã xoá.')) setDateForm(null); }}>Xoá</button> : <button type="button" className="life-secondary" onClick={() => setDateForm(null)}>Huỷ</button>}<button type="button" className="life-primary" onClick={saveDate}>Lưu</button></div>}>
      <div className="life-chips" role="group" aria-label="Loại">{DATE_KINDS.map(k => <button type="button" key={k} aria-pressed={dateForm.kind === k} className={dateForm.kind === k ? 'selected' : ''} onClick={() => setDateForm({ ...dateForm, kind: k })}>{DATE_LABELS[k]}</button>)}</div>
      <label>Tên dịp<input maxLength={80} value={dateForm.title} placeholder={dateForm.kind === 'memorial' ? 'Giỗ ông nội' : dateForm.kind === 'anniversary' ? 'Ngày cưới' : 'Sinh nhật mẹ'} onChange={e => setDateForm({ ...dateForm, title: e.target.value, error: '' })} /></label>
      <label className="commit-check"><input type="checkbox" checked={dateForm.lunar} onChange={e => setDateForm({ ...dateForm, lunar: e.target.checked, leap: false, error: '' })} />Theo âm lịch</label>
      <div className="people-date"><input aria-label="Ngày" inputMode="numeric" placeholder="Ngày" value={dateForm.day} onChange={e => setDateForm({ ...dateForm, day: e.target.value.replace(/\D/g, '').slice(0, 2), error: '' })} /><input aria-label="Tháng" inputMode="numeric" placeholder="Tháng" value={dateForm.month} onChange={e => setDateForm({ ...dateForm, month: e.target.value.replace(/\D/g, '').slice(0, 2), error: '' })} /><input aria-label="Năm gốc (tuỳ chọn)" inputMode="numeric" placeholder="Năm" value={dateForm.year} onChange={e => setDateForm({ ...dateForm, year: e.target.value.replace(/\D/g, '').slice(0, 4), error: '' })} /></div>
      {dateForm.lunar && <label className="commit-check"><input type="checkbox" checked={dateForm.leap} onChange={e => setDateForm({ ...dateForm, leap: e.target.checked, error: '' })} />Tháng nhuận (năm gốc)</label>}
      {dateForm.lunar && dateForm.year && Number(dateForm.year) >= 1900 && <p className="life-caption">Năm {dateForm.year} là năm {lunarYearName(Number(dateForm.year))}.</p>}
      <label>Nhắc trước<select value={dateForm.remindDays} onChange={e => setDateForm({ ...dateForm, remindDays: Number(e.target.value) })}>{[0, 1, 3, 7, 14, 30].map(n => <option key={n} value={n}>{n === 0 ? 'Đúng ngày' : `${n} ngày`}</option>)}</select></label>
      {people.length > 0 && <label>Gắn với người (tuỳ chọn)<select value={dateForm.personId} onChange={e => setDateForm({ ...dateForm, personId: e.target.value })}><option value="">Không gắn</option>{people.map(p => <option key={p.id} value={p.id}>{p.person.name}</option>)}</select></label>}
      <label>Ghi chú<input maxLength={200} value={dateForm.note} placeholder="Mua gì, chuẩn bị gì…" onChange={e => setDateForm({ ...dateForm, note: e.target.value })} /></label>
      {dateForm.error && <p className="habits-error" role="alert">{dateForm.error}</p>}
    </LifeDialog>}
  </div>;
}

// Thẻ một ngày quan trọng: ô ngày lớn, tên dịp, loại, âm lịch, người gắn và số ngày còn lại.
function DateTile({ view, onOpen }: { view: DateView; onOpen: () => void }) {
  return <li className="px-date" data-kind={view.date.kind} data-today={view.daysLeft === 0 || undefined}><button type="button" onClick={onOpen}>
    <span className="px-date-day" aria-hidden="true"><b>{Number(view.next.slice(8, 10))}</b><small>th {Number(view.next.slice(5, 7))}</small></span>
    <span className="px-date-text"><strong>{view.date.title}</strong><small>{DATE_LABELS[view.date.kind]} · {dateText(view.date)}{view.date.lunar ? ` · năm nay ${shortDate(view.next)}` : ''}{view.person ? ` · ${view.person}` : ''}</small></span>
    <span className="px-date-left" data-tone={view.daysLeft === 0 ? 'today' : view.daysLeft <= view.date.remindDays ? 'soon' : 'later'}>{view.label}</span>
  </button></li>;
}

// Hôm nay: dates in their reminder window and up to three people due for a check-in.
// Góc Giữ liên lạc trên Hôm nay: dùng chung cho thẻ đứng riêng và ô trong lưới bento.
export function usePeopleTodayTile(today: string, onOpen: () => void): TodayTile | null {
  const space = useLifeSpace('people');
  const view = useMemo(() => peopleToday(space.items, today), [space.items, today]);
  if (!space.ready || (!view.dates.length && !view.people.length)) return null;
  const first = view.dates[0], person = view.people[0], more = view.dates.length + view.people.length - 1;
  return {
    id: 'people', className: 'people-today', title: 'Giữ liên lạc', short: 'Giữ liên lạc', icon: Users, colors: ['#4FE3B0', '#5AB8FF'],
    line: (first ? `${first.date.title} · ${first.label}` : `Hỏi thăm ${person!.person.name}`) + (more > 0 ? ` · thêm ${more}` : ''),
    body: <>
    <ul>{view.dates.map(d => <li key={d.id}><button type="button" onClick={onOpen}><span className="due-soon-text"><strong>{d.date.title}</strong><small>{dateText(d.date)}</small></span><span className="due-chip" data-tone={d.daysLeft === 0 ? 'today' : 'soon'}>{d.label}</span></button></li>)}
      {view.people.map(p => <li key={p.id}><button type="button" onClick={onOpen}><span className="due-soon-text"><strong>Hỏi thăm {p.person.name}</strong><small>{lastText(p)}</small></span><ChevronRight size={16} aria-hidden="true" /></button></li>)}</ul>
    </>,
    openLabel: 'Mở Người thân', onOpen,
  };
}
export function PeopleTodayCard({ today, onOpen }: { today: string; onOpen: () => void }) {
  const tile = usePeopleTodayTile(today, onOpen);
  return tile ? <TodayTileCard tile={tile} /> : null;
}
