'use client';
// Ví · Phần trình bày riêng của từng việc trên bảng tấm vé (mẫu 266 đến 277): thanh mục tiêu, thẻ đục lỗ, bậc thang để dành, người cùng chia, giờ vào giờ ra, các chặng hướng dẫn,
// danh sách để mở hoặc để chọn, sáu hũ có mức tiền. Mỗi phần chỉ trình bày số liệu nơi gọi đưa vào, không tự tính và không lưu gì. Kiểu dáng ở app/wallet-ticket-parts.css.
import { useId, useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { BookOpen, Check, Copy, Flag, GraduationCap, Heart, House, Info, Landmark, Minus, PiggyBank, Plus, Search, ShieldCheck, ShoppingBasket, Sparkles, TriangleAlert, X, type LucideIcon } from 'lucide-react';
import { RowIcon, TicketChips, TicketPic, dropKeyboard, type RowTone } from './wallet-ticket';
import { useAmountField } from './wallet-amount';
import { compactMoney, roundMoney } from '../lib/wallet-widget';
import { stripVi } from '../lib/ledger';
import type { SavingStep } from '../lib/wallet-panel';
import type { PictureId } from '../lib/wallet-picture';
import type { BudgetEnvelope, BudgetTone } from '../lib/wallet-budget-types';
import '../app/wallet-ticket-parts.css';

/* ---- Tiền đang tới đâu */
/** Thanh mục tiêu: phần đang có, lát vàng là số vừa nhập (hồng nhạt khi lấy ra), phần còn thiếu để trống. `target` null là chưa đặt mục tiêu: thanh vẫn đủ khung, có lối đặt ngay.
    `cap`: thanh là một hạn mức, càng đầy càng gần hết, quá thì đỏ. */
export function TicketGoal({ before, change = 0, target, what = 'mục tiêu', left = 'còn thiếu', done = 'Đủ rồi', none = 'đang có', cap, onSet }: { before: number; change?: number; target: number | null; what?: string; left?: string; done?: string; none?: string; cap?: boolean; onSet?: () => void }) {
  const after = Math.max(0, before + change);
  if (!target) return <div className="wt-goal"><p><b>{roundMoney(after)}</b><span>{none}</span>{onSet && <button type="button" onClick={onSet}><Flag size={16} strokeWidth={2.6} aria-hidden="true" />Đặt mục tiêu</button>}</p><div className="wt-bar" data-none="" aria-hidden="true">{change > 0 && <u style={{ width: '9%' }} />}</div></div>;
  const base = Math.max(0, Math.min(before, after)), at = (n: number) => `${Math.min(100, Math.max(0, n / target * 100))}%`, rest = target - after, percent = Math.floor(after / target * 100), over = cap && rest < 0;
  return <div className="wt-goal" data-out={change < 0 || undefined} data-cap={cap || undefined} data-over={over || undefined}>
    <p><b>{cap ? percent : Math.min(100, percent)}%</b><span>{what} {roundMoney(target)}</span><em>{over ? `vượt ${roundMoney(-rest)}` : rest > 0 ? `${left} ${roundMoney(rest)}` : done}</em></p>
    <div className="wt-bar" role="progressbar" aria-label={`${what} ${roundMoney(target)}`} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.min(100, percent)}><i style={{ width: at(base) }} />{change !== 0 && base < target && <u style={{ width: at(Math.min(Math.abs(change), target - base)) }} />}</div>
  </div>;
}
/** Hai thẻ nhỏ đặt cạnh nhau: tính cả gì, không tính gì. */
export const TicketPair = ({ items }: { items: readonly { tone: RowTone; Icon: LucideIcon; title: string; text: string }[] }) => <div className="wt-pair">{items.map(({ tone, Icon, title, text }) => <div key={title} data-tone={tone}><b><Icon size={17} strokeWidth={2.7} aria-hidden="true" />{title}</b><p>{text}</p></div>)}</div>;
/** Vài số tiền hợp với việc này (trả hết, một nửa, phần tháng này), chạm để điền. */
export const TicketSums = ({ items, value, onPick }: { items: readonly { label: string; sum: number }[]; value: string; onPick: (value: string) => void }) => items.length ? <TicketChips label="Điền nhanh số tiền" items={items.map(i => ({ key: i.label, label: i.label, note: roundMoney(i.sum), data: String(i.sum) }))} picked={items.find(i => String(i.sum) === value)?.label ?? null} onPick={i => onPick(i.data)} /> : null;
/** Bậc thang để dành: mỗi bậc một mốc, bậc cuối là mục tiêu. Chưa nhập mục tiêu thì vẫn đủ bậc, vẽ nhạt và không ghi số. */
export function TicketStairs({ steps }: { steps: readonly SavingStep[] }) {
  const top = steps.at(-1)?.sum ?? 0;
  return <div className="wt-stairs" data-none={top ? undefined : ''} role="img" aria-label={top ? steps.map(s => `${s.top} ${roundMoney(s.sum)}`).join(', ') : 'Chưa có mục tiêu'}>{steps.map((s, i) => <div key={s.top} data-now={i === 0 || undefined} data-last={i === steps.length - 1 || undefined} style={{ '--h': top ? Math.max(.09, s.sum / top) : .3 + .7 * i / Math.max(1, steps.length - 1) } as CSSProperties}>{top > 0 && <b>{compactMoney(s.sum).join('') || '0'}</b>}<i /><span>{s.top}</span></div>)}</div>;
}

