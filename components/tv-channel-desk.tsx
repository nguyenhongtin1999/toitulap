"use client";
// Mục Kênh tivi ở trang Quản trị nội dung: sáu kênh đã thiết kế cho tivi ở Xem nhanh. Chọn kênh, chỉnh các trường nội dung,
// xem trước đúng như trên tivi trong app, lưu nháp, rồi đưa lên tivi của người dùng hoặc gỡ xuống bằng mã xác thực 6 chữ số.
import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { ArrowLeft, ChevronRight, LockKeyhole, MonitorOff, MonitorUp, RefreshCw, RotateCcw, ShieldCheck, Tv, Undo2, X } from "lucide-react";
import {
  TV_CMS_ADMIN, TV_CMS_SKIES, TV_CMS_TEMPLATES, parseTvCmsDoc, tvCmsDay, tvCmsFieldOk, tvCmsIssues, tvCmsPublishIssues, tvCmsTemplate,
  type TvCmsDoc, type TvCmsField, type TvCmsId, type TvCmsItem, type TvCmsList,
} from "../lib/tv-channel-cms";
import { tvCmsPreview } from "../lib/tv-channel-preview";
import { TV_FLAGS } from "../lib/tv-shows";
import type { ReportEditGuard } from "../lib/editorial-overview";
import { editorialFetch, EDITORIAL_APP_HOME, EDITORIAL_SIGN_IN_HINT } from "../lib/editorial-session";
import { InfoScreen } from "./quick-tv-shows";
import { TvPreview } from "./quick-wall";
import { dateText } from "./editorial-release-overview";
import "../app/today-view.css";

