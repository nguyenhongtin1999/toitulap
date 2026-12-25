// Đồ dùng chung của các mẫu panel giữ ở Quản trị nội dung, mục Panel: kiểu dữ liệu, cách viết số tiền và ngày, vài khối có mặt ở nhiều mẫu.
// Mỗi mẫu là một tệp riêng (panel-ticket.tsx, panel-keypad.tsx, ...) kèm tệp kiểu cùng tên trong app/. Trang nào muốn dùng thì chỉ nhập tệp của mẫu đó rồi truyền dữ liệu thật vào.
// Mẫu nhận dữ liệu và thao tác từ nơi dùng, không tự đọc dữ liệu của app. Kiểu chung nằm trong app/panel-kit.css, lớp chung là .pnl, lớp riêng là .pnl156, .pnl157, ...
import { useRef, type CSSProperties, type MouseEvent, type PointerEvent, type ReactNode } from "react";
import { CalendarDays, Repeat, X, type LucideIcon } from "lucide-react";
import "../app/panel-kit.css";

/** Tên màu của một danh mục, một khoản hay một nhóm. Giá trị cho giao diện sáng và tối nằm trong panel-kit.css. */
export type PanelTone = "yellow" | "sky" | "violet" | "mint" | "pink" | "aqua" | "peach" | "gray" | "late";
/** Tiền ra hay tiền vào. */
export type MoneyKind = "out" | "in";
/** Một hình 3D nền trong suốt; artLarge là bản nét hơn cho chỗ vẽ to. */
type Pictured = { art: string; artLarge?: string; tone: PanelTone };
/** Một danh mục chi, hoặc một nguồn thu. total: đã chi (đã thu) trong tháng; limit: hạn mức tháng, không có thì bỏ trống. */
export type PanelCategory = Pictured & { id: string; name: string; total: number; limit?: number };
export type PanelPay = { id: string; name: string; short: string; Icon: LucideIcon };
/** Gợi ý khoản sắp chi, hoặc sắp thu. last: số tiền tháng trước, nếu có. */
export type PanelIdea = Pictured & { name: string; amount: number; last?: number };
/** Một khoản đã có trong mấy ngày tới. offset: số ngày tính từ hôm nay; late: đã trễ mấy ngày. */
export type PanelDue = Pictured & { name: string; short?: string; amount: number; offset: number; late?: number };
/** Một khoản hay ghi, dùng cho mẫu 171. note: vì sao gợi ý khoản này. */
export type PanelOften = { name: string; category: string; amount: number; note: string };
/** Một khoản đã ghi có hình, dùng cho mẫu 191. */
export type PanelShot = { name: string; amount: number; art: string; tone: PanelTone };
/** Một trang để chuyển tới. short: tên gọn cho chỗ hẹp; brief: tình trạng viết gọn, dùng cho mẫu 160; opens: số lần mở, dùng cho mẫu 183. */
export type PanelPage = { id: string; name: string; short?: string; note: string; brief?: string; art: string; opens?: number };
export type PanelGroup = { name: string; short: string; tone: PanelTone; pages: readonly PanelPage[] };

