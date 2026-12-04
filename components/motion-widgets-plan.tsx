'use client';
// Widget theo Motionary (https://github.com/alanfeiyuchang/motionary-ios-animations, MIT, © 2026 Feiyu (Alan) Chang):
// Live Balance Card cho Ví và Day Agenda cho khung giờ hôm nay. Làm lại cho web, dữ liệu do màn hình gọi truyền vào.
import { useMemo, useState } from 'react';
import { ArrowDownRight, ArrowUpRight, CalendarDays, Check, ChevronDown, Eye, EyeOff, PencilLine, RefreshCw, WalletCards } from 'lucide-react';
import { WidgetEyebrow } from './motion-widgets';
import { balanceRanges, balanceSeries, sparkPath, type ProjectionPoint } from '../lib/wallet-widget';
import { agendaNowY, spanEnd, toMin } from '../lib/day-blocks';

const shortDay = (day: string) => `${Number(day.slice(8, 10))}/${Number(day.slice(5, 7))}`;

// ---------------------------------------------------------------- Live Balance Card
const SW = 280, SH = 64;
export type BalanceBack = { reserved: string; remainingLabel: string; remaining: string; period: string; pending: number };
export function LiveBalanceWidget({ balance, hidden, format, projection, today, end, back, onToggleHidden, onEdit }: {
  balance: number; hidden: boolean; format: (n: number) => string; projection: readonly ProjectionPoint[]; today: string; end: string | null;
  back: BalanceBack; onToggleHidden: () => void; onEdit: () => void;
}) {
  const ranges = useMemo(() => balanceRanges(today, end), [today, end]);
  const [rangeId, setRangeId] = useState('7');
  const [flipped, setFlipped] = useState(false);
  const range = ranges.find(r => r.id === rangeId) ?? ranges[0]!;
  const index = ranges.indexOf(range);
  const series = useMemo(() => balanceSeries(balance, projection, today, range.days), [balance, projection, today, range.days]);
  const path = useMemo(() => sparkPath(series.points.map(p => p.value), SW, SH), [series]);
  const up = series.diff >= 0, amount = (n: number) => hidden ? '••••' : format(n);
  const flip = () => setFlipped(f => !f);
  return <div className="mw-balance" data-flipped={flipped || undefined}>
    <div className="mw-balance-inner">
      <section className="mw-card mw-balance-face mw-balance-front" aria-hidden={flipped || undefined} onClick={flip}>
        <WidgetEyebrow icon={<WalletCards size={12} strokeWidth={2.6} />} title="Tiền thực có" trailing={<span className="mw-balance-tools" onClick={e => e.stopPropagation()}>
          <button type="button" aria-label={hidden ? 'Hiện số tiền trên widget' : 'Ẩn số tiền trên widget'} aria-pressed={hidden} tabIndex={flipped ? -1 : 0} onClick={onToggleHidden}>{hidden ? <EyeOff size={13} /> : <Eye size={13} />}</button>
          <button type="button" aria-label="Lật thẻ xem các khoản" tabIndex={flipped ? -1 : 0} onClick={flip}><RefreshCw size={12} strokeWidth={3} /></button>
        </span>} />
        <div className="mw-balance-row">
          <strong key={hidden ? 'h' : balance} className="mw-number mw-roll mw-balance-value">{amount(balance)}</strong>
          {series.moves && <span key={range.id + up} className="mw-delta" data-up={up || undefined}>{up ? <ArrowUpRight size={10} strokeWidth={3.4} aria-hidden="true" /> : <ArrowDownRight size={10} strokeWidth={3.4} aria-hidden="true" />}{series.percent === null ? (hidden ? '••' : format(Math.abs(series.diff))) : `${Math.abs(series.percent).toLocaleString('vi-VN')}%`}</span>}
        </div>
        <div className="mw-spark" key={range.id + series.last} data-up={up || undefined} aria-hidden="true">
          <svg viewBox={`0 0 ${SW} ${SH}`} preserveAspectRatio="none" className="mw-spark-area"><defs><linearGradient id="mw-spark-fill" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="currentColor" stopOpacity=".35" /><stop offset="1" stopColor="currentColor" stopOpacity="0" /></linearGradient></defs><path d={path.area} fill="url(#mw-spark-fill)" /></svg>
          <svg viewBox={`0 0 ${SW} ${SH}`} preserveAspectRatio="none" className="mw-spark-line"><path d={path.line} pathLength={1} fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke" /></svg>
          <span className="mw-live-dot" style={{ left: `${(path.tip.x / SW) * 100}%`, top: path.tip.y }}><i /></span>
        </div>
        <p className="mw-balance-note">{series.moves ? `Dự tính theo lịch đã nhập · ${shortDay(series.end)}: ${amount(series.last)}` : `Chưa có khoản theo lịch trong ${range.label}`}</p>
        <div className="mw-range" role="group" aria-label="Khoảng xem" onClick={e => e.stopPropagation()} style={{ ['--n' as string]: ranges.length, ['--i' as string]: index }}>
          <span className="mw-range-pill" aria-hidden="true" />
          {ranges.map(r => <button type="button" key={r.id} aria-pressed={r.id === range.id} tabIndex={flipped ? -1 : 0} onClick={() => setRangeId(r.id)}>{r.label}</button>)}
        </div>
      </section>
      <section className="mw-card mw-balance-face mw-balance-back" aria-hidden={!flipped || undefined} onClick={flip}>
        <span className="mw-balance-stripe" aria-hidden="true" />
        <WidgetEyebrow icon={<WalletCards size={12} strokeWidth={2.6} />} title="Các khoản trong kỳ" trailing={back.period} />
        <dl className="mw-balance-facts">
          <div><dt>Cần dành riêng</dt><dd className="mw-number">{back.reserved}</dd></div>
          <div><dt>{back.remainingLabel}</dt><dd className="mw-number">{back.remaining}</dd></div>
          <div><dt>Khoản theo lịch</dt><dd className="mw-number">{back.pending}</dd></div>
        </dl>
        <div className="mw-balance-actions" onClick={e => e.stopPropagation()}>
          <button type="button" className="mw-pill mw-pill-lime" tabIndex={flipped ? 0 : -1} onClick={onEdit}><PencilLine size={13} aria-hidden="true" />Sửa số tiền</button>
          <button type="button" className="mw-pill mw-pill-ghost" tabIndex={flipped ? 0 : -1} onClick={flip}>Lật lại</button>
        </div>
      </section>
    </div>
  </div>;
}

