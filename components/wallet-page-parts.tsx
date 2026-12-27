'use client';
// Ví · Phần thêm cho các trang còn lại (thiết kế lại tiếp ngày 27/12/2026): thanh chọn phần có biểu tượng cho trang nhiều phần, và đường số dư đọc được từng mốc.
// Khung, thẻ và danh sách dùng chung vẫn ở wallet-page-kit.tsx. Chỉ trình bày số liệu nơi gọi đưa vào. Kiểu dáng ở app/wallet-more-pages.css.
import { useEffect, useRef, useState, type CSSProperties, type PointerEvent, type ReactNode } from 'react';
import { Check, Copy, Download, Minus, Plus, Trash2, type LucideIcon } from 'lucide-react';
import { downloadText } from './everyday-shared';
import { Pic } from './wallet-home-cards';
import { Face, Meter, NowButton, Sum, type NowAction, type PageTone } from './wallet-page-kit';
import { monthGrid } from '../lib/habits';
import { barScale, lineScale, placePins } from '../lib/wallet-pages';
import { compactMoney } from '../lib/wallet-widget';
import type { PictureId } from '../lib/wallet-picture';
import type { BudgetTone } from '../lib/wallet-budget-types';
import '../app/wallet-more-pages.css';

/** Trang có từ bốn phần trở lên: biểu tượng ở trên, tên ở dưới để cả hàng vẫn vừa màn hình hẹp. */
export function IconTabs<T extends string>({ label, items, value, onPick }: { label: string; items: readonly { id: T; label: string; Icon: LucideIcon; badge?: number }[]; value: T; onPick: (id: T) => void }) {
  const box = useRef<HTMLDivElement>(null);
  // Sáu phần thì hàng trượt ngang được; phần đang mở luôn nằm trong tầm nhìn.
  useEffect(() => { const row = box.current, on = row?.querySelector<HTMLElement>('[aria-selected="true"]'); if (row && on && row.scrollWidth > row.clientWidth) row.scrollLeft = Math.max(0, on.offsetLeft - (row.clientWidth - on.offsetWidth) / 2); }, [value]);
  return <div className="wq-tabs wq-icons" role="tablist" ref={box} data-wide={items.length > 5 || undefined} aria-label={label} style={{ '--n': items.length, '--at': Math.max(0, items.findIndex(i => i.id === value)) } as CSSProperties}>{items.map(({ id, label: name, Icon, badge }) =>
    <button type="button" role="tab" key={id} aria-selected={id === value} onClick={() => onPick(id)}><Icon size={20} strokeWidth={2.2} aria-hidden="true" />{name}{!!badge && <i><span className="wq-hear">, </span>{badge}<span className="wq-hear"> khoản cần xem</span></i>}</button>)}</div>;
}

