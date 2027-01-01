'use client';
// Phần “Nhìn lại” của trang Tiến độ: thư tổng kết tuần, tháng của Cò và Mốc đời. Thư viết một lần rồi giữ lại (lib/coach.ts),
// mốc lấy từ dữ liệu thật trong các sổ (lib/records.ts).
import { useEffect, useMemo, useRef, useState } from 'react';
import { ChevronRight, MailOpen } from 'lucide-react';
import { Head, Panel, Picture, Tile, order } from './progress-parts';
import type { useLifeSpace } from './use-life-space';
import { letterReadChange, letterViews, missingLetters } from '../lib/coach';
import { shortDay } from '../lib/habit-bento';
import { milestoneLook } from '../lib/progress-art';
import { keepUnits, letterLine, milestoneKind, milestoneTitle } from '../lib/progress-story';
import { MILESTONE_LABELS, lifeTimeline, type Milestone, type MilestoneKind, type RecordBooks } from '../lib/records';
import type { ScoreBooks } from '../lib/self-score';

type Space = ReturnType<typeof useLifeSpace>;
export function LookPart({ coach, books, today }: { coach: Space; books: ScoreBooks & RecordBooks; today: string }) {
  return <><Head note="Thư của Cò và mốc đời" title="Nhìn lại" /><Letters coach={coach} books={books} today={today} /><Timeline books={books} today={today} /></>;
}

// ---------------------------------------------------------------- Thư của Cò
function Letters({ coach, books, today }: { coach: Space; books: ScoreBooks; today: string }) {
  const letters = useMemo(() => letterViews(coach.items), [coach.items]);
  const [openId, setOpenId] = useState<string | null>(null), wrote = useRef(false);
  useEffect(() => { if (wrote.current) return; wrote.current = true; const add = missingLetters({ ...books, coach: coach.items }, today); if (add.length) coach.apply(add); }, [books, coach, today]);
  const read = (id: string) => { setOpenId(id); const row = letters.find(letter => letter.id === id); if (row && !row.data.read) coach.apply([letterReadChange(row)]); };
  // Thẻ lớn là lá chưa đọc mới nhất; đọc hết rồi thì là lá mới nhất. Đang mở một lá thì giữ nguyên thẻ để trang không đổi sau bảng.
  const [held, setHeld] = useState<string | null>(null);
  const top = letters.find(letter => letter.id === held) ?? letters.find(letter => !letter.data.read) ?? letters[0], unread = letters.filter(letter => !letter.data.read).length;
  const at = letters.findIndex(letter => letter.id === openId), open = letters[at], older = letters[at + 1];
  const show = (id: string) => { if (top) setHeld(top.id); read(id); }, close = () => { setOpenId(null); setHeld(null); };
  if (!top) return <section className="td-hero" data-tone="violet"><div><span className="tq-tag">Hộp thư</span><h3>Chưa có thư nào</h3><p>Ghi thói quen, chi tiêu hay nước uống trong tuần này, sang tuần Cò viết lá thư đầu tiên.</p></div><span className="td-hero-art" aria-hidden="true"><Picture name="letter" size={146} /></span></section>;
  return <>
    <section className="td-hero" data-tone="violet"><div><span className="tq-tag">{unread ? `${unread} thư chưa đọc` : 'Đã đọc hết thư'}</span><h3>{top.data.title}</h3><p>{keepUnits(letterLine(top.data))}</p><button type="button" className="tq-main" onClick={() => show(top.id)}><MailOpen size={19} strokeWidth={2.4} aria-hidden="true" />{top.data.read ? 'Đọc lại' : 'Đọc thư'}</button></div><span className="td-hero-art" aria-hidden="true"><Picture name={top.data.read ? 'letter-open' : 'letter'} size={146} /></span></section>
    {letters.length > 1 && <ul className="tq-list" aria-label="Các lá thư khác">{letters.filter(letter => letter.id !== top.id).map((letter, i) => <li key={letter.id} className="tq-row" data-tone={letter.data.kind === 'month' ? 'yellow' : 'violet'} style={order(i)}><button type="button" className="tq-idea" onClick={() => show(letter.id)}><Tile name={letter.data.read ? 'letter-open' : 'letter'} /><span><strong>{letter.data.title}{!letter.data.read && <em className="td-new">Mới</em>}</strong><small>{keepUnits(letterLine(letter.data))}</small></span><ChevronRight size={20} strokeWidth={2.3} aria-hidden="true" /></button></li>)}</ul>}
    {open && <Panel key={open.id} title={open.data.title} picture="letter-open" tone={open.data.kind === 'month' ? 'yellow' : 'violet'} onClose={close} footer={<>{older && <button type="button" className="tq-soft" onClick={() => read(older.id)}>Thư trước đó</button>}<button type="button" className="tq-main" onClick={close}>Đóng</button></>}>
      <p className="tq-note td-from">Cò viết ngày {shortDay(open.data.createdDate)}</p>
      <div className="tq-article td-letter">{open.data.body.split('\n\n').map((text, i) => <p key={i}>{keepUnits(text)}</p>)}</div>
    </Panel>}
  </>;
}

// ---------------------------------------------------------------- Mốc đời
const KINDS = ['all', 'level', 'record', 'goal', 'journey'] as const;
function Timeline({ books, today }: { books: RecordBooks; today: string }) {
  const events = useMemo(() => lifeTimeline(books, today), [books, today]), [kind, setKind] = useState<MilestoneKind | 'all'>('all');
  const shown = events.filter(event => kind === 'all' || event.kind === kind), months = [...new Set(shown.map(event => event.date?.slice(0, 7) ?? ''))];
  const rows = (list: readonly Milestone[]) => <ol>{list.map(event => { const look = milestoneLook(event); return <li key={event.id}><Tile name={look.art} tone={look.tone} /><span><strong>{milestoneTitle(event)}</strong><small>{milestoneKind(event)}{event.date ? `, ${shortDay(event.date)}` : ''}</small></span></li>; })}</ol>;
  return <>
    <h3 className="tq-title" id="progress-timeline" data-part="timeline">Mốc đời</h3>
    <div className="td-chips" role="group" aria-label="Lọc mốc">{KINDS.map(id => <button type="button" key={id} aria-pressed={kind === id} onClick={() => setKind(id)}>{id === 'all' ? 'Tất cả' : MILESTONE_LABELS[id]}</button>)}</div>
    {!shown.length && <p className="td-none">{kind === 'journey' ? 'Đi hết Lộ trình 30 ngày là có mốc đầu tiên ở đây.' : 'Cứ điểm danh thói quen và hoàn thành mục tiêu, mốc đầu tiên sẽ tự xuất hiện ở đây.'}</p>}
    {months.map(month => <section key={month} className="td-months"><h4>{month ? `Tháng ${Number(month.slice(5))}/${month.slice(0, 4)}` : 'Chưa rõ ngày'}</h4>{rows(shown.filter(event => (event.date?.slice(0, 7) ?? '') === month))}</section>)}
    {shown.length > 0 && <p className="tq-note">Mốc lấy từ dữ liệu thật trong các sổ. Mốc không có ngày rõ ràng thì để ở cuối, app không đoán ngày.</p>}
  </>;
}