export type SpendDraft = { kind: MoneyKind; amount: number; category: string; name: string; offset: number; pay: string; photo?: string };
/** brand: tên in trên thẻ của mẫu 164; clock: giờ ghi khoản này, viết sẵn như "12:10", in trên biên lai của mẫu 160. */
export type SpendData = {
  today: Date; brand: string; clock?: string;
  categories: readonly PanelCategory[]; sources: readonly PanelCategory[]; pays: readonly PanelPay[];
  /** Sáu ngày trước hôm nay, dùng cho mẫu 183. */
  week: readonly { offset: number; amount: number; art: string }[];
  often: readonly PanelOften[]; shots: readonly PanelShot[];
};
export type SpendProps = {
  data: SpendData; value: SpendDraft; onChange: (patch: Partial<SpendDraft>) => void;
  /** again: lưu rồi ghi tiếp một khoản nữa. */
  onSave: (again?: boolean) => void; onClose: () => void;
  onRecent?: () => void; onPhoto?: () => void; onEdit?: () => void;
  /** Ghi ngay một khoản hay ghi, không qua các ô nhập (mẫu 171). */
  onQuick?: (item: PanelOften) => void;
};
export type BillDraft = { kind: MoneyKind; amount: number; name: string; offset: number; monthly: boolean };
export type BillData = {
  today: Date; brand: string; ideas: readonly PanelIdea[]; incomes: readonly PanelIdea[]; due: readonly PanelDue[];
  /** Số dự tính còn lại cuối ngày thứ offset, chưa tính khoản đang nhập. */
  left: (offset: number) => number;
  /** Hình cho khoản tự đặt tên, không có trong gợi ý. */
  blank: string;
};
export type BillProps = {
  data: BillData; value: BillDraft; onChange: (patch: Partial<BillDraft>) => void; onSave: () => void; onClose: () => void;
  onCalendar?: () => void; onEdit?: () => void;
  /** Đánh dấu đã trả một khoản đang có (mẫu 171). */
  onPaid?: (item: PanelDue) => void;
};
/** place: tên nơi có các trang này, ví dụ "Ví", để viết "Tìm trong Ví". */
export type PagesData = { place: string; groups: readonly PanelGroup[] };
export type PagesProps = { data: PagesData; page: string; onPage: (id: string) => void; onClose: () => void; onSearch?: () => void };

/* ---- Số tiền */
export const MOST = 999_999_999;
const group = (value: number) => String(Math.round(value)).replace(/\B(?=(\d{3})+(?!\d))/g, "."), tidy = (value: number) => String(Math.round(value * 100) / 100).replace(".", ",");
/** 35.000 */
export const money = group;
/** Từ mức này trở lên, làm tròn tới hai số lẻ đã là một tỷ. */
const BILLION = 999_995_000;
/** 35K, 1,29tr, 1tỷ */
export const brief = (value: number) => value >= BILLION ? `${tidy(value / 1e9)}tỷ` : value >= 1e6 ? `${tidy(value / 1e6)}tr` : value >= 1e3 ? `${tidy(value / 1e3)}K` : String(value);
/** 35 nghìn, 1,29 triệu */
export const spell = (value: number) => !value ? "" : value >= BILLION ? `${tidy(value / 1e9)} tỷ` : value >= 1e6 ? `${tidy(value / 1e6)} triệu` : value >= 1e3 ? `${tidy(value / 1e3)} nghìn` : `${value} đồng`;
export const capped = (value: number) => Math.min(MOST, Math.max(0, Math.round(value)));
/** Số dài thì chữ nhỏ lại: 35.000 là 0, 500.000 là 1, tới 9 ký tự là 2, dài hơn là 3. */
export const longOf = (value: number) => { const { length } = group(value); return length <= 6 ? 0 : length === 7 ? 1 : length <= 9 ? 2 : 3; };
export const Dong = () => <i className="pnl-dong">₫</i>;

/* ---- Ngày */
const SHORT = ["CN", "T2", "T3", "T4", "T5", "T6", "T7"], LONG = ["Chủ Nhật", "Thứ Hai", "Thứ Ba", "Thứ Tư", "Thứ Năm", "Thứ Sáu", "Thứ Bảy"];
export function dayAt(today: Date, offset: number) {
  const at = new Date(today.getFullYear(), today.getMonth(), today.getDate() + offset), week = at.getDay(), day = at.getDate(), month = at.getMonth() + 1;
  return {
    offset, day, month, year: at.getFullYear(), short: SHORT[week], long: LONG[week], date: `${day}/${month}`,
    /** Hôm nay, Hôm qua, Ngày mai, hoặc tên thứ. */
    name: offset === 0 ? "Hôm nay" : offset === -1 ? "Hôm qua" : offset === 1 ? "Ngày mai" : LONG[week],
    wait: offset === 0 ? "hôm nay" : offset > 0 ? `còn ${offset} ngày` : `${-offset} ngày trước`,
  };
}
export const range = (from: number, to: number) => Array.from({ length: to - from + 1 }, (_, index) => from + index);
const lower = (text: string) => text.charAt(0).toLowerCase() + text.slice(1), upper = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);
export { lower, upper };

