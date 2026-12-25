// Mẫu panel 159 "Hình nổi": hình 3D nhô khỏi mép panel, bấm mũi tên hai bên tên để đổi; cả panel đổi màu theo.
// Hình nhô lên trên mép 102 điểm nên lớp phủ phải để trống phía trên panel.
import { useState, type ReactNode } from "react";
import { ArrowLeftRight, CalendarDays, ChevronLeft, ChevronRight, Minus, Pencil, Plus, Repeat } from "lucide-react";
import { Amount, Art, Close, DayStrip, MAP_ART, QuickAdd, billOf, large, money, pickIdea, range, spendOf, type BillProps, type MoneyKind, type PagesProps, type SpendProps } from "./panel-kit";
import "../app/panel-figure.css";

const Figure = ({ id, src, width = 208, height = 192 }: { id: string; src: string; width?: number; height?: number }) => <div className="pnl-stage"><div className="pnl-figure" key={id}><Art src={src} width={width} height={height}/></div></div>;
/** Tên món đang chọn, mũi tên hai bên và một hàng chấm cho biết đang ở món thứ mấy. */
function Turner({ names, index, onIndex }: { names: readonly string[]; index: number; onIndex: (index: number) => void }) {
  const turn = (step: number) => onIndex((index + step + names.length) % names.length);
  return <><div className="pnl-title"><button type="button" className="pnl-arrow" aria-label="Trước" onClick={() => turn(-1)}><ChevronLeft size={22} strokeWidth={2.6} aria-hidden="true"/></button><h3>{names[index]}</h3><button type="button" className="pnl-arrow" aria-label="Sau" onClick={() => turn(1)}><ChevronRight size={22} strokeWidth={2.6} aria-hidden="true"/></button></div>
    <p className="pnl-dots" aria-hidden="true">{names.map((name, at) => <i key={name} data-on={at === index || undefined}/>)}</p></>;
}
const Flip = ({ income, onChange }: { income: boolean; onChange: (patch: { kind: MoneyKind }) => void }) => <button type="button" className="pnl-flip" aria-label="Đổi giữa chi và thu" onClick={() => onChange({ kind: income ? "out" : "in" })}>{income ? "Thu" : "Chi"}<ArrowLeftRight size={16} strokeWidth={2.4} aria-hidden="true"/></button>;
const Row = ({ icon, children }: { icon: ReactNode; children: ReactNode }) => <div className="pnl-row"><i>{icon}</i>{children}</div>;

export function FigureSpend({ data, value, onChange, onSave, onClose }: SpendProps) {
  const { words, income, list, category, pay, nextPay, day, now } = spendOf(data, value), add = (amount: number) => onChange({ amount }), move = (step: number) => onChange({ offset: Math.max(-6, Math.min(0, value.offset + step)) });
  return <section className="pnl pnl159" data-tone={category.tone} aria-label={words.title}><Figure id={category.id} src={large(category)}/>
    <Flip income={income} onChange={onChange}/><Close weight={2.4} onClose={onClose}/>
    <Turner names={list.map(({ name }) => name)} index={list.indexOf(category)} onIndex={index => onChange({ category: list[index].id })}/><Amount tight value={value.amount} onChange={add}/><p className="pnl-sub">{now}</p><QuickAdd value={value.amount} onChange={add}/>
    <div className="pnl-card"><label className="pnl-row"><i><Pencil size={19} strokeWidth={2.2} aria-hidden="true"/></i><input value={value.name} placeholder={`${words.what}?`} aria-label={words.what} onChange={event => onChange({ name: event.target.value })}/></label>
      <Row icon={<CalendarDays size={19} strokeWidth={2.2} aria-hidden="true"/>}><p>{day.name}<small>{day.short} {day.date}</small></p><span className="pnl-steps"><button type="button" aria-label="Lùi một ngày" disabled={value.offset <= -6} onClick={() => move(-1)}><Minus size={18} strokeWidth={2.8} aria-hidden="true"/></button><button type="button" aria-label="Tới một ngày" disabled={value.offset >= 0} onClick={() => move(1)}><Plus size={18} strokeWidth={2.8} aria-hidden="true"/></button></span></Row>
      <Row icon={<pay.Icon size={19} strokeWidth={2.2} aria-hidden="true"/>}><p>{pay.name}</p><button type="button" className="pnl-swap" aria-label={`${words.pay} ${pay.name}, đổi cách khác`} onClick={() => onChange({ pay: nextPay })}>Đổi</button></Row></div>
    <div className="pnl-foot"><button type="button" className="pnl-save" onClick={() => onSave()}>{words.save}</button></div>
  </section>;
}

