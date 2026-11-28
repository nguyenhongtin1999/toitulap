"use client";

import { useCallback, useEffect, useRef, useState, type ChangeEvent, type FormEvent, type ReactNode } from "react";
import { ArrowLeft, ArrowUpRight, BookOpen, ChevronRight, CircleCheck, Clock3, FileText, FlaskConical, ImagePlus, LayoutGrid, LockKeyhole, Moon, RotateCcw, Search, ShieldCheck, Smartphone, Sun, WashingMachine, X } from "lucide-react";
import {
  EDITORIAL_IMAGE_MAX, EDITORIAL_IMAGE_TYPES, EDITORIAL_LIMITS, LAUNDRY_EDITORIAL_CARDS,
  cardImagePath, editorialImagePath, parseCardEntry, type EditorialAdmin, type EditorialCard, type EditorialEntry,
  type LaundryEditorialEntries, type LaundryEditorialEntry, type LaundryEditorialId, type LaundryEditorialNativeStatus,
} from "../lib/laundry-editorial";
import { editorialEntryDifferences, nativeReleaseRelation } from "../lib/editorial-release-review";
import type { EditorialRef, ReportEditGuard } from "../lib/editorial-overview";
import { EDITORIAL_AREA_LABELS, editorialCardsFor } from "../lib/editorial-directory";
import { laundrySuggestions } from "../lib/laundry-search";
import { dateText, EditorialChangeReview, EditorialReleaseOverview, reviewFieldLabel, versionLabel } from "./editorial-release-overview";
import { EditorialCatalogPicker, initialCatalogView, type EditorialCatalogView } from "./editorial-catalog-picker";
import { useEditorialCatalog, type EditorialCatalogRead } from "./use-editorial-catalog";
import {GuideCmsStudio} from "./guide-cms-studio";
import {CmsCardDelivery} from "./cms-card-delivery";
import {guideArea} from "../lib/guide-cms";
import { editorialFetch, EDITORIAL_APP_HOME, EDITORIAL_SIGN_IN_HINT } from "../lib/editorial-session";

type EditorForm = { label: string; hint: string; keywords: string; position: number; imageId: string | null };
type Setup = { setupKey: string; uri: string; expiresAt: number };
type Operation = { kind: "publish" } | { kind: "restore"; revision: number; label: string } | { kind: "native" };
type RequestOptions = { json: object } | { file: Blob };
const cardIcons = { rescue: WashingMachine, dose: FlaskConical, urgent: Clock3, tissue: FileText };
class ApiError extends Error {
  status: number;
  constructor(status: number, message: string) { super(message); this.status = status; }
}

const toForm = (entry: EditorialEntry): EditorForm => ({ ...entry, keywords: entry.keywords.join(", ") });
const normalizeForm = (form: EditorForm, card: EditorialCard) => parseCardEntry({
  ...form, id: card.id, keywords: form.keywords.split(",").map(s => s.trim()).filter(Boolean),
}, card);

async function requestCard<T>(base: string, suffix = "", options?: RequestOptions, signal?: AbortSignal): Promise<T> {
  const isUpload = options && "file" in options;
  const res = await editorialFetch(base + suffix, {
    method: options ? "POST" : "GET",
    cache: "no-store",
    credentials: "same-origin",
    signal,
    headers: options ? { "X-TTL-Editorial": "1", "Content-Type": isUpload ? options.file.type : "application/json" } : undefined,
    body: options ? isUpload ? options.file : JSON.stringify(options.json) : undefined,
  });
  const data = res.headers.get("Content-Type")?.includes("application/json") ? await res.json() : null;
  if (!res.ok || !data) throw new ApiError(res.status, data?.error || "Chưa kết nối được với trang quản trị. Hãy thử lại.");
  return data as T;
}

