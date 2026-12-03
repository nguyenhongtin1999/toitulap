'use client';
import { useEffect, useMemo, useRef, useState } from 'react';
import { CalendarRange, Check, ChevronDown, Plane, Plus, Repeat, Settings2, TrendingDown, Wallet } from 'lucide-react';
import { LifeDialog } from './life-dialog';
import { useLifeSpace } from './use-life-space';
import { amountOf, vnd } from '../lib/ledger';
import { dayKey } from '../lib/habits';
import { EXPENSE_CATEGORIES, INCOME_SOURCES, type LifeChange, type LifeItem, type RecurItem, type RunwaySettings } from '../lib/life-spaces';
import { WEEKDAY_LABELS, cashForecast, firstRecurDate, monthLabel, moneyYear, processRecurring, recurChange, recurMonthly, recurRows, recurWhen, runwayNote, runwaySettingsChange, runwaySnapChange, runwayView, settleOccurrence, type RecurRow } from '../lib/cash-plan';

type Apply = (changes: LifeChange[], message: string) => boolean;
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

// ---------------------------------------------------------------- Tab "Tự ghi" trong Hóa đơn & định kỳ
type RecurForm = { id: string | null; kind: RecurItem['kind']; title: string; amount: string; category: string; frequency: RecurItem['frequency']; dayOfMonth: number; weekday: number; start: string; mode: RecurItem['mode']; note: string; active: boolean; nextDate: string | null; lastDate: string | null; error: string };
export function RecurAutoTab({ items, today, apply }: { items: readonly LifeItem[]; today: string; apply: Apply }) {
  const rows = useMemo(() => recurRows(items), [items]);
  const pending = useMemo(() => processRecurring(items, today).pending, [items, today]);
  const [form, setForm] = useState<RecurForm | null>(null);
  const totals = rows.filter(r => r.r.active).reduce((t, r) => ({ ...t, [r.r.kind]: t[r.r.kind] + recurMonthly(r.r) }), { income: 0, expense: 0 });
  const blank = (kind: RecurItem['kind']): RecurForm => ({ id: null, kind, title: '', amount: '', category: kind === 'income' ? 'Lương' : 'Hóa đơn', frequency: 'monthly', dayOfMonth: Number(today.slice(8, 10)) > 28 ? 28 : Number(today.slice(8, 10)), weekday: 1, start: today, mode: 'auto', note: '', active: true, nextDate: null, lastDate: null, error: '' });
  const edit = (row: RecurRow) => setForm({ id: row.id, kind: row.r.kind, title: row.r.title, amount: String(row.r.amount), category: row.r.category, frequency: row.r.frequency, dayOfMonth: row.r.dayOfMonth ?? 1, weekday: row.r.weekday ?? 1, start: row.r.nextDate, mode: row.r.mode, note: row.r.note, active: row.r.active, nextDate: row.r.nextDate, lastDate: row.r.lastDate, error: '' });
  const save = () => {
    if (!form) return;
    const amount = amountOf(form.amount);
    if (!form.title.trim() || !amount) { setForm({ ...form, error: 'Ghi tên khoản và số tiền.' }); return; }
    const shape = { frequency: form.frequency, dayOfMonth: form.frequency === 'monthly' ? form.dayOfMonth : null, weekday: form.frequency === 'weekly' ? form.weekday : null };
    // A new item (or a changed schedule) starts at the first matching date from the chosen day; nothing before it is recorded.
    const old = form.id ? rows.find(r => r.id === form.id)?.r : null;
    const same = old && old.frequency === shape.frequency && old.dayOfMonth === shape.dayOfMonth && old.weekday === shape.weekday && form.start === old.nextDate;
    const nextDate = same ? old.nextDate : firstRecurDate(form.start, shape);
    const r: RecurItem = { kind: form.kind, title: form.title.trim(), amount, category: form.category, note: form.note.trim(), ...shape, nextDate, mode: form.mode, active: form.active, lastDate: form.lastDate };
    if (apply([recurChange(form.id, r)], form.id ? 'Đã lưu khoản định kỳ.' : `Đã thêm. Kỳ đầu: ${full(nextDate)}.`)) setForm(null);
  };
  const cats: readonly string[] = form?.kind === 'income' ? INCOME_SOURCES : EXPENSE_CATEGORIES;
  return <section aria-label="Thu chi tự ghi">
    <p className="life-caption">Khoản tự vào hay tự trừ đều đặn: lương, phí gym tự gia hạn, tiền chuyển tự động. Đến kỳ app tự ghi vào Sổ chi tiêu, hoặc hỏi bạn trước. Hóa đơn cần tự tay trả thì để ở tab Hóa đơn.</p>
    {rows.length > 0 && <section className="ledger-summary" aria-label="Tổng mỗi tháng">
      <div><small>Thu định kỳ</small><strong>{vnd(totals.income)}</strong><em>mỗi tháng</em></div>
      <div><small>Chi định kỳ</small><strong>{vnd(totals.expense)}</strong><em>mỗi tháng</em></div>
    </section>}
    {pending.length > 0 && <div className="records-card recur-pending"><h3>Chờ bạn xác nhận</h3>
      <ul className="commit-list">{pending.map(p => <li key={p.row.id}>
        <span className="commit-main"><span><strong>{p.row.r.title}</strong><small>{p.row.r.kind === 'income' ? 'Thu' : 'Chi'} {vnd(p.row.r.amount)} · kỳ {full(p.row.r.nextDate)}{p.dates.length > 1 ? ` · còn ${p.dates.length - 1} kỳ sau đó` : ''}</small></span></span>
        <div className="commit-row-actions"><button type="button" className="life-text-button" onClick={() => apply(settleOccurrence(p.row, false), `Đã bỏ qua kỳ ${short(p.row.r.nextDate)}.`)}>Bỏ qua kỳ này</button><button type="button" className="life-secondary" onClick={() => apply(settleOccurrence(p.row, true), `Đã ghi ${p.row.r.title} ${vnd(p.row.r.amount)}.`)}><Check size={15} aria-hidden="true" />Ghi</button></div>
      </li>)}</ul></div>}
    <ul className="commit-list">{rows.map(row => <li key={row.id} data-done={!row.r.active || undefined}>
      <button type="button" className="commit-main" onClick={() => edit(row)}>
        <span><strong>{row.r.title}</strong><small><b className="recur-amount" data-kind={row.r.kind}>{row.r.kind === 'income' ? '+' : '−'}{vnd(row.r.amount)}</b> · {recurWhen(row.r).toLowerCase()} · {row.r.mode === 'auto' ? 'tự ghi' : 'hỏi trước khi ghi'}{row.r.active ? ` · kỳ tới ${short(row.r.nextDate)}` : ' · đang tạm dừng'}</small></span>
        <Repeat size={16} aria-hidden="true" className="recur-icon" />
      </button>
    </li>)}</ul>
    {!rows.length && <p className="commit-empty">Chưa có khoản nào. Thêm lương để app biết kỳ nhận tiền, và tính được số tiền an toàn chi mỗi ngày ở Tài sản › Lịch tiền.</p>}
    <div className="life-actions recur-add"><button type="button" className="life-secondary" onClick={() => setForm(blank('income'))}><Plus size={16} aria-hidden="true" />Khoản thu</button><button type="button" className="life-secondary" onClick={() => setForm(blank('expense'))}><Plus size={16} aria-hidden="true" />Khoản chi</button></div>

    {form && <LifeDialog title={form.id ? 'Sửa khoản định kỳ' : form.kind === 'income' ? 'Khoản thu định kỳ' : 'Khoản chi định kỳ'} onClose={() => setForm(null)} className="habits-sheet" scrollBody footer={<div className="life-actions">
      {form.id && <button type="button" className="life-secondary" onClick={() => { if (apply([{ id: form.id!, deleted: true }], 'Đã xoá khoản định kỳ. Các khoản đã ghi trước đó vẫn giữ.')) setForm(null); }}>Xoá</button>}
      <button type="button" className="life-primary" onClick={save}>Lưu</button></div>}>
      <div className="life-chips" role="group" aria-label="Loại">{(['income', 'expense'] as const).map(k => <button type="button" key={k} className={form.kind === k ? 'selected' : ''} aria-pressed={form.kind === k} onClick={() => setForm({ ...form, kind: k, category: k === 'income' ? 'Lương' : 'Hóa đơn' })}>{k === 'income' ? 'Khoản thu' : 'Khoản chi'}</button>)}</div>
      <label>Tên khoản<input maxLength={80} value={form.title} placeholder={form.kind === 'income' ? 'Lương công ty' : 'Phí gym, tiền gửi về nhà…'} onChange={e => setForm({ ...form, title: e.target.value, error: '' })} /></label>
      <label>Số tiền mỗi kỳ<input inputMode="decimal" value={form.amount} placeholder={form.kind === 'income' ? '15tr' : '400k'} onChange={e => setForm({ ...form, amount: e.target.value, error: '' })} /></label>
      {amountOf(form.amount) ? <p className="life-caption">= {vnd(amountOf(form.amount)!)}</p> : null}
      <label>{form.kind === 'income' ? 'Nguồn thu' : 'Danh mục'}<select value={form.category} onChange={e => setForm({ ...form, category: e.target.value })}>{cats.map(c => <option key={c}>{c}</option>)}</select></label>
      <div className="life-chips" role="group" aria-label="Chu kỳ">{(['monthly', 'weekly'] as const).map(f => <button type="button" key={f} className={form.frequency === f ? 'selected' : ''} aria-pressed={form.frequency === f} onClick={() => setForm({ ...form, frequency: f })}>{f === 'monthly' ? 'Hằng tháng' : 'Hằng tuần'}</button>)}</div>
      {form.frequency === 'monthly'
        ? <label>Ngày trong tháng<select value={form.dayOfMonth} onChange={e => setForm({ ...form, dayOfMonth: Number(e.target.value) })}>{Array.from({ length: 28 }, (_, i) => i + 1).map(d => <option key={d} value={d}>Ngày {d}</option>)}</select></label>
        : <label>Thứ<select value={form.weekday} onChange={e => setForm({ ...form, weekday: Number(e.target.value) })}>{[1, 2, 3, 4, 5, 6, 0].map(d => <option key={d} value={d}>{WEEKDAY_LABELS[d]}</option>)}</select></label>}
      <label>Bắt đầu từ<input type="date" value={form.start} onChange={e => setForm({ ...form, start: e.target.value || today })} /></label>
      <div className="life-chips" role="group" aria-label="Cách ghi">{(['auto', 'confirm'] as const).map(m => <button type="button" key={m} className={form.mode === m ? 'selected' : ''} aria-pressed={form.mode === m} onClick={() => setForm({ ...form, mode: m })}>{m === 'auto' ? 'Tự ghi khi đến kỳ' : 'Hỏi tôi trước'}</button>)}</div>
      <p className="life-caption">{form.mode === 'auto' ? 'Mỗi khi mở app, các kỳ đã đến được ghi thành khoản thật với ghi chú “Định kỳ”.' : 'Đến kỳ, khoản này hiện trong mục Chờ xác nhận để bạn ghi hoặc bỏ qua.'}</p>
      <label>Ghi chú<input maxLength={200} value={form.note} onChange={e => setForm({ ...form, note: e.target.value })} /></label>
      {form.id && <label className="commit-check"><input type="checkbox" checked={!form.active} onChange={e => setForm({ ...form, active: !e.target.checked })} />Tạm dừng khoản này</label>}
      {form.error && <p className="habits-error" role="alert">{form.error}</p>}
    </LifeDialog>}
  </section>;
}

