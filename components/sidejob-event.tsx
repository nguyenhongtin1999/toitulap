'use client';
import { useState } from 'react';
import { BriefcaseBusiness, CalendarHeart, ChevronLeft, ChevronRight, Link2, Luggage, Plane, Plus, X } from 'lucide-react';
import { LifeDialog } from './life-dialog';
import { LifeSyncCard } from './life-sync-card';
import { useLifeSpace } from './use-life-space';
import { WageNote } from './wage-note';
import { EXPENSE_CATEGORIES, SIDE_KINDS, type EventBudget, type Expense, type LifeChange, type LifeItem, type SideSource, type WorkPlace } from '../lib/life-spaces';
import { amountOf, expenseChange, incomeChange, shiftMonth as nextMonth, vnd } from '../lib/ledger';
import { dayKey } from '../lib/habits';
import { wageCheck } from '../lib/min-wage';
import { tripNights, tripSavings, tripWith } from '../lib/money-long';
import { TRIP_TASK_LIMIT, addTripTasks, missingTripIdeas, removeTripTask, toggleTripTask, tripTaskProgress, tripTasks } from '../lib/tidy-more';
import { EVENT_IDEAS, SIDE_LABELS, deleteEvent, deleteEventItem, eventChange, eventItemChange, eventViews, linkExpense, placeChange, recentExpenses, settleMonth, shiftChange, shiftMinutes, shiftMonth, shiftPay, sideChange, sideViews, unsettleMonth } from '../lib/money-more';

const shortDate = (day: string) => `${Number(day.slice(8, 10))}/${Number(day.slice(5, 7))}`;
const hours = (minutes: number) => `${Math.floor(minutes / 60)}g${minutes % 60 ? String(minutes % 60).padStart(2, '0') : ''}`;
const big = (n: number) => Math.abs(n) >= 1e9 ? `${String(Math.round(n / 1e8) / 10).replace('.', ',')} tỷ` : Math.abs(n) >= 1e6 ? `${String(Math.round(n / 1e5) / 10).replace('.', ',')} tr` : vnd(n);
const k = (n: number) => n >= 1_000_000 ? `${String(Math.round(n / 100_000) / 10).replace('.', ',')}tr` : `${Math.round(n / 1000)}k`;
const Footer = ({ onDelete, onCancel, onSave, saveLabel = 'Lưu' }: { onDelete?: () => void; onCancel: () => void; onSave: () => void; saveLabel?: string }) => <div className="life-actions">{onDelete ? <button type="button" className="life-secondary" onClick={onDelete}>Xoá</button> : <button type="button" className="life-secondary" onClick={onCancel}>Huỷ</button>}<button type="button" className="life-primary" onClick={onSave}>{saveLabel}</button></div>;
function Tabs<T extends string>({ tabs, value, onChange }: { tabs: [T, string][]; value: T; onChange: (t: T) => void }) {
  return <div className="commit-tabs records-tabs" role="tablist" aria-label="Phần">{tabs.map(([id, label]) => <button type="button" role="tab" key={id} aria-selected={value === id} onClick={() => onChange(id)}>{label}</button>)}</div>;
}
function useMoney(notify: (m: string) => void) {
  const space = useLifeSpace('money');
  const apply = (changes: LifeChange[], done: string) => { const r = space.apply(changes); notify(r.ok ? done : r.reason); return r.ok; };
  return { space, apply, items: space.items as readonly LifeItem[] };
}
const Sync = ({ space, notify }: { space: ReturnType<typeof useLifeSpace>; notify: (m: string) => void }) => <LifeSyncCard space={space} what="sổ tiền" stored="Chi tiêu, khoản thu, hóa đơn, nợ, hũ, ngày không chi, thử thách tiết kiệm, tài sản, đầu tư, hưu trí, ca làm thêm và ngân sách sự kiện" notify={notify} />;

