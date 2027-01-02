'use client';
/* eslint-disable @next/next/no-img-element -- hình vẽ sẵn của trang Hôm nay, nằm ngay trong app */
// Các tấm của trang Hôm nay: xem cả một danh sách, xem kỹ một gợi ý, đặt lời nhắc, sổ ghi. Dùng chung khung LifeDialog nên phím Esc, nút quay lại
// và phần giữ tiêu điểm giống các tấm khác trong app. Kiểu dáng ở app/today-picks.css.
import { useEffect, useId, useState, type ReactNode } from 'react';
import { ArrowUpRight, BellPlus, BookOpen, CalendarPlus, Check, ChevronRight, Clock3, Copy, Dices, ListChecks, MapPin, NotebookPen, Play, Search, ShoppingBasket, Undo2, Volume2, Wallet, X } from 'lucide-react';
import { LifeDialog } from './life-dialog';
import { actionText, costText, fillText, hold, messagesOf, pickArt, pickLink, pickReason, priceText, questionNote, reminderTimes, timeText, tonesOf, type PickQuestion, type TodayPick } from '../lib/today-picks';
import type { TodayPicksState } from './use-today-picks';

export const artUrl = (name: string) => `/today-picks/${name}.webp`;
export const Art = ({ name, eager = false }: { name: string; eager?: boolean }) => <img src={artUrl(name)} alt="" decoding="async" loading={eager ? 'eager' : 'lazy'} draggable={false} />;
export const shortName = (pick: TodayPick) => pick.short ?? pick.name;
const underName = (pick: TodayPick) => priceText(pick) || timeText(pick);

export function Sheet({ title, tone, onClose, children, footer, className = '' }: { title: string; tone?: string; onClose: () => void; children: ReactNode; footer?: ReactNode; className?: string }) {
  return <LifeDialog title={title} presentation="card" className={`tp-sheet${className ? ` ${className}` : ''}`} tone={tone} initialFocus="panel" scrollBody onClose={onClose} footer={footer}>
    <button type="button" className="tp-close" aria-label="Đóng" onClick={onClose}><X size={23} strokeWidth={2.5} aria-hidden="true" /></button>{children}</LifeDialog>;
}

/** Chép chữ vào bộ nhớ tạm; trình duyệt cũ thì chép qua một ô ẩn. */
export async function copyText(text: string): Promise<boolean> {
  try { await navigator.clipboard.writeText(text); return true; } catch { /* thử cách cũ bên dưới */ }
  try { const box = document.createElement('textarea'); box.value = text; box.style.cssText = 'position:fixed;opacity:0'; document.body.append(box); box.select(); const done = document.execCommand('copy'); box.remove(); return done; } catch { return false; }
}
function speak(text: string, lang: string) {
  try { if (!window.speechSynthesis || typeof SpeechSynthesisUtterance !== 'function') return false; window.speechSynthesis.cancel(); const line = new SpeechSynthesisUtterance(text); line.lang = lang; line.rate = .88; window.speechSynthesis.speak(line); return true; } catch { return false; }
}

/* ---------------------------------------------------------------- việc làm tiếp */
type Next = { label: string; icon: ReactNode; href?: string; run?: () => void };
const appIcon = (app: string) => app === 'money' ? <Wallet size={19} strokeWidth={2.3} aria-hidden="true" /> : app === 'reflect' ? <NotebookPen size={19} strokeWidth={2.3} aria-hidden="true" /> : app === 'explore' ? <BookOpen size={19} strokeWidth={2.3} aria-hidden="true" /> : <Play size={19} strokeWidth={2.3} aria-hidden="true" />;
/** Mở bản đồ, tìm chỗ xem, hay mở đúng chỗ trong app cho một gợi ý. */
export function nextStep(pick: TodayPick, onApp: (pick: TodayPick) => void): Next | null {
  if (pick.open) return { label: pick.open.label, icon: appIcon(pick.open.app), run: () => onApp(pick) };
  const link = pickLink(pick);
  return link && { label: link.label, icon: link.icon === 'map' ? <MapPin size={19} strokeWidth={2.3} aria-hidden="true" /> : <Search size={19} strokeWidth={2.3} aria-hidden="true" />, href: link.url };
}
export const NextButton = ({ step, className }: { step: Next; className?: string }) => step.href ? <a className={className} href={step.href} target="_blank" rel="noopener noreferrer">{step.icon}{step.label}</a> : <button type="button" className={className} onClick={step.run}>{step.icon}{step.label}</button>;
/** Sau khi đã chọn. Nhắc hay không là do người dùng. */
export function AfterPick({ question, pick, inSheet = false, onOpen, onApp, onRemind, onUndo }: { question: PickQuestion; pick: TodayPick; inSheet?: boolean; onOpen: () => void; onApp: (pick: TodayPick) => void; onRemind: () => void; onUndo: () => void }) {
  const step = nextStep(pick, onApp), more = pick.messages ? 'Xem lại câu nhắn' : question.id === 'play' ? 'Xem luật chơi' : pick.phrases ? 'Xem lại các câu' : pick.stepsTitle === 'Nghe thử trước' ? 'Xem lại tên bài' : 'Xem cách làm';
  return <div className="tp-after">{pick.how === 'cook' && pick.shopping ? !inSheet && <button type="button" onClick={onOpen}><ShoppingBasket size={19} strokeWidth={2.3} aria-hidden="true" />Đồ cần mua, cách nấu</button>
    : step ? <NextButton step={step} /> : !inSheet && (pick.steps || pick.phrases || pick.messages) ? <button type="button" onClick={onOpen}><ArrowUpRight size={19} strokeWidth={2.4} aria-hidden="true" />{more}</button> : null}
    <button type="button" onClick={onRemind}><BellPlus size={19} strokeWidth={2.3} aria-hidden="true" />Nhắc tôi</button><button type="button" onClick={onUndo}><Undo2 size={19} strokeWidth={2.3} aria-hidden="true" />Chọn lại</button></div>;
}

