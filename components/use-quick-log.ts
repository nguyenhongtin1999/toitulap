'use client';
// Ghi nhanh bằng một câu: “chi 35k cơm trưa”, “thu 500k làm thêm”, “điểm danh đọc sách”, “ký ức: bữa cơm cả nhà”. Phần xử lý dùng chung cho ô ghi nhanh ở Hôm nay
// (quick-log.tsx) và ở trang Thu chi của Ví (ledger-workspace.tsx): hai nơi trình bày khác nhau nhưng hiểu câu, lưu và hoàn tác như nhau.
import { useMemo, useState } from 'react';
import { useLifeSpace } from './use-life-space';
import type { LifeChange } from '../lib/life-spaces';
import { expenseChange, expenseHistory, incomeChange, parseQuickLog, type Expense } from '../lib/ledger';
import { checkId, habitViews, toggleCheck } from '../lib/habits';
import { memoryChange } from '../lib/reflect';

export type QuickDone = { summary: string; undo: { space: 'money' | 'habits' | 'reflect'; changes: LifeChange[] } | null; error?: boolean };
export function useQuickLog(today: string) {
  const money = useLifeSpace('money'), habits = useLifeSpace('habits'), reflect = useLifeSpace('reflect');
  const [text, setText] = useState(''), [category, setCategory] = useState<Expense['category'] | null>(null), [done, setDone] = useState<QuickDone | null>(null);
  const habitList = useMemo(() => habitViews(habits.items, today).map(view => ({ id: view.id, name: view.habit.name, doneToday: view.doneToday })), [habits.items, today]);
  const history = useMemo(() => expenseHistory(money.items), [money.items]);
  const parsed = useMemo(() => text.trim() ? parseQuickLog(text, habitList, history) : null, [text, habitList, history]);
  const shown = parsed?.kind === 'expense' && category ? { ...parsed, expense: { ...parsed.expense, category }, summary: parsed.summary.replace(parsed.expense.category, category) } : parsed;
  const write = (next: string) => { setText(next); setCategory(null); setDone(null); };
  const submit = () => {
    if (!shown || shown.kind === 'unknown') { if (shown) setDone({ summary: shown.summary, undo: null, error: true }); return; }
    if (shown.kind === 'habit') {
      const habit = habitList.find(row => row.id === shown.habitId)!;
      if (habit.doneToday) { setDone({ summary: `“${habit.name}” đã được điểm danh hôm nay rồi.`, undo: null }); setText(''); return; }
      const result = habits.apply([toggleCheck(habit.id, today, false)]);
      setDone(result.ok ? { summary: `Đã ${shown.summary.charAt(0).toLowerCase()}${shown.summary.slice(1)}.`, undo: { space: 'habits', changes: [{ id: checkId(habit.id, today), deleted: true }] } } : { summary: result.reason, undo: null, error: true });
    } else if (shown.kind === 'memory') {
      const change = memoryChange(null, { title: shown.title, story: shown.story, year: Number(today.slice(0, 4)), month: Number(today.slice(5, 7)), dayOfMonth: Number(today.slice(8, 10)), approx: false, people: '', place: '', photos: [], tag: 'other' });
      const result = reflect.apply([change]);
      setDone(result.ok ? { summary: `Đã cất ký ức “${shown.title}” vào Ký ức & bài học.`, undo: { space: 'reflect', changes: [{ id: change.id, deleted: true }] } } : { summary: result.reason, undo: null, error: true });
    } else {
      const change = shown.kind === 'expense' ? expenseChange(null, today, shown.expense) : incomeChange(null, today, shown.income);
      const result = money.apply([change]);
      setDone(result.ok ? { summary: `Đã ghi: ${shown.summary}.`, undo: { space: 'money', changes: [{ id: change.id, deleted: true }] } } : { summary: result.reason, undo: null, error: true });
    }
    setText(''); setCategory(null);
  };
  const undo = () => {
    if (!done?.undo) return;
    const result = (done.undo.space === 'money' ? money : done.undo.space === 'reflect' ? reflect : habits).apply(done.undo.changes);
    setDone({ summary: result.ok ? 'Đã hoàn tác.' : result.reason, undo: null, error: !result.ok });
  };
  return { ready: money.ready && habits.ready && reflect.ready, text, write, shown, /** Danh mục đoán từ câu, trước khi người dùng đổi. */ guess: parsed?.kind === 'expense' ? parsed.expense.category : null, setCategory, done, setDone, submit, undo };
}
