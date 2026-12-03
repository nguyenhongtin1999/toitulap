'use client';
import { useMemo, useState } from 'react';
import { ArrowLeft, Bookmark, BookmarkCheck, BookOpen, Check, ChevronRight, Leaf, Search } from 'lucide-react';
import { useLifeSpace } from './use-life-space';
import { dayKey } from '../lib/habits';
import { LIBRARY, LIBRARY_TOPICS, SEASON_INFO, libraryArticle, type LibraryArticle, type LibraryTopic } from '../content/library-articles';
import { articleStates, currentSeason, filterLibrary, libraryProgress, nextArticle, seasonPicks, toggleRead, toggleSaved } from '../lib/library';

function ArticleRow({ a, read, saved, onOpen }: { a: LibraryArticle; read: boolean; saved: boolean; onOpen: (id: string) => void }) {
  return <li><button type="button" className="lib-row" data-read={read || undefined} onClick={() => onOpen(a.id)} aria-label={`Đọc bài: ${a.title}`}>
    <span className="lib-meta"><span className="lib-topic">{a.topic}</span>{a.season && <span className="lib-season">{SEASON_INFO[a.season].label}</span>}<small>{a.minutes} phút đọc</small>{saved && <BookmarkCheck size={14} aria-label="Đã lưu" />}{read && <span className="lib-read"><Check size={12} aria-hidden="true" />Đã đọc</span>}</span>
    <strong>{a.title}</strong>
    <span className="lib-excerpt">{a.body[0]}</span>
  </button></li>;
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
  const shown = useMemo(() => filterLibrary(states, { topic, season: seasonOnly ? season : null, saved: savedOnly, unread: unreadOnly, query }), [states, topic, seasonOnly, season, savedOnly, unreadOnly, query]);
  const progress = useMemo(() => libraryProgress(states), [states]);
  const picks = useMemo(() => seasonPicks(states, today).slice(0, 3), [states, today]);
  const open = openId ? libraryArticle(openId) : null;
  const run = (change: Parameters<typeof learning.apply>[0][number], done: string) => { const r = learning.apply([change]); setNotice(r.ok ? done : r.reason); };
  const filtered = topic !== null || seasonOnly || savedOnly || unreadOnly || !!query.trim();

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

  return <section className="lib-shelf" aria-label="Thư viện tự lập">
    <header className="lib-head"><div><span className="ex-eyebrow"><BookOpen size={13} aria-hidden="true" /> THƯ VIỆN TỰ LẬP</span><h3>{LIBRARY.length} bài đọc ngắn, dễ áp dụng</h3><p>Tiền bạc, sức khoẻ, nhà cửa, nấu ăn, năng suất và kỹ năng sống.</p></div>
      <div className="lib-progress" aria-label={`Đã đọc ${progress.read} trên ${progress.total} bài`}><strong>{progress.read}</strong><small>/{progress.total} đã đọc</small></div></header>
    <label className="life-search lib-search"><Search size={16} aria-hidden="true" /><input type="search" value={query} placeholder="Tìm bài: tiền điện, nợ, giấc ngủ…" onChange={e => setQuery(e.target.value)} /></label>
    <div className="lib-chips" role="group" aria-label="Lọc bài viết">
      <button type="button" aria-pressed={topic === null} onClick={() => setTopic(null)}>Tất cả</button>
      {LIBRARY_TOPICS.map(t => <button type="button" key={t} aria-pressed={topic === t} onClick={() => setTopic(topic === t ? null : t)}>{t}</button>)}
      <button type="button" className="is-season" aria-pressed={seasonOnly} onClick={() => setSeasonOnly(!seasonOnly)}><Leaf size={13} aria-hidden="true" />Mùa này: {SEASON_INFO[season].label}</button>
      <button type="button" aria-pressed={savedOnly} onClick={() => setSavedOnly(!savedOnly)}><Bookmark size={13} aria-hidden="true" />Đã lưu{progress.saved ? ` · ${progress.saved}` : ''}</button>
      <button type="button" aria-pressed={unreadOnly} onClick={() => setUnreadOnly(!unreadOnly)}>Chưa đọc</button>
    </div>
    {!filtered && picks.length > 0 && <div className="lib-season-box"><span className="ex-eyebrow"><Leaf size={13} aria-hidden="true" /> ĐÚNG MÙA · {SEASON_INFO[season].months.toUpperCase()}</span><p>{SEASON_INFO[season].hint}.</p>
      <ul className="lib-list">{picks.map(a => <ArticleRow key={a.id} a={a} read={!!states.get(a.id)?.readOn} saved={!!states.get(a.id)?.saved} onOpen={setOpenId} />)}</ul></div>}
    {!filtered && progress.read > 0 && <ul className="lib-topic-progress" aria-label="Tiến độ đọc theo chủ đề">{progress.topics.map(t => <li key={t.topic}><span>{t.topic}</span><i className="ledger-bar" aria-hidden="true"><b style={{ width: Math.round(t.read / t.total * 100) + '%' }} /></i><small>{t.read}/{t.total}</small></li>)}</ul>}
    {filtered && <p className="life-caption">{shown.length ? `${shown.length} bài` : 'Không có bài nào khớp. Thử bỏ bớt bộ lọc.'}</p>}
    <ul className="lib-list">{(filtered ? shown : LIBRARY.filter(a => !picks.includes(a))).map(a => <ArticleRow key={a.id} a={a} read={!!states.get(a.id)?.readOn} saved={!!states.get(a.id)?.saved} onOpen={setOpenId} />)}</ul>
    <p className="life-caption">Bài đọc mang tính tham khảo chung. Con số pháp lý, giá cả đã rà lại cho năm 2026; khi cần quyết định lớn, hãy hỏi thêm người có chuyên môn.</p>
  </section>;
}