/* ---- Lời chữ theo tiền ra hay tiền vào */
const WORDS = {
  out: { title: "Ghi khoản chi", save: "Lưu khoản chi", item: "Khoản chi", what: "Chi cho việc gì", hint: "Cơm trưa, đổ xăng…", list: "Danh mục", for: "Chi cho", day: "Ngày chi", pay: "Trả bằng", done: "chi", next: "Thêm khoản sắp chi", soon: "Khoản sắp chi", tag: "Sắp chi", slip: "Phiếu sắp chi", keep: "Lưu khoản sắp chi", paid: "Trả xong" },
  in: { title: "Ghi khoản thu", save: "Lưu khoản thu", item: "Khoản thu", what: "Tiền từ đâu", hint: "Lương, tiền thưởng…", list: "Nguồn thu", for: "Thu từ", day: "Ngày nhận", pay: "Nhận bằng", done: "thu", next: "Thêm khoản sắp thu", soon: "Khoản sắp thu", tag: "Sắp thu", slip: "Phiếu sắp thu", keep: "Lưu khoản sắp thu", paid: "Nhận xong" },
} as const;

/** Mọi thứ một mẫu cần để vẽ panel ghi chi hoặc ghi thu, tính từ dữ liệu và phần đang nhập. */
export function spendOf(data: SpendData, value: SpendDraft) {
  const income = value.kind === "in", words = WORDS[value.kind], list = income ? data.sources : data.categories, month = data.today.getMonth() + 1;
  const category = list.find(({ id }) => id === value.category) ?? list[0], pay = data.pays.find(({ id }) => id === value.pay) ?? data.pays[0], day = dayAt(data.today, value.offset);
  const total = list.reduce((sum, item) => sum + item.total, 0), limit = income ? 0 : category.limit ?? 0, left = limit - category.total, after = left - value.amount;
  const sofar = `Tháng ${month} đã ${words.done} ${money(income ? total : category.total)} ₫`;
  return {
    income, words, list, month, category, pay, day, total, limit, left, after,
    /** Trước khi ghi: hạn mức còn bao nhiêu, hoặc tháng này đã chi bao nhiêu. */
    now: limit ? left < 0 ? `Đã vượt hạn mức ${money(-left)} ₫` : `Hạn mức còn ${money(left)} ₫` : sofar,
    /** Sau khi ghi khoản đang nhập. */
    then: limit ? after < 0 ? `Vượt hạn mức ${money(-after)} ₫` : `Ghi xong, hạn mức còn ${money(after)} ₫` : income || category.total ? sofar : `Tháng ${month} chưa chi mục này`,
    /** Như then, viết gọn cho dòng hẹp. */
    slim: limit ? after < 0 ? `Vượt hạn mức ${brief(Math.round(-after / 1e4) * 1e4)}` : `Hạn mức còn ${money(after)} ₫` : income || category.total ? `Tháng ${month} đã ${words.done} ${brief(income ? total : category.total)}` : "Tháng này chưa chi",
    nextPay: data.pays[(data.pays.indexOf(pay) + 1) % data.pays.length].id,
  };
}
/** Như spendOf, cho panel thêm khoản sắp chi hoặc sắp thu. */
export function billOf(data: BillData, value: BillDraft) {
  const income = value.kind === "in", words = WORDS[value.kind], list = income ? data.incomes : data.ideas, day = dayAt(data.today, value.offset);
  const idea = list.find(({ name }) => name === value.name) ?? { name: value.name, amount: value.amount, art: data.blank, tone: "gray" } satisfies PanelIdea, left = data.left(value.offset);
  const due = data.due.filter(({ name }) => name !== value.name);
  return { income, words, list, idea, day, due, left, after: left + (income ? value.amount : -value.amount), /** Tổng phải trả trong mấy ngày tới, có cả khoản đang nhập. */ sum: due.reduce((total, item) => total + item.amount, 0) + (income ? 0 : value.amount) };
}
export const pickIdea = ({ name, amount }: PanelIdea): Partial<BillDraft> => ({ name, amount });

