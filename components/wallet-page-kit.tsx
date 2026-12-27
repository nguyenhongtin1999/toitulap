'use client';
// Ví · Phần dùng chung của mọi trang trong Ví (thiết kế lại ngày 27/12/2026; phần thêm cho các trang nhiều mục ở wallet-page-parts.tsx). Trang nào cũng đi theo một thứ tự: thanh chọn phần, thẻ màu đậm mang con số chính,
// các thẻ trắng bên dưới, rồi phần mẹo. Cùng khung, cùng bảng màu với các thẻ ở trang chính (app/wallet-home-cards.css); phần riêng ở app/wallet-pages.css.
// Màu của thẻ đậm theo loại việc, giống các bảng tấm vé: xanh lam là tiền ra, vàng là đặt trước và cùng chia, xanh lá là để dành, tím nhạt là đọc lại.
// Chỉ trình bày số liệu nơi gọi đưa vào, không tự tính và không lưu gì.
import { useEffect, useRef, useState, type CSSProperties, type PointerEvent, type ReactNode } from 'react';
import { Check, ChevronLeft, ChevronRight, Eye, EyeOff, Plus, Undo2, type LucideIcon } from 'lucide-react';
import { Pic } from './wallet-home-cards';
import { useAmountField, useDigitsText } from './wallet-amount';
import { barScale, type DaySpent } from '../lib/wallet-pages';
import { compactMoney, weekdayShort } from '../lib/wallet-widget';
import type { PictureId } from '../lib/wallet-picture';
import { WALLET_GUIDES, type WalletGuide, type WalletTool } from '../content/wallet-guides';
import '../app/wallet-pages.css';

/** Màu của từng ô: cùng tên với bảng màu ở trang chính. */
export type PageTone = 'yellow' | 'peach' | 'sky' | 'violet' | 'mint' | 'pink' | 'aqua' | 'lime' | 'gray';
/** Khung của cả trang; `.wh` mang bảng màu và cỡ chữ theo bề ngang máy của trang chính. */
export const WalletPage = ({ name, children }: { name: string; children: ReactNode }) => <div className="wh wq" data-page={name}>{children}</div>;

/** Một số tiền: chữ ₫ nhỏ hơn con số để đọc số trước. */
export const Sum = ({ children }: { children: string }) => children.endsWith('₫') ? <>{children.slice(0, -1).trimEnd()}<small>₫</small></> : <>{children}</>;
/** Số dài thì chữ nhỏ lại để vẫn trọn một dòng (187.500.000 ₫ là 13 ký tự). */
export const sized = (text: string, m = 13, s = 15) => text.length >= s ? 's' : text.length >= m ? 'm' : undefined;

/* ---- Thanh chọn phần của trang */
export function PageTabs<T extends string>({ label, items, value, onPick }: { label: string; items: readonly { id: T; label: string; Icon: LucideIcon; /** Số việc cần để ý ở phần này. */ badge?: number }[]; value: T; onPick: (id: T) => void }) {
  return <div className="wq-tabs" role="tablist" data-n={items.length} aria-label={label} style={{ '--n': items.length, '--at': Math.max(0, items.findIndex(i => i.id === value)) } as CSSProperties}>{items.map(({ id, label: name, Icon, badge }) =>
    <button type="button" role="tab" key={id} aria-selected={id === value} onClick={() => onPick(id)}>{!badge && <Icon size={17} strokeWidth={2.3} aria-hidden="true" />}{name}{!!badge && <i><span className="wq-hear">, </span>{badge}<span className="wq-hear"> mục cần xem</span></i>}</button>)}</div>;
}

