"use client";
// Mục Trang đăng nhập ở Quản trị nội dung: hai nhóm mẫu giữ lại để dùng sau.
// Nền đầu trang: các nền cho đầu trang Đăng nhập, dựng từ components/auth-backdrops.tsx. Cả trang: mẫu cho hai trang Đăng nhập và Tài khoản, dựng từ components/auth-page-designs.tsx.
// Hình nhỏ trong danh sách và trang xem đúng cỡ vẽ bằng cùng một thành phần. Dữ liệu trong trang là dữ liệu mẫu.
import { useEffect, useLayoutEffect, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { ArrowLeft, ChevronLeft, ChevronRight, LockKeyhole, LogIn, Moon, Sun, X } from "lucide-react";
import { SampleAvatar } from "./account-card-library";
import { AUTH_BACKDROPS, BackdropPage, type BackdropSide, type BackdropTheme } from "./auth-backdrops";
import { AUTH_PAGE_DESIGNS, AUTH_PAGE_SIZE, type AccountPageData, type SignInPageData } from "./auth-page-designs";
import { EDITORIAL_APP_HOME } from "../lib/editorial-session";
import "../app/auth-page-designs.css";
import "../app/auth-page-library.css";
import "../app/auth-backdrops.css";

type PageKind = "signin" | "account";
const PAGE_NAMES: Record<PageKind, string> = { signin: "Trang Đăng nhập", account: "Trang Tài khoản" };
const noop = () => {};
const TODAY = { weekday: "Thứ Ba", day: 22, index: 2 };
const SIGN_IN: SignInPageData = { onBack: noop, onSubmit: noop, onGoogle: noop, onEmail: noop, onPhone: noop, onForgot: noop, onRegister: noop, onGuest: noop, today: TODAY };
const ACCOUNT: AccountPageData = {
  name: "Nguyễn Minh An", contact: "ban@example.com", provider: "Google", joined: "21/10/2026", status: "Đã đồng bộ", admin: true,
  avatar: <SampleAvatar/>, onBack: noop, onProfile: noop, onSaved: noop, onData: noop, onExport: noop, onLogout: noop, today: TODAY,
};

/** Trang mẫu vẽ trên khung 414 × 800 điểm, thu nhỏ cho vừa bề ngang chỗ chứa. head: chỉ hiện phần đầu trang. Bên trong chỉ để xem, không bấm được. */
function PageStage({ head, children }: { head?: boolean; children: ReactNode }) {
  const stage = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const node = stage.current;
    if (!node) return;
    const fit = () => node.style.setProperty("--apl-scale", String(node.clientWidth / AUTH_PAGE_SIZE.width));
    fit();
    const observer = new ResizeObserver(fit);
    observer.observe(node);
    return () => observer.disconnect();
  }, []);
  return <div className={head ? "apl-stage is-head" : "apl-stage"} ref={stage}><div className="apl-canvas" inert aria-hidden="true">{children}</div></div>;
}

/** Một nhóm mẫu trong khung xem đúng cỡ: danh sách mẫu, hai trang của mỗi mẫu và cách vẽ từng trang. */
type Shelf = { items: readonly { id: string; name: string }[]; pages: readonly { kind: string; label: string }[]; draw: (index: number, kind: string, theme: BackdropTheme) => ReactNode };
type Viewing = { index: number; page: string };
const PAGE_SHELF: Shelf = {
  items: AUTH_PAGE_DESIGNS, pages: [{ kind: "signin", label: "Đăng nhập" }, { kind: "account", label: "Tài khoản" }],
  draw: (index, kind) => { const design = AUTH_PAGE_DESIGNS[index]; return kind === "signin" ? <design.SignIn data={SIGN_IN}/> : <design.Account data={ACCOUNT}/>; },
};
const BACKDROP_SHELF: Shelf = {
  items: AUTH_BACKDROPS, pages: [{ kind: "signin", label: "Đăng nhập" }, { kind: "signup", label: "Đăng ký" }],
  draw: (index, kind, theme) => <BackdropPage backdrop={AUTH_BACKDROPS[index]} side={kind as BackdropSide} theme={theme} data={SIGN_IN}/>,
};

