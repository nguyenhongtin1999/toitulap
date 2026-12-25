"use client";
// Mục Panel ở Quản trị nội dung: 14 mẫu panel giữ lại để dùng cho trang khác hoặc để lấy ý tưởng, dựng từ components/panel-designs.tsx.
// Hình nhỏ trong danh sách và trang bấm thử vẽ bằng cùng một thành phần. Số tiền, tên khoản và tên trang là ví dụ, lấy theo trang Ví; nền phía sau là ảnh chụp trang Ví.
import { useEffect, useLayoutEffect, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { ArrowLeft, Banknote, ChevronLeft, ChevronRight, CircleCheck, CreditCard, Hand, Landmark, LockKeyhole, Moon, PanelBottom, Smartphone, Sun, X } from "lucide-react";
import { PANEL_DESIGNS, type PanelDesign } from "./panel-designs";
import { money, spendOf, type BillData, type BillDraft, type BillProps, type PagesData, type PagesProps, type PanelCategory, type PanelTone, type SpendData, type SpendDraft, type SpendProps } from "./panel-kit";
import { EDITORIAL_APP_HOME } from "../lib/editorial-session";
import "../app/panel-library.css";

/* ---- Dữ liệu ví dụ */
const art = (name: string) => `/panel-designs/${name}-v1.webp`;
const kind = (id: string, name: string, picture: string, tone: PanelTone, total = 0, limit?: number, big?: string): PanelCategory => ({ id, name, art: art(picture), artLarge: big && art(big), tone, total, limit });
const TODAY = new Date(2026, 11, 25);
const SPEND_DATA: SpendData = {
  today: TODAY, brand: "Ví tự lập", clock: "12:10",
  categories: [
    kind("meal", "Ăn uống", "meal", "yellow", 671_000, 2_000_000, "meal-large"), kind("travel", "Đi lại", "travel", "sky", 185_000, 500_000), kind("shopping", "Mua sắm", "shopping", "violet", 320_000, undefined, "shopping-large"),
    kind("home", "Nhà ở", "home", "sky", 3_200_000), kind("bills", "Hóa đơn", "bill", "mint", 410_000), kind("health", "Sức khỏe", "health", "pink"),
    kind("study", "Học tập", "study", "aqua"), kind("leisure", "Giải trí", "leisure", "peach", 144_000, 300_000), kind("other", "Khác", "coins", "gray"),
  ],
  sources: [kind("salary", "Lương", "salary", "mint", 10_000_000), kind("bonus", "Thưởng", "lixi", "pink"), kind("work", "Làm thêm", "work", "yellow"), kind("trade", "Kinh doanh", "basket", "peach"), kind("gift", "Được tặng", "gift", "aqua"), kind("other", "Khác", "coins", "gray")],
  pays: [{ id: "bank", name: "Chuyển khoản", short: "CK", Icon: Landmark }, { id: "cash", name: "Tiền mặt", short: "Tiền mặt", Icon: Banknote }, { id: "card", name: "Thẻ", short: "Thẻ", Icon: CreditCard }, { id: "wallet", name: "Ví điện tử", short: "Ví điện tử", Icon: Smartphone }],
  week: [{ offset: -6, amount: 65_000, art: art("meal") }, { offset: -5, amount: 320_000, art: art("shopping") }, { offset: -4, amount: 135_000, art: art("leisure") }, { offset: -3, amount: 60_000, art: art("bus") }, { offset: -2, amount: 64_000, art: art("fuel") }, { offset: -1, amount: 20_000, art: art("meal") }],
  often: [
    { name: "Cơm trưa", category: "meal", amount: 35_000, note: "Trưa nào bạn cũng ghi" }, { name: "Đổ xăng", category: "travel", amount: 60_000, note: "Thường vào thứ Sáu" }, { name: "Xem phim", category: "leisure", amount: 89_000, note: "Hai tuần một lần" },
    { name: "Áo khoác", category: "shopping", amount: 459_000, note: "Món bạn đang cân nhắc" }, { name: "Thuốc cảm", category: "health", amount: 85_000, note: "Tháng trước có mua" },
  ],
  shots: [{ name: "Đổ xăng", amount: 64_000, art: art("fuel"), tone: "sky" }, { name: "Cơm hộp", amount: 20_000, art: art("lunchbox"), tone: "peach" }],
};
/** Số dự tính còn lại cuối mỗi ngày, tính từ hôm nay. */
const LEFT = [12_380_000, 11_530_000, 11_310_000, 20_810_000, 20_810_000, 17_610_000, 17_610_000, 17_610_000];
const BILL_DATA: BillData = {
  today: TODAY, brand: "Ví tự lập", blank: art("bill"), left: offset => LEFT[Math.min(LEFT.length - 1, Math.max(0, offset))],
  ideas: [
    { name: "Tiền điện", amount: 500_000, last: 472_000, art: art("power"), artLarge: art("power-large"), tone: "violet" }, { name: "Tiền nước", amount: 120_000, last: 92_000, art: art("water"), tone: "aqua" }, { name: "Tiền mạng", amount: 220_000, last: 220_000, art: art("router"), tone: "violet" },
    { name: "Tiền nhà", amount: 3_200_000, last: 3_200_000, art: art("rent"), tone: "sky" }, { name: "Điện thoại", amount: 90_000, last: 90_000, art: art("phone"), tone: "sky" }, { name: "Quà sinh nhật", amount: 300_000, art: art("gift"), tone: "pink" }, { name: "Tập gym", amount: 350_000, last: 350_000, art: art("gym"), tone: "mint" },
  ],
  incomes: [{ name: "Lương", amount: 10_000_000, last: 10_000_000, art: art("salary"), tone: "mint" }, { name: "Thưởng Tết", amount: 5_000_000, art: art("lixi"), tone: "pink" }, { name: "Làm thêm", amount: 1_200_000, last: 900_000, art: art("work"), tone: "yellow" }, { name: "Bạn trả nợ", amount: 200_000, art: art("friends"), tone: "sky" }],
  due: [
    { name: "Tiền nước", amount: 120_000, offset: 0, late: 1, art: art("water"), tone: "late" }, { name: "Vé xe về quê", short: "Vé xe", amount: 850_000, offset: 1, art: art("bus"), tone: "peach" },
    { name: "Tiền mạng", amount: 220_000, offset: 2, art: art("router"), tone: "mint" }, { name: "Tiền nhà", amount: 3_200_000, offset: 5, art: art("rent"), tone: "sky" },
  ],
};
const PAGES_DATA: PagesData = {
  place: "Ví",
  groups: [
    { name: "Hằng ngày", short: "Hằng ngày", tone: "sky", pages: [{ id: "ledger", name: "Sổ chi tiêu", note: "Đã chi 4,93 triệu", brief: "4,93 triệu", art: art("notes"), opens: 42 }, { id: "cash", name: "Dòng tiền", note: "6 khoản sắp tới", brief: "6 khoản", art: art("week"), opens: 26 }, { id: "budget", name: "Kỳ này", note: "Còn 11 ngày", art: art("coins"), opens: 19 }, { id: "small", name: "Chi đã ghi", note: "13 khoản", art: art("bill"), opens: 31 }] },
    { name: "Đến hạn, chia tiền", short: "Đến hạn", tone: "yellow", pages: [{ id: "recurring", name: "Hóa đơn định kỳ", short: "Hóa đơn", note: "4 khoản mỗi tháng", brief: "4 khoản", art: art("calendar"), opens: 14 }, { id: "debt", name: "Nợ & cho vay", note: "Còn 4 triệu", art: art("salary"), opens: 11 }, { id: "bill", name: "Chia tiền", note: "Chưa có món nào", brief: "Chưa có", art: art("basket"), opens: 1 }, { id: "group", name: "Chia tiền nhóm", note: "2 nhóm", art: art("friends"), opens: 5 }] },
    { name: "Để dành, thu nhập", short: "Để dành", tone: "mint", pages: [{ id: "fund", name: "Quỹ nhỏ", note: "6,5 triệu", art: art("savings"), opens: 8 }, { id: "saving", name: "Tiết kiệm", note: "2 mục tiêu", art: art("goals"), opens: 9 }, { id: "wealth", name: "Tài sản", note: "Chưa ghi", art: art("home"), opens: 2 }, { id: "sidejob", name: "Làm thêm", note: "3 ca tuần này", brief: "3 ca", art: art("work"), opens: 3 }] },
    { name: "Khi cần tới", short: "Khi cần", tone: "violet", pages: [{ id: "tet", name: "Trung tâm Tết", note: "Còn 43 ngày", art: art("lixi"), opens: 7 }, { id: "event", name: "Sự kiện", note: "1 sự kiện", art: art("gift"), opens: 4 }, { id: "outing", name: "Đi chơi", note: "Chưa có", art: art("map"), opens: 4 }, { id: "compare", name: "Cân nhắc mua", note: "1 món", art: art("shopping"), opens: 2 }, { id: "tax", name: "Thuế TNCN", note: "Tính từ lương", brief: "Từ lương", art: art("papers"), opens: 1 }, { id: "learn", name: "Sổ tay", note: "59 bài", art: art("study"), opens: 1 }] },
  ],
};
/** Ảnh chụp cho mẫu 191: chạm Chụp thì đổi sang món kế tiếp. */
const PHOTOS = [{ photo: "/meal-discovery/rice-egg-v1.webp", name: "Cơm trưa", amount: 35_000 }, { photo: "/meal-assets/noodles.webp", name: "Bún bò", amount: 45_000 }, { photo: "/meal-assets/rolls.webp", name: "Gỏi cuốn", amount: 30_000 }, { photo: "/meal-assets/coffee.webp", name: "Cà phê sữa", amount: 29_000 }];
const SPEND: SpendDraft = { kind: "out", category: "meal", offset: 0, pay: "bank", ...PHOTOS[0] }, BILL: BillDraft = { kind: "out", name: "Tiền điện", amount: 500_000, offset: 3, monthly: true }, PAGE = "ledger";

/* ---- Khung xem */
type Theme = "light" | "dark";
type Part = "spend" | "bill" | "pages";
const PARTS = [{ id: "spend", label: "Ghi chi" }, { id: "bill", label: "Sắp chi" }, { id: "pages", label: "Chuyển trang" }] as const;
const THEMES = [{ id: "light", label: "Sáng", Icon: Sun }, { id: "dark", label: "Tối", Icon: Moon }] as const;
const noop = () => {};
/** Đủ dữ liệu ví dụ cho cả ba panel của một mẫu. */
export const PANEL_SAMPLE: Parts = {
  spend: { data: SPEND_DATA, value: SPEND, onChange: noop, onSave: noop, onClose: noop }, bill: { data: BILL_DATA, value: BILL, onChange: noop, onSave: noop, onClose: noop }, pages: { data: PAGES_DATA, page: PAGE, onPage: noop, onClose: noop },
};
type Parts = { spend: SpendProps; bill: BillProps; pages: PagesProps };
type ShowProps = { design: PanelDesign; part: Part; theme: Theme; parts: Parts; still?: boolean };
/** Trang Ví ở dưới, lớp phủ, rồi tới panel nằm sát đáy. */
function Show({ design: { veil, Spend, Bill, Pages }, part, theme, parts, still }: ShowProps) {
  // eslint-disable-next-line @next/next/no-img-element -- ảnh tĩnh có sẵn trong app, trang mẫu không cần bộ xử lý ảnh
  return <><img className="pml-page" data-veil={veil} src={`/panel-designs/wallet${theme === "dark" ? "-dark" : ""}-v1.webp`} width={828} height={1792} alt="" decoding="sync" draggable={false}/><i className="pml-veil" data-veil={veil}/>
    <div className="pnl-host" data-theme={theme} data-still={still || undefined}>{part === "spend" ? <Spend {...parts.spend}/> : part === "bill" ? <Bill {...parts.bill}/> : <Pages {...parts.pages}/>}</div></>;
}
/** Hình nhỏ: vẽ trên khung 414 × 896 điểm rồi thu cho vừa bề ngang chỗ chứa. Chỉ để xem, không bấm được. */
function Thumb({ design, part, theme }: Omit<ShowProps, "parts">) {
  const stage = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const node = stage.current;
    if (!node) return;
    const fit = () => node.style.setProperty("--pml-scale", String(node.clientWidth / 414));
    fit();
    const observer = new ResizeObserver(fit);
    observer.observe(node);
    return () => observer.disconnect();
  }, []);
  return <div className="pml-thumb" data-theme={theme} ref={stage}><div className="pml-canvas" inert aria-hidden="true"><Show design={design} part={part} theme={theme} parts={PANEL_SAMPLE} still/></div></div>;
}
/** Bấm thử được. Panel cao hơn chỗ chứa thì cả khung thu nhỏ lại cho vừa, trừ panel có phần cuộn bên trong. */
function Stage(props: ShowProps) {
  const stage = useRef<HTMLDivElement>(null), room = 10 + (props.design.rise ?? 0);
  useLayoutEffect(() => {
    const node = stage.current, panel = node?.querySelector<HTMLElement>(".pnl");
    if (!node || !panel) return;
    const fit = () => {
      const tall = node.clientHeight, scrolls = Boolean(panel.querySelector(".pnl-scroll"));
      // Hộp thoại chưa mở thì chưa có cỡ; mở ra thì bộ theo dõi bên dưới gọi lại.
      if (!tall) return;
      panel.style.maxHeight = scrolls ? "" : "none";
      // Thu nhỏ thì khung vẽ rộng ra, panel có thể đổi cách xếp và cao thêm, nên đo lại vài lượt tới khi vừa.
      for (let turn = 0, scale = 1; turn < 4; turn++) {
        node.style.setProperty("--pml-fit", scale.toFixed(4));
        const need = Math.max(panel.offsetHeight, panel.scrollHeight) + parseFloat(getComputedStyle(panel).marginBottom) + room;
        if (scrolls || need * scale <= tall + 1 || scale === .6) break;
        scale = Math.max(.6, tall / need);
      }
    };
    fit();
    const observer = new ResizeObserver(fit);
    observer.observe(node);
    observer.observe(panel);
    return () => observer.disconnect();
  });
  return <div className="pml-stage" data-theme={props.theme} ref={stage}><div className="pml-screen"><Show {...props}/></div></div>;
}

