'use client';
import { useMemo, useState } from 'react';
import { BookOpen, Check, FolderKanban, GraduationCap, Layers, Mountain, Plus, Quote, Target } from 'lucide-react';
import type { QuickViewLaunch } from '../lib/app-quick-actions';
import { LifeDialog } from './life-dialog';
import { LifeSyncCard } from './life-sync-card';
import { useLifeSpace } from './use-life-space';
import { BOOK_STATUSES, type Book, type Goal, type LifeChange } from '../lib/life-spaces';
import { amountOf, vnd } from '../lib/ledger';
import { BOOK_STATUS_LABELS, CHALLENGE_IDEAS, bookChange, bookViews, bucketChange, bucketViews, cardsOf, challengeChange, challengeViews, courseChange, courseViews, deckChange, deckViews, deleteBook, deleteCourse, deleteDeck, deleteGoal, dueCards, goalChange, goalViews, lessonChange, logReading, motto, mottoChange, newCard, parseCards, practiceChange, quoteChange, quotesOf, readingWeek, reviewCard, toggleCheckin, updateGoal } from '../lib/growth';
import { addDays } from '../lib/health-records';
import { dayKey } from '../lib/habits';
import { ContentPanel, ProjectsPanel, VisionPanel, WatchPanel } from './growth-more';
import { FlipCard } from './motion-cards';
import { TodayTileCard, type TodayTile } from './motion-expand';
import { goalFocus, learnFocus, readingStrip } from '../lib/growth-bento';
import { contentViews, projectViews, watchViews } from '../lib/growth-more';

type Tab = 'books' | 'watch' | 'courses' | 'cards' | 'vision' | 'goals' | 'challenges' | 'bucket' | 'projects' | 'content';
const TABS: [Tab, string][] = [['books', 'Sách'], ['watch', 'Chờ xem/đọc'], ['courses', 'Khoá học'], ['cards', 'Thẻ ghi nhớ'], ['vision', 'Tầm nhìn'], ['goals', 'Mục tiêu'], ['challenges', 'Thử thách'], ['bucket', 'Muốn trải nghiệm'], ['projects', 'Dự án'], ['content', 'Lịch nội dung']];
// Ba nhóm để thanh tab không quá dài: học, mục tiêu, dự án.
const GROUPS: [string, string, Tab[]][] = [['learn', 'Học', ['books', 'watch', 'courses', 'cards']], ['aim', 'Mục tiêu', ['vision', 'goals', 'challenges', 'bucket']], ['make', 'Dự án', ['projects', 'content']]];
const LEARN_TABS: Tab[] = ['books', 'watch', 'courses', 'cards'];
const GROUP_ICONS: Record<string, typeof Target> = { learn: GraduationCap, aim: Target, make: FolderKanban };
// Màu cột phút đọc theo màn Activity của Color Bento; hôm nay luôn là cột đen.
const BAR_TONES = ['lavender', 'amber', 'lime', 'sky'];
const GROUP_TITLES: Record<string, string> = { learn: 'Việc học', aim: 'Mục tiêu', make: 'Dự án' };
// Ảnh minh hoạ 3D (cùng bộ ảnh của app) cho khối Đang học và từng ô phần.
const ART: Record<Tab, string> = { books: '/growth-art/book-v1.webp', watch: '/growth-art/listen-v1.webp', courses: '/growth-art/course-v1.webp', cards: '/growth-art/cards-v1.webp', vision: '/growth-art/vision-v1.webp', goals: '/growth-art/goals-v1.webp', challenges: '/growth-art/challenge-v1.webp', bucket: '/growth-art/bucket-v1.webp', projects: '/growth-art/project-v1.webp', content: '/growth-art/content-v1.webp' };
const TILE_TONES = ['lime', 'sky', 'amber', 'pink'];
const shortDate = (day: string) => `${Number(day.slice(8, 10))}/${Number(day.slice(5, 7))}`;
const num = (raw: string) => { const t = raw.trim().replace(/\./g, '').replace(',', '.'); return t && /^\d+(\.\d+)?$/.test(t) ? Number(t) : null; };
const fmt = (n: number) => n.toLocaleString('vi-VN', { maximumFractionDigits: 2 });
function Footer({ onDelete, onCancel, onSave, saveLabel = 'Lưu' }: { onDelete?: () => void; onCancel: () => void; onSave: () => void; saveLabel?: string }) {
  return <div className="life-actions">{onDelete ? <button type="button" className="life-secondary" onClick={onDelete}>Xoá</button> : <button type="button" className="life-secondary" onClick={onCancel}>Huỷ</button>}<button type="button" className="life-primary" onClick={onSave}>{saveLabel}</button></div>;
}

