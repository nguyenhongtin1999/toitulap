'use client';
// Thư viện · Bìa sách và quầy trưng bìa: bìa quay ra ngoài như ở hiệu sách, vuốt để xoay từng cuốn. Dữ liệu ở lib/library-books.ts, kiểu dáng ở app/library-books.css.
// Mỗi cuốn trên quầy là ba tấm rời (gáy, xấp giấy, bìa), mỗi tấm tự mang phép chiếu của mình; không lồng khối 3D để Safari cũng vẽ đúng.
import { Fragment, useCallback, useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type KeyboardEvent } from 'react';
import { Check } from 'lucide-react';
import type { Book } from '../lib/library-books';

export type BookMark = { read: boolean; saved: boolean };
export function BookCover({ book, mark, small = false, eager = false }: { book: Book; mark?: BookMark; small?: boolean; eager?: boolean }) {
  return <span className={`lb-cover lb-${book.tone} lb-look-${book.look}`} data-size={small ? 'small' : undefined} aria-hidden="true">
    <i className="lb-ground" />
    <b style={{ fontSize: book.type + 'cqw' }}>{book.cover.map((line, i) => <Fragment key={line}>{i > 0 && <br />}{line}</Fragment>)}</b>
    <img src={book.art} alt="" width={200} height={200} loading={eager ? 'eager' : 'lazy'} decoding="async" draggable={false} />
    <small>{book.minutes} phút</small>
    {mark?.read ? <i className="lb-done"><Check size={15} strokeWidth={3.4} /></i> : mark?.saved ? <i className="lb-kept" /> : null}
  </span>;
}

export const stillMotion = () => document.documentElement.dataset.reduceMotion === 'true' || window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Quầy xoay. `wide` là bề ngang một cuốn; `start` là cuốn đứng giữa lúc mở; `onTurn` báo cuốn vừa vào giữa. Chạm cuốn giữa thì đọc, chạm cuốn bên thì xoay tới. */
export function BookStand({ books, start, wide, label, mark, onTurn, onRead }: { books: readonly Book[]; start: number; wide: number; label: string; mark: (id: string) => BookMark; onTurn: (index: number) => void; onRead: (id: string) => void }) {
  const last = books.length - 1, [at, setAt] = useState(() => Math.max(0, Math.min(last, start)));
  const box = useRef<HTMLDivElement>(null), stage = useRef<HTMLDivElement>(null), frame = useRef(0), middle = useRef(at), told = useRef(onTurn);
  const step = Math.round(wide * .585), tall = Math.round(wide * 1.4), thick = Math.round(wide * .17);
  useLayoutEffect(() => { told.current = onTurn; });
  const place = useCallback(() => {
    const scroll = box.current, faces = stage.current?.children;
    if (!scroll || !faces) return;
    const turn = scroll.scrollLeft / step, half = scroll.clientWidth, near = Math.min(wide * .843, half * .375), far = Math.min(wide * .36, half * .16);
    for (let i = 0; i <= last; i++) {
      const [back, pages, front] = [faces[i * 3], faces[i * 3 + 1], faces[i * 3 + 2]] as HTMLElement[], gap = i - turn, side = Math.max(-1, Math.min(1, gap)), away = Math.abs(gap);
      if (!front) return;
      if (away > 4.2) { back.style.visibility = pages.style.visibility = front.style.visibility = 'hidden'; continue; }
      const angle = -side * 58 + (away < .5 ? 16 * (1 - away * 2) : 0), x = side * near + (gap - side) * far, z = -Math.min(1, away) * 120 - Math.max(0, away - 1) * 34;
      const spot = `perspective(900px) translate3d(${x.toFixed(1)}px,0,${z.toFixed(1)}px) rotateY(${angle.toFixed(1)}deg)`, seen = angle - Math.atan2(x, 1020) * 57.3, layer = 50 - Math.round(away * 10);
      front.style.visibility = ''; back.style.visibility = seen > 1 ? '' : 'hidden'; pages.style.visibility = seen < -1 ? '' : 'hidden';
      front.style.transform = `${spot} translateZ(${thick / 2}px)`; back.style.transform = `${spot} rotateY(-90deg) translateZ(${wide / 2}px)`; pages.style.transform = `${spot} rotateY(90deg) translateZ(${wide / 2 - 5}px)`;
      front.style.zIndex = String(layer); back.style.zIndex = pages.style.zIndex = String(layer - 1);
    }
    const now = Math.max(0, Math.min(last, Math.round(turn)));
    if (now !== middle.current) { middle.current = now; setAt(now); told.current(now); }
  }, [last, step, thick, wide]);
  useLayoutEffect(() => { const scroll = box.current; if (!scroll) return; scroll.scrollLeft = middle.current * step; place(); }, [place, step]);
  useEffect(() => { const scroll = box.current; if (!scroll) return; const watch = new ResizeObserver(() => place()); watch.observe(scroll); return () => { watch.disconnect(); cancelAnimationFrame(frame.current); }; }, [place]);
  const turnTo = (index: number) => box.current?.scrollTo({ left: Math.max(0, Math.min(last, index)) * step, behavior: stillMotion() ? 'auto' : 'smooth' });
  const tap = (index: number) => { if (index === middle.current) onRead(books[index].id); else turnTo(index); };
  const keys = (event: KeyboardEvent) => {
    const move = event.key === 'ArrowRight' ? 1 : event.key === 'ArrowLeft' ? -1 : 0, next = middle.current + move;
    if (!move || next < 0 || next > last) return;
    event.preventDefault(); turnTo(next); (stage.current?.children[next * 3 + 2] as HTMLElement | undefined)?.focus({ preventScroll: true });
  };
  return <div className="lb-stand" role="group" aria-label={label} style={{ '--w': `${wide}px`, '--h': `${tall}px`, '--t': `${thick}px` } as CSSProperties} onKeyDown={keys}>
    <div className="lb-turn" ref={box} tabIndex={-1} onScroll={() => { cancelAnimationFrame(frame.current); frame.current = requestAnimationFrame(place); }}>
      <div className="lb-track" style={{ width: `calc(100% + ${last * step}px)` }}>
        {books.map((book, i) => <i key={book.id} className="lb-stop" style={{ left: i * step }} />)}
        <div className="lb-stage" ref={stage}>
          {books.map((book, i) => <Fragment key={book.id}>
            <span className={`lb-side lb-back lb-${book.tone} lb-look-${book.look}`} aria-hidden="true" onClick={() => tap(i)}><em>{book.short}</em></span>
            <span className="lb-side lb-pages" aria-hidden="true" onClick={() => tap(i)} />
            <button type="button" className="lb-side lb-front" aria-current={i === at || undefined} aria-label={i === at ? `Đọc bài: ${book.article.title}` : `Xoay tới: ${book.short}`} onClick={() => tap(i)}><BookCover book={book} mark={mark(book.id)} eager={Math.abs(i - at) < 3} /></button>
          </Fragment>)}
        </div>
      </div>
    </div>
  </div>;
}
