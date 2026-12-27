'use client';
// Thư viện tự lập là một kệ sách. Trên cùng là quầy “Nên đọc lúc này” trưng bìa lớn, vuốt để xoay; bên dưới mỗi chủ đề một ngăn, sách quay gáy ra ngoài:
// chạm gáy để rút cuốn đó, bấm “Xem bìa” thì cả ngăn quay bìa ra. Tìm và lọc bày bìa nhỏ. Bìa và quầy ở components/library-stand.tsx, trang đọc ở components/library-reader.tsx.
import { useEffect, useMemo, useRef, useState, type CSSProperties, type RefObject } from 'react';
import { Bookmark, BookmarkCheck, BookOpen, CalendarDays, Check, GalleryHorizontal, Search, X } from 'lucide-react';
import { useLifeSpace } from './use-life-space';
import { dayKey } from '../lib/habits';
import { LIBRARY_TOPICS, libraryArticle, type LibraryTopic } from '../content/library-articles';
import { aliasRecordDeletes, articleStates, filterLibrary, libraryProgress, nextArticle, toggleRead, toggleSaved } from '../lib/library';
import { findLibrary } from '../lib/explore-search';
import { SHELF, allBooks, bookArt, fitSize, shelfPicks, tie, timelyBooks, topicBooks, type Book } from '../lib/library-books';
import { BookCover, BookStand, stillMotion, type BookMark } from './library-stand';
import { LibraryReader } from './library-reader';

type Act = { mark: (id: string) => BookMark; onRead: (id: string) => void; onKeep: (id: string) => void };
function Do({ book, mark, onRead, onKeep }: Act & { book: Book }) {
  const { saved } = mark(book.id);
  return <div className="lb-do">
    <button type="button" className="lb-read" onClick={() => onRead(book.id)} aria-label={`Đọc bài: ${book.article.title}, ${book.minutes} phút`}>Đọc<small>{book.minutes} phút</small></button>
    <button type="button" className="lb-keep" aria-pressed={saved} aria-label={(saved ? 'Bỏ lưu ' : 'Lưu đọc sau ') + book.head} onClick={() => onKeep(book.id)}>{saved ? <BookmarkCheck size={20} aria-hidden="true" /> : <Bookmark size={20} aria-hidden="true" />}</button>
  </div>;
}
/** Dưới mặt kệ của quầy: mỗi cuốn một chấm, chấm kéo dài là cuốn đang đứng giữa. */
const Place = ({ at, of }: { at: number; of: number }) => <div className="lb-place"><span className="lb-said">Cuốn {at + 1} trên {of}</span>{Array.from({ length: of }, (_, i) => <i key={i} data-on={i === at || undefined} aria-hidden="true" />)}</div>;
const firstLine = (book: Book) => tie(book.sub || book.article.lead.split('. ')[0] + '.');

