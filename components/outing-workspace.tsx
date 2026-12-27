'use client';
// Ví · Trang Đi chơi: tính trước một buổi hẹn, đổi số người là ra ngay phần mỗi người. Chỉ là dự tính, chưa phải hóa đơn.
// Phép cộng ở lib/everyday-math.mjs, lời nhắn ở lib/wallet-pages.ts; khung trang ở wallet-page-kit.tsx và wallet-page-parts.tsx.
import { useState, type ReactNode } from 'react';
import { MapPinned, Plus, ReceiptText } from 'lucide-react';
import { HeroTag, MoneyLine, PageHero, RowInside, Sum, WalletPage, WayRow, sized, type PageTone } from './wallet-page-kit';
import { HeroSplit, IdeaTiles, Stepper, TextCopy, type Idea } from './wallet-page-parts';
import { outingSummary, readAmount } from '../lib/everyday-math.mjs';
import { uid, type CostLine, type Finance } from '../lib/everyday';
import { vnd } from '../lib/ledger';
import { outingMessage } from '../lib/wallet-pages';
import { linePicture } from '../lib/wallet-picture';
import { roundMoney } from '../lib/wallet-widget';
import { upperFirst } from '../lib/wallet-panel';

const TONES: readonly PageTone[] = ['sky', 'pink', 'mint', 'violet', 'peach', 'aqua'];
const IDEAS: readonly Idea[] = [{ title: 'Đi lại', picture: 'travel', tone: 'sky', text: 'Nhập giá' }, { title: 'Ăn uống', picture: 'meal', tone: 'peach', text: 'Nhập giá' }, { title: 'Vé vào cổng', picture: 'map', tone: 'mint', text: 'Nhập giá' }, { title: 'Chỗ ở', picture: 'rent', tone: 'violet', text: 'Nhập giá' }];
const pictureOf = (title: string) => /^vé|tham quan|vui chơi/i.test(title) ? 'map' as const : /chỗ ở/i.test(title) ? 'rent' as const : /^đi lại/i.test(title) ? 'travel' as const : linePicture({ title, income: false });

