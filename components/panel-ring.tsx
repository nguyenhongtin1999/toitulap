// Mẫu panel 172 "Vòng hạn mức": các lựa chọn xoay quanh một vòng, món đang chọn luôn ở trên cùng, giữa vòng là số tiền. Vuốt ngang trên vòng để đổi.
import { useRef, useState, type ReactNode } from "react";
import { CalendarDays, Repeat } from "lucide-react";
import { Amount, Art, Choices, Close, QuickAdd, billOf, brief, dayAt, large, money, pageName, pickIdea, range, spendOf, useDrag, type BillProps, type PagesProps, type PanelTone, type SpendProps } from "./panel-kit";
import "../app/panel-ring.css";

/** Khung vẽ, tâm, bán kính của vòng và khoảng cách từ tâm tới các món. */
const BOX = 386, MIDDLE = BOX / 2, RADIUS = 107, AWAY = 152, STEP = 46;
/** Vị trí đang đứng trên cùng, cộng dồn qua nhiều vòng để lúc nào cũng xoay theo đường ngắn nhất. */
function useTurn(index: number, count: number) {
  const [turn, setTurn] = useState(index), ahead = ((index - turn) % count + count) % count, step = ahead > count / 2 ? ahead - count : ahead;
  if (step) setTurn(turn + step);
  return turn + step;
}
/** Một cung của vòng, từ from tới to, tính theo phần của cả vòng. */
const Arc = ({ from, to, color }: { from: number; to: number; color: string }) => to - from < .004 ? null : <circle cx={MIDDLE} cy={MIDDLE} r={RADIUS} fill="none" stroke={color} strokeWidth="18" strokeLinecap="round" pathLength={1000} strokeDasharray={`${((to - from) * 1000).toFixed(1)} 1000`} transform={`rotate(${(from * 360).toFixed(2)} ${MIDDLE} ${MIDDLE})`}/>;
type Spot = { id: string; name: string; label: ReactNode; tone?: PanelTone; art?: string; plain?: string; late?: boolean; on?: boolean; here?: boolean; onPick: () => void };
function Spots({ spots, turn, size = 46 }: { spots: readonly Spot[]; turn: number; size?: number }) {
  return spots.map(({ id, name, label, tone, art, plain, late, on, here, onPick }, index) => {
    const angle = (index - turn) * 360 / spots.length, above = -Math.cos(angle * Math.PI / 180) < -.02;
    return <button key={id} type="button" className={`pnl-spot${above ? " pnl-above" : ""}${size > 46 ? " pnl-big" : ""}${size > 62 ? " pnl-four" : ""}`} data-tone={tone} aria-label={name} aria-pressed={on} aria-current={here ? "page" : undefined} style={{ transform: `rotate(${angle}deg) translateY(-${AWAY}px) rotate(${-angle}deg)` }} onClick={onPick}><em>{art ? <Art src={art} width={size} height={Math.round(size * .95)}/> : <b>{plain}</b>}</em><span data-late={late || undefined}>{label}</span></button>;
  });
}
const Ring = ({ part, arcs, onTurn, children }: { part?: string; arcs: ReactNode; onTurn?: (step: 1 | -1) => void; children: ReactNode }) => {
  const passed = useRef(0), drag = useDrag({ onStart: () => { passed.current = 0; }, onMove: dx => { const step = Math.trunc(-dx / STEP); if (step === passed.current) return; onTurn?.(step > passed.current ? 1 : -1); passed.current = step; } });
  return <div className="pnl-ring" data-part={part} {...(onTurn ? drag : null)}><svg viewBox={`0 0 ${BOX} ${BOX}`} aria-hidden="true"><circle className="pnl-disc" cx={MIDDLE} cy={MIDDLE} r="93"/>{arcs}</svg>{children}</div>;
};
const Head = ({ title, note, onClose }: { title: string; note: string; onClose: () => void }) => <div className="pnl-head"><h3>{title}<small>{note}</small></h3><Close onClose={onClose}/></div>;
/** Vòng hở ở trên cùng để nhường chỗ cho món đang chọn. */
const OPEN = .075, SPAN = .85;

