'use client';
// Các mảnh dùng chung cho bốn phần của trang Ký ức: cảnh 3D theo chủ đề, ảnh bìa của một ký ức, danh sách ký ức, sao tự chấm.
// Đầu trang, thẻ lớn, dòng danh sách, khung bảng và ô nhập nằm ở bento-parts.tsx, dùng chung với trang Liên lạc.
// Nút, danh sách, ô hình và khung bảng dùng chung kiểu với trang Thói quen (lớp tq-, app/habit-bento.css); phần riêng của trang
// này mang lớp hk-, ở app/reflect-bento.css. Hệ màu theo Color Bento của ScreenBench (MIT © 2026 ScreenBench).
import { createContext, useContext, useState } from 'react';
import { Star } from 'lucide-react';
import { Row } from './bento-parts';
import { Picture } from './progress-parts';
import type { LifeChange, LifeItem, Memory, MemoryTag } from '../lib/life-spaces';
import { tagOf } from '../lib/memories';
import { MEMORY_ART, SCENE_FOCUS, memoryArtSrc, sceneOf, sceneSrc, units, whenWhere, type AlbumBy, type MemoryArt, type MemoryForm, type MemoryRow, type MemoryScene, type MemoryTone } from '../lib/memory-look';
import { photoUrl } from '../lib/reflect';
import type { OnThisDayEntry } from '../lib/wellbeing-more';
import type { ProgressArt } from '../lib/progress-art';

export { Chips, Close, Feet, Field, Head, Hero, More, Panel, Progress, Row, Title, long, order } from './bento-parts';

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

export const Thumb = ({ id, data }: { id: string; data: Memory }) => <span className="hk-thumb" aria-hidden="true"><Cover id={id} data={data} size={60} lazy /></span>;
export const MemoryList = ({ rows, onOpen, label }: { rows: readonly MemoryRow[]; onOpen: (id: string) => void; label?: string }) => <ul className="tq-list" aria-label={label}>{rows.map((row, i) => <Row key={row.id} i={Math.min(i, 9)} picture={<Thumb id={row.id} data={row.data} />} title={row.data.title} note={units(whenWhere(row.data))} onClick={() => onOpen(row.id)} />)}</ul>;
export const Stars = ({ value }: { value: number }) => <span className="hk-stars" role="img" aria-label={`${value} trên 5 sao`}>{[1, 2, 3, 4, 5].map(n => <Star key={n} size={17} strokeWidth={2} data-on={n <= value || undefined} aria-hidden="true" />)}</span>;

