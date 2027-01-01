'use client';
// Thẻ tương tác theo Motionary (https://github.com/alanfeiyuchang/motionary-ios-animations, MIT, © 2026 Feiyu (Alan) Chang):
// Flip Card cho thẻ ghi nhớ, Notification Stack cho việc hẹn làm tiếp.
// Làm lại cho web bằng CSS; dữ liệu do màn hình gọi truyền vào, ở đây chỉ lo hình và chuyển động.
import type { CSSProperties, ReactNode } from 'react';
import { notifyStackLayout } from '../lib/card-stacks';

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
