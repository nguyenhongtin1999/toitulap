'use client';
import { ArticleLink } from './life-article';
import { useMemo, useState } from 'react';
import { CalendarClock, ChevronRight, Copy, CreditCard as CardIcon, PiggyBank, Plus, Undo2 } from 'lucide-react';
import { BillPanel, BillPayPanel, CardPanel, CardPayPanel, DebtPanel, DebtPayPanel, InstallmentPanel, JarMovePanel, JarPanel, SubPanel, type BillForm, type CardForm, type DebtForm, type InstForm, type JarForm, type SubForm } from './commitment-panels';
import { LifeSyncCard } from './life-sync-card';
import { ArticleTicket, SyncTicket } from './wallet-shared-panels';
import { useLifeSpace } from './use-life-space';
import { useMonthSpent } from './use-money-book';
import type { LifeChange, LifeItem } from '../lib/life-spaces';
import { amountOf, vnd } from '../lib/ledger';
import { PLATFORM_LABELS, addDebtPayment, billChange, debtChange, dueInMonth, newBill, debtOrder, debtViews, dueSoon, installmentChange, jarChange, jarViews, monthlyCommitments, payBill, payInstallment, renewSub, subChange, unpayBill, type BillView, type DebtView, type DueState, type JarView, type SubView } from '../lib/commitments';
import { dayKey } from '../lib/habits';
import { cardChange, cardLabel, cardTotals, cardViews, payCard, type CardView } from '../lib/money-plans';
import { RecurAutoTab, RecurringRunner } from './cash-plan-panels';
import { garageDue } from '../lib/vehicle-book';
import { homeDue } from '../lib/home-book';
import { papersDue } from '../lib/papers-book';
import { KIT_ITEMS } from '../content/home-book';

const KIT_DUE_INFO = Object.fromEntries(Object.entries(KIT_ITEMS).map(([k, v]) => [k, { name: v.name, recommended: v.recommended }]));

type Notify = (message: string) => void;
type Undo = { message: string; changes: LifeChange[] } | null;
const shortDate = (day: string) => `${Number(day.slice(8, 10))}/${Number(day.slice(5, 7))}`;
const longDate = (day: string) => `${shortDate(day)}/${day.slice(0, 4)}`;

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
const copy = (value: string, what: string, notify: Notify) => { void navigator.clipboard?.writeText(value).then(() => notify(`Đã chép ${what}.`), () => notify('Chưa chép được. Giữ ngón tay lên chữ để chọn.')); };

