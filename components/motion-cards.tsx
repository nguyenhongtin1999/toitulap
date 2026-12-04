'use client';
// Thẻ tương tác theo Motionary (https://github.com/alanfeiyuchang/motionary-ios-animations, MIT, © 2026 Feiyu (Alan) Chang):
// Flip Card cho thẻ ghi nhớ, Wallet Stack cho Ví, Notification Stack cho việc hẹn làm tiếp, Stamp Card cho chuỗi thói quen.
// Làm lại cho web bằng CSS; dữ liệu do màn hình gọi truyền vào, ở đây chỉ lo hình và chuyển động.
import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { ChevronRight, Flame, Gift, Sparkle } from 'lucide-react';
import { notifyStackLayout, stampSeed, walletStackLayout, type StampSlot } from '../lib/card-stacks';

// ---------------------------------------------------------------- Flip Card (thẻ ghi nhớ)
// `turns` chỉ tăng: mỗi lần lật quay thêm 180° cùng một chiều, như cầm thẻ thật.
export function FlipCard({ turns, front, back, eyebrow, onFlip }: { turns: number; front: ReactNode; back: ReactNode; eyebrow: string; onFlip: () => void }) {
  const flipped = turns % 2 === 1;
  return <div className="mc-flip" data-lift={turns ? (flipped ? 'a' : 'b') : undefined}>
    <button type="button" className="mc-flip-inner" style={{ transform: `rotateY(${turns * 180}deg)` }} onClick={onFlip}>
      <span className="mc-flip-face" aria-hidden={flipped || undefined}>
        <span className="mc-flip-eyebrow"><span>{eyebrow}</span><span>Mặt trước</span></span>
        <span className="mc-flip-front">{front}</span>
        <span className="mc-flip-hint">Chạm để xem mặt sau</span>
      </span>
      <span className="mc-flip-face mc-flip-back" aria-hidden={!flipped || undefined}>
        <span className="mc-flip-eyebrow"><span>{eyebrow}</span><span>Mặt sau</span></span>
        <i className="mc-flip-holo" aria-hidden="true" />
        <span className="mc-flip-ask">{front}</span>
        <span className="mc-flip-answer">{back}</span>
      </span>
    </button>
  </div>;
}

// ---------------------------------------------------------------- Wallet Stack (Ví)
export type WalletCard = { id: string; name: string; amount: string; note: string; meta: string; progress: number | null; tone: 'sun' | 'violet' | 'graphite'; icon: ReactNode; openLabel: string; onOpen: () => void };
const CARD_H = 168, PEEK = 46;
export function WalletStackWidget({ cards, selected, onSelect }: { cards: readonly WalletCard[]; selected: number | null; onSelect: (index: number | null) => void }) {
  const { slots, height } = walletStackLayout(cards.length, selected, CARD_H, PEEK);
  return <ul className="mc-wallet" style={{ height }} aria-label="Chồng thẻ Ví">
    {cards.map((card, i) => {
      const slot = slots[i]!, open = selected === null ? i === cards.length - 1 : selected === i, tucked = selected !== null && selected !== i;
      return <li key={card.id} className="mc-wallet-card" data-tone={card.tone} data-tucked={tucked || undefined}
        style={{ zIndex: slot.z, transform: `translateY(${slot.y}px) scale(${slot.scale})`, ['--i' as string]: i } as CSSProperties}>
        <button type="button" className="mc-wallet-head" aria-expanded={selected === i} onClick={() => onSelect(selected === i ? null : i)}>
          <span className="mc-wallet-icon" aria-hidden="true">{card.icon}</span>
          <span className="mc-wallet-name">{card.name}</span>
          <strong className="mc-wallet-amount">{card.amount}</strong>
        </button>
        <div className="mc-wallet-body" aria-hidden={!open || undefined}>
          <p>{card.note}</p>
          {card.progress !== null && <span className="mc-wallet-bar" aria-hidden="true"><i style={{ width: `${card.progress}%` }} /></span>}
          <div className="mc-wallet-foot"><span>{card.meta}</span><button type="button" tabIndex={open ? 0 : -1} onClick={card.onOpen}>{card.openLabel}<ChevronRight size={14} aria-hidden="true" /></button></div>
        </div>
      </li>;
    })}
  </ul>;
}