/* ---- Thẻ đầu trang */
export type HeroHue = 'blue' | 'yellow' | 'green' | 'lilac' | 'red';
/** Thẻ màu đậm mở đầu mỗi phần: nhãn, câu dẫn, con số chính, rồi tới phần riêng của trang. */
export function PageHero({ hue, label, tag, picture, lead, value, size, sub, bad, children }: { hue: HeroHue; label: string; tag: ReactNode; picture: PictureId; lead: ReactNode; /** Con số chính; nơi gọi có thể đưa vào ô nhập hoặc nút nhập. */ value: ReactNode; size?: 's' | 'm'; sub?: ReactNode; bad?: boolean; children?: ReactNode }) {
  return <section className="wh-card wq-hero" data-hue={hue} aria-label={label}>
    {tag}
    <Pic id={picture} className="wh-scene" />
    <div className="wh-say" aria-live="polite"><p>{lead}</p>{typeof value === 'string' ? <strong data-size={size} data-short={bad || undefined}>{value}</strong> : value}</div>
    {sub !== undefined && <p className="wq-sub">{sub}</p>}
    {children}
  </section>;
}
/** Nhãn của thẻ đầu trang, có thể chạm để sửa. */
export const HeroTag = ({ Icon, children, end, label, onClick }: { Icon?: LucideIcon; children: ReactNode; /** Dấu ở cuối nhãn khi nhãn chạm được. */ end?: ReactNode; label?: string; onClick?: () => void }) => {
  const inside = <>{Icon && <Icon size={17} strokeWidth={2.5} aria-hidden="true" />}<span>{children}</span>{end}</>;
  return <h2 className="wq-tag">{onClick ? <button type="button" aria-label={label} onClick={onClick}>{inside}</button> : <span>{inside}</span>}</h2>;
};
/** Nhãn đổi tháng: tên tháng ở giữa, hai mũi tên hai bên. */
export const MonthTag = ({ month, today, onMonth }: { month: string; today: string; onMonth: (step: 1 | -1) => void }) => <div className="wq-tag wq-month" role="group" aria-label="Chọn tháng">
  <button type="button" aria-label="Tháng trước" onClick={() => onMonth(-1)}><ChevronLeft size={19} strokeWidth={2.7} aria-hidden="true" /></button><h2 aria-live="polite">Tháng {Number(month.slice(5))}{month.slice(0, 4) !== today.slice(0, 4) && `/${month.slice(0, 4)}`}</h2><button type="button" aria-label="Tháng sau" disabled={month >= today.slice(0, 7)} onClick={() => onMonth(1)}><ChevronRight size={19} strokeWidth={2.7} aria-hidden="true" /></button>
</div>;
/** Nút ẩn, hiện số tiền ngay cạnh câu dẫn; cùng một lựa chọn với nút ở trang chính. */
export const HideButton = ({ hidden, onToggle }: { hidden: boolean; onToggle: () => void }) => <button type="button" className="wq-eye" aria-pressed={hidden} aria-label={hidden ? 'Hiện số tiền' : 'Ẩn số tiền'} onClick={onToggle}>{hidden ? <EyeOff size={17} strokeWidth={2.3} aria-hidden="true" /> : <Eye size={17} strokeWidth={2.3} aria-hidden="true" />}</button>;
/** Vài con số ở chân thẻ. */
export const HeroStats = ({ items }: { items: readonly (readonly [value: ReactNode, label: string, bad?: boolean])[] }) => <div className="wh-foot wh-stats">{items.map(([value, label, bad]) => <p key={label} data-short={bad || undefined}><b>{value}</b>{label}</p>)}</div>;

