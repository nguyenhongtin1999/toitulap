'use client';
// Ví · Ba bảng nhập của bảng tiền: số dư đang có và kỳ tính; một khoản sắp chi, sắp thu hoặc cần dành; một món trong hóa đơn chung hay buổi đi chơi.
// Chỉ gom phần người dùng nhập rồi trả về cho finance-workspace.tsx lưu; không tự đổi số dư, không tự điền số tiền.
import { useState } from 'react';
import { ArrowDownLeft, ArrowUpRight, CalendarClock, CalendarSync, CheckCheck, CircleCheck, CircleX, RotateCcw } from 'lucide-react';
import { PanelActions, PanelAmount, PanelDay, PanelFacts, PanelGroup, PanelIdeas, PanelNote, PanelPick, PanelSelect, PanelSwitch, PanelText, WalletPanel, type PanelTicket } from './wallet-panel';
import { money, type CostLine, type MoneyLine } from '../lib/everyday';
import { readAmount } from '../lib/everyday-math.mjs';
import { monthEnd, settleAmount, weekEnd } from '../lib/wallet-panel';
import { dayMonth } from '../lib/wallet-widget';
import { INCOME_IDEAS, RESERVE_IDEAS, dueIdeas, dueMark } from '../lib/wallet-due';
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

type When = 'later' | 'month' | 'paid';
export type RepeatDraft = { title: string; amount: number; day: string; settled: boolean };
/** Một khoản tiền. Tên và ngày đổi thì hình và nhãn ở đầu bảng đổi theo, đúng như ô sẽ hiện ở Sắp đến hạn. */
export function LinePanel({ line, isNew, today, envelopes, taken, remaining, onSave, onRepeat, onDelete, onRefund, onClose }: {
  line: MoneyLine; isNew: boolean; today: string; envelopes: readonly { id: string; name: string }[] | null; taken: ReadonlySet<PictureId>; remaining: number | null;
  /** `envelopeId` chỉ có khi người dùng vừa đổi hũ; không đổi thì khoản giữ nguyên kỳ và hũ đã gán. */ onSave: (line: MoneyLine, envelopeId?: string | null) => boolean; onRepeat: ((draft: RepeatDraft) => boolean) | null; /** Trả về lời giải thích khi chưa xoá được. */ onDelete: () => string | null; onRefund: (() => void) | null; onClose: () => void;
}) {
  const [draft, setDraft] = useState(line), [monthly, setMonthly] = useState(false), [settled, setSettled] = useState(true), [envelope, setEnvelope] = useState(line.budget?.envelopeId ?? ''), [error, setError] = useState('');
  const patch = (next: Partial<MoneyLine>) => setDraft({ ...draft, ...next }), reserve = draft.kind === 'reserve', income = draft.kind === 'income', title = draft.title.trim(), settledAmount = settleAmount(draft.amount), amount = readAmount(settledAmount), unread = draft.amount !== '' && amount === null;
  const when: When = draft.paid ? 'paid' : monthly && !income && !reserve ? 'month' : 'later', nextMonth = when === 'month' && draft.day.slice(0, 7) > today.slice(0, 7), dayOfMonth = Number(draft.day.slice(8));
  const pick = (next: When) => { setMonthly(next === 'month'); patch({ paid: next === 'paid', ...(next === 'paid' && !reserve && (!draft.day || draft.day > today) ? { day: today } : next !== 'paid' && !reserve && !draft.day ? { day: today } : {}) }); };
  const mark = !reserve && draft.day ? dueMark(draft.day, today) : null, picture: PictureId = title || income ? linePicture({ title, income }) : reserve ? 'savings' : 'due';
  const ticket: PanelTicket | null = draft.paid ? { lines: ['Đã', income ? 'nhận' : reserve ? 'trả' : 'chi'], tone: 'done' } : mark && { lines: mark.ticket, tone: mark.tone };
  const ideas = reserve ? RESERVE_IDEAS : income ? INCOME_IDEAS : dueIdeas(taken, !!tetInfo(today)?.season);
  const options = (reserve ? [['later', 'Đang dành', CalendarClock], ['paid', 'Đã trả', CheckCheck]] : income ? [['later', 'Sắp nhận', CalendarClock], ['paid', 'Đã nhận', CheckCheck]] : [['later', isNew ? 'Một lần' : 'Chưa chi', CalendarClock], ...(onRepeat ? [['month', 'Mỗi tháng', CalendarSync]] : []), ['paid', 'Đã chi rồi', CheckCheck]]) as [When, string, typeof CalendarClock][];
  // Mỗi trạng thái nói đúng khoản sẽ nằm ở đâu, để không phải đoán vì sao “Đã chi” tăng hay không tăng.
  const note = reserve ? (draft.paid ? 'Khoản này thôi trừ vào phần còn chưa phân. Nhớ cập nhật số dư sau khi trả.' : 'Trừ vào phần còn chưa phân, chưa tính vào Đã chi.')
    : when === 'paid' ? (income ? 'Đã nhận tiền · tính vào Đã thu' : 'Đã chi rồi · tính vào Đã chi') + '. Số dư là số bạn tự nhập, không tự đổi theo.'
    : when === 'month' ? `Lặp lại ngày ${dayOfMonth === 31 ? 'cuối' : dayOfMonth} mỗi tháng, giữ ở Hóa đơn & định kỳ.`
    : `Chưa tính vào ${income ? 'Đã thu' : 'Đã chi'} cho tới khi bạn đánh dấu.`;
  const save = () => { if (when === 'month' && onRepeat ? onRepeat({ title, amount: amount!, day: draft.day, settled: nextMonth && settled }) : onSave({ ...draft, title, amount: settledAmount }, envelope === (line.budget?.envelopeId ?? '') ? undefined : envelope || null)) onClose(); };
  return <WalletPanel title={!isNew ? 'Chỉnh khoản tiền' : reserve ? 'Thêm khoản cần dành' : income ? 'Thêm khoản sắp thu' : 'Thêm khoản sắp chi'}
    note={reserve ? 'Giữ riêng cho việc cần, khỏi tiêu nhầm.' : draft.paid ? `Đã nằm trong Sổ chi tiêu, phần ${income ? 'đã thu' : 'đã chi'}.` : mark?.tone === 'late' ? `Đã ${mark.label}, ${income ? 'nhận' : 'trả'} xong nhớ đánh dấu.` : income ? 'Cộng vào dự tính đúng ngày tiền về.' : 'Hiện ở Sắp đến hạn theo đúng ngày.'} picture={picture} ticket={ticket} tone={draft.paid ? 'gray' : mark?.tone === 'late' ? 'late' : reserve ? 'yellow' : income ? 'mint' : 'violet'} onClose={onClose} error={error}
    footer={<PanelActions save={when === 'month' ? 'Lưu, lặp mỗi tháng' : 'Lưu khoản'} disabled={!title || unread || (when === 'month' && (!amount || !draft.day))} onSave={save} onDelete={isNew ? undefined : () => setError(onDelete() ?? '')} />}>
    {!reserve && <PanelPick hide look="segment" label="Loại khoản" value={draft.kind} onChange={kind => { if (kind !== 'expense') setMonthly(false); patch({ kind }); }} options={[{ id: 'expense', label: draft.paid ? 'Khoản chi' : 'Sắp chi', icon: <ArrowUpRight size={18} aria-hidden="true" /> }, { id: 'income', label: draft.paid ? 'Khoản thu' : 'Sắp thu', icon: <ArrowDownLeft size={18} aria-hidden="true" /> }] as { id: MoneyLine['kind']; label: string; icon: React.ReactNode }[]} />}
    <div className="wp-group"><PanelText label="Tên khoản" value={draft.title} max={120} placeholder={income ? 'Ví dụ: lương tháng 1' : 'Ví dụ: tiền nhà'} onChange={next => patch({ title: next })} />
      {(isNew || !title) && <PanelIdeas label="Gợi ý tên khoản" ideas={ideas.map(idea => ({ key: idea.title, title: idea.title, picture: idea.picture, data: idea.title }))} picked={name => name === title} onPick={name => patch({ title: name === title ? '' : name })} />}</div>
    <PanelAmount big label={reserve ? 'Số tiền cần dành' : !draft.paid ? 'Số tiền dự kiến' : income ? 'Số tiền đã thu' : 'Số tiền đã chi'} value={draft.amount} digits={11} max={99_999_999_999} income={income} onChange={next => patch({ amount: next })}
      blank={when === 'month' ? 'cần có để lặp mỗi tháng' : 'chưa biết thì để trống'} />
    <PanelPick hide look="segment" label="Trạng thái" value={when} onChange={pick} options={options.map(([id, label, Icon]) => ({ id, label, icon: <Icon size={17} aria-hidden="true" /> }))} />
    {!reserve && <PanelDay key={when === 'paid' ? 'past' : 'next'} label={when === 'paid' ? (income ? 'Ngày nhận' : 'Ngày chi') : when === 'month' ? 'Hạn trả gần nhất' : income ? 'Ngày tiền về' : 'Ngày đến hạn'} value={draft.day} onChange={day => patch({ day })} today={today} side={when === 'paid' ? 'past' : 'next'} max={when === 'paid' ? today : undefined} />}
    {nextMonth && <PanelSwitch label={`Tháng ${Number(today.slice(5, 7))} đã trả rồi`} note={settled ? `Kỳ tới là ngày ${dayMonth(draft.day)}.` : `Tháng ${Number(today.slice(5, 7))} sẽ hiện là quá hạn cho tới khi bạn bấm Đã trả.`} checked={settled} onChange={setSettled} />}
    {envelopes && draft.kind === 'expense' && when !== 'month' && <PanelSelect label="Phần dành của kỳ" optional value={envelope} onChange={setEnvelope}><option value="">Chưa gán hũ</option>{envelopes.map(e => <option key={e.id} value={e.id}>{e.name}</option>)}</PanelSelect>}
    {reserve && remaining !== null && !draft.paid && amount !== null && <PanelFacts rows={[{ label: 'Còn chưa phân lúc này', value: money(remaining) }, remaining < amount ? { label: 'Sau khoản này còn thiếu', value: money(amount - remaining), tone: 'bad' } : { label: 'Sau khoản này còn', value: money(remaining - amount), tone: 'good' }]} />}
    <PanelNote>{note}</PanelNote>
    {onRefund && draft.paid && draft.kind === 'expense' && <button type="button" className="life-secondary" onClick={onRefund}><RotateCcw size={18} aria-hidden="true" />Ghi tiền được hoàn</button>}
  </WalletPanel>;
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
