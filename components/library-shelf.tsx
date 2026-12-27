'use client';
import { useEffect, useMemo, useRef, useState, type ReactNode, type Ref } from 'react';
import { ArrowRight, ArrowUpRight, Bookmark, BookmarkCheck, Check, ChevronDown, ChevronRight, CircleCheck, Clock, Leaf, Lightbulb, List, Search } from 'lucide-react';
import { useLifeSpace } from './use-life-space';
import { dayKey } from '../lib/habits';
import { LIBRARY, LIBRARY_REVIEWED, LIBRARY_TOPICS, SEASON_INFO, libraryArticle, type LibraryArticle, type LibraryTopic } from '../content/library-articles';
import { aliasRecordDeletes, articlePoints, articleStates, currentSeason, filterLibrary, libraryProgress, nextArticle, seasonPicks, toggleRead, toggleSaved } from '../lib/library';
import { guideScrollMargin } from '../lib/incident-guide-presentation';
import { ShareButton } from './explore-share';
import { articleShare } from '../lib/explore-share';

function ArticleRow({ a, read, saved, onOpen }: { a: LibraryArticle; read: boolean; saved: boolean; onOpen: (id: string) => void }) {
  return <li><button type="button" className="lib-row" data-read={read || undefined} onClick={() => onOpen(a.id)} aria-label={`Đọc bài: ${a.title}`}>
    <span className="lib-meta"><span className="lib-topic">{a.topic}</span>{a.season && <span className="lib-season">{SEASON_INFO[a.season].label}</span>}<small>{a.minutes} phút đọc</small>{saved && <BookmarkCheck size={14} aria-label="Đã lưu" />}{read && <span className="lib-read"><Check size={12} aria-hidden="true" />Đã đọc</span>}</span>
    <strong>{a.title}</strong>
    <span className="lib-excerpt">{a.lead}</span>
  </button></li>;
}

const WALLET: Record<LibraryTopic, { tone: string; art: string }> = {
  'Tài chính': { tone: 'money', art: '/library-art/tai-chinh.webp' },
  'Sức khoẻ': { tone: 'health', art: '/library-art/suc-khoe.webp' },
  'Nhà cửa': { tone: 'home', art: '/library-art/nha-cua.webp' },
  'Nấu ăn': { tone: 'cook', art: '/library-art/nau-an.webp' },
  'Năng suất': { tone: 'focus', art: '/library-art/nang-suat.webp' },
  'Kỹ năng sống': { tone: 'skills', art: '/library-art/ky-nang.webp' },
};

/** One topic card in the wallet. Behind cards show a strip; the front card opens its articles. */
function WalletCard({ topic, read, total, front, children, onPick, cardRef }: { topic: LibraryTopic; read: number; total: number; front: boolean; children?: ReactNode; onPick: () => void; cardRef?: Ref<HTMLElement> }) {
  const head = <><span className="lw-name"><strong>{topic}</strong><small>{total} bài, đã đọc {read}</small></span><img src={WALLET[topic].art} alt="" width={front ? 64 : 44} height={front ? 64 : 44} loading="lazy" /></>;
  return front
    ? <section ref={cardRef} tabIndex={-1} className={`lw-card is-front lw-${WALLET[topic].tone}`} aria-label={`Chủ đề ${topic}`}><div className="lw-head">{head}</div>{children}</section>
    : <button type="button" className={`lw-card lw-${WALLET[topic].tone}`} onClick={onPick} aria-label={`Mở thẻ ${topic}, ${total} bài, đã đọc ${read}`}><span className="lw-head">{head}</span></button>;
}

