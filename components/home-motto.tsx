"use client";

import { useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import { Sparkles } from 'lucide-react';
import { HOME_MOTTOS } from '../content/home-mottos.mjs';
import { mottoAtEnd, mottoOnVisibility, nextMottoIndex } from '../lib/home-mottos.mjs';

export function HomeMotto({ active, ready }: { active:boolean; ready:boolean }) {
  const slot = useRef<HTMLDivElement>(null);
  const reachedEnd = useRef(false);
  const scrolled = useRef(false);
  const changeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [visible, setVisible] = useState(false);
  const [index, setIndex] = useState(0);
  const [changing, setChanging] = useState(false);
  const id = useId();
  const quote = HOME_MOTTOS[index];
  const highlightStart = quote.text.indexOf(quote.highlight);

  useLayoutEffect(() => {
    const reveal = (next:boolean) => {
      const previous = reachedEnd.current;
      if (next === previous) return;
      reachedEnd.current = next;
      if (changeTimer.current) clearTimeout(changeTimer.current);
      changeTimer.current = null;
      setChanging(false);
      setVisible(next);
      if (next) setIndex(current => mottoOnVisibility(current, previous, next));
    };
    reveal(false);
    const element = slot.current;
    const root = element?.closest<HTMLElement>('.home-page');
    if (!active || !ready || !element || !root) return;
    let frame = 0;
    const update = () => {
      frame = 0;
      if (root.scrollTop > 1) scrolled.current = true;
      const next = mottoAtEnd({ scrollTop:root.scrollTop, scrollHeight:root.scrollHeight, clientHeight:root.clientHeight, hasScrolled:scrolled.current, wasVisible:reachedEnd.current });
      reveal(next);
    };
    const queue = () => { if (!frame) frame = requestAnimationFrame(update); };
    // A short custom home layout may fit entirely; an upward swipe still reaches its end.
    let touch:{x:number;y:number}|null = null;
    const intent = () => { scrolled.current = true; queue(); };
    const wheel = (event:WheelEvent) => { if (event.deltaY > 0 && Math.abs(event.deltaY) > Math.abs(event.deltaX)) intent(); };
    const touchStart = (event:TouchEvent) => { const point=event.touches[0]; touch=point ? {x:point.clientX,y:point.clientY} : null; };
    const touchMove = (event:TouchEvent) => { const point=event.touches[0]; if (touch && point && touch.y-point.clientY>12 && touch.y-point.clientY>Math.abs(touch.x-point.clientX)) intent(); };
    const observer = new ResizeObserver(queue);
    observer.observe(root);
    observer.observe(element);
    root.addEventListener('scroll', queue, { passive:true });
    root.addEventListener('wheel', wheel, { passive:true });
    root.addEventListener('touchstart', touchStart, { passive:true });
    root.addEventListener('touchmove', touchMove, { passive:true });
    update();
    return () => { root.removeEventListener('scroll', queue); root.removeEventListener('wheel', wheel); root.removeEventListener('touchstart', touchStart); root.removeEventListener('touchmove', touchMove); observer.disconnect(); if (frame) cancelAnimationFrame(frame); };
  }, [active, ready]);

  useLayoutEffect(() => {
    // Keep a revealed card at the end when the new sentence changes its height.
    const root = slot.current?.closest<HTMLElement>('.home-page');
    if (active && ready && reachedEnd.current && root) {
      root.scrollTop = Math.max(0, root.scrollHeight - root.clientHeight);
    }
  }, [index, active, ready]);

  useEffect(() => () => { if (changeTimer.current) clearTimeout(changeTimer.current); }, []);

  const changeQuote = () => {
    if (!visible || changing || changeTimer.current) return;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches || document.documentElement.dataset.reduceMotion === 'true';
    if (reduced) { setIndex(previous => nextMottoIndex(previous)); return; }
    setChanging(true);
    changeTimer.current = setTimeout(() => {
      changeTimer.current = null;
      setIndex(previous => nextMottoIndex(previous));
      setChanging(false);
    }, 150);
  };

  return <div ref={slot} className="home-motto-slot" data-visible={visible} aria-hidden={!visible} inert={!visible}>
    <article className="home-motto" data-changing={changing} aria-label="Châm ngôn về tự lập">
      <button type="button" className="home-motto-hit" aria-label="Đổi câu châm ngôn" aria-describedby={`${id}-quote ${id}-author`} disabled={changing || !visible} onClick={changeQuote} data-widget-control />
      <div className="home-motto-content">
        <span className="home-motto-label"><Sparkles size={14} aria-hidden="true" />Châm ngôn</span>
        <div className="home-motto-reading">
          <span className="home-motto-mark" aria-hidden="true">“</span>
          <blockquote id={`${id}-quote`} aria-live="polite" aria-atomic="true"><p>{highlightStart < 0 ? quote.text : <>{quote.text.slice(0, highlightStart)}<span className="home-motto-highlight">{quote.highlight}</span>{quote.text.slice(highlightStart + quote.highlight.length)}</>}</p><cite className="home-motto-source" id={`${id}-author`}>{quote.author}</cite></blockquote>
        </div>
      </div>
    </article>
  </div>;
}