// ---------------------------------------------------------------- Notification Stack (Hôm nay)
export type NotifyItem = { key: string; title: string; sub: string; late: boolean; openLabel: string; onOpen: () => void; snoozeLabel: string; onSnooze: () => void };
const ROW = 64;
export function NotifyStack({ items, expanded, onToggle, icon }: { items: readonly NotifyItem[]; expanded: boolean; onToggle: () => void; icon: ReactNode }) {
  const open = expanded || items.length < 2;
  const { slots, height } = notifyStackLayout(items.length, open, ROW);
  return <div className="mc-notify" data-open={open || undefined} style={{ height }}>
    <ul>
      {items.map((item, i) => {
        const slot = slots[i]!, shown = open || i === 0, order = open ? i : items.length - 1 - i;
        return <li key={item.key} className="mc-notify-card" data-late={item.late || undefined} data-shown={shown || undefined} data-gone={slot.hidden || undefined} aria-hidden={!shown || undefined}
          style={{ zIndex: slot.z, transform: `translateY(${slot.y}px) scale(${slot.scale})`, ['--d' as string]: `${order * 40}ms` } as CSSProperties}>
          <span className="mc-notify-tint" aria-hidden="true" />
          <div className="mc-notify-content">
            <span className="mc-notify-icon" aria-hidden="true">{icon}</span>
            <button type="button" className="mc-notify-open" tabIndex={shown ? 0 : -1} aria-label={item.openLabel} onClick={item.onOpen}><strong>{item.title}</strong><small>{item.sub}</small></button>
            <button type="button" className="mc-notify-snooze" tabIndex={shown ? 0 : -1} aria-label={item.snoozeLabel} onClick={item.onSnooze}>Để mai</button>
          </div>
        </li>;
      })}
    </ul>
    {!open && <button type="button" className="mc-notify-more" aria-label={`Xoè cả ${items.length} việc hẹn`} onClick={onToggle} />}
  </div>;
}

// ---------------------------------------------------------------- Stamp Card (chuỗi thói quen)
const SLOT = 36;
const dayLabel = (day: string) => `${Number(day.slice(8, 10))}/${Number(day.slice(5, 7))}`;
function StampMark({ day, fresh }: { day: string; fresh: boolean }) {
  const { tilt, specks } = stampSeed(day);
  return <>
    <svg className="mc-stamp-specks" data-fresh={fresh || undefined} width={SLOT * 1.8} height={SLOT * 1.8} viewBox={`${-SLOT * 0.9} ${-SLOT * 0.9} ${SLOT * 1.8} ${SLOT * 1.8}`} aria-hidden="true">
      {specks.map((s, i) => <circle key={i} cx={s.x} cy={s.y} r={s.size / 2} style={{ ['--x' as string]: `${s.x}px`, ['--y' as string]: `${s.y}px` } as CSSProperties} />)}
    </svg>
    <span className="mc-stamp-mark" data-fresh={fresh || undefined} style={{ ['--tilt' as string]: `${tilt}deg` } as CSSProperties} aria-hidden="true">
      <svg className="mc-stamp-ring" width={SLOT} height={SLOT} viewBox="0 0 36 36"><circle cx="18" cy="18" r="18" fill="currentColor" fillOpacity=".1" /><circle cx="18" cy="18" r="16.8" fill="none" stroke="currentColor" strokeWidth="2.4" /><circle cx="18" cy="18" r="13.05" fill="none" stroke="currentColor" strokeOpacity=".75" strokeWidth=".9" strokeDasharray="9 2 5 2" /></svg>
      <Flame size={16} strokeWidth={2.6} fill="currentColor" fillOpacity={0.25} />
    </span>
  </>;
}

