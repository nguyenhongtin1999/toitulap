'use client';
import { ArticleLink } from './life-article';
import { useMemo, useState, type ReactNode } from 'react';
import { CalendarClock, ChevronRight, Copy, CreditCard as CardIcon, PiggyBank, Plus, Undo2 } from 'lucide-react';
import { LifeDialog } from './life-dialog';
import { LifeSyncCard } from './life-sync-card';
import { useLifeSpace } from './use-life-space';
import { EXPENSE_CATEGORIES, INSTALLMENT_PLATFORMS, type LifeChange, type LifeItem } from '../lib/life-spaces';
import { amountOf, vnd } from '../lib/ledger';
import { PLATFORM_LABELS, addDebtPayment, billChange, debtChange, debtOrder, debtViews, dueSoon, installmentChange, installmentDue, jarChange, jarViews, monthlyCommitments, payBill, payInstallment, renewSub, subChange, unpayBill, type BillView, type Debt, type DebtView, type DueState, type Installment, type JarView, type SubView, type Subscription } from '../lib/commitments';
import { dayKey } from '../lib/habits';
import { cardChange, cardLabel, cardTotals, cardViews, payCard, type CardView } from '../lib/money-plans';
import { RecurAutoTab, RecurringRunner } from './cash-plan-panels';
import { garageDue } from '../lib/vehicle-book';
import { homeDue } from '../lib/home-book';
import { papersDue } from '../lib/papers-book';
import { KIT_ITEMS } from '../content/home-book';

const KIT_DUE_INFO = Object.fromEntries(Object.entries(KIT_ITEMS).map(([k, v]) => [k, { name: v.name, recommended: v.recommended }]));

type Category = typeof EXPENSE_CATEGORIES[number];
type Notify = (message: string) => void;
type Undo = { message: string; changes: LifeChange[] } | null;
const shortDate = (day: string) => `${Number(day.slice(8, 10))}/${Number(day.slice(5, 7))}`;
const longDate = (day: string) => `${shortDate(day)}/${day.slice(0, 4)}`;
const DUE_DAYS = Array.from({ length: 31 }, (_, i) => i + 1);

// Every change can be undone by putting back what was there before it.
function inverseOf(items: readonly LifeItem[], changes: readonly LifeChange[]): LifeChange[] {
  const before = new Map(items.map(item => [item.id, item]));
  return changes.map(change => { const prev = before.get(change.id); return prev ? { id: prev.id, kind: prev.kind, day: prev.day, data: prev.data } : { id: change.id, deleted: true as const }; });
}
function useMoney(notify: Notify) {
  const money = useLifeSpace('money');
  const [undo, setUndo] = useState<Undo>(null);
  const apply = (changes: LifeChange[], message: string, undoable = false) => {
    const inverse = inverseOf(money.items, changes), result = money.apply(changes);
    if (!result.ok) { notify(result.reason); return false; }
    if (undoable) setUndo({ message, changes: inverse }); else { setUndo(null); notify(message); }
    return true;
  };
  const undoBar = undo && <p className="quick-log-result commit-undo" role="status">{undo.message}<button type="button" onClick={() => { const r = money.apply(undo.changes); notify(r.ok ? 'Đã hoàn tác.' : r.reason); setUndo(null); }}><Undo2 size={14} aria-hidden="true" />Hoàn tác</button></p>;
  return { money, apply, undoBar };
}
const DueChip = ({ due }: { due: DueState | null }) => due ? <span className="due-chip" data-tone={due.tone}>{due.label}</span> : null;
function MoneyField({ label, value, onChange, placeholder, hint }: { label: string; value: string; onChange: (value: string) => void; placeholder?: string; hint?: ReactNode }) {
  const parsed = value ? amountOf(value) : null;
  return <><label>{label}<input inputMode="decimal" value={value} placeholder={placeholder ?? '500k, 1tr2…'} onChange={e => onChange(e.target.value)} /></label>
    {value ? <p className="life-caption">{parsed === null ? 'Chưa đọc được số tiền.' : `= ${vnd(parsed)}`}</p> : hint ? <p className="life-caption">{hint}</p> : null}</>;
}
const CategorySelect = ({ value, onChange }: { value: Category; onChange: (value: Category) => void }) => <label>Ghi vào danh mục<select value={value} onChange={e => onChange(e.target.value as Category)}>{EXPENSE_CATEGORIES.map(c => <option key={c}>{c}</option>)}</select></label>;
const DueDaySelect = ({ label, value, onChange }: { label: string; value: number; onChange: (value: number) => void }) => <label>{label}<select value={value} onChange={e => onChange(Number(e.target.value))}>{DUE_DAYS.map(d => <option key={d} value={d}>{d === 31 ? 'Ngày cuối tháng' : `Ngày ${d}`}</option>)}</select></label>;
const Footer = ({ onDelete, onCancel, onSave, saveLabel = 'Lưu' }: { onDelete?: () => void; onCancel: () => void; onSave: () => void; saveLabel?: string }) => <div className="life-actions">{onDelete ? <button type="button" className="life-secondary" onClick={onDelete}>Xoá</button> : <button type="button" className="life-secondary" onClick={onCancel}>Huỷ</button>}<button type="button" className="life-primary" onClick={onSave}>{saveLabel}</button></div>;
const copy = (value: string, what: string, notify: Notify) => { void navigator.clipboard?.writeText(value).then(() => notify(`Đã chép ${what}.`), () => notify('Chưa chép được. Giữ ngón tay lên chữ để chọn.')); };

// ---------------------------------------------------------------- Hóa đơn & định kỳ
type RecurringTab = 'bill' | 'sub' | 'inst' | 'card' | 'auto';
// A card elsewhere (Sắp đến hạn) can ask this screen to open on one tab.
const opening: { tab: RecurringTab | null } = { tab: null };
export const openRecurringTab = (tab: RecurringTab) => { opening.tab = tab; };
type BillForm = { id: string | null; name: string; amount: string; dueDay: number; category: Category; note: string; payeeName: string; payeeBank: string; payeeAccount: string; payeeContent: string; error: string };
type SubForm = { id: string | null; name: string; kind: Subscription['kind']; amount: string; cycle: Subscription['cycle']; nextRenewal: string; category: Category; note: string; status: Subscription['status']; trialEnd: string; registrar: string; autoRenew: boolean; error: string };
type InstForm = { id: string | null; name: string; platform: Installment['platform']; total: string; perPeriod: string; periods: string; dueDay: number; startDate: string; fee: string; paidPeriods: string; category: Category; note: string; error: string };