export type LinePoint = { key: string; value: number; /** Chữ dưới chân đường: chỉ vài mốc có, để khỏi chen nhau. */ tick?: string };
/** Đường số dư trên thẻ đầu trang. Chạm hoặc kéo để đọc từng mốc; kéo dọc vẫn cuộn trang. `steps` vẽ bậc thang vì tiền đứng yên giữa hai khoản; phần dưới 0 tô đỏ. */
export function HeroLine({ label, points, picked, now = 0, onPick, hidden, steps, spoken }: { label: string; points: readonly LinePoint[]; picked: string | null; /** Mốc được chấm sẵn khi chưa chọn mốc nào. */ now?: number; onPick: (key: string | null) => void; hidden: boolean; steps?: boolean; spoken: (key: string) => string }) {
  const box = useRef<HTMLDivElement>(null), drag = useRef<{ x: number; on: boolean } | null>(null), n = points.length, { y, zero } = lineScale(points.map(p => p.value)), cx = (i: number) => (i + .5) / n * 1000;
  const at = Math.max(0, picked ? points.findIndex(p => p.key === picked) : now), here = points[at]!;
  const line = steps ? points.map((p, i) => `${i ? 'V' : 'M0,'}${y(p.value)}H${(i + 1) / n * 1000}`).join('') : points.map((p, i) => `${i ? 'L' : 'M'}${cx(i)},${y(p.value)}`).join(''), left = steps ? 0 : cx(0);
  const read = (e: PointerEvent) => { const r = box.current!.getBoundingClientRect(); return points[Math.max(0, Math.min(n - 1, Math.floor((e.clientX - r.left) / r.width * n)))]!.key; };
  return <div className="wq-line" ref={box} role="slider" tabIndex={0} aria-label={label} aria-valuemin={1} aria-valuemax={n} aria-valuenow={at + 1} aria-valuetext={spoken(here.key)} data-picked={picked ? '' : undefined}
    onPointerDown={e => { drag.current = { x: e.clientX, on: false }; e.currentTarget.setPointerCapture?.(e.pointerId); }}
    onPointerMove={e => { const d = drag.current; if (!d || !d.on && Math.abs(e.clientX - d.x) < 7) return; d.on = true; const next = read(e); if (next !== picked) onPick(next); }}
    onPointerUp={e => { const d = drag.current; drag.current = null; if (!d || d.on) return; const next = read(e); onPick(next === picked ? null : next); }}
    onPointerCancel={() => { drag.current = null; }}
    onKeyDown={e => { const step = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[e.key]; if (step) { e.preventDefault(); const next = points[at + step]; if (next) onPick(next.key); } else if (e.key === 'Escape' && picked) { e.stopPropagation(); onPick(null); } }}>
    <div><svg viewBox="0 0 1000 100" preserveAspectRatio="none" aria-hidden="true">
      <path data-fill="" d={`${line}V${zero ?? 100}H${left}Z`} /><path data-line="" d={line} />{zero !== null && <><path data-zero="" d={`M0,${zero}H1000`} /><clipPath id="wq-under"><rect x="0" y={zero} width="1000" height={Math.max(0, 100 - zero) + 8} /></clipPath><path data-line="" data-red="" clipPath="url(#wq-under)" d={line} /></>}</svg>
      <i aria-hidden="true" data-red={here.value < 0 || undefined} style={{ left: `${cx(at) / 10}%`, top: `${y(here.value)}%` }} />{(picked || at < n - 1) && <b aria-hidden="true" data-edge={at < n * .12 ? 'start' : at > n * .88 ? 'end' : undefined} style={{ left: `${cx(at) / 10}%`, top: `${y(here.value)}%` }}>{hidden ? '••' : `${here.value < 0 ? '−' : ''}${compactMoney(Math.abs(here.value)).join('') || '0đ'}`}</b>}</div>
    {points.map((p, i) => p.tick && <small key={p.key} aria-hidden="true" data-on={i === at || undefined} data-edge={i < n * .06 || !i && p.tick.length > 3 ? 'start' : i > n * .94 || i === n - 1 && p.tick.length > 3 ? 'end' : undefined} style={{ left: `${cx(i) / 10}%` }}>{p.tick}</small>)}
  </div>;
}

/** Chưa có số dư nào để vẽ: một đường mờ kèm các mốc ngày, để thẻ vẫn đủ hình. */
export const GhostLine = ({ ticks }: { ticks: readonly string[] }) => <div className="wq-line" data-idle="" aria-hidden="true"><div><svg viewBox="0 0 1000 100" preserveAspectRatio="none"><path data-fill="" d="M0,64C150,64 190,30 330,34S540,74 680,60S880,16 1000,20V100H0Z" /><path data-line="" d="M0,64C150,64 190,30 330,34S540,74 680,60S880,16 1000,20" /></svg></div>
  {ticks.map((t, i) => <small key={t + i} data-edge={i ? i === ticks.length - 1 ? 'end' : undefined : 'start'} style={{ left: `${i / Math.max(1, ticks.length - 1) * 100}%` }}>{t}</small>)}</div>;