// ---------------------------------------------------------------- Hóa đơn & định kỳ
type RecurringTab = 'bill' | 'sub' | 'inst' | 'card' | 'auto';
// A card elsewhere (Sắp đến hạn) can ask this screen to open on one tab.
const opening: { tab: RecurringTab | null } = { tab: null };
export const openRecurringTab = (tab: RecurringTab) => { opening.tab = tab; };
export function RecurringWorkspace({ notify }: { notify: Notify }) {
  const { money, apply, undoBar } = useMoney(notify);
  const today = dayKey(new Date());
  const m = useMemo(() => monthlyCommitments(money.items, today), [money.items, today]);
  const [tab, setTab] = useState<RecurringTab>(() => { const t = opening.tab ?? 'bill'; opening.tab = null; return t; });
  const [bill, setBill] = useState<BillForm | null>(null);
  const [sub, setSub] = useState<SubForm | null>(null);
  const [inst, setInst] = useState<InstForm | null>(null);
  const [paying, setPaying] = useState<BillView | null>(null);
  const spent = useMonthSpent(today);
  if (!money.ready) return <p role="status">Đang mở hóa đơn…</p>;
  const counts = { bill: m.bills.length, sub: m.subs.filter(v => v.sub.status !== 'cancelled').length, inst: m.insts.filter(v => v.next).length, card: money.items.filter(i => i.kind === 'ccard' && (i.data as { debt: number }).debt > 0).length, auto: money.items.filter(i => i.kind === 'recur' && (i.data as { active: boolean }).active).length };

  const saveBill = () => {
    if (!bill) return;
    const amount = amountOf(bill.amount), name = bill.name.trim();
    if (!name || !amount) { setBill({ ...bill, error: 'Nhập tên và số tiền mỗi tháng.' }); return; }
    const data = { name, amount, dueDay: bill.dueDay, category: bill.category, note: bill.note.trim(), payeeName: bill.payeeName.trim(), payeeBank: bill.payeeBank.trim(), payeeAccount: bill.payeeAccount.trim(), payeeContent: bill.payeeContent.trim() };
    // Hóa đơn mới mà ngày trả tháng này đã qua: người dùng nói đã trả rồi thì không báo quá hạn ngay khi vừa thêm.
    if (apply(bill.id ? [billChange(bill.id, data)] : newBill(data, today, bill.settled && dueInMonth(bill.dueDay, today.slice(0, 7)) < today), bill.id ? 'Đã lưu hóa đơn.' : `Đã thêm ${name}.`)) setBill(null);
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
        <button type="button" className="commit-main" onClick={() => setBill({ id: view.id, ...view.bill, amount: String(view.bill.amount), settled: true, error: '' })}><span><strong>{view.bill.name}</strong><small>Ngày {view.bill.dueDay === 31 ? 'cuối tháng' : view.bill.dueDay} hằng tháng · {view.payment ? `đã trả ${vnd(view.payment.amount)} ngày ${shortDate(view.paidDay!)}` : vnd(view.bill.amount)}</small></span><DueChip due={view.due} /></button>
        <div className="commit-row-actions">
          {view.payment ? <button type="button" className="life-text-button" onClick={() => apply(unpayBill(view), `Đã bỏ đánh dấu ${view.bill.name}.`, true)}>Bỏ đánh dấu</button> : <button type="button" className="life-secondary" onClick={() => setPaying(view)}>Đã trả</button>}
          {(view.bill.payeeAccount || view.bill.payeeContent) && <details className="commit-payee"><summary>Chuyển khoản</summary>
            {([['Người nhận', view.bill.payeeName], ['Ngân hàng', view.bill.payeeBank], ['Số tài khoản', view.bill.payeeAccount], ['Nội dung', view.bill.payeeContent]] as const).filter(([, v]) => v).map(([k, v]) => <button type="button" key={k} onClick={() => copy(v, k.toLowerCase(), notify)}><span><small>{k}</small>{v}</span><Copy size={15} aria-label={`Chép ${k.toLowerCase()}`} /></button>)}
          </details>}
        </div>
      </li>)}</ul>
      {!m.bills.length && <p className="commit-empty">Chưa có hóa đơn nào. Thêm những khoản trả mỗi tháng để không quên hạn.</p>}
      <button type="button" className="life-secondary commit-add" onClick={() => setBill({ id: null, name: '', amount: '', dueDay: 5, category: 'Hóa đơn', note: '', payeeName: '', payeeBank: '', payeeAccount: '', payeeContent: '', settled: true, error: '' })}><Plus size={17} aria-hidden="true" />Thêm hóa đơn</button>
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

    <LifeSyncCard Panel={SyncTicket} space={money} what="hóa đơn và các khoản định kỳ" stored="Thu chi, hạn mức, mẫu chi, hóa đơn, đăng ký, trả góp, nợ và hũ tiết kiệm" notify={notify} />

    {paying && <BillPayPanel view={paying} today={today} spent={spent} onCopy={(text, what) => copy(text, what, notify)} onClose={() => setPaying(null)} onSave={(amount, category) => { if (apply(payBill({ ...paying, bill: { ...paying.bill, category } }, today, amount), `Đã ghi ${paying.bill.name}: ${vnd(amount)}.`, true)) setPaying(null); }} />}
    {bill && <BillPanel form={bill} today={today} onChange={setBill} onSave={saveBill} onClose={() => setBill(null)} onDelete={bill.id ? () => { if (apply([{ id: bill.id!, deleted: true }], `Đã xoá ${bill.name}. Các khoản đã ghi vẫn còn trong Sổ chi tiêu.`)) setBill(null); } : undefined} />}
    {sub && <SubPanel form={sub} today={today} onChange={setSub} onSave={saveSub} onClose={() => setSub(null)} onDelete={sub.id ? () => { if (apply([{ id: sub.id!, deleted: true }], `Đã xoá ${sub.name}.`)) setSub(null); } : undefined} />}
    {inst && <InstallmentPanel form={inst} today={today} onChange={setInst} onSave={saveInst} onClose={() => setInst(null)} onDelete={inst.id ? () => { if (apply([{ id: inst.id!, deleted: true }], `Đã xoá ${inst.name}. Các kỳ đã ghi vẫn còn trong Sổ chi tiêu.`)) setInst(null); } : undefined} />}
  </div>;
}

