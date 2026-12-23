'use client';
// Ví · các phần dưới thẻ số dư ở trang chủ: Dự tính 7 ngày tới, Sắp đến hạn, Theo ghi chép của bạn. Thẻ Tết và Sổ chi tiêu nằm
// cạnh công cụ của chúng (money-long.tsx, ledger-workspace.tsx); cả năm dùng chung khung trong app/wallet-home.css.
// Chỉ trình bày số người dùng đã ghi: khoản chưa có số tiền không tính là 0, số dự tính luôn nói rõ là dự tính.
import { useState, type CSSProperties } from 'react';
import { AlertTriangle, ChevronDown, ChevronRight, ChevronUp, Minus, Plus, TrendingDown, TrendingUp, WalletCards } from 'lucide-react';
import { WalletPhoto } from './wallet-genz-art';
import { dayName, dayMonth, weekdayShort, type weekForecast } from '../lib/wallet-widget';
import { walletDueTotals, type WalletDue } from '../lib/wallet-due';

type Amount = (n: number | null) => string;
const signed = (n: number | null, amount: Amount) => n === null ? 'Chưa có số tiền' : `${n < 0 ? '−' : '+'}${amount(Math.abs(n))}`;

// ---------------------------------------------------------------- Dự tính 7 ngày tới
// Mỗi ngày là một nút: chạm để xem cuối ngày còn bao nhiêu và khoản nào làm số dư thay đổi.
export function WeekCard({ forecast, hidden, amount, shortfall, cutoff, outside, onOpenCash }: {
  forecast: ReturnType<typeof weekForecast>; hidden: boolean; amount: Amount; shortfall: { day: string; amount: number } | null; cutoff: string | null; outside: { count: number; places: string } | null; onOpenCash: () => void;
}) {
  const [picked, setPicked] = useState<string | null>(null);
  const found = picked ? forecast.days.findIndex(d => d.day === picked) : -1, index = found >= 0 ? found : forecast.pick;
  const day = forecast.days[index]!, first = forecast.days[0]!.day, busy = forecast.moves || forecast.days.some(d => d.lines.length);
  const short = shortfall && shortfall.day <= forecast.end ? shortfall : null, later = shortfall && !short ? shortfall : null;
  const left = (d: typeof day) => d.value < 0 ? `Thiếu ${amount(-d.value)}` : `${d.low ? 'Thấp nhất' : 'Còn'} ${amount(d.value)}`;
  return <section className="wh-card wh-week" aria-labelledby="wh-week-title">
    <header className="wh-head"><h3 id="wh-week-title">Dự tính 7 ngày tới</h3><button type="button" className="wh-more" onClick={onOpenCash}>Dòng tiền<ChevronRight size={16} aria-hidden="true" /></button></header>
    {short
      ? <p className="wh-lead" data-short=""><span>Từ {dayName(short.day)} dự tính thiếu</span><strong>{amount(short.amount)}</strong><em><AlertTriangle size={15} aria-hidden="true" />Xem lại các khoản chi trước ngày này</em></p>
      : <p className="wh-lead"><span>Đến {dayName(forecast.end)} {busy ? 'còn khoảng' : 'vẫn là'}</span><strong>{amount(forecast.last)}</strong>
        <em data-up={forecast.diff > 0 || undefined}>{!busy ? 'Chưa có khoản thu, chi nào theo lịch' : forecast.diff === 0 ? 'Bằng số dư hôm nay' : <>{forecast.diff > 0 ? <TrendingUp size={15} aria-hidden="true" /> : <TrendingDown size={15} aria-hidden="true" />}{forecast.diff > 0 ? 'Nhiều hơn' : 'Ít hơn'} hôm nay {amount(Math.abs(forecast.diff))}</>}</em></p>}
    {busy && <div className="wh-week-board" style={{ ['--zero' as string]: forecast.zero } as CSSProperties}>
      <div className="wh-days" role="group" aria-label="Chọn một ngày để xem chi tiết">
        {forecast.days.map((d, i) => {
          const income = d.lines.some(l => (l.amount ?? 0) > 0), spend = d.lines.some(l => l.amount === null || l.amount < 0);
          return <button type="button" key={d.day} className="wh-day" aria-pressed={i === index} data-neg={d.value < 0 || undefined}
            aria-label={`${dayName(d.day)}: ${hidden ? 'số dư đang ẩn' : left(d)}${d.lines.length ? `, ${d.lines.length} khoản theo lịch` : ''}`} onClick={() => setPicked(d.day)}>
            <span className="wh-day-plot" aria-hidden="true"><i style={{ ['--size' as string]: d.size, ['--k' as string]: i } as CSSProperties} /></span>
            <small>{weekdayShort(d.day)}</small><b>{Number(d.day.slice(8))}</b>
            <span className="wh-day-marks" aria-hidden="true">{spend && <i><Minus size={10} strokeWidth={3.2} /></i>}{income && <i data-in=""><Plus size={10} strokeWidth={3.2} /></i>}</span>
          </button>;
        })}
      </div>
      <div className="wh-day-detail" data-neg={day.value < 0 || undefined} data-edge={index === 0 ? 'first' : index === forecast.days.length - 1 ? 'last' : undefined} aria-live="polite">
        <p><strong>{dayName(day.day)}</strong><b>{left(day)}</b></p>
        {day.lines.length ? <ul>{day.lines.map(l => <li key={l.id}><span>{l.title || 'Khoản chưa đặt tên'}{l.day < first && <small>{` (ngày\u00a0${dayMonth(l.day)})`}</small>}</span><span data-in={(l.amount ?? 0) > 0 || undefined}>{signed(l.amount, amount)}</span></li>)}</ul>
          : <small>Không có khoản thu, chi theo lịch.</small>}
      </div>
    </div>}
    {later && <button type="button" className="wh-note" data-warn="" onClick={onOpenCash}><AlertTriangle size={17} aria-hidden="true" /><span>Sau đó, từ {dayName(later.day)} dự tính thiếu {amount(later.amount)}</span><ChevronRight size={16} aria-hidden="true" /></button>}
    {(cutoff || outside) && <p className="wh-foot">{cutoff && `Chỉ tính các khoản trong kỳ, tới ${dayMonth(cutoff)}. `}{outside && `Chưa tính ${outside.count} khoản ghi ở ${outside.places}.`}</p>}
  </section>;
}