/** Con số chính gõ được ngay trên thẻ: tự chấm hàng nghìn, nhận cả “860k”, “1tr2”. Chữ ẩn phía sau giữ bề ngang để dấu ₫ luôn đứng sát số. */
export function HeroAmount({ label, value, onChange, hint = 'Nhập số tiền' }: { label: string; value: string; onChange: (value: string) => void; hint?: string }) {
  const [text, write] = useDigitsText(value, onChange), { plain, shown, input } = useAmountField({ value: text, onChange: write, digits: 11, max: 99_999_999_999 });
  return <label className="wq-amount" data-empty={!text || undefined} data-size={sized(shown, 11, 13)}><span><i aria-hidden="true">{shown || hint}</i><input {...input} placeholder={hint} aria-label={label} enterKeyHint="done" onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); e.currentTarget.blur(); } }} /></span>{plain && text !== '' && <b aria-hidden="true">₫</b>}{!text && <Plus aria-hidden="true" />}</label>;
}
/** Dòng tiền phụ gõ ngay trong thẻ trắng: tên bên trái, số bên phải. */
export function MoneyLine({ label, value, onChange, sign, hidden, hint = '0 ₫' }: { label: string; value: string; onChange: (value: string) => void; sign?: '−' | '+'; /** Chữ mờ khi còn trống, ví dụ mức app đang lấy thay. */ hint?: string; /** Đang ẩn số tiền: số đã gõ cũng che đi, bấm hiện lại thì sửa được. */ hidden?: boolean }) {
  const [text, write] = useDigitsText(value, onChange), { plain, shown, input } = useAmountField({ value: text, onChange: write, digits: 11, max: 99_999_999_999 });
  if (hidden && text !== '') return <p className="wq-field"><span>{label}</span>{sign && <em aria-hidden="true">{sign}</em>}<em>••••</em></p>;
  return <label className="wq-field"><span>{label}</span>{sign && text !== '' && <em aria-hidden="true">{sign}</em>}<span className="wq-grow"><i aria-hidden="true">{shown || hint}</i><input {...input} placeholder={hint} aria-label={label} enterKeyHint="done" onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); e.currentTarget.blur(); } }} /></span>{plain && text !== '' && <em aria-hidden="true">₫</em>}</label>;
}
/** Chữ cái đầu của một người trong vòng tròn màu (chưa đặt tên thì là số thứ tự); cùng một người thì luôn cùng màu. */
const FACES: readonly PageTone[] = ['sky', 'pink', 'mint', 'yellow', 'violet', 'peach', 'aqua', 'lime'];
export const faceTone = (i: number) => FACES[i % FACES.length]!;
export const Face = ({ name, i, off }: { name: string; i: number; off?: boolean }) => <i className="wq-face" data-tone={faceTone(i)} data-off={off || undefined} aria-hidden="true">{/^Người (\d+)$/.exec(name)?.[1] ?? (name.trim() || '?').slice(0, 1).toLocaleUpperCase('vi')}</i>;

/* ---- Cột tiền theo ngày trong tháng */
/** Mỗi ngày một cột. Chạm một ngày để xem riêng ngày ấy, chạm lại để bỏ; kéo ngang để lướt qua từng ngày; kéo dọc vẫn cuộn trang như thường. */
export function MonthBars({ label = 'Tiền chi từng ngày trong tháng', days, today, picked, onPick, hidden, spoken }: { /** Tên của biểu đồ cho trình đọc màn hình. */ label?: string; days: readonly DaySpent[]; today: string; picked: string | null; onPick: (day: string | null) => void; hidden: boolean; /** Lời đọc cho ngày đang xem. */ spoken: (day: string) => string }) {
  const box = useRef<HTMLDivElement>(null), drag = useRef<{ x: number; on: boolean } | null>(null), n = days.length, cap = barScale(days.map(d => d.sum));
  const peak = days.reduce((a, d) => d.sum > a.sum ? d : a, days[0]!), shown = days.findIndex(d => d.day === (picked ?? (days.some(x => x.day === today) ? today : peak.day)));
  const at = (e: PointerEvent) => { const r = box.current!.getBoundingClientRect(); return days[Math.max(0, Math.min(n - 1, Math.floor((e.clientX - r.left) / r.width * n)))]!; }, open = (d: DaySpent) => d.day <= today;
  return <div className="wq-bars" data-empty={peak.sum ? undefined : ''} ref={box} role="slider" tabIndex={0} aria-label={label} aria-valuemin={1} aria-valuemax={n} aria-valuenow={shown + 1} aria-valuetext={spoken(days[shown]!.day)} data-picked={picked ? '' : undefined} style={{ '--n': n } as CSSProperties}
    onPointerDown={e => { drag.current = { x: e.clientX, on: false }; e.currentTarget.setPointerCapture?.(e.pointerId); }}
    onPointerMove={e => { const d = drag.current; if (!d || !d.on && Math.abs(e.clientX - d.x) < 7) return; d.on = true; const next = at(e); if (open(next) && next.day !== picked) onPick(next.day); }}
    onPointerUp={e => { const d = drag.current; drag.current = null; if (!d || d.on) return; const next = at(e); if (open(next)) onPick(next.day === picked ? null : next.day); }}
    onPointerCancel={() => { drag.current = null; }}
    onKeyDown={e => { const step = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[e.key]; if (step) { e.preventDefault(); const next = days[shown + step]; if (next && open(next)) onPick(next.day); } else if (e.key === 'Escape' && picked) { e.stopPropagation(); onPick(null); } }}>
    {days.map((d, i) => { const date = i + 1, tip = d.sum > 0 && (picked ? d.day === picked : d === peak);
      return <span key={d.day} data-now={d.day === today || undefined} data-on={d.day === picked || undefined} data-later={!open(d) || undefined} data-edge={i < 3 ? 'start' : i > n - 4 ? 'end' : undefined}>
        <i data-none={d.sum ? undefined : ''} data-cut={d.sum > cap || undefined} style={{ '--h': d.sum ? Math.max(.08, Math.min(1, d.sum / cap)) : 0 } as CSSProperties}>{tip && <b>{hidden ? '••' : compactMoney(d.sum).join('')}</b>}</i>
        {(date === 1 || date % 5 === 0 && date < n - 1 || date === n) && <small>{date}</small>}</span>; })}
  </div>;
}