/* ---- Đánh dấu từng kỳ, từng người */
/** Thẻ đục lỗ: mỗi kỳ một ô, kỳ đã trả thì đục, kỳ kế tiếp có màu và ngày. Nhiều hơn 24 kỳ thì thành dải hai hàng trượt ngang, kỳ kế tiếp luôn trong tầm mắt.
    `notes` là chữ nhỏ dưới số kỳ (số tiền của từng tuần); không có `onPaid` thì chỉ để xem. */
export function TicketPunch({ title, side, total, paid = 0, next, notes, unit = 'Kỳ', onPaid }: { title: string; side?: string; total: number; paid?: number; next?: string; notes?: readonly string[]; unit?: string; onPaid?: (paid: number) => void }) {
  const strip = total > 24, box = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => { const row = box.current, on = row?.querySelector<HTMLElement>('[data-next]'); if (row && strip) row.scrollLeft = on ? on.offsetLeft - row.offsetLeft - 60 : 0; }, [strip, total, paid]);
  return <div className="wt-punch"><p><b>{title}</b>{side && <span>{side}</span>}</p>
    <div role="group" aria-label={title} ref={box} data-strip={strip || undefined} data-small={notes ? '' : undefined} style={{ '--cols': total <= 5 ? total : total <= 12 ? 6 : 8 } as CSSProperties}>{Array.from({ length: total }, (_, i) => i + 1).map(n => {
      const done = n <= paid, now = n === paid + 1, inside = <>{done ? <Check size={19} strokeWidth={3.2} aria-hidden="true" /> : <b>{notes ? notes[n - 1] : n}</b>}{now && next && <small>{next}</small>}</>, set = { 'data-paid': done || undefined, 'data-next': (now && !notes) || undefined };
      return onPaid ? <button type="button" key={n} {...set} aria-pressed={done} aria-label={`${unit} ${n}${done ? ', đã trả' : now && next ? `, tới hạn ${next}` : ''}`} onClick={() => onPaid(n === paid ? n - 1 : n)}>{inside}</button> : <span key={n} {...set}>{inside}</span>;
    })}</div></div>;
}
/** Những người cùng chia: chạm để thêm hoặc bớt, chữ dưới tên là phần của người ấy. Từ năm người thì trượt ngang. Không có `onToggle` thì chỉ để xem. */
export type TicketPerson = { id: string; name: string; note: string; badge?: string };
const FACES: readonly RowTone[] = ['sky', 'pink', 'mint', 'yellow', 'violet', 'late'];
export function TicketPeople({ label, people, value, onToggle }: { label: string; people: readonly TicketPerson[]; value: readonly string[]; onToggle?: (id: string) => void }) {
  return <div className="wt-people" role="group" aria-label={label} data-many={people.length > 4 || undefined} data-four={people.length === 4 || undefined}>{people.map((p, i) => {
    const on = value.includes(p.id), inside = <><i aria-hidden="true">{(p.name.trim() || '?').slice(0, 1).toLocaleUpperCase('vi')}{on && onToggle && <Check size={13} strokeWidth={3.6} />}</i><b>{p.name}</b><span>{p.note}</span>{p.badge && <em>{p.badge}</em>}</>;
    return onToggle ? <button type="button" key={p.id} aria-pressed={on} data-tone={FACES[i % FACES.length]} onClick={() => onToggle(p.id)}>{inside}</button> : <div key={p.id} data-tone={FACES[i % FACES.length]}>{inside}</div>;
  })}</div>;
}
/** Giờ vào, giờ tan như hai đầu một chuyến đi; chạm vào giờ thì mở bánh xe chọn giờ của máy. */
export function TicketSpan({ from, to, long, Icon, onFrom, onTo }: { from: string; to: string; long: string; Icon: LucideIcon; onFrom: (time: string) => void; onTo: (time: string) => void }) {
  const id = useId(), wheel = (e: { currentTarget: HTMLInputElement }) => { if (matchMedia('(pointer: fine)').matches) try { e.currentTarget.showPicker(); } catch { /* máy không cho mở bằng lệnh thì gõ giờ */ } };
  const end = (key: string, label: string, value: string, set: (time: string) => void) => <label htmlFor={id + key}><small>{label}</small><b>{value || '--:--'}</b><input id={id + key} type="time" value={value} onClick={wheel} onChange={e => set(e.target.value)} /></label>;
  return <div className="wt-span">{end('a', 'Vào ca', from, onFrom)}<span><Icon size={18} strokeWidth={2.4} aria-hidden="true" /><u aria-hidden="true" /><em>{long}</em></span>{end('b', 'Tan ca', to, onTo)}</div>;
}

