'use client';
import { useMemo } from 'react';
import { useLifeSpace } from './use-life-space';
import { useLazyModule } from './lazy-section';
import { useScoreBooks } from './progress-today';
import { quickFixesLoader } from '../lib/quick-fixes-loader';
import { AREAS, selfScore } from '../lib/self-score';
import { isPlayEdition } from '../lib/store-edition';
import type { QuickBooks, QuickExtras, QuickFollow } from '../lib/quick-summary';

// Xem nhanh đọc đúng những kho mà ứng dụng và thẻ Hôm nay đang đọc, nên hai nơi luôn khớp số.
export function useQuickSources(today: string): { ready: boolean; extras: Omit<QuickExtras, 'schedule'> } {
  const money = useLifeSpace('money'), garage = useLifeSpace('garage'), home = useLifeSpace('home'), papers = useLifeSpace('papers'),
    health = useLifeSpace('health'), people = useLifeSpace('people'), petcare = useLifeSpace('petcare'), learning = useLifeSpace('learning'),
    goals = useLifeSpace('goals'), reflect = useLifeSpace('reflect'), habits = useLifeSpace('habits'), chores = useLifeSpace('chores'),
    mood = useLifeSpace('mood'), fixes = useLifeSpace('fixes');
  const ready = [money, garage, home, papers, health, people, petcare, learning, goals, reflect, habits, chores, mood, fixes].every(space => space.ready);
  const books = useMemo<QuickBooks>(() => ({
    money: money.items, garage: garage.items, home: home.items, papers: papers.items, health: health.items, people: people.items, petcare: petcare.items,
    learning: learning.items, goals: goals.items, reflect: reflect.items, habits: habits.items, chores: chores.items, mood: mood.items,
  }), [money.items, garage.items, home.items, papers.items, health.items, people.items, petcare.items, learning.items, goals.items, reflect.items, habits.items, chores.items, mood.items]);
  // Bài Gỡ rối nhanh nằm ngoài gói chính: chỉ tải khi bạn đã lưu bài, vì chỉ khi đó mới có hẹn làm tiếp.
  const hasFixes = fixes.ready && fixes.items.some(item => item.kind === 'fix');
  const fixesModule = useLazyModule(quickFixesLoader, hasFixes, false).module;
  const follows = useMemo<QuickFollow[] | null>(() => hasFixes && fixesModule
    ? fixesModule.fixFollowsDue(fixesModule.fixStates(fixes.items), today).map(row => ({ ref: row.fix.ref, title: row.fix.title, late: row.late, waiting: row.follow.kind === 'waiting' }))
    : null, [hasFixes, fixesModule, fixes.items, today]);
  const scoreBooks = useScoreBooks(false);
  const score = useMemo(() => {
    if (!scoreBooks.ready) return null;
    const result = selfScore(scoreBooks.books, today, 2), weakest = result.weakest ? AREAS.find(area => area.key === result.weakest!.key)?.label ?? null : null;
    return { total: result.total, weakest };
  }, [scoreBooks.books, scoreBooks.ready, today]);
  return useMemo(() => ({ ready, extras: { books: ready ? books : null, play: isPlayEdition(), hasFixes, follows, score } }), [ready, books, hasFixes, follows, score]);
}
