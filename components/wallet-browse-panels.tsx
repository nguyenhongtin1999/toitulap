'use client';
// Ví · Ba bảng để tìm và đi tới: tìm kiếm, chuyển trang, đọc một bài trong sổ tay. Chỉ đọc số liệu đang có rồi báo nơi cần mở cho wallet-workspace.tsx.
import { Fragment, useLayoutEffect, useRef, useState } from 'react';
import { ArrowRight, BookOpen, Check, Map as MapIcon, Search, X } from 'lucide-react';
import { PanelActions, PanelGroup, PanelRows, WalletPanel, type PanelTone } from './wallet-panel';
import { TicketArt, TicketPic, TicketTear, WalletTicket, type RowTone } from './wallet-ticket';
import { Pic } from './wallet-home-cards';
import { WalletPhoto } from './wallet-genz-art';
import { WALLET_APPS, type WalletGuide, type WalletTool } from '../content/wallet-guides';
import { linePicture, type PictureId } from '../lib/wallet-picture';

const appOf = (id: WalletTool) => WALLET_APPS.find(app => app.id === id)!;
/** Tên ngắn cho ô hẹp; trang vẫn giữ tên đầy đủ. */
const shortName = (id: WalletTool) => id === 'recurring' ? 'Hóa đơn định kỳ' : appOf(id).title;
const TONES: Record<string, PanelTone> = { blue: 'sky', green: 'mint', orange: 'peach', purple: 'violet', pink: 'pink' };

// ---------------------------------------------------------------- Chuyển trang
/** Mười tám trang của Ví xếp theo việc người dùng cần làm, mỗi nhóm chẵn để hàng nào cũng đủ hai ô. */
export const PAGE_GROUPS: readonly { title: string; pages: readonly WalletTool[] }[] = [
  { title: 'Hằng ngày', pages: ['ledger', 'cash', 'budget', 'small'] },
  { title: 'Đến hạn, chia tiền', pages: ['recurring', 'debt', 'bill', 'group'] },
  { title: 'Để dành, thu nhập', pages: ['fund', 'saving', 'wealth', 'sidejob'] },
  { title: 'Khi cần tới', pages: ['event', 'tet', 'outing', 'compare', 'tax', 'learn'] },
];
/** Màu nền ô biểu tượng của từng nhóm, theo mẫu 156. */
const GROUP_TONES: readonly RowTone[] = ['sky', 'yellow', 'mint', 'pink'];
const PAGE_PICTURES: Record<WalletTool, PictureId> = { ledger: 'notes', cash: 'week', budget: 'wallet', small: 'bill', recurring: 'due', debt: 'pay', bill: 'market', group: 'friends', fund: 'savings', saving: 'goals', wealth: 'home', sidejob: 'desk', event: 'gift', tet: 'tet', outing: 'map', compare: 'shopping', tax: 'papers', learn: 'study' };
type PagesProps = { view: string; status: Record<WalletTool, string>; onOpen: (id: WalletTool) => void };
function PageList({ view, status, onOpen }: PagesProps) {
  const list = useRef<HTMLDivElement>(null);
  // Trang đang mở nằm ở nhóm dưới thì cuộn tới, để mở bảng ra là thấy mình đang ở đâu.
  useLayoutEffect(() => {
    const box = list.current?.parentElement, here = list.current?.querySelector<HTMLElement>('[aria-current]');
    if (!box || !here) return;
    const gap = here.getBoundingClientRect().bottom - box.getBoundingClientRect().bottom;
    if (gap > -12) box.scrollTop += gap + 90;
  }, []);
  return <div ref={list}>{PAGE_GROUPS.map((group, i) => <Fragment key={group.title}><h4>{group.title}</h4><div className="wt-pages" data-tone={GROUP_TONES[i]}>{group.pages.map(id => <button type="button" key={id} aria-current={view === id ? 'page' : undefined} onClick={() => onOpen(id)}><em aria-hidden="true"><TicketPic id={PAGE_PICTURES[id]} frame={[35, 33]} /></em><span><b>{shortName(id)}</b><small>{view === id ? 'Đang xem' : status[id]}</small></span></button>)}</div></Fragment>)}</div>;
}
export function WalletPagesPanel({ onSearch, onClose, ...pages }: PagesProps & { onSearch: () => void; onClose: () => void }) {
  return <WalletTicket title="Chuyển hướng trang" tag="Chuyển trang" Icon={MapIcon} className="wt-pages-panel" long onClose={onClose} art={<TicketArt id="map" frame={[142, 124]} />}
    stub={<><p className="wt-big">Đi tới trang nào?</p><p className="wt-sub">Số tiền và khoản đã ghi vẫn giữ nguyên</p></>}
    tear={<TicketTear save="Tìm trong Ví" Icon={Search} before onSave={onSearch} />}><PageList {...pages} /></WalletTicket>;
}

