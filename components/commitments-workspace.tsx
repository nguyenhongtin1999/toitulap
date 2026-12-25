'use client';
import { ArticleLink } from './life-article';
import { useMemo, useState } from 'react';
import { CalendarClock, ChevronRight, Copy, CreditCard as CardIcon, PiggyBank, Plus, Undo2 } from 'lucide-react';
import { PanelActions, PanelAmount, PanelCategory, PanelDay, PanelFacts, PanelGroup, PanelIdeas, PanelList, PanelMonthDay, PanelMore, PanelNote, PanelPick, PanelSwitch, PanelText, WalletPanel, nextDueDay, type PanelTicket } from './wallet-panel';
import { LifeSyncCard } from './life-sync-card';
import { useLifeSpace } from './use-life-space';
import { EXPENSE_CATEGORIES, INSTALLMENT_PLATFORMS, type LifeChange, type LifeItem } from '../lib/life-spaces';
import { amountOf, vnd } from '../lib/ledger';
import { PLATFORM_LABELS, addDebtPayment, billChange, daysBetween, debtChange, dueInMonth, dueState, newBill, debtOrder, debtViews, dueSoon, installmentChange, installmentDue, jarChange, jarViews, monthlyCommitments, payBill, payInstallment, renewSub, subChange, unpayBill, type BillView, type Debt, type DebtView, type DueState, type Installment, type JarView, type SubView, type Subscription } from '../lib/commitments';
import { dayKey } from '../lib/habits';
import { dueMark } from '../lib/wallet-due';
import { monthEnd } from '../lib/wallet-panel';
import { linePicture, wordPicture, type PictureId } from '../lib/wallet-picture';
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
const PayeeLines = [['payeeName', 'Người nhận', 80, 'Nguyễn Thị Hạnh'], ['payeeBank', 'Ngân hàng', 60, 'Vietcombank'], ['payeeAccount', 'Số tài khoản người nhận', 40, '0123 456 789'], ['payeeContent', 'Nội dung chuyển khoản', 120, 'Tien nha thang 12 P302']] as const;
const ideasOf = (list: readonly (readonly [string, PictureId])[]) => list.map(([title, picture]) => ({ key: title, title, picture, data: title }));
const BILL_IDEAS = ideasOf([['Tiền điện', 'power'], ['Tiền nước', 'water'], ['Tiền mạng', 'wifi'], ['Tiền nhà', 'rent'], ['Điện thoại', 'phone'], ['Gửi xe', 'scooter'], ['Phí quản lý', 'home'], ['Tiền rác', 'trash']]);
const SUB_IDEAS = ideasOf([['Netflix', 'fun'], ['iCloud+', 'phone'], ['Phòng gym', 'sport'], ['Spotify', 'fun'], ['Google One', 'phone'], ['YouTube Premium', 'fun']]);
const INST_IDEAS = ideasOf([['Điện thoại', 'phone'], ['Laptop', 'desk'], ['Xe máy', 'scooter'], ['Tủ lạnh', 'home'], ['Máy giặt', 'laundry']]);
const JAR_IDEAS = ideasOf([['Về quê ăn Tết', 'bus'], ['Du lịch', 'trip'], ['Laptop mới', 'desk'], ['Học phí', 'study'], ['Đóng cọc nhà', 'rent'], ['Khám răng', 'health']]);
const payTicket = (due: DueState | null, today: string): PanelTicket | null => { if (!due || due.tone === 'done') return null; const mark = dueMark(due.date, today, due.daysLeft); return { lines: mark.ticket, tone: mark.tone }; };
const jarAfter = (saved: number, target: number, change: number) => { const now = Math.max(0, saved + change), left = target - now; return [{ label: change ? 'Trong hũ sau lần này' : 'Đang có', value: `${vnd(now)} (${Math.min(100, Math.floor(now / target * 100))}%)` }, left > 0 ? { label: 'Còn thiếu', value: vnd(left) } : { label: 'Mục tiêu', value: 'Đã đủ', tone: 'good' as const }]; };
/** Còn lại bao nhiêu sau lần ghi này; trả quá số còn nợ thì nói rõ trước khi bấm lưu. */
const leftAfter = (before: number, amount: number | null) => amount === null ? [{ label: 'Đang còn', value: vnd(before) }] : [{ label: 'Đang còn', value: vnd(before) }, amount > before ? { label: 'Nhiều hơn số còn lại', value: vnd(amount - before), tone: 'bad' as const } : { label: 'Còn sau lần này', value: vnd(before - amount), tone: 'good' as const }];
const copy = (value: string, what: string, notify: Notify) => { void navigator.clipboard?.writeText(value).then(() => notify(`Đã chép ${what}.`), () => notify('Chưa chép được. Giữ ngón tay lên chữ để chọn.')); };