/* ---- Thanh và cột nhỏ */
/** Thanh mức: `value` từ 0 tới 1 (hơn 1 là vượt). `mark` là vạch nhịp đều tới hôm nay. */
export const Meter = ({ value, mark, label, low }: { value: number; mark?: number | null; label?: string; low?: boolean }) => <span className="wq-meter" role={label ? 'img' : undefined} aria-label={label} aria-hidden={label ? undefined : true} data-over={value > 1 || undefined} data-low={low || undefined}><i style={{ width: `${Math.max(value > 0 ? 3 : 0, Math.min(100, value * 100))}%` }} />{mark !== undefined && mark !== null && <u style={{ left: `${Math.max(1, Math.min(99, mark * 100))}%` }} />}</span>;
/** Bảy cột như bảy ô của Dự tính 7 ngày: mỗi cột một ngày hoặc một thứ, đầy lên theo số tiền. */
export type Slot = { key: string; top: string; name?: string; sum: number; on?: boolean; off?: boolean; label: string };
export const Slots = ({ label, items, hidden }: { label: string; items: readonly Slot[]; hidden: boolean }) => { const most = Math.max(1, ...items.map(i => i.sum)); return <ol className="wq-slots" aria-label={label}>{items.map(i => <li key={i.key} data-on={i.on || undefined} data-off={i.off || undefined}>
  <span className="wq-hear">{i.label}</span><b aria-hidden="true">{i.sum ? hidden ? '••' : compactMoney(i.sum).join('') : i.off ? '' : '0'}</b><i aria-hidden="true"><u style={{ height: `${i.sum ? Math.max(9, i.sum / most * 100) : 0}%` }} /></i><span aria-hidden="true">{i.top}{i.name && <em>{i.name}</em>}</span></li>)}</ol>; };

/** Nút đánh dấu xong nằm dưới số tiền của hàng; `soft` là khoản chưa tới ngày, làm sớm vẫn được. */
export type NowAction = { text: string; label: string; soft?: boolean; /** Dấu đứng trước chữ, mặc định là dấu tích. */ Icon?: LucideIcon; onClick: () => void };
export const NowButton = ({ text, label, soft, Icon = Check, onClick }: NowAction) => <button type="button" className="wq-now" data-soft={soft || undefined} data-once="" aria-label={label} onClick={onClick}><Icon size={14} strokeWidth={3.2} aria-hidden="true" />{text}</button>;

