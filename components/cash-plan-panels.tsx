'use client';
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { CalendarClock, CalendarRange, Check, ChevronDown, Pencil, Plane, Plus } from 'lucide-react';
import { RecurPanel, RunwaySettingsPanel, type RecurForm } from './ledger-panels';
import { useLifeSpace } from './use-life-space';
import { CATEGORY_TONES } from './wallet-home-cards';
import { Agenda, HeroStats, HeroTag, Meter, PageHero, RowInside, Sum, WayRow, sized, type AgendaRow, type PageTone } from './wallet-page-kit';
import { Facts, GhostLine, HeroCols, HeroLine, HeroSplit, IdeaTiles, type Idea } from './wallet-page-parts';
import { amountOf, guessExpenseCategory, vnd } from '../lib/ledger';
import { dayKey } from '../lib/habits';
import type { Expense, LifeChange, LifeItem, RecurItem, RunwaySettings } from '../lib/life-spaces';
import { linePicture } from '../lib/wallet-picture';
import { upperFirst } from '../lib/wallet-panel';
import { usualSpending } from '../lib/wallet-pages';
import { addDay, dayName, roundMoney } from '../lib/wallet-widget';
import { cashForecast, firstRecurDate, monthLabel, moneyYear, processRecurring, recurChange, recurMonthly, recurRows, recurWhen, runwayNote, runwaySettingsChange, runwaySnapChange, runwayView, settleOccurrence, type RecurRow } from '../lib/cash-plan';

type Apply = (changes: LifeChange[], message: string, undoable?: boolean) => boolean;
const short = (day: string) => `${Number(day.slice(8, 10))}/${Number(day.slice(5, 7))}`;
const full = (day: string) => `${Number(day.slice(8, 10))}/${Number(day.slice(5, 7))}/${day.slice(0, 4)}`;
const months1 = (n: number) => String(n).replace('.', ',');

// Records due auto items once per day wherever it is mounted (Hôm nay, Hóa đơn & định kỳ).
export function RecurringRunner() {
  const money = useLifeSpace('money');
  const ran = useRef('');
  useEffect(() => {
    const today = dayKey(new Date());
    if (!money.ready || ran.current === today) return;
    ran.current = today;
    const { changes } = processRecurring(money.items, today);
    for (let i = 0; i < changes.length; i += 150) if (!money.apply(changes.slice(i, i + 150)).ok) break;
  }, [money.ready, money.items, money]);
  return null;
}