export function GrowthWorkspace({ notify, initialQuick }: { notify: (message: string) => void; initialQuick?: QuickViewLaunch | null }) {
  const learning = useLifeSpace('learning'), goals = useLifeSpace('goals');
  const today = dayKey(new Date());
  const year = today.slice(0, 4);
  const [tab, setTab] = useState<Tab>(() => (TABS.some(([id]) => id === initialQuick?.view) ? initialQuick!.view as Tab : 'books'));
  const books = bookViews(learning.items);
  const week = readingWeek(learning.items, today);
  const courses = courseViews(learning.items, today);
  const decks = deckViews(learning.items, today);
  const goalList = goalViews(goals.items, today);
  const challenges = challengeViews(goals.items, today);
  const bucket = bucketViews(goals.items);
  const [dlg, setDlg] = useState<null | { kind: string; [key: string]: unknown }>(null);
  const [review, setReview] = useState<{ deckId: string | null; turns: number; done: number } | null>(null);
  const [mottoEdit, setMottoEdit] = useState<string | null>(null);
  if (!learning.ready || !goals.ready) return <div className="mini-app-content life-app growth-app"><p role="status">Đang mở…</p></div>;
  const L = (changes: LifeChange[], message: string) => { const r = learning.apply(changes); notify(r.ok ? message : r.reason); return r.ok; };
  const G = (changes: LifeChange[], message: string) => { const r = goals.apply(changes); notify(r.ok ? message : r.reason); return r.ok; };
  const close = () => setDlg(null);
  const set = (patch: Record<string, unknown>) => setDlg(d => d ? { ...d, ...patch, error: patch.error ?? '' } : d);
  const s = (key: string) => String(dlg?.[key] ?? '');
  const err = dlg?.error ? <p className="habits-error" role="alert">{String(dlg.error)}</p> : null;
  const totalDue = decks.reduce((n, d) => n + d.due, 0);
  const yearMotto = motto(goals.items, year);
  const queue = review ? dueCards(learning.items, review.deckId, today) : [];
  const card = queue[0] ?? null;
  const group = GROUPS.find(g => g[2].includes(tab))![0];
  const focus = learnFocus(books, courses, decks), aim = goalFocus(goalList), strip = readingStrip(week.days, today), topMinutes = Math.max(1, ...week.days.map(d => d.minutes));
  const watch = watchViews(learning.items, today), projects = projectViews(goals.items, today), content = contentViews(goals.items, today);
  const readingNow = books.filter(b => b.book.status === 'reading').length;
  const tileInfo: Record<Tab, [number | null, string]> = {
    books: [readingNow, `đang đọc · ${week.finishedThisYear} xong năm nay`],
    watch: [watch.pending.length, 'đang chờ'],
    courses: [courses.filter(c => c.course.status === 'active').length, 'đang học'],
    cards: [totalDue, totalDue ? 'thẻ cần ôn hôm nay' : `thẻ cần ôn · ${decks.length} bộ`],
    vision: [null, `Bảng năm ${year}`],
    goals: [goalList.filter(g => !g.goal.done).length, 'đang theo đuổi'],
    challenges: [challenges.filter(c => c.challenge.status === 'active').length, 'đang làm'],
    bucket: [bucket.open.length, 'điều muốn làm'],
    projects: [projects.filter(p => p.data.status === 'active').length, 'đang chạy'],
    content: [content.open.length, 'bài chưa đăng'],
  };
  const openAdd = (target: Tab) => {
    if (target === 'books') setDlg({ kind: 'book', id: null, title: '', author: '', totalPages: '', currentPage: 0, status: 'reading', genre: '', rating: null, note: '', finishedOn: null });
    else if (target === 'courses') setDlg({ kind: 'course', id: null, title: '', source: '', status: 'active', examDate: '', note: '' });
    else if (target === 'cards') setDlg({ kind: 'deck', id: null, name: '', note: '', text: '' });
    else if (target === 'goals') setDlg({ kind: 'goal', id: null, title: '', detail: '', unit: '', target: '', current: 0, deadline: '', done: false, archived: false });
  };
  const ADD_LABELS: Partial<Record<Tab, [string, string]>> = { books: ['Thêm sách', 'Sách'], courses: ['Thêm khoá học', 'Khoá học'], cards: ['Bộ thẻ mới', 'Bộ thẻ'], goals: ['Thêm mục tiêu', 'Mục tiêu'] };
  const add: [string, () => void, string] | null = ADD_LABELS[tab] ? [ADD_LABELS[tab]![0], () => openAdd(tab), ADD_LABELS[tab]![1]] : null;

  return <div className="mini-app-content life-app growth-app">
    {/* Học & mục tiêu theo màn Activity và Yoga Flow của Color Bento (ScreenBench, MIT © 2026 ScreenBench), bản gọn: đầu trang kiểu
        Activity (tiêu đề theo nhóm đang mở), khối Đang học thấp kiểu Yoga Flow (nhãn đen, số lớn, nút bên phải, thanh tiến độ),
        4 ô số liệu màu trên một hàng, hàng chọn phần dạng viên, danh sách trước rồi mới tới cột phút đọc, thanh đáy viên đen. */}
    <header className="gx-head bento">
      <div><button type="button" className="gx-motto" onClick={() => setMottoEdit(yearMotto)}>NĂM {year} · {yearMotto ? `“${yearMotto}”` : 'VIẾT MỘT CÂU CHO NĂM NAY'}</button><h2>{GROUP_TITLES[group]}</h2></div>
      {add && <button type="button" className="gx-add" aria-label={add[0]} onClick={add[1]}><Plus size={16} aria-hidden="true" />{add[2]}</button>}
    </header>

    {group !== 'make' && <section className="gx-now bento" aria-labelledby="growth-now-title">
      <img className="gx-now-art" src={group === 'aim' ? ART.goals : focus?.kind === 'cards' ? ART.cards : focus?.kind === 'course' ? ART.courses : ART.books} alt="" aria-hidden="true" decoding="async" />
      {group === 'learn' ? <>
        <span className="gx-now-tag">{!focus ? 'BẮT ĐẦU' : focus.kind === 'cards' ? 'THẺ ĐẾN HẠN' : focus.kind === 'book' ? 'ĐANG ĐỌC' : 'KHOÁ HỌC'}</span>
        <strong className="gx-now-big" id="growth-now-title" data-plain={!focus || undefined}>{!focus ? 'Học điều mới' : focus.kind === 'cards' ? <>{focus.due}<small> thẻ</small></> : focus.kind === 'book' ? (focus.book.book.totalPages ? <>{focus.book.book.currentPage}<small>/{focus.book.book.totalPages} trang</small></> : <>Trang {focus.book.book.currentPage}</>) : focus.course.total ? <>{focus.course.done}<small>/{focus.course.total} bài</small></> : <>{focus.course.weekMinutes}<small> phút tuần này</small></>}</strong>
        <p>{!focus ? 'Thêm cuốn đang đọc, khoá học hay một bộ thẻ.' : focus.kind === 'cards' ? `Cần ôn hôm nay · ${focus.decks.join(' · ')}` : focus.kind === 'book' ? [focus.book.book.title, focus.book.minutes ? `${focus.book.minutes} phút đã đọc` : ''].filter(Boolean).join(' · ') : [focus.course.course.title, focus.course.next ? `bài tới: ${focus.course.next.data.title}` : ''].filter(Boolean).join(' · ')}</p>
        {focus?.kind === 'book' && focus.book.progress !== null && <span className="gx-now-bar" aria-hidden="true"><i style={{ width: focus.book.progress + '%' }} /></span>}
        {focus?.kind === 'course' && focus.course.total > 0 && <span className="gx-now-bar" aria-hidden="true"><i style={{ width: Math.round(focus.course.done / focus.course.total * 100) + '%' }} /></span>}
        <button type="button" className="gx-cta" onClick={() => !focus ? openAdd('books') : focus.kind === 'cards' ? setReview({ deckId: null, turns: 0, done: 0 }) : focus.kind === 'book' ? setDlg({ kind: 'read', book: focus.book, minutes: '20', page: '' }) : setDlg({ kind: 'practice', courseId: focus.course.id, title: focus.course.course.title, minutes: '30', note: '' })}>{!focus ? <><Plus size={16} aria-hidden="true" />Thêm sách</> : focus.kind === 'cards' ? 'Ôn ngay' : focus.kind === 'book' ? 'Ghi lần đọc' : 'Ghi buổi học'}</button>
      </> : <>
        <span className="gx-now-tag">{!aim ? 'BẮT ĐẦU' : aim.daysLeft !== null && aim.daysLeft < 0 ? 'ĐÃ QUÁ HẠN' : aim.daysLeft !== null ? `CÒN ${aim.daysLeft} NGÀY` : 'MỤC TIÊU'}</span>
        <strong className="gx-now-big" id="growth-now-title" data-plain={!aim || aim.goal.target === null || undefined}>{!aim ? 'Mục tiêu rõ' : aim.goal.target !== null ? <>{fmt(aim.goal.current)}<small>/{fmt(aim.goal.target)} {aim.goal.unit}</small></> : aim.goal.title}</strong>
        <p>{!aim ? 'Có con số và ngày, ví dụ đọc 12 cuốn sách năm nay.' : aim.goal.target !== null ? aim.goal.title : 'Chưa có con số'}</p>
        {aim && aim.progress !== null && <span className="gx-now-bar" aria-hidden="true"><i style={{ width: aim.progress + '%' }} /></span>}
        <button type="button" className="gx-cta" onClick={() => !aim ? openAdd('goals') : aim.goal.target !== null ? setDlg({ kind: 'progress', goal: aim, value: String(aim.goal.current) }) : G([goalChange(aim.id, { ...aim.goal, done: true })], `Chúc mừng: ${aim.goal.title}!`)}>{!aim ? <><Plus size={16} aria-hidden="true" />Thêm mục tiêu</> : aim.goal.target !== null ? 'Cập nhật tiến độ' : 'Đã đạt'}</button>
      </>}
    </section>}

    <div className="gx-tiles bento" role="tablist" aria-label="Phần">{TABS.filter(([id]) => GROUPS.find(g => g[0] === group)![2].includes(id)).map(([id, label], i) => { const [n, caption] = tileInfo[id]; return <button type="button" role="tab" key={id} aria-selected={tab === id} data-tone={TILE_TONES[i % TILE_TONES.length]} onClick={() => setTab(id)}>
      <span className="gx-tile-label">{label}</span>
      <span className="gx-tile-value">{n !== null && <strong>{n}</strong>}<small>{caption}</small></span>
      <img src={ART[id]} alt="" aria-hidden="true" decoding="async" />
    </button>; })}</div>
    {tab === 'watch' && <WatchPanel space={learning} today={today} notify={notify} />}
    {tab === 'projects' && <ProjectsPanel space={goals} today={today} notify={notify} />}
    {tab === 'content' && <ContentPanel space={goals} today={today} notify={notify} />}
    {tab === 'vision' && <VisionPanel space={goals} today={today} notify={notify} />}

    {tab === 'books' && <section className="life-records gx-section bento">
      {books.length > 0 && <ul className="gx-list">{books.map(b => <li key={b.id}>
        <button type="button" className="gx-list-open" onClick={() => setDlg({ kind: 'book', id: b.id, ...b.book, totalPages: b.book.totalPages ?? '', rating: b.book.rating })}>
          <span className="gx-check" data-state={b.book.status === 'done' ? 'done' : b.book.status === 'reading' ? 'now' : 'next'} aria-hidden="true">{b.book.status === 'done' ? <Check size={15} strokeWidth={3} /> : b.book.status === 'reading' ? <BookOpen size={14} /> : null}</span>
          <span className="gx-list-main"><strong>{b.book.title}</strong><small>{[b.book.author, b.book.totalPages ? `${b.book.currentPage}/${b.book.totalPages} trang` : BOOK_STATUS_LABELS[b.book.status], b.quotes ? `${b.quotes} trích dẫn` : ''].filter(Boolean).join(' · ')}</small></span>
        </button>
        <button type="button" className="gx-round" aria-label={`Trích dẫn từ ${b.book.title}`} onClick={() => setDlg({ kind: 'quotes', bookId: b.id, title: b.book.title, text: '', page: '' })}><Quote size={14} aria-hidden="true" /></button>
        {b.book.status === 'done' ? <span className="gx-list-value">Xong</span> : <button type="button" className="gx-pill" onClick={() => setDlg({ kind: 'read', book: b, minutes: '20', page: '' })} aria-label={`Ghi lần đọc ${b.book.title}`}>{b.progress !== null ? `${b.progress}%` : 'Đọc'}</button>}
      </li>)}</ul>}
      {!books.length && <p className="commit-empty">Thêm cuốn đang đọc hoặc muốn đọc. Mỗi lần đọc ghi số phút và trang đang tới.</p>}
      {books.length > 0 && <div className="gx-minutes"><div className="gx-minutes-head"><b>Phút đọc 7 ngày qua</b><span>Tổng {week.total} phút · đọc liền {week.streak} ngày</span></div>
        <div className="gx-minutes-bars" role="list" aria-label="Phút đọc 7 ngày qua">{strip.map((d, i) => <span role="listitem" key={d.day} data-today={d.today || undefined} aria-label={`${d.label} ${shortDate(d.day)}: ${d.minutes} phút`}><i data-tone={d.today ? 'today' : d.minutes ? BAR_TONES[i % BAR_TONES.length] : 'none'} style={{ height: d.minutes ? Math.round(30 + 70 * d.minutes / topMinutes) + '%' : '16%' }}>{d.minutes > 0 && <b>{d.minutes}</b>}</i><small>{d.label}</small></span>)}</div>
      </div>}
    </section>}

    {tab === 'courses' && <section className="life-records gx-section bento">
      <ul className="gx-cards">{courses.map(c => <li key={c.id} className="gx-card" data-done={c.course.status === 'done' || undefined}>
        <button type="button" className="gx-card-open" onClick={() => setDlg({ kind: 'course', id: c.id, ...c.course, examDate: c.course.examDate ?? '' })}>
          <span className="gx-card-top"><strong>{c.course.title}</strong>{c.course.status === 'done' ? <em data-tone="done">Đã xong</em> : c.examIn !== null && c.examIn >= 0 && <em data-tone={c.examIn <= 7 ? 'soon' : 'later'}>Thi còn {c.examIn} ngày</em>}</span>
          <small>{[c.course.source, c.total ? `${c.done}/${c.total} bài` : 'chưa có bài', `${c.weekMinutes} phút tuần này`].filter(Boolean).join(' · ')}</small>
          {c.next && <small>Bài tới: {c.next.data.title}</small>}
          {c.total > 0 && <span className="gx-bar" aria-hidden="true"><i style={{ width: Math.round(c.done / c.total * 100) + '%' }} /></span>}
        </button>
        <div className="gx-card-actions"><button type="button" className="gx-pill" onClick={() => setDlg({ kind: 'practice', courseId: c.id, title: c.course.title, minutes: '30', note: '' })}>Ghi buổi học</button>{c.next && <button type="button" className="gx-ghost" onClick={() => L([lessonChange(c.next!.id, { ...c.next!.data, doneOn: today })], `Đã xong ${c.next!.data.title}.`)}><Check size={14} aria-hidden="true" />Xong bài tới</button>}<button type="button" className="gx-ghost" onClick={() => setDlg({ kind: 'lessons', courseId: c.id, title: c.course.title, text: '' })}>Danh sách bài</button></div>
      </li>)}</ul>
      {!courses.length && <p className="commit-empty">Khoá tiếng Anh, lập trình, lái xe… Ghi các bài, phút luyện mỗi tuần và ngày thi.</p>}
    </section>}

    {tab === 'cards' && <section className="life-records gx-section bento">
      {decks.length > 0 && <ul className="gx-list">{decks.map(d => <li key={d.id}>
        <button type="button" className="gx-list-open" onClick={() => setDlg({ kind: 'deck', id: d.id, name: d.deck.name, note: d.deck.note, text: '' })}><span className="gx-check" data-state={d.due ? 'now' : 'done'} aria-hidden="true">{d.due ? <Layers size={14} /> : <Check size={15} strokeWidth={3} />}</span><span className="gx-list-main"><strong>{d.deck.name}</strong><small>{d.total} thẻ · {d.learned} thẻ đã nhớ lâu</small></span></button>
        {d.due > 0 ? <button type="button" className="gx-pill" onClick={() => setReview({ deckId: d.id, turns: 0, done: 0 })} aria-label={`Ôn ${d.due} thẻ của ${d.deck.name}`}>Ôn {d.due}</button> : <span className="gx-list-value">Đã ôn xong</span>}
      </li>)}</ul>}
      {!decks.length && <p className="commit-empty">Tạo bộ thẻ: từ vựng, công thức, câu hỏi phỏng vấn… Thẻ nhớ tốt sẽ giãn ra, thẻ hay quên sẽ quay lại sớm.</p>}
    </section>}

    {tab === 'goals' && <section className="life-records gx-section bento">
      <ul className="gx-cards">{goalList.map(g => <li key={g.id} className="gx-card" data-done={g.goal.done || undefined}>
        <button type="button" className="gx-card-open" onClick={() => setDlg({ kind: 'goal', id: g.id, ...g.goal, target: g.goal.target ?? '', current: g.goal.current, deadline: g.goal.deadline ?? '' })}>
          <span className="gx-card-top"><strong>{g.goal.title}</strong>{g.goal.done ? <em data-tone="done">Đã đạt</em> : g.daysLeft !== null && <em data-tone={g.daysLeft < 0 ? 'late' : g.daysLeft <= 7 ? 'soon' : 'later'}>{g.daysLeft < 0 ? 'Quá hạn' : `Còn ${g.daysLeft} ngày`}</em>}</span>
          {g.goal.target !== null ? <span className="gx-goal-value"><b>{fmt(g.goal.current)}</b><small> / {fmt(g.goal.target)} {g.goal.unit}</small></span> : <small>{g.goal.done ? 'Đã đạt' : 'Chưa có con số'}</small>}
          {g.progress !== null && <span className="gx-bar" aria-hidden="true"><i style={{ width: g.progress + '%' }} /></span>}
          <small>{[g.goal.deadline ? `Hạn ${shortDate(g.goal.deadline)}/${g.goal.deadline.slice(0, 4)}` : '', g.perDay !== null ? `cần khoảng ${fmt(Math.round(g.perDay * 100) / 100)} ${g.goal.unit}/ngày để kịp hạn` : ''].filter(Boolean).join(' · ')}</small>
        </button>
        {!g.goal.done && <div className="gx-card-actions">{g.goal.target !== null ? <button type="button" className="gx-pill" onClick={() => setDlg({ kind: 'progress', goal: g, value: String(g.goal.current) })}>Cập nhật tiến độ</button> : <button type="button" className="gx-pill" onClick={() => G([goalChange(g.id, { ...g.goal, done: true })], `Chúc mừng: ${g.goal.title}!`)}>Đã đạt</button>}</div>}
      </li>)}</ul>
      {!goalList.length && <p className="commit-empty">Một mục tiêu rõ có con số và ngày: để dành 10 triệu trước Tết, đọc 12 cuốn sách năm nay…</p>}
      <p className="life-caption">Mục tiêu về tiền có thể đặt cạnh hũ tiết kiệm ở Ví → Quỹ nhỏ.</p>
    </section>}

    {tab === 'challenges' && <section className="life-records">
      <ul className="commit-list">{challenges.map(c => <li key={c.id} data-done={c.challenge.status !== 'active' || undefined}><button type="button" className="commit-main" onClick={() => setDlg({ kind: 'challenge', id: c.id, ...c.challenge })}>
        <span><strong>{c.challenge.title}</strong><small>{c.started ? `Ngày ${c.dayNo}/${c.challenge.days}` : `Bắt đầu ${shortDate(c.challenge.startDate)}`} · đã làm {c.done} ngày{c.run > 1 ? ` · liền ${c.run} ngày` : ''}</small>{c.challenge.why && <small>{c.challenge.why}</small>}</span>
        <span className="due-chip" data-tone={c.challenge.status === 'done' ? 'done' : c.checkedToday ? 'done' : 'today'}>{c.challenge.status === 'done' ? 'Hoàn thành' : c.challenge.status === 'stopped' ? 'Đã dừng' : c.checkedToday ? 'Hôm nay ✓' : c.over ? 'Đã hết hạn' : 'Hôm nay?'}</span></button>
        <ol className="challenge-dots" aria-label="Các ngày">{Array.from({ length: c.challenge.days }, (_, i) => addDays(c.challenge.startDate, i)).map((d, i) => <li key={d} data-done={c.challenge.checkins.includes(d) || undefined} data-today={d === today || undefined} title={`Ngày ${i + 1}`} />)}</ol>
        {c.challenge.status === 'active' && c.started && !c.over && <div className="commit-row-actions"><button type="button" className="life-secondary" onClick={() => G([toggleCheckin(c.id, c.challenge, today)], c.checkedToday ? 'Đã bỏ dấu hôm nay.' : `Ngày ${c.dayNo} xong!`)}>{c.checkedToday ? 'Bỏ dấu hôm nay' : 'Hôm nay đã làm'}</button>{!c.challenge.checkins.includes(addDays(today, -1)) && addDays(today, -1) >= c.challenge.startDate && <button type="button" className="life-text-button" onClick={() => G([toggleCheckin(c.id, c.challenge, addDays(today, -1))], 'Đã đánh dấu bù hôm qua.')}>Bù hôm qua</button>}</div>}</li>)}</ul>
      {!challenges.length && <p className="commit-empty">Chọn một việc nhỏ, làm liền vài tuần. Bỏ lỡ một ngày không sao, làm tiếp ngày sau.</p>}
      <div className="life-chips">{CHALLENGE_IDEAS.filter(([t]) => !challenges.some(c => c.challenge.title === t && c.challenge.status === 'active')).map(([t, d]) => <button type="button" key={t} onClick={() => setDlg({ kind: 'challenge', id: null, title: t, why: '', days: d, startDate: today, checkins: [], status: 'active' })}><Plus size={14} aria-hidden="true" />{t} · {d} ngày</button>)}<button type="button" onClick={() => setDlg({ kind: 'challenge', id: null, title: '', why: '', days: 30, startDate: today, checkins: [], status: 'active' })}><Plus size={14} aria-hidden="true" />Tự đặt</button></div>
    </section>}

    {tab === 'bucket' && <section className="life-records">
      {bucket.cost > 0 && <p className="life-caption">Ước tính cho các mục chưa làm: {vnd(bucket.cost)}. Để dành bằng một hũ ở Ví → Quỹ nhỏ.</p>}
      <ul className="commit-list">{bucket.open.map(b => <li key={b.id}><button type="button" className="commit-main" onClick={() => setDlg({ kind: 'bucket', id: b.id, ...b.data, cost: b.data.cost ?? '', doneOn: b.data.doneOn ?? '' })}><span><strong>{b.data.title}</strong><small>{[b.data.category, b.data.cost ? `~${vnd(b.data.cost)}` : '', b.data.note].filter(Boolean).join(' · ')}</small></span></button>
        <div className="commit-row-actions"><button type="button" className="life-secondary" onClick={() => setDlg({ kind: 'bucket', id: b.id, ...b.data, cost: b.data.cost ?? '', doneOn: today })}>Đã làm được</button></div></li>)}</ul>
      {bucket.done.length > 0 && <><h4 className="ledger-subhead">Đã làm ({bucket.done.length})</h4><ul className="records-plain">{bucket.done.map(b => <li key={b.id}><button type="button" onClick={() => setDlg({ kind: 'bucket', id: b.id, ...b.data, cost: b.data.cost ?? '', doneOn: b.data.doneOn ?? '' })}><span><strong>{b.data.title}</strong><small>{shortDate(b.data.doneOn!)}/{b.data.doneOn!.slice(0, 4)}{b.data.reflection ? ` · ${b.data.reflection}` : ''}</small></span></button></li>)}</ul></>}
      {!bucket.open.length && !bucket.done.length && <p className="commit-empty">Những điều muốn làm một lần: đi một nơi, học một thứ, gặp một người…</p>}
      <button type="button" className="life-secondary commit-add" onClick={() => setDlg({ kind: 'bucket', id: null, title: '', category: '', cost: '', note: '', doneOn: '', reflection: '' })}><Mountain size={17} aria-hidden="true" />Thêm điều muốn trải nghiệm</button>
    </section>}

    <LifeSyncCard space={LEARN_TABS.includes(tab) ? learning : goals} what={LEARN_TABS.includes(tab) ? 'sách, khoá học và thẻ' : 'mục tiêu, dự án và thử thách'} stored={LEARN_TABS.includes(tab) ? 'Sách, lần đọc, trích dẫn, khoá học, bài, buổi học, thẻ ghi nhớ và danh sách chờ xem/đọc' : 'Mục tiêu, tiến độ, thử thách, trải nghiệm, dự án, lịch nội dung, bảng tầm nhìn, lộ trình 30 ngày và câu của năm'} notify={notify} />

    <nav className="gx-dock-wrap bento" aria-label="Nhóm"><div className="gx-dock">{GROUPS.map(([id, label, tabs]) => { const Icon = GROUP_ICONS[id]!; return <button type="button" key={id} aria-current={group === id ? 'page' : undefined} onClick={() => { if (group !== id) setTab(tabs[0]!); }}><Icon size={21} aria-hidden="true" /><span>{label}</span></button>; })}</div></nav>

    {mottoEdit !== null && <LifeDialog title={`Câu của năm ${year}`} onClose={() => setMottoEdit(null)} className="habits-sheet" footer={<Footer onCancel={() => setMottoEdit(null)} onSave={() => { if (G([mottoChange(year, mottoEdit)], 'Đã lưu câu của năm.')) setMottoEdit(null); }} />}><label>Một câu nhắc mình cả năm<input maxLength={160} value={mottoEdit} placeholder="Sống chậm, tiêu ít, học nhiều" onChange={e => setMottoEdit(e.target.value)} /></label></LifeDialog>}

    {dlg?.kind === 'book' && <LifeDialog title={dlg.id ? 'Sửa sách' : 'Thêm sách'} onClose={close} className="habits-sheet" scrollBody footer={<Footer onCancel={close} onDelete={dlg.id ? () => { if (L(deleteBook(learning.items, String(dlg.id)), 'Đã xoá sách, lần đọc và trích dẫn.')) close(); } : undefined} onSave={() => { const title = s('title').trim(), total = s('totalPages') ? num(s('totalPages')) : null, current = num(String(dlg.currentPage ?? 0)) ?? 0; if (!title || (s('totalPages') && !total)) { set({ error: 'Nhập tên sách; số trang là số.' }); return; } const status = dlg.status as Book['status']; if (L([bookChange(dlg.id as string | null, { title, author: s('author').trim(), totalPages: total, currentPage: total ? Math.min(current, total) : current, status, genre: s('genre').trim(), rating: (dlg.rating as number | null) ?? null, note: s('note').trim(), finishedOn: status === 'done' ? (dlg.finishedOn as string | null) ?? today : null })], dlg.id ? 'Đã lưu.' : `Đã thêm ${title}.`)) close(); }} />}>
      <label>Tên sách<input maxLength={120} value={s('title')} onChange={e => set({ title: e.target.value })} /></label>
      <label>Tác giả<input maxLength={80} value={s('author')} onChange={e => set({ author: e.target.value })} /></label>
      <div className="records-two"><label>Số trang<input inputMode="numeric" value={s('totalPages')} onChange={e => set({ totalPages: e.target.value.replace(/\D/g, '') })} /></label><label>Đang ở trang<input inputMode="numeric" value={s('currentPage')} onChange={e => set({ currentPage: e.target.value.replace(/\D/g, '') })} /></label></div>
      <label>Tình trạng<select value={s('status')} onChange={e => set({ status: e.target.value })}>{BOOK_STATUSES.map(k => <option key={k} value={k}>{BOOK_STATUS_LABELS[k]}</option>)}</select></label>
      <fieldset className="life-scale"><legend>Đánh giá (tuỳ chọn)</legend><div>{[1, 2, 3, 4, 5].map(n => <button type="button" key={n} aria-pressed={dlg.rating === n} className={dlg.rating === n ? 'selected' : ''} onClick={() => set({ rating: dlg.rating === n ? null : n })}>{'★'.repeat(n)}</button>)}</div></fieldset>
      <label>Ghi chú<input maxLength={600} value={s('note')} placeholder="Ai giới thiệu, đọc để làm gì…" onChange={e => set({ note: e.target.value })} /></label>
      {err}
    </LifeDialog>}
    {dlg?.kind === 'read' && (() => { const b = dlg.book as ReturnType<typeof bookViews>[number]; return <LifeDialog title={`Đọc ${b.book.title}`} onClose={close} className="habits-sheet" footer={<Footer onCancel={close} onSave={() => { const minutes = num(s('minutes')) ?? 0, page = s('page') ? num(s('page')) : null; if (!Number.isInteger(minutes) || minutes > 1440 || (s('page') && page === null) || (!minutes && (page === null || page <= b.book.currentPage))) { set({ error: 'Nhập số phút hoặc trang mới.' }); return; } if (L(logReading(b, today, minutes, page), page && b.book.totalPages && page >= b.book.totalPages ? `Đọc xong ${b.book.title}!` : `Đã ghi ${minutes} phút đọc.`)) close(); }} />}>
      <div className="records-two"><label>Số phút<input inputMode="numeric" value={s('minutes')} onChange={e => set({ minutes: e.target.value.replace(/\D/g, '') })} /></label><label>Đọc tới trang<input inputMode="numeric" value={s('page')} placeholder={String(b.book.currentPage)} onChange={e => set({ page: e.target.value.replace(/\D/g, '') })} /></label></div>
      {err}
    </LifeDialog>; })()}
    {dlg?.kind === 'quotes' && <LifeDialog title={`Trích dẫn · ${s('title')}`} onClose={close} className="habits-sheet" scrollBody footer={<Footer onCancel={close} saveLabel="Lưu trích dẫn" onSave={() => { const t = s('text').trim(), page = s('page') ? num(s('page')) : null; if (!t) { set({ error: 'Chép câu bạn muốn giữ.' }); return; } if (L([quoteChange(null, { bookId: s('bookId'), text: t, page }, today)], 'Đã lưu trích dẫn.')) set({ text: '', page: '' }); }} />}>
      <ul className="records-plain">{quotesOf(learning.items, s('bookId')).map(q => <li key={q.id} className="records-row"><span><strong>“{q.data.text}”</strong>{q.data.page !== null && <small>Trang {q.data.page}</small>}</span><button type="button" className="life-text-button" onClick={() => L([{ id: q.id, deleted: true }], 'Đã xoá.')}>Xoá</button></li>)}</ul>
      <label>Câu muốn giữ<textarea rows={3} maxLength={600} value={s('text')} onChange={e => set({ text: e.target.value })} /></label>
      <label>Trang (tuỳ chọn)<input inputMode="numeric" value={s('page')} onChange={e => set({ page: e.target.value.replace(/\D/g, '') })} /></label>
      {err}
    </LifeDialog>}
    {dlg?.kind === 'course' && <LifeDialog title={dlg.id ? 'Sửa khoá học' : 'Khoá học'} onClose={close} className="habits-sheet" footer={<Footer onCancel={close} onDelete={dlg.id ? () => { if (L(deleteCourse(learning.items, String(dlg.id)), 'Đã xoá khoá học.')) close(); } : undefined} onSave={() => { const title = s('title').trim(); if (!title) { set({ error: 'Nhập tên khoá học.' }); return; } if (L([courseChange(dlg.id as string | null, { title, source: s('source').trim(), status: dlg.status as 'active' | 'done', examDate: s('examDate') || null, note: s('note').trim() })], dlg.id ? 'Đã lưu.' : `Đã thêm ${title}.`)) close(); }} />}>
      <label>Tên khoá, kỹ năng<input maxLength={100} value={s('title')} placeholder="IELTS 6.5, Excel cơ bản…" onChange={e => set({ title: e.target.value })} /></label>
      <label>Học ở đâu<input maxLength={80} value={s('source')} placeholder="Trung tâm, YouTube, Coursera…" onChange={e => set({ source: e.target.value })} /></label>
      <label>Ngày thi, ngày chốt (tuỳ chọn)<input type="date" value={s('examDate')} onChange={e => set({ examDate: e.target.value })} /></label>
      {Boolean(dlg.id) && <label className="commit-check"><input type="checkbox" checked={dlg.status === 'done'} onChange={e => set({ status: e.target.checked ? 'done' : 'active' })} />Đã học xong</label>}
      {err}
    </LifeDialog>}
    {dlg?.kind === 'practice' && <LifeDialog title={`Buổi học · ${s('title')}`} onClose={close} className="habits-sheet" footer={<Footer onCancel={close} onSave={() => { const m = num(s('minutes')); if (!m || m > 1440) { set({ error: 'Nhập số phút.' }); return; } if (L([practiceChange(null, { courseId: s('courseId'), minutes: m, note: s('note').trim() }, today)], `Đã ghi ${m} phút học.`)) close(); }} />}>
      <label>Số phút<input inputMode="numeric" value={s('minutes')} onChange={e => set({ minutes: e.target.value.replace(/\D/g, '') })} /></label>
      <label>Học gì (tuỳ chọn)<input maxLength={200} value={s('note')} onChange={e => set({ note: e.target.value })} /></label>{err}
    </LifeDialog>}
    {dlg?.kind === 'lessons' && (() => { const c = courses.find(x => x.id === s('courseId')); return <LifeDialog title={`Bài học · ${s('title')}`} onClose={close} className="habits-sheet" scrollBody footer={<Footer onCancel={close} saveLabel="Thêm các bài" onSave={() => { const lines = s('text').split(/\r?\n/).map(x => x.trim()).filter(Boolean).slice(0, 100); if (!lines.length) { set({ error: 'Gõ tên bài, mỗi dòng một bài.' }); return; } const start = c?.total ?? 0; if (L(lines.map((title, i) => lessonChange(null, { courseId: s('courseId'), title: title.slice(0, 120), order: start + i + 1, doneOn: null })), `Đã thêm ${lines.length} bài.`)) set({ text: '' }); }} />}>
      <ul className="records-plain">{c?.lessons.map(l => <li key={l.id}><button type="button" className="dose-row" aria-pressed={!!l.data.doneOn} onClick={() => L([lessonChange(l.id, { ...l.data, doneOn: l.data.doneOn ? null : today })], l.data.doneOn ? 'Đã bỏ dấu.' : `Xong ${l.data.title}.`)}><span className="dose-box">{l.data.doneOn && <Check size={16} aria-hidden="true" />}</span><span><strong>{l.data.title}</strong>{l.data.doneOn && <small>{shortDate(l.data.doneOn)}</small>}</span></button></li>)}</ul>
      <label>Thêm bài (mỗi dòng một bài)<textarea rows={4} value={s('text')} placeholder={'Unit 1: Family\nUnit 2: Work'} onChange={e => set({ text: e.target.value })} /></label>{err}
    </LifeDialog>; })()}
    {dlg?.kind === 'deck' && <LifeDialog title={dlg.id ? s('name') : 'Bộ thẻ mới'} onClose={close} className="habits-sheet" scrollBody footer={<Footer onCancel={close} onDelete={dlg.id ? () => { if (L(deleteDeck(learning.items, String(dlg.id)), 'Đã xoá bộ thẻ.')) close(); } : undefined} onSave={() => { const name = s('name').trim(), cards = parseCards(s('text')); if (!name) { set({ error: 'Đặt tên bộ thẻ.' }); return; } if (s('text').trim() && !cards.length) { set({ error: 'Mỗi dòng: mặt trước | mặt sau.' }); return; } const deck = deckChange(dlg.id as string | null, { name, note: s('note').trim() }); if (L([deck, ...cards.map(c => newCard(deck.id, c.front, c.back, today))], cards.length ? `Đã thêm ${cards.length} thẻ.` : 'Đã lưu bộ thẻ.')) close(); }} />}>
      <label>Tên bộ thẻ<input maxLength={60} value={s('name')} placeholder="Từ vựng tiếng Anh" onChange={e => set({ name: e.target.value })} /></label>
      {Boolean(dlg.id) && <p className="life-caption">{cardsOf(learning.items, String(dlg.id)).length} thẻ trong bộ.</p>}
      <label>Thêm thẻ (mỗi dòng: mặt trước | mặt sau)<textarea rows={5} value={s('text')} placeholder={'apple | quả táo\nborrow | mượn'} onChange={e => set({ text: e.target.value })} /></label>
      {s('text').trim() && <p className="life-caption">Đọc được {parseCards(s('text')).length} thẻ.</p>}{err}
    </LifeDialog>}
    {review && <LifeDialog title={card ? `Ôn thẻ · còn ${queue.length}` : 'Ôn xong'} onClose={() => setReview(null)} className="habits-sheet flash-sheet" footer={card ? (review.turns % 2 === 1 ? <div className="flash-grades">{([['again', 'Quên'], ['hard', 'Khó'], ['good', 'Nhớ'], ['easy', 'Dễ']] as const).map(([g, label]) => <button type="button" key={g} data-grade={g} onClick={() => { L([reviewCard(card.id, card.data, g, today)], ''); setReview({ ...review, turns: 0, done: review.done + 1 }); }}>{label}</button>)}</div> : <button type="button" className="life-primary full" onClick={() => setReview({ ...review, turns: review.turns + 1 })}>Xem mặt sau</button>) : <button type="button" className="life-primary full" onClick={() => setReview(null)}>Xong</button>}>
      {card ? <FlipCard key={`${card.id}:${review.done}`} turns={review.turns} eyebrow={decks.find(d => d.id === card.data.deckId)?.deck.name ?? 'Thẻ ghi nhớ'} front={card.data.front} back={card.data.back} onFlip={() => setReview({ ...review, turns: review.turns + 1 })} /> : <p className="flash-done">Đã ôn {review.done} thẻ. Hẹn gặp lại các thẻ vào ngày đến lượt.</p>}
    </LifeDialog>}
    {dlg?.kind === 'goal' && <LifeDialog title={dlg.id ? 'Sửa mục tiêu' : 'Mục tiêu'} onClose={close} className="habits-sheet" scrollBody footer={<Footer onCancel={close} onDelete={dlg.id ? () => { if (G(deleteGoal(goals.items, String(dlg.id)), 'Đã xoá mục tiêu.')) close(); } : undefined} onSave={() => { const title = s('title').trim(), target = s('target') ? num(s('target')) : null, current = num(String(dlg.current ?? 0)) ?? 0; if (!title || (s('target') && !target)) { set({ error: 'Nhập mục tiêu; con số đích lớn hơn 0.' }); return; } if (G([goalChange(dlg.id as string | null, { title, detail: s('detail').trim(), unit: s('unit').trim(), target, current, deadline: s('deadline') || null, done: Boolean(dlg.done) || (target !== null && current >= target), archived: false } as Goal)], dlg.id ? 'Đã lưu.' : `Đã thêm mục tiêu.`)) close(); }} />}>
      <label>Mục tiêu<input maxLength={100} value={s('title')} placeholder="Đọc 12 cuốn sách năm nay" onChange={e => set({ title: e.target.value })} /></label>
      <div className="records-two"><label>Con số đích<input inputMode="decimal" value={s('target')} placeholder="12" onChange={e => set({ target: e.target.value })} /></label><label>Đơn vị<input maxLength={20} value={s('unit')} placeholder="cuốn" onChange={e => set({ unit: e.target.value })} /></label></div>
      <div className="records-two"><label>Đang có<input inputMode="decimal" value={s('current')} onChange={e => set({ current: e.target.value })} /></label><label>Hạn<input type="date" value={s('deadline')} onChange={e => set({ deadline: e.target.value })} /></label></div>
      <label>Vì sao muốn đạt<input maxLength={400} value={s('detail')} onChange={e => set({ detail: e.target.value })} /></label>{err}
    </LifeDialog>}
    {dlg?.kind === 'progress' && (() => { const g = dlg.goal as ReturnType<typeof goalViews>[number]; return <LifeDialog title={g.goal.title} onClose={close} className="habits-sheet" footer={<Footer onCancel={close} onSave={() => { const v = num(s('value')); if (v === null) { set({ error: 'Nhập con số hiện tại.' }); return; } if (G(updateGoal(g.id, g.goal, v, today), g.goal.target !== null && v >= g.goal.target ? `Chúc mừng: đã đạt ${g.goal.title}!` : 'Đã cập nhật tiến độ.')) close(); }} />}>
      <label>Hiện có ({g.goal.unit || 'số'})<input inputMode="decimal" value={s('value')} onChange={e => set({ value: e.target.value })} /></label>
      {g.history.length > 0 && <p className="life-caption">Các lần cập nhật: {g.history.slice(-5).map(h => `${shortDate(h.day)}: ${fmt(h.value)}`).join(' · ')}</p>}{err}
    </LifeDialog>; })()}
    {dlg?.kind === 'challenge' && <LifeDialog title={dlg.id ? 'Sửa thử thách' : 'Thử thách mới'} onClose={close} className="habits-sheet" footer={<Footer onCancel={close} onDelete={dlg.id ? () => { if (G([{ id: String(dlg.id), deleted: true }], 'Đã xoá thử thách.')) close(); } : undefined} onSave={() => { const title = s('title').trim(), days = Number(dlg.days); if (!title || !s('startDate')) { set({ error: 'Nhập tên và ngày bắt đầu.' }); return; } const checkins = (dlg.checkins as string[]).filter(d => d >= s('startDate')); if (G([challengeChange(dlg.id as string | null, { title, why: s('why').trim(), days, startDate: s('startDate'), checkins, status: dlg.status as 'active' })], dlg.id ? 'Đã lưu.' : `Bắt đầu: ${title}.`)) close(); }} />}>
      <label>Làm gì mỗi ngày<input maxLength={80} value={s('title')} onChange={e => set({ title: e.target.value })} /></label>
      <div className="records-two"><label>Trong<select value={String(dlg.days)} onChange={e => set({ days: Number(e.target.value) })}>{[7, 14, 21, 30, 60, 100].map(n => <option key={n} value={n}>{n} ngày</option>)}</select></label><label>Bắt đầu<input type="date" value={s('startDate')} onChange={e => set({ startDate: e.target.value })} /></label></div>
      <label>Vì sao (tuỳ chọn)<input maxLength={200} value={s('why')} placeholder="Để ngủ ngon hơn…" onChange={e => set({ why: e.target.value })} /></label>
      {Boolean(dlg.id) && dlg.status === 'active' && <label className="commit-check"><input type="checkbox" onChange={e => set({ status: e.target.checked ? 'stopped' : 'active' })} />Dừng thử thách này</label>}{err}
    </LifeDialog>}
    {dlg?.kind === 'bucket' && <LifeDialog title={dlg.id ? 'Điều muốn trải nghiệm' : 'Thêm điều muốn làm'} onClose={close} className="habits-sheet" scrollBody footer={<Footer onCancel={close} onDelete={dlg.id ? () => { if (G([{ id: String(dlg.id), deleted: true }], 'Đã xoá.')) close(); } : undefined} onSave={() => { const title = s('title').trim(), cost = s('cost') ? amountOf(s('cost')) : null; if (!title || (s('cost') && cost === null)) { set({ error: 'Nhập tên; chi phí như 5tr.' }); return; } if (G([bucketChange(dlg.id as string | null, { title, category: s('category').trim(), cost, note: s('note').trim(), doneOn: s('doneOn') || null, reflection: s('reflection').trim() })], s('doneOn') ? `Tuyệt: ${title}!` : 'Đã lưu.')) close(); }} />}>
      <label>Điều muốn làm<input maxLength={100} value={s('title')} placeholder="Ngắm bình minh ở Đà Lạt" onChange={e => set({ title: e.target.value })} /></label>
      <div className="records-two"><label>Nhóm<input maxLength={40} value={s('category')} placeholder="Du lịch" onChange={e => set({ category: e.target.value })} /></label><label>Ước tính<input inputMode="decimal" value={s('cost')} placeholder="5tr" onChange={e => set({ cost: e.target.value })} /></label></div>
      <label>Ghi chú<input maxLength={300} value={s('note')} onChange={e => set({ note: e.target.value })} /></label>
      <label>Đã làm ngày<input type="date" max={today} value={s('doneOn')} onChange={e => set({ doneOn: e.target.value })} /></label>
      {s('doneOn') && <label>Một dòng cảm nhận<input maxLength={300} value={s('reflection')} onChange={e => set({ reflection: e.target.value })} /></label>}{err}
    </LifeDialog>}
  </div>;
}

