'use client';
// Ví · Khung của mọi bảng hình tấm vé, theo các mẫu người dùng chọn ngày 26/12/2026: Ghi khoản chi (mẫu 256), Khoản sắp chi (mẫu 260), Chuyển trang (mẫu 156) và mẫu 266 đến 277.
// Cuống màu ghi số tiền; thân trắng xếp mỗi thông tin thành một dòng, chạm dòng nào thì lựa chọn mở ngay tại chỗ mà vé không đổi chiều cao; phần xé ở chân là nút lưu.
// Kiểu dáng ở app/wallet-ticket.css, phần tính ở lib/wallet-panel.ts. Phần trình bày riêng của từng việc (thẻ đục lỗ, bậc thang, sáu hũ…) ở wallet-ticket-parts.tsx; khung điền dùng chung ở wallet-ticket-form.tsx.
import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode, type RefObject } from 'react';
import { CalendarDays, Check, ChevronDown, ChevronRight, ChevronUp, ChevronsUpDown, CircleAlert, X, type LucideIcon } from 'lucide-react';
import { LifeDialog } from './life-dialog';
import { useAmountField } from './wallet-amount';
import { addAmount, calendarDays, dayCells, dayWords, roundIdeas, type DaySide } from '../lib/wallet-panel';
import { addDay, compactMoney, dayMonth, weekdayShort } from '../lib/wallet-widget';
import { PICTURES, type PictureId } from '../lib/wallet-picture';
import '../app/wallet-ticket.css';

const keep = (e: { preventDefault: () => void }) => e.preventDefault();   // Bấm nút mà ô đang gõ vẫn giữ con trỏ, bàn phím không tụt xuống.
/** Tắt bàn phím trước khi mở phần chọn: con trỏ về lại tấm vé, không rơi ra ngoài bảng. */
export const dropKeyboard = () => { const field = document.activeElement; if (field instanceof HTMLElement && field.matches('input')) field.closest<HTMLElement>('[role="dialog"]')?.focus({ preventScroll: true }); };
const calm = () => typeof matchMedia === 'undefined' || matchMedia('(prefers-reduced-motion: reduce)').matches || document.documentElement.dataset.reduceMotion === 'true';

/* ---- Khung vé */
/** Máy rộng hẹp khác nhau, bàn phím đang mở, cỡ chữ lớn: đo chỗ thật rồi báo cho CSS. `data-wide` là bề ngang đã quy về cỡ chữ thường; `data-tight` là mức thu gọn theo
    chiều cao, dừng ở mức đầu tiên vừa chỗ; số tiền dài thì chữ nhỏ lại để hình dán không che chữ số nào. Không dùng @container vì Safari không quy đổi nó theo zoom của cỡ chữ lớn. */
