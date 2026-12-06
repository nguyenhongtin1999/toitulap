'use client';
// Ví giữ kiểu Gen Z cũ (khung viền, bóng dán, màu giấy), chỉ đổi bố cục bốn phần: Tiền thực có, Dự tính 7 ngày,
// Sắp đến hạn và thanh đáy. Bố cục mượn từ ScreenBench · Soft Wallet và Color Bento (MIT © 2026 ScreenBench).
// Chỉ trình bày số liệu người dùng đã ghi.
import type { CSSProperties, ReactNode } from 'react';
import { AlertTriangle, ArrowLeftRight, ArrowUpRight, Plus, WalletCards } from 'lucide-react';
import { WalletIllustration } from './wallet-genz-art';
import { forecastBars, type ProjectionPoint } from '../lib/wallet-widget';

const dm = (day: string) => `${Number(day.slice(8, 10))}/${Number(day.slice(5, 7))}`;

// Tiền thực có: tờ giấy trắng trong khối vàng, số dư, xu hướng 7 ngày, cặp nút Ghi chi / Ghi thu, phần cần dành riêng.
export function WalletBalanceCard({ balance, hidden, today, end, projection, amount, reserved, remainingLabel, remaining, remainingNegative,
  onEditBalance, onExpense, onIncome, onReserve }: {
  balance: number | null; hidden: boolean; today: string; end: string; projection: readonly ProjectionPoint[]; amount: (n: number | null) => string;
  reserved: string; remainingLabel: string; remaining: string; remainingNegative: boolean;
  onEditBalance: () => void; onExpense: () => void; onIncome: () => void; onReserve: () => void;
}) {
  const f = balance === null ? null : forecastBars(balance, projection, today, 7);
  const moving = !!f && f.moves && f.diff !== 0;
  return <div className="wallet-genz-balance-paper wh-paper">
    <span className="wallet-balance-label">Tiền thực có của bạn</span>
    {balance === null
      ? <button className="wallet-os-start" onClick={onEditBalance}><Plus size={20} />Nhập số tiền hiện có</button>
      : <button className="wallet-os-hero-value wallet-os-value" aria-label="Sửa số tiền hiện có" onClick={onEditBalance}><span key={hidden ? 'h' : balance} className="mw-roll">{amount(balance)}</span></button>}
    {f && <span className="wh-trend" data-down={(moving && f.diff < 0) || undefined} data-flat={!moving || undefined}>
      {moving && f.percent !== null ? `${f.diff > 0 ? '↗' : '↘'} ${Math.abs(f.percent).toLocaleString('vi-VN')}% đến ${dm(f.end)}` : 'Chưa có khoản theo lịch 7 ngày tới'}
    </span>}
    <div className="wh-pair">
      <button type="button" onClick={onExpense}><Plus size={16} aria-hidden="true" />Ghi chi</button>
      <span className="wh-knot" aria-hidden="true"><ArrowLeftRight size={13} strokeWidth={2.6} /></span>
      <button type="button" onClick={onIncome}>Ghi thu</button>
    </div>
    <div className="wh-facts">
      <span><small>Cần dành riêng</small><b className="wallet-os-value">{reserved}</b></span>
      <span><small>{remainingLabel}</small><b className={`wallet-os-value${remainingNegative ? ' money-negative' : ''}`}>{remaining}</b></span>
      <button type="button" onClick={onReserve}><Plus size={14} aria-hidden="true" />Dành riêng</button>
    </div>
    <div className="wallet-balance-foot"><span>{end ? `Kỳ đến ${dm(end)}` : 'Chưa chọn ngày cuối kỳ'}</span><button onClick={onEditBalance}>Chỉnh sửa<ArrowUpRight size={14} /></button></div>
  </div>;
}

