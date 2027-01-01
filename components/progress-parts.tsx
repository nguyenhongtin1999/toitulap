'use client';
// Các mảnh dùng chung cho bốn phần của trang Tiến độ: hình 3D, vòng điểm, thanh có mốc, huy chương, bảng trượt lên.
// Nút, ô hình, thẻ trắng và khung bảng dùng chung kiểu với trang Thói quen (lớp tq-, app/habit-bento.css); phần riêng của
// trang này mang lớp td-, ở app/progress-bento.css. Hệ màu theo Color Bento của ScreenBench (MIT © 2026 ScreenBench).
import type { CSSProperties, ReactNode } from 'react';
import { LifeDialog } from './life-dialog';
import { GROUP_LOOK, PROGRESS_ART, progressArtSrc, progressLayer, type ProgressArt, type ProgressTone } from '../lib/progress-art';
import type { Badge } from '../lib/self-score';

const own = new Set<string>(PROGRESS_ART);
/** Hình 3D; `size` là bề rộng hiện trên màn hình, để trình duyệt tự lấy cỡ ảnh vừa đủ nét. */
export function Picture({ name, size }: { name: ProgressArt; size: number }) {
  return <img src={progressArtSrc(name)} srcSet={`${progressArtSrc(name, true)} 192w, ${progressArtSrc(name)} ${own.has(name) ? 640 : 480}w`} sizes={`${size}px`} width={size} height={size} alt="" draggable={false} decoding="async" />;
}
export const Layer = ({ name }: { name: Parameters<typeof progressLayer>[0] }) => <img src={progressLayer(name)} alt="" draggable={false} decoding="async" />;
export const Tile = ({ name, tone, size = 53, large = false }: { name: ProgressArt; tone?: ProgressTone; size?: number; large?: boolean }) => <span className="tq-tile" data-tone={tone} data-large={large || undefined} aria-hidden="true"><Picture name={name} size={size} /></span>;
export const order = (i: number) => ({ ['--i' as string]: i }) as CSSProperties;

/** Đầu trang: dòng nhỏ rồi tới tên phần; `side` là nút đổi mùa ở Lộ trình. */
export const Head = ({ note, title, side }: { note: ReactNode; title: string; side?: ReactNode }) => <header className="tq-head td-head"><div><p>{note}</p><h2>{title}</h2></div>{side}</header>;

/** Hình nằm giữa một vòng tròn; phần vòng có màu dài theo phần trăm. */
export function RingPicture({ name, percent, size = 41 }: { name: ProgressArt; percent: number; size?: number }) {
  return <span className="td-ring" aria-hidden="true"><svg viewBox="0 0 66 66"><circle cx="33" cy="33" r="29.5" />{percent > 0 && <circle className="td-ring-on" cx="33" cy="33" r="29.5" pathLength={100} strokeDasharray={`${Math.max(1, percent - 4).toFixed(1)} 100`} />}</svg><Picture name={name} size={size} /></span>;
}
/** Thanh ngang; có `mark` thì vẽ thêm vạch đích. */
export const Bar = ({ percent, mark, tone }: { percent: number; mark?: number; tone: ProgressTone }) => <span className="td-bar" data-tone={tone} style={{ ['--k' as string]: `${Math.max(0, Math.min(100, percent))}%`, ['--m' as string]: `${mark ?? 0}%` } as CSSProperties} aria-hidden="true"><b />{mark !== undefined && <i />}</span>;
/** Huy chương: nền theo màu của nhóm, hình của nhóm ở giữa; chưa đạt thì để màu bạc. */
export const Medal = ({ badge, bright = false, size = 32 }: { badge: Pick<Badge, 'group' | 'unlocked'>; bright?: boolean; size?: number }) => <span className="td-medal" data-locked={!badge.unlocked && !bright || undefined} aria-hidden="true"><Layer name={`medal-${badge.unlocked || bright ? GROUP_LOOK[badge.group].tone : 'locked'}`} /><Picture name={GROUP_LOOK[badge.group].art} size={size} /></span>;

/** Bảng trượt từ dưới lên. Có `cover`: đầu bảng là một khối màu với hình lớn. Có `picture`: ô hình nhỏ đứng trước tên. */
export function Panel({ title, tone, cover, picture, footer, onClose, children }: { title: string; tone?: ProgressTone; cover?: { art: ProgressArt; tag: string; note: string }; picture?: ProgressArt; footer: ReactNode; onClose: () => void; children: ReactNode }) {
  return <LifeDialog title={title} tone={tone} className={`tq td tq-panel${cover ? ' tq-cover' : picture ? ' tq-named' : ''}`} initialFocus="panel" scrollBody onClose={onClose} footer={<div className="tq-actions">{footer}</div>}
    note={cover && <><span className="tq-tag">{cover.tag}</span><span className="tq-cover-note">{cover.note}</span></>}
    art={cover ? <span className="tq-cover-art" aria-hidden="true"><Picture name={cover.art} size={116} /></span> : picture && <Tile name={picture} size={62} />}>{children}</LifeDialog>;
}
/** Một dòng kết quả của tuần trước: tuần nào, bao nhiêu điểm, đạt hay chưa. */
export const PastWeeks = ({ rows }: { rows: readonly { id: string; label: string; value: string; met: boolean }[] }) => rows.length ? <section className="tq-box"><h4>Các tuần trước</h4><ul className="td-log">{rows.map(row => <li key={row.id}><span>{row.label}</span><b>{row.value}</b><em data-met={row.met || undefined}>{row.met ? 'Đạt' : 'Chưa đạt'}</em></li>)}</ul></section> : null;