// ---------------------------------------------------------------- Phần "Tự ghi" trong Hóa đơn & định kỳ
const AUTO_IDEAS: readonly (Idea & { kind: RecurItem['kind']; category: string })[] = [{ title: 'Lương', picture: 'pay', tone: 'mint', kind: 'income', category: 'Lương' }, { title: 'Bố mẹ gửi', picture: 'family', tone: 'peach', kind: 'income', category: 'Khác' }, { title: 'Phòng gym', picture: 'sport', tone: 'sky', kind: 'expense', category: 'Sức khỏe' }, { title: 'Gửi về nhà', picture: 'home', tone: 'yellow', kind: 'expense', category: 'Khác' }];
/** Khoản tự vào, tự trừ đều đặn: đến kỳ app tự ghi vào sổ, hoặc hỏi trước. */
export function RecurAutoTab({ items, today, hidden, eye, apply, done }: { items: readonly LifeItem[]; today: string; hidden: boolean; eye: ReactNode; apply: Apply; done: ReactNode }) {
  const rows = useMemo(() => recurRows(items), [items]), pending = useMemo(() => processRecurring(items, today).pending, [items, today]), [form, setForm] = useState<RecurForm | null>(null);
  const amount = (n: number) => hidden ? '••••' : vnd(n), brief = (n: number) => hidden ? '••••' : roundMoney(n), asked = new Set(pending.map(p => p.row.id)), active = rows.filter(r => r.r.active), own = active.filter(r => r.r.mode === 'auto').length, coming = active.filter(r => !asked.has(r.id)), paused = rows.filter(r => !r.r.active), totals = active.reduce((t, r) => ({ ...t, [r.r.kind]: t[r.r.kind] + recurMonthly(r.r) }), { income: 0, expense: 0 }), net = totals.income - totals.expense, big = `${hidden || net <= 0 ? '' : '+'}${net < 0 && !hidden ? '−' : ''}${amount(Math.abs(net))}`;
  const blank = (kind: RecurItem['kind'], title = '', category = kind === 'income' ? 'Lương' : 'Hóa đơn'): void => setForm({ id: null, kind, title, amount: '', category, frequency: 'monthly', dayOfMonth: Number(today.slice(8, 10)) > 28 ? 28 : Number(today.slice(8, 10)), weekday: 1, start: today, mode: 'auto', note: '', active: true, nextDate: null, lastDate: null, error: '' });
  const edit = (row: RecurRow) => setForm({ id: row.id, kind: row.r.kind, title: row.r.title, amount: String(row.r.amount), category: row.r.category, frequency: row.r.frequency, dayOfMonth: row.r.dayOfMonth ?? 1, weekday: row.r.weekday ?? 1, start: row.r.nextDate, mode: row.r.mode, note: row.r.note, active: row.r.active, nextDate: row.r.nextDate, lastDate: row.r.lastDate, error: '' });
  const save = () => {
    if (!form) return;
    const sum = amountOf(form.amount);
    if (!form.title.trim() || !sum) { setForm({ ...form, error: 'Ghi tên khoản và số tiền.' }); return; }
    const shape = { frequency: form.frequency, dayOfMonth: form.frequency === 'monthly' ? form.dayOfMonth : null, weekday: form.frequency === 'weekly' ? form.weekday : null };
    // A new item (or a changed schedule) starts at the first matching date from the chosen day; nothing before it is recorded.
    const old = form.id ? rows.find(r => r.id === form.id)?.r : null;
    const same = old && old.frequency === shape.frequency && old.dayOfMonth === shape.dayOfMonth && old.weekday === shape.weekday && form.start === old.nextDate;
    const nextDate = same ? old.nextDate : firstRecurDate(form.start, shape);
    const r: RecurItem = { kind: form.kind, title: form.title.trim(), amount: sum, category: form.category, note: form.note.trim(), ...shape, nextDate, mode: form.mode, active: form.active, lastDate: form.lastDate };
    if (apply([recurChange(form.id, r)], form.id ? 'Đã lưu khoản định kỳ.' : `Đã thêm. Kỳ đầu: ${full(nextDate)}.`)) setForm(null);
  };
  const look = (r: RecurItem) => ({ picture: linePicture({ title: r.title, income: r.kind === 'income', category: r.kind === 'income' ? undefined : r.category as Expense['category'] }), tone: (r.kind === 'income' ? 'mint' : CATEGORY_TONES[r.category as Expense['category']] ?? 'gray') as PageTone, income: r.kind === 'income', value: <Sum>{`${hidden ? '' : r.kind === 'income' ? '+' : '−'}${amount(r.amount)}`}</Sum> });
  const rowOf = (row: RecurRow): AgendaRow => ({ id: row.id, ...look(row.r), title: row.r.title, detail: `${recurWhen(row.r)}, ${row.r.mode === 'auto' ? 'tự ghi' : 'hỏi trước'}`, onOpen: () => edit(row) }), dates = [...new Set(coming.map(r => r.r.nextDate))];
  return <>
    <PageHero hue="blue" label="Thu chi tự ghi mỗi tháng" picture="shift" tag={<HeroTag Icon={CalendarClock}>Tự ghi</HeroTag>} lead={<>Thu trừ chi mỗi tháng{eye}</>} value={big} size={sized(big)} bad={net < 0} sub={active.length ? [own && `${own} khoản tự vào sổ`, own < active.length && `${active.length - own} khoản hỏi trước`].filter(Boolean).join(', ') : 'Lương, phí tự gia hạn, tiền chuyển đều đặn'}>
      <HeroSplit label="Thu và chi định kỳ mỗi tháng" show={brief} parts={[{ key: 'in', label: 'Thu vào', value: totals.income, tone: 'mint' }, { key: 'out', label: 'Chi ra', value: totals.expense, tone: 'peach' }]} />
      <div className="wq-do"><button type="button" data-main="" onClick={() => blank('income')}><Plus size={18} strokeWidth={2.6} aria-hidden="true" />Khoản thu</button><button type="button" onClick={() => blank('expense')}><Plus size={18} strokeWidth={2.6} aria-hidden="true" />Khoản chi</button></div>
    </PageHero>
    {done}
    {pending.length > 0 && <section className="wh-card" aria-labelledby="wq-pending"><div className="wh-head"><h3 className="wh-title" id="wq-pending">Chờ bạn xác nhận</h3></div>
      <ul className="wq-asks">{pending.map(p => <li key={p.row.id}><button type="button" className="wq-row" aria-label={`Sửa ${p.row.r.title}`} onClick={() => edit(p.row)}><RowInside {...look(p.row.r)} title={p.row.r.title} detail={`Kỳ ${short(p.row.r.nextDate)}${p.dates.length > 1 ? `, còn ${p.dates.length - 1} kỳ sau đó` : ''}`} /></button><div className="wq-do"><button type="button" data-once="" onClick={() => apply(settleOccurrence(p.row, false), `Đã bỏ qua kỳ ${short(p.row.r.nextDate)}.`, true)}>Bỏ qua</button><button type="button" data-main="" data-once="" onClick={() => apply(settleOccurrence(p.row, true), `Đã ghi ${p.row.r.title} ${vnd(p.row.r.amount)}.`, true)}><Check size={17} strokeWidth={2.6} aria-hidden="true" />Ghi vào sổ</button></div></li>)}</ul></section>}
    <section className="wh-card" aria-labelledby="wq-autos"><div className="wh-head"><h3 className="wh-title" id="wq-autos">Kỳ sắp tới</h3></div>
      <Agenda label="Các khoản tự ghi" today={today} withMonth days={coming.length ? dates.map(day => ({ day, rows: coming.filter(r => r.r.nextDate === day).map(rowOf) })) : [{ day: today, rows: [], ask: <span>Thêm lương để app biết ngày tiền về</span> }]} />
      {rows.length < 3 && <IdeaTiles label="Khoản hay lặp lại" items={AUTO_IDEAS.filter(i => !rows.some(r => r.r.title.toLocaleLowerCase('vi').startsWith(i.title.toLocaleLowerCase('vi'))))} onPick={i => { const x = AUTO_IDEAS.find(a => a.title === i.title)!; blank(x.kind, x.title, x.category); }} />}
      <p className="wq-note">Khoản cần tự tay trả thì để ở phần Hóa đơn, app sẽ nhắc thay vì tự ghi.</p></section>
    {paused.length > 0 && <section className="wh-card" aria-labelledby="wq-paused"><div className="wh-head"><h3 className="wh-title" id="wq-paused">Đang tạm dừng</h3></div><ul className="wq-rows">{paused.map(r => <li key={r.id}><button type="button" className="wq-row" onClick={() => edit(r)}><RowInside {...rowOf(r)} soft income={false} /></button></li>)}</ul></section>}

    {form && <RecurPanel form={form} today={today} onChange={setForm} onSave={save} onClose={() => setForm(null)} onDelete={form.id ? () => { if (apply([{ id: form.id!, deleted: true }], 'Đã xoá khoản định kỳ. Các khoản đã ghi trước đó vẫn giữ.')) setForm(null); } : undefined} />}
  </>;
}