// ---------- Làm thêm: ca làm và nguồn thu phụ ----------
type ShiftForm = { id: string | null; placeId: string; day: string; start: string; end: string; rate: string; bonus: string; note: string; error: string };
export function SideJobWorkspace({ notify }: { notify: (m: string) => void }) {
  const { space, apply, items } = useMoney(notify);
  const today = dayKey(new Date());
  const [tab, setTab] = useState<'shifts' | 'sources'>('shifts');
  const [month, setMonth] = useState(today.slice(0, 7));
  const [shift, setShift] = useState<ShiftForm | null>(null);
  const [place, setPlace] = useState<{ id: string | null; name: string; rate: string; sideId: string; note: string; error: string } | null>(null);
  const [side, setSide] = useState<{ id: string | null; name: string; kind: SideSource['kind']; note: string; error: string } | null>(null);
  const [income, setIncome] = useState<{ sideId: string; name: string; kind: SideSource['kind']; amount: string; day: string; note: string; error: string } | null>(null);
  if (!space.ready) return <p role="status">Đang mở…</p>;
  const places = items.filter(i => i.kind === 'place').map(i => ({ id: i.id, p: i.data as unknown as WorkPlace })).sort((a, b) => a.p.name.localeCompare(b.p.name, 'vi'));
  const sides = sideViews(items, today), m = shiftMonth(items, month);
  const lowPlaces = places.flatMap(p => { const check = wageCheck(p.p.hourlyRate, today); return check ? [{ name: p.p.name, check }] : []; });
  const placeWage = place && wageCheck(amountOf(place.rate), today), shiftWage = shift?.day ? wageCheck(amountOf(shift.rate), shift.day, false) : null;
  const openShift = () => { const p = places[0]; setShift({ id: null, placeId: p?.id ?? '', day: today, start: '18:00', end: '22:00', rate: p ? String(p.p.hourlyRate) : '', bonus: '', note: '', error: '' }); };
  const saveShift = () => {
    if (!shift) return;
    const p = places.find(x => x.id === shift.placeId), rate = amountOf(shift.rate), bonus = shift.bonus.trim() ? amountOf(shift.bonus) : 0;
    if (!p || !shift.day || !shift.start || !shift.end || shift.start === shift.end || rate === null || bonus === null) { setShift({ ...shift, error: 'Chọn nơi làm, ngày, giờ bắt đầu, giờ kết thúc và lương giờ.' }); return; }
    if (apply([shiftChange(shift.id, shift.day, { placeId: p.id, placeName: p.p.name, start: shift.start, end: shift.end, rate, bonus, note: shift.note.trim() })], shift.id ? 'Đã lưu ca.' : `Đã ghi ca, ${vnd(shiftPay({ start: shift.start, end: shift.end, rate, bonus }))}.`)) setShift(null);
  };
  const savePlace = () => {
    if (!place) return;
    const rate = amountOf(place.rate);
    if (!place.name.trim() || rate === null) { setPlace({ ...place, error: 'Ghi tên nơi làm và lương mỗi giờ.' }); return; }
    if (apply([placeChange(place.id, { name: place.name.trim(), hourlyRate: rate, sideId: place.sideId || null, note: place.note.trim() })], 'Đã lưu nơi làm.')) setPlace(null);
  };
  const saveSide = () => {
    if (!side) return;
    if (!side.name.trim()) { setSide({ ...side, error: 'Đặt tên cho nguồn thu.' }); return; }
    if (apply([sideChange(side.id, { name: side.name.trim(), kind: side.kind, note: side.note.trim() })], 'Đã lưu nguồn thu.')) setSide(null);
  };
  const saveIncome = () => {
    if (!income) return;
    const amount = amountOf(income.amount);
    if (amount === null || !income.day) { setIncome({ ...income, error: 'Ghi số tiền và ngày nhận.' }); return; }
    if (apply([incomeChange(null, income.day, { amount, source: income.kind === 'sales' ? 'Kinh doanh' : 'Làm thêm', note: income.note.trim() || income.name, sideId: income.sideId })], `Đã ghi ${vnd(amount)} vào Sổ chi tiêu.`)) setIncome(null);
  };
  const preview = shift && amountOf(shift.rate) && shift.start && shift.end && shift.start !== shift.end ? shiftPay({ start: shift.start, end: shift.end, rate: amountOf(shift.rate)!, bonus: amountOf(shift.bonus) ?? 0 }) : null;

  return <section className="life-records money-more" aria-label="Làm thêm">
    <Tabs tabs={[['shifts', 'Ca làm thêm'], ['sources', 'Nguồn thu phụ']]} value={tab} onChange={setTab} />
    {tab === 'shifts' && <>
      <header className="ledger-month"><button type="button" aria-label="Tháng trước" onClick={() => setMonth(nextMonth(month, -1))}><ChevronLeft size={20} /></button><strong>Tháng {Number(month.slice(5))}/{month.slice(0, 4)}</strong><button type="button" aria-label="Tháng sau" disabled={month >= today.slice(0, 7)} onClick={() => setMonth(nextMonth(month, 1))}><ChevronRight size={20} /></button></header>
      <div className="records-card mm-hero"><BriefcaseBusiness size={22} aria-hidden="true" /><div className="money-stats"><span><small>Số ca</small><strong>{m.rows.length}</strong></span><span><small>Giờ làm</small><strong>{hours(m.minutes)}</strong></span><span><small>Tiền công</small><strong>{big(m.pay)}</strong></span></div></div>
      {m.places.map(p => <div key={p.placeId} className="records-card shift-place"><div><strong>{p.name}</strong><small>{p.count} ca · {hours(p.minutes)} · {vnd(p.pay)}</small></div>
        {p.settled ? <><span className="due-chip" data-tone="done">Đã chốt {vnd(p.settled.amount)}</span><button type="button" className="life-text-button" onClick={() => apply(unsettleMonth(p.placeId, month, p.settled!), 'Đã bỏ chốt và xoá khoản thu tương ứng.')}>Bỏ chốt</button></>
          : <button type="button" className="life-secondary" onClick={() => apply(settleMonth(p.placeId, places.find(x => x.id === p.placeId)?.p, p.name, month, p.pay, month === today.slice(0, 7) ? today : `${month}-${String(new Date(Date.UTC(Number(month.slice(0, 4)), Number(month.slice(5)), 0)).getUTCDate()).padStart(2, '0')}`), `Đã ghi ${vnd(p.pay)} vào Sổ chi tiêu.`)}>Chốt thành khoản thu</button>}
        {p.settled && p.settled.amount !== p.pay && <p className="life-caption">Ca trong tháng đã đổi sau khi chốt ({vnd(p.pay)}). Bỏ chốt rồi chốt lại để khớp.</p>}
      </div>)}
      <ul className="records-plain shift-list">{m.rows.map(r => <li key={r.id}><button type="button" onClick={() => setShift({ id: r.id, placeId: r.shift.placeId, day: r.day, start: r.shift.start, end: r.shift.end, rate: String(r.shift.rate), bonus: r.shift.bonus ? String(r.shift.bonus) : '', note: r.shift.note, error: '' })}><span><strong>{shortDate(r.day)} · {r.shift.start}–{r.shift.end}</strong><small>{r.shift.placeName} · {hours(r.minutes)}{r.shift.bonus ? ` · thêm ${vnd(r.shift.bonus)}` : ''}</small></span><b>{vnd(r.pay)}</b></button></li>)}</ul>
      {!m.rows.length && <p className="commit-empty">{places.length ? 'Tháng này chưa có ca nào.' : 'Thêm nơi làm thêm với lương mỗi giờ, rồi ghi từng ca. Cuối tháng chốt thành một khoản thu.'}</p>}
      {places.length ? <button type="button" className="life-primary commit-add" onClick={openShift}><Plus size={17} aria-hidden="true" />Ghi một ca</button> : null}
      <div className="life-chips">{places.map(p => <button type="button" key={p.id} onClick={() => setPlace({ id: p.id, name: p.p.name, rate: String(p.p.hourlyRate), sideId: p.p.sideId ?? '', note: p.p.note, error: '' })}>{p.p.name} · {k(p.p.hourlyRate)}/giờ</button>)}<button type="button" onClick={() => setPlace({ id: null, name: '', rate: '', sideId: '', note: '', error: '' })}><Plus size={14} aria-hidden="true" />Nơi làm</button></div>
      {lowPlaces.length > 0 && <WageNote check={lowPlaces[0].check} lines={lowPlaces.map(p => `${p.name}: ${p.check.title[0].toLowerCase()}${p.check.title.slice(1)}`)} />}
    </>}
    {tab === 'sources' && <>
      <ul className="commit-list">{sides.map(s => <li key={s.id}><button type="button" className="commit-main" onClick={() => setSide({ id: s.id, name: s.side.name, kind: s.side.kind, note: s.side.note, error: '' })}><span><strong>{s.side.name}</strong><small>{SIDE_LABELS[s.side.kind]} · tháng này {vnd(s.monthTotal)} · năm nay {vnd(s.yearTotal)}</small></span>
        <span className="side-bars" aria-label={`3 tháng gần nhất: ${s.last3.map(vnd).join(', ')}`}>{[...s.last3].reverse().map((v, i) => <i key={i} style={{ height: Math.max(8, Math.round(v / Math.max(1, ...s.last3) * 100)) + '%' }} />)}</span></button>
        <div className="commit-row-actions"><button type="button" className="life-secondary" onClick={() => setIncome({ sideId: s.id, name: s.side.name, kind: s.side.kind, amount: '', day: today, note: '', error: '' })}>Ghi khoản thu</button></div></li>)}</ul>
      {!sides.length && <p className="commit-empty">Bán hàng online, nhận dạy kèm, viết bài… Mỗi nguồn một dòng để biết nguồn nào đều, nguồn nào thất thường.</p>}
      <button type="button" className="life-secondary commit-add" onClick={() => setSide({ id: null, name: '', kind: 'freelance', note: '', error: '' })}><Plus size={17} aria-hidden="true" />Thêm nguồn thu phụ</button>
      <p className="life-caption">Khoản thu ghi ở đây cũng nằm trong Sổ chi tiêu. Thu nhập từ làm thêm có thể phải kê khai thuế thu nhập cá nhân; hỏi nơi trả tiền hoặc cơ quan thuế khi chưa rõ.</p>
    </>}
    <Sync space={space} notify={notify} />

    {shift && <LifeDialog title={shift.id ? 'Sửa ca làm' : 'Ghi một ca'} onClose={() => setShift(null)} className="habits-sheet" scrollBody footer={<Footer onCancel={() => setShift(null)} onDelete={shift.id ? () => { if (apply([{ id: shift.id!, deleted: true }], 'Đã xoá ca.')) setShift(null); } : undefined} onSave={saveShift} />}>
      <label>Nơi làm<select value={shift.placeId} onChange={e => { const p = places.find(x => x.id === e.target.value); setShift({ ...shift, placeId: e.target.value, rate: p ? String(p.p.hourlyRate) : shift.rate, error: '' }); }}>{places.map(p => <option key={p.id} value={p.id}>{p.p.name}</option>)}</select></label>
      <label>Ngày<input type="date" value={shift.day} onChange={e => setShift({ ...shift, day: e.target.value })} /></label>
      <div className="records-two"><label>Bắt đầu<input type="time" value={shift.start} onChange={e => setShift({ ...shift, start: e.target.value, error: '' })} /></label><label>Kết thúc<input type="time" value={shift.end} onChange={e => setShift({ ...shift, end: e.target.value, error: '' })} /></label></div>
      <div className="records-two"><label>Lương mỗi giờ<input inputMode="text" value={shift.rate} onChange={e => setShift({ ...shift, rate: e.target.value, error: '' })} /></label><label>Phụ cấp, tiền thêm<input inputMode="text" value={shift.bonus} placeholder="0" onChange={e => setShift({ ...shift, bonus: e.target.value })} /></label></div>
      {shiftWage && <WageNote check={shiftWage} />}
      <label>Ghi chú<input maxLength={200} value={shift.note} onChange={e => setShift({ ...shift, note: e.target.value })} /></label>
      {preview !== null && <p className="life-caption">{hours(shiftMinutes({ start: shift.start, end: shift.end }))}{shift.end <= shift.start ? ' (qua đêm)' : ''} · {vnd(preview)}</p>}
      {shift.error && <p className="habits-error" role="alert">{shift.error}</p>}
    </LifeDialog>}
    {place && <LifeDialog title={place.id ? 'Sửa nơi làm' : 'Thêm nơi làm'} onClose={() => setPlace(null)} className="habits-sheet" scrollBody footer={<Footer onCancel={() => setPlace(null)} onDelete={place.id ? () => { if (apply([{ id: place.id!, deleted: true }], 'Đã xoá nơi làm. Các ca cũ vẫn giữ.')) setPlace(null); } : undefined} onSave={savePlace} />}>
      <label>Tên nơi làm<input maxLength={60} value={place.name} placeholder="Quán cà phê A, trung tâm gia sư B…" onChange={e => setPlace({ ...place, name: e.target.value, error: '' })} /></label>
      <label>Lương mỗi giờ<input inputMode="text" value={place.rate} placeholder="28k" onChange={e => setPlace({ ...place, rate: e.target.value, error: '' })} /></label>
      {placeWage && <WageNote check={placeWage} />}
      <label>Thuộc nguồn thu phụ (tuỳ chọn)<select value={place.sideId} onChange={e => setPlace({ ...place, sideId: e.target.value })}><option value="">Không gắn</option>{sides.map(s => <option key={s.id} value={s.id}>{s.side.name}</option>)}</select></label>
      {place.error && <p className="habits-error" role="alert">{place.error}</p>}
    </LifeDialog>}
    {side && <LifeDialog title={side.id ? 'Sửa nguồn thu' : 'Nguồn thu phụ'} onClose={() => setSide(null)} className="habits-sheet" footer={<Footer onCancel={() => setSide(null)} onDelete={side.id ? () => { if (apply([{ id: side.id!, deleted: true }], 'Đã xoá nguồn thu. Khoản thu cũ vẫn trong Sổ chi tiêu.')) setSide(null); } : undefined} onSave={saveSide} />}>
      <label>Tên<input maxLength={60} value={side.name} placeholder="Bán hàng Shopee, dạy kèm toán…" onChange={e => setSide({ ...side, name: e.target.value, error: '' })} /></label>
      <label>Loại<select value={side.kind} onChange={e => setSide({ ...side, kind: e.target.value as SideSource['kind'] })}>{SIDE_KINDS.map(x => <option key={x} value={x}>{SIDE_LABELS[x]}</option>)}</select></label>
      {side.error && <p className="habits-error" role="alert">{side.error}</p>}
    </LifeDialog>}
    {income && <LifeDialog title={`Khoản thu · ${income.name}`} onClose={() => setIncome(null)} className="habits-sheet" footer={<Footer onCancel={() => setIncome(null)} onSave={saveIncome} />}>
      <div className="records-two"><label>Số tiền<input inputMode="text" value={income.amount} placeholder="500k" onChange={e => setIncome({ ...income, amount: e.target.value, error: '' })} /></label><label>Ngày nhận<input type="date" value={income.day} max={today} onChange={e => setIncome({ ...income, day: e.target.value })} /></label></div>
      <label>Ghi chú<input maxLength={200} value={income.note} placeholder={income.name} onChange={e => setIncome({ ...income, note: e.target.value })} /></label>
      {income.error && <p className="habits-error" role="alert">{income.error}</p>}
    </LifeDialog>}
  </section>;
}

