'use client';
// Ví · Bảng tấm vé của Hóa đơn & định kỳ, Nợ & cho vay và Hũ tiết kiệm (mẫu 266, 267, 269, 270, 271). Bảng chỉ gom phần người dùng nhập;
// kiểm tra và lưu vẫn ở commitments-workspace.tsx. Khung điền ở wallet-ticket-form.tsx.
import { useState } from 'react';
import { ArrowUpRight, Building2, CalendarClock, CalendarDays, CheckCheck, CreditCard, Globe, HandCoins, Hash, History, Landmark, Layers, MessageSquareText, NotebookPen, Percent, PiggyBank, ReceiptText, Repeat, Store, Tag, Target, TrendingDown, TrendingUp, UserRound } from 'lucide-react';
import { TicketChips } from './wallet-ticket';
import { TicketFound, TicketGoal, TicketPayee, TicketPunch, TicketStairs, TicketSums } from './wallet-ticket-parts';
import { TicketForm, categoryField, dayField, ideas, noteField, type TicketRows } from './wallet-ticket-form';
import { INSTALLMENT_PLATFORMS, type EXPENSE_CATEGORIES } from '../lib/life-spaces';
import { amountOf, vnd } from '../lib/ledger';
import { PLATFORM_LABELS, daysBetween, dueInMonth, installmentDue, type BillView, type Debt, type DebtView, type Installment, type JarView, type Subscription } from '../lib/commitments';
import type { CardView } from '../lib/money-plans';
import { cardLabel } from '../lib/money-plans';
import { dueMark } from '../lib/wallet-due';
import { monthEnd, nextDueDay, savingSteps } from '../lib/wallet-panel';
import { dayMonth, dayName, roundMoney } from '../lib/wallet-widget';
import { linePicture, wordPicture } from '../lib/wallet-picture';

type Category = typeof EXPENSE_CATEGORIES[number];
export type BillForm = { id: string | null; name: string; amount: string; dueDay: number; category: Category; note: string; payeeName: string; payeeBank: string; payeeAccount: string; payeeContent: string; settled: boolean; error: string };
export type SubForm = { id: string | null; name: string; kind: Subscription['kind']; amount: string; cycle: Subscription['cycle']; nextRenewal: string; category: Category; note: string; status: Subscription['status']; trialEnd: string; registrar: string; autoRenew: boolean; error: string };
export type InstForm = { id: string | null; name: string; platform: Installment['platform']; total: string; perPeriod: string; periods: string; dueDay: number; startDate: string; fee: string; paidPeriods: string; category: Category; note: string; error: string };
export type CardForm = { id: string | null; bank: string; last4: string; limit: string; debt: string; statementDay: number; dueDay: number; note: string; payments: CardView['card']['payments']; error: string };
export type DebtForm = { id: string | null; title: string; kind: Debt['kind']; counterparty: string; total: string; dueDate: string; rate: string; note: string; paidBefore: string; payments: Debt['payments']; error: string };
export type JarForm = { id: string | null; name: string; target: string; saved: string; deadline: string; note: string; error: string };
type Form<T> = { form: T; today: string; onChange: (form: T) => void; onSave: () => void; onDelete?: () => void; onClose: () => void };

const BILL_IDEAS = ideas([['Tiền điện', 'power'], ['Tiền nước', 'water'], ['Tiền mạng', 'wifi'], ['Tiền nhà', 'rent'], ['Điện thoại', 'phone'], ['Gửi xe', 'scooter'], ['Phí quản lý', 'home'], ['Tiền rác', 'trash']]);
const SUB_IDEAS = ideas([['Netflix', 'fun'], ['iCloud+', 'phone'], ['Phòng gym', 'sport'], ['Spotify', 'fun'], ['Google One', 'phone'], ['YouTube Premium', 'fun']]);
const INST_IDEAS = ideas([['Điện thoại', 'phone'], ['Laptop', 'desk'], ['Xe máy', 'scooter'], ['Tủ lạnh', 'home'], ['Máy giặt', 'laundry']]);
const JAR_IDEAS = ideas([['Về quê ăn Tết', 'bus'], ['Du lịch', 'trip'], ['Laptop mới', 'desk'], ['Học phí', 'study'], ['Đóng cọc nhà', 'rent'], ['Khám răng', 'health']]);
const PAYEE = [['payeeName', 'Người nhận', 80, 'Nguyễn Thị Hạnh', UserRound, 'sky'], ['payeeBank', 'Ngân hàng', 60, 'Vietcombank', Landmark, 'mint'], ['payeeAccount', 'Số tài khoản', 40, '0123 456 789', Hash, 'yellow'], ['payeeContent', 'Nội dung', 120, 'Tien nha thang 12 P302', MessageSquareText, 'violet']] as const;
const BIG_STEPS = [100_000, 500_000, 1_000_000, 5_000_000] as const;
const longDate = (day: string) => `${dayMonth(day)}/${day.slice(0, 4)}`;
const whenOf = (day: string, today: string) => dueMark(day, today).label;
/** Một nửa số còn lại, tròn nghìn; số quá nhỏ thì không mời. */
const half = (sum: number) => sum >= 2000 ? [{ label: 'Một nửa', sum: Math.ceil(sum / 2000) * 1000 }] : [];
const last = (payment?: { amount: number } | null, most = Infinity) => payment && payment.amount <= most ? [{ label: 'Như lần trước', sum: payment.amount }] : [];

