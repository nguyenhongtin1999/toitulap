'use client';
import { useEffect, useMemo, useRef } from 'react';
import { useAccount } from './account-provider';
import { lifeOwner, lifeStoreFor, useLifeSpace } from './use-life-space';
import { useMoneyBook } from './use-money-book';
import { subscribeAppStorage } from '../lib/app-storage';
import { useLazyModule } from './lazy-section';
import { useScoreBooks } from './progress-today';
import { quickFixesLoader } from '../lib/quick-fixes-loader';
import { AREAS, selfScore } from '../lib/self-score';
import { isPlayEdition } from '../lib/store-edition';
import type { QuickBooks, QuickExtras, QuickFollow } from '../lib/quick-summary';

/** The life spaces Xem nhanh reads (same order as the hooks below). */
export const QUICK_SPACES = ['money', 'garage', 'home', 'papers', 'health', 'people', 'petcare', 'learning', 'goals', 'reflect', 'habits', 'chores', 'mood', 'fixes', 'kitchen'] as const;

/**
 * Tự cập nhật: gọi onChange mỗi khi một kho Xem nhanh đang đọc đổi trong lúc trang mở
 * (sửa trên máy này, ở cửa sổ khác, hoặc đồng bộ từ tài khoản), kể cả các ghi chép cũ (lịch, Ví sổ chi, checklist…).
 */
export function useQuickChanges(onChange: () => void) {
  const account = useAccount(), owner = lifeOwner(account), member = owner !== 'guest';
  const latest = useRef(onChange);
  useEffect(() => { latest.current = onChange; });
  useEffect(() => {
    const call = () => latest.current();
    const stops = QUICK_SPACES.map(space => lifeStoreFor(space, owner, member).subscribe(call));
    stops.push(subscribeAppStorage(call));
    return () => stops.forEach(stop => stop());
  }, [owner, member]);
}

// Xem nhanh và trang Thông báo đọc đúng những kho mà ứng dụng và thẻ Hôm nay đang đọc, nên các nơi luôn khớp số.
export function useQuickBooks(today: string): { ready: boolean; books: QuickBooks | null; play: boolean; hasFixes: boolean; follows: QuickFollow[] | null } {
  const money = useMoneyBook(), garage = useLifeSpace('garage'), home = useLifeSpace('home'), papers = useLifeSpace('papers'),
    health = useLifeSpace('health'), people = useLifeSpace('people'), petcare = useLifeSpace('petcare'), learning = useLifeSpace('learning'),
    goals = useLifeSpace('goals'), reflect = useLifeSpace('reflect'), habits = useLifeSpace('habits'), chores = useLifeSpace('chores'),
    mood = useLifeSpace('mood'), fixes = useLifeSpace('fixes'), kitchen = useLifeSpace('kitchen');
  const ready = [money, garage, home, papers, health, people, petcare, learning, goals, reflect, habits, chores, mood, fixes, kitchen].every(space => space.ready);
  const books = useMemo<QuickBooks>(() => ({
    money: money.items, garage: garage.items, home: home.items, papers: papers.items, health: health.items, people: people.items, petcare: petcare.items,
    learning: learning.items, goals: goals.items, reflect: reflect.items, habits: habits.items, chores: chores.items, mood: mood.items, kitchen: kitchen.items,
  }), [money.items, garage.items, home.items, papers.items, health.items, people.items, petcare.items, learning.items, goals.items, reflect.items, habits.items, chores.items, mood.items, kitchen.items]);
  // Bài Gỡ rối nhanh nằm ngoài gói chính: chỉ tải khi bạn đã lưu bài, vì chỉ khi đó mới có hẹn làm tiếp.
  const hasFixes = fixes.ready && fixes.items.some(item => item.kind === 'fix');
  const fixesModule = useLazyModule(quickFixesLoader, hasFixes, false).module;
  const follows = useMemo<QuickFollow[] | null>(() => hasFixes && fixesModule
    ? fixesModule.fixFollowsDue(fixesModule.fixStates(fixes.items), today).map(row => ({ ref: row.fix.ref, title: row.fix.title, late: row.late, waiting: row.follow.kind === 'waiting' }))
    : null, [hasFixes, fixesModule, fixes.items, today]);
  return useMemo(() => ({ ready, books: ready ? books : null, play: isPlayEdition(), hasFixes, follows }), [ready, books, hasFixes, follows]);
}

export function useQuickSources(today: string): { ready: boolean; extras: Omit<QuickExtras, 'schedule'> } {
  const quick = useQuickBooks(today);
  const scoreBooks = useScoreBooks(false);
  const score = useMemo(() => {
    if (!scoreBooks.ready) return null;
    const result = selfScore(scoreBooks.books, today, 2), weakest = result.weakest ? AREAS.find(area => area.key === result.weakest!.key)?.label ?? null : null;
    return { total: result.total, weakest };
  }, [scoreBooks.books, scoreBooks.ready, today]);
  return useMemo(() => ({ ready: quick.ready, extras: { books: quick.books, play: quick.play, hasFixes: quick.hasFixes, follows: quick.follows, score } }), [quick, score]);
}
