'use client';
// Ví · Bảng tấm vé của Làm thêm và Sự kiện (mẫu 266, 267, 269, 271, 273, 274). Bảng chỉ gom phần người dùng nhập; kiểm tra và lưu vẫn ở sidejob-event.tsx.
import { useState, type ReactNode } from 'react';
import { ArrowUpRight, BriefcaseBusiness, CalendarCheck, CalendarDays, CheckCheck, Clock3, Coins, HandCoins, Layers, Link2, Luggage, MapPin, MoonStar, NotebookPen, PiggyBank, Plane, Plus, Store, Sun, Tag, Target, TrendingDown, TriangleAlert, Wallet } from 'lucide-react';
import type { TicketSay } from './wallet-ticket';
import { TicketAddLine, TicketEmpty, TicketFound, TicketGoal, TicketMany, TicketSpan, TicketStairs, TicketSums } from './wallet-ticket-parts';
import { TicketForm, categoryField, dayField, figureOf, ideas, noteField, type TicketRows } from './wallet-ticket-form';
import { WageNote } from './wage-note';
import { SIDE_KINDS, type Expense, type SideSource, type WorkPlace } from '../lib/life-spaces';
import { SIDE_LABELS, shiftMinutes, shiftPay } from '../lib/money-more';
import type { WageCheck } from '../lib/min-wage';
import { amountOf, vnd } from '../lib/ledger';
import { dueMark } from '../lib/wallet-due';
import { savingSteps, upperFirst } from '../lib/wallet-panel';
import { dayMonth, dayName, daysUntil } from '../lib/wallet-widget';
import { CATEGORY_PICTURES, linePicture, wordPicture, type PictureId } from '../lib/wallet-picture';

const BIG_STEPS = [100_000, 500_000, 1_000_000, 5_000_000] as const;
const SIDE_PICTURES: Record<SideSource['kind'], PictureId> = { freelance: 'desk', sales: 'market', content: 'phone', tutor: 'study', other: 'pay' };
/** Số giờ đọc thành lời: 4 giờ, 4,5 giờ, 4 giờ 15. */
const hoursText = (minutes: number) => { const h = Math.floor(minutes / 60), m = minutes % 60; return m === 0 ? `${h} giờ` : m === 30 ? `${h},5 giờ` : `${h} giờ ${m}`; };
/** Lương giờ thấp hơn mức tối thiểu: một dòng đỏ, chạm để xem bảng mức theo vùng. */
const wageRow = (check: WageCheck | null) => !!check && { kind: 'page', name: 'wage', tone: 'late', Icon: TriangleAlert, label: check.level === 'soon' ? 'Sắp thấp hơn lương tối thiểu' : 'Thấp hơn lương tối thiểu', bad: true, body: <WageNote check={check} /> } as const;

