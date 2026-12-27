'use client';
// Ví · Khung điền dùng chung cho các bảng tấm vé (mẫu 266 đến 277). Nơi gọi chỉ khai bảng có số tiền nào, những dòng nào; khung lo phần còn lại: mở và khép từng dòng, tờ lịch, lưới danh mục,
// trang chi tiết, báo thiếu gì trước khi lưu và đưa tới đúng ô, hỏi lại trước khi xoá. Không giữ dữ liệu: mọi giá trị nằm ở nơi gọi.
// Có dòng gập thì luôn đúng một dòng đang mở; lựa chọn lớn thay chỗ cả thân vé và cao đúng bằng phần vừa thay, nên vé không nhảy khi mở hay khép.
import { useEffect, useId, useRef, useState, type ReactNode } from 'react';
import { flushSync } from 'react-dom';
import { CalendarDays, Pencil, Tag, Trash2, type LucideIcon } from 'lucide-react';
import { RowInput, TicketAdds, TicketAmount, TicketArt, TicketCalendar, TicketChips, TicketDays, TicketFold, TicketLink, TicketList, TicketMarks, TicketMoney, TicketRow, TicketSwitch, TicketTear, TicketText, TicketTiles, TicketWords, WalletTicket, dropKeyboard, type RowTone, type TicketSay, type TicketTone } from './wallet-ticket';
import { TicketNote, TicketStep } from './wallet-ticket-parts';
import { dayBrief, type DaySide } from '../lib/wallet-panel';
import { amountOf } from '../lib/ledger';
import { addDay } from '../lib/wallet-widget';
import { CATEGORY_PICTURES, type PictureId } from '../lib/wallet-picture';
import type { Expense } from '../lib/life-spaces';

type Head = { /** Tên riêng của dòng trong một bảng. */ name: string; tone: RowTone; Icon: LucideIcon; label: string };
export type Choice = { id: string; label: string; picture?: PictureId; note?: string; /** Chữ rất ngắn khi cả hàng nút phải nằm trọn một dòng (T2, T3…). */ short?: string };
type Empty = false | null | undefined | '' | 0;
export type TicketRows = readonly (TicketField | Empty)[];
/** Lời nhắc dưới danh sách; `warn` cho điều phải xem lại trước khi lưu. */
export type TicketNotes = readonly (ReactNode | { warn: ReactNode })[];
// `onChange` viết kiểu phương thức để nơi gọi đưa vào được cả hàm chỉ nhận vài giá trị định sẵn.
export type TicketField = (Head & (
  | { kind: 'text'; value: string; onChange(value: string): void; placeholder: string; max?: number; keys?: 'numeric' | 'decimal'; unit?: string; /** Gợi ý chạm để điền, hiện ngay dưới dòng. */ ideas?: readonly Choice[] }
  | { kind: 'money'; value: string; onChange(value: string): void; placeholder?: string; max?: number; digits?: number }
  | { kind: 'number'; value: string; onChange(value: string): void; unit: string; most: number; presets: readonly number[] }
  | { kind: 'time'; value: string; onChange(value: string): void; ideas: readonly Choice[] }
  | { kind: 'day'; value: string; onChange(day: string): void; today: string; side?: DaySide; min?: string; max?: string; /** Chạm lại ngày đang chọn để bỏ. */ optional?: boolean; empty?: string; marks?: readonly { day: string; top: string; text: string }[] }
  | { kind: 'date'; value: number; onChange(day: number): void; /** 28 khi khoản ấy cần ngày tháng nào cũng có. */ last?: 28 | 31 }
  | { kind: 'pick'; value: string; onChange(id: string): void; items: readonly Choice[]; empty?: string }
  | { kind: 'switch'; hint?: string; checked: boolean; onChange(on: boolean): void }
  | { kind: 'fact'; value: ReactNode; soft?: boolean; bad?: boolean; good?: boolean }
  | { kind: 'link'; value?: string; bad?: boolean; onOpen(): void }
  | { kind: 'page'; value?: string; bad?: boolean; rows?: TicketRows; body?: ReactNode; /** Phần riêng cao chừng bao nhiêu điểm, để biết có phải mượn thêm chỗ ở trên. */ tall?: number; notes?: TicketNotes }
) & { /** Lựa chọn thả ngay dưới dòng; để trống thì lựa chọn mở ra thay chỗ cả danh sách. */ fold?: boolean }) | { kind: 'custom'; name: string; body: ReactNode };
type Field<K extends TicketField['kind']> = Extract<TicketField, { kind: K }>;

