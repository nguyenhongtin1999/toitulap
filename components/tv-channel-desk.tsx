"use client";
// Mục Kênh tivi ở trang Quản trị nội dung: sáu kênh đã thiết kế cho tivi ở Xem nhanh nhưng chưa lên tivi của người dùng.
// Chọn kênh, chỉnh các trường nội dung, xem trước đúng như trên tivi trong app và lưu nháp vào kho để dùng lại khi đưa lên tivi.
import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { ArrowLeft, ChevronRight, LockKeyhole, RefreshCw, RotateCcw, ShieldCheck, Tv, Undo2 } from "lucide-react";
import { TV_CMS_ADMIN, TV_CMS_SKIES, TV_CMS_TEMPLATES, parseTvCmsDoc, tvCmsFieldOk, tvCmsIssues, tvCmsTemplate, type TvCmsDoc, type TvCmsField, type TvCmsId, type TvCmsItem } from "../lib/tv-channel-cms";
import { tvCmsPreview } from "../lib/tv-channel-preview";
import { TV_FLAGS } from "../lib/tv-shows";
import type { ReportEditGuard } from "../lib/editorial-overview";
import { editorialFetch, EDITORIAL_APP_HOME, EDITORIAL_SIGN_IN_HINT } from "../lib/editorial-session";
import { InfoScreen } from "./quick-tv-shows";
import { TvPreview } from "./quick-wall";
import { dateText } from "./editorial-release-overview";
import "../app/today-view.css";

