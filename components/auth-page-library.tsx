"use client";
// Mục Trang đăng nhập ở Quản trị nội dung: kho mẫu cho hai trang Đăng nhập và Tài khoản, giữ lại để dùng sau.
// Hình nhỏ trong danh sách và trang xem đúng cỡ đều dựng từ components/auth-page-designs.tsx. Dữ liệu trong trang là dữ liệu mẫu.
import { useEffect, useLayoutEffect, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { ArrowLeft, ChevronLeft, ChevronRight, LockKeyhole, LogIn, X } from "lucide-react";
import { SampleAvatar } from "./account-card-library";
import { AUTH_PAGE_DESIGNS, AUTH_PAGE_SIZE, type AccountPageData, type AuthPageDesign, type SignInPageData } from "./auth-page-designs";
import { EDITORIAL_APP_HOME } from "../lib/editorial-session";
import "../app/auth-page-designs.css";
import "../app/auth-page-library.css";

type PageKind = "signin" | "account";
const PAGE_NAMES: Record<PageKind, string> = { signin: "Trang Đăng nhập", account: "Trang Tài khoản" };
const noop = () => {};
const TODAY = { weekday: "Thứ Ba", day: 22, index: 2 };
const SIGN_IN: SignInPageData = { onBack: noop, onSubmit: noop, onGoogle: noop, onEmail: noop, onPhone: noop, onForgot: noop, onRegister: noop, onGuest: noop, today: TODAY };
const ACCOUNT: AccountPageData = {
  name: "Nguyễn Minh An", contact: "ban@example.com", provider: "Google", joined: "21/10/2026", status: "Đã đồng bộ", admin: true,
  avatar: <SampleAvatar/>, onBack: noop, onProfile: noop, onSaved: noop, onData: noop, onExport: noop, onLogout: noop, today: TODAY,
};

/** Trang mẫu vẽ trên khung 414 × 800 điểm, thu nhỏ cho vừa bề ngang chỗ chứa. Bên trong chỉ để xem, không bấm được. */
function PageStage({ design, page }: { design: AuthPageDesign; page: PageKind }) {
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
  return <div className="apl-stage" ref={stage}><div className="apl-canvas" inert aria-hidden="true">
    {page === "signin" ? <design.SignIn data={SIGN_IN}/> : <design.Account data={ACCOUNT}/>}
  </div></div>;
}

type Viewing = { index: number; page: PageKind };
/** Xem đúng cỡ: trên điện thoại hiện một trang như khi dùng thật, trên máy tính hiện cả hai trang cạnh nhau. Chạm vào trang để ẩn hoặc hiện thanh điều khiển. */
function PageViewer({ viewing, onChange, onClose }: { viewing: Viewing; onChange: (next: Viewing) => void; onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null), title = useRef<HTMLHeadingElement>(null), [bar, setBar] = useState(true);
  const { index, page } = viewing, design = AUTH_PAGE_DESIGNS[index], total = AUTH_PAGE_DESIGNS.length;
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
    <div className="apl-view-scroll" key={`${design.id}-${page}`} onClick={() => setBar(shown => !shown)}>
      <div className="apl-view-pages" data-page={page}>{(["signin", "account"] as const).map(kind => <div key={kind} data-kind={kind}><PageStage design={design} page={kind}/></div>)}</div>
    </div>
    <div className="apl-view-bar" data-hidden={bar ? undefined : true} inert={!bar}>
      <h2 id="apl-view-title" ref={title} tabIndex={-1}>Mẫu {design.id} · {design.name}</h2>
      <div className="apl-view-nav"><button type="button" className="apl-round" aria-label="Mẫu trước" onClick={() => move(-1)}><ChevronLeft size={22} aria-hidden="true"/></button>
        <div className="apl-view-seg" role="group" aria-label="Trang đang xem">{(["signin", "account"] as const).map(kind => <button key={kind} type="button" aria-pressed={page === kind} onClick={() => onChange({ index, page: kind })}>{kind === "signin" ? "Đăng nhập" : "Tài khoản"}</button>)}</div>
        <button type="button" className="apl-round" aria-label="Mẫu sau" onClick={() => move(1)}><ChevronRight size={22} aria-hidden="true"/></button>
        <button type="button" className="apl-round" aria-label="Đóng" onClick={() => dialog.current?.close()}><X size={20} aria-hidden="true"/></button></div>
    </div>
  </dialog>;
}

export function AuthPageLibrary({ navigation }: { navigation?: ReactNode }) {
  const [viewing, setViewing] = useState<Viewing | null>(null);
  return <main className="ce-admin apl"><div className="ce-wrap">
    <header className="ce-top"><a className="ce-back" href={EDITORIAL_APP_HOME}><ArrowLeft size={18}/> Về Tôi Tự Lập</a><span className="ce-private"><LockKeyhole size={14}/> Quản trị riêng</span></header>
    <section className="ce-heading"><p className="ce-kicker"><LogIn size={16}/> Tôi Tự Lập <ChevronRight size={14}/> Trang đăng nhập</p><h1>Quản trị nội dung</h1>
      <p>Các mẫu cho hai trang Đăng nhập và Tài khoản, giữ ở đây để dùng lại sau. App vẫn dùng hai trang hiện tại, chưa dùng mẫu nào trong kho.</p></section>
    {navigation}
    <p className="ce-muted apl-hint">Chạm một hình để xem đúng cỡ điện thoại. Tên, email và ảnh đại diện là dữ liệu mẫu.</p>
    <div className="apl-list">
      {AUTH_PAGE_DESIGNS.map((design, index) => <section className="ce-card apl-design" key={design.id} aria-labelledby={`apl-title-${design.id}`}>
        <h2 id={`apl-title-${design.id}`}>Mẫu {design.id} · {design.name}</h2>
        <p className="ce-muted apl-note">{design.note}</p>
        <div className="apl-pair">{(["signin", "account"] as const).map(page => <figure key={page}>
          <div className="apl-shot"><PageStage design={design} page={page}/><button type="button" className="apl-open" aria-label={`Xem đúng cỡ ${PAGE_NAMES[page]}, mẫu ${design.id}`} onClick={() => setViewing({ index, page })}/></div>
          <figcaption>{PAGE_NAMES[page]}</figcaption></figure>)}</div>
      </section>)}
    </div>
  </div>
  {viewing && <PageViewer viewing={viewing} onChange={setViewing} onClose={() => setViewing(null)}/>}
  </main>;
}