export function RecurringWorkspace({ notify }: { notify: Notify }) {
  const { money, apply, undoBar } = useMoney(notify);
  const today = dayKey(new Date());
  const m = useMemo(() => monthlyCommitments(money.items, today), [money.items, today]);
  const [tab, setTab] = useState<RecurringTab>(() => { const t = opening.tab ?? 'bill'; opening.tab = null; return t; });
  const [bill, setBill] = useState<BillForm | null>(null);
  const [sub, setSub] = useState<SubForm | null>(null);
  const [inst, setInst] = useState<InstForm | null>(null);
  const [paying, setPaying] = useState<{ view: BillView; amount: string } | null>(null);
  if (!money.ready) return <p role="status">Đang mở hóa đơn…</p>;
  const counts = { bill: m.bills.length, sub: m.subs.filter(v => v.sub.status !== 'cancelled').length, inst: m.insts.filter(v => v.next).length, card: money.items.filter(i => i.kind === 'ccard' && (i.data as { debt: number }).debt > 0).length, auto: money.items.filter(i => i.kind === 'recur' && (i.data as { active: boolean }).active).length };

  const saveBill = () => {
    if (!bill) return;
    const amount = amountOf(bill.amount), name = bill.name.trim();
    if (!name || !amount) { setBill({ ...bill, error: 'Nhập tên và số tiền mỗi tháng.' }); return; }
    if (apply([billChange(bill.id, { name, amount, dueDay: bill.dueDay, category: bill.category, note: bill.note.trim(), payeeName: bill.payeeName.trim(), payeeBank: bill.payeeBank.trim(), payeeAccount: bill.payeeAccount.trim(), payeeContent: bill.payeeContent.trim() })], bill.id ? 'Đã lưu hóa đơn.' : `Đã thêm ${name}.`)) setBill(null);
  };
  const saveSub = () => {
    if (!sub) return;
    const amount = amountOf(sub.amount), name = sub.name.trim();
    if (!name || !amount || !sub.nextRenewal) { setSub({ ...sub, error: 'Nhập tên, phí mỗi kỳ và ngày gia hạn.' }); return; }
    if (sub.status === 'trial' && !sub.trialEnd) { setSub({ ...sub, error: 'Chọn ngày hết dùng thử.' }); return; }
    if (apply([subChange(sub.id, { name, kind: sub.kind, amount, cycle: sub.cycle, nextRenewal: sub.nextRenewal, category: sub.category, note: sub.note.trim(), status: sub.status, trialEnd: sub.status === 'trial' ? sub.trialEnd : null, registrar: sub.registrar.trim(), autoRenew: sub.autoRenew })], sub.id ? 'Đã lưu.' : `Đã thêm ${name}.`)) setSub(null);
  };
  const saveInst = () => {
    if (!inst) return;
    const total = amountOf(inst.total), periods = Number(inst.periods), per = amountOf(inst.perPeriod) ?? (total && periods ? Math.ceil(total / periods) : null), fee = inst.fee.trim() ? amountOf(inst.fee) : null, paid = Number(inst.paidPeriods || 0), name = inst.name.trim();
    if (!name || !total || !Number.isInteger(periods) || periods < 1 || periods > 120 || !per || !inst.startDate) { setInst({ ...inst, error: 'Nhập tên, tổng tiền, số kỳ (1–120) và ngày bắt đầu.' }); return; }
    if (inst.fee.trim() && fee === null) { setInst({ ...inst, error: 'Phí mỗi kỳ chưa đọc được.' }); return; }
    if (!Number.isInteger(paid) || paid < 0 || paid > periods) { setInst({ ...inst, error: `Số kỳ đã đóng từ 0 đến ${periods}.` }); return; }
    if (apply([installmentChange(inst.id, { name, platform: inst.platform, total, perPeriod: per, periods, dueDay: inst.dueDay, startDate: inst.startDate, fee, paidPeriods: paid, category: inst.category, note: inst.note.trim() })], inst.id ? 'Đã lưu khoản trả góp.' : `Đã thêm ${name}.`)) setInst(null);
  };
  const instPreview = inst && inst.startDate ? (() => { const n = Number(inst.periods); const first = installmentDue({ dueDay: inst.dueDay, startDate: inst.startDate }, 1); return n >= 1 && n <= 120 ? `Kỳ đầu ${longDate(first)}, kỳ cuối ${longDate(installmentDue({ dueDay: inst.dueDay, startDate: inst.startDate }, n))}.` : `Kỳ đầu ${longDate(first)}.`; })() : '';

  return <div className="commit">
    <section className="ledger-summary" aria-label="Tháng này">
      <div><small>Tháng này còn phải trả</small><strong>{vnd(m.unpaid)}</strong><em>{m.unpaidCount ? `${m.unpaidCount} khoản chưa đánh dấu` : 'Không còn khoản nào'}</em></div>
      <div><small>Cố định mỗi tháng</small><strong>{vnd(m.fixed)}</strong><em>Hóa đơn, đăng ký và trả góp</em></div>
    </section>
    <div className="commit-tabs is-scroll" role="tablist" aria-label="Loại khoản">{([['bill', 'Hóa đơn'], ['sub', 'Đăng ký'], ['inst', 'Trả góp'], ['card', 'Thẻ tín dụng'], ['auto', 'Tự ghi']] as const).map(([id, label]) => <button type="button" role="tab" key={id} aria-selected={tab === id} onClick={() => setTab(id)}>{label}{counts[id] > 0 && <small>{counts[id]}</small>}</button>)}</div>
    {undoBar}

    {tab === 'bill' && <section aria-label="Hóa đơn hằng tháng">
      <p className="life-caption">Điện, nước, internet, tiền nhà… Đánh dấu đã trả để khoản chi vào Sổ chi tiêu.</p>
      <ul className="commit-list">{m.bills.map(view => <li key={view.id} data-done={!!view.payment || undefined}>
        <button type="button" className="commit-main" onClick={() => setBill({ id: view.id, ...view.bill, amount: String(view.bill.amount), error: '' })}><span><strong>{view.bill.name}</strong><small>Ngày {view.bill.dueDay === 31 ? 'cuối tháng' : view.bill.dueDay} hằng tháng · {view.payment ? `đã trả ${vnd(view.payment.amount)} ngày ${shortDate(view.paidDay!)}` : vnd(view.bill.amount)}</small></span><DueChip due={view.due} /></button>
        <div className="commit-row-actions">
          {view.payment ? <button type="button" className="life-text-button" onClick={() => apply(unpayBill(view), `Đã bỏ đánh dấu ${view.bill.name}.`, true)}>Bỏ đánh dấu</button> : <button type="button" className="life-secondary" onClick={() => setPaying({ view, amount: String(view.bill.amount) })}>Đã trả</button>}
          {(view.bill.payeeAccount || view.bill.payeeContent) && <details className="commit-payee"><summary>Chuyển khoản</summary>
            {([['Người nhận', view.bill.payeeName], ['Ngân hàng', view.bill.payeeBank], ['Số tài khoản', view.bill.payeeAccount], ['Nội dung', view.bill.payeeContent]] as const).filter(([, v]) => v).map(([k, v]) => <button type="button" key={k} onClick={() => copy(v, k.toLowerCase(), notify)}><span><small>{k}</small>{v}</span><Copy size={15} aria-label={`Chép ${k.toLowerCase()}`} /></button>)}
          </details>}
        </div>
      </li>)}</ul>
      {!m.bills.length && <p className="commit-empty">Chưa có hóa đơn nào. Thêm những khoản trả mỗi tháng để không quên hạn.</p>}
      <button type="button" className="life-secondary commit-add" onClick={() => setBill({ id: null, name: '', amount: '', dueDay: 5, category: 'Hóa đơn', note: '', payeeName: '', payeeBank: '', payeeAccount: '', payeeContent: '', error: '' })}><Plus size={17} aria-hidden="true" />Thêm hóa đơn</button>
    </section>}

    {tab === 'sub' && <section aria-label="Đăng ký">
      <p className="life-caption">Dịch vụ trả tiền định kỳ, ứng dụng đang dùng thử và tên miền.</p>
      <ul className="commit-list">{m.subs.map((view: SubView) => <li key={view.id} data-done={view.sub.status === 'cancelled' || undefined}>
        <button type="button" className="commit-main" onClick={() => setSub({ id: view.id, ...view.sub, amount: String(view.sub.amount), trialEnd: view.sub.trialEnd ?? '', error: '' })}><span><strong>{view.sub.name}{view.sub.kind === 'domain' && <em className="commit-tag">Tên miền</em>}{view.sub.status === 'trial' && <em className="commit-tag">Dùng thử</em>}</strong><small>{vnd(view.sub.amount)}/{view.sub.cycle === 'yearly' ? 'năm' : 'tháng'}{view.sub.status === 'cancelled' ? ' · đã huỷ' : view.sub.status === 'trial' ? ` · bắt đầu tính phí ${shortDate(view.sub.trialEnd!)}` : ` · gia hạn ${longDate(view.sub.nextRenewal)}`}{view.sub.kind === 'domain' && view.sub.autoRenew ? ' · tự gia hạn' : ''}</small></span><DueChip due={view.due} /></button>
        {view.sub.status !== 'cancelled' && <div className="commit-row-actions">
          {view.sub.status === 'trial'
            ? <><button type="button" className="life-secondary" onClick={() => apply([subChange(view.id, { ...view.sub, status: 'cancelled' })], `Đã ghi huỷ ${view.sub.name}.`, true)}>Đã huỷ dùng thử</button><button type="button" className="life-text-button" onClick={() => apply([subChange(view.id, { ...view.sub, status: 'active', nextRenewal: view.sub.trialEnd!, trialEnd: null })], `${view.sub.name} sẽ tính phí từ ${shortDate(view.sub.trialEnd!)}.`, true)}>Giữ lại, trả phí</button></>
            : <button type="button" className="life-secondary" onClick={() => apply(renewSub(view, today), `Đã ghi chi ${vnd(view.sub.amount)} cho ${view.sub.name}.`, true)}>Đã gia hạn</button>}
        </div>}
      </li>)}</ul>
      {!m.subs.length && <p className="commit-empty">Chưa có đăng ký nào. Ghi cả ứng dụng đang dùng thử để nhớ huỷ trước ngày tính phí.</p>}
      <button type="button" className="life-secondary commit-add" onClick={() => setSub({ id: null, name: '', kind: 'service', amount: '', cycle: 'monthly', nextRenewal: '', category: 'Giải trí', note: '', status: 'active', trialEnd: '', registrar: '', autoRenew: false, error: '' })}><Plus size={17} aria-hidden="true" />Thêm đăng ký</button>
    </section>}

    {tab === 'inst' && <section aria-label="Trả góp">
      <p className="life-caption">Mua trả góp, ví trả sau, thẻ tín dụng. Đóng một kỳ thì khoản đó vào Sổ chi tiêu.</p>
      <ul className="commit-list">{m.insts.map(view => <li key={view.id} data-done={!view.next || undefined}>
        <button type="button" className="commit-main" onClick={() => setInst({ id: view.id, ...view.inst, total: String(view.inst.total), perPeriod: String(view.inst.perPeriod), periods: String(view.inst.periods), fee: view.inst.fee === null ? '' : String(view.inst.fee), paidPeriods: String(view.inst.paidPeriods), error: '' })}>
          <span><strong>{view.inst.name}</strong><small>{PLATFORM_LABELS[view.inst.platform]} · {view.next ? `kỳ ${view.next}/${view.inst.periods} · ${vnd(view.inst.perPeriod + (view.inst.fee ?? 0))}` : `đã đóng đủ ${view.inst.periods} kỳ`}</small></span>
          {view.next ? <DueChip due={view.behind > 1 ? { ...view.due!, label: `Chậm ${view.behind} kỳ` } : view.due} /> : <span className="due-chip" data-tone="done">Xong</span>}
        </button>
        <i className="ledger-bar" data-limit><b style={{ width: Math.round(view.inst.paidPeriods / view.inst.periods * 100) + '%' }} /></i>
        <div className="commit-row-actions">{view.next && <button type="button" className="life-secondary" onClick={() => apply(payInstallment(view, today), `Đã ghi kỳ ${view.next}/${view.inst.periods} của ${view.inst.name}.`, true)}>Đã đóng kỳ {view.next}</button>}<small>{view.next ? `Còn ${vnd(view.remaining)} · xong ${shortDate(view.endDate)}/${view.endDate.slice(0, 4)}` : ''}</small></div>
      </li>)}</ul>
      {!m.insts.length && <p className="commit-empty">Chưa có khoản trả góp nào.</p>}
      <button type="button" className="life-secondary commit-add" onClick={() => setInst({ id: null, name: '', platform: 'spaylater', total: '', perPeriod: '', periods: '6', dueDay: 10, startDate: today, fee: '', paidPeriods: '0', category: 'Mua sắm', note: '', error: '' })}><Plus size={17} aria-hidden="true" />Thêm khoản trả góp</button>
    </section>}

    {tab === 'card' && <CardsTab items={money.items} today={today} apply={apply} />}
    {tab === 'auto' && <RecurAutoTab items={money.items} today={today} apply={apply} />}
    <RecurringRunner />

    <LifeSyncCard space={money} what="hóa đơn và các khoản định kỳ" stored="Thu chi, hạn mức, mẫu chi, hóa đơn, đăng ký, trả góp, nợ và hũ tiết kiệm" notify={notify} />

    {paying && <LifeDialog title={`Đã trả ${paying.view.bill.name}`} onClose={() => setPaying(null)} className="habits-sheet" footer={<Footer onCancel={() => setPaying(null)} saveLabel="Ghi đã trả" onSave={() => { const amount = amountOf(paying.amount); if (!amount) { notify('Nhập số tiền đã trả.'); return; } if (apply(payBill(paying.view, today, amount), `Đã ghi ${paying.view.bill.name}: ${vnd(amount)}.`, true)) setPaying(null); }} />}>
      <MoneyField label="Số tiền thực trả tháng này" value={paying.amount} onChange={amount => setPaying({ ...paying, amount })} />
      <p className="life-caption">Khoản này được ghi vào Sổ chi tiêu hôm nay, danh mục {paying.view.bill.category}.</p>
    </LifeDialog>}

    {bill && <LifeDialog title={bill.id ? 'Sửa hóa đơn' : 'Hóa đơn hằng tháng'} onClose={() => setBill(null)} className="habits-sheet" scrollBody footer={<Footer onCancel={() => setBill(null)} onSave={saveBill} onDelete={bill.id ? () => { if (apply([{ id: bill.id!, deleted: true }], `Đã xoá ${bill.name}. Các khoản đã ghi vẫn còn trong Sổ chi tiêu.`)) setBill(null); } : undefined} />}>
      <label>Tên<input maxLength={60} value={bill.name} placeholder="Tiền điện, tiền nhà…" onChange={e => setBill({ ...bill, name: e.target.value, error: '' })} /></label>
      <MoneyField label="Số tiền thường trả mỗi tháng" value={bill.amount} onChange={amount => setBill({ ...bill, amount, error: '' })} />
      <DueDaySelect label="Hạn trả" value={bill.dueDay} onChange={dueDay => setBill({ ...bill, dueDay })} />
      <CategorySelect value={bill.category} onChange={category => setBill({ ...bill, category })} />
      <label>Ghi chú<input maxLength={200} value={bill.note} placeholder="Mã khách hàng, chủ nhà…" onChange={e => setBill({ ...bill, note: e.target.value })} /></label>
      <details className="commit-form-more" open={!!(bill.payeeAccount || bill.payeeContent)}><summary>Thông tin chuyển khoản (tuỳ chọn)</summary>
        <p className="life-caption">Để chép nhanh khi mở app ngân hàng. Chỉ lưu thông tin người nhận, không lưu gì của tài khoản bạn.</p>
        <label>Người nhận<input maxLength={80} value={bill.payeeName} onChange={e => setBill({ ...bill, payeeName: e.target.value })} /></label>
        <label>Ngân hàng<input maxLength={60} value={bill.payeeBank} onChange={e => setBill({ ...bill, payeeBank: e.target.value })} /></label>
        <label>Số tài khoản người nhận<input maxLength={40} inputMode="numeric" value={bill.payeeAccount} onChange={e => setBill({ ...bill, payeeAccount: e.target.value })} /></label>
        <label>Nội dung chuyển khoản<input maxLength={120} value={bill.payeeContent} placeholder="Tien nha thang 12 P302" onChange={e => setBill({ ...bill, payeeContent: e.target.value })} /></label>
      </details>
      {bill.error && <p className="habits-error" role="alert">{bill.error}</p>}
    </LifeDialog>}

    {sub && <LifeDialog title={sub.id ? 'Sửa đăng ký' : 'Thêm đăng ký'} onClose={() => setSub(null)} className="habits-sheet" scrollBody footer={<Footer onCancel={() => setSub(null)} onSave={saveSub} onDelete={sub.id ? () => { if (apply([{ id: sub.id!, deleted: true }], `Đã xoá ${sub.name}.`)) setSub(null); } : undefined} />}>
      <div className="life-chips" role="group" aria-label="Loại">{([['service', 'Dịch vụ'], ['domain', 'Tên miền']] as const).map(([k, label]) => <button type="button" key={k} className={sub.kind === k ? 'selected' : ''} aria-pressed={sub.kind === k} onClick={() => setSub({ ...sub, kind: k })}>{label}</button>)}</div>
      <label>{sub.kind === 'domain' ? 'Tên miền' : 'Tên dịch vụ'}<input maxLength={60} value={sub.name} placeholder={sub.kind === 'domain' ? 'tenban.vn' : 'Netflix, iCloud+, YouTube Premium…'} onChange={e => setSub({ ...sub, name: e.target.value, error: '' })} /></label>
      <MoneyField label="Phí mỗi kỳ" value={sub.amount} onChange={amount => setSub({ ...sub, amount, error: '' })} />
      <label>Chu kỳ<select value={sub.cycle} onChange={e => setSub({ ...sub, cycle: e.target.value as Subscription['cycle'] })}><option value="monthly">Mỗi tháng</option><option value="yearly">Mỗi năm</option></select></label>
      <label>Trạng thái<select value={sub.status} onChange={e => setSub({ ...sub, status: e.target.value as Subscription['status'], error: '' })}><option value="active">Đang dùng</option><option value="trial">Đang dùng thử miễn phí</option><option value="cancelled">Đã huỷ</option></select></label>
      {sub.status === 'trial' && <label>Ngày hết dùng thử (bắt đầu tính phí)<input type="date" value={sub.trialEnd} onChange={e => setSub({ ...sub, trialEnd: e.target.value, nextRenewal: sub.nextRenewal || e.target.value, error: '' })} /></label>}
      <label>Ngày gia hạn tiếp theo<input type="date" value={sub.nextRenewal} onChange={e => setSub({ ...sub, nextRenewal: e.target.value, error: '' })} /></label>
      {sub.kind === 'domain' && <><label>Nhà đăng ký<input maxLength={60} value={sub.registrar} placeholder="Mắt Bão, PA Việt Nam, Cloudflare…" onChange={e => setSub({ ...sub, registrar: e.target.value })} /></label>
        <label className="commit-check"><input type="checkbox" checked={sub.autoRenew} onChange={e => setSub({ ...sub, autoRenew: e.target.checked })} />Đã bật tự động gia hạn</label></>}
      <CategorySelect value={sub.category} onChange={category => setSub({ ...sub, category })} />
      <label>Ghi chú<input maxLength={200} value={sub.note} placeholder="Tài khoản dùng chung với…" onChange={e => setSub({ ...sub, note: e.target.value })} /></label>
      {sub.error && <p className="habits-error" role="alert">{sub.error}</p>}
    </LifeDialog>}

    {inst && <LifeDialog title={inst.id ? 'Sửa khoản trả góp' : 'Thêm khoản trả góp'} onClose={() => setInst(null)} className="habits-sheet" scrollBody footer={<Footer onCancel={() => setInst(null)} onSave={saveInst} onDelete={inst.id ? () => { if (apply([{ id: inst.id!, deleted: true }], `Đã xoá ${inst.name}. Các kỳ đã ghi vẫn còn trong Sổ chi tiêu.`)) setInst(null); } : undefined} />}>
      <label>Tên khoản<input maxLength={60} value={inst.name} placeholder="Điện thoại, laptop…" onChange={e => setInst({ ...inst, name: e.target.value, error: '' })} /></label>
      <label>Hình thức<select value={inst.platform} onChange={e => setInst({ ...inst, platform: e.target.value as Installment['platform'] })}>{INSTALLMENT_PLATFORMS.map(p => <option key={p} value={p}>{PLATFORM_LABELS[p]}</option>)}</select></label>
      <MoneyField label="Tổng tiền gốc" value={inst.total} onChange={total => setInst({ ...inst, total, error: '' })} />
      <label>Số kỳ<input inputMode="numeric" value={inst.periods} onChange={e => setInst({ ...inst, periods: e.target.value.replace(/\D/g, '').slice(0, 3), error: '' })} /></label>
      <MoneyField label="Tiền gốc mỗi kỳ" value={inst.perPeriod} onChange={perPeriod => setInst({ ...inst, perPeriod, error: '' })} placeholder="Để trống: chia đều" hint={amountOf(inst.total) && Number(inst.periods) > 0 ? `Để trống thì tính ${vnd(Math.ceil(amountOf(inst.total)! / Number(inst.periods)))} mỗi kỳ.` : undefined} />
      <MoneyField label="Lãi, phí mỗi kỳ (nếu có)" value={inst.fee} onChange={fee => setInst({ ...inst, fee, error: '' })} placeholder="0" />
      <label>Ngày mua hoặc giải ngân<input type="date" max={today} value={inst.startDate} onChange={e => setInst({ ...inst, startDate: e.target.value, error: '' })} /></label>
      <DueDaySelect label="Ngày đóng mỗi tháng" value={inst.dueDay} onChange={dueDay => setInst({ ...inst, dueDay })} />
      {instPreview && <p className="life-caption">{instPreview} Kiểm tra lại với lịch trên app trả góp.</p>}
      <label>Đã đóng bao nhiêu kỳ<input inputMode="numeric" value={inst.paidPeriods} onChange={e => setInst({ ...inst, paidPeriods: e.target.value.replace(/\D/g, '').slice(0, 3), error: '' })} /></label>
      <CategorySelect value={inst.category} onChange={category => setInst({ ...inst, category })} />
      {inst.error && <p className="habits-error" role="alert">{inst.error}</p>}
    </LifeDialog>}
  </div>;
}