export function FigureBill({ data, value, onChange, onSave, onClose }: BillProps) {
  const { words, income, list, idea, day, after } = billOf(data, value), add = (amount: number) => onChange({ amount }), index = list.findIndex(({ name }) => name === idea.name);
  return <section className="pnl pnl159" data-tone={idea.tone} aria-label={words.next}><Figure id={idea.name} src={large(idea)}/><Flip income={income} onChange={onChange}/><span className="pnl-tag"><b>{day.name}</b><b>{day.date}</b></span><Close weight={2.4} onClose={onClose}/>
    <Turner names={index < 0 ? [idea.name, ...list.map(({ name }) => name)] : list.map(({ name }) => name)} index={Math.max(0, index)} onIndex={next => onChange(pickIdea(list[index < 0 ? Math.max(0, next - 1) : next]))}/><Amount tight value={value.amount} onChange={add}/><p className="pnl-sub">{words.paid}, {day.name} còn {money(after)} ₫</p><QuickAdd value={value.amount} onChange={add}/>
    <div className="pnl-card"><DayStrip today={data.today} days={range(0, 6)} picked={value.offset} onPick={offset => onChange({ offset })}/>
      <button type="button" className="pnl-row" aria-pressed={value.monthly} onClick={() => onChange({ monthly: !value.monthly })}><i><Repeat size={19} strokeWidth={2.2} aria-hidden="true"/></i><span className="pnl-text">Lặp lại mỗi tháng</span><span className="pnl-toggle"/></button></div>
    <div className="pnl-foot"><button type="button" className="pnl-save" onClick={onSave}>{words.keep}</button></div>
  </section>;
}

export function FigurePages({ data: { groups }, page, onPage, onClose }: PagesProps) {
  const [at, setAt] = useState(() => Math.max(0, groups.findIndex(({ pages }) => pages.some(({ id }) => id === page)))), cards = groups.map(({ tone, pages }) => pages.map(item => ({ tone, item })));
  /** Nhóm đang chọn đứng trước; chưa đủ sáu trang thì lấy thêm từ các nhóm khác cho kín lưới. */
  const shown = [...cards[at], ...cards.filter((_, index) => index !== at).flat()].slice(0, Math.max(6, cards[at].length));
  return <section className="pnl pnl159" data-part="pages" aria-label="Chuyển trang"><Figure id="map" src={MAP_ART} width={196} height={158}/><Close weight={2.4} onClose={onClose}/><h3 className="pnl-big">Đi đâu tiếp?</h3>
    <div className="pnl-strip pnl-groups" role="group" aria-label="Nhóm trang">{groups.map(({ name }, index) => <button key={name} type="button" aria-pressed={index === at} onClick={() => setAt(index)}>{name}</button>)}</div>
    <div className="pnl-scroll pnl-grid">{shown.map(({ tone, item }) => <button key={item.id} type="button" data-tone={tone} aria-current={item.id === page ? "page" : undefined} onClick={() => onPage(item.id)}><Art src={item.art} width={92} height={84}/><b>{item.name}</b><small>{item.note}</small></button>)}</div>
  </section>;
}