/* ---- Hóa đơn hằng tháng */
/** Đã trả một hóa đơn (mẫu 267): người nhận có sẵn để chép sang app ngân hàng, thấy tháng này sẽ chi bao nhiêu trước khi ghi. Tháng này đã ghi trả rồi thì bảng để sửa lại lần trả ấy. */
export function BillPayPanel({ view, today, spent, entry, onCopy, onSave, onEditBill, onUnpay, onClose }: { view: BillView; today: string; /** Đã chi trong tháng này, chưa tính lần trả đang ghi. */ spent: number; /** Khoản chi đã ghi kèm lần trả đang sửa; null khi tháng này chỉ đánh dấu đã trả. */ entry: { amount: number; category: Category; day: string } | null; onCopy: (text: string, what: string) => void; onSave: (amount: number, category: Category, day: string) => void; onEditBill: () => void; onUnpay: () => void; onClose: () => void }) {
  const { bill, due, payment, paidDay } = view, again = !!payment, [value, setValue] = useState(String(payment?.amount ?? bill.amount)), [category, setCategory] = useState(entry?.category ?? bill.category), [day, setDay] = useState(paidDay ?? today), [copied, setCopied] = useState(''), logged = !again || !!entry, now = day.slice(0, 7) === today.slice(0, 7), before = spent - (entry && entry.day.slice(0, 7) === today.slice(0, 7) ? entry.amount : 0);
  const amount = amountOf(value) ?? 0, gap = amount - bill.amount, month = Number(today.slice(5, 7)), take = (text: string, what: string) => () => { onCopy(text, what); setCopied(what); };
  const next = dueInMonth(bill.dueDay, monthEnd(due.date, 1).slice(0, 7));
  return <TicketForm title={again ? `Sửa lần trả ${bill.name}` : `Đã trả ${bill.name}`} tag="Trả hóa đơn" Icon={ReceiptText} tone="blue" picture={linePicture({ title: bill.name, income: false, category: bill.category, kind: 'bill' })} onClose={onClose}
    lead={`${bill.name} tháng ${Number(due.date.slice(5, 7))}`} amount={{ label: 'Số tiền thực trả tháng này', value, onChange: setValue }} sub={again ? `Đã trả ${dayName(day)}` : `Hạn ${dayName(due.date)}, ${dueMark(due.date, today, due.daysLeft).label}`} bad={!again && due.daysLeft < 0}
    rows={[
      bill.payeeAccount !== '' && { kind: 'custom', name: 'account', body: <TicketPayee name={bill.payeeName || 'Số tài khoản'} detail={[bill.payeeBank, bill.payeeAccount].filter(Boolean).join(' ')} copied={copied === 'số tài khoản'} onCopy={take(bill.payeeAccount, 'số tài khoản')} /> },
      bill.payeeContent !== '' && { kind: 'custom', name: 'content', body: <TicketPayee name="Nội dung" detail={bill.payeeContent} copied={copied === 'nội dung'} onCopy={take(bill.payeeContent, 'nội dung')} /> },
      dayField('Ngày trả', day, next => setDay(next || today), today, { side: 'past', max: today }),
      logged && categoryField(category, setCategory, 'Ghi vào sổ, mục'),
      amount > 0 && gap !== 0 ? { kind: 'fact', name: 'gap', tone: gap > 0 ? 'late' : 'mint', Icon: gap > 0 ? TrendingUp : TrendingDown, label: `${gap > 0 ? 'Nhiều' : 'Ít'} hơn mọi tháng`, value: vnd(Math.abs(gap)), bad: gap > 0, good: gap < 0 } : { kind: 'fact', name: 'next', tone: 'yellow', Icon: Repeat, label: 'Kỳ tới', value: dayName(next) },
      logged && now && { kind: 'fact', name: 'month', tone: 'violet', Icon: TrendingDown, label: `Tháng ${month} sẽ chi`, value: vnd(before + amount) },
      again && { kind: 'link', name: 'bill', tone: 'yellow', Icon: Repeat, label: 'Sửa hóa đơn mỗi tháng', onOpen: onEditBill },
    ]}
    notes={[!logged && 'Tháng này chỉ đánh dấu đã trả, không có khoản chi nào trong Thu chi.']}
    checks={[{ bad: !amount, text: 'Nhập số tiền đã trả.', at: 'amount' }]} save={again ? 'Lưu thay đổi' : 'Ghi đã trả'} onSave={() => onSave(amount, category, day)}
    remove={again && { ask: 'Chạm vào đây để xoá lần trả này.', run: onUnpay }} />;
}
/** Khoản trả đều mỗi tháng (mẫu 269). */
export function BillPanel({ form, today, onChange, onSave, onDelete, onClose }: Form<BillForm>) {
  const patch = (next: Partial<BillForm>) => onChange({ ...form, error: '', ...next }), due = nextDueDay(form.dueDay, today), passed = !form.id && dueInMonth(form.dueDay, today.slice(0, 7)) < today, name = form.name.trim();
  return <TicketForm title={form.id ? 'Sửa hóa đơn' : 'Hóa đơn hằng tháng'} tag="Hóa đơn tháng" Icon={ReceiptText} tone="yellow" picture={linePicture({ title: form.name, income: false, category: form.category, kind: 'bill' })} onClose={onClose} error={form.error}
    lead={name || 'Hóa đơn gì?'} amount={{ label: 'Thường trả mỗi tháng', value: form.amount, onChange: amount => patch({ amount }) }} sub={`Mỗi tháng, hạn tới ${whenOf(due, today)}`}
    rows={[
      { kind: 'text', name: 'name', tone: 'yellow', Icon: ReceiptText, label: 'Hóa đơn', value: form.name, max: 60, placeholder: 'tiền mạng, tiền nước…', ideas: form.id ? undefined : BILL_IDEAS, onChange: next => patch({ name: next }) },
      { kind: 'date', name: 'due', tone: 'late', Icon: CalendarDays, label: 'Hạn trả', fold: true, value: form.dueDay, onChange: dueDay => patch({ dueDay }) },
      passed && { kind: 'switch', name: 'settled', tone: 'mint', Icon: CheckCheck, label: `Tháng ${Number(today.slice(5, 7))} đã trả`, hint: 'tắt thì tháng này hiện là quá hạn', checked: form.settled, onChange: settled => patch({ settled }) },
      categoryField(form.category, category => patch({ category })),
      noteField(form.note, note => patch({ note }), 'mã khách hàng, tên chủ nhà…'),
      { kind: 'page', name: 'payee', tone: 'violet', Icon: Landmark, label: 'Thông tin chuyển khoản', value: form.payeeAccount || form.payeeName ? 'Đã có' : undefined, notes: ['Để chép nhanh khi mở app ngân hàng. Chỉ lưu thông tin người nhận, không lưu gì của tài khoản bạn.'],
        rows: PAYEE.map(([key, label, max, placeholder, Icon, tone]) => ({ kind: 'text', name: key, tone, Icon, label, value: form[key], max, placeholder, keys: key === 'payeeAccount' ? 'numeric' : undefined, onChange: (text: string) => patch({ [key]: text }) })) },
    ]}
    notes={[passed && !form.settled && { warn: `Tháng ${Number(today.slice(5, 7))} sẽ hiện là quá hạn cho tới khi bạn bấm Đã trả.` }]}
    checks={[{ bad: !name, text: 'Đặt tên hóa đơn trước khi lưu.', at: 'name' }, { bad: !amountOf(form.amount), text: 'Nhập số tiền thường trả mỗi tháng.', at: 'amount' }]}
    save="Lưu hóa đơn" onSave={onSave} remove={onDelete && { ask: 'Chạm vào đây để xoá hóa đơn này.', run: onDelete }} />;
}

