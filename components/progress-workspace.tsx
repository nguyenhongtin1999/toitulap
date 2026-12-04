'use client';
import { useMemo, useState } from 'react';
import { Award, ChevronRight, Lock, Sprout, TrendingDown, TrendingUp, Trophy } from 'lucide-react';
import type { QuickViewLaunch } from '../lib/app-quick-actions';
import { useLifeSpace } from './use-life-space';
import { useDeviceToggle } from './device-toggle';
import { useMealWater } from './wellness-panel';
import { useLife } from './life-workspace';
import { toolCounts } from '../lib/tidy-more';
import { AREAS, BADGE_GROUPS, LEVELS, badges, levelOf, selfScore, type AreaKey, type Badge, type BadgeGroup, type ScoreBooks } from '../lib/self-score';
import { dayKey } from '../lib/habits';
import { Program30Panel, RecordsPanel, TimelinePanel, type OpenApp } from './progress-more';
import { LettersPanel, WeeklyChallengeCard, CommitCard } from './coach-panels';
import { ArticleLink } from './life-article';
import { openHealthTab } from './health-records';

type Tab = 'week' | 'letters' | 'road' | 'records' | 'timeline' | 'badges' | 'level';
const TABS: [Tab, string][] = [['week', 'Tuần này'], ['letters', 'Thư của Cò'], ['road', 'Lộ trình 30 ngày'], ['records', 'Kỷ lục'], ['timeline', 'Mốc đời'], ['badges', 'Huy hiệu'], ['level', 'Cấp độ']];
const shortDate = (day: string) => `${Number(day.slice(8, 10))}/${Number(day.slice(5, 7))}`;

export const useScoreCardShown = () => useDeviceToggle('ttl-self-score-today-v1');

function useScoreBooks(all: boolean): { books: ScoreBooks; ready: boolean } {
  const habits = useLifeSpace('habits'), money = useLifeSpace('money'), chores = useLifeSpace('chores'), health = useLifeSpace('health'), learning = useLifeSpace('learning'), goals = useLifeSpace('goals');
  // Extra books only feed the badges; the Hôm nay card reads the five scored areas.
  const reflect = useLifeSpace(all ? 'reflect' : 'habits'), people = useLifeSpace(all ? 'people' : 'habits'), garage = useLifeSpace(all ? 'garage' : 'habits'), home = useLifeSpace(all ? 'home' : 'habits'), papers = useLifeSpace(all ? 'papers' : 'habits'), evening = useLifeSpace(all ? 'evening' : 'habits'), mood = useLifeSpace(all ? 'mood' : 'habits'), quit = useLifeSpace(all ? 'quit' : 'habits'), kitchen = useLifeSpace(all ? 'kitchen' : 'habits'), coach = useLifeSpace(all ? 'coach' : 'habits'), plan = useLifeSpace(all ? 'plan' : 'habits');
  const water = useMealWater(), prices = useLifeSpace(all ? 'prices' : 'habits'), life = useLife();
  const tools = useMemo(() => all ? toolCounts(life.values as unknown as Parameters<typeof toolCounts>[0]) : undefined, [all, life.values]);
  const list = [habits, money, chores, health, learning, goals, reflect, people, garage, home, papers, evening, mood, quit, kitchen, coach, plan, prices];
  const books = useMemo<ScoreBooks>(() => ({
    habits: habits.items, money: money.items, chores: chores.items, health: health.items, learning: learning.items, goals: goals.items, water: water.rows, waterGoal: water.goal,
    ...(all ? { reflect: reflect.items, people: people.items, garage: garage.items, home: home.items, papers: papers.items, evening: evening.items, mood: mood.items, quit: quit.items, kitchen: kitchen.items, coach: coach.items, plan: plan.items, prices: prices.items, tools } : {}),
  }), [all, prices.items, tools, habits.items, money.items, chores.items, health.items, learning.items, goals.items, reflect.items, people.items, garage.items, home.items, papers.items, evening.items, mood.items, quit.items, kitchen.items, coach.items, plan.items, water.rows, water.goal]);
  return { books, ready: list.every(s => s.ready) };
}

function Ring({ value }: { value: number | null }) {
  const r = 46, c = 2 * Math.PI * r, v = value ?? 0;
  return <svg className="score-ring" viewBox="0 0 108 108" aria-hidden="true"><circle cx="54" cy="54" r={r} className="score-ring-track" /><circle cx="54" cy="54" r={r} className="score-ring-value" strokeDasharray={`${c * v / 100} ${c}`} transform="rotate(-90 54 54)" /></svg>;
}

