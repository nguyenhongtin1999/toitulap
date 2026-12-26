'use client';
// Ví · Khung chung cho các bảng trượt lên trong Ví (sửa số dư, hóa đơn, nợ, hũ, chia tiền, tìm kiếm…). Ba bảng Ghi khoản chi, Khoản sắp chi, Chuyển trang có hình tấm vé,
// xem wallet-ticket.tsx. Đầu bảng có màu, hình và một dòng nói bảng này để làm gì;
// thân bảng cuộn riêng; chân bảng luôn thấy nút chính. Các ô nhập cũng dùng chung: ô tiền tự chấm hàng nghìn, dải bảy ngày, lưới hình để chọn, công tắc.
// Kiểu dáng ở app/wallet-panel.css, phần tính ở lib/wallet-panel.ts. Class `wb-panel` để LifeDialog canh bảng theo bàn phím iPhone.
import { useId, useLayoutEffect, useRef, useState, type ChangeEvent, type ComponentProps, type CSSProperties, type ReactNode, type Ref } from 'react';
import { CalendarDays, Check, ChevronRight, CircleAlert, Info, Trash2, X } from 'lucide-react';
import { LifeDialog } from './life-dialog';
import { Pic, Ticket } from './wallet-home-cards';
import { addAmount, amountWords, dayCells, dayWords, editAmount, groupDigits, monthEnd, thousandfold, type DaySide } from '../lib/wallet-panel';
import { amountOf, vnd } from '../lib/ledger';
import { compactMoney, dayMonth } from '../lib/wallet-widget';
import { dueMark, type DueTone } from '../lib/wallet-due';
import { dueInMonth, monthOfDay } from '../lib/commitments';
import { EXPENSE_CATEGORIES, type Expense } from '../lib/life-spaces';
import { CATEGORY_PICTURES, pictureFit, pictureWide, type PictureId } from '../lib/wallet-picture';

export type PanelTone = 'violet' | 'yellow' | 'sky' | 'peach' | 'mint' | 'pink' | 'aqua' | 'lime' | 'gray' | 'late';
export type PanelTicket = { lines: readonly [string, string]; tone: DueTone | 'done' };

/** Hình ở đầu bảng, đặt vào giữa khung theo khung thật của vật; nhãn vé chỉ chạm góc phải dưới của hình như ô Sắp đến hạn. */
function PanelArt({ picture, ticket }: { picture: PictureId; ticket?: PanelTicket | null }) {
  const { width, left, top } = pictureFit(picture);
  return <span className="wp-art" aria-hidden="true"><Pic id={picture} style={{ '--pw': width, '--px': left, '--py': top, '--pv': pictureWide(picture) } as CSSProperties} />{ticket && <Ticket lines={ticket.lines} tone={ticket.tone} />}</span>;
}

export function WalletPanel({ title, note, picture, photo, ticket, tone = 'sky', className, initialFocus = 'panel', onClose, onBack, footer, error, bodyRef, children }: {
  title: string; note: ReactNode; picture?: PictureId; /** Hình riêng của một trang trong Ví, thay cho hình vật. */ photo?: ReactNode; ticket?: PanelTicket | null; tone?: PanelTone; className?: string; initialFocus?: 'first-control' | 'panel' | 'field';
  onClose: () => void; onBack?: () => void; footer?: ReactNode; error?: string; bodyRef?: Ref<HTMLDivElement>; children: ReactNode;
}) {
  return <LifeDialog className={`wallet-genz-sheet wb-panel wp${className ? ` ${className}` : ''}`} title={title} note={note} tone={tone} art={photo ? <span className="wp-art" data-photo="" aria-hidden="true">{photo}</span> : picture && <PanelArt picture={picture} ticket={ticket} />}
    initialFocus={initialFocus} onClose={onClose} onBack={onBack} scrollBody bodyRef={bodyRef} footer={(footer || error) && <>{error && <p className="wp-error" role="alert"><CircleAlert size={17} aria-hidden="true" />{error}</p>}{footer}</>}>
    <div className="wp-form">{children}</div>
  </LifeDialog>;
}

