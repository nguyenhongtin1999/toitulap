'use client';
// Bản tin tuần của trang Tiến độ: một khung trắng kể lại tuần qua vài thẻ, mỗi thẻ một hình trên một khối màu. Vuốt ngang để
// sang thẻ; để yên thì cứ 6 giây tự sang thẻ sau, hết thẻ cuối nối thẳng về thẻ đầu. Tự sang chờ lại khi ngón tay đang giữ,
// khung nằm ngoài màn hình, có bảng mở phía trên hoặc đang dùng bàn phím; ai chọn giảm chuyển động thì thẻ không tự sang.
import { useEffect, useLayoutEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from 'react';
import { ArrowUpRight } from 'lucide-react';
import { calmMotion } from './habit-parts';
import { Layer, Picture } from './progress-parts';
import { AREA_LOOK } from '../lib/progress-art';
import { GLIDE, createReel, dotShare, needleAngle, reelAt, shapePath, wrap, type Reel } from '../lib/progress-motion';
import { keepUnits, type StoryCard } from '../lib/progress-story';
import type { AreaKey } from '../lib/self-score';

/** Cứ bao lâu thì tự sang thẻ sau, tính cả đoạn trượt. Vừa vuốt hay giữ tay xong thì đếm lại từ đầu. */
export const REEL_EVERY = 6000;
const toneColor = (tone: StoryCard['tone']) => tone === 'black' ? 'var(--td-dial)' : `var(--tq-${tone})`;

/** Vẽ một chỗ bất kỳ giữa hai thẻ. Chỉ ghi thẳng vào phần tử, không qua React, nên theo kịp ngón tay. */
function drawReel(root: HTMLElement, cards: readonly StoryCard[], place: number) {
  const now = reelAt(place, cards.length), { out, into, part } = now, edge = `${((1 - part) * 100).toFixed(2)}%`;
  root.querySelector('.td-shape path')?.setAttribute('d', shapePath(now));
  root.querySelectorAll<SVGStopElement>('.td-shape stop').forEach((stop, i) => { stop.style.setProperty('stop-color', toneColor(cards[i < 2 ? out : into]!.tone)); if (i === 1 || i === 2) stop.setAttribute('offset', edge); });
  const away = (i: number) => i === out ? -part : i === into && part ? 1 - part : null;
  root.querySelectorAll<HTMLElement>('.td-shape > span').forEach((item, i) => {
    const x = away(i), art = cards[i]?.art, wide = !!art && 'gauge' in art;
    item.style.visibility = x === null ? 'hidden' : '';
    if (x === null) return;
    // Đồng hồ rộng hơn các hình khác nên đi ngắn hơn và thu nhỏ hơn, để giữa đường vẫn nằm gọn trong khối màu.
    item.style.transform = x ? `translateX(${(x * (wide ? 60 : 92)).toFixed(1)}%) scale(${Math.max(.02, 1 - Math.abs(x) * (wide ? 1.28 : 1.16)).toFixed(3)}) rotate(${(x * 30).toFixed(1)}deg)` : '';
    if (wide) (item.lastElementChild as HTMLElement | null)?.style.setProperty('transform', `rotate(${needleAngle(art.gauge, 1 - Math.abs(x)).toFixed(1)}deg)`);
  });
  root.querySelectorAll<HTMLElement>('.td-news').forEach((item, i) => { const x = away(i); item.style.visibility = x === null ? 'hidden' : ''; item.style.transform = x ? `translateX(${(x * 100).toFixed(2)}%)` : ''; });
  root.querySelectorAll<HTMLElement>('.td-dots i').forEach((dot, i) => dot.style.setProperty('--on', dotShare(i, now).toFixed(3)));
}
/** Con số dài đi với đơn vị dài (“350 nghìn nữa”) thì thu cỡ số lại cho vừa một dòng. */
function fitNumbers(root: HTMLElement) {
  for (const line of root.querySelectorAll<HTMLElement>('.td-big')) {
    const [value, unit] = [...line.children] as HTMLElement[];
    line.style.removeProperty('--fit');
    const room = line.clientWidth - (unit?.offsetWidth ?? 0) - 7, need = value?.offsetWidth ?? 0;
    if (room > 0 && need > room) line.style.setProperty('--fit', (room / need).toFixed(3));
  }
}
const keyboardInside = (root: HTMLElement) => { const now = document.activeElement; if (!now || !root.contains(now)) return false; try { return now.matches(':focus-visible'); } catch { return false; } };

export function WeekReel({ cards, onOpenArea }: { cards: readonly StoryCard[]; onOpenArea?: (area: AreaKey) => void }) {
  const count = cards.length, [at, setAt] = useState(0), [told, setTold] = useState(false), [whole, setWhole] = useState(false), front = Math.min(at, count - 1);
  const box = useRef<HTMLElement>(null), reel = useRef<Reel | null>(null), latest = useRef(cards), shown = useRef(0);
  const finger = useRef<{ id: number; x: number; y: number; width: number; on: boolean } | null>(null), swallow = useRef(false);

  useLayoutEffect(() => { latest.current = cards; if (box.current) fitNumbers(box.current); reel.current?.redraw(); }, [cards]);
  useLayoutEffect(() => {
    const root = box.current!;
    let timer = 0, onScreen = true;
    const draw = (place: number) => { drawReel(root, latest.current, place); const now = wrap(Math.round(place), count); if (now !== shown.current) { shown.current = now; setAt(now); } };
    const wait = (slid = false) => { window.clearTimeout(timer); if (count > 1 && onScreen && !document.hidden && !calmMotion()) timer = window.setTimeout(next, REEL_EVERY - (slid ? GLIDE : 0)); };
    const next = () => { if (made.moving || root.closest('[inert]') || keyboardInside(root)) { wait(); return; } setTold(false); made.by(1); };
    const again = () => wait();
    const made = createReel({ count, start: Math.min(shown.current, count - 1), draw, rest: wait, calm: calmMotion });
    reel.current = made; made.redraw(); wait();
    const look = typeof IntersectionObserver === 'function' ? new IntersectionObserver(seen => { const now = seen.at(-1)!.intersectionRatio >= .5; if (now !== onScreen) { onScreen = now; wait(); } }, { threshold: [0, .5] }) : null;
    const size = typeof ResizeObserver === 'function' ? new ResizeObserver(() => fitNumbers(root)) : null;
    look?.observe(root); size?.observe(root); document.addEventListener('visibilitychange', again);
    return () => { window.clearTimeout(timer); made.stop(); look?.disconnect(); size?.disconnect(); document.removeEventListener('visibilitychange', again); };
  }, [count]);
  // Lúc mở trang chỉ nạp hình của thẻ đang xem và hai thẻ liền kề; một lát sau mới nạp nốt.
  useEffect(() => { const timer = window.setTimeout(() => setWhole(true), 1500); return () => window.clearTimeout(timer); }, []);

  const go = (move: (reel: Reel) => void) => { if (!reel.current) return; setTold(true); move(reel.current); };
  const lift = (event: PointerEvent, flung: boolean) => { const now = finger.current; if (!now || now.id !== event.pointerId) return; finger.current = null; reel.current?.release(event.timeStamp, now.width, flung && now.on); };
  const handlers = count < 2 ? {} : {
    onPointerDown: (event: PointerEvent<HTMLDivElement>) => {
      swallow.current = false;
      if (!event.isPrimary || event.button !== 0) return;
      finger.current = { id: event.pointerId, x: event.clientX, y: event.clientY, width: event.currentTarget.getBoundingClientRect().width, on: false };
      reel.current?.hold(event.clientX, event.timeStamp);
    },
    onPointerMove: (event: PointerEvent<HTMLDivElement>) => {
      const now = finger.current;
      if (!now || now.id !== event.pointerId) return;
      if (!now.on) {
        const dx = Math.abs(event.clientX - now.x), dy = Math.abs(event.clientY - now.y);
        if (dy > 10 && dy > dx) { lift(event, false); return; }
        if (dx < 7 || dx < dy * 1.2) return;
        now.on = true; swallow.current = true; setTold(true);
        try { event.currentTarget.setPointerCapture(event.pointerId); } catch { /* Ngón tay vừa rời màn hình. */ }
        reel.current?.grab(event.clientX, event.timeStamp);
      }
      reel.current?.pull(event.clientX, event.timeStamp, now.width);
    },
    onPointerUp: (event: PointerEvent) => lift(event, true),
    onPointerCancel: (event: PointerEvent) => lift(event, false),
    // Kéo xong nhả tay trên nút thì không tính là bấm nút.
    onClickCapture: (event: { preventDefault: () => void; stopPropagation: () => void }) => { if (swallow.current) { swallow.current = false; event.preventDefault(); event.stopPropagation(); } },
  };
  const keys = (event: KeyboardEvent<HTMLDivElement>) => {
    const step = event.key === 'ArrowRight' ? 1 : event.key === 'ArrowLeft' ? -1 : 0;
    if (!step) return;
    event.preventDefault(); go(now => now.by(step)); (event.currentTarget.children[wrap(front + step, count)] as HTMLElement).focus({ preventScroll: true });
  };

  return <section className="td-story" ref={box} aria-roledescription="băng thẻ" aria-label="Bản tin tuần">
    <div className="td-reel" {...handlers}>
      <div className="td-shape" aria-hidden="true">
        <svg viewBox="-100 -100 200 200"><defs><linearGradient id="reel-fill" gradientUnits="userSpaceOnUse" x1="-100" x2="100" y1="-22" y2="22"><stop offset="0%" /><stop offset="100%" /><stop offset="100%" /><stop offset="100%" /></linearGradient></defs><path fill="url(#reel-fill)" /></svg>
        {cards.map((item, i) => { const near = whole || i === front || i === wrap(front + 1, count) || i === wrap(front - 1, count); return <span key={item.id} data-art={'gauge' in item.art ? 'gauge' : undefined}>{near && ('gauge' in item.art ? <><Layer name="gauge" /><Layer name="gauge-needle" /></> : <Picture name={item.art.picture} size={148} />)}</span>; })}
      </div>
      <div className="td-window">{cards.map((item, i) => { const open = item.open && onOpenArea ? item.open : null; return <article key={item.id} className="td-news" inert={i !== front}>
        <small>{item.tag}</small>
        {item.big && <p className="td-big"><b>{item.big.text}</b><span>{` ${item.big.unit}`}</span></p>}
        <h3>{keepUnits(item.title)}</h3>
        {(!open || !item.big) && <p className="td-say">{keepUnits(item.text)}</p>}
        {open && <button type="button" className="tq-main" onClick={() => onOpenArea!(open)}>{AREA_LOOK[open].open}<ArrowUpRight size={16} strokeWidth={2.6} aria-hidden="true" /></button>}
      </article>; })}</div>
    </div>
    {count > 1 && <div className="td-dots" role="group" aria-label="Chọn thẻ" onKeyDown={keys}>{cards.map((item, i) => <button type="button" key={item.id} tabIndex={i === front ? 0 : -1} aria-current={i === front || undefined} aria-label={`Thẻ ${i + 1} trên ${count}: ${item.tag}`} onClick={() => go(now => now.to(i))}><i /></button>)}</div>}
    <p className="day-visually-hidden" aria-live="polite">{told ? `Thẻ ${front + 1} trên ${count}: ${cards[front]!.title}` : ''}</p>
  </section>;
}