/* ---- Đọc */
const STOPS: readonly RowTone[] = ['yellow', 'mint', 'sky'];
/** Các bước như những chặng trên một tuyến: làm theo thứ tự từ trên xuống. */
export const TicketRoute = ({ steps }: { steps: readonly string[] }) => <ol className="wt-route">{steps.map((step, i) => <li key={step} data-tone={STOPS[i % 3]}><i aria-hidden="true">{i + 1}</i><p>{step}</p></li>)}</ol>;
/** Mục tự đánh dấu trong lúc đọc. */
export function TicketTicks({ title, items, value, onToggle }: { title: string; items: readonly string[]; value: readonly number[]; onToggle: (i: number) => void }) {
  return <div className="wt-ticks" role="group" aria-label={title}><p><b>{title}</b><span>{value.length === items.length ? 'Đủ cả rồi' : `${value.length}/${items.length}`}</span></p>{items.map((text, i) => <button type="button" key={text} aria-pressed={value.includes(i)} onClick={() => onToggle(i)}><i aria-hidden="true"><Check size={16} strokeWidth={3.2} /></i><span>{text}</span></button>)}</div>;
}
/** Lời nhắc ngắn dưới danh sách: điều gì không tự đổi, điều gì cần tự làm. `warn` cho việc phải xem lại trước khi lưu. */
export const TicketNote = ({ children, warn }: { children: ReactNode; warn?: boolean }) => <p className="wt-note" data-warn={warn || undefined}>{warn ? <TriangleAlert size={17} strokeWidth={2.4} aria-hidden="true" /> : <Info size={16} strokeWidth={2.3} aria-hidden="true" />}<span>{children}</span></p>;

