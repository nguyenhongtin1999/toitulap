'use client';
// Ví · Trang Hóa đơn & định kỳ (hóa đơn, đăng ký, trả góp, thẻ, tự ghi), trang Nợ & cho vay, và thẻ Sắp đến hạn ở Hôm nay.
// Phép tính ở lib/commitments.ts và lib/money-plans.ts; biểu mẫu ở commitment-panels.tsx; khung trang ở wallet-page-kit.tsx và wallet-page-parts.tsx.
import { useMemo, useState, type ReactNode } from 'react';
import { ArrowDownLeft, ArrowUpRight, CalendarClock, CalendarDays, Check, ChevronRight, CircleCheck, CreditCard, Layers, Plus, ReceiptText, Repeat, Undo2 } from 'lucide-react';
import { BillPanel, BillPayPanel, CardPanel, CardPayPanel, DebtPanel, DebtPayPanel, InstallmentPanel, SubPanel, type BillForm, type CardForm, type DebtForm, type InstForm, type SubForm } from './commitment-panels';
import { RecurAutoTab, RecurringRunner } from './cash-plan-panels';
import { LifeSyncCard } from './life-sync-card';
import { useLifeSpace } from './use-life-space';
import { useMoneyChanges } from './use-money-changes';
import { useMonthSpent } from './use-money-book';
import { CATEGORY_TONES } from './wallet-home-cards';
import { Agenda, HeroStats, HeroTag, Meter, PageHero, PageTabs, RowInside, Sum, WalletPage, WayRow, sized, type AgendaRow, type Notify, type PageTone } from './wallet-page-kit';
import { GoalRow, HeroSplit, IconTabs, IdeaTiles, MonthPins, type Idea, type Pin } from './wallet-page-parts';
import { ArticleTicket, SyncTicket } from './wallet-shared-panels';
import type { Expense, LifeChange, LifeItem } from '../lib/life-spaces';
import { amountOf, vnd } from '../lib/ledger';
import { PLATFORM_LABELS, addDebtPayment, billChange, debtChange, debtOrder, debtViews, dueInMonth, dueSoon, editBillPayment, installmentChange, monthlyCommitments, newBill, payBill, payInstallment, renewSub, subChange, unpayBill, type BillView, type Debt, type DebtView, type DueState, type InstallmentView, type SubView, type Subscription } from '../lib/commitments';
import { processRecurring } from '../lib/cash-plan';
import { dayKey } from '../lib/habits';
import { cardChange, cardLabel, cardTotals, cardViews, payCard, type CardView } from '../lib/money-plans';
import { daysOf, monthDues } from '../lib/wallet-pages';
import { linePicture } from '../lib/wallet-picture';
import { upperFirst } from '../lib/wallet-panel';
import { dayMonth, roundMoney } from '../lib/wallet-widget';
import { garageDue } from '../lib/vehicle-book';
import { homeDue } from '../lib/home-book';
import { papersDue } from '../lib/papers-book';
import { KIT_ITEMS } from '../content/home-book';
import { articleById } from '../content/life-articles';
import type { WalletTool } from '../content/wallet-guides';

const KIT_DUE_INFO = Object.fromEntries(Object.entries(KIT_ITEMS).map(([k, v]) => [k, { name: v.name, recommended: v.recommended }]));

/** Phần chung mà trang Ví đưa cho mọi trang con. */
export type PageProps = { notify: Notify; /** Đang ẩn số tiền ở trang Ví. */ hidden: boolean; /** Nút ẩn, hiện số tiền trên thẻ đầu trang. */ eye: ReactNode; tips?: ReactNode; /** Mở một trang khác của Ví. */ onOpen: (tool: WalletTool) => void };
type Apply = (changes: LifeChange[], message: string, undoable?: boolean) => boolean;
const copy = (value: string, what: string, notify: Notify) => { void navigator.clipboard?.writeText(value).then(() => notify(`Đã chép ${what}.`), () => notify('Chưa chép được. Giữ ngón tay lên chữ để chọn.')); };
const toneOf = (category: Expense['category']) => CATEGORY_TONES[category] as PageTone;
/** Lời ngắn về hạn trả; trễ thì chữ đỏ. */
const DueText = ({ due }: { due: DueState }) => due.daysLeft < 0 ? <span data-late="">{due.label}</span> : <>{due.label}</>;
/** Ngày hẹn trong câu: đúng hôm nay thì nói hôm nay. */
const onDay = (due: DueState) => due.daysLeft === 0 ? 'hôm nay' : dayMonth(due.date);
/** Xếp các khoản vào từng tờ lịch, cùng ngày thì chung một tờ. */
const byDay = <T,>(rows: readonly T[], dayOf: (row: T) => string, today: string, rowOf: (row: T) => AgendaRow) => { const map = new Map<string, T[]>(); for (const r of rows) map.set(dayOf(r), [...(map.get(dayOf(r)) ?? []), r]); return [...map].map(([day, list]) => ({ day, late: !!day && day < today, rows: list.map(rowOf) })); };

// ---------------------------------------------------------------- Hóa đơn & định kỳ
type RecurringTab = 'bill' | 'sub' | 'inst' | 'card' | 'auto';
// A card elsewhere (Sắp đến hạn) can ask this screen to open on one tab.
const opening: { tab: RecurringTab | null } = { tab: null };
export const openRecurringTab = (tab: RecurringTab) => { opening.tab = tab; };
const BILL_IDEAS: readonly (Idea & { category: Expense['category'] })[] = [{ title: 'Tiền điện', picture: 'power', tone: 'yellow', category: 'Hóa đơn' }, { title: 'Tiền nước', picture: 'water', tone: 'sky', category: 'Hóa đơn' }, { title: 'Tiền mạng', picture: 'wifi', tone: 'violet', category: 'Hóa đơn' }, { title: 'Tiền nhà', picture: 'rent', tone: 'mint', category: 'Nhà ở' }];
const SUB_IDEAS: readonly Idea[] = [{ title: 'Netflix', picture: 'fun', tone: 'pink' }, { title: 'iCloud+', picture: 'phone', tone: 'sky' }, { title: 'Phòng gym', picture: 'sport', tone: 'mint' }, { title: 'Spotify', picture: 'fun', tone: 'lime' }];
const INST_IDEAS: readonly Idea[] = [{ title: 'Điện thoại', picture: 'phone', tone: 'violet' }, { title: 'Laptop', picture: 'desk', tone: 'sky' }, { title: 'Xe máy', picture: 'scooter', tone: 'peach' }, { title: 'Máy giặt', picture: 'laundry', tone: 'mint' }];
const SPLIT_TONES: readonly PageTone[] = ['yellow', 'mint', 'pink', 'violet', 'gray'];
/** Ghim mờ khi chưa có khoản nào trong tháng. */
const GHOST_PINS: readonly Pin[] = [{ key: 'a', date: 5, title: '', picture: 'rent', state: 'open' }, { key: 'b', date: 12, title: '', picture: 'wifi', state: 'open' }, { key: 'c', date: 19, title: '', picture: 'power', state: 'open' }, { key: 'd', date: 26, title: '', picture: 'water', state: 'open' }];