function useTicketFit() {
  const stub = useRef<HTMLDivElement>(null), fit = useRef<() => void>(() => {});
  useLayoutEffect(() => {
    const top = stub.current, sheet = top?.parentElement, room = sheet?.parentElement;
    if (!top || !sheet || !room) return;
    let before = '', figure = '';
    const measure = () => {
      const body = sheet.querySelector<HTMLElement>('.wt-in'), tear = sheet.querySelector<HTMLElement>('.wt-tear'), wide = top.clientWidth;
      if (!body || !tear || !wide) return;
      const tall = () => body.dataset.long === undefined ? body.scrollHeight : Math.min(body.scrollHeight, 300);   // Danh sách dài vốn để cuộn thì chỉ cần thấy được vài hàng.
      const edge = getComputedStyle(room), free = room.clientHeight - parseFloat(edge.paddingTop) - parseFloat(edge.paddingBottom), zoom = parseFloat(getComputedStyle(top).zoom) || 1;
      const now = () => [wide, free, zoom, top.offsetHeight, tall(), tear.offsetHeight].join();
      if (now() !== before) {
        sheet.dataset.wide = wide < 318 ? 'xs' : wide < 348 ? 's' : wide < 382 ? 'm' : 'l';
        // Chỉ dư vài điểm thì sít các dòng lại một chút (`data-snug`), giữ cuống vé và hình đúng cỡ; dư nhiều mới thu gọn cả vé.
        for (const [level, snug] of [['0', false], ['0', true], ['1', false], ['2', false]] as const) {
          if (snug && !sheet.classList.contains('wt-form')) continue;
          sheet.dataset.tight = level; sheet.toggleAttribute('data-snug', snug); if ((top.offsetHeight + tall() + tear.offsetHeight) * zoom <= free + 3) break;
        }
        body.toggleAttribute('data-still', body.scrollHeight - body.clientHeight < 3);   // Lệch một hai điểm do làm tròn thì không để thân vé nhún theo ngón tay.
        before = now(); figure = '';
      }
      const line = top.querySelector<HTMLElement>('.wt-figure'), note = top.querySelector<HTMLElement>('.wt-sub'), lead = top.querySelector<HTMLElement>('.wt-lead'), text = `${line?.textContent}|${note?.textContent}|${lead?.textContent}`;
      if (text === figure) return;
      figure = text;
      const shrink = (el: HTMLElement | null, need: (el: HTMLElement) => number, most: (el: HTMLElement) => number, least: number) => {
        if (!el) return;
        el.style.removeProperty('--fit');
        const ratio = most(el) / need(el);
        if (ratio < 1) el.style.setProperty('--fit', String(Math.max(least, Math.floor(ratio * 200) / 200)));
      };
      shrink(line, el => el.offsetWidth, el => el.parentElement!.clientWidth, .3); // Dòng nhỏ chỉ thu tới cỡ còn đọc được, dài hơn nữa thì để dấu ba chấm.
      const least = (el: HTMLElement | null) => el ? Math.min(1, Math.max(.78, 12.6 / (parseFloat(getComputedStyle(el).fontSize) * zoom))) : 1;
      for (const el of [note, lead]) { el?.style.removeProperty('--fit'); shrink(el, e => e.scrollWidth, e => e.clientWidth, least(el)); }
    };
    /** Ô đang gõ và chỗ của nó trong thân vé. Khung ô tính theo điểm đã phóng, `scrollTop` thì chưa: chia cho `k` để cỡ chữ lớn không cuộn quá đà. */
    const typing = () => {
      const body = sheet.querySelector<HTMLElement>('.wt-in'), field = document.activeElement;
      if (!body || !field?.matches('input,textarea') || !body.contains(field)) return null;
      const a = field.getBoundingClientRect(), b = body.getBoundingClientRect(), k = b.height / body.offsetHeight || 1;
      return { body, field, a, b, k, at: (a.top - b.top) / k + body.scrollTop };
    };
    /** Đưa ô đang gõ về phần thấy được. Ghi chú dài cao hơn cả thân vé thì giữ đầu ô; ô một dòng mà thân vé còn thấp hơn (máy nhỏ, bàn phím đang mở) thì đặt chữ vào giữa phần còn thấy. */
    const reveal = () => {
      const now = typing(); if (!now) return;
      const { body, field, a, b, k } = now, gap = 14 * k;
      if (field.matches('input') && a.height + 2 * gap > b.height) { body.scrollTop += (a.top + a.bottom - b.top - b.bottom) / 2 / k; return; }
      if (a.bottom > b.bottom - gap) body.scrollTop += Math.min(a.bottom - b.bottom + gap, a.top - b.top - gap) / k; else if (a.top < b.top + gap) body.scrollTop -= (b.top + gap - a.top) / k;
    };
    // Gõ tới đâu vé đổi tới đó (gõ tên thì hàng người cùng chia dài thêm): ô đang gõ bị đẩy đi thì cuộn theo, người dùng tự cuộn thì để yên.
    let held = typing();
    const follow = () => { const now = typing(); if (now && held?.field === now.field && Math.abs(held.at - now.at) > 2) reveal(); held = typing(); }, hold = () => { held = typing(); };
    fit.current = () => { measure(); follow(); }; measure();
    sheet.addEventListener('focusin', hold);
    if (typeof ResizeObserver === 'undefined') return () => sheet.removeEventListener('focusin', hold);
    let frame = 0;
    // Bàn phím vừa mở hoặc đóng: ô đang gõ phải còn trong phần thấy được của thân vé.
    const watch = new ResizeObserver(() => { cancelAnimationFrame(frame); frame = requestAnimationFrame(() => { measure(); reveal(); hold(); }); });
    watch.observe(room);
    return () => { sheet.removeEventListener('focusin', hold); watch.disconnect(); cancelAnimationFrame(frame); };
  }, []);
  useLayoutEffect(() => fit.current());
  return stub;
}

/** Theo dõi từng ô gõ trong vé để biết đã gõ dở gì chưa. `onType` nhận tên ô và chữ đang có trong ô; ghi xong một khoản mà giữ bảng để ghi tiếp (`done`) thì gọi `onFresh`. */
function useTyped(stub: RefObject<HTMLDivElement | null>, on: boolean, done: boolean, onType: (field: string, text: string) => void, onFresh: () => void) {
  const latest = useRef({ onType, onFresh });
  useEffect(() => { latest.current = { onType, onFresh }; });
  useEffect(() => { if (done) latest.current.onFresh(); }, [done]);
  useEffect(() => {
    const sheet = stub.current?.parentElement;
    if (!on || !sheet) return;
    const read = (e: Event) => { const el = e.target; if (el instanceof HTMLInputElement || el instanceof HTMLTextAreaElement) latest.current.onType(el.id || el.getAttribute('aria-label') || el.type, el.value); };
    const add = (e: Event) => { if (e.target instanceof Element && e.target.closest('.wt-adds button')) { latest.current.onType('+', ''); latest.current.onType('+', '+'); } };
    sheet.addEventListener('focusin', read); sheet.addEventListener('input', read); sheet.addEventListener('click', add);
    return () => { sheet.removeEventListener('focusin', read); sheet.removeEventListener('input', read); sheet.removeEventListener('click', add); };
  }, [stub, on]);
}