/** Một ngăn. `pulled`: cuốn đang rút; `faced`: cả ngăn đang quay bìa ra, `at` là cuốn đứng giữa; `rowsRef`: mỗi hàng gáy đang cuộn tới đâu, để đọc xong quay về còn nguyên chỗ. */
function Shelf({ topic, faced, pulled, at, rowsRef, onFace, onPull, onTurn, ...act }: Act & { topic: LibraryTopic; faced: boolean; pulled: string | null; at: number; rowsRef: RefObject<Partial<Record<LibraryTopic, number>>>; onFace: () => void; onPull: (id: string) => void; onTurn: (index: number) => void }) {
  const books = topicBooks(topic), { tone, end } = SHELF[topic], id = `lb-${tone}`, read = books.filter(b => act.mark(b.id).read).length;
  const row = useRef<HTMLDivElement>(null), card = useRef<HTMLDivElement>(null), shown = faced ? books[at] : books.find(b => b.id === pulled);
  useEffect(() => { if (row.current) row.current.scrollLeft = rowsRef.current[topic] ?? 0; }, [faced, rowsRef, topic]);
  // Rút một cuốn: cuốn đó vào giữa hàng, và phần giới thiệu bên dưới luôn nằm trọn trong màn hình.
  const pull = (book: Book, spine: HTMLElement) => {
    onPull(book.id);
    if (pulled === book.id) return;
    const line = row.current, behavior = stillMotion() ? 'auto' : 'smooth';
    line?.scrollTo({ left: spine.offsetLeft - line.clientWidth / 2 + spine.offsetWidth / 2, behavior });
    requestAnimationFrame(() => card.current?.scrollIntoView({ block: 'nearest', behavior }));
  };
  return <section className={`lb-shelf lb-${tone}`} aria-labelledby={id}>
    <header><div><h3 id={id}>{topic}</h3><small aria-label={`${books.length} cuốn, đã đọc ${read}`}>{read ? `${read} trên ${books.length}` : `${books.length} cuốn`}</small></div><button type="button" className="lb-face" aria-pressed={faced} aria-label={`Xem bìa ngăn ${topic}`} onClick={onFace}><GalleryHorizontal size={17} strokeWidth={2.2} aria-hidden="true" />Xem bìa</button></header>
    <div className="lb-case">
      {faced ? <div><BookStand books={books} start={at} wide={146} label={`Ngăn ${topic}, ${books.length} cuốn`} mark={act.mark} onTurn={onTurn} onRead={act.onRead} /></div>
        : <div className="lb-row" ref={row} onScroll={event => { rowsRef.current[topic] = event.currentTarget.scrollLeft; }}>
          {books.map(b => { const { read: done, saved } = act.mark(b.id); return <button key={b.id} type="button" className={`lb-spine lb-look-${b.look} lb-band-${b.band}`} style={{ width: b.width, height: b.height }} aria-expanded={pulled === b.id} aria-label={b.article.title + (done ? ', đã đọc' : saved ? ', đã lưu' : '')} onClick={event => pull(b, event.currentTarget)}>
            <span>{b.lines[0]}{b.lines[1] && <><br />{b.lines[1]}</>}</span>{done && <i className="lb-done" aria-hidden="true"><Check size={12} strokeWidth={3.6} /></i>}{saved && <i className="lb-kept" aria-hidden="true" />}
          </button>; })}
          <img className="lb-end" src={bookArt(end)} alt="" width={200} height={200} loading="lazy" decoding="async" draggable={false} />
        </div>}
      <i className="lb-board" aria-hidden="true" />
    </div>
    {faced && <Place at={at} of={books.length} />}
    {shown && <div className="lb-card" key={faced ? 'faced' : shown.id} ref={card} aria-live="polite">
      {!faced && <button type="button" className="lb-card-cover" tabIndex={-1} aria-hidden="true" onClick={() => act.onRead(shown.id)}><BookCover book={shown} mark={act.mark(shown.id)} small eager /></button>}
      <div><h4>{tie(shown.head)}</h4><p>{firstLine(shown)}</p><Do {...act} book={shown} /></div>
    </div>}
  </section>;
}

