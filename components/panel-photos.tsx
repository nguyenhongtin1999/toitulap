// Mẫu panel 191 "Ảnh lấy liền": mỗi khoản là một tấm ảnh, tên và số tiền ghi ngay dưới ảnh. Chưa có ảnh chụp thì dùng hình của danh mục.
import type { CSSProperties } from "react";
import { Camera, Plus } from "lucide-react";
import { Amount, Art, BillEntry, Choices, DayButton, DayStrip, QuickAdd, RepeatButton, SetHead, billOf, brief, dayAt, large, money, pageName, pickIdea, range, spendOf, type BillProps, type PagesProps, type PanelDue, type PanelShot, type SpendProps } from "./panel-kit";
import "../app/panel-photos.css";

const Shot = ({ side, shot: { name, amount, art, tone }, size }: { side: "left" | "right"; shot: PanelShot; size: number }) => <div className={`pnl-photo pnl-${side}`}><span data-tone={tone}><Art src={art} width={size} height={Math.round(size * .95)}/></span><p>{name}<b>{brief(amount)}</b></p></div>;
const two = (value: number) => String(value).padStart(2, "0");

export function PhotosSpend({ data, value, onChange, onSave, onClose, onPhoto }: SpendProps) {
  const { words, list, category, day } = spendOf(data, value), [left, right] = data.shots, add = (amount: number) => onChange({ amount });
  return <section className="pnl pnl-set pnl191" aria-label={words.title}><SetHead title="Chụp một tấm rồi ghi" onClose={onClose}/>
    <div className="pnl-desk">{left && <Shot side="left" shot={left} size={74}/>}{right && <Shot side="right" shot={right} size={84}/>}
      {/* Đổi ảnh hoặc đổi danh mục là một tấm ảnh mới, nên key đổi theo để ảnh rơi xuống lại. */}
      <div key={value.photo ?? category.id} className="pnl-photo pnl-front"><span data-tone={category.tone}>{value.photo
        // eslint-disable-next-line @next/next/no-img-element -- ảnh người dùng vừa chụp, không qua bộ xử lý ảnh
        ? <img className="pnl-shot" src={value.photo} alt="" draggable={false}/> : <Art src={large(category)} width={170} height={160}/>}<time dateTime={`${day.year}-${two(day.month)}-${two(day.day)}`}>{two(day.day)} {two(day.month)} {two(day.year % 100)}</time></span>
        <div><input value={value.name} placeholder={`${words.what}?`} aria-label={words.what} onChange={event => onChange({ name: event.target.value })}/><Amount value={value.amount} onChange={add}/></div></div></div>
    <QuickAdd value={value.amount} onChange={add}/><Choices items={list} picked={category} width={34} height={32} onPick={({ id }) => onChange({ category: id, photo: undefined })}/>
    <div className="pnl-foot"><button type="button" className="pnl-side pnl-camera" onClick={onPhoto}><Camera size={23} strokeWidth={2.2} aria-hidden="true"/>Chụp</button><DayButton data={data} value={value} onChange={onChange}/><button type="button" className="pnl-save" onClick={() => onSave()}>Lưu</button></div>
  </section>;
}

/** Độ nghiêng của năm tấm ảnh treo trên hai sợi dây. */
const LEANS = [-4, 3, -3, 4, -3];
const Cord = () => <svg viewBox="0 0 414 26" preserveAspectRatio="none" aria-hidden="true"><path d="M0 4Q207 42 414 4" fill="none" stroke="#b79b6c" strokeWidth="3" vectorEffect="non-scaling-stroke"/></svg>;
export function PhotosBill({ data, value, onChange, onSave, onClose }: BillProps) {
  const { words, income, list, idea, due, sum } = billOf(data, value), hung: (PanelDue & { fresh?: boolean })[] = [...due.slice(0, 4), { ...idea, art: large(idea), amount: value.amount, offset: value.offset, fresh: true }].sort((a, b) => a.offset - b.offset);
  const clip = ({ name, short, art, tone, amount, offset, late, fresh }: PanelDue & { fresh?: boolean }, index: number) => <div key={name} className="pnl-clip" data-new={fresh} style={{ "--lean": LEANS[index] } as CSSProperties}><i/><span data-tone={tone}><Art src={art} width={62} height={59}/></span><p>{short ?? name}</p><small data-late={late || undefined}>{late ? "Trễ" : dayAt(data.today, offset).date}<b className="pnl-num">{brief(amount)}</b></small></div>;
  return <section className="pnl pnl-set pnl191" aria-label={words.next}><SetHead title={income ? "Treo khoản sắp nhận" : "Treo khoản sắp trả"} note={income ? `Sắp nhận ${money(value.amount)} ₫` : `Bảy ngày tới cần ${money(sum)} ₫`} onClose={onClose}/>
    <div className="pnl-cord"><Cord/>{hung.slice(0, 3).map(clip)}</div>
    <div className="pnl-cord"><Cord/>{hung.slice(3).map((item, index) => clip(item, index + 3))}<button type="button" className="pnl-clip pnl-blank" onClick={() => onChange(pickIdea(list[(list.findIndex(({ name }) => name === idea.name) + 1) % list.length]))}><i/><span><Plus size={30} strokeWidth={2.6} aria-hidden="true"/></span><b>Khoản khác</b><small>Chạm để đổi</small></button></div>
    <BillEntry data={data} value={value} onChange={onChange}/><QuickAdd value={value.amount} onChange={amount => onChange({ amount })}/><DayStrip today={data.today} days={range(0, 6)} picked={value.offset} onPick={offset => onChange({ offset })}/>
    <div className="pnl-foot"><RepeatButton value={value} onChange={onChange}/><button type="button" className="pnl-save" onClick={onSave}>{words.keep}</button></div>
  </section>;
}

export function PhotosPages({ data: { groups }, page, onPage, onClose }: PagesProps) {
  return <section className="pnl pnl-set pnl191" aria-label="Chuyển trang"><SetHead title="Chuyển trang" note="Bốn cuộn phim, vuốt ngang để xem thêm" onClose={onClose}/>
    <div className="pnl-scroll pnl-reels">{groups.map(({ name, tone, pages }) => <div key={name} data-tone={tone}><h4>{name}</h4><div className="pnl-strip pnl-reel">{pages.map(item => <button key={item.id} type="button" aria-current={item.id === page ? "page" : undefined} onClick={() => onPage(item.id)}><em><Art src={item.art} width={70} height={66}/></em><span>{pageName(item)}</span></button>)}</div></div>)}</div>
  </section>;
}
