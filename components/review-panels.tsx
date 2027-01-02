'use client';
// Phần “Nhìn lại”: nghi thức bốn bước đầu tháng và nhìn lại cả năm (số liệu, đoạn tóm tắt, năm bước khép lại năm, bản in).
// Phép tính ở lib/review.ts; màu, hình và câu chữ của từng bước, từng tấm số liệu ở lib/memory-look.ts.
import { useMemo, useState, type ReactNode } from 'react';
import { ArrowUpRight, BookOpen, Check, Copy, Printer } from 'lucide-react';
import { useCoachBooks } from './coach-card';
import { HabitArticlePanel } from './habit-parts';
import { ArticleLink } from './life-article';
import { Art, ArtTile, Chips, Close, Cover, Field, Head, Panel, Progress, Row, Title, order, type Desk } from './memory-parts';
import { printYear } from './memory-print';
import { useLifeSpace } from './use-life-space';
import { useMoneyBook } from './use-money-book';
import { useMealWater } from './wellness-panel';
import { KIND_LABELS } from '../lib/calm';
import { vnd } from '../lib/ledger';
import { YEAR_END_ROOMS } from '../lib/life-spaces';
import { tagOf } from '../lib/memories';
import { TAG_LOOK, hoursText, lower, memoryRows, monthSteps, shortMoney, units, yearCards, yearSteps, yearbookSrc, type MonthStep, type YearCard, type YearDetail } from '../lib/memory-look';
import { currentPeriod, periodReport, previousPeriod, reportHtml, type PeriodType } from '../lib/print-report';
import { YEAR_END_ROOM_ITEMS, monthlyRitual, ritualChange, ritualCheck, yearEndCheck, yearEndGuide, yearEndToggleClean, yearReview, yearStory, type YearReview } from '../lib/review';

export type OpenApp = (app: string, view?: string) => void;
type PartProps = { desk: Desk; onOpenApp?: OpenApp };
const num = (n: number) => n.toLocaleString('vi-VN');
const monthNo = (month: string) => Number(month.slice(5, 7));
/** Nút sang trang khác của app: đóng bảng rồi mở đúng mục. */
const Go = ({ children, app, view, onOpenApp, main = false }: { children: ReactNode; app: string; view: string; onOpenApp?: OpenApp; main?: boolean }) => onOpenApp ? <button type="button" className={main ? 'tq-main' : 'tq-soft'} onClick={() => onOpenApp(app, view)}>{children}{main && <ArrowUpRight size={18} strokeWidth={2.4} aria-hidden="true" />}</button> : null;
const Figures = ({ rows }: { rows: readonly [string, string][] }) => <dl className="hk-four">{rows.map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{units(value)}</dd></div>)}</dl>;

export function ReviewPart({ view, onView, ...props }: PartProps & { view: 'month' | 'year'; onView: (view: 'month' | 'year') => void }) {
  return <>
    <Head note={view === 'month' ? 'Mười phút đầu tháng' : 'Từ dữ liệu bạn đã ghi'} title="Nhìn lại" side={<div className="tq-switch hk-plain-switch" role="group" aria-label="Nhìn lại theo"><button type="button" aria-pressed={view === 'month'} onClick={() => onView('month')}>Đầu tháng</button><button type="button" aria-pressed={view === 'year'} onClick={() => onView('year')}>Cả năm</button></div>} />
    {view === 'month' ? <MonthPart {...props} /> : <YearPart {...props} />}
  </>;
}