// ---------- Ngân sách sự kiện ----------
type SpendForm = { eventId: string; itemId: string; amount: string; day: string; category: Expense['category']; note: string; error: string };
export function EventBudgetWorkspace({ notify, onOpenPacking }: { notify: (m: string) => void; onOpenPacking?: () => void }) {
  const { space, apply, items } = useMoney(notify);
  const today = dayKey(new Date());
  const [openId, setOpenId] = useState<string | null>(null);
  const [form, setForm] = useState<{ id: string | null; name: string; date: string; note: string; lines: string; closed: boolean; trip: boolean; destination: string; endDate: string; target: string; error: string } | null>(null);
  const [saving, setSaving] = useState<{ eventId: string; sign: 1 | -1; amount: string; error: string } | null>(null);
  const [line, setLine] = useState<{ eventId: string; id: string | null; name: string; planned: string; sort: number; error: string } | null>(null);
  const [spend, setSpend] = useState<SpendForm | null>(null);
  const [linking, setLinking] = useState<string | null>(null);
  if (!space.ready) return <p role="status">Đang mở…</p>;
  const events = eventViews(items, today), open = events.find(e => e.id === openId) ?? null;
  const saveForm = () => {
    if (!form) return;
    if (!form.name.trim()) { setForm({ ...form, error: 'Đặt tên cho sự kiện.' }); return; }
    const target = form.trip && form.target.trim() ? amountOf(form.target) : null;
    if (form.trip && form.target.trim() && !target) { setForm({ ...form, error: 'Mục tiêu tiết kiệm chưa đúng, ví dụ 5tr.' }); return; }
    if (form.trip && form.endDate && form.date && form.endDate < form.date) { setForm({ ...form, error: 'Ngày về phải sau ngày đi.' }); return; }
    const id = form.id ?? null, changes: LifeChange[] = [], before = form.id ? events.find(e => e.id === form.id)?.ev : undefined;
    const base: EventBudget = { name: form.name.trim(), eventDate: form.date || null, note: form.note.trim(), closed: form.closed };
    const ev = eventChange(id, form.trip ? tripWith(base, { destination: form.destination.trim(), endDate: form.endDate || null, savingsTarget: target, saved: before?.trip?.saved ?? 0 }) : base);
    changes.push(ev);
    if (!form.id) form.lines.split('\n').map(s => s.trim()).filter(Boolean).slice(0, 20).forEach((name, i) => changes.push(eventItemChange(ev.id, null, { name: name.slice(0, 60), planned: 0, sort: i })));
    if (apply(changes, form.id ? 'Đã lưu.' : 'Đã tạo sự kiện. Đặt số tiền dự kiến cho từng hạng mục nhé.')) { setForm(null); if (!form.id) setOpenId(ev.id); }
  };
  const saveSaving = () => {
    if (!saving) return;
    const amount = amountOf(saving.amount), row = events.find(e => e.id === saving.eventId);
    if (!amount || !row?.ev.trip) { setSaving({ ...saving, error: 'Ghi số tiền, ví dụ 500k.' }); return; }
    const next = Math.max(0, row.ev.trip.saved + saving.sign * amount);
    if (saving.sign < 0 && amount > row.ev.trip.saved) { setSaving({ ...saving, error: `Mới để dành ${vnd(row.ev.trip.saved)}, không rút quá số này.` }); return; }
    if (apply([eventChange(row.id, tripWith(row.ev, { saved: next }))], saving.sign > 0 ? `Đã để dành thêm ${vnd(amount)} cho chuyến đi.` : `Đã rút ${vnd(amount)}.`)) setSaving(null);
  };
  const saveLine = () => {
    if (!line) return;
    const planned = line.planned.trim() ? amountOf(line.planned) : 0;
    if (!line.name.trim() || planned === null) { setLine({ ...line, error: 'Ghi tên hạng mục và số tiền dự kiến.' }); return; }
    if (apply([eventItemChange(line.eventId, line.id, { name: line.name.trim(), planned, sort: line.sort })], 'Đã lưu hạng mục.')) setLine(null);
  };
  const saveSpend = () => {
    if (!spend) return;
    const amount = amountOf(spend.amount);
    if (amount === null || !spend.day) { setSpend({ ...spend, error: 'Ghi số tiền và ngày chi.' }); return; }
    const ev = events.find(e => e.id === spend.eventId);
    if (apply([expenseChange(null, spend.day, { amount, category: spend.category, note: spend.note.trim() || ev?.ev.name || '', method: null, emotion: null, eventId: spend.eventId, ...(spend.itemId ? { eventItemId: spend.itemId } : {}) })], `Đã ghi ${vnd(amount)} vào Sổ chi tiêu.`)) setSpend(null);
  };

  return <section className="life-records money-more" aria-label="Ngân sách sự kiện">
    {!open ? <>
      <ul className="commit-list">{events.map(e => <li key={e.id} data-done={e.ev.closed || undefined}><button type="button" className="commit-main" onClick={() => setOpenId(e.id)}><span><strong>{e.ev.trip && <Plane size={14} aria-label="Chuyến đi" />}{e.ev.name}</strong><small>{e.planned ? `Đã chi ${vnd(e.spent)} / dự kiến ${vnd(e.planned)}` : `Đã chi ${vnd(e.spent)}`}{e.ev.eventDate ? ` · ${shortDate(e.ev.eventDate)}/${e.ev.eventDate.slice(0, 4)}` : ''}</small></span>
        {e.ev.closed ? <span className="due-chip" data-tone="done">Đã xong</span> : e.daysTo !== null ? <span className="due-chip" data-tone={e.daysTo < 0 ? 'done' : e.daysTo <= 14 ? 'soon' : 'later'}>{e.daysTo < 0 ? 'Đã qua' : e.daysTo === 0 ? 'Hôm nay' : `Còn ${e.daysTo} ngày`}</span> : null}</button>
        {e.planned > 0 && <i className="ledger-bar" data-limit><b data-over={e.spent > e.planned || undefined} style={{ width: Math.min(100, Math.round(e.spent / e.planned * 100)) + '%' }} /></i>}</li>)}</ul>
      {!events.length && <p className="commit-empty">Tết, đám cưới bạn, sinh nhật, chuyến đi… Chia hạng mục, đặt số dự kiến và gắn các khoản chi để biết còn bao nhiêu.</p>}
      <div className="life-chips">{EVENT_IDEAS.map(([name, lines]) => <button type="button" key={name} onClick={() => setForm({ id: null, name, date: '', note: '', lines: lines.join('\n'), closed: false, trip: name === 'Chuyến đi', destination: '', endDate: '', target: '', error: '' })}><Plus size={14} aria-hidden="true" />{name}</button>)}<button type="button" onClick={() => setForm({ id: null, name: '', date: '', note: '', lines: '', closed: false, trip: false, destination: '', endDate: '', target: '', error: '' })}><Plus size={14} aria-hidden="true" />Tự đặt</button></div>
    </> : <>
      <button type="button" className="life-text-button event-back" onClick={() => setOpenId(null)}><ChevronLeft size={16} aria-hidden="true" />Tất cả sự kiện</button>
      <div className="records-card mm-hero"><CalendarHeart size={22} aria-hidden="true" /><div className="money-stats"><span><small>Dự kiến</small><strong>{big(open.planned)}</strong></span><span><small>Đã chi</small><strong>{big(open.spent)}</strong></span><span data-tone={open.left < 0 ? 'down' : undefined}><small>{open.left < 0 ? 'Vượt' : 'Còn lại'}</small><strong>{big(Math.abs(open.left))}</strong></span></div></div>
      <h3 className="records-subhead">{open.ev.name}{open.ev.eventDate ? ` · ${shortDate(open.ev.eventDate)}/${open.ev.eventDate.slice(0, 4)}` : ''}</h3>
      {open.ev.trip && <TripBlock ev={open.ev} planned={open.planned} today={today} onOpenPacking={onOpenPacking} onTasks={next => apply([eventChange(open.id, next)], 'Đã cập nhật việc trước chuyến đi.')} onAdjust={sign => setSaving({ eventId: open.id, sign, amount: '', error: '' })} onSetTarget={() => setForm({ id: open.id, name: open.ev.name, date: open.ev.eventDate ?? '', note: open.ev.note, lines: '', closed: open.ev.closed, trip: true, destination: open.ev.trip!.destination, endDate: open.ev.trip!.endDate ?? '', target: open.planned ? String(open.planned) : '', error: '' })} />}
      <ul className="commit-list">{open.rows.map(r => <li key={r.id}><button type="button" className="commit-main" onClick={() => setLine({ eventId: open.id, id: r.id, name: r.item.name, planned: r.item.planned ? String(r.item.planned) : '', sort: r.item.sort, error: '' })}><span><strong>{r.item.name}</strong><small>{vnd(r.spent)}{r.item.planned ? ` / ${vnd(r.item.planned)}` : ' · chưa đặt dự kiến'}</small></span>{r.over && <span className="due-chip" data-tone="late">Vượt {vnd(r.spent - r.item.planned)}</span>}</button>
        {r.item.planned > 0 && <i className="ledger-bar" data-limit><b data-over={r.over || undefined} style={{ width: Math.min(100, Math.round(r.spent / r.item.planned * 100)) + '%' }} /></i>}</li>)}</ul>
      {open.loose > 0 && <p className="life-caption">Chưa xếp hạng mục: {vnd(open.loose)}.</p>}
      <div className="commit-row-actions"><button type="button" className="life-primary" onClick={() => setSpend({ eventId: open.id, itemId: open.rows[0]?.id ?? '', amount: '', day: today, category: 'Mua sắm', note: '', error: '' })}><Plus size={15} aria-hidden="true" />Ghi khoản chi</button><button type="button" className="life-secondary" onClick={() => setLinking(open.id)}><Link2 size={15} aria-hidden="true" />Gắn khoản đã ghi</button><button type="button" className="life-text-button" onClick={() => setLine({ eventId: open.id, id: null, name: '', planned: '', sort: open.rows.length, error: '' })}>Thêm hạng mục</button></div>
      {open.expenses.length > 0 && <><h4 className="ledger-subhead">Khoản chi đã gắn</h4><ul className="records-plain event-expenses">{open.expenses.map(x => <li key={x.id}><span><strong>{x.data.note || x.data.category}</strong><small>{shortDate(x.day)} · {open.rows.find(r => r.id === x.data.eventItemId)?.item.name ?? 'Chưa xếp hạng mục'}</small></span><b>{vnd(x.data.amount)}</b><button type="button" className="life-text-button" onClick={() => apply([linkExpense(x.id, x.day, x.data, null)], 'Đã gỡ khỏi sự kiện. Khoản chi vẫn trong sổ.')}>Gỡ</button></li>)}</ul></>}
      <button type="button" className="life-text-button" onClick={() => setForm({ id: open.id, name: open.ev.name, date: open.ev.eventDate ?? '', note: open.ev.note, lines: '', closed: open.ev.closed, trip: !!open.ev.trip, destination: open.ev.trip?.destination ?? '', endDate: open.ev.trip?.endDate ?? '', target: open.ev.trip?.savingsTarget ? String(open.ev.trip.savingsTarget) : '', error: '' })}>Sửa sự kiện</button>
    </>}
    <Sync space={space} notify={notify} />

    {form && <LifeDialog title={form.id ? 'Sửa sự kiện' : 'Sự kiện mới'} onClose={() => setForm(null)} className="habits-sheet" scrollBody footer={<Footer onCancel={() => setForm(null)} onDelete={form.id ? () => { if (apply(deleteEvent(items, form.id!), 'Đã xoá sự kiện. Các khoản chi vẫn trong Sổ chi tiêu.')) { setForm(null); setOpenId(null); } } : undefined} onSave={saveForm} />}>
      <label>Tên sự kiện<input maxLength={80} value={form.name} placeholder="Tết 2027, đám cưới Lan…" onChange={e => setForm({ ...form, name: e.target.value, error: '' })} /></label>
      <label className="commit-check"><input type="checkbox" checked={form.trip} onChange={e => setForm({ ...form, trip: e.target.checked })} />Đây là chuyến đi</label>
      <label>{form.trip ? 'Ngày đi' : 'Ngày diễn ra (tuỳ chọn)'}<input type="date" value={form.date} onChange={e => setForm({ ...form, date: e.target.value, error: '' })} /></label>
      {form.trip && <>
        <label>Ngày về (tuỳ chọn)<input type="date" value={form.endDate} min={form.date || undefined} onChange={e => setForm({ ...form, endDate: e.target.value, error: '' })} /></label>
        <label>Điểm đến (tuỳ chọn)<input maxLength={80} value={form.destination} placeholder="Đà Lạt" onChange={e => setForm({ ...form, destination: e.target.value })} /></label>
        <label>Mục tiêu tiết kiệm cho chuyến đi (tuỳ chọn)<input inputMode="text" value={form.target} placeholder="5tr" onChange={e => setForm({ ...form, target: e.target.value, error: '' })} /></label>
        <p className="life-caption">Mục tiêu tiết kiệm tách riêng với số dự kiến chi: số đã để dành vẫn giữ khi bạn sửa mục tiêu.</p>
      </>}
      {!form.id && <label>Hạng mục (mỗi dòng một mục)<textarea rows={4} value={form.lines} placeholder={'Quà\nĂn uống\nĐi lại'} onChange={e => setForm({ ...form, lines: e.target.value })} /></label>}
      {form.id && <label className="commit-check"><input type="checkbox" checked={form.closed} onChange={e => setForm({ ...form, closed: e.target.checked })} />Sự kiện đã xong</label>}
      {form.error && <p className="habits-error" role="alert">{form.error}</p>}
    </LifeDialog>}
    {saving && <LifeDialog title={saving.sign > 0 ? 'Để dành thêm cho chuyến đi' : 'Rút ra khỏi phần đã để dành'} onClose={() => setSaving(null)} className="habits-sheet" footer={<Footer onCancel={() => setSaving(null)} onSave={saveSaving} />}>
      <label>Số tiền<input inputMode="text" value={saving.amount} placeholder="500k" onChange={e => setSaving({ ...saving, amount: e.target.value, error: '' })} /></label>
      {amountOf(saving.amount) !== null && <p className="life-caption">= {vnd(amountOf(saving.amount)!)}</p>}
      <p className="life-caption">Chỉ ghi số đã để dành riêng cho chuyến đi, không chuyển tiền thật.</p>
      {saving.error && <p className="habits-error" role="alert">{saving.error}</p>}
    </LifeDialog>}
    {line && <LifeDialog title={line.id ? 'Sửa hạng mục' : 'Thêm hạng mục'} onClose={() => setLine(null)} className="habits-sheet" footer={<Footer onCancel={() => setLine(null)} onDelete={line.id ? () => { if (apply(deleteEventItem(items, line.eventId, line.id!), 'Đã xoá hạng mục.')) setLine(null); } : undefined} onSave={saveLine} />}>
      <label>Hạng mục<input maxLength={60} value={line.name} onChange={e => setLine({ ...line, name: e.target.value, error: '' })} /></label>
      <label>Dự kiến chi<input inputMode="text" value={line.planned} placeholder="2tr" onChange={e => setLine({ ...line, planned: e.target.value, error: '' })} /></label>
      {line.error && <p className="habits-error" role="alert">{line.error}</p>}
    </LifeDialog>}
    {spend && <LifeDialog title="Ghi khoản chi cho sự kiện" onClose={() => setSpend(null)} className="habits-sheet" scrollBody footer={<Footer onCancel={() => setSpend(null)} onSave={saveSpend} />}>
      <div className="records-two"><label>Số tiền<input inputMode="text" value={spend.amount} placeholder="500k" onChange={e => setSpend({ ...spend, amount: e.target.value, error: '' })} /></label><label>Ngày<input type="date" value={spend.day} max={today} onChange={e => setSpend({ ...spend, day: e.target.value })} /></label></div>
      <label>Hạng mục<select value={spend.itemId} onChange={e => setSpend({ ...spend, itemId: e.target.value })}><option value="">Chưa xếp</option>{events.find(e => e.id === spend.eventId)?.rows.map(r => <option key={r.id} value={r.id}>{r.item.name}</option>)}</select></label>
      <label>Nhóm chi trong sổ<select value={spend.category} onChange={e => setSpend({ ...spend, category: e.target.value as Expense['category'] })}>{EXPENSE_CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}</select></label>
      <label>Ghi chú<input maxLength={200} value={spend.note} onChange={e => setSpend({ ...spend, note: e.target.value })} /></label>
      {spend.error && <p className="habits-error" role="alert">{spend.error}</p>}
    </LifeDialog>}
    {linking && <LifeDialog title="Gắn khoản đã ghi" onClose={() => setLinking(null)} className="habits-sheet" scrollBody>
      <p className="life-caption">Khoản chi 45 ngày gần đây trong Sổ chi tiêu. Chạm để gắn vào sự kiện.</p>
      <ul className="records-plain event-expenses">{recentExpenses(items, today).filter(x => x.data.eventId !== linking).slice(0, 60).map(x => <li key={x.id}><span><strong>{x.data.note || x.data.category}</strong><small>{shortDate(x.day)} · {x.data.category}{x.data.eventId ? ' · đang ở sự kiện khác' : ''}</small></span><b>{vnd(x.data.amount)}</b><button type="button" className="life-secondary" onClick={() => apply([linkExpense(x.id, x.day, x.data, linking)], 'Đã gắn vào sự kiện.')}>Gắn</button></li>)}</ul>
    </LifeDialog>}
  </section>;
}