// Thẻ tín dụng (ported from credit_cards): hạn mức, ngày sao kê, hạn trả và dư nợ do bạn tự cập nhật.
function CardsTab({ items, today, apply }: { items: readonly LifeItem[]; today: string; apply: (changes: LifeChange[], message: string, undoable?: boolean) => boolean }) {
  const views = useMemo(() => cardViews(items, today), [items, today]), totals = cardTotals(views);
  const [form, setForm] = useState<CardForm | null>(null);
  const [pay, setPay] = useState<{ view: CardView; error: string } | null>(null);
  const save = () => {
    if (!form) return;
    const bank = form.bank.trim(), limit = amountOf(form.limit), debt = form.debt.trim() ? amountOf(form.debt) : 0;
    if (!bank) { setForm({ ...form, error: 'Nhập tên ngân hàng.' }); return; }
    if (!/^\d{4}$/.test(form.last4)) { setForm({ ...form, error: 'Nhập đúng 4 số cuối của thẻ.' }); return; }
    if (!limit) { setForm({ ...form, error: 'Nhập hạn mức lớn hơn 0.' }); return; }
    if (debt === null) { setForm({ ...form, error: 'Dư nợ chưa đọc được.' }); return; }
    if (apply([cardChange(form.id, { bank, last4: form.last4, limit, debt, statementDay: form.statementDay, dueDay: form.dueDay, note: form.note.trim(), payments: form.payments })], form.id ? 'Đã lưu thẻ.' : `Đã thêm thẻ ${bank} ••${form.last4}.`)) setForm(null);
  };
  const confirmPay = (value: string, asExpense: boolean) => {
    if (!pay) return;
    const amount = amountOf(value);
    const r = payCard({ id: pay.view.id, card: pay.view.card }, amount ?? 0, today, asExpense);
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
        {v.card.debt > 0 && <button type="button" className="life-secondary" onClick={() => setPay({ view: v, error: '' })}>Ghi lần trả</button>}
      </div>
    </li>)}</ul>
    {!views.length && <p className="commit-empty">Chưa ghi thẻ tín dụng nào. Nếu bạn có thẻ, ghi ngày sao kê và hạn trả để được nhắc trước 3 ngày ở trang Hôm nay.</p>}
    <button type="button" className="life-secondary commit-add" onClick={() => setForm({ id: null, bank: '', last4: '', limit: '', debt: '', statementDay: 20, dueDay: 5, note: '', payments: [], error: '' })}><Plus size={17} aria-hidden="true" />Thêm thẻ</button>
    <p className="life-caption">Ngày sao kê và hạn trả xem trên sao kê hoặc app ngân hàng. Dư nợ do bạn cập nhật; ghi một lần trả sẽ tự trừ vào dư nợ.</p>

    {form && <CardPanel form={form} today={today} onChange={setForm} onSave={save} onClose={() => setForm(null)} onDelete={form.id ? () => { if (apply([{ id: form.id!, deleted: true }], 'Đã xoá thẻ.', true)) setForm(null); } : undefined} />}
    {pay && <CardPayPanel view={pay.view} error={pay.error} onSave={confirmPay} onClose={() => setPay(null)} />}
  </section>;
}