/* ---- Các khối */
type Sized = { width: number; height?: number };
/** Hình bản đồ cho phần đầu của panel chuyển trang. */
export const MAP_ART = "/panel-designs/map-large-v1.webp";
const px = (width: number, height = width) => ({ "--w": `${width}px`, "--h": `${height}px` }) as CSSProperties;
/** Hình 3D canh giữa trong khung width × height, giữ đúng tỉ lệ. Hình nhỏ nên giải mã luôn (decoding sync): để async thì đổi danh mục hình bị chớp, và lõi Safari vẽ lại thiếu phần bóng đổ quanh hình. */
export function Art({ src, width, height, className = "" }: Sized & { src: string; className?: string }) {
  // eslint-disable-next-line @next/next/no-img-element -- ảnh tĩnh nhỏ có sẵn trong app, không cần bộ xử lý ảnh
  return <img className={`pnl-art ${className}`.trim()} src={src} style={px(width, height)} width={width} height={height ?? width} alt="" decoding="sync" draggable={false}/>;
}
export const large = ({ art, artLarge }: Pictured) => artLarge ?? art;
export const Close = ({ onClose, size = 20, weight = 2.5 }: { onClose: () => void; size?: number; weight?: number }) => <button type="button" className="pnl-close" aria-label="Đóng" onClick={onClose}><X size={size} strokeWidth={weight} aria-hidden="true"/></button>;
/** Số tiền viết to. Chạm vào số là gõ được bằng bàn phím của máy; ô nhập nằm trong suốt ngay trên con số. tight: chữ đồng viết liền sau số. */
export function Amount({ value, onChange, tight }: { value: number; onChange: (value: number) => void; tight?: boolean }) {
  const text = money(value);
  return <label className="pnl-amount" data-long={longOf(value) || undefined}><span className="pnl-num">{text}{tight ? null : " "}<Dong/></span>
    <input inputMode="numeric" autoComplete="off" aria-label="Số tiền" value={text} onChange={event => onChange(capped(Number(event.target.value.replace(/\D/g, "")) || 0))}/></label>;
}
const STEPS = [10_000, 50_000, 100_000, 500_000] as const;
export const QuickAdd = ({ value, onChange }: { value: number; onChange: (value: number) => void }) => <div className="pnl-adds">{STEPS.map(step => <button key={step} type="button" onClick={() => onChange(capped(value + step))}>+{brief(step)}</button>)}</div>;
/** Dải ngày. plain: luôn ghi thứ, không đổi thành Nay, Mai, Qua. */
export function DayStrip({ today, days, picked, onPick, plain }: { today: Date; days: readonly number[]; picked: number; onPick: (offset: number) => void; plain?: boolean }) {
  return <div className="pnl-days">{days.map(offset => {
    const { short, long, date, day } = dayAt(today, offset);
    return <button key={offset} type="button" aria-label={`${long} ${date}`} aria-pressed={offset === picked} onClick={() => onPick(offset)}><span>{plain ? short : offset === 0 ? "Nay" : offset === 1 ? "Mai" : offset === -1 ? "Qua" : short}</span><b>{day}</b></button>;
  })}</div>;
}
type Choice = Pictured & { name: string };
/** Các nút có hình và tên. strip: xếp một hàng, vuốt ngang để xem thêm. */
export function Choices<Item extends Choice>({ items, picked, onPick, width, height, className = "pnl-picks", strip = true }: Sized & { items: readonly Item[]; picked: Item; onPick: (item: Item) => void; className?: string; strip?: boolean }) {
  return <div className={strip ? `pnl-strip ${className}` : className}>{items.map(item => <button key={item.name} type="button" data-tone={item.tone} aria-pressed={item === picked || item.name === picked.name} onClick={() => onPick(item)}><Art src={item.art} width={width} height={height}/><span>{item.name}</span></button>)}</div>;
}

/** Theo ngón tay kéo trên một phần tử. Chạm nhẹ vẫn là bấm nút; kéo quá 7 điểm mới tính là kéo, và lần kéo đó không bấm nhầm nút bên dưới.
 *  dx, dy: quãng đường từ chỗ đặt tay, đã quy về cỡ thật của panel khi panel đang bị thu phóng. Phần tử được kéo cần có touch-action trong tệp kiểu. */
