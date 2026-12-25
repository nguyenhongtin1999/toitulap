// Mẫu panel 183 "Cột hôm nay": khoản đang nhập là một cột trong biểu đồ, kéo lên xuống để chỉnh số tiền và so ngay với các ngày khác.
import { useRef, useState, type CSSProperties, type KeyboardEvent } from "react";
import { ChevronsUpDown } from "lucide-react";
import { Art, BillEntry, Choices, DayButton, QuickAdd, RepeatButton, SetHead, SpendEntry, billOf, brief, capped, dayAt, large, money, pageName, pickIdea, range, spendOf, useDrag, type BillProps, type PagesProps, type PanelTone, type SpendProps } from "./panel-kit";
import "../app/panel-columns.css";

/** Chiều cao của cột cao nhất, và phần chữ dưới chân cột. */
const TALL = 196, FOOT = 34;
/** Số càng lớn thì mỗi nấc kéo càng dài: 1 nghìn, 5 nghìn, rồi 50 nghìn. */
const stepOf = (value: number) => value < 200_000 ? 1_000 : value < 1_000_000 ? 5_000 : 50_000;
const tall = (height: number) => ({ height: `${height.toFixed(1)}px` }) as CSSProperties;
type PullProps = { amount: number; tone: PanelTone; art: string; size: number; label: string; note?: number; height: number; most: number; toHeight: (part: number) => number; toPart: (height: number) => number; onHold: (most: number) => void; onAmount: (amount: number) => void };
/** Cột kéo được. most: số tiền ứng với cột cao nhất, giữ nguyên trong lúc kéo để thang đo không chạy theo tay. */
function Pull({ amount, tone, art, size, label, note, height, most, toHeight, toPart, onHold, onAmount }: PullProps) {
  const from = useRef({ high: 0, most: 1 });
  const settle = (value: number) => { const step = stepOf(value); return capped(Math.round(value / step) * step); };
  const drag = useDrag({ onStart: () => { from.current = { high: toHeight(amount / most), most }; onHold(most); }, onMove: (_, dy) => onAmount(settle(toPart(Math.max(0, from.current.high - dy / TALL)) * from.current.most)), onEnd: () => onHold(0) });
  const onKeyDown = (event: KeyboardEvent) => { const way = event.key === "ArrowUp" || event.key === "ArrowRight" ? 1 : event.key === "ArrowDown" || event.key === "ArrowLeft" ? -1 : 0; if (!way) return; event.preventDefault(); onAmount(settle(amount + way * stepOf(amount))); };
  return <div className="pnl-column pnl-today" data-tone={tone} role="slider" tabIndex={0} aria-label="Kéo để chỉnh số tiền" aria-orientation="vertical" aria-valuemin={0} aria-valuemax={999_999_999} aria-valuenow={amount} aria-valuetext={`${money(amount)} đồng`} onKeyDown={onKeyDown} {...drag}>
    <span className="pnl-num">{brief(amount)}</span><Art src={art} width={size} height={Math.round(size * .94)}/><i style={tall(height)}><ChevronsUpDown size={20} strokeWidth={2.8} aria-hidden="true"/></i><b>{label}{note ? <small>{note}</small> : null}</b></div>;
}

export function ColumnsSpend({ data, value, onChange, onSave, onClose }: SpendProps) {
  const { words, list, category } = spendOf(data, value), [held, setHeld] = useState(0), { amount } = value;
  const most = held || Math.max(330_000, amount * 1.12, ...data.week.map(day => day.amount * 1.03)), mean = data.week.reduce((sum, day) => sum + day.amount, 0) / Math.max(1, data.week.length), add = (next: number) => onChange({ amount: next });
  return <section className="pnl pnl-set pnl183" aria-label={words.title}><SetHead title="Hôm nay so với tuần này" note={<><i className="pnl-dash"/>Trung bình mỗi ngày {money(Math.round(mean / 1000) * 1000)} ₫</>} onClose={onClose}/>
    <div className="pnl-chart"><p className="pnl-mean" style={{ bottom: `${(FOOT + Math.min(1, mean / most) * TALL).toFixed(1)}px` }}/>
      {data.week.map(day => { const { short, long, date } = dayAt(data.today, day.offset); return <div key={day.offset} className={`pnl-column${day.amount ? "" : " pnl-empty"}`} data-tone="violet" role="img" aria-label={`${long} ${date}, ${day.amount ? `${money(day.amount)} đồng` : "chưa ghi khoản nào"}`}>{day.amount ? <><span className="pnl-num">{brief(day.amount)}</span><Art src={day.art} width={32} height={30}/><i style={tall(Math.max(7, day.amount / most * TALL))}/></> : <i/>}<b>{short}</b></div>; })}
      <Pull amount={amount} tone={category.tone} art={large(category)} size={66} label="Nay" height={Math.max(9, Math.min(1.1, amount / most) * TALL)} most={most} toHeight={part => part} toPart={high => high} onHold={setHeld} onAmount={add}/></div>
    <SpendEntry data={data} value={value} onChange={onChange}/><QuickAdd value={amount} onChange={add}/><Choices items={list} picked={category} width={34} height={32} onPick={({ id }) => onChange({ category: id })}/>
    <div className="pnl-foot"><DayButton data={data} value={value} onChange={onChange}/><button type="button" className="pnl-save" onClick={() => onSave()}>{words.save}</button></div>
  </section>;
}