function PanelViewer({ index, part, theme, onIndex, onPart, onTheme, onClose }: { index: number; part: Part; theme: Theme; onIndex: (next: number) => void; onPart: (next: Part) => void; onTheme: (next: Theme) => void; onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null), title = useRef<HTMLHeadingElement>(null), timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const [spend, setSpend] = useState(SPEND), [bill, setBill] = useState(BILL), [page, setPage] = useState(PAGE), [said, setSaid] = useState("");
  const design = PANEL_DESIGNS[index], total = PANEL_DESIGNS.length, close = () => dialog.current?.close(), dark = theme === "dark";
  useEffect(() => {
    const node = dialog.current;
    if (node && !node.open) node.showModal();
    title.current?.focus();
    return () => clearTimeout(timer.current);
  }, []);
  const say = (text: string) => { clearTimeout(timer.current); setSaid(text); timer.current = setTimeout(() => setSaid(""), 1900); };
  const go = (step: number) => { setSaid(""); onIndex((index + step + total) % total); };
  const onKey = (event: KeyboardEvent) => {
    if (event.defaultPrevented || event.target instanceof HTMLInputElement) return;
    if (event.key === "ArrowLeft") go(-1);
    else if (event.key === "ArrowRight") go(1);
  };
  /** Đổi giữa chi và thu thì đổi luôn tên khoản cho hợp; đổi danh mục thì ảnh vừa chụp không còn đúng nữa. */
  const editSpend = (patch: Partial<SpendDraft>) => setSpend(now => ({ ...now, ...(patch.kind && patch.kind !== now.kind ? { name: patch.kind === "in" ? "Lương tháng 12" : "Cơm trưa", photo: undefined } : null), ...(patch.category && patch.category !== now.category ? { photo: undefined } : null), ...patch }));
  const editBill = (patch: Partial<BillDraft>) => setBill(now => { const first = patch.kind && patch.kind !== now.kind ? (patch.kind === "in" ? BILL_DATA.incomes : BILL_DATA.ideas)[0] : null; return { ...now, ...(first ? { name: first.name, amount: first.amount } : null), ...patch }; });
  const parts: Parts = {
    spend: { data: SPEND_DATA, value: spend, onChange: editSpend, onClose: close, onRecent: () => say("Mở các khoản vừa ghi"), onEdit: () => say("Mở phần sửa khoản này"),
      onSave: again => { const { income, category } = spendOf(SPEND_DATA, spend); say(`Đã ghi ${income ? "thu " : ""}${money(spend.amount)} ₫, ${category.name}`); if (again) setSpend(now => ({ ...now, amount: 0, name: "" })); },
      onPhoto: () => setSpend(now => ({ ...now, kind: "out", category: "meal", ...PHOTOS[(PHOTOS.findIndex(({ photo }) => photo === now.photo) + 1) % PHOTOS.length] })), onQuick: ({ name, amount }) => say(`Đã ghi ${money(amount)} ₫, ${name}`) },
    bill: { data: BILL_DATA, value: bill, onChange: editBill, onClose: close, onSave: () => say(`Đã thêm ${bill.name}, ${money(bill.amount)} ₫`), onCalendar: () => say("Mở Lịch tháng"), onEdit: () => say("Mở phần sửa khoản này"), onPaid: ({ name, amount }) => say(`Đã trả ${name}, ${money(amount)} ₫`) },
    pages: { data: PAGES_DATA, page, onClose: close, onSearch: () => say(`Tìm trong ${PAGES_DATA.place}`), onPage: id => { setPage(id); say(`Mở ${PAGES_DATA.groups.flatMap(({ pages }) => pages).find(item => item.id === id)?.name}`); } },
  };
  return <dialog ref={dialog} className="pml-view" aria-labelledby="pml-view-title" aria-describedby="pml-view-count" onClose={onClose} onKeyDown={onKey}>
    <div className="pml-room"><Stage key={`${design.id}-${part}`} design={design} part={part} theme={theme} parts={parts}/><p className="pml-said" role="status" data-shown={said ? true : undefined}>{said && <><CircleCheck size={19} strokeWidth={2.3} aria-hidden="true"/>{said}</>}</p></div>
    <div className="pml-bar"><div className="pml-bar-row">
      <button type="button" className="pml-round" aria-label="Mẫu trước" onClick={() => go(-1)}><ChevronLeft size={22} aria-hidden="true"/></button>
      <div className="pml-bar-text"><h2 id="pml-view-title" ref={title} tabIndex={-1}>{design.name}</h2><p id="pml-view-count">Mẫu {design.id} · {index + 1} trên {total}</p></div>
      <button type="button" className="pml-round" aria-label="Mẫu sau" onClick={() => go(1)}><ChevronRight size={22} aria-hidden="true"/></button>
      <button type="button" className="pml-round" aria-label={dark ? "Xem giao diện sáng" : "Xem giao diện tối"} onClick={() => onTheme(dark ? "light" : "dark")}>{dark ? <Sun size={20} aria-hidden="true"/> : <Moon size={20} aria-hidden="true"/>}</button>
      <button type="button" className="pml-round" aria-label="Đóng" onClick={close}><X size={20} aria-hidden="true"/></button>
    </div>
      <div className="pml-pick" role="group" aria-label="Loại panel">{PARTS.map(({ id, label }) => <button key={id} type="button" aria-pressed={part === id} onClick={() => { setSaid(""); onPart(id); }}>{label}</button>)}</div></div>
  </dialog>;
}

