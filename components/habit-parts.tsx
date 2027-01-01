'use client';
// Các mảnh dùng chung cho ba phần của trang Thói quen (Thói quen, Cai thói quen, Màn hình): hình 3D, thẻ đầu trang, tờ lịch,
// bảng trượt lên. Kiểu dáng ở app/habit-bento.css, theo trang Học tập (ScreenBench · Color Bento, MIT © 2026 ScreenBench).
import type { ReactNode } from 'react';
import { ExternalLink } from 'lucide-react';
import { LifeDialog } from './life-dialog';
import type { ArticlePanelProps } from './life-article';
import type { SyncPanelProps } from './life-sync-card';
import { artSrc, type ArtName } from '../lib/habit-art';
import { calendarDiscs } from '../lib/habit-calendar';
import type { HabitTone } from '../lib/life-spaces';

/** Người dùng đã chọn giảm chuyển động (trong máy hoặc trong app). */
export const calmMotion = () => typeof window === 'undefined' || document.documentElement.dataset.reduceMotion === 'true' || !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

/** Hình 3D; `size` là bề rộng hiện trên màn hình, để trình duyệt tự lấy cỡ ảnh vừa đủ nét. */
export function HabitPicture({ name, size }: { name: ArtName; size: number }) {
  return <img src={artSrc(name)} srcSet={`${artSrc(name, true)} 192w, ${artSrc(name)} 480w`} sizes={`${size}px`} width={size} height={size} alt="" draggable={false} decoding="async" />;
}
export const HabitTile = ({ name, size = 53, large = false }: { name: ArtName; size?: number; large?: boolean }) => <span className="tq-tile" data-large={large || undefined} aria-hidden="true"><HabitPicture name={name} size={size} /></span>;

/** Đầu trang: dòng nhỏ rồi tới tên phần, như trang Học tập. */
export const HabitHead = ({ note, title }: { note: ReactNode; title: string }) => <header className="tq-head"><p>{note}</p><h2>{title}</h2></header>;

/** Thẻ màu chanh ở đầu mỗi phần: nhãn đen, số lớn hoặc một câu, dòng giải thích, nút, hình bên phải.
 *  `digits` là số ký tự của con số lớn: số càng dài chữ càng nhỏ, để không chạm vào hình. */
export function HabitHero({ tag, big, digits = 1, title, text, action, art, state }: { tag: ReactNode; big?: ReactNode; digits?: number; title?: string; text: ReactNode; action?: ReactNode; art: ReactNode; state?: string }) {
  const size = digits < 5 ? undefined : digits < 7 ? 'l' : digits < 8 ? 'xl' : digits < 10 ? 'm' : digits < 12 ? 's' : 'xs';
  return <section className="tq-hero" data-state={state}>
    <div><span className="tq-tag">{tag}</span>{big !== undefined ? <p className="tq-big" data-size={size}>{big}</p> : <h3>{title}</h3>}<p className="tq-hero-text">{text}</p>{action}</div>
    {art}
  </section>;
}
export const HeroPicture = ({ name }: { name: ArtName }) => <span className="tq-hero-art" aria-hidden="true"><HabitPicture name={name} size={150} /></span>;

const layer = (name: string) => `/habit-art/${name}-v1.webp`;
/** Tờ lịch 3D: viên nào sáng màu là thói quen đó đã xong hôm nay. */
export function HabitCalendar({ habits }: { habits: readonly { id: string; tone: HabitTone; done: boolean }[] }) {
  const done = habits.filter(habit => habit.done).length;
  return <span className="tq-calendar" role="img" aria-label={`Tờ lịch hôm nay: ${done} trên ${habits.length} thói quen đã xong`}>
    <img className="tq-calendar-loop" src={layer('calendar-loop')} alt="" draggable={false} decoding="async" /><img src={layer('calendar-page')} alt="" draggable={false} decoding="async" />
    {calendarDiscs(habits, 'mint').map(disc => <i key={disc.id} data-disc={disc.id} data-on={disc.on || undefined} style={{ left: `${disc.left}%`, top: `${disc.top}%`, width: `${disc.width}%` }}><HabitDisc tone={disc.tone} /></i>)}
    {done === habits.length && <img className="tq-calendar-stars" src={layer('calendar-stars')} alt="" draggable={false} decoding="async" />}
  </span>;
}
/** Một viên: lớp trống ở dưới, lớp màu hiện lên khi đã làm. */
export const HabitDisc = ({ tone }: { tone: HabitTone }) => <><img src={layer('disc-empty')} alt="" draggable={false} decoding="async" /><img className="tq-disc-on" src={layer(`disc-${tone}`)} alt="" draggable={false} decoding="async" /></>;

/** Bảng trượt từ dưới lên. Có `cover`: đầu bảng là một khối màu với hình lớn. Có `picture`: hình nhỏ đứng trước tên. */
export function HabitPanel({ title, tone, cover, picture, footer, onClose, children }: { title: string; tone?: HabitTone; cover?: { art: ArtName; tag: string; note: string }; picture?: ArtName; footer: ReactNode; onClose: () => void; children: ReactNode }) {
  return <LifeDialog title={title} tone={tone} className={`tq tq-panel${cover ? ' tq-cover' : picture ? ' tq-named' : ''}`} initialFocus="panel" scrollBody onClose={onClose} footer={<div className="tq-actions">{footer}</div>}
    note={cover && <><span className="tq-tag">{cover.tag}</span><span className="tq-cover-note">{cover.note}</span></>}
    art={cover ? <span className="tq-cover-art" aria-hidden="true"><HabitPicture name={cover.art} size={116} /></span> : picture && <HabitTile name={picture} size={62} />}>{children}</LifeDialog>;
}

export const HabitArticlePanel = ({ article, onClose }: ArticlePanelProps) => <HabitPanel title={article.title} onClose={onClose} footer={<button type="button" className="tq-main" onClick={onClose}>Đã đọc</button>}>
  <div className="tq-article">{article.paras.map((text, i) => <p key={i}>{text}</p>)}</div>
  <section className="tq-box"><h4>Nhớ nhanh</h4><ul className="tq-tips">{article.tips.map(tip => <li key={tip}>{tip}</li>)}</ul></section>
  {article.source && <a className="tq-source" href={article.source.url} target="_blank" rel="noreferrer"><ExternalLink size={16} aria-hidden="true" />{article.source.label}</a>}
</HabitPanel>;

export const HabitSyncPanel = ({ title, text, confirm, onConfirm, onClose }: SyncPanelProps) => <HabitPanel title={title} onClose={onClose} footer={<><button type="button" className="tq-soft" onClick={onClose}>Để sau</button><button type="button" className="tq-main" onClick={onConfirm}>{confirm}</button></>}>
  <p className="tq-say">{text}</p>
</HabitPanel>;
