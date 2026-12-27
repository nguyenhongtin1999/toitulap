'use client';
// Ví · Bảng tấm vé của Tiết kiệm và Tài sản (mẫu 266, 267, 269, 270, 271, 277): thử thách 52 tuần, mua món lớn, tài sản, đầu tư, hưu trí.
// Bảng chỉ gom phần người dùng nhập; kiểm tra và lưu vẫn ở saving-wealth.tsx.
import { useState } from 'react';
import { ArrowUpRight, BadgeCheck, CalendarClock, CalendarDays, CheckCheck, ChartNoAxesColumn, Coins, FileText, History, Hourglass, Landmark, Layers, Percent, PiggyBank, ShieldCheck, ShoppingBag, Tag, Target, TrendingDown, TrendingUp, Undo2, UserRound, Wallet } from 'lucide-react';
import { TicketChips } from './wallet-ticket';
import { TicketFound, TicketGoal, TicketPunch, TicketStairs, TicketSums } from './wallet-ticket-parts';
import { TicketForm, categoryField, dayField, figureOf, ideas, noteField } from './wallet-ticket-form';
import { ASSET_KINDS, INVEST_KINDS, type Asset, type Challenge52, type Expense, type Investment, type RetireProfile, type SavingsJar } from '../lib/life-spaces';
import { ASSET_LABELS, INVEST_LABELS, RETIRE_DEFAULT_AGE, c52Target, mondayOf, retirementPlan, weekAmount } from '../lib/money-more';
import type { PurchaseView } from '../lib/money-plans';
import { amountOf, shiftMonth, vnd } from '../lib/ledger';
import { dueMark } from '../lib/wallet-due';
import { monthEnd, savingSteps } from '../lib/wallet-panel';
import { compactMoney, dayMonth, dayName, daysUntil, roundMoney } from '../lib/wallet-widget';
import { wordPicture, type PictureId } from '../lib/wallet-picture';

const BIG_STEPS = [100_000, 500_000, 1_000_000, 5_000_000] as const, WEALTH_STEPS = [500_000, 1_000_000, 5_000_000, 10_000_000] as const;
const pct = (n: number) => String(n).replace('.', ',') + '%', digits = (text: string, most: number) => text.replace(/\D/g, '').slice(0, most);
/** Cùng ngày của `n` tháng sau; tháng ngắn hơn thì lấy ngày cuối tháng. */
const addMonthsTo = (day: string, n: number) => { const last = monthEnd(day, n), same = last.slice(0, 8) + day.slice(8); return same < last ? same : last; };