/* ---- Danh sách để mở hoặc để chọn */
/** Ô tìm nằm ngay trên cuống vé. */
export const TicketFind = ({ value, onChange, label, placeholder }: { value: string; onChange: (value: string) => void; label: string; placeholder: string }) => <label className="wt-find"><Search size={21} strokeWidth={2.6} aria-hidden="true" /><input value={value} maxLength={120} inputMode="search" enterKeyHint="search" autoComplete="off" placeholder={placeholder} aria-label={label} onChange={e => onChange(e.target.value)} onKeyDown={e => { if (e.key === 'Enter' && !e.nativeEvent.isComposing) dropKeyboard(); }} />{value !== '' && <button type="button" aria-label="Xoá chữ đang tìm" onMouseDown={e => e.preventDefault()} onClick={() => onChange('')}><X size={17} strokeWidth={2.6} aria-hidden="true" /></button>}</label>;
/** Tên có tô vàng phần khớp với chữ đang tìm; so không dấu nên gõ “tien dien” vẫn thấy “Tiền điện”. */
export function TicketMatch({ text, query }: { text: string; query: string }) {
  const shown = text.normalize('NFC'), bare = [...shown].map(c => stripVi(c) || c).join(''), want = stripVi(query), at = want && bare.length === shown.length ? bare.indexOf(want) : -1;
  return at < 0 ? <>{shown}</> : <>{shown.slice(0, at)}<mark>{shown.slice(at, at + want.length)}</mark>{shown.slice(at + want.length)}</>;
}
export type FoundItem = { key: string; picture?: PictureId; art?: ReactNode; title: ReactNode; detail?: ReactNode; value?: string; tone?: 'in' | 'late'; /** Đang được chọn: ô tròn ở đầu hàng. */ on?: boolean; onClick?: () => void; /** Nút nhỏ ở cuối hàng: gỡ, hoàn tiền. */ acts?: readonly { label: string; aria: string; onClick: () => void }[] };
/** Mỗi hàng: hình, tên, lời phụ, số tiền. Có `on` thì cả danh sách là nơi chọn nhiều. `end` là dấu ở cuối hàng dẫn sang nơi khác. */
export const TicketFound = ({ label, items, end }: { label: string; items: readonly FoundItem[]; end?: ReactNode }) => <div className="wt-found" role="group" aria-label={label}>{items.map(r => {
  const inside = <>{r.on !== undefined && <i aria-hidden="true"><Check size={16} strokeWidth={3.2} /></i>}{r.picture ? <TicketPic id={r.picture} frame={[40, 38]} /> : r.art}<span><b>{r.title}</b>{r.detail && <small>{r.detail}</small>}</span>{r.value && <strong data-tone={r.tone}>{r.value}</strong>}{end}</>;
  return r.onClick ? <button type="button" key={r.key} aria-pressed={r.on} onClick={r.onClick}>{inside}</button> : <div key={r.key}>{inside}{r.acts?.map(act => <button type="button" key={act.label} aria-label={act.aria} onClick={act.onClick}>{act.label}</button>)}</div>;
})}</div>;
/** Chọn nhiều mục trong lưới ba cột có hình; chạm lại để bỏ. */
export const TicketMany = ({ label, items, value, onToggle }: { label: string; items: readonly { id: string; label: string; picture?: PictureId }[]; value: readonly string[]; onToggle: (id: string) => void }) => <div className="wt-tiles" role="group" aria-label={label} data-columns={3}>{items.map(c => <button type="button" key={c.id} data-plain={c.picture ? undefined : ''} aria-pressed={value.includes(c.id)} onClick={() => onToggle(c.id)}>{c.picture && <TicketPic id={c.picture} frame={[44, 38]} />}<span>{c.label}</span></button>)}</div>;
/** Dòng gõ thêm một mục riêng vào danh sách đang chọn. */
export function TicketAddLine({ label, placeholder, max = 60, onAdd }: { label: string; placeholder: string; max?: number; onAdd: (text: string) => void }) {
  const [text, setText] = useState(''), id = useId(), clean = text.trim();
  return <form className="wt-row wt-addline" data-field="" onSubmit={e => { e.preventDefault(); if (clean) { onAdd(clean); setText(''); } }}><label htmlFor={id}><RowIcon tone="violet" Icon={Plus} /><span>{label}</span><input id={id} value={text} maxLength={max} placeholder={placeholder} aria-label={label} autoComplete="off" enterKeyHint="done" onChange={e => setText(e.target.value)} /></label><button type="submit" disabled={!clean}>Thêm</button></form>;
}
/** Chưa có gì để hiện: hình, một câu, một việc làm được ngay. */
export const TicketEmpty = ({ picture, title, text, action }: { picture: PictureId; title: string; text: string; action?: { label: string; onClick: () => void } }) => <div className="wt-empty" role="status"><TicketPic id={picture} frame={[84, 78]} /><b>{title}</b><p>{text}</p>{action && <button type="button" onClick={action.onClick}>{action.label}</button>}</div>;
/** Người nhận tiền, chạm để chép số tài khoản hoặc nội dung chuyển khoản. */
export const TicketPayee = ({ name, detail, copied, onCopy }: { name: string; detail: string; copied: boolean; onCopy: () => void }) => <div className="wt-payee"><RowIcon tone="mint" Icon={Landmark} /><span><b>{name}</b><small>{detail}</small></span><button type="button" onClick={onCopy}>{copied ? <Check size={17} strokeWidth={2.6} aria-hidden="true" /> : <Copy size={16} strokeWidth={2.4} aria-hidden="true" />}{copied ? 'Đã chép' : 'Chép'}</button></div>;