export type SplitPart = { key: string; label: string; value: number; tone: PageTone };
/** Một số tiền chia thành nhiều phần: thanh nhiều màu nằm trong khung trắng nên màu nào cũng rõ trên mọi màu thẻ, dưới là chú thích. Chưa có số thì các phần bằng nhau, mờ. */
export const HeroSplit = ({ label, parts, show, legend = true }: { label: string; parts: readonly SplitPart[]; show: (value: number) => string; /** Phần bên dưới trang đã kể tên từng phần thì bỏ chú thích. */ legend?: boolean }) => { const some = parts.some(p => p.value > 0), list = some ? parts.filter(p => p.value > 0) : parts;
  return <div className="wq-split" role="group" aria-label={label}><div className="wq-capsule" aria-hidden="true" data-idle={some ? undefined : ''}>{list.map(p => <i key={p.key} data-tone={p.tone} style={{ flexGrow: some ? p.value : 1 }} />)}</div>
    {legend && <ul>{list.map(p => <li key={p.key} data-tone={p.tone}><i aria-hidden="true" /><span>{p.label}</span>{some && <b>{show(p.value)}</b>}</li>)}</ul>}</div>; };

export type ColItem = { key: string; label: string; sum: number; /** Chữ trên đầu cột khi con số không phải là tiền. */ text?: string; /** Lời đọc đủ cho trình đọc màn hình. */ spoken: string };
/** Cột theo tháng (hoặc theo mốc) trên thẻ đầu trang; chạm một cột để xem riêng, chạm lại để bỏ. Cột cao quá mức thường thì cắt ngọn như ở Thu chi. */
export const HeroCols = ({ label, items, picked, hidden, whole, onPick }: { label: string; items: readonly ColItem[]; picked: string | null; hidden: boolean; /** Vẽ đúng tỉ lệ, không cắt ngọn cột cao. */ whole?: boolean; /** Không có thì các cột chỉ để xem. */ onPick?: (key: string | null) => void }) => { const cap = whole ? Math.max(1, ...items.map(i => i.sum)) : barScale(items.map(i => i.sum)), last = items[items.length - 1]?.key;
  return <div className="wq-cols" role="group" aria-label={label} data-picked={picked ? '' : undefined} style={{ '--n': items.length } as CSSProperties}>{items.map(i => <button type="button" key={i.key} aria-pressed={onPick ? i.key === picked : undefined} disabled={!onPick} aria-label={i.spoken} data-now={i.key === last || undefined} onClick={() => onPick?.(i.key === picked ? null : i.key)}>
    <span><i data-none={i.sum ? undefined : ''} data-cut={i.sum > cap || undefined} style={{ '--h': i.sum ? Math.max(.07, Math.min(1, i.sum / cap)) : 0 } as CSSProperties}><b>{i.text ?? (i.sum ? hidden ? '••' : compactMoney(i.sum).join('') : '')}</b></i></span><small>{i.label}</small></button>)}</div>; };

export type Pin = { key: string; /** Ngày trong tháng. */ date: number; title: string; picture: PictureId; state: 'late' | 'open' | 'done' };
/** Cả tháng trên một trục: mỗi khoản là một chiếc ghim có hình cắm đúng ngày hạn, trễ thì viền đỏ, trả rồi thì có dấu tích. Hai khoản sát ngày thì ghim sau đứng cao hơn. */
export const MonthPins = ({ label, pins, days, now, ghost, onPick }: { label: string; pins: readonly Pin[]; days: number; /** Hôm nay là ngày mấy. */ now: number; /** Chưa có khoản nào: ghim mờ để thấy trang sẽ trông ra sao. */ ghost?: boolean; onPick?: (key: string) => void }) => { const spots = placePins(pins.map(p => p.date), days), tall = spots.some(s => s.level > 0), x = (date: number) => (date - .5) / days * 100;
  return <div className="wq-pins" role="group" aria-label={label} data-tall={tall || undefined} data-ghost={ghost || undefined}>
    <div>{pins.map((p, i) => { const { level, left, more } = spots[i]!; if (left === null) return null; const inside = <><Pic id={p.picture} later />{more > 0 && <em>+{more}</em>}</>;
      return <span key={p.key} data-level={level} data-state={p.state} style={{ left: `${left}%` }}>{onPick ? <button type="button" aria-label={`${p.title}, ngày ${p.date}${p.state === 'late' ? ', quá hạn' : p.state === 'done' ? ', đã trả' : ''}`} onClick={() => onPick(p.key)}>{inside}</button> : <i>{inside}</i>}</span>; })}</div>
    <p aria-hidden="true"><u style={{ width: `${x(now)}%` }} />{pins.map((p, i) => spots[i]!.left !== null && <b key={p.key} data-state={p.state} style={{ left: `${x(p.date)}%` }} />)}<i style={{ left: `${x(now)}%` }} /></p>
    {[1, 10, 20, days].map(d => <small key={d} aria-hidden="true" data-edge={d === 1 ? 'start' : d === days ? 'end' : undefined} style={{ left: `${x(d)}%` }}>{d}</small>)}
  </div>; };