/* ---- Thử thách 52 tuần */
export type C52Form = { /** Thử thách đang chạy muốn sửa lại; `marked`: số tuần đã đánh dấu. */ id: string | null; marked: number; base: string; mode: Challenge52['mode']; jarId: string; auto: boolean; error: string };
/** Bắt đầu thử thách (mẫu 270): đủ 52 ô, mỗi ô là số tiền của tuần ấy. Đang chạy thì sửa được hũ gắn cùng; mức tiền và thứ tự chỉ đổi khi chưa bỏ tuần nào, để số đã bỏ không sai đi. */
export function C52Panel({ form, today, start, jars, onChange, onSave, onDelete, onClose }: { form: C52Form; today: string; /** Ngày bắt đầu của thử thách đang chạy. */ start?: string; jars: readonly { id: string; jar: SavingsJar }[]; onChange: (form: C52Form) => void; onSave: () => void; onDelete?: () => void; onClose: () => void }) {
  const fixed = form.marked > 0, order = [{ id: 'asc', label: 'Tăng dần', note: 'dễ lúc đầu' }, { id: 'desc', label: 'Giảm dần', note: 'nhẹ dịp cuối năm' }];
  const patch = (next: Partial<C52Form>) => onChange({ ...form, error: '', ...next }), base = amountOf(form.base) ?? 0, monday = start ?? mondayOf(today), of = (week: number) => weekAmount({ mode: form.mode, base }, week);
  return <TicketForm title={form.id ? 'Sửa thử thách 52 tuần' : 'Thử thách 52 tuần'} tag="52 tuần" Icon={Layers} tone="yellow" picture="savings" onClose={onClose} error={form.error}
    lead="Tuần nhỏ nhất bỏ" amount={fixed ? undefined : { label: 'Tuần nhỏ nhất bỏ', value: form.base, max: 10_000_000, steps: [1_000, 5_000, 10_000, 50_000], onChange: next => patch({ base: next }) }} figure={fixed ? figureOf(base) : undefined} sub={base ? `Sau 52 tuần có ${vnd(c52Target(base))}` : 'Mỗi tuần bỏ một khoản, cuối năm nhìn lại'}
    before={!form.id && <TicketPunch title={base ? `Tuần đầu ${compactMoney(of(1)).join('')}, tuần cuối ${compactMoney(of(52)).join('')}` : 'Mỗi ô là một tuần'} total={52} unit="Tuần" notes={Array.from({ length: 52 }, (_, i) => base ? compactMoney(of(i + 1)).join('') : String(i + 1))} />}
    rows={[
      fixed ? { kind: 'fact', name: 'mode', tone: 'yellow', Icon: ChartNoAxesColumn, label: 'Thứ tự', value: order.find(o => o.id === form.mode)!.label } : { kind: 'pick', name: 'mode', tone: 'yellow', Icon: ChartNoAxesColumn, label: 'Thứ tự', items: order, value: form.mode, onChange: (mode: C52Form['mode']) => patch({ mode }) },
      jars.length > 0 && { kind: 'pick', name: 'jar', tone: 'mint', Icon: PiggyBank, label: 'Gắn với hũ', items: [{ id: '', label: 'Không gắn' }, ...jars.map(j => ({ id: j.id, label: j.jar.name, note: `đang có ${roundMoney(j.jar.saved)}` }))], value: form.jarId, onChange: jarId => patch({ jarId }) },
      form.jarId !== '' && { kind: 'switch', name: 'auto', tone: 'sky', Icon: CheckCheck, label: 'Tự cộng vào hũ', hint: 'đánh dấu tuần nào thì cộng tuần đó', checked: form.auto, onChange: auto => patch({ auto }) },
      { kind: 'fact', name: 'start', tone: 'late', Icon: CalendarDays, label: 'Bắt đầu tính từ', value: dayName(monday) },
    ]}
    notes={[!jars.length && 'Chưa có hũ nào. Tạo hũ ở trang Quỹ nếu muốn gắn.', fixed && `Đã bỏ ${form.marked} tuần nên mức tiền giữ nguyên. Đổi hũ thì các tuần sau vào hũ mới, tiền đã cộng vẫn ở hũ cũ.`]}
    checks={[{ bad: base < 1000 || base > 10_000_000, text: 'Số tiền tuần nhỏ nhất từ 1.000 đến 10 triệu.', at: 'amount' }]} save={form.id ? 'Lưu thay đổi' : 'Bắt đầu tuần này'} onSave={onSave} remove={onDelete && { ask: 'Chạm vào đây để xoá thử thách này.', run: onDelete }} />;
}