/** Màu cuống vé nói loại việc: xanh lam là tiền ra và tìm kiếm, vàng là khoản đặt trước, theo dõi, xanh lá là tiền vào, để dành, tím nhạt là đọc hướng dẫn. */
export type TicketTone = 'blue' | 'yellow' | 'green' | 'lilac';
type Frame = readonly [number, number];
/** Chữ trên cuống vé chừa chỗ theo đúng khung của hình dán. */
const artSize = ([w, h]: Frame) => ({ '--art-w': `${w}px`, '--art-h': `${h}px` }) as CSSProperties;
/** Lời báo hiện đè lên phần xé, ngay chỗ ngón tay vừa bấm: thiếu gì trước khi lưu, hoặc vừa ghi xong. `fix` đưa người dùng về đúng ô cần sửa. */
export type TicketSay = { text: string; /** Dòng nhỏ thứ hai. */ more?: string; good?: boolean; fix?: () => void };
type SheetProps = {
  /** Chữ ngắn trên nhãn ở góc vé. */ tag: string; Icon: LucideIcon; /** Chạm nhãn để đổi giữa tiền ra và tiền vào. */ swap?: { label: string; onSwap: () => void };
  art: ReactNode; /** Khung của hình dán khi khác cỡ thường. */ frame?: Frame; stub: ReactNode; tear: ReactNode; say?: TicketSay | null; onHush?: () => void; onClose: () => void; /** Thân vé là danh sách dài để cuộn. */ long?: boolean; children: ReactNode;
};
function TicketSheet({ tag, Icon, swap, art, frame, stub, tear, say, onHush, onClose, long, children, asks, leaving, onStay, onType, onFresh }: SheetProps & { asks: boolean; /** Đang hỏi có bỏ phần vừa nhập không. */ leaving: boolean; onStay: () => void; onType: (field: string, text: string) => void; onFresh: () => void }) {
  const top = useTicketFit(); useTyped(top, asks, !!say?.good, onType, onFresh);
  const name = <><Icon size={17} strokeWidth={2.3} aria-hidden="true" />{tag}</>;
  return <>
    <div className="wt-stub" ref={top} style={frame && artSize(frame)}>
      <div className="wt-head"><h3>{swap ? <button type="button" className="wt-tag" onClick={swap.onSwap}>{name}<ChevronsUpDown size={14} strokeWidth={2.6} aria-hidden="true" /><span className="wt-hear">, {swap.label}</span></button> : <span className="wt-tag">{name}</span>}</h3>
        <button type="button" className="wt-close" aria-label="Đóng" onClick={onClose}><X size={19} strokeWidth={2.5} aria-hidden="true" /></button></div>
      {stub}
    </div>
    {art}
    <div className="wt-body"><div className="wt-in" data-long={long ? '' : undefined}>{children}</div></div>
    <div className="wt-tear">{tear}
      {say && (say.good ? <p className="wt-say" data-good="" role="status"><Check size={21} strokeWidth={2.8} aria-hidden="true" /><span>{say.text}{say.more && <small>{say.more}</small>}</span></p>
        : <div role="alert"><button type="button" className="wt-say" onClick={() => { onHush?.(); say.fix?.(); }}><CircleAlert size={21} strokeWidth={2.4} aria-hidden="true" /><span>{say.text}</span></button></div>)}
      {leaving && <div className="wt-leave" role="alert"><span>Bỏ phần vừa nhập?</span><button type="button" onClick={onClose}>Bỏ</button><button type="button" data-main="" onClick={onStay}>Nhập tiếp</button></div>}</div>
  </>;
}
/** `title` là tên đầy đủ của bảng cho trình đọc màn hình; `tag` là chữ in trên nhãn. `asks`: bảng để nhập, nên lỡ chạm ra ngoài hoặc vuốt quay lại khi đã gõ dở thì hỏi một câu; nút X thì đóng ngay. */
export function WalletTicket({ title, tone = 'blue', className, asks, ...sheet }: SheetProps & { title: string; tone?: TicketTone; className?: string; asks?: boolean }) {
  // Mỗi ô nhớ chữ lúc đầu và chữ lúc này: gõ rồi trả về như cũ thì coi như chưa gõ gì.
  const fields = useRef(new Map<string, readonly [first: string, now: string]>()), [leaving, setLeaving] = useState(false), stay = () => setLeaving(false);
  const type = (field: string, text: string) => { fields.current.set(field, [fields.current.get(field)?.[0] ?? text, text]); stay(); };
  // Vé vừa mở thì lời báo nổi của việc trước được cất đi (app/page.tsx nghe sự kiện này), để không nằm đè lên vé.
  useEffect(() => { window.dispatchEvent(new window.Event('ttl-ticket-open')); }, []);
  const away = () => { if (leaving) stay(); else if ([...fields.current.values()].some(([first, now]) => first !== now)) setLeaving(true); else sheet.onClose(); };
  return <LifeDialog presentation="card" className={className ? `wt ${className}` : 'wt'} title={title} tone={tone} initialFocus="panel" onClose={away}><TicketSheet {...sheet} asks={!!asks} leaving={leaving} onStay={stay} onType={type} onFresh={() => fields.current.clear()} /></LifeDialog>;
}

