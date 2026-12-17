import { ChevronLeft, Home, MoreHorizontal } from 'lucide-react';
import type { ReactNode } from 'react';

export function MiniAppHeader({ app, onClose, onMore, trailing, leading, collectionAction, toolAction, homeExit = true, centered = true, closeLabel = 'Về Màn hình chính', moreLabel, moreBadge = false, moreExpanded }: {
  app: { id: string; title: string; subtitle: string };
  onClose: () => void;
  onMore: () => void;
  trailing?: ReactNode;
  leading?: ReactNode;
  collectionAction?: ReactNode;
  /** A page tool (e.g. search) shown just before the "…" button. */
  toolAction?: ReactNode;
  homeExit?: boolean;
  centered?: boolean;
  closeLabel?: string;
  /** Tên nút “…” khi trang có menu riêng (Trợ lý). */
  moreLabel?: string;
  /** Chấm báo có mục mới trong menu “…”. */
  moreBadge?: boolean;
  /** Menu riêng của nút “…” đang mở. */
  moreExpanded?: boolean;
}) {
  return <header className={`mini-app-header${collectionAction||toolAction?' has-collection-action':''}${leading ? ' has-leading-action' : ''}${centered ? ' is-centered' : ''}`}>
    <div className="mini-app-header-leading">
      <button type="button" className="round-icon-button back-button" onClick={onClose} aria-label={closeLabel} title={closeLabel}>
        {homeExit ? <Home size={21} aria-hidden="true" /> : <ChevronLeft size={23} aria-hidden="true" />}
      </button>
      {leading}
    </div>
    <div className="mini-app-heading"><span>{app.subtitle}</span><strong>{app.title}</strong></div>
    <div className="mini-app-header-trailing">{collectionAction}{toolAction}{trailing ?? <button type="button" className="round-icon-button app-header-more" onClick={onMore} aria-label={(moreLabel ?? `Tác vụ nhanh cho ${app.title}`)+(moreBadge?', có mục mới':'')} aria-haspopup={moreLabel?'menu':undefined} aria-expanded={moreLabel?!!moreExpanded:undefined}><MoreHorizontal size={22} aria-hidden="true" />{moreBadge&&<span className="app-header-more-dot" aria-hidden="true"/>}</button>}</div>
  </header>;
}