/* ---- Làm thêm */
export type ShiftForm = { id: string | null; placeId: string; day: string; start: string; end: string; rate: string; bonus: string; note: string; error: string };
type Place = { id: string; p: WorkPlace };
const SHIFTS = [['Sáng', '07:00', '11:00'], ['Chiều', '13:00', '17:00'], ['Tối', '18:00', '22:00'], ['Cả ngày', '08:00', '17:00']] as const;
/** Ghi một ca (mẫu 273): giờ vào, giờ tan và tiền công hiện cùng lúc. `onNext` ghi ca này rồi giữ bảng mở để ghi ca kế tiếp. */
export function ShiftPanel({ form, today, places, wage, recorded, onChange, onSave, onNext, onDelete, onClose }: { form: ShiftForm; today: string; places: readonly Place[]; wage: WageCheck | null; /** Đã có ca trùng nơi, ngày và giờ. */ recorded: boolean; onChange: (form: ShiftForm) => void; onSave: () => void; onNext?: () => boolean; onDelete?: () => void; onClose: () => void }) {
  const [said, setSaid] = useState<TicketSay | null>(null), patch = (next: Partial<ShiftForm>) => { setSaid(null); onChange({ ...form, error: '', ...next }); };
  const place = places.find(p => p.id === form.placeId), rate = amountOf(form.rate), timed = !!form.start && !!form.end && form.start !== form.end, minutes = timed ? shiftMinutes(form) : 0, night = timed && form.end <= form.start, bonus = amountOf(form.bonus) ?? 0;
  const pay = timed && rate ? shiftPay({ start: form.start, end: form.end, rate, bonus }) : 0, long = timed ? hoursText(minutes) : 'chưa đủ giờ';
  const checks = [{ bad: !place, text: 'Chọn nơi làm.', at: 'place' }, { bad: !timed, text: 'Chọn giờ vào và giờ tan khác nhau.' }, { bad: !rate, text: 'Nhập lương mỗi giờ.', at: 'rate' }, { bad: !form.day, text: 'Chọn ngày làm.', at: 'day' }, { bad: recorded, text: 'Ca này đã ghi rồi. Đổi ngày hoặc giờ để ghi ca khác.', at: 'day' }];
  return <TicketForm title={form.id ? 'Sửa ca làm' : 'Ghi một ca'} tag="Ca làm thêm" Icon={Clock3} tone="green" picture="shift" onClose={onClose} error={form.error} tell={said} onHush={() => setSaid(null)}
    lead={place?.p.name ?? 'Làm ở đâu?'} figure={figureOf(pay)} sub={`${long}${night ? ', qua đêm' : ''}${rate ? `, mỗi giờ ${vnd(rate)}` : ''}`}
    stub={<div className="wt-adds" role="group" aria-label="Ca hay làm">{SHIFTS.map(([label, start, end]) => <button type="button" key={label} aria-pressed={form.start === start && form.end === end} aria-label={`Ca ${label.toLowerCase()}, ${start} đến ${end}`} onClick={() => patch({ start, end })}>{label}</button>)}</div>}
    before={<TicketSpan from={form.start} to={form.end} long={long} Icon={night || form.start >= '17:00' ? MoonStar : Sun} onFrom={start => patch({ start })} onTo={end => patch({ end })} />}
    rows={[
      places.length === 1 && place ? { kind: 'fact', name: 'place', tone: 'yellow', Icon: Store, label: 'Nơi làm', value: place.p.name } : { kind: 'pick', name: 'place', tone: 'yellow', Icon: Store, label: 'Nơi làm', items: places.map(p => ({ id: p.id, label: p.p.name, note: `${vnd(p.p.hourlyRate)} mỗi giờ` })), value: form.placeId, onChange: id => patch({ placeId: id, rate: String(places.find(p => p.id === id)?.p.hourlyRate ?? form.rate) }) },
      dayField('Ngày làm', form.day, day => patch({ day }), today, { side: form.day > today ? 'next' : 'past' }),
      { kind: 'money', name: 'rate', tone: 'mint', Icon: HandCoins, label: 'Lương mỗi giờ', value: form.rate, onChange: next => patch({ rate: next }) },
      { kind: 'money', name: 'bonus', tone: 'violet', Icon: Plus, label: 'Tiền thêm', value: form.bonus, placeholder: 'thưởng, phụ cấp…', onChange: next => patch({ bonus: next }) },
      wageRow(wage), noteField(form.note, note => patch({ note }), 'đổi ca, làm thay…', { tone: 'sky' }),
    ]}
    checks={checks} save="Lưu ca làm" onSave={onSave} remove={onDelete && { ask: 'Chạm vào đây để xoá ca này.', run: onDelete }}
    side={onNext && { label: 'Ghi tiếp', Icon: Plus, aria: 'Ghi ca này rồi ghi ca khác', onClick: () => { const wrong = checks.find(c => c.bad); if (wrong) { setSaid({ text: wrong.text }); return; } const text = `Đã ghi ca ${form.start}–${form.end}, ${vnd(pay)}`; if (onNext()) setSaid({ text, more: 'Đổi ngày hoặc giờ cho ca kế tiếp.', good: true }); } }} />;
}
export type PlaceForm = { id: string | null; name: string; rate: string; sideId: string; note: string; error: string };
/** Nơi làm thêm (mẫu 269): ghi một lần, các ca sau tự lấy lương giờ này. */
export function PlacePanel({ form, sides, wage, onChange, onSave, onDelete, onClose }: { form: PlaceForm; sides: readonly { id: string; side: SideSource }[]; wage: WageCheck | null; onChange: (form: PlaceForm) => void; onSave: () => void; onDelete?: () => void; onClose: () => void }) {
  const patch = (next: Partial<PlaceForm>) => onChange({ ...form, error: '', ...next }), name = form.name.trim(), rate = amountOf(form.rate);
  return <TicketForm title={form.id ? 'Sửa nơi làm' : 'Thêm nơi làm'} tag="Nơi làm" Icon={Store} tone="yellow" picture="desk" onClose={onClose} error={form.error}
    lead={name || 'Làm thêm ở đâu?'} amount={{ label: 'Lương mỗi giờ', value: form.rate, steps: [1_000, 5_000, 10_000, 20_000], onChange: next => patch({ rate: next }) }} sub="Lương giờ, các ca sau tự lấy"
    rows={[
      { kind: 'text', name: 'name', tone: 'yellow', Icon: Store, label: 'Tên nơi làm', value: form.name, max: 60, placeholder: 'quán cà phê, trung tâm…', onChange: next => patch({ name: next }) },
      sides.length > 0 && { kind: 'pick', name: 'side', tone: 'sky', Icon: Link2, label: 'Thuộc nguồn thu', items: [{ id: '', label: 'Không gắn' }, ...sides.map(s => ({ id: s.id, label: s.side.name }))], value: form.sideId, onChange: sideId => patch({ sideId }) },
      { kind: 'fact', name: 'four', tone: 'mint', Icon: Clock3, label: 'Một ca 4 giờ được', value: vnd((rate ?? 0) * 4), soft: !rate },
      { kind: 'fact', name: 'eight', tone: 'violet', Icon: Coins, label: 'Một ngày 8 giờ được', value: vnd((rate ?? 0) * 8), soft: !rate },
      noteField(form.note, note => patch({ note }), 'ngày trả lương, quản lý…'),
      wageRow(wage),
    ]}
    checks={[{ bad: !name, text: 'Đặt tên nơi làm trước khi lưu.', at: 'name' }, { bad: !rate, text: 'Nhập lương mỗi giờ.', at: 'amount' }]}
    save="Lưu nơi làm" onSave={onSave} remove={onDelete && { ask: 'Chạm vào đây để xoá nơi làm này.', run: onDelete }} />;
}
export type SideForm = { id: string | null; name: string; kind: SideSource['kind']; note: string; error: string };
/** Nguồn thu phụ (mẫu 269). */
export function SidePanel({ form, totals, onChange, onSave, onDelete, onClose }: { form: SideForm; totals: { month: number; year: number } | null; onChange: (form: SideForm) => void; onSave: () => void; onDelete?: () => void; onClose: () => void }) {
  const patch = (next: Partial<SideForm>) => onChange({ ...form, error: '', ...next }), name = form.name.trim();
  return <TicketForm title={form.id ? 'Sửa nguồn thu' : 'Nguồn thu phụ'} tag="Nguồn thu phụ" Icon={BriefcaseBusiness} tone="green" className="wt-ask" picture={SIDE_PICTURES[form.kind]} onClose={onClose} error={form.error}
    big={name || 'Kiếm thêm từ đâu?'} sub="Mỗi nguồn một dòng để biết nguồn nào đều"
    rows={[
      { kind: 'pick', name: 'kind', tone: 'mint', Icon: Layers, label: 'Loại', fold: true, items: SIDE_KINDS.map(id => ({ id, label: SIDE_LABELS[id], picture: SIDE_PICTURES[id] })), value: form.kind, onChange: (kind: SideForm['kind']) => patch({ kind }) },
      { kind: 'text', name: 'name', tone: 'yellow', Icon: Tag, label: 'Tên', value: form.name, max: 60, placeholder: 'bán hàng online, dạy kèm…', onChange: next => patch({ name: next }) },
      !!totals && { kind: 'fact', name: 'month', tone: 'sky', Icon: CalendarDays, label: 'Tháng này đã thu', value: vnd(totals.month) },
      !!totals && { kind: 'fact', name: 'year', tone: 'violet', Icon: Wallet, label: 'Năm nay đã thu', value: vnd(totals.year) },
      noteField(form.note, note => patch({ note }), 'shop trên Facebook, bạn giới thiệu…'),
    ]}
    checks={[{ bad: !name, text: 'Đặt tên cho nguồn thu.', at: 'name' }]} save="Lưu nguồn thu" onSave={onSave} remove={onDelete && { ask: 'Chạm vào đây để xoá nguồn thu này.', run: onDelete }} />;
}
export type SideIncomeForm = { sideId: string; name: string; kind: SideSource['kind']; amount: string; day: string; note: string; error: string };
/** Tiền vừa nhận từ một nguồn (mẫu 267). */
export function SideIncomePanel({ form, today, month, onChange, onSave, onClose }: { form: SideIncomeForm; today: string; /** Nguồn này đã thu trong tháng. */ month: number; onChange: (form: SideIncomeForm) => void; onSave: () => void; onClose: () => void }) {
  const patch = (next: Partial<SideIncomeForm>) => onChange({ ...form, error: '', ...next }), amount = amountOf(form.amount) ?? 0, now = form.day.slice(0, 7) === today.slice(0, 7);
  return <TicketForm title={`Tiền từ ${form.name}`} tag="Tiền làm thêm" Icon={Coins} tone="green" picture={SIDE_PICTURES[form.kind]} onClose={onClose} error={form.error}
    lead={`Nhận từ ${form.name}`} amount={{ label: 'Số tiền nhận được', value: form.amount, steps: [50_000, 100_000, 500_000, 1_000_000], onChange: next => patch({ amount: next }) }} sub="Tính ngay vào phần Đã thu"
    rows={[
      dayField('Ngày nhận', form.day, day => patch({ day }), today, { side: 'past', max: today, fold: true }),
      noteField(form.note, note => patch({ note }), form.name),
      { kind: 'fact', name: 'month', tone: 'mint', Icon: Wallet, label: `Tháng ${Number(today.slice(5, 7))} từ nguồn này`, value: vnd(month + (now ? amount : 0)) },
      { kind: 'fact', name: 'book', tone: 'sky', Icon: NotebookPen, label: 'Ghi vào Thu chi', value: form.kind === 'sales' ? 'Kinh doanh' : 'Làm thêm' },
    ]}
    checks={[{ bad: !amount, text: 'Nhập số tiền nhận được.', at: 'amount' }, { bad: !form.day, text: 'Chọn ngày nhận.', at: 'day' }]} save="Lưu khoản thu" onSave={onSave} />;
}