async function preparePicture(file: File): Promise<Blob> {
  if (!EDITORIAL_IMAGE_TYPES.some(type => type === file.type) || file.size > 12 * 1024 * 1024) {
    throw new Error("Chọn ảnh PNG, JPG hoặc WebP dưới 12 MB.");
  }
  const url = URL.createObjectURL(file);
  try {
    const img = new Image();
    img.src = url;
    await img.decode();
    if (!img.naturalWidth || !img.naturalHeight) throw new Error("Không mở được ảnh này.");
    const scale = Math.min(1, 360 / Math.max(img.naturalWidth, img.naturalHeight));
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(img.naturalWidth * scale));
    canvas.height = Math.max(1, Math.round(img.naturalHeight * scale));
    const context = canvas.getContext("2d");
    if (!context) throw new Error("Trình duyệt chưa hỗ trợ xử lý ảnh.");
    context.drawImage(img, 0, 0, canvas.width, canvas.height);
    const blob = await new Promise<Blob | null>(resolve => canvas.toBlob(resolve, "image/webp", 0.84));
    if (!blob || blob.size > EDITORIAL_IMAGE_MAX) throw new Error("Ảnh sau khi thu nhỏ vẫn quá lớn. Hãy chọn ảnh khác.");
    return blob;
  } finally { URL.revokeObjectURL(url); }
}