/* ---- Đăng ký */
const CYCLES = [{ id: 'monthly', label: 'Mỗi tháng' }, { id: 'yearly', label: 'Mỗi năm' }], STATES = [{ id: 'active', label: 'Đang dùng' }, { id: 'trial', label: 'Dùng thử' }, { id: 'cancelled', label: 'Đã huỷ' }];
/** Dịch vụ trả định kỳ, app đang dùng thử, tên miền (mẫu 269). Chạm nhãn để đổi giữa dịch vụ và tên miền. */
export function SubPanel({ form, today, onChange, onSave, onRenew, onDelete, onClose }: Form<SubForm> & { /** Vừa trả tiền kỳ mới: ghi chi rồi dời ngày gia hạn. */ onRenew?: () => void }) {
  const patch = (next: Partial<SubForm>) => onChange({ ...form, error: '', ...next }), domain = form.kind === 'domain', trial = form.status === 'trial', name = form.name.trim(), amount = amountOf(form.amount), day = trial ? form.trialEnd : form.nextRenewal;
  const cycle = { kind: 'pick', name: 'cycle', tone: 'mint', Icon: Layers, label: 'Chu kỳ', items: CYCLES, value: form.cycle, onChange: (next: SubForm['cycle']) => patch({ cycle: next }) } as const;
  return <TicketForm title={form.id ? 'Sửa đăng ký' : 'Thêm đăng ký'} tag={domain ? 'Tên miền' : 'Đăng ký'} Icon={domain ? Globe : Repeat} tone="yellow" picture={domain ? 'phone' : linePicture({ title: form.name, income: false, category: form.category, kind: 'sub' })} onClose={onClose} error={form.error}
    swap={{ label: domain ? 'chạm để đổi sang dịch vụ' : 'chạm để đổi sang tên miền', onSwap: () => patch({ kind: domain ? 'service' : 'domain' }) }}
    lead={name || (domain ? 'Tên miền nào?' : 'Dịch vụ gì?')} amount={{ label: 'Phí mỗi kỳ', value: form.amount, onChange: next => patch({ amount: next }) }}
    sub={form.status === 'cancelled' ? 'Đã huỷ, không nhắc nữa' : day ? `${trial ? 'Bắt đầu tính phí' : 'Gia hạn'} ${whenOf(day, today)}` : form.cycle === 'yearly' && amount ? `Khoảng ${vnd(Math.round(amount / 12))} mỗi tháng` : trial ? 'Nhớ huỷ trước ngày tính phí' : domain ? 'Nhớ gia hạn trước ngày hết hạn' : 'Tự trừ tiền đều đặn'}
    rows={[
      { kind: 'text', name: 'name', tone: 'yellow', Icon: domain ? Globe : Repeat, label: domain ? 'Tên miền' : 'Dịch vụ', value: form.name, max: 60, placeholder: domain ? 'tenban.vn' : 'Netflix, iCloud+…', ideas: form.id || domain ? undefined : SUB_IDEAS, onChange: next => patch({ name: next }) },
      !domain && { ...cycle, fold: true },
      { kind: 'pick', name: 'status', tone: 'violet', Icon: CheckCheck, label: 'Tình trạng', fold: true, items: STATES, value: form.status, onChange: (status: SubForm['status']) => patch({ status }) },
      trial && dayField('Hết dùng thử', form.trialEnd, trialEnd => patch({ trialEnd, nextRenewal: form.nextRenewal || trialEnd }), today, { name: 'trial', fold: true }),
      dayField('Gia hạn tiếp theo', form.nextRenewal, nextRenewal => patch({ nextRenewal }), today, { fold: true }),
      !!onRenew && { kind: 'link', name: 'renew', tone: 'mint', Icon: CheckCheck, label: 'Vừa gia hạn, ghi chi', value: amount ? vnd(amount) : undefined, onOpen: onRenew },
      domain && { kind: 'switch', name: 'auto', tone: 'mint', Icon: CheckCheck, label: 'Đã bật tự gia hạn', hint: 'để biết tên miền có tự trừ tiền hay phải tự trả', checked: form.autoRenew, onChange: autoRenew => patch({ autoRenew }) },
      { kind: 'page', name: 'more', tone: 'sky', Icon: Tag, label: domain ? 'Chu kỳ và chi tiết khác' : 'Danh mục và ghi chú', value: domain ? CYCLES.find(c => c.id === form.cycle)!.label : form.category, rows: [domain && { ...cycle, fold: true }, categoryField(form.category, category => patch({ category })), domain && { kind: 'text', name: 'registrar', tone: 'mint', Icon: Building2, label: 'Nhà đăng ký', value: form.registrar, max: 60, placeholder: 'Mắt Bão, PA Việt Nam…', onChange: registrar => patch({ registrar }) }, noteField(form.note, note => patch({ note }), 'tài khoản dùng chung với…')] },
    ]}
    checks={[{ bad: !name, text: domain ? 'Nhập tên miền trước khi lưu.' : 'Đặt tên dịch vụ trước khi lưu.', at: 'name' }, { bad: !amount, text: 'Nhập phí mỗi kỳ.', at: 'amount' }, { bad: trial && !form.trialEnd, text: 'Chọn ngày hết dùng thử.', at: 'trial' }, { bad: !form.nextRenewal, text: 'Chọn ngày gia hạn tiếp theo.', at: 'day' }]}
    save="Lưu đăng ký" onSave={onSave} remove={onDelete && { ask: 'Chạm vào đây để xoá đăng ký này.', run: onDelete }} />;
}

