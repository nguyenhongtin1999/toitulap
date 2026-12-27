'use client';
// Ví · Trang Sổ tay: tìm một tình huống, lọc theo trang, đi hết loạt bài “Khi tiền vừa về”. Nội dung bài ở content/wallet-guides.ts, bảng đọc bài ở wallet-browse-panels.tsx.
import { useState } from 'react';
import { BookOpen, ChevronRight, Search, X } from 'lucide-react';
import { Pic } from './wallet-home-cards';
import { HeroTag, PageHero, WalletPage, type PageTone } from './wallet-page-kit';
import { PickRow } from './wallet-page-parts';
import { PAGE_GROUPS, PAGE_PICTURES, guidePicture } from './wallet-browse-panels';
import { PAYDAY_GUIDES, WALLET_APPS, WALLET_GUIDES, type WalletGuide, type WalletTool } from '../content/wallet-guides';
import { searchWallet } from '../lib/wallet-os.mjs';
import type { Finance } from '../lib/everyday';

const GROUP_TONES: readonly PageTone[] = ['sky', 'yellow', 'mint', 'pink'];
const toneOf = (app: WalletTool): PageTone => GROUP_TONES[PAGE_GROUPS.findIndex(g => g.pages.includes(app))] ?? 'sky';
const titleOf = (app: WalletTool) => WALLET_APPS.find(a => a.id === app)?.title ?? 'Ví';
/** Các trang theo đúng thứ tự ở bảng Chuyển trang, chỉ lấy trang có bài. */
const TOPICS = PAGE_GROUPS.flatMap(g => g.pages).filter(id => WALLET_GUIDES.some(g => g.app === id));

export function LearnWorkspace({ finance, topic, onTopic, query, onQuery, onOpen }: { finance: Finance; topic: WalletTool | 'all'; onTopic: (topic: WalletTool | 'all') => void; query: string; onQuery: (query: string) => void; onOpen: (guide: WalletGuide) => void }) {
  const [all, setAll] = useState(false), [series, setSeries] = useState(false), asking = query.trim() !== '';
  const found: WalletGuide[] = (asking ? searchWallet(finance, WALLET_APPS, WALLET_GUIDES, query).guides : WALLET_GUIDES).filter((g: WalletGuide) => (topic === 'all' || g.app === topic) && (asking || topic !== 'all' || g.series !== 'payday')), shown = all || asking || topic !== 'all' ? found : found.slice(0, 8);
  const pick = (next: WalletTool | 'all') => { onTopic(next); setAll(false); };
  return <WalletPage name="learn">
    <PageHero hue="lilac" label="Sổ tay dùng Ví" picture="study" tag={<HeroTag Icon={BookOpen}>Sổ tay dùng Ví</HeroTag>} lead="Có sẵn cho bạn" value={`${WALLET_GUIDES.length} bài`} sub="Mỗi bài vài bước, xong thì mở đúng trang để làm">
      <label className="wq-find"><Search size={19} strokeWidth={2.4} aria-hidden="true" /><input value={query} maxLength={120} enterKeyHint="search" autoComplete="off" placeholder="chia tiền phòng, quà Tết…" aria-label="Tìm trong sổ tay Ví" onChange={e => onQuery(e.target.value)} onKeyDown={e => { if (e.key === 'Enter') e.currentTarget.blur(); }} />{query && <button type="button" aria-label="Xoá chữ đang tìm" onClick={() => onQuery('')}><X size={18} strokeWidth={2.4} aria-hidden="true" /></button>}</label>
    </PageHero>

    {!asking && topic === 'all' && <section className="wh-card" aria-labelledby="wq-payday"><div className="wh-head"><h3 className="wh-title" id="wq-payday">Khi tiền vừa về<small>{PAYDAY_GUIDES.length} bài nối nhau</small></h3></div>
      <ol className="wq-lessons">{(series ? PAYDAY_GUIDES : PAYDAY_GUIDES.slice(0, 3)).map((g, i) => <li key={g.id}><button type="button" onClick={() => onOpen(g)}><i aria-hidden="true">{i + 1}</i><span className="wq-name">{g.title}<small>{g.note}</small></span><ChevronRight size={19} aria-hidden="true" /></button></li>)}</ol>
      <button type="button" className="wq-more" aria-expanded={series} onClick={() => setSeries(!series)}>{series ? 'Thu gọn' : `Xem cả ${PAYDAY_GUIDES.length} bài`}</button></section>}

    <section className="wh-card" aria-labelledby="wq-guides"><div className="wh-head"><h3 className="wh-title" id="wq-guides">{asking ? 'Tìm thấy' : topic === 'all' ? 'Theo từng trang' : titleOf(topic)}<small>{found.length} bài</small></h3>{topic !== 'all' && <button type="button" className="wh-new" onClick={() => pick('all')}>Mọi trang</button>}</div>
      <PickRow label="Chọn trang" value={topic}><button type="button" aria-pressed={topic === 'all'} onClick={() => pick('all')}>Tất cả</button>{TOPICS.map(id => <button type="button" key={id} data-pic="" aria-pressed={topic === id} onClick={() => pick(id)}><span className="wq-tile" data-tone={toneOf(id)}><Pic id={PAGE_PICTURES[id]} later /></span>{titleOf(id)}</button>)}</PickRow>
      {found.length ? <ul className="wq-lessons">{shown.map(g => <li key={g.id}><button type="button" onClick={() => onOpen(g)}><span className="wq-tile" data-tone={toneOf(g.app)}><Pic id={guidePicture(g)} later /></span><span className="wq-name">{g.title}<small>{topic === 'all' ? `${titleOf(g.app)}, ${g.steps.length} bước` : g.note}</small></span><ChevronRight size={19} aria-hidden="true" /></button></li>)}</ul>
        : <div className="wq-none"><Pic id="boxes" later /><p><b>Chưa có bài nào khớp</b>Thử từ ngắn hơn{topic === 'all' ? '' : ', hoặc tìm ở mọi trang'}.</p><button type="button" className="wq-more" onClick={() => { onQuery(''); pick('all'); }}>Xem tất cả bài</button></div>}
      {shown.length < found.length && <button type="button" className="wq-more" onClick={() => setAll(true)}>Xem cả {found.length} bài</button>}</section>
  </WalletPage>;
}