export function RecurringWorkspace({ notify, hidden, eye, tips }: PageProps) {
  const { money, apply, done } = useMoneyChanges(notify), today = dayKey(new Date()), m = useMemo(() => monthlyCommitments(money.items, today), [money.items, today]), dues = useMemo(() => monthDues(money.items, today), [money.items, today]);
  const [tab, setTab] = useState<RecurringTab>(() => { const t = opening.tab ?? 'bill'; opening.tab = null; return t; });
  const [bill, setBill] = useState<BillForm | null>(null), [sub, setSub] = useState<SubForm | null>(null), [inst, setInst] = useState<InstForm | null>(null), [paying, setPaying] = useState<BillView | null>(null), spent = useMonthSpent(today);
  if (!money.ready) return <p role="status">Đang mở hóa đơn…</p>;
  const amount = (n: number) => hidden ? '••••' : vnd(n), brief = (n: number) => hidden ? '••••' : roundMoney(n), month = Number(today.slice(5, 7));
  const pending = processRecurring(money.items, today).pending.length, trials = m.subs.filter(v => v.sub.status === 'trial'), late = (due: DueState | null) => !!due && due.daysLeft < 0;
  const newBillForm = (name = '', category: Expense['category'] = 'Hóa đơn') => setBill({ id: null, name, amount: '', dueDay: 5, category, note: '', payeeName: '', payeeBank: '', payeeAccount: '', payeeContent: '', settled: true, error: '' }), newSub = (name = '') => setSub({ id: null, name, kind: 'service', amount: '', cycle: 'monthly', nextRenewal: '', category: 'Giải trí', note: '', status: 'active', trialEnd: '', registrar: '', autoRenew: false, error: '' });
  const newInst = (name = '') => setInst({ id: null, name, platform: 'spaylater', total: '', perPeriod: '', periods: '6', dueDay: 10, startDate: today, fee: '', paidPeriods: '0', category: 'Mua sắm', note: '', error: '' }), editInst = (v: InstallmentView) => setInst({ id: v.id, ...v.inst, total: String(v.inst.total), /* Gốc chia đều thì để trống, đổi tổng tiền hay số kỳ là tự tính lại. */ perPeriod: v.inst.perPeriod === Math.ceil(v.inst.total / v.inst.periods) ? '' : String(v.inst.perPeriod), periods: String(v.inst.periods), fee: v.inst.fee === null ? '' : String(v.inst.fee), paidPeriods: String(v.inst.paidPeriods), error: '' });

  const saveBill = () => {
    if (!bill) return;
    const sum = amountOf(bill.amount), name = bill.name.trim();
    if (!name || !sum) { setBill({ ...bill, error: 'Nhập tên và số tiền mỗi tháng.' }); return; }
    const data = { name, amount: sum, dueDay: bill.dueDay, category: bill.category, note: bill.note.trim(), payeeName: bill.payeeName.trim(), payeeBank: bill.payeeBank.trim(), payeeAccount: bill.payeeAccount.trim(), payeeContent: bill.payeeContent.trim() };
    // Hóa đơn mới mà ngày trả tháng này đã qua: người dùng nói đã trả rồi thì không báo quá hạn ngay khi vừa thêm.
    if (apply(bill.id ? [billChange(bill.id, data)] : newBill(data, today, bill.settled && dueInMonth(bill.dueDay, today.slice(0, 7)) < today), bill.id ? 'Đã lưu hóa đơn.' : `Đã thêm ${name}.`)) setBill(null);
  };
  const readSub = (): Subscription | null => {
    if (!sub) return null;
    const sum = amountOf(sub.amount), name = sub.name.trim();
    if (!name || !sum || !sub.nextRenewal) { setSub({ ...sub, error: 'Nhập tên, phí mỗi kỳ và ngày gia hạn.' }); return null; }
    if (sub.status === 'trial' && !sub.trialEnd) { setSub({ ...sub, error: 'Chọn ngày hết dùng thử.' }); return null; }
    return { name, kind: sub.kind, amount: sum, cycle: sub.cycle, nextRenewal: sub.nextRenewal, category: sub.category, note: sub.note.trim(), status: sub.status, trialEnd: sub.status === 'trial' ? sub.trialEnd : null, registrar: sub.registrar.trim(), autoRenew: sub.autoRenew };
  };
  const saveSub = () => { const data = readSub(); if (sub && data && apply([subChange(sub.id, data)], sub.id ? 'Đã lưu.' : `Đã thêm ${data.name}.`)) setSub(null); };
  // Gia hạn sớm hơn hạn cũng ghi được, từ bảng sửa; phần vừa sửa (như phí mới) được lưu cùng lúc.
  const renewNow = () => { const data = readSub(), view = m.subs.find(v => v.id === sub?.id); if (data && view && apply(renewSub({ ...view, sub: data }, today), `Đã ghi chi ${vnd(data.amount)} cho ${data.name}.`, true)) setSub(null); };
  const saveInst = () => {
    if (!inst) return;
    const total = amountOf(inst.total), periods = Number(inst.periods), per = amountOf(inst.perPeriod) ?? (total && periods ? Math.ceil(total / periods) : null), fee = inst.fee.trim() ? amountOf(inst.fee) : null, paid = Number(inst.paidPeriods || 0), name = inst.name.trim();
    if (!name || !total || !Number.isInteger(periods) || periods < 1 || periods > 120 || !per || !inst.startDate) { setInst({ ...inst, error: 'Nhập tên, tổng tiền, số kỳ (1–120) và ngày bắt đầu.' }); return; }
    if (inst.fee.trim() && fee === null) { setInst({ ...inst, error: 'Phí mỗi kỳ chưa đọc được.' }); return; }
    if (!Number.isInteger(paid) || paid < 0 || paid > periods) { setInst({ ...inst, error: `Số kỳ đã đóng từ 0 đến ${periods}.` }); return; }
    if (apply([installmentChange(inst.id, { name, platform: inst.platform, total, perPeriod: per, periods, dueDay: inst.dueDay, startDate: inst.startDate, fee, paidPeriods: paid, category: inst.category, note: inst.note.trim() })], inst.id ? 'Đã lưu khoản trả góp.' : `Đã thêm ${name}.`)) setInst(null);
  };

  /* ---- Hóa đơn: cả tháng trên một trục, khoản chưa trả xếp theo ngày hạn */
  const openBills = m.bills.filter(v => !v.payment), paidBills = m.bills.filter(v => v.payment), waiting = dues.filter(d => d.state !== 'done'), lateAll = waiting.filter(d => d.state === 'late').length, next = waiting[0], editBill = (v: BillView) => setBill({ id: v.id, ...v.bill, amount: String(v.bill.amount), settled: true, error: '' });
  const billRow = (v: BillView): AgendaRow => ({ id: v.id, picture: linePicture({ title: v.bill.name, income: false, category: v.bill.category, kind: 'bill' }), tone: toneOf(v.bill.category), title: upperFirst(v.bill.name), value: <Sum>{amount(v.payment?.amount ?? v.bill.amount)}</Sum>, onOpen: () => v.payment ? setPaying(v) : editBill(v),
    detail: v.payment ? `Đã trả ${dayMonth(v.paidDay!)}` : <DueText due={v.due} />, act: v.payment ? { Icon: Undo2, label: `Bỏ đánh dấu đã trả ${v.bill.name}`, onClick: () => apply(unpayBill(v), `Đã bỏ đánh dấu ${v.bill.name}.`, true) } : undefined,
    now: v.payment ? undefined : { text: 'Đã trả', label: `Đã trả ${v.bill.name}`, soft: v.due.daysLeft > 0, onClick: () => setPaying(v) } });
  const paidEntry = (v: BillView) => { const item = v.payment?.expenseId ? money.items.find(i => i.id === v.payment!.expenseId) : undefined; return item ? { ...(item.data as unknown as Expense), day: item.day! } : null; };
  const pick = (key: string) => { const d = dues.find(x => x.key === key)!, view = m.bills.find(v => v.id === key); if (view) setPaying(view); else setTab(d.kind as RecurringTab); };
  const pins: Pin[] = dues.map(d => ({ key: d.key, date: Number(d.day.slice(8)), title: d.title, state: d.state, picture: d.kind === 'card' ? 'card' : linePicture({ title: d.title, income: false, category: d.category, kind: d.kind === 'inst' ? 'installment' : d.kind }) })), days = daysOf(today.slice(0, 7)), date = Number(today.slice(8));

  /* ---- Đăng ký, trả góp */
  const using = m.subs.filter(v => v.sub.status === 'active'), ended = m.subs.filter(v => v.sub.status === 'cancelled'), monthly = using.reduce((n, v) => n + v.monthly, 0), ranked = [...using].sort((a, b) => b.monthly - a.monthly), parts = (ranked.length > 5 ? [...ranked.slice(0, 4).map(v => ({ name: v.sub.name, sum: v.monthly })), { name: 'Còn lại', sum: ranked.slice(4).reduce((n, v) => n + v.monthly, 0) }] : ranked.map(v => ({ name: v.sub.name, sum: v.monthly }))).map((x, i) => ({ key: x.name + i, label: x.name, value: x.sum, tone: SPLIT_TONES[i]! }));
  const subRow = (v: SubView): AgendaRow => { const yearly = v.sub.cycle === 'yearly', off = v.sub.status === 'cancelled', near = !!v.due && v.due.daysLeft <= 7; return { id: v.id, picture: linePicture({ title: v.sub.name, income: false, category: v.sub.category, kind: 'sub' }), tone: toneOf(v.sub.category), title: v.sub.name, soft: off, onOpen: () => setSub({ id: v.id, ...v.sub, amount: String(v.sub.amount), trialEnd: v.sub.trialEnd ?? '', error: '' }),
    detail: off ? 'Đã huỷ' : v.sub.status === 'trial' ? 'Đang dùng thử' : near ? <DueText due={v.due!} /> : `${v.sub.kind === 'domain' ? 'Tên miền, ' : ''}${v.sub.autoRenew ? 'tự gia hạn ' : ''}mỗi ${yearly ? 'năm' : 'tháng'}`.replace(/^./, x => x.toLocaleUpperCase('vi')), value: <Sum>{amount(v.sub.amount)}</Sum>, now: v.sub.status === 'active' && near ? { text: 'Đã gia hạn', label: `Đã gia hạn ${v.sub.name}`, soft: v.due!.daysLeft > 0, onClick: () => apply(renewSub(v, today), `Đã ghi chi ${vnd(v.sub.amount)} cho ${v.sub.name}.`, true) } : undefined }; };
  const running = m.insts.filter(v => v.next), closed = m.insts.filter(v => !v.next), owed = running.reduce((n, v) => n + v.remaining, 0), whole = running.reduce((n, v) => n + v.inst.periods * (v.inst.perPeriod + (v.inst.fee ?? 0)), 0), each = running.reduce((n, v) => n + v.inst.perPeriod + (v.inst.fee ?? 0), 0), finish = running.reduce((a, v) => v.endDate > a ? v.endDate : a, '');
  const plus = (label: string, onClick: () => void) => <button type="button" className="wh-new" data-tone="sky" onClick={onClick}><Plus size={16} aria-hidden="true" />{label}</button>;
  const big = { bill: amount(m.unpaid), sub: amount(monthly), inst: amount(owed), card: '', auto: '' }[tab];

  return <WalletPage name="recurring">
    <IconTabs label="Loại khoản" value={tab} onPick={setTab} items={[{ id: 'bill', label: 'Hóa đơn', Icon: ReceiptText, badge: openBills.filter(v => late(v.due)).length }, { id: 'sub', label: 'Đăng ký', Icon: Repeat, badge: m.subs.filter(v => late(v.due) || v.sub.status === 'trial' && v.due!.daysLeft <= 3).length }, { id: 'inst', label: 'Trả góp', Icon: Layers, badge: running.filter(v => late(v.due)).length }, { id: 'card', label: 'Thẻ', Icon: CreditCard }, { id: 'auto', label: 'Tự ghi', Icon: CalendarClock, badge: pending }]} />

    {tab === 'bill' && <>
      <PageHero hue="blue" label={`Khoản cần trả tháng ${month}`} picture="bill" tag={<HeroTag Icon={CalendarDays}>Tháng {month}</HeroTag>} lead={<>Còn phải trả{eye}</>} value={big} size={sized(big)}
        sub={next ? <span className="wq-one">{lateAll ? 'Trễ nhất' : 'Gần nhất'}: {upperFirst(next.title)}, {next.due === today ? 'hôm nay' : dayMonth(next.due)}</span> : dues.length ? 'Tháng này đã trả đủ mọi khoản' : 'Ghi khoản trả mỗi tháng để không quên hạn'}>
        <MonthPins label="Các khoản đến hạn trong tháng" pins={pins.length ? pins : GHOST_PINS} days={days} now={date} ghost={!pins.length} onPick={pins.length ? pick : undefined} />
        <HeroStats items={[[brief(m.fixed), 'Cố định mỗi tháng'], [brief(m.paid), 'Đã trả'], [`${lateAll} khoản`, 'Quá hạn', lateAll > 0]]} />
      </PageHero>
      {done}
      <section className="wh-card" aria-labelledby="wq-bills"><div className="wh-head"><h3 className="wh-title" id="wq-bills">Hóa đơn{openBills.length > 0 && <small>{openBills.length} khoản chờ trả</small>}</h3>{plus('Thêm', () => newBillForm())}</div>
        <Agenda label="Hóa đơn chưa trả" today={today} days={openBills.length ? byDay(openBills, v => v.due.date, today, billRow) : [{ day: today, rows: [], ask: <span>{m.bills.length ? 'Hóa đơn tháng này đã trả hết' : 'Điện, nước, mạng, tiền nhà…'}</span> }]} />
        {m.bills.length < 3 && <IdeaTiles label="Hóa đơn hay có" items={BILL_IDEAS.filter(i => !m.bills.some(v => v.bill.name.toLocaleLowerCase('vi').startsWith(i.title.toLocaleLowerCase('vi'))))} onPick={i => newBillForm(i.title, BILL_IDEAS.find(x => x.title === i.title)!.category)} />}
        {openBills.length > 0 && <p className="wq-note">Đánh dấu đã trả thì khoản ấy vào Thu chi, tháng sau hóa đơn tự mở lại.</p>}</section>
      {paidBills.length > 0 && <section className="wh-card" aria-labelledby="wq-paid"><div className="wh-head"><h3 className="wh-title" id="wq-paid">Đã trả tháng {month}<small>{paidBills.length} khoản</small></h3></div><Agenda label="Hóa đơn đã trả" today={today} days={byDay(paidBills, v => v.paidDay!, '', billRow)} /></section>}
    </>}

    {tab === 'sub' && <>
      <PageHero hue="blue" label="Tiền đăng ký mỗi tháng" picture="phone" tag={<HeroTag Icon={Repeat}>Đăng ký</HeroTag>} lead={<>Mỗi tháng hết{eye}</>} value={big} size={sized(big)} sub={using.length ? <>Cả năm khoảng <b>{brief(monthly * 12)}</b></> : 'Phim, nhạc, dung lượng, phòng gym, tên miền'}>
        <HeroSplit label="Phần của từng dịch vụ" show={brief} parts={parts.length ? parts : [{ key: 'a', label: 'Xem phim', value: 0, tone: 'yellow' }, { key: 'b', label: 'Nghe nhạc', value: 0, tone: 'mint' }, { key: 'c', label: 'Lưu trữ', value: 0, tone: 'pink' }, { key: 'd', label: 'Tập luyện', value: 0, tone: 'violet' }]} />
        <HeroStats items={[[`${using.length} dịch vụ`, 'Đang trả tiền'], [`${trials.length} dịch vụ`, 'Dùng thử'], [m.subs[0]?.due ? dayMonth(m.subs[0].due.date) : 'Chưa có', 'Gia hạn sớm nhất']]} />
      </PageHero>
      {done}
      {trials.length > 0 && <section className="wh-card" aria-labelledby="wq-trials"><div className="wh-head"><h3 className="wh-title" id="wq-trials">Đang dùng thử</h3></div>
        <ul className="wq-asks">{trials.map(v => <li key={v.id}><button type="button" className="wq-row" aria-label={`Sửa ${v.sub.name}`} onClick={subRow(v).onOpen}><RowInside {...subRow(v)} detail={<><span data-late={v.due!.daysLeft <= 3 ? '' : undefined}>Tính phí từ {dayMonth(v.sub.trialEnd!)}</span></>} /></button><div className="wq-do"><button type="button" onClick={() => apply([subChange(v.id, { ...v.sub, status: 'cancelled' })], `Đã ghi huỷ ${v.sub.name}.`, true)}>Đã huỷ</button><button type="button" onClick={() => apply([subChange(v.id, { ...v.sub, status: 'active', nextRenewal: v.sub.trialEnd!, trialEnd: null })], `${v.sub.name} sẽ tính phí từ ${dayMonth(v.sub.trialEnd!)}.`, true)}>Giữ lại, trả phí</button></div></li>)}</ul>
        <p className="wq-note">Nhớ huỷ trong app gốc trước, rồi mới bấm Đã huỷ ở đây.</p></section>}
      <section className="wh-card" aria-labelledby="wq-subs"><div className="wh-head"><h3 className="wh-title" id="wq-subs">Ngày gia hạn</h3>{plus('Thêm', () => newSub())}</div>
        <Agenda label="Các đăng ký" today={today} withMonth days={using.length ? byDay(using, v => v.due!.date, today, subRow) : [{ day: today, rows: [], ask: <span>Chưa có dịch vụ nào đang trả tiền</span> }]} />
        {m.subs.length < 3 && <IdeaTiles label="Dịch vụ hay dùng" items={SUB_IDEAS.filter(i => !m.subs.some(v => v.sub.name.toLocaleLowerCase('vi').startsWith(i.title.toLocaleLowerCase('vi'))))} onPick={i => newSub(i.title)} />}</section>
      {ended.length > 0 && <section className="wh-card" aria-labelledby="wq-ended"><div className="wh-head"><h3 className="wh-title" id="wq-ended">Đã huỷ</h3></div><ul className="wq-rows">{ended.map(v => { const row = subRow(v); return <li key={v.id}><button type="button" className="wq-row" onClick={row.onOpen}><RowInside {...row} /></button></li>; })}</ul></section>}
    </>}

    {tab === 'inst' && <>
      <PageHero hue="blue" label="Tiền trả góp còn lại" picture="shopping" tag={<HeroTag Icon={Layers}>Trả góp</HeroTag>} lead={<>Còn phải đóng{eye}</>} value={big} size={sized(big)} sub={running.length ? <>Mỗi tháng <b>{brief(each)}</b>, xong tháng {Number(finish.slice(5, 7))}/{finish.slice(0, 4)}</> : 'Mua trả góp, ví trả sau: biết còn mấy kỳ'}>
        <Meter value={whole ? 1 - owed / whole : 0} label={`Đã đóng ${whole ? Math.round((1 - owed / whole) * 100) : 0}%`} />
        <p className="wq-ends"><span>Đã đóng {brief(whole - owed)}</span><span>{whole ? `trên ${brief(whole)}` : 'Chưa có khoản nào'}</span></p>
      </PageHero>
      {done}
      <section className="wh-card" aria-labelledby="wq-insts"><div className="wh-head"><h3 className="wh-title" id="wq-insts">Đang trả góp</h3>{plus('Thêm', () => newInst())}</div>
        {running.length > 0 && <ul className="wq-limits">{running.map(v => <GoalRow key={v.id} picture={linePicture({ title: v.inst.name, income: false, category: v.inst.category, kind: 'installment' })} tone={toneOf(v.inst.category)} title={v.inst.name} value={<Sum>{amount(v.inst.perPeriod + (v.inst.fee ?? 0))}</Sum>} level={v.inst.paidPeriods / v.inst.periods} onOpen={() => editInst(v)}
          detail={v.behind > 1 ? <span data-late="">Chậm {v.behind} kỳ</span> : v.due!.daysLeft < 0 ? <DueText due={v.due!} /> : `Kỳ ${v.next} trên ${v.inst.periods}, hạn ${onDay(v.due!)}`} now={{ text: `Đóng kỳ ${v.next}`, label: `Đã đóng kỳ ${v.next} của ${v.inst.name}`, soft: v.due!.daysLeft > 0, onClick: () => apply(payInstallment(v, today), `Đã ghi kỳ ${v.next}/${v.inst.periods} của ${v.inst.name}.`, true) }} />)}</ul>}
        {!running.length && <IdeaTiles label="Món hay mua trả góp" items={INST_IDEAS} onPick={i => newInst(i.title)} />}
        <p className="wq-note">{running.length ? 'Đóng một kỳ thì khoản ấy vào Thu chi.' : 'Chạm một ô để nhập tổng tiền và số kỳ.'}</p></section>
      {closed.length > 0 && <section className="wh-card" aria-labelledby="wq-closed"><div className="wh-head"><h3 className="wh-title" id="wq-closed">Đã đóng đủ</h3></div><ul className="wq-rows">{closed.map(v => <li key={v.id}><button type="button" className="wq-row" onClick={() => editInst(v)}><RowInside picture={linePicture({ title: v.inst.name, income: false, category: v.inst.category, kind: 'installment' })} tone={toneOf(v.inst.category)} title={v.inst.name} detail={`${PLATFORM_LABELS[v.inst.platform]}, đủ ${v.inst.periods} kỳ`} value={<Sum>{amount(v.inst.total)}</Sum>} soft /></button></li>)}</ul></section>}
    </>}

    {tab === 'card' && <CardsTab items={money.items} today={today} hidden={hidden} eye={eye} apply={apply} done={done} />}
    {tab === 'auto' && <RecurAutoTab items={money.items} today={today} hidden={hidden} eye={eye} apply={apply} done={done} />}
    <RecurringRunner />
    {tips}
    <LifeSyncCard Panel={SyncTicket} space={money} what="hóa đơn và các khoản định kỳ" stored="Thu chi, hạn mức, mẫu chi, hóa đơn, đăng ký, trả góp, nợ và hũ tiết kiệm" notify={notify} />

    {paying && <BillPayPanel key={paying.id} view={paying} entry={paidEntry(paying)} today={today} spent={spent} onCopy={(text, what) => copy(text, what, notify)} onClose={() => setPaying(null)} onEditBill={() => { setPaying(null); editBill(paying); }} onUnpay={() => { if (apply(unpayBill(paying), `Đã xoá lần trả ${paying.bill.name}.`, true)) setPaying(null); }}
      onSave={(sum, category, day) => { if (apply(paying.payment ? editBillPayment(money.items, paying, day, sum, category) : payBill({ ...paying, bill: { ...paying.bill, category } }, day, sum), paying.payment ? `Đã sửa lần trả ${paying.bill.name}.` : `Đã ghi ${paying.bill.name}: ${vnd(sum)}.`, true)) setPaying(null); }} />}
    {bill && <BillPanel form={bill} today={today} onChange={setBill} onSave={saveBill} onClose={() => setBill(null)} onDelete={bill.id ? () => { if (apply([{ id: bill.id!, deleted: true }], `Đã xoá ${bill.name}. Các khoản đã ghi vẫn còn trong Thu chi.`)) setBill(null); } : undefined} />}
    {sub && <SubPanel form={sub} today={today} onChange={setSub} onSave={saveSub} onRenew={sub.id && sub.status === 'active' ? renewNow : undefined} onClose={() => setSub(null)} onDelete={sub.id ? () => { if (apply([{ id: sub.id!, deleted: true }], `Đã xoá ${sub.name}.`)) setSub(null); } : undefined} />}
    {inst && <InstallmentPanel form={inst} today={today} onChange={setInst} onSave={saveInst} onClose={() => setInst(null)} onDelete={inst.id ? () => { if (apply([{ id: inst.id!, deleted: true }], `Đã xoá ${inst.name}. Các kỳ đã ghi vẫn còn trong Thu chi.`)) setInst(null); } : undefined} />}
  </WalletPage>;
}

