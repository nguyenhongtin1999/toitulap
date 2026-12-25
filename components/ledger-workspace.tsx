'use client';
import { useMemo, useState } from 'react';
import { ArrowDownLeft, ArrowUpRight, ChevronLeft, ChevronRight, Plus, Target } from 'lucide-react';
import { PanelActions, PanelAmount, PanelCategory, PanelFacts, PanelGroup, PanelList, PanelPick, PanelText, WalletPanel, type PanelTone } from './wallet-panel';
import { CATEGORY_TONES } from './wallet-home-cards';
import { CATEGORY_PICTURES, linePicture } from '../lib/wallet-picture';
import { LifeSyncCard } from './life-sync-card';
import { QuickLog } from './quick-log';
import { useMoneyBook } from './use-money-book';
import { entryOf, newEntry, type LedgerEntry } from './ledger-entry';
import { EXPENSE_CATEGORIES } from '../lib/life-spaces';
import { amountOf, budgetChange, expenseChange, monthOf, monthRows, monthSummary, shiftMonth, templateChange, templatesOf, vnd, type Expense, type LedgerRow } from '../lib/ledger';
import { isWalletRecord, walletRecordLine } from '../lib/money-book';
import { compactMoney } from '../lib/wallet-widget';
import { dayKey } from '../lib/habits';
import { EmotionNudge, LedgerBudgetTab, LedgerReportTab } from './ledger-insights';

type LedgerTab = 'book' | 'budget' | 'report';
// Cò or another screen can ask the ledger to open on one tab (same pattern as openSavingTab).
const opening: { tab: LedgerTab | null } = { tab: null };
export const openLedgerTab = (tab: LedgerTab) => { opening.tab = tab; };

const cap = (s: string) => s.charAt(0).toLocaleUpperCase('vi-VN') + s.slice(1);
const dayLabel = (day: string, today: string) => day === today ? 'Hôm nay' : cap(new Date(day + 'T12:00:00').toLocaleDateString('vi-VN', { weekday: 'long', day: '2-digit', month: '2-digit' }));

// Khoản đọc từ phần khác của Ví nói rõ nơi đã ghi; chạm vào sẽ mở đúng khoản ở đó.
const placeOf = (row: LedgerRow) => isWalletRecord(row.id) ? `Ghi ở ${(row.data as { place?: string }).place}` : '';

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

    {limitFor && (() => { const row = summary.categories.find(c => c.category === limitFor.category), limit = amountOf(limitFor.value), spent = row?.spent ?? 0, limitOf = (c: Expense['category']) => summary.categories.find(x => x.category === c)?.limit; return <WalletPanel title="Hạn mức chi mỗi tháng" note="Chỉ để tự theo dõi, không chặn khoản nào." picture={CATEGORY_PICTURES[limitFor.category]} tone={CATEGORY_TONES[limitFor.category] as PanelTone} onClose={() => setLimitFor(null)}
      footer={<PanelActions save="Lưu hạn mức" disabled={!limit} deleteLabel="Bỏ hạn mức này" onDelete={row?.limit ? () => { if (apply([budgetChange(limitFor.category, null)], `Đã bỏ hạn mức ${limitFor.category}.`)) setLimitFor(null); } : undefined} onSave={() => { if (!limit) { notify('Nhập hạn mức, ví dụ 3tr hoặc 3000000.'); return; } if (apply([budgetChange(limitFor.category, limit)], `Hạn mức ${limitFor.category}: ${vnd(limit)}/tháng.`)) setLimitFor(null); }} />}>
      <PanelAmount big label="Chi tối đa mỗi tháng" value={limitFor.value} steps={[50_000, 100_000, 500_000, 1_000_000]} onChange={value => setLimitFor({ ...limitFor, value })} />
      <PanelPick look="grid" label="Danh mục" value={limitFor.category} onChange={category => { const has = limitOf(category); setLimitFor({ category, value: has ? String(has) : limitFor.value === String(row?.limit) ? '' : limitFor.value }); }}
        options={EXPENSE_CATEGORIES.map(c => ({ id: c, label: c, picture: CATEGORY_PICTURES[c], tone: CATEGORY_TONES[c] as PanelTone, note: limitOf(c) ? compactMoney(limitOf(c)!).join('') : undefined }))} side="số nhỏ là hạn mức đang đặt" />
      <PanelFacts rows={[{ label: `Tháng ${Number(month.slice(5))} đã chi`, value: vnd(spent) }, ...(limit ? [spent > limit ? { label: 'Đang vượt', value: vnd(spent - limit), tone: 'bad' as const } : { label: 'Còn được chi', value: vnd(limit - spent), tone: 'good' as const }] : [])]} />
    </WalletPanel>; })()}

    {templateForm && <WalletPanel title="Mẫu chi lặp lại" note="Tạo một lần, sau chỉ chạm là ghi xong." picture={linePicture({ title: templateForm.name, income: false, category: templateForm.category })} tone={CATEGORY_TONES[templateForm.category] as PanelTone} onClose={() => setTemplateForm(null)} error={templateForm.error}
      footer={<PanelActions save="Lưu mẫu" onSave={() => { const amount = amountOf(templateForm.amount), name = templateForm.name.trim(); if (!name || !amount) { setTemplateForm({ ...templateForm, error: 'Nhập tên và số tiền.' }); return; } if (apply([templateChange(null, { name, amount, category: templateForm.category, note: '', uses: 0 })], `Đã thêm mẫu “${name}”.`)) setTemplateForm(null); }} />}>
      <PanelText label="Tên mẫu" value={templateForm.name} max={60} placeholder="Gửi xe, cà phê sáng…" onChange={name => setTemplateForm({ ...templateForm, name, error: '' })} />
      <PanelAmount big label="Số tiền mỗi lần" value={templateForm.amount} steps={[5_000, 10_000, 50_000, 100_000]} onChange={amount => setTemplateForm({ ...templateForm, amount, error: '' })} />
      <PanelCategory label="Danh mục" value={templateForm.category} onChange={category => setTemplateForm({ ...templateForm, category })} />
      {templates.length > 0 && <PanelGroup label="Mẫu đang có" side={`${templates.length} mẫu`}><PanelList rows={templates.map(({ id, template }) => ({ key: id, title: template.name, note: template.category, value: vnd(template.amount), action: 'Xoá', onAction: () => { apply([{ id, deleted: true }], `Đã xoá mẫu “${template.name}”.`); } }))} /></PanelGroup>}
    </WalletPanel>}
  </div>;
}