function TripBlock({ ev, planned, today, onAdjust, onSetTarget, onTasks, onOpenPacking }: { ev: EventBudget; planned: number; today: string; onAdjust: (sign: 1 | -1) => void; onSetTarget: () => void; onTasks: (next: EventBudget) => boolean; onOpenPacking?: () => void }) {
  const s = tripSavings(ev, today), nights = tripNights(ev), t = ev.trip!;
  return <div className="records-card trip-card">
    <p className="trip-line"><Plane size={16} aria-hidden="true" />{t.destination || 'Chuyến đi'}{ev.eventDate ? ` · ${shortDate(ev.eventDate)}${t.endDate ? ` → ${shortDate(t.endDate)}` : ''}` : ''}{nights !== null ? ` · ${nights + 1} ngày ${nights} đêm` : ''}</p>
    {s ? <>
      {s.behind && <p className="ml-alert-inline" role="status">Còn {s.daysTo} ngày tới ngày đi mà mới để dành {s.pct}%. Còn thiếu {vnd(s.left)}.</p>}
      <div className="money-stats"><span><small>Đã để dành</small><strong>{vnd(s.saved)}</strong></span><span><small>Mục tiêu</small><strong>{vnd(s.target)}</strong></span><span data-tone={s.full ? 'up' : undefined}><small>{s.full ? 'Đã đủ' : 'Còn thiếu'}</small><strong>{s.full ? `${s.pct}%` : vnd(s.left)}</strong></span></div>
      <i className="ledger-bar" data-limit><b style={{ width: s.pct + '%' }} /></i>
      <div className="commit-row-actions"><button type="button" className="life-secondary" onClick={() => onAdjust(1)}>Để dành thêm</button>{s.saved > 0 && <button type="button" className="life-text-button" onClick={() => onAdjust(-1)}>Rút ra</button>}</div>
    </> : <><p className="life-caption">Đặt mục tiêu tiết kiệm riêng cho chuyến đi{planned ? ` (gợi ý: bằng số dự kiến chi ${vnd(planned)})` : ''} để biết mỗi tuần cần để dành bao nhiêu.</p><button type="button" className="life-secondary" onClick={onSetTarget}>Đặt mục tiêu tiết kiệm</button></>}
    <TripTasks ev={ev} onTasks={onTasks} />
    <div className="trip-pack"><Luggage size={16} aria-hidden="true" /><span>Đồ cần mang soạn ở mục Soạn đồ, có mẫu theo hoàn cảnh.</span>{onOpenPacking && <button type="button" className="life-secondary" onClick={onOpenPacking}>Mở Soạn đồ</button>}</div>
  </div>;
}