export function OutingWorkspace({ finance, hidden, eye, tips, done, notify, onSave, onEdit, onOpen }: { finance: Finance; hidden: boolean; eye: ReactNode; tips: ReactNode; /** Lời báo vừa đổi, kèm hoàn tác. */ done: ReactNode; notify: (text: string) => void; /** `text`: báo vừa làm gì, kèm nút Hoàn tác; `away`: lưu xong sang trang khác. */ onSave: (next: Finance, text?: string, away?: boolean) => boolean; onEdit: (line: CostLine) => void; onOpen: (tool: string) => void }) {
  const [asking, setAsking] = useState(false), { outing } = finance, { lines, people } = outing, sum = outingSummary(outing), buffer = readAmount(outing.buffer) ?? 0, known = sum.total - buffer, each = Math.max(...sum.shares);
  const amount = (n: number) => hidden ? '••••' : vnd(n), brief = (n: number) => hidden ? '••••' : roundMoney(n), big = amount(sum.total), share = amount(each), set = (patch: Partial<Finance['outing']>) => onSave({ ...finance, outing: { ...outing, ...patch } });
  const add = (title = '') => onEdit({ id: uid(), title, amount: '', people: [] }), priced = lines.filter(l => (readAmount(l.amount) ?? 0) > 0).sort((a, b) => Number(b.amount) - Number(a.amount)), top = priced.slice(0, buffer ? 4 : 5), rest = priced.slice(top.length).reduce((n, l) => n + Number(l.amount), 0);
  const parts = priced.length || buffer ? [...top.map((l, i) => ({ key: l.id, label: upperFirst(l.title) || 'Chưa đặt tên', value: Number(l.amount), tone: TONES[i]! })), ...(rest ? [{ key: 'rest', label: 'Còn lại', value: rest, tone: 'gray' as const }] : []), ...(buffer ? [{ key: 'buffer', label: 'Dự phòng', value: buffer, tone: 'yellow' as const }] : [])]
    : IDEAS.map((i, k) => ({ key: i.title, label: i.title, value: 0, tone: TONES[k]! }));
  const ideas = IDEAS.filter(i => !lines.some(l => pictureOf(l.title) === i.picture)), text = outingMessage(outing, { total: sum.total, unknown: sum.unknown, each }, vnd);
  // Sang trang Chia tiền: giá đã nhập thành từng món; đang chia dở một hóa đơn khác thì hỏi trước khi thay.
  const move = () => { const names = Array.from({ length: people }, (_, i) => i ? `Người ${i + 1}` : 'Bạn'); if (onSave({ ...finance, bill: { names, method: 'equal', weights: names.map(() => '1'), paid: names.map(() => ''), discount: '', fee: '', lines: lines.map(l => ({ ...l, id: uid(), people: names.map((_, i) => String(i)) })) } }, `Đã đưa ${lines.length} khoản sang Chia tiền.`, true)) onOpen('bill'); };
  const toBill = () => { if (!lines.length) { notify('Ghi ít nhất một khoản trước đã.'); return; } if (people > 30) { notify('Hóa đơn chia được tối đa 30 người. Bớt số người rồi thử lại.'); return; } if (finance.bill.lines.length) setAsking(true); else move(); };

  return <WalletPage name="outing">
    <PageHero hue="yellow" label="Dự tính đi chơi" picture="friends" tag={<HeroTag Icon={MapPinned}>Dự tính đi chơi</HeroTag>} lead={<>Cả nhóm cần{sum.total > 0 && eye}</>} value={sum.total > 0 ? big : <button type="button" className="wh-enter" onClick={() => add()}>Thêm chi phí<Plus aria-hidden="true" /></button>} size={sum.total > 0 ? sized(big) : undefined}
      sub={sum.unknown ? <>Còn <b>{sum.unknown} khoản</b> chưa có giá</> : buffer && known ? <>Gồm dự phòng <b>{brief(buffer)}</b></> : lines.length ? `${lines.length} khoản đã có giá` : 'Ghi vé, ăn uống, đi lại trước khi hẹn'}>
      <div className="wq-result"><p aria-live="polite"><span>Mỗi người khoảng</span><b data-size={sized(share, 11, 13)}><Sum>{share}</Sum></b></p>
        <Stepper label="Số người đi cùng" value={people} unit="người" less="Bớt một người" more="Thêm một người" onLess={people > 1 ? () => set({ people: people - 1 }) : null} onMore={people < 50 ? () => set({ people: people + 1 }) : null} /></div>
      <HeroSplit label="Tiền dự tính gồm" show={n => `${Math.round(n / sum.total * 100)}%`} parts={parts} />
      {sum.total > 0 && <div className="wq-do"><button type="button" data-main="" onClick={() => add()}><Plus size={18} strokeWidth={2.6} aria-hidden="true" />Chi phí</button><button type="button" onClick={toBill}><ReceiptText size={17} strokeWidth={2.4} aria-hidden="true" />Chia tiền thật</button></div>}
    </PageHero>
    {done}
    {asking && <section className="wh-card" role="alertdialog" aria-labelledby="wq-swap"><div className="wh-head"><h3 className="wh-title" id="wq-swap">Thay hóa đơn đang chia?</h3></div><p className="wq-note">Trang Chia tiền đang có {finance.bill.lines.length} món. Đưa dự tính sang thì {finance.bill.lines.length} món ấy được thay bằng {lines.length} khoản ở đây.</p>
      <div className="wq-do"><button type="button" data-main="" onClick={move}>Thay và mở Chia tiền</button><button type="button" onClick={() => setAsking(false)}>Thôi</button></div></section>}

    <section className="wh-card" aria-labelledby="wq-costs"><div className="wh-head"><h3 className="wh-title" id="wq-costs">Các khoản{lines.length > 1 && <small>{lines.length} khoản</small>}</h3>{lines.length > 0 && <button type="button" className="wh-new" onClick={() => add()}><Plus size={16} aria-hidden="true" />Khoản</button>}</div>
      {lines.length > 0 && <ul className="wq-rows">{lines.map(l => { const value = readAmount(l.amount); return <li key={l.id}><button type="button" className="wq-row" aria-label={`Sửa ${l.title || 'khoản chưa đặt tên'}`} onClick={() => onEdit({ ...l })}><RowInside picture={pictureOf(l.title)} tone="yellow" title={upperFirst(l.title) || 'Khoản chưa đặt tên'} detail={value === null ? 'Chạm để nhập giá' : value ? `Mỗi người ${brief(Math.ceil(value / people))}` : 'Miễn phí'} value={value === null ? 'Chưa có giá' : <Sum>{amount(value)}</Sum>} soft={value === null} /></button></li>; })}</ul>}
      {lines.length < 4 && ideas.length > 0 && <IdeaTiles label="Khoản hay có trong một buổi đi chơi" items={ideas.slice(0, lines.length ? 2 : 4)} onPick={i => add(i.title)} />}
      <div className="wq-sums"><MoneyLine label="Dự phòng" value={outing.buffer} sign="+" hidden={hidden} onChange={next => set({ buffer: next })} />
        {known > 0 && <div className="wq-picks" role="group" aria-label="Dự phòng theo phần trăm các khoản">{[5, 10, 15].map(p => { const plus = String(Math.round(known * p / 100 / 1000) * 1000), on = outing.buffer === plus; return <button type="button" key={p} aria-pressed={on} onClick={() => set({ buffer: on ? '' : plus })}>+{p}%<em>{brief(Number(plus))}</em></button>; })}</div>}
        <p className="wq-grand"><span>Tổng dự tính</span><b><Sum>{big}</Sum></b></p></div>
      <p className="wq-note">{sum.unknown ? 'Tổng chỉ gồm khoản đã có giá. ' : ''}Chia đều để tham khảo, khoản lẻ làm tròn lên.</p></section>

    {sum.total > 0 && <section className="wh-card" aria-labelledby="wq-send"><div className="wh-head"><h3 className="wh-title" id="wq-send">Tin nhắn cho nhóm</h3></div><p className="wq-bubble">{hidden ? outingMessage(outing, { total: sum.total, unknown: sum.unknown, each }, () => '••••') : text}</p><TextCopy file="di-choi" text={text} notify={notify} bare /></section>}

    <section className="wh-card wq-tips" aria-labelledby="wq-next"><div className="wh-head"><h3 className="wh-title" id="wq-next">Làm tiếp</h3></div>
      <ul><li><WayRow picture="bill" tone="yellow" title="Đi về rồi, chia theo giá thật" text="Đưa các khoản sang trang Chia tiền" onClick={toBill} /></li><li><WayRow picture="friends" tone="mint" title="Đi nhiều ngày, nhiều người trả" text="Chia tiền nhóm: cộng dồn ai nợ ai" onClick={() => onOpen('group')} /></li><li><WayRow picture="trip" tone="sky" title="Để dành cho chuyến xa" text="Sự kiện: ngân sách, tiền để dành, việc cần làm" onClick={() => onOpen('event')} /></li></ul></section>
    {tips}
  </WalletPage>;
}