// ---------------------------------------------------------------- Đầu tháng
function MonthPart({ desk, onOpenApp }: PartProps) {
  const { items, today } = desk, money = useMoneyBook(), habits = useLifeSpace('habits'), month = today.slice(0, 7), [open, setOpen] = useState<MonthStep['key'] | null>(null);
  const r = useMemo(() => monthlyRitual({ money: money.items, habits: habits.items, reflect: items }, month, today), [money.items, habits.items, items, month, today]);
  if (!money.ready || !habits.ready) return <p role="status">Đang mở…</p>;
  const steps = monthSteps(r), at = steps.findIndex(step => step.key === open);
  return <>
    <section className="hk-hero" data-tone="violet"><div><span className="tq-tag">{units(`${r.done} trên 4 bước`)}</span><h3>Đầu tháng {monthNo(month)}</h3><p>{r.done === 4 ? 'Xong nghi thức tháng này.' : 'Mười phút: nhìn lại, ngân sách, hoá đơn, một trọng tâm.'}</p><span className="hk-dashes" role="img" aria-label={`${r.done} trên 4 bước đã xong`}>{steps.map(step => <i key={step.key} data-on={step.done || undefined} />)}</span></div><span className="hk-hero-art" aria-hidden="true"><Art name="calendar" size={172} /></span></section>
    <ul className="tq-list" aria-label="Bốn bước đầu tháng">{steps.map((step, i) => <Row key={step.key} i={i} done={step.done} picture={<ArtTile name={step.art} tone={step.tone} />} title={step.title} note={step.note} side={<span className="hk-tick" role="img" aria-label={step.done ? 'Đã xong' : `Bước ${i + 1}`}>{step.done ? <Check size={17} strokeWidth={3} aria-hidden="true" /> : i + 1}</span>} onClick={() => setOpen(step.key)} />)}</ul>
    {r.pastFocus.length > 0 && <section aria-labelledby="hk-focus"><Title id="hk-focus">Trọng tâm các tháng trước</Title><ul className="hk-focuses">{r.pastFocus.map((p, i) => <li key={p.month} data-tone={(['pink', 'blue', 'yellow'] as const)[i % 3]}><small>Tháng {monthNo(p.month)}{p.month.slice(0, 4) !== month.slice(0, 4) && `/${p.month.slice(0, 4)}`}</small><strong>{p.focus}</strong></li>)}</ul></section>}
    <ArticleLink id="dau-thang" Panel={HabitArticlePanel} />
    {open && <StepPanel key={open} step={steps[at]!} at={at} r={r} desk={desk} onOpenApp={onOpenApp} onClose={() => setOpen(null)} />}
  </>;
}
const MARK = { review: ['Đã xem', 'Đã nhìn lại tháng trước.'], budget: ['Đã kiểm tra', 'Đã kiểm tra ngân sách.'], bills: ['Đã rà', 'Đã rà hoá đơn.'] } as const;
const DOOR = { review: ['Mở sổ thu chi', 'ledger'], budget: ['Mở ngân sách', 'budget'], bills: ['Mở hoá đơn', 'bill'] } as const;
function StepPanel({ step, at, r, desk, onOpenApp, onClose }: PartProps & { step: MonthStep; at: number; r: ReturnType<typeof monthlyRitual>; onClose: () => void }) {
  const { key, done } = step, [focus, setFocus] = useState(r.ritual.focus), { prev } = r;
  const mark = () => { if (key !== 'focus' && desk.apply([ritualCheck(desk.items, r.month, key)], MARK[key][1])) onClose(); };
  const footer = key === 'focus' ? <><Close onClick={onClose}>Huỷ</Close><button type="button" className="tq-main" onClick={() => { if (desk.apply([ritualChange(r.month, { ...r.ritual, focus: focus.trim() })], 'Đã lưu trọng tâm tháng.')) onClose(); }}>Lưu trọng tâm</button></>
    : <><Go app="money" view={DOOR[key][1]} onOpenApp={onOpenApp}>{DOOR[key][0]}</Go>{done ? <button type="button" className="tq-main" onClick={onClose}>Đóng</button> : <button type="button" className="tq-main" onClick={mark}><Check size={19} strokeWidth={2.8} aria-hidden="true" />{MARK[key][0]}</button>}</>;
  return <Panel title={step.title} tone={step.tone} cover={{ tag: `Bước ${at + 1} trên 4`, note: done ? 'Đã xong' : undefined, art: <Art name={step.art} size={116} /> }} className="hk-form" onClose={onClose} footer={footer}>
    {key === 'review' && (prev.hasData ? <><Figures rows={[['Thu', shortMoney(prev.income)], ['Chi', shortMoney(prev.spent)], [prev.balance >= 0 ? 'Còn lại' : 'Hụt', shortMoney(Math.abs(prev.balance))], ['Điểm danh', `${num(prev.checkins)} lần`]]} />{prev.top && <p className="tq-say">Chi nhiều nhất cho {lower(prev.top.category)}, {vnd(prev.top.spent)}.</p>}</> : <p className="tq-say">Tháng trước chưa có dữ liệu thu chi hay điểm danh.</p>)}
    {key === 'budget' && (r.budgets.length ? <ul className="hk-limits">{r.budgets.map(b => <li key={b.category}><p><strong>{b.category}</strong><small>{vnd(b.spent)} trên {vnd(b.limit)}{b.over && ', đã vượt'}</small></p><Progress percent={Math.max(2, b.spent / b.limit * 100)} tone={b.over ? 'coral' : 'mint'} /></li>)}</ul> : <p className="tq-say">Chưa đặt hạn mức cho nhóm chi nào. Đặt cho một nhóm bạn hay vượt nhất là đủ.</p>)}
    {key === 'bills' && (r.bills.length ? <><ul className="hk-bills">{r.bills.map(b => <li key={b.id}><span><strong>{b.name}</strong><small>Hạn ngày {b.dueDay}</small></span><b>{vnd(b.amount)}</b><em data-state={b.paid ? 'paid' : b.late ? 'late' : undefined}>{b.paid ? 'Đã trả' : b.late ? 'Trễ' : 'Chưa trả'}</em></li>)}</ul><p className="tq-say">Tổng {vnd(r.billsTotal)}, {r.unpaid ? `${r.unpaid} hoá đơn chưa trả` : 'đã trả hết'}.</p></> : <p className="tq-say">Chưa có hoá đơn định kỳ nào trong Ví.</p>)}
    {key === 'focus' && <><Field label="Tháng này mình muốn tập trung vào"><textarea rows={2} maxLength={300} value={focus} placeholder="Nấu ăn ở nhà 5 ngày mỗi tuần" onChange={event => setFocus(event.target.value)} /></Field><p className="tq-note">Một điều thôi, đủ nhỏ để cả tháng vẫn nhớ.</p></>}
  </Panel>;
}

