'use client';
// Các mảnh dùng chung cho bốn phần của trang Ký ức: cảnh 3D theo chủ đề, ảnh bìa của một ký ức, dòng danh sách, bảng trượt lên.
// Nút, danh sách, ô hình và khung bảng dùng chung kiểu với trang Thói quen (lớp tq-, app/habit-bento.css); phần riêng của trang
// này mang lớp hk-, ở app/reflect-bento.css. Hệ màu theo Color Bento của ScreenBench (MIT © 2026 ScreenBench).
import { createContext, useContext, useState, type CSSProperties, type ReactNode } from 'react';
import { ChevronRight, Star } from 'lucide-react';
import { LifeDialog } from './life-dialog';
import { Picture } from './progress-parts';
import type { LifeChange, LifeItem, Memory, MemoryTag } from '../lib/life-spaces';
import { tagOf } from '../lib/memories';
import { MEMORY_ART, SCENE_FOCUS, memoryArtSrc, sceneOf, sceneSrc, units, whenWhere, type AlbumBy, type MemoryArt, type MemoryForm, type MemoryRow, type MemoryScene, type MemoryTone } from '../lib/memory-look';
import { photoUrl } from '../lib/reflect';
import type { OnThisDayEntry } from '../lib/wellbeing-more';
import type { ProgressArt } from '../lib/progress-art';

/** Mọi bảng mở được trên trang; mở chồng thì bảng sau đứng trên, đóng lại là về bảng trước. */
export type Sheet =
  | { kind: 'memory'; id: string } | { kind: 'card'; id: string; photo: number } | { kind: 'form'; start: MemoryForm } | { kind: 'journal'; entry: OnThisDayEntry }
  | { kind: 'album'; by: AlbumBy; key: string } | { kind: 'person'; name: string } | { kind: 'place'; name: string } | { kind: 'tag'; tag: MemoryTag }
  | { kind: 'search' } | { kind: 'interview' } | { kind: 'birth' }
  | { kind: 'letter'; id: string } | { kind: 'sealed'; id: string } | { kind: 'letter-form' }
  | { kind: 'decision'; id: string } | { kind: 'decision-form'; id: string | null } | { kind: 'topics' } | { kind: 'week'; monday: string } | { kind: 'weeks' };
export type Open = (sheet: Sheet) => void;
/** Những thứ mọi bảng cần: sổ Ký ức, ngày hôm nay, cách lưu, cách mở và đóng bảng. */
export type Desk = {
  items: readonly LifeItem[]; today: string; birthYear: number | null; member: boolean; canPhoto: boolean; accountId: string;
  /** Lưu thay đổi; `message` để trống khi trên bảng đã thấy rõ kết quả, khỏi che nút bằng lời báo. */
  apply: (changes: LifeChange[], message?: string) => boolean; notify: (message: string) => void; open: Open; back: () => void;
  api: (method: string, url: string, body?: FormData) => Promise<Response>;
};

/** Ảnh của người dùng chỉ có trong tài khoản: máy chưa bật lưu vào tài khoản thì ký ức hiện cảnh 3D theo chủ đề. */
export const PhotosOn = createContext(false);
export const order = (i: number) => ({ ['--i' as string]: i }) as CSSProperties;
const own = new Set<string>(MEMORY_ART);

