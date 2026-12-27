'use client';
// Biểu mẫu ghi một khoản đã chi, đã thu. Sổ chi tiêu và mọi nút “Ghi chi”, “Ghi thu” của Ví dùng chung một biểu mẫu này,
// nên bấm ở đâu thì khoản vừa ghi cũng vào Sổ chi tiêu và tính ngay vào “Đã chi”, “Đã thu”.
// Trình bày theo mẫu 256: số tiền trên cuống vé, hàng danh mục, rồi mỗi thông tin một dòng (wallet-ticket.tsx).
import { useEffect, useId, useMemo, useState } from 'react';
import { Annoyed, ArrowDownLeft, ArrowUpRight, Banknote, CalendarDays, CircleSlash, CreditCard, Frown, Gift, Landmark, Laugh, Pencil, PiggyBank, Plus, Smartphone, Smile, SmilePlus, Trash2, TrendingDown, TrendingUp, Users, Wallet, Zap, type LucideIcon } from 'lucide-react';
import { TicketAdds, TicketAmount, TicketArt, TicketCalendar, TicketChips, TicketDays, TicketList, TicketRow, TicketTear, TicketText, TicketTiles, WalletTicket, dropKeyboard, type RowTone, type TicketSay } from './wallet-ticket';
import { useMoneyBook } from './use-money-book';
import { inverseOf, useFinanceBack } from './use-money-changes';
import type { Notify } from './wallet-page-kit';
import { useLife } from './life-workspace';
import { INCOME_SOURCES, type LifeChange } from '../lib/life-spaces';
import { EMOTION_LABELS, METHOD_LABELS, amountOf, expenseChange, guessExpenseCategory, guessIncomeSource, incomeChange, learnedCategory, expenseHistory, monthOf, monthSummary, stripVi, templateChange, templatesOf, vnd, type Expense, type Income } from '../lib/ledger';
import { dayBrief, frequentExpenses, upperFirst, type Frequent } from '../lib/wallet-panel';
import { addDay, compactMoney, roundMoney } from '../lib/wallet-widget';
import { CATEGORY_PICTURES, INCOME_PICTURES, linePicture } from '../lib/wallet-picture';
import { addEnvelopeExpense } from '../lib/money-book';
import { followExpense } from '../lib/commitments';
import { followIncome } from '../lib/money-more';
import { activeBudget, budgetCycleSummary } from '../lib/wallet-budget.mjs';

export type LedgerEntry = { id: string | null; kind: 'expense' | 'income'; amount: string; day: string; category: Expense['category']; source: Income['source']; note: string; method: Expense['method']; emotion: Expense['emotion']; /** Phần khoản đang sửa gắn với nơi khác (sự kiện, hạng mục, nguồn thu phụ): bảng này không đổi, nhưng phải giữ lại khi lưu. */ link?: Pick<Expense, 'eventId' | 'eventItemId'> & Pick<Income, 'sideId'> };
export type LedgerSaved = { kind: LedgerEntry['kind']; amount: number; emotion: Expense['emotion']; isNew: boolean };
export const newEntry = (kind: LedgerEntry['kind'], day: string): LedgerEntry => ({ id: null, kind, amount: '', day, category: 'Ăn uống', source: 'Lương', note: '', method: null, emotion: null });
export const entryOf = (row: { id: string; day: string; kind: string; data: unknown }): LedgerEntry => {
  if (row.kind === 'income') { const i = row.data as Income; return { ...newEntry('income', row.day), id: row.id, amount: String(i.amount), source: i.source, note: i.note, ...(i.sideId ? { link: { sideId: i.sideId } } : {}) }; }
  const e = row.data as Expense;
  return { ...newEntry('expense', row.day), id: row.id, amount: String(e.amount), category: e.category, note: e.note, method: e.method, emotion: e.emotion, ...(e.eventId ? { link: { eventId: e.eventId, ...(e.eventItemId ? { eventItemId: e.eventItemId } : {}) } } : {}) };
};