/** Cùng một tên thì luôn cùng màu, ở trang nào cũng vậy. */
export const faceOf = (name: string) => [...name.trim().toLocaleLowerCase('vi')].reduce((n, c) => n + c.codePointAt(0)!, 0);
/** Một hàng có thanh mức: hũ của kỳ, khoản trả góp, khoản nợ, mục tiêu để dành. Dùng trong `ul.wq-limits`. */
export type GoalRowProps = { picture?: PictureId; Icon?: LucideIcon; /** Khoản gắn với một người: chữ cái đầu của tên thay cho hình. */ face?: string; tone: PageTone; title: string; value: ReactNode; bad?: boolean; /** Từ 0 tới 1, hơn 1 là vượt; null là không vẽ thanh. */ level: number | null; mark?: number | null; detail?: ReactNode; end?: ReactNode; label?: string; onOpen: () => void; now?: NowAction };
export const GoalRow = ({ picture, Icon, face, tone, title, value, bad, level, mark, detail, end, label, onOpen, now }: GoalRowProps) => <li data-tone={tone} data-do={now ? '' : undefined}><button type="button" aria-label={label} onClick={onOpen}>
  {face ? <Face name={face} i={faceOf(face)} /> : <span className="wq-tile" data-tone={tone}>{picture ? <Pic id={picture} later /> : Icon && <Icon size={21} strokeWidth={2.3} aria-hidden="true" />}</span>}
  <span className="wq-body"><span><b>{title}</b><strong data-bad={bad || undefined}>{value}</strong></span>{level !== null && <Meter value={level} mark={mark} />}{(detail || end) && <span><em>{detail}</em>{end && <em>{end}</em>}</span>}</span></button>{now && <NowButton {...now} />}</li>;

/** Sáu hũ của kế hoạch kỳ: hình riêng từng hũ và màu của hũ đổi sang bảng màu của các thẻ. */
export const JAR_PICTURES: Partial<Record<string, PictureId>> = { emergency: 'savings', required: 'bill', groceries: 'market', essentials: 'shopping', learning: 'study', leisure: 'fun' };
const JAR_TONES: Record<BudgetTone, PageTone> = { mint: 'mint', blue: 'sky', peach: 'peach', lavender: 'violet', yellow: 'yellow', rose: 'pink' };
export const jarTone = (tone: string): PageTone => JAR_TONES[tone as BudgetTone] ?? 'gray';

export type Room = { id: string; title: string; text: string; picture: PictureId; tone: PageTone; bad?: boolean };
/** Trang có nhiều nhóm, nhiều sự kiện: hàng thẻ nhỏ trượt ngang để đổi qua lại, thẻ cuối là tạo mới. */
export function Rooms({ label, items, value, onPick, add, onAdd }: { label: string; items: readonly Room[]; value: string | null; onPick: (id: string) => void; add: string; onAdd: () => void }) {
  const box = useRef<HTMLDivElement>(null);
  // Thẻ đang mở luôn nằm trong tầm nhìn, kể cả khi vừa tạo mới ở cuối hàng.
  useEffect(() => { const row = box.current, on = row?.querySelector<HTMLElement>('[aria-pressed="true"]'); if (row && on) row.scrollLeft = Math.max(0, on.offsetLeft - (row.clientWidth - on.offsetWidth) / 2); }, [value, items.length]);
  return <div className="wq-rooms" ref={box} role="group" aria-label={label}>{items.map(r => <button type="button" key={r.id} aria-pressed={r.id === value} onClick={() => onPick(r.id)}><span className="wq-tile" data-tone={r.tone}><Pic id={r.picture} later /></span><span><b>{r.title}</b><small data-bad={r.bad || undefined}>{r.text}</small></span></button>)}
    <button type="button" data-add="" onClick={onAdd}><Plus size={19} strokeWidth={2.6} aria-hidden="true" /><b>{add}</b></button></div>;
}

