'use client';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Check, ChevronRight, Lock, Medal, Route, Sparkles } from 'lucide-react';
import type { useLifeSpace } from './use-life-space';
import { P30_TASKS, p30Change, p30Close, p30Mark, p30Reset, p30RunOf, p30Signals, p30Start, p30View, type P30Books, type P30Season, type P30Target } from '../lib/program30';
import { MILESTONE_LABELS, lifeTimeline, personalRecords, type MilestoneKind, type RecordBooks } from '../lib/records';
import { ArticleLink } from './life-article';

type Space = ReturnType<typeof useLifeSpace>;
export type OpenApp = (app: string, view?: string) => void;
const shortDate = (day: string) => `${Number(day.slice(8, 10))}/${Number(day.slice(5, 7))}`;
const fmt = (n: number) => n.toLocaleString('vi-VN');
const APP_NAMES: Record<string, string> = { habits: 'Thói quen', money: 'Ví tự lập', meal: 'Ăn uống', homecare: 'Nhà', growth: 'Học & mục tiêu', documents: 'Giấy tờ', people: 'Giữ liên lạc', health: 'Sổ sức khoẻ', today: 'Hôm nay', focus: 'Focus', mood: 'Tâm trạng', transport: 'Sổ xe', tasks: 'Việc', reflect: 'Ký ức & bài học' };
export const appName = (t: P30Target) => APP_NAMES[t.app] ?? 'ứng dụng';