/* ---- Trả góp */
/** Khoản trả góp (mẫu 270): mỗi kỳ một ô, chạm để đánh dấu đã trả tới kỳ nào; số tiền và ngày tính ngay từ phần đang nhập. */
export function InstallmentPanel({ form, today, onChange, onSave, onDelete, onClose }: Form<InstForm>) {
  const patch = (next: Partial<InstForm>) => onChange({ ...form, error: '', ...next }), name = form.name.trim(), total = amountOf(form.total) ?? 0, n = Math.min(120, Number(form.periods) || 0), paid = Math.min(n, Number(form.paidPeriods) || 0);
  const share = amountOf(form.perPeriod) ?? (total && n ? Math.ceil(total / n) : 0), each = share + (share ? amountOf(form.fee) ?? 0 : 0), at = (k: number) => installmentDue({ dueDay: form.dueDay, startDate: form.startDate || today }, k);
  return <TicketForm title={form.id ? 'Sửa khoản trả góp' : 'Thêm khoản trả góp'} tag="Trả góp" Icon={Layers} tone="yellow" picture={linePicture({ title: form.name, income: false, category: form.category, kind: 'installment' })} onClose={onClose} error={form.error}
    lead={name || 'Mua gì trả góp?'} amount={{ label: 'Tổng tiền gốc', value: form.total, steps: BIG_STEPS, onChange: next => patch({ total: next }) }} sub={!n ? 'Chưa có số kỳ' : each ? `${n} kỳ, mỗi kỳ ${vnd(each)}` : `Chia ${n} kỳ`}
    before={<TicketPunch title={n ? `Đã trả ${paid} trên ${n} kỳ` : 'Chọn số kỳ để đánh dấu'} side={each && n ? paid < n ? `còn ${roundMoney(each * (n - paid))}` : 'đã xong' : undefined} total={n || 6} paid={paid} next={n && paid < n ? dayMonth(at(paid + 1)) : undefined} onPaid={next => patch({ paidPeriods: String(next) })} />}
    rows={[
      { kind: 'text', name: 'name', tone: 'sky', Icon: Tag, label: 'Mua gì', value: form.name, max: 60, placeholder: 'điện thoại, laptop…', ideas: form.id ? undefined : INST_IDEAS, onChange: next => patch({ name: next }) },
      { kind: 'number', name: 'periods', tone: 'yellow', Icon: Layers, label: 'Số kỳ', value: form.periods, unit: 'kỳ', most: 120, presets: [3, 6, 9, 12, 24], onChange: periods => patch({ periods, paidPeriods: String(Math.min(Number(periods) || 0, Number(form.paidPeriods) || 0)) }) },
      { kind: 'date', name: 'due', tone: 'late', Icon: CalendarDays, label: 'Ngày đóng', value: form.dueDay, onChange: dueDay => patch({ dueDay }) },
      { kind: 'pick', name: 'platform', tone: 'mint', Icon: Store, label: 'Trả qua', items: INSTALLMENT_PLATFORMS.map(id => ({ id, label: PLATFORM_LABELS[id] })), value: form.platform, onChange: (platform: InstForm['platform']) => patch({ platform }) },
      { kind: 'page', name: 'more', tone: 'violet', Icon: Percent, label: 'Lãi, phí và chi tiết khác', notes: ['Kiểm tra lại ngày và số tiền với lịch trên app trả góp.'], rows: [
        { kind: 'money', name: 'share', tone: 'yellow', Icon: Layers, label: 'Gốc mỗi kỳ', value: form.perPeriod, placeholder: total && n ? `chia đều, ${vnd(Math.ceil(total / n))}` : 'để trống: chia đều', onChange: perPeriod => patch({ perPeriod }) },
        { kind: 'money', name: 'fee', tone: 'late', Icon: Percent, label: 'Lãi, phí mỗi kỳ', value: form.fee, onChange: fee => patch({ fee }) },
        dayField('Ngày mua', form.startDate, startDate => patch({ startDate }), today, { name: 'start', side: 'past', max: today }),
        categoryField(form.category, category => patch({ category })),
        n > 0 && { kind: 'fact', name: 'span', tone: 'mint', Icon: CalendarClock, label: 'Kỳ đầu, kỳ cuối', value: `${dayMonth(at(1))} – ${longDate(at(n))}` },
      ] },
    ]}
    checks={[{ bad: !name, text: 'Ghi món đang trả góp.', at: 'name' }, { bad: !total, text: 'Nhập tổng tiền gốc.', at: 'amount' }, { bad: !n || Number(form.periods) > 120, text: 'Số kỳ từ 1 đến 120.', at: 'periods' }, { bad: !form.startDate, text: 'Chọn ngày mua hoặc ngày giải ngân.', at: 'start' }]}
    save="Lưu trả góp" onSave={onSave} remove={onDelete && { ask: 'Chạm vào đây để xoá khoản trả góp này.', run: onDelete }} />;
}

