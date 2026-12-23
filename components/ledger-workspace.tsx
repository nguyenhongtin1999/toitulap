'use client';
import { useMemo, useState } from 'react';
import { AlertTriangle, ArrowDownLeft, ArrowUpRight, ChevronLeft, ChevronRight, Plus, Target } from 'lucide-react';
import { WalletPhoto } from './wallet-genz-art';
import { LifeDialog } from './life-dialog';
import { LifeSyncCard } from './life-sync-card';
import { QuickLog } from './quick-log';
import { useMoneyBook } from './use-money-book';
import { entryOf, newEntry, type LedgerEntry } from './ledger-entry';
import { EXPENSE_CATEGORIES } from '../lib/life-spaces';
import { amountOf, budgetChange, expenseChange, monthOf, monthRows, monthSummary, sameDaysLastMonth, shiftMonth, templateChange, templatesOf, vnd, type Expense, type LedgerRow } from '../lib/ledger';
import { isWalletRecord, walletRecordLine } from '../lib/money-book';
import { dayKey } from '../lib/habits';
import { EmotionNudge, LedgerBudgetTab, LedgerReportTab } from './ledger-insights';
import { weeklyBudget } from '../lib/money-insights';

type LedgerTab = 'book' | 'budget' | 'report';
// Cò or another screen can ask the ledger to open on one tab (same pattern as openSavingTab).
const opening: { tab: LedgerTab | null } = { tab: null };
export const openLedgerTab = (tab: LedgerTab) => { opening.tab = tab; };

const cap = (s: string) => s.charAt(0).toLocaleUpperCase('vi-VN') + s.slice(1);
const dayLabel = (day: string, today: string) => day === today ? 'Hôm nay' : cap(new Date(day + 'T12:00:00').toLocaleDateString('vi-VN', { weekday: 'long', day: '2-digit', month: '2-digit' }));

// Khoản đọc từ phần khác của Ví nói rõ nơi đã ghi; chạm vào sẽ mở đúng khoản ở đó.
const placeOf = (row: LedgerRow) => isWalletRecord(row.id) ? `Ghi ở ${(row.data as { place?: string }).place}` : '';

// Thẻ Sổ chi tiêu ở trang chủ Ví: tháng này đã chi bao nhiêu so với số đã thu, tiền đi vào đâu, có vượt hạn mức nào không.
export function LedgerHomeCard({ amount, onOpen, onRecord }: { amount: (n: number | null) => string; onOpen: () => void; onRecord: () => void }) {
  const money = useMoneyBook();
  const today = dayKey(new Date()), month = Number(today.slice(5, 7));
  const s = useMemo(() => monthSummary(money.items, monthOf(today), today), [money.items, today]);
  const week = useMemo(() => weeklyBudget(money.items, today)?.total ?? null, [money.items, today]);
  const last = useMemo(() => sameDaysLastMonth(money.items, today), [money.items, today]);
  if (!money.ready) return null;
  const used = s.income ? Math.round(s.spent / s.income * 100) : null, left = s.income - s.spent;
  const top = s.categories.filter(c => c.spent > 0).slice(0, 3), most = top[0]?.spent ?? 1;
  return <section className="wh-card wh-book" aria-labelledby="wh-book-title">
    <header className="wh-head"><h3 id="wh-book-title">Sổ chi tiêu tháng {month}</h3><button type="button" className="wh-more" onClick={onOpen}>Mở sổ<ChevronRight size={16} aria-hidden="true" /></button></header>
    {s.count ? <>
      <dl className="wh-totals wh-book-totals"><div data-out=""><dt>Đã chi</dt><dd>{amount(s.spent)}</dd></div><div data-in=""><dt>Đã thu</dt><dd>{amount(s.income)}</dd></div></dl>
      {used !== null && <div className="wh-book-use"><span className="wh-meter" data-over={used > 100 || undefined} aria-hidden="true"><i style={{ width: `${Math.min(100, used)}%` }} /></span>
        <p data-over={left < 0 || undefined}>{left < 0 ? `Chi vượt số đã thu ${amount(-left)}` : s.spent ? `Đã chi ${used}% số đã thu, còn dư ${amount(left)}` : 'Chưa ghi khoản chi nào trong tháng'}</p></div>}
      {top.length > 0 && <div className="wh-book-top"><h4>Chi nhiều nhất</h4><ul>{top.map(c => <li key={c.category}><span>{c.category}</span><span className="wh-meter" aria-hidden="true"><i style={{ width: `${Math.max(3, Math.round(c.spent / most * 100))}%` }} /></span><b>{amount(c.spent)}</b>
        {c.limit !== null && c.spent > c.limit && <small><AlertTriangle size={13} aria-hidden="true" />Vượt hạn mức {amount(c.spent - c.limit)}</small>}</li>)}</ul></div>}
      {week && <p className="wh-book-week" data-over={week.remaining < 0 || undefined}>{week.remaining >= 0 ? `Tuần này còn chi được ${amount(week.remaining)}` : `Tuần này đã vượt ${amount(-week.remaining)}`}</p>}
      {last && s.spent > 0 && <p className="wh-foot">{last.diff === 0 ? 'Bằng' : <>{last.diff < 0 ? 'Ít hơn' : 'Nhiều hơn'} {amount(Math.abs(last.diff))} so với</>} cùng kỳ tháng {Number(last.month.slice(5))}.</p>}
    </> : <>
      <div className="wh-empty"><WalletPhoto id="ledger" /><p><strong>Tháng {month} chưa ghi khoản nào</strong><span>Ghi khoản đầu tiên để biết tiền đang đi vào đâu.</span></p></div>
      <div className="wh-pair"><button type="button" onClick={onRecord}><Plus size={16} aria-hidden="true" />Ghi khoản chi</button></div>
    </>}
  </section>;
}

