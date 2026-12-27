'use client';
// Ví · Trang Làm thêm (ca làm theo giờ, nguồn thu phụ) và trang Sự kiện (ngân sách cho Tết, đám cưới, sinh nhật, chuyến đi).
// Phép tính ở lib/money-more.ts, lib/money-long.ts, lib/tidy-more.ts; biểu mẫu ở work-event-panels.tsx; khung trang ở wallet-page-kit.tsx và wallet-page-parts.tsx.
import { useState } from 'react';
import { CalendarHeart, Clock, Coins, Link2, MapPin, Pencil, Plus, Undo2, Unlink } from 'lucide-react';
import type { PageProps } from './commitments-workspace';
import { LifeSyncCard } from './life-sync-card';
import { useMoneyChanges } from './use-money-changes';
import { WageNote } from './wage-note';
import { CATEGORY_TONES } from './wallet-home-cards';
import { Agenda, HeroStats, HeroTag, Meter, MonthBars, MonthTag, NowButton, PageHero, PageTabs, RowInside, Sum, WalletPage, WayRow, sized, type AgendaRow, type PageTone } from './wallet-page-kit';
import { GhostLine, GoalRow, HeroCols, IdeaTiles, Rooms, Ticks, type Idea } from './wallet-page-parts';
import { SyncTicket } from './wallet-shared-panels';
import { EventLinePanel, EventLinkPanel, EventPanel, EventSpendPanel, PlacePanel, ShiftPanel, SideIncomePanel, SidePanel, TripSavePanel, type EventForm, type EventLineForm, type PlaceForm, type ShiftForm, type SideForm, type SideIncomeForm, type SpendForm } from './work-event-panels';
import type { EventBudget, Expense, Income, LifeChange, LifeItem, SideSource, WorkPlace, WorkShift } from '../lib/life-spaces';
import { followExpense } from '../lib/commitments';
import { dayKey } from '../lib/habits';
import { amountOf, expenseChange, incomeChange, shiftMonth as nextMonth, vnd } from '../lib/ledger';
import { wageCheck } from '../lib/min-wage';
import { tripNights, tripSavings, tripWith } from '../lib/money-long';
import { EVENT_IDEAS, SIDE_LABELS, deleteEvent, deleteEventItem, eventChange, eventItemChange, eventViews, linkExpense, placeChange, recentExpenses, settleMonth, shiftChange, shiftMonth, shiftPay, sideChange, sideViews, unsettleMonth } from '../lib/money-more';
import { TRIP_TASK_LIMIT, addTripTasks, missingTripIdeas, removeTripTask, toggleTripTask, tripTaskProgress, tripTasks } from '../lib/tidy-more';
import { firstDays, lastDay, monthDays, recentMonths } from '../lib/wallet-pages';
import { linePicture, wordPicture, type PictureId } from '../lib/wallet-picture';
import { upperFirst } from '../lib/wallet-panel';
import { dayMonth, dayName, roundMoney } from '../lib/wallet-widget';

/** Nửa giờ thì viết 4,5 giờ; lẻ hơn thì viết 4g20 để không phải làm tròn. */
const hours = (minutes: number) => minutes % 30 ? `${Math.floor(minutes / 60)}g${String(minutes % 60).padStart(2, '0')}` : `${String(minutes / 60).replace('.', ',')} giờ`;
const Sync = ({ space, notify }: { space: ReturnType<typeof useMoneyChanges>['money']; notify: PageProps['notify'] }) => <LifeSyncCard Panel={SyncTicket} space={space} what="sổ tiền" stored="Chi tiêu, khoản thu, hóa đơn, nợ, hũ, ngày không chi, thử thách tiết kiệm, tài sản, đầu tư, hưu trí, ca làm thêm và ngân sách sự kiện" notify={notify} />;

// ---------- Làm thêm: ca làm và nguồn thu phụ ----------
const PLACE_IDEAS: readonly Idea[] = [{ title: 'Quán cà phê', picture: 'meal', tone: 'peach', text: 'Lương giờ' }, { title: 'Gia sư', picture: 'study', tone: 'yellow', text: 'Lương giờ' }, { title: 'Giao hàng', picture: 'scooter', tone: 'mint', text: 'Lương giờ' }, { title: 'Cửa hàng', picture: 'shopping', tone: 'violet', text: 'Lương giờ' }];
const SIDE_LOOKS: Record<SideSource['kind'], readonly [PictureId, PageTone]> = { freelance: ['desk', 'sky'], sales: ['shopping', 'pink'], content: ['phone', 'violet'], tutor: ['study', 'yellow'], other: ['work', 'gray'] };
const SIDE_IDEAS: readonly (Idea & { kind: SideSource['kind'] })[] = [{ title: 'Bán hàng', picture: 'shopping', tone: 'pink', text: 'Thêm mới', kind: 'sales' }, { title: 'Dạy kèm', picture: 'study', tone: 'yellow', text: 'Thêm mới', kind: 'tutor' }, { title: 'Viết bài', picture: 'phone', tone: 'violet', text: 'Thêm mới', kind: 'content' }, { title: 'Thiết kế', picture: 'desk', tone: 'sky', text: 'Thêm mới', kind: 'freelance' }];

