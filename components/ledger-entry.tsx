'use client';
// Biểu mẫu ghi một khoản đã chi, đã thu. Sổ chi tiêu và mọi nút “Ghi chi”, “Ghi thu” của Ví dùng chung một biểu mẫu này,
// nên bấm ở đâu thì khoản vừa ghi cũng vào Sổ chi tiêu và tính ngay vào “Đã chi”, “Đã thu”.
import { useState } from 'react';
import { LifeDialog } from './life-dialog';
import { useLife } from './life-workspace';
import { useLifeSpace } from './use-life-space';
import { EXPENSE_CATEGORIES, EXPENSE_EMOTIONS, INCOME_SOURCES, PAYMENT_METHODS } from '../lib/life-spaces';
import { EMOTION_LABELS, METHOD_LABELS, amountOf, expenseChange, incomeChange, vnd, type Expense, type Income } from '../lib/ledger';
import { addEnvelopeExpense } from '../lib/money-book';
import { activeBudget } from '../lib/wallet-budget.mjs';

export type LedgerEntry = { id: string | null; kind: 'expense' | 'income'; amount: string; day: string; category: Expense['category']; source: Income['source']; note: string; method: Expense['method']; emotion: Expense['emotion'] };
export type LedgerSaved = { kind: LedgerEntry['kind']; amount: number; emotion: Expense['emotion']; isNew: boolean };
export const newEntry = (kind: LedgerEntry['kind'], day: string): LedgerEntry => ({ id: null, kind, amount: '', day, category: 'Ăn uống', source: 'Lương', note: '', method: null, emotion: null });
export const entryOf = (row: { id: string; day: string; kind: string; data: unknown }): LedgerEntry => {
  if (row.kind === 'income') { const i = row.data as Income; return { ...newEntry('income', row.day), id: row.id, amount: String(i.amount), source: i.source, note: i.note }; }
  const e = row.data as Expense;
  return { ...newEntry('expense', row.day), id: row.id, amount: String(e.amount), category: e.category, note: e.note, method: e.method, emotion: e.emotion };
};