class DeskError extends Error {
  readonly status: number;
  constructor(status: number, message: string) { super(message); this.status = status; }
}
async function api<T>(path: string, body?: unknown): Promise<T> {
  const response = await editorialFetch(path, {
    method: body === undefined ? "GET" : "POST", credentials: "same-origin", cache: "no-store", redirect: "error",
    headers: body === undefined ? undefined : { "X-TTL-Editorial": "1", "Content-Type": "application/json" },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const data = response.headers.get("Content-Type")?.includes("application/json") ? await response.json() : null;
  if (!response.ok || !data) throw new DeskError(response.status, data?.error ?? "Chưa kết nối được với kho nội dung.");
  return data as T;
}
const copy = (doc: TvCmsDoc): TvCmsDoc => ({ tag: doc.tag, values: { ...doc.values }, note: doc.note });
/** So hai bản nội dung theo từng trường, không phụ thuộc thứ tự khoá. */
const sameDoc = (a: TvCmsDoc, b: TvCmsDoc) => a.tag === b.tag && a.note === b.note &&
  Object.keys({ ...a.values, ...b.values }).every(key => (a.values[key] ?? "") === (b.values[key] ?? ""));
const todayInVietnam = () => new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Ho_Chi_Minh", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date());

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
  const [form, setForm] = useState<TvCmsDoc>(() => copy(tvCmsTemplate("air").defaults));
  const [busy, setBusy] = useState("load"), [error, setError] = useState(""), [notice, setNotice] = useState(""), [locked, setLocked] = useState(false);
  const mounted = useRef(true), chosen = useRef<TvCmsId>("air"), today = todayInVietnam();
  const template = tvCmsTemplate(selected), current = items?.find(item => item.id === selected);
  const saved = current?.draft?.document ?? template.defaults;
  const valid = parseTvCmsDoc(selected, form), changed = !sameDoc(form, saved), issues = valid ? [] : tvCmsIssues(selected, form);
  // Có trường chưa hợp lệ thì xem trước bản đã lưu gần nhất.
  const shown = valid ?? saved;
  const failure = useCallback((cause: unknown) => {
    if (cause instanceof DeskError && (cause.status === 401 || cause.status === 403)) setLocked(true);
    setError(cause instanceof Error ? cause.message : "Chưa thực hiện được. Hãy thử lại.");
  }, []);
  // Lần đầu mở: tải kho kênh và đưa bản nháp (hoặc mẫu gốc) của kênh đang chọn vào biểu mẫu. Nút Làm mới chỉ tải lại kho, giữ phần đang nhập.
  const fetchItems = useCallback((keepForm: boolean) => api<{ items: TvCmsItem[] }>(TV_CMS_ADMIN).then(data => {
    if (!mounted.current) return;
    setItems(data.items); setLocked(false);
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

  function choose(id: TvCmsId) {
    if (id === selected || busy && busy !== "load") return;
    if (changed && !window.confirm("Kênh đang chỉnh còn thay đổi chưa lưu. Bỏ thay đổi để mở kênh khác?")) return;
    const item = items?.find(row => row.id === id);
    chosen.current = id; setSelected(id); setForm(copy(item?.draft?.document ?? tvCmsTemplate(id).defaults)); setNotice(""); setError("");
  }
  function edit(next: Partial<TvCmsDoc>) { setForm(doc => ({ ...doc, ...next })); setNotice(""); }
  async function save() {
    if (!valid || busy) return;
    setBusy("draft"); setError(""); setNotice("");
    try {
      const item = await api<TvCmsItem>(TV_CMS_ADMIN + "/" + selected + "/draft", { document: valid, expectedDraftRevision: current?.draft?.revision ?? 0 });
      if (!mounted.current) return;
      setItems(rows => rows?.map(row => row.id === item.id ? item : row) ?? rows);
      if (item.draft) setForm(copy(item.draft.document));
      setNotice("Đã lưu nháp. Kênh vẫn chưa lên tivi của người dùng.");
    } catch (cause) { if (mounted.current) failure(cause); }
    finally { if (mounted.current) setBusy(""); }
  }

  const info = tvCmsPreview(selected, shown, today), source = shown.values.source;
  return <main className="ce-admin tvd"><div className="ce-wrap">
    <header className="ce-top"><a className="ce-back" href={EDITORIAL_APP_HOME}><ArrowLeft size={18}/> Về Tôi Tự Lập</a><span className="ce-private"><LockKeyhole size={14}/> Quản trị riêng</span></header>
    <section className="ce-heading"><p className="ce-kicker tvd-kicker"><Tv size={16}/> Tôi Tự Lập <ChevronRight size={14}/> Kênh tivi</p><h1>Quản trị nội dung</h1>
      <p>Các kênh đã thiết kế cho tivi ở Xem nhanh, chưa lên tivi của người dùng. Chỉnh nội dung, xem trước và lưu nháp để dùng lại.</p></section>
    {navigation}
    {error && <p className="ce-banner ce-error" role="alert">{error}</p>}
    {notice && <p className="ce-banner ce-success" role="status">{notice}</p>}
    {locked ? <section className="ce-card ce-entry"><ShieldCheck size={30}/><h2>Chỉ dành cho người quản trị</h2><p>{EDITORIAL_SIGN_IN_HINT}</p><a className="ce-primary" target="_top" href={EDITORIAL_APP_HOME}>Mở ứng dụng để đăng nhập</a></section> : <>
      <section className="ce-card tvd-shelf" aria-labelledby="tvd-shelf-title">
        <header className="ce-card-head"><div><p className="ce-kicker tvd-kicker">Kho kênh</p><h2 id="tvd-shelf-title">Kênh chưa lên tivi</h2></div>
          <button className="ce-secondary" type="button" disabled={!!busy} onClick={refresh}><RefreshCw size={15}/> Làm mới</button></header>
        <div className="tvd-grid" role="group" aria-label="Chọn kênh để chỉnh">
          {TV_CMS_TEMPLATES.map(item => {
            const stored = items?.find(row => row.id === item.id)?.draft, doc = item.id === selected ? shown : stored?.document ?? item.defaults;
            return <div className="tvd-tile" key={item.id} data-current={item.id === selected || undefined}>
              <div className="tvd-mini" aria-hidden="true" inert><InfoScreen info={tvCmsPreview(item.id, doc, today)}/></div>
              <button type="button" aria-pressed={item.id === selected} disabled={!!busy && busy !== "load"} onClick={() => choose(item.id)}>
                <strong>{item.name}</strong><small>{!items ? "Đang tải…" : stored ? `Bản nháp ${stored.revision}, ${dateText(stored.updatedAt)}` : "Mẫu gốc, chưa sửa"}</small>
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
          <dl className="tvd-facts">
            <div><dt>Trạng thái</dt><dd>Chưa lên tivi của người dùng</dd></div>
            <div><dt>Dữ liệu khi lên tivi</dt><dd>{template.data}</dd></div>
            {source && <div><dt>Nguồn số liệu</dt><dd>{source}</dd></div>}
            {shown.note && <div><dt>Ghi chú</dt><dd>{shown.note}</dd></div>}
          </dl>
        </aside>
      </div>
    </>}
  </div></main>;
}
