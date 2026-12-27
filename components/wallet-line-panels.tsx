'use client';
// Ví · Hai bảng nhập của bảng tiền: số dư đang có và kỳ tính (mẫu 268); một khoản sắp chi, sắp thu hoặc cần dành (mẫu 260).
// Chỉ gom phần người dùng nhập rồi trả về cho finance-workspace.tsx lưu; không tự đổi số dư, không tự điền số tiền.
import { useId, useState } from 'react';
import { CalendarClock, CalendarDays, CheckCheck, CircleCheck, CircleX, NotebookPen, PiggyBank, ReceiptText, Repeat as RepeatIcon, RotateCcw, Trash2, Wallet, WalletCards } from 'lucide-react';
import { RowInput, TicketAdds, TicketAmount, TicketArt, TicketCalendar, TicketChips, TicketDays, TicketFold, TicketLink, TicketList, TicketRow, TicketSwitch, TicketTear, TicketText, TicketWords, WalletTicket, dropKeyboard, type TicketSay } from './wallet-ticket';
import { TicketPair } from './wallet-ticket-parts';
import { TicketForm } from './wallet-ticket-form';
import { money, type MoneyLine } from '../lib/everyday';
import { readAmount } from '../lib/everyday-math.mjs';
import type { RepeatEvery } from '../lib/commitments';
import { vnd } from '../lib/ledger';
import { dayBrief, monthEnd, settleAmount, upperFirst, weekEnd } from '../lib/wallet-panel';
import { dayMonth, daysUntil, weekdayName } from '../lib/wallet-widget';
import { INCOME_IDEAS, RESERVE_IDEAS, dueIdeas } from '../lib/wallet-due';
import { linePicture, type PictureId } from '../lib/wallet-picture';
import { tetInfo } from '../lib/money-long';

/** Số dư nhập tay tối đa 200 triệu đồng. */
export const BALANCE_MAX_VND = 200_000_000;

