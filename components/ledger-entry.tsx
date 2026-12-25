'use client';
// Biểu mẫu ghi một khoản đã chi, đã thu. Sổ chi tiêu và mọi nút “Ghi chi”, “Ghi thu” của Ví dùng chung một biểu mẫu này,
// nên bấm ở đâu thì khoản vừa ghi cũng vào Sổ chi tiêu và tính ngay vào “Đã chi”, “Đã thu”.
import { useMemo, useState } from 'react';
import { ArrowDownLeft, ArrowLeftRight, ArrowUpRight, Banknote, CreditCard, Smartphone } from 'lucide-react';
import { PanelActions, PanelAmount, PanelDay, PanelIdeas, PanelMore, PanelNote, PanelPick, PanelSelect, PanelText, WalletPanel, type PanelTone } from './wallet-panel';
import { CATEGORY_TONES } from './wallet-home-cards';
import { useMoneyBook } from './use-money-book';
import { useLife } from './life-workspace';
import { EXPENSE_CATEGORIES, EXPENSE_EMOTIONS, INCOME_SOURCES, PAYMENT_METHODS } from '../lib/life-spaces';
import { EMOTION_LABELS, METHOD_LABELS, amountOf, expenseChange, guessExpenseCategory, guessIncomeSource, incomeChange, learnedCategory, expenseHistory, monthOf, monthSummary, templateChange, templatesOf, vnd, type Expense, type Income } from '../lib/ledger';
import { frequentExpenses, type Frequent } from '../lib/wallet-panel';
import { compactMoney } from '../lib/wallet-widget';
import { CATEGORY_PICTURES, INCOME_PICTURES, linePicture } from '../lib/wallet-picture';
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

