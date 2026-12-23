'use client';
// Thẻ Điểm Tự Lập trên Hôm nay, cùng phần tính điểm dùng chung với màn Điểm Tự Lập.
// Tách khỏi progress-workspace.tsx để màn đó tải riêng, còn thẻ Hôm nay vẫn nằm trong gói chính.
import { useMemo } from 'react';
import { ChevronRight } from 'lucide-react';
import { useLifeSpace } from './use-life-space';
import { useMoneyBook } from './use-money-book';
import { useDeviceToggle } from './device-toggle';
import { useMealWater } from './wellness-panel';
import { useLife } from './life-workspace';
import { toolCounts } from '../lib/tidy-more';
import { AREAS, selfScore, type ScoreBooks } from '../lib/self-score';

export const shortDate = (day: string) => `${Number(day.slice(8, 10))}/${Number(day.slice(5, 7))}`;

export const useScoreCardShown = () => useDeviceToggle('ttl-self-score-today-v1');

export function useScoreBooks(all: boolean): { books: ScoreBooks; ready: boolean } {
  const habits = useLifeSpace('habits'), money = useMoneyBook(), chores = useLifeSpace('chores'), health = useLifeSpace('health'), learning = useLifeSpace('learning'), goals = useLifeSpace('goals');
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

export function Ring({ value }: { value: number | null }) {
  const r = 46, c = 2 * Math.PI * r, v = value ?? 0;
  return <svg className="score-ring" viewBox="0 0 108 108" aria-hidden="true"><circle cx="54" cy="54" r={r} className="score-ring-track" /><circle cx="54" cy="54" r={r} className="score-ring-value" strokeDasharray={`${c * v / 100} ${c}`} transform="rotate(-90 54 54)" /></svg>;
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