/** Chân bảng: nút chính chiếm phần rộng nhất; xoá là nút tròn có hình thùng rác ở bên trái, chỉ có khi đang sửa. */
export function PanelActions({ save, onSave, disabled, onDelete, deleteLabel = 'Xoá khoản này', second, onSecond, icon }: { save: string; onSave: () => void; disabled?: boolean; onDelete?: () => void; deleteLabel?: string; second?: string; onSecond?: () => void; icon?: ReactNode }) {
  return <div className="wp-actions">
    {onDelete && <button type="button" className="wp-trash" aria-label={deleteLabel} onClick={onDelete}><Trash2 size={20} aria-hidden="true" /></button>}
    {second && <button type="button" className="life-secondary" onClick={onSecond}>{second}</button>}
    <button type="button" className="life-primary" disabled={disabled} onClick={onSave}>{icon ?? <Check size={19} aria-hidden="true" />}{save}</button>
  </div>;
}

const Optional = () => <em>tuỳ chọn</em>;
/** Một nhóm trong bảng: tên nhóm ở trên, lời ngắn (đọc số tiền, đọc ngày) nằm cùng dòng bên phải. */
export function PanelGroup({ label, side, optional, tone, children }: { label: string; side?: ReactNode; optional?: boolean; tone?: 'late'; children: ReactNode }) {
  return <div className="wp-group" role="group" aria-label={label}><p className="wp-label"><span>{label}{optional && <Optional />}</span>{side && <small data-tone={tone}>{side}</small>}</p>{children}</div>;
}
/** Ô chữ. */
export function PanelText({ label, value, onChange, placeholder, max, hint, optional, rows, inputMode, autoFocus, type = 'text', disabled, suffix }: {
  label: string; value: string; onChange: (value: string) => void; placeholder?: string; max?: number; hint?: ReactNode; optional?: boolean; rows?: number; inputMode?: 'numeric' | 'decimal' | 'text'; autoFocus?: boolean; type?: 'text' | 'time'; disabled?: boolean; suffix?: string;
}) {
  const id = useId(), common = { id, value, placeholder, maxLength: max, autoFocus, disabled, 'aria-describedby': hint ? `${id}-hint` : undefined };
  return <div className="wp-group"><label className="wp-label" htmlFor={id}><span>{label}{optional && <Optional />}</span></label>
    {rows ? <textarea {...common} rows={Math.min(rows + 4, Math.max(rows, value.split('\n').length))} onChange={e => onChange(e.target.value)} /> : <span className="wp-box"><input {...common} type={type} inputMode={inputMode} onChange={e => onChange(e.target.value)} />{suffix && <i>{suffix}</i>}</span>}
    {hint && <p className="wp-hint" id={`${id}-hint`}>{hint}</p>}</div>;
}
/** Ô chọn từ danh sách dài: dùng bảng chọn có sẵn của máy. */
export function PanelSelect({ label, value, onChange, hint, optional, children }: { label: string; value: string | number; onChange: (value: string) => void; hint?: ReactNode; optional?: boolean; children: ReactNode }) {
  const id = useId();
  return <div className="wp-group"><label className="wp-label" htmlFor={id}><span>{label}{optional && <Optional />}</span></label><span className="wp-box" data-select=""><select id={id} value={value} onChange={e => onChange(e.target.value)}>{children}</select></span>{hint && <p className="wp-hint">{hint}</p>}</div>;
}

