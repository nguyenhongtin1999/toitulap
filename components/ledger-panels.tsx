'use client';
// Ví · Bảng tấm vé của Sổ chi tiêu, khoản tự ghi định kỳ, đường băng và thưởng Tết (mẫu 266, 267, 269). Bảng chỉ gom phần người dùng nhập; kiểm tra và lưu vẫn ở nơi mở bảng.
import { useMemo, useState } from 'react';
import { ArrowDownLeft, CalendarDays, CalendarRange, ChartNoAxesColumn, ChevronRight, CirclePause, FileText, Flag, Gift, HandCoins, Layers, PiggyBank, Plane, Repeat, Scissors, ShieldCheck, Sparkles, Tag, Target, TrendingDown, Wallet } from 'lucide-react';
import { TicketChips } from './wallet-ticket';
import { TicketFound, TicketGoal, TicketNote, TicketSums } from './wallet-ticket-parts';
import { CATEGORY_CHOICES, TicketForm, categoryField, dayField, figureOf, ideas, noteField } from './wallet-ticket-form';
import { INCOME_SOURCES, type BONUS_KEYS, type Expense, type Income, type LifeItem, type RecurItem, type RunwaySettings, type SavingsJar } from '../lib/life-spaces';
import { WEEKDAY_LABELS, firstRecurDate, runwaySettingsChange, runwayView } from '../lib/cash-plan';
import { amountOf, vnd, type ExpenseTemplate } from '../lib/ledger';
import type { DebtView } from '../lib/commitments';
import type { bonusView } from '../lib/money-long';
import { dueMark } from '../lib/wallet-due';
import { compactMoney, dayMonth, roundMoney } from '../lib/wallet-widget';
import { INCOME_PICTURES, linePicture, wordPicture } from '../lib/wallet-picture';

type Category = Expense['category'];
const BIG_STEPS = [100_000, 500_000, 1_000_000, 5_000_000] as const;
const longDate = (day: string) => `${dayMonth(day)}/${day.slice(0, 4)}`;
const months1 = (n: number) => String(n).replace('.', ',');

