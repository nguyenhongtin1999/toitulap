'use client';
// Mảnh dùng chung cho năm phần của trang Liên lạc: hình 3D, chữ cái đại diện nằm trong vòng nhịp, thẻ lớn đầu phần, dòng người, dòng ngày,
// ô chọn người, chọn ngày, chọn loại. Khung bảng, ô nhập và dòng danh sách lấy từ bento-parts.tsx (lớp tq-, hk-); phần riêng của trang
// mang lớp px-, ở app/people-bento.css. Hệ màu theo Color Bento của ScreenBench (MIT © 2026 ScreenBench).
import { useState, type CSSProperties, type ReactNode } from 'react';
import { ArrowUpRight, Check, ChevronDown, MessageCircle, Phone, Plus } from 'lucide-react';
import { Chips, Field, Row, long } from './bento-parts';
import { onlyDigits, type BentoTone } from '../lib/bento-look';
import type { ContactLog, LifeChange, LifeItem } from '../lib/life-spaces';
import { contactChange, type DateView, type PersonView } from '../lib/people';
import type { DateForm, GiftForm, PersonForm } from '../lib/people-forms';
import { DATE_LOOK, callName, dateWords, letterOf, peopleArt, recentDays, rhythmLeft, sinceText, telLink, turnText, type Look, type PeopleArt } from '../lib/people-look';

/** Mọi bảng mở được trên trang; mở chồng thì bảng sau đứng trên, đóng lại là về bảng trước. */
export type Sheet =
  | { kind: 'person'; id: string } | { kind: 'log'; id: string; how?: ContactLog['kind'] } | { kind: 'write'; about: 'person' | 'date' | 'lend' | 'got'; id: string; text?: string }
  | { kind: 'person-form'; id: string | null; start?: Partial<PersonForm> } | { kind: 'search' }
  | { kind: 'date'; id: string } | { kind: 'date-form'; id: string | null; start?: Partial<DateForm> }
  | { kind: 'lend'; id: string } | { kind: 'lend-form'; id: string | null }
  | { kind: 'gift'; id: string } | { kind: 'gift-form'; id: string | null; start?: Partial<GiftForm> } | { kind: 'got'; id: string } | { kind: 'got-form'; id: string | null }
  | { kind: 'meet-form'; id: string | null; energy?: number } | { kind: 'meets' };
/** Những thứ mọi bảng cần: sổ, ngày hôm nay, người và ngày đã tính sẵn, màu riêng của từng người, cách lưu, cách mở và đóng bảng. */
export type Desk = {
  items: readonly LifeItem[]; today: string; people: readonly PersonView[]; dates: readonly DateView[];
  toneOf: (id: string | null) => BentoTone | undefined; giftLook: (id: string) => Look;
  /** Lưu thay đổi; có `undo` thì lời báo kèm nút Hoàn tác, bấm là trở về đúng như trước. */
  save: (changes: LifeChange[], message?: string, undo?: boolean) => boolean; notify: (message: string) => void;
  open: (sheet: Sheet) => void; back: () => void; /** Thay bảng đang đứng trên cùng bằng bảng khác. */ swap: (sheet: Sheet) => void;
};

/** Hình 3D; `size` là bề rộng hiện trên màn hình, để trình duyệt tự lấy cỡ ảnh vừa đủ nét. */
export function Art({ name, size }: { name: PeopleArt; size: number }) {
  const { large, small, width } = peopleArt(name);
  return <img src={large} srcSet={`${small} 192w, ${large} ${width}w`} sizes={`${size}px`} width={size} height={size} alt="" draggable={false} decoding="async" />;
}
export const ArtTile = ({ name, tone, size = 53 }: { name: PeopleArt; tone?: BentoTone; size?: number }) => <span className="tq-tile" data-tone={tone} aria-hidden="true"><Art name={name} size={size} /></span>;
/** Chữ cái đại diện trên nền màu riêng của từng người. */
export const Face = ({ name, tone }: { name: string; tone?: BentoTone }) => <i className="px-face" data-tone={tone} aria-hidden="true">{letterOf(name)}</i>;
/** Vòng nhịp quanh chữ cái: vừa liên lạc thì đầy, vơi dần theo ngày; tới lượt thì cạn và có chấm đỏ, không đặt nhắc thì là vòng chấm. */
export function Ring({ view, tone }: { view: PersonView; tone?: BentoTone }) {
  const left = rhythmLeft(view);
  return <i className="px-ring" data-due={view.due || undefined} data-none={left === null || undefined} aria-hidden="true"><svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="46" />{left !== null && <circle className="px-ring-left" data-empty={left === 0 || undefined} cx="50" cy="50" r="46" pathLength={100} strokeDasharray={`${Math.max(left ? 3 : 0, Math.round(left * 100))} 100`} />}</svg><Face name={view.person.name} tone={tone} /></i>;
}
export const Pill = ({ state, children }: { state?: 'due' | 'done'; children: ReactNode }) => <em className="px-pill" data-state={state}>{children}</em>;