/** Cảnh 3D của một chủ đề; `size` là bề rộng hiện trên màn hình. */
export const Scene = ({ scene, size, lazy = false }: { scene: MemoryScene; size: number; lazy?: boolean }) => <img className="hk-scene" src={sceneSrc(scene)} srcSet={`${sceneSrc(scene, true)} 240w, ${sceneSrc(scene)} 900w`} sizes={`${size}px`} style={{ objectPosition: `50% ${SCENE_FOCUS[scene]}%` }} alt="" draggable={false} decoding="async" loading={lazy ? 'lazy' : undefined} />;
/** Bìa của một ký ức: ảnh của bạn nếu có, không thì cảnh 3D theo chủ đề. Ảnh không tải được (mất mạng) cũng về cảnh 3D. */
export function Cover({ id, data, size, photo = 0, lazy = false }: { id: string; data: Memory; size: number; photo?: number; lazy?: boolean }) {
  const on = useContext(PhotosOn), shown = on ? data.photos[photo % Math.max(1, data.photos.length)] : undefined, [broken, setBroken] = useState('');
  return shown && broken !== shown ? <img className="hk-scene hk-photo" src={photoUrl(shown)} alt="" draggable={false} decoding="async" loading={lazy ? 'lazy' : undefined} onError={() => setBroken(shown)} /> : <Scene scene={sceneOf(tagOf(data), id, data.title)} size={size} lazy={lazy} />;
}
/** Món 3D: bốn món riêng của trang, còn lại dùng bộ hình của trang Tiến độ. */
export const Art = ({ name, size }: { name: MemoryArt | ProgressArt; size: number }) => own.has(name) ? <img src={memoryArtSrc(name as MemoryArt)} srcSet={`${memoryArtSrc(name as MemoryArt, true)} 192w, ${memoryArtSrc(name as MemoryArt)} 560w`} sizes={`${size}px`} width={size} height={size} alt="" draggable={false} decoding="async" /> : <Picture name={name as ProgressArt} size={size} />;
export const ArtTile = ({ name, tone, large = false }: { name: MemoryArt | ProgressArt; tone?: MemoryTone; large?: boolean }) => <span className="tq-tile" data-tone={tone} data-large={large || undefined} aria-hidden="true"><Art name={name} size={large ? 84 : 53} /></span>;

export const Head = ({ note, title, side }: { note: ReactNode; title: string; side?: ReactNode }) => <header className="tq-head hk-head"><div><p>{note}</p><h2>{title}</h2></div>{side}</header>;
export const Title = ({ children, side, id }: { children: ReactNode; side?: ReactNode; id?: string }) => <div className="hk-title"><h3 id={id}>{children}</h3>{side}</div>;
export const More = ({ children, onClick, label }: { children: ReactNode; onClick: () => void; label?: string }) => <button type="button" className="hk-more" aria-label={label} onClick={onClick}>{children}<ChevronRight size={17} strokeWidth={2.4} aria-hidden="true" /></button>;
/** Tên dài thì chữ nhỏ lại một bậc, để không chiếm hết màn hình. */
export const long = (title: string) => title.length > 44 || undefined;
/** Thẻ lớn đầu phần: nhãn đen, tên, một dòng giải thích, nút, hình lớn bên phải. */
export const Hero = ({ tone, tag, title, text, action, art }: { tone: MemoryTone; tag: ReactNode; title: string; text: ReactNode; action?: ReactNode; art: ReactNode }) => <section className="hk-hero" data-tone={tone}><div><span className="tq-tag">{tag}</span><h3 data-long={long(title)}>{title}</h3><p>{text}</p>{action}</div><span className="hk-hero-art" aria-hidden="true">{art}</span></section>;
/** Một dòng trong danh sách trắng: ô hình, tên, dòng phụ, dấu mũi tên hoặc mảnh bên phải. */
export const Row = ({ i = 0, picture, title, note, side, onClick, done }: { i?: number; picture: ReactNode; title: ReactNode; note?: ReactNode; side?: ReactNode; onClick: () => void; done?: boolean }) => <li className="tq-row" style={order(i)} data-done={done || undefined}><button type="button" className="tq-idea" onClick={onClick}>{picture}<span><strong>{title}</strong>{note && <small>{note}</small>}</span>{side === undefined ? <ChevronRight size={20} strokeWidth={2.3} aria-hidden="true" /> : side}</button></li>;
export const Thumb = ({ id, data }: { id: string; data: Memory }) => <span className="hk-thumb" aria-hidden="true"><Cover id={id} data={data} size={60} lazy /></span>;
export const MemoryList = ({ rows, onOpen, label }: { rows: readonly MemoryRow[]; onOpen: (id: string) => void; label?: string }) => <ul className="tq-list" aria-label={label}>{rows.map((row, i) => <Row key={row.id} i={Math.min(i, 9)} picture={<Thumb id={row.id} data={row.data} />} title={row.data.title} note={units(whenWhere(row.data))} onClick={() => onOpen(row.id)} />)}</ul>;
export const Stars = ({ value }: { value: number }) => <span className="hk-stars" role="img" aria-label={`${value} trên 5 sao`}>{[1, 2, 3, 4, 5].map(n => <Star key={n} size={17} strokeWidth={2} data-on={n <= value || undefined} aria-hidden="true" />)}</span>;
export const Progress = ({ percent, tone, large = false }: { percent: number; tone: MemoryTone; large?: boolean }) => <span className="hk-bar" data-tone={tone} data-large={large || undefined} style={{ ['--k' as string]: `${Math.max(0, Math.min(100, percent))}%` } as CSSProperties} aria-hidden="true"><b /></span>;