/* ---- Khoản tự ghi định kỳ */
export type RecurForm = { id: string | null; kind: RecurItem['kind']; title: string; amount: string; category: string; frequency: RecurItem['frequency']; dayOfMonth: number; weekday: number; start: string; mode: RecurItem['mode']; note: string; active: boolean; nextDate: string | null; lastDate: string | null; error: string };
const IN_IDEAS = ideas([['Lương công ty', 'pay'], ['Bố mẹ gửi', 'family'], ['Tiền cho thuê', 'rent'], ['Trợ cấp', 'pay']]), OUT_IDEAS = ideas([['Phí gym', 'sport'], ['Gửi về nhà', 'family'], ['Bảo hiểm', 'health'], ['Tiết kiệm tự động', 'savings'], ['Tiền học', 'study']]);
const WEEK_CHOICES = [1, 2, 3, 4, 5, 6, 0].map(id => ({ id: String(id), label: WEEKDAY_LABELS[id]!, short: id ? `T${id + 1}` : 'CN' }));
/** Khoản tự vào, tự trừ (mẫu 269). Chạm nhãn để đổi giữa thu và chi. */
export function RecurPanel({ form, today, onChange, onSave, onDelete, onClose }: { form: RecurForm; today: string; onChange: (form: RecurForm) => void; onSave: () => void; onDelete?: () => void; onClose: () => void }) {
  const patch = (next: Partial<RecurForm>) => onChange({ ...form, error: '', ...next }), income = form.kind === 'income', monthly = form.frequency === 'monthly', title = form.title.trim();
  const next = firstRecurDate(form.start || today, { frequency: form.frequency, dayOfMonth: monthly ? form.dayOfMonth : null, weekday: monthly ? null : form.weekday });
  return <TicketForm title={form.id ? 'Sửa khoản định kỳ' : income ? 'Khoản thu định kỳ' : 'Khoản chi định kỳ'} tag={income ? 'Thu định kỳ' : 'Chi định kỳ'} Icon={income ? ArrowDownLeft : Repeat} tone={income ? 'green' : 'yellow'} onClose={onClose} error={form.error}
    picture={income ? INCOME_PICTURES[form.category as Income['source']] ?? 'pay' : linePicture({ title: form.title, income: false, category: form.category as Category })}
    swap={{ label: income ? 'chạm để đổi sang khoản chi' : 'chạm để đổi sang khoản thu', onSwap: () => patch({ kind: income ? 'expense' : 'income', category: income ? 'Hóa đơn' : 'Lương' }) }}
    lead={title || (income ? 'Tiền gì vào đều đặn?' : 'Khoản gì tự trừ?')} amount={{ label: 'Số tiền mỗi kỳ', value: form.amount, steps: income ? BIG_STEPS : undefined, onChange: amount => patch({ amount }) }}
    sub={form.active ? `${form.id ? 'Kỳ tới' : 'Kỳ đầu'} ${dayMonth(next)}, ${dueMark(next, today).label}` : 'Đang tạm dừng, không ghi kỳ nào'}
    rows={[
      { kind: 'text', name: 'title', tone: 'yellow', Icon: Tag, label: 'Tên khoản', value: form.title, max: 80, placeholder: income ? 'lương công ty…' : 'phí gym, gửi về nhà…', ideas: form.id ? undefined : income ? IN_IDEAS : OUT_IDEAS, onChange: next => patch({ title: next }) },
      { kind: 'pick', name: 'frequency', tone: 'mint', Icon: Layers, label: 'Lặp lại', fold: true, items: [{ id: 'monthly', label: 'Hằng tháng' }, { id: 'weekly', label: 'Hằng tuần' }], value: form.frequency, onChange: (frequency: RecurForm['frequency']) => patch({ frequency }) },
      monthly ? { kind: 'date', name: 'date', tone: 'late', Icon: CalendarDays, label: 'Vào ngày', fold: true, last: 28, value: form.dayOfMonth, onChange: dayOfMonth => patch({ dayOfMonth }) }
        : { kind: 'pick', name: 'weekday', tone: 'late', Icon: CalendarDays, label: 'Vào thứ', fold: true, items: WEEK_CHOICES, value: String(form.weekday), onChange: id => patch({ weekday: Number(id) }) },
      { kind: 'pick', name: 'mode', tone: 'violet', Icon: ShieldCheck, label: 'Đến kỳ thì', fold: true, items: [{ id: 'auto', label: 'Tự ghi' }, { id: 'confirm', label: 'Hỏi tôi trước' }], value: form.mode, onChange: (mode: RecurForm['mode']) => patch({ mode }) },
      { kind: 'page', name: 'more', tone: 'sky', Icon: FileText, label: 'Chi tiết khác', value: form.category, rows: [
        income ? { kind: 'pick', name: 'source', tone: 'mint', Icon: Wallet, label: 'Nguồn thu', items: INCOME_SOURCES.map(id => ({ id, label: id, picture: INCOME_PICTURES[id] })), value: form.category, onChange: category => patch({ category }) } : categoryField(form.category as Category, category => patch({ category })),
        dayField('Bắt đầu từ', form.start, start => patch({ start: start || today }), today, { name: 'start' }),
        noteField(form.note, note => patch({ note }), 'trừ từ tài khoản nào…'),
        !!form.id && { kind: 'switch', name: 'pause', tone: 'late', Icon: CirclePause, label: 'Tạm dừng khoản này', hint: 'không ghi thêm kỳ nào cho tới khi bật lại', checked: !form.active, onChange: off => patch({ active: !off }) },
      ] },
    ]}
    notes={[form.mode === 'auto' ? 'Mỗi khi mở app, các kỳ đã đến được ghi thành khoản thật với ghi chú “Định kỳ”.' : 'Đến kỳ, khoản này hiện trong mục Chờ xác nhận để bạn ghi hoặc bỏ qua.']}
    checks={[{ bad: !title, text: 'Đặt tên khoản trước khi lưu.', at: 'title' }, { bad: !amountOf(form.amount), text: 'Nhập số tiền mỗi kỳ.', at: 'amount' }]}
    save="Lưu khoản định kỳ" onSave={onSave} remove={onDelete && { ask: 'Chạm vào đây để xoá khoản định kỳ này.', run: onDelete }} />;
}

