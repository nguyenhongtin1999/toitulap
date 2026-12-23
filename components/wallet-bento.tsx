'use client';
// Bento Sống · Ví (thiết kế lại theo ScreenBench · Color Bento và Soft Wallet, MIT © 2026 ScreenBench).
// Thẻ số dư ở đầu trang Ví. Các phần bên dưới (wallet-home-cards.tsx, thẻ Tết, Sổ chi tiêu) xếp cùng một cột qua `children`.
import type { ReactNode } from 'react';
import { ArrowLeftRight, Eye, EyeOff, Plus } from 'lucide-react';
import { WalletPhoto } from './wallet-genz-art';
import { dayMonth, type weekForecast } from '../lib/wallet-widget';

/** Ẩn số dư: mỗi chữ số đã nhập là một dấu chấm (10.000.000 đ → 8 chấm). */
export const balanceDots = (n: number) => '•'.repeat(String(Math.trunc(Math.abs(n))).length);

export function WalletBentoTop({ balance, hidden, forecast, amount, reserved, remainingLabel, remaining, remainingNegative, onToggleHidden, onEditBalance, onExpense, onIncome, onReserve, children }: {
  balance: number | null; hidden: boolean; forecast: ReturnType<typeof weekForecast> | null; amount: (n: number | null) => string;
  reserved: string; remainingLabel: string; remaining: string; remainingNegative: boolean;
  onToggleHidden: () => void; onEditBalance: () => void; onExpense: () => void; onIncome: () => void; onReserve: () => void; children?: ReactNode;
}) {
  const chip = forecast && forecast.moves && forecast.percent !== null && forecast.diff !== 0
    ? `${forecast.diff > 0 ? '↗' : '↘'} ${Math.abs(forecast.percent).toLocaleString('vi-VN')}% đến ${dayMonth(forecast.end)}`
    : forecast ? 'Chưa có khoản theo lịch 7 ngày tới' : null;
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

    {children}
  </div>;
}
