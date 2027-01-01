'use client';
// Trang Tiến độ (Điểm Tự Lập) theo kiểu trang Học tập và Thói quen (ScreenBench · Color Bento, MIT © 2026 ScreenBench).
// Bốn phần ở thanh đáy: Tuần này, Lộ trình 30 ngày, Thành tích, Nhìn lại. Phần tính điểm dùng chung với thẻ Hôm nay ở
// progress-today.tsx; trang này không lưu điểm, chỉ đọc các sổ.
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { Award, Gauge, History, Route, type LucideIcon } from 'lucide-react';
import type { QuickViewLaunch } from '../lib/app-quick-actions';
import { BentoDock } from './bento-dock';
import { openHealthTab } from './health-records';
import { FeatsPart } from './progress-feats';
import { LookPart } from './progress-look';
import { RoadPart, type OpenApp } from './progress-road';
import { useScoreBooks } from './progress-today';
import { WeekPart } from './progress-week';
import { useLifeSpace } from './use-life-space';
import { dayKey } from '../lib/habits';
import { p30RunOf, p30Signals, p30View } from '../lib/program30';
import { personalRecords } from '../lib/records';
import { badges, levelOf, selfScore, type AreaKey } from '../lib/self-score';

type Part = 'week' | 'road' | 'feats' | 'look';
const PARTS: [Part, string, LucideIcon][] = [['week', 'Tuần này', Gauge], ['road', 'Lộ trình', Route], ['feats', 'Thành tích', Award], ['look', 'Nhìn lại', History]];
/** Lối tắt ở màn hình chính, Cò Vàng và các thẻ gợi ý gọi theo tên mục cũ: mỗi tên mở đúng phần, cuộn tới đúng chỗ. */
const ENTRY: Record<string, { part: Part; at?: string }> = { week: { part: 'week' }, letters: { part: 'look' }, road: { part: 'road' }, records: { part: 'feats', at: 'records' }, timeline: { part: 'look', at: 'timeline' }, badges: { part: 'feats' }, level: { part: 'feats', at: 'level' } };

function useToday() {
  const [today, setToday] = useState(() => dayKey(new Date()));
  useEffect(() => {
    const check = () => setToday(dayKey(new Date()));
    const timer = setInterval(check, 60_000);
    document.addEventListener('visibilitychange', check);
    return () => { clearInterval(timer); document.removeEventListener('visibilitychange', check); };
  }, []);
  return today;
}

export function ProgressWorkspace({ notify, onOpenArea, onOpenApp, initialQuick }: { notify: (message: string) => void; onOpenArea?: (area: AreaKey) => void; onOpenApp?: OpenApp; initialQuick?: QuickViewLaunch | null }) {
  const today = useToday(), { books, ready } = useScoreBooks(true), goals = useLifeSpace('goals'), coach = useLifeSpace('coach');
  const entry = ENTRY[initialQuick?.view ?? ''], [part, setPart] = useState<Part>(entry?.part ?? 'week');
  const page = useRef<HTMLDivElement>(null), shown = useRef(part), target = useRef(entry?.at);
  const score = useMemo(() => selfScore(books, today), [books, today]), level = useMemo(() => levelOf(books), [books]);
  const records = useMemo(() => personalRecords(books, today), [books, today]);
  const list = useMemo(() => part === 'feats' ? badges(books, today, score.trend) : [], [part, books, today, score.trend]);
  const road = useMemo(() => { const season = p30RunOf(books.goals ?? [], 's2')?.startDate ? 's2' as const : 's1' as const, view = p30View(season, p30RunOf(books.goals ?? [], season), p30Signals(books), today); return view.started && view.next ? { season, day: view.next } : null; }, [books, today]);
  const story = useMemo(() => ({ level, records, road }), [level, records, road]);
  // Sang phần khác thì xem từ đầu trang.
  useLayoutEffect(() => { if (shown.current === part) return; shown.current = part; page.current?.closest('.mini-app-scroll')?.scrollTo({ top: 0 }); }, [part]);
  // Mở từ lối tắt: cuộn tới đúng mục một lần, khi dữ liệu đã về. App đặt lại chỗ cuộn ở khung hình đầu sau khi mở trang,
  // nên chờ qua khung hình đó.
  useEffect(() => {
    if (!ready || !target.current) return;
    const go = () => { page.current?.querySelector(`[data-part="${target.current}"]`)?.scrollIntoView({ block: 'start' }); target.current = undefined; };
    let frame = requestAnimationFrame(() => { frame = requestAnimationFrame(go); });
    return () => cancelAnimationFrame(frame);
  }, [ready]);

  if (!ready) return <div className="mini-app-content life-app progress-app tq td"><p role="status">Đang mở…</p></div>;
  const openApp: OpenApp | undefined = onOpenApp && ((app, view) => { if (app === 'health' && view) openHealthTab(view as Parameters<typeof openHealthTab>[0]); onOpenApp(app, app === 'health' ? undefined : view); });
  return <div className="mini-app-content life-app progress-app tq td">
    <div className="tq-page" ref={page} key={part}>
      {part === 'week' && <WeekPart goals={goals} books={books} score={score} story={story} today={today} notify={notify} onOpenArea={onOpenArea} onOpenApp={openApp} />}
      {part === 'road' && <RoadPart goals={goals} books={books} today={today} notify={notify} onOpenApp={openApp} />}
      {part === 'feats' && <FeatsPart badges={list} level={level} records={records} />}
      {part === 'look' && <LookPart coach={coach} books={books} today={today} />}
    </div>
    <div className="tq-dock"><BentoDock label="Phần" accent="lime" current={part} onPick={id => setPart(id as Part)} items={PARTS.map(([id, label, icon]) => ({ id, label, icon }))} /></div>
  </div>;
}
