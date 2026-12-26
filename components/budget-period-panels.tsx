'use client';
// Ví · Bảng tấm vé của kế hoạch theo kỳ (mẫu 266, 267, 269, 274, 276, 277): bốn bước chia sáu hũ, xem và chỉnh một hũ, khoản cần dành, nhìn lại và kết thúc kỳ.
// Bảng chỉ trình bày và gom phần người dùng nhập; mọi lệnh ghi vẫn ở wallet-budget-workspace.tsx.
import { useState, type ReactNode } from 'react';
import { ArrowDown, ArrowLeftRight, ArrowRight, ArrowUp, ArrowUpRight, BellRing, CheckCheck, ChevronLeft, ChevronRight, ClipboardCheck, Download, FileText, HandCoins, History, Layers, Link2, PiggyBank, Plus, ReceiptText, RefreshCw, Route, Search, ShieldCheck, TrendingDown, TriangleAlert, UserCheck, Wallet, WalletCards } from 'lucide-react';
import { TicketLink, TicketList, TicketSticker, TicketWords } from './wallet-ticket';
import { JarLevel, TicketEmpty, TicketFind, TicketFound, TicketGoal, TicketJars, TicketStage, TicketStep, TicketSums } from './wallet-ticket-parts';
import { TicketForm, dayField, figureOf, type TicketFormProps, type TicketRows } from './wallet-ticket-form';
import { useMoneyText } from './wallet-amount';
import type { BudgetCycle, BudgetCycleSummary, BudgetDraft, BudgetEnvelope, BudgetEnvelopeSummary, BudgetImportCandidate, BudgetTone } from '../lib/wallet-budget-types';
import type { MoneyLine } from '../lib/everyday';
import { foldText, readAmount } from '../lib/everyday-math.mjs';
import { vnd } from '../lib/ledger';
import { RESERVE_IDEAS, dueMark } from '../lib/wallet-due';
import { monthEnd } from '../lib/wallet-panel';
import { addDay, compactMoney, dayMonth, dayName, daysUntil, roundMoney } from '../lib/wallet-widget';
import { linePicture } from '../lib/wallet-picture';

const known = (n: number | null) => n === null ? 'Chưa biết' : vnd(n), fullDate = (day: string) => day ? day.split('-').reverse().join('/') : 'chưa chọn ngày';
/** Hũ thiết yếu và dự phòng: giảm thì phải xem lại phần cần giữ. */
const PRIORITY = ['emergency', 'required', 'groceries', 'essentials'];
type Jar = Pick<BudgetEnvelope, 'id' | 'key' | 'tone' | 'name'>;
const JarArt = ({ item, level = .7 }: { item: Pick<BudgetEnvelope, 'key' | 'tone'>; level?: number }) => <TicketSticker frame={[112, 124]}><JarLevel item={item} level={level} size={[104, 118]} /></TicketSticker>;
/** Bớt, thêm phần dành của một hũ; ô trống là chưa biết, khác với 0 đồng. */
function JarStep({ id, name, label, value, onChange, max, step = 50_000, placeholder = 'Chưa biết' }: { id: string; name: string; label: ReactNode; value: number | null; onChange: (value: number | null) => void; max?: number; step?: number; placeholder?: string }) {
  const [text, setText] = useMoneyText(value, onChange);
  return <TicketStep id={id} name={name} label={label} value={text} onChange={setText} max={max} step={step} placeholder={placeholder} />;
}
const JarName = ({ item, note }: { item: Jar; note?: ReactNode }) => <span className="wt-jarname"><JarLevel item={item} level={.6} size={[30, 34]} /><span><b>{item.name}</b>{note && <small>{note}</small>}</span></span>;
/** Chưa lưu được thì phần đang nhập vẫn còn: tải về, hoặc mở bản đang lưu để so. */
export type Rescue = { error: string; onDownload: () => void; onReload: () => void };
const rescued = ({ error, onDownload, onReload }: Rescue, more?: ReactNode): Pick<TicketFormProps, 'error' | 'after'> => ({ error, after: error || more ? <>{more}{error && <TicketList rows={2}><TicketLink tone="sky" Icon={Download} label="Tải phần đang nhập" onOpen={onDownload} /><TicketLink tone="yellow" Icon={RefreshCw} label="Xem bản đang lưu" onOpen={onReload} /></TicketList>}</> : undefined });

