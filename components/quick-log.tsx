'use client';
import { useMemo, useState } from 'react';
import { CornerDownLeft, Sparkles, Undo2 } from 'lucide-react';
import { useLifeSpace } from './use-life-space';
import { EXPENSE_CATEGORIES } from '../lib/life-spaces';
import { QUICK_EXAMPLES, expenseChange, expenseHistory, incomeChange, parseQuickLog, type Expense } from '../lib/ledger';
import { checkId, habitViews, toggleCheck } from '../lib/habits';
import type { LifeChange } from '../lib/life-spaces';
import { memoryChange } from '../lib/reflect';

// One line to log money, a habit or a memory: “chi 35k cơm trưa”, “thu 500k làm thêm”, “điểm danh đọc sách”, “ký ức: bữa cơm cả nhà”.
// The result is shown before saving, and the last entry can be undone.
export function QuickLog({ today, compact = false }: { today: string; compact?: boolean }) {
  const money = useLifeSpace('money'), habits = useLifeSpace('habits'), reflect = useLifeSpace('reflect');
  const [text, setText] = useState(''), [category, setCategory] = useState<Expense['category'] | null>(null);
  const [done, setDone] = useState<{ summary: string; undo: { space: 'money' | 'habits' | 'reflect'; change: LifeChange } | null; error?: boolean } | null>(null);
  const habitList = useMemo(() => habitViews(habits.items, today).map(view => ({ id: view.id, name: view.habit.name, doneToday: view.doneToday })), [habits.items, today]);
  const history = useMemo(() => expenseHistory(money.items), [money.items]);
  const parsed = useMemo(() => text.trim() ? parseQuickLog(text, habitList, history) : null, [text, habitList, history]);
  const shown = parsed?.kind === 'expense' && category ? { ...parsed, expense: { ...parsed.expense, category }, summary: parsed.summary.replace(parsed.expense.category, category) } : parsed;
  const submit = () => {
    if (!shown || shown.kind === 'unknown') { if (shown) setDone({ summary: shown.summary, undo: null, error: true }); return; }
    if (shown.kind === 'habit') {
      const habit = habitList.find(row => row.id === shown.habitId)!;
      if (habit.doneToday) { setDone({ summary: `“${habit.name}” đã được điểm danh hôm nay rồi.`, undo: null }); setText(''); return; }
      const result = habits.apply([toggleCheck(habit.id, today, false)]);
      setDone(result.ok ? { summary: `Đã ${shown.summary.charAt(0).toLowerCase()}${shown.summary.slice(1)}.`, undo: { space: 'habits', change: { id: checkId(habit.id, today), deleted: true } } } : { summary: result.reason, undo: null, error: true });
    } else if (shown.kind === 'memory') {
      const change = memoryChange(null, { title: shown.title, story: shown.story, year: Number(today.slice(0, 4)), month: Number(today.slice(5, 7)), dayOfMonth: Number(today.slice(8, 10)), approx: false, people: '', place: '', photos: [], tag: 'other' });
      const result = reflect.apply([change]);
      setDone(result.ok ? { summary: `Đã cất ký ức “${shown.title}” vào Ký ức & bài học.`, undo: { space: 'reflect', change: { id: change.id, deleted: true } } } : { summary: result.reason, undo: null, error: true });
    } else {
      const change = shown.kind === 'expense' ? expenseChange(null, today, shown.expense) : incomeChange(null, today, shown.income);
      const result = money.apply([change]);
      setDone(result.ok ? { summary: `Đã ghi: ${shown.summary}.`, undo: { space: 'money', change: { id: change.id, deleted: true } } } : { summary: result.reason, undo: null, error: true });
    }
    setText(''); setCategory(null);
  };
  const undo = () => {
    if (!done?.undo) return;
    const result = (done.undo.space === 'money' ? money : done.undo.space === 'reflect' ? reflect : habits).apply([done.undo.change]);
    setDone({ summary: result.ok ? 'Đã hoàn tác.' : result.reason, undo: null, error: !result.ok });
  };
  if (!money.ready || !habits.ready || !reflect.ready) return null;
  return <section className={'quick-log' + (compact ? ' is-compact' : '')} aria-labelledby="quick-log-title">
    <h3 id="quick-log-title"><Sparkles size={17} aria-hidden="true" />Ghi nhanh</h3>
    <form onSubmit={event => { event.preventDefault(); submit(); }}>
      <input value={text} maxLength={300} enterKeyHint="done" placeholder="chi 35k cơm trưa · điểm danh… · ký ức: …" aria-label="Ghi nhanh bằng một câu" onChange={event => { setText(event.target.value); setCategory(null); setDone(null); }} />
      <button type="submit" className="life-primary" disabled={!text.trim()} aria-label="Ghi"><CornerDownLeft size={18} aria-hidden="true" /></button>
    </form>
    {shown ? <div className="quick-log-preview" data-kind={shown.kind}><p>{shown.kind === 'unknown' ? shown.summary : `Sẽ ghi: ${shown.summary}`}</p>
      {shown.kind === 'expense' && <div className="life-chips" role="group" aria-label="Đổi danh mục">{EXPENSE_CATEGORIES.map(c => <button type="button" key={c} className={shown.expense.category === c ? 'selected' : ''} aria-pressed={shown.expense.category === c} onClick={() => setCategory(c)}>{c}</button>)}</div>}
    </div> : !done && <div className="quick-log-examples">{QUICK_EXAMPLES.map(example => <button type="button" key={example} onClick={() => setText(example)}>{example}</button>)}</div>}
    {done && <p className="quick-log-result" role="status" data-error={done.error || undefined}>{done.summary}{done.undo && <button type="button" onClick={undo}><Undo2 size={14} aria-hidden="true" />Hoàn tác</button>}</p>}
  </section>;
}
