// Mẫu panel 166 "Vòng quay": ba vòng cuộn như lúc đặt báo thức, dừng ở đâu là chọn ở đó. Kéo lên xuống để cuộn, hoặc chạm thẳng vào một dòng.
import { useRef, useState, type ReactNode } from "react";
import { Pencil, Repeat } from "lucide-react";
import { Art, Close, billOf, dayAt, longOf, lower, money, pageName, pickIdea, range, spendOf, useDrag, type BillProps, type PagesProps, type SpendProps } from "./panel-kit";
import "../app/panel-wheel.css";

/** Cách tâm bao xa, nhỏ đi và mờ đi thế nào, tính theo số bậc từ dòng đang chọn. */
const GAPS = [0, 74, 133, 174], WIDE_GAPS = [0, 92, 166, 216], SIZES = [1, .84, .68, .5], SHADES = [1, .74, .42, 0], STEP = 38;
/** loop: hết danh sách thì vòng lại từ đầu; danh sách dưới năm dòng thì thôi, để không có dòng nào hiện hai lần. keyOf cho mỗi dòng một tên cố định để dòng trượt mượt sang chỗ mới. */
function Wheel({ of, label, count, index, loop, gaps = GAPS, keyOf, draw, onIndex }: { of: "kind" | "money" | "day" | "page"; label: string; count: number; index: number; loop?: boolean; gaps?: readonly number[]; keyOf: (at: number) => string | number; draw: (at: number) => ReactNode; onIndex: (at: number) => void }) {
  const passed = useRef(0), round = loop && count > 4, reach = round && count < 7 ? 2 : 3, wrap = (at: number) => round ? (at % count + count) % count : at;
  const drag = useDrag({ onStart: () => { passed.current = 0; }, onMove: (_, dy) => {
    const step = Math.trunc(-dy / STEP), next = wrap(index + step - passed.current);
    if (step === passed.current) return;
    passed.current = step;
    onIndex(Math.min(count - 1, Math.max(0, next)));
  } });
  // Xếp theo thứ tự trong danh sách chứ không theo chỗ đứng, để trình duyệt giữ nguyên các dòng cũ và chuyển động không bị ngắt.
  const stops = range(-reach, reach).map(step => ({ step, at: wrap(index + step) })).filter(({ at }) => at >= 0 && at < count).sort((a, b) => a.at - b.at);
  return <div className="pnl-wheel" data-of={of} role="group" aria-label={label} {...drag}>{stops.map(({ step, at }) => { const away = Math.abs(step); return <button key={keyOf(at)} type="button" className="pnl-item" aria-pressed={!step} aria-hidden={away > 2 || undefined} tabIndex={away > 2 ? -1 : undefined} style={{ transform: `translateY(${Math.sign(step) * gaps[away]}px) scale(${SIZES[away]})`, opacity: SHADES[away] }} onClick={() => onIndex(at)}>{draw(at)}</button>; })}</div>;
}
/** Các mức tiền trên vòng giữa, càng lớn bước nhảy càng dài. Số đang nhập không có sẵn thì được xếp thêm vào đúng chỗ. */
const LEVELS = ([[5, 100, 5], [110, 200, 10], [220, 500, 20], [550, 1000, 50], [1100, 5000, 100], [5500, 20000, 500]] as const).flatMap(([from, to, step]) => Array.from({ length: (to - from) / step + 1 }, (_, index) => (from + index * step) * 1000));
function MoneyWheel({ value, onChange }: { value: number; onChange: (value: number) => void }) {
  const levels = LEVELS.includes(value) ? LEVELS : [...LEVELS, value].sort((a, b) => a - b);
  return <Wheel of="money" label="Số tiền" count={levels.length} index={levels.indexOf(value)} keyOf={at => levels[at]} draw={at => <b className="pnl-num" data-long={longOf(levels[at]) || undefined}>{money(levels[at])}</b>} onIndex={at => onChange(levels[at])}/>;
}
const DayWheel = ({ today, days, picked, onPick }: { today: Date; days: readonly number[]; picked: number; onPick: (offset: number) => void }) => <Wheel of="day" label="Ngày" count={days.length} index={Math.max(0, days.indexOf(picked))} keyOf={at => days[at]} draw={at => { const { name, date } = dayAt(today, days[at]); return <span>{name}<small>{date}</small></span>; }} onIndex={at => onPick(days[at])}/>;
const Head = ({ title, onClose }: { title: string; onClose: () => void }) => <div className="pnl-head"><h3>{title}</h3><Close onClose={onClose}/></div>;