// ---------------------------------------------------------------- Cả năm
type YearSheet = { kind: 'story' } | { kind: 'reports' } | { kind: 'step'; at: number } | { kind: 'detail'; detail: YearDetail };
function YearPart({ desk, onOpenApp }: PartProps) {
  const { items, today, notify } = desk, habits = useLifeSpace('habits'), money = useMoneyBook(), learning = useLifeSpace('learning'), goals = useLifeSpace('goals'), health = useLifeSpace('health'), mood = useLifeSpace('mood'), kitchen = useLifeSpace('kitchen'), evening = useLifeSpace('evening'), water = useMealWater(), all = useCoachBooks();
  const thisYear = today.slice(0, 4), lastYear = String(Number(thisYear) - 1), [year, setYear] = useState(today.slice(5, 7) === '01' ? lastYear : thisYear), other = year === thisYear ? lastYear : thisYear, [sheet, setSheet] = useState<YearSheet | null>(null), close = () => setSheet(null);
  const r = useMemo(() => yearReview({ habits: habits.items, money: money.items, learning: learning.items, goals: goals.items, health: health.items, reflect: items, mood: mood.items, kitchen: kitchen.items, water: water.rows, waterGoal: water.goal }, year), [habits.items, money.items, learning.items, goals.items, health.items, items, mood.items, kitchen.items, water.rows, water.goal, year]);
  const guide = useMemo(() => yearEndGuide({ reflect: items, goals: goals.items }, year), [items, goals.items, year]);
  if (![habits, money, learning, goals, health, mood, kitchen, evening].every(s => s.ready) || !water.ready) return <p role="status">Đang mở…</p>;
  const cards = yearCards(r), steps = yearSteps(guide), story = () => setSheet({ kind: 'story' });
  const check: Check = (key, done) => guide.state.checks[key] || desk.apply([yearEndCheck(items, year, key)], done);
  const inYear = (list: readonly { kind: string; day: string | null }[], kind: string) => list.some(i => i.kind === kind && !!i.day?.startsWith(year + '-')), written = inYear(evening.items, 'entry') || inYear(mood.items, 'entry') || inYear(health.items, 'dream') || items.some(i => i.kind === 'memory');
  const report = (type: PeriodType, period: string) => {
    const url = URL.createObjectURL(new Blob([reportHtml(periodReport({ ...all.books, reflect: items }, type, period, today), today)], { type: 'text/html;charset=utf-8' }));
    if (!window.open(url, '_blank')) { const a = document.createElement('a'); a.href = url; a.download = `bao-cao-${period}.html`; a.click(); notify('Đã tải báo cáo. Mở tệp rồi bấm In hoặc lưu PDF.'); }
    setTimeout(() => URL.revokeObjectURL(url), 60_000);
  };
  return <>
    <section className="hk-hero hk-hero-book" data-tone="sun"><div><span className="tq-tag">Nhìn lại năm {year}</span><h3>{r.activeDays ? units(`${num(r.activeDays)} ngày chăm cho mình`) : r.hasData ? 'Một năm của bạn' : 'Năm này chưa ghi gì nhiều'}</h3><p>{r.bestMonth ? `Nhiều nhất là tháng ${monthNo(r.bestMonth.month)}, ${units(`${r.bestMonth.checkins} lần`)} điểm danh.` : 'Ghi dần thói quen, thu chi và ký ức, cuối năm đọc lại ở đây.'}</p>
      {r.hasData && <button type="button" className="tq-main" onClick={story}><BookOpen size={18} strokeWidth={2.3} aria-hidden="true" />Đọc lại</button>}</div>
      <span className="hk-hero-art" aria-hidden="true"><img key={year} src={yearbookSrc(year)} width={172} height={172} alt="" draggable={false} decoding="async" /></span><button type="button" className="hk-other-year" onClick={() => setYear(other)}>Xem {other}</button></section>
    {cards.length > 0 && <ul className="hk-figures" aria-label={`Năm ${year} bằng con số`} key={year}>{cards.map((card, i) => <li key={card.key} style={order(Math.min(i, 8))}><Figure card={card} onOpen={card.detail && (() => setSheet({ kind: 'detail', detail: card.detail! }))} /></li>)}</ul>}
    <section aria-labelledby="hk-close"><Title id="hk-close" side={<span className="hk-aside">{guide.pct}%</span>}>Khép lại năm {year}</Title>
      <ul className="tq-list">{steps.map((step, i) => <Row key={step.key} i={i} done={step.progress === 1} picture={<ArtTile name={step.art} tone={step.tone} />} title={step.title} note={step.note} side={<span className="hk-round-bar" style={{ ['--k' as string]: Math.round(step.progress * 100) }} role="img" aria-label={`${Math.round(step.progress * 100)}%`}><b>{step.progress === 1 ? <Check size={16} strokeWidth={3} aria-hidden="true" /> : `${Math.round(step.progress * 100)}%`}</b></span>} onClick={() => setSheet({ kind: 'step', at: i })} />)}</ul></section>
    <ul className="tq-list" aria-label="Đọc lại và in">
      {r.hasData && <Row picture={<ArtTile name="journal" tone="violet" />} title={`Năm ${year} của tôi`} note="Đoạn tóm tắt để đọc hoặc chép lại" onClick={story} />}
      {written && <Row i={1} picture={<ArtTile name="book" tone="green" />} title={`Nhật ký năm ${year} để in`} note="Nhật ký, ký ức, quyết định theo từng tháng" onClick={() => printYear(year, { evening: evening.items, mood: mood.items, reflect: items, health: health.items }, today, notify)} />}
      <Row i={2} picture={<ArtTile name="papers" tone="blue" />} title="Báo cáo để in" note="Tháng, quý hoặc cả năm" onClick={() => setSheet({ kind: 'reports' })} /></ul>
    <ArticleLink id="nhin-lai-nam" Panel={HabitArticlePanel} />
    <p className="tq-note">Mọi con số tính từ dữ liệu bạn đã ghi, không ước đoán.</p>

    {sheet?.kind === 'story' && <StoryPanel r={r} read={!!guide.state.checks.story} notify={notify} onRead={() => check('story', 'Đã đọc lại năm của mình.')} onCopied={() => check('story', 'Đã chép đoạn tóm tắt.')} onClose={close} />}
    {sheet?.kind === 'reports' && <Panel title="Báo cáo để in" picture={<ArtTile name="papers" tone="blue" large />} onClose={close} footer={<Close onClick={close} />}><ul className="tq-list">{([['month', currentPeriod('month', today), 'Tháng này'], ['month', previousPeriod('month', currentPeriod('month', today)), 'Tháng trước'], ['quarter', currentPeriod('quarter', today), 'Quý này'], ['year', year, `Năm ${year}`]] as [PeriodType, string, string][]).map(([type, period, label], i) => <li key={label} className="tq-row" style={order(i)}><button type="button" className="tq-idea hk-short" disabled={!all.ready} onClick={() => report(type, period)}><span><strong>{label}</strong></span><Printer size={20} strokeWidth={2.1} aria-hidden="true" /></button></li>)}</ul><p className="tq-note">Mở một trang báo cáo gọn để in hoặc lưu PDF. Báo cáo tạo ngay trên máy, không gửi đi đâu.</p></Panel>}
    {sheet?.kind === 'detail' && <DetailPanel detail={sheet.detail} r={r} card={cards.find(c => c.detail === sheet.detail)!} desk={desk} onClose={close} />}
    {sheet?.kind === 'step' && <YearStepPanel at={sheet.at} step={steps[sheet.at]!} guide={guide} r={r} desk={desk} check={check} onOpenApp={onOpenApp} onStory={story} onClose={close} />}
  </>;
}
const Figure = ({ card, onOpen }: { card: YearCard; onOpen?: () => void }) => { const inside = <><i data-tone={card.tone} aria-hidden="true"><Art name={card.art} size={112} /></i><strong data-long={card.value.length + card.unit.length > 9 || undefined}>{card.value}<em>{card.unit}</em></strong><small>{card.label}</small></>; return onOpen ? <button type="button" className="hk-figure" onClick={onOpen}>{inside}</button> : <div className="hk-figure">{inside}</div>; };