// ---------------------------------------------------------------- Sắp đến hạn
const SHOWN = 3;
/** Tờ lịch nhỏ: thứ ở trên, ngày ở dưới. Màu chỉ nhắc lại điều dòng chữ bên cạnh đã nói. */
const DaySheet = ({ day, tone }: { day: string; tone: string }) => <span className="wh-sheet" data-tone={tone} aria-hidden="true"><small>{weekdayShort(day)}</small><b>{Number(day.slice(8))}</b></span>;

export function DueCard({ rows, amount, unknown, onOpen, onAdd, onOpenBudget }: {
  rows: readonly WalletDue[]; amount: Amount; unknown: number; onOpen: (row: WalletDue) => void; onAdd: (kind: 'expense' | 'income') => void; onOpenBudget: () => void;
}) {
  const [all, setAll] = useState(false), totals = walletDueTotals(rows), shown = all ? rows : rows.slice(0, SHOWN);
  return <section className="wh-card wh-due" aria-labelledby="wh-due-title">
    <header className="wh-head"><h3 id="wh-due-title">Sắp đến hạn</h3>{rows.length > 0 && <button type="button" className="wh-more" onClick={() => onAdd('expense')}><Plus size={16} aria-hidden="true" />Thêm khoản</button>}</header>
    {rows.length > 0 ? <>
      <dl className="wh-totals">
        {(totals.out > 0 || totals.in === 0) && <div><dt>Cần chi</dt><dd>{amount(totals.out)}</dd></div>}
        {totals.in > 0 && <div data-in=""><dt>Sắp thu</dt><dd>{amount(totals.in)}</dd></div>}
        {totals.unknown > 0 && <p className="wh-foot">Chưa tính {totals.unknown} khoản thiếu số tiền</p>}
      </dl>
      <ul className="wh-due-list">{shown.map(row => <li key={row.key}><button type="button" onClick={() => onOpen(row)}>
        <DaySheet day={row.day} tone={row.income ? 'in' : row.tone} />
        <span className="wh-due-line">
          <span className="wh-due-text" data-long={row.title.length > 18 || undefined}><strong>{row.title}</strong><small data-tone={row.tone}>{row.tone === 'late' && <AlertTriangle size={13} aria-hidden="true" />}{row.label}</small></span>
          {row.amount === null ? <span className="wh-due-fill">Nhập số tiền</span> : <b data-in={row.income || undefined}>{row.income ? '+' : '−'}{amount(row.amount)}</b>}
        </span>
      </button></li>)}</ul>
      {rows.length > SHOWN && <button type="button" className="wh-all" aria-expanded={all} onClick={() => setAll(!all)}>{all ? 'Thu gọn' : `Xem cả ${rows.length} khoản`}{all ? <ChevronUp size={17} aria-hidden="true" /> : <ChevronDown size={17} aria-hidden="true" />}</button>}
    </> : <>
      <div className="wh-empty"><WalletPhoto id="cash" /><p><strong>Chưa có khoản nào sắp đến hạn</strong><span>Ghi khoản sắp chi, sắp thu để Ví nhắc ngày và dự tính số dư giúp bạn.</span></p></div>
      <div className="wh-pair"><button type="button" onClick={() => onAdd('expense')}><Minus size={16} aria-hidden="true" />Khoản sắp chi</button><button type="button" onClick={() => onAdd('income')}><Plus size={16} aria-hidden="true" />Khoản sắp thu</button></div>
    </>}
    {unknown > 0 && <button type="button" className="wh-note" onClick={onOpenBudget}><WalletCards size={17} aria-hidden="true" /><span>{unknown} khoản cần dành chưa có số tiền, nên chưa trừ khỏi tiền hiện có</span><ChevronRight size={16} aria-hidden="true" /></button>}
  </section>;
}

// ---------------------------------------------------------------- Theo ghi chép của bạn
export type RecordRow = { id: 'budget' | 'fund' | 'small'; name: string; amount: string; note: string; progress: number | null; onOpen: () => void };
export function RecordsCard({ rows }: { rows: readonly RecordRow[] }) {
  return <section className="wh-card wh-kept" aria-labelledby="wh-kept-title">
    <header className="wh-head"><h3 id="wh-kept-title">Theo ghi chép của bạn</h3></header>
    <ul>{rows.map(row => <li key={row.id}><button type="button" data-row={row.id} onClick={row.onOpen}>
      <span className="wh-kept-art" aria-hidden="true"><WalletPhoto id={row.id} /></span>
      <span className="wh-kept-text"><strong data-long={row.name.length > 14 || undefined}>{row.name}</strong><b>{row.amount}</b>
        {!!row.progress && <span className="wh-meter" aria-hidden="true"><i style={{ width: `${row.progress}%` }} /></span>}
        <small>{row.note}</small></span>
      <ChevronRight size={18} aria-hidden="true" />
    </button></li>)}</ul>
  </section>;
}