type Method = NonNullable<Expense['method']>;
type Emotion = NonNullable<Expense['emotion']>;
/** Danh mục xếp theo mức hay dùng khi ở riêng; Khác luôn đứng cuối. */
const CATEGORIES: readonly Expense['category'][] = ['Ăn uống', 'Đi lại', 'Mua sắm', 'Nhà ở', 'Hóa đơn', 'Sức khỏe', 'Học tập', 'Giải trí', 'Khác'];
/** Hình, màu của từng cách trả và từng cảm xúc: phần Phân tích của trang Thu chi dùng lại đúng những hình này. */
export const METHODS: readonly { id: Method; picture: string; Icon: LucideIcon; tone: 'sky' | 'mint' | 'violet' | 'pink' }[] = [{ id: 'transfer', picture: '/wallet-cards/pay-transfer-v1.webp', Icon: Landmark, tone: 'sky' }, { id: 'cash', picture: '/wallet-cards/pay-cash-v1.webp', Icon: Banknote, tone: 'mint' }, { id: 'card', picture: '/wallet-cards/pay-card-v1.webp', Icon: CreditCard, tone: 'violet' }, { id: 'ewallet', picture: '/wallet-cards/pay-ewallet-v1.webp', Icon: Smartphone, tone: 'pink' }];
export const MOODS: readonly { id: Emotion | 'none'; label: string; Icon: LucideIcon; tone: RowTone }[] = [
  { id: 'vui', label: 'Vui vẻ', Icon: Laugh, tone: 'yellow' }, { id: 'binh-thuong', label: 'Bình thường', Icon: Smile, tone: 'mint' }, { id: 'tu-thuong', label: 'Tự thưởng', Icon: Gift, tone: 'pink' }, { id: 'buon', label: 'Buồn', Icon: Frown, tone: 'sky' },
  { id: 'buon-chan', label: 'Buồn chán', Icon: Annoyed, tone: 'violet' }, { id: 'cang-thang', label: 'Căng thẳng', Icon: Zap, tone: 'late' }, { id: 'ap-luc-xa-hoi', label: 'Áp lực bạn bè', Icon: Users, tone: 'mint' }, { id: 'none', label: 'Không ghi', Icon: CircleSlash, tone: 'sky' },
];
/** Lời dẫn trên cuống vé khi ghi khoản thu. */
const INCOME_LEADS: Record<Income['source'], string> = { 'Lương': 'Nhận lương', 'Thưởng': 'Nhận tiền thưởng', 'Làm thêm': 'Tiền làm thêm', 'Kinh doanh': 'Tiền bán hàng', 'Được tặng': 'Được tặng', 'Khác': 'Khoản thu khác' };
const INCOME_STEPS = [50_000, 100_000, 500_000, 1_000_000] as const;
type Open = 'day' | 'calendar' | 'method' | 'mood' | 'envelope';