// Thẻ tín dụng (ported from credit_cards): hạn mức, ngày sao kê, hạn trả và dư nợ do bạn tự cập nhật.
type CardForm = { id: string | null; bank: string; last4: string; limit: string; debt: string; statementDay: number; dueDay: number; note: string; payments: CardView['card']['payments']; error: string };
const CARD_DAYS = Array.from({ length: 28 }, (_, i) => i + 1);
function CardsTab({ items, today, apply }: { items: readonly LifeItem[]; today: string; apply: (changes: LifeChange[], message: string, undoable?: boolean) => boolean }) {
  const views = useMemo(() => cardViews(items, today), [items, today]), totals = cardTotals(views);
  const [form, setForm] = useState<CardForm | null>(null);
  const [pay, setPay] = useState<{ view: CardView; amount: string; asExpense: boolean; error: string } | null>(null);
  const save = () => {
    if (!form) return;
    const bank = form.bank.trim(), limit = amountOf(form.limit), debt = form.debt.trim() ? amountOf(form.debt) : 0;
    if (!bank) { setForm({ ...form, error: 'Nhập tên ngân hàng.' }); return; }
    if (!/^\d{4}$/.test(form.last4)) { setForm({ ...form, error: 'Nhập đúng 4 số cuối của thẻ.' }); return; }
    if (!limit) { setForm({ ...form, error: 'Nhập hạn mức lớn hơn 0.' }); return; }
    if (debt === null) { setForm({ ...form, error: 'Dư nợ chưa đọc được.' }); return; }
    if (apply([cardChange(form.id, { bank, last4: form.last4, limit, debt, statementDay: form.statementDay, dueDay: form.dueDay, note: form.note.trim(), payments: form.payments })], form.id ? 'Đã lưu thẻ.' : `Đã thêm thẻ ${bank} ••${form.last4}.`)) setForm(null);
  };
  const confirmPay = () => {
    if (!pay) return;
    const amount = amountOf(pay.amount);
    const r = payCard({ id: pay.view.id, card: pay.view.card }, amount ?? 0, today, pay.asExpense);
    if (!r.ok) { setPay({ ...pay, error: r.reason }); return; }
    if (apply(r.changes, r.left > 0 ? `Đã ghi trả ${vnd(amount!)}, dư nợ còn ${vnd(r.left)}.` : `Đã ghi trả ${vnd(amount!)}. Thẻ đã sạch nợ.`, true)) setPay(null);
  };
  return <section aria-label="Thẻ tín dụng">
    <p className="life-caption">Ghi hạn mức, ngày sao kê, hạn trả và dư nợ để được nhắc trước hạn. Chỉ lưu 4 số cuối, không bao giờ lưu số thẻ đầy đủ hay mã bảo mật.</p>
    {views.length > 0 && <section className="ledger-summary" aria-label="Tổng các thẻ">
      <div><small>Tổng dư nợ</small><strong>{vnd(totals.debt)}</strong><em>{totals.usedPct}% tổng hạn mức</em></div>
      <div><small>Tổng hạn mức</small><strong>{vnd(totals.limit)}</strong><em>{views.length} thẻ</em></div>
    </section>}
    <ul className="commit-list">{views.map(v => <li key={v.id} data-done={v.card.debt === 0 || undefined}>
      <button type="button" className="commit-main" onClick={() => setForm({ id: v.id, ...v.card, limit: String(v.card.limit), debt: String(v.card.debt), error: '' })}>
        <span><strong><CardIcon size={15} aria-hidden="true" /> {cardLabel(v.card)}</strong><small>{v.card.debt ? `Dư nợ ${vnd(v.card.debt)} / ${vnd(v.card.limit)}` : `Không có dư nợ · hạn mức ${vnd(v.card.limit)}`} · sao kê ngày {v.card.statementDay}, hạn trả ngày {v.card.dueDay}</small></span>
        {v.due ? <DueChip due={v.due} /> : <span className="due-chip" data-tone="done">Sạch nợ</span>}
      </button>
      <i className="ledger-bar" data-limit data-over={v.usedPct > 100 || undefined}><b style={{ width: Math.min(100, v.usedPct) + '%' }} /></i>
      <div className="commit-row-actions">
        <small className="life-caption">Đã dùng {v.usedPct}% hạn mức{v.lastPayment ? ` · trả gần nhất ${vnd(v.lastPayment.amount)} ngày ${shortDate(v.lastPayment.day)}` : ''}</small>
        {v.card.debt > 0 && <button type="button" className="life-secondary" onClick={() => setPay({ view: v, amount: String(v.card.debt), asExpense: false, error: '' })}>Ghi lần trả</button>}
      </div>
    </li>)}</ul>
    {!views.length && <p className="commit-empty">Chưa ghi thẻ tín dụng nào. Nếu bạn có thẻ, ghi ngày sao kê và hạn trả để được nhắc trước 3 ngày ở trang Hôm nay.</p>}
    <button type="button" className="life-secondary commit-add" onClick={() => setForm({ id: null, bank: '', last4: '', limit: '', debt: '', statementDay: 20, dueDay: 5, note: '', payments: [], error: '' })}><Plus size={17} aria-hidden="true" />Thêm thẻ</button>
    <p className="life-caption">Ngày sao kê và hạn trả xem trên sao kê hoặc app ngân hàng. Dư nợ do bạn cập nhật; ghi một lần trả sẽ tự trừ vào dư nợ.</p>

    {form && <LifeDialog title={form.id ? 'Sửa thẻ' : 'Thêm thẻ tín dụng'} onClose={() => setForm(null)} className="habits-sheet" scrollBody footer={<Footer onCancel={() => setForm(null)} onSave={save} onDelete={form.id ? () => { if (apply([{ id: form.id!, deleted: true }], 'Đã xoá thẻ.', true)) setForm(null); } : undefined} />}>
      <label>Ngân hàng<input maxLength={60} value={form.bank} placeholder="Vietcombank, TPBank…" onChange={e => setForm({ ...form, bank: e.target.value, error: '' })} /></label>
      <label>4 số cuối<input inputMode="numeric" maxLength={4} value={form.last4} placeholder="1234" onChange={e => setForm({ ...form, last4: e.target.value.replace(/\D/g, '').slice(0, 4), error: '' })} /></label>
      <MoneyField label="Hạn mức" value={form.limit} onChange={limit => setForm({ ...form, limit, error: '' })} placeholder="30tr" />
      <MoneyField label="Dư nợ hiện tại" value={form.debt} onChange={debt => setForm({ ...form, debt, error: '' })} placeholder="0 nếu chưa dùng" />
      <label>Ngày chốt sao kê<select value={form.statementDay} onChange={e => setForm({ ...form, statementDay: Number(e.target.value) })}>{CARD_DAYS.map(d => <option key={d} value={d}>Ngày {d}</option>)}</select></label>
      <label>Hạn thanh toán<select value={form.dueDay} onChange={e => setForm({ ...form, dueDay: Number(e.target.value) })}>{CARD_DAYS.map(d => <option key={d} value={d}>Ngày {d}</option>)}</select></label>
      <label>Ghi chú<input maxLength={200} value={form.note} placeholder="Thẻ chính, hoàn tiền siêu thị…" onChange={e => setForm({ ...form, note: e.target.value })} /></label>
      {form.payments.length > 0 && <details className="commit-form-more"><summary>Các lần trả ({form.payments.length})</summary><ul className="records-plain">{form.payments.slice(0, 12).map((p, i) => <li key={i}><span>{longDate(p.day)}</span><strong>{vnd(p.amount)}</strong></li>)}</ul></details>}
      {form.error && <p className="habits-error" role="alert">{form.error}</p>}
    </LifeDialog>}
    {pay && <LifeDialog title={`Trả thẻ ${cardLabel(pay.view.card)}`} onClose={() => setPay(null)} className="habits-sheet" footer={<Footer onCancel={() => setPay(null)} onSave={confirmPay} saveLabel="Ghi đã trả" />}>
      <p className="life-caption">Dư nợ hiện tại {vnd(pay.view.card.debt)}.</p>
      <MoneyField label="Số tiền vừa trả" value={pay.amount} onChange={amount => setPay({ ...pay, amount, error: '' })} />
      <label className="commit-check"><input type="checkbox" checked={pay.asExpense} onChange={e => setPay({ ...pay, asExpense: e.target.checked })} />Cũng ghi vào Sổ chi tiêu</label>
      <p className="life-caption">{pay.asExpense ? 'Lần trả này thành một khoản chi danh mục Hóa đơn hôm nay.' : 'Để trống nếu bạn đã ghi các món quẹt thẻ lúc mua, tránh tính chi hai lần.'}</p>
      {pay.error && <p className="habits-error" role="alert">{pay.error}</p>}
    </LifeDialog>}
  </section>;
}

