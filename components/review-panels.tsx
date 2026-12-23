'use client';
import { YearJournalButton } from './memory-print';
import { KIND_LABELS } from '../lib/calm';
import { useMemo, useState, type ReactNode } from 'react';
import { CalendarCheck, Check, ChevronRight, Copy, Sparkles } from 'lucide-react';
import { useLifeSpace } from './use-life-space';
import { useMoneyBook } from './use-money-book';
import { useMealWater } from './wellness-panel';
import { YEAR_END_ROOMS, type LifeChange } from '../lib/life-spaces';
import { YEAR_END_ROOM_ITEMS, monthLabel, monthlyRitual, ritualChange, ritualCheck, yearEndCheck, yearEndGuide, yearEndToggleClean, yearReview, yearStory } from '../lib/review';
import { minutesText } from '../lib/growth-more';
import { vnd } from '../lib/ledger';
import { currentPeriod, periodReport, previousPeriod, reportHtml, type PeriodType } from '../lib/print-report';
import { useCoachBooks } from './coach-card';
import { ArticleLink } from './life-article';
import { Printer } from 'lucide-react';

export type OpenApp = (app: string, view?: string) => void;
type Space = ReturnType<typeof useLifeSpace>;
const fmt = (n: number) => n.toLocaleString('vi-VN');
const big = (n: number) => Math.abs(n) >= 1_000_000 ? `${(n / 1_000_000).toLocaleString('vi-VN', { maximumFractionDigits: 1 })} tr` : fmt(n);

function Step({ n, done, title, children }: { n: number; done: boolean; title: string; children: ReactNode }) {
  return <div className="ritual-step" data-done={done || undefined}><span className="ritual-num" aria-hidden="true">{done ? <Check size={14} /> : n}</span><div><h4>{title}</h4>{children}</div></div>;
}

