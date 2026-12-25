// Mẫu panel 160 "Biên lai": tờ giấy in ra từ mép trên, mỗi dòng một thông tin, tổng tiền in to ở cuối. Dòng có số nền xanh là chạm để sửa.
import { Fragment, useState, type CSSProperties, type ReactNode } from "react";
import { Plus, Search } from "lucide-react";
import { Amount, Art, Choices, Close, DayStrip, QuickAdd, billOf, large, money, pageName, pickIdea, range, spendOf, type BillProps, type PagesProps, type SpendProps } from "./panel-kit";
import "../app/panel-receipt.css";

/** Logo in ở đầu tờ giấy, bản cho giấy sáng và giấy tối; tệp kiểu chọn bản theo giao diện. */
const LOGO = { "--logo": "url(/toi-tu-lap-header-logo.webp)", "--logo-dark": "url(/toi-tu-lap-header-logo-dark.webp)" } as CSSProperties;
const Head = ({ title, stamp, onClose }: { title: string; stamp: string; onClose: () => void }) => <><div className="pnl-head"><span className="pnl-logo" style={LOGO} role="img" aria-label="Tôi Tự Lập"/><Close size={19} onClose={onClose}/></div><h3>{title}</h3><p className="pnl-stamp">{stamp}</p></>;
/** Một dòng trên biên lai: tên, hàng chấm, giá trị. Có onPress thì bấm được. */
function Line({ label, value, small, open, onPress }: { label: string; value: string; small?: boolean; open?: boolean; onPress?: () => void }) {
  const inside = <><span>{label}</span><i/><b>{value}</b></>;
  return onPress ? <button type="button" className="pnl-line" aria-expanded={open} onClick={onPress}>{inside}</button> : <div className={small ? "pnl-line pnl-small" : "pnl-line"}>{inside}</div>;
}
const Total = ({ label, value, onChange }: { label: string; value: number; onChange: (value: number) => void }) => <div className="pnl-total"><p>{label}</p><Amount tight value={value} onChange={onChange}/></div>;
/** Bề rộng các vạch mã ở cuối tờ giấy, chỉ để trang trí: một vạch đen lại một khoảng trắng. */
const BARS = [3, 1, 2, 1, 4, 1, 1, 3, 2, 1, 1, 2, 4, 1, 2, 1, 3, 1, 1, 2, 1, 4, 1, 3, 1, 2, 2, 1, 3, 1, 1, 4, 1, 2, 1, 3, 2, 1, 1, 2, 3, 1, 4, 1, 2, 1];
const Paper = ({ label, children, foot }: { label: string; children: ReactNode; foot: ReactNode }) => <section className="pnl pnl160" aria-label={label}><div className="pnl-slot"/><div className="pnl-paper">{children}</div><div className="pnl-foot">{foot}</div></section>;