// Dự tính 7 ngày: mỗi ngày một cột viên thuốc, số dư dự tính cuối ngày theo lịch đã nhập.
export function WalletForecastCard({ balance, hidden, today, projection, amount, onOpenCash }: {
  balance: number; hidden: boolean; today: string; projection: readonly ProjectionPoint[]; amount: (n: number | null) => string; onOpenCash: () => void;
}) {
  const f = forecastBars(balance, projection, today, 7);
  const million = f.bars.every(b => Math.abs(b.value) >= 1_000_000);
  return <section className="wh-card wh-forecast" aria-label="Dự tính số dư 7 ngày tới">
    <div className="wh-head"><h3>Dự tính 7 ngày{million ? ' (triệu đ)' : ''}</h3><button type="button" onClick={onOpenCash}>Theo lịch đã nhập<ArrowUpRight size={13} aria-hidden="true" /></button></div>
    <div className="wh-bars" role="list">
      {f.bars.map((bar, i) => <div key={bar.day} role="listitem" className="wh-bar-col" aria-label={`${dm(bar.day)}: ${hidden ? 'đã ẩn' : amount(bar.value)}`}>
        <span className="wh-bar" data-tone={bar.tone} style={{ height: bar.height, ['--k' as string]: i } as CSSProperties}><i>{hidden ? '•' : bar.label}</i></span>
        <small>{dm(bar.day)}</small>
      </div>)}
    </div>
    <p className="wh-note">{!f.moves ? 'Chưa có khoản thu chi theo lịch trong 7 ngày tới.' : f.lowest ? `Thấp nhất ${hidden ? '••••' : amount(f.lowest.value)} vào ${dm(f.lowest.day)}.` : 'Số dư không xuống thấp hơn hôm nay.'}</p>
  </section>;
}

// Sắp đến hạn: ngày thiếu tiền, khoản chưa có số tiền, rồi tới các khoản theo lịch gần nhất.
export type DueLine = { id: string; title: string; day: string; kind: string; amountText: string };
export function WalletDueCard({ today, due, dueCount, shortfall, unknown, onOpenCash, onOpenBudget, onOpenLine }: {
  today: string; due: readonly DueLine[]; dueCount: number; shortfall: { day: string; text: string } | null; unknown: number;
  onOpenCash: () => void; onOpenBudget: () => void; onOpenLine: (id: string) => void;
}) {
  const rows: ReactNode[] = [];
  if (shortfall) rows.push(<button type="button" key="short" className="wh-due-row is-warning" onClick={onOpenCash}><span className="wh-due-day"><AlertTriangle size={16} aria-hidden="true" /></span><span className="wh-due-title">Dự tính còn thiếu tiền<small>{dm(shortfall.day)}</small></span><b>{shortfall.text}</b></button>);
  if (unknown > 0) rows.push(<button type="button" key="unknown" className="wh-due-row" onClick={onOpenBudget}><span className="wh-due-day"><WalletCards size={16} aria-hidden="true" /></span><span className="wh-due-title">{unknown} khoản cần bổ sung số tiền<small>Chưa được trừ khỏi tiền có</small></span></button>);
  for (const line of due) rows.push(<button type="button" key={line.id} className="wh-due-row" data-income={line.kind === 'income' || undefined} onClick={() => onOpenLine(line.id)}><span className="wh-due-day">{dm(line.day)}</span><span className="wh-due-title">{line.title}{line.day < today && <small>Ngày đã qua, cần đối chiếu</small>}</span><b>{line.amountText}</b></button>);
  return <section className="wh-card wh-due" aria-label="Sắp đến hạn">
    <div className="wh-head"><h3>Sắp đến hạn</h3>{dueCount > due.length && <button type="button" onClick={onOpenCash}>Xem cả {dueCount} khoản<ArrowUpRight size={13} aria-hidden="true" /></button>}</div>
    {rows.length ? rows : <div className="wh-due-empty"><WalletIllustration id="cash" /><span><strong>Chưa có khoản cần đối chiếu</strong><small>Ghi khoản cần dành hoặc lịch thu, chi để Ví xếp chúng tại đây.</small></span></div>}
  </section>;
}
