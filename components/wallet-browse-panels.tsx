'use client';
// Ví · Ba bảng để tìm và đi tới: tìm kiếm, chuyển trang, đọc một bài trong sổ tay. Chỉ đọc số liệu đang có rồi báo nơi cần mở cho wallet-workspace.tsx.
import { Fragment, useLayoutEffect, useRef, useState } from 'react';
import { ArrowRight, BookOpen, ChevronRight, ExternalLink, Map as MapIcon, Search } from 'lucide-react';
import { RowIcon, TicketArt, TicketChips, TicketPic, TicketTear, WalletTicket, type RowTone } from './wallet-ticket';
import { TicketEmpty, TicketFind, TicketFound, TicketMatch, TicketRoute, TicketTicks } from './wallet-ticket-parts';
import { TicketForm } from './wallet-ticket-form';
import { WALLET_APPS, type WalletGuide, type WalletTool } from '../content/wallet-guides';
import { linePicture, type PictureId } from '../lib/wallet-picture';

const appOf = (id: WalletTool) => WALLET_APPS.find(app => app.id === id)!;
/** Tên ngắn cho ô hẹp; trang vẫn giữ tên đầy đủ. */
const shortName = (id: WalletTool) => id === 'recurring' ? 'Hóa đơn định kỳ' : appOf(id).title;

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
export const PAGE_PICTURES: Record<WalletTool, PictureId> = { ledger: 'notes', cash: 'week', budget: 'wallet', small: 'bill', recurring: 'due', debt: 'pay', bill: 'market', group: 'friends', fund: 'savings', saving: 'goals', wealth: 'home', sidejob: 'desk', event: 'gift', tet: 'tet', outing: 'map', compare: 'shopping', tax: 'papers', learn: 'study' };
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
const OFTEN: readonly WalletTool[] = ['ledger', 'cash', 'recurring', 'fund'], OFTEN_TONES: readonly RowTone[] = ['sky', 'violet', 'yellow', 'mint'];
const TRY: readonly { label: string; picture: PictureId }[] = [{ label: 'Tiền nhà', picture: 'rent' }, { label: 'Ăn uống', picture: 'meal' }, { label: 'Trả góp', picture: 'phone' }, { label: 'Hạn mức', picture: 'goals' }, { label: 'Tết', picture: 'tet' }];
const more = <ChevronRight size={18} strokeWidth={2.5} aria-hidden="true" />;
/** Tìm khoản đã ghi, trang và bài sổ tay (mẫu 274). Chưa gõ gì thì có sẵn khoản vừa ghi và bốn trang hay mở. */
export function WalletSearchPanel({ query, onQuery, apps, rows, recent, guides, onOpen, onGuide, onPages, onClose }: { query: string; onQuery: (query: string) => void; apps: typeof WALLET_APPS; rows: readonly FoundRow[]; recent: readonly FoundRow[]; guides: readonly WalletGuide[]; onOpen: (id: WalletTool) => void; onGuide: (guide: WalletGuide) => void; onPages: () => void; onClose: () => void }) {
  const asking = query.trim() !== '', [all, setAll] = useState(false), shown = all ? guides : guides.slice(0, rows.length || apps.length ? 3 : 5), mark = (text: string) => asking ? <TicketMatch text={text} query={query} /> : text;
  const rowList = (list: readonly FoundRow[], label: string) => <TicketFound label={label} items={list.map(r => ({ key: r.id, picture: linePicture({ title: r.title, income: r.income }), title: mark(r.title), detail: r.detail, value: r.value, tone: r.income ? 'in' : r.late ? 'late' : undefined, onClick: r.onOpen }))} />;
  return <TicketForm title="Tìm kiếm trong Ví" tag="Tìm trong Ví" Icon={Search} tone="blue" className={asking ? 'wt-finder wt-asking' : 'wt-finder'} long view={asking ? 'asking' : ''} picture="notes" frame={[112, 108]} onClose={onClose} big={"Tìm gì\ntrong Ví?"}
    stub={<TicketFind value={query} onChange={next => { setAll(false); onQuery(next); }} label="Tìm trang, khoản tiền và hướng dẫn" placeholder="Gõ không dấu cũng được" />}
    before={!asking ? <>
      <TicketChips label="Thử tìm" picked={null} onPick={item => onQuery(item.data)} items={TRY.map(w => ({ key: w.label, label: w.label, picture: w.picture, data: w.label }))} />
      {recent.length > 0 && <><h4>Vừa ghi</h4>{rowList(recent.slice(0, 3), 'Vừa ghi')}</>}
      <h4>Hay mở</h4><div className="wt-four">{OFTEN.map((id, i) => <button type="button" key={id} data-tone={OFTEN_TONES[i]} onClick={() => onOpen(id)}><em aria-hidden="true"><TicketPic id={PAGE_PICTURES[id]} frame={[46, 43]} /></em>{id === 'recurring' ? 'Hóa đơn' : shortName(id)}</button>)}</div>
    </> : <>
      {rows.length > 0 && <><h4>{rows.length} khoản đã ghi</h4>{rowList(rows, 'Khoản đã ghi')}</>}
      {apps.length > 0 && <><h4>{apps.length} trang</h4><TicketFound label="Trang" end={more} items={apps.map(a => ({ key: a.id, picture: PAGE_PICTURES[a.id], title: mark(a.title), detail: a.note, onClick: () => onOpen(a.id) }))} /></>}
      {guides.length > 0 && <><h4>{guides.length} bài sổ tay</h4><TicketFound label="Sổ tay" end={more} items={shown.map(g => ({ key: g.id, picture: guidePicture(g), title: mark(g.title), detail: g.note, onClick: () => onGuide(g) }))} />{shown.length < guides.length && <button type="button" className="wt-press" onClick={() => setAll(true)}>Xem cả {guides.length} bài</button>}</>}
      {!rows.length && !apps.length && !guides.length && <TicketEmpty picture="boxes" title={`Chưa tìm thấy “${query.trim()}”`} text="Thử một từ ngắn hơn, ví dụ “điện” thay cho “tiền điện tháng 12”." action={{ label: 'Tìm từ khác', onClick: () => onQuery('') }} />}
    </>}
    save="Xem mọi trang" saveIcon={MapIcon} saveBefore onSave={onPages} />;
}