// ---------------------------------------------------------------- Hóa đơn & định kỳ
type RecurringTab = 'bill' | 'sub' | 'inst' | 'card' | 'auto';
// A card elsewhere (Sắp đến hạn) can ask this screen to open on one tab.
const opening: { tab: RecurringTab | null } = { tab: null };
export const openRecurringTab = (tab: RecurringTab) => { opening.tab = tab; };
type BillForm = { id: string | null; name: string; amount: string; dueDay: number; category: Category; note: string; payeeName: string; payeeBank: string; payeeAccount: string; payeeContent: string; settled: boolean; error: string };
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
  // Xem trước khoản trả góp từ chính số đang nhập: mỗi kỳ đóng bao nhiêu, còn lại bao nhiêu, kỳ cuối ngày nào.
  const instFacts = inst && inst.startDate ? (() => {
    const total = amountOf(inst.total), n = Number(inst.periods), per = amountOf(inst.perPeriod) ?? (total && n ? Math.ceil(total / n) : null), paid = Math.min(n, Number(inst.paidPeriods || 0)), at = (k: number) => longDate(installmentDue({ dueDay: inst.dueDay, startDate: inst.startDate }, k));
    if (!per || n < 1 || n > 120) return null;
    const each = per + (amountOf(inst.fee) ?? 0);
    return [{ label: 'Mỗi kỳ đóng', value: vnd(each) }, { label: 'Kỳ đầu, kỳ cuối', value: `${at(1)} – ${at(n)}` }, { label: `Còn ${n - paid} kỳ`, value: vnd(each * (n - paid)), tone: n > paid ? undefined : 'good' as const }];
  })() : null;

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
          {view.payment ? <button type="button" className="life-text-button" onClick={() => apply(unpayBill(view), `Đã bỏ đánh dấu ${view.bill.name}.`, true)}>Bỏ đánh dấu</button> : <button type="button" className="life-secondary" onClick={() => setPaying({ view, amount: String(view.bill.amount) })}>Đã trả</button>}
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

    <LifeSyncCard space={money} what="hóa đơn và các khoản định kỳ" stored="Thu chi, hạn mức, mẫu chi, hóa đơn, đăng ký, trả góp, nợ và hũ tiết kiệm" notify={notify} />

    {paying && <WalletPanel title={`Đã trả ${paying.view.bill.name}`} note={`Vào Sổ chi tiêu hôm nay, mục ${paying.view.bill.category}.`} picture={linePicture({ title: paying.view.bill.name, income: false, category: paying.view.bill.category, kind: 'bill' })} ticket={payTicket(paying.view.due, today)} tone={paying.view.due.tone === 'late' ? 'late' : 'mint'} onClose={() => setPaying(null)}
      footer={<PanelActions save="Ghi đã trả" disabled={!amountOf(paying.amount)} onSave={() => { const amount = amountOf(paying.amount); if (!amount) { notify('Nhập số tiền đã trả.'); return; } if (apply(payBill(paying.view, today, amount), `Đã ghi ${paying.view.bill.name}: ${vnd(amount)}.`, true)) setPaying(null); }} />}>
      <PanelAmount big label="Số tiền thực trả tháng này" value={paying.amount} onChange={amount => setPaying({ ...paying, amount })} />
      <PanelFacts rows={[{ label: 'Thường trả mỗi tháng', value: vnd(paying.view.bill.amount) }, ...(amountOf(paying.amount) && amountOf(paying.amount) !== paying.view.bill.amount ? [{ label: amountOf(paying.amount)! > paying.view.bill.amount ? 'Tháng này nhiều hơn' : 'Tháng này ít hơn', value: vnd(Math.abs(amountOf(paying.amount)! - paying.view.bill.amount)), tone: amountOf(paying.amount)! > paying.view.bill.amount ? 'bad' as const : 'good' as const }] : [])]} />
    </WalletPanel>}

    {bill && <WalletPanel title={bill.id ? 'Sửa hóa đơn' : 'Hóa đơn hằng tháng'} note="Khoản trả đều mỗi tháng, tới ngày hiện ở Sắp đến hạn." picture={linePicture({ title: bill.name, income: false, category: bill.category, kind: 'bill' })} ticket={payTicket(dueState(nextDueDay(bill.dueDay, today), today), today)} tone="peach" onClose={() => setBill(null)} error={bill.error}
      footer={<PanelActions save="Lưu hóa đơn" onSave={saveBill} deleteLabel="Xoá hóa đơn" onDelete={bill.id ? () => { if (apply([{ id: bill.id!, deleted: true }], `Đã xoá ${bill.name}. Các khoản đã ghi vẫn còn trong Sổ chi tiêu.`)) setBill(null); } : undefined} />}>
      <div className="wp-group"><PanelText label="Tên hóa đơn" value={bill.name} max={60} placeholder="Tiền điện, tiền nhà…" onChange={name => setBill({ ...bill, name, error: '' })} />
        {!bill.id && <PanelIdeas label="Gợi ý tên hóa đơn" ideas={BILL_IDEAS} picked={name => name === bill.name} onPick={name => setBill({ ...bill, name, error: '' })} />}</div>
      <PanelAmount big label="Thường trả mỗi tháng" value={bill.amount} onChange={amount => setBill({ ...bill, amount, error: '' })} />
      <PanelMonthDay label="Hạn trả" value={bill.dueDay} today={today} onChange={dueDay => setBill({ ...bill, dueDay })} />
      {!bill.id && dueInMonth(bill.dueDay, today.slice(0, 7)) < today && <PanelSwitch label={`Tháng ${Number(today.slice(5, 7))} đã trả rồi`} note={bill.settled ? `Kỳ tới là ngày ${shortDate(nextDueDay(bill.dueDay, today))}.` : 'Tắt thì tháng này hiện là quá hạn cho tới khi bạn bấm Đã trả.'} checked={bill.settled} onChange={settled => setBill({ ...bill, settled })} />}
      <PanelCategory value={bill.category} onChange={category => setBill({ ...bill, category })} />
      <PanelText label="Ghi chú" optional value={bill.note} max={200} placeholder="Mã khách hàng, tên chủ nhà…" onChange={note => setBill({ ...bill, note })} />
      <PanelMore label="Thông tin chuyển khoản" open={!!(bill.payeeAccount || bill.payeeContent)}>
        <PanelNote>Để chép nhanh khi mở app ngân hàng. Chỉ lưu thông tin người nhận, không lưu gì của tài khoản bạn.</PanelNote>
        {PayeeLines.map(([key, label, max, placeholder]) => <PanelText key={key} label={label} value={bill[key]} max={max} placeholder={placeholder} inputMode={key === 'payeeAccount' ? 'numeric' : undefined} onChange={text => setBill({ ...bill, [key]: text })} />)}
      </PanelMore>
    </WalletPanel>}

    {sub && <WalletPanel title={sub.id ? 'Sửa đăng ký' : 'Thêm đăng ký'} note="Dịch vụ tự trừ tiền, app dùng thử, tên miền." picture={linePicture({ title: sub.name, income: false, category: sub.category, kind: 'sub' })} ticket={sub.status === 'cancelled' ? null : payTicket((sub.status === 'trial' ? sub.trialEnd : sub.nextRenewal) ? dueState((sub.status === 'trial' ? sub.trialEnd : sub.nextRenewal)!, today) : null, today)} tone={sub.status === 'cancelled' ? 'gray' : 'violet'} onClose={() => setSub(null)} error={sub.error}
      footer={<PanelActions save="Lưu đăng ký" onSave={saveSub} deleteLabel="Xoá đăng ký" onDelete={sub.id ? () => { if (apply([{ id: sub.id!, deleted: true }], `Đã xoá ${sub.name}.`)) setSub(null); } : undefined} />}>
      <PanelPick hide look="segment" label="Loại" value={sub.kind} onChange={kind => setSub({ ...sub, kind })} options={[{ id: 'service', label: 'Dịch vụ' }, { id: 'domain', label: 'Tên miền' }] as const} />
      <div className="wp-group"><PanelText label={sub.kind === 'domain' ? 'Tên miền' : 'Tên dịch vụ'} value={sub.name} max={60} placeholder={sub.kind === 'domain' ? 'tenban.vn' : 'Netflix, iCloud+…'} onChange={name => setSub({ ...sub, name, error: '' })} />
        {!sub.id && sub.kind === 'service' && <PanelIdeas label="Gợi ý dịch vụ" ideas={SUB_IDEAS} picked={name => name === sub.name} onPick={name => setSub({ ...sub, name, error: '' })} />}</div>
      <PanelAmount big label="Phí mỗi kỳ" value={sub.amount} onChange={amount => setSub({ ...sub, amount, error: '' })} />
      <PanelPick look="segment" label="Chu kỳ" value={sub.cycle} onChange={cycle => setSub({ ...sub, cycle })} options={[{ id: 'monthly', label: 'Mỗi tháng' }, { id: 'yearly', label: 'Mỗi năm' }] as const} side={sub.cycle === 'yearly' && amountOf(sub.amount) ? `khoảng ${vnd(Math.round(amountOf(sub.amount)! / 12))}/tháng` : undefined} />
      <PanelPick look="segment" label="Tình trạng" value={sub.status} onChange={status => setSub({ ...sub, status, error: '' })} options={[{ id: 'active', label: 'Đang dùng' }, { id: 'trial', label: 'Dùng thử' }, { id: 'cancelled', label: 'Đã huỷ' }] as const} />
      {sub.status === 'trial' && <PanelDay label="Hết dùng thử, bắt đầu tính phí" value={sub.trialEnd} today={today} onChange={trialEnd => setSub({ ...sub, trialEnd, nextRenewal: sub.nextRenewal || trialEnd, error: '' })} />}
      <PanelDay label="Gia hạn tiếp theo" value={sub.nextRenewal} today={today} onChange={nextRenewal => setSub({ ...sub, nextRenewal, error: '' })} />
      {sub.kind === 'domain' && <><PanelText label="Nhà đăng ký" optional value={sub.registrar} max={60} placeholder="Mắt Bão, PA Việt Nam…" onChange={registrar => setSub({ ...sub, registrar })} />
        <PanelSwitch label="Đã bật tự động gia hạn" note="Để biết tên miền có tự trừ tiền hay phải tự trả." checked={sub.autoRenew} onChange={autoRenew => setSub({ ...sub, autoRenew })} /></>}
      <PanelCategory value={sub.category} onChange={category => setSub({ ...sub, category })} />
      <PanelText label="Ghi chú" optional value={sub.note} max={200} placeholder="Tài khoản dùng chung với…" onChange={note => setSub({ ...sub, note })} />
    </WalletPanel>}

    {inst && <WalletPanel title={inst.id ? 'Sửa khoản trả góp' : 'Thêm khoản trả góp'} note="Biết còn mấy kỳ, mỗi kỳ bao nhiêu, bao giờ xong." picture={linePicture({ title: inst.name, income: false, category: inst.category, kind: 'installment' })} tone="aqua" onClose={() => setInst(null)} error={inst.error}
      footer={<PanelActions save="Lưu trả góp" onSave={saveInst} deleteLabel="Xoá khoản trả góp" onDelete={inst.id ? () => { if (apply([{ id: inst.id!, deleted: true }], `Đã xoá ${inst.name}. Các kỳ đã ghi vẫn còn trong Sổ chi tiêu.`)) setInst(null); } : undefined} />}>
      <div className="wp-group"><PanelText label="Mua gì" value={inst.name} max={60} placeholder="Điện thoại, laptop…" onChange={name => setInst({ ...inst, name, error: '' })} />
        {!inst.id && <PanelIdeas label="Gợi ý món trả góp" ideas={INST_IDEAS} picked={name => name === inst.name} onPick={name => setInst({ ...inst, name, error: '' })} />}</div>
      <PanelPick label="Trả qua đâu" value={inst.platform} onChange={platform => setInst({ ...inst, platform })} options={INSTALLMENT_PLATFORMS.map(id => ({ id, label: PLATFORM_LABELS[id] }))} />
      <PanelAmount big label="Tổng tiền gốc" value={inst.total} steps={[100_000, 500_000, 1_000_000, 5_000_000]} onChange={total => setInst({ ...inst, total, error: '' })} />
      <div className="wp-group"><PanelText label="Số kỳ" value={inst.periods} inputMode="numeric" suffix="kỳ" onChange={text => setInst({ ...inst, periods: text.replace(/\D/g, '').slice(0, 3), error: '' })} />
        <PanelPick hide label="Số kỳ hay gặp" value={Number(inst.periods)} onChange={n => setInst({ ...inst, periods: String(n), error: '' })} options={[3, 6, 9, 12, 24].map(id => ({ id, label: `${id} kỳ` }))} /></div>
      <PanelAmount label="Tiền gốc mỗi kỳ" optional value={inst.perPeriod} placeholder="Để trống: chia đều" onChange={perPeriod => setInst({ ...inst, perPeriod, error: '' })} hint={!inst.perPeriod && amountOf(inst.total) && Number(inst.periods) > 0 ? `Để trống thì tính ${vnd(Math.ceil(amountOf(inst.total)! / Number(inst.periods)))} mỗi kỳ.` : undefined} />
      <PanelAmount label="Lãi, phí mỗi kỳ" optional value={inst.fee} onChange={fee => setInst({ ...inst, fee, error: '' })} />
      <PanelDay label="Ngày mua hoặc giải ngân" side="past" max={today} value={inst.startDate} today={today} onChange={startDate => setInst({ ...inst, startDate, error: '' })} />
      <PanelMonthDay label="Ngày đóng" value={inst.dueDay} today={today} onChange={dueDay => setInst({ ...inst, dueDay })} />
      <PanelText label="Đã đóng bao nhiêu kỳ" value={inst.paidPeriods} inputMode="numeric" suffix="kỳ" onChange={text => setInst({ ...inst, paidPeriods: text.replace(/\D/g, '').slice(0, 3), error: '' })} />
      {instFacts && <PanelFacts rows={instFacts} />}
      <PanelCategory value={inst.category} onChange={category => setInst({ ...inst, category })} />
      <PanelNote>Kiểm tra lại ngày và số tiền với lịch trên app trả góp.</PanelNote>
    </WalletPanel>}
  </div>;
}