/* ---- Đường băng */
/** Cài đặt đường băng (mẫu 269): đổi một lựa chọn là thấy ngay số tháng mới, chưa lưu gì. */
export function RunwaySettingsPanel({ items, today, start, onSave, onClose }: { items: readonly LifeItem[]; today: string; start: RunwaySettings; onSave: (settings: RunwaySettings) => void; onClose: () => void }) {
  const [s, setS] = useState(start), v = useMemo(() => { const change = runwaySettingsChange(s); return runwayView([...items.filter(i => i.id !== change.id), change as LifeItem], today); }, [items, s, today]);
  const words = (list: readonly number[], unit: string) => list.map(n => ({ id: String(n), label: `${n}${unit}` }));
  return <TicketForm title="Cài đặt đường băng" tag="Đường băng" Icon={Plane} tone="yellow" picture="map" onClose={onClose}
    lead={v.months === null ? undefined : 'Nếu dừng thu nhập, đủ sống'} big={v.months === null ? 'Chưa tính được' : undefined} figure={v.months === null ? undefined : figureText(months1(v.months), 'tháng')} sub={v.until ? `Tới khoảng ${longDate(v.until)}` : 'Ghi vài khoản chi để biết mỗi tháng sống hết bao nhiêu'}
    rows={[
      { kind: 'pick', name: 'factor', tone: 'mint', Icon: ChartNoAxesColumn, label: 'Tính phần đầu tư', fold: true, items: words([100, 80, 50], '%'), value: String(s.factor), onChange: id => setS({ ...s, factor: Number(id) as RunwaySettings['factor'] }) },
      { kind: 'pick', name: 'cut', tone: 'late', Icon: Scissors, label: 'Thử cắt chi tiêu', fold: true, items: words([10, 20, 30, 50], '%'), value: String(s.cutPercent), onChange: id => setS({ ...s, cutPercent: Number(id) }) },
      { kind: 'pick', name: 'goal', tone: 'yellow', Icon: Flag, label: 'Mục tiêu', fold: true, items: words([3, 6, 9, 12], ' tháng'), value: String(s.goalMonths), onChange: id => setS({ ...s, goalMonths: Number(id) }) },
      { kind: 'fact', name: 'buffer', tone: 'sky', Icon: Wallet, label: 'Khoản đệm đang có', value: vnd(v.buffer) },
      v.cut.months !== null && { kind: 'fact', name: 'cutto', tone: 'violet', Icon: TrendingDown, label: `Cắt ${s.cutPercent}% thì đủ`, value: `${months1(v.cut.months)} tháng` },
      v.months !== null && { kind: 'fact', name: 'need', tone: 'yellow', Icon: Target, label: `Để đủ ${s.goalMonths} tháng`, value: v.goal.reached ? 'Đã đạt' : `thêm ${roundMoney(v.goal.shortfall)}`, good: v.goal.reached },
    ]}
    notes={['Bán gấp khoản đầu tư có thể lỗ, nên nhiều người chỉ tính một phần.']} save="Lưu cài đặt" onSave={() => onSave(s)} />;
}
/** Con số có đơn vị là chữ (2,4 tháng). */
const figureText = (value: string, unit: string) => <><span>{value}</span><b className="wt-unit">{unit}</b></>;

