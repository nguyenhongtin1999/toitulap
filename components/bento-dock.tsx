'use client';
import { Plus, type LucideIcon } from 'lucide-react';

// Thanh đáy chung của các trang Bento Sống (Liên lạc, Ký ức, Học tập, Ví, Thói quen): viên trắng nổi, mục đang mở giãn thành
// viên màu riêng của trang có chữ đầy đủ, mục khác có biểu tượng và chữ nhỏ (mẫu 3); bên phải là nút tròn cùng màu để thêm mới,
// thay nút + ở đầu trang (mẫu 4). Hệ màu theo Color Bento của ScreenBench (MIT © 2026 ScreenBench).
export type DockAccent = 'lavender' | 'lilac' | 'peach' | 'lime' | 'mint' | 'sky' | 'pink' | 'amber' | 'teal' | 'rose' | 'sand' | 'tangerine' | 'ice';
/** `dot`: chấm đỏ báo có thứ mới ở mục đó, kèm câu cho trình đọc màn hình. */
export type DockItem = { id: string; label: string; short?: string; icon: LucideIcon; onClick?: () => void; danger?: boolean; dot?: string };

// Viên màu giãn vừa đủ cho chữ: tên ngắn (Ví, Học) giãn ít để các mục khác đủ chỗ; thanh 5 mục giãn nhiều hơn cho tên dài.
const grow = (text: string, count: number) => text.length <= 4 ? 1.4 : count >= 5 ? 2.1 : 1.9;

export function BentoDock({ label, items, current, onPick, accent, add, disabled = false }: { label: string; items: DockItem[]; current: string; onPick: (id: string) => void; accent: DockAccent; add?: { label: string; onClick: () => void } | null; disabled?: boolean }) {
  return <nav className="bd-wrap bento" data-accent={accent} aria-label={label}>
    <div className="bd-dock" data-count={items.length}>{items.map(({ id, label: name, short, icon: Icon, onClick, danger, dot }) => <button type="button" key={id} disabled={disabled} data-danger={danger || undefined} aria-label={dot ? `${name}, ${dot}` : name} aria-current={!onClick && current === id ? 'page' : undefined} style={!onClick && current === id ? { flexGrow: grow(short ?? name, items.length) } : undefined} onClick={onClick ?? (() => onPick(id))}><Icon size={20} aria-hidden="true" /><span>{short ?? name}</span>{dot && <i className="bd-dot" aria-hidden="true" />}</button>)}</div>
    {add && <button type="button" className="bd-fab" disabled={disabled} aria-label={add.label} onClick={add.onClick}><Plus size={24} strokeWidth={2.6} aria-hidden="true" /></button>}
  </nav>;
}