export function LibraryShelf({ onOpen, focusId = null, onBackChange, onReading }: { onOpen: (app: string) => void; focusId?: string | null; onBackChange?: (back: (() => void) | null) => void; /** Mã bài đang đọc; null khi đang ở danh sách. */ onReading?: (id: string | null) => void }) {
  const learning = useLifeSpace('learning');
  const today = dayKey(new Date());
  const states = useMemo(() => articleStates(learning.items), [learning.items]);
  const [openId, setOpenId] = useState<string | null>(focusId);
  const [topic, setTopic] = useState<LibraryTopic | null>(null);
  const [seasonOnly, setSeasonOnly] = useState(false), [savedOnly, setSavedOnly] = useState(false), [unreadOnly, setUnreadOnly] = useState(false);
  const [query, setQuery] = useState('');
  const [notice, setNotice] = useState('');
  const season = currentSeason(today);
  const shown = useMemo(() => filterLibrary(states, { topic: null, season: seasonOnly ? season : null, saved: savedOnly, unread: unreadOnly, query }), [states, seasonOnly, season, savedOnly, unreadOnly, query]);
  const progress = useMemo(() => libraryProgress(states), [states]);
  const picks = useMemo(() => seasonPicks(states, today).slice(0, 3), [states, today]);
  const open = openId ? libraryArticle(openId) : null;
  // A change to an article also removes any record still kept under an id merged into it (see LIBRARY_ALIASES).
  const run = (id: string, change: Parameters<typeof learning.apply>[0][number], done: string) => { const r = learning.apply([change, ...aliasRecordDeletes(learning.items, id)]); setNotice(r.ok ? done : r.reason); };
  const filtered = seasonOnly || savedOnly || unreadOnly || !!query.trim();
  const front: LibraryTopic = topic ?? LIBRARY_TOPICS[0];
  const [wholeTopic, setWholeTopic] = useState(false);
  const frontArticles = useMemo(() => LIBRARY.filter(a => a.topic === front), [front]);
  const frontRef = useRef<HTMLElement>(null), picked = useRef(false);
  const pick = (t: LibraryTopic) => { picked.current = true; setTopic(t); setWholeTopic(false); };
  // After a back card is tapped it becomes the open card at the foot of the stack: bring that card (not the old spot) into view, below the header.
  useEffect(() => {
    if (!picked.current) return;
    picked.current = false;
    const card = frontRef.current;
    if (!card) return;
    card.style.scrollMarginTop = guideScrollMargin(card, 0) + 'px';
    const still = document.documentElement.dataset.reduceMotion === 'true' || window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    card.scrollIntoView({ block: 'start', behavior: still ? 'auto' : 'smooth' });
    card.focus({ preventScroll: true });
  }, [topic]);

  // Opening an article starts at its top; going back returns to the spot in the list. The top bar's back button closes the article.
  const rootRef = useRef<HTMLElement>(null), titleRef = useRef<HTMLHeadingElement>(null), listScroll = useRef(0), restoreList = useRef(false);
  const scroller = () => rootRef.current?.closest<HTMLElement>('.mini-app-scroll') ?? null;
  const openArticle = (id: string) => { if (!openId) listScroll.current = scroller()?.scrollTop ?? 0; setOpenId(id); setNotice(''); };
  const closeArticle = () => { restoreList.current = true; setOpenId(null); setNotice(''); };
  const closeRef = useRef(closeArticle);
  closeRef.current = closeArticle;
  useEffect(() => {
    const box = scroller();
    if (openId) { if (box) box.scrollTop = 0; titleRef.current?.focus({ preventScroll: true }); }
    else if (restoreList.current) { restoreList.current = false; if (box) box.scrollTop = listScroll.current; }
  }, [openId]);
  useEffect(() => { onBackChange?.(openId ? () => closeRef.current() : null); return () => onBackChange?.(null); }, [!!openId, onBackChange]);
  useEffect(() => { onReading?.(openId); }, [openId, onReading]);

  if (open) {
    const st = states.get(open.id), next = nextArticle(states, open), points = articlePoints(open);
    return <article ref={rootRef} className={`lib-reader lr-mag lw-${WALLET[open.topic].tone}`} aria-labelledby="lib-reader-title">
      <div className="lr-eyebrow"><span className="lr-tile" aria-hidden="true"><img src={WALLET[open.topic].art} alt="" width={36} height={36} /></span><span><b>{open.topic}</b>{open.season && <small>Theo mùa: {SEASON_INFO[open.season].label}</small>}</span></div>
      <h2 id="lib-reader-title" ref={titleRef} tabIndex={-1}>{open.title}</h2>
      <div className="lr-meta">
        <span className="lr-time"><Clock size={15} aria-hidden="true" />Đọc khoảng {open.minutes} phút</span>
        <span className="lr-icons">
          <ShareButton className="lr-icon" size={17} spec={() => articleShare(open)} />
          <button type="button" className="lr-icon" aria-pressed={!!st?.saved} aria-label={st?.saved ? 'Bỏ lưu bài này' : 'Lưu đọc sau'} title={st?.saved ? 'Đã lưu' : 'Lưu đọc sau'} onClick={() => run(open.id, toggleSaved(states, open.id), st?.saved ? 'Đã bỏ lưu.' : 'Đã lưu để đọc sau.')}>{st?.saved ? <BookmarkCheck size={18} aria-hidden="true" /> : <Bookmark size={18} aria-hidden="true" />}</button>
          <button type="button" className="lr-icon" aria-pressed={!!st?.readOn} aria-label={st?.readOn ? 'Bỏ đánh dấu đã đọc' : 'Đánh dấu đã đọc'} title={st?.readOn ? 'Đã đọc' : 'Đánh dấu đã đọc'} onClick={() => run(open.id, toggleRead(states, open.id, today), st?.readOn ? 'Đã bỏ đánh dấu đã đọc.' : 'Đã đánh dấu đã đọc.')}><Check size={18} aria-hidden="true" /></button>
        </span>
      </div>
      {notice && <p className="lr-notice" role="status">{notice}</p>}
      <hr className="lr-rule" />
      {points.length > 0 && <section className="lr-toc" aria-labelledby="lr-toc-title"><h3 id="lr-toc-title"><List size={16} aria-hidden="true" />Trong bài này</h3><ul>{points.map(p => <li key={p}>{p}</li>)}</ul></section>}
      <div className="lr-body">
        <p className="lr-lead">{open.lead}</p>
        {open.sections.map((sec, i) => <section key={sec.heading} className="lr-sec" aria-labelledby={`lr-sec-${i}`}><h3 id={`lr-sec-${i}`}>{sec.heading}</h3>{sec.paragraphs.map((p, j) => <p key={j}>{p}</p>)}</section>)}
      </div>
      <aside className="lr-example" aria-labelledby="lr-example-title">
        <span className="lr-example-tag"><Lightbulb size={15} aria-hidden="true" />Ví dụ</span>
        <h3 id="lr-example-title">{open.example.title}</h3>
        <p>{open.example.text}</p>
      </aside>
      <aside className="lr-act" aria-labelledby="lr-act-title">
        <h3 id="lr-act-title">Thử ngay hôm nay</h3>
        <ul>{open.tryToday.map(t => <li key={t}><CircleCheck size={17} aria-hidden="true" /><span>{t}</span></li>)}</ul>
        {open.target && <button type="button" className="lr-link" onClick={() => onOpen(open.target!.app)}>{open.target.label}<ArrowRight size={16} aria-hidden="true" /></button>}
      </aside>
      {open.refs.length > 0 && <details className="lr-refs">
        <summary>Nguồn tham khảo<small>{open.refs.length} nguồn, rà soát {LIBRARY_REVIEWED.slice(5, 7)}/{LIBRARY_REVIEWED.slice(0, 4)}</small><ChevronDown size={16} aria-hidden="true" /></summary>
        <ul>{open.refs.map(r => <li key={r.url}><a href={r.url} target="_blank" rel="noopener noreferrer"><span>{r.title}</span><ArrowUpRight size={15} aria-hidden="true" /></a></li>)}</ul>
        <p>Thông tin mang tính tham khảo chung. Quy định, giá cả có thể thay đổi; khi cần quyết định lớn về sức khoẻ, pháp lý hay tiền bạc, hãy hỏi thêm người có chuyên môn.</p>
      </details>}
      {next && <section className="lr-more" aria-labelledby="lr-more-title"><h3 id="lr-more-title">Đọc tiếp</h3>
        <button type="button" className={`lr-next lw-${WALLET[next.topic].tone}`} onClick={() => openArticle(next.id)} aria-label={`Đọc bài tiếp theo: ${next.title}`}><span className="lr-tile" aria-hidden="true"><img src={WALLET[next.topic].art} alt="" width={40} height={40} loading="lazy" /></span><span className="lr-next-text"><small>{next.topic}, {next.minutes} phút đọc</small><strong>{next.title}</strong></span><ChevronRight size={20} aria-hidden="true" /></button>
      </section>}
    </article>;
  }

  return <section ref={rootRef} className="lib-shelf lw-shelf" aria-label="Thư viện tự lập">
    <header className="lib-head lw-top"><div><h3>Thư viện tự lập</h3><p>{LIBRARY.length} bài đọc thực tế về tiền bạc, sức khoẻ, nhà cửa, nấu ăn, năng suất và kỹ năng sống.</p></div>
      <div className="lib-progress" aria-label={`Đã đọc ${progress.read} trên ${progress.total} bài`}><strong>{progress.read}</strong><small>/{progress.total} đã đọc</small></div></header>
    <label className="life-search lib-search"><Search size={16} aria-hidden="true" /><input type="search" value={query} placeholder="Tìm bài: tiền điện, nợ, giấc ngủ…" onChange={e => setQuery(e.target.value)} /></label>
    <div className="lib-chips lw-filters" role="group" aria-label="Lọc bài viết">
      <button type="button" className="is-season" aria-pressed={seasonOnly} onClick={() => setSeasonOnly(!seasonOnly)}><Leaf size={13} aria-hidden="true" />Mùa này: {SEASON_INFO[season].label}</button>
      <button type="button" aria-pressed={savedOnly} onClick={() => setSavedOnly(!savedOnly)}><Bookmark size={13} aria-hidden="true" />Đã lưu{progress.saved ? `, ${progress.saved}` : ''}</button>
      <button type="button" aria-pressed={unreadOnly} onClick={() => setUnreadOnly(!unreadOnly)}>Chưa đọc</button>
    </div>
    {filtered ? <>
      <p className="life-caption">{shown.length ? `${shown.length} bài` : 'Không có bài nào khớp. Thử bỏ bớt bộ lọc.'}</p>
      <ul className="lib-list">{shown.map(a => <ArticleRow key={a.id} a={a} read={!!states.get(a.id)?.readOn} saved={!!states.get(a.id)?.saved} onOpen={openArticle} />)}</ul>
    </> : <>
      <div className="lw-stack">
        {LIBRARY_TOPICS.filter(t => t !== front).map(t => { const p = progress.topics.find(x => x.topic === t)!; return <WalletCard key={t} topic={t} read={p.read} total={p.total} front={false} onPick={() => pick(t)} />; })}
        {(() => { const p = progress.topics.find(x => x.topic === front)!; return <WalletCard topic={front} read={p.read} total={p.total} front cardRef={frontRef} onPick={() => undefined}>
          <ul className="lw-rows">{(wholeTopic ? frontArticles : frontArticles.slice(0, 4)).map(a => { const st = states.get(a.id); return <li key={a.id}><button type="button" onClick={() => openArticle(a.id)} aria-label={`Đọc bài: ${a.title}`}><span><small>{a.minutes} phút đọc{st?.readOn ? ', đã đọc' : ''}</small><strong>{a.title}</strong></span>{st?.readOn ? <Check size={18} aria-hidden="true" /> : <ChevronRight size={18} aria-hidden="true" />}</button></li>; })}</ul>
          {frontArticles.length > 4 && <button type="button" className="lw-more" aria-expanded={wholeTopic} onClick={() => setWholeTopic(!wholeTopic)}>{wholeTopic ? 'Thu gọn' : `Xem cả ${frontArticles.length} bài`}<ChevronDown size={16} aria-hidden="true" style={wholeTopic ? { transform: 'rotate(180deg)' } : undefined} /></button>}
        </WalletCard>; })()}
      </div>
      {picks.length > 0 && <section className="lw-now" aria-labelledby="lw-now-title"><h4 id="lw-now-title"><span className="lw-season-badge" aria-hidden="true"><Leaf size={15} /></span>Nên đọc lúc này</h4><p>{SEASON_INFO[season].label} ({SEASON_INFO[season].months}). {SEASON_INFO[season].hint}.</p>
        {picks.map(a => { const done = !!states.get(a.id)?.readOn; return <button type="button" key={a.id} className={`lw-pick lw-${WALLET[a.topic].tone}`} onClick={() => openArticle(a.id)} aria-label={`Đọc bài: ${a.title}${done ? ', đã đọc' : ''}`}>
          <img src={WALLET[a.topic].art} alt="" width={56} height={56} loading="lazy" />
          <span className="lw-pick-tag">{a.topic}</span>
          <strong>{a.title}</strong>
          <span className="lw-pick-foot"><span className="lw-pick-time"><Clock size={14} aria-hidden="true" />{a.minutes} phút đọc</span><span className="lw-pick-go" aria-hidden="true">{done ? <><Check size={16} />Đã đọc</> : <>Đọc bài<ArrowRight size={16} /></>}</span></span>
        </button>; })}
      </section>}
    </>}
    <p className="life-caption">Bài đọc mang tính tham khảo chung. Con số pháp lý, giá cả đã rà lại cho năm 2027; khi cần quyết định lớn, hãy hỏi thêm người có chuyên môn.</p>
  </section>;
}