export function LibraryShelf({ onOpen, focusId = null, onBackChange, onReading }: { onOpen: (app: string) => void; focusId?: string | null; onBackChange?: (back: (() => void) | null) => void; /** Mã bài đang đọc; null khi đang ở danh sách. */ onReading?: (id: string | null) => void }) {
  const learning = useLifeSpace('learning');
  const today = dayKey(new Date());
  const states = useMemo(() => articleStates(learning.items), [learning.items]);
  const [openId, setOpenId] = useState<string | null>(focusId);
  const [seasonOnly, setSeasonOnly] = useState(false), [savedOnly, setSavedOnly] = useState(false), [unreadOnly, setUnreadOnly] = useState(false);
  const [query, setQuery] = useState('');
  const [notice, setNotice] = useState(''), [failed, setFailed] = useState(false);
  // Quầy giữ nguyên năm cuốn từ lúc mở trang, để đánh dấu xong một bài thì các cuốn khác không nhảy chỗ. Cuốn hợp nhất đứng thứ hai, có bìa hai bên.
  const picks = useMemo(() => { const list = shelfPicks(states, today); return list.length > 1 ? [list[1], list[0], ...list.slice(2)] : list; }, [learning.ready, today]);
  const timely = useMemo(() => new Set(timelyBooks(today).map(p => p.book.id)), [today]);
  const [front, setFront] = useState(1), pick = picks[Math.min(front, picks.length - 1)];
  const [pulled, setPulled] = useState<Partial<Record<LibraryTopic, string>>>({}), [faced, setFaced] = useState<Partial<Record<LibraryTopic, number>>>({}), rowsRef = useRef<Partial<Record<LibraryTopic, number>>>({});
  // Gõ chữ thì xếp theo độ khớp như ô tìm chung của Khám phá; chỉ lọc thì giữ thứ tự trên kệ.
  const found = useMemo(() => query.trim() ? new Map(findLibrary(query).map((id, at) => [id, at])) : null, [query]);
  const shown = useMemo(() => {
    const kept = filterLibrary(states, { topic: null, season: null, saved: savedOnly, unread: unreadOnly, query: '' }).filter(a => (!seasonOnly || timely.has(a.id)) && (!found || found.has(a.id)));
    return found ? kept.sort((a, b) => found.get(a.id)! - found.get(b.id)!) : kept;
  }, [states, seasonOnly, timely, savedOnly, unreadOnly, found]);
  const progress = useMemo(() => libraryProgress(states), [states]);
  const open = openId ? libraryArticle(openId) : null;
  // A change to an article also removes any record still kept under an id merged into it (see LIBRARY_ALIASES).
  const run = (id: string, change: Parameters<typeof learning.apply>[0][number], done: string) => { const r = learning.apply([change, ...aliasRecordDeletes(learning.items, id)]); setFailed(!r.ok); setNotice(r.ok ? done : r.reason); };
  const mark = (id: string): BookMark => { const st = states.get(id); return { read: !!st?.readOn, saved: !!st?.saved }; };
  const keep = (id: string) => run(id, toggleSaved(states, id), mark(id).saved ? 'Đã bỏ lưu.' : 'Đã lưu để đọc sau.');
  const filtered = seasonOnly || savedOnly || unreadOnly || !!query.trim();
  const alone = query.trim() || [seasonOnly, savedOnly, unreadOnly].filter(Boolean).length > 1 ? 'mixed' : seasonOnly ? 'season' : savedOnly ? 'saved' : 'unread';
  const heading = shown.length ? { mixed: `Tìm thấy ${shown.length} cuốn`, season: `${shown.length} cuốn hợp mùa này`, saved: `${shown.length} cuốn đã lưu`, unread: `${shown.length} cuốn chưa đọc` }[alone] : { mixed: 'Chưa có cuốn nào khớp', season: 'Chưa có cuốn nào', saved: 'Bạn chưa lưu cuốn nào', unread: 'Bạn đã đọc hết cả kệ' }[alone];
  const hint = { mixed: 'Thử từ khác, hoặc bỏ bớt lọc nhé.', season: 'Mùa này chưa có cuốn riêng.', saved: 'Bấm dấu trang ở cuốn bạn muốn đọc sau, cuốn đó sẽ nằm ở đây.', unread: 'Kệ còn nguyên ở trang chính, đọc lại lúc nào cũng được.' }[alone];
  const clear = () => { setQuery(''); setSeasonOnly(false); setSavedOnly(false); setUnreadOnly(false); };
  // “Xem bìa” mở ở cuốn đang rút, không thì cuốn chưa đọc đầu tiên.
  const face = (topic: LibraryTopic) => setFaced(old => {
    if (old[topic] !== undefined) return { ...old, [topic]: undefined };
    const books = topicBooks(topic), out = books.findIndex(b => b.id === pulled[topic]), fresh = books.findIndex(b => !mark(b.id).read);
    return { ...old, [topic]: out >= 0 ? out : Math.max(1, fresh) };
  });

  // Opening an article starts at its top; going back returns to the spot in the list. The top bar's back button closes the article.
  const rootRef = useRef<HTMLElement>(null), titleRef = useRef<HTMLHeadingElement>(null), searchBox = useRef<HTMLInputElement>(null), listScroll = useRef(0), restoreList = useRef(false);
  const scroller = () => rootRef.current?.closest<HTMLElement>('.mini-app-scroll') ?? null;
  const openArticle = (id: string) => { if (!openId) listScroll.current = scroller()?.scrollTop ?? 0; setOpenId(id); setNotice(''); setFailed(false); };
  const closeArticle = () => { restoreList.current = true; setOpenId(null); setNotice(''); setFailed(false); };
  const closeRef = useRef(closeArticle);
  useEffect(() => { closeRef.current = closeArticle; });
  useEffect(() => {
    const box = scroller();
    if (openId) { if (box) box.scrollTop = 0; titleRef.current?.focus({ preventScroll: true }); }
    else if (restoreList.current) { restoreList.current = false; if (box) box.scrollTop = listScroll.current; }
  }, [openId]);
  useEffect(() => { onBackChange?.(openId ? () => closeRef.current() : null); return () => onBackChange?.(null); }, [!!openId, onBackChange]);
  useEffect(() => { onReading?.(openId); }, [openId, onReading]);

  const books = allBooks();
  if (open) {
    const next = nextArticle(states, open);
    return <LibraryReader book={books.get(open.id)!} next={next && books.get(next.id) || null} state={states.get(open.id)} notice={notice} rootRef={rootRef} titleRef={titleRef} onKeep={() => keep(open.id)} onRead={() => run(open.id, toggleRead(states, open.id, today), mark(open.id).read ? 'Đã bỏ đánh dấu đã đọc.' : 'Đã đánh dấu đã đọc.')} onNext={openArticle} onTool={onOpen} />;
  }

  const act: Act = { mark, onRead: openArticle, onKeep: keep };
  return <section ref={rootRef} className="lb" aria-label="Thư viện tự lập">
    <header className="lb-top"><h2>Thư viện tự lập</h2><p><b>{progress.read}</b> trên {progress.total} cuốn đã đọc</p></header>
    <label className="lb-search"><Search size={21} strokeWidth={2.2} aria-hidden="true" /><input ref={searchBox} type="search" value={query} aria-label="Tìm trong Thư viện" placeholder={`Tìm trong ${progress.total} cuốn`} autoComplete="off" enterKeyHint="search" onChange={event => setQuery(event.target.value)} onKeyDown={event => { if (event.key === 'Enter') event.currentTarget.blur(); }} />{query && <button type="button" className="lb-clear" aria-label="Xoá chữ đang tìm" onClick={() => { setQuery(''); searchBox.current?.focus(); }}><X size={18} strokeWidth={2.4} aria-hidden="true" /></button>}</label>
    <div className="lb-filters" role="group" aria-label="Lọc sách">
      <button type="button" aria-pressed={seasonOnly} onClick={() => setSeasonOnly(!seasonOnly)}><CalendarDays size={16} strokeWidth={2.3} aria-hidden="true" />Mùa này</button>
      <button type="button" aria-pressed={savedOnly} aria-label={progress.saved ? `Đã lưu ${progress.saved} cuốn` : undefined} onClick={() => setSavedOnly(!savedOnly)}><Bookmark size={16} strokeWidth={2.3} aria-hidden="true" />Đã lưu{!!progress.saved && <b>{progress.saved}</b>}</button>
      <button type="button" aria-pressed={unreadOnly} onClick={() => setUnreadOnly(!unreadOnly)}><BookOpen size={17} strokeWidth={2.2} aria-hidden="true" />Chưa đọc</button>
    </div>
    <p className={failed ? 'lb-fail' : 'lb-said'} role="status">{notice}</p>
    {filtered ? <section className="lb-found" aria-labelledby="lb-found-title">
      <div className="lb-line"><h3 id="lb-found-title" aria-live="polite">{heading}</h3></div>
      {shown.length ? <ul className="lb-grid">{shown.map(a => { const b = books.get(a.id)!, { read, saved } = mark(a.id); return <li key={a.id}><button type="button" onClick={() => openArticle(a.id)} aria-label={`Đọc bài: ${a.title}, ${a.minutes} phút${read ? ', đã đọc' : saved ? ', đã lưu' : ''}`}><BookCover book={b} mark={{ read, saved }} small /></button></li>; })}</ul>
        : <div className="lb-none"><p>{hint}</p><button type="button" onClick={clear}>Xem cả kệ</button></div>}
    </section> : <>
      {pick && <section className={`lb-now lb-${pick.book.tone}`} aria-labelledby="lb-now-title">
        <div className="lb-line"><h3 id="lb-now-title">Nên đọc lúc này</h3><small>{pick.why}</small></div>
        <BookStand key={picks.map(p => p.book.id).join()} books={picks.map(p => p.book)} start={front} wide={178} label={`Nên đọc lúc này, ${picks.length} cuốn`} mark={mark} onTurn={setFront} onRead={openArticle} />
        <i className="lb-board" aria-hidden="true" />
        <Place at={picks.indexOf(pick)} of={picks.length} />
        <div className="lb-about" aria-live="polite"><div><h4 style={{ '--fit': fitSize(pick.book.head, [[24, 24], [38, 21], [99, 18.5]]) + 'px' } as CSSProperties}>{tie(pick.book.head)}</h4><p>{firstLine(pick.book)}</p></div><Do {...act} book={pick.book} /></div>
      </section>}
      {LIBRARY_TOPICS.map(topic => <Shelf key={topic} {...act} topic={topic} faced={faced[topic] !== undefined} at={faced[topic] ?? 0} pulled={pulled[topic] ?? null} rowsRef={rowsRef} onFace={() => face(topic)} onPull={id => setPulled(old => ({ ...old, [topic]: old[topic] === id ? undefined : id }))} onTurn={index => setFaced(old => ({ ...old, [topic]: index }))} />)}
    </>}
    <p className="lb-note">Bài đọc mang tính tham khảo chung. Con số pháp lý, giá cả đã rà lại cho năm 2027; khi cần quyết định lớn, hãy hỏi thêm người có chuyên môn.</p>
  </section>;
}