export function WheelSpend({ data, value, onChange, onSave, onClose }: SpendProps) {
  const { words, list, category, pay, nextPay, then } = spendOf(data, value);
  return <section className="pnl pnl166" data-tone={category.tone} aria-label={words.title}><Head title={words.title} onClose={onClose}/>
    <div className="pnl-drum"><i className="pnl-band"/><Wheel loop of="kind" label={words.list} count={list.length} index={list.indexOf(category)} keyOf={at => list[at].id} draw={at => <><Art src={list[at].art} width={58} height={54}/><span>{list[at].name}</span></>} onIndex={at => onChange({ category: list[at].id })}/>
      <MoneyWheel value={value.amount} onChange={amount => onChange({ amount })}/><DayWheel today={data.today} days={range(-6, 0)} picked={value.offset} onPick={offset => onChange({ offset })}/></div>
    <div className="pnl-pair"><label className="pnl-name"><Pencil size={18} strokeWidth={2.3} aria-hidden="true"/><input value={value.name} placeholder={`${words.what}?`} aria-label={words.what} onChange={event => onChange({ name: event.target.value })}/></label><button type="button" className="pnl-pay" aria-label={`${words.pay} ${pay.name}, chạm để đổi`} onClick={() => onChange({ pay: nextPay })}><pay.Icon size={18} strokeWidth={2.2} aria-hidden="true"/>{pay.short}</button></div>
    <p className="pnl-sub">{then}</p><button type="button" className="pnl-save" onClick={() => onSave()}>{words.save}</button>
  </section>;
}

export function WheelBill({ data, value, onChange, onSave, onClose }: BillProps) {
  const { words, list, idea, day, after } = billOf(data, value), ideas = list.some(({ name }) => name === idea.name) ? list : [idea, ...list];
  return <section className="pnl pnl166" data-tone={idea.tone} aria-label={words.next}><Head title={words.next} onClose={onClose}/>
    <div className="pnl-drum"><i className="pnl-band"/><Wheel loop of="kind" label="Khoản" count={ideas.length} index={ideas.findIndex(({ name }) => name === idea.name)} keyOf={at => ideas[at].name} draw={at => <><Art src={ideas[at].art} width={58} height={54}/><span>{ideas[at].name}</span></>} onIndex={at => onChange(pickIdea(ideas[at]))}/>
      <MoneyWheel value={value.amount} onChange={amount => onChange({ amount })}/><DayWheel today={data.today} days={range(0, 7)} picked={value.offset} onPick={offset => onChange({ offset })}/></div>
    <div className="pnl-pair"><button type="button" className="pnl-name" aria-pressed={value.monthly} onClick={() => onChange({ monthly: !value.monthly })}><Repeat size={18} strokeWidth={2.3} aria-hidden="true"/><span className="pnl-text">Lặp lại mỗi tháng</span><span className="pnl-toggle"/></button></div>
    <p className="pnl-sub">{words.paid}, {value.offset < 2 ? lower(day.name) : day.name} còn {money(after)} ₫</p><button type="button" className="pnl-save" onClick={onSave}>{words.keep}</button>
  </section>;
}

export function WheelPages({ data: { groups }, page, onPage, onClose }: PagesProps) {
  const pages = groups.flatMap(({ tone, pages: list }, group) => list.map(item => ({ group, tone, item }))), [at, setAt] = useState(() => Math.max(0, pages.findIndex(({ item }) => item.id === page))), here = pages[at];
  return <section className="pnl pnl166" data-part="pages" data-tone={here.tone} aria-label="Chuyển trang"><Head title="Chuyển trang" onClose={onClose}/>
    <div className="pnl-groups" role="group" aria-label="Nhóm trang">{groups.map(({ short }, index) => <button key={short} type="button" aria-pressed={here.group === index} onClick={() => setAt(pages.findIndex(({ group }) => group === index))}>{short}</button>)}</div>
    <div className="pnl-drum"><i className="pnl-band"/><Wheel loop of="page" label="Trang" gaps={WIDE_GAPS} count={pages.length} index={at} keyOf={index => pages[index].item.id} draw={index => { const { item } = pages[index]; return <><Art src={item.art} width={70} height={66}/><span>{item.name}<small>{item.note}</small></span></>; }} onIndex={setAt}/></div>
    <button type="button" className="pnl-save" onClick={() => onPage(here.item.id)}>Mở {pageName(here.item)}</button>
  </section>;
}