/* ---- Vài dòng gặp ở nhiều bảng */
export const dayField = (label: string, value: string, onChange: (day: string) => void, today: string, more?: Partial<Field<'day'>>): TicketField => ({ kind: 'day', name: 'day', tone: 'late', Icon: CalendarDays, label, value, onChange, today, ...more });
export const noteField = (value: string, onChange: (value: string) => void, placeholder: string, more?: Partial<Field<'text'>>): TicketField => ({ kind: 'text', name: 'note', tone: 'yellow', Icon: Pencil, label: 'Ghi chú', value, onChange, placeholder, max: 200, ...more });
/** Danh mục xếp theo mức hay dùng khi ở riêng, cùng thứ tự với bảng Ghi khoản chi. */
export const CATEGORY_CHOICES: readonly (Choice & { id: Expense['category'] })[] = (['Ăn uống', 'Đi lại', 'Mua sắm', 'Nhà ở', 'Hóa đơn', 'Sức khỏe', 'Học tập', 'Giải trí', 'Khác'] as const).map(id => ({ id, label: id, picture: CATEGORY_PICTURES[id] }));
export const categoryField = (value: Expense['category'], onChange: (category: Expense['category']) => void, label = 'Ghi vào mục'): TicketField => ({ kind: 'pick', name: 'category', tone: 'sky', Icon: Tag, label, items: CATEGORY_CHOICES, value, onChange: onChange as (id: string) => void });
export const ideas = (list: readonly (readonly [label: string, picture: PictureId])[]): readonly Choice[] => list.map(([label, picture]) => ({ id: label, label, picture }));

const isFold = (f: TicketField) => f.kind === 'text' ? !!f.ideas?.length : f.kind === 'time' || f.kind !== 'custom' && !!f.fold;
const clean = (rows: TicketRows | undefined) => (rows ?? []).filter((f): f is TicketField => !!f);
/** Mỗi số tiền trong sổ ghi được tới 2 tỷ. Ô mười một chữ số (kế hoạch của kỳ, hóa đơn đang chia) có nơi lưu riêng, nhận hết những gì gõ được. */
const MOST_VND = 2_000_000_000;
const moneyRows = (rows: TicketRows | undefined): readonly Field<'money'>[] => clean(rows).flatMap(f => f.kind === 'page' ? moneyRows(f.rows) : f.kind === 'money' ? [f] : []);
/** Dòng gập mở sẵn: chưa có tên thì mời đặt tên, có tên rồi thì mở phần chọn ngày. */
const firstFold = (list: readonly TicketField[]) => { const folds = list.filter(isFold); return (folds.find(f => f.kind === 'text' && !f.value) ?? folds.find(f => f.kind === 'day' || f.kind === 'date') ?? folds[0])?.name ?? ''; };
const dayText = (f: Field<'day'>) => !f.value ? f.empty ?? 'Chưa chọn' : f.value === f.today ? 'Hôm nay' : f.value === addDay(f.today, 1) ? 'Ngày mai' : f.value === addDay(f.today, -1) && f.side === 'past' ? 'Hôm qua' : dayBrief(f.value, f.today);
const dateText = (day: number) => day === 31 ? 'Cuối tháng' : `Ngày ${day}`;
const monthText = (month: string, today: string) => `Tháng ${Number(month.slice(5))}${month.slice(0, 4) === today.slice(0, 4) ? '' : `/${month.slice(0, 4)}`}`;
/** Tên lịch của một dòng ngày trong đường đi của phần đang mở. */
const CALENDAR = '/lich';
/** Lựa chọn của một dòng cần ít nhất bao nhiêu điểm chiều cao để đọc và chạm thoải mái. */
const wide = (items: readonly Choice[]) => items.filter(c => c.picture).length > 4;
const need = (f: TicketField): number => f.kind === 'day' ? 215 : f.kind === 'date' ? 190 : f.kind === 'number' ? 106 : f.kind === 'pick' ? (wide(f.items) ? Math.min(3, Math.ceil(f.items.length / 3)) * 70 : Math.min(4, Math.ceil(f.items.length / 2)) * 58) - 6 : f.kind === 'page' ? clean(f.rows).length * 46 + (f.tall ?? (f.body ? 80 : 0)) : 0;
const noteList = (notes: TicketNotes | undefined) => notes?.map((n, i) => !n ? null : typeof n === 'object' && 'warn' in n ? <TicketNote key={i} warn>{n.warn}</TicketNote> : <TicketNote key={i}>{n}</TicketNote>);

