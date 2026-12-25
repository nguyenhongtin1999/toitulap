'use client';
import { useState } from 'react';
import { BriefcaseBusiness, CalendarHeart, ChevronLeft, ChevronRight, Link2, Luggage, Plane, Plus, X } from 'lucide-react';
import { PanelActions, PanelAmount, PanelCategory, PanelChecks, PanelDay, PanelFacts, PanelGroup, PanelList, PanelNote, PanelPick, PanelSelect, PanelSwitch, PanelText, WalletPanel } from './wallet-panel';
import { Pic } from './wallet-home-cards';
import { LifeSyncCard } from './life-sync-card';
import { useLifeSpace } from './use-life-space';
import { WageNote } from './wage-note';
import { SIDE_KINDS, type EventBudget, type Expense, type LifeChange, type LifeItem, type SideSource, type WorkPlace } from '../lib/life-spaces';
import { amountOf, expenseChange, incomeChange, shiftMonth as nextMonth, vnd } from '../lib/ledger';
import { dayKey } from '../lib/habits';
import { dueMark } from '../lib/wallet-due';
import { upperFirst } from '../lib/wallet-panel';
import { CATEGORY_PICTURES, linePicture, wordPicture, type PictureId } from '../lib/wallet-picture';
import { wageCheck } from '../lib/min-wage';
import { tripNights, tripSavings, tripWith } from '../lib/money-long';
import { TRIP_TASK_LIMIT, addTripTasks, missingTripIdeas, removeTripTask, toggleTripTask, tripTaskProgress, tripTasks } from '../lib/tidy-more';
import { EVENT_IDEAS, SIDE_LABELS, deleteEvent, deleteEventItem, eventChange, eventItemChange, eventViews, linkExpense, placeChange, recentExpenses, settleMonth, shiftChange, shiftMinutes, shiftMonth, shiftPay, sideChange, sideViews, unsettleMonth } from '../lib/money-more';