export function StampCardWidget({ title, slots, filled, size, full, chapter, streak, best, next, onStamp }: {
  title: string; slots: readonly StampSlot[]; filled: number; size: number; full: boolean; chapter: number; streak: number; best: number; next: number; onStamp: () => void;
}) {
  const [turns, setTurns] = useState(full ? 1 : 0);
  const [fresh, setFresh] = useState<number | null>(null);
  const [jolt, setJolt] = useState(0);
  const [sweep, setSweep] = useState(0);
  const timers = useRef<number[]>([]);
  useEffect(() => () => timers.current.forEach(t => window.clearTimeout(t)), []);
  const later = (ms: number, run: () => void) => { timers.current.push(window.setTimeout(run, ms)); };
  const flipped = turns % 2 === 1 && full;
  const angle = (turns + (turns % 2 === 1 && !full ? 1 : 0)) * 180;
  const canStamp = !flipped && next >= 0 && next < size;
  const tap = () => {
    if (flipped) { setTurns(t => t + 1); return; }
    if (!canStamp) return;
    const index = next;
    setFresh(index);
    onStamp();
    later(160, () => {
      setJolt(j => j + 1);
      if (index === size - 1) later(350, () => { setTurns(t => t % 2 ? t : t + 1); later(340, () => setSweep(s => s + 1)); });
    });
  };
  const hint = flipped ? 'Chạm để lật lại' : canStamp ? 'Chạm thẻ để đóng dấu hôm nay' : 'Hôm nay đã có dấu. Mai quay lại nhé';
  const face = <>
    <span className="mc-stamp-face mc-stamp-front" aria-hidden={flipped || undefined}>
      <span className="mc-stamp-head"><strong>{title}</strong><span className="mc-number">{filled} / {size}</span></span>
      <small>Đóng đủ {size} dấu liền là trọn một chặng</small>
      <span className="mc-stamp-grid" role="list">
        {slots.map((slot, i) => <span key={slot.day} role="listitem" className="mc-stamp-slot" data-next={(canStamp && i === next) || undefined} aria-label={`${slot.today ? 'Hôm nay' : dayLabel(slot.day)}: ${slot.stamped ? 'đã đóng dấu' : 'chưa có dấu'}`}>
          {slot.stamped ? <StampMark day={slot.day} fresh={fresh === i} /> : i === size - 1 ? <Gift size={15} strokeWidth={2.4} aria-hidden="true" /> : canStamp && i === next ? <em aria-hidden="true">Hôm nay</em> : null}
        </span>)}
      </span>
    </span>
    <span className="mc-stamp-face mc-stamp-reward" aria-hidden={!flipped || undefined}>
      <Flame size={40} strokeWidth={2.2} fill="currentColor" fillOpacity={0.35} aria-hidden="true" />
      <strong>Trọn chặng {chapter}</strong>
      <small>{size} ngày liền · chuỗi {streak} ngày{best > streak ? ` · dài nhất ${best}` : ''}</small>
      <i key={sweep} className="mc-stamp-sweep" data-on={sweep > 0 || undefined} aria-hidden="true" />
      <span key={`s${sweep}`} className="mc-stamp-sparkles" data-on={sweep > 0 || undefined} aria-hidden="true">{Array.from({ length: 6 }, (_, i) => <Sparkle key={i} size={i % 2 ? 10 : 15} fill="currentColor" style={{ ['--a' as string]: `${i * 60 + 23}deg` } as CSSProperties} />)}</span>
    </span>
  </>;
  return <div className="mc-stamp">
    <div className="mc-stamp-jolt" data-jolt={jolt ? (jolt % 2 ? 'a' : 'b') : undefined}>
      <div className="mc-stamp-lift" data-lift={turns ? (turns % 2 ? 'a' : 'b') : undefined}>
        {flipped || canStamp
          ? <button type="button" className="mc-stamp-card" style={{ transform: `rotateY(${angle}deg)` }} aria-label={flipped ? 'Lật lại mặt đóng dấu' : `Đóng dấu hôm nay cho ${title}`} onClick={tap}>{face}</button>
          : <div className="mc-stamp-card" style={{ transform: `rotateY(${angle}deg)` }}>{face}</div>}
      </div>
    </div>
    <p className="mc-stamp-hint" aria-live="polite">{hint}</p>
  </div>;
}