type Boxed = { src: string; width: number; height: number; box: readonly [number, number, number, number] };
/** Đặt hình vừa khung theo khung thật của vật, bỏ lề trong suốt của tệp: hình nào cũng to đều và nằm giữa. */
function BoxedImage({ from: { src, width, height, box: [left, top, right, bottom] }, frame: [w, h], edge = 0 }: { from: Boxed; frame: Frame; edge?: number }) {
  const scale = Math.min(w / (right - left), h / (bottom - top)), px = (n: number) => `${Math.round(n * 100) / 100}px`;
  return <img src={src} width={width} height={height} alt="" decoding="async" draggable={false} style={{ width: px(width * scale), left: px(edge + (w - (right + left) * scale) / 2), top: px(edge + (h - (bottom + top) * scale) / 2) }} />;
}
/** Hình nhỏ trong nút và trong ô trang. */
export const TicketPic = ({ id, frame }: { id: PictureId; frame: Frame }) => <span className="wt-pic" aria-hidden="true" style={{ width: frame[0], height: frame[1] }}><BoxedImage from={PICTURES[id]} frame={frame} /></span>;

/** Safari cắt bóng của hình ngay sát khung có bộ lọc, nên khung hình dán chừa thêm khoảng này mỗi bên (cùng số với --art-edge). */
const EDGE = 22;
/** Hình dán trên cuống vé. Ba hình hay gặp nhất có bản nét hơn: hiện bản đã có sẵn trước, bản nét tải xong thì thay vào đúng chỗ. */
const sharp = (src: string, width: number, height: number): Boxed => ({ src, width, height, box: [0, 0, width, height] });
const SHARP: Partial<Record<PictureId, Boxed>> = { meal: sharp('/panel-designs/meal-large-v1.webp', 620, 586), power: sharp('/panel-designs/power-large-v1.webp', 414, 620), shopping: sharp('/panel-designs/shopping-large-v1.webp', 560, 549) };
export function TicketArt({ id, frame = [138, 131] }: { id: PictureId; frame?: Frame }) {
  const better = SHARP[id], [ready, setReady] = useState<PictureId | null>(null);
  useEffect(() => {
    if (!better || typeof Image === 'undefined') return;
    let here = true; const image = new Image(); image.src = better.src;
    image.decode().then(() => { if (here) setReady(id); }, () => { /* chưa tải được thì giữ bản đang có */ });
    return () => { here = false; };
  }, [id, better]);
  return <TicketSticker frame={frame}><BoxedImage key={id} from={better && ready === id ? better : PICTURES[id]} frame={frame} edge={EDGE} /></TicketSticker>;
}
/** Hình dán không nằm trong kho hình chung, ví dụ chiếc hũ vẽ theo mức tiền. */
export const TicketSticker = ({ frame, children }: { frame: Frame; children: ReactNode }) => <span className="wt-art" aria-hidden="true" style={{ width: frame[0] + 2 * EDGE, height: frame[1] + 2 * EDGE, ...artSize(frame) }}>{children}</span>;

/* ---- Cuống vé */
/** Số tiền viết to trên cuống vé, chạm vào là gõ. Số vừa có từ nút cộng nhanh hay gợi ý thì chạm vào sẽ chọn cả số, gõ là thay luôn. */
export function TicketAmount({ label = 'Số tiền', id: name, value, onChange, max = 2_000_000_000, digits }: { label?: string; id: string; value: string; onChange: (value: string) => void; max?: number; digits?: number }) {
  const typed = useRef(value), { field, plain, shown, input } = useAmountField({ value, max, digits, onChange: next => { typed.current = next; onChange(next); } });
  return <div className="wt-amount" onClick={() => field.current?.focus()}><span className="wt-figure" data-empty={!value || undefined}><span className="wt-type"><i aria-hidden="true">{shown || '0'}</i>
    <input {...input} id={name} placeholder="0" aria-label={label} onFocus={() => { if (value && typed.current !== value) setTimeout(() => field.current?.setSelectionRange(0, 99), 0); }} /></span>{plain && <b aria-hidden="true">₫</b>}</span></div>;
}
const brief = (value: number) => compactMoney(value).join('');
const STEPS = [10_000, 50_000, 100_000, 500_000] as const;
/** Hàng cộng nhanh. Vừa gõ một, hai, ba chữ số thì đổi thành các số tròn của chữ số ấy (35 → 35K, 350K, 3,5tr, 35tr), khỏi phải gõ thêm số 0. */
export function TicketAdds({ value, onChange, steps = STEPS, max }: { value: string; onChange: (value: string) => void; steps?: readonly number[]; max?: number }) {
  const round = roundIdeas(value, max);
  return <div className="wt-adds" role="group" aria-label={round.length ? 'Số tròn gợi ý' : 'Cộng nhanh'}>{round.length ? round.map((sum, i) => <button type="button" key={i} onMouseDown={keep} onClick={() => onChange(String(sum))}>{brief(sum)}</button>)
    : steps.map((step, i) => <button type="button" key={i} onMouseDown={keep} onClick={() => onChange(addAmount(value, step, max))}>+{brief(step)}</button>)}</div>;
}

