'use client';
import { useEffect, useMemo, useRef, useState, type ReactNode, type Ref } from 'react';
import { ArrowLeft, ArrowRight, Bookmark, BookmarkCheck, Check, ChevronDown, ChevronRight, Clock, Leaf, Search } from 'lucide-react';
import { useLifeSpace } from './use-life-space';
import { dayKey } from '../lib/habits';
import { LIBRARY, LIBRARY_TOPICS, SEASON_INFO, libraryArticle, type LibraryArticle, type LibraryTopic } from '../content/library-articles';
import { articleStates, currentSeason, filterLibrary, libraryProgress, nextArticle, seasonPicks, toggleRead, toggleSaved } from '../lib/library';
import { guideScrollMargin } from '../lib/incident-guide-presentation';

function ArticleRow({ a, read, saved, onOpen }: { a: LibraryArticle; read: boolean; saved: boolean; onOpen: (id: string) => void }) {
  return <li><button type="button" className="lib-row" data-read={read || undefined} onClick={() => onOpen(a.id)} aria-label={`Đọc bài: ${a.title}`}>
    <span className="lib-meta"><span className="lib-topic">{a.topic}</span>{a.season && <span className="lib-season">{SEASON_INFO[a.season].label}</span>}<small>{a.minutes} phút đọc</small>{saved && <BookmarkCheck size={14} aria-label="Đã lưu" />}{read && <span className="lib-read"><Check size={12} aria-hidden="true" />Đã đọc</span>}</span>
    <strong>{a.title}</strong>
    <span className="lib-excerpt">{a.body[0]}</span>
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

export function LibraryShelf({ onOpen, focusId = null }: { onOpen: (app: string) => void; focusId?: string | null }) {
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
  const run = (change: Parameters<typeof learning.apply>[0][number], done: string) => { const r = learning.apply([change]); setNotice(r.ok ? done : r.reason); };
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

  if (open) {
    const st = states.get(open.id), next = nextArticle(states, open);
    return <article className="lib-reader" aria-labelledby="lib-reader-title">
      <button type="button" className="life-text-button lib-back" onClick={() => { setOpenId(null); setNotice(''); }}><ArrowLeft size={16} aria-hidden="true" />Quay lại thư viện</button>
      <span className="lib-meta"><span className="lib-topic">{open.topic}</span>{open.season && <span className="lib-season">Theo mùa: {SEASON_INFO[open.season].label}</span>}<small>Đọc khoảng {open.minutes} phút</small></span>
      <h2 id="lib-reader-title">{open.title}</h2>
      {open.body.map((p, i) => <p key={i} className="lib-para">{p}</p>)}
      <div className="lib-act">
        <strong>Đọc xong rồi, biến nó thành hành động</strong>
        <p>Chọn một ý nhỏ nhất trong bài và làm ngay hôm nay, hoặc đặt thành thói quen, việc nhà hay thử thách để theo dõi đều đặn.</p>
        {open.target && <button type="button" className="life-primary" onClick={() => onOpen(open.target!.app)}>{open.target.label}<ChevronRight size={16} aria-hidden="true" /></button>}
      </div>
      <div className="life-actions lib-reader-actions">
        <button type="button" className="life-secondary" aria-pressed={!!st?.saved} onClick={() => run(toggleSaved(states, open.id), st?.saved ? 'Đã bỏ lưu.' : 'Đã lưu để đọc sau.')}>{st?.saved ? <BookmarkCheck size={16} aria-hidden="true" /> : <Bookmark size={16} aria-hidden="true" />}{st?.saved ? 'Đã lưu' : 'Lưu đọc sau'}</button>
        <button type="button" className="life-secondary" aria-pressed={!!st?.readOn} onClick={() => run(toggleRead(states, open.id, today), st?.readOn ? 'Đã bỏ đánh dấu đã đọc.' : 'Đã đánh dấu đã đọc.')}><Check size={16} aria-hidden="true" />{st?.readOn ? 'Đã đọc' : 'Đánh dấu đã đọc'}</button>
      </div>
      {notice && <p className="life-caption" role="status">{notice}</p>}
      {next && <button type="button" className="lib-next" onClick={() => { setOpenId(next.id); setNotice(''); }}><small>Bài tiếp theo · {next.topic}</small><strong>{next.title}</strong><ChevronRight size={16} aria-hidden="true" /></button>}
    </article>;
  }

  return <section className="lib-shelf lw-shelf" aria-label="Thư viện tự lập">
    <header className="lib-head lw-top"><div><h3>Thư viện tự lập</h3><p>{LIBRARY.length} bài đọc ngắn về tiền bạc, sức khoẻ, nhà cửa, nấu ăn, năng suất và kỹ năng sống.</p></div>
      <div className="lib-progress" aria-label={`Đã đọc ${progress.read} trên ${progress.total} bài`}><strong>{progress.read}</strong><small>/{progress.total} đã đọc</small></div></header>
    <label className="life-search lib-search"><Search size={16} aria-hidden="true" /><input type="search" value={query} placeholder="Tìm bài: tiền điện, nợ, giấc ngủ…" onChange={e => setQuery(e.target.value)} /></label>
    <div className="lib-chips lw-filters" role="group" aria-label="Lọc bài viết">
      <button type="button" className="is-season" aria-pressed={seasonOnly} onClick={() => setSeasonOnly(!seasonOnly)}><Leaf size={13} aria-hidden="true" />Mùa này: {SEASON_INFO[season].label}</button>
      <button type="button" aria-pressed={savedOnly} onClick={() => setSavedOnly(!savedOnly)}><Bookmark size={13} aria-hidden="true" />Đã lưu{progress.saved ? `, ${progress.saved}` : ''}</button>
      <button type="button" aria-pressed={unreadOnly} onClick={() => setUnreadOnly(!unreadOnly)}>Chưa đọc</button>
    </div>
    {filtered ? <>
      <p className="life-caption">{shown.length ? `${shown.length} bài` : 'Không có bài nào khớp. Thử bỏ bớt bộ lọc.'}</p>
      <ul className="lib-list">{shown.map(a => <ArticleRow key={a.id} a={a} read={!!states.get(a.id)?.readOn} saved={!!states.get(a.id)?.saved} onOpen={setOpenId} />)}</ul>
    </> : <>
      <div className="lw-stack">
        {LIBRARY_TOPICS.filter(t => t !== front).map(t => { const p = progress.topics.find(x => x.topic === t)!; return <WalletCard key={t} topic={t} read={p.read} total={p.total} front={false} onPick={() => pick(t)} />; })}
        {(() => { const p = progress.topics.find(x => x.topic === front)!; return <WalletCard topic={front} read={p.read} total={p.total} front cardRef={frontRef} onPick={() => undefined}>
          <ul className="lw-rows">{(wholeTopic ? frontArticles : frontArticles.slice(0, 4)).map(a => { const st = states.get(a.id); return <li key={a.id}><button type="button" onClick={() => setOpenId(a.id)} aria-label={`Đọc bài: ${a.title}`}><span><small>{a.minutes} phút đọc{st?.readOn ? ', đã đọc' : ''}</small><strong>{a.title}</strong></span>{st?.readOn ? <Check size={18} aria-hidden="true" /> : <ChevronRight size={18} aria-hidden="true" />}</button></li>; })}</ul>
          {frontArticles.length > 4 && <button type="button" className="lw-more" aria-expanded={wholeTopic} onClick={() => setWholeTopic(!wholeTopic)}>{wholeTopic ? 'Thu gọn' : `Xem cả ${frontArticles.length} bài`}<ChevronDown size={16} aria-hidden="true" style={wholeTopic ? { transform: 'rotate(180deg)' } : undefined} /></button>}
        </WalletCard>; })()}
      </div>
      {picks.length > 0 && <section className="lw-now" aria-labelledby="lw-now-title"><h4 id="lw-now-title"><span className="lw-season-badge" aria-hidden="true"><Leaf size={15} /></span>Nên đọc lúc này</h4><p>{SEASON_INFO[season].label} ({SEASON_INFO[season].months}). {SEASON_INFO[season].hint}.</p>
        {picks.map(a => { const done = !!states.get(a.id)?.readOn; return <button type="button" key={a.id} className={`lw-pick lw-${WALLET[a.topic].tone}`} onClick={() => setOpenId(a.id)} aria-label={`Đọc bài: ${a.title}${done ? ', đã đọc' : ''}`}>
          <img src={WALLET[a.topic].art} alt="" width={56} height={56} loading="lazy" />
          <span className="lw-pick-tag">{a.topic}</span>
          <strong>{a.title}</strong>
          <span className="lw-pick-foot"><span className="lw-pick-time"><Clock size={14} aria-hidden="true" />{a.minutes} phút đọc</span><span className="lw-pick-go" aria-hidden="true">{done ? <><Check size={16} />Đã đọc</> : <>Đọc bài<ArrowRight size={16} /></>}</span></span>
        </button>; })}
      </section>}
    </>}
    <p className="life-caption">Bài đọc mang tính tham khảo chung. Con số pháp lý, giá cả đã rà lại cho năm 2026; khi cần quyết định lớn, hãy hỏi thêm người có chuyên môn.</p>
  </section>;
}