// Nghi thức đầu tháng: bốn bước nhỏ cho tháng mới.
export function MonthRitualPanel({ reflect, today, notify, onOpenApp }: { reflect: Space; today: string; notify: (m: string) => void; onOpenApp?: OpenApp }) {
  const money = useMoneyBook(), habits = useLifeSpace('habits');
  const month = today.slice(0, 7);
  const r = useMemo(() => monthlyRitual({ money: money.items, habits: habits.items, reflect: reflect.items }, month, today), [money.items, habits.items, reflect.items, month, today]);
  const [focus, setFocus] = useState<string | null>(null);
  if (!money.ready || !habits.ready) return <p role="status">Đang mở…</p>;
  const apply = (changes: LifeChange[], done: string) => { const res = reflect.apply(changes); notify(res.ok ? done : res.reason); return res.ok; };
  const mark = (key: 'review' | 'budget' | 'bills', done: string) => { if (!r.steps[key]) apply([ritualCheck(reflect.items, month, key)], done); };
  return <section className="life-records" aria-label="Nghi thức đầu tháng">
    <div className="circle-summary"><CalendarCheck size={20} aria-hidden="true" /><span><strong>Đầu {monthLabel(month)} · {r.done}/4 bước</strong><small>{r.done === 4 ? 'Xong nghi thức tháng này. Tháng mới vững vàng!' : 'Mười phút đầu tháng: nhìn lại, kiểm tra ngân sách, rà hoá đơn và chọn một trọng tâm.'}</small></span></div>
    <i className="ledger-bar" data-limit><b style={{ width: r.pct + '%' }} /></i>
    <Step n={1} done={r.steps.review} title={`Nhìn lại ${monthLabel(r.prevMonth)}`}>
      {r.prev.hasData ? <ul className="ritual-figures"><li><small>Thu</small><b>{big(r.prev.income)}</b></li><li><small>Chi</small><b>{big(r.prev.spent)}</b></li><li><small>{r.prev.balance >= 0 ? 'Còn lại' : 'Hụt'}</small><b>{big(Math.abs(r.prev.balance))}</b></li><li><small>Điểm danh</small><b>{fmt(r.prev.checkins)}</b></li></ul> : <p className="life-caption">Tháng trước chưa có dữ liệu thu chi hay điểm danh.</p>}
      {r.prev.top && <p className="life-caption">Chi nhiều nhất: {r.prev.top.category} ({vnd(r.prev.top.spent)}).</p>}
      <div className="ritual-actions">{!r.steps.review && <button type="button" className="life-secondary" onClick={() => mark('review', 'Đã nhìn lại tháng trước.')}>Đã xem</button>}{onOpenApp && <button type="button" className="life-text-button" onClick={() => onOpenApp('money', 'ledger')}>Mở sổ thu chi<ChevronRight size={14} aria-hidden="true" /></button>}</div>
    </Step>
    <Step n={2} done={r.steps.budget} title="Ngân sách tháng này">
      {r.budgets.length ? <ul className="records-plain ritual-rows">{r.budgets.map(b => <li key={b.category}><span><strong>{b.category}</strong><small>Đã chi {vnd(b.spent)} / hạn mức {vnd(b.limit)}{b.over ? ' · vượt' : ''}</small></span></li>)}</ul> : <p className="life-caption">Chưa đặt hạn mức cho danh mục nào. Đặt cho một danh mục bạn hay vượt nhất là đủ.</p>}
      <div className="ritual-actions">{!r.steps.budget && <button type="button" className="life-secondary" onClick={() => mark('budget', 'Đã kiểm tra ngân sách.')}>Đã kiểm tra</button>}{onOpenApp && <button type="button" className="life-text-button" onClick={() => onOpenApp('money', 'budget')}>Mở ngân sách<ChevronRight size={14} aria-hidden="true" /></button>}</div>
    </Step>
    <Step n={3} done={r.steps.bills} title="Hoá đơn tháng này">
      {r.bills.length ? <><ul className="records-plain ritual-rows">{r.bills.map(b => <li key={b.id}><span><strong>{b.name}</strong><small>{vnd(b.amount)} · ngày {b.dueDay}</small></span><span className="due-chip" data-tone={b.paid ? 'done' : b.late ? 'late' : undefined}>{b.paid ? 'Đã trả' : b.late ? 'Trễ' : 'Chưa trả'}</span></li>)}</ul><p className="life-caption">Tổng {vnd(r.billsTotal)} · {r.unpaid} hoá đơn chưa trả.</p></> : <p className="life-caption">Chưa có hoá đơn định kỳ nào trong Ví.</p>}
      <div className="ritual-actions">{!r.steps.bills && <button type="button" className="life-secondary" onClick={() => mark('bills', 'Đã rà hoá đơn.')}>Đã rà</button>}{onOpenApp && <button type="button" className="life-text-button" onClick={() => onOpenApp('money', 'bill')}>Mở hoá đơn<ChevronRight size={14} aria-hidden="true" /></button>}</div>
    </Step>
    <Step n={4} done={r.steps.focus} title="Một trọng tâm cho tháng">
      {focus === null ? <button type="button" className="ritual-focus" onClick={() => setFocus(r.ritual.focus)}>{r.ritual.focus ? `“${r.ritual.focus}”` : 'Chạm để viết một điều muốn tập trung tháng này'}</button>
        : <><textarea className="ritual-input" rows={2} maxLength={300} aria-label="Trọng tâm tháng" value={focus} placeholder="Nấu ăn ở nhà 5 ngày mỗi tuần" onChange={e => setFocus(e.target.value)} /><div className="life-actions"><button type="button" className="life-secondary" onClick={() => setFocus(null)}>Huỷ</button><button type="button" className="life-primary" onClick={() => { if (apply([ritualChange(month, { ...r.ritual, focus: focus.trim() })], 'Đã lưu trọng tâm tháng.')) setFocus(null); }}>Lưu</button></div></>}
    </Step>
    <ArticleLink id="dau-thang" />
    {r.pastFocus.length > 0 && <><h3 className="records-subhead">Trọng tâm các tháng trước</h3><ul className="records-plain">{r.pastFocus.map(p => <li key={p.month}><span><strong>{monthLabel(p.month)}</strong><small>{p.focus}</small></span></li>)}</ul></>}
  </section>;
}