function StoryPanel({ r, read, notify, onRead, onCopied, onClose }: { r: YearReview; read: boolean; notify: Desk['notify']; onRead: () => void; onCopied: () => void; onClose: () => void }) {
  const story = yearStory(r), copy = () => { const fail = () => notify('Chưa chép được, bạn có thể chọn và chép tay.'), done = () => { if (read) notify('Đã chép đoạn tóm tắt.'); else onCopied(); }; if (navigator.clipboard) navigator.clipboard.writeText(story).then(done, fail); else fail(); };
  return <Panel title={`Năm ${r.year} của tôi`} tone="sun" cover={{ tag: read ? 'Đã đọc lại' : 'Đọc lại', note: r.memory ? units(`${r.memory.total} ký ức`) + ' của năm' : undefined, art: <img src={yearbookSrc(r.year)} alt="" width={116} height={116} draggable={false} /> }} onClose={onClose} footer={<><button type="button" className="tq-soft" onClick={copy}><Copy size={17} strokeWidth={2.4} aria-hidden="true" />Chép</button>{read ? <button type="button" className="tq-main" onClick={onClose}>Đóng</button> : <button type="button" className="tq-main" onClick={() => { onRead(); onClose(); }}><Check size={19} strokeWidth={2.8} aria-hidden="true" />Đã đọc lại</button>}</>}>
    <ul className="hk-story-lines">{story.split('\n').slice(1).map(line => <li key={line}>{units(line.replace(/^• /, ''))}</li>)}</ul>
  </Panel>;
}