/** Số dư của từng người quanh một vạch giữa: được nhận thì vươn sang phải, còn phải trả thì sang trái. */
export const BalanceBeams = ({ rows, show }: { rows: readonly { name: string; note?: string; balance: number }[]; show: (n: number) => string }) => { const most = Math.max(1, ...rows.map(r => Math.abs(r.balance)));
  return <ul className="wq-beams">{rows.map(r => { const even = Math.abs(r.balance) < 500, side = r.balance > 0 ? 'in' : 'out', w = Math.max(4, Math.abs(r.balance) / most * 50); return <li key={r.name}><Face name={r.name} i={faceOf(r.name)} /><span className="wq-body"><span><b>{r.name}{r.note && <small>{r.note}</small>}</b><strong data-side={even ? undefined : side}>{even ? 'Đã đủ' : <>{r.balance > 0 ? '+' : '−'}<Sum>{show(Math.abs(r.balance))}</Sum></>}</strong></span><i aria-hidden="true">{!even && <u data-side={side} style={{ width: `${w}%`, [side === 'in' ? 'left' : 'right']: '50%' }} />}</i></span></li>; })}</ul>; };

/** Bảy ngày trong tuần trên thẻ đầu trang: chạm một ngày để đánh dấu, chạm lại để bỏ. */
export type WeekDot = { day: string; top: string; on: boolean; /** Ngày có ghi khoản nào đó, hiện một chấm nhỏ. */ dot?: boolean; now?: boolean; off?: boolean; spoken: string };
export const WeekDots = ({ label, days, onPick }: { label: string; days: readonly WeekDot[]; onPick: (day: string) => void }) => <div className="wq-week" role="group" aria-label={label}>{days.map(d => <button type="button" key={d.day} aria-pressed={d.on} aria-label={d.spoken} disabled={d.off} data-now={d.now || undefined} onClick={() => onPick(d.day)}><small>{d.top}</small><i data-dot={d.dot && !d.on || undefined}>{d.on ? <Check size={19} strokeWidth={3.4} aria-hidden="true" /> : Number(d.day.slice(8))}</i></button>)}</div>;

export type DayMark = { on?: boolean; dot?: boolean; /** Chữ nhỏ dưới ngày, ví dụ số giờ làm. */ text?: string; off?: boolean; spoken: string };
/** Lịch một tháng, tuần bắt đầu từ Thứ Hai. Các ngày được đánh dấu liền nhau nối thành một dải. */
export const MonthGrid = ({ label, month, today, mark, onPick }: { label: string; month: string; today: string; mark: (day: string) => DayMark; onPick: (day: string) => void }) => { const cells = monthGrid(Number(month.slice(0, 4)), Number(month.slice(5, 7)) - 1), marks = cells.map(day => day ? mark(day) : null);
  return <div className="wq-cal" role="group" aria-label={label}>{['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'].map(d => <b key={d} aria-hidden="true">{d}</b>)}{cells.map((day, i) => { const m = marks[i]; return day && m ? <button type="button" key={day} aria-pressed={!!m.on} aria-label={m.spoken} disabled={m.off} data-now={day === today || undefined} data-dot={m.dot && !m.on || undefined} data-text={m.text ? '' : undefined} data-prev={m.on && i % 7 > 0 && marks[i - 1]?.on || undefined} data-next={m.on && i % 7 < 6 && marks[i + 1]?.on || undefined} onClick={() => onPick(day)}><span>{Number(day.slice(8))}</span>{m.text && <small>{m.text}</small>}</button> : <i key={i} />; })}</div>; };