/* ---- Mua món lớn */
export type BuyForm = { id: string | null; name: string; target: string; monthly: string; startDate: string; note: string; saved: string; /** Các lần đã góp, đã rút. */ adds: PurchaseView['p']['adds']; /** Ngày đã mua, khi sửa một món đã mua. */ boughtDay: string | null; error: string };
const BUY_IDEAS = ideas([['Laptop', 'desk'], ['Điện thoại', 'phone'], ['Xe máy', 'scooter'], ['Tủ lạnh', 'home'], ['Máy giặt', 'laundry'], ['Du lịch', 'trip']]);
/** Kế hoạch mua món lớn (mẫu 271): bậc thang cho thấy với mức để dành này thì tháng nào đủ. */
export function BuyPlanPanel({ form, today, onTake, onReopen, onChange, onSave, onDelete, onClose }: { form: BuyForm; today: string; /** Mở bảng rút bớt phần đã góp. */ onTake?: () => void; /** Lỡ đánh dấu đã mua: đưa món về lại danh sách để dành. */ onReopen?: () => void; onChange: (form: BuyForm) => void; onSave: () => void; onDelete?: () => void; onClose: () => void }) {
  const patch = (next: Partial<BuyForm>) => onChange({ ...form, error: '', ...next }), name = form.name.trim(), target = amountOf(form.target) ?? 0, monthly = amountOf(form.monthly) ?? 0, have = form.adds.reduce((n, a) => n + a.amount, 0), saved = form.id ? have : amountOf(form.saved) ?? 0, bought = form.boughtDay;
  const months = target && monthly ? Math.max(0, Math.ceil((target - saved) / monthly)) : null;
  return <TicketForm title={bought ? 'Sửa món đã mua' : form.id ? 'Sửa kế hoạch' : 'Kế hoạch mua món lớn'} tag={bought ? 'Đã mua' : form.id ? 'Sửa kế hoạch' : 'Mua món lớn'} Icon={ShoppingBag} tone="green" picture={wordPicture(form.name) ?? 'shopping'} onClose={onClose} error={form.error}
    lead={name || 'Muốn mua món gì?'} amount={{ label: 'Giá mục tiêu', value: form.target, steps: BIG_STEPS, onChange: next => patch({ target: next }) }} sub={bought ? `Đã mua ${dayName(bought)}` : !target ? 'Để dành trước, khỏi trả góp' : months === null ? `Còn thiếu ${vnd(Math.max(0, target - saved))}` : months === 0 ? (form.id ? 'Đã đủ tiền, mua khi sẵn sàng' : 'Đã đủ tiền ngay từ đầu') : `Khoảng ${months} tháng nữa là đủ`}
    before={<>{!form.id && <TicketChips label="Muốn mua món gì" items={BUY_IDEAS.map(c => ({ key: c.id, label: c.label, picture: c.picture, data: c.id }))} picked={BUY_IDEAS.some(c => c.id === name) ? name : null} onPick={item => patch({ name: item.data === name ? '' : item.data })} />}{bought || target > 0 && saved >= target ? <TicketGoal before={saved} change={0} target={target || null} what="giá" done={bought ? 'Đã mua' : 'Đủ mua rồi'} /> : <TicketStairs steps={savingSteps(saved, target, months || null, months ? shiftMonth(today.slice(0, 7), months) : '')} />}</>}
    rows={[
      { kind: 'text', name: 'name', tone: 'yellow', Icon: Tag, label: bought ? 'Món đã mua' : 'Món muốn mua', value: form.name, max: 80, placeholder: 'laptop, xe máy…', onChange: next => patch({ name: next }) },
      !bought && { kind: 'money', name: 'monthly', tone: 'mint', Icon: CalendarClock, label: 'Mỗi tháng để dành', value: form.monthly, onChange: next => patch({ monthly: next }) },
      bought && dayField('Ngày mua', bought, day => patch({ boughtDay: day || today }), today, { name: 'bought', side: 'past', max: today }),
      form.id ? have > 0 && onTake ? { kind: 'link', name: 'have', tone: 'sky', Icon: PiggyBank, label: 'Đã góp, chạm để rút', value: vnd(have), onOpen: onTake } : { kind: 'fact', name: 'have', tone: 'sky', Icon: PiggyBank, label: 'Đã góp được', value: vnd(have) } : { kind: 'money', name: 'saved', tone: 'sky', Icon: PiggyBank, label: 'Đã có sẵn', value: form.saved, onChange: next => patch({ saved: next }) },
      { kind: 'page', name: 'more', tone: 'violet', Icon: FileText, label: 'Ngày bắt đầu, ghi chú', rows: [dayField('Bắt đầu từ', form.startDate, startDate => patch({ startDate: startDate || today }), today, { side: form.startDate < today ? 'past' : 'next' }), noteField(form.note, note => patch({ note }), 'mẫu, nơi mua, lý do…', { max: 300 })] },
      form.adds.length > 0 && { kind: 'page', name: 'adds', tone: 'yellow', Icon: History, label: 'Các lần góp, rút', value: `${form.adds.length} lần`, notes: ['Gỡ rồi bấm Lưu kế hoạch thì mới thay đổi.'], body: <TicketFound label="Các lần góp, rút" items={form.adds.slice(0, 20).map((a, index) => ({ key: a.day + index, title: `${a.amount < 0 ? 'Rút' : 'Góp'} ${vnd(Math.abs(a.amount))}`, detail: `${dayMonth(a.day)}/${a.day.slice(0, 4)}`, acts: [{ label: 'Gỡ', aria: `Gỡ lần ${a.amount < 0 ? 'rút' : 'góp'} ${vnd(Math.abs(a.amount))} ngày ${dayMonth(a.day)}`, onClick: () => patch({ adds: form.adds.filter((_, i) => i !== index) }) }] }))} /> },
      !!onReopen && { kind: 'link', name: 'reopen', tone: 'late', Icon: Undo2, label: 'Chưa mua, để dành tiếp', onOpen: onReopen },
    ]}
    checks={[{ bad: !name, text: 'Ghi món muốn mua.', at: 'name' }, { bad: !!form.id && have < 0, text: 'Đã rút nhiều hơn số đã góp. Gỡ bớt lần rút.', at: 'adds' }, { bad: !target, text: 'Nhập giá mục tiêu.', at: 'amount' }, { bad: !monthly, text: 'Nhập số tiền để dành mỗi tháng.', at: 'monthly' }, { bad: !form.id && saved > target * 2, text: 'Số tiền đã có lớn hơn giá món nhiều quá, xem lại nhé.', at: 'saved' }]}
    save={bought ? 'Lưu thay đổi' : 'Lưu kế hoạch'} onSave={onSave} remove={onDelete && { ask: bought ? 'Chạm vào đây để xoá món này.' : 'Chạm vào đây để xoá kế hoạch này.', run: onDelete }} />;
}
/** Góp thêm hoặc rút bớt (mẫu 266). Chạm nhãn để đổi chiều. */
export function BuyMovePanel({ view, start, startOut, error, onSave, onClose }: { view: PurchaseView; start: string; startOut: boolean; error: string; onSave: (amount: string, out: boolean) => void; onClose: () => void }) {
  const { p, saved, left } = view, [out, setOut] = useState(startOut), [value, setValue] = useState(start), amount = amountOf(value) ?? 0, after = Math.max(0, saved + (out ? -amount : amount)), month = Math.min(p.monthly, left);
  const quick = out ? [{ label: 'Rút hết', sum: saved }, ...(saved >= 2000 ? [{ label: 'Một nửa', sum: Math.ceil(saved / 2000) * 1000 }] : [])] : [...(month > 0 ? [{ label: 'Phần tháng này', sum: month }] : []), ...(left > 0 && left !== month ? [{ label: 'Cho đủ', sum: left }] : [])];
  return <TicketForm title={out ? `Rút bớt từ ${p.name}` : `Góp thêm cho ${p.name}`} tag={out ? 'Rút bớt' : 'Góp thêm'} Icon={out ? ArrowUpRight : PiggyBank} tone={out ? 'blue' : 'green'} picture={wordPicture(p.name) ?? 'shopping'} onClose={onClose} error={error}
    swap={saved > 0 ? { label: out ? 'chạm để góp thêm' : 'chạm để rút bớt', onSwap: () => { setOut(!out); setValue(out ? String(month || '') : ''); } } : undefined}
    lead={out ? `Rút từ ${p.name}` : `Góp cho ${p.name}`} amount={{ label: out ? 'Số tiền rút' : 'Số tiền góp', value, onChange: setValue, max: out ? saved : undefined }} sub={amount ? `Kế hoạch sẽ ${out ? 'còn' : 'có'} ${vnd(after)}` : `Đang có ${vnd(saved)}`}
    before={<><TicketSums value={value} onPick={setValue} items={quick} /><TicketGoal before={saved} change={out ? -amount : amount} target={p.target} what="giá" done="Đủ mua rồi" /></>}
    rows={[{ kind: 'fact', name: 'after', tone: 'mint', Icon: PiggyBank, label: amount ? 'Để dành được sau lần này' : 'Để dành được', value: vnd(after) }]}
    notes={[out ? 'Ghi khi bạn dùng tạm tiền này vào việc khác.' : 'Chỉ ghi trong kế hoạch, không đổi số liệu ở Thu chi.']}
    checks={[{ bad: !amount, text: 'Nhập số tiền trước khi lưu.', at: 'amount' }, { bad: out && amount > saved, text: `Chỉ rút được tối đa ${vnd(saved)}.`, at: 'amount' }]} save={out ? 'Rút khỏi kế hoạch' : 'Góp vào kế hoạch'} onSave={() => onSave(value, out)} />;
}
/** Hỏi lại khi đủ tiền (mẫu 277): nói rõ sẽ ghi gì vào sổ, hoặc chỉ đánh dấu đã mua. */
export function BoughtPanel({ view, today, spentIn, onSave, onClose }: { view: PurchaseView; today: string; /** Đã chi trong tháng của ngày ấy. */ spentIn: (day: string) => number; onSave: (as: { day: string; expense: { amount: number; category: Expense['category'] } | null }) => void; onClose: () => void }) {
  const { p, saved } = view, [value, setValue] = useState(String(p.target)), [day, setDay] = useState(today), [category, setCategory] = useState<Expense['category']>('Mua sắm'), amount = amountOf(value) ?? 0, months = Math.round(daysUntil(p.startDate, today) / 30);
  return <TicketForm title={`Đã mua ${p.name}?`} tag="Đủ tiền rồi" Icon={BadgeCheck} tone="green" className="wt-ask" picture={wordPicture(p.name) ?? 'shopping'} onClose={onClose}
    big={`Đã mua ${p.name} chưa?`} sub={months > 0 ? `Để dành đủ sau ${months} tháng` : 'Để dành đủ rồi mới mua, làm tốt lắm'}
    rows={[
      { kind: 'fact', name: 'saved', tone: 'mint', Icon: PiggyBank, label: 'Đã để dành', value: vnd(saved) },
      { kind: 'money', name: 'price', tone: 'yellow', Icon: Tag, label: 'Giá thật', value, onChange: setValue },
      categoryField(category, setCategory),
      dayField('Ngày mua', day, next => setDay(next || today), today, { side: 'past', max: today }),
      { kind: 'fact', name: 'month', tone: 'sky', Icon: TrendingDown, label: `Tháng ${Number(day.slice(5, 7))} sẽ chi`, value: vnd(spentIn(day) + amount) },
    ]}
    notes={['Đã ghi khoản này ở Thu chi rồi thì chọn Đánh dấu, tránh tính hai lần.']} checks={[{ bad: !amount, text: 'Nhập giá thật đã trả.', at: 'price' }]}
    save={amount ? `Ghi chi ${roundMoney(amount)}` : 'Ghi vào sổ'} onSave={() => onSave({ day, expense: { amount, category } })} side={{ label: 'Đánh dấu', Icon: CheckCheck, aria: 'Chỉ đánh dấu đã mua, không ghi khoản chi', onClick: () => onSave({ day, expense: null }) }} />;
}