/** Thẻ lớn đầu phần. `big` là con số lớn đứng trên tên, `acts` là hàng nút trải hết bề ngang ở dưới. */
export const TopCard = ({ tone, tag, big, title, text, art, action, acts, low = false }: { tone: BentoTone; tag: ReactNode; big?: ReactNode; title: string; text?: ReactNode; art: PeopleArt; action?: ReactNode; acts?: ReactNode; low?: boolean }) => <section className="hk-hero px-top" data-tone={tone} data-low={low || undefined}>
  <div>{typeof tag === 'string' ? <span className="tq-tag">{tag}</span> : tag}{big}<h3 data-long={long(title)}>{title}</h3>{text && <p>{text}</p>}{action}</div>
  <span className="hk-hero-art" aria-hidden="true"><Art name={art} size={172} /></span>{acts && <div className="px-acts">{acts}</div>}
</section>;

export const PersonRow = ({ view, desk, i }: { view: PersonView; desk: Desk; i?: number }) => <Row i={i} picture={<Ring view={view} tone={desk.toneOf(view.id)} />} title={view.person.name} note={sinceText(view)} side={<Pill state={view.due ? 'due' : undefined}>{turnText(view)}</Pill>} onClick={() => desk.open({ kind: 'person', id: view.id })} />;
export const DateRow = ({ view, desk, i }: { view: DateView; desk: Desk; i?: number }) => <Row i={i} picture={<ArtTile name={DATE_LOOK[view.date.kind].art} tone={DATE_LOOK[view.date.kind].tone} />} title={view.date.title} note={dateWords(view)} side={<em className="px-left" aria-label={view.daysLeft ? `còn ${view.daysLeft} ngày` : 'hôm nay'}>{view.daysLeft ? <><b>{view.daysLeft}</b>ngày</> : <b>Nay</b>}</em>} onClick={() => desk.open({ kind: 'date', id: view.id })} />;

/** Gọi ngay bằng máy; bảng ghi lại mở sẵn cùng lúc, gọi xong quay về là ghi được. Chưa có số thì nút này là thêm số. */
export const CallButton = ({ view, desk, className = 'tq-main' }: { view: PersonView; desk: Desk; className?: string }) => view.person.phone
  ? <a className={className} href={telLink(view.person.phone)} aria-label={`Gọi ${view.person.name}`} onClick={() => desk.open({ kind: 'log', id: view.id, how: 'call' })}><Phone size={19} strokeWidth={2.4} aria-hidden="true" />Gọi</a>
  : <button type="button" className={className} aria-label={`Thêm số điện thoại của ${view.person.name}`} onClick={() => desk.open({ kind: 'person-form', id: view.id })}><Plus size={19} strokeWidth={2.4} aria-hidden="true" />Thêm số</button>;
export const WriteButton = ({ view, desk, className = 'tq-soft' }: { view: PersonView; desk: Desk; className?: string }) => <button type="button" className={className} aria-label={`Nhắn cho ${view.person.name}`} onClick={() => desk.open({ kind: 'write', about: 'person', id: view.id })}><MessageCircle size={18} strokeWidth={2.3} aria-hidden="true" />Nhắn</button>;
/** Đánh dấu đã liên lạc hôm nay, không hỏi gì thêm; lời báo có nút Hoàn tác. */
export const tick = (desk: Desk, view: PersonView) => desk.save([contactChange(view.id, desk.today, 'other')], `Đã ghi: liên lạc với ${callName(view.person.name)} hôm nay.`, true);

/** Câu viết sẵn, chạm vào là mở bảng nhắn với đúng câu ấy. */
export const Lines = ({ lines, onPick, label, arrow = true }: { lines: readonly string[]; onPick: (line: string) => void; label: string; arrow?: boolean }) => <div className="px-lines" role="group" aria-label={label}>{lines.map(line => <button type="button" key={line} onClick={() => onPick(line)}><span>{line}</span>{arrow && <ArrowUpRight size={18} strokeWidth={2.4} aria-hidden="true" />}</button>)}</div>;
/** Chuyện đã nói lần trước, để lần này hỏi tiếp. */
export const LastTalk = ({ title, text }: { title: string; text: string }) => <figure className="px-talk"><figcaption>{title}</figcaption><p>{text}</p></figure>;
/** Ba chặng của một món quà: ý tưởng, đã mua, đã tặng. */
export const Steps = ({ step, names }: { step: number; names: readonly string[] }) => <ol className="px-steps" aria-label={`Đang ở bước ${names[step]!.toLocaleLowerCase('vi')}`}>{names.map((name, i) => <li key={name} data-on={i <= step || undefined}><i aria-hidden="true">{i <= step && <Check size={13} strokeWidth={3.4} />}</i>{name}</li>)}</ol>;