// ---------------------------------------------------------------- Nợ & cho vay
type DebtForm = { id: string | null; title: string; kind: Debt['kind']; counterparty: string; total: string; dueDate: string; rate: string; note: string; paidBefore: string; payments: Debt['payments']; error: string };
const openingDebt: { tab: 'owe' | 'lent' | null } = { tab: null };
export const openDebtTab = (tab: 'owe' | 'lent') => { openingDebt.tab = tab; };
export function DebtWorkspace({ notify }: { notify: Notify }) {
  const { money, apply, undoBar } = useMoney(notify);
  const today = dayKey(new Date());
  const views = useMemo(() => debtViews(money.items, today), [money.items, today]);
  const [tab, setTab] = useState<'owe' | 'lent' | 'done'>(() => { const t = openingDebt.tab ?? 'owe'; openingDebt.tab = null; return t; });
  const [order, setOrder] = useState<'rate' | 'small'>('rate');
  const [form, setForm] = useState<DebtForm | null>(null);
  const [pay, setPay] = useState<{ view: DebtView; amount: string; day: string } | null>(null);
  if (!money.ready) return <p role="status">Đang mở sổ nợ…</p>;
  const open = views.filter(v => !v.done);
  const owe = open.filter(v => v.debt.kind === 'owe'), lent = open.filter(v => v.debt.kind === 'lent');
  const shown = tab === 'done' ? views.filter(v => v.done) : tab === 'owe' ? owe : lent;
  const ordered = debtOrder(views, order);
  const save = () => {
    if (!form) return;
    const total = amountOf(form.total), title = form.title.trim(), before = form.paidBefore.trim() ? amountOf(form.paidBefore) : 0;
    const rate = form.rate.trim() ? Number(form.rate.replace(',', '.')) : null;
    if (!title || !total) { setForm({ ...form, error: 'Nhập tên khoản và tổng số tiền.' }); return; }
    if (rate !== null && !(rate >= 0 && rate <= 200)) { setForm({ ...form, error: 'Lãi suất nhập theo %/năm, ví dụ 12 hoặc 18,5.' }); return; }
    if (before === null || before > total) { setForm({ ...form, error: 'Số đã trả trước không hợp lệ hoặc lớn hơn tổng.' }); return; }
    const payments = form.id ? form.payments : before ? [{ day: today, amount: before }] : [];
    if (payments.reduce((sum, row) => sum + row.amount, 0) > total) { setForm({ ...form, error: 'Tổng các lần đã trả lớn hơn số tiền mới.' }); return; }
    if (apply([debtChange(form.id, { title, kind: form.kind, counterparty: form.counterparty.trim(), total, dueDate: form.dueDate || null, rate, note: form.note.trim(), payments })], form.id ? 'Đã lưu.' : `Đã thêm ${title}.`)) setForm(null);
  };
  return <div className="commit">
    <section className="ledger-summary" aria-label="Tổng nợ">
      <div><small>Mình còn nợ</small><strong>{vnd(owe.reduce((s, v) => s + v.remaining, 0))}</strong><em>{owe.length} khoản</em></div>
      <div><small>Người khác còn nợ mình</small><strong>{vnd(lent.reduce((s, v) => s + v.remaining, 0))}</strong><em>{lent.length} khoản</em></div>
    </section>
    <div className="commit-tabs" role="tablist" aria-label="Loại khoản">{([['owe', 'Mình nợ', owe.length], ['lent', 'Cho vay', lent.length], ['done', 'Đã xong', views.length - open.length]] as const).map(([id, label, n]) => <button type="button" role="tab" key={id} aria-selected={tab === id} onClick={() => setTab(id)}>{label}{n > 0 && <small>{n}</small>}</button>)}</div>
    {undoBar}
    <ul className="commit-list">{shown.map(view => <li key={view.id} data-done={view.done || undefined}>
      <button type="button" className="commit-main" onClick={() => setForm({ id: view.id, ...view.debt, total: String(view.debt.total), dueDate: view.debt.dueDate ?? '', rate: view.debt.rate === null ? '' : String(view.debt.rate).replace('.', ','), paidBefore: '', error: '' })}>
        <span><strong>{view.debt.title}</strong><small>{[view.debt.counterparty, view.done ? `đã xong ${vnd(view.debt.total)}` : `còn ${vnd(view.remaining)} / ${vnd(view.debt.total)}`, view.debt.rate !== null ? `lãi ${String(view.debt.rate).replace('.', ',')}%/năm` : ''].filter(Boolean).join(' · ')}</small></span>
        <DueChip due={view.due} />
      </button>
      <i className="ledger-bar" data-limit><b style={{ width: Math.min(100, Math.round(view.paid / view.debt.total * 100)) + '%' }} /></i>
      {!view.done && <div className="commit-row-actions"><button type="button" className="life-secondary" onClick={() => setPay({ view, amount: '', day: today })}>{view.debt.kind === 'owe' ? 'Ghi đã trả' : 'Ghi đã nhận'}</button>{view.debt.payments.length > 0 && <small>Lần gần nhất {shortDate(view.debt.payments.at(-1)!.day)}: {vnd(view.debt.payments.at(-1)!.amount)}</small>}</div>}
    </li>)}</ul>
    {!shown.length && <p className="commit-empty">{tab === 'owe' ? 'Không có khoản nợ nào đang mở.' : tab === 'lent' ? 'Chưa ghi khoản cho vay nào.' : 'Khoản trả xong sẽ nằm ở đây.'}</p>}
    {tab !== 'done' && <button type="button" className="life-secondary commit-add" onClick={() => setForm({ id: null, title: '', kind: tab === 'lent' ? 'lent' : 'owe', counterparty: '', total: '', dueDate: '', rate: '', note: '', paidBefore: '', payments: [], error: '' })}><Plus size={17} aria-hidden="true" />{tab === 'lent' ? 'Thêm khoản cho vay' : 'Thêm khoản nợ'}</button>}

    {tab === 'owe' && ordered.length >= 2 && <section className="commit-order" aria-labelledby="debt-order-title"><h3 id="debt-order-title">Thứ tự trả gợi ý</h3>
      <div className="life-chips" role="group" aria-label="Cách xếp">{([['rate', 'Lãi cao trước'], ['small', 'Khoản nhỏ trước']] as const).map(([k, label]) => <button type="button" key={k} className={order === k ? 'selected' : ''} aria-pressed={order === k} onClick={() => setOrder(k)}>{label}</button>)}</div>
      <ol>{ordered.map(view => <li key={view.id}><span>{view.debt.title}</span><small>{vnd(view.remaining)}{view.debt.rate !== null ? ` · ${String(view.debt.rate).replace('.', ',')}%` : ''}</small></li>)}</ol>
      <p className="life-caption">{order === 'rate' ? 'Trả tối thiểu mọi khoản, dồn phần dư vào khoản lãi cao nhất: tổng lãi phải trả thường ít nhất.' : 'Trả tối thiểu mọi khoản, dồn phần dư vào khoản nhỏ nhất: xong sớm từng khoản, dễ giữ nhịp.'}{order === 'rate' ? ' Khoản chưa ghi lãi xếp sau.' : ''}</p>
    </section>}
    <ArticleLink id="tra-no" />
    <LifeSyncCard space={money} what="sổ nợ" stored="Thu chi, hạn mức, mẫu chi, hóa đơn, đăng ký, trả góp, nợ và hũ tiết kiệm" notify={notify} />

    {pay && <LifeDialog title={pay.view.debt.kind === 'owe' ? 'Ghi một lần trả' : 'Ghi một lần nhận lại'} onClose={() => setPay(null)} className="habits-sheet" footer={<Footer onCancel={() => setPay(null)} onSave={() => { const amount = amountOf(pay.amount); if (!amount) { notify('Nhập số tiền.'); return; } const change = addDebtPayment(pay.view, pay.day, amount); if (typeof change === 'string') { notify(change); return; } if (apply([change], `Đã ghi ${vnd(amount)} cho ${pay.view.debt.title}.`, true)) setPay(null); }} />}>
      <p className="life-caption">{pay.view.debt.title}: còn {vnd(pay.view.remaining)}.</p>
      <MoneyField label="Số tiền" value={pay.amount} onChange={amount => setPay({ ...pay, amount })} />
      <div className="life-chips"><button type="button" onClick={() => setPay({ ...pay, amount: String(pay.view.remaining) })}>{pay.view.debt.kind === 'owe' ? 'Trả hết' : 'Nhận đủ'} · {vnd(pay.view.remaining)}</button></div>
      <label>Ngày<input type="date" max={today} value={pay.day} onChange={e => setPay({ ...pay, day: e.target.value || today })} /></label>
      <p className="life-caption">Trả nợ không ghi thành khoản chi mới trong Sổ chi tiêu, vì món tiền đó đã chi hoặc đã vay từ trước.</p>
    </LifeDialog>}

    {form && <LifeDialog title={form.id ? 'Sửa khoản' : form.kind === 'owe' ? 'Khoản mình nợ' : 'Khoản cho vay'} onClose={() => setForm(null)} className="habits-sheet" scrollBody footer={<Footer onCancel={() => setForm(null)} onSave={save} onDelete={form.id ? () => { if (apply([{ id: form.id!, deleted: true }], `Đã xoá ${form.title}.`, true)) setForm(null); } : undefined} />}>
      <div className="life-chips" role="group" aria-label="Loại">{([['owe', 'Mình nợ'], ['lent', 'Mình cho vay']] as const).map(([k, label]) => <button type="button" key={k} className={form.kind === k ? 'selected' : ''} aria-pressed={form.kind === k} onClick={() => setForm({ ...form, kind: k })}>{label}</button>)}</div>
      <label>Tên khoản<input maxLength={80} value={form.title} placeholder={form.kind === 'owe' ? 'Vay mua xe, thẻ tín dụng…' : 'Cho bạn mượn tiền nhà…'} onChange={e => setForm({ ...form, title: e.target.value, error: '' })} /></label>
      <label>{form.kind === 'owe' ? 'Nợ ai' : 'Ai mượn'}<input maxLength={60} value={form.counterparty} onChange={e => setForm({ ...form, counterparty: e.target.value })} /></label>
      <MoneyField label="Tổng số tiền" value={form.total} onChange={total => setForm({ ...form, total, error: '' })} />
      {!form.id && <MoneyField label={form.kind === 'owe' ? 'Đã trả được (nếu có)' : 'Đã nhận lại (nếu có)'} value={form.paidBefore} onChange={paidBefore => setForm({ ...form, paidBefore, error: '' })} placeholder="0" />}
      <label>Hạn trả (tuỳ chọn)<input type="date" value={form.dueDate} onChange={e => setForm({ ...form, dueDate: e.target.value })} /></label>
      {form.kind === 'owe' && <label>Lãi suất %/năm (tuỳ chọn)<input inputMode="decimal" value={form.rate} placeholder="Không có lãi thì để trống" onChange={e => setForm({ ...form, rate: e.target.value, error: '' })} /></label>}
      <label>Ghi chú<input maxLength={200} value={form.note} onChange={e => setForm({ ...form, note: e.target.value })} /></label>
      {form.id && form.payments.length > 0 && <><h4 className="ledger-subhead">Các lần đã {form.kind === 'owe' ? 'trả' : 'nhận'}</h4><ul className="ledger-template-list">{form.payments.map((row, index) => <li key={row.day + index}><span>{longDate(row.day)} · {vnd(row.amount)}</span><button type="button" className="life-text-button" onClick={() => setForm({ ...form, payments: form.payments.filter((_, i) => i !== index) })}>Bỏ</button></li>)}</ul><p className="life-caption">Bỏ một lần ghi rồi bấm Lưu để sửa.</p></>}
      {form.error && <p className="habits-error" role="alert">{form.error}</p>}
    </LifeDialog>}
  </div>;
}