/* ---------------------------------------------------------------- xem cả một danh sách */
export function ListSheet({ picks, question, tone, seen, onPick, onRandom, onClose }: { picks: TodayPicksState; question: PickQuestion; tone: string; seen: string; onPick: (pick: TodayPick) => void; onRandom: (pool: TodayPick[]) => void; onClose: () => void }) {
  const [kind, setKind] = useState(''), shown = question.kinds.find(row => row.label === kind), rows = shown ? shown.picks : question.picks, note = questionNote(picks.clock, question.id, picks.settings), tones = tonesOf(rows, 3);
  return <Sheet title={question.ask} onClose={onClose} className="tp-list" footer={<button type="button" className="tp-main" onClick={() => onRandom(rows.slice(0, 20))}><Dices size={21} strokeWidth={2.2} aria-hidden="true" />Chọn giúp tôi</button>}>
    <header className="tp-cover" data-tone={tone}><Art name={question.art} eager /><h2>{question.ask}</h2><p>{[note.lead, note.note].filter(Boolean).map(part => part.replace(/\.$/, '')).join('. ')}.</p></header>
    {question.kinds.length > 1 && <div className="tp-kinds" role="group" aria-label="Lọc gợi ý">{['', ...question.kinds.map(row => row.label)].map(label => <button type="button" key={label} aria-pressed={label === kind} onClick={() => setKind(label)}>{label || 'Hợp giờ này'}</button>)}</div>}
    <ul className="tp-grid">{rows.map((pick, i) => <li key={pick.id}><button type="button" aria-pressed={pick.id === seen} onClick={() => onPick(pick)}><span className="tp-tile" data-tone={tones[i]}><Art name={pickArt(pick)} eager={i < 12} />{pick.id === seen && <i><Check size={15} strokeWidth={3.6} aria-hidden="true" /></i>}</span><b>{shortName(pick)}</b><span>{picks.ago(pick.id) === 1 ? 'Hôm qua đã chọn' : underName(pick)}</span></button></li>)}</ul>
    {picks.hidden.length > 0 && <p className="tp-hidden">Bạn đã ẩn {picks.hidden.length} gợi ý.<button type="button" onClick={() => picks.showAgain()}>Hiện lại</button></p>}
  </Sheet>;
}