export function ReceiptSpend({ data, value, onChange, onSave, onClose }: SpendProps) {
  const { words, list, category, pay, nextPay, day, month, total, limit, after } = spendOf(data, value), [open, setOpen] = useState<"" | "list" | "day">(""), add = (amount: number) => onChange({ amount });
  const toggle = (next: "list" | "day") => setOpen(open === next ? "" : next);
  return <Paper label={words.title} foot={<><button type="button" className="pnl-again" onClick={() => onSave(true)}><Plus size={20} strokeWidth={2.6} aria-hidden="true"/>Ghi tiếp</button><button type="button" className="pnl-save" onClick={() => onSave()}>{words.save}</button></>}>
    <Head title={words.item} stamp={`${day.long} ${day.date}/${day.year}${data.clock && value.offset === 0 ? `, ${data.clock}` : ""}`} onClose={onClose}/>
    {open !== "list" && <div className="pnl-item"><span><Art src={large(category)} width={70} height={66}/></span><label><small>{words.what}</small><input value={value.name} placeholder={words.hint} onChange={event => onChange({ name: event.target.value })}/></label></div>}
    <Line label={words.list} value={category.name} open={open === "list"} onPress={() => toggle("list")}/>{open === "list" && <Choices items={list} picked={category} width={38} height={35} className="pnl-grid" strip={false} onPick={({ id }) => { onChange({ category: id }); setOpen(""); }}/>}
    <Line label="Ngày" value={day.name} open={open === "day"} onPress={() => toggle("day")}/>{open === "day" && <DayStrip plain today={data.today} days={range(-6, 0)} picked={value.offset} onPick={offset => { onChange({ offset }); setOpen(""); }}/>}
    <Line label={words.pay} value={pay.name} onPress={() => onChange({ pay: nextPay })}/><hr/><Total label="Tổng" value={value.amount} onChange={add}/>{!open && <QuickAdd value={value.amount} onChange={add}/>}<hr/>
    <Line small label={`Đã ${words.done} tháng ${month}`} value={money(total + value.amount)}/>
    {limit ? <Line small label={after < 0 ? `Vượt hạn mức ${category.name}` : `Hạn mức ${category.name} còn`} value={money(Math.abs(after))}/> : <Line small label={`${category.name} tháng ${month}`} value={money(category.total + value.amount)}/>}
    {!open && <div className="pnl-bars" aria-hidden="true">{BARS.map((flex, index) => <i key={index} style={{ flex }}/>)}</div>}
  </Paper>;
}

export function ReceiptBill({ data, value, onChange, onSave, onClose }: BillProps) {
  const { words, list, idea, day, left, after } = billOf(data, value), [open, setOpen] = useState(false), add = (amount: number) => onChange({ amount });
  return <Paper label={words.next} foot={<button type="button" className="pnl-save" onClick={onSave}>{words.keep}</button>}>
    <Head title={words.slip} stamp={`Đến hạn ${day.long} ${day.date}, ${day.wait}`} onClose={onClose}/>
    {!open && <div className="pnl-item"><span><Art src={large(idea)} width={66} height={68}/></span><label><small>Tên khoản</small><input value={value.name} onChange={event => onChange({ name: event.target.value })}/></label></div>}
    <Line label="Khoản" value={idea.name} open={open} onPress={() => setOpen(!open)}/>{open && <Choices items={list.slice(0, 6)} picked={idea} width={38} height={35} className="pnl-grid" strip={false} onPick={item => { onChange(pickIdea(item)); setOpen(false); }}/>}
    <DayStrip plain today={data.today} days={range(0, 6)} picked={value.offset} onPick={offset => onChange({ offset })}/><Line label="Lặp lại" value={value.monthly ? "Mỗi tháng" : "Một lần"} onPress={() => onChange({ monthly: !value.monthly })}/>
    <hr/><Total label="Dự kiến" value={value.amount} onChange={add}/>{!open && <QuickAdd value={value.amount} onChange={add}/>}<hr/>
    <Line small label={`${day.name} đang tính còn`} value={money(left)}/><Line small label={`${words.paid} còn`} value={money(after)}/>
  </Paper>;
}

export function ReceiptPages({ data: { place, groups }, page, onPage, onClose, onSearch }: PagesProps) {
  return <Paper label="Chuyển trang" foot={<button type="button" className="pnl-save" onClick={onSearch}><Search size={20} strokeWidth={2.6} aria-hidden="true"/>Tìm trong {place}</button>}>
    <Head title={`Các trang trong ${place}`} stamp={`${groups.reduce((sum, { pages }) => sum + pages.length, 0)} trang, chạm một dòng để mở`} onClose={onClose}/>
    <div className="pnl-scroll pnl-list">{groups.map(({ name, pages }) => <Fragment key={name}><p className="pnl-group">{name}</p>{pages.map(item => <button key={item.id} type="button" className="pnl-line pnl-page" aria-current={item.id === page ? "page" : undefined} onClick={() => onPage(item.id)}><em><Art src={item.art} width={27} height={25}/></em><span>{pages.length > 4 ? pageName(item) : item.name}</span><i/><b>{item.brief ?? item.note}</b></button>)}</Fragment>)}</div>
  </Paper>;
}