class DeskError extends Error {
  readonly status: number; readonly otpRejected: boolean;
  constructor(status: number, message: string, reason?: unknown) { super(message); this.status = status; this.otpRejected = reason === "otp-invalid"; }
}
/** Liên kết ứng dụng xác thực dùng chung với các mục khác của trang quản trị (mỗi tài khoản quản trị một liên kết). */
const setupPath = "/api/admin/content/laundry-quick-rescue/authenticator/";
type Operation = "publish" | "unpublish";
async function api<T>(path: string, body?: unknown): Promise<T> {
  const response = await editorialFetch(path, {
    method: body === undefined ? "GET" : "POST", credentials: "same-origin", cache: "no-store", redirect: "error",
    headers: body === undefined ? undefined : { "X-TTL-Editorial": "1", "Content-Type": "application/json" },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const data = response.headers.get("Content-Type")?.includes("application/json") ? await response.json() : null;
  if (!response.ok || !data) throw new DeskError(response.status, data?.error ?? "Chưa kết nối được với kho nội dung.", data?.reason);
  return data as T;
}
const copy = (doc: TvCmsDoc): TvCmsDoc => ({ tag: doc.tag, values: { ...doc.values }, note: doc.note });
/** So hai bản nội dung theo từng trường, không phụ thuộc thứ tự khoá. */
const sameDoc = (a: TvCmsDoc, b: TvCmsDoc) => a.tag === b.tag && a.note === b.note &&
  Object.keys({ ...a.values, ...b.values }).every(key => (a.values[key] ?? "") === (b.values[key] ?? ""));
/** Trạng thái ngắn của một kênh trong kho: đang trên tivi, đã gỡ, có bản nháp hay còn là mẫu gốc. */
function tileStatus(item: TvCmsItem | undefined) {
  if (!item) return "Đang tải…";
  if (item.live?.visible) return "Đang trên tivi, lần " + item.live.revision;
  if (item.live) return "Đã gỡ khỏi tivi";
  return item.draft ? `Bản nháp ${item.draft.revision}, ${dateText(item.draft.updatedAt)}` : "Mẫu gốc, chưa sửa";
}

function Field({ def, value, onChange }: { def: TvCmsField; value: string; onChange: (value: string) => void }) {
  const change = (event: { target: { value: string } }) => onChange(event.target.value), invalid = !tvCmsFieldOk(def, value) || undefined;
  const control = def.kind === "flag" ? <select value={value} onChange={change}>{TV_FLAGS.map(flag => <option key={flag.id} value={flag.id}>{flag.name}</option>)}</select>
    : def.kind === "sky" ? <select value={value} onChange={change}>{TV_CMS_SKIES.map(sky => <option key={sky.id} value={sky.id}>{sky.label}</option>)}</select>
    : def.kind === "lines" ? <textarea rows={def.lines ?? 5} value={value} aria-invalid={invalid} onChange={change}/>
    : def.kind === "number" ? <input type="number" inputMode={(def.step ?? 1) < 1 ? "decimal" : "numeric"} min={def.min} max={def.max} step={def.step ?? 1} value={value} required={!def.optional} aria-invalid={invalid} onChange={change}/>
    : def.kind === "date" ? <input type="date" value={value} required={!def.optional} aria-invalid={invalid} onChange={change}/>
    : def.kind === "time" ? <input type="time" value={value} aria-invalid={invalid} onChange={change}/>
    : <input maxLength={def.max} value={value} placeholder={def.placeholder} required={!def.optional} aria-invalid={invalid} onChange={change}/>;
  return <label>{def.label}{control}{def.hint && <small>{def.hint}</small>}</label>;
}

export function TvChannelDesk({ navigation, reportEditGuard }: { navigation?: ReactNode; reportEditGuard?: ReportEditGuard }) {
  const [items, setItems] = useState<TvCmsItem[] | null>(null), [selected, setSelected] = useState<TvCmsId>("air");
  const [access, setAccess] = useState<Pick<TvCmsList, "authenticator" | "mfaReady">>({ authenticator: "setup", mfaReady: true });
  const [operation, setOperation] = useState<Operation | null>(null), [otp, setOtp] = useState(""), [reviewed, setReviewed] = useState(false);
  const [setup, setSetup] = useState<{ setupKey: string; uri: string; expiresAt: number } | null>(null), [qr, setQr] = useState("");
  const dialog = useRef<HTMLFormElement>(null), busyRef = useRef("");
  const [form, setForm] = useState<TvCmsDoc>(() => copy(tvCmsTemplate("air").defaults));
  const [busy, setBusy] = useState("load"), [error, setError] = useState(""), [notice, setNotice] = useState(""), [locked, setLocked] = useState(false);
  const mounted = useRef(true), chosen = useRef<TvCmsId>("air"), today = tvCmsDay();
  useEffect(() => { busyRef.current = busy; }, [busy]);
  const template = tvCmsTemplate(selected), current = items?.find(item => item.id === selected);
  const saved = current?.draft?.document ?? template.defaults;
  const valid = parseTvCmsDoc(selected, form), changed = !sameDoc(form, saved), issues = valid ? [] : tvCmsIssues(selected, form);
  // Có trường chưa hợp lệ thì xem trước bản đã lưu gần nhất.
  const shown = valid ?? saved;
  const live = current?.live ?? null, onTv = !!live?.visible, draftDoc = current?.draft?.document ?? null;
  // Việc cần làm tính trên bản đã lưu (hoặc mẫu gốc khi chưa lưu), để biết cần bổ sung gì ngay cả trước khi lưu nháp lần đầu.
  const differs = !!draftDoc && (!live || !sameDoc(draftDoc, live.document)), publishIssues = tvCmsPublishIssues(selected, saved, today);
  const ready = access.mfaReady && access.authenticator === "enabled";
  const canPublish = !busy && !!items && !changed && !!current?.draft && !publishIssues.length && ready && (differs || !onTv);
  const failure = useCallback((cause: unknown) => {
    if (cause instanceof DeskError && cause.otpRejected) setOtp("");
    else if (cause instanceof DeskError && (cause.status === 401 || cause.status === 403)) { setLocked(true); setOperation(null); setSetup(null); }
    setError(cause instanceof Error ? cause.message : "Chưa thực hiện được. Hãy thử lại.");
  }, []);
  // Lần đầu mở: tải kho kênh và đưa bản nháp (hoặc mẫu gốc) của kênh đang chọn vào biểu mẫu. Nút Làm mới chỉ tải lại kho, giữ phần đang nhập.
  const fetchItems = useCallback((keepForm: boolean) => api<TvCmsList>(TV_CMS_ADMIN).then(data => {
    if (!mounted.current) return;
    setItems(data.items); setAccess({ authenticator: data.authenticator, mfaReady: data.mfaReady }); setLocked(false);
    if (!keepForm) {
      const item = data.items.find(row => row.id === chosen.current);
      setForm(copy(item?.draft?.document ?? tvCmsTemplate(chosen.current).defaults));
    }
  }).catch(cause => { if (mounted.current) failure(cause); }).finally(() => { if (mounted.current) setBusy(""); }), [failure]);
  useEffect(() => { mounted.current = true; void fetchItems(false); return () => { mounted.current = false; }; }, [fetchItems]);
  function refresh() { setBusy("load"); setError(""); void fetchItems(true); }
  useEffect(() => {
    reportEditGuard?.("tv", { dirty: changed && !locked, busy: !!busy && busy !== "load" });
    return () => reportEditGuard?.("tv", null);
  }, [changed, locked, busy, reportEditGuard]);
  useEffect(() => {
    if (!changed || locked) return;
    const warn = (event: BeforeUnloadEvent) => { event.preventDefault(); event.returnValue = ""; };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [changed, locked]);
  useEffect(() => {
    if (!setup) return;
    let active = true;
    void import("qrcode").then(module => module.default.toDataURL(setup.uri, { width: 208, margin: 2 })).then(data => { if (active) setQr(data); }).catch(() => undefined);
    return () => { active = false; };
  }, [setup]);
  useEffect(() => {
    if (!operation) return;
    const key = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !busyRef.current) { event.preventDefault(); setOperation(null); }
      if (event.key !== "Tab") return;
      const nodes = [...(dialog.current?.querySelectorAll<HTMLElement>("button:not(:disabled),input:not(:disabled)") ?? [])], first = nodes[0], last = nodes.at(-1);
      if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last?.focus(); }
      else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first?.focus(); }
    };
    document.addEventListener("keydown", key);
    return () => document.removeEventListener("keydown", key);
  }, [operation]);

  function choose(id: TvCmsId) {
    if (id === selected || busy && busy !== "load") return;
    if (changed && !window.confirm("Kênh đang chỉnh còn thay đổi chưa lưu. Bỏ thay đổi để mở kênh khác?")) return;
    const item = items?.find(row => row.id === id);
    chosen.current = id; setSelected(id); setForm(copy(item?.draft?.document ?? tvCmsTemplate(id).defaults)); setNotice(""); setError("");
  }
  function edit(next: Partial<TvCmsDoc>) { setForm(doc => ({ ...doc, ...next })); setNotice(""); }
  async function run(name: string, action: () => Promise<void>) {
    if (busy || busyRef.current) return;
    busyRef.current = name; setBusy(name); setError(""); setNotice("");
    try { await action(); } catch (cause) { if (mounted.current) failure(cause); } finally { if (mounted.current) setBusy(""); }
  }
  function replace(item: TvCmsItem) { setItems(rows => rows?.map(row => row.id === item.id ? item : row) ?? rows); }
  function openOperation(kind: Operation) { setError(""); setNotice(""); setOtp(""); setReviewed(false); setOperation(kind); }
  function confirmOperation() {
    if (!operation || !current) return;
    const kind = operation;
    void run(kind, async () => {
      const item = await api<TvCmsItem>(TV_CMS_ADMIN + "/" + selected + "/" + kind, kind === "publish"
        ? { code: otp, expectedLiveRevision: live?.revision ?? 0, expectedDraftRevision: current.draft?.revision ?? 0, reviewConfirmed: reviewed }
        : { code: otp, expectedLiveRevision: live?.revision ?? 0 });
      if (!mounted.current) return;
      replace(item); setOperation(null); setOtp("");
      setNotice(kind === "publish" ? "Đã đưa kênh lên tivi. Người dùng thấy kênh khi mở lại Xem nhanh." : "Đã gỡ kênh khỏi tivi. Bản nháp vẫn được giữ.");
    });
  }
  function startSetup() { void run("setup", async () => { const data = await api<{ setupKey: string; uri: string; expiresAt: number }>(setupPath + "setup", {}); if (mounted.current) setSetup(data); }); }
  function confirmSetup() {
    void run("confirm", async () => {
      await api(setupPath + "confirm", { code: otp });
      if (!mounted.current) return;
      setSetup(null); setOtp(""); setAccess(value => ({ ...value, authenticator: "enabled" })); setNotice("Đã liên kết ứng dụng xác thực.");
    });
  }
  async function save() {
    if (!valid || busy) return;
    setBusy("draft"); setError(""); setNotice("");
    try {
      const item = await api<TvCmsItem>(TV_CMS_ADMIN + "/" + selected + "/draft", { document: valid, expectedDraftRevision: current?.draft?.revision ?? 0 });
      if (!mounted.current) return;
      replace(item);
      if (item.draft) setForm(copy(item.draft.document));
      setNotice(item.live?.visible ? "Đã lưu nháp. Tivi vẫn hiện bản cũ cho tới khi bạn đưa lên lại." : "Đã lưu nháp. Kênh chưa lên tivi của người dùng.");
    } catch (cause) { if (mounted.current) failure(cause); }
    finally { if (mounted.current) setBusy(""); }
  }

  const info = tvCmsPreview(selected, shown, today), source = shown.values.source;
  return <main className="ce-admin tvd"><div className="ce-wrap" inert={!!operation}>
    <header className="ce-top"><a className="ce-back" href={EDITORIAL_APP_HOME}><ArrowLeft size={18}/> Về Tôi Tự Lập</a><span className="ce-private"><LockKeyhole size={14}/> Quản trị riêng</span></header>
    <section className="ce-heading"><p className="ce-kicker tvd-kicker"><Tv size={16}/> Tôi Tự Lập <ChevronRight size={14}/> Kênh tivi</p><h1>Quản trị nội dung</h1>
      <p>Các kênh đã thiết kế cho tivi ở Xem nhanh. Chỉnh nội dung, xem trước, lưu nháp rồi đưa lên tivi của người dùng.</p></section>
    {navigation}
    {error && <p className="ce-banner ce-error" role="alert">{error}</p>}
    {notice && <p className="ce-banner ce-success" role="status">{notice}</p>}
    {locked ? <section className="ce-card ce-entry"><ShieldCheck size={30}/><h2>Chỉ dành cho người quản trị</h2><p>{EDITORIAL_SIGN_IN_HINT}</p><a className="ce-primary" target="_top" href={EDITORIAL_APP_HOME}>Mở ứng dụng để đăng nhập</a></section> : <>
      <section className="ce-card tvd-shelf" aria-labelledby="tvd-shelf-title">
        <header className="ce-card-head"><div><p className="ce-kicker tvd-kicker">Kho kênh</p><h2 id="tvd-shelf-title">Kênh để đưa lên tivi</h2></div>
          <button className="ce-secondary" type="button" disabled={!!busy} onClick={refresh}><RefreshCw size={15}/> Làm mới</button></header>
        <div className="tvd-grid" role="group" aria-label="Chọn kênh để chỉnh">
          {TV_CMS_TEMPLATES.map(item => {
            const stored = items?.find(row => row.id === item.id)?.draft, doc = item.id === selected ? shown : stored?.document ?? item.defaults;
            const row = items?.find(entry => entry.id === item.id);
            return <div className="tvd-tile" key={item.id} data-current={item.id === selected || undefined} data-live={row?.live?.visible || undefined}>
              <div className="tvd-mini" aria-hidden="true" inert><InfoScreen info={tvCmsPreview(item.id, doc, today)}/></div>
              <button type="button" aria-pressed={item.id === selected} disabled={!!busy && busy !== "load"} onClick={() => choose(item.id)}>
                <strong>{item.name}</strong><small>{tileStatus(row)}</small>
              </button>
            </div>;
          })}
        </div>
      </section>
      <div className="ce-grid tvd-work">
        <form className="ce-card ce-editor" onSubmit={event => { event.preventDefault(); void save(); }}>
          <header className="ce-card-head"><div><p className="ce-kicker tvd-kicker">Nội dung kênh</p><h2>{template.name}</h2></div></header>
          <p className="ce-muted tvd-about">{template.about}</p>
          <fieldset className="ce-fields" disabled={!!busy || !items}>
            <label>Tên trên nhãn vàng<input required maxLength={18} value={form.tag} aria-invalid={!form.tag.trim() || undefined} onChange={event => edit({ tag: event.target.value })}/><small>Tối đa 18 ký tự, hiện ở góc trên màn hình.</small></label>
            <div className="tvd-fields">{template.fields.map(def => <Field key={def.key} def={def} value={form.values[def.key] ?? ""} onChange={value => edit({ values: { ...form.values, [def.key]: value } })}/>)}</div>
            <label>Ghi chú biên tập<textarea rows={3} maxLength={300} value={form.note} onChange={event => edit({ note: event.target.value })}/><small>Chỉ người quản trị thấy, ví dụ việc cần làm trước khi đưa kênh lên tivi.</small></label>
          </fieldset>
          {!!issues.length && <div className="tvd-issues" role="alert"><strong>Cần sửa trước khi lưu</strong><ul>{issues.map(issue => <li key={issue}>{issue}</li>)}</ul></div>}
          <footer className="ce-actions tvd-actions">
            <button className="ce-secondary" type="button" disabled={!!busy || !changed} onClick={() => { setForm(copy(saved)); setNotice(""); }}><Undo2 size={16}/> Bỏ thay đổi</button>
            <button className="ce-secondary" type="button" disabled={!!busy || sameDoc(form, template.defaults)} onClick={() => { setForm(copy(template.defaults)); setNotice("Đã đưa về mẫu gốc. Lưu nháp để giữ."); }}><RotateCcw size={16}/> Về mẫu gốc</button>
            <button className="ce-primary" type="submit" disabled={!!busy || !items || !valid || !changed && !!current?.draft}>{busy === "draft" ? "Đang lưu…" : !changed && !current?.draft ? "Lưu mẫu gốc vào nháp" : "Lưu nháp"}</button>
          </footer>
        </form>
        <aside className="ce-card ce-preview tvd-preview" aria-labelledby="tvd-preview-title">
          <header className="ce-card-head"><div><p className="ce-kicker tvd-kicker">Xem trước</p><h2 id="tvd-preview-title">Trên tivi Xem nhanh</h2></div></header>
          <div className="tvd-stage"><div className="qv-room"><div className="qv-wallarea" data-left="clock"><TvPreview info={info}/></div></div></div>
          {!valid && <p className="ce-muted">Có trường chưa hợp lệ nên đang xem bản đã lưu.</p>}
          <section className="tvd-publish" aria-labelledby="tvd-publish-title" data-live={onTv || undefined}>
            <h3 id="tvd-publish-title">{onTv ? "Đang trên tivi" : live ? "Đã gỡ khỏi tivi" : "Chưa lên tivi"}</h3>
            <p className="ce-muted">{onTv ? `Người dùng đang thấy lần ${live!.revision}, từ ${dateText(live!.publishedAt)}.` : live ? `Gỡ lúc ${dateText(live.publishedAt)}. Có thể đưa lên lại.` : "Lưu nháp, kiểm tra xem trước rồi đưa lên tivi."}</p>
            {onTv && differs && !changed && <p className="ce-muted">Bản nháp khác nội dung đang trên tivi. Đưa lên lại để cập nhật.</p>}
            {changed && <p className="ce-muted">Lưu nháp trước khi đưa lên tivi.</p>}
            {!changed && !current?.draft && !!items && <p className="ce-muted">Chưa có bản nháp: bấm Lưu mẫu gốc vào nháp hoặc sửa rồi lưu.</p>}
            {!!publishIssues.length && !changed && <div className="tvd-todo"><strong>Trước khi đưa lên tivi</strong><ul>{publishIssues.map(issue => <li key={issue}>{issue}</li>)}</ul></div>}
            {!access.mfaReady ? <p className="ce-muted">Xác thực hai bước chưa sẵn sàng trên máy chủ.</p> : access.authenticator !== "enabled" && <div className="tvd-auth">
              <p className="ce-muted">Đưa lên hay gỡ khỏi tivi cần mã 6 chữ số từ ứng dụng xác thực.</p>
              {!setup ? <button className="ce-secondary" type="button" disabled={!!busy} onClick={startSetup}><ShieldCheck size={16}/> Liên kết ứng dụng xác thực</button>
                : <form className="ce-setup" onSubmit={event => { event.preventDefault(); confirmSetup(); }}>
                  {qr && <img className="ce-qr" src={qr} alt="QR liên kết ứng dụng xác thực" width={168} height={168}/>}
                  <div className="ce-fields"><p>Quét mã hoặc nhập khoá: <code>{setup.setupKey}</code>. Hết hạn lúc {dateText(setup.expiresAt)}.</p>
                    <label>Mã 6 chữ số<input inputMode="numeric" autoComplete="one-time-code" maxLength={6} value={otp} onChange={event => setOtp(event.target.value.replace(/\D/g, ""))}/></label>
                    <button className="ce-primary" disabled={!!busy || !/^\d{6}$/.test(otp)}>{busy === "confirm" ? "Đang xác nhận…" : "Xác nhận liên kết"}</button></div>
                </form>}
            </div>}
            <div className="ce-actions tvd-publish-actions">
              {onTv && <button className="ce-secondary" type="button" disabled={!!busy || !ready} onClick={() => openOperation("unpublish")}><MonitorOff size={16}/> Gỡ khỏi tivi</button>}
              <button className="ce-primary" type="button" disabled={!canPublish} onClick={() => openOperation("publish")}><MonitorUp size={16}/> {onTv ? "Cập nhật trên tivi" : "Đưa lên tivi"}</button>
            </div>
            {!!current?.history.length && <ul className="tvd-history" aria-label="Các lần gần đây">{current.history.map(row => <li key={row.revision}><span>{row.visible ? "Đưa lên tivi" : "Gỡ khỏi tivi"}, lần {row.revision}</span><small>{dateText(row.publishedAt)}</small></li>)}</ul>}
          </section>
          <dl className="tvd-facts">
            <div><dt>Dữ liệu khi lên tivi</dt><dd>{template.data}</dd></div>
            {source && <div><dt>Nguồn số liệu</dt><dd>{source}</dd></div>}
            {shown.note && <div><dt>Ghi chú</dt><dd>{shown.note}</dd></div>}
          </dl>
        </aside>
      </div>
    </>}
  </div>
  {operation && !locked && <div className="ce-overlay"><form ref={dialog} className="ce-card ce-dialog" role="dialog" aria-modal="true" aria-labelledby="tvd-op-title" onSubmit={event => { event.preventDefault(); confirmOperation(); }}>
    <header className="ce-card-head"><h2 id="tvd-op-title">{operation === "publish" ? (onTv ? "Cập nhật kênh trên tivi?" : "Đưa kênh lên tivi?") : "Gỡ kênh khỏi tivi?"}</h2>
      <button className="ce-icon" type="button" aria-label="Đóng" disabled={!!busy} onClick={() => setOperation(null)}><X size={18}/></button></header>
    <p>{operation === "publish" ? `Kênh ${template.name} với bản nháp ${current?.draft?.revision ?? ""} sẽ hiện trên tivi ở Xem nhanh của mọi người dùng khi họ mở lại Xem nhanh.` : `Kênh ${template.name} sẽ không còn trên tivi của người dùng. Bản nháp vẫn được giữ để đưa lên lại.`}</p>
    {operation === "publish" && <label className="cms-review-check"><input type="checkbox" checked={reviewed} onChange={event => setReviewed(event.target.checked)}/>Tôi đã kiểm tra nội dung, xem trước và nguồn số liệu.</label>}
    {error && <p className="ce-banner ce-error" role="alert">{error}</p>}
    <label className="ce-fields">Mã xác thực 6 chữ số<input autoFocus inputMode="numeric" autoComplete="one-time-code" maxLength={6} value={otp} onChange={event => setOtp(event.target.value.replace(/\D/g, ""))}/></label>
    <footer className="ce-actions"><button type="button" className="ce-secondary" disabled={!!busy} onClick={() => setOperation(null)}>Quay lại</button>
      <button className="ce-primary" disabled={!!busy || !/^\d{6}$/.test(otp) || operation === "publish" && !reviewed}>{busy ? "Đang xử lý…" : operation === "publish" ? "Đưa lên tivi" : "Gỡ khỏi tivi"}</button></footer>
  </form></div>}
  </main>;
}