// ---------------------------------------------------------------- Hũ tiết kiệm (trong Quỹ nhỏ)
type JarForm = { id: string | null; name: string; target: string; saved: string; deadline: string; note: string; error: string };
export function SavingsJars({ notify }: { notify: Notify }) {
  const { money, apply, undoBar } = useMoney(notify);
  const today = dayKey(new Date());
  const views = useMemo(() => jarViews(money.items, today), [money.items, today]);
  const [form, setForm] = useState<JarForm | null>(null);
  const [move, setMove] = useState<{ view: JarView; dir: 'in' | 'out'; amount: string } | null>(null);
  if (!money.ready) return null;
  const total = views.reduce((s, v) => s + v.jar.saved, 0);
  const saveMove = () => {
    if (!move) return;
    const amount = amountOf(move.amount);
    if (!amount) { notify('Nhập số tiền.'); return; }
    if (move.dir === 'out' && amount > move.view.jar.saved) { notify(`Hũ chỉ còn ${vnd(move.view.jar.saved)}.`); return; }
    const saved = move.view.jar.saved + (move.dir === 'in' ? amount : -amount);
    if (apply([jarChange(move.view.id, { ...move.view.jar, saved })], move.dir === 'in' ? `Đã bỏ ${vnd(amount)} vào ${move.view.jar.name}.` : `Đã lấy ${vnd(amount)} từ ${move.view.jar.name}.`, true)) setMove(null);
  };
  const save = () => {
    if (!form) return;
    const target = amountOf(form.target), saved = form.saved.trim() ? amountOf(form.saved) : 0, name = form.name.trim();
    if (!name || !target) { setForm({ ...form, error: 'Nhập tên hũ và số tiền mục tiêu.' }); return; }
    if (saved === null) { setForm({ ...form, error: 'Số đã có chưa đọc được.' }); return; }
    if (apply([jarChange(form.id, { name, target, saved, deadline: form.deadline || null, note: form.note.trim() })], form.id ? 'Đã lưu hũ.' : `Đã tạo hũ ${name}.`)) setForm(null);
  };
  return <section className="commit jars" aria-labelledby="jars-title">
    <header className="jars-head"><h3 id="jars-title"><PiggyBank size={19} aria-hidden="true" />Hũ tiết kiệm theo mục tiêu</h3>{views.length > 0 && <strong>{vnd(total)}</strong>}</header>
    <p className="life-caption">Mỗi hũ một mục tiêu: chuyến đi, laptop, học phí… Ghi số tiền bạn thật sự đã để vào.</p>
    {undoBar}
    <ul className="commit-list">{views.map(view => <li key={view.id} data-done={view.full || undefined}>
      <button type="button" className="commit-main" onClick={() => setForm({ id: view.id, name: view.jar.name, target: String(view.jar.target), saved: String(view.jar.saved), deadline: view.jar.deadline ?? '', note: view.jar.note, error: '' })}>
        <span><strong>{view.jar.name}</strong><small>{vnd(view.jar.saved)} / {vnd(view.jar.target)}{view.full ? ' · đã đủ' : view.perMonth ? ` · cần ${vnd(view.perMonth)}/tháng đến ${shortDate(view.jar.deadline!)}` : ''}</small></span>
        <span className="jar-pct">{view.progress}%</span>
      </button>
      <i className="ledger-bar" data-limit><b style={{ width: view.progress + '%' }} /></i>
      <div className="commit-row-actions"><button type="button" className="life-secondary" onClick={() => setMove({ view, dir: 'in', amount: '' })}>Bỏ vào</button>{view.jar.saved > 0 && <button type="button" className="life-text-button" onClick={() => setMove({ view, dir: 'out', amount: '' })}>Lấy ra</button>}</div>
    </li>)}</ul>
    <button type="button" className="life-secondary commit-add" onClick={() => setForm({ id: null, name: '', target: '', saved: '', deadline: '', note: '', error: '' })}><Plus size={17} aria-hidden="true" />Tạo hũ mới</button>
    {views.length > 0 && <p className="life-caption">Hũ được lưu cùng chỗ với Sổ chi tiêu; bật lưu vào tài khoản ở cuối Sổ chi tiêu.</p>}

    {move && <LifeDialog title={move.dir === 'in' ? `Bỏ vào ${move.view.jar.name}` : `Lấy ra từ ${move.view.jar.name}`} onClose={() => setMove(null)} className="habits-sheet" footer={<Footer onCancel={() => setMove(null)} onSave={saveMove} />}>
      <p className="life-caption">Hũ đang có {vnd(move.view.jar.saved)}{move.dir === 'in' && !move.view.full ? `, còn thiếu ${vnd(move.view.left)}` : ''}.</p>
      <MoneyField label="Số tiền" value={move.amount} onChange={amount => setMove({ ...move, amount })} />
      {move.dir === 'in' && move.view.perMonth && <div className="life-chips"><button type="button" onClick={() => setMove({ ...move, amount: String(move.view.perMonth) })}>Phần của tháng này · {vnd(move.view.perMonth)}</button></div>}
    </LifeDialog>}
    {form && <LifeDialog title={form.id ? 'Sửa hũ' : 'Hũ mới'} onClose={() => setForm(null)} className="habits-sheet" scrollBody footer={<Footer onCancel={() => setForm(null)} onSave={save} onDelete={form.id ? () => { if (apply([{ id: form.id!, deleted: true }], `Đã xoá hũ ${form.name}.`, true)) setForm(null); } : undefined} />}>
      <label>Tên hũ<input maxLength={60} value={form.name} placeholder="Đi Đà Lạt, laptop mới…" onChange={e => setForm({ ...form, name: e.target.value, error: '' })} /></label>
      <MoneyField label="Mục tiêu" value={form.target} onChange={target => setForm({ ...form, target, error: '' })} />
      <MoneyField label="Đang có" value={form.saved} onChange={saved => setForm({ ...form, saved, error: '' })} placeholder="0" />
      <label>Muốn đủ trước ngày (tuỳ chọn)<input type="date" min={today} value={form.deadline} onChange={e => setForm({ ...form, deadline: e.target.value })} /></label>
      <label>Ghi chú<input maxLength={200} value={form.note} onChange={e => setForm({ ...form, note: e.target.value })} /></label>
      {form.error && <p className="habits-error" role="alert">{form.error}</p>}
    </LifeDialog>}
  </section>;
}