export type BalanceDraft = { balance: string; end: string; excludesFund: boolean };
/** `cycle`: đang dùng kế hoạch theo kỳ thì chỉ đối chiếu số tiền, ngày cuối kỳ nằm trong kế hoạch. */
export function BalancePanel({ balance, end, reserved, cycle, today, error, onSave, onClose }: { balance: string; end: string; reserved: number; cycle: boolean; today: string; error?: string; onSave: (draft: BalanceDraft) => boolean; onClose: () => void }) {
  const [draft, setDraft] = useState<BalanceDraft>({ balance, end, excludesFund: false }), settled = settleAmount(draft.balance), value = readAmount(settled), before = readAmount(balance), gap = value !== null && before !== null ? value - before : 0, over = value !== null && value > BALANCE_MAX_VND, short = value !== null && value < reserved;
  const week = weekEnd(today), month = monthEnd(today), marks = [...(week < month ? [{ day: week, top: 'Hết tuần', text: dayMonth(week) }] : []), { day: month, top: 'Cuối tháng', text: dayMonth(month) }, ...(week < month ? [] : [{ day: monthEnd(month, 1), top: 'Hết tháng sau', text: dayMonth(monthEnd(month, 1)) }])];
  return <TicketForm title={cycle ? 'Đối chiếu tiền hiện có' : 'Số tiền & kỳ tính'} tag="Tiền hiện có" Icon={Wallet} tone="blue" picture="wallet" onClose={onClose} error={error}
    lead="Đang có trong tay" amount={{ label: 'Số dư hiện tại', value: draft.balance, max: BALANCE_MAX_VND, digits: 9, steps: [100_000, 500_000, 1_000_000, 5_000_000], onChange: next => setDraft({ ...draft, balance: next }) }} bad={over}
    sub={over || !gap ? `Nhập được tới ${money(BALANCE_MAX_VND)}` : `${gap > 0 ? 'Hơn' : 'Ít hơn'} lần trước ${money(Math.abs(gap))}`}
    rows={[
      !cycle && { kind: 'day', name: 'end', tone: 'late', Icon: CalendarDays, label: 'Tính đến', fold: true, optional: true, empty: 'Mọi khoản đã ghi', marks, value: draft.end, today, onChange: next => setDraft({ ...draft, end: next }) },
      { kind: 'fact', name: 'keep', tone: 'yellow', Icon: PiggyBank, label: 'Cần dành riêng', value: money(reserved) },
      { kind: 'fact', name: 'free', tone: short ? 'late' : 'mint', Icon: WalletCards, label: short ? 'Còn thiếu' : 'Còn chưa phân', value: value === null ? 'Chưa nhập số dư' : money(Math.abs(value - reserved)), soft: value === null, bad: short },
      cycle && { kind: 'switch', name: 'fund', tone: 'violet', Icon: CheckCheck, label: 'Đã trừ phần quỹ để riêng', hint: 'bật khi số trên không còn gồm quỹ bạn đang giữ riêng', checked: draft.excludesFund, onChange: excludesFund => setDraft({ ...draft, excludesFund }) },
    ]}
    after={<TicketPair items={[{ tone: 'mint', Icon: CircleCheck, title: 'Tính cả', text: 'Tiền\u00a0mặt, tài\u00a0khoản, ví\u00a0điện\u00a0tử.' }, { tone: 'late', Icon: CircleX, title: 'Không tính', text: 'Tiền\u00a0chưa\u00a0về, tiền\u00a0cọc, quỹ\u00a0để\u00a0riêng.' }]} />}
    checks={[{ bad: draft.balance !== '' && value === null, text: 'Chưa đọc được số tiền. Ví dụ: 5000000 hoặc 5tr.', at: 'amount' }, { bad: over, text: `Nhập được tới ${money(BALANCE_MAX_VND)}.`, at: 'amount' }, { bad: cycle && value === null, text: 'Nhập số tiền đang có.', at: 'amount' }, { bad: cycle && !draft.excludesFund, text: 'Trừ phần quỹ để riêng ra rồi bật dòng cuối.', at: 'fund' }]}
    save="Lưu số tiền" onSave={() => { if (onSave({ ...draft, balance: settled })) onClose(); }} />;
}

type Repeat = 'once' | RepeatEvery;
export type RepeatDraft = { title: string; amount: number; day: string; every: RepeatEvery };
const REPEATS: readonly { id: Repeat; label: string }[] = [{ id: 'once', label: 'Một lần' }, { id: 'week', label: 'Mỗi tuần' }, { id: 'month', label: 'Mỗi tháng' }, { id: 'year', label: 'Mỗi năm' }];
/** Khoản sắp chi, sắp thu hoặc cần dành, trình bày theo mẫu 260: dòng nào đang mở thì lựa chọn nằm ngay dưới dòng ấy, các dòng khác vẫn thấy giá trị.
    Tên và ngày đổi thì hình và lời trên cuống vé đổi theo, đúng như ô sẽ hiện ở Sắp đến hạn. */