/* ---- Ngân sách và hạn mức */
/** Ngân sách cả tháng (mẫu 266): thanh cho thấy tháng này đã dùng bao nhiêu của số vừa đặt. */
export function MonthBudgetPanel({ start, average, spent, today, onSave, onRemove, onClose }: { start: string; /** Trung bình ba tháng trước, đã làm tròn. */ average: number; spent: number; today: string; onSave: (limit: number) => void; onRemove?: () => void; onClose: () => void }) {
  const [value, setValue] = useState(start), limit = amountOf(value) ?? 0, month = Number(today.slice(5, 7));
  return <TicketForm title="Ngân sách cả tháng" tag="Ngân sách tháng" Icon={Target} tone="yellow" picture="goals" onClose={onClose}
    lead="Chi tối đa mỗi tháng" amount={{ label: 'Tổng chi tối đa mỗi tháng', value, steps: BIG_STEPS, onChange: setValue }} sub={limit ? `Mỗi ngày khoảng ${vnd(Math.round(limit / 30))}` : 'Ví tự chia ra từng tuần, từng ngày'} bad={limit > 0 && spent > limit}
    before={<><TicketSums value={value} onPick={setValue} items={average > 0 ? [{ label: 'Bằng trung bình 3 tháng', sum: average }] : []} /><TicketGoal cap before={spent} target={limit || null} what="đã dùng của" left="còn" done="vừa hết" none={`đã chi tháng ${month}`} /></>}
    rows={[
      { kind: 'fact', name: 'spent', tone: 'sky', Icon: TrendingDown, label: `Tháng ${month} đã chi`, value: vnd(spent) },
      { kind: 'fact', name: 'week', tone: 'mint', Icon: CalendarRange, label: 'Mỗi tuần khoảng', value: limit ? vnd(Math.round(limit / 30 * 7)) : 'Chưa đặt', soft: !limit },
      average > 0 && { kind: 'fact', name: 'average', tone: 'violet', Icon: ChartNoAxesColumn, label: 'Ba tháng trước, mỗi tháng', value: vnd(average) },
    ]}
    notes={['Ngân sách chỉ để bạn tự theo dõi, không chặn khoản chi nào.']} checks={[{ bad: !limit, text: 'Nhập số chi tối đa mỗi tháng.', at: 'amount' }]}
    save="Lưu ngân sách" onSave={() => onSave(limit)} remove={onRemove && { ask: 'Chạm vào đây để bỏ ngân sách tháng.', run: onRemove }} />;
}
/** Hạn mức một danh mục (mẫu 266): chọn danh mục bằng hình, số nhỏ là hạn mức đang đặt. */
export function LimitPanel({ category, value, month, spent, limitOf, onPick, onChange, onSave, onRemove, onClose }: { category: Category; value: string; month: string; spent: number; limitOf: (category: Category) => number | null | undefined; onPick: (category: Category) => void; onChange: (value: string) => void; onSave: (limit: number) => void; onRemove?: () => void; onClose: () => void }) {
  const limit = amountOf(value) ?? 0, over = limit > 0 && spent > limit, name = `Tháng ${Number(month.slice(5))}`;
  return <TicketForm title="Hạn mức chi mỗi tháng" tag="Hạn mức" Icon={Target} tone="yellow" picture={CATEGORY_CHOICES.find(c => c.id === category)?.picture} onClose={onClose}
    lead={`${category}, tối đa mỗi tháng`} amount={{ label: 'Chi tối đa mỗi tháng', value, steps: [50_000, 100_000, 500_000, 1_000_000], onChange }} bad={over} sub={over ? `${name} đang vượt ${vnd(spent - limit)}` : limit ? `Mỗi ngày khoảng ${vnd(Math.round(limit / 30))}` : 'Chưa đặt hạn mức cho mục này'}
    before={<><TicketChips label="Danh mục" picked={category} onPick={item => onPick(item.data)} items={CATEGORY_CHOICES.map(c => { const now = limitOf(c.id); return { key: c.id, label: c.label, picture: c.picture, note: now ? compactMoney(now).join('') : undefined, data: c.id }; })} /><TicketGoal cap before={spent} target={limit || null} what="đã dùng của" left="còn" done="vừa hết" none="đã chi" /></>}
    rows={[
      { kind: 'fact', name: 'spent', tone: 'sky', Icon: TrendingDown, label: `${name} đã chi`, value: vnd(spent) },
      { kind: 'fact', name: 'left', tone: over ? 'late' : 'mint', Icon: Wallet, label: over ? 'Đang vượt' : 'Còn được chi', value: limit ? vnd(Math.abs(limit - spent)) : 'Chưa đặt', soft: !limit, bad: over, good: limit > 0 && !over },
    ]}
    notes={['Chỉ để tự theo dõi, không chặn khoản nào.']} checks={[{ bad: !limit, text: 'Nhập hạn mức, ví dụ 3.000.000.', at: 'amount' }]}
    save="Lưu hạn mức" onSave={() => onSave(limit)} remove={onRemove && { ask: `Chạm vào đây để bỏ hạn mức ${category}.`, run: onRemove }} />;
}
/** Mẫu chi lặp lại (mẫu 269): tạo một lần, sau chỉ chạm là ghi xong. `id` có khi đang sửa mẫu đã lưu. */
export type TemplateForm = { id?: string | null; name: string; amount: string; category: Category; error: string };
const TEMPLATE_IDEAS = ideas([['Gửi xe', 'scooter'], ['Cà phê', 'meal'], ['Ăn sáng', 'meal'], ['Cơm trưa', 'meal'], ['Đổ xăng', 'fuel'], ['Vé xe buýt', 'bus'], ['Đi chợ', 'market']]);
const TEMPLATE_CATEGORY: Record<string, Category> = { 'Gửi xe': 'Đi lại', 'Cà phê': 'Ăn uống', 'Ăn sáng': 'Ăn uống', 'Cơm trưa': 'Ăn uống', 'Đổ xăng': 'Đi lại', 'Vé xe buýt': 'Đi lại', 'Đi chợ': 'Ăn uống' };
export function TemplatePanel({ form, templates, onChange, onSave, onRemove, onClose }: { form: TemplateForm; templates: readonly { id: string; template: ExpenseTemplate }[]; onChange: (form: TemplateForm) => void; onSave: () => void; onRemove: (id: string) => void; onClose: () => void }) {
  const patch = (next: Partial<TemplateForm>) => onChange({ ...form, error: '', ...next }), name = form.name.trim(), { id } = form, others = templates.filter(t => t.id !== id);
  return <TicketForm view={id ?? 'new'} title={id ? 'Sửa mẫu chi' : 'Mẫu chi lặp lại'} tag={id ? 'Sửa mẫu chi' : 'Mẫu chi'} Icon={Repeat} tone="yellow" picture={linePicture({ title: form.name, income: false, category: form.category })} onClose={onClose} error={form.error}
    lead={name || 'Khoản nào hay lặp lại?'} amount={{ label: 'Số tiền mỗi lần', value: form.amount, steps: [5_000, 10_000, 50_000, 100_000], onChange: amount => patch({ amount }) }} sub="Lần sau chạm là ghi xong"
    rows={[
      { kind: 'text', name: 'name', tone: 'yellow', Icon: Tag, label: 'Tên mẫu', value: form.name, max: 60, placeholder: 'gửi xe, cà phê sáng…', ideas: TEMPLATE_IDEAS, onChange: next => patch({ name: next, ...(TEMPLATE_CATEGORY[next] ? { category: TEMPLATE_CATEGORY[next] } : {}) }) },
      { ...categoryField(form.category, category => patch({ category })), fold: true } as ReturnType<typeof categoryField>,
      others.length > 0 && { kind: 'page', name: 'all', tone: 'violet', Icon: Layers, label: id ? 'Mẫu khác' : 'Mẫu đang có', value: `${others.length} mẫu`, body: <TicketFound label="Mẫu đang có, chạm để sửa" end={<ChevronRight size={17} aria-hidden="true" />} items={others.map(({ id: key, template: t }) => ({ key, picture: linePicture({ title: t.name, income: false, category: t.category }), title: t.name, detail: t.category, value: vnd(t.amount), onClick: () => onChange({ id: key, name: t.name, amount: String(t.amount), category: t.category, error: '' }) }))} /> },
    ]}
    checks={[{ bad: !name, text: 'Đặt tên mẫu trước khi lưu.', at: 'name' }, { bad: !amountOf(form.amount), text: 'Nhập số tiền mỗi lần.', at: 'amount' }]} save={id ? 'Lưu thay đổi' : 'Lưu mẫu'} onSave={onSave} remove={!!id && { ask: 'Chạm vào đây để xoá mẫu này.', run: () => onRemove(id) }} />;
}