// Biểu mẫu ghi khoản nằm ở Ví (components/ledger-entry.tsx): onEntry mở nó, onOpenRecord mở khoản ghi ở phần khác của Ví.
export function LedgerWorkspace({ notify, onEntry, onOpenRecord, nudge, onNudgeClose, onOpenWish, onOpenTool }: { notify: (message: string) => void; onEntry: (entry: LedgerEntry) => void; onOpenRecord: (lineId: string) => void; nudge?: string | null; onNudgeClose?: () => void; onOpenWish?: () => void; onOpenTool?: (tool: string) => void }) {
  const money = useMoneyBook();
  const today = dayKey(new Date());
  const [month, setMonth] = useState(monthOf(today));
  const [tab, setTab] = useState<LedgerTab>(() => { const t = opening.tab ?? 'book'; opening.tab = null; return t; });
  const [limitFor, setLimitFor] = useState<{ category: Expense['category']; value: string } | null>(null);
  const [templateForm, setTemplateForm] = useState<{ name: string; amount: string; category: Expense['category']; error: string } | null>(null);
  const summary = useMemo(() => monthSummary(money.items, month, today), [money.items, month, today]);
  const days = useMemo(() => monthRows(money.items, month), [money.items, month]);
  const templates = useMemo(() => templatesOf(money.items), [money.items]);
  const apply = (changes: Parameters<typeof money.apply>[0], message: string) => { const r = money.apply(changes); notify(r.ok ? message : r.reason); return r.ok; };

  const edit = (row: LedgerRow) => { if (isWalletRecord(row.id)) onOpenRecord(walletRecordLine(row.id)); else onEntry(entryOf(row)); };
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
    {nudge && <EmotionNudge text={nudge} onClose={() => onNudgeClose?.()} onOpenWish={onOpenWish ? () => { onNudgeClose?.(); onOpenWish(); } : undefined} />}
    <div className="ledger-actions"><button type="button" className="life-secondary" onClick={() => onEntry(newEntry('expense', today))}><ArrowUpRight size={17} aria-hidden="true" />Ghi chi</button><button type="button" className="life-secondary" onClick={() => onEntry(newEntry('income', today))}><ArrowDownLeft size={17} aria-hidden="true" />Ghi thu</button></div>

    {month === monthOf(today) && <section className="ledger-templates" aria-labelledby="ledger-templates-title"><h3 id="ledger-templates-title">Chi lặp lại · một chạm</h3>
      <div className="life-chips">{templates.map(({ id, template }) => <button type="button" key={id} onClick={() => logTemplate(id)}>{template.name} · {vnd(template.amount)}</button>)}<button type="button" onClick={() => setTemplateForm({ name: '', amount: '', category: 'Đi lại', error: '' })}><Plus size={14} aria-hidden="true" />Mẫu mới</button></div>
      {templates.length > 0 && <p className="life-caption">Chạm một mẫu để ghi ngay hôm nay. Mẫu dùng nhiều xếp trước; sửa hoặc xoá mẫu trong “Mẫu mới”.</p>}
    </section>}

    {summary.overBudget > 0 && <button type="button" className="ledger-over-link" onClick={() => setTab('budget')}><Target size={15} aria-hidden="true" />{summary.overBudget} danh mục đã vượt hạn mức · Xem Ngân sách</button>}

    <section className="ledger-days" aria-label="Các khoản trong tháng">{days.map(group => <div key={group.day} className="ledger-day"><h4><span>{dayLabel(group.day, today)}</span>{group.spent > 0 && <small>−{vnd(group.spent)}</small>}</h4>
      <ul>{group.rows.map(row => <li key={row.id}><button type="button" onClick={() => edit(row)} data-kind={row.kind}><span><strong>{cap(row.title)}</strong>{(row.detail || placeOf(row)) && <small>{[row.detail, placeOf(row)].filter(Boolean).join(' · ')}</small>}</span><b>{row.kind === 'expense' ? '−' : '+'}{vnd(row.amount)}</b></button></li>)}</ul></div>)}</section>

    </>}

    <LifeSyncCard space={money} what="sổ chi tiêu" stored="Thu chi, hạn mức, ngân sách tháng, mẫu chi, hóa đơn, đăng ký, trả góp, nợ, hũ tiết kiệm và danh sách chờ mua" notify={notify} />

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