// Nhìn lại năm và hướng dẫn tổng kết cuối năm.
export function YearPanel({ reflect, today, notify, onOpenApp }: { reflect: Space; today: string; notify: (m: string) => void; onOpenApp?: OpenApp }) {
  const habits = useLifeSpace('habits'), money = useMoneyBook(), learning = useLifeSpace('learning'), goals = useLifeSpace('goals'), health = useLifeSpace('health'), mood = useLifeSpace('mood'), kitchen = useLifeSpace('kitchen');
  const water = useMealWater();
  const thisYear = today.slice(0, 4), lastYear = String(Number(thisYear) - 1);
  const [year, setYear] = useState(Number(today.slice(5, 7)) === 1 ? lastYear : thisYear);
  const [room, setRoom] = useState<typeof YEAR_END_ROOMS[number] | null>(null);
  const r = useMemo(() => yearReview({ habits: habits.items, money: money.items, learning: learning.items, goals: goals.items, health: health.items, reflect: reflect.items, mood: mood.items, kitchen: kitchen.items, water: water.rows, waterGoal: water.goal }, year), [habits.items, money.items, learning.items, goals.items, health.items, reflect.items, mood.items, kitchen.items, water.rows, water.goal, year]);
  const g = useMemo(() => yearEndGuide({ reflect: reflect.items, goals: goals.items }, year), [reflect.items, goals.items, year]);
  const all = useCoachBooks();
  const printReport = (type: PeriodType, period: string) => {
    const html = reportHtml(periodReport({ ...all.books, reflect: reflect.items }, type, period, today), today);
    const url = URL.createObjectURL(new Blob([html], { type: 'text/html;charset=utf-8' }));
    const w = window.open(url, '_blank');
    if (!w) { const a = document.createElement('a'); a.href = url; a.download = `bao-cao-${period}.html`; a.click(); notify('Đã tải báo cáo. Mở tệp rồi bấm In hoặc lưu PDF.'); }
    setTimeout(() => URL.revokeObjectURL(url), 60_000);
  };
  if (![habits, money, learning, goals, health, mood, kitchen].every(s => s.ready) || !water.ready) return <p role="status">Đang mở…</p>;
  const apply = (changes: LifeChange[], done: string) => { const res = reflect.apply(changes); notify(res.ok ? done : res.reason); return res.ok; };
  const check = (key: Parameters<typeof yearEndCheck>[2], done: string) => { if (!g.state.checks[key]) apply([yearEndCheck(reflect.items, year, key)], done); };
  const peak = Math.max(1, ...r.months.map(m => Math.max(m.spent, m.income)));
  const story = yearStory(r);
  const stats: [string, string][] = ([
    ['Lần điểm danh', fmt(r.totalCheckins)], ['Ngày có điểm danh', fmt(r.activeDays)], ['Chuỗi dài nhất', `${r.bestStreak} ngày`], ['Ngày hoàn hảo', fmt(r.perfectDays)],
    ['Tổng thu', big(r.totalIncome)], ['Tổng chi', big(r.totalSpent)], [r.balance >= 0 ? 'Còn lại' : 'Hụt', big(Math.abs(r.balance))], ['Chi nhiều nhất', r.topCategory?.category ?? '–'],
    ['Sách đọc xong', fmt(r.booksFinished.length)], ['Thời gian đọc', r.readMinutes ? minutesText(r.readMinutes) : '–'], ['Buổi tập', r.workouts ? `${r.workouts} · ${Math.round(r.workoutMinutes / 60)} giờ` : '–'], ['Giấc ngủ TB', r.avgSleep ? minutesText(r.avgSleep) : '–'],
    ['Mục tiêu đạt', fmt(r.goalsDone.length)], ['Thử thách xong', fmt(r.challengesDone.length)], ['Ngày đủ nước', fmt(r.waterGoalDays)], ['Ký ức của năm', fmt(r.memories)],
  ] as [string, string][]).filter(([, v]) => v !== '–' && v !== '0');
  return <section className="life-records" aria-label="Nhìn lại năm">
    <div className="life-chips" role="group" aria-label="Năm">{[thisYear, lastYear].map(y => <button type="button" key={y} aria-pressed={year === y} className={year === y ? 'selected' : ''} onClick={() => setYear(y)}>Năm {y}</button>)}</div>
    <div className="records-card print-card"><h3><Printer size={17} aria-hidden="true" />Báo cáo để in</h3><p className="life-caption">Mở một trang báo cáo gọn để in hoặc lưu PDF. Báo cáo tạo ngay trên máy, không gửi đi đâu.</p>
      <div className="life-chips">{([['month', currentPeriod('month', today), 'Tháng này'], ['month', previousPeriod('month', currentPeriod('month', today)), 'Tháng trước'], ['quarter', currentPeriod('quarter', today), 'Quý này'], ['year', year, `Năm ${year}`]] as [PeriodType, string, string][]).map(([type, period, label]) => <button type="button" key={label} disabled={!all.ready} onClick={() => printReport(type, period)}>{label}</button>)}</div></div>
    <div className="year-hero"><span className="habits-kicker">NHÌN LẠI NĂM {year}</span><h3>{r.hasData ? `${fmt(r.activeDays)} ngày bạn đã chăm cho cuộc sống của mình` : 'Năm này chưa có nhiều dữ liệu'}</h3>{r.bestMonth && <p>Tháng chăm nhất: tháng {Number(r.bestMonth.month.slice(5))} với {r.bestMonth.checkins} lần điểm danh.</p>}</div>
    {stats.length > 0 && <ul className="year-stats">{stats.map(([label, value]) => <li key={label}><small>{label}</small><b>{value}</b></li>)}</ul>}
    {(r.totalIncome > 0 || r.totalSpent > 0) && <div className="records-card"><h3>Thu chi 12 tháng</h3><ol className="year-months" aria-label="Thu chi theo tháng">{r.months.map(m => <li key={m.month}><span><i data-kind="income" style={{ height: `${Math.round(m.income / peak * 100)}%` }} /><i data-kind="spent" style={{ height: `${Math.round(m.spent / peak * 100)}%` }} /></span><small>{Number(m.month.slice(5))}</small></li>)}</ol><p className="life-caption"><span className="year-key" data-kind="income" /> Thu <span className="year-key" data-kind="spent" /> Chi</p></div>}
    {r.booksFinished.length > 0 && <p className="life-caption">Sách đã đọc xong: {r.booksFinished.join(', ')}.</p>}
    {(r.goalsDone.length > 0 || r.challengesDone.length > 0) && <p className="life-caption">Đã hoàn thành: {[...r.goalsDone, ...r.challengesDone].join(', ')}.</p>}
    {r.hasData && <div className="records-card year-story"><h3><Sparkles size={17} aria-hidden="true" />Năm {year} của tôi</h3><pre>{story.split('\n').slice(1).join('\n')}</pre><div className="life-actions"><button type="button" className="life-secondary" onClick={() => { const fail = () => notify('Chưa chép được, bạn có thể chọn và chép tay.'); const done = () => { if (!g.state.checks.story) apply([yearEndCheck(reflect.items, year, 'story')], 'Đã chép đoạn tóm tắt.'); else notify('Đã chép đoạn tóm tắt.'); }; if (navigator.clipboard) navigator.clipboard.writeText(story).then(done, fail); else fail(); }}><Copy size={15} aria-hidden="true" />Chép đoạn này</button>{!g.state.checks.story && <button type="button" className="life-primary" onClick={() => check('story', 'Đã đọc lại năm của mình.')}>Đã đọc lại</button>}</div></div>}

    {(r.calm || r.memory) && <div className="records-card year-calm">
      <h3>Bình yên & ký ức năm {year}</h3>
      {r.calm && <><dl className="peace-sum-grid"><div><dt>Thời gian bình yên</dt><dd>{r.calm.minutes} phút</dd></div><div><dt>Số phiên</dt><dd>{r.calm.sessions}</dd></div><div><dt>Yên sau phiên</dt><dd>{r.calm.avgPeace !== null ? `${String(r.calm.avgPeace).replace('.', ',')}/5` : 'Chưa chấm'}</dd></div><div><dt>Tháng yên nhất</dt><dd>Tháng {r.calm.bestMonth}</dd></div></dl>
        <p className="life-caption">{(['breath', 'meditation', 'guided', 'scene'] as const).filter(k => r.calm!.byKind[k]).map(k => `${KIND_LABELS[k]} ${r.calm!.byKind[k]}`).join(' · ')}. Tháng {r.calm.bestMonth} bạn dành {r.calm.bestMonthMinutes} phút cho Bình Yên.</p></>}
      {r.memory && <><p className="life-caption"><b>{r.memory.total} ký ức</b> của năm{r.memory.stage ? `, chặng ${r.memory.stage.toLowerCase()}${r.memory.age !== null ? ` (${r.memory.age} tuổi)` : ''}` : ''}: {r.memory.byTag.map(t => `${t.label.toLowerCase()} (${t.count})`).join(', ')}.</p>
        <p className="year-calm-featured"><span>Nổi bật</span><strong>{r.memory.featured.title}</strong><small>{r.memory.featured.why}</small></p></>}
    </div>}
    <YearJournalButton year={year} reflect={reflect.items} today={today} notify={notify} />

    <h3 className="records-subhead">Tổng kết cuối năm {year} · {g.pct}%</h3>
    <i className="ledger-bar" data-limit><b style={{ width: g.pct + '%' }} /></i>
    <Step n={1} done={g.steps[0]!.progress === 1} title="Chốt sổ tiền bạc">
      <p className="life-caption">Năm {year}: thu {vnd(r.totalIncome)}, chi {vnd(r.totalSpent)}.</p>
      <div className="ritual-actions">{!g.state.checks.moneyReport && <button type="button" className="life-secondary" onClick={() => check('moneyReport', 'Đã xem thu chi cả năm.')}>Đã xem thu chi năm</button>}{!g.state.checks.budgets && <button type="button" className="life-secondary" onClick={() => check('budgets', 'Đã kiểm tra ngân sách.')}>Đã rà ngân sách</button>}{onOpenApp && <button type="button" className="life-text-button" onClick={() => onOpenApp('money', 'budget')}>Mở Ví<ChevronRight size={14} aria-hidden="true" /></button>}</div>
    </Step>
    <Step n={2} done={g.cleanedItems === 20} title={`Dọn nhà lớn · ${g.cleanedItems}/20 việc`}>
      <div className="life-chips" role="group" aria-label="Phòng">{YEAR_END_ROOMS.map(id => { const n = (g.state.cleaning[id] ?? []).filter(Boolean).length; return <button type="button" key={id} aria-pressed={room === id} className={room === id ? 'selected' : ''} onClick={() => setRoom(room === id ? null : id)}>{YEAR_END_ROOM_ITEMS[id].label} {n}/4</button>; })}</div>
      {room && <ul className="kb-checks year-clean">{YEAR_END_ROOM_ITEMS[room].items.map((label, i) => <li key={label}><label className="commit-check"><input type="checkbox" checked={!!g.state.cleaning[room]?.[i]} onChange={() => apply([yearEndToggleClean(reflect.items, year, room, i)], g.state.cleaning[room]?.[i] ? 'Đã bỏ đánh dấu.' : 'Xong một việc dọn nhà.')} />{label}</label></li>)}</ul>}
    </Step>
    <Step n={3} done={g.steps[2]!.progress === 1} title="Rà quà tặng và ngày quan trọng mùa Tết">
      <div className="ritual-actions">{!g.state.checks.gifts && <button type="button" className="life-secondary" onClick={() => check('gifts', 'Đã rà quà tặng.')}>Đã rà quà</button>}{!g.state.checks.dates && <button type="button" className="life-secondary" onClick={() => check('dates', 'Đã rà ngày quan trọng.')}>Đã rà ngày quan trọng</button>}{onOpenApp && <button type="button" className="life-text-button" onClick={() => onOpenApp('people', 'gifts')}>Mở sổ quà<ChevronRight size={14} aria-hidden="true" /></button>}</div>
    </Step>
    <Step n={4} done={!!g.state.checks.story} title="Đọc lại năm của mình">
      <p className="life-caption">{g.state.checks.story ? 'Đã đọc lại đoạn tóm tắt năm.' : 'Đọc đoạn “Năm của tôi” ở trên, rồi bấm Đã đọc lại.'}</p>
    </Step>
    <Step n={5} done={g.steps[4]!.progress === 1} title={`Đặt tầm nhìn ${g.next}`}>
      <p className="life-caption">{g.hasMotto ? 'Đã có câu cho năm mới' : 'Chưa có câu cho năm mới'} · {g.visionItems}/3 mục trên bảng tầm nhìn.</p>
      {onOpenApp && <div className="ritual-actions"><button type="button" className="life-secondary" onClick={() => onOpenApp('growth', 'vision')}>Mở bảng tầm nhìn<ChevronRight size={14} aria-hidden="true" /></button></div>}
    </Step>
    <ArticleLink id="nhin-lai-nam" />
    <p className="life-caption">Mọi con số tính từ dữ liệu bạn đã ghi trên máy này hoặc trong tài khoản, không ước đoán.</p>
  </section>;
}