/* ---- Bốn bước lập kế hoạch */
export const PLAN_STEPS = ['Tiền, kỳ', 'Ưu tiên', 'Chia hũ', 'Xem lại'] as const;
/** Ba mốc cuối kỳ hay dùng, tính từ ngày bắt đầu. */
const planEnds = (from: string) => [{ day: addDay(from, 13), top: '2 tuần' }, { day: addDay(from, 29), top: '30 ngày' }, ...(monthEnd(from) > addDay(from, 3) ? [{ day: monthEnd(from), top: 'Cuối tháng' }] : [{ day: monthEnd(from, 1), top: 'Hết tháng sau' }])].map(x => ({ ...x, text: dayMonth(x.day) }));
/** Bản kế hoạch rút gọn để đặt cạnh nhau khi bản đang lưu đã đổi ở nơi khác. */
export type PlanCopy = { title: string; dates: string; money: number | null; jars: readonly { id: string; name: string; plannedVnd: number | null }[] };
const Copy = ({ title, copy }: { title: string; copy: PlanCopy | null }) => <section><h5>{title}</h5>{copy ? <><p>{copy.title || 'Chưa đặt tên'}, {copy.dates}</p><p>Tiền: {known(copy.money)}</p>{copy.jars.map(j => <p key={j.id}>{j.name}: {known(j.plannedVnd)}</p>)}</> : <p>Không có kỳ nào đang dùng</p>}</section>;
type PlanProps = {
  draft: BudgetDraft; preview: BudgetCycleSummary; today: string; /** Khoản cần dành chưa trả, gán được vào hũ của kỳ này. */ lines: readonly MoneyLine[]; /** Bản đang lưu đã đổi sau khi mở bảng này. */ conflict: { saved: PlanCopy | null; typed: PlanCopy } | null; rescue: Rescue;
  excludesFund: boolean; acceptShortfall: boolean; onExcludesFund: (on: boolean) => void; onAcceptShortfall: (on: boolean) => void;
  onPatch: (patch: Partial<BudgetDraft>) => void; onJar: (id: string, patch: Partial<BudgetEnvelope>) => void; onAssign: (line: MoneyLine, patch: { envelopeId?: string | null; amountVnd?: number | null }) => void; onSplit: () => void; onConflict: () => void; onStep: (step: number) => void; onApply: () => void; /** Đóng bảng là giữ bản nháp. */ onDraft: () => void;
};
/** Lập hoặc chỉnh kế hoạch của kỳ (mẫu 276): bốn chặng nằm trên cuống vé, hũ đầy tới đâu nhìn là biết. */
export function PlanPanel({ draft, preview, today, lines, conflict, rescue, excludesFund, acceptShortfall, onExcludesFund, onAcceptShortfall, onPatch, onJar, onAssign, onSplit, onConflict, onStep, onApply, onDraft }: PlanProps) {
  const { step, sourceVnd: source, envelopes: jars } = draft, left = source === null ? null : source - preview.keep, short = left !== null && left < 0, first = jars.filter(j => ['emergency', 'required'].includes(j.key)), [picked, setPicked] = useState(''), now = jars.find(j => j.id === picked) ?? jars.find(j => j.key === 'groceries') ?? jars[0]!;
  const [money, setMoney] = useMoneyText(source, sourceVnd => onPatch({ sourceVnd })), most = Math.max(1, ...jars.map(j => j.plannedVnd ?? 0)), shares = first.reduce((sum, j) => sum + (j.plannedVnd ?? 0), 0), days = draft.endDate ? daysUntil(draft.startDate, draft.endDate) + 1 : 0, unclear = preview.unknown > 0 || preview.needsReview;
  const dates = draft.endDate ? `${dayMonth(draft.startDate)} – ${dayMonth(draft.endDate)}` : `Từ ${dayMonth(draft.startDate)}, kỳ mở`, total = source === null ? '' : ` trên ${roundMoney(source)}`, assigned = (l: MoneyLine) => draft.assignments.find(a => a.lineId === l.id), jarOf = (l: MoneyLine) => { const a = assigned(l); return (a ? a.envelopeId : l.budget?.envelopeId) ?? ''; }, sumOf = (l: MoneyLine) => { const a = assigned(l); return a?.amountVnd !== undefined ? a.amountVnd : readAmount(l.amount); };
  const move = (i: number, by: number) => { const all = [...jars]; [all[i + by], all[i]] = [all[i]!, all[i + by]!]; onPatch({ envelopes: all.map((j, priority) => ({ ...j, priority })) }); };
  const changed: TicketRows = [!!conflict && { kind: 'page', name: 'conflict', tone: 'late', Icon: TriangleAlert, label: 'Bản đang lưu đã đổi', bad: true, value: 'So hai bản', body: <div className="wt-compare"><p>Phần bạn nhập vẫn được giữ. So hai bản trước khi chọn phần sẽ ghi.</p><div><Copy title="Bản đang lưu" copy={conflict.saved} /><Copy title="Phần đang nhập" copy={conflict.typed} /></div><button type="button" className="wt-press" onClick={onConflict}>Tôi đã xem, dùng phần đang nhập</button></div> }];
  const shared = { title: draft.cycleId ? 'Chỉnh kế hoạch kỳ này' : 'Lập kế hoạch nhận tiền', tag: 'Kế hoạch kỳ này', Icon: Route, tone: 'yellow', picture: 'pay', className: 'wt-plan', view: step, onClose: onDraft, stub: <TicketStage steps={PLAN_STEPS} at={step} onStep={onStep} />, ...rescued(rescue) } as const;
  const next = { save: 'Tiếp tục', saveIcon: ArrowRight, onSave: () => onStep(step + 1), side: step ? { label: 'Lùi', Icon: ChevronLeft, aria: 'Bước trước', onClick: () => onStep(step - 1) } : { label: 'Giữ nháp', Icon: FileText, onClick: onDraft } };
  if (step === 0) return <TicketForm {...shared} {...next} lead="Tiền hiện có cho kỳ" amount={{ label: 'Tiền hiện có cho kỳ', value: money, steps: null, digits: 11, max: 99_999_999_999, onChange: setMoney }} sub={days ? `Kỳ ${days} ngày, ${dates}` : dates}
    rows={[...changed,
      dayField('Ngày bắt đầu', draft.startDate, startDate => onPatch({ startDate }), today, { name: 'start', side: draft.startDate > today ? 'next' : 'past' }),
      dayField('Ngày cuối', draft.endDate, endDate => onPatch({ endDate }), today, { name: 'end', tone: 'violet', fold: true, optional: true, empty: 'Kỳ mở', min: draft.startDate || undefined, marks: planEnds(draft.startDate || today) }),
      { kind: 'text', name: 'title', tone: 'yellow', Icon: ReceiptText, label: 'Tên kỳ', value: draft.title, max: 80, placeholder: `kỳ lương tháng ${Number(today.slice(5, 7))}…`, onChange: title => onPatch({ title }) },
    ]}
    notes={['Đã gồm tiền lương vừa nhận thì đừng cộng thêm lần nữa.', 'Chưa biết lần nhận tiền tiếp theo thì để trống ngày cuối. Khoản thu chưa về vẫn nằm ở Dòng tiền.']}
    checks={[{ bad: !draft.startDate, text: 'Chọn ngày bắt đầu.', at: 'start' }, { bad: !!draft.endDate && draft.endDate < draft.startDate, text: 'Ngày cuối không được trước ngày bắt đầu.', at: 'end' }]} />;
  if (step === 1) return <TicketForm {...shared} {...next} lead="Giữ trước cho hai hũ" figure={figureOf(shares)} sub={source === null ? 'Chưa biết tiền của kỳ' : `${Math.round(shares / Math.max(1, source) * 100)}% của ${roundMoney(source)}`}
    rows={[...changed,
      ...first.map(item => ({ kind: 'custom', name: item.id, body: <><JarStep id={`uu-${item.id}`} name={`Dành cho ${item.name}`} label={<JarName item={item} />} value={item.plannedVnd} onChange={plannedVnd => onJar(item.id, { plannedVnd })} />
        {item.key === 'emergency' && source !== null && source > 0 && <TicketWords label="Thử theo phần trăm" value={String(item.plannedVnd)} onPick={sum => onJar(item.id, { plannedVnd: Number(sum) })} items={[5, 7, 10].map(rate => ({ id: String(Math.floor(source * rate / 100)), label: `Thử ${rate}%` }))} />}</> }) as const),
      ...lines.map(l => ({ kind: 'page', name: `khoan-${l.id}`, tone: jarOf(l) ? 'mint' : 'late', Icon: ReceiptText, label: l.title, value: jars.find(j => j.id === jarOf(l))?.name ?? 'Chưa gán hũ', rows: [
        { kind: 'pick', name: `hu-${l.id}`, tone: 'mint', Icon: PiggyBank, label: 'Nằm trong hũ', items: [...jars.map(j => ({ id: j.id, label: j.name })), { id: '', label: 'Chưa gán hũ' }], value: jarOf(l), onChange: (id: string) => onAssign(l, { envelopeId: id || null }) },
        { kind: 'custom', name: `tien-${l.id}`, body: <JarStep id={`gan-${l.id}`} name={`Số tiền ${l.title}`} label="Số tiền" value={sumOf(l)} onChange={amountVnd => onAssign(l, { amountVnd })} /> },
      ] }) as const),
    ]}
    notes={[lines.length > 0 && 'Gán khoản đang có vào hũ thì không cộng thêm lần nữa.', 'Ô trống là chưa biết, khác với 0 đồng. Tên, phần dành và thứ tự các hũ sửa được ở bước sau.']} />;
  if (step === 2) return <TicketForm {...shared} {...next} lead={left === null ? 'Đã chia vào các hũ' : short ? 'Đang chia quá' : 'Còn chưa chia'} figure={figureOf(left === null ? preview.planned : Math.abs(left))} bad={short} sub={preview.unknown > 0 ? `Còn ${preview.unknown} phần chưa có số tiền` : left === null ? 'Chưa nhập tiền hiện có của kỳ' : `Đã chia ${total.endsWith(' triệu') ? roundMoney(preview.planned).replace(' triệu', '') : roundMoney(preview.planned)}${total}`}
    before={<TicketJars label="Các hũ của kỳ" picked={now.id} onPick={setPicked} items={jars.map(j => ({ ...j, level: (j.plannedVnd ?? 0) / most, value: j.plannedVnd === null ? 'Chưa biết' : roundMoney(j.plannedVnd) }))} />}
    rows={[...changed,
      { kind: 'custom', name: 'jar', body: <JarStep key={now.id} id="phan-danh" name={`Dành cho ${now.name}`} label={now.name} step={100_000} value={now.plannedVnd} onChange={plannedVnd => onJar(now.id, { plannedVnd })} /> },
      { kind: 'link', name: 'split', tone: 'mint', Icon: Layers, label: 'Chia đều phần còn lại', onOpen: onSplit },
      { kind: 'page', name: 'names', tone: 'violet', Icon: ArrowLeftRight, label: 'Đổi tên, thứ tự', tall: jars.length * 48 + 12, body: <div className="wt-order">{jars.map((j, i) => <div key={j.id}><JarLevel item={j} level={.6} size={[30, 34]} /><input aria-label={`Tên hũ ${i + 1}`} maxLength={60} value={j.name} autoComplete="off" onChange={e => onJar(j.id, { name: e.target.value })} />{([[-1, ArrowUp, 'lên trước'], [1, ArrowDown, 'xuống sau']] as const).map(([by, Icon, way]) => <button type="button" key={by} disabled={i + by < 0 || i + by >= jars.length} aria-label={`Đưa ${j.name} ${way}`} onClick={() => move(i, by)}><Icon size={18} strokeWidth={2.4} aria-hidden="true" /></button>)}</div>)}</div> },
    ]} />;
  const over = preview.envelopes.filter(j => j.overcommitted);
  return <TicketForm {...shared} side={next.side} save="Lưu kế hoạch" onSave={onApply} lead={draft.endDate ? `Dành cho kỳ ${dates}` : `Dành cho kỳ từ ${dayMonth(draft.startDate)}`} figure={figureOf(preview.planned)} sub={source === null ? 'Chưa nhập tiền hiện có của kỳ' : `Trong ${roundMoney(source)} đang có`}
    before={<TicketJars label="Xem lại các hũ" items={preview.envelopes.map(j => ({ ...j, level: (j.plannedVnd ?? 0) / most, value: j.plannedVnd === null ? 'Chưa biết' : roundMoney(j.plannedVnd), bad: j.overcommitted }))} />}
    rows={[...changed,
      { kind: 'fact', name: 'left', tone: short ? 'late' : 'mint', Icon: WalletCards, label: short && !unclear ? 'Còn thiếu' : 'Còn chưa phân', value: left === null ? 'Chưa biết' : unclear ? 'Chưa đủ dữ liệu' : vnd(Math.abs(left)), soft: left === null || unclear, bad: short && !unclear, good: left !== null && !unclear && !short },
      preview.unassigned.length > 0 && { kind: 'fact', name: 'loose', tone: 'violet', Icon: ReceiptText, label: 'Khoản chưa gán hũ', value: vnd(preview.unassignedVnd) },
      { kind: 'switch', name: 'fund', tone: 'yellow', Icon: ShieldCheck, label: 'Đã trừ phần quỹ để riêng', hint: 'số tiền hiện có này không gồm quỹ tôi đang giữ riêng', checked: excludesFund, onChange: onExcludesFund },
      short && { kind: 'switch', name: 'short', tone: 'late', Icon: TriangleAlert, label: 'Vẫn áp dụng dù còn thiếu', hint: 'Ví giữ hiển thị phần còn thiếu để bạn bù sau', checked: acceptShortfall, onChange: onAcceptShortfall },
    ]}
    notes={[over.length > 0 && { warn: `${over.map(j => j.name).join(', ')} chưa đủ phần đã dùng và khoản cần trả.` }, 'Chỉ ghi kế hoạch, không tự chuyển tiền hay trả hóa đơn.']}
    checks={[{ bad: !!conflict, text: 'Bản đang lưu đã đổi. So hai bản trước khi lưu.', at: 'conflict' }, { bad: source === null, text: 'Quay lại bước 1 nhập tiền hiện có, kể cả 0.' }, { bad: preview.unknown > 0, text: `Còn ${preview.unknown} phần chưa có tiền. Bổ sung ở bước 3 hoặc giữ nháp.` }, { bad: short && !acceptShortfall, text: 'Kế hoạch đang thiếu tiền. Bớt lại, hoặc bật “Vẫn áp dụng”.', at: 'short' }, { bad: !excludesFund, text: 'Trừ phần quỹ để riêng ra rồi bật “Đã trừ phần quỹ”.', at: 'fund' }]} />;
}
const EXAMPLE: readonly { id: string; key: string; tone: BudgetTone; name: string; first: number; then: number }[] = [{ id: 'a', key: 'emergency', tone: 'mint', name: 'Dự phòng', first: 600_000, then: 600_000 }, { id: 'b', key: 'required', tone: 'blue', name: 'Bắt buộc', first: 2_000_000, then: 2_000_000 }, { id: 'c', key: 'groceries', tone: 'peach', name: 'Tiền chợ', first: 850_000, then: 2_050_000 }, { id: 'd', key: 'essentials', tone: 'lavender', name: 'Đồ thiết yếu', first: 850_000, then: 450_000 }, { id: 'e', key: 'learning', tone: 'yellow', name: 'Học tập', first: 850_000, then: 450_000 }, { id: 'f', key: 'leisure', tone: 'rose', name: 'Vui chơi', first: 850_000, then: 450_000 }];
/** Ví dụ minh hoạ: chia 6 triệu vào sáu hũ, rồi chuyển phần giữa các hũ mà tổng không đổi. Không ghi gì vào Ví. */
export function PlanExamplePanel({ onStart, onClose }: { onStart: () => void; onClose: () => void }) {
  const [then, setThen] = useState(false);
  return <TicketForm title="Thử một kế hoạch sáu hũ" tag="Ví dụ sáu hũ" Icon={Layers} tone="yellow" picture="pay" onClose={onClose} lead="Chia thử" figure={figureOf(6_000_000)} sub="Không ghi gì vào Ví của bạn"
    stub={<div className="wt-adds wt-two" role="group" aria-label="Xem lần chia nào">{([[false, 'Lần chia đầu'], [true, 'Sau khi chỉnh']] as const).map(([id, label]) => <button type="button" key={label} aria-pressed={then === id} onClick={() => setThen(id)}>{label}</button>)}</div>}
    before={<TicketJars label="Sáu hũ" items={EXAMPLE.map(e => { const sum = then ? e.then : e.first, gap = then ? e.then - e.first : 0; return { ...e, level: sum / 2_050_000, value: roundMoney(sum), badge: gap ? `${gap > 0 ? '+' : '−'}${compactMoney(Math.abs(gap)).join('')}` : undefined }; })} />}
    rows={[{ kind: 'fact', name: 'sum', tone: 'mint', Icon: WalletCards, label: 'Tổng kế hoạch', value: vnd(6_000_000) }, { kind: 'custom', name: 'source', body: <a className="wt-row wt-link" href="https://www.youtube.com/watch?v=FzPQdifOn9Q" target="_blank" rel="noopener noreferrer"><i className="wt-ic" data-tone="late" aria-hidden="true"><ArrowUpRight size={18} strokeWidth={2.3} /></i><span>Nguồn: video của Giang Ơi</span><ChevronRight size={18} strokeWidth={2.5} aria-hidden="true" /></a> }]}
    notes={[then ? 'Chuyển 1,2 triệu từ ba hũ sang Tiền chợ, tổng vẫn 6 triệu.' : 'Mỗi hũ một việc. Chạm “Sau khi chỉnh” để xem cách dồn thêm cho Tiền chợ.']} save="Lập kế hoạch của tôi" saveIcon={ArrowRight} onSave={onStart} />;
}