export function ProgressWorkspace({ onOpenArea, onOpenApp, initialQuick }: { onOpenArea?: (area: AreaKey) => void; onOpenApp?: OpenApp; initialQuick?: QuickViewLaunch | null }) {
  const today = dayKey(new Date());
  const { books, ready } = useScoreBooks(true);
  const goalsSpace = useLifeSpace('goals'), coachSpace = useLifeSpace('coach');
  const openApp: OpenApp | undefined = onOpenApp && ((app, view) => { if (app === 'health' && view) openHealthTab(view as Parameters<typeof openHealthTab>[0]); onOpenApp(app, app === 'health' ? undefined : view); });
  const [tab, setTab] = useState<Tab>(() => (TABS.some(([id]) => id === initialQuick?.view) ? initialQuick!.view as Tab : 'week'));
  const [filter, setFilter] = useState<'all' | 'got' | 'near'>('all');
  const [shown, setShown] = useScoreCardShown();
  const score = useMemo(() => selfScore(books, today), [books, today]);
  const level = useMemo(() => levelOf(books), [books]);
  const list = useMemo(() => badges(books, today, score.trend), [books, today, score.trend]);
  if (!ready) return <div className="mini-app-content life-app progress-app"><p role="status">Đang mở…</p></div>;
  const got = list.filter(b => b.unlocked).length;
  const near = (b: Badge) => !b.unlocked && b.current / b.target >= 0.5;
  const visible = list.filter(b => filter === 'all' || (filter === 'got' ? b.unlocked : near(b)));
  const weakTip = score.weakest ? AREAS.find(a => a.key === score.weakest!.key)! : null;
  const maxTrend = 100;

  return <div className="mini-app-content life-app progress-app">
    <section className="progress-hero">
      <div className="progress-ring-wrap"><Ring value={score.total} /><span><strong>{score.total ?? '–'}</strong><small>/100</small></span></div>
      <div className="progress-hero-text">
        <span className="habits-kicker">TUẦN {shortDate(score.weekStart)} – {shortDate(score.weekEnd)}</span>
        <h2>Điểm Tự Lập</h2>
        {score.deltaPrev !== null && <span className="progress-delta" data-up={score.deltaPrev >= 0 || undefined}>{score.deltaPrev >= 0 ? <TrendingUp size={14} aria-hidden="true" /> : <TrendingDown size={14} aria-hidden="true" />}{score.deltaPrev > 0 ? '+' : ''}{score.deltaPrev} so với tuần trước</span>}
        <p className="progress-level-line"><Sprout size={15} aria-hidden="true" />{level.level.name} · {got}/{list.length} huy hiệu</p>
      </div>
    </section>
    <div className="commit-tabs records-tabs" role="tablist" aria-label="Phần">{TABS.map(([id, label]) => <button type="button" role="tab" key={id} aria-selected={tab === id} onClick={() => setTab(id)}>{label}</button>)}</div>

    {tab === 'week' && <section className="life-records" aria-label="Tuần này">
      <WeeklyChallengeCard goals={goalsSpace} books={books} today={today} />
      <CommitCard goals={goalsSpace} books={books} today={today} />
      <p className="progress-explain">{score.explanation}</p>
      {weakTip && score.total !== null && <div className="progress-tip"><span><strong>Gợi ý tuần này · {weakTip.label}</strong><small>{weakTip.tip}</small></span>{onOpenArea && <button type="button" className="life-secondary" onClick={() => onOpenArea(weakTip.key)}>Mở<ChevronRight size={15} aria-hidden="true" /></button>}</div>}
      <ul className="score-areas">{score.areas.map(a => <li key={a.key} data-empty={a.score === null || undefined}>
        <div><strong>{a.label}</strong><span className="score-weight">{a.weight}%</span><b>{a.score ?? 'Chưa tính'}</b></div>
        <i className="ledger-bar"><b style={{ width: (a.score ?? 0) + '%' }} /></i>
        <small>{a.detail}</small>
      </li>)}</ul>
      <div className="records-card"><h3>8 tuần gần đây</h3>
        <ul className="sleep-bars progress-trend">{score.trend.map(w => <li key={w.weekStart}><span className="growth-bar"><em>{w.total ?? ''}</em><i><b style={{ height: (w.total ?? 0) / maxTrend * 100 + '%' }} /></i><small>{w.weekStart === score.weekStart ? 'Nay' : shortDate(w.weekStart)}</small></span></li>)}</ul>
      </div>
      <ArticleLink id="diem-tu-lap" />
      <p className="life-caption">Điểm chỉ nhìn nhịp sinh hoạt trong tuần, không đánh giá con người bạn. Mảng bạn chưa dùng không bị tính, trọng số chia lại cho các mảng còn lại. Mọi phép tính làm ngay trên máy này.</p>
    </section>}

    {tab === 'letters' && <LettersPanel coach={coachSpace} books={books} today={today} />}
    {tab === 'road' && <Program30Panel goals={goalsSpace} books={books} today={today} onOpenApp={openApp} />}
    {tab === 'records' && <RecordsPanel books={books} today={today} />}
    {tab === 'timeline' && <TimelinePanel books={books} today={today} />}

    {tab === 'badges' && <section className="life-records" aria-label="Huy hiệu">
      <div className="life-chips" role="group" aria-label="Lọc huy hiệu">{([['all', `Tất cả ${list.length}`], ['got', `Đã có ${got}`], ['near', `Sắp đạt ${list.filter(near).length}`]] as const).map(([id, label]) => <button type="button" key={id} className={filter === id ? 'selected' : ''} aria-pressed={filter === id} onClick={() => setFilter(id)}>{label}</button>)}</div>
      {(Object.keys(BADGE_GROUPS) as BadgeGroup[]).map(group => {
        const rows = visible.filter(b => b.group === group);
        return rows.length ? <div key={group}><h3 className="records-subhead">{BADGE_GROUPS[group]}</h3><ul className="badge-grid">{rows.map(b => <li key={b.key} data-unlocked={b.unlocked || undefined}>
          <span className="badge-medal" aria-hidden="true">{b.unlocked ? <Award size={22} /> : <Lock size={18} />}</span>
          <strong>{b.name}</strong><small>{b.desc}</small>
          {!b.unlocked && b.target > 1 && <><i className="ledger-bar"><b style={{ width: Math.round(b.current / b.target * 100) + '%' }} /></i><small className="badge-count">{b.current.toLocaleString('vi-VN')}/{b.target.toLocaleString('vi-VN')}</small></>}
          <span className="day-visually-hidden">{b.unlocked ? 'Đã đạt' : 'Chưa đạt'}</span>
        </li>)}</ul></div> : null;
      })}
      {!visible.length && <p className="commit-empty">{filter === 'got' ? 'Chưa có huy hiệu nào. Điểm danh một thói quen hoặc ghi một khoản chi là có huy hiệu đầu tiên.' : 'Chưa có huy hiệu nào đi được nửa đường.'}</p>}
      <p className="life-caption">Huy hiệu tính lại từ dữ liệu đang có trong các sổ. Xoá dữ liệu thì huy hiệu liên quan cũng mất.</p>
    </section>}

    {tab === 'level' && <section className="life-records" aria-label="Cấp độ">
      <div className="records-card"><h3><Trophy size={18} aria-hidden="true" />{level.xp.toLocaleString('vi-VN')} điểm kinh nghiệm</h3>
        <p className="life-caption">Mỗi lần điểm danh thói quen hoặc đánh dấu một ngày thử thách là 1 điểm.{level.next ? ` Còn ${level.toNext} điểm nữa lên “${level.next.name}”.` : ' Bạn đã ở cấp cao nhất.'}</p>
        {level.next && <i className="ledger-bar"><b style={{ width: level.progress + '%' }} /></i>}
      </div>
      <ol className="level-ladder">{LEVELS.map((l, i) => <li key={l.name} data-state={i < level.index ? 'past' : i === level.index ? 'now' : 'next'}>
        <span className="level-dot" aria-hidden="true"><Sprout size={16} /></span>
        <span><strong>{l.name}</strong><small>{l.desc} · từ {l.min} điểm</small></span>
        {i === level.index && <span className="due-chip" data-tone="done">Bạn ở đây</span>}
      </li>)}</ol>
    </section>}

    <label className="commit-check progress-toggle"><input type="checkbox" checked={shown} onChange={e => setShown(e.target.checked)} />Hiện Điểm Tự Lập ở trang Hôm nay</label>
  </div>;
}

export function SelfScoreTodayCard({ today, onOpen }: { today: string; onOpen: () => void }) {
  const { books, ready } = useScoreBooks(false);
  const [shown] = useScoreCardShown();
  const score = useMemo(() => selfScore(books, today, 2), [books, today]);
  if (!ready || !shown || score.total === null) return null;
  const weak = score.weakest ? AREAS.find(a => a.key === score.weakest!.key) : null;
  return <section className="today-daily-card score-today" aria-labelledby="score-today-title">
    <button type="button" className="score-today-main" onClick={onOpen}>
      <span className="progress-ring-wrap small"><Ring value={score.total} /><span><strong>{score.total}</strong></span></span>
      <span><strong id="score-today-title">Điểm Tự Lập tuần này</strong>
        <small>{score.deltaPrev !== null ? `${score.deltaPrev > 0 ? '+' : ''}${score.deltaPrev} so với tuần trước` : `Từ ${shortDate(score.weekStart)} đến hôm nay`}</small>
        {weak && <small>Mảng nên chăm: {weak.label}</small>}</span>
      <ChevronRight size={18} aria-hidden="true" />
    </button>
  </section>;
}

