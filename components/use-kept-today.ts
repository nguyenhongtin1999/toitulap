'use client';
import { useMemo } from 'react';
import { keptToday, type KeptRow } from '../lib/kept-today';
import { quickFixesLoader } from '../lib/quick-fixes-loader';
import { todayReminders } from '../lib/today-view.mjs';
import type { Reminder } from '../lib/everyday';
import type { PersonalTask } from '../lib/task-board';
import { useDueSoon } from './commitments-workspace';
import { useSickDay } from './health-more';
import { useLazyModule } from './lazy-section';
import { useLife } from './life-workspace';
import { useLifeSpace } from './use-life-space';

export type DayReminder = Reminder & { occurrence: string };
/** Những mốc người dùng đã ghi cho hôm nay, đọc từ các sổ trong app. `locked`: Nhật ký đang cần đối chiếu thì chưa hiện lời nhắc. */
export function useKeptToday({ day, minute, at, tasks, locked }: { day: string; minute: number; at: number; tasks: readonly PersonalTask[]; locked: boolean }): { rows: KeptRow[]; reminders: DayReminder[] } {
  const life = useLife(), health = useLifeSpace('health'), people = useLifeSpace('people'), reflect = useLifeSpace('reflect'), chores = useLifeSpace('chores'), plan = useLifeSpace('plan'), kitchen = useLifeSpace('kitchen'), fixes = useLifeSpace('fixes');
  const due = useDueSoon(day, 3, 'all'), meals = life.values.pantry.meals, stored = life.values.diary.reminders;
  // Dữ liệu Gỡ rối nhanh nằm ngoài gói chính: chỉ tải khi có bài đã lưu, vì chỉ khi đó mới có hẹn làm tiếp.
  const fixModule = useLazyModule(quickFixesLoader, fixes.ready && fixes.items.some(item => item.kind === 'fix'), false).module;
  useSickDay(day);
  const reminders = useMemo(() => locked ? [] : todayReminders(stored, at) as DayReminder[], [locked, stored, at]);
  const follows = useMemo(() => fixModule ? fixModule.fixFollowsDue(fixModule.fixStates(fixes.items), day) : [], [fixModule, fixes.items, day]);
  const today = useMemo(() => tasks.filter(row => row.promoted && !row.done && !row.deletedAt && !row.archivedAt && row.dueOn === day), [tasks, day]);
  const rows = useMemo(() => keptToday({ day, minute, health: health.items, people: people.items, reflect: reflect.items, chores: chores.items, plan: plan.items, kitchen: kitchen.items, meals, reminders, tasks: today, due, fixes: follows }), [day, minute, health.items, people.items, reflect.items, chores.items, plan.items, kitchen.items, meals, reminders, today, due, follows]);
  return { rows, reminders };
}
