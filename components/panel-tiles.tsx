// Mẫu panel 158 "Ô ghép": mỗi thông tin một ô, nhìn một lần thấy hết; chạm ô nào sửa ô đó.
import { useState } from "react";
import { ArrowRight, ChevronLeft, ChevronRight, Pencil, Plus } from "lucide-react";
import { Amount, Art, Choices, Close, Dong, QuickAdd, billOf, brief, dayAt, large, money, pageName, pickIdea, spell, spendOf, type BillProps, type MoneyKind, type PagesProps, type PanelPage, type PanelTone, type SpendProps } from "./panel-kit";
import "../app/panel-tiles.css";

const Head = ({ title, onClose }: { title: string; onClose: () => void }) => <div className="pnl-head"><h3>{title}</h3><Close weight={2.4} onClose={onClose}/></div>;
function MoneyTile({ label, note, value, kind, onChange, onKind }: { label: string; note: string; value: number; kind: MoneyKind; onChange: (value: number) => void; onKind: (kind: MoneyKind) => void }) {
  return <div className="pnl-tile pnl-money"><p>{label}</p><div className="pnl-switch" role="group" aria-label="Tiền ra hay tiền vào">{([["out", "Chi"], ["in", "Thu"]] as const).map(([id, name]) => <button key={id} type="button" aria-pressed={kind === id} onClick={() => onKind(id)}>{name}</button>)}</div>
    <Amount value={value} onChange={onChange}/><small>{spell(value) || note}</small><QuickAdd value={value} onChange={onChange}/></div>;
}
/** Ô ngày: tờ lịch, tên ngày và hai nút lùi, tới. */
function DateTile({ label, today, offset, from, to, onPick }: { label: string; today: Date; offset: number; from: number; to: number; onPick: (offset: number) => void }) {
  const { short, day, name } = dayAt(today, offset);
  return <div className="pnl-tile pnl-date"><div className="pnl-leaf" aria-hidden="true"><em>{short}</em><b>{day}</b></div><p>{label}<b>{name}</b></p>
    <div className="pnl-steps"><button type="button" aria-label="Lùi một ngày" disabled={offset <= from} onClick={() => onPick(offset - 1)}><ChevronLeft size={19} strokeWidth={2.6} aria-hidden="true"/></button><button type="button" aria-label="Tới một ngày" disabled={offset >= to} onClick={() => onPick(offset + 1)}><ChevronRight size={19} strokeWidth={2.6} aria-hidden="true"/></button></div></div>;
}

export function TilesSpend({ data, value, onChange, onSave, onClose }: SpendProps) {
  const { words, list, category, pay, nextPay, limit, left, after } = spendOf(data, value), [open, setOpen] = useState(false);
  return <section className="pnl pnl158" aria-label={words.title}><Head title={words.title} onClose={onClose}/>
    <div className="pnl-grid"><MoneyTile label="Số tiền" note="Chạm để nhập" value={value.amount} kind={value.kind} onChange={amount => onChange({ amount })} onKind={kind => { onChange({ kind }); setOpen(false); }}/>
      <button type="button" className="pnl-tile pnl-kind" data-tone={category.tone} aria-pressed={open} onClick={() => setOpen(!open)}><p>{words.list}<b>{category.name}</b></p>
        {limit ? <><span className="pnl-bar"><i style={{ width: `${Math.min(100, Math.round((limit - after) / limit * 100))}%` }}/></span><small>{left > 0 ? `Còn ${spell(Math.round(left / 1e4) * 1e4)}` : "Hết hạn mức"}</small></> : <small>Tháng này {category.total ? spell(category.total) : `chưa ${words.done}`}</small>}<Art className="pnl-thing" src={large(category)} width={108} height={100}/></button>
      <DateTile label={words.day} today={data.today} offset={value.offset} from={-6} to={0} onPick={offset => onChange({ offset })}/>
      <button type="button" className="pnl-tile pnl-pay" data-tone="mint" onClick={() => onChange({ pay: nextPay })}><i><pay.Icon size={20} strokeWidth={2.2} aria-hidden="true"/></i><p>{words.pay}<b>{pay.name}</b></p></button>
      {open ? <Choices items={list} picked={category} width={34} height={37} className="pnl-tile pnl-choices" strip={false} onPick={({ id }) => { onChange({ category: id }); setOpen(false); }}/>
        : <label className="pnl-tile pnl-name"><span>{words.what}</span><input value={value.name} placeholder={words.hint} onChange={event => onChange({ name: event.target.value })}/><i><Pencil size={18} strokeWidth={2.2} aria-hidden="true"/></i></label>}</div>
    <div className="pnl-foot"><button type="button" className="pnl-again" aria-label="Lưu rồi ghi tiếp" onClick={() => onSave(true)}><Plus size={24} strokeWidth={2.6} aria-hidden="true"/></button><button type="button" className="pnl-save" onClick={() => onSave()}>{words.save} <ArrowRight size={21} strokeWidth={2.6} aria-hidden="true"/></button></div>
  </section>;
}