const METHOD_ICONS = { cash: Banknote, transfer: ArrowLeftRight, card: CreditCard, ewallet: Smartphone } as const;
/** `hidden`: đang ẩn số tiền ở trang Ví thì bảng này cũng không nêu tổng đã chi. */
export function LedgerEntryDialog({ entry, today, hidden, notify, onClose, onSaved }: { entry: LedgerEntry; today: string; hidden?: boolean; notify: (message: string) => void; onClose: () => void; onSaved?: (saved: LedgerSaved) => void }) {
  const money = useMoneyBook(), life = useLife();
  // `chosen`: người dùng đã tự chạm chọn danh mục hay nguồn thu thì ghi chú không đổi lựa chọn ấy nữa. `done`: khoản vừa lưu bằng “Lưu, ghi tiếp”.
  const [form, setForm] = useState(entry), [envelope, setEnvelope] = useState(''), [error, setError] = useState(''), [chosen, setChosen] = useState(!!entry.id || entry.category !== 'Ăn uống'), [picked, setPicked] = useState<Frequent | null>(null), [done, setDone] = useState('');
  const patch = (next: Partial<LedgerEntry>) => { setForm({ ...form, ...next }); setError(''); };
  const spending = form.kind === 'expense', open = life.ready && !life.conflicts.finance, finance = life.values.finance;
  // Kỳ này đang chia tiền theo phần thì khoản mới có thể trừ thẳng vào một phần; để trống là ghi vào Sổ chi tiêu.
  const cycle = open && !form.id && spending ? activeBudget(finance) as NonNullable<typeof finance.budget>['cycles'][number] | null : null;
  const linked = cycle?.envelopes.find(e => e.id === envelope) ?? null, typed = amountOf(form.amount);
  const often = useMemo(() => entry.id ? [] : frequentExpenses(money.own, today), [money.own, today, entry.id]), history = useMemo(() => expenseHistory(money.own), [money.own]);
  // Đã chi bao nhiêu cho danh mục này trong tháng của khoản, kể cả khoản đang nhập, để biết còn trong hạn mức hay không.
  const month = useMemo(() => monthSummary(money.items, monthOf(form.day || today), today), [money.items, form.day, today]), group = month.categories.find(c => c.category === form.category);
  const old = entry.id && entry.kind === 'expense' && entry.category === form.category && monthOf(entry.day) === month.month ? amountOf(entry.amount) ?? 0 : 0, sum = (group?.spent ?? 0) - old + (typed ?? 0), left = group?.limit ? group.limit - sum : null;
  const status = hidden || !spending || !sum ? '' : left === null ? `tháng ${Number(month.month.slice(5))}: ${vnd(sum)}` : left < 0 ? `vượt hạn mức ${vnd(-left)}` : `còn ${vnd(left)} trong hạn mức`;
  const write = (note: string) => {
    const next: Partial<LedgerEntry> = { note };
    if (!chosen && note.trim().length > 1) { if (spending) { const guess = learnedCategory(note, history) ?? guessExpenseCategory(note); if (guess !== 'Khác') next.category = guess; } else { const guess = guessIncomeSource(note); if (guess !== 'Khác') next.source = guess; } }
    patch(next);
  };
  const reuse = (f: Frequent) => { setPicked(f); setChosen(true); patch({ amount: String(f.amount), category: f.category, note: f.title, method: f.method ?? form.method }); };
  const save = (more: boolean) => {
    const amount = amountOf(form.amount), note = form.note.trim();
    if (!amount || amount > 2_000_000_000) { setError('Nhập số tiền, ví dụ 35000 hoặc 35k.'); return; }
    if (!form.day || form.day > today) { setError('Chọn ngày không ở tương lai.'); return; }
    let message: string;
    if (linked) {
      try { if (!life.set('finance', addEnvelopeExpense(finance, { title: note, amount, day: form.day, envelopeId: linked.id, category: form.category }))) { setError('Chưa lưu được. Kiểm tra bộ nhớ của trình duyệt rồi thử lại.'); return; } }
      catch (cause) { setError((cause as Error).message); return; }
      message = `Đã ghi khoản chi ${vnd(amount)} vào phần ${linked.name}.`;
    } else {
      const change = spending
        ? expenseChange(form.id, form.day, { amount, category: form.category, note, method: form.method, emotion: form.emotion })
        : incomeChange(form.id, form.day, { amount, source: form.source, note });
      const template = spending && picked?.template && picked.title === note ? templatesOf(money.own).find(t => t.id === picked.template) : undefined;
      const result = money.apply(template ? [change, templateChange(template.id, { ...template.template, uses: template.template.uses + 1 })] : [change]);
      if (!result.ok) { setError(result.reason); return; }
      message = form.id ? 'Đã lưu thay đổi.' : `Đã ghi ${spending ? 'khoản chi' : 'khoản thu'} ${vnd(amount)}.`;
    }
    onSaved?.({ kind: form.kind, amount, emotion: linked || !spending ? null : form.emotion, isNew: !form.id });
    if (!more) { notify(message); onClose(); return; }
    // Ghi tiếp: giữ ngày, danh mục, cách trả vừa chọn; số tiền và ghi chú trống để nhập khoản sau.
    setDone(message); setPicked(null); setChosen(true); setForm({ ...form, amount: '', note: '', emotion: null });
  };
  return <WalletPanel key={form.kind} title={form.id ? (spending ? 'Sửa khoản đã chi' : 'Sửa khoản đã thu') : spending ? 'Ghi khoản chi' : 'Ghi khoản thu'} note={spending ? 'Vào Sổ chi tiêu, tính ngay vào Đã chi.' : 'Vào Sổ chi tiêu, tính ngay vào Đã thu.'}
    picture={spending ? (form.note.trim() ? linePicture({ title: form.note, income: false, category: form.category }) : CATEGORY_PICTURES[form.category]) : INCOME_PICTURES[form.source]} tone={spending ? CATEGORY_TONES[form.category] as PanelTone : 'mint'}
    initialFocus={form.id ? 'panel' : 'field'} onClose={onClose} error={error}
    footer={form.id ? <PanelActions save="Lưu thay đổi" onSave={() => save(false)} onDelete={() => { const r = money.apply([{ id: form.id!, deleted: true }]); if (r.ok) { notify('Đã xoá khoản này.'); onClose(); } else setError(r.reason); }} /> : <PanelActions save={spending ? 'Lưu khoản chi' : 'Lưu khoản thu'} onSave={() => save(false)} second="Lưu, ghi tiếp" onSecond={() => save(true)} />}>
    {!form.id && <PanelPick hide look="segment" label="Loại khoản" value={form.kind} onChange={kind => { setChosen(false); setPicked(null); patch({ kind }); }} options={[{ id: 'expense', label: 'Khoản chi', icon: <ArrowUpRight size={18} aria-hidden="true" /> }, { id: 'income', label: 'Khoản thu', icon: <ArrowDownLeft size={18} aria-hidden="true" /> }] as const} />}
    {done && !form.amount && <PanelNote tone="good">{done} Nhập khoản tiếp theo.</PanelNote>}
    <PanelAmount big label="Số tiền" value={form.amount} income={!spending} steps={spending ? undefined : [50_000, 100_000, 500_000, 1_000_000]} onChange={amount => patch({ amount })} />
    <div className="wp-group"><PanelText label={spending ? 'Chi cho việc gì' : 'Tiền từ đâu'} optional value={form.note} max={linked ? 120 : 200} placeholder={spending ? 'cơm trưa, đổ xăng…' : `lương tháng ${Number(today.slice(5, 7))}…`} onChange={write} />
      {spending && <PanelIdeas label="Khoản hay ghi, chạm để điền sẵn" ideas={often.map(f => ({ key: f.key, title: f.title.charAt(0).toLocaleUpperCase('vi') + f.title.slice(1), note: hidden ? undefined : compactMoney(f.amount).join(''), picture: linePicture({ title: f.title, income: false, category: f.category }), data: f }))} picked={f => picked?.key === f.key && form.note === f.title} onPick={reuse} />}</div>
    {spending ? <PanelPick label="Danh mục" look="grid" side={status} alert={left !== null && left < 0} value={form.category} onChange={category => { setChosen(true); patch({ category }); }} options={EXPENSE_CATEGORIES.map(c => ({ id: c, label: c, picture: CATEGORY_PICTURES[c], tone: CATEGORY_TONES[c] as PanelTone }))} />
      : <PanelPick label="Nguồn thu" look="grid" value={form.source} onChange={source => { setChosen(true); patch({ source }); }} options={INCOME_SOURCES.map(c => ({ id: c, label: c, picture: INCOME_PICTURES[c], tone: 'mint' as const }))} />}
    <PanelDay label={spending ? 'Ngày chi' : 'Ngày nhận'} value={form.day} side="past" max={today} today={today} onChange={day => patch({ day })} />
    {cycle && cycle.envelopes.length > 0 && <PanelSelect label="Phần dành của kỳ" optional value={envelope} onChange={id => { setEnvelope(id); setError(''); }}><option value="">Không trừ vào phần nào</option>{cycle.envelopes.map(e => <option key={e.id} value={e.id}>{e.name}</option>)}</PanelSelect>}
    {spending && !linked && <PanelMore label="Cách trả, cảm xúc lúc chi" open={!!(entry.method || entry.emotion)}>
      <PanelPick label="Cách trả" value={form.method} onChange={method => patch({ method: method === form.method ? null : method })} options={PAYMENT_METHODS.map(m => { const Icon = METHOD_ICONS[m]; return { id: m, label: METHOD_LABELS[m], icon: <Icon size={17} aria-hidden="true" /> }; })} />
      <PanelPick label="Lúc chi, mình đang…" value={form.emotion} onChange={emotion => patch({ emotion: emotion === form.emotion ? null : emotion })} options={EXPENSE_EMOTIONS.map(m => ({ id: m, label: EMOTION_LABELS[m] }))} />
    </PanelMore>}
    {!form.id && open && finance.balance !== '' && <PanelNote>Số dư trong Ví là số bạn tự nhập, khoản này không tự {spending ? 'trừ' : 'cộng'} vào đó.</PanelNote>}
  </WalletPanel>;
}