// ---------------------------------------------------------------- Sổ tay
/** Bài nào có việc rõ thì lấy hình của việc ấy; còn lại lấy hình của trang. */
const GUIDE_PICTURES: Partial<Record<string, PictureId>> = {
  'ledger-repeat': 'scooter', 'ledger-limit': 'goals', 'event-tet': 'tet', 'event-link': 'bill', 'recurring-bills': 'power', 'recurring-trial': 'phone', 'recurring-installment': 'card', 'debt-lent': 'friends', 'debt-order': 'goals', 'debt-start': 'notes', 'saving-nospend': 'home', 'saving-52': 'savings', 'saving-reverse': 'savings',
  'wealth-retire': 'family', 'wealth-saving-book': 'savings', 'sidejob-shifts': 'shift', 'sidejob-settle': 'pay', 'bill-items': 'meal', 'cash-actual': 'due', 'outing-bill': 'bill', 'review-export': 'files', 'compare-later': 'notes', 'fund-correct': 'notes', reserve: 'savings',
  'payday-start': 'pay', 'payday-bills': 'power', 'payday-essentials': 'market', 'payday-learning': 'study', 'payday-fun': 'fun', 'payday-review': 'goals',
};
export const guidePicture = (guide: WalletGuide) => GUIDE_PICTURES[guide.id] ?? PAGE_PICTURES[guide.app];
/** Một bài hướng dẫn (mẫu 275): các bước đánh số vì phải làm theo thứ tự, phần kiểm tra chạm được để tự đánh dấu trong lúc đọc (không lưu lại). */
export function WalletGuidePanel({ guide, next, onOpen, onNext, onClose }: { guide: WalletGuide; next: WalletGuide | null; onOpen: () => void; onNext: () => void; onClose: () => void }) {
  const [read, setRead] = useState<{ id: string; ticks: readonly number[] }>({ id: guide.id, ticks: [] }), ticks = read.id === guide.id ? read.ticks : [];
  return <TicketForm title={guide.title} tag={`Sổ tay ${guide.steps.length} bước`} Icon={BookOpen} tone="lilac" className="wt-guide" view={guide.id} picture={guidePicture(guide)} frame={[128, 122]} onClose={onClose} big={guide.title} sub={guide.note}
    before={<><TicketRoute steps={guide.steps} /><TicketTicks title="Kiểm tra nhanh" items={guide.check} value={ticks} onToggle={i => setRead({ id: guide.id, ticks: ticks.includes(i) ? ticks.filter(n => n !== i) : [...ticks, i] })} />
      {guide.source && <div className="wt-list"><a className="wt-row wt-link" href={guide.source.url} target="_blank" rel="noopener noreferrer"><RowIcon tone="sky" Icon={BookOpen} /><span>Nguồn: {guide.source.title}</span><ExternalLink size={17} strokeWidth={2.3} aria-hidden="true" /></a></div>}</>}
    save={`Mở ${shortName(guide.app)}`} saveIcon={ArrowRight} onSave={onOpen} side={next ? { label: 'Bài tiếp', Icon: ChevronRight, aria: `Bài tiếp: ${next.title}`, onClick: onNext } : undefined} />;
}