/** `hidden`: đang ẩn số tiền ở trang Ví thì bảng này cũng không nêu tổng đã chi. */
export function LedgerEntryDialog({ entry, today, hidden, notify, onClose, onSaved }: { entry: LedgerEntry; today: string; hidden?: boolean; notify: Notify; onClose: () => void; onSaved?: (saved: LedgerSaved) => void }) {
  const money = useMoneyBook(), life = useLife(), financeBack = useFinanceBack(notify), field = useId(), amountField = `${field}amount`, noteField = `${field}note`;
  // `chosen`: người dùng đã tự chạm chọn danh mục hay nguồn thu thì ghi chú không đổi lựa chọn ấy nữa. `typing`: đang gõ ghi chú, hàng danh mục nhường chỗ cho khoản hay ghi.
  const [form, setForm] = useState(entry), [envelope, setEnvelope] = useState(''), [say, setSay] = useState<TicketSay | null>(null), [chosen, setChosen] = useState(!!entry.id || entry.category !== 'Ăn uống'), [picked, setPicked] = useState<Frequent | null>(null);
  const [open, setOpen] = useState<Open | null>(null), [typing, setTyping] = useState(false), [seen, setSeen] = useState(today.slice(0, 7));
  const patch = (next: Partial<LedgerEntry>) => { setForm({ ...form, ...next }); setSay(null); };
  const focus = (id: string) => () => { setOpen(null); document.getElementById(id)?.focus(); }, show = (next: Open | null) => { dropKeyboard(); setOpen(next); };
  useEffect(() => { if (!say?.good) return; const timer = setTimeout(() => setSay(null), 2600); return () => clearTimeout(timer); }, [say]);
  const spending = form.kind === 'expense', ready = life.ready && !life.conflicts.finance, finance = life.values.finance;
  // Kỳ này đang chia tiền theo phần thì khoản mới có thể trừ thẳng vào một phần; để trống là ghi vào Sổ chi tiêu.
  const cycle = ready && !form.id && spending ? activeBudget(finance) as NonNullable<typeof finance.budget>['cycles'][number] | null : null, shares = cycle?.envelopes ?? [];
  const linked = shares.find(e => e.id === envelope) ?? null, typed = amountOf(form.amount);
  const often = useMemo(() => entry.id ? [] : frequentExpenses(money.own, today), [money.own, today, entry.id]), history = useMemo(() => expenseHistory(money.own), [money.own]);
  const write = (note: string) => {
    const next: Partial<LedgerEntry> = { note };
    if (!chosen && note.trim().length > 1) { if (spending) { const guess = learnedCategory(note, history) ?? guessExpenseCategory(note); if (guess !== 'Khác') next.category = guess; } else { const guess = guessIncomeSource(note); if (guess !== 'Khác') next.source = guess; } }
    patch(next);
  };
  const reuse = (f: Frequent) => { setPicked(f); setChosen(true); patch({ amount: String(f.amount), category: f.category, note: f.title, method: f.method ?? form.method }); dropKeyboard(); };
  // Khoản do “Đã trả” hóa đơn hay “Chốt lương” ghi ra: nơi ấy đổi theo, để hai trang không nói hai số khác nhau.
  const follow = (now: { amount: number; day: string } | null) => entry.kind === 'expense' ? followExpense(money.own, entry.id!, now) : followIncome(money.own, entry.id!, now && now.amount);
  const undo = (inverse: LifeChange[]) => () => { const r = money.apply(inverse); notify(r.ok ? 'Đã hoàn tác.' : r.reason); };
  const save = (more: boolean, sure = false) => {
    const amount = amountOf(form.amount), note = form.note.trim();
    if (!amount || amount > 2_000_000_000) { setSay({ text: amount ? 'Số tiền lớn nhất ghi được là 2 tỷ.' : form.amount ? 'Chưa đọc được số tiền. Ví dụ: 35000 hoặc 35k.' : 'Nhập số tiền trước khi lưu.', fix: focus(amountField) }); return; }
    if (!form.day || form.day > today) { setSay({ text: 'Chọn ngày không ở tương lai.', fix: () => show('day') }); return; }
    // “35” thường là 35 nghìn: hỏi lại một lần rồi mới ghi đúng 35 đồng.
    if (amount < 1000 && !sure) { setSay({ text: `Ghi đúng ${vnd(amount)}? Chạm lần nữa để lưu.`, fix: () => save(more, true) }); return; }
    let message: string, back: () => void;
    if (linked) {
      let after: typeof finance;
      try { after = addEnvelopeExpense(finance, { title: note, amount, day: form.day, envelopeId: linked.id, category: form.category }); if (!life.set('finance', after)) { setSay({ text: 'Chưa lưu được. Kiểm tra bộ nhớ của trình duyệt rồi thử lại.' }); return; } }
      catch (cause) { setSay({ text: (cause as Error).message }); return; }
      message = `Đã ghi khoản chi ${vnd(amount)} vào phần ${linked.name}.`; back = financeBack(finance, after);
    } else {
      // Đổi khoản chi thành khoản thu (ghi nhầm loại) là bỏ khoản cũ, ghi khoản mới: mỗi loại có kho riêng. Cùng loại thì giữ nguyên chỗ đang gắn.
      const moved = form.id !== null && form.kind !== entry.kind, id = moved ? null : form.id, link = moved ? {} : form.link ?? {};
      const change = spending
        ? expenseChange(id, form.day, { ...link, amount, category: form.category, note, method: form.method, emotion: form.emotion })
        : incomeChange(id, form.day, { ...link, amount, source: form.source, note });
      const template = spending && picked?.template && picked.title === note ? templatesOf(money.own).find(t => t.id === picked.template) : undefined;
      const changes = [...(moved ? [{ id: form.id!, deleted: true as const }] : []), change, ...(form.id ? follow(moved ? null : { amount, day: form.day }) : []), ...(template ? [templateChange(template.id, { ...template.template, uses: template.template.uses + 1 })] : [])];
      const inverse = inverseOf(money.own, changes), result = money.apply(changes);
      if (!result.ok) { setSay({ text: result.reason }); return; }
      message = moved ? `Đã chuyển thành ${spending ? 'khoản chi' : 'khoản thu'} ${vnd(amount)}.` : form.id ? 'Đã lưu thay đổi.' : `Đã ghi ${spending ? 'khoản chi' : 'khoản thu'} ${vnd(amount)}.`; back = undo(inverse);
    }
    onSaved?.({ kind: form.kind, amount, emotion: linked || !spending ? null : form.emotion, isNew: !form.id });
    // Số dư trong Ví là số bạn tự nhập, khoản này không tự đổi số ấy: nói ngay trong lời báo để không phải đoán.
    if (!more) { notify(!form.id && ready && finance.balance !== '' ? `${message} Số dư là số bạn tự nhập, không tự đổi theo.` : message, back); onClose(); return; }
    // Ghi tiếp: giữ ngày, danh mục, cách trả vừa chọn; số tiền và ghi chú trống để nhập khoản sau. Bàn phím đang mở thì đưa con trỏ về ô số tiền để gõ luôn.
    if (document.activeElement?.matches('input')) document.getElementById(amountField)?.focus();
    setOpen(null); setPicked(null); setChosen(true); setForm({ ...form, amount: '', note: '', emotion: null }); setSay({ text: message, more: 'Nhập khoản tiếp theo', good: true });
  };
  const remove = () => { const changes = [{ id: form.id!, deleted: true as const }, ...follow(null)], inverse = inverseOf(money.own, changes), result = money.apply(changes); if (result.ok) { notify(`Đã xoá ${entry.note.trim() ? upperFirst(entry.note.trim()) : entry.kind === 'income' ? 'khoản thu' : 'khoản chi'}.`, undo(inverse)); onClose(); } else setSay({ text: result.reason }); };
  const swap = () => {
    const source = spending ? guessIncomeSource(form.note) : 'Khác', category = spending ? 'Khác' : learnedCategory(form.note, history) ?? guessExpenseCategory(form.note);
    setChosen(false); setPicked(null); setOpen(null); patch({ kind: spending ? 'income' : 'expense', ...(form.note.trim().length > 1 ? { ...(source !== 'Khác' ? { source } : {}), ...(category !== 'Khác' ? { category } : {}) } : {}) });
  };

  // Đã chi (hoặc đã thu) bao nhiêu trong tháng của khoản, trước và sau khi tính khoản đang nhập.
  const month = useMemo(() => monthSummary(money.items, monthOf(form.day || today), today), [money.items, form.day, today]), group = month.categories.find(c => c.category === form.category), monthName = `Tháng ${Number(month.month.slice(5))}`;
  const same = entry.id && entry.kind === form.kind && monthOf(entry.day) === month.month && (!spending || entry.category === form.category), before = (spending ? group?.spent ?? 0 : month.income) - (same ? amountOf(entry.amount) ?? 0 : 0), sum = before + (typed ?? 0);
  const limit = spending ? group?.limit ?? null : null, sumText = (value: number) => hidden ? '••••' : vnd(value), brief = (value: number) => hidden ? '••••' : value < 10_000_000 ? vnd(value) : roundMoney(value);
  const room = limit === null ? null : { before: limit - before, after: limit - sum }, broken = room !== null && room.after < 0;
  const share = linked ? (budgetCycleSummary(finance)?.envelopes.find((e: { id: string }) => e.id === linked.id) as { keep: number | null } | undefined)?.keep ?? null : null, shareLeft = share === null ? null : share - (typed ?? 0);
  const mark = useMemo(() => new Set(money.items.filter(item => item.kind === form.kind && item.day).map(item => item.day!)), [money.items, form.kind]);
  const dayText = form.day === today ? 'Hôm nay' : form.day === addDay(today, -1) ? 'Hôm qua' : dayBrief(form.day, today), dayLabel = spending ? 'Ngày' : 'Ngày nhận', mood = MOODS.find(m => m.id === form.emotion), method = METHODS.find(m => m.id === form.method);
  const words = stripVi(form.note.trim()), ideas = typing && spending ? often.filter(f => !words || stripVi(f.title).includes(words)) : [];
  const days = { value: form.day, today, side: 'past' as const, marks: mark, onPick: (day: string) => { patch({ day }); setOpen(null); } }, close = () => setOpen(null);
  const panel = open === 'day' ? { name: 'day', tone: 'late' as const, Icon: CalendarDays, label: dayLabel, value: dayText, onClose: close, body: <TicketDays weeks {...days} onMore={() => setOpen('calendar')} /> }
    : open === 'calendar' ? { name: 'day', tone: 'late' as const, Icon: CalendarDays, label: dayLabel, value: `Tháng ${Number(seen.slice(5))}${seen.slice(0, 4) === today.slice(0, 4) ? '' : `/${seen.slice(0, 4)}`}`, onClose: close, body: <TicketCalendar {...days} onMonth={setSeen} /> }
    : open === 'method' ? { name: 'method', tone: 'mint' as const, Icon: method?.Icon ?? Wallet, label: 'Trả bằng', value: form.method ? METHOD_LABELS[form.method] : 'Chưa chọn', onClose: close, body: <TicketTiles label="Cách trả" value={form.method} onPick={id => { patch({ method: id === form.method ? null : id }); setOpen(null); }} items={METHODS.map(m => ({ id: m.id, label: METHOD_LABELS[m.id], picture: m.picture }))} /> }
    : open === 'mood' ? { name: 'mood', tone: mood?.tone ?? 'yellow' as const, Icon: mood?.Icon ?? SmilePlus, label: 'Lúc chi, mình', value: mood?.label ?? 'Chưa ghi', onClose: close, body: <TicketTiles label="Cảm xúc lúc chi" columns={4} value={form.emotion ?? 'none'} onPick={id => { patch({ emotion: id === 'none' ? null : id }); setOpen(null); }} items={MOODS.map(m => ({ ...m, aria: m.id === 'none' ? 'Không ghi cảm xúc' : EMOTION_LABELS[m.id] }))} /> }
    : open === 'envelope' ? { name: 'envelope', tone: 'violet' as const, Icon: PiggyBank, label: 'Phần dành của kỳ', value: linked?.name ?? 'Không trừ', onClose: close, body: <TicketTiles label="Phần dành của kỳ" value={envelope} onPick={id => { setEnvelope(id); setSay(null); setOpen(null); }} items={[{ id: '', label: 'Không trừ vào phần nào' }, ...shares.map(e => ({ id: e.id, label: e.name }))]} /> } : null;
  const picture = spending ? (form.note.trim() ? linePicture({ title: form.note, income: false, category: form.category }) : CATEGORY_PICTURES[form.category]) : INCOME_PICTURES[form.source];
  return <WalletTicket asks title={form.id ? (spending ? 'Sửa khoản đã chi' : 'Sửa khoản đã thu') : spending ? 'Ghi khoản chi' : 'Ghi khoản thu'} tag={`${form.id ? 'Sửa' : 'Ghi'} khoản ${spending ? 'chi' : 'thu'}`} Icon={spending ? ArrowUpRight : ArrowDownLeft} tone={spending ? 'blue' : 'green'} onClose={onClose}
    swap={{ label: form.id ? `chạm để chuyển thành khoản ${spending ? 'thu' : 'chi'}` : spending ? 'chạm để ghi khoản thu' : 'chạm để ghi khoản chi', onSwap: swap }} art={<TicketArt id={picture} />} say={say} onHush={() => setSay(null)}
    stub={<><p className="wt-lead">{spending ? (form.category === 'Khác' ? 'Chi cho việc khác' : `Chi cho ${form.category}`) : INCOME_LEADS[form.source]}</p>
      <TicketAmount id={amountField} value={form.amount} onChange={amount => patch({ amount })} />
      <p className="wt-sub" data-bad={(room !== null && room.before < 0) || undefined}>{room ? (room.before < 0 ? `Vượt hạn mức ${brief(-room.before)}` : `Hạn mức còn ${brief(room.before)}`) : before > 0 ? `${monthName} đã ${spending ? 'chi' : 'thu'} ${brief(before)}` : `Khoản đầu tiên trong ${monthName.toLocaleLowerCase('vi')}`}</p>
      <TicketAdds value={form.amount} steps={spending ? undefined : INCOME_STEPS} onChange={amount => patch({ amount })} /></>}
    tear={form.id ? <TicketTear save="Lưu thay đổi" onSave={() => save(false)} side={{ label: 'Xoá', Icon: Trash2, aria: 'Xoá khoản này', onClick: () => setSay({ text: 'Chạm vào đây để xoá hẳn khoản này.', fix: remove }) }} /> : <TicketTear save={spending ? 'Lưu khoản chi' : 'Lưu khoản thu'} onSave={() => save(false)} side={{ label: 'Ghi tiếp', Icon: Plus, aria: 'Lưu rồi ghi tiếp khoản khác', onClick: () => save(true) }} />}>
    {open !== 'calendar' && (ideas.length > 0 ? <TicketChips key="often" hold label="Khoản hay ghi, chạm để điền sẵn" items={ideas.map(f => ({ key: f.key, label: upperFirst(f.title), note: hidden ? undefined : compactMoney(f.amount).join(''), picture: linePicture({ title: f.title, income: false, category: f.category }), data: f }))} picked={picked && form.note === picked.title ? picked.key : null} onPick={item => reuse(item.data)} />
      : spending ? <TicketChips key="category" label="Danh mục" items={CATEGORIES.map(c => ({ key: c, label: c, picture: CATEGORY_PICTURES[c], data: c }))} picked={form.category} onPick={item => { setChosen(true); patch({ category: item.data }); }} />
      : <TicketChips key="source" label="Nguồn thu" items={INCOME_SOURCES.map(c => ({ key: c, label: c, picture: INCOME_PICTURES[c], data: c }))} picked={form.source} onPick={item => { setChosen(true); patch({ source: item.data }); }} />)}
    <TicketList rows={spending ? shares.length ? 5 : 4 : 3} open={panel} tall={open === 'calendar'}>
      <TicketText id={noteField} tone="yellow" Icon={Pencil} label={spending ? 'Chi cho việc gì' : 'Tiền từ đâu'} value={form.note} max={linked ? 120 : 200} placeholder={spending ? 'cơm trưa, đổ xăng…' : `lương tháng ${Number(today.slice(5, 7))}…`} onChange={write} onFocus={() => setTyping(true)} onBlur={() => setTyping(false)}
        after={spending && !linked && <button type="button" className="wt-mood" data-row="mood" data-on={mood ? '' : undefined} aria-label={mood ? `Cảm xúc lúc chi: ${mood.label}` : 'Ghi cảm xúc lúc chi'} onClick={() => show('mood')}>{mood ? <mood.Icon size={20} strokeWidth={2.3} aria-hidden="true" /> : <SmilePlus size={19} strokeWidth={2.2} aria-hidden="true" />}</button>} />
      <TicketRow name="day" tone="late" Icon={CalendarDays} label={dayLabel} value={dayText} onOpen={() => show('day')} />
      {spending && !linked && <TicketRow name="method" tone="mint" Icon={method?.Icon ?? Wallet} label="Trả bằng" value={form.method ? METHOD_LABELS[form.method] : 'Chưa chọn'} soft={!form.method} onOpen={() => show('method')} />}
      {shares.length > 0 && <TicketRow name="envelope" tone="violet" Icon={PiggyBank} label="Phần dành của kỳ" value={linked?.name ?? 'Không trừ'} soft={!linked} onOpen={() => show('envelope')} />}
      {linked && <TicketRow tone="mint" Icon={Wallet} label={shareLeft !== null && shareLeft < 0 ? 'Phần này thiếu' : 'Phần này sẽ còn'} value={shareLeft === null ? 'Chưa đặt mức' : sumText(Math.abs(shareLeft))} sum soft={shareLeft === null} bad={shareLeft !== null && shareLeft < 0} />}
      {room ? <TicketRow tone="sky" Icon={TrendingDown} label={broken ? 'Vượt hạn mức' : typed ? 'Hạn mức sẽ còn' : 'Hạn mức còn'} value={sumText(Math.abs(room.after))} sum bad={broken} /> : <TicketRow tone="sky" Icon={spending ? TrendingDown : TrendingUp} label={`Tổng ${monthName.toLocaleLowerCase('vi')}`} value={sumText(sum)} sum />}
    </TicketList>
  </WalletTicket>;
}