// ---------------------------------------------------------------- Ô chọn trong các biểu mẫu
/** Chọn loại bằng ô hình: quan hệ, loại ngày, kiểu gặp. */
export const LookPick = <K extends string>({ label, options, value, onPick }: { label: string; options: readonly (readonly [K, string, Look])[]; value: K; onPick: (key: K) => void }) => <div className="hk-fill"><p className="hk-label">{label}</p><div className="px-looks" data-count={options.length} role="group" aria-label={label}>{options.map(([key, name, look]) => <button type="button" key={key} aria-pressed={value === key} onClick={() => onPick(key)}><ArtTile name={look.art} tone={look.tone} size={64} /><small>{name}</small></button>)}</div></div>;
/** Hàng nút chữ, chọn một. */
export const Options = <K extends string | number>({ label, options, value, onPick }: { label: string; options: readonly (readonly [K, string])[]; value: K; onPick: (key: K) => void }) => <div className="hk-fill"><p className="hk-label">{label}</p><Chips label={label}>{options.map(([key, name]) => <button type="button" key={key} aria-pressed={value === key} onClick={() => onPick(key)}>{name}</button>)}</Chips></div>;
/** Ngày, tháng, năm gõ bằng số; năm bỏ trống được. */
export const DayParts = ({ legend, value, onChange, children }: { legend: string; value: { day: string; month: string; year: string }; onChange: (part: Partial<{ day: string; month: string; year: string }>) => void; children?: ReactNode }) => <fieldset className="hk-date"><legend>{legend}</legend><div>{([['day', 'Ngày', 2], ['month', 'Tháng', 2], ['year', 'Năm', 4]] as const).map(([key, name, length]) => <label className="tq-field" key={key}><input aria-label={name} inputMode="numeric" autoComplete="off" placeholder={name} value={value[key]} onChange={event => onChange({ [key]: onlyDigits(event.target.value, length) })} /></label>)}</div>{children}</fieldset>;
export const Toggle = ({ on, onPick, children }: { on: boolean; onPick: (on: boolean) => void; children: ReactNode }) => <button type="button" className="hk-toggle" role="switch" aria-checked={on} onClick={() => onPick(!on)}>{children}<i aria-hidden="true" /></button>;
/** Chọn nhanh hôm nay, hôm qua, hôm kia; ngày khác thì mở ô chọn ngày. */
export function DayPick({ label, value, today, min, onPick }: { label: string; value: string; today: string; min?: string; onPick: (day: string) => void }) {
  const days = recentDays(today).filter(([day]) => !min || day >= min), [free, setFree] = useState(() => !days.some(([day]) => day === value));
  return <div className="hk-fill"><p className="hk-label">{label}</p><div className="tq-picks px-when" role="group" aria-label={label}>{days.map(([day, name]) => <button type="button" key={day} aria-pressed={!free && value === day} onClick={() => { setFree(false); onPick(day); }}>{name}</button>)}<button type="button" aria-pressed={free} onClick={() => setFree(true)}>Ngày khác</button></div>
    {free && <Field label="Chọn ngày"><input type="date" min={min} max={today} value={value} onChange={event => onPick(event.target.value || today)} /></Field>}</div>;
}
/** Người có sẵn trong danh bạ: chạm để chọn, chạm lại để bỏ. Danh bạ dài thì chuyển sang ô chọn cho đỡ phải kéo. */
export function WhoPick({ desk, label, value, onPick }: { desk: Desk; label: string; value: string | null; onPick: (view: PersonView | null) => void }) {
  const [first] = useState(value), people = [...desk.people].sort((a, b) => Number(b.id === first) - Number(a.id === first));
  if (!people.length) return null;
  if (people.length > 24) return <Field label={label}><span className="tq-select"><select value={value ?? ''} onChange={event => onPick(people.find(view => view.id === event.target.value) ?? null)}><option value="">Không chọn ai</option>{people.map(view => <option key={view.id} value={view.id}>{view.person.name}</option>)}</select><ChevronDown size={19} aria-hidden="true" /></span></Field>;
  return <div className="px-who" role="group" aria-label={label}>{people.map(view => <button type="button" key={view.id} aria-pressed={value === view.id} onClick={() => onPick(value === view.id ? null : view)}><Face name={view.person.name} tone={desk.toneOf(view.id)} /><span>{view.person.name}</span></button>)}</div>;
}
export const percent = (name: string, value: number) => ({ [name]: `${value}%` }) as CSSProperties;