/** Danh mục chi ở những bảng mà danh mục chỉ là phần phụ: một ô chọn gọn, hình đổi theo danh mục. */
export function PanelCategory({ label = 'Ghi vào danh mục', value, onChange }: { label?: string; value: Expense['category']; onChange: (category: Expense['category']) => void }) {
  const id = useId();
  return <div className="wp-group"><label className="wp-label" htmlFor={id}><span>{label}</span></label><span className="wp-box" data-select="" data-art=""><Pic id={CATEGORY_PICTURES[value]} /><select id={id} value={value} onChange={e => onChange(e.target.value as Expense['category'])}>{EXPENSE_CATEGORIES.map(c => <option key={c}>{c}</option>)}</select></span></div>;
}
/** Ngày đến hạn gần nhất của một khoản trả vào ngày cố định mỗi tháng; đã qua thì sang tháng sau. */
export const nextDueDay = (dueDay: number, today: string) => { const now = dueInMonth(dueDay, monthOfDay(today)); return now >= today ? now : dueInMonth(dueDay, monthOfDay(monthEnd(today, 1))); };
/** Ngày cố định mỗi tháng. Dòng bên phải đọc hạn gần nhất thành ngày thật. `last`: 28 khi khoản ấy cần ngày tháng nào cũng có. */
export function PanelMonthDay({ label, value, onChange, today, last = 31 }: { label: string; value: number; onChange: (day: number) => void; today: string; last?: 28 | 31 }) {
  const id = useId(), next = nextDueDay(value, today);
  return <div className="wp-group"><label className="wp-label" htmlFor={id}><span>{label}</span><small>{`gần nhất ${dayMonth(next)}, ${dueMark(next, today).label}`}</small></label>
    <span className="wp-box" data-select=""><select id={id} value={value} onChange={e => onChange(Number(e.target.value))}>{Array.from({ length: last }, (_, i) => i + 1).map(d => <option key={d} value={d}>{d === 31 ? 'Ngày cuối tháng' : `Ngày ${d} mỗi tháng`}</option>)}</select></span></div>;
}

/** Cách gõ số tiền, dùng chung cho ô tiền ở dưới và số tiền viết trên cuống vé (wallet-ticket.tsx): tự chấm hàng nghìn, nhận cả “35k”, “1tr2”,
    con trỏ đứng đúng chỗ khi sửa giữa số. `input` là phần gắn thẳng vào thẻ input. */
export function useAmountField({ value, onChange, max, digits }: { value: string; onChange: (value: string) => void; max?: number; digits?: number }) {
  const id = useId(), field = useRef<HTMLInputElement>(null), caret = useRef<number | null>(null);
  const plain = /^\d*$/.test(value), shown = plain ? groupDigits(value) : value, amount = plain ? (value === '' ? null : Number(value)) : amountOf(value), over = max !== undefined && amount !== null && amount > max;
  // Chấm lại hàng nghìn làm chuỗi dài ra hoặc ngắn đi: đặt con trỏ về đúng sau chữ số vừa gõ.
  useLayoutEffect(() => {
    const el = field.current, after = caret.current; caret.current = null;
    if (!el || after === null || document.activeElement !== el) return;
    let at = el.value.length;
    for (let left = after; left > 0 && at > 0; at--) if (/\d/.test(el.value[at - 1]!)) left--;
    el.setSelectionRange(at, at);
  });
  const type = (raw: string, at: number) => { const next = editAmount(value, raw, at, digits); caret.current = /^\d*$/.test(next.value) ? next.after : null; onChange(next.value); };
  const input = {
    ref: field, id, type: 'text', inputMode: 'numeric', autoComplete: 'off', value: shown, 'aria-invalid': over || undefined,
    onChange: (e: ChangeEvent<HTMLInputElement>) => type(e.target.value, e.target.selectionStart ?? e.target.value.length), onBlur: () => { if (!plain && amount !== null) onChange(String(amount)); },
  } as const;
  return { id, field, plain, shown, amount, over, input };
}

/** Ô tiền. `big`: số to có nền riêng và hàng nút cộng nhanh, dùng cho số tiền chính của bảng; mặc định là ô một dòng cho các số tiền phụ.
    `value` là chữ số, hoặc đúng chữ người dùng đang gõ dở như “35k”, “1tr2”; rời ô thì đổi thành số. */
