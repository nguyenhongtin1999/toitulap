// Mẫu panel 157 "Bàn phím số": số to ở giữa, ba ô tóm tắt, phím bấm lớn nằm sẵn trong panel nên không cần bàn phím của máy.
import { useState, type ReactNode } from "react";
import { CalendarDays, Check, ChevronsUpDown, Delete, History, Pencil, Search, X, type LucideIcon } from "lucide-react";
import { Art, Choices, Dong, MOST, billOf, capped, dayAt, longOf, money, pickIdea, range, spendOf, type BillProps, type MoneyKind, type PagesProps, type SpendProps } from "./panel-kit";
import "../app/panel-keypad.css";

const Round = ({ label, Icon, weight = 2.4, onPress }: { label: string; Icon: LucideIcon; weight?: number; onPress?: () => void }) => <button type="button" className="pnl-round" aria-label={label} onClick={onPress}><Icon size={20} strokeWidth={weight} aria-hidden="true"/></button>;
function Head({ kind, names, extra, onKind, onClose, onExtra }: { kind: MoneyKind; names: readonly [string, string]; extra: readonly [string, LucideIcon]; onKind: (kind: MoneyKind) => void; onClose: () => void; onExtra?: () => void }) {
  return <div className="pnl-head"><Round label="Đóng" Icon={X} onPress={onClose}/>
    <div className="pnl-switch" role="group" aria-label="Tiền ra hay tiền vào">{(["out", "in"] as const).map((id, index) => <button key={id} type="button" aria-pressed={kind === id} onClick={() => onKind(id)}>{names[index]}</button>)}</div>
    <Round label={extra[0]} Icon={extra[1]} weight={2.2} onPress={onExtra}/></div>;
}
const Figure = ({ value, income, note }: { value: number; income: boolean; note: string }) => <><p className={income ? "pnl-amount pnl-income" : "pnl-amount"} data-long={longOf(value) || undefined}><span className="pnl-num">{money(value)}<Dong/></span></p><p className="pnl-sub">{note}</p></>;
/** Mười hai phím và nút lưu cao gấp đôi. */
function Keys({ value, onChange, onSave }: { value: number; onChange: (value: number) => void; onSave: () => void }) {
  const type = (digits: string) => { const next = Number(`${value || ""}${digits}`); if (next <= MOST) onChange(next); }, digit = (text: string) => <button type="button" className={text.length > 1 ? "pnl-small" : undefined} onClick={() => type(text)}>{text}</button>;
  return <div className="pnl-keys" role="group" aria-label="Bàn phím số">
    {digit("1")}{digit("2")}{digit("3")}<button type="button" className="pnl-soft" aria-label="Xoá một số" onClick={() => onChange(Math.floor(value / 10))}><Delete size={25} strokeWidth={2} aria-hidden="true"/></button>
    {digit("4")}{digit("5")}{digit("6")}<button type="button" className="pnl-soft" onClick={() => onChange(capped(value + 50_000))}>+50K</button>
    {digit("7")}{digit("8")}{digit("9")}<button type="button" className="pnl-save" onClick={onSave}><Check size={28} strokeWidth={3} aria-hidden="true"/><span>Lưu</span></button>
    {digit("000")}{digit("0")}<button type="button" className="pnl-small" onClick={() => onChange(capped(value + 10_000))}>+10K</button>
  </div>;
}
const Dates = ({ today, days, picked, onPick }: { today: Date; days: readonly number[]; picked: number; onPick: (offset: number) => void }) => <div className="pnl-grid pnl-dates">{days.map(offset => { const { day, name, long, date } = dayAt(today, offset); return <button key={offset} type="button" aria-label={`${long} ${date}`} aria-pressed={offset === picked} onClick={() => onPick(offset)}><b>{day}</b><span>{name}</span></button>; })}</div>;
const Fact = ({ open, onOpen, children }: { open?: boolean; onOpen: () => void; children: ReactNode }) => <button type="button" aria-pressed={open} onClick={onOpen}>{children}</button>;

