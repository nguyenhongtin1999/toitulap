'use client';
// Thẻ mở rộng theo Motionary (https://github.com/alanfeiyuchang/motionary-ios-animations, MIT, © 2026 Feiyu (Alan) Chang):
// Accordion Cards cho danh sách Gỡ rối nhanh, Bento Expand cho các góc trên Hôm nay.
// Làm lại bằng CSS; dữ liệu do màn hình gọi truyền vào.
import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { ChevronDown, ChevronRight, Pin, type LucideIcon } from 'lucide-react';
import { bentoLayout } from '../lib/card-stacks';

// ---------------------------------------------------------------- Accordion Cards
// Đầu thẻ là một nút (aria-expanded); phần chi tiết luôn có trong trang nhưng bị khoá (inert) khi đang thu.
export function AccordionCard({ open, recede, onToggle, head, side, children, className = '', data }: {
  open: boolean; recede: boolean; onToggle: () => void; head: ReactNode; side?: ReactNode; children: ReactNode; className?: string; data?: Record<string, string | undefined>;
}) {
  return <li className={`mx-acc ${className}`} data-open={open || undefined} data-recede={recede || undefined} {...data}>
    <button type="button" className="mx-acc-head" aria-expanded={open} onClick={onToggle}>
      <span className="mx-acc-main">{head}</span>
      {side}
      <ChevronDown size={16} strokeWidth={2.6} className="mx-acc-chev" aria-hidden="true" />
    </button>
    <div className="mx-acc-panel" inert={!open} aria-hidden={!open || undefined}>
      <div className="mx-acc-clip"><div className="mx-acc-body">{children}</div></div>
    </div>
  </li>;
}

// Thanh các bước: mỗi bước một vạch, bước đã làm tô màu.
export function StepBars({ total, done }: { total: number; done: readonly boolean[] }) {
  return <span className="mx-steps" aria-label={`Đã làm ${done.filter(Boolean).length}/${total} bước`} role="img">
    {Array.from({ length: total }, (_, i) => <i key={i} data-done={done[i] || undefined} style={{ ['--k' as string]: i } as CSSProperties} />)}
  </span>;
}

// ---------------------------------------------------------------- Today tiles
export type TodayTile = {
  id: string; className: string; title: string; short: string; icon: LucideIcon; colors: readonly [string, string];
  count?: string; countLabel?: string; pinned?: boolean; line: string; body: ReactNode; footer?: ReactNode; openLabel?: string; onOpen?: () => void;
};

// Một góc đứng riêng: giữ nguyên dáng thẻ Hôm nay như trước.
export function TodayTileCard({ tile }: { tile: TodayTile }) {
  const Icon = tile.icon;
  return <section className={`today-daily-card ${tile.className}`} aria-labelledby={`${tile.id}-today-title`}>
    <header><span id={`${tile.id}-today-title`}><Icon size={17} aria-hidden="true" />{tile.title}</span>{tile.count && <strong>{tile.count}</strong>}</header>
    {tile.body}
    {tile.footer}
  </section>;
}

function Glyph({ tile }: { tile: TodayTile }) {
  const Icon = tile.icon;
  return <span className="mx-glyph" style={{ background: `linear-gradient(135deg, ${tile.colors[0]}, ${tile.colors[1]})` }} aria-hidden="true"><Icon size={20} strokeWidth={2.4} /></span>;
}

// ---------------------------------------------------------------- Bento Expand
// Hai góc trở lên thì gom thành lưới bento: chạm một ô để mở lớn, các ô khác thu thành dải ở dưới.
export function BentoToday({ tiles, label = 'Các góc hôm nay', tileHeight }: { tiles: readonly TodayTile[]; label?: string; tileHeight?: number }) {
  const [selected, setSelected] = useState<string | null>(null);
  const [width, setWidth] = useState(0);
  const [heroH, setHeroH] = useState(228);
  const wrap = useRef<HTMLDivElement>(null), hero = useRef<HTMLDivElement>(null);
  const index = tiles.findIndex(t => t.id === selected), active = index >= 0 ? index : null;
  useEffect(() => {
    const el = wrap.current;
    if (!el) return;
    const ro = new ResizeObserver(([entry]) => setWidth(Math.round(entry!.contentRect.width)));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  useEffect(() => {
    const el = hero.current;
    if (!el || active === null) return;
    const ro = new ResizeObserver(() => setHeroH(Math.ceil(el.scrollHeight)));
    ro.observe(el);
    return () => ro.disconnect();
  }, [active]);
  const { frames, height } = bentoLayout(tiles.length, active, width || 320, heroH, undefined, tileHeight);
  return <section className="today-daily-card mx-bento-card" aria-label={label}>
    <div ref={wrap} className="mx-bento" data-ready={width > 0 || undefined} style={{ height }}>
      {tiles.map((tile, i) => {
        const f = frames[i]!, isHero = active === i, mini = active !== null && !isHero;
        return <div key={tile.id} className={`mx-tile ${isHero ? tile.className : ''}`} data-state={isHero ? 'hero' : mini ? 'mini' : 'grid'} data-wide={(mini && f.w >= 150) || undefined}
          style={{ width: f.w, height: f.h, transform: `translate(${f.x}px, ${f.y}px)` }}>
          <div ref={isHero ? hero : undefined} className="mx-tile-inner">
            <button type="button" className="mx-tile-head" aria-expanded={isHero} aria-label={mini ? `${tile.short}${tile.pinned ? ' (đã ghim)' : ''}: ${tile.line}${tile.countLabel ? `, ${tile.countLabel}` : ''}` : undefined} onClick={() => setSelected(isHero ? null : tile.id)}>
              <span className="mx-tile-glyph"><Glyph tile={tile} /></span>
              {mini ? <span className="mx-tile-label" aria-hidden="true">{tile.short}</span> : <span className="mx-tile-text"><strong>{tile.short}</strong>{!isHero && <small>{tile.line}</small>}</span>}
              {!mini && (tile.count ? <span className="mx-tile-count">{tile.count}{tile.countLabel && <span className="mx-hidden"> {tile.countLabel}</span>}</span> : null)}
              {!mini && !isHero && tile.pinned && <span className="mx-tile-pin" data-count={tile.count ? '' : undefined}><Pin size={15} strokeWidth={2.3} aria-hidden="true" /><span className="mx-hidden">Đã ghim</span></span>}
              {isHero && <ChevronDown size={16} strokeWidth={2.6} className="mx-tile-chev" aria-hidden="true" />}
            </button>
            {isHero && <div className="mx-tile-body">
              {tile.body}
              {tile.onOpen && <button type="button" className="mx-tile-open" onClick={tile.onOpen}>{tile.openLabel}<ChevronRight size={15} aria-hidden="true" /></button>}
            </div>}
          </div>
        </div>;
      })}
    </div>
  </section>;
}