export function PanelLibrary({ navigation }: { navigation?: ReactNode }) {
  const [part, setPart] = useState<Part>("spend"), [theme, setTheme] = useState<Theme>("light"), [viewing, setViewing] = useState<number | null>(null);
  return <main className="ce-admin pml"><div className="ce-wrap">
    <header className="ce-top"><a className="ce-back" href={EDITORIAL_APP_HOME}><ArrowLeft size={18}/> Về Tôi Tự Lập</a><span className="ce-private"><LockKeyhole size={14}/> Quản trị riêng</span></header>
    <section className="ce-heading"><p className="ce-kicker"><PanelBottom size={16}/> Tôi Tự Lập <ChevronRight size={14}/> Panel</p><h1>Quản trị nội dung</h1>
      <p>Các mẫu panel giữ ở đây để dùng lại hoặc làm ý tưởng cho trang khác. Trang Ví vẫn dùng panel hiện tại, app chưa dùng mẫu nào trong kho.</p></section>
    {navigation}
    <div className="acl-tools"><div className="acl-seg" role="group" aria-label="Loại panel">{PARTS.map(({ id, label }) => <button key={id} type="button" aria-pressed={part === id} onClick={() => setPart(id)}>{label}</button>)}</div>
      <div className="acl-seg" role="group" aria-label="Giao diện xem trước">{THEMES.map(({ id, label, Icon }) => <button key={id} type="button" aria-pressed={theme === id} onClick={() => setTheme(id)}><Icon size={16} aria-hidden="true"/> {label}</button>)}</div></div>
    <p className="ce-muted pml-hint">Chạm một hình để mở ra bấm thử. Số tiền và tên khoản là ví dụ, bấm lưu không ghi vào Ví của bạn.</p>
    <div className="pml-grid">{PANEL_DESIGNS.map((design, index) => <section className="pml-item" key={design.id} aria-labelledby={`pml-${design.id}`}>
      <div className="pml-shot"><Thumb design={design} part={part} theme={theme}/><span className="pml-badge" aria-hidden="true"><Hand size={18} strokeWidth={2.2}/></span>
        <button type="button" className="pml-open" aria-label={`Bấm thử mẫu ${design.id}, ${design.name}`} onClick={() => setViewing(index)}/></div>
      <h2 id={`pml-${design.id}`}><b>{design.id}</b> {design.name}</h2>
      <p className="ce-muted">{design.note}</p>
      <p className="ce-muted pml-uses"><b>Hợp với</b> {design.uses}.</p>
    </section>)}</div>
  </div>
  {viewing !== null && <PanelViewer index={viewing} part={part} theme={theme} onIndex={setViewing} onPart={setPart} onTheme={setTheme} onClose={() => setViewing(null)}/>}
  </main>;
}