/* ---- Thân vé: hàng nút có hình */
export type TicketChip<T> = { key: string; label: string; picture?: PictureId; note?: string; data: T };
/** Hàng nút trượt ngang. Nút đang chọn luôn nằm trong tầm mắt, nút đứng trước nó hiện trọn, không bị cắt chữ. */
export function TicketChips<T>({ label, items, picked, onPick, hold }: { label: string; items: readonly TicketChip<T>[]; picked: string | null; onPick: (item: TicketChip<T>) => void; /** Đang gõ ở ô khác thì bấm nút vẫn giữ con trỏ. */ hold?: boolean }) {
  const row = useRef<HTMLDivElement>(null), shown = useRef(false);
  useLayoutEffect(() => {
    const box = row.current, on = box?.querySelector<HTMLElement>('[aria-pressed="true"]'), first = box?.firstElementChild as HTMLElement | null | undefined;
    if (!box || !first) return;
    // Nút đang chọn luôn thấy trọn, chừa cho thấy nút đứng trước nó; hai nút không vừa một hàng thì chỉ hé một chút nút trước.
    const from = on ? (on.previousElementSibling as HTMLElement | null)?.offsetLeft ?? first.offsetLeft : first.offsetLeft, left = on && on.offsetLeft + on.offsetWidth - from > box.clientWidth - 34 ? on.offsetLeft - first.offsetLeft - 24 : from - first.offsetLeft;
    if (shown.current && !calm()) box.scrollTo({ left, behavior: 'smooth' }); else box.scrollLeft = left;
    shown.current = true;
  }, [picked, items.length]);
  return <div className="wt-chips" role="group" aria-label={label} ref={row}>{items.map(item => <button type="button" key={item.key} data-plain={item.picture ? undefined : ''} aria-pressed={item.key === picked} onMouseDown={hold ? keep : undefined} onClick={() => onPick(item)}>{item.picture && <TicketPic id={item.picture} frame={[36, 33]} />}<span>{item.label}{item.note && <small>{item.note}</small>}</span></button>)}</div>;
}

/* ---- Thân vé: từng dòng */
export type RowTone = 'yellow' | 'late' | 'mint' | 'sky' | 'violet' | 'pink';
type RowHead = { tone: RowTone; Icon: LucideIcon; label: string };
export const RowIcon = ({ tone, Icon }: Omit<RowHead, 'label'>) => <i className="wt-ic" data-tone={tone} aria-hidden="true"><Icon size={18} strokeWidth={2.3} /></i>;
/** Một dòng: biểu tượng, tên, giá trị. Có `onOpen` thì chạm vào để chọn; `soft` là giá trị chưa có gì, chữ nhạt hơn; `sum` là số tiền, chữ số đều bề ngang. */
export function TicketRow({ tone, Icon, label, value, soft, bad, good, sum, name, onOpen }: RowHead & { value: ReactNode; soft?: boolean; bad?: boolean; good?: boolean; sum?: boolean; /** Để trả con trỏ bàn phím về đúng dòng khi chọn xong. */ name?: string; onOpen?: () => void }) {
  const inside = <><RowIcon tone={tone} Icon={Icon} /><span>{label}</span><b data-soft={soft || undefined} data-bad={bad || undefined} data-good={good || undefined} data-sum={sum || undefined}>{value}</b></>;
  return onOpen ? <button type="button" className="wt-row" data-row={name} aria-expanded="false" onClick={onOpen}>{inside}<ChevronsUpDown size={15} strokeWidth={2.5} aria-hidden="true" /></button> : <div className="wt-row">{inside}</div>;
}
/** Dòng dẫn sang một bảng khác, hoặc mở trang chi tiết trong cùng bảng. */
export const TicketLink = ({ tone, Icon, label, value, bad, name, onOpen }: RowHead & { value?: string; bad?: boolean; name?: string; onOpen: () => void }) => <button type="button" className="wt-row wt-link" data-row={name} data-bad={bad || undefined} onClick={onOpen}><RowIcon tone={tone} Icon={Icon} /><span>{label}</span>{value && <b>{value}</b>}<ChevronRight size={18} strokeWidth={2.5} aria-hidden="true" /></button>;
type TextProps = { label: string; value: string; onChange: (value: string) => void; placeholder: string; max: number; id: string; /** Chỉ gõ số thì mở bàn phím số. */ keys?: 'numeric' | 'decimal'; onFocus?: () => void; onBlur?: () => void };
/** Ô gõ nằm ở phần giá trị của một dòng, chữ căn phải như các dòng khác. */
export const RowInput = ({ label, value, onChange, placeholder, max, id, keys, onFocus, onBlur }: TextProps) => <input id={id} value={value} maxLength={max} inputMode={keys} placeholder={placeholder} aria-label={label} autoComplete="off" enterKeyHint="done" onFocus={onFocus} onBlur={onBlur} onChange={e => onChange(e.target.value)} onKeyDown={e => { if (e.key === 'Enter' && !e.nativeEvent.isComposing) { e.preventDefault(); dropKeyboard(); } }} />;
/** Dòng gõ chữ; `after` là nút nhỏ ở cuối dòng, `unit` là đơn vị viết liền sau số đang gõ. */
export function TicketText({ tone, Icon, after, unit, ...text }: Omit<RowHead, 'label'> & TextProps & { after?: ReactNode; unit?: string }) {
  return <div className="wt-row" data-field=""><label><RowIcon tone={tone} Icon={Icon} /><span>{text.label}</span><RowInput {...text} />{unit && text.value !== '' && <em>{unit}</em>}</label>{after}</div>;
}
/** Dòng gõ một số tiền phụ (hạn mức, đang có, lương mỗi giờ), cùng cách gõ với số tiền trên cuống vé. */
export function TicketMoney({ tone, Icon, label, value, onChange, placeholder = '0 ₫', max, digits, id }: RowHead & { value: string; onChange: (value: string) => void; placeholder?: string; max?: number; digits?: number; id: string }) {
  const { plain, input } = useAmountField({ value, onChange, max, digits });
  return <div className="wt-row" data-field="" data-money=""><label><RowIcon tone={tone} Icon={Icon} /><span>{label}</span><input {...input} data-long={input.value.length > 11 || undefined} id={id} placeholder={placeholder} aria-label={label} enterKeyHint="done" onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); dropKeyboard(); } }} />{plain && value !== '' && <em aria-hidden="true">₫</em>}</label></div>;
}
/** Dòng có công tắc, cả dòng là vùng chạm. */
export function TicketSwitch({ tone, Icon, label, hint, checked, onChange }: RowHead & { hint?: string; checked: boolean; onChange: (on: boolean) => void }) {
  return <button type="button" className="wt-row wt-switch" role="switch" aria-checked={checked} aria-label={hint ? `${label}, ${hint}` : label} onClick={() => onChange(!checked)}><RowIcon tone={tone} Icon={Icon} /><span>{label}</span><u aria-hidden="true" /></button>;
}
/** Danh sách các dòng. Mở một dòng (`open`) thì dòng ấy lên đầu, lựa chọn nằm ngay dưới, khung vẫn cao như cũ; `tall` lấy thêm chỗ của hàng nút phía trên cho tờ lịch.
    `fold`: trong danh sách có một dòng gập đang mở. `least`: chỗ chọn cần ít nhất bấy nhiêu điểm. `page`: phần mở ra là một trang có các dòng riêng, cao theo nội dung.
    Mở và khép xong con trỏ bàn phím đi theo, người dùng bàn phím hay trình đọc màn hình không bị rơi về đầu trang. */
