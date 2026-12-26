'use client';
// Ví · Ba bảng nhập của bảng tiền: số dư đang có và kỳ tính; một khoản sắp chi, sắp thu hoặc cần dành; một món trong hóa đơn chung hay buổi đi chơi.
// Chỉ gom phần người dùng nhập rồi trả về cho finance-workspace.tsx lưu; không tự đổi số dư, không tự điền số tiền.
import { useId, useState } from 'react';
import { CalendarClock, CalendarDays, CheckCheck, CircleCheck, CircleX, NotebookPen, PiggyBank, ReceiptText, Repeat as RepeatIcon, RotateCcw, Trash2, Wallet } from 'lucide-react';
import { PanelActions, PanelAmount, PanelDay, PanelFacts, PanelGroup, PanelIdeas, PanelNote, PanelSwitch, PanelText, WalletPanel } from './wallet-panel';
import { RowInput, TicketAdds, TicketAmount, TicketArt, TicketCalendar, TicketChips, TicketDays, TicketFold, TicketLink, TicketList, TicketRow, TicketSwitch, TicketTear, TicketText, TicketWords, WalletTicket, dropKeyboard, type TicketSay } from './wallet-ticket';
import { money, type CostLine, type MoneyLine } from '../lib/everyday';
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
  const [draft, setDraft] = useState<BalanceDraft>({ balance, end, excludesFund: false }), settled = settleAmount(draft.balance), value = readAmount(settled), before = readAmount(balance), gap = value !== null && before !== null ? value - before : 0, over = value !== null && value > BALANCE_MAX_VND;
  const week = weekEnd(today), month = monthEnd(today), cells = [...(week < month ? [{ day: week, top: 'Hết tuần', text: dayMonth(week) }] : []), { day: month, top: 'Cuối tháng', text: dayMonth(month) }, ...(week < month ? [] : [{ day: monthEnd(month, 1), top: 'Hết tháng sau', text: dayMonth(monthEnd(month, 1)) }])];
  return <WalletPanel title={cycle ? 'Đối chiếu tiền hiện có' : 'Số tiền & kỳ tính'} note="Số tiền bạn đang có thật lúc này." picture="wallet" tone="sky" initialFocus={balance ? 'panel' : 'field'} onClose={onClose} error={error}
    footer={<PanelActions save="Lưu số tiền" disabled={over || (draft.balance !== '' && value === null) || (cycle && (!draft.excludesFund || value === null))} onSave={() => { if (!over && onSave({ ...draft, balance: settled })) onClose(); }} />}>
    <PanelAmount big label="Số dư hiện tại" value={draft.balance} max={BALANCE_MAX_VND} digits={9} steps={[100_000, 500_000, 1_000_000, 5_000_000]} onChange={next => setDraft({ ...draft, balance: next })}
      hint={gap ? `${gap > 0 ? 'Nhiều hơn' : 'Ít hơn'} số đang ghi ${money(Math.abs(gap))}.` : `Nhập được tới ${money(BALANCE_MAX_VND)}.`} />
    {!cycle && <PanelDay label="Tính đến ngày" optional value={draft.end} onChange={day => setDraft({ ...draft, end: day })} today={today} cells={cells} empty="Tính mọi khoản đã ghi" />}
    {value !== null && !over && <PanelFacts rows={[{ label: 'Cần dành riêng', value: money(reserved) }, value < reserved ? { label: 'Còn thiếu', value: money(reserved - value), tone: 'bad' } : { label: 'Còn chưa phân', value: money(value - reserved), tone: 'good' }]} />}
    <ul className="wp-split"><li><CircleCheck size={17} aria-hidden="true" /><span><b>Tính cả</b> tiền mặt, tài khoản, ví điện tử.</span></li><li data-off=""><CircleX size={17} aria-hidden="true" /><span><b>Không tính</b> thu chưa về, cọc, quỹ để riêng.</span></li></ul>
    {cycle && <PanelSwitch label="Đã trừ phần quỹ để riêng" note="Bật khi số trên không còn gồm quỹ bạn đang giữ riêng." checked={draft.excludesFund} onChange={excludesFund => setDraft({ ...draft, excludesFund })} />}
  </WalletPanel>;
}

type Repeat = 'once' | RepeatEvery;
export type RepeatDraft = { title: string; amount: number; day: string; every: RepeatEvery };
const REPEATS: readonly { id: Repeat; label: string }[] = [{ id: 'once', label: 'Một lần' }, { id: 'week', label: 'Mỗi tuần' }, { id: 'month', label: 'Mỗi tháng' }, { id: 'year', label: 'Mỗi năm' }];
/** Khoản sắp chi, sắp thu hoặc cần dành, trình bày theo mẫu 260: dòng nào đang mở thì lựa chọn nằm ngay dưới dòng ấy, các dòng khác vẫn thấy giá trị.
    Tên và ngày đổi thì hình và lời trên cuống vé đổi theo, đúng như ô sẽ hiện ở Sắp đến hạn. */