/* ---- Thưởng Tết */
type Bonus = ReturnType<typeof bonusView>;
const PART_LOOK = { savings: ['mint', PiggyBank], gifts: ['late', Gift], debt: ['sky', HandCoins], spending: ['yellow', Sparkles] } as const satisfies Record<typeof BONUS_KEYS[number], unknown>;
/** Chốt số thưởng thật (mẫu 267): thấy luôn từng phần sẽ được bao nhiêu theo tỉ lệ đang đặt. */
export function BonusReceivePanel({ amount: value, day, error, today, bonus, onChange, onSave, onClose }: { amount: string; day: string; error: string; today: string; bonus: Bonus; onChange: (next: { amount?: string; day?: string }) => void; onSave: () => void; onClose: () => void }) {
  const amount = amountOf(value) ?? 0, gap = bonus.expected ? amount - bonus.expected : 0;
  return <TicketForm title="Thưởng đã nhận" tag="Thưởng Tết" Icon={Gift} tone="green" picture="tet" onClose={onClose} error={error}
    lead="Số thưởng thật đã nhận" amount={{ label: 'Số thưởng thật đã nhận', value, steps: BIG_STEPS, onChange: next => onChange({ amount: next }) }} sub={!bonus.expected ? 'Các phần được chia trên số thật này' : !amount || !gap ? `Dự kiến khoảng ${vnd(bonus.expected)}` : `${gap > 0 ? 'Hơn' : 'Ít hơn'} dự kiến ${vnd(Math.abs(gap))}`}
    rows={[
      dayField('Ngày nhận', day, next => onChange({ day: next }), today, { side: 'past', max: today }),
      ...bonus.parts.filter(p => p.share > 0).map(p => { const [tone, Icon] = PART_LOOK[p.key]; return { kind: 'fact', name: p.key, tone, Icon, label: `${p.label}, ${p.share}%`, value: amount ? vnd(Math.round(amount * p.share / 100)) : '0 ₫', soft: !amount } as const; }),
    ]}
    notes={['Muốn có trong báo cáo thu nhập thì ghi thêm một khoản thu ở Thu chi.']} checks={[{ bad: !amount, text: 'Nhập số thưởng thật đã nhận.', at: 'amount' }, { bad: !day, text: 'Chọn ngày nhận thưởng.', at: 'day' }]} save="Chốt số này" onSave={onSave} />;
}
/** Đưa phần thưởng đã chia vào một hũ hoặc một khoản nợ (mẫu 266, chọn trong danh sách). */
export function BonusApplyPanel({ part, target, error, jars, debts, onPick, onSave, onClose }: { part: Bonus['parts'][number]; target: string; error: string; jars: readonly { id: string; jar: SavingsJar }[]; debts: readonly DebtView[]; onPick: (id: string) => void; onSave: () => void; onClose: () => void }) {
  const save = part.key === 'savings', jar = jars.find(j => j.id === target), debt = debts.find(d => d.id === target), pays = debt ? Math.min(part.amount, debt.remaining) : part.amount, none = save ? !jars.length : !debts.length;
  return <TicketForm title={save ? 'Cộng vào hũ tiết kiệm' : 'Ghi trả nợ'} tag={save ? 'Vào hũ' : 'Trả nợ'} Icon={save ? PiggyBank : HandCoins} tone={save ? 'green' : 'blue'} picture={save ? jar ? wordPicture(jar.jar.name) ?? 'savings' : 'savings' : debt ? 'friends' : 'wallet'} onClose={onClose} error={error}
    lead={save ? jar ? `Bỏ vào ${jar.jar.name}` : 'Phần thưởng để dành' : debt ? `Trả ${debt.debt.counterparty || debt.debt.title}` : 'Phần thưởng trả nợ'} figure={figureOf(pays)} sub={jar ? `Hũ sẽ có ${vnd(jar.jar.saved + pays)}` : debt ? debt.remaining > pays ? `Sẽ còn nợ ${vnd(debt.remaining - pays)}` : 'Trả xong khoản này' : 'Mỗi phần chỉ áp dụng một lần'}
    before={none ? <TicketNote>{save ? 'Chưa có hũ tiết kiệm nào. Tạo hũ trong Quỹ nhỏ trước.' : 'Không có khoản nợ nào đang trả.'}</TicketNote>
      : <><h4>{save ? 'Chọn hũ' : 'Chọn khoản nợ'}</h4><TicketFound label={save ? 'Chọn hũ' : 'Chọn khoản nợ'} items={save ? jars.map(j => ({ key: j.id, on: j.id === target, onClick: () => onPick(j.id), picture: wordPicture(j.jar.name) ?? 'savings', title: j.jar.name, detail: `mục tiêu ${roundMoney(j.jar.target)}`, value: vnd(j.jar.saved) })) : debts.map(d => ({ key: d.id, on: d.id === target, onClick: () => onPick(d.id), picture: 'wallet', title: d.debt.title, detail: d.debt.dueDate ? `hẹn ${longDate(d.debt.dueDate)}` : 'chưa hẹn ngày trả', value: vnd(d.remaining) }))} /></>}
    notes={[!none && (save ? 'Mỗi phần chỉ áp dụng một lần.' : 'Không ghi quá số còn nợ, mỗi phần một lần.')]}
    checks={[{ bad: !target, text: none ? save ? 'Tạo một hũ trước đã.' : 'Chưa có khoản nợ để trả.' : save ? 'Chọn một hũ trước.' : 'Chọn một khoản nợ trước.' }]} save={save ? 'Cộng vào hũ' : 'Ghi đã trả'} onSave={onSave} />;
}