export type TicketCheck = { bad: boolean; text: string; /** Dòng cần sửa; `amount` là số tiền trên cuống vé. */ at?: string };
export type TicketFormProps = {
  /** Tên đầy đủ cho trình đọc màn hình. */ title: string; tag: string; Icon: LucideIcon; tone?: TicketTone; className?: string; swap?: { label: string; onSwap: () => void };
  picture?: PictureId; /** Hình dán riêng thay cho hình trong kho. */ art?: ReactNode; frame?: readonly [number, number];
  /** Dòng nhỏ trên số tiền. */ lead?: ReactNode; /** Câu chữ to khi bảng không có số tiền. */ big?: string;
  amount?: { label: string; value: string; onChange: (value: string) => void; steps?: readonly number[] | null; max?: number; digits?: number }; /** Con số chỉ để xem. */ figure?: ReactNode; sub?: ReactNode; bad?: boolean; /** Phần cuối cuống vé, ví dụ các ca hay làm. */ stub?: ReactNode;
  /** Phần trình bày riêng của việc này, nằm trên danh sách. */ before?: ReactNode; rows?: TicketRows; after?: ReactNode; notes?: TicketNotes; /** Thân vé là danh sách dài để cuộn. */ long?: boolean;
  /** Đổi khi bảng sang phần khác (bước kế tiếp, loại khác): các dòng đang mở khép lại, thân vé về đầu. */ view?: string | number; /** Phần xé riêng thay cho nút lưu, ví dụ nút tải tệp. */ tear?: ReactNode;
  save?: string; saveIcon?: LucideIcon; saveBefore?: boolean; onSave?: () => void; checks?: readonly (TicketCheck | Empty)[]; /** Lỗi do nơi lưu trả về. */ error?: string; /** Lời báo riêng của nơi gọi, ví dụ vừa ghi xong một ca. */ tell?: TicketSay | null; onHush?: () => void;
  side?: { label: string; Icon: LucideIcon; aria?: string; onClick: () => void }; /** Xoá luôn hỏi lại một lần. */ remove?: { ask: string; run: () => void } | null | false; onClose: () => void;
};
export function TicketForm({ title, tag, Icon, tone, className, swap, picture = 'wallet', art, frame = [132, 126], lead, big, amount, figure, sub, bad, stub, before, rows, after, notes, long, view, tear, save = 'Xong', saveIcon, saveBefore, onSave, checks, error, tell, onHush, side, remove, onClose }: TicketFormProps) {
  const uid = useId(), mark = useRef<HTMLElement>(null), list = clean(rows), loose = !!before;
  // `opens`: dòng gập đang mở của từng danh sách ('' là danh sách chính). `path`: các phần đang mở chồng nhau, ví dụ trang chi tiết rồi tờ lịch trong trang ấy.
  const [opens, setOpens] = useState<Record<string, string>>(() => ({ '': firstFold(list) })), [path, setPath] = useState<readonly string[]>([]), [room, setRoom] = useState({ tall: 0, cover: false }), [typing, setTyping] = useState(''), [seen, setSeen] = useState('');
  const [say, setSay] = useState<TicketSay | null>(null), [hushed, setHushed] = useState('');
  const [seenView, setSeenView] = useState(view);
  if (view !== seenView) { setSeenView(view); setOpens({ '': firstFold(list) }); setPath([]); setTyping(''); setSay(null); }
  useEffect(() => { mark.current?.parentElement?.scrollTo({ top: 0 }); }, [view]);
  const id = (name: string) => `${uid}-${name}`, touch = <T,>(change: (value: T) => void) => (value: T) => { setSay(null); change(value); };

  /** Tìm một dòng theo tên, kể cả dòng nằm trong trang chi tiết; `trail` là các trang phải mở để tới dòng ấy. */
  const find = (name: string, from = list, trail: readonly string[] = []): { field: TicketField; trail: readonly string[]; rows: readonly TicketField[] } | null => {
    for (const field of from) { if (field.name === name) return { field, trail, rows: from }; if (field.kind === 'page' && field.rows) { const inner = find(name, clean(field.rows), [...trail, name === field.name ? '' : field.name]); if (inner) return inner; } }
    return null;
  };
  // Chỗ chọn thay đúng chỗ danh sách. Danh sách thấp quá thì mượn cả phần trình bày ở trên (`cover`): hình vé đứng yên khi một dòng mở ra.
  const enter = (name: string, from = path) => {
    const body = mark.current?.parentElement, box = body?.querySelector<HTMLElement>('.wt-list'), field = find(name.replace(CALENDAR, ''))?.field;
    dropKeyboard(); setSay(null);
    if (!from.length && body && box && field) {
      const edge = getComputedStyle(body), line = (box.querySelector<HTMLElement>('.wt-row')?.offsetHeight ?? 46) + 16, own = box.offsetHeight - line, all = Math.floor(body.clientHeight - parseFloat(edge.paddingTop) - parseFloat(edge.paddingBottom)) - line;
      // Vé còn cao thêm được bao nhiêu trước khi phải thu gọn: chỉ cho danh sách nở trong khoảng ấy.
      const sheet = body.closest<HTMLElement>('.wt'), view = sheet?.parentElement, pad = view && getComputedStyle(view), spare = sheet && view && pad ? view.clientHeight - parseFloat(pad.paddingTop) - parseFloat(pad.paddingBottom) - sheet.offsetHeight : 0, cover = need(field) > own + Math.max(0, Math.min(40, spare));
      setRoom({ tall: cover ? all : own, cover });
    }
    if (field?.kind === 'page' && field.rows && !(name in opens)) setOpens({ ...opens, [name]: firstFold(clean(field.rows)) });
    setPath([...from, name]);
  };
  const back = () => { dropKeyboard(); setPath(path.slice(0, -1)); };
  const go = (name: string) => {
    if (name === 'amount') { setPath([]); document.getElementById(id('amount'))?.focus(); return; }
    const at = find(name); if (!at) return;
    const { field, trail } = at, typed = field.kind === 'text' || field.kind === 'money' || field.kind === 'time', opened = isFold(field) && !loose, still = field.kind === 'custom' || field.kind === 'switch' || field.kind === 'fact' || field.kind === 'link';
    // iPhone chỉ mở bàn phím khi con trỏ được đặt ngay trong lúc chạm, nên vẽ lại xong mới đặt con trỏ, không chờ nhịp sau.
    flushSync(() => { if (typed || opened || still) setPath(trail); else enter(name, trail); if (isFold(field)) setOpens({ ...opens, [trail.at(-1) ?? '']: name }); });
    if (typed) document.getElementById(id(name))?.focus();
  };
  const submit = () => {
    const sums = [...(amount ? [{ ...amount, name: 'amount' }] : []), ...moneyRows(rows)], odd = sums.find(m => !/^\d*$/.test(m.value) && amountOf(m.value) === null), huge = sums.find(m => (m.digits ?? 10) === 10 && (amountOf(m.value) ?? 0) > MOST_VND);
    const wrong = checks?.find((c): c is TicketCheck => !!c && c.bad) ?? (odd ? { text: 'Chưa đọc được số tiền. Ví dụ: 500000 hoặc 500k.', at: odd.name } : huge && { text: 'Số tiền lớn nhất ghi được là 2 tỷ.', at: huge.name });
    if (wrong) { const { text, at } = wrong; setSay({ text, fix: at ? () => go(at) : undefined }); return; }
    setSay(null); setHushed(''); (onSave ?? onClose)();
  };

  /** Chọn ngày: vài mốc có tên hoặc dải ngày gần nhất; còn chỗ thì mở luôn tờ lịch. */
  const pickDay = (f: Field<'day'>, then?: () => void) => (day: string) => { touch(f.onChange)(f.optional && day === f.value ? '' : day); then?.(); };
  const calendar = (f: Field<'day'>) => <TicketCalendar value={f.value} today={f.today} side={f.side ?? 'next'} min={f.min} max={f.max} onPick={pickDay(f, back)} onMonth={setSeen} />;
  const strip = (f: Field<'day'>) => f.marks ? <TicketMarks items={f.marks} value={f.value} onPick={pickDay(f)} onMore={() => enter(f.name + CALENDAR)} /> : <TicketDays value={f.value} today={f.today} side={f.side ?? 'next'} min={f.min} max={f.max} onPick={pickDay(f)} onMore={() => enter(f.name + CALENDAR)} />;
  const chips = (f: Field<'pick'>) => f.items.every(c => c.short) || f.items.length <= 4 && !f.items.some(c => c.picture) ? <TicketWords label={f.label} value={f.value} onPick={touch((next: string) => f.onChange(next))} items={f.items.map(c => ({ id: c.id, label: c.short ?? c.label, aria: c.label }))} /> : <TicketChips label={f.label} picked={f.value} onPick={item => touch((next: string) => f.onChange(next))(item.data)} items={f.items.map(c => ({ key: c.id, label: c.label, picture: c.picture, note: c.note, data: c.id }))} />;
  /** Phần mở ra thay chỗ danh sách: tờ lịch, lưới lựa chọn, bớt thêm một con số, hoặc trang chi tiết. */
  const chooser = (name: string): { field: Head; value: string; least: number; page?: boolean; body: ReactNode } | null => {
    const month = name.endsWith(CALENDAR), found = find(name.replace(CALENDAR, '')); if (!found) return null;
    const f = found.field, tall = path.length > 1 ? 0 : room.tall;
    if (f.kind === 'day') {
      if (!month && !f.marks && tall < 200) return { field: f, value: dayText(f), least: 104, body: <TicketDays weeks value={f.value} today={f.today} side={f.side ?? 'next'} min={f.min} max={f.max} onPick={pickDay(f, back)} onMore={() => setPath([...path.slice(0, -1), f.name + CALENDAR])} /> };
      const marked = !month && f.marks;
      return { field: f, value: monthText(seen || f.today.slice(0, 7), f.today), least: marked ? 265 : 215, body: marked ? <div className="wt-when"><TicketMarks items={marked} value={f.value} onPick={pickDay(f, back)} />{calendar(f)}</div> : calendar(f) };
    }
    if (f.kind === 'date') { const last = f.last ?? 31; return { field: f, value: dateText(f.value), least: need(f), body: <div className="wt-numbers" role="group" aria-label={f.label}>{Array.from({ length: last }, (_, i) => i + 1).map(day => <button type="button" key={day} data-end={day === 31 || undefined} aria-pressed={day === f.value} onClick={() => { touch(f.onChange)(day); back(); }}>{day === 31 ? 'Cuối tháng' : day}</button>)}</div> }; }
    if (f.kind === 'pick') return { field: f, value: f.items.find(c => c.id === f.value)?.label ?? f.empty ?? 'Chưa chọn', least: need(f), body: <TicketTiles label={f.label} columns={wide(f.items) ? 3 : 2} value={f.value} onPick={next => { touch((v: string) => f.onChange(v))(next); back(); }} items={f.items.map(c => ({ id: c.id, label: c.label, note: c.note, art: c.picture }))} /> };
    if (f.kind === 'number') return { field: f, value: `${f.value || 0} ${f.unit}`, least: need(f), body: <div className="wt-count"><TicketStep id={id(f.name)} name={f.label} label="Số khác" unit={f.unit} value={f.value} step={1} max={f.most} onChange={touch(f.onChange)} /><TicketWords label={`${f.label} hay gặp`} value={f.value} onPick={next => { touch(f.onChange)(next); back(); }} items={f.presets.map(n => ({ id: String(n), label: String(n) }))} /></div> };
    if (f.kind === 'page') { const inner = clean(f.rows); return { field: f, value: '', least: 0, page: true, body: <div>{inner.map(row => line(row, f.name, inner))}{f.body}{noteList(f.notes)}</div> }; }
    return null;
  };

  /** Một dòng trong danh sách `key`. Bảng có phần trình bày riêng ở trên (`loose`) thì gợi ý tên chỉ hiện lúc đang gõ. */
  const line = (f: TicketField, key: string, all: readonly TicketField[]): ReactNode => {
    if (f.kind === 'custom') return <div key={f.name}>{f.body}</div>;
    const { name, tone: hue, Icon: Glyph, label } = f, head = { tone: hue, Icon: Glyph, label }, soft = loose && key === '';
    if (isFold(f) && !(soft && f.kind !== 'text' && f.kind !== 'time')) {
      const folds = all.filter(isFold), now = soft ? typing : folds.some(x => x.name === opens[key]) ? opens[key] : folds[0]!.name, fixed = !soft && folds.length === 1, show = (next: string) => setOpens({ ...opens, [key]: next });
      const fold = { ...head, name, open: fixed || now === name, fixed: fixed || soft, onOpen: () => { dropKeyboard(); setSay(null); show(now !== name ? name : folds.find(x => x.name !== name)!.name); } };
      if (f.kind === 'text') { const words = f.value.trim(), on = f.ideas!.some(c => c.label === words) ? words : null; return <TicketFold key={name} {...fold} field={<><RowInput id={id(name)} label={label} value={f.value} max={f.max ?? 120} keys={f.keys} placeholder={f.placeholder} onChange={touch(f.onChange)} onFocus={() => { if (soft) setTyping(name); else show(name); }} onBlur={() => { if (soft) setTyping(''); }} />{f.unit && f.value !== '' && <em>{f.unit}</em>}</>}>
        <TicketChips hold label={`Gợi ý ${label.toLocaleLowerCase('vi')}`} picked={on} onPick={item => { touch(f.onChange)(item.label === words ? '' : item.label); if (item.label !== words) dropKeyboard(); }} items={f.ideas!.map(c => ({ key: c.id, label: c.label, picture: c.picture, note: c.note, data: c.id }))} /></TicketFold>; }
      if (f.kind === 'time') return <TicketFold key={name} {...fold} field={<input id={id(name)} type="time" value={f.value} aria-label={label} onFocus={() => show(name)} onChange={e => touch(f.onChange)(e.target.value)} />}><TicketWords label={`${label} hay chọn`} value={f.value} onPick={touch(f.onChange)} items={f.ideas} /></TicketFold>;
      if (f.kind === 'day') return <TicketFold key={name} {...fold} value={dayText(f)} soft={!f.value}>{strip(f)}</TicketFold>;
      if (f.kind === 'date') return <TicketFold key={name} {...fold} value={dateText(f.value)}><div className="wt-dates"><TicketChips label={label} picked={String(f.value)} onPick={item => touch(f.onChange)(item.data)} items={Array.from({ length: f.last ?? 31 }, (_, i) => ({ key: String(i + 1), label: i === 30 ? 'Cuối tháng' : String(i + 1), data: i + 1 }))} /></div></TicketFold>;
      if (f.kind === 'pick') { const now = f.items.find(c => c.id === f.value); return <TicketFold key={name} {...fold} value={now?.label ?? f.empty ?? 'Chưa chọn'} soft={!now}>{chips(f)}</TicketFold>; }
    }
    switch (f.kind) {
      case 'text': return <TicketText key={name} {...head} id={id(name)} value={f.value} max={f.max ?? 120} keys={f.keys} unit={f.unit} placeholder={f.placeholder} onChange={touch(f.onChange)} />;
      case 'money': return <TicketMoney key={name} {...head} id={id(name)} value={f.value} max={f.max} digits={f.digits} placeholder={f.placeholder} onChange={touch(f.onChange)} />;
      case 'switch': return <TicketSwitch key={name} {...head} hint={f.hint} checked={f.checked} onChange={touch(f.onChange)} />;
      case 'fact': return <TicketRow key={name} {...head} value={f.value} soft={f.soft} bad={f.bad} good={f.good} sum />;
      case 'link': return <TicketLink key={name} {...head} name={name} value={f.value} bad={f.bad} onOpen={f.onOpen} />;
      case 'page': return <TicketLink key={name} {...head} name={name} value={f.value} bad={f.bad} onOpen={() => enter(name)} />;
      default: { const shown = f.kind === 'day' ? dayText(f) : f.kind === 'date' ? dateText(f.value) : f.kind === 'number' ? `${f.value || 0} ${f.unit}` : f.kind === 'pick' ? f.items.find(c => c.id === f.value)?.label ?? f.empty ?? 'Chưa chọn' : ''; return <TicketRow key={name} {...head} name={name} value={shown} soft={f.kind === 'day' ? !f.value : f.kind === 'pick' && !f.items.some(c => c.id === f.value)} onOpen={() => enter(name)} />; }
    }
  };

  const at = path.at(-1), chosen = at ? chooser(at) : null, folded = list.some(isFold) && !loose, asked = say ?? tell ?? (error && error !== hushed ? { text: error } : null), busy = typing !== '' || !!chosen && room.cover;
  return <WalletTicket asks={!!onSave} title={title} tag={tag} Icon={Icon} tone={tone} className={`wt-form${list.length + Number(folded) + Number(!!after) > 4 ? ' wt-dense' : ''}${className ? ` ${className}` : ''}`} swap={swap && { ...swap, onSwap: () => { setPath([]); setSay(null); swap.onSwap(); } }} long={long} frame={frame} art={art ?? <TicketArt id={picture} frame={frame} />} onClose={onClose}
    say={asked} onHush={() => { setSay(null); if (error) setHushed(error); onHush?.(); }}
    stub={<>{big !== undefined ? <p className="wt-big" data-long={big.length > 24 || undefined}>{big}</p> : <p className="wt-lead">{lead}</p>}
      {amount && <TicketAmount id={id('amount')} label={amount.label} value={amount.value} max={amount.max} digits={amount.digits} onChange={touch(amount.onChange)} />}
      {figure !== undefined && <div className="wt-amount"><span className="wt-figure">{figure}</span></div>}
      {sub !== undefined && <p className="wt-sub" data-bad={bad || undefined}>{sub}</p>}
      {amount && amount.steps !== null && <TicketAdds value={amount.value} steps={amount.steps} max={amount.max} onChange={touch(amount.onChange)} />}{stub}</>}
    tear={tear ?? <TicketTear save={save} Icon={saveIcon} before={saveBefore} onSave={submit} side={remove ? { label: 'Xoá', Icon: Trash2, aria: remove.ask.replace(/^Chạm vào đây để /, '').replace(/^./, c => c.toLocaleUpperCase('vi')), onClick: () => setSay({ text: remove.ask, fix: remove.run }) } : side} />}>
    {!busy && before}
    {list.length > 0 && <TicketList rows={list.length} fold={folded} open={chosen ? { ...chosen.field, name: at!, value: chosen.value, least: Math.max(chosen.least, room.tall), page: chosen.page, onClose: back, body: chosen.body } : null}>{list.map(f => line(f, '', list))}</TicketList>}
    {!busy && after}
    {!busy && noteList(notes)}
    <i hidden ref={mark} />
  </WalletTicket>;
}
/** Con số chỉ để xem trên cuống vé, cùng dáng với số tiền gõ được. */
export const figureOf = (value: number, unit: ReactNode = '₫') => <><span>{Math.round(value).toLocaleString('vi-VN')}</span><b>{unit}</b></>;