type PanelProps = { title: string; onClose: () => void; footer?: ReactNode; children: ReactNode; className?: string; tone?: MemoryTone; focus?: 'panel' | 'field'; /** Báo thiếu hay sai nằm ngay trên nút, lúc nào cũng thấy. */ error?: string };
/** Bảng trượt từ dưới lên. Có `cover`: đầu bảng là khối màu với hình (`photo`: hình là tấm ảnh dán nghiêng); có `picture`: ô hình đứng trước tên. */
export function Panel({ title, onClose, footer, children, className = '', tone, focus = 'panel', error, cover, picture, top }: PanelProps & { cover?: { tag?: ReactNode; note?: ReactNode; art: ReactNode; photo?: boolean }; picture?: ReactNode; top?: ReactNode }) {
  return <LifeDialog title={title} tone={tone} className={`tq hk tq-panel${cover ? ' tq-cover' : picture ? ' tq-named' : ''}${long(title) ? ' hk-long' : ''}${className ? ` ${className}` : ''}`} initialFocus={focus} scrollBody onClose={onClose} footer={footer && <>{error && <p className="tq-error" role="alert">{error}</p>}<div className="tq-actions">{footer}</div></>}
    note={cover && <>{cover.tag && <span className="tq-tag">{cover.tag}</span>}{cover.note && <span className="tq-cover-note">{cover.note}</span>}</>}
    art={cover ? <span className={cover.photo ? 'hk-cover-photo' : 'tq-cover-art'} aria-hidden="true">{cover.art}</span> : picture ?? top}>{children}</LifeDialog>;
}
/** Chân bảng của thứ xoá được: chạm Xoá thì hỏi lại ngay tại chỗ, chưa xoá liền. */
export function Feet({ ask, onRemove, busy = false, children }: { ask: string; onRemove: () => void; busy?: boolean; children: ReactNode }) {
  const [sure, setSure] = useState(false);
  return sure ? <><p className="hk-ask" role="alert">{ask}</p><button type="button" className="tq-soft" onClick={() => setSure(false)}>Giữ lại</button><button type="button" className="tq-main" disabled={busy} onClick={onRemove}>Xoá hẳn</button></>
    : <><button type="button" className="tq-soft" onClick={() => setSure(true)}>Xoá</button>{children}</>;
}
export const Close = ({ onClick, children = 'Đóng' }: { onClick: () => void; children?: ReactNode }) => <button type="button" className="tq-soft" onClick={onClick}>{children}</button>;
/** Ô nhập có nhãn đứng trên. */
export const Field = ({ label, children, className = '' }: { label: ReactNode; children: ReactNode; className?: string }) => <label className={`tq-field${className ? ` ${className}` : ''}`}><span>{label}</span>{children}</label>;
/** Hàng nút chọn một, hoặc gợi ý chạm để điền. */
export const Chips = ({ label, children }: { label: string; children: ReactNode }) => <div className="hk-chips" role="group" aria-label={label}>{children}</div>;