// ---------------------------------------------------------------- Sắp đến hạn (Hôm nay và Ví)
export type DueTarget = 'recurring' | 'debt' | 'garage' | 'home' | 'papers';
type AnyDue = { key: string; title: string; detail: string; due: DueState; target: DueTarget; card?: boolean };
// Ví shows money only; Hôm nay also gathers vehicle papers and care, the home book and paper expiries.
export function DueSoonCard({ today, onOpen, horizon = 3, scope = 'money' }: { today: string; onOpen: (target: DueTarget) => void; horizon?: number; scope?: 'money' | 'all' }) {
  const money = useLifeSpace('money'), garage = useLifeSpace('garage'), home = useLifeSpace('home'), papers = useLifeSpace('papers');
  const list = useMemo(() => {
    const rows: AnyDue[] = dueSoon(money.items, today, horizon).map(d => ({ key: d.key + d.kind, title: d.title, detail: vnd(d.amount), due: d.due, target: d.tool, card: d.kind === 'card' }));
    if (scope === 'all') {
      rows.push(...garageDue(garage.items, today).map(d => ({ ...d, target: 'garage' as const })));
      rows.push(...homeDue(home.items, today, KIT_DUE_INFO).map(d => ({ ...d, target: 'home' as const })));
      rows.push(...papersDue(papers.items, today).map(d => ({ ...d, target: 'papers' as const })));
    }
    return rows.sort((a, b) => a.due.daysLeft - b.due.daysLeft || a.title.localeCompare(b.title, 'vi'));
  }, [money.items, garage.items, home.items, papers.items, today, horizon, scope]);
  if (!money.ready || !list.length) return null;
  return <section className="today-daily-card due-soon" aria-labelledby="due-soon-title">
    <header><span id="due-soon-title"><CalendarClock size={17} aria-hidden="true" />Sắp đến hạn</span><strong>{list.length}</strong></header>
    <ul>{list.slice(0, 6).map(item => <li key={item.key}><button type="button" onClick={() => { if (item.card) openRecurringTab('card'); onOpen(item.target); }}><span className="due-soon-text"><strong>{item.title}</strong>{item.detail && <small>{item.detail}</small>}</span><DueChip due={item.due} /><ChevronRight size={16} aria-hidden="true" /></button></li>)}</ul>
    {list.length > 6 && <p className="life-caption">Và {list.length - 6} khoản khác.</p>}
  </section>;
}
