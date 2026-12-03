'use client';
import { useMemo, useState } from 'react';
import { ArrowDownLeft, ArrowUpRight, ChevronLeft, ChevronRight, Plus, Target } from 'lucide-react';
import { LifeDialog } from './life-dialog';
import { LifeSyncCard } from './life-sync-card';
import { QuickLog } from './quick-log';
import { useLifeSpace } from './use-life-space';
import { EXPENSE_CATEGORIES, EXPENSE_EMOTIONS, INCOME_SOURCES, PAYMENT_METHODS } from '../lib/life-spaces';
import { EMOTION_LABELS, METHOD_LABELS, amountOf, budgetChange, expenseChange, incomeChange, monthOf, monthRows, monthSummary, shiftMonth, templateChange, templatesOf, vnd, type Expense, type Income, type LedgerRow } from '../lib/ledger';
import { dayKey } from '../lib/habits';
import { EmotionNudge, LedgerBudgetTab, LedgerReportTab } from './ledger-insights';
import { emotionNudge, weeklyBudget } from '../lib/money-insights';

type LedgerTab = 'book' | 'budget' | 'report';
// Cò or another screen can ask the ledger to open on one tab (same pattern as openSavingTab).
const opening: { tab: LedgerTab | null } = { tab: null };
export const openLedgerTab = (tab: LedgerTab) => { opening.tab = tab; };

type Form = { id: string | null; kind: 'expense' | 'income'; amount: string; day: string; category: Expense['category']; source: Income['source']; note: string; method: Expense['method']; emotion: Expense['emotion']; error: string };
const blank = (kind: Form['kind'], day: string): Form => ({ id: null, kind, amount: '', day, category: 'Ăn uống', source: 'Lương', note: '', method: null, emotion: null, error: '' });
const cap = (s: string) => s.charAt(0).toLocaleUpperCase('vi-VN') + s.slice(1);
const dayLabel = (day: string, today: string) => day === today ? 'Hôm nay' : cap(new Date(day + 'T12:00:00').toLocaleDateString('vi-VN', { weekday: 'long', day: '2-digit', month: '2-digit' }));

export function LedgerHomeCard({ onOpen }: { onOpen: () => void }) {
  const money = useLifeSpace('money');
  const today = dayKey(new Date());
  const s = useMemo(() => monthSummary(money.items, monthOf(today), today), [money.items, today]);
  const week = useMemo(() => weeklyBudget(money.items, today)?.total ?? null, [money.items, today]);
  if (!money.ready) return null;
  return <button type="button" className="ledger-home-card" onClick={onOpen}>
    <span className="ledger-home-kicker">SỔ CHI TIÊU · THÁNG {Number(today.slice(5, 7))}</span>
    <span className="ledger-home-row"><span><small>Đã chi</small><strong>{vnd(s.spent)}</strong></span><span><small>Đã thu</small><strong>{vnd(s.income)}</strong></span></span>
    {week && <span className="ledger-home-week" data-over={week.remaining < 0 || undefined}>{week.remaining >= 0 ? `Tuần này còn an toàn ${vnd(week.remaining)}` : `Tuần này đã vượt ${vnd(-week.remaining)}`}</span>}
    <span className="ledger-home-note">{s.count ? `${s.count} khoản đã ghi${s.overBudget ? ` · ${s.overBudget} danh mục vượt hạn mức` : ''}` : 'Ghi khoản đầu tiên: “chi 35k cơm trưa”'}<ChevronRight size={16} aria-hidden="true" /></span>
  </button>;
}