/** Xem đúng cỡ: trên điện thoại hiện một trang như khi dùng thật, trên máy tính hiện cả hai trang cạnh nhau. Chạm vào trang để ẩn hoặc hiện thanh điều khiển.
 *  onTheme: nhóm mẫu có cả giao diện tối thì truyền vào để hiện nút đổi sáng, tối. */
function PageViewer({ shelf, viewing, theme, onChange, onTheme, onClose }: { shelf: Shelf; viewing: Viewing; theme: BackdropTheme; onChange: (next: Viewing) => void; onTheme?: (next: BackdropTheme) => void; onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null), title = useRef<HTMLHeadingElement>(null), [bar, setBar] = useState(true);
  const { index, page } = viewing, item = shelf.items[index], total = shelf.items.length;
  useEffect(() => {
    const node = dialog.current;
    if (node && !node.open) node.showModal();
    title.current?.focus();
  }, []);
  const move = (step: number) => { setBar(true); onChange({ index: (index + step + total) % total, page }); };
  const onKey = (event: KeyboardEvent) => {
    if (event.key === "ArrowLeft") move(-1);
    else if (event.key === "ArrowRight") move(1);
  };
  return <dialog ref={dialog} className="apl-view" aria-labelledby="apl-view-title" onClose={onClose} onKeyDown={onKey}>
    <div className="apl-view-scroll" key={`${item.id}-${page}`} onClick={() => setBar(shown => !shown)}>
      <div className="apl-view-pages">{shelf.pages.map(({ kind }) => <div key={kind} data-shown={kind === page || undefined}><PageStage>{shelf.draw(index, kind, theme)}</PageStage></div>)}</div>
    </div>
    <div className="apl-view-bar" data-hidden={bar ? undefined : true} inert={!bar}>
      <div className="apl-view-head"><h2 id="apl-view-title" ref={title} tabIndex={-1}>Mẫu {item.id} · {item.name}</h2>
        {onTheme && <button type="button" className="apl-round apl-view-theme" aria-label={theme === "dark" ? "Xem giao diện sáng" : "Xem giao diện tối"} onClick={() => onTheme(theme === "dark" ? "light" : "dark")}>{theme === "dark" ? <Sun size={20} aria-hidden="true"/> : <Moon size={20} aria-hidden="true"/>}</button>}
        <button type="button" className="apl-round apl-view-close" aria-label="Đóng" onClick={() => dialog.current?.close()}><X size={20} aria-hidden="true"/></button></div>
      <div className="apl-view-nav"><button type="button" className="apl-round" aria-label="Mẫu trước" onClick={() => move(-1)}><ChevronLeft size={22} aria-hidden="true"/></button>
        <div className="apl-view-seg" role="group" aria-label="Trang đang xem">{shelf.pages.map(({ kind, label }) => <button key={kind} type="button" aria-pressed={page === kind} onClick={() => onChange({ index, page: kind })}>{label}</button>)}</div>
        <button type="button" className="apl-round" aria-label="Mẫu sau" onClick={() => move(1)}><ChevronRight size={22} aria-hidden="true"/></button></div>
    </div>
  </dialog>;
}