// Thẻ tín dụng: hạn mức, ngày sao kê, hạn trả và dư nợ do người dùng tự cập nhật.
function CardsTab({ items, today, hidden, eye, apply, done }: { items: readonly LifeItem[]; today: string; hidden: boolean; eye: ReactNode; apply: Apply; done: ReactNode }) {
  const views = useMemo(() => cardViews(items, today), [items, today]), totals = cardTotals(views), amount = (n: number) => hidden ? '••••' : vnd(n), brief = (n: number) => hidden ? '••••' : roundMoney(n);
  const [form, setForm] = useState<CardForm | null>(null), [pay, setPay] = useState<{ view: CardView; error: string } | null>(null), big = amount(totals.debt), soon = views.filter(v => v.due).sort((a, b) => a.due!.date.localeCompare(b.due!.date))[0], add = () => setForm({ id: null, bank: '', last4: '', limit: '', debt: '', statementDay: 20, dueDay: 5, note: '', payments: [], error: '' });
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
    const sum = amountOf(value), r = payCard({ id: pay.view.id, card: pay.view.card }, sum ?? 0, today, asExpense);
    if (!r.ok) { setPay({ ...pay, error: r.reason }); return; }
    if (apply(r.changes, r.left > 0 ? `Đã ghi trả ${vnd(sum!)}, dư nợ còn ${vnd(r.left)}.` : `Đã ghi trả ${vnd(sum!)}. Thẻ đã sạch nợ.`, true)) setPay(null);
  };
  return <>
    <PageHero hue="blue" label="Dư nợ thẻ tín dụng" picture="card" tag={<HeroTag Icon={CreditCard}>Thẻ tín dụng</HeroTag>} lead={<>Đang nợ thẻ{eye}</>} value={big} size={sized(big)} sub={!views.length ? 'Nhớ ngày sao kê và hạn trả của từng thẻ' : soon ? <>Hạn trả gần nhất <b>{onDay(soon.due!)}</b>, thẻ {soon.card.bank}</> : 'Mọi thẻ đều sạch nợ'}>
      <Meter value={totals.limit ? totals.debt / totals.limit : 0} label={`Đã dùng ${totals.usedPct}% hạn mức`} />
      <p className="wq-ends"><span>Đã dùng {totals.usedPct}%</span><span>{views.length ? `Hạn mức ${brief(totals.limit)}` : 'Chưa có thẻ nào'}</span></p>
    </PageHero>
    {done}
    <section className="wh-card" aria-labelledby="wq-cards"><div className="wh-head"><h3 className="wh-title" id="wq-cards">Thẻ của bạn</h3><button type="button" className="wh-new" data-tone="sky" onClick={add}><Plus size={16} aria-hidden="true" />Thêm</button></div>
      <ul className="wq-plastics">{views.map((v, i) => <li key={v.id} data-tone={(['sky', 'violet', 'mint', 'peach'] as const)[i % 4]}>
        <button type="button" aria-label={`Sửa ${cardLabel(v.card)}`} onClick={() => setForm({ id: v.id, ...v.card, limit: String(v.card.limit), debt: String(v.card.debt), error: '' })}><span><b>{v.card.bank}</b><em>•• {v.card.last4}</em></span><span><small>{v.card.debt ? 'Dư nợ' : 'Sạch nợ'}</small><strong>{amount(v.card.debt)}</strong></span><Meter value={v.usedPct / 100} /><span><small>Đã dùng {v.usedPct}% của {brief(v.card.limit)}</small></span><span><small>Sao kê ngày {v.card.statementDay}</small><small data-late={v.due && v.due.daysLeft <= 3 ? '' : undefined}>Hạn trả ngày {v.card.dueDay}</small></span></button>
        {v.card.debt > 0 && <button type="button" className="wq-more" onClick={() => setPay({ view: v, error: '' })}><Check size={17} strokeWidth={2.6} aria-hidden="true" />Ghi lần trả</button>}</li>)}
        {!views.length && <li data-tone="sky"><button type="button" onClick={add}><span><b>Tên ngân hàng</b><em>•• 0000</em></span><span><small>Dư nợ</small><strong>Thêm thẻ</strong></span><Meter value={0} /><span><small>Sao kê ngày 20</small><small>Hạn trả ngày 5</small></span></button></li>}</ul>
      <p className="wq-note">Chỉ lưu bốn số cuối, không lưu số thẻ đầy đủ hay mã bảo mật. Dư nợ do bạn cập nhật.</p></section>
    {form && <CardPanel form={form} today={today} onChange={setForm} onSave={save} onClose={() => setForm(null)} onDelete={form.id ? () => { if (apply([{ id: form.id!, deleted: true }], 'Đã xoá thẻ.', true)) setForm(null); } : undefined} />}
    {pay && <CardPayPanel view={pay.view} error={pay.error} onSave={confirmPay} onClose={() => setPay(null)} />}
  </>;
}