const STEPS = [10_000, 50_000, 100_000, 500_000] as const;
export function PanelAmount({ label, hide, value, onChange, big, steps = STEPS, max, digits, hint, blank, optional, income, placeholder = '0' }: {
  label: string; /** Tên ô đã có ngay phía trên (tên hũ) thì không viết lại. */ hide?: boolean; value: string; onChange: (value: string) => void; big?: boolean; steps?: readonly number[]; max?: number; digits?: number; hint?: ReactNode; /** Lời ngắn bên phải tên ô khi chưa nhập gì. */ blank?: string; optional?: boolean; income?: boolean; placeholder?: string;
}) {
  const { id, field, plain, shown, amount, over, input: control } = useAmountField({ value, onChange, max, digits });
  const words = !plain ? (amount === null ? 'Chưa đọc được số này' : `= ${vnd(amount)}`) : value === '' ? blank : amountWords(amount), more = thousandfold(value, max);
  const input = <input {...control} placeholder={placeholder} aria-label={hide ? label : undefined} aria-describedby={hint || over ? `${id}-hint` : undefined} />;
  const clear = value !== '' && <button type="button" className="wp-clear" aria-label={`Xoá ${label.toLocaleLowerCase('vi')}`} onClick={e => { e.stopPropagation(); onChange(''); field.current?.focus(); }}><X size={15} aria-hidden="true" /></button>;
  const keep = (e: { preventDefault: () => void }) => e.preventDefault();   // Bấm nút cộng nhanh mà ô vẫn giữ con trỏ, bàn phím không tụt xuống.
  return <div className={big ? 'wp-group wp-money' : 'wp-group'} data-over={over || undefined} data-income={income || undefined}>
    {!hide && <label className="wp-label" htmlFor={id}><span>{label}{optional && <Optional />}</span>{words && <small aria-live="polite">{words}</small>}</label>}
    {big ? <span className="wp-number" onClick={() => field.current?.focus()} data-size={shown.length > 13 ? 's' : shown.length > 10 ? 'm' : undefined}><span className="wp-fit" data-empty={!value || undefined}><i aria-hidden="true">{shown || placeholder}</i>{input}</span>{plain && <b aria-hidden="true">₫</b>}{clear}</span>
      : <span className="wp-box">{input}{plain && <i aria-hidden="true">₫</i>}</span>}
    {big && <div className="wp-steps" role="group" aria-label="Cộng nhanh">{steps.map(step => <button type="button" key={step} onMouseDown={keep} onClick={() => onChange(addAmount(value, step, max))}>+{compactMoney(step).join('')}</button>)}
      <button type="button" aria-label="Thêm ba số 0" disabled={!more} onMouseDown={keep} onClick={() => more && onChange(more)}>000</button></div>}
    {(hint || over) && <p className="wp-hint" id={`${id}-hint`} role={over ? 'alert' : undefined}>{over ? `Nhập tối đa ${max!.toLocaleString('vi-VN')} ₫.` : hint}</p>}
  </div>;
}

/** Ô tiền cho nơi lưu bằng số (kế hoạch theo kỳ, sổ quỹ): trống là chưa biết, khác với 0 đồng. */
export function PanelMoney({ value, onChange, ...rest }: Omit<ComponentProps<typeof PanelAmount>, 'value' | 'onChange'> & { value: number | null; onChange: (value: number | null) => void }) {
  const [typing, setTyping] = useState<string | null>(null);
  return <PanelAmount {...rest} digits={11} value={typing ?? (value === null ? '' : String(value))} onChange={next => { const digits = /^\d*$/.test(next); setTyping(digits ? null : next); onChange(digits ? (next === '' ? null : Number(next)) : amountOf(next)); }} />;
}

/** Chọn ngày: bảy ngày gần nhất chạm là chọn, ô cuối mở lịch của máy cho mọi ngày khác. Dòng bên phải đọc ngày đã chọn bằng lời.
    `cells`: vài mốc có tên thay cho bảy ngày (Hết tuần, Cuối tháng). Không bắt buộc (`optional`) thì chạm lại ngày đang chọn để bỏ. */