/* ---- Một hũ của kỳ */
/** Xem một hũ (mẫu 276): còn giữ bao nhiêu, đã dùng tới đâu, những khoản nào nằm trong hũ. */
export function JarPanel({ jar, days, remaining, rescue, onUse, onAdjust, onAdd, onOpen, onClose }: { jar: BudgetEnvelopeSummary; days: number | null; remaining: (line: MoneyLine) => number | null; rescue: Rescue; onUse: () => void; onAdjust: () => void; onAdd: () => void; onOpen: (line: MoneyLine) => void; onClose: () => void }) {
  const { plannedVnd: planned, keep, used } = jar;
  const inside = jar.items.length > 0 && <><h4>{jar.items.length} khoản nằm trong hũ</h4><TicketFound label="Khoản nằm trong hũ" end={<ChevronRight size={18} strokeWidth={2.5} aria-hidden="true" />} items={jar.items.map(l => ({ key: l.id, picture: linePicture({ title: l.title, income: false }), title: l.title, detail: l.paid ? 'Đã ghi trả' : l.day ? `Hạn ${dayMonth(l.day)}` : 'Chưa chọn hạn', value: known(remaining(l)), onClick: () => onOpen(l) }))} /></>;
  return <TicketForm {...rescued(rescue, inside)} title={jar.name} tag={jar.name} Icon={PiggyBank} tone="yellow" art={<JarArt item={jar} level={planned ? (keep ?? 0) / planned : 0} />} frame={[112, 124]} onClose={onClose}
    lead="Cần giữ tiếp" figure={keep === null ? undefined : figureOf(keep)} big={keep === null ? 'Chưa đặt phần dành' : undefined} sub={planned !== null && days ? `Khoảng ${vnd(Math.floor(planned / days))} mỗi ngày` : 'Phần dành trong kỳ này'} bad={jar.overspent}
    before={<TicketGoal cap before={used} target={planned} what="đã dùng của" left="còn" done="vừa hết" none="đã dùng" onSet={onAdjust} />}
    rows={[
      { kind: 'fact', name: 'used', tone: 'sky', Icon: TrendingDown, label: 'Đã ghi dùng', value: vnd(used), bad: jar.overspent },
      jar.contributed > 0 && { kind: 'fact', name: 'aside', tone: 'mint', Icon: PiggyBank, label: 'Đã để riêng', value: vnd(jar.contributed) },
      { kind: 'link', name: 'add', tone: 'yellow', Icon: Plus, label: 'Thêm khoản cần dành', onOpen: onAdd },
    ]}
    notes={[jar.needsReview && { warn: 'Có ghi chép cũ thay đổi. Cập nhật tổng đã dùng để tiếp tục đối chiếu.' }, !jar.items.length && 'Không cần ghi từng lần mua để dùng kế hoạch. Có thể nhập tổng đã dùng khi xem lại.']}
    save="Ghi đã dùng" saveIcon={TrendingDown} saveBefore onSave={onUse} side={{ label: 'Điều chỉnh', Icon: ArrowLeftRight, onClick: onAdjust }} />;
}
/** Tổng đã dùng từ đầu kỳ (mẫu 266), không phải một lần chi. */
export function JarUsedPanel({ jar, start, today, rescue, onSave, onClose }: { jar: BudgetEnvelopeSummary; start: string; today: string; rescue: Rescue; onSave: (amount: number, day: string) => void; onClose: () => void }) {
  const [amount, setAmount] = useState<number | null>(jar.used), [text, setText] = useMoneyText(amount, setAmount), [day, setDay] = useState(today), planned = jar.plannedVnd, left = planned === null || amount === null ? null : planned - amount;
  return <TicketForm {...rescued(rescue)} title={`Đã dùng từ ${jar.name}`} tag="Đã dùng" Icon={TrendingDown} tone="blue" art={<JarArt item={jar} level={planned && left !== null ? left / planned : 0} />} frame={[112, 124]} onClose={onClose}
    lead={`Đã dùng từ ${jar.name}`} amount={{ label: 'Tổng đã dùng từ đầu kỳ', value: text, digits: 11, max: 99_999_999_999, onChange: setText }} sub={left === null ? 'Tổng dồn từ đầu kỳ' : left < 0 ? `Vượt phần dành ${vnd(-left)}` : `Hũ còn dùng được ${vnd(left)}`} bad={left !== null && left < 0}
    before={<TicketGoal cap before={Math.min(jar.used, amount ?? 0)} change={Math.max(0, (amount ?? 0) - jar.used)} target={planned} what="đã dùng của" left="còn" done="vừa hết" none="đã dùng" />}
    rows={[dayField('Tính đến hết ngày', day, next => setDay(next || today), today, { side: 'past', min: start, max: today })]}
    notes={['Tổng này đã gồm các lần ghi chi hoặc để riêng trước ngày bạn chọn, Ví không cộng thêm lần nữa.']} checks={[{ bad: amount === null, text: 'Nhập tổng đã dùng từ đầu kỳ.', at: 'amount' }]} save="Lưu tổng đã dùng" onSave={() => onSave(amount!, day)} />;
}
/** Chuyển phần dành giữa các hũ (mẫu 276): tổng kế hoạch không đổi. */
export function JarMovePanel({ jars, to: start, rescue, onSave, onClose }: { jars: readonly BudgetEnvelopeSummary[]; to: string; rescue: Rescue; onSave: (to: string, sources: { id: string; amountVnd: number }[]) => void; onClose: () => void }) {
  const [to, setTo] = useState(start), [take, setTake] = useState<Record<string, number | null>>({}), [seen, setSeen] = useState(false), jar = jars.find(j => j.id === to) ?? jars[0]!, from = jars.filter(j => j.id !== jar.id), rows = from.flatMap(j => take[j.id] ? [{ id: j.id, amountVnd: take[j.id]! }] : []), moved = rows.reduce((sum, r) => sum + r.amountVnd, 0), after = (jar.plannedVnd ?? 0) + moved;
  const care = rows.some(r => PRIORITY.includes(from.find(j => j.id === r.id)!.key)), most = Math.max(1, after, ...jars.map(j => j.plannedVnd ?? 0));
  return <TicketForm {...rescued(rescue)} title="Điều chỉnh phần dành" tag="Chuyển giữa các hũ" Icon={ArrowLeftRight} tone="yellow" className="wt-take" art={<JarArt item={jar} level={after / most} />} frame={[112, 124]} onClose={onClose}
    lead={`Thêm cho ${jar.name}`} figure={figureOf(moved)} sub={moved ? `${jar.name} sẽ có ${roundMoney(after)}` : `Đang dành ${vnd(jar.plannedVnd ?? 0)}`}
    rows={[
      { kind: 'pick', name: 'to', tone: 'mint', Icon: PiggyBank, label: 'Hũ nhận', items: jars.map(j => ({ id: j.id, label: j.name, note: j.plannedVnd === null ? 'chưa đặt' : roundMoney(j.plannedVnd) })), value: jar.id, onChange: id => { setTo(id); setSeen(false); } },
      ...from.map(j => { const top = Math.max(0, (j.plannedVnd ?? 0) - j.floor), out = take[j.id]; return { kind: 'custom', name: j.id, body: <JarStep id={`lay-${j.id}`} name={`Chuyển đi từ ${j.name}`} placeholder="0" max={top} value={out ?? null} onChange={v => { setTake({ ...take, [j.id]: v }); setSeen(false); }} label={<JarName item={j} note={out ? `còn ${compactMoney((j.plannedVnd ?? 0) - out).join('')}` : top ? `có ${compactMoney(top).join('')}` : 'đã dùng hết'} />} /> } as const; }),
      care && { kind: 'switch', name: 'care', tone: 'late', Icon: ShieldCheck, label: 'Đã xem lại phần cần giữ', hint: 'cần bật khi giảm hũ thiết yếu hoặc dự phòng', checked: seen, onChange: setSeen },
    ]}
    checks={[{ bad: !moved, text: 'Chọn số tiền lấy từ một hũ khác.' }, { bad: rows.some(r => { const j = from.find(x => x.id === r.id)!; return r.amountVnd > Math.max(0, (j.plannedVnd ?? 0) - j.floor); }), text: 'Có hũ đang lấy quá phần chuyển được.' }, { bad: care && !seen, text: 'Đang giảm hũ thiết yếu hoặc dự phòng. Xem lại rồi bật dòng cuối.', at: 'care' }]}
    save="Lưu điều chỉnh" onSave={() => onSave(jar.id, rows)} />;
}