export function SideJobWorkspace({ notify, hidden, eye, tips }: PageProps) {
  const { money: space, apply, done } = useMoneyChanges(notify), today = dayKey(new Date()), items = space.items as readonly LifeItem[];
  const [tab, setTab] = useState<'shifts' | 'sources'>('shifts'), [month, setMonth] = useState(today.slice(0, 7)), [picked, setPicked] = useState<string | null>(null), [all, setAll] = useState(false);
  const [shift, setShift] = useState<ShiftForm | null>(null), [place, setPlace] = useState<PlaceForm | null>(null), [side, setSide] = useState<SideForm | null>(null), [income, setIncome] = useState<SideIncomeForm | null>(null);
  if (!space.ready) return <p role="status">Đang mở…</p>;
  const amount = (n: number) => hidden ? '••••' : vnd(n), brief = (n: number) => hidden ? '••••' : roundMoney(n), places = items.filter(i => i.kind === 'place').map(i => ({ id: i.id, p: i.data as unknown as WorkPlace })).sort((a, b) => a.p.name.localeCompare(b.p.name, 'vi')), sides = sideViews(items, today), m = shiftMonth(items, month);
  const lowPlaces = places.flatMap(p => { const check = wageCheck(p.p.hourlyRate, today); return check ? [{ name: p.p.name, check }] : []; });
  const placeWage = place && wageCheck(amountOf(place.rate), today), shiftWage = shift?.day ? wageCheck(amountOf(shift.rate), shift.day, false) : null;
  const newPlace = (name = '') => setPlace({ id: null, name, rate: '', sideId: '', note: '', error: '' }), newSide = (name = '', kind: SideSource['kind'] = 'freelance') => setSide({ id: null, name, kind, note: '', error: '' }), day = month === today.slice(0, 7) ? today : lastDay(month);
  const openShift = () => { const p = places[0]; if (!p) { newPlace(); return; } setShift({ id: null, placeId: p.id, day, start: '18:00', end: '22:00', rate: String(p.p.hourlyRate), bonus: '', note: '', error: '' }); };
  const saveShift = (keep = false) => {
    if (!shift) return false;
    const p = places.find(x => x.id === shift.placeId), rate = amountOf(shift.rate), bonus = shift.bonus.trim() ? amountOf(shift.bonus) : 0;
    if (!p || !shift.day || !shift.start || !shift.end || shift.start === shift.end || rate === null || bonus === null) { setShift({ ...shift, error: 'Chọn nơi làm, ngày, giờ bắt đầu, giờ kết thúc và lương giờ.' }); return false; }
    const change = shiftChange(shift.id, shift.day, { placeId: p.id, placeName: p.p.name, start: shift.start, end: shift.end, rate, bonus, note: shift.note.trim() });
    // Ghi tiếp ca khác thì bảng tự báo ngay trên phần xé, không cần thêm thông báo chung.
    const ok = keep ? space.apply([change]) : { ok: apply([change], shift.id ? 'Đã lưu ca.' : `Đã ghi ca, ${vnd(shiftPay({ start: shift.start, end: shift.end, rate, bonus }))}.`, true), reason: '' };
    if (ok.ok) setShift(keep ? { ...shift, bonus: '', note: '', error: '' } : null); else if (keep) setShift({ ...shift, error: ok.reason });
    return ok.ok;
  };
  const savePlace = () => {
    if (!place) return;
    const rate = amountOf(place.rate);
    if (!place.name.trim() || rate === null) { setPlace({ ...place, error: 'Ghi tên nơi làm và lương mỗi giờ.' }); return; }
    if (apply([placeChange(place.id, { name: place.name.trim(), hourlyRate: rate, sideId: place.sideId || null, note: place.note.trim() })], `Đã lưu ${place.name.trim()}.`, true)) setPlace(null);
  };
  const saveSide = () => {
    if (!side) return;
    if (!side.name.trim()) { setSide({ ...side, error: 'Đặt tên cho nguồn thu.' }); return; }
    if (apply([sideChange(side.id, { name: side.name.trim(), kind: side.kind, note: side.note.trim() })], `Đã lưu ${side.name.trim()}.`, true)) setSide(null);
  };
  const saveIncome = () => {
    if (!income) return;
    const sum = amountOf(income.amount);
    if (sum === null || !income.day) { setIncome({ ...income, error: 'Ghi số tiền và ngày nhận.' }); return; }
    if (apply([incomeChange(null, income.day, { amount: sum, source: income.kind === 'sales' ? 'Kinh doanh' : 'Làm thêm', note: income.note.trim() || income.name, sideId: income.sideId })], `Đã ghi ${vnd(sum)} từ ${income.name}.`, true)) setIncome(null);
  };
  const recorded = !!shift && !shift.id && items.some(i => { const s = i.data as unknown as WorkShift; return i.kind === 'shift' && i.day === shift.day && s.placeId === shift.placeId && s.start === shift.start && s.end === shift.end; });

  /* ---- Ca làm */
  const series = monthDays([], month).map(d => ({ day: d.day, sum: m.rows.filter(r => r.day === d.day).reduce((n, r) => n + r.pay, 0) })), rows = picked ? m.rows.filter(r => r.day === picked) : m.rows, pay = rows.reduce((n, r) => n + r.pay, 0), minutes = rows.reduce((n, r) => n + r.minutes, 0), big = amount(pay), closed = m.places.filter(p => p.settled).length;
  const groups = [...new Set(rows.map(r => r.day))].map(d => ({ day: d, rows: rows.filter(r => r.day === d) })), shown = all || picked ? groups : firstDays(groups, 6), more = rows.length - shown.reduce((n, g) => n + g.rows.length, 0), placePicture = (name: string): PictureId => wordPicture(name) ?? 'work';
  const shiftRow = (r: (typeof m.rows)[number]): AgendaRow => ({ id: r.id, picture: placePicture(r.shift.placeName), tone: 'mint', title: `${r.shift.start} – ${r.shift.end}`, detail: r.shift.bonus ? <>{r.shift.placeName}, <b>thêm {brief(r.shift.bonus)}</b></> : r.shift.placeName, value: <><Sum>{amount(r.pay)}</Sum><small data-more="">{hours(r.minutes)}</small></>, onOpen: () => setShift({ id: r.id, placeId: r.shift.placeId, day: r.day, start: r.shift.start, end: r.shift.end, rate: String(r.shift.rate), bonus: r.shift.bonus ? String(r.shift.bonus) : '', note: r.shift.note, error: '' }) });
  /* ---- Nguồn thu */
  const gained = items.filter(i => i.kind === 'income' && (i.data as unknown as Income).sideId).map(i => ({ day: i.day ?? '', amount: (i.data as unknown as Income).amount })), months = recentMonths(gained, today, 6), year = sides.reduce((n, s) => n + s.yearTotal, 0), one = picked && tab === 'sources' ? months.find(x => x.month === picked) : undefined, gain = amount(one ? one.sum : year), most = Math.max(1, ...sides.map(s => s.yearTotal));

  return <WalletPage name="sidejob">
    <PageTabs label="Phần của trang Làm thêm" value={tab} onPick={t => { setTab(t); setPicked(null); }} items={[{ id: 'shifts', label: 'Ca làm', Icon: Clock }, { id: 'sources', label: 'Nguồn thu', Icon: Coins }]} />
    {tab === 'shifts' && <>
      <PageHero hue="green" label={`Tiền công tháng ${Number(month.slice(5))}`} picture="work" tag={<MonthTag month={month} today={today} onMonth={step => { setMonth(nextMonth(month, step)); setPicked(null); setAll(false); }} />} lead={<>{picked ? `${dayName(picked)}` : 'Tiền công'}{eye}</>} value={big} size={sized(big)} sub={rows.length ? picked ? `${rows.length} ca trong ${hours(minutes)}` : <>Trung bình <b>{amount(Math.round(pay / minutes * .6) * 100)}</b> mỗi giờ</> : picked ? 'Ngày này không có ca nào' : places.length ? 'Tháng này chưa ghi ca nào' : 'Thêm nơi làm rồi ghi từng ca'}>
        <MonthBars label="Tiền công từng ngày trong tháng" days={series} today={today} picked={picked} onPick={setPicked} hidden={hidden} spoken={d => { const sum = series.find(x => x.day === d)?.sum ?? 0; return `${dayName(d)}: ${sum ? amount(sum) : 'không có ca'}`; }} />
        <HeroStats items={[[`${m.rows.length} ca`, 'Đã làm'], [hours(m.minutes), 'Giờ công'], [m.places.length ? `${closed} trên ${m.places.length}` : '0 nơi', 'Đã chốt lương']]} />
        <div className="wq-do"><button type="button" data-main="" onClick={openShift}><Plus size={18} strokeWidth={2.6} aria-hidden="true" />{places.length ? 'Ghi một ca' : 'Thêm nơi làm'}</button></div>
      </PageHero>
      {done}
      {m.places.length > 0 && <section className="wh-card" aria-labelledby="wq-settle"><div className="wh-head"><h3 className="wh-title" id="wq-settle">Chốt lương tháng {Number(month.slice(5))}</h3></div>
        <ul className="wq-rows">{m.places.map(p => <li key={p.placeId} data-do={p.settled ? undefined : ''} className={p.settled ? 'wq-acted' : undefined}><div className="wq-row"><RowInside picture={placePicture(p.name)} tone="yellow" title={p.name} detail={p.settled ? p.settled.amount === p.pay ? 'Đã vào Thu chi' : <span data-late="">Đã chốt {brief(p.settled.amount)}, ca vừa đổi</span> : `${p.count} ca trong ${hours(p.minutes)}`} value={<Sum>{amount(p.pay)}</Sum>} income={!!p.settled} /></div>
          {p.settled ? <button type="button" className="wq-act" aria-label={`Bỏ chốt ${p.name}`} onClick={() => apply(unsettleMonth(p.placeId, month, p.settled!), `Đã bỏ chốt ${p.name} và xoá khoản thu tương ứng.`, true)}><Undo2 size={17} strokeWidth={2.2} aria-hidden="true" /></button> : <NowButton text="Chốt lương" label={`Chốt lương ${p.name} thành khoản thu`} onClick={() => apply(settleMonth(p.placeId, places.find(x => x.id === p.placeId)?.p, p.name, month, p.pay, day), `Đã ghi ${vnd(p.pay)} từ ${p.name} vào Thu chi.`, true)} />}</li>)}</ul>
        <p className="wq-note">Nhận lương rồi hãy chốt: cả tháng thành một khoản thu trong Thu chi.</p></section>}
      <section className="wh-card" aria-labelledby="wq-shifts"><div className="wh-head"><h3 className="wh-title" id="wq-shifts">{!places.length ? 'Bạn làm thêm ở đâu?' : picked ? dayName(picked) : 'Các ca'}{!picked && m.rows.length > 0 && <small>{m.rows.length} ca</small>}</h3>{places.length > 0 && <button type="button" className="wh-new" data-tone="mint" aria-label="Ghi một ca" onClick={openShift}><Plus size={16} aria-hidden="true" />Ca</button>}</div>
        {places.length ? <Agenda label="Các ca trong tháng" today={today} days={shown.length ? shown.map(g => ({ day: g.day, rows: g.rows.map(shiftRow) })) : [{ day: picked ?? day, rows: [], ask: <><span>Chưa có ca nào</span><button type="button" onClick={openShift}>Ghi ca</button></> }]} /> : <IdeaTiles label="Nơi hay làm thêm" items={PLACE_IDEAS} onPick={i => newPlace(i.title)} />}
        {more > 0 && <button type="button" className="wq-more" onClick={() => setAll(true)}>Xem cả {rows.length} ca</button>}</section>
      {places.length > 0 && <section className="wh-card" aria-labelledby="wq-places"><div className="wh-head"><h3 className="wh-title" id="wq-places">Nơi làm</h3><button type="button" className="wh-new" onClick={() => newPlace()}><Plus size={16} aria-hidden="true" />Thêm</button></div>
        <ul className="wq-rows">{places.map(p => <li key={p.id}><button type="button" className="wq-row" onClick={() => setPlace({ id: p.id, name: p.p.name, rate: String(p.p.hourlyRate), sideId: p.p.sideId ?? '', note: p.p.note, error: '' })}><RowInside picture={placePicture(p.p.name)} tone="peach" title={p.p.name} detail={p.p.note || 'Chạm để sửa lương giờ'} value={<><Sum>{amount(p.p.hourlyRate)}</Sum><small data-more="">mỗi giờ</small></>} /></button></li>)}</ul>
        {lowPlaces.length > 0 && <WageNote check={lowPlaces[0].check} lines={lowPlaces.map(p => `${p.name}: ${p.check.title[0].toLowerCase()}${p.check.title.slice(1)}`)} />}</section>}
    </>}
    {tab === 'sources' && <>
      <PageHero hue="green" label="Nguồn thu phụ" picture="pay" tag={<HeroTag Icon={Coins}>Nguồn thu phụ</HeroTag>} lead={<>{one ? `Tháng ${Number(one.month.slice(5))} thu thêm` : 'Thu thêm năm nay'}{eye}</>} value={gain} size={sized(gain)} sub={sides.length ? <>Tháng này <b>{brief(sides.reduce((n, s) => n + s.monthTotal, 0))}</b></> : 'Bán hàng, dạy kèm, viết bài, nhận việc lẻ'}>
        <HeroCols label="Thu thêm sáu tháng gần đây" picked={picked} hidden={hidden} onPick={setPicked} items={months.map(x => ({ key: x.month, label: `Th ${Number(x.month.slice(5))}`, sum: x.sum, spoken: `Tháng ${Number(x.month.slice(5))}: ${x.sum ? amount(x.sum) : 'chưa có'}` }))} />
        <div className="wq-do"><button type="button" data-main="" onClick={() => newSide()}><Plus size={18} strokeWidth={2.6} aria-hidden="true" />Nguồn thu mới</button></div>
      </PageHero>
      {done}
      <section className="wh-card" aria-labelledby="wq-sides"><div className="wh-head"><h3 className="wh-title" id="wq-sides">{sides.length ? 'Nguồn nào đều tay' : 'Bạn kiếm thêm từ đâu?'}</h3></div>
        {sides.length > 0 && <ul className="wq-limits">{sides.map(s => { const steady = s.last3.filter(Boolean).length; return <GoalRow key={s.id} picture={SIDE_LOOKS[s.side.kind][0]} tone={SIDE_LOOKS[s.side.kind][1]} title={s.side.name} value={<Sum>{amount(s.yearTotal)}</Sum>} level={s.yearTotal / most} detail={steady ? `Có tiền ${steady} trong 3 tháng` : SIDE_LABELS[s.side.kind]} onOpen={() => setSide({ id: s.id, name: s.side.name, kind: s.side.kind, note: s.side.note, error: '' })} now={{ Icon: Plus, text: 'Ghi thu', label: `Ghi khoản thu từ ${s.side.name}`, soft: true, onClick: () => setIncome({ sideId: s.id, name: s.side.name, kind: s.side.kind, amount: '', day: today, note: '', error: '' }) }} />; })}</ul>}
        {sides.length < 2 && <IdeaTiles label="Nguồn thu hay có" items={SIDE_IDEAS.filter(i => !sides.some(s => s.side.kind === i.kind)).slice(0, sides.length ? 2 : 4)} onPick={i => newSide(i.title, SIDE_IDEAS.find(x => x.title === i.title)!.kind)} />}
        <p className="wq-note">Khoản thu ghi ở đây cũng nằm trong Thu chi. Thu nhập làm thêm có thể phải kê khai thuế, chưa rõ thì hỏi nơi trả tiền.</p></section>
    </>}
    {tips}
    <Sync space={space} notify={notify} />

    {shift && <ShiftPanel form={shift} today={today} places={places} wage={shiftWage} recorded={recorded} onChange={setShift} onSave={() => saveShift()} onNext={shift.id ? undefined : () => saveShift(true)} onClose={() => setShift(null)} onDelete={shift.id ? () => { if (apply([{ id: shift.id!, deleted: true }], 'Đã xoá ca.', true)) setShift(null); } : undefined} />}
    {place && <PlacePanel form={place} sides={sides} wage={placeWage} onChange={setPlace} onSave={savePlace} onClose={() => setPlace(null)} onDelete={place.id ? () => { if (apply([{ id: place.id!, deleted: true }], 'Đã xoá nơi làm. Các ca cũ vẫn giữ.', true)) setPlace(null); } : undefined} />}
    {side && (() => { const row = sides.find(s => s.id === side.id); return <SidePanel form={side} totals={row ? { month: row.monthTotal, year: row.yearTotal } : null} onChange={setSide} onSave={saveSide} onClose={() => setSide(null)} onDelete={side.id ? () => { if (apply([{ id: side.id!, deleted: true }], 'Đã xoá nguồn thu. Khoản thu cũ vẫn trong Thu chi.', true)) setSide(null); } : undefined} />; })()}
    {income && <SideIncomePanel form={income} today={today} month={sides.find(s => s.id === income.sideId)?.monthTotal ?? 0} onChange={setIncome} onSave={saveIncome} onClose={() => setIncome(null)} />}
  </WalletPage>;
}