export function TicketList({ rows, open, tall, fold, children }: { rows: number; open?: (RowHead & { name: string; value: string; least?: number; page?: boolean; onClose: () => void; body: ReactNode }) | null; tall?: boolean; fold?: boolean; children: ReactNode }) {
  const box = useRef<HTMLDivElement>(null), last = useRef<string | null>(null), name = open?.name ?? null;
  useEffect(() => {
    const before = last.current; last.current = name;
    if (before === name || !box.current?.isConnected) return;
    if (document.activeElement && document.activeElement !== document.body) return;
    (name ? box.current.querySelector<HTMLElement>('.wt-row') : box.current.querySelector<HTMLElement>(`[data-row="${before!.split('/')[0]}"]`))?.focus({ preventScroll: true });
  }, [name]);
  return <div className="wt-list" ref={box} data-open={open ? '' : undefined} data-tall={tall || undefined} data-fold={fold || undefined} style={{ '--rows': rows, ...(open?.least ? { '--least': `${open.least}px`, '--weeks': Math.max(5, Math.floor((open.least - 20) / 42)) } : {}) } as CSSProperties}>{open ? <>
    <button type="button" className="wt-row" aria-expanded="true" onClick={open.onClose}><RowIcon tone={open.tone} Icon={open.Icon} /><span>{open.label}</span><b>{open.value}</b><ChevronUp size={18} strokeWidth={2.6} aria-hidden="true" /></button>
    <div className="wt-choose" data-page={open.page || undefined} key={open.name}>{open.body}</div></> : children}</div>;
}
/** Dòng mở tại chỗ: lựa chọn thả xuống ngay dưới dòng, các dòng khác vẫn thấy giá trị. `field` là ô gõ thay cho giá trị ở bên phải;
    `fixed`: bảng chỉ có một dòng để chọn nên dòng này luôn mở, không có mũi tên. */
export function TicketFold({ tone, Icon, label, value, field, soft, name: row, open, fixed, onOpen, children }: RowHead & { value?: string; /** Để trả con trỏ bàn phím về đúng dòng khi đóng tờ lịch. */ name?: string; field?: ReactNode; soft?: boolean; open: boolean; fixed?: boolean; onOpen: () => void; children: ReactNode }) {
  const turn = !fixed && <ChevronDown size={18} strokeWidth={2.5} aria-hidden="true" />, name = <><RowIcon tone={tone} Icon={Icon} /><span>{label}</span></>, shown = <b data-soft={soft || undefined}>{value}</b>;
  return <>
    {field ? <div className="wt-row" data-field=""><label>{name}{field}</label>{turn && <button type="button" className="wt-turn" aria-expanded={open} aria-label={`Gợi ý ${label.toLocaleLowerCase('vi')}`} onMouseDown={keep} onClick={onOpen}>{turn}</button>}</div>
      : fixed ? <div className="wt-row">{name}{shown}</div> : <button type="button" className="wt-row wt-turn" data-row={row} aria-expanded={open} onClick={onOpen}>{name}{shown}{turn}</button>}
    <div className="wt-fold" data-open={open || undefined} inert={!open}><div>{children}</div></div>
  </>;
}

