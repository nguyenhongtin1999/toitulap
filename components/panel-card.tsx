// Mẫu panel 164 "Thẻ tiền": gõ tới đâu in lên thẻ tới đó, đổi danh mục là đổi mặt thẻ. Màu mặt thẻ theo data-tone, nằm trong app/panel-card.css.
import { useState, type ReactNode } from "react";
import { CalendarDays, ChevronDown, ChevronsUpDown, Pencil, Repeat, TrendingDown, TrendingUp, Wallet, type LucideIcon } from "lucide-react";
import { Amount, Art, Choices, Close, DayStrip, Dong, QuickAdd, billOf, large, money, pickIdea, range, spendOf, type BillProps, type PagesProps, type PanelTone, type SpendProps } from "./panel-kit";
import "../app/panel-card.css";

const Head = ({ title, onClose }: { title: string; onClose: () => void }) => <div className="pnl-head"><h3>{title}</h3><Close onClose={onClose}/></div>;
function Card({ tone, brand, tag, value, onChange, name, note, art, size }: { tone: PanelTone; brand: string; tag: string; value: number; onChange: (value: number) => void; name: string; note: string; art: string; size: number }) {
  return <div className="pnl-card" data-tone={tone}><i className="pnl-blob-a"/><i className="pnl-blob-b"/><p className="pnl-brand">{brand}<span>{tag}</span></p><Amount value={value} onChange={onChange}/><p className="pnl-owner">{name}<small>{note}</small></p><Art className="pnl-thing" src={art} width={size} height={size * .95}/></div>;
}
const Chip = ({ tone, Icon }: { tone: PanelTone; Icon: LucideIcon }) => <i data-tone={tone}><Icon size={18} strokeWidth={2.3} aria-hidden="true"/></i>;
const Row = ({ tone, Icon, label, children, onPress }: { tone: PanelTone; Icon: LucideIcon; label: string; children: ReactNode; onPress?: () => void }) => onPress
  ? <button type="button" className="pnl-row" onClick={onPress}><Chip tone={tone} Icon={Icon}/><span>{label}</span><b>{children}</b><ChevronsUpDown className="pnl-more" size={15} strokeWidth={2.5} aria-hidden="true"/></button>
  : <div className="pnl-row"><Chip tone={tone} Icon={Icon}/><span>{label}</span><b className="pnl-num">{children}</b></div>;

export function CardSpend({ data, value, onChange, onSave, onClose }: SpendProps) {
  const { words, income, list, category, pay, nextPay, day, month, limit, after, total } = spendOf(data, value), add = (amount: number) => onChange({ amount });
  return <section className="pnl pnl164" aria-label={words.title}><Head title={words.title} onClose={onClose}/>
    <Card tone={category.tone} brand={data.brand} tag={words.item} value={value.amount} onChange={add} name={value.name || category.name} note={`${day.name}, ${day.short} ${day.date}`} art={large(category)} size={128}/>
    <Choices items={list} picked={category} width={36} height={33} onPick={({ id }) => onChange({ category: id })}/><QuickAdd value={value.amount} onChange={add}/>
    <div className="pnl-list"><label className="pnl-row"><Chip tone="yellow" Icon={Pencil}/><span>{words.for}</span><input value={value.name} placeholder={words.hint} onChange={event => onChange({ name: event.target.value })}/></label>
      <Row tone="late" Icon={CalendarDays} label="Ngày" onPress={() => onChange({ offset: value.offset === 0 ? -1 : 0 })}>{day.name}</Row><Row tone="mint" Icon={pay.Icon} label={words.pay} onPress={() => onChange({ pay: nextPay })}>{pay.name}</Row>
      <Row tone="sky" Icon={income ? TrendingUp : TrendingDown} label={limit ? after < 0 ? "Vượt hạn mức" : "Hạn mức còn" : `Tháng ${month} đã ${words.done}`}>{money(limit ? Math.abs(after) : (income ? total : category.total) + value.amount)} <Dong/></Row></div>
    <button type="button" className="pnl-save" onClick={() => onSave()}>{words.save}</button>
  </section>;
}

export function CardBill({ data, value, onChange, onSave, onClose }: BillProps) {
  const { words, list, idea, day, after } = billOf(data, value), add = (amount: number) => onChange({ amount });
  return <section className="pnl pnl164" aria-label={words.next}><Head title={words.next} onClose={onClose}/>
    <Card tone={idea.tone} brand={data.brand} tag={words.tag} value={value.amount} onChange={add} name={idea.name} note={`${day.long} ${day.date}, ${day.wait}`} art={large(idea)} size={122}/>
    <Choices items={list} picked={idea} width={36} height={33} onPick={item => onChange(pickIdea(item))}/><QuickAdd value={value.amount} onChange={add}/>
    <div className="pnl-list"><DayStrip today={data.today} days={range(0, 6)} picked={value.offset} onPick={offset => onChange({ offset })}/>
      <button type="button" className="pnl-row" aria-pressed={value.monthly} onClick={() => onChange({ monthly: !value.monthly })}><Chip tone="mint" Icon={Repeat}/><span className="pnl-wide">Lặp lại mỗi tháng</span><span className="pnl-toggle"/></button>
      <Row tone="sky" Icon={Wallet} label={`${day.name} còn`}>{money(after)} <Dong/></Row></div>
    <button type="button" className="pnl-save" onClick={onSave}>{words.keep}</button>
  </section>;
}

export function CardPages({ data: { groups }, page, onPage, onClose }: PagesProps) {
  const [open, setOpen] = useState(() => Math.max(0, groups.findIndex(({ pages }) => pages.some(({ id }) => id === page))));
  return <section className="pnl pnl164" data-part="pages" aria-label="Chuyển trang"><Head title="Chuyển trang" onClose={onClose}/>
    <div className="pnl-scroll pnl-stack">{groups.map(({ name, tone, pages }, index) => <div key={name} className="pnl-layer" data-tone={tone} data-open={index === open || undefined}><button type="button" className="pnl-open" aria-expanded={index === open} onClick={() => setOpen(index)}><b>{name}</b><span>{pages.length} trang</span><ChevronDown size={19} strokeWidth={2.6} aria-hidden="true"/></button>
      {index === open ? <div className="pnl-pages">{pages.map(({ id, name: title, note, art }) => <button key={id} type="button" aria-current={id === page ? "page" : undefined} onClick={() => onPage(id)}><em><Art src={art} width={46} height={43}/></em><span>{title}<small>{note}</small></span></button>)}</div>
        : <div className="pnl-peek">{pages.map(({ id, art }) => <Art key={id} src={art} width={38} height={35}/>)}</div>}</div>)}</div>
  </section>;
}
