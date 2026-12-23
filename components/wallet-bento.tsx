'use client';
// Bento Sống · Ví (thiết kế lại theo ScreenBench · Color Bento và Soft Wallet, MIT © 2026 ScreenBench).
// Phần đầu trang Ví: khối số dư, khối dự tính 7 ngày và khối sắp đến hạn. Chỉ trình bày số liệu người dùng đã ghi.
import type { CSSProperties, ReactNode } from 'react';
import { AlertTriangle, ArrowLeftRight, ArrowUpRight, Eye, EyeOff, Plus, WalletCards } from 'lucide-react';
import { WalletPhoto } from './wallet-genz-art';
import { forecastBars, type ProjectionPoint } from '../lib/wallet-widget';

export type BentoDueLine = { id: string; title: string; day: string; kind: string; amountText: string };
/** Ẩn số dư: mỗi chữ số đã nhập là một dấu chấm (10.000.000 đ → 8 chấm). */
export const balanceDots = (n: number) => '•'.repeat(String(Math.trunc(Math.abs(n))).length);
const dm = (day: string) => `${Number(day.slice(8, 10))}/${Number(day.slice(5, 7))}`;

export function WalletBentoTop({ balance, hidden, today, projection, amount, reserved, remainingLabel, remaining, remainingNegative, due, dueCount, shortfall, unknown,
  onToggleHidden, onEditBalance, onExpense, onIncome, onReserve, onOpenCash, onOpenBudget, onOpenLine }: {
  balance: number | null; hidden: boolean; today: string; projection: readonly ProjectionPoint[]; amount: (n: number | null) => string;
  reserved: string; remainingLabel: string; remaining: string; remainingNegative: boolean;
  due: readonly BentoDueLine[]; dueCount: number; shortfall: { day: string; text: string } | null; unknown: number;
  onToggleHidden: () => void; onEditBalance: () => void; onExpense: () => void; onIncome: () => void; onReserve: () => void;
  onOpenCash: () => void; onOpenBudget: () => void; onOpenLine: (id: string) => void;
}) {
  const forecast = balance === null ? null : forecastBars(balance, projection, today, 7);
  const chip = forecast && forecast.moves && forecast.percent !== null && forecast.diff !== 0
    ? `${forecast.diff > 0 ? '↗' : '↘'} ${Math.abs(forecast.percent).toLocaleString('vi-VN')}% đến ${dm(forecast.end)}`
    : forecast ? 'Chưa có khoản theo lịch 7 ngày tới' : null;
  const rows: ReactNode[] = [];
  if (shortfall) rows.push(<button type="button" key="short" className="wb-due-row is-warning" onClick={onOpenCash}><span className="wb-due-day"><AlertTriangle size={16} aria-hidden="true" /></span><span className="wb-due-title">Dự tính còn thiếu tiền<small>{dm(shortfall.day)}</small></span><b>{shortfall.text}</b></button>);
  if (unknown > 0) rows.push(<button type="button" key="unknown" className="wb-due-row" onClick={onOpenBudget}><span className="wb-due-day"><WalletCards size={16} aria-hidden="true" /></span><span className="wb-due-title">{unknown} khoản cần bổ sung số tiền<small>Chưa được trừ khỏi tiền có</small></span></button>);
  for (const line of due) rows.push(<button type="button" key={line.id} className="wb-due-row" data-income={line.kind === 'income' || undefined} onClick={() => onOpenLine(line.id)}><span className="wb-due-day">{dm(line.day)}</span><span className="wb-due-title">{line.title}{line.day < today && <small>Ngày đã qua, cần đối chiếu</small>}</span><b>{line.amountText}</b></button>);

  return <div className="wb-top">
    <section className="wb-balance" aria-label="Số dư của bạn">
      <span className="wb-eyebrow">SỐ DƯ CỦA BẠN</span>
      <div className="wb-amount-row" data-hidden={hidden || undefined}>
        {balance === null
          ? <button type="button" className="wb-start" onClick={onEditBalance}><Plus size={18} aria-hidden="true" />Nhập số tiền hiện có</button>
          : <button type="button" className="wb-amount" aria-label={hidden ? 'Sửa số dư hiện có (đang ẩn)' : `Sửa số tiền hiện có: ${amount(balance)}`} onClick={onEditBalance}><strong key={hidden ? 'h' : balance} className="mw-roll" data-dots={hidden || undefined} data-size={hidden ? undefined : amount(balance).length >= 15 ? 's' : amount(balance).length >= 13 ? 'm' : undefined}>{hidden ? balanceDots(balance) : amount(balance)}</strong></button>}
        <button type="button" className="wb-eye" aria-label={hidden ? 'Hiện số tiền' : 'Ẩn số tiền'} title={hidden ? 'Hiện số tiền' : 'Ẩn số tiền'} aria-pressed={hidden} onClick={onToggleHidden}>{hidden ? <EyeOff size={16} aria-hidden="true" /> : <Eye size={16} aria-hidden="true" />}</button>
        <span className="wb-balance-art" aria-hidden="true"><WalletPhoto id="budget" /></span>
      </div>
      {chip && <span className="wb-chip" data-flat={!(forecast?.moves && forecast.diff !== 0) || undefined}>{chip}</span>}
      <div className="wb-pair">
        <button type="button" onClick={onExpense}><Plus size={16} aria-hidden="true" />Ghi chi</button>
        <span className="wb-pair-knot" aria-hidden="true"><ArrowLeftRight size={13} strokeWidth={2.6} /></span>
        <button type="button" onClick={onIncome}>Ghi thu</button>
      </div>
      <div className="wb-facts">
        <span><small>Cần dành riêng</small><b>{reserved}</b></span>
        <span><small>{remainingLabel}</small><b data-negative={remainingNegative || undefined}>{remaining}</b></span>
        <button type="button" onClick={onReserve}><Plus size={14} aria-hidden="true" />Dành riêng</button>
      </div>
    </section>

    {forecast && <section className="wb-forecast" aria-label="Dự tính số dư 7 ngày tới">
      <div className="wb-module-head"><h3>Dự tính 7 ngày{forecast.bars.every(b => Math.abs(b.value) >= 1_000_000) ? ' (triệu đ)' : ''}</h3><button type="button" onClick={onOpenCash}>Theo lịch đã nhập<ArrowUpRight size={13} aria-hidden="true" /></button></div>
      <div className="wb-bars" role="list">
        {forecast.bars.map((bar, i) => <div key={bar.day} role="listitem" className="wb-bar-col" aria-label={`${dm(bar.day)}: ${hidden ? 'đã ẩn' : amount(bar.value)}`}>
          <span className="wb-bar" data-tone={bar.tone} style={{ height: bar.height, ['--k' as string]: i } as CSSProperties}><i>{hidden ? '•' : bar.label}</i></span>
          <small>{dm(bar.day)}</small>
        </div>)}
      </div>
      <p className="wb-note">{!forecast.moves ? 'Chưa có khoản thu chi theo lịch trong 7 ngày tới.' : forecast.lowest ? `Thấp nhất ${hidden ? '••••' : amount(forecast.lowest.value)} vào ${dm(forecast.lowest.day)}.` : 'Số dư không xuống thấp hơn hôm nay.'}</p>
    </section>}

    <section className="wb-due" aria-label="Sắp đến hạn">
      <div className="wb-module-head"><h3>Sắp đến hạn</h3>{dueCount > due.length && <button type="button" onClick={onOpenCash}>Xem cả {dueCount} khoản<ArrowUpRight size={13} aria-hidden="true" /></button>}</div>
      {rows.length ? rows : <div className="wb-due-empty"><WalletPhoto id="cash" /><span><strong>Chưa có khoản cần đối chiếu</strong><small>Ghi khoản cần dành hoặc lịch thu, chi để Ví xếp chúng tại đây.</small></span></div>}
    </section>
  </div>;
}