/** Bậc thang nhiều cột nhỏ (52 tuần): cột đã xong tô đậm, cột hiện tại sáng nhất, cột bỏ sót có viền. */
export const HeroStairs = ({ label, bars }: { label: string; bars: readonly { h: number; state: 'done' | 'now' | 'late' | 'wait' }[] }) => <div className="wq-stairs" role="img" aria-label={label} style={{ '--n': bars.length } as CSSProperties}>{bars.map((b, i) => <i key={i} data-state={b.state} style={{ '--h': b.h } as CSSProperties} />)}</div>;

/** Thanh kéo có tên và con số đang chọn; kéo tới đâu số chạy tới đó. */
export const SlideRow = ({ label, value, min, max, step, show, onChange }: { label: string; value: number; min: number; max: number; step: number; show: string; onChange: (value: number) => void }) => <label className="wq-slide"><span>{label}<b>{show}</b></span><input type="range" min={min} max={max} step={step} value={value} aria-valuetext={show} style={{ '--at': `${(value - min) / (max - min) * 100}%` } as CSSProperties} onChange={e => onChange(Number(e.target.value))} /></label>;

/** Bảng số ngắn trong thẻ trắng: tên bên trái, số bên phải; dòng cuối có thể là dòng tổng. */
export const Facts = ({ rows }: { rows: readonly { label: ReactNode; value: ReactNode; bad?: boolean; good?: boolean; total?: boolean }[] }) => <dl className="wq-sheet">{rows.map((r, i) => <div key={i} data-total={r.total || undefined}><dt>{r.label}</dt><dd data-bad={r.bad || undefined} data-good={r.good || undefined} data-long={typeof r.value === 'string' && r.value.length > 13 || undefined}>{r.value}</dd></div>)}</dl>;

/** Danh sách việc hoặc giấy tờ cần chuẩn bị, chạm để đánh dấu. */
export const Ticks = ({ label, items, done, onToggle, onRemove }: { label: string; items: readonly (readonly [key: string, text: string, note?: string])[]; done: readonly string[]; onToggle: (key: string) => void; /** Danh sách tự thêm thì mỗi việc có nút xoá. */ onRemove?: (key: string) => void }) => <ul className="wq-ticks" data-list="" aria-label={label}>{items.map(([key, text, note]) => { const on = done.includes(key); return <li key={key}><button type="button" role="checkbox" aria-checked={on} onClick={() => onToggle(key)}><i aria-hidden="true" /><span className="wq-name"><span>{text}</span>{note && <small>{note}</small>}</span></button>{onRemove && <button type="button" className="wq-act" aria-label={`Xoá việc ${text}`} onClick={() => onRemove(key)}><Trash2 size={17} strokeWidth={2.2} aria-hidden="true" /></button>}</li>; })}</ul>;

/** Chép hoặc tải một bản văn bản (kế hoạch kỳ, dự tính đi chơi…): xem trước ngay trong thẻ rồi mới chép. */
export function TextCopy({ file, text, notify, more, bare }: { file: string; text: string; notify: (text: string) => void; /** Nút thêm cùng hàng. */ more?: ReactNode; /** Nội dung đã hiện sẵn ngay phía trên nên không cần nút xem trước. */ bare?: boolean }) {
  const [open, setOpen] = useState(false);
  const copy = () => { const no = () => notify(bare ? 'Chưa chép được. Giữ ngón tay lên chữ ở trên để chọn rồi chép.' : 'Chưa chép được. Mở bản xem trước rồi giữ ngón tay lên chữ để chọn.'); if (navigator.clipboard) navigator.clipboard.writeText(text).then(() => notify('Đã chép.'), no); else no(); };
  const save = () => { try { downloadText(`toi-tu-lap-${file}.txt`, text); notify('Đã yêu cầu tải tệp .txt. Kiểm tra mục Tải xuống của trình duyệt.'); } catch { notify('Chưa tạo được tệp. Dùng Chép thay thế.'); } };
  return <>{open && <pre className="wq-paper">{text}</pre>}<div className="wq-do"><button type="button" onClick={copy}><Copy size={17} strokeWidth={2.3} aria-hidden="true" />Chép</button><button type="button" onClick={save}><Download size={17} strokeWidth={2.3} aria-hidden="true" />Tải tệp</button>{more}</div>{!bare && <button type="button" className="wq-peek" aria-expanded={open} onClick={() => setOpen(!open)}>{open ? 'Thu gọn bản xem trước' : 'Xem trước nội dung'}</button>}</>;
}