export function TilesBill({ data, value, onChange, onSave, onClose }: BillProps) {
  const { words, list, idea, day, left, after } = billOf(data, value), [open, setOpen] = useState(false);
  return <section className="pnl pnl158" aria-label={words.next}><Head title={words.next} onClose={onClose}/>
    <div className="pnl-grid"><MoneyTile label="Số tiền dự kiến" note="Chưa biết thì để trống" value={value.amount} kind={value.kind} onChange={amount => onChange({ amount })} onKind={kind => { onChange({ kind }); setOpen(false); }}/>
      <button type="button" className="pnl-tile pnl-kind" data-tone={idea.tone} aria-pressed={open} onClick={() => setOpen(!open)}><p>Khoản<b>{idea.name}</b></p>{idea.last ? <small>Tháng trước {brief(idea.last)}</small> : null}<Art className="pnl-thing" src={large(idea)} width={102} height={106}/></button>
      <DateTile label="Đến hạn" today={data.today} offset={value.offset} from={0} to={6} onPick={offset => onChange({ offset })}/>
      <button type="button" className="pnl-tile pnl-pay pnl-repeat" data-tone="yellow" aria-pressed={value.monthly} onClick={() => onChange({ monthly: !value.monthly })}><p>Lặp lại<b>{value.monthly ? "Mỗi tháng" : "Một lần"}</b></p><span className="pnl-toggle"/></button>
      {open ? <Choices items={list.slice(0, 6)} picked={idea} width={34} height={37} className="pnl-tile pnl-choices" strip={false} onPick={item => { onChange(pickIdea(item)); setOpen(false); }}/>
        : <div className="pnl-tile pnl-after"><p>{day.name} đang tính còn<b className="pnl-num">{money(left)} <Dong/></b></p><ArrowRight size={20} strokeWidth={2.4} aria-hidden="true"/><p>{words.paid} còn<b className="pnl-num">{money(after)} <Dong/></b></p></div>}</div>
    <div className="pnl-foot"><button type="button" className="pnl-save" onClick={onSave}>{words.keep} <ArrowRight size={21} strokeWidth={2.6} aria-hidden="true"/></button></div>
  </section>;
}

/** Cột nhỏ trang trí trên ô lớn nhất, cao thấp tính theo phần trăm. */
const COLUMNS = [34, 52, 28, 70, 44, 96, 60];
const PageTile = ({ item, tone, wide, here, onPage }: { item: PanelPage; tone: PanelTone; wide?: boolean; here: boolean; onPage: (id: string) => void }) => <button type="button" className={`pnl-tile ${wide ? "pnl-wide" : "pnl-mid"}`} data-tone={tone} aria-current={here ? "page" : undefined} onClick={() => onPage(item.id)}><p>{item.name}<small>{item.note}</small></p>{wide && <span className="pnl-chart" aria-hidden="true">{COLUMNS.map((height, index) => <i key={index} style={{ height: `${height}%` }}/>)}</span>}<Art className="pnl-thing" src={item.art} width={wide ? 86 : 58} height={wide ? 82 : 54}/></button>;
export function TilesPages({ data: { groups }, page, onPage, onClose }: PagesProps) {
  const [first, ...others] = groups, last = others.at(-1);
  /** Ô lớn là trang đầu tiên; ô vừa là trang kế tiếp và trang đầu của các nhóm sau; còn lại xếp thành lưới nhỏ. */
  const middle = [{ tone: first.tone, item: first.pages[1] }, ...others.map(({ tone, pages }) => ({ tone, item: pages[0] }))];
  const rest = (list: typeof groups) => list.flatMap(group => group.pages.slice(group === first ? 2 : 1).map(item => ({ tone: group.tone, item })));
  return <section className="pnl pnl158" data-part="pages" aria-label="Chuyển trang"><Head title="Chuyển trang" onClose={onClose}/>
    <div className="pnl-grid pnl-scroll"><PageTile wide item={first.pages[0]} tone={first.tone} here={first.pages[0].id === page} onPage={onPage}/>{middle.map(({ item, tone }) => <PageTile key={item.id} item={item} tone={tone} here={item.id === page} onPage={onPage}/>)}
      {[rest(groups.slice(0, -1)), last ? rest([last]) : []].filter(list => list.length).map((list, index) => <div key={index} className="pnl-tile pnl-list" data-five={list.length % 4 === 1 || undefined}>{list.map(({ item, tone }) => <button key={item.id} type="button" data-tone={tone} aria-current={item.id === page ? "page" : undefined} onClick={() => onPage(item.id)}><em><Art src={item.art} width={36} height={33}/></em><span>{pageName(item)}</span></button>)}</div>)}</div>
  </section>;
}