/* ---------------------------------------------------------------- xem kỹ một gợi ý */
function Messages({ lines, value, onChange }: { lines: string[]; value: number; onChange: (index: number) => void }) {
  return <section><h3>{lines.length > 1 ? 'Chọn một câu' : 'Câu có sẵn'}</h3>{lines.length > 1 ? <div className="tp-messages" role="radiogroup" aria-label="Chọn một câu để chép">{lines.map((line, i) => <button type="button" role="radio" aria-checked={i === value} key={line} onClick={() => onChange(i)}><span>{line}</span><i>{i === value && <Check size={15} strokeWidth={3.6} aria-hidden="true" />}</i></button>)}</div> : <div className="tp-messages"><p>{lines[0]}</p></div>}</section>;
}
function Phrases({ rows }: { rows: readonly (readonly string[])[] }) {
  const [silent, setSilent] = useState(false); useEffect(() => () => { try { window.speechSynthesis?.cancel(); } catch { /* không có gì đang đọc */ } }, []);
  return <section><h3>{rows.length} câu dùng được ngay</h3><ul className="tp-phrases">{rows.map(([text, meaning, lang = 'en-US', spoken]) => <li key={text}><span><b>{text}</b>{meaning}</span>{lang && <button type="button" aria-label={`Nghe đọc “${text}”`} onClick={() => setSilent(!speak(spoken ?? text!, lang))}><Volume2 size={21} strokeWidth={2.3} aria-hidden="true" /></button>}</li>)}</ul>{silent && <p className="tp-quiet" role="status">Máy này chưa có giọng đọc.</p>}</section>;
}
const factTitle = (question: PickQuestion, pick: TodayPick) => pick.months ? 'Mùa này' : pick.price ? 'Chuyện món ăn' : question.id === 'save' ? 'Tính ra' : 'Nên biết';
export function PickSheet({ picks, question, pick, again, onTake, onApp, onRemind, onUndo, onHide, onCopied, onClose }: { picks: TodayPicksState; question: PickQuestion; pick: TodayPick; /** Đang bốc ngẫu nhiên thì có nút bốc lại. */ again?: () => void; /** `line`: câu nhắn hay câu mở đầu đang chọn. */ onTake: (line?: string) => void; onApp: (pick: TodayPick) => void; onRemind: () => void; onUndo: () => void; onHide: () => void; onCopied: (done: boolean, what: string) => void; onClose: () => void }) {
  const { clock, settings } = picks, [marked, setMarked] = useState({ pick: pick.id, line: 0 }), line = marked.pick === pick.id ? marked.line : 0, fill = (text: string) => fillText(text, clock.day, settings.city), chosen = picks.chosen[question.id] === pick.id, step = nextStep(pick, onApp), lines = messagesOf(pick, clock.day), reason = pickReason(clock, question.id, pick, settings), general = questionNote(clock, question.id, settings).note, price = priceText(pick), time = timeText(pick);
  const opener = pick.opener && fill(pick.opener);
  return <Sheet title={pick.name} tone={pick.tone} onClose={onClose} className="tp-detail" footer={<>{chosen ? <><p className="tp-done"><Check size={19} strokeWidth={3} aria-hidden="true" />Bạn đã chọn</p><AfterPick question={question} pick={pick} inSheet onOpen={() => undefined} onApp={onApp} onRemind={onRemind} onUndo={onUndo} /></>
    : <><div className="tp-two"><button type="button" className="tp-main" onClick={() => onTake(opener ?? lines[line])}>{actionText(question, pick)}</button>{again ? <button type="button" className="tp-side" onClick={again}><Dices size={21} strokeWidth={2.3} aria-hidden="true" />Bốc lại</button> : step && !opener && <NextButton step={step} className="tp-side" />}</div><button type="button" className="tp-text" onClick={onHide}>Đừng gợi ý nữa</button></>}</>}>
    <figure key={pick.id}><Art name={pickArt(pick)} eager /></figure><h2>{pick.name}</h2><p className="tp-line">{fill(pick.line)}</p>
    {(price || time || pick.place) && <ul className="tp-facts">{price && <li><Wallet size={16} strokeWidth={2.3} aria-hidden="true" />{price}{pick.people === 2 && ' cho 2 người'}</li>}{time && <li><Clock3 size={16} strokeWidth={2.3} aria-hidden="true" />{time}</li>}{pick.place && <li><MapPin size={16} strokeWidth={2.3} aria-hidden="true" />{pick.place}</li>}</ul>}
    {reason !== general && <p className="tp-why"><Clock3 size={19} strokeWidth={2.3} aria-hidden="true" /><span>{reason}</span></p>}
    {pick.fact && <p className="tp-fact"><b>{factTitle(question, pick)}</b>{pick.fact}</p>}
    {opener && <p className="tp-opener"><b>Câu mở đầu</b>{opener}</p>}
    {lines.length > 0 && <Messages lines={lines} value={Math.min(line, lines.length - 1)} onChange={next => setMarked({ pick: pick.id, line: next })} />}
    {pick.shopping && <section><h3>Đồ cần mua</h3><ul className="tp-bullets">{pick.shopping.map(row => <li key={row}>{row}</li>)}</ul><button type="button" className="tp-text" onClick={() => { void copyText(`${pick.name}\n${pick.shopping!.map(row => `- ${row}`).join('\n')}`).then(done => onCopied(done, 'danh sách đi chợ')); }}><Copy size={18} strokeWidth={2.3} aria-hidden="true" />Chép danh sách</button></section>}
    {pick.phrases && <Phrases rows={pick.phrases} />}
    {pick.steps && <section><h3>{pick.stepsTitle ?? (pick.how === 'cook' ? 'Nấu thế nào' : 'Làm thế nào')}</h3>{pick.stepsTitle === 'Nghe thử trước' ? <ul className="tp-bullets">{pick.steps.map(row => <li key={row}>{row}</li>)}</ul> : <ol className="tp-steps">{pick.steps.map(row => <li key={row}>{row}</li>)}</ol>}</section>}
    {pick.tip && <p className="tp-tip">{pick.tip}</p>}
  </Sheet>;
}