// ---------------------------------------------------------------- Đường băng tài chính
type PanelProps = { items: readonly LifeItem[]; today: string; hidden: boolean; eye: ReactNode; apply: Apply; done: ReactNode; onAddCash: () => void };
/** Nếu thu nhập dừng thì khoản đệm đủ sống thêm bao lâu, so với mục tiêu số tháng tự đặt. */
export function RunwayPanel({ items, today, hidden, eye, apply, done, onAddCash }: PanelProps) {
  // Mới ghi vài ngày chi tiêu thì chi phí sống tính ra quá thấp, nên chưa kết luận sống được bao lâu.
  const v = useMemo(() => runwayView(items, today), [items, today]), thin = useMemo(() => usualSpending(items, today) === null, [items, today]), months = thin ? null : v.months, [settings, setSettings] = useState<RunwaySettings | null>(null);
  // One mark a month, updated whenever the runway is looked at (as the package's trend).
  const money = useLifeSpace('money'), tried = useRef<string>(''), month = today.slice(0, 7), mark = v.history.find(h => h.month === month)?.months;
  useEffect(() => {
    const key = `${month}:${months}`;
    if (months === null || mark === months || tried.current === key || !money.ready) return;
    tried.current = key;
    money.apply([runwaySnapChange(month, months)]);
  }, [months, mark, month, money]);
  const amount = (n: number) => hidden ? '••••' : vnd(n), brief = (n: number) => hidden ? '••••' : roundMoney(n), history = v.history.slice(-8), low = months !== null && months < 1;
  return <>
    <PageHero hue="green" label="Khoản đệm đủ sống bao lâu" picture="map" bad={low} tag={<HeroTag Icon={Plane} label="Cài đặt đường băng" end={<Pencil size={14} strokeWidth={2.5} aria-hidden="true" />} onClick={() => setSettings(v.settings)}>Đích {v.goal.months} tháng</HeroTag>} lead={<>Đủ sống thêm{eye}</>} value={months === null ? 'Chưa tính được' : `${months1(months)} tháng`} size={months === null ? 's' : undefined} sub={months !== null && v.until ? <>Thu nhập dừng vẫn đủ chi tới <b>{full(v.until)}</b></> : 'Ghi chi tiêu vài tuần để biết chi phí sống'}>
      <Meter value={months === null ? 0 : Math.min(1, months / v.goal.months)} label={`Đạt ${months === null ? 0 : Math.round(months / v.goal.months * 100)}% mục tiêu`} />
      <p className="wq-ends"><span>{months === null ? 'Chưa đủ số liệu' : v.goal.reached ? 'Đã đạt mục tiêu' : `Cần thêm ${brief(v.goal.shortfall)}`}</span><span>{v.goal.months} tháng</span></p>
      <HeroStats items={[[brief(v.buffer), 'Khoản đệm'], [months === null ? 'Chưa rõ' : brief(v.basis.monthlyCost), 'Chi mỗi tháng'], [months === null ? 'Chưa rõ' : v.goal.perMonth ? brief(v.goal.perMonth) : '0 ₫', 'Nên để dành']]} />
    </PageHero>
    {done}
    <section className="wh-card" aria-labelledby="wq-buffer"><div className="wh-head"><h3 className="wh-title" id="wq-buffer">Khoản đệm gồm</h3>{!v.hasCash && <button type="button" className="wh-new" data-tone="mint" onClick={onAddCash}><Plus size={16} aria-hidden="true" />Số dư</button>}</div>
      <Facts rows={[{ label: 'Tiền mặt, tài khoản', value: v.hasCash ? amount(v.cash) : 'Chưa ghi' }, { label: 'Hũ mục tiêu', value: amount(v.jars) }, { label: `Đầu tư, tính ${v.settings.factor}%`, value: amount(v.investCounted) }, { label: 'Cộng lại', value: amount(v.buffer), total: true }]} />
      <p className="wq-note">{runwayNote(months)}{!v.hasCash && ' Thêm số dư tiền mặt hay tài khoản để con số sát hơn.'}</p></section>
    {months !== null && v.cut.months !== null && <section className="wh-card" aria-labelledby="wq-cut"><div className="wh-head"><h3 className="wh-title" id="wq-cut">Nếu bớt chi {v.settings.cutPercent}%</h3><span className="wq-chip">Thêm {months1(v.cut.extra ?? 0)} tháng</span></div>
      <ul className="wq-pairs"><li><span>Như bây giờ</span><i aria-hidden="true"><u style={{ width: `${Math.max(2, months / Math.max(months, v.cut.months) * 100)}%` }} /></i><b>{months1(months)} tháng</b></li><li data-now=""><span>Bớt {v.settings.cutPercent}%</span><i aria-hidden="true"><u style={{ width: `${Math.max(2, v.cut.months / Math.max(months, v.cut.months) * 100)}%` }} /></i><b>{months1(v.cut.months)} tháng</b></li></ul>
      <p className="wq-note">Chi phí còn {brief(v.cut.monthlyCost)} mỗi tháng{v.cut.until ? `, đủ sống tới khoảng ${full(v.cut.until)}` : ''}.</p></section>}
    {history.length > 1 && <section className="wh-card wq-light" aria-labelledby="wq-trend"><div className="wh-head"><h3 className="wh-title" id="wq-trend">Qua từng tháng</h3></div><HeroCols label="Số tháng đủ sống theo từng tháng" picked={null} hidden={false} whole items={history.map(h => ({ key: h.month, label: `Th ${Number(h.month.slice(5))}`, sum: h.months, text: months1(h.months), spoken: `${monthLabel(h.month)}: đủ ${months1(h.months)} tháng` }))} /></section>}
    <p className="wq-note wq-foot">Chi phí sống lấy trung bình {v.basis.months.length ? `${v.basis.months.length} tháng trọn vẹn gần nhất` : 'các tháng đã ghi'}, gồm khoản đã chi và hóa đơn chưa đánh dấu trả.</p>
    {settings && <RunwaySettingsPanel items={items} today={today} start={settings} onClose={() => setSettings(null)} onSave={next => { if (apply([runwaySettingsChange(next)], 'Đã lưu cài đặt.')) setSettings(null); }} />}
  </>;
}