const shortDate = (day: string) => `${Number(day.slice(8, 10))}/${Number(day.slice(5, 7))}`;
const hours = (minutes: number) => `${Math.floor(minutes / 60)}g${minutes % 60 ? String(minutes % 60).padStart(2, '0') : ''}`;
const big = (n: number) => Math.abs(n) >= 1e9 ? `${String(Math.round(n / 1e8) / 10).replace('.', ',')} tỷ` : Math.abs(n) >= 1e6 ? `${String(Math.round(n / 1e5) / 10).replace('.', ',')} tr` : vnd(n);
const k = (n: number) => n >= 1_000_000 ? `${String(Math.round(n / 100_000) / 10).replace('.', ',')}tr` : `${Math.round(n / 1000)}k`;
const SIDE_PICTURES: Record<SideSource['kind'], PictureId> = { freelance: 'desk', sales: 'market', content: 'phone', tutor: 'study', other: 'pay' };
const LINE_IDEAS = ['Quà', 'Ăn uống', 'Đi lại', 'Chỗ ở', 'Trang phục', 'Vé', 'Lì xì', 'Dự phòng'];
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
  const pickPlace = (placeId: string) => { if (!shift) return; const p = places.find(x => x.id === placeId); setShift({ ...shift, placeId, rate: p ? String(p.p.hourlyRate) : shift.rate, error: '' }); };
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

    {shift && <WalletPanel title={shift.id ? 'Sửa ca làm' : 'Ghi một ca'} note="Giờ làm nhân lương giờ, cuối tháng chốt một lần." picture="shift" tone="peach" onClose={() => setShift(null)} error={shift.error}
      footer={<PanelActions save="Lưu ca" onSave={saveShift} deleteLabel="Xoá ca này" onDelete={shift.id ? () => { if (apply([{ id: shift.id!, deleted: true }], 'Đã xoá ca.')) setShift(null); } : undefined} />}>
      {places.length > 4 ? <PanelSelect label="Nơi làm" value={shift.placeId} onChange={pickPlace}>{places.map(p => <option key={p.id} value={p.id}>{p.p.name}</option>)}</PanelSelect>
        : <PanelPick label="Nơi làm" value={shift.placeId} onChange={pickPlace} options={places.map(p => ({ id: p.id, label: p.p.name }))} />}
      <PanelDay label="Ngày làm" side={shift.day > today ? 'next' : 'past'} value={shift.day} today={today} onChange={day => setShift({ ...shift, day })} />
      <div className="wp-two"><PanelText label="Bắt đầu" type="time" value={shift.start} onChange={start => setShift({ ...shift, start, error: '' })} /><PanelText label="Kết thúc" type="time" value={shift.end} onChange={end => setShift({ ...shift, end, error: '' })} /></div>
      <PanelPick hide label="Ca hay làm" value={`${shift.start}-${shift.end}`} onChange={id => { const [start, end] = id.split('-'); setShift({ ...shift, start: start!, end: end!, error: '' }); }} options={[{ id: '07:00-11:00', label: 'Sáng' }, { id: '13:00-17:00', label: 'Chiều' }, { id: '18:00-22:00', label: 'Tối' }, { id: '08:00-17:00', label: 'Cả ngày' }]} />
      <div className="wp-two"><PanelAmount label="Lương mỗi giờ" value={shift.rate} onChange={rate => setShift({ ...shift, rate, error: '' })} /><PanelAmount label="Tiền thêm" optional value={shift.bonus} onChange={bonus => setShift({ ...shift, bonus })} /></div>
      {shiftWage && <WageNote check={shiftWage} />}
      {preview !== null && <PanelFacts rows={[{ label: 'Số giờ', value: `${hours(shiftMinutes({ start: shift.start, end: shift.end }))}${shift.end <= shift.start ? ', qua đêm' : ''}` }, { label: 'Tiền công ca này', value: vnd(preview), tone: 'good' }]} />}
      <PanelText label="Ghi chú" optional value={shift.note} max={200} placeholder="Đổi ca, làm thay…" onChange={note => setShift({ ...shift, note })} />
    </WalletPanel>}
    {place && <WalletPanel title={place.id ? 'Sửa nơi làm' : 'Thêm nơi làm'} note="Ghi một lần, các ca sau tự lấy lương giờ này." picture="desk" tone="sky" onClose={() => setPlace(null)} error={place.error}
      footer={<PanelActions save="Lưu nơi làm" onSave={savePlace} deleteLabel="Xoá nơi làm" onDelete={place.id ? () => { if (apply([{ id: place.id!, deleted: true }], 'Đã xoá nơi làm. Các ca cũ vẫn giữ.')) setPlace(null); } : undefined} />}>
      <PanelText label="Tên nơi làm" value={place.name} max={60} placeholder="Quán cà phê A, trung tâm B…" onChange={name => setPlace({ ...place, name, error: '' })} />
      <PanelAmount big label="Lương mỗi giờ" value={place.rate} steps={[1_000, 5_000, 10_000, 20_000]} onChange={rate => setPlace({ ...place, rate, error: '' })} />
      {placeWage && <WageNote check={placeWage} />}
      {sides.length > 0 && <PanelSelect label="Thuộc nguồn thu phụ" optional value={place.sideId} onChange={sideId => setPlace({ ...place, sideId })}><option value="">Không gắn</option>{sides.map(s => <option key={s.id} value={s.id}>{s.side.name}</option>)}</PanelSelect>}
    </WalletPanel>}
    {side && <WalletPanel title={side.id ? 'Sửa nguồn thu' : 'Nguồn thu phụ'} note="Mỗi nguồn một dòng để biết nguồn nào đều." picture={SIDE_PICTURES[side.kind]} tone="mint" onClose={() => setSide(null)} error={side.error}
      footer={<PanelActions save="Lưu nguồn thu" onSave={saveSide} deleteLabel="Xoá nguồn thu" onDelete={side.id ? () => { if (apply([{ id: side.id!, deleted: true }], 'Đã xoá nguồn thu. Khoản thu cũ vẫn trong Sổ chi tiêu.')) setSide(null); } : undefined} />}>
      <PanelPick look="grid" label="Loại" value={side.kind} onChange={kind => setSide({ ...side, kind })} options={SIDE_KINDS.map(id => ({ id, label: SIDE_LABELS[id], picture: SIDE_PICTURES[id], tone: 'mint' as const }))} />
      <PanelText label="Tên" value={side.name} max={60} placeholder="Bán hàng online, dạy kèm toán…" onChange={name => setSide({ ...side, name, error: '' })} />
    </WalletPanel>}
    {income && <WalletPanel title={`Tiền từ ${income.name}`} note="Vào Sổ chi tiêu, tính ngay vào Đã thu." picture={SIDE_PICTURES[income.kind]} tone="mint" onClose={() => setIncome(null)} error={income.error} footer={<PanelActions save="Lưu khoản thu" disabled={!amountOf(income.amount)} onSave={saveIncome} />}>
      <PanelAmount big income label="Số tiền" value={income.amount} steps={[50_000, 100_000, 500_000, 1_000_000]} onChange={amount => setIncome({ ...income, amount, error: '' })} />
      <PanelDay label="Ngày nhận" side="past" max={today} value={income.day} today={today} onChange={day => setIncome({ ...income, day })} />
      <PanelText label="Ghi chú" optional value={income.note} max={200} placeholder={income.name} onChange={note => setIncome({ ...income, note })} />
    </WalletPanel>}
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

    {form && <WalletPanel title={form.id ? 'Sửa sự kiện' : 'Sự kiện mới'} note={form.trip ? 'Chi phí, ngày đi, tiền để dành ở một chỗ.' : 'Dự kiến trước, chi tới đâu biết tới đó.'} picture={form.trip ? 'trip' : wordPicture(form.name) ?? 'week'} ticket={form.date && !form.closed ? (mark => ({ lines: mark.ticket, tone: mark.tone }))(dueMark(form.date, today)) : null} tone="pink" onClose={() => setForm(null)} error={form.error}
      footer={<PanelActions save="Lưu sự kiện" onSave={saveForm} deleteLabel="Xoá sự kiện" onDelete={form.id ? () => { if (apply(deleteEvent(items, form.id!), 'Đã xoá sự kiện. Các khoản chi vẫn trong Sổ chi tiêu.')) { setForm(null); setOpenId(null); } } : undefined} />}>
      <PanelText label="Tên sự kiện" value={form.name} max={80} placeholder="Tết 2027, đám cưới Lan…" onChange={name => setForm({ ...form, name, error: '' })} />
      <PanelSwitch label="Đây là chuyến đi" note="Có thêm ngày về, điểm đến và tiền để dành." checked={form.trip} onChange={trip => setForm({ ...form, trip })} />
      <PanelDay label={form.trip ? 'Ngày đi' : 'Ngày diễn ra'} optional value={form.date} today={today} onChange={date => setForm({ ...form, date, error: '' })} />
      {form.trip && <>
        <PanelDay label="Ngày về" optional value={form.endDate} min={form.date || undefined} today={form.date && form.date > today ? form.date : today} relative={false} onChange={endDate => setForm({ ...form, endDate, error: '' })} />
        <PanelText label="Điểm đến" optional value={form.destination} max={80} placeholder="Đà Lạt" onChange={destination => setForm({ ...form, destination })} />
        <PanelAmount label="Mục tiêu để dành cho chuyến đi" optional value={form.target} onChange={target => setForm({ ...form, target, error: '' })} hint="Tách riêng với số dự kiến chi. Số đã để dành vẫn giữ khi bạn sửa mục tiêu." />
      </>}
      {!form.id && <div className="wp-group"><PanelText label="Hạng mục" optional rows={3} value={form.lines} placeholder={'Mỗi dòng một mục, ví dụ:\nQuà\nĂn uống'} onChange={lines => setForm({ ...form, lines })} />
        <PanelChecks label="Thêm nhanh hạng mục" options={LINE_IDEAS.map(id => ({ id, label: id }))} value={form.lines.split('\n').map(l => l.trim())} onChange={next => setForm({ ...form, lines: next.filter(Boolean).join('\n') })} /></div>}
      {form.id && <PanelSwitch label="Sự kiện đã xong" note="Giữ lại để xem, không nhắc nữa." checked={form.closed} onChange={closed => setForm({ ...form, closed })} />}
    </WalletPanel>}
    {saving && (() => { const trip = events.find(e => e.id === saving.eventId)?.ev.trip, now = Math.max(0, (trip?.saved ?? 0) + saving.sign * (amountOf(saving.amount) ?? 0)); return <WalletPanel title={saving.sign > 0 ? 'Để dành cho chuyến đi' : 'Rút phần đã để dành'} note="Chỉ ghi số để riêng, không chuyển tiền thật." picture="trip" tone={saving.sign > 0 ? 'mint' : 'peach'} onClose={() => setSaving(null)} error={saving.error} footer={<PanelActions save={saving.sign > 0 ? 'Để dành thêm' : 'Rút ra'} disabled={!amountOf(saving.amount)} onSave={saveSaving} />}>
      <PanelAmount big label="Số tiền" income={saving.sign > 0} value={saving.amount} onChange={amount => setSaving({ ...saving, amount, error: '' })} />
      <PanelFacts rows={[{ label: 'Đang để dành', value: vnd(trip?.saved ?? 0) }, { label: 'Sau lần này', value: vnd(now), tone: saving.sign > 0 ? 'good' as const : undefined }, ...(trip?.savingsTarget ? [{ label: 'Mục tiêu', value: vnd(trip.savingsTarget) }] : [])]} />
    </WalletPanel>; })()}
    {line && <WalletPanel title={line.id ? 'Sửa hạng mục' : 'Thêm hạng mục'} note="Đặt số dự kiến để biết khi nào sắp vượt." picture={wordPicture(line.name) ?? 'bill'} tone="yellow" onClose={() => setLine(null)} error={line.error}
      footer={<PanelActions save="Lưu hạng mục" onSave={saveLine} deleteLabel="Xoá hạng mục" onDelete={line.id ? () => { if (apply(deleteEventItem(items, line.eventId, line.id!), 'Đã xoá hạng mục.')) setLine(null); } : undefined} />}>
      <PanelText label="Hạng mục" value={line.name} max={60} placeholder="Quà, ăn uống, đi lại…" onChange={name => setLine({ ...line, name, error: '' })} />
      <PanelAmount big label="Dự kiến chi" blank="chưa biết thì để trống" value={line.planned} onChange={planned => setLine({ ...line, planned, error: '' })} />
    </WalletPanel>}
    {spend && (() => { const event = events.find(e => e.id === spend.eventId), row = event?.rows.find(r => r.id === spend.itemId), sum = (row?.spent ?? 0) + (amountOf(spend.amount) ?? 0); return <WalletPanel title="Ghi khoản chi" note={`Cho ${event?.ev.name ?? 'sự kiện'}, vào cả Sổ chi tiêu.`} picture={spend.note.trim() ? linePicture({ title: spend.note, income: false, category: spend.category }) : wordPicture(row?.item.name ?? '') ?? CATEGORY_PICTURES[spend.category]} tone="pink" onClose={() => setSpend(null)} error={spend.error} footer={<PanelActions save="Lưu khoản chi" disabled={!amountOf(spend.amount)} onSave={saveSpend} />}>
      <PanelAmount big label="Số tiền" value={spend.amount} onChange={amount => setSpend({ ...spend, amount, error: '' })} />
      {event && event.rows.length > 0 && <PanelPick label="Hạng mục" side={row?.item.planned ? sum > row.item.planned ? `vượt ${vnd(sum - row.item.planned)}` : `còn ${vnd(row.item.planned - sum)}` : undefined} alert={!!row?.item.planned && sum > row.item.planned} value={spend.itemId} onChange={itemId => setSpend({ ...spend, itemId })} options={[...event.rows.map(r => ({ id: r.id, label: r.item.name })), { id: '', label: 'Chưa xếp' }]} />}
      <PanelDay label="Ngày chi" side="past" max={today} value={spend.day} today={today} onChange={day => setSpend({ ...spend, day })} />
      <PanelCategory label="Danh mục trong sổ" value={spend.category} onChange={category => setSpend({ ...spend, category })} />
      <PanelText label="Ghi chú" optional value={spend.note} max={200} placeholder="Mua ở đâu, cho ai…" onChange={note => setSpend({ ...spend, note })} />
    </WalletPanel>; })()}
    {linking && (() => { const rows = recentExpenses(items, today).filter(x => x.data.eventId !== linking).slice(0, 60); return <WalletPanel title="Gắn khoản đã ghi" note="Khoản chi 45 ngày gần đây trong Sổ chi tiêu." picture="notes" tone="sky" className="wp-browse" onClose={() => setLinking(null)}>
      {rows.length ? <PanelGroup label="Chạm Gắn để tính vào sự kiện" side={`${rows.length} khoản`}><PanelList rows={rows.map(x => ({ key: x.id, art: <Pic id={linePicture({ title: x.data.note, income: false, category: x.data.category })} />, title: upperFirst(x.data.note || x.data.category), note: `${shortDate(x.day)}, ${x.data.category}${x.data.eventId ? ', đang ở sự kiện khác' : ''}`, value: vnd(x.data.amount), action: 'Gắn', calm: true, onAction: () => { apply([linkExpense(x.id, x.day, x.data, linking)], 'Đã gắn vào sự kiện.'); } }))} /></PanelGroup> : <PanelNote>Chưa có khoản chi nào trong 45 ngày qua để gắn. Bấm Ghi khoản chi để thêm khoản mới.</PanelNote>}
    </WalletPanel>; })()}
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