// ---------------------------------------------------------------- Nợ & cho vay
const openingDebt: { tab: 'owe' | 'lent' | null } = { tab: null };
export const openDebtTab = (tab: 'owe' | 'lent') => { openingDebt.tab = tab; };
const DEBT_IDEAS: Record<Debt['kind'], readonly Idea[]> = {
  owe: [{ title: 'Mượn bạn', picture: 'friends', tone: 'sky' }, { title: 'Người nhà', fill: 'Mượn người nhà', picture: 'family', tone: 'peach' }, { title: 'Ứng lương', picture: 'desk', tone: 'yellow' }, { title: 'Ngân hàng', fill: 'Vay ngân hàng', picture: 'bank', tone: 'mint' }],
  lent: [{ title: 'Bạn mượn', picture: 'friends', tone: 'sky' }, { title: 'Anh em', fill: 'Anh em mượn', picture: 'family', tone: 'peach' }, { title: 'Ứng hộ', fill: 'Ứng tiền hộ', picture: 'meal', tone: 'yellow' }, { title: 'Đặt cọc hộ', picture: 'key', tone: 'violet' }],
};
export function DebtWorkspace({ notify, hidden, eye, tips }: PageProps) {
  const { money, apply, done } = useMoneyChanges(notify), today = dayKey(new Date()), views = useMemo(() => debtViews(money.items, today), [money.items, today]);
  const [tab, setTab] = useState<'owe' | 'lent' | 'done'>(() => { const t = openingDebt.tab ?? 'owe'; openingDebt.tab = null; return t; }), [order, setOrder] = useState<'rate' | 'small'>('rate'), [form, setForm] = useState<DebtForm | null>(null), [pay, setPay] = useState<DebtView | null>(null), [reading, setReading] = useState(false);
  if (!money.ready) return <p role="status">Đang mở sổ nợ…</p>;
  const amount = (n: number) => hidden ? '••••' : vnd(n), brief = (n: number) => hidden ? '••••' : roundMoney(n), open = views.filter(v => !v.done), owe = open.filter(v => v.debt.kind === 'owe'), lent = open.filter(v => v.debt.kind === 'lent'), closed = views.filter(v => v.done), late = (list: readonly DebtView[]) => list.filter(v => v.due && v.due.daysLeft < 0).length;
  const mine = tab !== 'lent', shown = tab === 'done' ? closed : mine ? owe : lent, left = shown.reduce((n, v) => n + v.remaining, 0), total = shown.reduce((n, v) => n + v.debt.total, 0), paid = shown.reduce((n, v) => n + v.paid, 0), big = amount(tab === 'done' ? total : left), first = shown.find(v => v.due), ordered = debtOrder(views, order), rated = owe.filter(v => v.debt.rate !== null), article = articleById('tra-no');
  const past = shown.flatMap(v => v.debt.payments.map((p, i) => ({ ...p, v, key: v.id + i }))).sort((a, b) => b.day.localeCompare(a.day)).slice(0, 5), percent = (rate: number) => `${String(rate).replace('.', ',')}%`;
  const blank = (title = ''): void => setForm({ id: null, title, kind: tab === 'lent' ? 'lent' : 'owe', counterparty: '', total: '', dueDate: '', rate: '', note: '', paidBefore: '', payments: [], error: '' }), edit = (v: DebtView) => setForm({ id: v.id, ...v.debt, total: String(v.debt.total), dueDate: v.debt.dueDate ?? '', rate: v.debt.rate === null ? '' : String(v.debt.rate).replace('.', ','), paidBefore: '', error: '' });
  const save = () => {
    if (!form) return;
    const sum = amountOf(form.total), title = form.title.trim(), before = form.paidBefore.trim() ? amountOf(form.paidBefore) : 0;
    const rate = form.rate.trim() ? Number(form.rate.replace(',', '.')) : null;
    if (!title || !sum) { setForm({ ...form, error: 'Nhập tên khoản và tổng số tiền.' }); return; }
    if (rate !== null && !(rate >= 0 && rate <= 200)) { setForm({ ...form, error: 'Lãi suất nhập theo %/năm, ví dụ 12 hoặc 18,5.' }); return; }
    if (before === null || before > sum) { setForm({ ...form, error: 'Số đã trả trước không hợp lệ hoặc lớn hơn tổng.' }); return; }
    const payments = form.id ? form.payments : before ? [{ day: today, amount: before }] : [];
    if (payments.reduce((n, row) => n + row.amount, 0) > sum) { setForm({ ...form, error: 'Tổng các lần đã trả lớn hơn số tiền mới.' }); return; }
    if (apply([debtChange(form.id, { title, kind: form.kind, counterparty: form.counterparty.trim(), total: sum, dueDate: form.dueDate || null, rate, note: form.note.trim(), payments })], form.id ? 'Đã lưu.' : `Đã thêm ${title}.`)) setForm(null);
  };
  return <WalletPage name="debt">
    <PageTabs label="Loại khoản" value={tab} onPick={setTab} items={[{ id: 'owe', label: 'Mình nợ', Icon: ArrowUpRight, badge: late(owe) }, { id: 'lent', label: 'Cho vay', Icon: ArrowDownLeft, badge: late(lent) }, { id: 'done', label: 'Đã xong', Icon: CircleCheck }]} />
    <PageHero hue={tab === 'done' ? 'lilac' : mine ? 'blue' : 'green'} label={tab === 'done' ? 'Các khoản đã xong' : mine ? 'Tiền mình còn nợ' : 'Tiền người khác còn nợ mình'} picture={tab === 'done' ? 'goals' : mine ? 'bank' : 'friends'} tag={<HeroTag Icon={tab === 'done' ? CircleCheck : mine ? ArrowUpRight : ArrowDownLeft}>{tab === 'done' ? 'Đã trả đủ' : mine ? 'Mình nợ' : 'Cho vay'}</HeroTag>}
      lead={<>{tab === 'done' ? 'Đã khép lại' : mine ? 'Mình còn nợ' : 'Chờ nhận lại'}{eye}</>} value={big} size={sized(big)} sub={!shown.length ? tab === 'done' ? 'Khoản trả xong sẽ nằm ở đây' : mine ? 'Không nợ ai, nhẹ người' : 'Cho ai mượn thì ghi ngay để đỡ ngại' : tab === 'done' ? `${closed.length} khoản đã trả đủ` : first ? <span className="wq-one">{late(shown) ? 'Trễ hẹn' : 'Hẹn gần nhất'}: {first.debt.counterparty || first.debt.title}, {onDay(first.due!)}</span> : 'Chưa hẹn ngày trả'}>
      {tab !== 'done' && <><Meter value={total ? paid / total : 0} label={`Đã ${mine ? 'trả' : 'nhận lại'} ${total ? Math.round(paid / total * 100) : 0}%`} /><p className="wq-ends"><span>Đã {mine ? 'trả' : 'nhận lại'} {brief(paid)}</span><span>trên {brief(total)}</span></p></>}
      <HeroStats items={tab === 'done' ? [[`${closed.filter(v => v.debt.kind === 'owe').length} khoản`, 'Mình đã trả'], [`${closed.filter(v => v.debt.kind === 'lent').length} khoản`, 'Đã nhận lại'], [`${closed.reduce((n, v) => n + v.debt.payments.length, 0)} lần`, 'Ghi trả']] : [[`${shown.length} khoản`, 'Đang mở'], [`${late(shown)} khoản`, 'Trễ hẹn', late(shown) > 0], mine ? [rated.length ? percent(Math.max(...rated.map(v => v.debt.rate!))) : 'Không', 'Lãi cao nhất'] : [`${new Set(shown.map(v => v.debt.counterparty || v.debt.title)).size} người`, 'Đang mượn']]} />
    </PageHero>
    {done}
    <section className="wh-card" aria-labelledby="wq-debts"><div className="wh-head"><h3 className="wh-title" id="wq-debts">{tab === 'done' ? 'Đã trả đủ' : mine ? 'Từng khoản nợ' : 'Ai đang mượn'}</h3>{tab !== 'done' && <button type="button" className="wh-new" data-tone={mine ? 'sky' : 'mint'} aria-label={mine ? 'Thêm khoản nợ' : 'Thêm khoản cho vay'} onClick={() => blank()}><Plus size={16} aria-hidden="true" />Thêm</button>}</div>
      {shown.length > 0 && <ul className="wq-limits">{shown.map(v => <GoalRow key={v.id} face={v.debt.counterparty || undefined} picture={v.debt.counterparty ? undefined : 'wallet'} tone="gray" title={v.debt.title} value={<Sum>{amount(v.done ? v.debt.total : v.remaining)}</Sum>} level={v.done ? null : v.paid / v.debt.total} onOpen={() => edit(v)}
        detail={v.done ? `${v.debt.payments.length} lần trả, xong ${dayMonth(v.debt.payments.at(-1)?.day ?? today)}` : v.due ? v.due.daysLeft < 0 ? <DueText due={v.due} /> : `Hẹn ${onDay(v.due)}${v.debt.rate !== null ? `, lãi ${percent(v.debt.rate)}` : ''}` : v.debt.rate !== null ? `Lãi ${percent(v.debt.rate)} mỗi năm` : 'Chưa hẹn ngày'} now={v.done ? undefined : { text: v.debt.kind === 'owe' ? 'Ghi trả' : 'Ghi nhận', label: `${v.debt.kind === 'owe' ? 'Ghi đã trả' : 'Ghi đã nhận'} ${v.debt.title}`, soft: !v.due || v.due.daysLeft > 0, onClick: () => setPay(v) }} />)}</ul>}
      {tab !== 'done' && !shown.length && <IdeaTiles label="Khoản hay gặp" items={DEBT_IDEAS[mine ? 'owe' : 'lent']} onPick={i => blank(i.fill ?? i.title)} />}
      {tab === 'done' && !shown.length && <p className="wq-note">Trả đủ một khoản thì nó tự chuyển sang đây, kèm từng lần đã trả.</p>}</section>

    {tab === 'owe' && ordered.length >= 2 && <section className="wh-card" aria-labelledby="wq-order"><div className="wh-head"><h3 className="wh-title" id="wq-order">Trả khoản nào trước</h3></div>
      <div className="wq-picks" role="group" aria-label="Cách xếp">{([['rate', 'Lãi cao trước'], ['small', 'Khoản nhỏ trước']] as const).map(([k, label]) => <button type="button" key={k} aria-pressed={order === k} onClick={() => setOrder(k)}>{label}</button>)}</div>
      <ol className="wq-ranks">{ordered.map((v, i) => <li key={v.id}><b>{i + 1}</b><span className="wq-name"><span>{v.debt.title}</span><small>{v.debt.rate !== null ? `Lãi ${percent(v.debt.rate)} mỗi năm` : 'Không ghi lãi'}</small></span><strong><Sum>{amount(v.remaining)}</Sum></strong></li>)}</ol>
      <p className="wq-note">Trả mức tối thiểu cho mọi khoản, phần dư dồn vào khoản số 1. {order === 'rate' ? 'Cách này thường mất ít tiền lãi nhất.' : 'Cách này xong sớm từng khoản, dễ giữ nhịp.'}</p></section>}
    {past.length > 0 && tab !== 'done' && <section className="wh-card" aria-labelledby="wq-past"><div className="wh-head"><h3 className="wh-title" id="wq-past">{mine ? 'Vừa trả gần đây' : 'Vừa nhận gần đây'}</h3></div>
      <Agenda label="Các lần đã ghi" today={today} withMonth days={byDay(past, p => p.day, '', p => ({ id: p.key, picture: mine ? 'cash' : 'pay', tone: mine ? 'sky' : 'mint', title: p.v.debt.title, detail: p.v.debt.counterparty || undefined, value: <Sum>{`${hidden ? '' : mine ? '−' : '+'}${amount(p.amount)}`}</Sum>, income: !mine, onOpen: () => edit(p.v) }))} /></section>}
    {article && <section className="wh-card wq-tips"><ul><li><WayRow picture="study" tone="violet" title={article.title} text={`Đọc ${article.minutes} phút`} onClick={() => setReading(true)} /></li></ul></section>}
    {tips}
    <LifeSyncCard Panel={SyncTicket} space={money} what="sổ nợ" stored="Thu chi, hạn mức, mẫu chi, hóa đơn, đăng ký, trả góp, nợ và hũ tiết kiệm" notify={notify} />

    {reading && article && <ArticleTicket article={article} onClose={() => setReading(false)} />}
    {pay && <DebtPayPanel view={pay} today={today} onClose={() => setPay(null)} onSave={(sum, day) => { const change = addDebtPayment(pay, day, sum); if (typeof change === 'string') { notify(change); return; } if (apply([change], `Đã ghi ${vnd(sum)} cho ${pay.debt.title}.`, true)) setPay(null); }} />}
    {form && <DebtPanel form={form} today={today} onChange={setForm} onSave={save} onClose={() => setForm(null)} onDelete={form.id ? () => { if (apply([{ id: form.id!, deleted: true }], `Đã xoá ${form.title}.`, true)) setForm(null); } : undefined} />}
  </WalletPage>;
}