/* ---- Thẻ tín dụng */
/** Thẻ tín dụng (mẫu 269): chỉ nhận bốn số cuối. */
export function CardPanel({ form, today, onChange, onSave, onDelete, onClose }: Form<CardForm>) {
  const patch = (next: Partial<CardForm>) => onChange({ ...form, error: '', ...next }), debt = amountOf(form.debt) ?? 0, limit = amountOf(form.limit) ?? 0, over = limit > 0 && debt > limit;
  return <TicketForm title={form.id ? 'Sửa thẻ' : 'Thêm thẻ tín dụng'} tag="Thẻ tín dụng" Icon={CreditCard} tone="yellow" picture="card" onClose={onClose} error={form.error}
    lead={form.bank.trim() ? `Đang nợ ${form.bank.trim()}` : 'Đang nợ thẻ'} amount={{ label: 'Dư nợ hiện tại', value: form.debt, onChange: next => patch({ debt: next }) }} bad={over}
    sub={over ? `Vượt hạn mức ${roundMoney(debt - limit)}` : limit ? `Dùng ${Math.round(debt / limit * 100)}% của ${roundMoney(limit)}` : debt ? `Hạn trả ${whenOf(nextDueDay(form.dueDay, today), today)}` : 'Chưa dùng thì để trống'}
    rows={[
      { kind: 'text', name: 'bank', tone: 'mint', Icon: Landmark, label: 'Ngân hàng', value: form.bank, max: 60, placeholder: 'Vietcombank…', onChange: bank => patch({ bank }) },
      { kind: 'text', name: 'last4', tone: 'sky', Icon: CreditCard, label: '4 số cuối', value: form.last4, max: 4, keys: 'numeric', placeholder: '1234', onChange: text => patch({ last4: text.replace(/\D/g, '').slice(0, 4) }) },
      { kind: 'date', name: 'statement', tone: 'violet', Icon: ReceiptText, label: 'Chốt sao kê', fold: true, last: 28, value: form.statementDay, onChange: statementDay => patch({ statementDay }) },
      { kind: 'date', name: 'due', tone: 'late', Icon: CalendarDays, label: 'Hạn trả', fold: true, last: 28, value: form.dueDay, onChange: dueDay => patch({ dueDay }) },
      { kind: 'money', name: 'limit', tone: 'yellow', Icon: Target, label: 'Hạn mức', value: form.limit, onChange: next => patch({ limit: next }) },
      noteField(form.note, note => patch({ note }), 'thẻ chính, hoàn tiền siêu thị…'),
      form.payments.length > 0 && { kind: 'page', name: 'paid', tone: 'mint', Icon: History, label: 'Các lần trả', value: `${form.payments.length} lần`, notes: ['Gỡ một lần thì số tiền ấy cộng lại vào dư nợ. Bấm Lưu thẻ mới thay đổi.'], body: <TicketFound label="Các lần trả" items={form.payments.slice(0, 12).map((p, k) => ({ key: p.day + k, title: vnd(p.amount), detail: longDate(p.day), acts: [{ label: 'Gỡ', aria: `Gỡ lần trả ${vnd(p.amount)} ngày ${longDate(p.day)}`, onClick: () => patch({ payments: form.payments.filter((_, i) => i !== k), debt: String((amountOf(form.debt) ?? 0) + p.amount) }) }] }))} /> },
    ]}
    checks={[{ bad: !form.bank.trim(), text: 'Nhập tên ngân hàng.', at: 'bank' }, { bad: !/^\d{4}$/.test(form.last4), text: 'Nhập đúng 4 số cuối của thẻ.', at: 'last4' }, { bad: !limit, text: 'Nhập hạn mức thẻ.', at: 'limit' }, { bad: form.debt.trim() !== '' && amountOf(form.debt) === null, text: 'Chưa đọc được số dư nợ.', at: 'amount' }]}
    save="Lưu thẻ" onSave={onSave} remove={onDelete && { ask: 'Chạm vào đây để xoá thẻ này.', run: onDelete }} />;
}
/** Vừa trả thẻ (mẫu 266): thanh cho thấy còn nợ bao nhiêu sau lần này. */
export function CardPayPanel({ view, error, onSave, onClose }: { view: CardView; error: string; onSave: (amount: string, asExpense: boolean) => void; onClose: () => void }) {
  const { card, lastPayment } = view, [value, setValue] = useState(String(card.debt)), [asExpense, setAsExpense] = useState(false), amount = amountOf(value) ?? 0;
  return <TicketForm title={`Trả thẻ ${cardLabel(card)}`} tag="Trả thẻ" Icon={CreditCard} tone="blue" picture="card" onClose={onClose} error={error}
    lead={cardLabel(card)} amount={{ label: 'Số tiền vừa trả', value, onChange: setValue, max: card.debt }} sub={amount >= card.debt ? 'Thẻ sẽ sạch nợ' : `Sẽ còn nợ ${vnd(card.debt - amount)}`}
    before={<><TicketSums value={value} onPick={setValue} items={[{ label: 'Trả hết', sum: card.debt }, ...half(card.debt), ...last(lastPayment, card.debt)]} /><TicketGoal before={0} change={amount} target={card.debt} what="trả được của" left="còn" done="Trả xong" /></>}
    rows={[{ kind: 'switch', name: 'expense', tone: 'sky', Icon: NotebookPen, label: 'Ghi vào Thu chi', checked: asExpense, onChange: setAsExpense }]}
    notes={[asExpense ? 'Lần trả này thành một khoản chi mục Hóa đơn hôm nay.' : 'Đã ghi từng món lúc quẹt thẻ thì để tắt, tránh tính chi hai lần.']}
    checks={[{ bad: !amount, text: 'Nhập số tiền vừa trả.', at: 'amount' }, { bad: amount > card.debt, text: `Thẻ chỉ còn nợ ${vnd(card.debt)}.`, at: 'amount' }]} save="Ghi đã trả" onSave={() => onSave(value, asExpense)} />;
}