export function PanelDay({ label, value, onChange, today, side = 'next', min, max, optional, empty = 'Chưa chọn ngày', marks, cells: named, relative = true }: { label: string; value: string; onChange: (day: string) => void; today: string; side?: DaySide; min?: string; max?: string; optional?: boolean; empty?: string; marks?: ReadonlySet<string>; cells?: readonly { day: string; top: string; text: string }[]; /** Tắt khi dải ngày không bắt đầu từ hôm nay (ngày về của một chuyến đi). */ relative?: boolean }) {
  const cells = named ?? dayCells(today, side, relative).map(c => ({ ...c, text: String(c.date) })), other = value !== '' && !cells.some(c => c.day === value), late = side === 'next' && value !== '' && value < today, allowed = (day: string) => (!min || day >= min) && (!max || day <= max);
  return <PanelGroup label={label} optional={optional && !value} side={value ? dayWords(value, today, side, relative) : empty} tone={late ? 'late' : undefined}>
    <div className="wp-days" data-named={named ? cells.length : undefined}>{cells.map(c => <button type="button" key={c.day} aria-pressed={c.day === value} disabled={!allowed(c.day)} aria-label={`${named ? `${c.top}, ` : ''}${dayWords(c.day, today, side, relative)}${marks?.has(c.day) ? ', đã có khoản' : ''}`} data-mark={marks?.has(c.day) || undefined}
      onClick={() => onChange(optional && c.day === value ? '' : c.day)}><span>{c.top}</span><b>{c.text}</b></button>)}
      <label data-on={other || undefined}><span>{other ? 'Ngày' : named ? 'Ngày khác' : 'Khác'}</span>{other ? <b>{dayMonth(value)}</b> : <CalendarDays size={19} aria-hidden="true" />}
        <input type="date" aria-label={`${label}: chọn ngày khác trên lịch`} value={value} min={min} max={max} onClick={e => { if (matchMedia('(pointer: fine)').matches) try { e.currentTarget.showPicker(); } catch { /* máy không cho mở lịch bằng lệnh thì gõ ngày */ } }}
          onChange={e => { if (e.target.value ? allowed(e.target.value) : optional) onChange(e.target.value); }} /></label></div>
  </PanelGroup>;
}

export type PanelOption<T extends string | number> = { id: T; label: string; picture?: PictureId; tone?: PanelTone; icon?: ReactNode; note?: string };
/** Chọn một trong vài lựa chọn. `segment`: hai, ba lựa chọn đối nhau trên một thanh; `grid`: ô có hình; `chips`: các nút nhỏ nối nhau. */
export function PanelPick<T extends string | number>({ label, hide, look = 'chips', options, value, onChange, optional, side, alert }: { label: string; hide?: boolean; look?: 'segment' | 'grid' | 'chips'; options: readonly PanelOption<T>[]; value: T | null; onChange: (id: T) => void; optional?: boolean; side?: ReactNode; alert?: boolean }) {
  if (!options.length) return null;
  const list = <div className={`wp-${look}`} role={hide ? 'group' : undefined} aria-label={hide ? label : undefined} data-count={options.length}>{options.map(o => <button type="button" key={o.id} aria-pressed={o.id === value} data-tone={o.tone} onClick={() => onChange(o.id)}>{o.picture && <Pic id={o.picture} />}{o.icon}<span>{o.label}{o.note && <small>{o.note}</small>}</span></button>)}</div>;
  return hide ? list : <PanelGroup label={label} optional={optional} side={side} tone={alert ? 'late' : undefined}>{list}</PanelGroup>;
}
/** Chọn nhiều: mỗi nút tự bật tắt. */
export function PanelChecks({ label, options, value, onChange }: { label: string; options: readonly { id: string; label: string }[]; value: readonly string[]; onChange: (next: string[]) => void }) {
  return <div className="wp-chips" role="group" aria-label={label}>{options.map(o => { const on = value.includes(o.id); return <button type="button" key={o.id} aria-pressed={on} onClick={() => onChange(on ? value.filter(id => id !== o.id) : [...value, o.id])}>{on && <Check size={15} aria-hidden="true" />}<span>{o.label}</span></button>; })}</div>;
}
/** Hàng gợi ý có hình, trượt ngang; chạm là điền sẵn. */
export function PanelIdeas<T>({ label, ideas, picked, onPick }: { label: string; ideas: readonly { key: string; title: string; note?: string; picture: PictureId; data: T }[]; picked?: (data: T) => boolean; onPick: (data: T) => void }) {
  return ideas.length ? <div className="wp-ideas" role="group" aria-label={label}>{ideas.map(idea => <button type="button" key={idea.key} aria-pressed={picked?.(idea.data)} onClick={() => onPick(idea.data)}><Pic id={idea.picture} /><span>{idea.title}{idea.note && <b>{idea.note}</b>}</span></button>)}</div> : null;
}