// ---------- Ngân sách sự kiện ----------
const eventLook = (ev: Pick<EventBudget, 'name' | 'trip'>): readonly [PictureId, PageTone] => ev.trip ? ['trip', 'sky'] : /tết/i.test(ev.name) ? ['tet', 'peach'] : /cưới|hỏi/i.test(ev.name) ? ['gift', 'pink'] : [wordPicture(ev.name) ?? 'due', 'yellow'];
/** Tên hạng mục hay gặp của sự kiện; từ lạ thì theo bảng từ chung, cuối cùng lấy hình của chính sự kiện. */
const linePictureOf = (name: string, fallback: PictureId): PictureId => /lì xì/i.test(name) ? 'tet' : /phong bì|tiền mừng/i.test(name) ? 'cash' : /chỗ ở|khách sạn|homestay/i.test(name) ? 'rent' : /^vé|đi lại|di chuyển/i.test(name) ? 'bus' : /vui chơi|tham quan/i.test(name) ? 'map' : /trang phục/i.test(name) ? 'clothes' : /sắm/i.test(name) ? 'shopping' : wordPicture(name) ?? fallback;
const EVENT_TILES: readonly Idea[] = [{ title: 'Tết', picture: 'tet', tone: 'peach', text: 'Quà, lì xì' }, { title: 'Đám cưới', fill: 'Đám cưới bạn', picture: 'gift', tone: 'pink', text: 'Phong bì' }, { title: 'Sinh nhật', picture: 'album', tone: 'yellow', text: 'Quà, bánh' }, { title: 'Chuyến đi', picture: 'trip', tone: 'sky', text: 'Vé, chỗ ở' }];
// Nơi khác trong Ví (Trung tâm Tết) mở thẳng tới một sự kiện, cùng kiểu với openSavingTab.
const opening: { event: string | null } = { event: null };
export const openEvent = (id: string) => { opening.event = id; };
export function EventBudgetWorkspace({ notify, hidden, eye, tips, onOpenPacking }: PageProps & { onOpenPacking?: () => void }) {
  const { money: space, apply, quiet, done } = useMoneyChanges(notify), today = dayKey(new Date()), items = space.items as readonly LifeItem[];
  const [openId, setOpenId] = useState<string | null>(() => { const id = opening.event; opening.event = null; return id; }), [form, setForm] = useState<EventForm | null>(null), [saving, setSaving] = useState<{ eventId: string; sign: 1 | -1; error: string } | null>(null), [line, setLine] = useState<EventLineForm | null>(null), [spend, setSpend] = useState<SpendForm | null>(null), [linking, setLinking] = useState<string | null>(null), [all, setAll] = useState(false);
  if (!space.ready) return <p role="status">Đang mở…</p>;
  const amount = (n: number) => hidden ? '••••' : vnd(n), brief = (n: number) => hidden ? '••••' : roundMoney(n), events = eventViews(items, today), open = events.find(e => e.id === openId) ?? events[0] ?? null, pick = (id: string) => { setOpenId(id); setAll(false); };
  const blank = (name = ''): void => setForm({ id: null, name, date: '', note: '', lines: EVENT_IDEAS.find(([n]) => n === name)?.[1].join('\n') ?? '', closed: false, trip: name === 'Chuyến đi', destination: '', endDate: '', target: '', error: '' });
  const edit = (id: string, ev: EventBudget, target?: number): void => setForm({ id, name: ev.name, date: ev.eventDate ?? '', note: ev.note, lines: '', closed: ev.closed, trip: !!ev.trip, destination: ev.trip?.destination ?? '', endDate: ev.trip?.endDate ?? '', target: String(ev.trip?.savingsTarget ?? target ?? '') || '', error: '' });
  const saveForm = () => {
    if (!form) return;
    if (!form.name.trim()) { setForm({ ...form, error: 'Đặt tên cho sự kiện.' }); return; }
    const target = form.trip && form.target.trim() ? amountOf(form.target) : null;
    if (form.trip && form.target.trim() && !target) { setForm({ ...form, error: 'Mục tiêu tiết kiệm chưa đúng, ví dụ 5tr.' }); return; }
    if (form.trip && form.endDate && form.date && form.endDate < form.date) { setForm({ ...form, error: 'Ngày về phải sau ngày đi.' }); return; }
    const id = form.id ?? null, changes: LifeChange[] = [], before = form.id ? events.find(e => e.id === form.id)?.ev : undefined;
    const base: EventBudget = { name: form.name.trim(), eventDate: form.date || null, note: form.note.trim(), closed: form.closed };
    const ev = eventChange(id, form.trip ? tripWith(base, { destination: form.destination.trim(), endDate: form.endDate || null, savingsTarget: target, saved: before?.trip?.saved ?? 0, ...(before?.trip?.tasks ? { tasks: before.trip.tasks } : {}) }) : base);
    changes.push(ev);
    if (!form.id) form.lines.split('\n').map(s => s.trim()).filter(Boolean).slice(0, 20).forEach((name, i) => changes.push(eventItemChange(ev.id, null, { name: name.slice(0, 60), planned: 0, sort: i })));
    if (apply(changes, form.id ? `Đã lưu ${form.name.trim()}.` : 'Đã tạo sự kiện. Đặt số tiền dự kiến cho từng hạng mục nhé.', !!form.id)) { setForm(null); if (!form.id) pick(ev.id); }
  };
  const saveSaving = (value: string, sign: 1 | -1) => {
    if (!saving) return;
    const sum = amountOf(value), row = events.find(e => e.id === saving.eventId);
    if (!sum || !row?.ev.trip) { setSaving({ ...saving, error: 'Ghi số tiền, ví dụ 500k.' }); return; }
    if (sign < 0 && sum > row.ev.trip.saved) { setSaving({ ...saving, error: `Mới để dành ${vnd(row.ev.trip.saved)}, không rút quá số này.` }); return; }
    if (apply([eventChange(row.id, tripWith(row.ev, { saved: Math.max(0, row.ev.trip.saved + sign * sum) }))], sign > 0 ? `Đã để dành thêm ${vnd(sum)} cho chuyến đi.` : `Đã rút ${vnd(sum)}.`, true)) setSaving(null);
  };
  const saveLine = () => {
    if (!line) return;
    const planned = line.planned.trim() ? amountOf(line.planned) : 0;
    if (!line.name.trim() || planned === null) { setLine({ ...line, error: 'Ghi tên hạng mục và số tiền dự kiến.' }); return; }
    if (apply([eventItemChange(line.eventId, line.id, { name: line.name.trim(), planned, sort: line.sort })], `Đã lưu ${line.name.trim()}.`, true)) setLine(null);
  };
  const newSpend = (eventId: string, itemId = '') => setSpend({ id: null, eventId, itemId, amount: '', day: today, category: 'Mua sắm', note: '', error: '' });
  const saveSpend = () => {
    if (!spend) return;
    const sum = amountOf(spend.amount);
    if (sum === null || !spend.day) { setSpend({ ...spend, error: 'Ghi số tiền và ngày chi.' }); return; }
    const ev = events.find(e => e.id === spend.eventId), old = ev?.expenses.find(x => x.id === spend.id)?.data;
    if (old) { const row: Expense = { ...old, amount: sum, category: spend.category, note: spend.note.trim(), eventItemId: spend.itemId }; if (!spend.itemId) delete row.eventItemId; if (apply([expenseChange(spend.id, spend.day, row), ...followExpense(items, spend.id!, { amount: sum, day: spend.day })], `Đã sửa ${upperFirst(spend.note.trim() || 'khoản chi')}.`, true)) setSpend(null); return; }
    if (apply([expenseChange(null, spend.day, { amount: sum, category: spend.category, note: spend.note.trim() || ev?.ev.name || '', method: null, emotion: null, eventId: spend.eventId, ...(spend.itemId ? { eventItemId: spend.itemId } : {}) })], `Đã ghi ${vnd(sum)} vào Thu chi.`, true)) setSpend(null);
  };
  const forms = <>
    {form && <EventPanel form={form} today={today} saved={events.find(e => e.id === form.id)?.ev.trip?.saved ?? 0} onChange={setForm} onSave={saveForm} onClose={() => setForm(null)} onDelete={form.id ? () => { if (apply(deleteEvent(items, form.id!), 'Đã xoá sự kiện. Các khoản chi vẫn trong Thu chi.', true)) { setForm(null); setOpenId(null); } } : undefined} />}
    {saving && (() => { const ev = events.find(e => e.id === saving.eventId)?.ev; return ev && <TripSavePanel name={ev.name} saved={ev.trip?.saved ?? 0} target={ev.trip?.savingsTarget ?? null} startOut={saving.sign < 0} error={saving.error} onSave={saveSaving} onClose={() => setSaving(null)} />; })()}
    {line && (() => { const event = events.find(e => e.id === line.eventId), row = event?.rows.find(r => r.id === line.id); return <EventLinePanel form={line} event={event?.ev.name ?? ''} spent={row?.spent ?? 0} others={(event?.planned ?? 0) - (row?.item.planned ?? 0)} onChange={setLine} onSave={saveLine} onClose={() => setLine(null)} onDelete={line.id ? () => { if (apply(deleteEventItem(items, line.eventId, line.id!), 'Đã xoá hạng mục.', true)) setLine(null); } : undefined} />; })()}
    {spend && (() => { const event = events.find(e => e.id === spend.eventId); const old = event?.expenses.find(x => x.id === spend.id)?.data; return <EventSpendPanel form={spend} today={today} event={event?.ev.name ?? 'sự kiện'} lines={event?.rows ?? []} before={old && { itemId: old.eventItemId, amount: old.amount }} onChange={setSpend} onSave={saveSpend} onClose={() => setSpend(null)} onDelete={spend.id ? () => { if (apply([{ id: spend.id!, deleted: true }, ...followExpense(items, spend.id!, null)], 'Đã xoá khoản chi, cả trong Thu chi.', true)) setSpend(null); } : undefined} />; })()}
    {linking && (() => { const event = events.find(e => e.id === linking), rows = recentExpenses(items, today).filter(x => x.data.eventId !== linking).slice(0, 60); return <EventLinkPanel event={event?.ev.name ?? 'sự kiện'} picture={event ? eventLook(event.ev)[0] : 'due'} rows={rows} onClose={() => setLinking(null)} onSpend={() => { setLinking(null); newSpend(linking, event?.rows[0]?.id); }}
      onSave={ids => { if (apply(rows.filter(x => ids.includes(x.id)).map(x => linkExpense(x.id, x.day, x.data, linking)), `Đã gắn ${ids.length} khoản vào ${event?.ev.name ?? 'sự kiện'}.`, true)) setLinking(null); }} />; })()}
  </>;

  if (!open) return <WalletPage name="event">
    <PageHero hue="yellow" label="Ngân sách sự kiện" picture="due" tag={<HeroTag Icon={CalendarHeart}>Sự kiện sắp tới</HeroTag>} lead="Lo trước cho dịp lớn" value={<button type="button" className="wh-enter" onClick={() => blank()}>Tạo sự kiện<Plus aria-hidden="true" /></button>} sub="Chia hạng mục, đặt mức, rồi đếm ngược"><GhostLine ticks={['Nay', '2 tuần', '1 tuần', 'Hôm đó']} /></PageHero>
    {done}
    <section className="wh-card" aria-labelledby="wq-kinds"><div className="wh-head"><h3 className="wh-title" id="wq-kinds">Dịp nào sắp tới?</h3></div><IdeaTiles label="Dịp hay có" items={EVENT_TILES} onPick={i => blank(i.fill ?? i.title)} /><p className="wq-note">Mẫu có sẵn hạng mục, bạn chỉ cần đặt số tiền. Khoản chi gắn vào sự kiện vẫn nằm trong Thu chi.</p></section>
    {tips}<Sync space={space} notify={notify} />{forms}
  </WalletPage>;

  const { ev } = open, look = eventLook(ev), over = open.left < 0, big = amount(open.planned ? Math.abs(open.left) : open.spent), used = open.planned ? open.spent / open.planned : 0, left = open.daysTo, daily = left && left > 0 && open.left > 0 ? Math.floor(open.left / left / 1000) * 1000 : null, days = [...new Set(open.expenses.map(x => x.day))].map(day => ({ day, rows: open.expenses.filter(x => x.day === day) })), shown = all ? days : firstDays(days, 5), more = open.expenses.length - shown.reduce((n, g) => n + g.rows.length, 0);
  const when = left === null ? 'Chưa chọn ngày' : left < 0 ? 'Đã qua' : left === 0 ? 'Hôm nay' : `${left} ngày`;
  return <WalletPage name="event">
    <Rooms label="Các sự kiện" value={open.id} onPick={pick} add="Sự kiện mới" onAdd={() => blank()} items={events.map(e => ({ id: e.id, title: e.ev.name, text: e.ev.closed ? 'Đã xong' : e.daysTo === null ? 'Chưa chọn ngày' : e.daysTo < 0 ? 'Đã qua' : e.daysTo === 0 ? 'Hôm nay' : `Còn ${e.daysTo} ngày`, picture: eventLook(e.ev)[0], tone: eventLook(e.ev)[1], bad: e.left < 0 && e.planned > 0 }))} />
    <PageHero hue="yellow" label={`Ngân sách ${ev.name}`} picture={look[0]} bad={over && open.planned > 0} tag={<HeroTag Icon={CalendarHeart} label={`Sửa ${ev.name}`} end={<Pencil size={14} strokeWidth={2.5} aria-hidden="true" />} onClick={() => edit(open.id, ev)}>{ev.name}</HeroTag>} lead={<>{!open.planned ? 'Đã chi' : over ? 'Vượt dự kiến' : ev.closed ? 'Còn dư' : 'Còn được chi'}{eye}</>} value={big} size={sized(big)} sub={open.planned ? <>trên dự kiến <b>{amount(open.planned)}</b></> : 'Đặt mức cho từng mục để biết còn bao nhiêu'}>
      <Meter value={used} label={`Đã chi ${Math.round(used * 100)}% dự kiến`} /><p className="wq-ends"><span>Đã chi {brief(open.spent)}</span><span>{open.planned ? `${Math.round(used * 100)}%` : 'Chưa đặt mức'}</span></p>
      <HeroStats items={[[when, ev.eventDate ? `${left! > 0 ? 'Tới ngày' : 'Ngày'} ${dayMonth(ev.eventDate)}` : 'Ngày diễn ra'], left !== null && left < 0 ? [brief(open.spent), 'Đã chi'] : [daily ? brief(daily) : '0 ₫', 'Mỗi ngày còn'], [`${open.expenses.length} khoản`, 'Đã gắn']]} />
      <div className="wq-do"><button type="button" data-main="" onClick={() => newSpend(open.id, open.rows[0]?.id)}><Plus size={18} strokeWidth={2.6} aria-hidden="true" />Ghi khoản chi</button><button type="button" onClick={() => setLinking(open.id)}><Link2 size={17} strokeWidth={2.4} aria-hidden="true" />Gắn sẵn có</button></div>
    </PageHero>
    {done}
    <section className="wh-card" aria-labelledby="wq-lines"><div className="wh-head"><h3 className="wh-title" id="wq-lines">Hạng mục</h3><button type="button" className="wh-new" aria-label="Thêm hạng mục" onClick={() => setLine({ eventId: open.id, id: null, name: '', planned: '', sort: open.rows.length, error: '' })}><Plus size={16} aria-hidden="true" />Thêm</button></div>
      {open.rows.length > 0 && <ul className="wq-limits">{open.rows.map(r => <GoalRow key={r.id} picture={linePictureOf(r.item.name, look[0])} tone={look[1]} title={r.item.name} value={<Sum>{amount(r.spent)}</Sum>} bad={r.over} level={r.item.planned ? r.spent / r.item.planned : 0} detail={r.over ? <span data-late="">Vượt {brief(r.spent - r.item.planned)}</span> : r.item.planned ? `trên ${amount(r.item.planned)}` : 'Chạm để đặt mức'} onOpen={() => setLine({ eventId: open.id, id: r.id, name: r.item.name, planned: r.item.planned ? String(r.item.planned) : '', sort: r.item.sort, error: '' })} now={{ Icon: Plus, text: 'Chi', label: `Ghi khoản chi cho ${r.item.name}`, soft: true, onClick: () => newSpend(open.id, r.id) }} />)}</ul>}
      {!open.rows.length && <p className="wq-note">Chia thành vài mục như quà, đi lại, ăn uống để thấy tiền đi đâu.</p>}
      {open.loose > 0 && <p className="wq-note">Còn {amount(open.loose)} chưa xếp vào mục nào.</p>}</section>
    {ev.trip && <TripCards ev={ev} planned={open.planned} today={today} amount={amount} brief={brief} onOpenPacking={onOpenPacking} onTasks={(next, text) => text ? apply([eventChange(open.id, next)], text, true) : quiet([eventChange(open.id, next)])} onAdjust={sign => setSaving({ eventId: open.id, sign, error: '' })} onSetTarget={() => edit(open.id, ev, open.planned || undefined)} />}
    {open.expenses.length > 0 && <section className="wh-card" aria-labelledby="wq-linked"><div className="wh-head"><h3 className="wh-title" id="wq-linked">Khoản chi đã gắn<small>{open.expenses.length} khoản</small></h3></div>
      <Agenda label="Khoản chi của sự kiện" today={today} withMonth days={shown.map(g => ({ day: g.day, rows: g.rows.map((x): AgendaRow => ({ id: x.id, picture: linePicture({ title: x.data.note, income: false, category: x.data.category }), tone: CATEGORY_TONES[x.data.category as Expense['category']] as PageTone, title: upperFirst(x.data.note || x.data.category), detail: open.rows.find(r => r.id === x.data.eventItemId)?.item.name ?? 'Chưa xếp mục', value: <Sum>{amount(x.data.amount)}</Sum>, onOpen: () => setSpend({ id: x.id, eventId: open.id, itemId: open.rows.some(r => r.id === x.data.eventItemId) ? x.data.eventItemId! : '', amount: String(x.data.amount), day: x.day, category: x.data.category, note: x.data.note, error: '' }), act: { Icon: Unlink, label: `Gỡ ${x.data.note || x.data.category} khỏi sự kiện`, onClick: () => apply([linkExpense(x.id, x.day, x.data, null)], 'Đã gỡ khỏi sự kiện. Khoản chi vẫn trong Thu chi.', true) } })) }))} />
      {more > 0 && <button type="button" className="wq-more" onClick={() => setAll(true)}>Xem cả {open.expenses.length} khoản</button>}</section>}
    {tips}<Sync space={space} notify={notify} />{forms}
  </WalletPage>;
}