export function LedgerEntryDialog({ entry, today, notify, onClose, onSaved }: { entry: LedgerEntry; today: string; notify: (message: string) => void; onClose: () => void; onSaved?: (saved: LedgerSaved) => void }) {
  const money = useLifeSpace('money'), life = useLife();
  const [form, setForm] = useState(entry), [envelope, setEnvelope] = useState(''), [error, setError] = useState('');
  const patch = (next: Partial<LedgerEntry>) => { setForm({ ...form, ...next }); setError(''); };
  const open = life.ready && !life.conflicts.finance, finance = life.values.finance;
  // Kỳ này đang chia tiền theo phần thì khoản mới có thể trừ thẳng vào một phần; để trống là ghi vào Sổ chi tiêu.
  const cycle = open && !form.id && form.kind === 'expense' ? activeBudget(finance) as NonNullable<typeof finance.budget>['cycles'][number] | null : null;
  const linked = cycle?.envelopes.find(e => e.id === envelope) ?? null;
  const apply = (changes: Parameters<typeof money.apply>[0], message: string) => { const r = money.apply(changes); if (r.ok) notify(message); else setError(r.reason); return r.ok; };
  const save = () => {
    const amount = amountOf(form.amount), note = form.note.trim();
    if (!amount || amount > 2_000_000_000) { setError('Nhập số tiền, ví dụ 35000 hoặc 35k.'); return; }
    if (!form.day || form.day > today) { setError('Chọn ngày không ở tương lai.'); return; }
    if (linked) {
      try { if (!life.set('finance', addEnvelopeExpense(finance, { title: note, amount, day: form.day, envelopeId: linked.id, category: form.category }))) { setError('Chưa lưu được. Kiểm tra bộ nhớ của trình duyệt rồi thử lại.'); return; } }
      catch (cause) { setError((cause as Error).message); return; }
      notify(`Đã ghi khoản chi ${vnd(amount)} vào phần ${linked.name}.`);
    } else {
      const change = form.kind === 'expense'
        ? expenseChange(form.id, form.day, { amount, category: form.category, note, method: form.method, emotion: form.emotion })
        : incomeChange(form.id, form.day, { amount, source: form.source, note });
      if (!apply([change], form.id ? 'Đã lưu thay đổi.' : `Đã ghi ${form.kind === 'expense' ? 'khoản chi' : 'khoản thu'} ${vnd(amount)}.`)) return;
    }
    onClose();
    onSaved?.({ kind: form.kind, amount, emotion: linked ? null : form.emotion, isNew: !form.id });
  };
  const typed = form.amount ? amountOf(form.amount) : null;
  return <LifeDialog title={form.id ? 'Sửa khoản' : form.kind === 'expense' ? 'Ghi khoản chi' : 'Ghi khoản thu'} onClose={onClose} className="wallet-genz-sheet wb-panel ledger-entry" initialFocus={form.id ? 'first-control' : 'field'} scrollBody footer={<div className="life-actions">{form.id ? <button type="button" className="life-secondary" onClick={() => { if (apply([{ id: form.id!, deleted: true }], 'Đã xoá khoản này.')) onClose(); }}>Xoá</button> : <button type="button" className="life-secondary" onClick={onClose}>Huỷ</button>}<button type="button" className="life-primary" onClick={save}>Lưu</button></div>}>
    {!form.id && <div className="life-chips" role="group" aria-label="Loại khoản">{(['expense', 'income'] as const).map(k => <button type="button" key={k} className={form.kind === k ? 'selected' : ''} aria-pressed={form.kind === k} onClick={() => patch({ kind: k })}>{k === 'expense' ? 'Khoản chi' : 'Khoản thu'}</button>)}</div>}
    <label>Số tiền<input inputMode="decimal" value={form.amount} placeholder="35000 hoặc 35k" onChange={e => patch({ amount: e.target.value })} /></label>
    {typed !== null && <p className="life-caption">= {vnd(typed)}</p>}
    {form.kind === 'expense'
      ? <label>Danh mục<select value={form.category} onChange={e => patch({ category: e.target.value as Expense['category'] })}>{EXPENSE_CATEGORIES.map(c => <option key={c}>{c}</option>)}</select></label>
      : <label>Nguồn thu<select value={form.source} onChange={e => patch({ source: e.target.value as Income['source'] })}>{INCOME_SOURCES.map(c => <option key={c}>{c}</option>)}</select></label>}
    <label>Ngày<input type="date" max={today} value={form.day} onChange={e => patch({ day: e.target.value })} /></label>
    <label>Ghi chú<input maxLength={linked ? 120 : 200} value={form.note} placeholder={form.kind === 'expense' ? 'cơm trưa, đổ xăng…' : 'lương tháng 11…'} onChange={e => patch({ note: e.target.value })} /></label>
    {cycle && cycle.envelopes.length > 0 && <label>Phần dành của kỳ (tuỳ chọn)<select value={envelope} onChange={e => { setEnvelope(e.target.value); setError(''); }}><option value="">Không trừ vào phần nào</option>{cycle.envelopes.map(e => <option key={e.id} value={e.id}>{e.name}</option>)}</select></label>}
    {form.kind === 'expense' && !linked && <details className="life-details" open={!!(entry.method || entry.emotion) || undefined}><summary>Thêm cách trả, cảm xúc (tuỳ chọn)</summary><label>Cách trả<select value={form.method ?? ''} onChange={e => patch({ method: (e.target.value || null) as Expense['method'] })}><option value="">Không ghi</option>{PAYMENT_METHODS.map(m => <option key={m} value={m}>{METHOD_LABELS[m]}</option>)}</select></label>
      <label>Lúc chi, mình đang…<select value={form.emotion ?? ''} onChange={e => patch({ emotion: (e.target.value || null) as Expense['emotion'] })}><option value="">Không ghi</option>{EXPENSE_EMOTIONS.map(m => <option key={m} value={m}>{EMOTION_LABELS[m]}</option>)}</select></label></details>}
    {!form.id && open && finance.balance !== '' && <p className="life-caption">Số dư trong Ví là số bạn tự nhập, khoản này không tự {form.kind === 'expense' ? 'trừ' : 'cộng'} vào đó.</p>}
    {error && <p className="habits-error" role="alert">{error}</p>}
  </LifeDialog>;
}
