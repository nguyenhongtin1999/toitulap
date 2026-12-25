// Mẫu panel 156 "Tấm vé": cuống màu ghi số tiền, thân trắng ghi chi tiết như vé tàu, phần xé ở chân là nút lưu.
import { Fragment, useState } from "react";
import { ArrowDownLeft, ArrowUpRight, CalendarCheck, CalendarClock, Check, Map as MapIcon, Plus, Repeat, Search, type LucideIcon } from "lucide-react";
import { Amount, Art, Choices, Close, DayStrip, Dong, MAP_ART, QuickAdd, billOf, large, money, pickIdea, range, spendOf, type BillProps, type PagesProps, type SpendProps } from "./panel-kit";
import "../app/panel-ticket.css";

const Head = ({ tag, Icon, onClose }: { tag: string; Icon: LucideIcon; onClose: () => void }) => <div className="pnl-head"><span className="pnl-tag"><Icon size={17} strokeWidth={2.3} aria-hidden="true"/>{tag}</span><Close size={19} onClose={onClose}/></div>;
/** Một trong ba ô tóm tắt trên thân vé; ô đang mở thì dải lựa chọn của nó nằm ngay dưới. */
const Fact = ({ label, value, open, onOpen }: { label: string; value: string; open: boolean; onOpen: () => void }) => <button type="button" aria-pressed={open} onClick={onOpen}><span>{label}</span><b>{value}</b></button>;

export function TicketSpend({ data, value, onChange, onSave, onClose }: SpendProps) {
  const { words, income, list, category, pay, day, now } = spendOf(data, value), [open, setOpen] = useState<"list" | "day" | "pay">("list");
  const toggle = (next: "day" | "pay") => setOpen(open === next ? "list" : next), add = (amount: number) => onChange({ amount });
  return <section className="pnl pnl156" aria-label={words.title}>
    <div className="pnl-stub"><Head tag={words.title} Icon={income ? ArrowDownLeft : ArrowUpRight} onClose={onClose}/>
      <p className="pnl-lead">{words.for} {category.name}</p><Amount value={value.amount} onChange={add}/><p className="pnl-sub">{now}</p><QuickAdd value={value.amount} onChange={add}/></div>
    <Art className="pnl-thing" src={large(category)} width={138} height={131}/>
    <div className="pnl-body"><label className="pnl-name"><span>{words.what}</span><input value={value.name} placeholder={words.hint} onChange={event => onChange({ name: event.target.value })}/></label>
      <div className="pnl-facts"><Fact label={words.list} value={category.name} open={open === "list"} onOpen={() => setOpen("list")}/><Fact label={day.name} value={`${day.short} ${day.date}`} open={open === "day"} onOpen={() => toggle("day")}/><Fact label={words.pay} value={pay.name} open={open === "pay"} onOpen={() => toggle("pay")}/></div>
      {open === "list" ? <Choices items={list} picked={category} width={46} height={42} onPick={({ id }) => onChange({ category: id })}/>
        : open === "day" ? <DayStrip today={data.today} days={range(-6, 0)} picked={value.offset} onPick={offset => { onChange({ offset }); setOpen("list"); }}/>
        : <div className="pnl-pays">{data.pays.map(({ id, name, Icon }) => <button key={id} type="button" aria-pressed={id === pay.id} onClick={() => { onChange({ pay: id }); setOpen("list"); }}><Icon size={20} strokeWidth={2.1} aria-hidden="true"/><span>{name}</span></button>)}</div>}</div>
    <div className="pnl-tear"><button type="button" className="pnl-again" onClick={() => onSave(true)}><Plus size={20} strokeWidth={2.6} aria-hidden="true"/>Ghi tiếp</button><button type="button" className="pnl-save" onClick={() => onSave()}>{words.save}<Check size={22} strokeWidth={2.8} aria-hidden="true"/></button></div>
  </section>;
}

export function TicketBill({ data, value, onChange, onSave, onClose }: BillProps) {
  const { words, list, idea, day, left, after } = billOf(data, value), [open, setOpen] = useState<"day" | "list" | "repeat">("day");
  const toggle = (next: "list" | "repeat") => setOpen(open === next ? "day" : next), add = (amount: number) => onChange({ amount });
  return <section className="pnl pnl156" data-part="bill" aria-label={words.soon}>
    <div className="pnl-stub"><Head tag={words.soon} Icon={CalendarClock} onClose={onClose}/>
      <p className="pnl-lead">{idea.name}</p><Amount value={value.amount} onChange={add}/><p className="pnl-sub">{day.long} {day.date}, {day.wait}</p><QuickAdd value={value.amount} onChange={add}/></div>
    <Art className="pnl-thing" src={large(idea)} width={118} height={134}/>
    <div className="pnl-body"><div className="pnl-facts"><Fact label="Khoản" value={idea.name} open={open === "list"} onOpen={() => toggle("list")}/><Fact label="Đến hạn" value={`${day.short} ${day.date}`} open={open === "day"} onOpen={() => setOpen("day")}/><Fact label="Lặp lại" value={value.monthly ? "Mỗi tháng" : "Một lần"} open={open === "repeat"} onOpen={() => toggle("repeat")}/></div>
      {open === "day" ? <DayStrip today={data.today} days={range(0, 6)} picked={value.offset} onPick={offset => onChange({ offset })}/>
        : open === "list" ? <Choices items={list} picked={idea} width={46} height={42} onPick={item => { onChange(pickIdea(item)); setOpen("day"); }}/>
        : <div className="pnl-pays pnl-two">{([[false, "Một lần", CalendarCheck], [true, "Mỗi tháng", Repeat]] as const).map(([monthly, name, Icon]) => <button key={name} type="button" aria-pressed={value.monthly === monthly} onClick={() => onChange({ monthly })}><Icon size={20} strokeWidth={2.1} aria-hidden="true"/><span>{name}</span></button>)}</div>}
      <div className="pnl-after"><p><span>{day.name} đang tính còn</span><b className="pnl-num">{money(left)} <Dong/></b></p><p><span>Sau khoản này còn</span><b className="pnl-num">{money(after)} <Dong/></b></p></div></div>
    <div className="pnl-tear"><button type="button" className="pnl-save" onClick={onSave}>{words.keep}<Check size={22} strokeWidth={2.8} aria-hidden="true"/></button></div>
  </section>;
}

export function TicketPages({ data, page, onPage, onClose, onSearch }: PagesProps) {
  return <section className="pnl pnl156" aria-label="Chuyển trang">
    <div className="pnl-stub pnl-low"><Head tag="Chuyển trang" Icon={MapIcon} onClose={onClose}/><p className="pnl-big">Đi tới trang nào?</p><p className="pnl-sub">Số tiền và khoản đã ghi vẫn giữ nguyên</p></div>
    <Art className="pnl-thing" src={MAP_ART} width={142} height={124}/>
    <div className="pnl-body pnl-scroll">{data.groups.map(({ name, tone, pages }) => <Fragment key={name}><h4>{name}</h4><div className="pnl-pages" data-tone={tone}>{pages.map(item => <button key={item.id} type="button" aria-current={item.id === page ? "page" : undefined} onClick={() => onPage(item.id)}><em><Art src={item.art} width={34} height={32}/></em><span><b>{item.name}</b><small>{item.note}</small></span></button>)}</div></Fragment>)}</div>
    <div className="pnl-tear"><button type="button" className="pnl-save" onClick={onSearch}><Search size={21} strokeWidth={2.6} aria-hidden="true"/>Tìm trong {data.place}</button></div>
  </section>;
}