/* ---- Khoản cần dành của kỳ */
export type KeepForm = { id: string; title: string; amountVnd: number | null; dueDate: string; envelopeId: string | null };
type KeepProps = {
  form: KeepForm; today: string; jars: readonly Jar[]; rescue: Rescue; /** Khoản đang lưu; null là khoản mới. */ line: MoneyLine | null; left: number | null; payments: readonly { id: string; amount: number; day: string; refunded: number }[]; /** Lời của nơi lấy khoản này về. */ from: ReactNode; imported: boolean;
  /** Phần xem lại nguồn, khi khoản lấy từ mục khác. */ origin: ReactNode; /** Khoản chia nhóm: phải xác nhận là phần của mình. */ mine: { checked: boolean; onChange: (on: boolean) => void } | null;
  onChange: (form: KeepForm) => void; onSave: () => void; onPay: () => void; onWork: () => void; onRefund: (id: string) => void; onRemovePayment: (id: string) => void; onDelete?: () => void; onClose: () => void;
};
/** Khoản cần dành (mẫu 269). */
export function KeepPanel({ form, today, jars, rescue, line, left, payments, from, imported, origin, mine, onChange, onSave, onPay, onWork, onRefund, onRemovePayment, onDelete, onClose }: KeepProps) {
  const patch = (next: Partial<KeepForm>) => onChange({ ...form, ...next }), [text, setText] = useMoneyText(form.amountVnd, amountVnd => patch({ amountVnd })), title = form.title.trim(), due = form.dueDate ? dueMark(form.dueDate, today) : null, paid = !!line?.paid;
  return <TicketForm {...rescued(rescue)} title={line ? 'Khoản cần dành' : 'Thêm khoản cần dành'} tag="Khoản cần dành" Icon={PiggyBank} tone="yellow" picture={title ? linePicture({ title, income: false }) : 'savings'} onClose={onClose}
    lead={title || 'Để dành cho việc gì?'} amount={{ label: 'Dự kiến cả khoản', value: text, digits: 11, max: 99_999_999_999, onChange: setText }} bad={due?.tone === 'late' && !paid} sub={paid ? 'Đã trả xong' : due ? `Hạn ${dayName(form.dueDate)}, ${due.label}` : form.amountVnd === null ? 'Chưa biết số tiền thì để trống' : 'Chưa chọn hạn trả'}
    rows={[
      { kind: 'text', name: 'title', tone: 'yellow', Icon: ReceiptText, label: 'Khoản', value: form.title, max: 120, placeholder: 'tiền nhà, học phí…', ideas: line || imported || from ? undefined : RESERVE_IDEAS.map(i => ({ id: i.title, label: i.title, picture: i.picture })), onChange: next => patch({ title: next }) },
      dayField('Hạn trả', form.dueDate, dueDate => patch({ dueDate }), today, { fold: true, optional: true, empty: 'Chưa có hạn' }),
      { kind: 'pick', name: 'jar', tone: 'mint', Icon: Layers, label: 'Nằm trong hũ', items: [...jars.map(j => ({ id: j.id, label: j.name })), { id: '', label: 'Chưa gán hũ' }], value: form.envelopeId ?? '', onChange: id => patch({ envelopeId: id || null }) },
      payments.length > 0 && { kind: 'fact', name: 'left', tone: 'sky', Icon: Wallet, label: 'Còn phải trả', value: known(left), soft: left === null, good: left === 0 },
      !!line && line.kind === 'reserve' && !line.paid && { kind: 'link', name: 'pay', tone: 'mint', Icon: CheckCheck, label: 'Tôi đã trả khoản này', onOpen: onPay },
      payments.length > 0 && { kind: 'page', name: 'paid', tone: 'violet', Icon: History, label: 'Các lần đã trả', value: `${payments.length} lần`, body: <TicketFound label="Các lần đã trả" items={payments.map(p => ({ key: p.id, title: vnd(p.amount), detail: `${dayMonth(p.day)}${p.refunded ? `, đã hoàn ${vnd(p.refunded)}` : ''}`, acts: [{ label: 'Hoàn tiền', aria: `Ghi tiền được hoàn của lần trả ${vnd(p.amount)}`, onClick: () => onRefund(p.id) }, { label: 'Gỡ', aria: `Gỡ lần ghi trả ${vnd(p.amount)}`, onClick: () => onRemovePayment(p.id) }] }))} /> },
      !!line && { kind: 'link', name: 'work', tone: 'yellow', Icon: BellRing, label: 'Đặt mốc nhắc hoặc việc', onOpen: onWork },
      !!origin && { kind: 'page', name: 'origin', tone: 'sky', Icon: Link2, label: 'Nguồn của khoản này', body: origin },
      !!mine && { kind: 'switch', name: 'mine', tone: 'late', Icon: UserCheck, label: 'Đây là phần chi của mình', hint: 'không phải toàn bộ chi phí của nhóm', checked: mine.checked, onChange: mine.onChange },
    ]}
    notes={[!!line?.refundReview && { warn: 'Khoản chi ở kỳ cũ có tiền hoàn hoặc lần hoàn đã đổi. Nhập lại tổng phải trả rồi lưu để xác nhận. Ví giữ bản chốt kỳ cũ và không tự thay số nợ chuyển tiếp.' }, from, form.envelopeId ? `Nằm trong phần dành của hũ, không cộng thêm.${line ? '' : ' Ví không tự thanh toán.'}` : 'Chưa gán hũ thì được tính riêng. Ví không tự thanh toán.']}
    checks={[{ bad: !title, text: 'Đặt tên khoản trước khi lưu.', at: 'title' }, { bad: !!mine && !mine.checked, text: 'Xác nhận đây là phần chi của mình.', at: 'mine' }]}
    save={imported ? 'Cập nhật khoản' : 'Lưu khoản'} onSave={onSave} remove={onDelete && { ask: 'Chạm vào đây để xoá khoản dự kiến này.', run: onDelete }} />;
}
/** Ghi khoản thực trả (mẫu 267), trả một phần cũng được. */
export function KeepPayPanel({ title, left, today, rescue, onSave, onClose }: { title: string; left: number | null; today: string; rescue: Rescue; onSave: (amount: number, day: string) => void; onClose: () => void }) {
  const [amount, setAmount] = useState<number | null>(left), [text, setText] = useMoneyText(amount, setAmount), [day, setDay] = useState(today), after = left === null ? null : left - (amount ?? 0);
  return <TicketForm {...rescued(rescue)} title={`Đã trả ${title}`} tag="Đã trả" Icon={HandCoins} tone="blue" picture={linePicture({ title, income: false })} onClose={onClose}
    lead={`Trả ${title}`} amount={{ label: 'Số tiền trả lần này', value: text, digits: 11, max: 99_999_999_999, onChange: setText }} sub={after === null ? 'Khoản thực tế đã trả' : after > 0 ? `Còn phải trả ${vnd(after)}` : after < 0 ? `Nhiều hơn số còn lại ${vnd(-after)}` : 'Trả xong khoản này'}
    before={left ? <><TicketSums value={text} onPick={setText} items={[{ label: 'Trả hết', sum: left }, ...(left >= 2000 ? [{ label: 'Một nửa', sum: Math.ceil(left / 2000) * 1000 }] : [])]} /><TicketGoal before={0} change={amount ?? 0} target={left} what="trả được của" left="còn" done="Trả xong" /></> : undefined}
    rows={[dayField('Ngày trả', day, next => setDay(next || today), today, { side: 'past', max: today })]}
    notes={['Ví không đọc ngân hàng và chưa tự sửa tiền hiện có. Trả xong nhớ đối chiếu lại.']} checks={[{ bad: !amount, text: 'Nhập số tiền đã trả.', at: 'amount' }]} save="Ghi đã trả" onSave={() => onSave(amount!, day)} />;
}
/** Lấy món đã ghi ở mục khác của app (mẫu 274). */
export function KeepImportPanel({ items, source, saved, onPick, onNew, onClose }: { items: readonly BudgetImportCandidate[]; source: (item: BudgetImportCandidate) => string; /** Đã có trong Ví. */ saved: (item: BudgetImportCandidate) => boolean; onPick: (item: BudgetImportCandidate) => void; onNew: () => void; onClose: () => void }) {
  const [query, setQuery] = useState(''), rows = items.filter(i => foldText(i.title).includes(foldText(query))).slice(0, 60);
  return <TicketForm title="Từ nội dung đang có" tag="Lấy từ mục khác" Icon={Search} tone="blue" className={!items.length ? 'wt-ask' : query ? 'wt-finder wt-asking' : 'wt-finder'} picture="boxes" frame={[112, 108]} long onClose={onClose} big="Lấy món đã ghi" sub={items.length ? undefined : 'Khoản có sẵn ở mục khác trong app'}
    stub={items.length > 0 && <TicketFind value={query} label="Tìm nội dung" placeholder="Món, bữa ăn, đồ dùng…" onChange={setQuery} />}
    before={!items.length ? <TicketEmpty picture="boxes" title="Chưa có khoản phù hợp" text="Món chưa mua, dự tính Nhà ở, bữa ăn, phiếu giặt, phần chia hoặc sự cố đang theo dõi sẽ hiện ở đây." action={{ label: 'Nhập khoản của tôi', onClick: onNew }} />
      : !rows.length ? <TicketEmpty picture="notes" title={`Không thấy “${query.trim()}”`} text="Thử tên ngắn hơn, hoặc nhập khoản mới." action={{ label: 'Nhập khoản của tôi', onClick: onNew }} />
      : <><h4>{query.trim() ? `${rows.length} món` : 'Xem rồi mới giữ'}</h4><TicketFound label="Món đang có" end={<ChevronRight size={18} strokeWidth={2.5} aria-hidden="true" />} items={rows.map(i => ({ key: `${i.sourceRef.app}:${i.sourceRef.type}:${i.sourceRef.id}`, picture: linePicture({ title: i.title, income: false }), title: i.title, detail: `${source(i)}${saved(i) ? ', đã liên kết' : ''}`, value: i.amountVnd === null ? 'Chưa có giá' : vnd(i.amountVnd), onClick: () => onPick(i) }))} /></>}
    save="Nhập khoản mới" saveIcon={Plus} saveBefore onSave={onNew} />;
}