// ---------------------------------------------------------------- Lịch tiền: 30 ngày tới và 12 tháng tới
export function CashPlanPanel({ items, today, hidden, eye, done, onAddCash, onOpen }: PanelProps & { onOpen: (tool: 'recurring') => void }) {
  const papers = useLifeSpace('papers'), garage = useLifeSpace('garage'), home = useLifeSpace('home'), f = useMemo(() => cashForecast(items, today), [items, today]);
  const year = useMemo(() => moneyYear({ money: items, papers: papers.items, garage: garage.items, home: home.items }, today), [items, papers.items, garage.items, home.items, today]);
  const [open, setOpen] = useState<string | null>(null), [picked, setPicked] = useState<string | null>(null), amount = (n: number) => hidden ? '••••' : vnd(n), brief = (n: number) => hidden ? '••••' : roundMoney(n), here = picked ? f.days.find(d => d.day === picked) : undefined, big = amount(here ? Math.abs(here.balance) : f.safePerDay), most = Math.max(1, ...year.months.map(m => m.total)), low = f.days.findIndex(d => d.day === f.minDay);
  const points = f.days.map((d, i) => ({ key: d.day, value: d.balance, tick: i === 0 ? 'Nay' : i % 7 === 0 && i < 28 || i === 29 ? short(d.day) : undefined })).map((p, i) => i === 28 ? { ...p, tick: undefined } : p), byDay = [...new Set(f.upcoming.map(u => u.day))];
  // Nhãn ghép sẵn “Trả góp Máy giặt”, “Gia hạn Spotify”: tên khoản đứng trên, loại việc đứng dưới.
  const rowOf = (u: (typeof f.upcoming)[number], i: number): AgendaRow => { const [, kind, rest] = /^(Trả góp|Gia hạn) (.+)$/.exec(u.label) ?? [], title = rest ?? u.label; return { id: u.label + i, picture: linePicture({ title, income: u.kind === 'in' }), tone: u.kind === 'in' ? 'mint' : CATEGORY_TONES[guessExpenseCategory(title)] as PageTone, title: upperFirst(title), detail: u.kind === 'in' ? 'Tiền vào' : kind, value: <Sum>{`${hidden ? '' : u.kind === 'in' ? '+' : '−'}${amount(u.amount)}`}</Sum>, income: u.kind === 'in' }; };
  return <>
    <RecurringRunner />
    <PageHero hue="green" label="Lịch tiền 30 ngày tới" picture="week" bad={!!here && here.balance < 0 || f.hasBalance && !here && f.safePerDay === 0} tag={<HeroTag Icon={CalendarRange}>30 ngày tới</HeroTag>} lead={<>{here ? `${dayName(here.day)} ${here.balance < 0 ? 'thiếu' : 'còn'}` : 'An toàn chi mỗi ngày'}{f.hasBalance && eye}</>} value={f.hasBalance ? big : <button type="button" className="wh-enter" onClick={onAddCash}>Thêm số dư<Plus aria-hidden="true" /></button>} size={sized(big)}
      sub={!f.hasBalance ? 'Bắt đầu từ tiền mặt và tài khoản bạn đang có' : f.firstNegative ? <>Tới <b>{dayName(f.firstNegative)}</b> có thể hết tiền</> : f.nextIncome ? <>Tới kỳ tiền về <b>{short(f.nextIncome)}</b>, đã chừa khoản cố định</> : 'Đã chừa các khoản cố định trong 30 ngày'}>
      {f.hasBalance ? <HeroLine label="Số dư dự báo từng ngày" points={points} picked={picked} now={low >= 0 ? low : 0} onPick={setPicked} hidden={hidden} spoken={key => { const d = f.days.find(x => x.day === key)!; return `${dayName(key)}: ${d.balance < 0 ? 'thiếu' : 'còn'} ${amount(Math.abs(d.balance))}`; }} /> : <GhostLine ticks={['Nay', short(addDay(today, 7)), short(addDay(today, 14)), short(addDay(today, 21)), short(addDay(today, 29))]} />}
      <HeroStats items={[[f.hasBalance ? brief(f.start) : 'Chưa có', 'Đang có'], [brief(f.totalIn), 'Sẽ vào'], [brief(f.totalOut), 'Khoản cố định']]} />
    </PageHero>
    {done}
    <section className="wh-card" aria-labelledby="wq-coming"><div className="wh-head"><h3 className="wh-title" id="wq-coming">Khoản sắp tới</h3></div>
      <Agenda label="Khoản cố định sắp tới" today={today} withMonth days={byDay.length ? byDay.map(day => ({ day, rows: f.upcoming.filter(u => u.day === day).map(rowOf) })) : [{ day: today, rows: [], ask: <span>Chưa có khoản cố định nào trong 30 ngày tới</span> }]} />
      <p className="wq-note">{f.avgDaily && usualSpending(items, today) === null ? 'Bạn mới ghi vài ngày chi tiêu nên đường trên thẻ gần như chỉ tính khoản cố định.' : f.avgDaily ? `Đường trên thẻ đã trừ mức chi thường ngày ${brief(f.avgDaily)}, lấy trung bình 30 ngày qua.` : 'Lấy từ hóa đơn, đăng ký, trả góp và khoản tự ghi của bạn.'}</p></section>
    <section className="wh-card" aria-labelledby="wq-months"><div className="wh-head"><h3 className="wh-title" id="wq-months">12 tháng tới</h3><span className="wq-side">{brief(year.yearTotal)}</span></div>
      {year.yearTotal === 0 && !year.unknown ? <ul className="wq-tips-list"><li><WayRow picture="bill" tone="peach" title="Thêm hóa đơn mỗi tháng" text="Có rồi mới biết tháng nào nặng tiền" onClick={() => onOpen('recurring')} /></li></ul> : <>
      {year.heavyNext && <p className="wq-note"><span data-late="">Tháng {Number(year.heavyNext.month.slice(5, 7))} nặng tiền hơn hẳn, nên để dành dần từ bây giờ.</span></p>}
      <ul className="wq-months">{year.months.map(m => <li key={m.month} data-heavy={m.total > 0 && m.month === year.heaviest?.month || undefined}><button type="button" aria-expanded={open === m.month} onClick={() => setOpen(open === m.month ? null : m.month)}><span>Th {Number(m.month.slice(5, 7))}{m.month.slice(0, 4) !== today.slice(0, 4) && `/${m.month.slice(2, 4)}`}</span><i aria-hidden="true"><u style={{ width: `${m.total ? Math.max(3, m.total / most * 100) : 0}%` }} /></i><b>{brief(m.total)}</b><ChevronDown size={17} aria-hidden="true" /></button>
        {open === m.month && (m.entries.length ? <ul>{m.entries.map((e, i) => <li key={i}><span>{short(e.day)}</span><em>{upperFirst(e.label)}</em><b>{e.amount === null ? 'Chưa rõ tiền' : amount(e.amount)}</b></li>)}</ul> : <p className="wq-note">Chưa có khoản nào biết trước.</p>)}</li>)}</ul>
      <p className="wq-note">Gom từ hóa đơn, đăng ký, trả góp, bảo hiểm, giấy tờ xe, sự kiện và nợ có hạn{year.unknown ? `; ${year.unknown} khoản chưa ghi số tiền` : ''}. Trung bình {brief(year.avg)} mỗi tháng.</p></>}</section>
  </>;
}