/** Công tắc bật tắt, cả hàng là vùng chạm. */
export function PanelSwitch({ label, note, checked, onChange, disabled }: { label: string; note?: ReactNode; checked: boolean; onChange: (on: boolean) => void; disabled?: boolean }) {
  return <label className="wp-switch"><span><b>{label}</b>{note && <small>{note}</small>}</span><input type="checkbox" role="switch" checked={checked} disabled={disabled} onChange={e => onChange(e.target.checked)} /><i aria-hidden="true" /></label>;
}
/** Lời giải thích ngắn, một ý. */
export const PanelNote = ({ children, tone }: { children: ReactNode; tone?: 'good' | 'warn' }) => <p className="wp-note" data-tone={tone}>{tone === 'good' ? <Check size={16} aria-hidden="true" /> : <Info size={16} aria-hidden="true" />}<span>{children}</span></p>;
/** Vài con số cần thấy trước khi lưu. */
export const PanelFacts = ({ rows }: { rows: readonly { label: string; value: ReactNode; tone?: 'good' | 'bad' }[] }) => rows.length ? <dl className="wp-facts">{rows.map(row => <div key={row.label} data-tone={row.tone}><dt>{row.label}</dt><dd>{row.value}</dd></div>)}</dl> : null;
/** Phần thêm ít dùng, gập lại để bảng ngắn. */
export const PanelMore = ({ label, open, children }: { label: string; open?: boolean; children: ReactNode }) => <details className="wp-more" open={open || undefined}><summary>{label}</summary><div>{children}</div></details>;
/** Các lần đã ghi (trả nợ, trả thẻ, mẫu chi) kèm nút gỡ từng dòng. */
export const PanelList = ({ rows }: { rows: readonly { key: string; art?: ReactNode; title: string; note?: string; value?: string; action?: string; calm?: boolean; onAction?: () => void }[] }) => <ul className="wp-list">{rows.map(row => <li key={row.key}>{row.art && <span className="wp-row-art">{row.art}</span>}<span><b>{row.title}</b>{row.note && <small>{row.note}</small>}</span>{row.value && <strong>{row.value}</strong>}{row.onAction && <button type="button" data-calm={row.calm || undefined} aria-label={`${row.action ?? 'Bỏ'} ${row.title}`} onClick={row.onAction}>{row.action ?? 'Bỏ'}</button>}</li>)}</ul>;
/** Danh sách chạm để mở: hình, tên, lời phụ; bên phải là số tiền hoặc mũi tên. */
export type PanelRowItem = { key: string; art: ReactNode; title: string; detail: ReactNode; value?: string; tone?: 'in' | 'late'; onClick: () => void };
export const PanelRows = ({ rows }: { rows: readonly PanelRowItem[] }) => <ul className="wp-rows">{rows.map(r => <li key={r.key}><button type="button" onClick={r.onClick}><span className="wp-row-art">{r.art}</span><span><b>{r.title}</b><small data-tone={r.tone === 'late' ? 'late' : undefined}>{r.detail}</small></span>{r.value ? <strong data-tone={r.tone}>{r.value}</strong> : <ChevronRight size={18} aria-hidden="true" />}</button></li>)}</ul>;
