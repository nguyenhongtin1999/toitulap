// Mẫu panel 187 "Bảng giờ bay": số lật như bảng ở sân bay, chạm nửa trên của một ô để tăng, nửa dưới để giảm. Bảng luôn màu tối, ở cả giao diện sáng.
import { Fragment } from "react";
import { ChevronDown, ChevronUp, PlaneTakeoff } from "lucide-react";
import { Art, Choices, DayButton, DayStrip, PayButton, RepeatButton, SetHead, billOf, brief, capped, dayAt, money, pageName, pickIdea, range, spendOf, upper, type BillProps, type PagesProps, type PanelDue, type SpendProps } from "./panel-kit";
import "../app/panel-flaps.css";

/** Tám ô số, tới hàng trăm triệu thì thêm một ô. */
function Flaps({ value, onChange }: { value: number; onChange: (value: number) => void }) {
  const digits = Array.from(String(value).padStart(8, "0"), Number), lead = digits.findIndex(Boolean), turn = (digit: number, unit: number, step: number) => onChange(capped(value + ((digit + step + 10) % 10 - digit) * unit));
  return <div className="pnl-flaps" role="group" aria-label={`Số tiền ${money(value)} đồng`}>{digits.map((digit, index) => {
    const power = digits.length - 1 - index, unit = 10 ** power, dim = power > 0 && (lead < 0 || index < lead);
    return <Fragment key={power}><span className={`pnl-flap${dim ? " pnl-dim" : ""}`}><b key={digit} aria-hidden="true">{digit}</b><button type="button" className="pnl-up" aria-label={`Tăng hàng ${money(unit)}`} onClick={() => turn(digit, unit, 1)}><ChevronUp size={13} strokeWidth={3.2} aria-hidden="true"/></button><button type="button" className="pnl-down" aria-label={`Giảm hàng ${money(unit)}`} onClick={() => turn(digit, unit, -1)}><ChevronDown size={13} strokeWidth={3.2} aria-hidden="true"/></button></span>{power && power % 3 === 0 ? <i aria-hidden="true">.</i> : null}</Fragment>;
  })}<em aria-hidden="true">₫</em></div>;
}

export function FlapsSpend({ data, value, onChange, onSave, onClose }: SpendProps) {
  const { words, income, list, category, day, total } = spendOf(data, value);
  return <section className="pnl pnl-set pnl187" aria-label={words.title}><SetHead title={words.title} Icon={PlaneTakeoff} onClose={onClose}/>
    <div className="pnl-name"><input value={value.name} placeholder={`${words.what}?`} aria-label={words.what} onChange={event => onChange({ name: event.target.value })}/><span>{day.name}</span></div><Flaps value={value.amount} onChange={amount => onChange({ amount })}/>
    <div className="pnl-table"><p aria-hidden="true"><span>{words.list}</span><span>Đã {words.done}</span><span>{income ? "Chiếm" : "Hạn mức còn"}</span></p><div className="pnl-scroll">{list.map(item => {
      const on = item === category, spent = item.total + (on ? value.amount : 0), left = (item.limit ?? 0) - spent, whole = total + value.amount;
      return <button key={item.id} type="button" aria-pressed={on} onClick={() => onChange({ category: item.id })}><em><Art src={item.art} width={30} height={28}/></em><b>{item.name}</b><span className="pnl-num">{brief(spent)}</span><span className="pnl-num" data-late={item.limit && left < 0 || undefined}>{income ? `${whole ? Math.round(spent / whole * 100) : 0}%` : item.limit ? `${left < 0 ? "Vượt " : ""}${brief(Math.abs(left))}` : "Chưa đặt"}</span></button>;
    })}</div></div>
    <div className="pnl-foot"><DayButton data={data} value={value} onChange={onChange}/><PayButton data={data} value={value} onChange={onChange}/><button type="button" className="pnl-save" onClick={() => onSave()}>Lưu</button></div>
  </section>;
}

export function FlapsBill({ data, value, onChange, onSave, onClose }: BillProps) {
  const { words, list, idea, day, due } = billOf(data, value), rows: (PanelDue & { fresh?: boolean })[] = [...due, { ...idea, amount: value.amount, offset: value.offset, fresh: true }].sort((a, b) => a.offset - b.offset);
  return <section className="pnl pnl-set pnl187" aria-label={words.next}><SetHead title={words.soon} Icon={PlaneTakeoff} onClose={onClose}/>
    <div className="pnl-name"><b>{idea.name}</b><span>{day.long} {day.date}</span></div><Flaps value={value.amount} onChange={amount => onChange({ amount })}/>
    <div className="pnl-table pnl-bills"><p aria-hidden="true"><span>Ngày</span><span>Khoản</span><span>Số tiền</span></p><div>{rows.map(({ name, art, amount, offset, late, fresh }) => { const { date, name: when, wait } = dayAt(data.today, late ? -late : offset); return <div key={name} className="pnl-row" data-new={fresh}><b className="pnl-num">{date}</b><em><Art src={art} width={30} height={28}/></em><span>{name}<small data-late={late || undefined}>{late ? `Trễ ${late} ngày` : offset < 2 ? when : upper(wait)}</small></span><strong className="pnl-num">{money(amount)}</strong></div>; })}</div></div>
    <DayStrip today={data.today} days={range(0, 6)} picked={value.offset} onPick={offset => onChange({ offset })}/><Choices items={list} picked={idea} width={34} height={32} onPick={item => onChange(pickIdea(item))}/>
    <div className="pnl-foot"><RepeatButton value={value} onChange={onChange}/><button type="button" className="pnl-save" onClick={onSave}>Lưu</button></div>
  </section>;
}

export function FlapsPages({ data: { groups }, page, onPage, onClose }: PagesProps) {
  const gates = groups.flatMap(({ tone, pages }) => pages.map(item => ({ tone, item })));
  return <section className="pnl pnl-set pnl187" aria-label="Chuyển trang"><SetHead title="Chuyển trang" Icon={PlaneTakeoff} onClose={onClose}/>
    <div className="pnl-table pnl-gates"><p aria-hidden="true"><span>Cửa</span><span>Trang</span><span>Tình trạng</span></p><div className="pnl-scroll">{gates.map(({ tone, item }, index) => <button key={item.id} type="button" aria-current={item.id === page ? "page" : undefined} onClick={() => onPage(item.id)}><u className="pnl-num" data-tone={tone}>{String(index + 1).padStart(2, "0")}</u><em><Art src={item.art} width={30} height={28}/></em><b>{pageName(item)}</b><span>{item.note}</span></button>)}</div></div>
    <p className="pnl-legend">{groups.map(({ short, tone }) => <span key={short}><i data-tone={tone}/>{short}</span>)}</p>
  </section>;
}
