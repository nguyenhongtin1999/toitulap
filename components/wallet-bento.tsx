'use client';
// Bento Sống · Ví (thiết kế lại theo ScreenBench · Color Bento và Soft Wallet, MIT © 2026 ScreenBench).
// Thẻ số dư ở đầu trang Ví là một chiếc ví, theo mẫu 441 “Khóa và mở” chủ app chọn ngày 1/1/2027: số dư nằm ở mặt ví, nút cài trên quai ví là nút ẩn số, hai thẻ cài ở
// miệng ví là hai phần tiền. Thẻ “Cần dành riêng” đã khóa nên nằm sâu; thẻ “Còn chưa phân” đang mở nên nhô cao hơn. Ẩn số thì cả hai cùng khóa và nằm ngang nhau.
// Thiếu tiền thì thẻ thứ hai đổi sang hồng và ghi “Còn thiếu”. Kiểu dáng ở app/wallet-bento.css. Năm thẻ bên dưới (wallet-home-cards.tsx) nằm cùng cột qua `children`.
import { useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { ArrowDownLeft, ArrowDownRight, ArrowUpRight, Eye, EyeOff, Plus } from 'lucide-react';
import { Money } from './wallet-home-cards';
import { balanceAhead, type weekForecast } from '../lib/wallet-widget';

/** Ẩn số dư: mỗi chữ số đã nhập là một dấu chấm (10.000.000 đ → 8 chấm). */
export const balanceDots = (n: number) => '•'.repeat(String(Math.trunc(Math.abs(n))).length);

// Ổ khóa dựng riêng cho thẻ này. `open` và `shut` của một màu cắt chung một khung nên đổi hình không xê dịch.
const LOCKS = {
  violet: { width: 267, height: 330, shut: '/wallet-cards/lock-violet-v1.webp' },
  mint: { width: 233, height: 330, open: '/wallet-cards/lock-mint-open-v1.webp', shut: '/wallet-cards/lock-mint-v1.webp' },
  pink: { width: 233, height: 330, open: '/wallet-cards/lock-pink-open-v1.webp', shut: '/wallet-cards/lock-pink-v1.webp' },
} as const;
/** Hai hình nằm sẵn chồng lên nhau, CSS hiện hình đúng lúc: bấm ẩn số là ổ khóa đổi ngay, không phải chờ tải. */
function Lock({ part, tone }: { part: 'kept' | 'free'; tone: keyof typeof LOCKS }) {
  const { width, height, ...faces } = LOCKS[tone];
  // eslint-disable-next-line @next/next/no-img-element -- ảnh tĩnh có sẵn trong app, chưa tới 10 KB mỗi hình
  return <span className="wb-lock" data-part={part} aria-hidden="true">{Object.entries(faces).map(([face, src]) => <img key={face} data-face={face} src={src} width={width} height={height} alt="" draggable={false} decoding="async" />)}</span>;
}

/** Một thẻ cài ở miệng ví. Chỗ hẹp thì tên thẻ rút gọn (“Cần dành”), CSS chọn cách viết. */
function Slip({ part, tone, name, short, sum }: { part: 'kept' | 'free'; tone: keyof typeof LOCKS; name: string; short: string; sum: string }) {
  return <p className="wb-slip" data-part={part} data-tone={tone}><span><span className="wb-long">{name}</span><span className="wb-short" data-fit="">{short}</span></span><span><b data-fit=""><Money>{sum}</Money></b></span></p>;
}

const MOUTH = 60; // Miệng ví cách mép trên 60 điểm; phần phía trên là chỗ của hai thẻ.
/** Mặt ví, đường chỉ khâu và quai cài, vẽ theo bề ngang thật để nét và khoảng chỉ không bị kéo giãn. */
function WalletFront({ w, h }: { w: number; h: number }) {
  const c = w / 2, t = MOUTH, s = t + 9;
  // Số đo là số tròn; `none` để bản vẽ phủ kín cả phần lẻ, mép thẻ cài không ló ra ngoài mép ví.
  return <svg className="wb-front" viewBox={`0 0 ${w} ${h}`} preserveAspectRatio="none" aria-hidden="true" focusable="false">
    <path className="wb-hide" d={`M-2 ${h + 8}V${t + 17}Q-2 ${t} 15 ${t}H${c - 50}C${c - 34} ${t} ${c - 34} ${t + 14} ${c - 14} ${t + 14}H${c + 14}C${c + 34} ${t + 14} ${c + 34} ${t} ${c + 50} ${t}H${w - 15}Q${w + 2} ${t} ${w + 2} ${t + 17}V${h + 8}`} />
    <path className="wb-thread" d={`M9 ${h - 24}V${s + 15}Q9 ${s} 24 ${s}H${c - 54}C${c - 37} ${s} ${c - 37} ${s + 14} ${c - 16} ${s + 14}H${c + 16}C${c + 37} ${s + 14} ${c + 37} ${s} ${c + 54} ${s}H${w - 24}Q${w - 9} ${s} ${w - 9} ${s + 15}V${h - 24}Q${w - 9} ${h - 9} ${w - 24} ${h - 9}H24Q9 ${h - 9} 9 ${h - 24}Z`} />
    <path className="wb-hide" d={`M${w + 6} ${t + 33}H${w - 46}A22.5 22.5 0 0 0 ${w - 46} ${t + 78}H${w + 6}Z`} />
  </svg>;
}

/** Số dài thì chữ nhỏ lại vừa đủ để trọn một dòng (--fit), không cắt chữ số nào. So `offsetWidth` với `clientWidth` vì hai số này không đổi theo zoom của cỡ chữ lớn,
    Safari và Chrome cho cùng kết quả. Đo lại sau khi thu vì có máy làm tròn bề ngang từng chữ, chữ nhỏ hơn không hẹp lại đúng tỷ lệ. */
function fit(box: HTMLElement) {
  for (const el of box.querySelectorAll<HTMLElement>('[data-fit]')) {
    el.style.removeProperty('--fit');
    for (let size = 1, turn = 0; turn < 3; turn++) {
      const need = el.offsetWidth, room = el.parentElement!.clientWidth;
      if (need <= room) break;
      size = Math.max(.5, Math.floor(size * room / need * 200) / 200); el.style.setProperty('--fit', String(size));
    }
  }
}
/** Đo chiếc ví. Bề ngang ở đây đã quy về cỡ chữ thường: máy nhỏ hay chữ lớn đều là “ít chỗ hơn”, nên một số này đủ để co hình, số tiền và chọn cách viết ngắn (`room`). */
function useWalletBox() {
  const box = useRef<HTMLDivElement>(null), [size, setSize] = useState<{ w: number; h: number } | null>(null);
  useLayoutEffect(() => { if (box.current) fit(box.current); });
  useLayoutEffect(() => {
    const el = box.current;
    if (!el) return;
    let here = true;
    const measure = () => { const w = el.offsetWidth, h = el.offsetHeight; if (w) setSize(old => old?.w === w && old.h === h ? old : { w, h }); };
    measure();
    const watch = new ResizeObserver(measure); watch.observe(el);
    void document.fonts?.ready.then(() => { if (here) fit(el); });
    return () => { here = false; watch.disconnect(); };
  }, []);
  // Bản vẽ rộng 414 điểm, chiếc ví cách mỗi mép màn hình 34 điểm.
  const style = size ? { '--u': `${Math.min(1, Math.round((size.w + 68) / .414) / 1000)}px` } as CSSProperties : undefined;
  return { box, size, style, room: size && size.w < 272 ? 'xs' : size && size.w < 304 ? 's' : undefined };
}

export function WalletBentoTop({ balance, hidden, forecast, amount, reserved, remainingLabel, remaining, remainingNegative, onToggleHidden, onEditBalance, onExpense, onIncome, onReserve, children }: {
  balance: number | null; hidden: boolean; forecast: ReturnType<typeof weekForecast> | null; amount: (n: number | null) => string;
  reserved: string; remainingLabel: string; remaining: string; remainingNegative: boolean;
  onToggleHidden: () => void; onEditBalance: () => void; onExpense: () => void; onIncome: () => void; onReserve: () => void; children?: ReactNode;
}) {
  const { box, size, style, room } = useWalletBox(), ahead = balanceAhead(balance, forecast, amount), Way = ahead.way === 'down' ? ArrowDownRight : ArrowUpRight, free = remainingNegative ? 'pink' : 'mint';
  return <div className="wb-top">
    <section className="wb-balance" aria-label="Số dư của bạn" data-room={room} style={style}>
      <div className="wb-wallet" ref={box} data-hidden={hidden || undefined}>
        <h3 className="wb-name">Số dư của bạn</h3>
        <div className="wb-amount-row">
          {balance === null
            ? <button type="button" className="wb-start" data-fit="" onClick={onEditBalance}><i><Plus size={18} strokeWidth={3} aria-hidden="true" /></i>Nhập số tiền hiện có</button>
            : <button type="button" className="wb-amount" data-fit="" aria-label={hidden ? 'Sửa số dư hiện có (đang ẩn)' : `Sửa số tiền hiện có: ${amount(balance)}`} onClick={onEditBalance}><strong key={hidden ? 'h' : balance} className="mw-roll" data-dots={hidden || undefined}>{hidden ? balanceDots(balance) : <Money>{amount(balance)}</Money>}</strong></button>}
          <button type="button" className="wb-eye" aria-label={hidden ? 'Hiện số tiền' : 'Ẩn số tiền'} title={hidden ? 'Hiện số tiền' : 'Ẩn số tiền'} aria-pressed={hidden} onClick={onToggleHidden}>{hidden ? <EyeOff size={17} strokeWidth={2.2} aria-hidden="true" /> : <Eye size={17} strokeWidth={2.2} aria-hidden="true" />}</button>
        </div>
        <p className="wb-ahead" data-way={ahead.way ?? undefined}>{ahead.way && <Way size={16} strokeWidth={2.8} aria-hidden="true" />}{ahead.text}</p>
        <Slip part="kept" tone="violet" name="Cần dành riêng" short="Cần dành" sum={reserved} />
        <Slip part="free" tone={free} name={remainingLabel} short={remainingNegative ? remainingLabel : 'Chưa phân'} sum={remaining} />
        <Lock part="kept" tone="violet" /><Lock part="free" tone={free} />
        {size && <WalletFront {...size} />}
      </div>
      <div className="wb-do">
        <button type="button" onClick={onExpense}><ArrowUpRight size={18} strokeWidth={2.6} aria-hidden="true" />Ghi chi</button>
        <button type="button" onClick={onIncome}>Ghi thu<ArrowDownLeft size={18} strokeWidth={2.6} aria-hidden="true" /></button>
        <button type="button" onClick={onReserve}><Plus size={16} strokeWidth={2.8} aria-hidden="true" />Dành riêng</button>
      </div>
    </section>

    {children}
  </div>;
}