/* ---- Nợ và cho vay */
/** Trả bớt nợ, hoặc nhận lại tiền cho mượn (mẫu 266). */
export function DebtPayPanel({ view, today, onSave, onClose }: { view: DebtView; today: string; onSave: (amount: number, day: string) => void; onClose: () => void }) {
  const { debt, paid, remaining } = view, owe = debt.kind === 'owe', [value, setValue] = useState(''), [day, setDay] = useState(today), amount = amountOf(value) ?? 0;
  return <TicketForm title={owe ? 'Ghi một lần trả' : 'Ghi một lần nhận lại'} tag={owe ? 'Trả nợ' : 'Nhận lại'} Icon={HandCoins} tone={owe ? 'blue' : 'green'} picture="friends" onClose={onClose}
    lead={debt.counterparty ? `${owe ? 'Trả' : 'Nhận từ'} ${debt.counterparty}` : debt.title} amount={{ label: owe ? 'Số tiền trả' : 'Số tiền nhận lại', value, onChange: setValue, max: remaining, steps: [50_000, 100_000, 500_000, 1_000_000] }}
    sub={amount >= remaining ? (owe ? 'Trả xong khoản này' : 'Nhận đủ khoản này') : `${amount ? 'Sẽ còn' : 'Đang còn'} ${owe ? 'nợ ' : ''}${vnd(remaining - amount)}`}
    before={<><TicketSums value={value} onPick={setValue} items={[{ label: owe ? 'Trả hết' : 'Nhận đủ', sum: remaining }, ...half(remaining), ...last(debt.payments.at(-1), remaining)]} /><TicketGoal before={paid} change={amount} target={debt.total} what={owe ? 'đã trả của' : 'đã nhận của'} left="còn" done={owe ? 'Trả xong' : 'Nhận đủ'} /></>}
    rows={[dayField(owe ? 'Ngày trả' : 'Ngày nhận', day, next => setDay(next || today), today, { side: 'past', max: today })]}
    notes={[owe ? 'Không thành khoản chi mới trong Thu chi, vì món tiền ấy đã chi hoặc đã vay từ trước.' : 'Nhận lại tiền cho mượn không tính là thu nhập mới.']}
    checks={[{ bad: !amount, text: 'Nhập số tiền trước khi lưu.', at: 'amount' }, { bad: amount > remaining, text: `Khoản này chỉ còn ${vnd(remaining)}.`, at: 'amount' }]} save={owe ? 'Ghi đã trả' : 'Ghi đã nhận'} onSave={() => onSave(amount, day)} />;
}
/** Khoản mình nợ hoặc cho vay (mẫu 269). Chạm nhãn để đổi chiều. */
export function DebtPanel({ form, today, onChange, onSave, onDelete, onClose }: Form<DebtForm>) {
  const patch = (next: Partial<DebtForm>) => onChange({ ...form, error: '', ...next }), owe = form.kind === 'owe', title = form.title.trim(), total = amountOf(form.total);
  return <TicketForm title={form.id ? 'Sửa khoản' : owe ? 'Khoản mình nợ' : 'Khoản cho vay'} tag={owe ? 'Mình nợ' : 'Cho vay'} Icon={HandCoins} tone="yellow" picture={owe ? 'wallet' : 'friends'} onClose={onClose} error={form.error}
    swap={{ label: owe ? 'chạm để đổi sang cho vay' : 'chạm để đổi sang mình nợ', onSwap: () => patch({ kind: owe ? 'lent' : 'owe' }) }}
    lead={title || (owe ? 'Nợ ai, việc gì?' : 'Ai mượn, việc gì?')} amount={{ label: 'Tổng số tiền', value: form.total, steps: BIG_STEPS, onChange: next => patch({ total: next }) }} sub={form.dueDate ? `Hẹn trả ${dayMonth(form.dueDate)}, ${whenOf(form.dueDate, today)}` : 'Chưa hẹn ngày trả'}
    rows={[
      { kind: 'text', name: 'title', tone: 'yellow', Icon: Tag, label: 'Tên khoản', value: form.title, max: 80, placeholder: owe ? 'vay mua xe, tiền nhà…' : 'cho bạn mượn tiền nhà…', onChange: next => patch({ title: next }) },
      { kind: 'text', name: 'who', tone: 'sky', Icon: UserRound, label: owe ? 'Nợ ai' : 'Ai mượn', value: form.counterparty, max: 60, placeholder: 'tên người, nơi vay', onChange: counterparty => patch({ counterparty }) },
      dayField('Hẹn trả', form.dueDate, dueDate => patch({ dueDate }), today, { fold: true, optional: true, empty: 'Chưa hẹn' }),
      !form.id && { kind: 'money', name: 'before', tone: 'mint', Icon: CheckCheck, label: owe ? 'Đã trả được' : 'Đã nhận lại', value: form.paidBefore, onChange: paidBefore => patch({ paidBefore }) },
      owe && { kind: 'text', name: 'rate', tone: 'violet', Icon: Percent, label: 'Lãi suất', value: form.rate, max: 6, keys: 'decimal', unit: '%/năm', placeholder: 'không lãi thì để trống', onChange: rate => patch({ rate }) },
      noteField(form.note, note => patch({ note }), 'chuyển khoản, giấy vay…'),
      !!form.id && form.payments.length > 0 && { kind: 'page', name: 'paid', tone: 'mint', Icon: History, label: `Các lần đã ${owe ? 'trả' : 'nhận'}`, value: `${form.payments.length} lần`, notes: ['Gỡ rồi bấm Lưu khoản thì mới thay đổi.'],
        body: <TicketFound label={`Các lần đã ${owe ? 'trả' : 'nhận'}`} items={form.payments.map((row, index) => ({ key: row.day + index, title: vnd(row.amount), detail: longDate(row.day), acts: [{ label: 'Gỡ', aria: `Gỡ lần ${vnd(row.amount)} ngày ${longDate(row.day)}`, onClick: () => patch({ payments: form.payments.filter((_, i) => i !== index) }) }] }))} /> },
    ]}
    checks={[{ bad: !title, text: 'Đặt tên khoản trước khi lưu.', at: 'title' }, { bad: !total, text: 'Nhập tổng số tiền.', at: 'amount' }]}
    save="Lưu khoản" onSave={onSave} remove={onDelete && { ask: 'Chạm vào đây để xoá khoản này.', run: onDelete }} />;
}