/* ---------------------------------------------------------------- lời nhắc */
export function RemindSheet({ picks, text, disabled, onSave, onMore, onClose }: { picks: TodayPicksState; text: string; disabled: boolean; onSave: (title: string, day: string, time: string) => void; onMore: (title: string, day: string, time: string) => void; onClose: () => void }) {
  const [times] = useState(() => reminderTimes(picks.clock)), [title, setTitle] = useState(text), [at, setAt] = useState(0), id = useId(), time = times[at]!, clean = title.trim();
  return <Sheet title="Nhắc bạn điều gì?" onClose={onClose} className="tp-plain"><form onSubmit={event => { event.preventDefault(); if (clean && !disabled) onSave(clean, time.day, time.time); }}>
    <h2 id={id}>{hold('Nhắc bạn điều gì?')}</h2><input value={title} maxLength={150} enterKeyHint="done" autoComplete="off" placeholder="Ví dụ: gọi cho mẹ" aria-labelledby={id} onChange={event => setTitle(event.target.value)} />
    <div className="tp-times" role="group" aria-label="Lúc mấy giờ">{times.map((row, i) => <button type="button" key={row.day + row.time} aria-pressed={i === at} onClick={() => setAt(i)}>{row.label}</button>)}</div>
    <button type="submit" className="tp-main" disabled={!clean || disabled}>Nhắc lúc {time.label.charAt(0).toLocaleLowerCase('vi') + time.label.slice(1)}</button>
    <button type="button" className="tp-text" onClick={() => onMore(clean, time.day, time.time)}><CalendarPlus size={18} strokeWidth={2.3} aria-hidden="true" />Chọn ngày, giờ khác</button>
    <p className="tp-small">{disabled ? 'Bản lưu Nhật ký đang cần đối chiếu nên chưa đặt thêm lời nhắc được.' : 'Lời nhắc nằm trong Lịch và hiện trong Thông báo khi bạn mở app. App chưa gửi thông báo ra màn hình khoá.'}</p></form></Sheet>;
}

/* ---------------------------------------------------------------- sổ ghi */
export type BookPart = 'log' | 'water' | 'meals' | 'habits' | 'chores' | 'evening' | 'blocks' | 'brief';
const BOOK: readonly [part: BookPart, title: string, art: string][] = [['brief', 'Bản tin', 'radio'], ['log', 'Ghi nhanh', 'so'], ['water', 'Nước, năng lượng', 'binh'], ['meals', 'Bữa ăn, giấc ngủ', 'trang'], ['habits', 'Thói quen', 'tap'], ['chores', 'Việc nhà', 'ke'], ['evening', 'Viết buổi tối', 'nhatky'], ['blocks', 'Xếp khung giờ', 'lich']];
export function BookSheet({ onPart, onGoal, onReview, onClose }: { onPart: (part: BookPart) => void; onGoal: () => void; onReview: () => void; onClose: () => void }) {
  return <Sheet title="Sổ ghi của bạn" onClose={onClose} className="tp-plain"><h2>Sổ ghi của bạn</h2><p className="tp-line">Chỉ mở khi bạn muốn ghi hay xem lại.</p>
    <div className="tp-book">{BOOK.map(([part, title, art]) => <button type="button" key={part} onClick={() => onPart(part)}><Art name={art} eager />{title}</button>)}</div>
    <div className="tp-links"><button type="button" onClick={onGoal}><ListChecks size={21} strokeWidth={2.2} aria-hidden="true" /><span>Mục tiêu tháng</span><ChevronRight size={19} strokeWidth={2.3} aria-hidden="true" /></button><button type="button" onClick={onReview}><BookOpen size={21} strokeWidth={2.2} aria-hidden="true" /><span>Nhìn lại 7 ngày, tháng này</span><ChevronRight size={19} strokeWidth={2.3} aria-hidden="true" /></button></div></Sheet>;
}
export { costText };