// ---------------------------------------------------------------- Nợ & cho vay
const openingDebt: { tab: 'owe' | 'lent' | null } = { tab: null };
export const openDebtTab = (tab: 'owe' | 'lent') => { openingDebt.tab = tab; };
export function DebtWorkspace({ notify }: { notify: Notify }) {
  const { money, apply, undoBar } = useMoney(notify);
  const today = dayKey(new Date());
  const views = useMemo(() => debtViews(money.items, today), [money.items, today]);
  const [tab, setTab] = useState<'owe' | 'lent' | 'done'>(() => { const t = openingDebt.tab ?? 'owe'; openingDebt.tab = null; return t; });
  const [order, setOrder] = useState<'rate' | 'small'>('rate');
  const [form, setForm] = useState<DebtForm | null>(null);
  const [pay, setPay] = useState<DebtView | null>(null);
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
      {!view.done && <div className="commit-row-actions"><button type="button" className="life-secondary" onClick={() => setPay(view)}>{view.debt.kind === 'owe' ? 'Ghi đã trả' : 'Ghi đã nhận'}</button>{view.debt.payments.length > 0 && <small>Lần gần nhất {shortDate(view.debt.payments.at(-1)!.day)}: {vnd(view.debt.payments.at(-1)!.amount)}</small>}</div>}
    </li>)}</ul>
    {!shown.length && <p className="commit-empty">{tab === 'owe' ? 'Không có khoản nợ nào đang mở.' : tab === 'lent' ? 'Chưa ghi khoản cho vay nào.' : 'Khoản trả xong sẽ nằm ở đây.'}</p>}
    {tab !== 'done' && <button type="button" className="life-secondary commit-add" onClick={() => setForm({ id: null, title: '', kind: tab === 'lent' ? 'lent' : 'owe', counterparty: '', total: '', dueDate: '', rate: '', note: '', paidBefore: '', payments: [], error: '' })}><Plus size={17} aria-hidden="true" />{tab === 'lent' ? 'Thêm khoản cho vay' : 'Thêm khoản nợ'}</button>}

    {tab === 'owe' && ordered.length >= 2 && <section className="commit-order" aria-labelledby="debt-order-title"><h3 id="debt-order-title">Thứ tự trả gợi ý</h3>
      <div className="life-chips" role="group" aria-label="Cách xếp">{([['rate', 'Lãi cao trước'], ['small', 'Khoản nhỏ trước']] as const).map(([k, label]) => <button type="button" key={k} className={order === k ? 'selected' : ''} aria-pressed={order === k} onClick={() => setOrder(k)}>{label}</button>)}</div>
      <ol>{ordered.map(view => <li key={view.id}><span>{view.debt.title}</span><small>{vnd(view.remaining)}{view.debt.rate !== null ? ` · ${String(view.debt.rate).replace('.', ',')}%` : ''}</small></li>)}</ol>
      <p className="life-caption">{order === 'rate' ? 'Trả tối thiểu mọi khoản, dồn phần dư vào khoản lãi cao nhất: tổng lãi phải trả thường ít nhất.' : 'Trả tối thiểu mọi khoản, dồn phần dư vào khoản nhỏ nhất: xong sớm từng khoản, dễ giữ nhịp.'}{order === 'rate' ? ' Khoản chưa ghi lãi xếp sau.' : ''}</p>
    </section>}
    <ArticleLink id="tra-no" Panel={ArticleTicket} />
    <LifeSyncCard Panel={SyncTicket} space={money} what="sổ nợ" stored="Thu chi, hạn mức, mẫu chi, hóa đơn, đăng ký, trả góp, nợ và hũ tiết kiệm" notify={notify} />

    {pay && <DebtPayPanel view={pay} today={today} onClose={() => setPay(null)} onSave={(amount, day) => { const change = addDebtPayment(pay, day, amount); if (typeof change === 'string') { notify(change); return; } if (apply([change], `Đã ghi ${vnd(amount)} cho ${pay.debt.title}.`, true)) setPay(null); }} />}
    {form && <DebtPanel form={form} today={today} onChange={setForm} onSave={save} onClose={() => setForm(null)} onDelete={form.id ? () => { if (apply([{ id: form.id!, deleted: true }], `Đã xoá ${form.title}.`, true)) setForm(null); } : undefined} />}
  </div>;
}

// ---------------------------------------------------------------- Hũ tiết kiệm (trong Quỹ nhỏ)
export function SavingsJars({ notify }: { notify: Notify }) {
  const { money, apply, undoBar } = useMoney(notify);
  const today = dayKey(new Date());
  const views = useMemo(() => jarViews(money.items, today), [money.items, today]);
  const [form, setForm] = useState<JarForm | null>(null);
  const [move, setMove] = useState<{ view: JarView; dir: 'in' | 'out' } | null>(null);
  if (!money.ready) return null;
  const total = views.reduce((s, v) => s + v.jar.saved, 0);
  const saveMove = (amount: number, dir: 'in' | 'out') => {
    if (!move) return;
    const { id, jar } = move.view;
    if (dir === 'out' && amount > jar.saved) { notify(`Hũ chỉ còn ${vnd(jar.saved)}.`); return; }
    if (apply([jarChange(id, { ...jar, saved: jar.saved + (dir === 'in' ? amount : -amount) })], dir === 'in' ? `Đã bỏ ${vnd(amount)} vào ${jar.name}.` : `Đã lấy ${vnd(amount)} từ ${jar.name}.`, true)) setMove(null);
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
      <div className="commit-row-actions"><button type="button" className="life-secondary" onClick={() => setMove({ view, dir: 'in' })}>Bỏ vào</button>{view.jar.saved > 0 && <button type="button" className="life-text-button" onClick={() => setMove({ view, dir: 'out' })}>Lấy ra</button>}</div>
    </li>)}</ul>
    <button type="button" className="life-secondary commit-add" onClick={() => setForm({ id: null, name: '', target: '', saved: '', deadline: '', note: '', error: '' })}><Plus size={17} aria-hidden="true" />Tạo hũ mới</button>
    {views.length > 0 && <p className="life-caption">Hũ được lưu cùng chỗ với Sổ chi tiêu; bật lưu vào tài khoản ở cuối Sổ chi tiêu.</p>}

    {move && <JarMovePanel view={move.view} start={move.dir} today={today} onSave={saveMove} onClose={() => setMove(null)} />}
    {form && <JarPanel form={form} today={today} onChange={setForm} onSave={save} onClose={() => setForm(null)} onDelete={form.id ? () => { if (apply([{ id: form.id!, deleted: true }], `Đã xoá hũ ${form.name}.`, true)) setForm(null); } : undefined} />}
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