export function KeypadSpend({ data, value, onChange, onSave, onClose, onRecent }: SpendProps) {
  const { words, income, list, category, pay, nextPay, day, now } = spendOf(data, value), [open, setOpen] = useState<"" | "list" | "day">("");
  const toggle = (next: "list" | "day") => setOpen(open === next ? "" : next);
  return <section className="pnl pnl157" data-tone={income ? "mint" : category.tone} aria-label={words.title}>
    <div className="pnl-top"><Head kind={value.kind} names={["Chi", "Thu"]} extra={["Các khoản vừa ghi", History]} onKind={kind => { onChange({ kind }); setOpen(""); }} onClose={onClose} onExtra={onRecent}/><Figure value={value.amount} income={income} note={now}/>
      <label className="pnl-name"><input value={value.name} size={Math.max(7, value.name.length)} placeholder={`${words.what}?`} aria-label={words.what} onChange={event => onChange({ name: event.target.value })}/><Pencil size={15} strokeWidth={2.3} aria-hidden="true"/></label>
      <div className="pnl-facts"><Fact open={open === "list"} onOpen={() => toggle("list")}><Art src={category.art} width={40} height={38}/><span><small>{words.list}</small><b>{category.name}</b></span></Fact><Fact open={open === "day"} onOpen={() => toggle("day")}><em>{day.day}</em><span><small>{words.day}</small><b>{day.name}</b></span></Fact><Fact onOpen={() => onChange({ pay: nextPay })}><span className="pnl-plain"><small>{words.pay}</small><b>{pay.short}</b></span><ChevronsUpDown size={15} strokeWidth={2.4} aria-hidden="true"/></Fact></div></div>
    {open === "list" ? <Choices items={list} picked={category} width={52} height={48} className="pnl-grid" strip={false} onPick={({ id }) => { onChange({ category: id }); setOpen(""); }}/>
      : open === "day" ? <Dates today={data.today} days={range(-6, 0)} picked={value.offset} onPick={offset => { onChange({ offset }); setOpen(""); }}/> : <Keys value={value.amount} onChange={amount => onChange({ amount })} onSave={() => onSave()}/>}
  </section>;
}

export function KeypadBill({ data, value, onChange, onSave, onClose, onCalendar }: BillProps) {
  const { words, income, list, idea, day, after } = billOf(data, value), [open, setOpen] = useState<"" | "list" | "day">("");
  const toggle = (next: "list" | "day") => setOpen(open === next ? "" : next);
  return <section className="pnl pnl157" data-tone={income ? "mint" : idea.tone} aria-label={words.next}>
    <div className="pnl-top"><Head kind={value.kind} names={["Sắp chi", "Sắp thu"]} extra={["Lịch tháng", CalendarDays]} onKind={kind => { onChange({ kind }); setOpen(""); }} onClose={onClose} onExtra={onCalendar}/><Figure value={value.amount} income={income} note={`${words.paid}, ${day.name} còn ${money(after)} ₫`}/>
      <div className="pnl-facts"><Fact open={open === "list"} onOpen={() => toggle("list")}><Art src={idea.art} width={40} height={38}/><span><small>Khoản</small><b>{idea.name}</b></span></Fact><Fact open={open === "day"} onOpen={() => toggle("day")}><em>{day.day}</em><span><small>Đến hạn</small><b>{day.name}</b></span></Fact><Fact onOpen={() => onChange({ monthly: !value.monthly })}><span className="pnl-plain"><small>Lặp lại</small><b>{value.monthly ? "Mỗi tháng" : "Một lần"}</b></span></Fact></div></div>
    {open === "list" ? <Choices items={list} picked={idea} width={52} height={48} className="pnl-grid" strip={false} onPick={item => { onChange(pickIdea(item)); setOpen(""); }}/>
      : open === "day" ? <Dates today={data.today} days={range(0, 6)} picked={value.offset} onPick={offset => { onChange({ offset }); setOpen(""); }}/> : <Keys value={value.amount} onChange={amount => onChange({ amount })} onSave={onSave}/>}
  </section>;
}

export function KeypadPages({ data: { place, groups }, page, onPage, onClose, onSearch }: PagesProps) {
  const [only, setOnly] = useState(-1), shown = only < 0 ? groups : [groups[only]];
  return <section className="pnl pnl157" aria-label="Chuyển trang">
    <div className="pnl-top"><div className="pnl-head"><Round label="Đóng" Icon={X} onPress={onClose}/><h3>Chuyển trang</h3><Round label={`Tìm trong ${place}`} Icon={Search} onPress={onSearch}/></div>
      <div className="pnl-switch pnl-tabs" role="group" aria-label="Nhóm trang">{["Tất cả", ...groups.map(({ short }) => short)].map((name, index) => <button key={name} type="button" aria-pressed={only === index - 1} onClick={() => setOnly(index - 1)}>{name}</button>)}</div></div>
    <div className="pnl-pages pnl-scroll">{shown.flatMap(({ tone, pages }) => pages.map(({ id, name, art }) => <button key={id} type="button" data-tone={tone} aria-current={id === page ? "page" : undefined} onClick={() => onPage(id)}><em><Art src={art} width={44} height={41}/></em><span>{name}</span></button>))}</div>
  </section>;
}
