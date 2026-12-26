"use client";
// Mục Trang Khám phá ở Quản trị nội dung: các bản thiết kế của trang Khám phá, bản nào đang dùng, bản nào đang cất.
// Hình nhỏ và phần xem đúng cỡ đều là trang thật chạy trong khung (explore-preview.tsx), nên bấm và vuốt thử được.
// “Dùng bản này” đổi cho mọi người ngay, cần mã 6 chữ số từ ứng dụng xác thực; chưa liên kết thì làm luôn trong hộp đó, một lần.
import { useCallback, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { ArrowLeft, Check, ChevronLeft, ChevronRight, Compass, Copy, Hand, KeyRound, LockKeyhole, Moon, RefreshCw, RotateCcw, ShieldCheck, Sun, X } from "lucide-react";
import { EXPLORE_DESIGNS, EXPLORE_DESIGN_ADMIN, exploreDesign, explorePreviewHref, type ExploreDesign, type ExploreDesignDesk } from "../lib/explore-design";
import { applyExploreDesign } from "../lib/explore-design-live";
import { editorialFetch, EDITORIAL_APP_HOME, EDITORIAL_SIGN_IN_HINT } from "../lib/editorial-session";
import { dateText } from "./editorial-release-overview";
import "../app/explore-library.css";

class LibraryError extends Error {
  readonly status: number; readonly otpRejected: boolean;
  constructor(status: number, message: string, reason?: unknown) { super(message); this.status = status; this.otpRejected = reason === "otp-invalid"; }
}
/** Liên kết ứng dụng xác thực dùng chung với các mục khác của trang quản trị (mỗi tài khoản quản trị một liên kết). */
const setupPath = "/api/admin/content/laundry-quick-rescue/authenticator/";
async function api<T>(path: string, body?: unknown): Promise<T> {
  const response = await editorialFetch(path, {
    method: body === undefined ? "GET" : "POST", credentials: "same-origin", cache: "no-store", redirect: "error",
    headers: body === undefined ? undefined : { "X-TTL-Editorial": "1", "Content-Type": "application/json" },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const data = response.headers.get("Content-Type")?.includes("application/json") ? await response.json() : null;
  if (!response.ok || !data) throw new LibraryError(response.status, data?.error ?? "Chưa kết nối được. Kiểm tra mạng rồi thử lại.", data?.reason);
  return data as T;
}
type Setup = { setupKey: string; uri: string; expiresAt: number };
const THEMES = [{ dark: false, label: "Sáng", Icon: Sun }, { dark: true, label: "Tối", Icon: Moon }] as const;

/** Trang thật vẽ trên khung 390 × 760 điểm rồi thu nhỏ cho vừa. Chỉ để nhìn, không bấm được. */
function Thumb({ design, dark }: { design: ExploreDesign; dark: boolean }) {
  const box = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const node = box.current;
    if (!node) return;
    const fit = () => node.style.setProperty("--xkl-scale", String(node.clientWidth / 390));
    fit();
    const observer = new ResizeObserver(fit);
    observer.observe(node);
    return () => observer.disconnect();
  }, []);
  return <div className="xkl-thumb" data-dark={dark || undefined} ref={box} inert aria-hidden="true"><iframe src={explorePreviewHref(design, dark)} title="" tabIndex={-1} loading="lazy"/></div>;
}

function Viewer({ design, dark, onDesign, onDark, onClose }: { design: ExploreDesign; dark: boolean; onDesign: (next: ExploreDesign) => void; onDark: (next: boolean) => void; onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null), title = useRef<HTMLHeadingElement>(null), index = EXPLORE_DESIGNS.findIndex(item => item.id === design), total = EXPLORE_DESIGNS.length;
  useEffect(() => {
    const node = dialog.current;
    if (node && !node.open) node.showModal();
    title.current?.focus();
  }, []);
  const go = (step: number) => onDesign(EXPLORE_DESIGNS[(index + step + total) % total].id), { name } = exploreDesign(design);
  return <dialog ref={dialog} className="xkl-view" aria-labelledby="xkl-view-title" aria-describedby="xkl-view-count" onClose={onClose}>
    <div className="xkl-room"><iframe key={design + dark} src={explorePreviewHref(design, dark)} title={`Xem thử trang Khám phá, bản ${name}`}/></div>
    <div className="xkl-bar">
      <button type="button" className="xkl-round" aria-label="Bản trước" onClick={() => go(-1)}><ChevronLeft size={22} aria-hidden="true"/></button>
      <div><h2 id="xkl-view-title" ref={title} tabIndex={-1}>{name}</h2><p id="xkl-view-count">Bản {index + 1} trên {total}</p></div>
      <button type="button" className="xkl-round" aria-label="Bản sau" onClick={() => go(1)}><ChevronRight size={22} aria-hidden="true"/></button>
      <button type="button" className="xkl-round" aria-label={dark ? "Xem giao diện sáng" : "Xem giao diện tối"} onClick={() => onDark(!dark)}>{dark ? <Sun size={20} aria-hidden="true"/> : <Moon size={20} aria-hidden="true"/>}</button>
      <button type="button" className="xkl-round" aria-label="Đóng" onClick={() => dialog.current?.close()}><X size={20} aria-hidden="true"/></button>
    </div>
  </dialog>;
}

const CodeInput = ({ value, onChange, label }: { value: string; onChange: (value: string) => void; label: string }) =>
  <label className="ce-fields">{label}<input inputMode="numeric" autoComplete="one-time-code" maxLength={6} value={value} onChange={event => onChange(event.target.value.replace(/\D/g, ""))}/></label>;

export function ExploreLibrary({ navigation }: { navigation?: ReactNode }) {
  const [desk, setDesk] = useState<ExploreDesignDesk | null>(null), [locked, setLocked] = useState(false), [dark, setDark] = useState(false), [viewing, setViewing] = useState<ExploreDesign | null>(null);
  const [target, setTarget] = useState<ExploreDesign | null>(null), [setup, setSetup] = useState<Setup | null>(null), [qr, setQr] = useState(""), [code, setCode] = useState(""), [linked, setLinked] = useState(false), [copied, setCopied] = useState(false);
  const [busy, setBusy] = useState("load"), [error, setError] = useState(""), [notice, setNotice] = useState("");
  const mounted = useRef(true), dialog = useRef<HTMLFormElement>(null), working = useRef(""), opener = useRef<HTMLElement | null>(null);
  const failure = useCallback((cause: unknown) => {
    if (cause instanceof LibraryError && cause.otpRejected) setCode("");
    else if (cause instanceof LibraryError && (cause.status === 401 || cause.status === 403)) { setLocked(true); setTarget(null); setSetup(null); return; }
    setError(cause instanceof Error ? cause.message : "Chưa thực hiện được. Hãy thử lại.");
  }, []);
  const load = useCallback(() => api<ExploreDesignDesk>(EXPLORE_DESIGN_ADMIN).then(data => { if (mounted.current) { setDesk(data); setLocked(false); applyExploreDesign(data.live.design); } })
    .catch(cause => { if (mounted.current) failure(cause); }).finally(() => { if (mounted.current) setBusy(""); }), [failure]);
  useEffect(() => { mounted.current = true; void load(); return () => { mounted.current = false; }; }, [load]);
  useEffect(() => {
    if (!setup) return;
    let active = true;
    void import("qrcode").then(module => module.default.toDataURL(setup.uri, { width: 208, margin: 2 })).then(data => { if (active) setQr(data); }).catch(() => undefined);
    return () => { active = false; };
  }, [setup]);
  const close = useCallback(() => { if (working.current) return; setTarget(null); setSetup(null); setCode(""); setError(""); setLinked(false); setCopied(false); opener.current?.focus(); }, []);
  // Hộp đổi bản: giữ tiêu điểm bên trong, Esc để đóng.
  useEffect(() => {
    if (!target) return;
    dialog.current?.querySelector<HTMLElement>("h2")?.focus();
    const key = (event: KeyboardEvent) => {
      if (event.key === "Escape") { event.preventDefault(); close(); }
      if (event.key !== "Tab") return;
      const nodes = [...(dialog.current?.querySelectorAll<HTMLElement>("a[href],button:not(:disabled),input:not(:disabled)") ?? [])], first = nodes[0], last = nodes.at(-1);
      if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last?.focus(); }
      else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first?.focus(); }
    };
    document.addEventListener("keydown", key);
    return () => document.removeEventListener("keydown", key);
  }, [target, close]);
  async function run(name: string, action: () => Promise<void>) {
    if (busy || working.current) return;
    working.current = name; setBusy(name); setError("");
    try { await action(); } catch (cause) { if (mounted.current) failure(cause); } finally { working.current = ""; if (mounted.current) setBusy(""); }
  }
  const live = desk?.live ?? null, ready = !!desk?.mfaReady && desk.authenticator === "enabled", valid = /^\d{6}$/.test(code);
  const ask = (design: ExploreDesign, button: HTMLElement) => { opener.current = button; setNotice(""); setError(""); setCode(""); setLinked(false); setTarget(design); };
  const startSetup = () => void run("setup", async () => { const data = await api<Setup>(setupPath + "setup", {}); if (mounted.current) setSetup(data); });
  const confirmSetup = () => void run("confirm", async () => {
    await api(setupPath + "confirm", { code });
    if (mounted.current) { setSetup(null); setCode(""); setLinked(true); setDesk(now => now && { ...now, authenticator: "enabled" }); }
  });
  const change = () => void run("change", async () => {
    if (!target || !live) return;
    const next = await api<ExploreDesignDesk>(EXPLORE_DESIGN_ADMIN, { design: target, expectedLiveRevision: live.revision, code });
    applyExploreDesign(next.live.design);
    if (!mounted.current) return;
    setDesk(next); setTarget(null); setCode(""); setLinked(false);
    setNotice(`App đã chuyển sang bản ${exploreDesign(next.live.design).name}. Ai đang mở app sẽ thấy khi vào lại trang Khám phá.`);
  });
  const copyKey = () => void navigator.clipboard.writeText(setup?.setupKey ?? "").then(() => setCopied(true)).catch(() => setError("Hãy chọn và chép khoá phía trên."));
  const wanted = target && exploreDesign(target);

  return <main className="ce-admin xkl"><div className="ce-wrap" inert={!!target}>
    <header className="ce-top"><a className="ce-back" href={EDITORIAL_APP_HOME}><ArrowLeft size={18}/> Về Tôi Tự Lập</a><span className="ce-private"><LockKeyhole size={14}/> Quản trị riêng</span></header>
    <section className="ce-heading"><p className="ce-kicker"><Compass size={16}/> Tôi Tự Lập <ChevronRight size={14}/> Trang Khám phá</p><h1>Quản trị nội dung</h1>
      <p>Các bản thiết kế của trang Khám phá. Bản đang cất vẫn đủ bài viết, video, podcast và mọi nút như trước; đổi qua lại không mất dữ liệu của ai.</p></section>
    {navigation}
    {notice && <p className="ce-banner ce-success" role="status">{notice}</p>}
    {error && !target && <p className="ce-banner ce-error" role="alert">{error}</p>}
    {locked && <section className="ce-card ce-entry"><ShieldCheck size={30}/><h2>Đăng nhập để đổi bản</h2><p>{EDITORIAL_SIGN_IN_HINT} Bạn vẫn xem thử được cả hai bản bên dưới.</p><a className="ce-primary" target="_top" href={EDITORIAL_APP_HOME}>Mở ứng dụng để đăng nhập</a></section>}
    <div className="acl-tools"><div className="acl-seg" role="group" aria-label="Giao diện xem trước">{THEMES.map(({ dark: value, label, Icon }) => <button key={label} type="button" aria-pressed={dark === value} onClick={() => setDark(value)}><Icon size={16} aria-hidden="true"/> {label}</button>)}</div>
      <button type="button" className="ce-secondary" disabled={!!busy} onClick={() => { setBusy("load"); setError(""); void load(); }}><RefreshCw size={15} aria-hidden="true"/> Làm mới</button></div>
    <div className="xkl-grid">{EXPLORE_DESIGNS.map(({ id, name, note }) => {
      const using = live?.design === id;
      return <section className="xkl-item" key={id} data-using={using || undefined} aria-labelledby={`xkl-${id}`}>
        <div className="xkl-shot"><Thumb design={id} dark={dark}/><span className="xkl-hand" aria-hidden="true"><Hand size={18} strokeWidth={2.2}/></span><button type="button" className="xkl-open" aria-label={`Bấm thử bản ${name}`} onClick={() => setViewing(id)}/></div>
        <div className="xkl-words"><h2 id={`xkl-${id}`}>{name}</h2>{live && <span className="xkl-state">{using ? <><Check size={14} strokeWidth={2.6} aria-hidden="true"/>Đang dùng</> : "Đang cất"}</span>}
          <p className="ce-muted">{note}</p>
          <div className="xkl-actions"><button type="button" className="ce-secondary" onClick={() => setViewing(id)}>Bấm thử</button>
            {live && !using && !locked && <button type="button" className="ce-primary" disabled={!!busy} onClick={event => ask(id, event.currentTarget)}><RotateCcw size={16} aria-hidden="true"/> Dùng bản này</button>}</div></div>
      </section>;
    })}</div>
    {!!desk?.history.length && <section className="ce-card xkl-history" aria-labelledby="xkl-history-title"><h2 id="xkl-history-title">Các lần đổi gần đây</h2><ul>{desk.history.map(row => <li key={row.revision}><span>{exploreDesign(row.design).name}</span><small>Lần {row.revision}, {dateText(row.publishedAt)}</small></li>)}</ul></section>}
  </div>
  {wanted && <div className="ce-overlay"><form ref={dialog} className="ce-card ce-dialog xkl-change" role="dialog" aria-modal="true" aria-labelledby="xkl-change-title" onSubmit={event => { event.preventDefault(); if (!valid) return; if (ready) change(); else if (setup) confirmSetup(); }}>
    <header className="ce-card-head"><h2 id="xkl-change-title" tabIndex={-1}>Dùng bản {wanted.name}?</h2><button className="ce-icon" type="button" aria-label="Đóng" disabled={!!busy} onClick={close}><X size={18}/></button></header>
    <p>Trang Khám phá của mọi người đổi sang bản này ngay. Bản {live && exploreDesign(live.design).name} được cất lại đây, bật lại lúc nào cũng được.</p>
    {error && <p className="ce-banner ce-error" role="alert">{error}</p>}
    {!desk?.mfaReady ? <p className="ce-muted">Xác thực hai bước chưa sẵn sàng trên máy chủ nên chưa đổi được.</p> : ready ? <>
      {linked && <p className="ce-banner ce-success" role="status">Đã liên kết. Chờ ứng dụng xác thực hiện mã mới, khoảng 30 giây, rồi nhập mã đó.</p>}
      <CodeInput label="Mã 6 chữ số trong ứng dụng xác thực" value={code} onChange={setCode}/>
    </> : !setup ? <div className="xkl-link"><KeyRound size={22} aria-hidden="true"/><p>Đổi app chính cần mã 6 chữ số từ một ứng dụng xác thực, như Mật khẩu trên iPhone hoặc Google Authenticator. Bạn chỉ liên kết một lần.</p>
      <button type="button" className="ce-primary" disabled={!!busy} onClick={startSetup}>{busy === "setup" ? "Đang tạo khoá…" : "Liên kết ứng dụng xác thực"}</button></div>
    : <div className="xkl-setup"><a className="ce-secondary" href={setup.uri}>Thêm vào ứng dụng xác thực trên máy này</a>
      <p className="ce-muted">Ứng dụng ở máy khác thì quét mã dưới đây, hoặc nhập khoá. Hết hạn lúc {dateText(setup.expiresAt)}.</p>
      {qr && <img className="ce-qr" src={qr} alt="Mã QR liên kết ứng dụng xác thực" width={168} height={168}/>}
      <p className="xkl-key"><code>{setup.setupKey}</code><button type="button" className="ce-icon" aria-label="Chép khoá" onClick={copyKey}>{copied ? <Check size={17}/> : <Copy size={17}/>}</button></p>
      <CodeInput label="Mã 6 chữ số ứng dụng vừa hiện" value={code} onChange={setCode}/></div>}
    <footer className="ce-actions"><button type="button" className="ce-secondary" disabled={!!busy} onClick={close}>Để sau</button>
      {ready ? <button className="ce-primary" disabled={!!busy || !valid}>{busy === "change" ? "Đang đổi…" : "Đổi cho mọi người"}</button> : setup && <button className="ce-primary" disabled={!!busy || !valid}>{busy === "confirm" ? "Đang xác nhận…" : "Xác nhận liên kết"}</button>}</footer>
  </form></div>}
  {viewing && <Viewer design={viewing} dark={dark} onDesign={setViewing} onDark={setDark} onClose={() => setViewing(null)}/>}
  </main>;
}