type Open = (viewing: Viewing) => void;
/** Nhóm Nền đầu trang: hình nhỏ chỉ có đầu trang và hai thẻ, đủ để so các nền với nhau. */
function BackdropList({ theme, onOpen }: { theme: BackdropTheme; onOpen: Open }) {
  return <div className="apl-grid">{AUTH_BACKDROPS.map((backdrop, index) => <section className="apl-back" key={backdrop.id} aria-labelledby={`apl-back-${backdrop.id}`}>
    <div className="apl-shot"><PageStage head><BackdropPage backdrop={backdrop} side="signin" theme={theme} head data={SIGN_IN}/></PageStage><button type="button" className="apl-open" aria-label={`Xem đúng cỡ nền ${backdrop.id}, ${backdrop.name}`} onClick={() => onOpen({ index, page: "signin" })}/></div>
    <h2 id={`apl-back-${backdrop.id}`}><b>{backdrop.id}</b> {backdrop.name}</h2>
    <p className="ce-muted">{backdrop.note}</p>
  </section>)}</div>;
}
/** Nhóm Cả trang: mỗi mẫu có trang Đăng nhập và trang Tài khoản cạnh nhau. */
function PageList({ onOpen }: { onOpen: Open }) {
  return <div className="apl-list">
    {AUTH_PAGE_DESIGNS.map((design, index) => <section className="ce-card apl-design" key={design.id} aria-labelledby={`apl-title-${design.id}`}>
      <h2 id={`apl-title-${design.id}`}>Mẫu {design.id} · {design.name}</h2>
      <p className="ce-muted apl-note">{design.note}</p>
      <div className="apl-pair">{(["signin", "account"] as const).map(page => <figure key={page}>
        <div className="apl-shot"><PageStage>{PAGE_SHELF.draw(index, page, "light")}</PageStage><button type="button" className="apl-open" aria-label={`Xem đúng cỡ ${PAGE_NAMES[page]}, mẫu ${design.id}`} onClick={() => onOpen({ index, page })}/></div>
        <figcaption>{PAGE_NAMES[page]}</figcaption></figure>)}</div>
    </section>)}
  </div>;
}

export function AuthPageLibrary({ navigation }: { navigation?: ReactNode }) {
  const [group, setGroup] = useState<"backdrops" | "pages">("backdrops"), [theme, setTheme] = useState<BackdropTheme>("light"), [viewing, setViewing] = useState<Viewing | null>(null);
  const backdrops = group === "backdrops";
  return <main className="ce-admin apl"><div className="ce-wrap">
    <header className="ce-top"><a className="ce-back" href={EDITORIAL_APP_HOME}><ArrowLeft size={18}/> Về Tôi Tự Lập</a><span className="ce-private"><LockKeyhole size={14}/> Quản trị riêng</span></header>
    <section className="ce-heading"><p className="ce-kicker"><LogIn size={16}/> Tôi Tự Lập <ChevronRight size={14}/> Trang đăng nhập</p><h1>Quản trị nội dung</h1>
      <p>Các nền đầu trang và mẫu cả trang cho Đăng nhập, Tài khoản, giữ ở đây để dùng lại sau. App vẫn dùng hai trang hiện tại, chưa dùng mẫu nào trong kho.</p></section>
    {navigation}
    <div className="acl-tools">
      <div className="acl-seg" role="group" aria-label="Nhóm mẫu">
        <button type="button" aria-pressed={backdrops} onClick={() => setGroup("backdrops")}>{AUTH_BACKDROPS.length} nền đầu trang</button>
        <button type="button" aria-pressed={!backdrops} onClick={() => setGroup("pages")}>{AUTH_PAGE_DESIGNS.length} mẫu cả trang</button>
      </div>
      {backdrops && <div className="acl-seg" role="group" aria-label="Giao diện xem trước">
        <button type="button" aria-pressed={theme === "light"} onClick={() => setTheme("light")}><Sun size={16} aria-hidden="true"/> Sáng</button>
        <button type="button" aria-pressed={theme === "dark"} onClick={() => setTheme("dark")}><Moon size={16} aria-hidden="true"/> Tối</button>
      </div>}
    </div>
    <p className="ce-muted apl-hint">{backdrops ? "Chạm một hình để xem đúng cỡ điện thoại, cả bên Đăng nhập và Đăng ký." : "Chạm một hình để xem đúng cỡ điện thoại. Tên, email và ảnh đại diện là dữ liệu mẫu."}</p>
    {backdrops ? <BackdropList theme={theme} onOpen={setViewing}/> : <PageList onOpen={setViewing}/>}
  </div>
  {viewing && <PageViewer shelf={backdrops ? BACKDROP_SHELF : PAGE_SHELF} viewing={viewing} theme={theme} onChange={setViewing} onTheme={backdrops ? setTheme : undefined} onClose={() => setViewing(null)}/>}
  </main>;
}