/* ---- Kế hoạch sáu hũ */
/** Chặng đang đứng của việc nhiều bước, nằm trên cuống vé; chạm để sang chặng khác. */
export const TicketStage = ({ steps, at, onStep }: { steps: readonly string[]; at: number; onStep: (step: number) => void }) => <nav className="wt-stage" aria-label="Các bước lập kế hoạch">{steps.map((step, i) => <button type="button" key={step} data-done={i < at || undefined} aria-label={`Bước ${i + 1}: ${step}`} aria-current={i === at ? 'step' : undefined} onClick={() => onStep(i)}><i aria-hidden="true">{i < at ? <Check size={13} strokeWidth={3.6} /> : i + 1}</i><span>{step}</span></button>)}</nav>;
/** Bớt, thêm quanh một số tiền; chạm vào số thì gõ được đúng số lẻ. */
export function TicketStep({ label, name, value, onChange, step = 100_000, max, id, unit = '₫', placeholder = '0' }: { label: ReactNode; /** Tên đọc cho trình đọc màn hình. */ name: string; value: string; onChange: (value: string) => void; step?: number; max?: number; id: string; /** Đơn vị viết sau số; mặc định là tiền. */ unit?: string; placeholder?: string }) {
  const { plain, input, amount } = useAmountField({ value, onChange, max }), now = amount ?? 0, set = (next: number) => onChange(String(Math.max(0, max === undefined ? next : Math.min(max, next))));
  return <div className="wt-stepper"><div>{label}</div><button type="button" aria-label={`Bớt ${name}`} disabled={now <= 0} onClick={() => set(now - step)}><Minus size={19} strokeWidth={2.8} aria-hidden="true" /></button><label data-long={input.value.length > 10 || undefined}><input {...input} id={id} placeholder={placeholder} aria-label={name} enterKeyHint="done" />{plain && value !== '' && <em aria-hidden="true">{unit}</em>}</label><button type="button" aria-label={`Thêm ${name}`} disabled={max !== undefined && now >= max} onClick={() => set(now + step)}><Plus size={19} strokeWidth={2.8} aria-hidden="true" /></button></div>;
}
const JAR_COLORS: Record<BudgetTone, readonly [lid: string, glass: string, fill: string, ink: string]> = { mint: ['#1c8a5b', '#d3f3e0', '#74d3a1', '#0b4a2c'], blue: ['#2f55d4', '#dbe7ff', '#86abff', '#12296f'], peach: ['#e8743b', '#ffe6d6', '#ffb184', '#6e2c0a'], lavender: ['#7450dc', '#e9e1ff', '#b8a0ff', '#351a80'], yellow: ['#eab000', '#fff1bd', '#ffd84d', '#5c4300'], rose: ['#e0517a', '#ffe0e8', '#ff9db8', '#751836'] };
const JAR_ICONS: Partial<Record<string, LucideIcon>> = { emergency: ShieldCheck, required: House, groceries: ShoppingBasket, essentials: Heart, learning: GraduationCap, leisure: Sparkles, reading: BookOpen };
type JarLook = Pick<BudgetEnvelope, 'key' | 'tone'>;
/** Chiếc hũ có mức tiền bên trong; `level` từ 0 đến 1. */
export function JarLevel({ item, level, size = [50, 56] }: { item: JarLook; level: number; size?: readonly [number, number] }) {
  const id = useId().replaceAll(':', ''), [lid, glass, fill, ink] = JAR_COLORS[item.tone], Icon = JAR_ICONS[item.key] ?? PiggyBank, y = 66 - 46 * Math.max(.06, Math.min(1, level));
  return <svg className="wt-jar" viewBox="0 0 60 68" width={size[0]} height={size[1]} aria-hidden="true"><defs><clipPath id={id}><path d="M14 14h32v3c0 3 9 5 9 14v24c0 8-5 11-11 11H16C10 66 5 63 5 55V31c0-9 9-11 9-14z" /></clipPath></defs>
    <g clipPath={`url(#${id})`}><rect width="60" height="68" fill={glass} /><rect className="wt-level" x="0" width="60" height="60" y={y} fill={fill} /></g><rect x="11" y="3" width="38" height="12" rx="5" fill={lid} /><Icon x={18} y={31} width={24} height={24} color={ink} strokeWidth={2.4} /></svg>;
}
/** Lưới sáu hũ. `badge` gắn trên hũ nhận tiền; không có `onPick` thì chỉ để xem. */
export const TicketJars = ({ label, items, picked, onPick }: { label: string; items: readonly (JarLook & { id: string; name: string; level: number; value: string; badge?: string; bad?: boolean })[]; picked?: string; onPick?: (id: string) => void }) => <div className="wt-jars" role="group" aria-label={label}>{items.map(h => {
  const inside = <><JarLevel item={h} level={h.level} /><b data-long={h.name.length > 13 || undefined}>{h.name}</b><span data-bad={h.bad || undefined}>{h.value}</span>{h.badge && <em>{h.badge}</em>}</>;
  return onPick ? <button type="button" key={h.id} aria-pressed={h.id === picked} onClick={() => onPick(h.id)}>{inside}</button> : <div key={h.id}>{inside}</div>;
})}</div>;