// Việc cần làm trước chuyến đi: gợi ý sẵn vài việc hay quên, thêm việc riêng, tick khi xong.
function TripTasks({ ev, onTasks }: { ev: EventBudget; onTasks: (next: EventBudget) => boolean }) {
  const [draft, setDraft] = useState(''), [error, setError] = useState('');
  const tasks = tripTasks(ev), ideas = missingTripIdeas(ev), progress = tripTaskProgress(ev);
  const add = (titles: readonly string[]) => { const r = addTripTasks(ev, titles); if (!r.added) { setError(r.full ? `Tối đa ${TRIP_TASK_LIMIT} việc cho một chuyến.` : 'Việc này đã có trong danh sách.'); return; } setError(r.full ? `Đã thêm ${r.added} việc; danh sách đã đủ ${TRIP_TASK_LIMIT} việc.` : ''); if (onTasks(r.ev)) setDraft(''); };
  return <div className="trip-tasks">
    <h4>Việc trước chuyến đi{progress.total ? <small> · xong {progress.done}/{progress.total}</small> : null}</h4>
    {tasks.length > 0 && <ul>{tasks.map((task, i) => <li key={task.title}><label><input type="checkbox" checked={task.done} onChange={() => onTasks(toggleTripTask(ev, i))} /><span data-done={task.done || undefined}>{task.title}</span></label><button type="button" aria-label={`Xoá việc ${task.title}`} onClick={() => onTasks(removeTripTask(ev, i))}><X size={14} aria-hidden="true" /></button></li>)}</ul>}
    <form className="trip-task-add" onSubmit={e => { e.preventDefault(); add([draft]); }}><input value={draft} maxLength={80} placeholder="Thêm việc, vd. gửi chìa khoá cho bạn" aria-label="Việc cần làm trước chuyến đi" onChange={e => { setDraft(e.target.value); setError(''); }} /><button type="submit" className="life-secondary" disabled={!draft.trim()}>Thêm</button></form>
    {ideas.length > 0 && <div className="trip-ideas"><small>Hay quên:</small>{ideas.slice(0, 4).map(x => <button type="button" key={x} onClick={() => add([x])}>+ {x}</button>)}{ideas.length > 1 && <button type="button" className="trip-ideas-all" onClick={() => add(ideas)}>Thêm cả {ideas.length} việc</button>}</div>}
    {error && <p className="habits-error" role="alert">{error}</p>}
  </div>;
}