/* ---- Tài sản và đầu tư */
export type AssetForm = { id: string | null; name: string; kind: Asset['kind']; amount: string; note: string; error: string };
export const ASSET_PICTURES: Record<Asset['kind'], PictureId> = { cash: 'pay', bank: 'savings', gold: 'wallet', vehicle: 'scooter', property: 'home', other: 'boxes' };
export const INVEST_PICTURES: Record<Investment['kind'], PictureId> = { savings: 'bank', gold: 'wallet', stocks: 'goals', fund: 'pay', other: 'files' };
const NAME_OF: Partial<Record<Asset['kind'], string>> = { cash: 'tiền mặt ở nhà…', bank: 'tài khoản Vietcombank…', gold: 'vàng nhẫn 2 chỉ…', vehicle: 'xe Vision 2023…', property: 'đất ở quê…' };
/** Tài sản tự ghi (mẫu 269). */
export function AssetPanel({ form, before, onChange, onSave, onDelete, onClose }: { form: AssetForm; /** Giá trị đang lưu, khi sửa. */ before: number | null; onChange: (form: AssetForm) => void; onSave: () => void; onDelete?: () => void; onClose: () => void }) {
  const patch = (next: Partial<AssetForm>) => onChange({ ...form, error: '', ...next }), name = form.name.trim(), amount = amountOf(form.amount), gap = before !== null && amount !== null ? amount - before : 0;
  return <TicketForm title={form.id ? 'Sửa tài sản' : 'Thêm tài sản'} tag="Tài sản" Icon={Landmark} tone="yellow" picture={ASSET_PICTURES[form.kind]} onClose={onClose} error={form.error}
    lead={name || 'Tài sản gì?'} amount={{ label: 'Giá trị ước tính', value: form.amount, steps: WEALTH_STEPS, onChange: next => patch({ amount: next }) }} sub={gap ? `${gap > 0 ? 'Tăng' : 'Giảm'} ${vnd(Math.abs(gap))} so với đang ghi` : 'Bạn tự ước tính, đổi thì sửa lại'}
    rows={[
      { kind: 'pick', name: 'kind', tone: 'mint', Icon: Layers, label: 'Loại', fold: true, items: ASSET_KINDS.map(id => ({ id, label: id === 'bank' ? 'Ngân hàng' : ASSET_LABELS[id], picture: ASSET_PICTURES[id] })), value: form.kind, onChange: (kind: Asset['kind']) => patch({ kind }) },
      { kind: 'text', name: 'name', tone: 'yellow', Icon: Tag, label: 'Tên', value: form.name, max: 60, placeholder: NAME_OF[form.kind] ?? 'đồ sưu tầm…', onChange: next => patch({ name: next }) },
      noteField(form.note, note => patch({ note }), 'cất ở đâu, mua khi nào…'),
    ]}
    checks={[{ bad: !name, text: 'Đặt tên tài sản trước khi lưu.', at: 'name' }, { bad: form.amount.trim() !== '' && amount === null, text: 'Chưa đọc được giá trị.', at: 'amount' }]}
    save="Lưu tài sản" onSave={onSave} remove={onDelete && { ask: 'Chạm vào đây để xoá tài sản này.', run: onDelete }} />;
}
export type InvForm = { id: string | null; name: string; kind: Investment['kind']; principal: string; startDate: string; note: string; maturityDate: string; interestRate: string; termMonths: string; error: string };
/** Khoản đầu tư (mẫu 269). Sổ tiết kiệm có thêm kỳ hạn, lãi suất và ngày đáo hạn. */
export function InvestPanel({ form, today, worth, closed, prices = [], onShut, onReopen, onDropPrice, onChange, onSave, onDelete, onClose }: { form: InvForm; today: string; /** Giá trị hiện tại, hoặc số đã nhận về khi khoản đã chốt. */ worth?: number; /** Khoản đã chốt. */ closed?: boolean; /** Các lần đã ghi giá, cũ nhất trước. */ prices?: readonly { day: string; value: number }[]; /** Sang bảng rút tiền, chốt khoản này; đã chốt thì sửa số nhận về. */ onShut?: () => void; onReopen?: () => void; onDropPrice?: (day: string) => void; onChange: (form: InvForm) => void; onSave: () => void; onDelete?: () => void; onClose: () => void }) {
  const patch = (next: Partial<InvForm>) => onChange({ ...form, error: '', ...next }), name = form.name.trim(), start = form.startDate || today, term = Number(form.termMonths) || 0, rate = Number(form.interestRate.replace(',', '.')) || 0, principal = amountOf(form.principal), saving = form.kind === 'savings';
  const marks = [3, 6, 12].map(n => { const day = addMonthsTo(start, n); return { day, top: `${n} tháng`, text: dayMonth(day) }; }), gain = saving && principal && term && rate ? Math.round(principal * rate / 100 * term / 12) : 0;
  return <TicketForm title={form.id ? 'Sửa khoản đầu tư' : 'Thêm khoản đầu tư'} tag="Đầu tư" Icon={TrendingUp} tone="yellow" picture={INVEST_PICTURES[form.kind]} onClose={onClose} error={form.error}
    lead={name || 'Khoản đầu tư nào?'} amount={{ label: 'Tiền gốc', value: form.principal, steps: WEALTH_STEPS, onChange: next => patch({ principal: next }) }} sub={saving && form.maturityDate ? `Đáo hạn ${dayMonth(form.maturityDate)}, ${dueMark(form.maturityDate, today).label}` : 'Tiền gốc lúc bắt đầu'}
    rows={[
      { kind: 'pick', name: 'kind', tone: 'mint', Icon: Layers, label: 'Loại', fold: true, items: INVEST_KINDS.map(id => ({ id, label: INVEST_LABELS[id], picture: INVEST_PICTURES[id] })), value: form.kind, onChange: (kind: Investment['kind']) => patch({ kind }) },
      { kind: 'text', name: 'name', tone: 'yellow', Icon: Tag, label: 'Tên', value: form.name, max: 60, placeholder: saving ? 'sổ tiết kiệm 6 tháng…' : 'vàng nhẫn, quỹ mở…', onChange: next => patch({ name: next }) },
      dayField('Ngày bắt đầu', form.startDate, startDate => patch({ startDate }), today, { side: form.startDate > today ? 'next' : 'past' }),
      saving && dayField('Ngày đáo hạn', form.maturityDate, maturityDate => { const near = [3, 6, 12].find(n => addMonthsTo(start, n) === maturityDate); patch({ maturityDate, ...(near && !form.termMonths ? { termMonths: String(near) } : {}) }); }, today, { name: 'end', tone: 'violet', fold: true, optional: true, empty: 'Không có', marks }),
      saving && { kind: 'page', name: 'term', tone: 'sky', Icon: Percent, label: 'Kỳ hạn và lãi suất', value: [term && `${term} tháng`, rate && `${form.interestRate}%`].filter(Boolean).join(', ') || undefined, rows: [
        { kind: 'text', name: 'months', tone: 'violet', Icon: Hourglass, label: 'Kỳ hạn', value: form.termMonths, max: 3, keys: 'numeric', unit: 'tháng', placeholder: '6 tháng', onChange: text => { const months = digits(text, 3); patch({ termMonths: months, ...(Number(months) && !form.maturityDate ? { maturityDate: addMonthsTo(start, Number(months)) } : {}) }); } },
        { kind: 'text', name: 'rate', tone: 'yellow', Icon: Percent, label: 'Lãi suất', value: form.interestRate, max: 6, keys: 'decimal', unit: '%/năm', placeholder: '4,7 %/năm', onChange: interestRate => patch({ interestRate }) },
        { kind: 'fact', name: 'gain', tone: 'mint', Icon: Coins, label: 'Tiền lãi cả kỳ, ước tính', value: gain ? vnd(gain) : 'Chưa đủ số', soft: !gain, good: gain > 0 },
      ] },
      noteField(form.note, note => patch({ note }), 'ngân hàng, nơi cất sổ…', { max: 300 }),
      !!onShut && { kind: 'link', name: 'shut', tone: 'mint', Icon: BadgeCheck, label: closed ? 'Số đã nhận về' : saving ? 'Rút, chốt sổ này' : 'Chốt, bán khoản này', value: worth === undefined ? undefined : vnd(worth), onOpen: onShut },
      !!onReopen && { kind: 'link', name: 'reopen', tone: 'late', Icon: Undo2, label: 'Chưa chốt, giữ tiếp', onOpen: onReopen },
      prices.length > 0 && !!onDropPrice && { kind: 'page', name: 'prices', tone: 'sky', Icon: History, label: 'Các lần ghi giá', value: `${prices.length} lần`, notes: ['Ghi nhầm giá ngày nào thì xoá ngày ấy, hoặc ghi lại đúng ngày để thay số.'], body: <TicketFound label="Các lần ghi giá" items={[...prices].reverse().slice(0, 20).map(p => ({ key: p.day, title: vnd(p.value), detail: `${dayMonth(p.day)}/${p.day.slice(0, 4)}`, acts: [{ label: 'Xoá', aria: `Xoá giá ghi ngày ${dayMonth(p.day)}`, onClick: () => onDropPrice(p.day) }] }))} /> },
    ]}
    notes={['App không lấy giá thị trường và không gợi ý mua bán.']}
    checks={[{ bad: !name, text: 'Đặt tên khoản đầu tư trước khi lưu.', at: 'name' }, { bad: principal === null, text: 'Nhập tiền gốc.', at: 'amount' }, { bad: !form.startDate, text: 'Chọn ngày bắt đầu.', at: 'day' }]}
    save="Lưu khoản đầu tư" onSave={onSave} remove={onDelete && { ask: 'Chạm vào đây để xoá khoản đầu tư này.', run: onDelete }} />;
}
/** Cập nhật giá trị, hoặc chốt một khoản (mẫu 267). */
export type ValueForm = { id: string; name: string; value: string; day: string; close: boolean; error: string };
export function InvestValuePanel({ form, today, inv, last, onChange, onSave, onClose }: { form: ValueForm; today: string; inv: Investment; /** Giá trị ghi lần gần nhất. */ last: { value: number; day: string }; onChange: (form: ValueForm) => void; onSave: () => void; onClose: () => void }) {
  const patch = (next: Partial<ValueForm>) => onChange({ ...form, error: '', ...next }), shut = inv.status === 'closed', now = amountOf(form.value), gain = now === null ? null : now - inv.principal, share = gain && inv.principal ? ` (${pct(Math.round(Math.abs(gain) / inv.principal * 1000) / 10)})` : '';
  const word = gain === null ? 'Chưa nhập giá trị' : !gain ? 'Bằng tiền gốc' : `${form.close ? '' : 'Đang '}${gain > 0 ? 'lãi' : 'lỗ'} ${vnd(Math.abs(gain))}${share}`;
  return <TicketForm title={shut ? `Số đã nhận về từ ${form.name}` : form.close ? `Chốt ${form.name}` : `Giá trị ${form.name}`} tag={form.close ? 'Chốt, bán' : 'Giá trị mới'} Icon={form.close ? BadgeCheck : TrendingUp} tone={form.close ? 'green' : 'yellow'} picture={INVEST_PICTURES[inv.kind]} onClose={onClose} error={form.error} swap={shut ? undefined : { label: form.close ? 'chạm để ghi giá mới' : 'chạm để chốt, bán', onSwap: () => patch({ close: !form.close }) }}
    lead={form.close ? `Nhận về từ ${form.name}` : form.name} amount={{ label: form.close ? 'Số tiền nhận về' : 'Giá trị hiện tại', value: form.value, steps: BIG_STEPS, onChange: value => patch({ value }) }} sub={word.charAt(0).toLocaleUpperCase('vi-VN') + word.slice(1)} bad={gain !== null && gain < 0}
    rows={[
      dayField('Ngày', form.day, day => patch({ day }), today, { side: 'past', max: today }),
      { kind: 'fact', name: 'base', tone: 'yellow', Icon: Wallet, label: 'Tiền gốc', value: vnd(inv.principal) },
      !shut && { kind: 'fact', name: 'last', tone: 'sky', Icon: CalendarClock, label: `Ghi ngày ${dayMonth(last.day)}`, value: vnd(last.value) },
      { kind: 'fact', name: 'gain', tone: gain !== null && gain < 0 ? 'late' : 'mint', Icon: gain !== null && gain < 0 ? TrendingDown : TrendingUp, label: gain !== null && gain < 0 ? 'Lỗ so với gốc' : 'Lãi so với gốc', value: vnd(Math.abs(gain ?? 0)), bad: gain !== null && gain < 0, good: !!gain && gain > 0 },
    ]}
    notes={[form.close ? 'Khoản đã chốt không còn tính vào tài sản ròng. Nhận tiền về tài khoản thì ghi thêm một khoản thu trong Thu chi.' : 'App không lấy giá thị trường, bạn tự nhập giá hôm nay.']}
    checks={[{ bad: now === null, text: form.close ? 'Nhập số tiền nhận về.' : 'Nhập giá trị hiện tại.', at: 'amount' }, { bad: !form.day, text: 'Chọn ngày.', at: 'day' }]} save={shut ? 'Lưu thay đổi' : form.close ? 'Chốt khoản này' : 'Lưu giá trị'} onSave={onSave} />;
}

