// Mẫu panel 195 "Chữ lớn": các lựa chọn là những dòng chữ rất to, dòng được chọn tô vàng.
import { Art, BillEntry, Choices, DayButton, PayButton, QuickAdd, RepeatButton, SetHead, SpendEntry, billOf, brief, dayAt, large, money, pageName, pickIdea, range, spendOf, type BillProps, type PagesProps, type SpendProps } from "./panel-kit";
import "../app/panel-words.css";

export function WordsSpend({ data, value, onChange, onSave, onClose }: SpendProps) {
  const { words, list, category, month } = spendOf(data, value);
  return <section className="pnl pnl-set pnl195" aria-label={words.title}><SetHead title={words.for} note={`Số bên phải là đã ${words.done} trong tháng ${month}`} onClose={onClose}/>
    <div className="pnl-scroll pnl-list">{list.map(item => { const on = item === category, spent = item.total + (on ? value.amount : 0); return <button key={item.id} type="button" aria-pressed={on} onClick={() => onChange({ category: item.id })}><Art src={on ? large(item) : item.art} width={on ? 66 : 42} height={on ? 62 : 39}/><b>{item.name}</b><span className="pnl-num">{brief(spent)}</span></button>; })}</div>
    <SpendEntry data={data} value={value} onChange={onChange}/><QuickAdd value={value.amount} onChange={amount => onChange({ amount })}/>
    <div className="pnl-foot"><DayButton data={data} value={value} onChange={onChange}/><PayButton data={data} value={value} onChange={onChange}/><button type="button" className="pnl-save" onClick={() => onSave()}>Lưu</button></div>
  </section>;
}

export function WordsBill({ data, value, onChange, onSave, onClose }: BillProps) {
  const { words, income, list, idea, due, after } = billOf(data, value);
  return <section className="pnl pnl-set pnl195" aria-label={words.next}><SetHead title={`${idea.name} ${income ? "nhận" : "trả"} vào`} note={`${words.paid} còn ${money(after)} ₫`} onClose={onClose}/>
    <div className="pnl-scroll pnl-list">{range(0, 6).map(offset => { const { name, date } = dayAt(data.today, offset), on = offset === value.offset, items = due.filter(item => item.offset === offset); return <button key={offset} type="button" aria-pressed={on} onClick={() => onChange({ offset })}><b>{name}</b><em>{date}</em>{items.length ? <><span className="pnl-num" data-late={items.some(({ late }) => late) || undefined}>{on ? "và " : ""}{brief(items.reduce((sum, item) => sum + item.amount, 0))}</span>{on ? null : <Art src={items[0].art} width={38} height={36}/>}</> : null}{on && <Art src={large(idea)} width={52} height={54}/>}</button>; })}</div>
    <BillEntry data={data} value={value} onChange={onChange}/><QuickAdd value={value.amount} onChange={amount => onChange({ amount })}/><Choices items={list} picked={idea} width={34} height={32} onPick={item => onChange(pickIdea(item))}/>
    <div className="pnl-foot"><RepeatButton value={value} onChange={onChange}/><button type="button" className="pnl-save" onClick={onSave}>{words.keep}</button></div>
  </section>;
}

export function WordsPages({ data: { groups }, page, onPage, onClose }: PagesProps) {
  return <section className="pnl pnl-set pnl195" aria-label="Chuyển trang"><SetHead title="Mở trang nào?" onClose={onClose}/>
    <div className="pnl-scroll pnl-words">{groups.map(({ name, tone, pages }) => <div key={name} role="group" aria-label={name} data-tone={tone}>{pages.map(item => <button key={item.id} type="button" aria-current={item.id === page ? "page" : undefined} onClick={() => onPage(item.id)}>{pageName(item)}<em><Art src={item.art} width={40} height={38}/></em></button>)}</div>)}</div>
  </section>;
}