export function useDrag({ onStart, onMove, onEnd }: { onStart?: () => void; onMove: (dx: number, dy: number) => void; onEnd?: (dx: number, dy: number) => void }) {
  const held = useRef<{ id: number; x: number; y: number; scale: number; moved: boolean } | null>(null), quiet = useRef(false);
  const travel = (event: PointerEvent<HTMLElement>, at: NonNullable<typeof held.current>) => [(event.clientX - at.x) / at.scale, (event.clientY - at.y) / at.scale] as const;
  /** Máy giành lại thao tác giữa chừng (ví dụ để cuộn trang) thì coi như chưa kéo đi đâu. */
  const finish = (event: PointerEvent<HTMLElement>) => {
    const at = held.current;
    if (!at || at.id !== event.pointerId) return;
    held.current = null;
    if (!at.moved) return;
    quiet.current = true;
    setTimeout(() => { quiet.current = false; }, 80);
    if (event.type === "pointercancel") onEnd?.(0, 0); else onEnd?.(...travel(event, at));
  };
  return {
    onPointerDown: (event: PointerEvent<HTMLElement>) => {
      if (held.current || event.button > 0) return;
      const node = event.currentTarget;
      held.current = { id: event.pointerId, x: event.clientX, y: event.clientY, scale: node.getBoundingClientRect().width / node.offsetWidth || 1, moved: false };
    },
    onPointerMove: (event: PointerEvent<HTMLElement>) => {
      const at = held.current;
      if (!at || at.id !== event.pointerId) return;
      const [dx, dy] = travel(event, at);
      if (!at.moved) {
        if (Math.hypot(dx, dy) <= 7) return;
        at.moved = true;
        event.currentTarget.setPointerCapture(event.pointerId);
        onStart?.();
      }
      onMove(dx, dy);
    },
    onPointerUp: finish, onPointerCancel: finish,
    onClickCapture: (event: MouseEvent) => { if (quiet.current) { event.preventDefault(); event.stopPropagation(); } },
  };
}

/* ---- Khối của bốn mẫu 183, 187, 191, 195: lớp chung .pnl-set */
export const SetHead = ({ title, note, Icon, onClose }: { title: ReactNode; note?: ReactNode; Icon?: LucideIcon; onClose: () => void }) => <div className="pnl-head"><h3>{Icon && <Icon size={23} strokeWidth={2.2} aria-hidden="true"/>}{title}{note && <small>{note}</small>}</h3><Close onClose={onClose}/></div>;
export const SpendEntry = ({ data, value, onChange }: Pick<SpendProps, "data" | "value" | "onChange">) => { const { words, slim } = spendOf(data, value); return <div className="pnl-entry"><label className="pnl-name"><input value={value.name} placeholder={`${words.what}?`} aria-label={words.what} onChange={event => onChange({ name: event.target.value })}/><small>{slim}</small></label><Amount value={value.amount} onChange={amount => onChange({ amount })}/></div>; };
export const BillEntry = ({ data, value, onChange }: Pick<BillProps, "data" | "value" | "onChange">) => { const { idea, day } = billOf(data, value); return <div className="pnl-entry"><p className="pnl-name"><b>{idea.name}</b><small>{day.long}, {day.wait}</small></p><Amount value={value.amount} onChange={amount => onChange({ amount })}/></div>; };
/** Nút ngày: chạm để đổi giữa hôm nay và hôm qua. */
export const DayButton = ({ data, value, onChange }: Pick<SpendProps, "data" | "value" | "onChange">) => <button type="button" className="pnl-side" onClick={() => onChange({ offset: value.offset === 0 ? -1 : 0 })}><CalendarDays size={20} strokeWidth={2.1} aria-hidden="true"/>{dayAt(data.today, value.offset).name}</button>;
export const PayButton = ({ data, value, onChange }: Pick<SpendProps, "data" | "value" | "onChange">) => { const { pay, nextPay, words } = spendOf(data, value); return <button type="button" className="pnl-side" aria-label={`${words.pay} ${pay.name}, chạm để đổi`} onClick={() => onChange({ pay: nextPay })}><pay.Icon size={20} strokeWidth={2.1} aria-hidden="true"/>{pay.short}</button>; };
export const RepeatButton = ({ value, onChange }: Pick<BillProps, "value" | "onChange">) => <button type="button" className="pnl-side" aria-pressed={value.monthly} onClick={() => onChange({ monthly: !value.monthly })}><Repeat size={20} strokeWidth={2.2} aria-hidden="true"/>{value.monthly ? "Mỗi tháng" : "Một lần"}</button>;
export const pageName = ({ short, name }: PanelPage) => short ?? name;