/** Cột theo 12 tháng; chạm một tháng để xem con số của tháng đó. */
function Months({ months, series, say }: { months: YearReview['months']; series: readonly { tone: 'mint' | 'coral' | 'violet'; of: (m: YearReview['months'][number]) => number }[]; say: (m: YearReview['months'][number]) => string }) {
  const filled = months.findLastIndex(m => series.some(s => s.of(m) > 0)), [at, setAt] = useState(Math.max(0, filled)), peak = Math.max(1, ...months.flatMap(m => series.map(s => s.of(m))));
  return <section className="tq-box hk-months"><p aria-live="polite"><strong>Tháng {at + 1}</strong>{units(say(months[at]!))}</p><ol>{months.map((m, i) => <li key={m.month}><button type="button" aria-pressed={at === i} aria-label={`Tháng ${i + 1}: ${say(m)}`} onClick={() => setAt(i)}><span>{series.map(s => <i key={s.tone} data-tone={s.tone} style={{ height: `${s.of(m) ? Math.max(4, Math.round(s.of(m) / peak * 100)) : 0}%`, ...order(i) }} />)}</span><small>{i + 1}</small></button></li>)}</ol></section>;
}
function DetailPanel({ detail, r, card, desk, onClose }: { detail: YearDetail; r: YearReview; card: YearCard; desk: Desk; onClose: () => void }) {
  const title = { days: 'Chăm cho mình', money: 'Thu chi cả năm', books: 'Sách và giờ đọc', calm: 'Góc Bình Yên', goals: 'Đã hoàn thành', memories: 'Ký ức của năm' }[detail];
  const featured = r.memory && memoryRows(desk.items).find(row => row.id === r.memory!.featured.id);
  return <Panel title={title} tone={card.tone} cover={{ tag: `Năm ${r.year}`, note: units(`${card.value} ${card.unit}`), art: <Art name={card.art} size={116} /> }} onClose={onClose} footer={detail === 'memories' ? <><Close onClick={onClose} /><button type="button" className="tq-main" onClick={() => desk.open({ kind: 'album', by: 'year', key: r.year })}>Mở album năm {r.year}</button></> : <Close onClick={onClose} />}>
    {detail === 'days' && <><Figures rows={[['Lần điểm danh', num(r.totalCheckins)], ['Ngày có điểm danh', num(r.activeDays)], ['Chuỗi dài nhất', `${num(r.bestStreak)} ngày`], ['Ngày trọn vẹn', num(r.perfectDays)]]} /><Months months={r.months} series={[{ tone: 'violet', of: m => m.checkins }]} say={m => `${num(m.checkins)} lần điểm danh`} /></>}
    {detail === 'money' && <><Figures rows={[['Tổng thu', shortMoney(r.totalIncome)], ['Tổng chi', shortMoney(r.totalSpent)], [r.balance >= 0 ? 'Còn lại' : 'Hụt', shortMoney(Math.abs(r.balance))], ['Chi nhiều nhất', r.topCategory?.category ?? 'Chưa có']]} /><Months months={r.months} series={[{ tone: 'mint', of: m => m.income }, { tone: 'coral', of: m => m.spent }]} say={m => `thu ${shortMoney(m.income)}, chi ${shortMoney(m.spent)}`} /><p className="hk-key"><span data-tone="mint">Thu</span><span data-tone="coral">Chi</span></p></>}
    {detail === 'books' && <>{r.readMinutes > 0 && <Figures rows={[['Ngồi đọc', hoursText(r.readMinutes)], ['Số trang', num(r.pagesRead)]]} />}{r.booksFinished.length > 0 ? <Names title="Sách đã đọc xong" list={r.booksFinished} /> : <p className="tq-say">Chưa có cuốn nào đọc xong trong năm.</p>}</>}
    {detail === 'goals' && <>{r.goalsDone.length > 0 && <Names title="Mục tiêu đạt được" list={r.goalsDone} />}{r.challengesDone.length > 0 && <Names title="Thử thách đã xong" list={r.challengesDone} />}</>}
    {detail === 'calm' && r.calm && <><Figures rows={[['Thời gian', `${num(r.calm.minutes)} phút`], ['Số phiên', num(r.calm.sessions)], ['Yên sau phiên', r.calm.avgPeace !== null ? `${String(r.calm.avgPeace).replace('.', ',')}/5` : 'Chưa chấm'], ['Yên nhất', `Tháng ${r.calm.bestMonth}`]]} /><p className="tq-say">{(['breath', 'meditation', 'guided', 'scene'] as const).filter(k => r.calm!.byKind[k]).map((k, i) => `${i ? lower(KIND_LABELS[k]) : KIND_LABELS[k]} ${r.calm!.byKind[k]} lần`).join(', ')}. Tháng {r.calm.bestMonth} bạn dành {units(`${r.calm.bestMonthMinutes} phút`)} cho Bình Yên.</p></>}
    {detail === 'memories' && r.memory && <><p className="tq-say">{units(`${r.memory.total} ký ức`)} của năm{r.memory.stage ? `, chặng ${lower(r.memory.stage)}${r.memory.age !== null ? ` (${units(`${r.memory.age} tuổi`)})` : ''}` : ''}: {r.memory.byTag.map(t => `${lower(t.label)} ${t.count}`).join(', ')}.</p>{featured && <section><h4 className="hk-sub">Nổi bật</h4><button type="button" className="hk-shot hk-featured" data-tone={TAG_LOOK[tagOf(featured.data)].tone} onClick={() => desk.open({ kind: 'memory', id: featured.id })}><Cover id={featured.id} data={featured.data} size={390} /><span><strong>{r.memory.featured.title}</strong><small>{r.memory.featured.why.charAt(0).toLocaleUpperCase('vi') + r.memory.featured.why.slice(1)}</small></span></button></section>}</>}
  </Panel>;
}
const Names = ({ title, list }: { title: string; list: readonly string[] }) => <section className="tq-box"><h4>{title}</h4><ul className="tq-tips">{list.map((name, i) => <li key={`${name}${i}`}>{name}</li>)}</ul></section>;