/* ---- Sự kiện */
export type EventForm = { id: string | null; name: string; date: string; note: string; lines: string; closed: boolean; trip: boolean; destination: string; endDate: string; target: string; error: string };
const LINE_IDEAS = ideas([['Quà', 'gift'], ['Ăn uống', 'meal'], ['Đi lại', 'travel'], ['Chỗ ở', 'rent'], ['Trang phục', 'clothes'], ['Vé', 'bus'], ['Lì xì', 'tet'], ['Dự phòng', 'savings']]);
const linesOf = (text: string) => text.split('\n').map(line => line.trim()).filter(Boolean);
/** Sự kiện, hoặc chuyến đi có tiền để dành (mẫu 271). Chạm nhãn để đổi giữa hai loại. */
export function EventPanel({ form, today, saved, onChange, onSave, onDelete, onClose }: { form: EventForm; today: string; /** Đã để dành cho chuyến đi này. */ saved: number; onChange: (form: EventForm) => void; onSave: () => void; onDelete?: () => void; onClose: () => void }) {
  const patch = (next: Partial<EventForm>) => onChange({ ...form, error: '', ...next }), { trip } = form, name = form.name.trim(), target = amountOf(form.target) ?? 0, left = Math.max(0, target - saved), days = form.date ? daysUntil(today, form.date) : null, months = days && days > 0 ? Math.max(1, Math.round(days / 30)) : null;
  const when = days === null ? '' : `${dayName(form.date)}, ${dueMark(form.date, today).label}`, lines = linesOf(form.lines), toggle = (line: string) => patch({ lines: (lines.includes(line) ? lines.filter(l => l !== line) : [...lines, line]).join('\n') }), own = lines.filter(l => !LINE_IDEAS.some(i => i.id === l));
  const rows: TicketRows = [
    { kind: 'text', name: 'name', tone: 'yellow', Icon: Tag, label: trip ? 'Chuyến đi' : 'Tên sự kiện', value: form.name, max: 80, placeholder: trip ? 'Đà Lạt với nhóm…' : 'đám cưới Lan, tất niên…', onChange: next => patch({ name: next }) },
    dayField(trip ? 'Ngày đi' : 'Ngày diễn ra', form.date, date => patch({ date }), today, { optional: true, empty: 'Chưa định', fold: !trip }),
    trip && dayField('Ngày về', form.endDate, endDate => patch({ endDate }), form.date && form.date > today ? form.date : today, { name: 'end', tone: 'violet', optional: true, empty: 'Chưa định', min: form.date || undefined }),
    trip && { kind: 'text', name: 'place', tone: 'sky', Icon: MapPin, label: 'Điểm đến', value: form.destination, max: 80, placeholder: 'Đà Lạt', onChange: destination => patch({ destination }) },
    !form.id && { kind: 'page', name: 'lines', tone: 'mint', Icon: Layers, label: 'Hạng mục chi', value: lines.length ? `${lines.length} mục` : undefined,
      body: <div className="wt-lines"><TicketMany label="Hạng mục chi" value={lines} onToggle={toggle} items={[...LINE_IDEAS, ...own.map(line => ({ id: line, label: line, picture: wordPicture(line) ?? 'bill' }))]} /><TicketAddLine label="Mục khác" placeholder="tự đặt tên…" onAdd={line => { if (!lines.includes(line) && lines.length < 20) patch({ lines: [...lines, line].join('\n') }); }} /></div> },
    noteField(form.note, note => patch({ note }), trip ? 'đi cùng ai, giờ xe chạy…' : 'mặc gì, mang gì…'),
    !!form.id && { kind: 'switch', name: 'closed', tone: 'mint', Icon: CheckCheck, label: trip ? 'Chuyến đi đã xong' : 'Sự kiện đã xong', hint: 'giữ lại để xem, không nhắc nữa', checked: form.closed, onChange: closed => patch({ closed }) },
  ];
  const checks = [{ bad: !name, text: trip ? 'Đặt tên cho chuyến đi.' : 'Đặt tên cho sự kiện.', at: 'name' }, { bad: trip && form.target.trim() !== '' && !target, text: 'Chưa đọc được số tiền để dành.', at: 'amount' }, { bad: trip && !!form.endDate && !!form.date && form.endDate < form.date, text: 'Ngày về phải sau ngày đi.', at: 'end' }];
  const shared = { swap: { label: trip ? 'chạm để đổi sang sự kiện' : 'chạm để đổi sang chuyến đi', onSwap: () => patch({ trip: !trip }) }, title: form.id ? trip ? 'Sửa chuyến đi' : 'Sửa sự kiện' : trip ? 'Chuyến đi mới' : 'Sự kiện mới', onClose, error: form.error, rows, checks, onSave, remove: onDelete && { ask: `Chạm vào đây để xoá ${trip ? 'chuyến đi' : 'sự kiện'} này.`, run: onDelete } };
  return trip ? <TicketForm {...shared} view="trip" tag="Chuyến đi" Icon={Plane} tone="green" picture="trip" save="Lưu chuyến đi"
    lead={name || 'Đi đâu, để dành bao nhiêu?'} amount={{ label: 'Mục tiêu để dành cho chuyến đi', value: form.target, steps: BIG_STEPS, onChange: next => patch({ target: next }) }} sub={!target ? when || 'Chưa cần thì để trống' : !left ? 'Đã để dành đủ' : days && days > 0 ? `Mỗi tuần ${vnd(Math.ceil(left / Math.max(1, days / 7) / 1000) * 1000)} là kịp` : `Còn thiếu ${vnd(left)}`}
    before={<TicketStairs steps={savingSteps(saved, target, months, form.date.slice(0, 7))} />} />
    : <TicketForm {...shared} view="event" tag="Sự kiện" Icon={CalendarCheck} tone="yellow" className="wt-ask" picture={wordPicture(form.name) ?? 'week'} save="Lưu sự kiện" big={name || 'Sắp có dịp gì?'} sub={when || 'Dự kiến trước, chi tới đâu biết tới đó'} />;
}
/** Để dành thêm cho chuyến đi, hoặc rút bớt (mẫu 266). */
export function TripSavePanel({ name, saved, target, startOut, error, onSave, onClose }: { name: string; saved: number; target: number | null; startOut: boolean; error: string; onSave: (amount: string, sign: 1 | -1) => void; onClose: () => void }) {
  const [out, setOut] = useState(startOut), [value, setValue] = useState(''), amount = amountOf(value) ?? 0, after = Math.max(0, saved + (out ? -amount : amount)), left = Math.max(0, (target ?? 0) - saved);
  const quick = out ? [{ label: 'Rút hết', sum: saved }, ...(saved >= 2000 ? [{ label: 'Một nửa', sum: Math.ceil(saved / 2000) * 1000 }] : [])] : left > 0 ? [{ label: 'Cho đủ', sum: left }, ...(left >= 4000 ? [{ label: 'Một nửa phần thiếu', sum: Math.ceil(left / 2000) * 1000 }] : [])] : [];
  return <TicketForm title={out ? 'Rút phần đã để dành' : 'Để dành cho chuyến đi'} tag={out ? 'Rút ra' : 'Để dành'} Icon={out ? ArrowUpRight : PiggyBank} tone={out ? 'blue' : 'green'} picture="trip" onClose={onClose} error={error}
    swap={saved > 0 ? { label: out ? 'chạm để để dành thêm' : 'chạm để rút ra', onSwap: () => { setOut(!out); setValue(''); } } : undefined}
    lead={out ? `Rút từ ${name}` : `Để dành cho ${name}`} amount={{ label: out ? 'Số tiền rút' : 'Số tiền để dành', value, onChange: setValue, max: out ? saved : undefined }} sub={amount ? `Chuyến đi sẽ ${out ? 'còn' : 'có'} ${vnd(after)}` : `Đang để dành ${vnd(saved)}`}
    before={<><TicketSums value={value} onPick={setValue} items={quick} /><TicketGoal before={saved} change={out ? -amount : amount} target={target} none="để dành cho chuyến đi" /></>}
    rows={[{ kind: 'fact', name: 'after', tone: 'mint', Icon: Luggage, label: amount ? 'Để dành được sau lần này' : 'Để dành được', value: vnd(after) }]}
    notes={['Chỉ ghi số để riêng, không chuyển tiền thật.']} checks={[{ bad: !amount, text: 'Nhập số tiền trước khi lưu.', at: 'amount' }, { bad: out && amount > saved, text: `Mới để dành ${vnd(saved)}, không rút quá số này.`, at: 'amount' }]}
    save={out ? 'Rút ra' : 'Để dành thêm'} onSave={() => onSave(value, out ? -1 : 1)} />;
}
export type EventLineForm = { eventId: string; id: string | null; name: string; planned: string; sort: number; error: string };
/** Hạng mục của một sự kiện (mẫu 269). */
export function EventLinePanel({ form, event, spent, others, onChange, onSave, onDelete, onClose }: { form: EventLineForm; event: string; spent: number; /** Số dự kiến của các hạng mục khác. */ others: number; onChange: (form: EventLineForm) => void; onSave: () => void; onDelete?: () => void; onClose: () => void }) {
  const patch = (next: Partial<EventLineForm>) => onChange({ ...form, error: '', ...next }), name = form.name.trim(), planned = amountOf(form.planned) ?? 0, over = planned > 0 && spent > planned;
  return <TicketForm title={form.id ? 'Sửa hạng mục' : 'Thêm hạng mục'} tag="Hạng mục" Icon={Layers} tone="yellow" picture={wordPicture(form.name) ?? 'bill'} onClose={onClose} error={form.error}
    lead={name || 'Chi cho việc gì?'} amount={{ label: 'Dự kiến chi', value: form.planned, onChange: next => patch({ planned: next }) }} bad={over} sub={over ? `Đã chi vượt ${vnd(spent - planned)}` : planned && spent ? `Còn được chi ${vnd(planned - spent)}` : 'Chưa biết thì để trống'}
    rows={[
      { kind: 'text', name: 'name', tone: 'yellow', Icon: Tag, label: 'Hạng mục', value: form.name, max: 60, placeholder: 'quà, ăn uống, đi lại…', ideas: form.id ? undefined : LINE_IDEAS, onChange: next => patch({ name: next }) },
      !!form.id && { kind: 'fact', name: 'spent', tone: over ? 'late' : 'sky', Icon: TrendingDown, label: 'Đã chi', value: vnd(spent), bad: over },
      { kind: 'fact', name: 'all', tone: 'mint', Icon: Target, label: 'Cả sự kiện dự kiến', value: vnd(others + planned) },
      { kind: 'fact', name: 'event', tone: 'violet', Icon: CalendarDays, label: 'Thuộc', value: event },
    ]}
    checks={[{ bad: !name, text: 'Đặt tên hạng mục trước khi lưu.', at: 'name' }, { bad: form.planned.trim() !== '' && amountOf(form.planned) === null, text: 'Chưa đọc được số dự kiến.', at: 'amount' }]}
    save="Lưu hạng mục" onSave={onSave} remove={onDelete && { ask: 'Chạm vào đây để xoá hạng mục này.', run: onDelete }} />;
}
export type SpendForm = { /** Có khi đang sửa khoản đã gắn. */ id: string | null; eventId: string; itemId: string; amount: string; day: string; category: Expense['category']; note: string; error: string };
type Line = { id: string; item: { name: string; planned: number }; spent: number };
/** Ghi khoản chi cho sự kiện (mẫu 267): thanh cho thấy hạng mục ấy còn bao nhiêu sau khoản này. */
export function EventSpendPanel({ form, today, event, lines: all, before: was, onChange, onSave, onDelete, onClose }: { form: SpendForm; today: string; event: string; lines: readonly Line[]; /** Khoản đang sửa đã tính vào mục nào, bao nhiêu: trừ ra để không tính hai lần. */ before?: { itemId?: string; amount: number }; onChange: (form: SpendForm) => void; onSave: () => void; onDelete?: () => void; onClose: () => void }) {
  const lines = was?.itemId ? all.map(l => l.id === was.itemId ? { ...l, spent: l.spent - was.amount } : l) : all;
  const patch = (next: Partial<SpendForm>) => onChange({ ...form, error: '', ...next }), amount = amountOf(form.amount) ?? 0, line = lines.find(l => l.id === form.itemId), planned = line?.item.planned ?? 0, left = planned - (line?.spent ?? 0) - amount;
  return <TicketForm title={form.id ? 'Sửa khoản chi' : 'Ghi khoản chi'} tag="Chi cho sự kiện" Icon={ArrowUpRight} tone="blue" picture={form.note.trim() ? linePicture({ title: form.note, income: false, category: form.category }) : wordPicture(line?.item.name ?? '') ?? CATEGORY_PICTURES[form.category]} onClose={onClose} error={form.error}
    lead={`Chi cho ${event}`} amount={{ label: 'Số tiền', value: form.amount, onChange: next => patch({ amount: next }) }} bad={planned > 0 && left < 0} sub={planned ? left < 0 ? `${line!.item.name} vượt ${vnd(-left)}` : `${line!.item.name} còn ${vnd(left)}` : 'Vào cả Thu chi'}
    before={planned ? <TicketGoal cap before={line!.spent} change={amount} target={planned} what="đã chi của" left="còn" done="vừa hết" /> : undefined}
    rows={[
      lines.length > 0 && { kind: 'pick', name: 'line', tone: 'yellow', Icon: Layers, label: 'Hạng mục', items: [...lines.map(l => ({ id: l.id, label: l.item.name, picture: wordPicture(l.item.name) ?? 'bill' as PictureId, note: l.item.planned ? `còn ${vnd(Math.max(0, l.item.planned - l.spent))}` : undefined })), { id: '', label: 'Chưa xếp' }], value: form.itemId, onChange: itemId => patch({ itemId }) },
      dayField('Ngày chi', form.day, day => patch({ day }), today, { side: 'past', max: today }), categoryField(form.category, category => patch({ category }), 'Danh mục trong sổ'), noteField(form.note, note => patch({ note }), 'mua ở đâu, cho ai…'),
    ]}
    checks={[{ bad: !amount, text: 'Nhập số tiền đã chi.', at: 'amount' }, { bad: !form.day, text: 'Chọn ngày chi.', at: 'day' }]} save={form.id ? 'Lưu thay đổi' : 'Lưu khoản chi'} onSave={onSave} remove={onDelete && { ask: 'Chạm vào đây để xoá hẳn khoản này.', run: onDelete }} />;
}
/** Gắn khoản đã ghi vào sự kiện (mẫu 274): đánh dấu nhiều khoản rồi gắn một lần. */
export function EventLinkPanel({ event, picture, rows, onSave, onSpend, onClose }: { event: string; picture: ReactNode | PictureId; rows: readonly { id: string; day: string; data: Expense }[]; onSave: (ids: readonly string[]) => void; onSpend: () => void; onClose: () => void }) {
  const [on, setOn] = useState<readonly string[]>([]), sum = rows.filter(r => on.includes(r.id)).reduce((all, r) => all + r.data.amount, 0), toggle = (id: string) => setOn(on.includes(id) ? on.filter(x => x !== id) : [...on, id]);
  return <TicketForm title="Gắn khoản đã ghi" tag={`Gắn vào ${event}`} Icon={Tag} tone="blue" long picture={picture as PictureId} onClose={onClose} lead={on.length ? `Đã chọn ${on.length} khoản` : 'Chưa chọn khoản nào'} figure={figureOf(sum)} sub="Khoản chi 45 ngày gần đây"
    before={rows.length ? <TicketFound label="Chọn khoản để gắn" items={rows.map(x => ({ key: x.id, on: on.includes(x.id), onClick: () => toggle(x.id), picture: linePicture({ title: x.data.note, income: false, category: x.data.category }), title: upperFirst(x.data.note || x.data.category), detail: `${dayMonth(x.day)}, ${x.data.category}${x.data.eventId ? ', đang ở sự kiện khác' : ''}`, value: vnd(x.data.amount) }))} />
      : <TicketEmpty picture="notes" title="Chưa có khoản nào để gắn" text="Trong 45 ngày qua chưa ghi khoản chi nào." action={{ label: 'Ghi khoản chi', onClick: onSpend }} />}
    checks={[{ bad: !on.length, text: rows.length ? 'Chạm vào khoản muốn gắn trước.' : 'Chưa có khoản nào để gắn.' }]} save={on.length ? `Gắn ${on.length} khoản` : 'Gắn vào sự kiện'} onSave={() => onSave(on)} />;
}