// ---------------------------------------------------------------- Day Agenda
export type AgendaRow = { id: string; title: string; start: string; end: string | null; done: boolean; source: 'habit' | 'chore' | 'custom'; sourceLabel: string };
const NORMAL = 46, OPEN = 82, SQUEEZED = 28;
const WEEKDAYS = ['Chủ nhật', 'Thứ Hai', 'Thứ Ba', 'Thứ Tư', 'Thứ Năm', 'Thứ Sáu', 'Thứ Bảy'];

export function DayAgendaWidget({ rows, now, today, onToggle, onOpenPlanner }: { rows: readonly AgendaRow[]; now: string; today: string; onToggle: (id: string) => void; onOpenPlanner: () => void }) {
  const [open, setOpen] = useState<string | null>(null);
  const minutes = toMin(now);
  const heights = rows.map(r => open === null ? NORMAL : open === r.id ? OPEN : SQUEEZED);
  const nowY = agendaNowY(rows, heights, minutes);
  const date = new Date(today + 'T00:00:00');
  const last = rows.length ? Math.max(...rows.map(spanEnd)) : 0, clock = (m: number) => `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
  return <div className="mw-card mw-agenda">
    <WidgetEyebrow icon={<CalendarDays size={13} strokeWidth={2.6} />} title="Lịch trong ngày" trailing={rows.length ? `${rows[0]!.start} – ${clock(last)}` : ''} />
    <div className="mw-agenda-date"><strong className="mw-number">{date.getDate()}</strong><span>{WEEKDAYS[date.getDay()]} · Tháng {date.getMonth() + 1}</span></div>
    <div className="mw-agenda-list">
      {rows.map((r, i) => {
        const isOpen = open === r.id, squeezed = open !== null && !isOpen, live = !r.done && minutes >= toMin(r.start) && minutes < spanEnd(r), past = r.done || minutes >= spanEnd(r);
        return <div key={r.id} className="mw-agenda-row">
          <span className="mw-agenda-gutter" data-past={past || undefined}>{r.start}</span>
          <div className="mw-agenda-block" data-source={r.source} data-open={isOpen || undefined} data-squeezed={squeezed || undefined} data-live={live || undefined} data-past={past && !isOpen || undefined} data-done={r.done || undefined} style={{ height: heights[i] }}>
            <i className="mw-agenda-bar" aria-hidden="true" />
            <button type="button" className="mw-agenda-head" aria-expanded={isOpen} onClick={() => setOpen(isOpen ? null : r.id)}>
              <strong>{r.title}</strong>
              {!squeezed && <small>{r.end ? `${r.start} – ${r.end}` : r.start}{r.done ? ' · đã xong' : live ? ' · đang diễn ra' : ''}</small>}
              {!squeezed && <ChevronDown size={12} strokeWidth={3} className="mw-agenda-chev" aria-hidden="true" />}
            </button>
            {isOpen && <div className="mw-agenda-details">
              <span>{r.sourceLabel}</span>
              <button type="button" className="mw-agenda-done" aria-pressed={r.done} onClick={() => onToggle(r.id)}>{r.done ? <><Check size={11} strokeWidth={3.4} aria-hidden="true" />Đã xong</> : 'Đánh dấu xong'}</button>
            </div>}
          </div>
        </div>;
      })}
      <div className="mw-agenda-now" aria-hidden="true" style={{ transform: `translateY(${nowY - 7.5}px)` }}><span className="mw-number">{now}</span><i /></div>
    </div>
    <button type="button" className="mw-agenda-plan" onClick={onOpenPlanner}>Xếp khung giờ</button>
  </div>;
}