// ---------------------------------------------------------------- Đường băng tài chính
export function RunwayPanel({ items, today, apply, onAddCash }: { items: readonly LifeItem[]; today: string; apply: Apply; onAddCash: () => void }) {
  const v = useMemo(() => runwayView(items, today), [items, today]);
  const [settings, setSettings] = useState<RunwaySettings | null>(null);
  // One mark a month, updated whenever the runway is looked at (as the package's trend).
  const money = useLifeSpace('money'), tried = useRef<string>('');
  const month = today.slice(0, 7), mark = v.history.find(h => h.month === month)?.months;
  useEffect(() => {
    const key = `${month}:${v.months}`;
    if (v.months === null || mark === v.months || tried.current === key || !money.ready) return;
    tried.current = key;
    money.apply([runwaySnapChange(month, v.months)]);
  }, [v.months, mark, month, money]);
  const top = Math.max(v.goal.months, ...v.history.map(h => h.months), 1);
  return <>
    <div className="records-card mm-hero runway-hero" data-low={v.months !== null && v.months < 1 || undefined}><Plane size={22} aria-hidden="true" /><span><small>Nếu thu nhập dừng từ hôm nay</small><strong>{v.months === null ? 'Chưa tính được' : `${months1(v.months)} tháng`}</strong>{v.until && <em>đủ chi tới khoảng {full(v.until)}</em>}</span>
      <button type="button" className="life-icon" aria-label="Cài đặt đường băng" onClick={() => setSettings(v.settings)}><Settings2 size={18} /></button></div>
    <p className="life-caption">{runwayNote(v.months)}</p>
    {!v.hasCash && <div className="records-card"><p className="life-caption">Chưa có số dư tiền mặt hay tài khoản ngân hàng. Thêm ở Tài sản ròng để đường băng tính cả tiền đang có.</p><button type="button" className="life-secondary" onClick={onAddCash}><Wallet size={16} aria-hidden="true" />Thêm số dư</button></div>}
    <ul className="records-plain money-break">
      <li><span>Tiền mặt & tài khoản</span><b>{vnd(v.cash)}</b></li>
      <li><span>Hũ tiết kiệm</span><b>{vnd(v.jars)}</b></li>
      <li><span>Đầu tư (tính {v.settings.factor}%)</span><b>{vnd(v.investCounted)}</b></li>
      <li className="runway-sum"><span>Khoản đệm</span><b>{vnd(v.buffer)}</b></li>
      <li><span>Chi phí sống mỗi tháng{v.basis.months.length ? ` (TB ${v.basis.months.length} tháng)` : ''}</span><b>{vnd(v.basis.monthlyCost)}</b></li>
    </ul>
    {v.months !== null && <div className="records-card runway-goal">
      <h3>Mục tiêu {v.goal.months} tháng</h3>
      <i className="ledger-bar" data-limit><b style={{ width: Math.min(100, Math.round(v.months / v.goal.months * 100)) + '%' }} /></i>
      <p className="life-caption">{v.goal.reached ? `Đã đạt: khoản đệm đủ ${months1(v.months)} tháng.` : `Cần thêm ${vnd(v.goal.shortfall)}. Để dành khoảng ${vnd(v.goal.perMonth)} mỗi tháng thì đạt trong 12 tháng.`}</p>
    </div>}
    {v.months !== null && v.cut.months !== null && <div className="records-card"><h3><TrendingDown size={17} aria-hidden="true" />Nếu cắt {v.settings.cutPercent}% chi tiêu</h3>
      <p className="life-caption">Chi phí còn {vnd(v.cut.monthlyCost)}/tháng: đường băng thành {months1(v.cut.months)} tháng (thêm {months1(v.cut.extra ?? 0)} tháng){v.cut.until ? `, tới khoảng ${full(v.cut.until)}` : ''}.</p></div>}
    {v.history.length > 1 && <><h3 className="records-subhead">Xu hướng theo tháng</h3>
      <ol className="runway-trend">{v.history.slice(-12).map(h => <li key={h.month}><i><b style={{ height: Math.round(h.months / top * 100) + '%' }} /></i><small>{Number(h.month.slice(5, 7))}</small><span className="day-visually-hidden">{monthLabel(h.month)}: {months1(h.months)} tháng</span></li>)}</ol></>}
    <p className="life-caption">Chi phí sống = các khoản chi đã ghi + hóa đơn tháng chưa đánh dấu trả, trung bình 3 tháng trọn vẹn gần nhất. Mỗi tháng app giữ một mốc để thấy xu hướng.</p>
    {settings && <LifeDialog title="Cài đặt đường băng" onClose={() => setSettings(null)} className="habits-sheet" footer={<div className="life-actions"><button type="button" className="life-primary" onClick={() => { if (apply([runwaySettingsChange(settings)], 'Đã lưu cài đặt.')) setSettings(null); }}>Lưu</button></div>}>
      <fieldset className="life-scale"><legend>Tính bao nhiêu phần đầu tư</legend><div className="life-chips">{([100, 80, 50] as const).map(f => <button type="button" key={f} className={settings.factor === f ? 'selected' : ''} aria-pressed={settings.factor === f} onClick={() => setSettings({ ...settings, factor: f })}>{f}%</button>)}</div></fieldset>
      <p className="life-caption">Bán gấp khoản đầu tư có thể lỗ, nên nhiều người chỉ tính một phần.</p>
      <fieldset className="life-scale"><legend>Thử cắt chi tiêu</legend><div className="life-chips">{[10, 20, 30, 50].map(c => <button type="button" key={c} className={settings.cutPercent === c ? 'selected' : ''} aria-pressed={settings.cutPercent === c} onClick={() => setSettings({ ...settings, cutPercent: c })}>{c}%</button>)}</div></fieldset>
      <fieldset className="life-scale"><legend>Mục tiêu đường băng</legend><div className="life-chips">{[3, 6, 9, 12].map(g => <button type="button" key={g} className={settings.goalMonths === g ? 'selected' : ''} aria-pressed={settings.goalMonths === g} onClick={() => setSettings({ ...settings, goalMonths: g })}>{g} tháng</button>)}</div></fieldset>
    </LifeDialog>}
  </>;
}