export function ColumnsBill({ data, value, onChange, onSave, onClose }: BillProps) {
  const { words, income, list, idea, due, sum } = billOf(data, value), [held, setHeld] = useState(0), { amount } = value, here = Math.min(6, value.offset);
  const days = range(0, 6).map(offset => { const items = due.filter(item => item.offset === offset); return { ...dayAt(data.today, offset), item: items[0], amount: items.reduce((all, item) => all + item.amount, 0) }; });
  // Tiền nhà và tiền nước cách nhau mấy chục lần, nên chiều cao tính theo căn bậc hai để cột nhỏ vẫn nhìn được.
  const most = held || Math.max(3_300_000, amount * 1.1, ...days.map(day => day.amount)), high = (part: number) => Math.min(1.08, Math.sqrt(part)), add = (next: number) => onChange({ amount: next });
  return <section className="pnl pnl-set pnl183" aria-label={words.next}><SetHead title="Bảy ngày tới" note={income ? `Sắp nhận ${money(amount)} ₫` : `Cần trả ${money(sum)} ₫`} onClose={onClose}/>
    <div className="pnl-chart">{days.map(({ offset, short, long, date, day, item, amount: owed }) => offset === here
      ? <Pull key="pull" amount={amount} tone={idea.tone} art={idea.art} size={58} label={offset ? short : "Nay"} note={day} height={Math.max(9, high(amount / most) * TALL)} most={most} toHeight={part => Math.sqrt(part)} toPart={at => at ** 2} onHold={setHeld} onAmount={add}/>
      : <button key={offset} type="button" className={`pnl-column${item ? "" : " pnl-empty"}`} data-tone={item?.tone} aria-label={`${long} ${date}${item ? `, ${item.name} ${money(owed)} đồng` : ""}`} onClick={() => onChange({ offset })}>{item ? <><span className="pnl-num" data-late={item.late || undefined}>{brief(owed)}</span><Art src={item.art} width={38} height={36}/><i style={tall(high(owed / most) * TALL)}/></> : <i/>}<b>{offset ? short : "Nay"}<small>{day}</small></b></button>)}</div>
    <BillEntry data={data} value={value} onChange={onChange}/><QuickAdd value={amount} onChange={add}/><Choices items={list} picked={idea} width={34} height={32} onPick={item => onChange(pickIdea(item))}/>
    <div className="pnl-foot"><RepeatButton value={value} onChange={onChange}/><button type="button" className="pnl-save" onClick={onSave}>{words.keep}</button></div>
  </section>;
}

export function ColumnsPages({ data: { groups }, page, onPage, onClose }: PagesProps) {
  const rows = groups.flatMap(({ tone, pages }) => pages.map(item => ({ tone, item, opens: item.opens ?? 0 }))).sort((a, b) => b.opens - a.opens), most = Math.max(1, rows[0]?.opens ?? 1);
  return <section className="pnl pnl-set pnl183" aria-label="Chuyển trang"><SetHead title="Chuyển trang" note="Trang hay mở nằm trên cùng" onClose={onClose}/>
    <div className="pnl-scroll pnl-rows">{rows.map(({ tone, item, opens }) => <button key={item.id} type="button" data-tone={tone} aria-current={item.id === page ? "page" : undefined} onClick={() => onPage(item.id)}><i style={{ width: `${(46 + (opens / most) ** 1.15 * 54).toFixed(1)}%` }}/><Art src={item.art} width={46} height={43}/><span>{pageName(item)}<small>{item.note}</small></span><b>{opens} lần</b></button>)}</div>
  </section>;
}