// ---------------------------------------------------------------- Sắp đến hạn (Hôm nay)
const DueChip = ({ due }: { due: DueState | null }) => due ? <span className="due-chip" data-tone={due.tone}>{due.label}</span> : null;
export type DueTarget = 'recurring' | 'debt' | 'garage' | 'home' | 'papers';
type AnyDue = { key: string; title: string; detail: string; due: DueState; target: DueTarget; card?: boolean };
// Ví shows money only; Hôm nay also gathers vehicle papers and care, the home book and paper expiries.
/** Các khoản và giấy tờ sắp đến hạn, gần nhất đứng trước. Dùng cho thẻ dưới đây và mục “Hôm nay cần nhớ” ở trang Hôm nay. */
export function useDueSoon(today: string, horizon = 3, scope: 'money' | 'all' = 'money'): AnyDue[] {
  const money = useLifeSpace('money'), garage = useLifeSpace('garage'), home = useLifeSpace('home'), papers = useLifeSpace('papers');
  return useMemo(() => {
    if (!money.ready) return [];
    const rows: AnyDue[] = dueSoon(money.items, today, horizon).map(d => ({ key: d.key + d.kind, title: d.title, detail: vnd(d.amount), due: d.due, target: d.tool, card: d.kind === 'card' }));
    if (scope === 'all') {
      rows.push(...garageDue(garage.items, today).map(d => ({ ...d, target: 'garage' as const })));
      rows.push(...homeDue(home.items, today, KIT_DUE_INFO).map(d => ({ ...d, target: 'home' as const })));
      rows.push(...papersDue(papers.items, today).map(d => ({ ...d, target: 'papers' as const })));
    }
    return rows.sort((a, b) => a.due.daysLeft - b.due.daysLeft || a.title.localeCompare(b.title, 'vi'));
  }, [money.ready, money.items, garage.items, home.items, papers.items, today, horizon, scope]);
}
export function DueSoonCard({ today, onOpen, horizon = 3, scope = 'money' }: { today: string; onOpen: (target: DueTarget) => void; horizon?: number; scope?: 'money' | 'all' }) {
  const list = useDueSoon(today, horizon, scope);
  if (!list.length) return null;
  return <section className="today-daily-card due-soon" aria-labelledby="due-soon-title">
    <header><span id="due-soon-title"><CalendarClock size={17} aria-hidden="true" />Sắp đến hạn</span><strong>{list.length}</strong></header>
    <ul>{list.slice(0, 6).map(item => <li key={item.key}><button type="button" onClick={() => { if (item.card) openRecurringTab('card'); onOpen(item.target); }}><span className="due-soon-text"><strong>{item.title}</strong>{item.detail && <small>{item.detail}</small>}</span><DueChip due={item.due} /><ChevronRight size={16} aria-hidden="true" /></button></li>)}</ul>
    {list.length > 6 && <p className="life-caption">Và {list.length - 6} khoản khác.</p>}
  </section>;
}