// Lộ trình 30 ngày tự lập, mùa 1 và mùa 2.
export function Program30Panel({ goals, books, today, onOpenApp }: { goals: Space; books: P30Books; today: string; onOpenApp?: OpenApp }) {
  const [season, setSeason] = useState<P30Season>(() => p30RunOf(goals.items, 's2')?.startDate ? 's2' : 's1');
  const [pick, setPick] = useState<number | null>(null);
  const [note, setNote] = useState('');
  const [message, setMessage] = useState('');
  const [reset, setReset] = useState(false);
  const signals = useMemo(() => p30Signals(books), [books]);
  const run = p30RunOf(goals.items, season), s1 = p30RunOf(goals.items, 's1');
  const view = useMemo(() => p30View(season, run, signals, today), [season, run, signals, today]);
  const s2Open = (s1?.runs ?? 0) >= 1;
  const save = (next: Parameters<typeof p30Change>[1], done: string) => { const r = goals.apply([p30Change(season, next)]); setMessage(r.ok ? done : r.reason); return r.ok; };
  // Close the run the first time every day shows as done, so the count goes up only once.
  const closing = useRef('');
  useEffect(() => { if (!run || !view.started || !view.allDone || run.finishedAt) return; const key = `${season}|${run.startDate}`; if (closing.current === key) return; const closed = p30Close(season, run, signals, today); if (closed) { closing.current = key; goals.apply([p30Change(season, closed)]); } }, [run, view, season, signals, today, goals]);
  const label = season === 's1' ? 'Mùa 1' : 'Mùa 2';
  const seasonChips = <div className="life-chips" role="group" aria-label="Mùa">{(['s1', 's2'] as const).map(s => <button type="button" key={s} aria-pressed={season === s} className={season === s ? 'selected' : ''} disabled={s === 's2' && !s2Open} onClick={() => { setSeason(s); setPick(null); setMessage(''); }}>{s === 's1' ? 'Mùa 1 · nền tảng' : s2Open ? 'Mùa 2 · đi sâu' : 'Mùa 2 · mở sau mùa 1'}</button>)}</div>;
  if (!view.started) return <section className="life-records" aria-label="Lộ trình 30 ngày">
    {seasonChips}
    <div className="p30-intro"><Route size={24} aria-hidden="true" /><div><span className="habits-kicker">LỘ TRÌNH 30 NGÀY · {label.toUpperCase()}</span><h3>{season === 's1' ? 'Mỗi ngày đúng một việc nhỏ' : 'Ba mươi việc đi sâu hơn'}</h3>
      <p>{season === 's1' ? 'Ba mươi việc nhỏ đi qua thói quen, tiền bạc, sức khoẻ, nhà cửa, học tập và các mối quan hệ.' : 'Cùng cách đi như mùa 1 nhưng mỗi việc khó hơn một chút: đặt hạn mức, rà gói đăng ký, dọn sâu, viết thư cho tương lai.'} Ngày mở theo ngày thật, lỡ ngày thì làm bù theo thứ tự. Nhiều việc app tự ghi nhận từ dữ liệu bạn nhập.</p>
      {view.runs > 0 && <p className="life-caption">Bạn đã đi trọn {view.runs} lượt {label.toLowerCase()}.</p>}</div></div>
    <ol className="p30-preview">{P30_TASKS[season].slice(0, 5).map((t, i) => <li key={i}><b>{i + 1}</b><span><strong>{t.title}</strong><small>{t.area}</small></span></li>)}</ol>
    <button type="button" className="life-primary commit-add" onClick={() => save(p30Start(today, run), `Ngày 1 của ${label.toLowerCase()} đã mở. Bắt đầu thôi!`)}>Bắt đầu từ hôm nay</button>
    {message && <p className="life-caption" role="status">{message}</p>}
    <ArticleLink id="lo-trinh-30" />
  </section>;
  const detail = pick !== null ? view.days[pick - 1]! : view.next ?? (view.currentDay ? view.days[view.currentDay - 1]! : null);
  const canMark = !!detail && !!view.next && detail.dayIndex === view.next.dayIndex && !run!.finishedAt;
  return <section className="life-records" aria-label="Lộ trình 30 ngày">
    {seasonChips}
    <div className="circle-summary"><Route size={20} aria-hidden="true" /><span><strong>{run!.finishedAt ? `Đã đi trọn 30 ngày ${label.toLowerCase()}` : `Ngày ${view.currentDay ?? 1}/30 · đã xong ${view.doneCount}`}</strong><small>Bắt đầu {shortDate(view.startDate)} · chuỗi dài nhất {view.longest} ngày{view.runs ? ` · đã đi trọn ${view.runs} lượt` : ''}</small></span></div>
    <i className="ledger-bar" data-limit><b style={{ width: Math.round(view.doneCount / 30 * 100) + '%' }} /></i>
    <ol className="p30-grid" aria-label="30 ngày">{view.days.map(d => <li key={d.dayIndex}><button type="button" data-status={d.status} data-next={view.next?.dayIndex === d.dayIndex || undefined} aria-pressed={detail?.dayIndex === d.dayIndex} aria-label={`Ngày ${d.dayIndex}: ${d.title}, ${d.status === 'done' ? 'đã xong' : d.status === 'open' ? 'đang mở' : `mở ngày ${shortDate(d.date)}`}`} onClick={() => { setPick(d.dayIndex); setMessage(''); }}>{d.status === 'done' ? <Check size={14} /> : d.status === 'locked' ? <Lock size={11} /> : d.dayIndex}</button></li>)}</ol>
    {detail && <div className="p30-day" data-status={detail.status}>
      <span className="habits-kicker">NGÀY {detail.dayIndex} · {detail.area.toUpperCase()} · {shortDate(detail.date)}</span>
      <h3>{detail.title}</h3><p>{detail.desc}</p>
      {detail.status === 'done' ? <p className="p30-done"><Check size={15} aria-hidden="true" />{detail.doneVia === 'auto' ? 'App tự ghi nhận từ dữ liệu của ngày này.' : `Bạn đánh dấu xong ngày ${shortDate(run!.marks[String(detail.dayIndex)]?.markedDate ?? detail.date)}.`}{detail.note ? ` “${detail.note}”` : ''}</p>
        : detail.status === 'locked' ? <p className="life-caption">Ngày này mở vào {shortDate(detail.date)}.</p>
        : <>{detail.signal && <p className="life-caption">Ghi dữ liệu đúng ngày {shortDate(detail.date)} trong {appName(detail.target)} là app tự đánh dấu xong.</p>}
          {!canMark && view.next && <p className="life-caption">Làm theo thứ tự nhé: ngày {view.next.dayIndex} đang chờ trước.</p>}</>}
      <div className="life-actions p30-actions">{onOpenApp && <button type="button" className="life-secondary" onClick={() => onOpenApp(detail.target.app, detail.target.view)}>Mở {appName(detail.target)}<ChevronRight size={15} aria-hidden="true" /></button>}</div>
      {canMark && <div className="p30-mark"><input aria-label="Ghi chú ngắn" maxLength={300} value={note} placeholder="Ghi chú ngắn (tuỳ chọn)" onChange={e => setNote(e.target.value)} /><button type="button" className="life-primary" onClick={() => { const r = p30Mark(season, run!, signals, today, detail.dayIndex, note); if (!r.ok) { setMessage(r.reason); return; } if (save(r.run, `Xong ngày ${detail.dayIndex}!`)) { setNote(''); setPick(null); } }}>Đánh dấu xong</button></div>}
    </div>}
    {run!.finishedAt && <div className="p30-intro"><Sparkles size={22} aria-hidden="true" /><div><h3>Bạn đã đi hết 30 ngày.</h3><p>{view.byArea.sort((a, b) => b.count - a.count).map(a => `${a.area} ${a.count}`).join(' · ')}</p>{season === 's1' && <p className="life-caption">Mùa 2 đã mở với 30 việc đi sâu hơn.</p>}<button type="button" className="life-secondary" onClick={() => save(p30Start(today, run), 'Đã bắt đầu lượt mới.')}>Đi lượt mới</button></div></div>}
    {message && <p className="life-caption" role="status">{message}</p>}
    {!run!.finishedAt && (!reset ? <button type="button" className="life-text-button" onClick={() => setReset(true)}>Đặt lại lượt này</button>
      : <div className="life-confirm"><p>Các đánh dấu của lượt này sẽ xoá, số lượt đã đi trọn vẫn giữ.</p><div className="life-actions"><button type="button" className="life-secondary" onClick={() => setReset(false)}>Giữ nguyên</button><button type="button" className="life-primary" onClick={() => { if (save(p30Reset(run!), 'Đã đặt lại. Bắt đầu lại bất cứ lúc nào.')) setReset(false); }}>Đặt lại</button></div></div>)}
  </section>;
}