/* ---- Lựa chọn trong một dòng */
type DayPick = { value: string; onPick: (day: string) => void; today: string; side: DaySide; /** Ngày đã có khoản khác. */ marks?: ReadonlySet<string>; /** Chỉ chọn được trong khoảng này. */ min?: string; max?: string };
const outside = (day: string, { min, max }: Pick<DayPick, 'min' | 'max'>) => (!!min && day < min) || (!!max && day > max);
const near = (day: string, today: string) => day === today ? 'Nay' : day === addDay(today, 1) ? 'Mai' : day === addDay(today, -1) ? 'Qua' : weekdayShort(day);
const DayCell = ({ day, value, onPick, today, side, marks, min, max }: DayPick & { day: string }) => <button type="button" aria-pressed={day === value} disabled={outside(day, { min, max })} aria-label={`${dayWords(day, today, side)}${marks?.has(day) ? ', đã có khoản' : ''}`} onClick={() => onPick(day)}><span>{near(day, today)}</span><b>{Number(day.slice(8))}</b></button>;
/** Ô cuối của dải ngày: mở lịch cho mọi ngày khác; đang chọn một ngày xa thì ô này ghi luôn ngày đó. */
const MoreDays = ({ value, far, onMore }: { value: string; far: boolean; onMore: () => void }) => <button type="button" aria-pressed={far} aria-label={far ? `Đang chọn ${dayMonth(value)}, mở lịch để đổi` : 'Chọn ngày khác trên lịch'} onClick={onMore}><span>{far ? weekdayShort(value) : 'Khác'}</span>{far ? <b data-far="">{dayMonth(value)}</b> : <CalendarDays size={21} strokeWidth={2.2} aria-hidden="true" />}</button>;
/** Dải bảy ô: sáu ngày gần nhất và ô mở lịch. Khoản đã qua thì ô mở lịch đứng đầu, hôm nay đứng cuối. `weeks`: hai hàng, mười ba ngày. */
export function TicketDays({ onMore, weeks, ...pick }: DayPick & { onMore: () => void; weeks?: boolean }) {
  const { value, today, side } = pick, days = weeks ? Array.from({ length: 13 }, (_, i) => addDay(today, side === 'next' ? i : i - 12)) : dayCells(today, side).map(c => c.day).slice(...side === 'next' ? [0, 6] : [1]);
  const more = <MoreDays value={value} far={value !== '' && !days.includes(value)} onMore={onMore} />, cells = days.map(day => <DayCell key={day} day={day} {...pick} />);
  return <div className="wt-days" data-weeks={weeks || undefined} role="group" aria-label="Chọn ngày">{side === 'next' ? <>{cells}{more}</> : <>{more}{cells}</>}</div>;
}
/** Tờ lịch cuộn dọc, mỗi hàng một tuần, ngày đầu tháng ghi kèm tháng. `onMonth` báo tháng đang thấy để ghi lên dòng đầu. */
export function TicketCalendar({ value, onPick, today, side, marks, min, max, onMonth }: DayPick & { onMonth: (month: string) => void }) {
  const [days] = useState(() => calendarDays(today, side, value)), grid = useRef<HTMLDivElement>(null), said = useRef('');
  const row = () => grid.current ? grid.current.scrollHeight / (days.length / 7) : 0;
  const tell = () => {
    const box = grid.current, tall = row(); if (!box || !tall) return;
    const at = side === 'next' ? Math.round(box.scrollTop / tall) * 7 + 6 : (Math.round((box.scrollTop + box.clientHeight) / tall) - 1) * 7, month = (days[Math.min(days.length - 1, Math.max(0, at))] ?? today).slice(0, 7);
    if (month !== said.current) { said.current = month; onMonth(month); }
  };
  useLayoutEffect(() => {
    const box = grid.current, tall = row(); if (!box || !tall) return;
    const week = (day: string) => Math.floor(days.indexOf(day) / 7), here = week(today), picked = value ? week(value) : here, seen = Math.floor(box.clientHeight / tall);
    // Khoản sắp tới: tuần này ở trên cùng; khoản đã qua: tuần này ở dưới cùng. Ngày đang chọn ở xa thì đưa nó vào giữa.
    box.scrollTop = (side === 'next' ? picked >= here && picked < here + seen ? here : picked - 1 : picked > here - seen ? here + 1 - box.clientHeight / tall : picked - 1) * tall;
    tell();
    // eslint-disable-next-line react-hooks/exhaustive-deps -- chỉ đặt chỗ đứng một lần khi tờ lịch vừa mở
  }, []);
  return <div className="wt-calendar"><p aria-hidden="true">{['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'].map(name => <span key={name}>{name}</span>)}</p>
    <div ref={grid} role="group" aria-label="Chọn ngày trên lịch" onScroll={tell}>{days.map(day => { const first = day.endsWith('-01'), past = day < today; return <button type="button" key={day} aria-pressed={day === value} disabled={(side === 'past' && day > today) || outside(day, { min, max })} data-off={(side === 'next' && past) || undefined} data-today={day === today || undefined} aria-label={`${dayWords(day, today, side)}${marks?.has(day) ? ', đã có khoản' : ''}`} onClick={() => onPick(day)}>{first ? <em>1/{Number(day.slice(5, 7))}</em> : Number(day.slice(8))}{marks?.has(day) && <i aria-hidden="true" />}</button>; })}</div></div>;
}
/** Vài lựa chọn xếp ô. `picture` là hình 3D bên trái, `art` là hình trong kho hình chung; `Icon` là biểu tượng ở trên, chữ ở dưới. Ba cột: hình ở trên, đủ chín danh mục trong một lưới.
    Chạm lại ô đang chọn để bỏ khi `onPick` cho phép. */