export function LedgerWorkspace({ notify, onOpenWish, onOpenTool }: { notify: (message: string) => void; onOpenWish?: () => void; onOpenTool?: (tool: string) => void }) {
  const money = useLifeSpace('money');
  const today = dayKey(new Date());
  const [month, setMonth] = useState(monthOf(today));
  const [tab, setTab] = useState<LedgerTab>(() => { const t = opening.tab ?? 'book'; opening.tab = null; return t; });
  const [nudge, setNudge] = useState<string | null>(null);
  const [form, setForm] = useState<Form | null>(null);
  const [limitFor, setLimitFor] = useState<{ category: Expense['category']; value: string } | null>(null);
  const [templateForm, setTemplateForm] = useState<{ name: string; amount: string; category: Expense['category']; error: string } | null>(null);
  const summary = useMemo(() => monthSummary(money.items, month, today), [money.items, month, today]);
  const days = useMemo(() => monthRows(money.items, month), [money.items, month]);
  const templates = useMemo(() => templatesOf(money.items), [money.items]);
  const apply = (changes: Parameters<typeof money.apply>[0], message: string) => { const r = money.apply(changes); notify(r.ok ? message : r.reason); return r.ok; };

  const saveForm = () => {
    if (!form) return;
    const amount = amountOf(form.amount);
    if (!amount || amount > 2_000_000_000) { setForm({ ...form, error: 'Nhập số tiền, ví dụ 35000 hoặc 35k.' }); return; }
    if (!form.day || form.day > today) { setForm({ ...form, error: 'Chọn ngày không ở tương lai.' }); return; }
    const change = form.kind === 'expense'
      ? expenseChange(form.id, form.day, { amount, category: form.category, note: form.note.trim(), method: form.method, emotion: form.emotion })
      : incomeChange(form.id, form.day, { amount, source: form.source, note: form.note.trim() });
    if (apply([change], form.id ? 'Đã lưu thay đổi.' : `Đã ghi ${form.kind === 'expense' ? 'khoản chi' : 'khoản thu'} ${vnd(amount)}.`)) {
      // Chỉ nhắc sau khi GHI MỚI một khoản lớn lúc tâm trạng xuống; khoản chi đã lưu xong rồi.
      if (!form.id && form.kind === 'expense') setNudge(emotionNudge({ amount, emotion: form.emotion }));
      setForm(null);
    }
  };
  const edit = (row: LedgerRow) => setForm(row.kind === 'expense'
    ? { ...blank('expense', row.day), id: row.id, amount: String(row.amount), category: (row.data as Expense).category, note: (row.data as Expense).note, method: (row.data as Expense).method, emotion: (row.data as Expense).emotion }
    : { ...blank('income', row.day), id: row.id, amount: String(row.amount), source: (row.data as Income).source, note: (row.data as Income).note });
  const logTemplate = (id: string) => {
    const t = templates.find(row => row.id === id)!.template;
    apply([expenseChange(null, today, { amount: t.amount, category: t.category, note: t.note || t.name, method: null, emotion: null }), templateChange(id, { ...t, uses: t.uses + 1 })], `Đã ghi ${t.name} · ${vnd(t.amount)}.`);
  };
  const lastDelta = summary.lastMonthSpent ? Math.round((summary.spent - summary.lastMonthSpent) / summary.lastMonthSpent * 100) : null;

  if (!money.ready) return <p role="status">Đang mở sổ chi tiêu…</p>;
  return <div className="ledger">
    <header className="ledger-month"><button type="button" aria-label="Tháng trước" onClick={() => setMonth(shiftMonth(month, -1))}><ChevronLeft size={20} /></button><strong>Tháng {Number(month.slice(5))}/{month.slice(0, 4)}</strong><button type="button" aria-label="Tháng sau" disabled={month >= monthOf(today)} onClick={() => setMonth(shiftMonth(month, 1))}><ChevronRight size={20} /></button></header>
    <section className="ledger-summary" aria-label="Tổng tháng">
      <div><small>Đã chi</small><strong>{vnd(summary.spent)}</strong>{lastDelta !== null && <em data-up={lastDelta > 0 || undefined}>{lastDelta > 0 ? '+' : ''}{lastDelta}% so với tháng trước</em>}</div>
      <div><small>Đã thu</small><strong>{vnd(summary.income)}</strong><em>{summary.income || summary.spent ? `Chênh lệch ${summary.income - summary.spent >= 0 ? '+' : '−'}${vnd(Math.abs(summary.income - summary.spent))}` : 'Chưa có khoản nào'}</em></div>
      {summary.days > 0 && summary.spent > 0 && <p>Trung bình {vnd(summary.dailyAverage)} mỗi ngày.</p>}
    </section>
    <div className="commit-tabs records-tabs ledger-tabs" role="tablist" aria-label="Phần của Sổ chi tiêu">{([['book', 'Khoản đã ghi'], ['budget', 'Ngân sách'], ['report', 'Phân tích']] as const).map(([id, label]) => <button type="button" role="tab" key={id} aria-selected={tab === id} onClick={() => setTab(id)}>{label}</button>)}</div>
    {tab === 'budget' && <LedgerBudgetTab items={money.items} month={month} summary={summary} today={today} apply={apply} onEditLimit={(category, limit) => setLimitFor({ category, value: limit ? String(limit) : '' })} />}
    {tab === 'report' && <LedgerReportTab items={money.items} month={month} today={today} notify={notify} onOpenTool={onOpenTool} />}
    {tab === 'book' && <>
    {month === monthOf(today) && <QuickLog today={today} />}
    {nudge && <EmotionNudge text={nudge} onClose={() => setNudge(null)} onOpenWish={onOpenWish ? () => { setNudge(null); onOpenWish(); } : undefined} />}
    <div className="ledger-actions"><button type="button" className="life-secondary" onClick={() => setForm(blank('expense', today))}><ArrowUpRight size={17} aria-hidden="true" />Ghi chi</button><button type="button" className="life-secondary" onClick={() => setForm(blank('income', today))}><ArrowDownLeft size={17} aria-hidden="true" />Ghi thu</button></div>

    {month === monthOf(today) && <section className="ledger-templates" aria-labelledby="ledger-templates-title"><h3 id="ledger-templates-title">Chi lặp lại · một chạm</h3>
      <div className="life-chips">{templates.map(({ id, template }) => <button type="button" key={id} onClick={() => logTemplate(id)}>{template.name} · {vnd(template.amount)}</button>)}<button type="button" onClick={() => setTemplateForm({ name: '', amount: '', category: 'Đi lại', error: '' })}><Plus size={14} aria-hidden="true" />Mẫu mới</button></div>
      {templates.length > 0 && <p className="life-caption">Chạm một mẫu để ghi ngay hôm nay. Mẫu dùng nhiều xếp trước; sửa hoặc xoá mẫu trong “Mẫu mới”.</p>}
    </section>}

    {summary.overBudget > 0 && <button type="button" className="ledger-over-link" onClick={() => setTab('budget')}><Target size={15} aria-hidden="true" />{summary.overBudget} danh mục đã vượt hạn mức · Xem Ngân sách</button>}

    <section className="ledger-days" aria-label="Các khoản trong tháng">{days.map(group => <div key={group.day} className="ledger-day"><h4><span>{dayLabel(group.day, today)}</span>{group.spent > 0 && <small>−{vnd(group.spent)}</small>}</h4>
      <ul>{group.rows.map(row => <li key={row.id}><button type="button" onClick={() => edit(row)} data-kind={row.kind}><span><strong>{cap(row.title)}</strong>{row.detail && <small>{row.detail}</small>}</span><b>{row.kind === 'expense' ? '−' : '+'}{vnd(row.amount)}</b></button></li>)}</ul></div>)}</section>

    </>}

    <LifeSyncCard space={money} what="sổ chi tiêu" stored="Thu chi, hạn mức, ngân sách tháng, mẫu chi, hóa đơn, đăng ký, trả góp, nợ, hũ tiết kiệm và danh sách chờ mua" notify={notify} />

    {form && <LifeDialog title={form.id ? 'Sửa khoản' : form.kind === 'expense' ? 'Ghi khoản chi' : 'Ghi khoản thu'} onClose={() => setForm(null)} className="habits-sheet" scrollBody footer={<div className="life-actions">{form.id ? <button type="button" className="life-secondary" onClick={() => { if (apply([{ id: form.id!, deleted: true }], 'Đã xoá khoản này.')) setForm(null); }}>Xoá</button> : <button type="button" className="life-secondary" onClick={() => setForm(null)}>Huỷ</button>}<button type="button" className="life-primary" onClick={saveForm}>Lưu</button></div>}>
      {!form.id && <div className="life-chips" role="group" aria-label="Loại khoản">{(['expense', 'income'] as const).map(k => <button type="button" key={k} className={form.kind === k ? 'selected' : ''} aria-pressed={form.kind === k} onClick={() => setForm({ ...form, kind: k })}>{k === 'expense' ? 'Khoản chi' : 'Khoản thu'}</button>)}</div>}
      <label>Số tiền<input inputMode="decimal" value={form.amount} placeholder="35000 hoặc 35k" onChange={e => setForm({ ...form, amount: e.target.value, error: '' })} /></label>
      {form.amount && amountOf(form.amount) !== null && <p className="life-caption">= {vnd(amountOf(form.amount)!)}</p>}
      {form.kind === 'expense'
        ? <label>Danh mục<select value={form.category} onChange={e => setForm({ ...form, category: e.target.value as Expense['category'] })}>{EXPENSE_CATEGORIES.map(c => <option key={c}>{c}</option>)}</select></label>
        : <label>Nguồn thu<select value={form.source} onChange={e => setForm({ ...form, source: e.target.value as Income['source'] })}>{INCOME_SOURCES.map(c => <option key={c}>{c}</option>)}</select></label>}
      <label>Ngày<input type="date" max={today} value={form.day} onChange={e => setForm({ ...form, day: e.target.value, error: '' })} /></label>
      <label>Ghi chú<input maxLength={200} value={form.note} placeholder={form.kind === 'expense' ? 'cơm trưa, đổ xăng…' : 'lương tháng 11…'} onChange={e => setForm({ ...form, note: e.target.value })} /></label>
      {form.kind === 'expense' && <><label>Cách trả (tuỳ chọn)<select value={form.method ?? ''} onChange={e => setForm({ ...form, method: (e.target.value || null) as Expense['method'] })}><option value="">Không ghi</option>{PAYMENT_METHODS.map(m => <option key={m} value={m}>{METHOD_LABELS[m]}</option>)}</select></label>
        <label>Lúc chi, mình đang… (tuỳ chọn)<select value={form.emotion ?? ''} onChange={e => setForm({ ...form, emotion: (e.target.value || null) as Expense['emotion'] })}><option value="">Không ghi</option>{EXPENSE_EMOTIONS.map(m => <option key={m} value={m}>{EMOTION_LABELS[m]}</option>)}</select></label></>}
      {form.error && <p className="habits-error" role="alert">{form.error}</p>}
    </LifeDialog>}

    {limitFor && <LifeDialog title="Hạn mức chi mỗi tháng" onClose={() => setLimitFor(null)} className="habits-sheet" footer={<div className="life-actions"><button type="button" className="life-secondary" onClick={() => { if (apply([budgetChange(limitFor.category, null)], `Đã bỏ hạn mức ${limitFor.category}.`)) setLimitFor(null); }}>Bỏ hạn mức</button><button type="button" className="life-primary" onClick={() => { const limit = amountOf(limitFor.value); if (!limit) { notify('Nhập hạn mức, ví dụ 3tr hoặc 3000000.'); return; } if (apply([budgetChange(limitFor.category, limit)], `Hạn mức ${limitFor.category}: ${vnd(limit)}/tháng.`)) setLimitFor(null); }}>Lưu</button></div>}>
      <label>Danh mục<select value={limitFor.category} onChange={e => setLimitFor({ ...limitFor, category: e.target.value as Expense['category'] })}>{EXPENSE_CATEGORIES.map(c => <option key={c}>{c}</option>)}</select></label>
      <label>Chi tối đa mỗi tháng<input inputMode="decimal" value={limitFor.value} placeholder="3tr" onChange={e => setLimitFor({ ...limitFor, value: e.target.value })} /></label>
      {limitFor.value && amountOf(limitFor.value) !== null && <p className="life-caption">= {vnd(amountOf(limitFor.value)!)} mỗi tháng</p>}
      <p className="life-caption">Thanh danh mục chuyển đỏ khi chi vượt hạn mức. Hạn mức chỉ để bạn tự theo dõi.</p>
    </LifeDialog>}

    {templateForm && <LifeDialog title="Mẫu chi lặp lại" onClose={() => setTemplateForm(null)} className="habits-sheet" footer={<div className="life-actions"><button type="button" className="life-secondary" onClick={() => setTemplateForm(null)}>Huỷ</button><button type="button" className="life-primary" onClick={() => { const amount = amountOf(templateForm.amount), name = templateForm.name.trim(); if (!name || !amount) { setTemplateForm({ ...templateForm, error: 'Nhập tên và số tiền.' }); return; } if (apply([templateChange(null, { name, amount, category: templateForm.category, note: '', uses: 0 })], `Đã thêm mẫu “${name}”.`)) setTemplateForm(null); }}>Lưu</button></div>}>
      <label>Tên<input maxLength={60} value={templateForm.name} placeholder="Gửi xe, cà phê sáng…" onChange={e => setTemplateForm({ ...templateForm, name: e.target.value, error: '' })} /></label>
      <label>Số tiền<input inputMode="decimal" value={templateForm.amount} placeholder="5k" onChange={e => setTemplateForm({ ...templateForm, amount: e.target.value, error: '' })} /></label>
      <label>Danh mục<select value={templateForm.category} onChange={e => setTemplateForm({ ...templateForm, category: e.target.value as Expense['category'] })}>{EXPENSE_CATEGORIES.map(c => <option key={c}>{c}</option>)}</select></label>
      {templateForm.error && <p className="habits-error" role="alert">{templateForm.error}</p>}
      {templates.length > 0 && <><h4 className="ledger-subhead">Mẫu đang có</h4><ul className="ledger-template-list">{templates.map(({ id, template }) => <li key={id}><span>{template.name} · {vnd(template.amount)} · {template.category}</span><button type="button" className="life-text-button" onClick={() => apply([{ id, deleted: true }], `Đã xoá mẫu “${template.name}”.`)}>Xoá</button></li>)}</ul></>}
    </LifeDialog>}
  </div>;
}