/* ---- Hũ tiết kiệm */
/** Bỏ vào hoặc lấy ra khỏi một hũ (mẫu 266). Chạm nhãn để đổi chiều. */
export function JarMovePanel({ view, start, today, onSave, onClose }: { view: JarView; start: 'in' | 'out'; today: string; onSave: (amount: number, dir: 'in' | 'out') => void; onClose: () => void }) {
  const { jar, left, perMonth } = view, [out, setOut] = useState(start === 'out'), [value, setValue] = useState(''), amount = amountOf(value) ?? 0, after = Math.max(0, jar.saved + (out ? -amount : amount));
  const quick = out ? [{ label: 'Lấy hết', sum: jar.saved }, ...half(jar.saved)] : [...(perMonth ? [{ label: 'Phần tháng này', sum: perMonth }] : []), ...(left > 0 && left !== perMonth ? [{ label: 'Cho đủ hũ', sum: left }] : [])];
  return <TicketForm title={out ? `Lấy ra từ ${jar.name}` : `Bỏ vào ${jar.name}`} tag={out ? 'Lấy ra' : 'Bỏ vào hũ'} Icon={out ? ArrowUpRight : PiggyBank} tone={out ? 'blue' : 'green'} picture={wordPicture(jar.name) ?? 'savings'} onClose={onClose}
    swap={jar.saved > 0 ? { label: out ? 'chạm để bỏ vào hũ' : 'chạm để lấy ra', onSwap: () => { setOut(!out); setValue(''); } } : undefined}
    lead={out ? `Lấy từ ${jar.name}` : jar.name} amount={{ label: out ? 'Số tiền lấy ra' : 'Số tiền bỏ vào', value, onChange: setValue, max: out ? jar.saved : undefined }} sub={amount ? `Hũ sẽ ${out ? 'còn' : 'có'} ${vnd(after)}` : `Hũ đang có ${vnd(jar.saved)}`}
    before={<><TicketSums value={value} onPick={setValue} items={quick} /><TicketGoal before={jar.saved} change={out ? -amount : amount} target={jar.target} /></>}
    rows={[{ kind: 'fact', name: 'after', tone: 'mint', Icon: PiggyBank, label: amount ? 'Trong hũ sau lần này' : 'Trong hũ', value: vnd(after) }, !!jar.deadline && { kind: 'fact', name: 'day', tone: 'late', Icon: CalendarDays, label: 'Muốn đủ trước', value: `${longDate(jar.deadline)}, ${whenOf(jar.deadline, today)}` }]}
    checks={[{ bad: !amount, text: 'Nhập số tiền trước khi lưu.', at: 'amount' }, { bad: out && amount > jar.saved, text: `Hũ chỉ còn ${vnd(jar.saved)}.`, at: 'amount' }]} save={out ? 'Lấy ra khỏi hũ' : 'Bỏ vào hũ'} onSave={() => onSave(amount, out ? 'out' : 'in')} />;
}
/** Hũ mới hoặc sửa hũ (mẫu 271): bậc thang cho thấy cuối mỗi tháng cần có bao nhiêu. */
export function JarPanel({ form, today, onChange, onSave, onDelete, onClose }: Form<JarForm>) {
  const patch = (next: Partial<JarForm>) => onChange({ ...form, error: '', ...next }), name = form.name.trim(), target = amountOf(form.target) ?? 0, saved = amountOf(form.saved) ?? 0, left = target - saved;
  const months = form.deadline > today ? Math.max(1, Math.round(daysBetween(today, form.deadline) / 30)) : null, marks = [1, 3, 6].map(n => { const day = monthEnd(today, n); return { day, top: `${n} tháng nữa`, text: dayMonth(day) }; });
  const rows: TicketRows = [
    { kind: 'text', name: 'name', tone: 'yellow', Icon: Tag, label: 'Để dành cho', value: form.name, max: 60, placeholder: 'đi Đà Lạt, laptop mới…', onChange: next => patch({ name: next }) },
    dayField('Đủ trước ngày', form.deadline, deadline => patch({ deadline }), today, { optional: true, min: today, marks, empty: 'Chưa hẹn' }),
    { kind: 'money', name: 'saved', tone: 'mint', Icon: PiggyBank, label: 'Đang có', value: form.saved, onChange: next => patch({ saved: next }) },
    noteField(form.note, note => patch({ note }), 'cất ở đâu, dùng khi nào…'),
  ];
  return <TicketForm title={form.id ? 'Sửa hũ' : 'Hũ mới'} tag={form.id ? 'Sửa hũ' : 'Hũ mới'} Icon={Target} tone="green" picture={wordPicture(form.name) ?? 'savings'} onClose={onClose} error={form.error}
    lead={name || 'Để dành cho việc gì?'} amount={{ label: 'Mục tiêu', value: form.target, steps: BIG_STEPS, onChange: next => patch({ target: next }) }}
    sub={!target ? 'Nhập số tiền cần để dành' : left <= 0 ? 'Hũ đã đủ mục tiêu này' : months ? `Mỗi tháng ${vnd(Math.ceil(left / months))} là kịp` : `Còn thiếu ${vnd(left)}`}
    before={<>{!form.id && <TicketChips label="Để dành cho việc gì" items={JAR_IDEAS.map(c => ({ key: c.id, label: c.label, picture: c.picture, data: c.id }))} picked={JAR_IDEAS.some(c => c.id === name) ? name : null} onPick={item => patch({ name: item.data === name ? '' : item.data })} />}<TicketStairs steps={savingSteps(saved, target, months, form.deadline.slice(0, 7))} /></>}
    rows={rows}
    checks={[{ bad: !name, text: 'Đặt tên hũ trước khi lưu.', at: 'name' }, { bad: !target, text: 'Nhập số tiền mục tiêu.', at: 'amount' }]}
    save="Lưu hũ" onSave={onSave} remove={onDelete && { ask: 'Chạm vào đây để xoá hũ này.', run: onDelete }} />;
}