// Hôm nay: cards to review, today's challenge ticks, the book in progress.
// Góc Học & mục tiêu trên Hôm nay: dùng chung cho thẻ đứng riêng và ô trong lưới bento.
export function useGrowthTodayTile(today: string, onOpen: () => void): TodayTile | null {
  const learning = useLifeSpace('learning'), goals = useLifeSpace('goals');
  const view = useMemo(() => ({ due: dueCards(learning.items, null, today).length, reading: bookViews(learning.items).find(b => b.book.status === 'reading') ?? null, challenges: challengeViews(goals.items, today).filter(c => c.challenge.status === 'active' && c.started && !c.over) }), [learning.items, goals.items, today]);
  const [notice, setNotice] = useState('');
  if (!learning.ready || !goals.ready || (!view.due && !view.challenges.length && !view.reading)) return null;
  const left = view.challenges.filter(c => !c.checkedToday).length;
  return {
    id: 'growth', className: 'growth-today', title: 'Học & mục tiêu', short: 'Học & mục tiêu', icon: GraduationCap, colors: ['#FFC94D', '#FF8A1F'],
    line: [view.due ? `${view.due} thẻ cần ôn` : '', view.challenges.length ? (left ? `${left} thử thách chưa điểm danh` : 'Đã điểm danh thử thách') : '', !view.due && !view.challenges.length && view.reading ? `Đang đọc ${view.reading.book.title}` : ''].filter(Boolean).join(' · '),
    body: <>
    <ul>{view.challenges.map(c => <li key={c.id}><button type="button" className="dose-row" aria-pressed={c.checkedToday} onClick={() => { const r = goals.apply([toggleCheckin(c.id, c.challenge, today)]); setNotice(r.ok ? '' : r.reason); }}><span className="dose-box">{c.checkedToday && <Check size={16} aria-hidden="true" />}</span><span><strong>{c.challenge.title}</strong><small>Ngày {c.dayNo}/{c.challenge.days}</small></span></button></li>)}
      {view.due > 0 && <li><button type="button" className="health-today-visit" onClick={onOpen}><Layers size={16} aria-hidden="true" /><span><strong>{view.due} thẻ cần ôn</strong><small>Vài phút là xong</small></span></button></li>}
      {view.reading && <li><button type="button" className="health-today-visit" onClick={onOpen}><BookOpen size={16} aria-hidden="true" /><span><strong>{view.reading.book.title}</strong><small>{view.reading.progress !== null ? `Đã đọc ${view.reading.progress}%` : 'Đang đọc'}</small></span></button></li>}</ul>
    {notice && <p className="habits-error" role="alert">{notice}</p>}
    </>,
    openLabel: 'Mở Học & mục tiêu', onOpen,
  };
}
export function GrowthTodayCard({ today, onOpen }: { today: string; onOpen: () => void }) {
  const tile = useGrowthTodayTile(today, onOpen);
  return tile ? <TodayTileCard tile={tile} /> : null;
}
