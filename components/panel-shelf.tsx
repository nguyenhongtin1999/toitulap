// Mẫu panel 170 "Kệ đồ": hình 3D bày trên kệ, món được chọn đeo thẻ giá.
import type { CSSProperties, ReactNode } from "react";
import { CalendarDays, Repeat } from "lucide-react";
import { Amount, Art, Close, DayStrip, QuickAdd, billOf, brief, large, money, pageName, pickIdea, range, spendOf, upper, type BillProps, type PagesProps, type SpendProps } from "./panel-kit";
import "../app/panel-shelf.css";

const Head = ({ title, onClose }: { title: string; onClose: () => void }) => <div className="pnl-head"><h3>{title}</h3><Close onClose={onClose}/></div>;
/** Thẻ giá treo ở góc món đồ; từ một triệu trở lên thì viết gọn. */
const Price = ({ value }: { value: number }) => <span className="pnl-price"><svg viewBox="0 0 120 58" preserveAspectRatio="none" aria-hidden="true"><path d="M24 4H110Q116 4 116 10V48Q116 54 110 54H24Q20 54 17.5 51L4.5 33Q2.5 29 4.5 25L17.5 7Q20 4 24 4Z" fill="#ffd51e" stroke="#fff" strokeWidth="5" strokeLinejoin="round"/><circle cx="20" cy="29" r="5" fill="#fff"/></svg><b className="pnl-num">{value >= 1e6 ? brief(value) : money(value)}</b></span>;
type Thing = { id: string; name: string; art: string; onPick: () => void };
/** Chia các món thành từng kệ, mỗi kệ columns món; tên món in trên mặt kệ. pages: các món là trang để chuyển tới. */
function Shelves({ things, picked, columns, size, price, pages }: { things: readonly Thing[]; picked: string; columns: number; size: number; price?: number; pages?: boolean }) {
  return Array.from({ length: Math.ceil(things.length / columns) }, (_, row) => things.slice(row * columns, (row + 1) * columns)).map(row => <div key={row[0].id} className="pnl-shelf" style={{ "--cols": columns } as CSSProperties}>
    <div className="pnl-things">{row.map(({ id, name, art, onPick }) => <button key={id} type="button" aria-label={name} {...(pages ? { "aria-current": id === picked ? "page" as const : undefined } : { "aria-pressed": id === picked })} onClick={onPick}><Art src={art} width={size} height={size * .95}/>{id === picked && price ? <Price value={price}/> : null}</button>)}</div>
    <div className="pnl-board" aria-hidden="true">{row.map(({ id, name }) => <span key={id} data-on={id === picked || undefined}>{name}</span>)}</div>
  </div>);
}
const Counter = ({ label, value, onChange, children }: { label: ReactNode; value: number; onChange: (value: number) => void; children: ReactNode }) => <div className="pnl-counter"><div className="pnl-entry">{label}<Amount value={value} onChange={onChange}/></div><QuickAdd value={value} onChange={onChange}/>{children}</div>;

export function ShelfSpend({ data, value, onChange, onSave, onClose }: SpendProps) {
  const { words, income, list, category, day, slim } = spendOf(data, value);
  return <section className="pnl pnl170" aria-label={words.title}><Head title={income ? "Tiền từ đâu?" : "Chi cho món nào?"} onClose={onClose}/>
    <div className="pnl-shelves"><Shelves things={list.map(item => ({ id: item.id, name: item.name, art: item.tone === "violet" ? large(item) : item.art, onPick: () => onChange({ category: item.id }) }))} picked={category.id} columns={3} size={86} price={value.amount}/></div>
    <Counter value={value.amount} onChange={amount => onChange({ amount })} label={<label className="pnl-name"><input value={value.name} placeholder={`${words.what}?`} aria-label={words.what} onChange={event => onChange({ name: event.target.value })}/><small>{slim}</small></label>}>
      <div className="pnl-foot"><button type="button" className="pnl-side" onClick={() => onChange({ offset: value.offset === 0 ? -1 : 0 })}><CalendarDays size={20} strokeWidth={2.1} aria-hidden="true"/>{day.name}</button><button type="button" className="pnl-save" onClick={() => onSave()}>{words.save}</button></div></Counter>
  </section>;
}

export function ShelfBill({ data, value, onChange, onSave, onClose }: BillProps) {
  const { words, income, list, idea, day } = billOf(data, value);
  return <section className="pnl pnl170" data-part="bill" aria-label={words.next}><Head title={income ? "Sắp nhận khoản nào?" : "Sắp trả khoản nào?"} onClose={onClose}/>
    <div className="pnl-shelves"><Shelves things={list.slice(0, 6).map(item => ({ id: item.name, name: item.name, art: large(item), onPick: () => onChange(pickIdea(item)) }))} picked={idea.name} columns={3} size={90} price={value.amount}/></div>
    <Counter value={value.amount} onChange={amount => onChange({ amount })} label={<p className="pnl-name"><b>{idea.name}</b><small>{value.offset ? upper(day.wait) : income ? "Nhận hôm nay" : "Trả hôm nay"}</small></p>}>
      <DayStrip today={data.today} days={range(0, 6)} picked={value.offset} onPick={offset => onChange({ offset })}/>
      <div className="pnl-foot"><button type="button" className="pnl-side" aria-pressed={value.monthly} onClick={() => onChange({ monthly: !value.monthly })}><Repeat size={20} strokeWidth={2.2} aria-hidden="true"/>{value.monthly ? "Mỗi tháng" : "Một lần"}</button><button type="button" className="pnl-save" onClick={onSave}>Lưu</button></div></Counter>
  </section>;
}

export function ShelfPages({ data: { groups }, page, onPage, onClose }: PagesProps) {
  return <section className="pnl pnl170" data-part="pages" aria-label="Chuyển trang"><Head title="Lấy trang nào?" onClose={onClose}/>
    <div className="pnl-scroll pnl-shelves">{groups.map(({ name, pages }) => { const wide = pages.length % 4 !== 0; return <div key={name} className="pnl-group"><p>{name}</p><Shelves things={pages.map(item => ({ id: item.id, name: pageName(item), art: item.art, onPick: () => onPage(item.id) }))} pages picked={page} columns={wide ? 3 : 4} size={wide ? 76 : 68}/></div>; })}</div>
  </section>;
}