export function LinePanel({ line, isNew, today, hidden, envelopes, taken, marks, remaining, after, onSave, onRepeat, onDelete, onRefund, onClose }: {
  line: MoneyLine; isNew: boolean; today: string; /** Đang ẩn số tiền ở trang Ví. */ hidden?: boolean; envelopes: readonly { id: string; name: string }[] | null; taken: ReadonlySet<PictureId>; /** Ngày đã có khoản khác, chấm trên lịch. */ marks: ReadonlySet<string>;
  /** Tiền còn chưa phân, cho khoản cần dành. */ remaining: number | null; /** Số dư dự tính cuối ngày ấy khi có thêm khoản này; null khi chưa nhập số dư. */ after: (line: { id: string; day: string; amount: number }) => number | null;
  /** `envelopeId` chỉ có khi người dùng vừa đổi hũ; không đổi thì khoản giữ nguyên kỳ và hũ đã gán. */ /** Trả về true khi đã lưu, hoặc lời giải thích vì sao chưa lưu được. */ onSave: (line: MoneyLine, envelopeId?: string | null) => true | string; onRepeat: ((draft: RepeatDraft) => boolean) | null; /** Trả về lời giải thích khi chưa xoá được. */ onDelete: () => string | null; onRefund: (() => void) | null; onClose: () => void;
}) {
  const field = useId(), titleField = `${field}title`, amountField = `${field}amount`;
  const [draft, setDraft] = useState(line), [repeat, setRepeat] = useState<Repeat>('once'), [envelope, setEnvelope] = useState(line.budget?.envelopeId ?? ''), [say, setSay] = useState<TicketSay | null>(null);
  const [open, setOpen] = useState<'title' | 'day' | 'repeat' | 'envelope'>(line.title ? 'day' : 'title'), [calendar, setCalendar] = useState(false), [seen, setSeen] = useState(today.slice(0, 7));
  const patch = (next: Partial<MoneyLine>) => { setDraft({ ...draft, ...next }); setSay(null); }, focus = (id: string) => () => { setCalendar(false); document.getElementById(id)?.focus(); };
  // Luôn có đúng một dòng đang mở: khép dòng này thì phần chọn ngày (hoặc gợi ý tên) mở ra, vé không đổi chiều cao.
  const toggle = (row: typeof open) => () => { dropKeyboard(); setOpen(open !== row ? row : row === 'day' ? 'title' : 'day'); };
  const reserve = draft.kind === 'reserve', income = draft.kind === 'income', paid = draft.paid, title = draft.title.trim(), settled = settleAmount(draft.amount), amount = readAmount(settled), unread = draft.amount !== '' && amount === null, side = paid ? 'past' as const : 'next' as const;
  const every = repeat !== 'once' && !income && !reserve && !paid && onRepeat ? repeat : null, days = draft.day ? daysUntil(today, draft.day) : null, late = !paid && !reserve && days !== null && days < 0, picture: PictureId = title || income ? linePicture({ title, income }) : reserve ? 'savings' : 'due';
  const ideas = reserve ? RESERVE_IDEAS : income ? INCOME_IDEAS : dueIdeas(taken, !!tetInfo(today)?.season), noun = reserve ? 'khoản cần dành' : `khoản ${paid ? (income ? 'đã thu' : 'đã chi') : income ? 'sắp thu' : 'sắp chi'}`;
  const left = reserve ? (remaining === null ? null : remaining - (amount ?? 0)) : draft.day ? after({ id: draft.id, day: draft.day, amount: (amount ?? 0) * (income ? 1 : -1) }) : null, foldable = isNew || !line.title;
  const save = () => {
    if (!title) { setSay({ text: 'Đặt tên khoản trước khi lưu.', fix: focus(titleField) }); return; }
    if (unread) { setSay({ text: 'Chưa đọc được số tiền. Ví dụ: 500000 hoặc 500k.', fix: focus(amountField) }); return; }
    if (every) {
      if (!amount) { setSay({ text: 'Khoản lặp lại cần có số tiền.', fix: focus(amountField) }); return; }
      if (onRepeat!({ title, amount, day: draft.day || today, every })) onClose(); else setSay({ text: 'Chưa lưu được. Thử lại sau giây lát.' });
      return;
    }
    const saved = onSave({ ...draft, title, amount: settled }, envelope === (line.budget?.envelopeId ?? '') ? undefined : envelope || null);
    if (saved === true) onClose(); else setSay({ text: saved });
  };
  const settle = (next: boolean) => patch({ paid: next, ...(reserve ? {} : next && (!draft.day || draft.day > today) || !next && !draft.day ? { day: today } : {}) });
  const pick = { value: draft.day, today, side, marks, onPick: (day: string) => { patch({ day }); setCalendar(false); } }, dayLabel = paid ? (income ? 'Ngày nhận' : 'Ngày chi') : income ? 'Ngày tiền về' : 'Đến hạn';
  const nameProps = { id: titleField, label: 'Khoản', value: draft.title, max: 120, placeholder: income ? `lương tháng ${Number(today.slice(5, 7))}…` : reserve ? 'tiền nhà, học phí…' : 'tiền điện, tiền nhà…', onChange: (next: string) => patch({ title: next }) };
  const rows = 3 + Number(!isNew) + Number(!!onRefund && paid && !income) + Number(isNew && !income && !!onRepeat) + Number(!!envelopes && !income && !every);
  return <WalletTicket asks title={isNew ? `Thêm ${noun}` : 'Chỉnh khoản tiền'} tag={upperFirst(noun)} Icon={reserve ? PiggyBank : paid ? CheckCheck : CalendarClock} tone={income ? 'green' : 'yellow'} className="wt-due" onClose={onClose}
    swap={reserve ? undefined : { label: income ? 'chạm để đổi sang tiền ra' : 'chạm để đổi sang tiền vào', onSwap: () => { setRepeat('once'); if (open === 'repeat' || open === 'envelope') setOpen('day'); patch({ kind: income ? 'expense' : 'income' }); } }}
    art={<TicketArt id={picture} frame={[118, 134]} />} say={say} onHush={() => setSay(null)}
    stub={<><p className="wt-lead">{title || (reserve ? 'Để dành cho việc gì?' : paid ? 'Khoản này là gì?' : income ? 'Sắp nhận khoản nào?' : 'Sắp chi cho việc gì?')}</p>
      <TicketAmount id={amountField} label={reserve ? 'Số tiền cần dành' : !paid ? 'Số tiền dự kiến' : income ? 'Số tiền đã thu' : 'Số tiền đã chi'} value={draft.amount} digits={11} max={99_999_999_999} onChange={next => patch({ amount: next })} />
      <p className="wt-sub" data-bad={late || undefined}>{reserve ? (paid ? 'Đã trả, thôi giữ riêng' : 'Giữ riêng, khỏi tiêu nhầm') : days === null ? 'Chưa chọn ngày' : `${days > 180 || days < -180 ? dayBrief(draft.day, today) : `${weekdayName(draft.day)} ${dayMonth(draft.day)}`}, ${days === 0 ? 'hôm nay' : days === 1 ? 'ngày mai' : days > 0 ? `còn ${days} ngày` : paid ? (days === -1 ? 'hôm qua' : `${-days} ngày trước`) : `trễ ${-days} ngày`}`}</p>
      <TicketAdds value={draft.amount} max={99_999_999_999} steps={income ? [50_000, 100_000, 500_000, 1_000_000] : undefined} onChange={next => patch({ amount: next })} /></>}
    tear={<TicketTear save={isNew ? `Lưu ${noun}` : 'Lưu thay đổi'} onSave={save} side={isNew ? undefined : { label: 'Xoá', Icon: Trash2, aria: 'Xoá khoản này', onClick: () => setSay({ text: 'Chạm vào đây để xoá khoản này.', fix: () => { const why = onDelete(); if (why) setSay({ text: why }); } }) }} />}>
    <TicketList rows={rows} open={calendar ? { name: 'day', tone: 'late', Icon: CalendarDays, label: dayLabel, value: `Tháng ${Number(seen.slice(5))}${seen.slice(0, 4) === today.slice(0, 4) ? '' : `/${seen.slice(0, 4)}`}`, onClose: () => setCalendar(false), body: <TicketCalendar key={side} {...pick} onMonth={setSeen} /> } : null}>
      {foldable ? <TicketFold tone="yellow" Icon={ReceiptText} label="Khoản" open={reserve || open === 'title'} onOpen={toggle('title')} fixed={reserve} field={<RowInput {...nameProps} onFocus={() => setOpen('title')} />}>
        <TicketChips hold label="Gợi ý tên khoản" items={ideas.map(idea => ({ key: idea.title, label: idea.title, picture: idea.picture, data: idea.title }))} picked={ideas.some(idea => idea.title === title) ? title : null} onPick={item => { patch({ title: item.data === title ? '' : item.data }); if (item.data !== title) dropKeyboard(); }} /></TicketFold>
        : <TicketText tone="yellow" Icon={ReceiptText} {...nameProps} />}
      {!reserve && <TicketFold tone="late" Icon={CalendarDays} label={dayLabel} value={!draft.day ? 'Chưa chọn' : days === 0 ? 'Hôm nay' : days === 1 ? 'Ngày mai' : days === -1 && paid ? 'Hôm qua' : dayBrief(draft.day, today)} soft={!draft.day} open={open === 'day' || !foldable && open === 'title'} fixed={!foldable && open !== 'envelope'} onOpen={toggle('day')}><TicketDays key={side} {...pick} onMore={() => { dropKeyboard(); setCalendar(true); }} /></TicketFold>}
      {isNew && !income && !reserve && onRepeat && <TicketFold tone="mint" Icon={RepeatIcon} label="Lặp lại" value={REPEATS.find(r => r.id === repeat)!.label} open={open === 'repeat'} onOpen={toggle('repeat')}><TicketWords label="Lặp lại" value={repeat} onPick={next => { setSay(null); setRepeat(next); }} items={REPEATS} /></TicketFold>}
      {envelopes && !income && !reserve && !every && <TicketFold tone="violet" Icon={PiggyBank} label="Phần dành của kỳ" value={envelopes.find(e => e.id === envelope)?.name ?? 'Chưa gán'} soft={!envelope} open={open === 'envelope'} onOpen={toggle('envelope')}><TicketChips label="Phần dành của kỳ" picked={envelope} onPick={item => { setSay(null); setEnvelope(item.data); }} items={[{ key: '', label: 'Chưa gán', data: '' }, ...envelopes.map(e => ({ key: e.id, label: e.name, data: e.id }))]} /></TicketFold>}
      {!isNew && <TicketSwitch tone="mint" Icon={CheckCheck} label={reserve ? 'Đã trả' : income ? 'Đã nhận tiền' : 'Đã chi rồi'} hint={reserve ? 'thôi trừ vào phần còn chưa phân' : `tính vào ${income ? 'Đã thu' : 'Đã chi'}`} checked={paid} onChange={settle} />}
      {!isNew && onRefund && paid && !income && !reserve && <TicketLink tone="sky" Icon={RotateCcw} label="Ghi tiền được hoàn" onOpen={onRefund} />}
      {/* Dòng cuối nói khoản này làm số nào thay đổi, để không phải đoán vì sao “Đã chi” tăng hay không tăng. */}
      {paid ? (reserve ? <TicketRow tone="sky" Icon={Wallet} label="Nhớ sửa lại số dư" value="sau khi trả" soft /> : <TicketRow tone="sky" Icon={NotebookPen} label={income ? 'Tính vào Đã thu' : 'Tính vào Đã chi'} value={`Tháng ${Number((draft.day || today).slice(5, 7))}`} />)
        : left === null ? <TicketRow tone="sky" Icon={Wallet} label="Sau khoản này còn" value={reserve || draft.day ? 'Chưa nhập số dư' : 'Chọn ngày để xem'} soft />
        : <TicketRow tone="sky" Icon={Wallet} label={!amount ? (reserve ? 'Còn chưa phân' : left < 0 ? 'Tới hôm đó thiếu' : 'Tới hôm đó còn') : `Sau khoản này ${left < 0 ? 'thiếu' : 'còn'}`} value={hidden ? '••••' : vnd(Math.abs(left))} sum bad={left < 0} />}
    </TicketList>
  </WalletTicket>;
}