// ---------------------------------------------------------------- Lịch tiền: 30 ngày tới & 12 tháng tới
export function CashPlanPanel({ items, today, onAddCash }: { items: readonly LifeItem[]; today: string; onAddCash: () => void }) {
  const papers = useLifeSpace('papers'), garage = useLifeSpace('garage'), home = useLifeSpace('home');
  const f = useMemo(() => cashForecast(items, today), [items, today]);
  const year = useMemo(() => moneyYear({ money: items, papers: papers.items, garage: garage.items, home: home.items }, today), [items, papers.items, garage.items, home.items, today]);
  const [open, setOpen] = useState<string | null>(null);
  const lo = Math.min(0, ...f.days.map(d => d.balance)), hi = Math.max(f.start, ...f.days.map(d => d.balance), 1);
  const y = (b: number) => 70 - (b - lo) / (hi - lo || 1) * 64;
  const points = [`0,${y(f.start).toFixed(1)}`, ...f.days.map((d, i) => `${((i + 1) / 30 * 300).toFixed(1)},${y(d.balance).toFixed(1)}`)].join(' ');
  const maxMonth = Math.max(1, ...year.months.map(m => m.total));
  return <>
    <RecurringRunner />
    <h3 className="records-subhead">30 ngày tới</h3>
    {!f.hasBalance ? <div className="records-card"><p className="life-caption">Dự báo bắt đầu từ số dư tiền mặt và tài khoản ngân hàng ghi ở Tài sản ròng. Thêm số dư để xem.</p><button type="button" className="life-secondary" onClick={onAddCash}><Wallet size={16} aria-hidden="true" />Thêm số dư</button></div> : <>
      <div className="records-card mm-hero cash-safe" data-low={f.safePerDay === 0 || undefined}><Wallet size={22} aria-hidden="true" /><span><small>An toàn chi mỗi ngày{f.nextIncome ? ` tới kỳ thu ${short(f.nextIncome)}` : ' trong 30 ngày'}</small><strong>{vnd(f.safePerDay)}</strong><em>sau khi chừa các khoản sắp đến hạn</em></span></div>
      <figure className="records-card cash-chart" aria-label={`Số dư dự báo từ ${vnd(f.start)}, thấp nhất ${vnd(f.min)}${f.minDay ? ` ngày ${short(f.minDay)}` : ''}`}>
        <svg viewBox="0 0 300 76" preserveAspectRatio="none" aria-hidden="true">{lo < 0 && <line x1="0" x2="300" y1={y(0)} y2={y(0)} className="cash-zero" />}<polyline points={points} className="cash-line" /></svg>
        <figcaption><span>Hôm nay {vnd(f.start)}</span><span>Thấp nhất {vnd(f.min)}{f.minDay ? ` · ${short(f.minDay)}` : ''}</span></figcaption>
      </figure>
      {f.firstNegative && <p className="habits-error" role="alert">Theo dự báo, ngày {short(f.firstNegative)} số dư xuống dưới 0. Hoãn một khoản chưa gấp hoặc chuẩn bị thêm tiền trước ngày đó.</p>}
      <p className="life-caption">Mức chi thường ngày {vnd(f.avgDaily)}/ngày (trung bình 30 ngày qua, không tính hóa đơn và khoản định kỳ). Thu {vnd(f.totalIn)}, khoản cố định {vnd(f.totalOut)} trong 30 ngày.</p>
      {f.upcoming.length > 0 && <ul className="records-plain money-break cash-upcoming">{f.upcoming.map((u, i) => <li key={i} data-kind={u.kind}><span>{short(u.day)} · {u.label}</span><b>{u.kind === 'in' ? '+' : '−'}{vnd(u.amount)}</b></li>)}</ul>}
    </>}
    <h3 className="records-subhead"><CalendarRange size={16} aria-hidden="true" /> 12 tháng tới</h3>
    <p className="life-caption">Gom từ hóa đơn, khoản chi định kỳ, đăng ký, trả góp, bảo hiểm, giấy tờ xe, hợp đồng thuê, sự kiện và nợ có hạn trả. Tổng đã biết {vnd(year.yearTotal)}, trung bình {vnd(year.avg)}/tháng{year.unknown ? `; ${year.unknown} khoản chưa ghi số tiền` : ''}.</p>
    {year.heavyNext && <p className="money-year-warn">Tháng {Number(year.heavyNext.month.slice(5, 7))} nặng tiền: {vnd(year.heavyNext.total)}, cao hơn hẳn mức trung bình. Để dành dần từ bây giờ.</p>}
    <ul className="money-year">{year.months.map(m => <li key={m.month} data-heavy={m.month === year.heaviest?.month || undefined}>
      <button type="button" aria-expanded={open === m.month} onClick={() => setOpen(open === m.month ? null : m.month)}>
        <span>{monthLabel(m.month)}</span><i><b style={{ width: Math.round(m.total / maxMonth * 100) + '%' }} /></i><strong>{vnd(m.total)}{m.unknown ? ' +?' : ''}</strong><ChevronDown size={15} aria-hidden="true" />
      </button>
      {open === m.month && (m.entries.length ? <ul>{m.entries.map((e, i) => <li key={i}><span>{short(e.day)} · {e.label}</span><b>{e.amount === null ? 'chưa ghi số tiền' : vnd(e.amount)}</b></li>)}</ul> : <p className="life-caption">Chưa có khoản lớn nào được biết trước.</p>)}
    </li>)}</ul>
  </>;
}
