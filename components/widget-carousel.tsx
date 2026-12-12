"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode, type PointerEvent } from "react";

type Item = { id: string; label: string; content: ReactNode };

export function WidgetCarousel({ items, index, onIndexChange, active }: {
  items: Item[];
  index: number;
  onIndexChange: (index: number) => void;
  active: boolean;
}) {
  const count = items.length;
  const root = useRef<HTMLElement>(null);
  const selected = useRef(index);
  const changeIndex = useRef(onIndexChange);
  changeIndex.current = onIndexChange;
  const [slot, setSlot] = useState(index + 1);
  const slotRef = useRef(slot);
  slotRef.current = slot;
  const [moving, setMoving] = useState(false);
  // Khi nhảy từ bản sao ở hai đầu về thẻ thật, tắt chuyển động mờ/thu nhỏ của thẻ trong một khung hình,
  // nếu không thẻ thật bắt đầu từ trạng thái mờ (.58) rồi sáng dần lên: nhấp nháy khi đi 10 → 1 hoặc 1 → 10.
  const [snapping, setSnapping] = useState(false);
  const [offset, setOffset] = useState(0);
  const [holding, setHolding] = useState(false);
  const [focused, setFocused] = useState(false);
  const [visible, setVisible] = useState(false);
  const [pageVisible, setPageVisible] = useState(true);
  const [restart, setRestart] = useState(0);
  const gesture = useRef<{ pointer: number; x: number; y: number; lastX: number; lastY: number; startedAt: number; lastAt: number; moved: boolean; horizontal: boolean; vertical: boolean } | null>(null);
  const suppressClickUntil = useRef(0);
  const busy = useRef(false);
  const ids = items.map((item) => item.id).join(",");
  const normalize = (value: number) => (value + count) % count;

  const goTo = (destination: number) => {
    if (busy.current || count < 2) return;
    const next = normalize(destination);
    selected.current = next;
    changeIndex.current(next);
    setOffset(0);
    setSlot(destination + 1);
    setRestart((value) => value + 1);
    setMoving(true);
    busy.current = true;
  };

  const settle = () => {
    if (slotRef.current !== selected.current + 1) setSnapping(true);
    setSlot(selected.current + 1);
    setMoving(false);
    busy.current = false;
  };

  useLayoutEffect(() => {
    if (!snapping) return;
    let second = 0;
    const first = window.requestAnimationFrame(() => { second = window.requestAnimationFrame(() => setSnapping(false)); });
    return () => { window.cancelAnimationFrame(first); window.cancelAnimationFrame(second); };
  }, [snapping]);

  // The two inert end copies make the last-to-first transition travel just one card.
  useEffect(() => {
    if (!moving) return;
    const timer = window.setTimeout(settle, 460);
    return () => window.clearTimeout(timer);
  }, [moving, slot]);

  useLayoutEffect(() => {
    const next = Math.max(0, Math.min(index, count - 1));
    selected.current = next;
    setSlot(next + 1);
    setOffset(0);
    setMoving(false);
    busy.current = false;
    if (index !== next) changeIndex.current(next);
  }, [ids]);

  useLayoutEffect(() => {
    if (index === selected.current) return;
    goTo(Math.max(0, Math.min(index, count - 1)));
  }, [index]);

  useEffect(() => {
    const element = root.current;
    if (!element) return;
    const observer = new IntersectionObserver(([entry]) => setVisible(entry.isIntersecting && entry.intersectionRatio >= .5), { threshold: [.5] });
    observer.observe(element);
    const visibilityChange = () => setPageVisible(!document.hidden);
    visibilityChange();
    document.addEventListener("visibilitychange", visibilityChange);
    return () => { observer.disconnect(); document.removeEventListener("visibilitychange", visibilityChange); };
  }, []);

  useEffect(() => {
    if (!active || !visible || !pageVisible || focused || holding || count < 2) return;
    const timer = window.setTimeout(() => goTo(selected.current + 1), 10_000);
    return () => window.clearTimeout(timer);
  }, [index, count, active, visible, pageVisible, focused, holding, restart]);

  const finish = (event: PointerEvent<HTMLElement>, cancelled = false) => {
    const start = gesture.current;
    if (!start || start.pointer !== event.pointerId) return;
    gesture.current = null;
    setHolding(false);
    setRestart((value) => value + 1);
    if (start.moved || cancelled) suppressClickUntil.current = Date.now() + 450;
    if (event.currentTarget.hasPointerCapture(event.pointerId)) event.currentTarget.releasePointerCapture(event.pointerId);
    const endX = cancelled ? start.lastX : event.clientX;
    const dx = endX - start.x;
    const elapsed = Math.max(1, (cancelled ? start.lastAt : event.timeStamp) - start.startedAt);
    const farEnough = Math.abs(dx) >= Math.min(34, event.currentTarget.clientWidth * .09);
    const quickFlick = Math.abs(dx) >= 18 && Math.abs(dx) / elapsed >= .12;
    if (start.horizontal && (farEnough || quickFlick)) {
      goTo(selected.current + (dx < 0 ? 1 : -1));
    } else if (start.horizontal) {
      setOffset(0);
      setMoving(true);
      busy.current = true;
    } else setOffset(0);
  };

  const slides = count > 1 ? [items[count - 1], ...items, items[0]] : items;
  const displayedSlot = count > 1 ? slot : 0;
  return <section ref={root} className="widget-carousel" aria-label="Tiện ích hằng ngày" aria-roledescription="carousel"
    style={{'--wc-marks-width':`${22+Math.max(0,count-1)*9}px`} as CSSProperties}
    onFocusCapture={(event) => { if ((event.target as HTMLElement).matches(":focus-visible")) setFocused(true); }}
    onBlurCapture={(event) => { if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setFocused(false); }}
    onDragStart={(event) => event.preventDefault()}
    onPointerDownCapture={(event) => {
      setFocused(false);
      if (!event.isPrimary || (event.pointerType === "mouse" && event.button !== 0) || busy.current) return;
      gesture.current = {
        pointer: event.pointerId, x: event.clientX, y: event.clientY, lastX: event.clientX, lastY: event.clientY,
        startedAt: event.timeStamp, lastAt: event.timeStamp, moved: false, horizontal: false, vertical: false,
      };
      setHolding(true);
    }}
    onPointerMoveCapture={(event) => {
      const start = gesture.current;
      if (!start || start.pointer !== event.pointerId) return;
      const dx = event.clientX - start.x, dy = event.clientY - start.y;
      start.lastX = event.clientX;
      start.lastY = event.clientY;
      start.lastAt = event.timeStamp;
      if (Math.hypot(dx, dy) > 5) { start.moved = true; suppressClickUntil.current = Date.now() + 450; }
      if (!start.horizontal && !start.vertical && Math.hypot(dx, dy) > 5) {
        if (Math.abs(dx) >= Math.abs(dy) * .9) {
          start.horizontal = true;
          if (!event.currentTarget.hasPointerCapture(event.pointerId)) event.currentTarget.setPointerCapture(event.pointerId);
        } else if (Math.abs(dy) >= Math.abs(dx) * 1.1) start.vertical = true;
      }
      if (start.horizontal) {
        event.preventDefault();
        event.stopPropagation();
        const limit = event.currentTarget.clientWidth;
        setOffset(count > 1 ? Math.max(-limit, Math.min(limit, dx)) : dx * .15);
      }
    }}
    onPointerUpCapture={(event) => finish(event)}
    onPointerCancelCapture={(event) => finish(event, true)}
    onLostPointerCapture={(event) => { if (gesture.current?.pointer === event.pointerId) finish(event, true); }}
    onClickCapture={(event) => {
      if (Date.now() < suppressClickUntil.current) { event.preventDefault(); event.stopPropagation(); }
    }}>
    <div className={`widget-carousel-viewport${holding ? " is-dragging" : ""}`}>
      <div className={`widget-carousel-track${moving ? " is-moving" : ""}${snapping ? " is-snapping" : ""}`}
        style={{ transform: `translate3d(calc(${-displayedSlot * 100}% + ${-displayedSlot * 12 + offset}px), 0, 0)` }}
        onTransitionEnd={(event) => { if (event.target === event.currentTarget && event.propertyName === "transform") settle(); }}>
        {slides.map((item, position) => {
          const clone = count > 1 && (position === 0 || position === count + 1);
          return <div className={`widget-carousel-slide${position === displayedSlot ? " is-active" : ""}`} key={`${position}-${item.id}`} inert={clone || position !== displayedSlot}
            aria-hidden={clone || position !== displayedSlot} role="group" aria-roledescription="thẻ" aria-label={`${item.label} · ${normalize(position - 1) + 1}/${count}`}>
            {item.content}
          </div>;
        })}
      </div>
    </div>
    <div className="widget-carousel-footer" role="group" aria-label="Điều khiển thẻ màn hình chính">
      <button type="button" className="widget-carousel-step" aria-label="Thẻ trước" disabled={count < 2} onClick={() => goTo(selected.current - 1)}><ChevronLeft size={12} strokeWidth={2.7} aria-hidden="true"/></button>
      <div className="widget-carousel-meter">
        <span className="widget-carousel-count" role="status" aria-live="polite" aria-atomic="true" aria-label={`Thẻ ${index + 1} trên ${count}`}><b>{String(index + 1).padStart(2, "0")}</b><i>/</i><span>{String(count).padStart(2, "0")}</span></span>
        <span className="widget-carousel-marks" aria-hidden="true">
          {items.map((item, position) => <i key={item.id} className={`widget-carousel-mark${position === index ? " is-current" : ""}`}/>)}
        </span>
      </div>
      <button type="button" className="widget-carousel-step" aria-label="Thẻ tiếp theo" disabled={count < 2} onClick={() => goTo(selected.current + 1)}><ChevronRight size={12} strokeWidth={2.7} aria-hidden="true"/></button>
    </div>
  </section>;
}