/* ---- Danh sách khoản theo ngày */
export type AgendaRow = { id: string; picture?: PictureId; /** Biểu tượng thay cho hình khi khoản không có hình riêng. */ Icon?: LucideIcon; tone: PageTone; title: string; detail?: ReactNode; value: ReactNode; income?: boolean; soft?: boolean; onOpen?: () => void; label?: string; /** Nút nhỏ ở cuối hàng. */ act?: { Icon: LucideIcon; label: string; onClick: () => void }; /** Khoản đã tới ngày: nút dưới số tiền để đánh dấu xong ngay tại hàng. */ now?: NowAction };
/** Một hàng: hình, tên, lời phụ, con số. Dùng chung cho danh sách theo ngày và các danh sách trong phần Phân tích. */
export const RowInside = ({ picture, src, Icon, tone, title, detail, value, income, soft }: Pick<AgendaRow, 'picture' | 'Icon' | 'tone' | 'title' | 'detail' | 'value' | 'income' | 'soft'> & { /** Hình không có trong kho chung, ví dụ hình cách trả. */ src?: string }) => <><span className="wq-tile" data-tone={tone}>{src ? <img className="wh-pic" src={src} alt="" aria-hidden="true" draggable={false} decoding="async" /> : picture ? <Pic id={picture} later /> : Icon && <Icon size={21} strokeWidth={2.3} aria-hidden="true" />}</span><span className="wq-name"><span>{title}</span>{detail && <small>{detail}</small>}</span><strong data-in={income || undefined} data-soft={soft || undefined}>{value}</strong></>;
/** Ngày nằm ở cột trái như tờ lịch, các khoản của ngày ấy xếp bên phải: đọc theo cột nào cũng thẳng hàng. */
export const Agenda = ({ label, today, withMonth, days }: { label: string; today: string; /** Danh sách trải nhiều tháng thì dòng dưới ngày ghi tháng thay cho thứ. */ withMonth?: boolean; days: readonly { day: string; total?: ReactNode; /** Ngày chưa có khoản nào: một câu và một việc làm được ngay. */ ask?: ReactNode; /** Ngày đã qua mà khoản còn mở: tờ lịch đổi sang màu báo trễ. */ late?: boolean; rows: readonly AgendaRow[] }[] }) => <ol className="wq-days" aria-label={label}>{days.map(({ day, total, ask, late, rows }) => <li key={day} data-now={day === today || undefined} data-late={late || undefined}>
  <p className="wq-stamp"><b>{day ? Number(day.slice(8)) : '?'}</b><span>{!day ? 'Ngày' : day === today ? 'Nay' : withMonth ? `Th ${Number(day.slice(5, 7))}` : weekdayShort(day)}</span></p>
  <ul>{rows.map(r => { const inside = <RowInside {...r} />;
    return <li key={r.id} data-act={r.act ? '' : undefined} data-do={r.now ? '' : undefined}>{r.onOpen ? <button type="button" className="wq-row" aria-label={r.label} onClick={r.onOpen}>{inside}</button> : <div className="wq-row">{inside}</div>}{r.act && <button type="button" className="wq-act" aria-label={r.act.label} onClick={r.act.onClick}><r.act.Icon size={17} strokeWidth={2.2} aria-hidden="true" /></button>}{r.now && <NowButton {...r.now} />}</li>; })}{ask && <li className="wq-ask">{ask}</li>}{total && <li className="wq-total">{total}</li>}</ul>
</li>)}</ol>;

/* ---- Lời báo, lối đi và mẹo */
/** Thông báo chung của app; có `undo` thì kèm nút Hoàn tác. */
export type Notify = (message: string, undo?: () => void) => void;
/** Vừa ghi, vừa xoá xong: nói đã làm gì và cho hoàn tác ngay tại chỗ. Dòng này nằm ở đầu trang hay đầu thẻ, nên khi người dùng vừa bấm ở phía dưới thì không thấy:
    lúc ấy `notify` báo bằng thông báo nổi, cũng có nút Hoàn tác. Nơi gọi đổi `key` cho mỗi lần làm để lời báo giống nhau vẫn được báo lại. */
