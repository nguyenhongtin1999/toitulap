// Mẫu panel 171 "Vuốt thẻ": mỗi khoản là một thẻ lớn, vuốt phải để ghi, vuốt trái để bỏ qua. Panel không có nền riêng nên lớp phủ phía sau cần tối và mờ hơn thường.
import { useEffect, useRef, useState } from "react";
import { Check, Minus, Pencil, Plus, X } from "lucide-react";
import { Art, Close, Dong, capped, dayAt, large, longOf, money, spendOf, useDrag, type BillProps, type PagesProps, type PanelTone, type SpendProps } from "./panel-kit";
import "../app/panel-swipe.css";

const Head = ({ title, note, onClose }: { title: string; note: string; onClose: () => void }) => <div className="pnl-head"><h3>{title}<small>{note}</small></h3><Close size={21} onClose={onClose}/></div>;
/** Ba thẻ nhìn thấy: thẻ trên cùng thẳng, hai thẻ sau lệch hai bên. */
const POSES = ["none", "translate(9px,17px) rotate(4.5deg) scale(.965)", "translate(-10px,22px) rotate(-5deg) scale(.945)"];
/** Kéo quá bấy nhiêu thì thẻ bay đi. */
const ENOUGH = 90;
type Item = { key: string; name: string; note: string; hint: string; amount: number; tone: PanelTone; art: string; tag?: { late: boolean; lines: readonly [string, string] } };
type DeckProps = { items: readonly Item[]; no: string; yes: string; done: string; onYes: (key: string, amount: number) => void; onEdit?: () => void };
function Deck({ items, no, yes, done, onYes, onEdit }: DeckProps) {
  const [passed, setPassed] = useState<readonly string[]>([]), [fly, setFly] = useState<0 | 1 | -1>(0), [pull, setPull] = useState<number | null>(null), [changed, setChanged] = useState<Record<string, number>>({}), timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);
  // Thẻ đã xem thì xếp xuống cuối, nên hết lượt lại gặp lại; nơi dùng bỏ khoản đã trả khỏi danh sách thì thẻ đó mất hẳn.
  const queue = [...items.filter(({ key }) => !passed.includes(key)), ...passed.flatMap(key => items.filter(item => item.key === key))], [first] = queue;
  const amountOf = (item: Item) => changed[item.key] ?? item.amount;
  const decide = (way: 1 | -1) => {
    if (fly || !first) return;
    setPull(null); setFly(way);
    timer.current = setTimeout(() => { setFly(0); setPassed(keys => [...keys.filter(key => key !== first.key), first.key]); if (way > 0) onYes(first.key, amountOf(first)); }, 240);
  };
  const drag = useDrag({ onMove: dx => { if (!fly) setPull(dx); }, onEnd: dx => { setPull(null); if (Math.abs(dx) > ENOUGH) decide(dx > 0 ? 1 : -1); } });
  const nudge = (step: number) => setChanged(all => ({ ...all, [first.key]: Math.max(1000, capped(amountOf(first) + step)) }));
  if (!first) return <p className="pnl-empty">Không còn khoản nào cần xem.</p>;
  return <><div className="pnl-deck">{queue.slice(0, 3).map((item, place) => ({ item, place })).sort((a, b) => items.indexOf(a.item) - items.indexOf(b.item)).map(({ item, place }) => {
    const top = !place, transform = top && pull !== null ? `translateX(${pull}px) rotate(${pull / 22}deg)` : top && fly ? `translateX(${fly * 470}px) rotate(${fly * 22}deg)` : POSES[place];
    return <div key={item.key} className="pnl-card" data-tone={item.tone} data-held={top && pull !== null || undefined} inert={!top} style={{ transform, zIndex: 9 - place, opacity: top && fly ? .1 : undefined }} {...(top ? drag : null)}>
      <div className="pnl-picture"><Art src={item.art} width={206} height={190}/>{item.tag && <span className="pnl-tag" data-late={item.tag.late || undefined}><b>{item.tag.lines[0]}</b><b>{item.tag.lines[1]}</b></span>}</div>
      <h4>{item.name}</h4><p>{item.note}</p><strong className="pnl-num" data-long={longOf(amountOf(item)) || undefined}>{money(amountOf(item))} <Dong/></strong>
      {top && <div className="pnl-steps"><button type="button" aria-label="Bớt 5 nghìn" onClick={() => nudge(-5000)}><Minus size={20} strokeWidth={2.8} aria-hidden="true"/></button><span>{item.hint}</span><button type="button" aria-label="Thêm 5 nghìn" onClick={() => nudge(5000)}><Plus size={20} strokeWidth={2.8} aria-hidden="true"/></button></div>}
    </div>;
  })}<span className="pnl-verdict" data-no={pull !== null && pull < 0 || undefined} style={{ opacity: Math.min(1, Math.abs(pull ?? 0) / ENOUGH) }} aria-hidden="true">{pull !== null && pull < 0 ? no : done}</span></div>
    <div className="pnl-choose"><div><button type="button" className="pnl-no" aria-label={no} onClick={() => decide(-1)}><X size={30} strokeWidth={2.7} aria-hidden="true"/></button><span aria-hidden="true">{no}</span></div><div><button type="button" className="pnl-edit" aria-label="Sửa" onClick={onEdit}><Pencil size={22} strokeWidth={2.4} aria-hidden="true"/></button><span aria-hidden="true">Sửa</span></div><div><button type="button" className="pnl-yes" aria-label={yes} onClick={() => decide(1)}><Check size={38} strokeWidth={3} aria-hidden="true"/></button><span aria-hidden="true">{yes}</span></div></div></>;
}