/** Hàng viên chọn trượt ngang; viên đang chọn luôn nằm trong tầm nhìn, kể cả khi được chọn từ trang khác. */
export function PickRow({ label, value, children }: { label: string; value: string; children: ReactNode }) {
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => { const row = box.current, on = row?.querySelector<HTMLElement>('[aria-pressed="true"]'); if (row && on && (on.offsetLeft < row.scrollLeft || on.offsetLeft + on.offsetWidth > row.scrollLeft + row.clientWidth)) row.scrollLeft = Math.max(0, on.offsetLeft - (row.clientWidth - on.offsetWidth) / 2); }, [value]);
  return <div className="wq-picks" ref={box} role="group" aria-label={label}>{children}</div>;
}

export type Idea = { title: string; /** Tên điền sẵn khi chữ trên ô phải viết gọn. */ fill?: string; picture: PictureId; tone: PageTone; /** Lời mời dưới tên; để trống thì là “Nhập tiền”. */ text?: string };
/** Vài việc quen thuộc để chạm thử khi trang còn ít ghi chép. Chỉ điền sẵn tên, số tiền do người dùng nhập. */
export const IdeaTiles = ({ label, items, onPick }: { label: string; items: readonly Idea[]; onPick: (idea: Idea) => void }) => <ul className="wq-once" aria-label={label}>{items.map(i => <li key={i.title} data-tone={i.tone}><button type="button" aria-label={`${i.title}: ${i.text ?? 'Nhập tiền'}`} onClick={() => onPick(i)}><Pic id={i.picture} later /><span><em><span>{i.title}</span></em><b>{i.text ?? 'Nhập tiền'}</b></span></button></li>)}</ul>;

export type StripDay = { day: string; top: string; foot: string; on?: boolean; now?: boolean; spoken: string };
/** Vài ngày liền nhau trên thẻ đầu trang (lịch nghỉ Tết): thứ ở trên, ngày ở giữa, ngày âm ở dưới; ngày chính được tô sáng. */
export const HeroDays = ({ label, days }: { label: string; days: readonly StripDay[] }) => <ol className="wq-span" aria-label={label} style={{ '--n': days.length } as CSSProperties}>{days.map(d => <li key={d.day} data-on={d.on || undefined} data-now={d.now || undefined}><span className="wq-hear">{d.spoken}</span><small aria-hidden="true">{d.top}</small><b aria-hidden="true">{Number(d.day.slice(8))}</b><em aria-hidden="true">{d.foot}</em></li>)}</ol>;

/** Một số tiền đổi ra từng ô (mỗi ô một ngày, một tuần hoặc một tháng chi tiêu); ô cuối tô theo phần lẻ. */
export const HeroBlocks = ({ label, count, total }: { label: string; count: number; total: number }) => <div className="wq-blocks" role="img" aria-label={label} style={{ '--n': total } as CSSProperties}>{Array.from({ length: total }, (_, i) => <i key={i}><u style={{ width: `${Math.max(0, Math.min(1, count - i)) * 100}%` }} /></i>)}</div>;

/** Bớt, thêm một nấc: số người, số tháng lương, phần trăm. */
export const Stepper = ({ label, value, unit, less, more, small, onLess, onMore }: { label: string; value: ReactNode; unit?: string; /** Lời đọc của nút bớt; để trống là đang ở mức thấp nhất. */ less: string; more: string; small?: boolean; onLess: (() => void) | null; onMore: (() => void) | null }) => <div className="wq-count" data-small={small || undefined} role="group" aria-label={label}><button type="button" aria-label={less} disabled={!onLess} onClick={() => onLess?.()}><Minus size={small ? 15 : 19} strokeWidth={2.8} aria-hidden="true" /></button><b aria-live="polite">{value}{unit && <small>{unit}</small>}</b><button type="button" aria-label={more} disabled={!onMore} onClick={() => onMore?.()}><Plus size={small ? 15 : 19} strokeWidth={2.8} aria-hidden="true" /></button></div>;