export function RingSpend({ data, value, onChange, onSave, onClose }: SpendProps) {
  const { words, income, list, category, pay, nextPay, day, limit, after, total } = spendOf(data, value), index = list.indexOf(category), turn = useTurn(index, list.length), add = (amount: number) => onChange({ amount });
  const whole = limit || total || 1, had = Math.min(1, category.total / whole), now = Math.min(1, (category.total + value.amount) / whole);
  return <section className="pnl pnl172" data-tone={category.tone} aria-label={words.title}><Head title={words.title} note={income ? "Vuốt vòng để đổi nguồn thu" : "Vuốt vòng để đổi danh mục"} onClose={onClose}/>
    <Ring arcs={<g transform={`rotate(-90 ${MIDDLE} ${MIDDLE})`}><Arc from={OPEN} to={OPEN + SPAN} color="var(--pnl-fill-2)"/><Arc from={OPEN} to={OPEN + SPAN * now} color="var(--pnl-blue)"/><Arc from={OPEN} to={OPEN + SPAN * had} color="var(--pnl-tone)"/></g>} onTurn={step => onChange({ category: list[(index + step + list.length) % list.length].id })}>
      <Spots turn={turn} spots={list.map(item => ({ id: item.id, name: item.name, label: item.name, tone: item.tone, art: item.art, on: item === category, onPick: () => onChange({ category: item.id }) }))}/>
      <div className="pnl-center"><input value={value.name} placeholder={`${words.what}?`} aria-label={words.what} onChange={event => onChange({ name: event.target.value })}/><Amount tight value={value.amount} onChange={add}/><p>{limit ? after < 0 ? "Vượt hạn mức" : "Ghi xong còn" : `Tháng này ${words.done}`}<b>{money(limit ? Math.abs(after) : category.total + value.amount)} ₫</b></p></div></Ring>
    <QuickAdd value={value.amount} onChange={add}/>
    <div className="pnl-foot"><button type="button" className="pnl-side" onClick={() => onChange({ offset: value.offset === 0 ? -1 : 0 })}><CalendarDays size={20} strokeWidth={2.1} aria-hidden="true"/>{day.name}</button><button type="button" className="pnl-side" aria-label={`${words.pay} ${pay.name}, chạm để đổi`} onClick={() => onChange({ pay: nextPay })}><pay.Icon size={20} strokeWidth={2.1} aria-hidden="true"/>{pay.short}</button><button type="button" className="pnl-save" onClick={() => onSave()}>Lưu</button></div>
  </section>;
}

export function RingBill({ data, value, onChange, onSave, onClose }: BillProps) {
  const { words, list, idea, day, due, after, sum } = billOf(data, value), here = Math.min(6, value.offset), turn = useTurn(here, 7);
  const days = range(0, 6).map(offset => { const items = due.filter(item => item.offset === offset); return { ...dayAt(data.today, offset), item: items[0], amount: items.reduce((all, item) => all + item.amount, 0) }; });
  return <section className="pnl pnl172" data-tone={idea.tone} aria-label={words.next}><Head title="Bảy ngày tới" note={`Cần trả ${money(sum)} ₫`} onClose={onClose}/>
    <Ring part="bill" arcs={<g className="pnl-turn" style={{ transform: `rotate(${-90 - turn * 360 / 7}deg)` }}>{days.map(({ offset, item }) => <Arc key={offset} from={(offset - .5) / 7 + .024} to={(offset + .5) / 7 - .024} color={offset === here ? "var(--pnl-paper)" : item ? item.late ? "var(--late)" : "var(--soon)" : "var(--pnl-fill-2)"}/>)}</g>} onTurn={step => onChange({ offset: (here + step + 7) % 7 })}>
      <Spots turn={turn} spots={days.map(({ offset, short, long, date, day: number, item, amount }) => ({ id: String(offset), name: `${long} ${date}`, label: item ? <>{item.late ? "Trễ" : offset ? short : "Nay"}<small>{brief(amount)}</small></> : offset ? short : "Nay", tone: offset === here ? idea.tone : item ? item.late ? "late" : "yellow" : undefined, art: offset === here ? large(idea) : item?.art, plain: String(number), late: Boolean(item?.late), on: offset === here, onPick: () => onChange({ offset }) }))}/>
      <div className="pnl-center"><h4>{idea.name}</h4><Amount tight value={value.amount} onChange={amount => onChange({ amount })}/><p>{day.name}, {day.date}<b>Còn {money(after)} ₫</b></p></div></Ring>
    <Choices items={list} picked={idea} width={34} height={31} onPick={item => onChange(pickIdea(item))}/>
    <div className="pnl-foot"><button type="button" className="pnl-side" aria-pressed={value.monthly} onClick={() => onChange({ monthly: !value.monthly })}><Repeat size={20} strokeWidth={2.2} aria-hidden="true"/>{value.monthly ? "Mỗi tháng" : "Một lần"}</button><button type="button" className="pnl-save" onClick={onSave}>{words.keep}</button></div>
  </section>;
}

export function RingPages({ data: { groups }, page, onPage, onClose }: PagesProps) {
  const [at, setAt] = useState(() => Math.max(0, groups.findIndex(({ pages }) => pages.some(({ id }) => id === page)))), here = groups[at];
  return <section className="pnl pnl172" data-tone={here.tone} aria-label="Chuyển trang"><Head title="Chuyển trang" note="Chạm một nhóm để xem các trang" onClose={onClose}/>
    <Ring part="pages" arcs={<circle className="pnl-rim" cx={MIDDLE} cy={MIDDLE} r={RADIUS} fill="none" strokeWidth="18"/>}>
      <Spots key={here.name} turn={-.5} size={here.pages.length > 4 ? 56 : 70} spots={here.pages.map(item => ({ id: item.id, name: item.name, label: <>{pageName(item)}<small>{item.note}</small></>, tone: here.tone, art: item.art, here: item.id === page, onPick: () => onPage(item.id) }))}/>
      <div className="pnl-center pnl-plain"><h4>{here.name}</h4><p>{here.pages.length} trang</p></div></Ring>
    <div className="pnl-groups" role="group" aria-label="Nhóm trang">{groups.map(({ short, tone, pages }, index) => <button key={short} type="button" data-tone={tone} aria-pressed={index === at} onClick={() => setAt(index)}><Art src={pages[0].art} width={44} height={41}/><span>{short}</span></button>)}</div>
  </section>;
}