// ---------------------------------------------------------------- Tìm kiếm
export type FoundRow = { id: string; title: string; detail: string; value: string; income: boolean; late?: boolean; onOpen: () => void };
const QUICK: readonly WalletTool[] = ['ledger', 'cash', 'recurring', 'fund', 'bill', 'debt', 'saving', 'budget'], TRY = ['tiền nhà', 'cơm', 'hạn mức', 'trả góp', 'Tết'];
export function WalletSearchPanel({ query, onQuery, apps, rows, recent, guides, onOpen, onGuide, onClose }: { query: string; onQuery: (query: string) => void; apps: typeof WALLET_APPS; rows: readonly FoundRow[]; recent: readonly FoundRow[]; guides: readonly WalletGuide[]; onOpen: (id: WalletTool) => void; onGuide: (guide: WalletGuide) => void; onClose: () => void }) {
  const asking = query.trim() !== '', [all, setAll] = useState(false), shown = all ? guides : guides.slice(0, 4);
  const rowList = (list: readonly FoundRow[]) => <PanelRows rows={list.map(r => ({ key: r.id, art: <Pic id={linePicture({ title: r.title, income: r.income })} />, title: r.title, detail: r.detail, value: r.value, tone: r.income ? 'in' : r.late ? 'late' : undefined, onClick: r.onOpen }))} />;
  const guideList = (list: readonly WalletGuide[]) => <PanelRows rows={list.map(g => ({ key: g.id, art: <WalletPhoto id={g.app} />, title: g.title, detail: g.note, onClick: () => onGuide(g) }))} />;
  return <WalletPanel title="Tìm kiếm trong Ví" note="Trang, khoản đã ghi và sổ tay. Gõ không dấu cũng được." picture="notes" tone="violet" className="wp-browse wp-finder" initialFocus="field" onClose={onClose}>
    <label className="wp-find"><Search size={20} aria-hidden="true" /><input value={query} maxLength={120} inputMode="search" enterKeyHint="search" autoComplete="off" onChange={e => { setAll(false); onQuery(e.target.value); }} placeholder="Tên khoản, tên trang…" aria-label="Tìm app, khoản tiền và hướng dẫn" />{asking && <button type="button" aria-label="Xoá chữ đang tìm" onClick={() => onQuery('')}><X size={15} aria-hidden="true" /></button>}</label>
    {!asking ? <>
      <PanelGroup label="Mở nhanh"><div className="wp-quick">{QUICK.map(id => <button type="button" key={id} onClick={() => onOpen(id)}><WalletPhoto id={id} /><span>{shortName(id)}</span></button>)}</div></PanelGroup>
      {recent.length > 0 && <PanelGroup label="Vừa ghi">{rowList(recent)}</PanelGroup>}
      <PanelGroup label="Thử tìm"><div className="wp-chips">{TRY.map(word => <button type="button" key={word} onClick={() => onQuery(word)}><Search size={15} aria-hidden="true" /><span>{word}</span></button>)}</div></PanelGroup>
      <PanelGroup label="Sổ tay">{guideList(guides.slice(0, 3))}</PanelGroup>
    </> : <>
      {rows.length > 0 && <PanelGroup label="Khoản đã ghi" side={`${rows.length} khoản`}>{rowList(rows)}</PanelGroup>}
      {apps.length > 0 && <PanelGroup label="Trang" side={`${apps.length} trang`}><PanelRows rows={apps.map(a => ({ key: a.id, art: <WalletPhoto id={a.id} />, title: a.title, detail: a.note, onClick: () => onOpen(a.id) }))} /></PanelGroup>}
      {guides.length > 0 && <PanelGroup label="Sổ tay" side={`${guides.length} bài`}>{guideList(shown)}{shown.length < guides.length && <button type="button" className="life-secondary" onClick={() => setAll(true)}>Xem cả {guides.length} bài</button>}</PanelGroup>}
      {!rows.length && !apps.length && !guides.length && <div className="wp-none" role="status"><Pic id="boxes" /><b>Chưa tìm thấy “{query.trim()}”</b><p>Thử một từ ngắn hơn, ví dụ “điện” thay cho “tiền điện tháng 12”.</p><button type="button" className="life-secondary" onClick={() => onQuery('')}>Tìm từ khác</button></div>}
    </>}
  </WalletPanel>;
}

// ---------------------------------------------------------------- Sổ tay
/** Một bài hướng dẫn: các bước đánh số vì phải làm theo thứ tự, phần kiểm tra chạm được để tự đánh dấu trong lúc đọc (không lưu lại). */
export function WalletGuidePanel({ guide, next, onOpen, onNext, onClose }: { guide: WalletGuide; next: WalletGuide | null; onOpen: () => void; onNext: () => void; onClose: () => void }) {
  const [ticked, setTicked] = useState<readonly number[]>([]), app = appOf(guide.app), all = ticked.length === guide.check.length;
  return <WalletPanel title={guide.title} note={guide.note} photo={<WalletPhoto id={guide.app} />} tone={TONES[app.tone] ?? 'sky'} className="wp-browse wp-guide" onClose={onClose}
    footer={<PanelActions save={`Mở ${app.title}`} onSave={onOpen} icon={<ArrowRight size={19} aria-hidden="true" />} />}>
    <PanelGroup label={`Sổ tay ${app.title}`} side={`${guide.steps.length} bước`}><ol className="wp-ol">{guide.steps.map(step => <li key={step}><p>{step}</p></li>)}</ol></PanelGroup>
    <PanelGroup label="Kiểm tra nhanh" side={all ? 'đủ cả rồi' : `${ticked.length}/${guide.check.length}`}><ul className="wp-ticks">{guide.check.map((item, i) => <li key={item}><button type="button" aria-pressed={ticked.includes(i)} onClick={() => setTicked(ticked.includes(i) ? ticked.filter(n => n !== i) : [...ticked, i])}><i aria-hidden="true"><Check size={15} /></i><span>{item}</span></button></li>)}</ul></PanelGroup>
    {next && <PanelGroup label="Đọc tiếp"><PanelRows rows={[{ key: next.id, art: <WalletPhoto id={next.app} />, title: next.title, detail: next.note, onClick: onNext }]} /></PanelGroup>}
    {guide.source && <a className="wp-link" href={guide.source.url} target="_blank" rel="noopener noreferrer"><BookOpen size={17} aria-hidden="true" />Nguồn: {guide.source.title}</a>}
  </WalletPanel>;
}