/* ---- Nhìn lại, kết thúc kỳ */
const datesOf = (c: Pick<BudgetCycle, 'startDate' | 'endDate'>) => `${fullDate(c.startDate)}${c.endDate ? ` – ${fullDate(c.endDate)}` : ', kỳ mở'}`;
/** Các kỳ đã lưu (mẫu 274); chạm một kỳ để xem lại cách đã chia (mẫu 276). `files` là các dòng tổng kết, tài liệu của kỳ đang xem. */
export function HistoryPanel({ cycles, viewed, files, legacy, active, onView, onStart, onClose }: { cycles: readonly BudgetCycle[]; viewed: BudgetCycle | null; files: TicketRows; /** Tải bản Ví trước khi dùng hũ. */ legacy: (() => void) | null; active: boolean; onView: (id: string) => void; onStart: () => void; onClose: () => void }) {
  const total = viewed?.envelopes.reduce((sum, e) => sum + (e.plannedVnd ?? 0), 0) ?? 0, most = Math.max(1, ...(viewed?.envelopes.map(e => e.plannedVnd ?? 0) ?? []));
  return viewed ? <TicketForm view={viewed.id} title={viewed.title} tag={viewed.status === 'closed' ? 'Kỳ đã kết thúc' : 'Kỳ đang dùng'} Icon={History} tone="lilac" picture="week" onClose={onClose} lead={viewed.title} figure={figureOf(total)} sub={datesOf(viewed)}
    before={<TicketJars label="Đã chia vào các hũ" items={viewed.envelopes.map(e => ({ ...e, level: (e.plannedVnd ?? 0) / most, value: e.plannedVnd === null ? 'Chưa biết' : roundMoney(e.plannedVnd) }))} />}
    rows={files} notes={['Tiền mang sang kỳ sau luôn cần đối chiếu lại.']} save="Xong" side={{ label: 'Kỳ khác', Icon: ChevronLeft, aria: 'Xem các kỳ khác', onClick: () => onView('') }} />
    : <TicketForm view="" title="Các kỳ đã lưu" tag="Các kỳ đã lưu" Icon={History} tone="lilac" className="wt-ask" picture="week" onClose={onClose} big={cycles.length ? `${cycles.length} kỳ đã lưu` : 'Chưa có kỳ nào'} sub="Xem lại cách bạn đã chia tiền" long={cycles.length > 5}
      before={cycles.length ? <TicketFound label="Các kỳ đã lưu" end={<ChevronRight size={18} strokeWidth={2.5} aria-hidden="true" />} items={cycles.map(c => ({ key: c.id, picture: 'week', title: c.title, detail: `${datesOf(c)}, ${c.status === 'closed' ? 'đã kết thúc' : 'đang dùng'}`, onClick: () => onView(c.id) }))} /> : <TicketEmpty picture="week" title="Chưa có kỳ nào" text="Lập một kế hoạch nhận tiền, các kỳ bạn lưu sẽ ở đây để tìm lại." action={{ label: 'Lập kế hoạch đầu tiên', onClick: onStart }} />}
      rows={legacy ? [{ kind: 'link', name: 'legacy', tone: 'sky', Icon: Download, label: 'Tải bản Ví trước khi dùng hũ', onOpen: legacy }] : []} notes={[!!legacy && 'Giữ dữ liệu gốc để đối chiếu, hoặc phục hồi qua công cụ nhập bản sao.']}
      save={active || !cycles.length ? 'Xong' : 'Lập kế hoạch mới'} onSave={active || !cycles.length ? onClose : onStart} />;
}
/** Kết thúc kỳ (mẫu 277): nói rõ giữ gì lại trước khi bấm. */
export function CloseCyclePanel({ title, planned, open, unknown, reconciled, files, rescue, onSave, onClose }: { title: string; planned: number; /** Số khoản chưa trả. */ open: number; unknown: number; reconciled: boolean; files: TicketRows; rescue: Rescue; onSave: () => void; onClose: () => void }) {
  return <TicketForm {...rescued(rescue)} title="Kết thúc kỳ này" tag="Kết thúc kỳ" Icon={ClipboardCheck} tone="yellow" className="wt-ask" picture="goals" onClose={onClose} big="Kết thúc kỳ này?" sub={`${title}. Không xoá khoản nào đã ghi.`}
    rows={[
      { kind: 'fact', name: 'planned', tone: 'mint', Icon: WalletCards, label: 'Dành cả kỳ', value: vnd(planned) },
      { kind: 'fact', name: 'open', tone: 'yellow', Icon: ReceiptText, label: 'Khoản còn mở', value: `${open} khoản` },
      unknown > 0 && { kind: 'fact', name: 'unknown', tone: 'late', Icon: TriangleAlert, label: 'Phần chưa đủ số tiền', value: `${unknown} phần`, bad: true },
      ...files,
    ]}
    notes={[!reconciled && { warn: 'Tiền hiện có cần đối chiếu. Phần dư kế hoạch chưa được xem là tiền mang sang.' }, 'Trong kỳ mới, chọn rõ khoản chưa trả muốn chuyển tiếp. Ví không tự tạo thu nhập.']} save="Giữ vào lịch sử" onSave={onSave} />;
}
/** Chuyển khoản chưa trả từ kỳ cũ (mẫu 274): đánh dấu nhiều khoản rồi chuyển một lần. */
export function CarryPanel({ rows, rescue, onSave, onClose }: { rows: readonly { line: MoneyLine; cycle: string; left: number | null }[]; rescue: Rescue; onSave: (ids: string[]) => void; onClose: () => void }) {
  const [on, setOn] = useState<string[]>([]), picked = rows.filter(r => on.includes(r.line.id)), sum = picked.reduce((all, r) => all + (r.left ?? 0), 0);
  return <TicketForm {...rescued(rescue)} title="Chuyển khoản chưa trả" tag="Chuyển từ kỳ cũ" Icon={ArrowRight} tone="blue" picture="boxes" long={rows.length > 5} onClose={onClose} lead={on.length ? `Đã chọn ${on.length} khoản` : 'Chưa chọn khoản nào'} figure={figureOf(sum)} sub={picked.some(r => r.left === null) ? 'Có khoản chưa biết số tiền' : 'Đưa phần còn phải trả sang kỳ này'}
    before={rows.length ? <TicketFound label="Khoản còn mở ở kỳ cũ" items={rows.map(({ line, cycle, left }) => ({ key: line.id, on: on.includes(line.id), onClick: () => setOn(on.includes(line.id) ? on.filter(id => id !== line.id) : [...on, line.id]), picture: linePicture({ title: line.title, income: false }), title: line.title, detail: cycle, value: left === null ? 'Chưa biết' : vnd(left) }))} />
      : <TicketEmpty picture="boxes" title="Không còn khoản nào" text="Mọi khoản ở các kỳ cũ đều đã trả hoặc đã chuyển." />}
    notes={['Khoản chưa rõ số tiền sẽ để trống để bạn bổ sung; khoản có hoàn tiền cần đối chiếu lại. Không tự trừ tiền hiện có.']} checks={[{ bad: !on.length, text: rows.length ? 'Chạm vào khoản muốn chuyển trước.' : 'Không có khoản nào để chuyển.' }]} save={on.length ? `Chuyển ${on.length} khoản` : 'Chuyển sang kỳ này'} onSave={() => onSave(on)} />;
}