export function DoneLine({ text, bad, onUndo, notify }: { text: string; bad?: boolean; onUndo?: () => void; notify?: Notify }) {
  const line = useRef<HTMLParagraphElement>(null);
  useEffect(() => {
    const at = line.current?.getBoundingClientRect(), view = line.current?.closest('.mini-app-scroll')?.getBoundingClientRect();
    if (at && view && (at.top < view.top + 12 || at.bottom > view.bottom - 92)) notify?.(text, onUndo); else notify?.('');   // Dòng này đã thấy rõ thì cất thông báo của việc trước, để không có hai nút Hoàn tác cho hai việc.
    // eslint-disable-next-line react-hooks/exhaustive-deps -- chỉ xét một lần khi dòng vừa hiện, cuộn đi chỗ khác sau đó thì không báo lại
  }, []);
  return <p className="wq-done" role="status" data-bad={bad || undefined} ref={line}><span>{text}</span>{onUndo && <button type="button" onClick={onUndo}><Undo2 size={16} strokeWidth={2.5} aria-hidden="true" />Hoàn tác</button>}</p>;
}
/** Một hàng dẫn tới việc khác: hình, tên việc, lời ngắn, dấu mũi tên. */
export const WayRow = ({ picture, tone, title, text, end, plain, onClick }: { picture: PictureId; tone: PageTone; title: string; text: ReactNode; end?: ReactNode; /** Nền trắng, chỉ ô hình có màu: dành cho phần đọc thêm, không tranh chỗ với việc cần làm. */ plain?: boolean; onClick: () => void }) => <button type="button" className="wq-way" data-tone={tone} data-plain={plain || undefined} data-once="" onClick={onClick}><span className="wh-frame"><Pic id={picture} later /></span><span className="wq-name">{title}<small>{text}</small></span>{end ?? <ChevronRight size={19} aria-hidden="true" />}</button>;
/** Hình và màu của từng bài mẹo. Bài chưa có trong bảng thì dùng hình cuốn sách. */
const TIP_LOOKS: Partial<Record<string, readonly [PictureId, PageTone]>> = {
  'ledger-quick': ['notes', 'sky'], 'ledger-limit': ['goals', 'yellow'], 'ledger-repeat': ['scooter', 'mint'], 'bill-even': ['bill', 'yellow'], 'bill-items': ['meal', 'mint'], 'bill-paid': ['wallet', 'sky'],
  'fund-gentle': ['savings', 'mint'], 'fund-start': ['goals', 'yellow'], 'fund-correct': ['notes', 'sky'], 'payday-start': ['pay', 'yellow'], 'payday-bills': ['bill', 'peach'], 'payday-adjust': ['savings', 'mint'],
  'cash-plan': ['week', 'sky'], 'cash-actual': ['wallet', 'mint'], 'cash-missing': ['notes', 'yellow'], 'review-month': ['cash', 'mint'], 'review-export': ['files', 'sky'], 'review-correct': ['notes', 'yellow'],
  'recurring-bills': ['power', 'mint'], 'recurring-trial': ['phone', 'violet'], 'recurring-installment': ['card', 'peach'], 'debt-start': ['notes', 'sky'], 'debt-order': ['goals', 'yellow'], 'debt-lent': ['friends', 'mint'],
  'group-house': ['home', 'peach'], 'group-trip': ['travel', 'sky'], 'group-settle': ['bank', 'mint'], 'saving-nospend': ['savings', 'pink'], 'saving-52': ['planner', 'yellow'], 'saving-reverse': ['tet', 'peach'],
  'wealth-networth': ['wallet', 'mint'], 'wealth-saving-book': ['bank', 'sky'], 'wealth-retire': ['papers', 'yellow'], 'tax-estimate': ['pay', 'yellow'], 'tax-settle': ['papers', 'sky'], 'tax-papers': ['files', 'mint'],
  'sidejob-shifts': ['shift', 'yellow'], 'sidejob-settle': ['cash', 'mint'], 'sidejob-sources': ['desk', 'violet'], 'event-tet': ['tet', 'peach'], 'event-wedding': ['gift', 'pink'], 'event-link': ['notes', 'sky'],
  'tet-bonus': ['cash', 'mint'], 'tet-budget': ['tet', 'peach'], 'tet-prep': ['goals', 'yellow'], 'outing-plan': ['map', 'sky'], 'outing-bill': ['bill', 'yellow'], 'outing-buffer': ['savings', 'mint'],
  'payday-learning': ['study', 'yellow'], 'compare-price': ['shopping', 'pink'], 'compare-later': ['boxes', 'peach'],
};
/** Ba bài ngắn hợp với trang đang mở, thay cho ba thẻ hình vẽ cũ. */
export function PageTips({ tool, onOpen, onAll }: { tool: WalletTool; onOpen: (guide: WalletGuide) => void; onAll: () => void }) {
  const [guides] = useState(() => WALLET_GUIDES.filter(g => g.app === tool).slice(0, 3));
  return <section className="wh-card wq-tips" aria-labelledby="wq-tips"><div className="wh-head"><h3 className="wh-title" id="wq-tips">Mẹo dùng trang này</h3><button type="button" className="wh-new" data-plain="" onClick={onAll}>Xem sổ tay</button></div>
    <ul>{guides.map((g, i) => { const [picture, tone] = TIP_LOOKS[g.id] ?? (['study', (['sky', 'yellow', 'mint'] as const)[i % 3]!] as const); return <li key={g.id}><WayRow picture={picture} tone={tone} title={g.title} text={g.note} plain onClick={() => onOpen(g)} /></li>; })}</ul></section>;
}