/** Riêng cho chuyến đi: tiền để dành trước ngày đi, việc cần xong trước khi đi, và lối sang Soạn đồ. */
function TripCards({ ev, planned, today, amount, brief, onAdjust, onSetTarget, onTasks, onOpenPacking }: { ev: EventBudget; planned: number; today: string; amount: (n: number) => string; brief: (n: number) => string; onAdjust: (sign: 1 | -1) => void; onSetTarget: () => void; /** `text`: việc khó làm lại bằng tay (xoá, thêm một loạt) thì báo kèm nút Hoàn tác. */ onTasks: (next: EventBudget, text?: string) => boolean; onOpenPacking?: () => void }) {
  const s = tripSavings(ev, today), nights = tripNights(ev), t = ev.trip!, [draft, setDraft] = useState(''), [error, setError] = useState(''), tasks = tripTasks(ev), ideas = missingTripIdeas(ev), progress = tripTaskProgress(ev), weeks = s?.daysTo ? Math.max(1, Math.ceil(s.daysTo / 7)) : null;
  const where = [t.destination, ev.eventDate && t.endDate && `từ ${dayMonth(ev.eventDate)} đến ${dayMonth(t.endDate)}`].filter(Boolean).join(', ');
  const add = (titles: readonly string[]) => { const r = addTripTasks(ev, titles); if (!r.added) { setError(r.full ? `Tối đa ${TRIP_TASK_LIMIT} việc cho một chuyến.` : 'Việc này đã có trong danh sách.'); return; } setError(r.full ? `Đã thêm ${r.added} việc; danh sách đã đủ ${TRIP_TASK_LIMIT} việc.` : ''); if (onTasks(r.ev, r.added > 1 ? `Đã thêm ${r.added} việc.` : undefined)) setDraft(''); };
  return <>
    <section className="wh-card" aria-labelledby="wq-tripsave"><div className="wh-head"><h3 className="wh-title" id="wq-tripsave">Để dành cho chuyến đi</h3>{nights !== null && <span className="wq-side">{nights + 1} ngày {nights} đêm</span>}</div>
      {where && <p className="wq-spot"><MapPin size={16} strokeWidth={2.3} aria-hidden="true" /><span>{upperFirst(where)}</span></p>}
      {s ? <><p className="wq-figure"><b>{amount(s.saved)}</b><span>trên {amount(s.target)}</span></p><Meter value={s.pct / 100} label={`Đã để dành ${s.pct}%`} />
        <p className="wq-note" data-bad={s.behind || undefined}><span>{s.full ? 'Đã đủ tiền cho chuyến đi.' : `Còn thiếu ${brief(s.left)}${weeks && s.daysTo! > 0 ? `, mỗi tuần để dành khoảng ${brief(Math.ceil(s.left / weeks))}` : ''}.`}</span></p>
        <div className="wq-do"><button type="button" data-main="" onClick={() => onAdjust(1)}><Plus size={18} strokeWidth={2.6} aria-hidden="true" />Để dành thêm</button>{s.saved > 0 && <button type="button" onClick={() => onAdjust(-1)}>Rút ra</button>}</div></>
        : <><p className="wq-note">Đặt mục tiêu riêng{t.destination ? ` cho ${t.destination}` : ''}{planned ? `, gợi ý bằng số dự kiến ${brief(planned)}` : ''} để biết mỗi tuần cần bỏ ra bao nhiêu.</p><div className="wq-do"><button type="button" onClick={onSetTarget}>Đặt mục tiêu</button></div></>}</section>
    <section className="wh-card" aria-labelledby="wq-triptasks"><div className="wh-head"><h3 className="wh-title" id="wq-triptasks">Việc trước chuyến đi</h3>{progress.total > 0 && <span className="wq-side">{progress.done} trên {progress.total}</span>}</div>
      {tasks.length > 0 && <Ticks label="Việc trước chuyến đi" items={tasks.map((t, i) => [String(i), t.title] as const)} done={tasks.flatMap((t, i) => t.done ? [String(i)] : [])} onToggle={key => onTasks(toggleTripTask(ev, Number(key)))} onRemove={key => onTasks(removeTripTask(ev, Number(key)), `Đã xoá việc ${tasks[Number(key)]!.title}.`)} />}
      <form className="wq-type" onSubmit={e => { e.preventDefault(); add([draft]); }}><input value={draft} maxLength={80} enterKeyHint="done" autoComplete="off" placeholder="gửi chìa khóa cho bạn" aria-label="Việc cần làm trước chuyến đi" onChange={e => { setDraft(e.target.value); setError(''); }} /><button type="submit" disabled={!draft.trim()} aria-label="Thêm việc"><Plus size={20} strokeWidth={2.6} aria-hidden="true" /></button></form>
      {ideas.length > 0 && <div className="wq-picks" role="group" aria-label="Việc hay quên">{ideas.slice(0, 5).map(x => <button type="button" key={x} onClick={() => add([x])}><Plus size={14} strokeWidth={2.8} aria-hidden="true" />{x}</button>)}{ideas.length > 1 && <button type="button" onClick={() => add(ideas)}>Thêm cả {ideas.length} việc</button>}</div>}
      {error && <p className="wq-note" data-bad="" role="alert"><span>{error}</span></p>}</section>
    {onOpenPacking && <section className="wh-card wq-tips"><ul><li><WayRow picture="trip" tone="sky" title="Soạn đồ mang theo" text="Có mẫu theo thời tiết và số ngày" onClick={onOpenPacking} /></li></ul></section>}
  </>;
}