// Thẻ tín dụng (ported from credit_cards): hạn mức, ngày sao kê, hạn trả và dư nợ do bạn tự cập nhật.
type CardForm = { id: string | null; bank: string; last4: string; limit: string; debt: string; statementDay: number; dueDay: number; note: string; payments: CardView['card']['payments']; error: string };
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

    {form && <WalletPanel title={form.id ? 'Sửa thẻ' : 'Thêm thẻ tín dụng'} note="Chỉ cần 4 số cuối, đừng nhập đủ số thẻ." picture="savings" ticket={amountOf(form.debt) ? payTicket(dueState(nextDueDay(form.dueDay, today), today), today) : null} tone="sky" onClose={() => setForm(null)} error={form.error}
      footer={<PanelActions save="Lưu thẻ" onSave={save} deleteLabel="Xoá thẻ" onDelete={form.id ? () => { if (apply([{ id: form.id!, deleted: true }], 'Đã xoá thẻ.', true)) setForm(null); } : undefined} />}>
      <div className="wp-two" data-wide="first"><PanelText label="Ngân hàng" value={form.bank} max={60} placeholder="Vietcombank…" onChange={bank => setForm({ ...form, bank, error: '' })} />
        <PanelText label="4 số cuối" value={form.last4} max={4} inputMode="numeric" placeholder="1234" onChange={text => setForm({ ...form, last4: text.replace(/\D/g, '').slice(0, 4), error: '' })} /></div>
      <PanelAmount big label="Dư nợ hiện tại" blank="chưa dùng thì để trống" value={form.debt} onChange={debt => setForm({ ...form, debt, error: '' })} />
      <PanelAmount label="Hạn mức thẻ" value={form.limit} onChange={limit => setForm({ ...form, limit, error: '' })} />
      <PanelMonthDay label="Ngày chốt sao kê" value={form.statementDay} last={28} today={today} onChange={statementDay => setForm({ ...form, statementDay })} />
      <PanelMonthDay label="Hạn thanh toán" value={form.dueDay} last={28} today={today} onChange={dueDay => setForm({ ...form, dueDay })} />
      {!!amountOf(form.limit) && <PanelFacts rows={[{ label: 'Đã dùng', value: `${Math.round((amountOf(form.debt) ?? 0) / amountOf(form.limit)! * 100)}% hạn mức`, tone: (amountOf(form.debt) ?? 0) > amountOf(form.limit)! ? 'bad' : undefined }, { label: 'Còn dùng được', value: vnd(Math.max(0, amountOf(form.limit)! - (amountOf(form.debt) ?? 0))) }]} />}
      <PanelText label="Ghi chú" optional value={form.note} max={200} placeholder="Thẻ chính, hoàn tiền siêu thị…" onChange={note => setForm({ ...form, note })} />
      {form.payments.length > 0 && <PanelMore label={`Các lần trả (${form.payments.length})`}><PanelList rows={form.payments.slice(0, 12).map((p, k) => ({ key: p.day + k, title: longDate(p.day), value: vnd(p.amount) }))} /></PanelMore>}
    </WalletPanel>}
    {pay && <WalletPanel title={`Trả thẻ ${cardLabel(pay.view.card)}`} note="Ghi lại lần vừa trả, Ví trừ vào dư nợ." picture="savings" tone="mint" onClose={() => setPay(null)} error={pay.error} footer={<PanelActions save="Ghi đã trả" disabled={!amountOf(pay.amount)} onSave={confirmPay} />}>
      <PanelAmount big label="Số tiền vừa trả" value={pay.amount} onChange={amount => setPay({ ...pay, amount, error: '' })} />
      <PanelPick hide label="Điền nhanh" value={pay.amount} onChange={amount => setPay({ ...pay, amount, error: '' })} options={[{ id: String(pay.view.card.debt), label: `Trả hết, ${vnd(pay.view.card.debt)}` }]} />
      <PanelFacts rows={leftAfter(pay.view.card.debt, amountOf(pay.amount))} />
      <PanelSwitch label="Cũng ghi vào Sổ chi tiêu" note={pay.asExpense ? 'Lần trả này thành một khoản chi mục Hóa đơn hôm nay.' : 'Đã ghi từng món lúc quẹt thẻ thì để tắt, tránh tính chi hai lần.'} checked={pay.asExpense} onChange={asExpense => setPay({ ...pay, asExpense })} />
    </WalletPanel>}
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

    {pay && <WalletPanel title={pay.view.debt.kind === 'owe' ? 'Ghi một lần trả' : 'Ghi một lần nhận lại'} note={`${pay.view.debt.title}${pay.view.debt.counterparty ? `, ${pay.view.debt.counterparty}` : ''}.`} picture={pay.view.debt.kind === 'owe' ? 'wallet' : 'friends'} ticket={payTicket(pay.view.due, today)} tone={pay.view.debt.kind === 'owe' ? 'peach' : 'mint'} onClose={() => setPay(null)}
      footer={<PanelActions save={pay.view.debt.kind === 'owe' ? 'Ghi đã trả' : 'Ghi đã nhận'} disabled={!amountOf(pay.amount)} onSave={() => { const amount = amountOf(pay.amount); if (!amount) { notify('Nhập số tiền.'); return; } const change = addDebtPayment(pay.view, pay.day, amount); if (typeof change === 'string') { notify(change); return; } if (apply([change], `Đã ghi ${vnd(amount)} cho ${pay.view.debt.title}.`, true)) setPay(null); }} />}>
      <PanelAmount big label="Số tiền" value={pay.amount} income={pay.view.debt.kind === 'lent'} onChange={amount => setPay({ ...pay, amount })} />
      <PanelPick hide label="Điền nhanh" value={pay.amount} onChange={amount => setPay({ ...pay, amount })} options={[{ id: String(pay.view.remaining), label: `${pay.view.debt.kind === 'owe' ? 'Trả hết' : 'Nhận đủ'}, ${vnd(pay.view.remaining)}` }, ...(pay.view.remaining >= 2000 ? [{ id: String(Math.ceil(pay.view.remaining / 2000) * 1000), label: 'Một nửa' }] : [])]} />
      <PanelDay label={pay.view.debt.kind === 'owe' ? 'Ngày trả' : 'Ngày nhận'} side="past" max={today} value={pay.day} today={today} onChange={day => setPay({ ...pay, day: day || today })} />
      <PanelFacts rows={leftAfter(pay.view.remaining, amountOf(pay.amount))} />
      <PanelNote>{pay.view.debt.kind === 'owe' ? 'Trả nợ không thành khoản chi mới trong Sổ chi tiêu, vì món tiền đó đã chi hoặc đã vay từ trước.' : 'Nhận lại tiền cho mượn không tính là thu nhập mới.'}</PanelNote>
    </WalletPanel>}

    {form && <WalletPanel title={form.id ? 'Sửa khoản' : form.kind === 'owe' ? 'Khoản mình nợ' : 'Khoản cho vay'} note={form.kind === 'owe' ? 'Ghi rõ nợ ai, bao nhiêu, bao giờ trả.' : 'Ghi rõ ai mượn, bao nhiêu, hẹn bao giờ.'} picture={form.kind === 'owe' ? 'wallet' : 'friends'} ticket={payTicket(form.dueDate ? dueState(form.dueDate, today) : null, today)} tone={form.kind === 'owe' ? 'peach' : 'mint'} onClose={() => setForm(null)} error={form.error}
      footer={<PanelActions save="Lưu khoản" onSave={save} onDelete={form.id ? () => { if (apply([{ id: form.id!, deleted: true }], `Đã xoá ${form.title}.`, true)) setForm(null); } : undefined} />}>
      <PanelPick hide look="segment" label="Loại" value={form.kind} onChange={kind => setForm({ ...form, kind })} options={[{ id: 'owe', label: 'Mình nợ' }, { id: 'lent', label: 'Mình cho vay' }] as const} />
      <PanelText label="Tên khoản" value={form.title} max={80} placeholder={form.kind === 'owe' ? 'Vay mua xe, mượn tiền nhà…' : 'Cho bạn mượn tiền nhà…'} onChange={title => setForm({ ...form, title, error: '' })} />
      <PanelText label={form.kind === 'owe' ? 'Nợ ai' : 'Ai mượn'} optional value={form.counterparty} max={60} placeholder="Tên người hoặc nơi vay" onChange={counterparty => setForm({ ...form, counterparty })} />
      <PanelAmount big label="Tổng số tiền" value={form.total} steps={[100_000, 500_000, 1_000_000, 5_000_000]} onChange={total => setForm({ ...form, total, error: '' })} />
      {!form.id && <PanelAmount label={form.kind === 'owe' ? 'Đã trả được' : 'Đã nhận lại'} optional value={form.paidBefore} onChange={paidBefore => setForm({ ...form, paidBefore, error: '' })} />}
      <PanelDay label="Hẹn trả" optional value={form.dueDate} today={today} onChange={dueDate => setForm({ ...form, dueDate })} />
      {form.kind === 'owe' && <PanelText label="Lãi suất" optional value={form.rate} inputMode="decimal" suffix="%/năm" placeholder="Không lãi thì để trống" onChange={rate => setForm({ ...form, rate, error: '' })} />}
      <PanelText label="Ghi chú" optional value={form.note} max={200} placeholder="Chuyển khoản, giấy vay…" onChange={note => setForm({ ...form, note })} />
      {form.id && form.payments.length > 0 && <PanelGroup label={`Các lần đã ${form.kind === 'owe' ? 'trả' : 'nhận'}`} side="gỡ rồi bấm Lưu để sửa"><PanelList rows={form.payments.map((row, index) => ({ key: row.day + index, title: vnd(row.amount), note: longDate(row.day), action: 'Gỡ', onAction: () => setForm({ ...form, payments: form.payments.filter((_, i) => i !== index) }) }))} /></PanelGroup>}
    </WalletPanel>}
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
  // Mỗi tháng cần để dành bao nhiêu để kịp ngày đã chọn, tính từ số đang nhập.
  const monthly = (() => { const target = form && amountOf(form.target), left = target ? target - (amountOf(form.saved) ?? 0) : 0; if (!form?.deadline || form.deadline <= today || left <= 0) return null; return Math.ceil(left / Math.max(1, Math.round(daysBetween(today, form.deadline) / 30))); })();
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

    {move && <WalletPanel title={move.dir === 'in' ? `Bỏ vào ${move.view.jar.name}` : `Lấy ra từ ${move.view.jar.name}`} note={move.dir === 'in' ? 'Ghi số bạn thật sự vừa để riêng.' : 'Ghi số vừa lấy ra dùng việc khác.'} picture={wordPicture(move.view.jar.name) ?? 'savings'} tone={move.dir === 'in' ? 'mint' : 'peach'} onClose={() => setMove(null)} footer={<PanelActions save={move.dir === 'in' ? 'Bỏ vào hũ' : 'Lấy ra khỏi hũ'} disabled={!amountOf(move.amount)} onSave={saveMove} />}>
      <PanelAmount big label="Số tiền" value={move.amount} income={move.dir === 'in'} max={move.dir === 'out' ? move.view.jar.saved : undefined} onChange={amount => setMove({ ...move, amount })} />
      <PanelPick hide label="Điền nhanh" value={move.amount} onChange={amount => setMove({ ...move, amount })} options={move.dir === 'in' ? [...(move.view.perMonth ? [{ id: String(move.view.perMonth), label: `Phần tháng này, ${vnd(move.view.perMonth)}` }] : []), ...(move.view.left > 0 && move.view.left !== move.view.perMonth ? [{ id: String(move.view.left), label: 'Cho đủ mục tiêu' }] : [])] : [{ id: String(move.view.jar.saved), label: `Lấy hết, ${vnd(move.view.jar.saved)}` }]} />
      <PanelFacts rows={jarAfter(move.view.jar.saved, move.view.jar.target, (amountOf(move.amount) ?? 0) * (move.dir === 'in' ? 1 : -1))} />
    </WalletPanel>}
    {form && <WalletPanel title={form.id ? 'Sửa hũ' : 'Hũ mới'} note="Mỗi hũ một mục tiêu, biết mỗi tháng cần bao nhiêu." picture={wordPicture(form.name) ?? 'savings'} ticket={payTicket(form.deadline ? dueState(form.deadline, today) : null, today)} tone="yellow" onClose={() => setForm(null)} error={form.error}
      footer={<PanelActions save="Lưu hũ" onSave={save} deleteLabel="Xoá hũ" onDelete={form.id ? () => { if (apply([{ id: form.id!, deleted: true }], `Đã xoá hũ ${form.name}.`, true)) setForm(null); } : undefined} />}>
      <div className="wp-group"><PanelText label="Để dành cho việc gì" value={form.name} max={60} placeholder="Đi Đà Lạt, laptop mới…" onChange={name => setForm({ ...form, name, error: '' })} />
        {!form.id && <PanelIdeas label="Gợi ý mục tiêu" ideas={JAR_IDEAS} picked={name => name === form.name} onPick={name => setForm({ ...form, name, error: '' })} />}</div>
      <PanelAmount big label="Mục tiêu" value={form.target} steps={[100_000, 500_000, 1_000_000, 5_000_000]} onChange={target => setForm({ ...form, target, error: '' })} />
      <PanelAmount label="Đang có" optional value={form.saved} onChange={saved => setForm({ ...form, saved, error: '' })} />
      <PanelDay label="Muốn đủ trước ngày" optional min={today} value={form.deadline} today={today} cells={[1, 3, 6].map(n => ({ day: monthEnd(today, n), top: `${n} tháng nữa`, text: shortDate(monthEnd(today, n)) }))} onChange={deadline => setForm({ ...form, deadline })} />
      {!!amountOf(form.target) && <PanelFacts rows={[...jarAfter(amountOf(form.saved) ?? 0, amountOf(form.target)!, 0), ...(monthly !== null ? [{ label: 'Mỗi tháng cần để dành', value: vnd(monthly), tone: 'good' as const }] : [])]} />}
      <PanelText label="Ghi chú" optional value={form.note} max={200} placeholder="Cất ở đâu, dùng khi nào…" onChange={note => setForm({ ...form, note })} />
    </WalletPanel>}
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