export function LinePanel({ line, isNew, today, hidden, envelopes, taken, marks, remaining, after, onSave, onRepeat, onDelete, onRefund, onClose }: {
  line: MoneyLine; isNew: boolean; today: string; /** Đang ẩn số tiền ở trang Ví. */ hidden?: boolean; envelopes: readonly { id: string; name: string }[] | null; taken: ReadonlySet<PictureId>; /** Ngày đã có khoản khác, chấm trên lịch. */ marks: ReadonlySet<string>;
  /** Tiền còn chưa phân, cho khoản cần dành. */ remaining: number | null; /** Số dư dự tính cuối ngày ấy khi có thêm khoản này; null khi chưa nhập số dư. */ after: (line: { id: string; day: string; amount: number }) => number | null;
  /** `envelopeId` chỉ có khi người dùng vừa đổi hũ; không đổi thì khoản giữ nguyên kỳ và hũ đã gán. */ onSave: (line: MoneyLine, envelopeId?: string | null) => boolean; onRepeat: ((draft: RepeatDraft) => boolean) | null; /** Trả về lời giải thích khi chưa xoá được. */ onDelete: () => string | null; onRefund: (() => void) | null; onClose: () => void;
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
    if (onSave({ ...draft, title, amount: settled }, envelope === (line.budget?.envelopeId ?? '') ? undefined : envelope || null)) onClose(); else setSay({ text: 'Chưa lưu được. Kiểm tra bộ nhớ của trình duyệt rồi thử lại.' });
  };
  const settle = (next: boolean) => patch({ paid: next, ...(reserve ? {} : next && (!draft.day || draft.day > today) || !next && !draft.day ? { day: today } : {}) });
  const pick = { value: draft.day, today, side, marks, onPick: (day: string) => { patch({ day }); setCalendar(false); } }, dayLabel = paid ? (income ? 'Ngày nhận' : 'Ngày chi') : income ? 'Ngày tiền về' : 'Đến hạn';
  const nameProps = { id: titleField, label: 'Khoản', value: draft.title, max: 120, placeholder: income ? `lương tháng ${Number(today.slice(5, 7))}…` : reserve ? 'tiền nhà, học phí…' : 'tiền điện, tiền nhà…', onChange: (next: string) => patch({ title: next }) };
  const rows = 3 + Number(!isNew) + Number(!!onRefund && paid && !income) + Number(isNew && !income && !!onRepeat) + Number(!!envelopes && !income && !every);
  return <WalletTicket title={isNew ? `Thêm ${noun}` : 'Chỉnh khoản tiền'} tag={upperFirst(noun)} Icon={reserve ? PiggyBank : paid ? CheckCheck : CalendarClock} tone={income ? 'green' : 'yellow'} className="wt-due" onClose={onClose}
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

/** Một món trong hóa đơn đang chia hoặc một chi phí của buổi đi chơi. `people`: có danh sách tên khi chia theo món. */
const COST_IDEAS: Record<'outing' | 'bill', readonly { title: string; picture: PictureId }[]> = {
  bill: [{ title: 'Đồ ăn', picture: 'meal' }, { title: 'Đồ uống', picture: 'market' }, { title: 'Phòng', picture: 'home' }, { title: 'Đi lại', picture: 'travel' }, { title: 'Quà', picture: 'gift' }],
  outing: [{ title: 'Vé vào cửa', picture: 'fun' }, { title: 'Ăn uống', picture: 'meal' }, { title: 'Đi lại', picture: 'scooter' }, { title: 'Cà phê', picture: 'friends' }, { title: 'Quà', picture: 'gift' }],
};
export function CostPanel({ type, line, isNew, names, count, onSave, onDelete, onClose }: { type: 'outing' | 'bill'; line: CostLine; isNew: boolean; names: readonly string[] | null; count: number; onSave: (line: CostLine) => boolean; onDelete: () => void; onClose: () => void }) {
  const [draft, setDraft] = useState(line), title = draft.title.trim(), settled = settleAmount(draft.amount), amount = readAmount(settled), sharing = names ? draft.people.length : count;
  const toggle = (id: string) => setDraft({ ...draft, people: draft.people.includes(id) ? draft.people.filter(p => p !== id) : [...draft.people, id] });
  return <WalletPanel title={isNew ? (type === 'bill' ? 'Thêm món, khoản chi' : 'Thêm chi phí') : 'Sửa món, khoản chi'} note={type === 'bill' ? 'Ghi đúng giá trên hóa đơn để chia cho đủ.' : 'Dự tính trước cho buổi hẹn, chưa phải hóa đơn.'} picture={title ? linePicture({ title, income: false }) : type === 'bill' ? 'bill' : 'friends'} tone={type === 'bill' ? 'peach' : 'pink'} onClose={onClose}
    footer={<PanelActions save="Lưu khoản" disabled={!title || (draft.amount !== '' && amount === null)} onSave={() => { if (onSave({ ...draft, title, amount: settled })) onClose(); }} onDelete={isNew ? undefined : onDelete} />}>
    <div className="wp-group"><PanelText label="Tên khoản" value={draft.title} max={120} placeholder={type === 'bill' ? 'Ví dụ: lẩu, đồ uống' : 'Ví dụ: vé xem phim'} onChange={next => setDraft({ ...draft, title: next })} />
      {(isNew || !title) && <PanelIdeas label="Gợi ý tên khoản" ideas={COST_IDEAS[type].map(i => ({ key: i.title, title: i.title, picture: i.picture, data: i.title }))} picked={name => name === title} onPick={name => setDraft({ ...draft, title: name === title ? '' : name })} />}</div>
    <PanelAmount big label="Số tiền" value={draft.amount} digits={11} max={99_999_999_999} onChange={next => setDraft({ ...draft, amount: next })} blank="chưa biết giá thì để trống" />
    {names && <PanelGroup label="Ai dùng món này" side={`${draft.people.length}/${names.length} người`}><div className="wp-chips">{names.map((name, i) => <button type="button" key={i} aria-pressed={draft.people.includes(String(i))} onClick={() => toggle(String(i))}><span>{name || `Người ${i + 1}`}</span></button>)}</div></PanelGroup>}
    {amount !== null && amount > 0 && sharing > 1 && <PanelNote tone="good">Chia đều {sharing} người: mỗi người khoảng {money(Math.ceil(amount / sharing))}.</PanelNote>}
  </WalletPanel>;
}