// ---------------------------------------------------------------- Năm bước khép lại năm
/** `done` để trống thì chỉ đánh dấu, không hiện lời báo: dấu tích trên bảng đã nói đủ. */
type Check = (key: Parameters<typeof yearEndCheck>[2], done?: string) => unknown;
function YearStepPanel({ at, step, guide, r, desk, check, onOpenApp, onStory, onClose }: PartProps & { at: number; step: ReturnType<typeof yearSteps>[number]; guide: ReturnType<typeof yearEndGuide>; r: YearReview; check: Check; onStory: () => void; onClose: () => void }) {
  const { checks, cleaning } = guide.state, [room, setRoom] = useState<typeof YEAR_END_ROOMS[number]>(() => YEAR_END_ROOMS.find(id => (cleaning[id] ?? []).filter(Boolean).length < 4) ?? YEAR_END_ROOMS[0]);
  const tick = (key: Parameters<Check>[0], title: string, note: string) => <Tick on={!!checks[key]} title={title} note={note} onClick={() => check(key)} />;
  const shut = <Close onClick={onClose} />;
  const footer = step.key === 'money' ? <>{shut}<Go app="money" view="budget" onOpenApp={onOpenApp} main>Mở Ví</Go></> : step.key === 'gifts' ? <>{shut}<Go app="people" view="gifts" onOpenApp={onOpenApp} main>Mở sổ quà</Go></> : step.key === 'vision' ? <>{shut}<Go app="growth" view="vision" onOpenApp={onOpenApp} main>Mở bảng tầm nhìn</Go></>
    : step.key === 'story' ? <>{shut}{r.hasData && <button type="button" className="tq-main" onClick={onStory}><BookOpen size={18} strokeWidth={2.3} aria-hidden="true" />Đọc năm {guide.year}</button>}</> : shut;
  return <Panel title={step.title} tone={step.tone} cover={{ tag: `Bước ${at + 1} trên 5`, note: step.note, art: <Art name={step.art} size={116} /> }} onClose={onClose} footer={footer}>
    {step.key === 'money' && <div className="hk-ticks">{tick('moneyReport', 'Xem thu chi cả năm', `Thu ${vnd(r.totalIncome)}, chi ${vnd(r.totalSpent)}`)}{tick('budgets', 'Rà lại ngân sách', 'Hạn mức nào hay vượt thì chỉnh cho năm mới')}</div>}
    {step.key === 'cleaning' && <><Chips label="Phòng">{YEAR_END_ROOMS.map(id => <button type="button" key={id} aria-pressed={room === id} onClick={() => setRoom(id)}>{YEAR_END_ROOM_ITEMS[id].label}<small>{(cleaning[id] ?? []).filter(Boolean).length}/4</small></button>)}</Chips><div className="hk-ticks">{YEAR_END_ROOM_ITEMS[room].items.map((label, i) => <Tick key={label} on={!!cleaning[room]?.[i]} title={label} undo onClick={() => desk.apply([yearEndToggleClean(desk.items, guide.year, room, i)])} />)}</div></>}
    {step.key === 'gifts' && <div className="hk-ticks">{tick('gifts', 'Rà quà tặng', 'Ai cần quà, quà nào đã mua')}{tick('dates', 'Rà ngày quan trọng', 'Giỗ, sinh nhật, ngày về quê')}</div>}
    {step.key === 'story' && <><p className="tq-say">Đọc đoạn “Năm {guide.year} của tôi”, rồi đánh dấu khi xong.</p><div className="hk-ticks">{tick('story', 'Đã đọc lại năm của mình', 'Có thể chép lại để giữ')}</div></>}
    {step.key === 'vision' && <p className="tq-say">{guide.hasMotto ? `Đã có câu cho năm ${guide.next}.` : `Viết một câu cho năm ${guide.next}.`} {guide.visionItems ? units(`Đã có ${guide.visionItems} trên 3 mục trên bảng tầm nhìn.`) : 'Đặt ba điều bạn muốn lên bảng tầm nhìn.'}</p>}
  </Panel>;
}
/** Việc đánh dấu xong; `undo` là việc bỏ dấu lại được (dọn nhà), việc khác chỉ đánh dấu một chiều. */
const Tick = ({ on, title, note, undo = false, onClick }: { on: boolean; title: string; note?: string; undo?: boolean; onClick: () => void }) => <button type="button" className="hk-check" aria-pressed={on} aria-disabled={on && !undo || undefined} onClick={onClick}><i aria-hidden="true"><Check size={16} strokeWidth={3} /></i><span><strong>{title}</strong>{note && <small>{note}</small>}</span></button>;
