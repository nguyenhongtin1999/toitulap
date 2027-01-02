'use client';
// Mảnh dùng chung cho các trang kiểu Bento có bảng trượt lên (Ký ức, Liên lạc, Ở ghép): đầu trang, tên khối, thẻ lớn, dòng danh sách, thanh,
// khung bảng và chân bảng, ô nhập, hàng nút chọn. Kiểu dáng ở app/habit-bento.css (lớp tq-) và app/reflect-bento.css (lớp hk-),
// hệ màu theo Color Bento của ScreenBench (MIT © 2026 ScreenBench).
import { useState, type CSSProperties, type ReactNode } from 'react';
import { ChevronRight } from 'lucide-react';
import { LifeDialog } from './life-dialog';
import { letterOf, recentDays, type BentoTone } from '../lib/bento-look';

export const order = (i: number) => ({ ['--i' as string]: i }) as CSSProperties;
export const Head = ({ note, title, side }: { note: ReactNode; title: string; side?: ReactNode }) => <header className="tq-head hk-head"><div><p>{note}</p><h2>{title}</h2></div>{side}</header>;
export const Title = ({ children, side, id }: { children: ReactNode; side?: ReactNode; id?: string }) => <div className="hk-title"><h3 id={id}>{children}</h3>{side}</div>;
export const More = ({ children, onClick, label }: { children: ReactNode; onClick: () => void; label?: string }) => <button type="button" className="hk-more" aria-label={label} onClick={onClick}>{children}<ChevronRight size={17} strokeWidth={2.4} aria-hidden="true" /></button>;
/** Tên dài thì chữ nhỏ lại một bậc, để không chiếm hết màn hình. */
export const long = (title: string) => title.length > 44 || undefined;
/** Thẻ lớn đầu phần: nhãn đen, tên, một dòng giải thích, nút, hình lớn bên phải. */
export const Hero = ({ tone, tag, title, text, action, art }: { tone: BentoTone; tag: ReactNode; title: string; text: ReactNode; action?: ReactNode; art: ReactNode }) => <section className="hk-hero" data-tone={tone}><div><span className="tq-tag">{tag}</span><h3 data-long={long(title)}>{title}</h3><p>{text}</p>{action}</div><span className="hk-hero-art" aria-hidden="true">{art}</span></section>;
/** Một dòng trong danh sách trắng: ô hình, tên, dòng phụ, dấu mũi tên hoặc mảnh bên phải. */
export const Row = ({ i = 0, picture, title, note, side, onClick, done }: { i?: number; picture: ReactNode; title: ReactNode; note?: ReactNode; side?: ReactNode; onClick: () => void; done?: boolean }) => <li className="tq-row" style={order(i)} data-done={done || undefined}><button type="button" className="tq-idea" onClick={onClick}>{picture}<span><strong>{title}</strong>{note && <small>{note}</small>}</span>{side === undefined ? <ChevronRight size={20} strokeWidth={2.3} aria-hidden="true" /> : side}</button></li>;
export const Progress = ({ percent, tone, large = false }: { percent: number; tone: BentoTone; large?: boolean }) => <span className="hk-bar" data-tone={tone} data-large={large || undefined} style={{ ['--k' as string]: `${Math.max(0, Math.min(100, percent))}%` } as CSSProperties} aria-hidden="true"><b /></span>;
type PanelProps = { title: string; onClose: () => void; footer?: ReactNode; children: ReactNode; className?: string; tone?: BentoTone; focus?: 'panel' | 'field'; /** Báo thiếu hay sai nằm ngay trên nút, lúc nào cũng thấy. */ error?: string };
/** Bảng trượt từ dưới lên. Có `cover`: đầu bảng là khối màu với hình (`photo`: hình là tấm ảnh dán nghiêng); có `picture`: ô hình đứng trước tên. */
export function Panel({ title, onClose, footer, children, className = '', tone, focus = 'panel', error, cover, picture, top }: PanelProps & { cover?: { tag?: ReactNode; note?: ReactNode; art: ReactNode; photo?: boolean }; picture?: ReactNode; top?: ReactNode }) {
  return <LifeDialog title={title} tone={tone} className={`tq hk tq-panel${cover ? ' tq-cover' : picture ? ' tq-named' : ''}${long(title) ? ' hk-long' : ''}${className ? ` ${className}` : ''}`} initialFocus={focus} scrollBody onClose={onClose} footer={footer && <>{error && <p className="tq-error" role="alert">{error}</p>}<div className="tq-actions">{footer}</div></>}
    note={cover && <>{cover.tag && <span className="tq-tag">{cover.tag}</span>}{cover.note && <span className="tq-cover-note">{cover.note}</span>}</>}
    art={cover ? <span className={cover.photo ? 'hk-cover-photo' : 'tq-cover-art'} aria-hidden="true">{cover.art}</span> : picture ?? top}>{children}</LifeDialog>;
}
/** Chân bảng của thứ xoá được: chạm Xoá thì hỏi lại ngay tại chỗ, chưa xoá liền. Việc không hẳn là xoá thì đổi chữ của hai nút. */
export function Feet({ ask, label = 'Xoá', confirm = 'Xoá hẳn', onRemove, busy = false, children }: { ask: string; label?: string; confirm?: string; onRemove: () => void; busy?: boolean; children: ReactNode }) {
  const [sure, setSure] = useState(false);
  return sure ? <><p className="hk-ask" role="alert">{ask}</p><button type="button" className="tq-soft" onClick={() => setSure(false)}>Giữ lại</button><button type="button" className="tq-main" disabled={busy} onClick={onRemove}>{confirm}</button></>
    : <><button type="button" className="tq-soft" onClick={() => setSure(true)}>{label}</button>{children}</>;
}
export const Close = ({ onClick, children = 'Đóng' }: { onClick: () => void; children?: ReactNode }) => <button type="button" className="tq-soft" onClick={onClick}>{children}</button>;
/** Ô nhập có nhãn đứng trên. */
export const Field = ({ label, children, className = '' }: { label: ReactNode; children: ReactNode; className?: string }) => <label className={`tq-field${className ? ` ${className}` : ''}`}><span>{label}</span>{children}</label>;
/** Hàng nút chọn một, hoặc gợi ý chạm để điền. */
export const Chips = ({ label, children }: { label: string; children: ReactNode }) => <div className="hk-chips" role="group" aria-label={label}>{children}</div>;
/** Chữ cái đại diện trên nền màu riêng của từng người. */
export const Face = ({ name, tone }: { name: string; tone?: BentoTone }) => <i className="px-face" data-tone={tone} aria-hidden="true">{letterOf(name)}</i>;
/** Hàng nút chữ, chọn một. */
export const Options = <K extends string | number>({ label, options, value, onPick }: { label: string; options: readonly (readonly [K, string])[]; value: K; onPick: (key: K) => void }) => <div className="hk-fill"><p className="hk-label">{label}</p><Chips label={label}>{options.map(([key, name]) => <button type="button" key={key} aria-pressed={value === key} onClick={() => onPick(key)}>{name}</button>)}</Chips></div>;
export const Toggle = ({ on, onPick, children }: { on: boolean; onPick: (on: boolean) => void; children: ReactNode }) => <button type="button" className="hk-toggle" role="switch" aria-checked={on} onClick={() => onPick(!on)}>{children}<i aria-hidden="true" /></button>;
/** Chọn nhanh hôm nay, hôm qua, hôm kia; ngày khác thì mở ô chọn ngày. */
export function DayPick({ label, value, today, min, onPick }: { label: string; value: string; today: string; min?: string; onPick: (day: string) => void }) {
  const days = recentDays(today).filter(([day]) => !min || day >= min), [free, setFree] = useState(() => !days.some(([day]) => day === value));
  return <div className="hk-fill"><p className="hk-label">{label}</p><div className="tq-picks px-when" role="group" aria-label={label}>{days.map(([day, name]) => <button type="button" key={day} aria-pressed={!free && value === day} onClick={() => { setFree(false); onPick(day); }}>{name}</button>)}<button type="button" aria-pressed={free} onClick={() => setFree(true)}>Ngày khác</button></div>
    {free && <Field label="Chọn ngày"><input type="date" min={min} max={today} value={value} onChange={event => onPick(event.target.value || today)} /></Field>}</div>;
}