function PhonePreview({ card, editing, web, related, valid }: {
  card: EditorialCard; editing: LaundryEditorialEntry; web: LaundryEditorialEntry; related?: LaundryEditorialEntries; valid: boolean;
}) {
  const [dark, setDark] = useState(false);
  const [mode, setMode] = useState<"editing" | "web">("editing");
  const rail = useRef<HTMLDivElement | null>(null);
  const entry = mode === "web" ? web : editing;
  const suggestions = laundrySuggestions(entry, related);
  const position = suggestions.findIndex(item => item.id === entry.id) + 1;
  function revealCard() {
    const row = rail.current, tile = row?.querySelector('[data-current="true"]');
    if (!row || !tile) return;
    row.scrollTo({ left: row.scrollLeft + tile.getBoundingClientRect().left - row.getBoundingClientRect().left,
      behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
  }
  return <section className="ce-card ce-preview" aria-labelledby="ce-preview">
    <header className="ce-card-head">
      <div><p className="ce-kicker"><Smartphone size={15}/> XEM TRƯỚC</p><h2 id="ce-preview">Trên điện thoại</h2></div>
      <button className="ce-icon" type="button" onClick={() => setDark(!dark)} aria-pressed={dark} aria-label="Xem ở chế độ tối">{dark ? <Sun size={18}/> : <Moon size={18}/>}</button>
    </header>
    <div className="ce-preview-modes" role="group" aria-label="Chọn nội dung xem trước">
      <button type="button" aria-pressed={mode === "editing"} onClick={() => setMode("editing")}>Đang chỉnh</button>
      <button type="button" aria-pressed={mode === "web"} onClick={() => setMode("web")}>Bản web</button>
    </div>
    <div className="ce-phone" data-dark={dark}>
      <div className="ce-phone-bar"><div>TÔI TỰ LẬP</div><span>Giặt đồ</span></div>
      <div className="ce-phone-content">
        <strong>Bạn đang cần làm gì?</strong>
        <div className="ce-phone-search"><Search size={16}/> Tìm món đồ hoặc tình huống…</div>
        <div className="ce-phone-section"><b>Gợi ý nhanh</b><button type="button" onClick={revealCard}>Đến thẻ <ChevronRight size={13}/></button></div>
        <div className="ce-phone-rail" ref={rail} tabIndex={0} aria-label="Các thẻ gợi ý trong bản xem trước">
          {suggestions.map(item => {
            const Icon = item.editorialId ? cardIcons[item.editorialId] : WashingMachine;
            return <div className="ce-phone-tile" key={item.id} data-current={item.id === entry.id}>
              <span>{item.imageId && item.editorialId ? <img src={editorialImagePath(item.imageId, true, item.editorialId)} alt=""/> : <Icon size={15}/>}</span>
              <b>{item.label}</b><ChevronRight size={13}/>
            </div>;
          })}
        </div>
      </div>
    </div>
    <p className="ce-muted">{mode === "editing" && !valid
      ? "Đang xem phần hợp lệ gần nhất. Kiểm tra lại các trường đang nhập."
      : position === entry.position + 1 ? "Thẻ xuất hiện ở vị trí " + position + " khi người dùng mở gợi ý nhanh."
        : "Vị trí thực tế: " + position + ", sau khi xếp cùng các thẻ đang hiện trên web."}</p>
    <EditorialChangeReview card={card} web={web} editing={valid ? editing : null}/>
  </section>;
}

function CatalogPreview({ card, editing, web, valid }: { card: EditorialCard; editing: EditorialEntry; web: EditorialEntry; valid: boolean }) {
  const [mode, setMode] = useState<"editing" | "web">("editing");
  const entry = mode === "web" ? web : editing;
  const Icon = card.area === "apps" ? LayoutGrid : BookOpen;
  return <section className="ce-card ce-preview" aria-labelledby="ce-preview">
    <header className="ce-card-head"><div><p className="ce-kicker"><Smartphone size={15}/> XEM TRƯỚC</p><h2 id="ce-preview">Thẻ hiển thị</h2></div></header>
    <div className="ce-preview-modes" role="group" aria-label="Chọn nội dung xem trước">
      <button type="button" aria-pressed={mode === "editing"} onClick={() => setMode("editing")}>Đang chỉnh</button>
      <button type="button" aria-pressed={mode === "web"} onClick={() => setMode("web")}>Bản web</button>
    </div>
    <div className="ce-catalog-preview">
      <span className="ce-kicker">{EDITORIAL_AREA_LABELS[card.area]} · {card.group}</span>
      <div className="ce-catalog-preview-tile">
        <span className="ce-picture">{entry.imageId ? <img src={cardImagePath(card, entry.imageId, true)} alt=""/> : <Icon size={25}/>}</span>
        <span><strong>{entry.label}</strong><small>{entry.hint || card.bundled.entry.hint}</small></span>
        <ChevronRight size={15} aria-hidden="true"/>
      </div>
      <small>Vị trí mong muốn trong nhóm: {entry.position + 1}/{card.positionCount}</small>
    </div>
    {mode === "editing" && !valid && <p className="ce-muted">Đang xem bản hợp lệ gần nhất. Kiểm tra lại các trường đang nhập.</p>}
    <EditorialChangeReview card={card} web={web} editing={valid ? editing : null}/>
  </section>;
}

export function EditorialStudio({ initialTarget, navigation, reportEditGuard }: {
  initialTarget?: EditorialRef; navigation?: ReactNode; reportEditGuard?: ReportEditGuard;
} = {}) {
  const [card, setCard] = useState<EditorialCard>(() => initialTarget && !guideArea(initialTarget.area)
    ? editorialCardsFor(initialTarget.area).find(item => item.id === initialTarget.id) ?? LAUNDRY_EDITORIAL_CARDS[0] : LAUNDRY_EDITORIAL_CARDS[0]);
  const [catalog, setCatalog] = useState<EditorialCatalogView>(() => initialTarget ? {
    ...initialCatalogView, area: initialTarget.area, guideArea: guideArea(initialTarget.area) ? initialTarget.area : initialCatalogView.guideArea,
  } : initialCatalogView);
  const { activity, refresh } = useEditorialCatalog(catalog.area);
  const guides=guideArea(catalog.area),[visited,setVisited]=useState(false);
  useEffect(()=>{if(guides)setVisited(true);},[guides]);
  return <><div hidden={guides} inert={guides}><EditorialCardStudio key={card.id} card={card} catalog={catalog} setCatalog={setCatalog} select={setCard} activity={activity} refreshCatalog={refresh} navigation={navigation} reportEditGuard={reportEditGuard}/></div>
    <div hidden={!guides} inert={!guides}>{(guides||visited)&&<GuideCmsStudio area={catalog.guideArea} initialId={initialTarget?.id} navigation={navigation} reportEditGuard={reportEditGuard} onArea={area=>setCatalog({...catalog,area,guideArea:area,query:"",group:"",status:"all"})} onLegacy={area=>setCatalog({...catalog,area,query:"",group:"",status:"all"})}/>}</div></>;
}

function EditorialCardStudio({ card, catalog, setCatalog, select, activity, refreshCatalog, navigation, reportEditGuard }: {
  card: EditorialCard; catalog: EditorialCatalogView; setCatalog: (view: EditorialCatalogView) => void; select: (card: EditorialCard) => void;
  activity: EditorialCatalogRead; refreshCatalog: () => void; navigation?: ReactNode; reportEditGuard?: ReportEditGuard;
}) {
  const CardIcon = card.area === "laundry" ? cardIcons[card.id as LaundryEditorialId] : card.area === "apps" ? LayoutGrid : BookOpen;
  const surface = EDITORIAL_AREA_LABELS[card.area];
  const [state, setState] = useState<EditorialAdmin | null>(null);
  const [form, setForm] = useState<EditorForm>(toForm(card.bundled.entry));
  const [busy, setBusy] = useState("load");
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  const [locked, setLocked] = useState(0);
  const denied = locked || activity.locked || 0;
  const [setup, setSetup] = useState<Setup | null>(null);
  const [qr, setQr] = useState("");
  const [operation, setOperation] = useState<Operation | null>(null);
  const [otp, setOtp] = useState("");
  const [nativeStatus, setNativeStatus] = useState<LaundryEditorialNativeStatus | null>(null);
  const [checkingNative, setCheckingNative] = useState(false);
  const [switchTo, setSwitchTo] = useState<EditorialCard | null>(null);
  const nativeCheck = useRef<AbortController | null>(null);
  const savedEntry = state?.draft?.entry || state?.live.entry || card.bundled.entry;
  const entry = normalizeForm(form, card);
  const changed = !entry || editorialEntryDifferences(savedEntry, entry).length > 0;
  const guardDirty = !!state && !denied && changed;
  const guardBusy = !!busy || !denied && (!!operation || !!setup);
  useEffect(() => {
    reportEditGuard?.("card", { dirty: guardDirty, busy: guardBusy });
    return () => reportEditGuard?.("card", null);
  }, [guardDirty, guardBusy, reportEditGuard]);
  useEffect(() => {
    if (!guardDirty) return;
    const warn = (e: BeforeUnloadEvent) => { e.preventDefault(); e.returnValue = ""; };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [guardDirty]);
  const draftChanges = state?.draft ? editorialEntryDifferences(state.live.entry, state.draft.entry) : [];
  const nativeConfigured = state?.nativeConfigured ?? false;
  const visibleNative = !checkingNative && nativeStatus?.state === "ready" && state &&
    nativeReleaseRelation(state.live, nativeStatus.snapshot) !== "different" ? nativeStatus.snapshot : null;
  const request = <T,>(suffix = "", options?: RequestOptions) => requestCard<T>(card.adminPath, suffix, options);
  const refreshNative = useCallback(async () => {
    nativeCheck.current?.abort();
    const attempt = new AbortController();
    nativeCheck.current = attempt;
    setCheckingNative(true);
    const timeout = window.setTimeout(() => attempt.abort(), 8500);
    try {
      const next = await requestCard<LaundryEditorialNativeStatus>(card.adminPath, "/native-status", undefined, attempt.signal);
      if (nativeCheck.current === attempt) setNativeStatus(next);
    } catch (cause) {
      if (nativeCheck.current === attempt) {
        if (cause instanceof ApiError && [401, 403].includes(cause.status)) setLocked(cause.status);
        setNativeStatus({ state: "unavailable" });
      }
    } finally {
      window.clearTimeout(timeout);
      if (nativeCheck.current === attempt) { nativeCheck.current = null; setCheckingNative(false); }
    }
  }, [card.adminPath]);

  function update(next: EditorialAdmin, replaceForm: boolean) {
    setState(next);
    if (replaceForm) setForm(toForm(next.draft?.entry || next.live.entry));
  }
  async function run(name: string, action: () => Promise<void>) {
    setBusy(name); setNotice(""); setError("");
    try {
      await action();
      if (["draft", "publish", "restore"].includes(name)) refreshCatalog();
    }
    catch (cause) {
      if (cause instanceof ApiError && (cause.status === 401 || (cause.status === 403 && name === "load"))) setLocked(cause.status);
      setError(cause instanceof Error ? cause.message : "Chưa thực hiện được. Hãy thử lại.");
    } finally { setBusy(""); }
  }
  async function reload() {
    await run("load", async () => { update(await request<EditorialAdmin>(), true); setLocked(0); });
  }
  useEffect(() => { void reload(); }, []);
  useEffect(() => {
    if (!nativeConfigured || denied) return;
    void refreshNative();
    return () => {
      const attempt = nativeCheck.current;
      nativeCheck.current = null;
      attempt?.abort();
    };
  }, [nativeConfigured, denied, refreshNative]);
  useEffect(() => {
    if (!setup) return;
    let active = true;
    void import("qrcode").then(module => module.default.toDataURL(setup.uri, { width: 208, margin: 2 })).then(data => {
      if (active) setQr(data);
    }).catch(() => undefined);
    return () => { active = false; };
  }, [setup]);

  function field<K extends keyof EditorForm>(name: K, value: EditorForm[K]) {
    setForm(prev => ({ ...prev, [name]: value }));
  }
  function persistDraft(nextCard?: EditorialCard) {
    if (!state || !entry || busy) return;
    void run("draft", async () => {
      const next = await request<EditorialAdmin>("/draft", { json: { entry, expectedDraftRevision: state.draft?.revision ?? 0 } });
      update(next, true);
      if (nextCard) { select(nextCard); return; }
      setNotice("Đã lưu nháp. Người dùng vẫn thấy bản đang hiển thị.");
    });
  }
  function selectCard(next: EditorialCard) {
    if (next.id === card.id) { setSwitchTo(null); return; }
    if (changed) setSwitchTo(next);
    else select(next);
  }
  function upload(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file || busy) return;
    void run("image", async () => {
      const picture = await preparePicture(file);
      const result = await request<{ imageId: string }>("/images", { file: picture });
      field("imageId", result.imageId);
      setNotice("Ảnh đã sẵn sàng. Bấm Lưu nháp để giữ thay đổi.");
    });
  }
  function startSetup() {
    setQr(""); setOtp("");
    void run("setup", async () => { setSetup(await request<Setup>("/authenticator/setup", { json: {} })); });
  }
  function confirmSetup(event: FormEvent) {
    event.preventDefault();
    void run("confirm", async () => {
      update(await request<EditorialAdmin>("/authenticator/confirm", { json: { code: otp } }), false);
      setSetup(null); setQr(""); setOtp("");
      setNotice("Đã bật xác thực hai bước. Dùng mã mới khi xuất bản hoặc khôi phục.");
    });
  }
  function confirmOperation(event: FormEvent) {
    event.preventDefault();
    if (!operation || !state || busy || !/^\d{6}$/.test(otp)) return;
    void run(operation.kind, async () => {
      const action = operation.kind;
      const json = action === "publish"
        ? { code: otp, expectedLiveRevision: state.live.revision, expectedDraftRevision: state.draft?.revision ?? 0 }
        : { code: otp, expectedLiveRevision: state.live.revision, ...(operation.kind === "restore" ? { targetRevision: operation.revision } : {}) };
      try {
        const next = await request<EditorialAdmin>("/" + action, { json });
        update(next, false);
        setOperation(null);
        setNotice(action === "native"
          ? "Kho bản cài đã nhận " + versionLabel(next.nativeSentRevision ?? state.live.revision).toLowerCase() + "."
          : action === "publish" ? "Đã xuất bản " + versionLabel(next.live.revision).toLowerCase() + " trên web." : "Đã đưa nội dung cũ trở lại trên web. Bản nháp vẫn được giữ.");
      } finally {
        setOtp("");
        if (action === "native") void refreshNative();
      }
    });
  }
  const signIn = EDITORIAL_APP_HOME;
  const authReady = state?.authenticator === "enabled";
  const validOtp = /^\d{6}$/.test(otp);

  return <main className="ce-admin">
    <div className="ce-wrap" inert={!!operation && !denied}>
      <header className="ce-top">
        <a href="/" className="ce-back"><ArrowLeft size={18}/> Về Tôi Tự Lập</a>
        <span className="ce-private"><LockKeyhole size={14}/> Quản trị riêng</span>
      </header>
      <section className="ce-heading">
        <div><p className="ce-kicker"><LayoutGrid size={16}/> TÔI TỰ LẬP <ChevronRight size={13}/> BIÊN TẬP</p>
          <h1>Quản trị nội dung</h1><p>Soạn, xem trước và xuất bản nội dung theo từng khu vực trong ứng dụng.</p></div>
      </section>
      {navigation}
      {error && <div className="ce-banner ce-error" role="alert">{error}</div>}
      {notice && <div className="ce-banner ce-success" role="status"><CircleCheck size={18}/>{notice}</div>}
      {!state || denied ? <section className="ce-card ce-entry">
        <ShieldCheck size={32}/><h2>{busy ? "Đang kiểm tra quyền…" : denied ? "Chỉ dành cho người quản trị" : "Chưa mở được kho nội dung"}</h2>
        <p>{denied ? EDITORIAL_SIGN_IN_HINT : "Bạn có thể thử tải lại trang."}</p>
        {!busy && (denied ? <a className="ce-primary" href={signIn} target="_top">Mở ứng dụng để đăng nhập<ArrowUpRight size={16}/></a> : <button className="ce-primary" onClick={() => void reload()}>Thử lại</button>)}
      </section> : <>
        <section className="ce-card ce-catalog" aria-labelledby="ce-catalog-title">
          <header className="ce-card-head"><div><p className="ce-kicker">DANH MỤC</p><h2 id="ce-catalog-title">Chọn thẻ để biên tập</h2></div></header>
          <EditorialCatalogPicker view={catalog} current={card} disabled={!!busy || !!setup} onView={setCatalog} onSelect={selectCard}
            activity={activity} onRefresh={refreshCatalog}/>
          {switchTo && <div className="ce-switch">
            <p role="status">Bạn có thay đổi chưa lưu. Bạn có thể lưu trước khi chuyển sang <strong>{switchTo.bundled.entry.label}</strong>.</p>
            <div><button className="ce-primary" type="button" disabled={!entry || !!busy} onClick={() => persistDraft(switchTo)}>Lưu nháp và chuyển</button>
              <button className="ce-secondary" type="button" disabled={!!busy} onClick={() => setSwitchTo(null)}>Ở lại</button>
              <button className="ce-secondary ce-discard" type="button" disabled={!!busy} onClick={() => select(switchTo)}>Bỏ thay đổi và chuyển</button></div>
          </div>}
        </section>
        <EditorialReleaseOverview studio={state} unsaved={changed} native={nativeStatus} supportsNative={card.native} surface={surface} checking={checkingNative} busy={!!busy}
          onCheck={() => void refreshNative()} onSend={() => { setOtp(""); setOperation({ kind: "native" }); }}/>
        <div className="ce-grid">
          <form className="ce-card ce-editor" onSubmit={event => { event.preventDefault(); persistDraft(); }}>
            <header className="ce-card-head">
              <div><p className="ce-kicker">{surface} · {card.bundled.entry.label}</p><h2>Bản nháp</h2></div>
              <span className="ce-tag">{changed ? "Chưa lưu thay đổi" : state.draft ? "Đã lưu nháp" : "Chưa có bản nháp"}</span>
            </header>
            <fieldset disabled={!!busy} className="ce-fields">
              <label>{reviewFieldLabel(card, "label")}<input value={form.label} maxLength={card.labelLimit} required onChange={e => field("label", e.target.value)}/></label>
              <label>{card.area === "laundry" ? "Mô tả trong kết quả tìm kiếm" : "Mô tả thẻ"}<input value={form.hint} maxLength={EDITORIAL_LIMITS.hint} onChange={e => field("hint", e.target.value)} placeholder="Dùng mô tả có sẵn nếu để trống"/></label>
              <label>Từ khóa bổ sung<input value={form.keywords} maxLength={EDITORIAL_LIMITS.keywords * (EDITORIAL_LIMITS.keyword + 2)} onChange={e => field("keywords", e.target.value)} placeholder="Nhập cách gọi người dùng thường tìm"/><small>Tối đa 6 cụm, cách nhau bằng dấu phẩy. Từ khóa cũ vẫn hoạt động.</small></label>
              <label>{reviewFieldLabel(card, "position")}<select value={form.position} onChange={e => field("position", Number(e.target.value))}>{Array.from({ length: card.positionCount }, (_, i) => <option value={i} key={i}>Vị trí {i + 1}</option>)}</select></label>
              {card.imageAllowed ? <div className="ce-upload">
                <span className="ce-picture">{form.imageId ? <img src={cardImagePath(card, form.imageId, true)} alt="Ảnh minh họa của thẻ"/> : <CardIcon size={23}/>}</span>
                <div><strong>Ảnh minh họa</strong><small>PNG, JPG hoặc WebP</small></div>
                <label className="ce-secondary ce-file"><ImagePlus size={16}/> Chọn ảnh<input type="file" accept={EDITORIAL_IMAGE_TYPES.join(",")} onChange={upload}/></label>
                {form.imageId && <button className="ce-icon" type="button" aria-label="Dùng lại biểu tượng mặc định" onClick={() => field("imageId", null)}><X size={18}/></button>}
              </div> : <p className="ce-muted">Thư viện dùng biểu tượng gốc của mini app.</p>}
            </fieldset>
            <footer className="ce-actions">
              <button className="ce-secondary" type="submit" disabled={!entry || !!busy || (!changed && !!state.draft)}>{busy === "draft" ? "Đang lưu…" : "Lưu nháp"}</button>
              <button className="ce-primary" type="button" disabled={!!busy || !authReady || changed || !draftChanges.length} onClick={() => { setOtp(""); setOperation({ kind: "publish" }); }}>Xuất bản trên web <ArrowUpRight size={17}/></button>
            </footer>
            {!entry && <p className="ce-muted">Kiểm tra lại tiêu đề và từ khóa trước khi lưu.</p>}
            {!authReady && <p className="ce-muted">Liên kết ứng dụng xác thực bên dưới để xuất bản.</p>}
          </form>
          {card.area === "laundry" ? <PhonePreview card={card} editing={(entry || savedEntry) as LaundryEditorialEntry} web={state.live.entry as LaundryEditorialEntry} related={state.relatedEntries} valid={!!entry}/>
            : <CatalogPreview card={card} editing={entry || savedEntry} web={state.live.entry} valid={!!entry}/>}
        </div>
        {!card.native&&<CmsCardDelivery key={card.id} card={card} revision={state.live.revision} authReady={authReady} onLock={()=>setLocked(403)}/>}
        <section className="ce-card ce-auth" aria-labelledby="ce-auth-title">
          <header className="ce-card-head"><div><p className="ce-kicker"><ShieldCheck size={16}/> BẢO VỆ XUẤT BẢN</p><h2 id="ce-auth-title">Xác thực hai bước</h2></div><span className="ce-tag">{authReady ? "Đã bật" : "Chưa liên kết"}</span></header>
          <p className="ce-muted">{card.native ? "Xuất bản, khôi phục và gửi đến bản cài đều cần mã từ ứng dụng xác thực." : "Xuất bản và khôi phục trên web cần mã từ ứng dụng xác thực."}</p>
          {!authReady && !setup && <button className="ce-secondary" type="button" onClick={startSetup} disabled={!!busy}>Liên kết ứng dụng xác thực</button>}
          {setup && <div className="ce-setup">
            {qr && <img className="ce-qr" src={qr} alt="Mã QR để liên kết ứng dụng xác thực" width={168} height={168}/>}
            <form onSubmit={confirmSetup} className="ce-fields">
              <p>Quét mã QR hoặc nhập khóa sau trong ứng dụng xác thực. Khóa thiết lập hết hạn lúc {dateText(setup.expiresAt)}.</p>
              <code className="ce-key">{setup.setupKey}</code><a className="ce-secondary" href={setup.uri}>Thêm vào ứng dụng xác thực trên máy này</a>
              <label>Mã 6 chữ số<input type="text" inputMode="numeric" autoComplete="one-time-code" maxLength={6} value={otp} onChange={e => setOtp(e.target.value.replace(/\D/g, ""))}/></label>
              <div className="ce-actions"><button className="ce-secondary" type="button" disabled={!!busy} onClick={() => { setSetup(null); setQr(""); setOtp(""); }}>Đóng</button><button className="ce-primary" disabled={!!busy || !validOtp}>Xác nhận liên kết</button></div>
            </form>
          </div>}
        </section>
        <section className="ce-card ce-history" aria-labelledby="ce-history-title">
          <header className="ce-card-head"><div><p className="ce-kicker"><Clock3 size={16}/> THEO DÕI THAY ĐỔI</p><h2 id="ce-history-title">Lịch sử xuất bản</h2></div>
            <button className="ce-icon" type="button" aria-label="Tải lại bản nháp đã lưu" disabled={!!busy} onClick={() => { if (!changed || window.confirm("Tải lại và bỏ phần chưa lưu trên màn hình này?")) void reload(); }}><RotateCcw size={17}/></button>
          </header>
          <ul>{state.history.map(row => <li key={row.revision}>
            <div><strong>{row.label}</strong><small>{versionLabel(row.revision)}{row.publishedAt ? " · " + dateText(row.publishedAt) : ""}{row.restoredFrom !== null ? " · Khôi phục " + versionLabel(row.restoredFrom).toLowerCase() : ""}{row.actor ? " · " + row.actor : ""}</small></div>
            <div className="ce-history-actions">
              {visibleNative?.revision === row.revision && visibleNative.entry.label === row.label && <span className="ce-tag ce-tag-native">Bản cài</span>}
              {row.revision === state.live.revision ? <span className="ce-tag">Web</span> : <button className="ce-secondary" type="button" disabled={!authReady || !!busy} onClick={() => { setOtp(""); setOperation({ kind: "restore", revision: row.revision, label: row.label }); }}>Khôi phục</button>}
            </div>
          </li>)}</ul>
        </section>
      </>}
    </div>
    {operation && state && !denied && <div className="ce-overlay">
      <form className="ce-card ce-dialog" onSubmit={confirmOperation} onKeyDown={event=>{if(event.key==="Escape"&&!busy)setOperation(null);}} role="dialog" aria-modal="true" aria-labelledby="ce-dialog-title">
        <header className="ce-card-head"><h2 id="ce-dialog-title">{operation.kind === "native" ? "Gửi đến bản cài?" : operation.kind === "publish" ? "Xuất bản bản nháp?" : "Khôi phục bản cũ?"}</h2><button className="ce-icon" type="button" aria-label="Đóng" disabled={!!busy} onClick={() => setOperation(null)}><X size={20}/></button></header>
        {operation.kind === "native"
          ? <p>{versionLabel(state.live.revision)} trên web (“{state.live.entry.label}”) sẽ được đưa lên kho để ứng dụng tải khi đồng bộ.</p>
          : <p>“{operation.kind === "publish" ? state.draft?.entry.label : operation.label}” sẽ xuất hiện trên web.{card.native && " Để cập nhật bản cài, hãy gửi riêng sau đó."}</p>}
        {operation.kind === "publish" && !!draftChanges.length && <p className="ce-dialog-review">Thay đổi: {draftChanges.map(field => reviewFieldLabel(card, field)).join(" · ")}</p>}
        {error && <p className="ce-banner ce-error" role="alert">{error}</p>}
        <label className="ce-fields">Mã xác thực 6 chữ số<input autoFocus type="text" inputMode="numeric" autoComplete="one-time-code" maxLength={6} value={otp} onChange={e => setOtp(e.target.value.replace(/\D/g, ""))}/></label>
        <footer className="ce-actions"><button className="ce-secondary" type="button" disabled={!!busy} onClick={() => setOperation(null)}>Quay lại</button><button className="ce-primary" disabled={!!busy || !validOtp}>{busy ? "Đang xử lý…" : operation.kind === "native" ? "Xác nhận gửi" : operation.kind === "publish" ? "Xác nhận xuất bản" : "Xác nhận khôi phục"}</button></footer>
      </form>
    </div>}
  </main>;
}
