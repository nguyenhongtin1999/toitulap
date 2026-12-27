'use client';
// Thư viện · Trang đọc: bìa của cuốn vừa mở phóng to thành đầu trang, rồi từng mục là một trang giấy. Kiểu dáng ở app/library-reader.css.
import { useRef, type CSSProperties, type Ref } from 'react';
import { ArrowRight, ArrowUpRight, Bookmark, BookmarkCheck, BookOpen, Check, ChevronDown, ChevronRight, CircleCheck } from 'lucide-react';
import { LIBRARY_REVIEWED } from '../content/library-articles';
import type { ArticleState } from '../lib/life-spaces';
import { SEASON_TIME, fitSize, tie, type Book } from '../lib/library-books';
import { articlePoints } from '../lib/library';
import { guideScrollMargin } from '../lib/incident-guide-presentation';
import { articleShare } from '../lib/explore-share';
import { ShareButton } from './explore-share';
import { BookCover, stillMotion } from './library-stand';

export function LibraryReader({ book, next, state, notice, rootRef, titleRef, onKeep, onRead, onNext, onTool }: {
  book: Book; next: Book | null; state?: ArticleState; notice: string; rootRef: Ref<HTMLElement>; titleRef: Ref<HTMLHeadingElement>;
  onKeep: () => void; onRead: () => void; onNext: (id: string) => void; onTool: (app: string) => void;
}) {
  const { article } = book, points = articlePoints(article), pages = useRef<(HTMLElement | null)[]>([]), kept = !!state?.saved, done = !!state?.readOn;
  // Mục lục nhảy tới đúng trang, chừa chỗ cho thanh đầu trang đang che phía trên, rồi đưa tiêu điểm tới tên mục cho người dùng bàn phím.
  const jump = (index: number) => {
    const page = pages.current[index];
    if (!page) return;
    page.style.scrollMarginTop = guideScrollMargin(page, 0) + 'px';
    page.scrollIntoView({ block: 'start', behavior: stillMotion() ? 'auto' : 'smooth' });
    page.querySelector('h3')?.focus({ preventScroll: true });
  };
  return <article ref={rootRef} className={`lb lb-reading lb-${book.tone}`} aria-label={article.title}>
    <header className={`lr-cover lb-look-${book.look}`}>
      <i className="lb-ground" aria-hidden="true" />
      <p>{article.topic}</p>
      <h2 ref={titleRef} tabIndex={-1} style={{ '--fit': fitSize(book.head, [[12, 50], [20, 42], [30, 35], [46, 29], [99, 25]]) + 'px' } as CSSProperties}>{tie(book.head)}</h2>
      <img src={book.art} alt="" width={200} height={200} decoding="async" />
    </header>
    <div className="lr-page is-first">
      <button type="button" className="lr-ribbon" aria-pressed={kept} aria-label={kept ? 'Bỏ lưu bài này' : 'Lưu đọc sau'} title={kept ? 'Đã lưu' : 'Lưu đọc sau'} onClick={onKeep}>{kept ? <BookmarkCheck size={18} aria-hidden="true" /> : <Bookmark size={18} aria-hidden="true" />}</button>
      {book.sub && <p className="lr-sub">{tie(book.sub)}</p>}
      <p className="lr-time">{article.minutes} phút đọc{article.season && `, hợp ${SEASON_TIME[article.season]}`}{done && ', đã đọc'}</p>
      {notice && <p className="lr-notice" role="status">{notice}</p>}
      <p className="lr-lead">{article.lead}</p>
      {points.length > 0 && <nav className="lr-toc" aria-labelledby="lr-toc-title"><h3 id="lr-toc-title">Mục lục</h3><ol>{points.map((point, i) => <li key={point}><button type="button" onClick={() => jump(i)}><span>{point}</span><i aria-hidden="true" /><b><span className="lb-said">trang </span>{i + 1}</b></button></li>)}</ol></nav>}
    </div>
    {article.sections.map((part, i) => <section key={part.heading} ref={el => { pages.current[i] = el; }} className="lr-page" aria-labelledby={`lr-page-${i}`}><h3 id={`lr-page-${i}`} tabIndex={-1}>{tie(part.heading)}</h3>{part.paragraphs.map((p, j) => <p key={j}>{p}</p>)}<span className="lr-number" aria-hidden="true">{i + 1}</span></section>)}
    <div className="lr-page is-last">
      <aside aria-labelledby="lr-example-title"><span className="lr-tag">Ví dụ</span><h3 id="lr-example-title">{tie(article.example.title)}</h3><p>{article.example.text}</p></aside>
      <aside className="lr-act" aria-labelledby="lr-act-title">
        <h3 id="lr-act-title">Thử ngay hôm nay</h3>
        <ul>{article.tryToday.map(t => <li key={t}><CircleCheck size={20} aria-hidden="true" /><span>{t}</span></li>)}</ul>
        {article.target && <button type="button" className="lr-tool" onClick={() => onTool(article.target!.app)}>{article.target.label}<ArrowRight size={18} aria-hidden="true" /></button>}
      </aside>
      {article.refs.length > 0 && <details className="lr-refs">
        <summary>Nguồn tham khảo<small>{article.refs.length} nguồn, rà lại {LIBRARY_REVIEWED.slice(5, 7)}/{LIBRARY_REVIEWED.slice(0, 4)}</small><ChevronDown size={18} aria-hidden="true" /></summary>
        <ul>{article.refs.map(r => <li key={r.url}><a href={r.url} target="_blank" rel="noopener noreferrer"><span>{r.title}</span><ArrowUpRight size={16} aria-hidden="true" /></a></li>)}</ul>
        <p>Thông tin mang tính tham khảo chung. Quy định, giá cả có thể thay đổi; khi cần quyết định lớn về sức khoẻ, pháp lý hay tiền bạc, hãy hỏi thêm người có chuyên môn.</p>
      </details>}
    </div>
    <footer className="lr-end">
      <div><button type="button" className="lr-done" aria-pressed={done} onClick={onRead}>{done ? <Check size={22} strokeWidth={3} aria-hidden="true" /> : <BookOpen size={22} aria-hidden="true" />}{done ? 'Đã đọc xong' : 'Đánh dấu đã đọc'}</button><ShareButton className="lr-share" size={20} spec={() => articleShare(article)} /></div>
      {next && <button type="button" className="lr-next" onClick={() => onNext(next.id)} aria-label={`Đọc bài tiếp theo: ${next.article.title}`}><span className="lr-next-cover"><BookCover book={next} small /></span><span className="lr-next-text"><small>{next.topic === book.topic ? 'Đọc tiếp cùng ngăn' : `Đọc tiếp ở ngăn ${next.topic}`}</small><strong>{tie(next.head)}</strong></span><ChevronRight size={22} aria-hidden="true" /></button>}
    </footer>
  </article>;
}