/* ---- Hưu trí */
export type RetireForm = { birthYear: string; gender: RetireProfile['gender']; years: string; salary: string; age: string; desired: string; still: boolean; error: string };
/** Hồ sơ hưu trí (mẫu 269): số trên cuống vé là mức muốn chi mỗi tháng, dòng dưới là lương hưu ước tính từ phần đang nhập. */
export function RetirePanel({ form, today, saved, onChange, onSave, onClose }: { form: RetireForm; today: string; /** Các khoản đầu tư đang giữ. */ saved: number; onChange: (form: RetireForm) => void; onSave: () => void; onClose: () => void }) {
  const patch = (next: Partial<RetireForm>) => onChange({ ...form, error: '', ...next }), birthYear = Number(form.birthYear), years = Number(form.years.replace(',', '.')), age = Number(form.age), salary = amountOf(form.salary), desired = amountOf(form.desired);
  const okBirth = birthYear >= 1940 && birthYear <= 2015, okYears = form.years.trim() !== '' && years >= 0 && years <= 50, okAge = age >= 40 && age <= 75, plan = okBirth && okYears && okAge && salary !== null && desired !== null ? retirementPlan({ birthYear, gender: form.gender, yearsContributed: years, avgSalary: salary, retirementAge: age, desiredMonthly: desired, stillContributing: form.still }, today, saved) : null;
  return <TicketForm title="Hồ sơ hưu trí" tag="Hưu trí" Icon={UserRound} tone="yellow" picture="family" onClose={onClose} error={form.error}
    lead="Muốn chi khi nghỉ hưu" amount={{ label: 'Muốn chi mỗi tháng khi nghỉ hưu', value: form.desired, steps: BIG_STEPS, onChange: next => patch({ desired: next }) }} sub={!plan ? 'Mỗi tháng, theo giá hôm nay' : plan.eligible ? `Lương hưu ước tính ${vnd(plan.pension)}` : 'Chưa đủ 15 năm để có lương hưu'} bad={!!plan && !plan.eligible}
    rows={[
      { kind: 'pick', name: 'gender', tone: 'violet', Icon: UserRound, label: 'Giới tính', fold: true, items: [{ id: 'male', label: 'Nam' }, { id: 'female', label: 'Nữ' }], value: form.gender, onChange: (gender: RetireForm['gender']) => patch({ gender, age: String(RETIRE_DEFAULT_AGE[gender]) }) },
      { kind: 'text', name: 'birth', tone: 'yellow', Icon: CalendarDays, label: 'Năm sinh', value: form.birthYear, max: 4, keys: 'numeric', placeholder: '1999', onChange: text => patch({ birthYear: digits(text, 4) }) },
      { kind: 'text', name: 'age', tone: 'late', Icon: Target, label: 'Nghỉ hưu lúc', value: form.age, max: 2, keys: 'numeric', unit: 'tuổi', placeholder: '62', onChange: text => patch({ age: digits(text, 2) }) },
      { kind: 'text', name: 'years', tone: 'mint', Icon: ShieldCheck, label: 'Đã đóng BHXH', value: form.years, max: 5, keys: 'decimal', unit: 'năm', placeholder: 'xem trong VssID', onChange: next => patch({ years: next }) },
      { kind: 'money', name: 'salary', tone: 'sky', Icon: Wallet, label: 'Lương đóng bảo hiểm', value: form.salary, onChange: next => patch({ salary: next }) },
      { kind: 'switch', name: 'still', tone: 'mint', Icon: CheckCheck, label: 'Vẫn đóng đều tới lúc nghỉ', checked: form.still, onChange: still => patch({ still }) },
    ]}
    notes={['Tuổi nghỉ hưu theo Bộ luật Lao động 2019: nam 62 tuổi từ năm 2028, nữ 60 tuổi từ năm 2035.']}
    checks={[{ bad: !okBirth, text: 'Nhập năm sinh, từ 1940 đến 2015.', at: 'birth' }, { bad: !okAge, text: 'Tuổi nghỉ hưu từ 40 đến 75.', at: 'age' }, { bad: !okYears, text: 'Nhập số năm đã đóng BHXH, chưa đóng thì ghi 0.', at: 'years' }, { bad: salary === null, text: 'Nhập mức lương đóng bảo hiểm mỗi tháng.', at: 'salary' }, { bad: desired === null, text: 'Nhập số tiền muốn chi mỗi tháng khi nghỉ hưu.', at: 'amount' }]}
    save="Lưu hồ sơ" onSave={onSave} />;
}
