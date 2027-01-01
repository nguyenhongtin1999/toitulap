'use client';
// Phần “Lộ trình” của trang Tiến độ: 30 ngày chia năm chặng, mỗi ngày một việc nhỏ có hình và màu riêng. Hai mùa; mùa 2 mở
// sau khi đi hết mùa 1. Ngày mở theo ngày thật, đánh dấu theo thứ tự; nhiều việc app tự ghi nhận từ dữ liệu (lib/program30.ts).
import { useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { ArrowUpRight, Check, Lock } from 'lucide-react';
import { ArticleLink } from './life-article';
import { HabitArticlePanel, calmMotion } from './habit-parts';
import { Head, Panel, Picture, Tile, order } from './progress-parts';
import type { useLifeSpace } from './use-life-space';
import { inSentence, namedDay, shortDay } from '../lib/habit-bento';
import { roadLook } from '../lib/progress-art';
import { popDay } from '../lib/progress-motion';
import { keepUnits } from '../lib/progress-story';
import { P30_TASKS, p30Change, p30Close, p30Mark, p30Reset, p30RunOf, p30Signals, p30Start, p30View, type P30Books, type P30Day, type P30Season, type P30Target } from '../lib/program30';

type Space = ReturnType<typeof useLifeSpace>;
export type OpenApp = (app: string, view?: string) => void;
const APP_NAMES: Record<string, string> = { habits: 'Thói quen', money: 'Ví', meal: 'Ăn uống', homecare: 'Nhà ở', growth: 'Học tập', documents: 'Giấy tờ', people: 'Liên lạc', health: 'Sức khoẻ', today: 'Hôm nay', mood: 'Tâm trạng', transport: 'Đi lại', tasks: 'Việc', reflect: 'Ký ức' };
const appName = (target: P30Target) => APP_NAMES[target.app] ?? 'ứng dụng';
const LEG = 6;

export function RoadPart({ goals, books, today, notify, onOpenApp }: { goals: Space; books: P30Books; today: string; notify: (message: string) => void; onOpenApp?: OpenApp }) {
  const [season, setSeason] = useState<P30Season>(() => p30RunOf(goals.items, 's2')?.startDate ? 's2' : 's1');
  const [pick, setPick] = useState<number | null>(null), [asking, setAsking] = useState(false), [popped, setPopped] = useState<number | null>(null), page = useRef<HTMLDivElement>(null);
  const signals = useMemo(() => p30Signals(books), [books]);
  const run = p30RunOf(goals.items, season), secondOpen = (p30RunOf(goals.items, 's1')?.runs ?? 0) >= 1, name = season === 's1' ? 'mùa 1' : 'mùa 2';
  const view = useMemo(() => p30View(season, run, signals, today), [season, run, signals, today]);
  const save = (next: Parameters<typeof p30Change>[1], done: string) => { const result = goals.apply([p30Change(season, next)]); notify(result.ok ? done : result.reason); return result.ok; };
  // Đủ 30 ngày thì khép lượt đúng một lần, để số lượt đã đi trọn chỉ tăng một.
  const closing = useRef('');
  useEffect(() => { if (!run || !view.started || !view.allDone || run.finishedAt) return; const key = `${season}|${run.startDate}`; if (closing.current === key) return; const closed = p30Close(season, run, signals, today); if (closed) { closing.current = key; goals.apply([p30Change(season, closed)]); } }, [run, view, season, signals, today, goals]);
  useLayoutEffect(() => { if (popped !== null && !calmMotion()) popDay(page.current?.querySelector(`[data-day="${popped}"] img`)); }, [popped]);

  const start = () => save(p30Start(today, run), `Ngày 1 của ${name} đã mở. Bắt đầu thôi!`);
  const mark = (day: P30Day, note: string) => {
    const result = p30Mark(season, run!, signals, today, day.dayIndex, note);
    if (!result.ok) { notify(result.reason); return; }
    if (save(result.run, `Xong ngày ${day.dayIndex}!`)) { setPick(null); setPopped(day.dayIndex); }
  };
  const seasons = <div className="td-seasons" role="group" aria-label="Mùa">
    <button type="button" aria-pressed={season === 's1'} onClick={() => { setSeason('s1'); setPick(null); }}>Mùa 1</button>
    <button type="button" aria-pressed={season === 's2'} aria-describedby={secondOpen ? undefined : 'progress-second'} onClick={() => { if (!secondOpen) { notify('Mùa 2 mở sau khi đi hết 30 ngày của mùa 1.'); return; } setSeason('s2'); setPick(null); }}>{!secondOpen && <Lock size={13} strokeWidth={2.6} aria-hidden="true" />}Mùa 2</button>
    {!secondOpen && <span id="progress-second" className="day-visually-hidden">Mở sau khi đi hết 30 ngày của mùa 1</span>}
  </div>;
  const trips = view.runs > 0 ? `đã đi trọn ${view.runs} lượt` : '';

  if (!view.started) return <>
    <Head note="Mỗi ngày một việc" title="Lộ trình" side={seasons} />
    <Hero tone="violet" art="flag" tag={`30 ngày, ${name}`} title={season === 's1' ? 'Mỗi ngày đúng một việc nhỏ' : 'Ba mươi việc đi sâu hơn'} text={season === 's1' ? 'Đi qua thói quen, tiền bạc, sức khoẻ, nhà cửa, học tập và các mối quan hệ.' : 'Cùng cách đi như mùa 1, mỗi việc khó hơn một chút.'}>
      <button type="button" className="tq-main" onClick={start}>Bắt đầu từ hôm nay</button>
    </Hero>
    <section className="tq-card" aria-labelledby="progress-first"><header><div><h3 id="progress-first">Năm ngày đầu</h3>{trips && <p>{keepUnits(`Bạn ${trips} ${name}`)}</p>}</div></header>
      <ul className="td-tasks">{P30_TASKS[season].slice(0, 5).map((task, i) => { const look = roadLook(season, { ...task, dayIndex: i + 1 }); return <li key={task.title}><div className="td-task"><Tile name={look.art} tone={look.tone} /><span><strong>{task.title}</strong><small>Ngày {i + 1}, {inSentence(task.area)}</small></span></div></li>; })}</ul></section>
    <p className="tq-note">Ngày mở theo ngày thật, lỡ ngày thì làm bù theo thứ tự. Nhiều việc app tự ghi nhận từ dữ liệu bạn nhập.</p>
    <ArticleLink id="lo-trinh-30" Panel={HabitArticlePanel} />
  </>;

  const next = view.next, soon = view.days.find(day => day.status === 'locked'), finished = !!run!.finishedAt || view.allDone, current = Math.floor((((next ?? soon)?.dayIndex ?? 31) - 1) / LEG);
  const open = pick === null ? null : view.days[pick - 1]!;
  return <div className="td-page" ref={page}>
    <Head note="Mỗi ngày một việc" title="Lộ trình" side={seasons} />
    {finished ? <Hero tone="mint" art={season === 's1' ? 'flag' : 'trophy'} tag={season === 's1' ? 'Mùa 1' : 'Mùa 2'} title="Đi trọn 30 ngày" text={season === 's1' ? 'Mùa 2 đã mở với 30 việc đi sâu hơn.' : 'Bạn đã đi hết cả hai mùa.'}>
        <div className="td-duo">{season === 's1' && <button type="button" className="tq-main" onClick={() => { setSeason('s2'); setPick(null); }}>Sang mùa 2</button>}<button type="button" className={season === 's1' ? 'tq-soft' : 'tq-main'} onClick={() => save(p30Start(today, run), 'Đã bắt đầu lượt mới.')}>Đi lượt mới</button></div>
      </Hero>
      : next ? <Hero {...roadLook(season, next)} tag={`Ngày ${next.dayIndex}, ${next.dayIndex === view.currentDay ? 'hôm nay' : 'đang chờ'}`} title={next.title} text={keepUnits(next.desc)}>
        <div className="td-duo"><button type="button" className="tq-main" onClick={() => mark(next, '')}><Check size={19} strokeWidth={2.8} aria-hidden="true" />Đánh dấu xong</button>{onOpenApp && <button type="button" className="tq-soft" onClick={() => onOpenApp(next.target.app, next.target.view)}>Mở {appName(next.target)}</button>}</div>
      </Hero>
      : <Hero tone="mint" art="star" tag={`Đã xong ngày ${soon!.dayIndex - 1}`} title="Hôm nay xong rồi" text={keepUnits(`Ngày ${soon!.dayIndex} mở vào ${inSentence(namedDay(soon!.date))}: ${inSentence(soon!.title)}.`)}>
        <button type="button" className="tq-soft" onClick={() => setPick(soon!.dayIndex)}>Xem trước ngày {soon!.dayIndex}</button>
      </Hero>}
    <div className="td-legs">{Array.from({ length: 30 / LEG }, (_, i) => { const days = view.days.slice(i * LEG, (i + 1) * LEG), done = days.filter(day => day.status === 'done').length, started = days[0]!.status !== 'locked'; return <section key={i} className="tq-card" data-now={!finished && i === current || undefined} aria-label={`Chặng ${i + 1}`}>
      <header><h3>Chặng {i + 1}</h3><p>{done === LEG ? 'Đã xong' : started || done ? keepUnits(`${done}/${LEG} ngày`) : `Mở ngày ${shortDay(days[0]!.date)}`}</p></header>
      <ol className="td-six">{days.map(day => { const look = roadLook(season, day); return <li key={day.dayIndex}><button type="button" className="td-day" data-day={day.dayIndex} data-tone={look.tone} data-status={day.status} data-next={next?.dayIndex === day.dayIndex || undefined} aria-label={`Ngày ${day.dayIndex}: ${day.title}, ${day.status === 'done' ? 'đã xong' : day.status === 'open' ? 'đang mở' : `mở ngày ${shortDay(day.date)}`}`} style={order(day.dayIndex % 10)} onClick={() => setPick(day.dayIndex)}><Picture name={look.art} size={41} /><small aria-hidden="true">{day.dayIndex}</small></button></li>; })}</ol>
    </section>; })}</div>
    {finished && view.byArea.length > 0 && <p className="tq-note">Bạn đã đi qua: {[...view.byArea].sort((a, b) => b.count - a.count).map(item => `${inSentence(item.area)} ${item.count} ngày`).join(', ')}.</p>}
    {!finished && <p className="tq-note">{keepUnits(`Đã xong ${view.doneCount}/30 ngày từ ${shortDay(view.startDate)}, chuỗi dài nhất ${view.longest} ngày${trips ? `, ${trips}` : ''}.`)}</p>}
    <ArticleLink id="lo-trinh-30" Panel={HabitArticlePanel} />
    {!finished && <button type="button" className="td-link" onClick={() => setAsking(true)}>Đặt lại lượt này</button>}

    {open && <DayPanel key={open.dayIndex} season={season} day={open} next={next} markedDate={run!.marks[String(open.dayIndex)]?.markedDate ?? null} canMark={!finished && next?.dayIndex === open.dayIndex} onClose={() => setPick(null)} onMark={note => mark(open, note)} onOpenApp={onOpenApp} />}
    {asking && <Panel title="Đặt lại lượt này?" onClose={() => setAsking(false)} footer={<><button type="button" className="tq-soft" onClick={() => setAsking(false)}>Giữ nguyên</button><button type="button" className="tq-main" onClick={() => { if (save(p30Reset(run!), 'Đã đặt lại. Bắt đầu lại bất cứ lúc nào.')) setAsking(false); }}>Đặt lại</button></>}>
      <p className="tq-say">Các đánh dấu của lượt này sẽ xoá, số lượt đã đi trọn vẫn giữ.</p>
    </Panel>}
  </div>;
}

/** Thẻ màu ở đầu phần: nhãn, tên việc, lời giải thích, hình lớn bên phải, nút ở dưới. */
function Hero({ tone, art, tag, title, text, children }: ReturnType<typeof roadLook> & { tag: string; title: string; text: string; children?: ReactNode }) {
  return <section className="td-hero" data-tone={tone}><div><span className="tq-tag">{tag}</span><h3>{title}</h3><p>{text}</p></div><span className="td-hero-art" aria-hidden="true"><Picture key={art} name={art} size={146} /></span>{children && <div className="td-hero-acts">{children}</div>}</section>;
}

function DayPanel({ season, day, next, markedDate, canMark, onClose, onMark, onOpenApp }: { season: P30Season; day: P30Day; next: P30Day | null; markedDate: string | null; canMark: boolean; onClose: () => void; onMark: (note: string) => void; onOpenApp?: OpenApp }) {
  const [note, setNote] = useState(''), look = roadLook(season, day), app = appName(day.target);
  const state = day.status === 'done' ? `Xong ngày ${shortDay(markedDate ?? day.date)}` : day.status === 'locked' ? `Mở vào ${inSentence(namedDay(day.date))}` : canMark ? 'Đang chờ bạn' : next ? `Ngày ${next.dayIndex} đang chờ trước` : 'Đang mở';
  const go = onOpenApp && ((main: boolean) => <button type="button" className={main ? 'tq-main' : 'tq-soft'} onClick={() => onOpenApp(day.target.app, day.target.view)}>{main && <ArrowUpRight size={19} strokeWidth={2.6} aria-hidden="true" />}Mở {app}</button>);
  return <Panel title={day.title} tone={look.tone} onClose={onClose} cover={{ art: look.art, tag: `Ngày ${day.dayIndex}, ${inSentence(day.area)}`, note: state }}
    footer={canMark ? <>{go?.(false)}<button type="button" className="tq-main" onClick={() => onMark(note)}><Check size={20} strokeWidth={2.8} aria-hidden="true" />Đánh dấu xong</button></> : go?.(true) ?? <button type="button" className="tq-main" onClick={onClose}>Đóng</button>}>
    <p className="tq-say">{keepUnits(day.desc)}</p>
    {day.status === 'done' ? <section className="tq-box td-plain"><p>{day.doneVia === 'auto' ? 'App tự ghi nhận từ dữ liệu của ngày này.' : 'Bạn đã tự đánh dấu xong.'}{day.note && <> <strong>“{day.note}”</strong></>}</p></section>
      : day.status === 'open' && <section className="tq-box td-plain"><p>{!canMark && next ? `Lộ trình đi theo thứ tự, ngày ${next.dayIndex} (${inSentence(next.title)}) đang chờ trước.` : day.signal ? keepUnits(`Ghi dữ liệu đúng ngày ${shortDay(day.date)} trong ${app} là app tự đánh dấu xong.`) : 'Làm xong thì chạm “Đánh dấu xong”.'}</p></section>}
    {canMark && <label className="tq-field">Ghi chú ngắn (tuỳ chọn)<input maxLength={300} value={note} placeholder="Hôm đó thế nào?" autoComplete="off" onChange={e => setNote(e.target.value)} /></label>}
  </Panel>;
}
