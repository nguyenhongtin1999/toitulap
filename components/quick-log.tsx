'use client';
import { CornerDownLeft, Sparkles, Undo2 } from 'lucide-react';
import { useQuickLog } from './use-quick-log';
import { EXPENSE_CATEGORIES } from '../lib/life-spaces';
import { QUICK_EXAMPLES } from '../lib/ledger';

// One line to log money, a habit or a memory: “chi 35k cơm trưa”, “thu 500k làm thêm”, “điểm danh đọc sách”, “ký ức: bữa cơm cả nhà”.
// The result is shown before saving, and the last entry can be undone. The logic lives in use-quick-log.ts, shared with the Thu chi page of Ví.
export function QuickLog({ today, compact = false }: { today: string; compact?: boolean }) {
  const { ready, text, write, shown, setCategory, done, submit, undo } = useQuickLog(today);
  if (!ready) return null;
  return <section className={'quick-log' + (compact ? ' is-compact' : '')} aria-labelledby="quick-log-title">
    <h3 id="quick-log-title"><Sparkles size={17} aria-hidden="true" />Ghi nhanh</h3>
    <form onSubmit={event => { event.preventDefault(); submit(); }}>
      <input value={text} maxLength={300} enterKeyHint="done" placeholder="chi 35k cơm trưa · điểm danh… · ký ức: …" aria-label="Ghi nhanh bằng một câu" onChange={event => write(event.target.value)} />
      <button type="submit" className="life-primary" disabled={!text.trim()} aria-label="Ghi"><CornerDownLeft size={18} aria-hidden="true" /></button>
    </form>
    {shown ? <div className="quick-log-preview" data-kind={shown.kind}><p>{shown.kind === 'unknown' ? shown.summary : `Sẽ ghi: ${shown.summary}`}</p>
      {shown.kind === 'expense' && <div className="life-chips" role="group" aria-label="Đổi danh mục">{EXPENSE_CATEGORIES.map(c => <button type="button" key={c} className={shown.expense.category === c ? 'selected' : ''} aria-pressed={shown.expense.category === c} onClick={() => setCategory(c)}>{c}</button>)}</div>}
    </div> : !done && <div className="quick-log-examples">{QUICK_EXAMPLES.map(example => <button type="button" key={example} onClick={() => write(example)}>{example}</button>)}</div>}
    {done && <p className="quick-log-result" role="status" data-error={done.error || undefined}>{done.summary}{done.undo && <button type="button" onClick={undo}><Undo2 size={14} aria-hidden="true" />Hoàn tác</button>}</p>}
  </section>;
}