export type TicketTile<T> = { id: T; label: string; note?: string; picture?: string; art?: PictureId; Icon?: LucideIcon; tone?: RowTone; aria?: string };
export function TicketTiles<T extends string>({ label, items, value, onPick, columns = 2 }: { label: string; items: readonly TicketTile<T>[]; value: T | null; onPick: (id: T) => void; columns?: 2 | 3 | 4 }) {
  return <div className="wt-tiles" role="group" aria-label={label} data-columns={columns} data-many={items.length > columns * 2 || undefined}>{items.map(({ id, label: text, note, picture, art, Icon, tone, aria }) => <button type="button" key={id} data-plain={picture || art || Icon ? undefined : ''} aria-pressed={id === value} aria-label={aria} onClick={() => onPick(id)}>{picture && <img src={picture} alt="" width={45} height={41} draggable={false} />}{art && <TicketPic id={art} frame={columns === 3 ? [44, 38] : [38, 35]} />}{Icon && tone && <RowIcon tone={tone} Icon={Icon} />}<span>{text}{note && <small>{note}</small>}</span></button>)}</div>;
}
/** Vài lựa chọn chỉ có chữ, chia đều một hàng. */
export const TicketWords = <T extends string>({ label, items, value, onPick }: { label: string; items: readonly { id: T; label: string; aria?: string }[]; value: T; onPick: (id: T) => void }) => <div className="wt-words" role="group" aria-label={label} data-many={items.length > 5 || undefined}>{items.map(({ id, label: text, aria }) => <button type="button" key={id} aria-label={aria === text ? undefined : aria} aria-pressed={id === value} onClick={() => onPick(id)}>{text}</button>)}</div>;

/** Vài mốc ngày có tên (hết tuần, cuối tháng) thay cho dải bảy ngày; ô cuối mở lịch cho mọi ngày khác. */
export const TicketMarks = ({ items, value, onPick, onMore }: { items: readonly { day: string; top: string; text: string }[]; value: string; onPick: (day: string) => void; /** Không có khi tờ lịch đã nằm ngay dưới. */ onMore?: () => void }) => {
  const far = value !== '' && !items.some(m => m.day === value);
  return <div className="wt-marks" role="group" aria-label="Chọn mốc ngày">{items.map(m => <button type="button" key={m.day} aria-pressed={m.day === value} onClick={() => onPick(m.day)}><span>{m.top}</span><b>{m.text}</b></button>)}
    {onMore && <button type="button" aria-pressed={far} aria-label={far ? `Đang chọn ${dayMonth(value)}, mở lịch để đổi` : 'Chọn ngày khác trên lịch'} onClick={onMore}><span>Ngày khác</span>{far ? <b>{dayMonth(value)}</b> : <CalendarDays size={21} strokeWidth={2.2} aria-hidden="true" />}</button>}</div>;
};

/* ---- Phần xé */
/** Nút lưu chiếm phần rộng; phần nhỏ bên trái (ghi tiếp, xoá) ngăn bằng nét đứt. */
export const TicketTear = ({ save, onSave, Icon = Check, before, side, link }: { save: string; onSave: () => void; Icon?: LucideIcon; /** Biểu tượng đứng trước chữ. */ before?: boolean; /** Nút lưu là một lối tải tệp. */ link?: { href: string; download: string }; side?: { label: string; Icon: LucideIcon; aria?: string; onClick: () => void } }) => {
  const mark = <Icon size={22} strokeWidth={before ? 2.6 : 2.8} aria-hidden="true" />;
  return <>{side && <button type="button" className="wt-side" aria-label={side.aria} onMouseDown={keep} onClick={side.onClick}><side.Icon size={20} strokeWidth={2.5} aria-hidden="true" />{side.label}</button>}{link ? <a className="wt-save" {...link}><span>{save}</span>{mark}</a> : <button type="button" className="wt-save" onClick={onSave}>{before && mark}<span>{save}</span>{!before && mark}</button>}</>;
};