export function SwipeSpend({ data, value, onClose, onQuick, onEdit }: SpendProps) {
  const { words } = spendOf(data, value), items = data.often.map(({ name, category: id, amount, note }): Item => { const { category } = spendOf(data, { ...value, kind: "out", category: id }); return { key: name, name, note, amount, hint: `${category.name}, hôm nay`, tone: category.tone, art: large(category) }; });
  return <section className="pnl pnl171" aria-label={words.title}><Head title="Trưa nay có khoản này không?" note="Lấy từ những khoản bạn hay ghi" onClose={onClose}/><Deck items={items} no="Bỏ qua" yes="Ghi" done="Ghi" onEdit={onEdit} onYes={(name, amount) => { const item = data.often.find(one => one.name === name); if (item) onQuick?.({ ...item, amount }); }}/></section>;
}

export function SwipeBill({ data, onClose, onPaid, onEdit }: BillProps) {
  const items = data.due.map((item): Item => { const { name, date } = dayAt(data.today, item.offset); return { key: item.name, name: item.name, amount: item.amount, tone: item.tone, art: large(item), note: item.late ? "Quá hạn, trả sớm nhé" : "Sắp tới hạn", hint: "Số tiền khác thì chỉnh", tag: item.late ? { late: true, lines: ["Trễ", `${item.late} ngày`] } : { late: false, lines: [name, date] } }; });
  return <section className="pnl pnl171" aria-label="Khoản sắp đến hạn"><Head title="Khoản này trả chưa?" note={`Còn ${data.due.length} khoản sắp đến hạn`} onClose={onClose}/><Deck items={items} no="Để sau" yes="Đã trả" done="Đã trả" onEdit={onEdit} onYes={(name, amount) => { const item = data.due.find(one => one.name === name); if (item) onPaid?.({ ...item, amount }); }}/></section>;
}

/** Bốn thẻ nhóm xoè như cầm bài: trước mặt, bên phải, phía sau, bên trái. */
const FAN = [{ x: 0, y: 0, turn: 0, size: 1, layer: 9 }, { x: 101, y: -2, turn: 10, size: .82, layer: 6 }, { x: 0, y: -50, turn: 0, size: .8, layer: 3 }, { x: -101, y: -2, turn: -10, size: .82, layer: 6 }];
export function SwipePages({ data: { groups }, page, onPage, onClose }: PagesProps) {
  const [at, setAt] = useState(() => Math.max(0, groups.findIndex(({ pages }) => pages.some(({ id }) => id === page)))), here = groups[at];
  return <section className="pnl pnl171" data-part="pages" aria-label="Chuyển trang"><Head title="Mở nhóm nào?" note="Chạm thẻ để đưa lên trước" onClose={onClose}/>
    <div className="pnl-fan">{groups.map(({ name, tone, pages }, index) => { const away = (index - at + groups.length) % groups.length, side = away === 0 ? 0 : away === 1 ? 1 : away === groups.length - 1 ? 3 : 2, { x, y, turn, size, layer } = FAN[side];
      return <button key={name} type="button" className="pnl-leaf" data-tone={tone} data-side={side} aria-pressed={index === at} aria-label={`${name}, ${pages.length} trang`} style={{ zIndex: layer, transform: `translate(${x}px,${y}px) rotate(${turn}deg) scale(${size})` }} onClick={() => setAt(index)}><span><Art src={pages[0].art} width={118} height={110}/></span><b>{name}</b><small>{pages.length} trang</small></button>; })}</div>
    <div className="pnl-groups" role="group" aria-label="Nhóm trang">{groups.map(({ short }, index) => <button key={short} type="button" aria-pressed={index === at} onClick={() => setAt(index)}>{short}</button>)}</div>
    <div className="pnl-pages" data-tone={here.tone}>{here.pages.map(({ id, name, short, note, art }) => <button key={id} type="button" aria-current={id === page ? "page" : undefined} onClick={() => onPage(id)}><em><Art src={art} width={40} height={37}/></em><span>{short ?? name}<small>{note}</small></span></button>)}</div>
  </section>;
}