// Kỷ lục cá nhân.
export function RecordsPanel({ books, today }: { books: RecordBooks; today: string }) {
  const list = useMemo(() => personalRecords(books, today), [books, today]);
  const have = list.filter(r => r.value > 0).length, near = list.filter(r => r.near).length;
  return <section className="life-records" aria-label="Kỷ lục cá nhân">
    <div className="circle-summary"><Medal size={20} aria-hidden="true" /><span><strong>{have} kỷ lục đã có</strong><small>{near ? `${near} kỷ lục sắp bị phá` : 'Kỷ lục tính lại từ dữ liệu trong các sổ, mọi thời gian.'}</small></span></div>
    <ul className="record-list">{[...list].sort((a, b) => Number(b.near) - Number(a.near) || Number(b.value > 0) - Number(a.value > 0)).map(r => <li key={r.key} data-near={r.near || undefined} data-empty={r.value === 0 || undefined}>
      <span className="record-title">{r.title}</span>
      <strong>{r.value ? fmt(r.value) : '–'}<small> {r.unit}</small></strong>
      <small>{r.detail}</small>
      {r.value > 0 && <span className="record-now">{r.currentLabel}: <b>{fmt(r.current)}</b></span>}
      {r.value > 0 && <i className="ledger-bar"><b style={{ width: Math.min(100, Math.round(r.current / r.value * 100)) + '%' }} /></i>}
      {r.hint && <p className="record-hint">{r.hint}</p>}
    </li>)}</ul>
  </section>;
}

// Mốc đời: lên cấp, kỷ lục, mục tiêu và hành trình đã đi trọn.
export function TimelinePanel({ books, today }: { books: RecordBooks; today: string }) {
  const events = useMemo(() => lifeTimeline(books, today), [books, today]);
  const [kind, setKind] = useState<MilestoneKind | 'all'>('all');
  const shown = events.filter(e => kind === 'all' || e.kind === kind);
  const dated = shown.filter(e => e.date), undated = shown.filter(e => !e.date);
  const years = [...new Set(dated.map(e => e.date!.slice(0, 4)))];
  return <section className="life-records" aria-label="Mốc đời">
    <div className="life-chips" role="group" aria-label="Lọc mốc">{(['all', 'level', 'record', 'goal', 'journey'] as const).map(k => { const n = k === 'all' ? events.length : events.filter(e => e.kind === k).length; return <button type="button" key={k} aria-pressed={kind === k} className={kind === k ? 'selected' : ''} onClick={() => setKind(k)}>{k === 'all' ? 'Tất cả' : MILESTONE_LABELS[k]}{n ? ` · ${n}` : ''}</button>; })}</div>
    {!shown.length && <p className="commit-empty">Cứ điểm danh thói quen, hoàn thành mục tiêu và đi hết lộ trình. Các cột mốc đầu tiên sẽ tự xuất hiện ở đây.</p>}
    {years.map(y => <div key={y}><h3 className="records-subhead">{y}</h3><ol className="timeline-list">{dated.filter(e => e.date!.startsWith(y)).map(e => <li key={e.id} data-kind={e.kind}><span className="timeline-dot" aria-hidden="true" /><div><span className="timeline-meta"><em>{MILESTONE_LABELS[e.kind]}</em>{shortDate(e.date!)}</span><strong>{e.title}</strong><small>{e.detail}</small></div></li>)}</ol></div>)}
    {undated.length > 0 && <><h3 className="records-subhead">Chưa rõ ngày</h3><ol className="timeline-list">{undated.map(e => <li key={e.id} data-kind={e.kind}><span className="timeline-dot" aria-hidden="true" /><div><span className="timeline-meta"><em>{MILESTONE_LABELS[e.kind]}</em></span><strong>{e.title}</strong><small>{e.detail}</small></div></li>)}</ol></>}
    <p className="life-caption">Mốc đời lấy từ dữ liệu thật trong các sổ. Mốc không có ngày rõ ràng thì để ở cuối, app không đoán ngày.</p>
  </section>;
}
