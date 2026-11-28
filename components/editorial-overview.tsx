"use client";
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { ArrowLeft, ArrowUpRight, BookOpen, ChevronRight, Clock3, FileText, Globe, LayoutGrid, LockKeyhole, RefreshCw, Search, ShieldCheck, Smartphone, WashingMachine, X } from "lucide-react";
import { DRAFT_STATUS, EDITORIAL_OVERVIEW_PATH, INSTALL_STATUS, OVERVIEW_AREAS, OVERVIEW_FILTERS, WEB_STATUS, filterOverview, isDeliveryNeeded, isDeliveryProblem, isPendingDraft, isVisibleRelease, parseEditorialOverview, type EditorialOverview as OverviewData, type EditorialRef, type OverviewFilter, type OverviewItem } from "../lib/editorial-overview";
import { EDITORIAL_AREA_LABELS } from "../lib/editorial-directory";
import type { EditorialArea } from "../lib/laundry-editorial";
import { dateText } from "./editorial-release-overview";
import { editorialFetch, EDITORIAL_APP_HOME, EDITORIAL_SIGN_IN_HINT } from "../lib/editorial-session";

const PAGE_SIZE = 12;
type OverviewRead = { data: OverviewData | null; loading: boolean; locked: boolean; error: string };
const webVersion = (row: OverviewItem) => row.webRevision ? " · v" + row.webRevision : row.legacyWebRevision ? " · v" + row.legacyWebRevision : "";
function useOverview(active: boolean) {
  const [result, setResult] = useState<OverviewRead>({ data: null, loading: true, locked: false, error: "" });
  const last = useRef<AbortController | null>(null), checkedMode = useRef(false);
  const refresh = useCallback((channels: boolean) => {
    checkedMode.current = channels;
    last.current?.abort();
    const request = new AbortController();
    last.current = request;
    const timeout = setTimeout(() => request.abort(), channels ? 22_000 : 8500);
    setResult(old => ({ ...old, loading: true, error: "" }));
    void (async () => {
      try {
        const response = await editorialFetch(EDITORIAL_OVERVIEW_PATH + (channels ? "?native=1" : ""), {
          credentials: "same-origin", cache: "no-store", redirect: "manual", signal: request.signal,
        });
        if (last.current !== request) return;
        if (response.status === 401 || response.status === 403 || response.type === "opaqueredirect" || (response.status >= 300 && response.status < 400)) {
          setResult({ data: null, loading: false, locked: true, error: "" });
          return;
        }
        if (!response.ok) throw new Error("Chưa tải được tổng quan.");
        const data = parseEditorialOverview(await response.json());
        if (!data || data.channelsChecked !== channels) throw new Error("Dữ liệu tổng quan chưa hợp lệ.");
        if (request.signal.aborted) throw new Error("Kiểm tra mất nhiều thời gian.");
        if (last.current === request) setResult({ data, loading: false, locked: false, error: "" });
      } catch (error) {
        if (last.current === request) setResult(old => ({ ...old, loading: false, error: request.signal.aborted
          ? "Kiểm tra mất nhiều thời gian. Hãy thử lại."
          : error instanceof Error ? error.message : "Chưa tải được tổng quan." }));
      } finally {
        clearTimeout(timeout);
        if (last.current === request) last.current = null;
      }
    })();
  }, []);
  useEffect(() => {
    if (!active) return;
    const resume = () => { if (!last.current && document.visibilityState === "visible") refresh(checkedMode.current); };
    refresh(checkedMode.current);
    document.addEventListener("visibilitychange", resume);
    return () => {
      const held = last.current; last.current = null; held?.abort();
      document.removeEventListener("visibilitychange", resume);
    };
  }, [active, refresh]);
  return { ...result, refresh };
}

export function EditorialOverview({ active, navigation, onOpen, notice }: {
  active: boolean; navigation: ReactNode; onOpen: (target: EditorialRef) => void; notice?: string;
}) {
  const { data, loading, locked, error, refresh } = useOverview(active);
  const [query, setQuery] = useState(""), [area, setArea] = useState<EditorialArea | "all">("all");
  const [filter, setFilter] = useState<OverviewFilter>("all"), [limit, setLimit] = useState(PAGE_SIZE);
  const items = data?.items ?? [];
  const results = useMemo(() => data ? filterOverview(data.items, query, area, filter) : [], [data, query, area, filter]);
  const known = !!data?.channelsChecked && items.some(row => row.install.revision !== null);
  const unread = !!data?.channelsChecked && items.some(row => row.install.state === "unavailable" || row.install.state === "unconfigured");
  const delivery = items.filter(isDeliveryNeeded).length, mismatch = items.filter(isDeliveryProblem).length;
  const channelFindings = [delivery ? `${delivery} mục cần gửi.` : "", mismatch ? `${mismatch} mục cần xem lại vì khác bản web.` : ""].filter(Boolean).join(" ");
  const changed = items.filter(isPendingDraft).length, live = items.filter(isVisibleRelease).length;
  const selectFilter = (f: OverviewFilter) => { setFilter(f); setLimit(PAGE_SIZE); };
  const selectArea = (a: EditorialArea | "all") => { setArea(a); setLimit(PAGE_SIZE); };
  const selectQuery = (q: string) => { setQuery(q); setLimit(PAGE_SIZE); };
  const reset = () => { selectFilter("all"); selectArea("all"); selectQuery(""); };

  return <main className="ce-admin ce-overview" aria-labelledby="ce-overview-title">
    <div className="ce-wrap">
      <header className="ce-top"><a href="/" className="ce-back"><ArrowLeft size={18}/> Về Tôi Tự Lập</a><span className="ce-private"><LockKeyhole size={14}/> Quản trị riêng</span></header>
      <section className="ce-heading">
        <p className="ce-kicker"><LayoutGrid size={16}/> TÔI TỰ LẬP <ChevronRight size={13}/> BÀN BIÊN TẬP</p>
        <h1 id="ce-overview-title" tabIndex={-1}>Quản trị nội dung</h1>
        <p>Tìm nội dung cần sửa, xem bản đang hiển thị và đối chiếu với kho bản cài.</p>
      </section>
      {navigation}
      {notice && <p className="ce-banner ce-error" role="status">{notice}</p>}
      {locked ? <section className="ce-card ce-entry">
        <ShieldCheck size={32}/><h2>Chỉ dành cho người quản trị</h2><p>{EDITORIAL_SIGN_IN_HINT}</p>
        <a className="ce-primary" href={EDITORIAL_APP_HOME} target="_top">Mở ứng dụng để đăng nhập <ArrowUpRight size={16}/></a>
      </section> : !data ? <section className="ce-card ce-entry" aria-busy={loading}>
        {loading ? <><Clock3 size={28}/><h2>Đang đọc danh mục…</h2></> : <><h2>Chưa mở được tổng quan</h2><p role="alert">{error}</p><button type="button" className="ce-secondary" onClick={() => refresh(false)}><RefreshCw size={16}/> Thử lại</button></>}
      </section> : <>
        <section className="ce-desk-summary" aria-label="Chỉ số biên tập">
          <button type="button" className="ce-desk-metric" onClick={reset}>
            <span className="ce-desk-icon" data-tone="all"><LayoutGrid size={19}/></span><strong>{items.length}</strong><span>Trong quản trị</span><small>6 khu vực</small>
          </button>
          <button type="button" className="ce-desk-metric" aria-pressed={filter === "draft"} onClick={() => { selectArea("all"); selectQuery(""); selectFilter("draft"); }}>
            <span className="ce-desk-icon" data-tone="edit"><FileText size={19}/></span><strong>{changed}</strong><span>Nháp cần xử lý</span><small>{items.filter(row=>row.draftState==="review").length} cần rà soát</small>
          </button>
          <button type="button" className="ce-desk-metric" aria-pressed={filter === "web"} onClick={() => { selectArea("all"); selectQuery(""); selectFilter("web"); }}>
            <span className="ce-desk-icon" data-tone="web"><Globe size={19}/></span><strong>{live}</strong><span>Đang hiện trên web</span><small>Đã đăng qua quản trị</small>
          </button>
          <button type="button" className="ce-desk-metric" aria-pressed={filter === "delivery"} disabled={!known && loading} onClick={() => {
            selectArea("all"); selectQuery(""); selectFilter("delivery"); if (!known) refresh(true);
          }}>
            <span className="ce-desk-icon" data-tone="install"><Smartphone size={19}/></span><strong>{known ? delivery : "—"}</strong><span>Cần gửi bản cài</span><small>{known ? unread ? "Các kênh đã đọc được" : "Đã đối chiếu với web" : "Bấm để kiểm tra kho"}</small>
          </button>
        </section>

        <section className="ce-card ce-desk-channel" aria-labelledby="ce-channel-title">
          <div className="ce-desk-channel-copy">
            <h2 id="ce-channel-title">Kho nội dung cho bản cài</h2>
            <p className="ce-muted" role="status">{loading ? "Đang cập nhật trạng thái…" : error ? error + " Đang xem kết quả lần trước."
              : !data.channelsChecked ? "Kiểm tra riêng để biết kho đang nhận phiên bản nào."
              : !known ? items.every(row => row.install.state === "unconfigured") ? "Kho bản cài chưa được kết nối với trang quản trị." : "Chưa đọc được kho bản cài. Hãy kiểm tra lại kết nối."
              : (unread ? "Một số kênh chưa đọc được. " : "Đã đối chiếu. ") + (channelFindings || "Chưa thấy mục cần gửi hoặc cần xem lại trong các kênh đã đọc.")}</p>
            <small>Lần {data.channelsChecked ? "đối chiếu" : "đọc danh mục"}: {dateText(data.checkedAt)}</small>
          </div>
          <button type="button" className="ce-secondary" disabled={loading} onClick={() => refresh(true)}><RefreshCw size={16}/> {data.channelsChecked ? "Kiểm tra lại kho" : "Kiểm tra kho bản cài"}</button>
        </section>

        <section className="ce-card ce-desk-directory" aria-labelledby="ce-directory-title" aria-busy={loading}>
          <header className="ce-card-head">
            <div><p className="ce-kicker">DANH MỤC CHUNG</p><h2 id="ce-directory-title">Nội dung để biên tập</h2></div>
            <button type="button" className="ce-icon" disabled={loading} aria-label="Làm mới danh mục" onClick={() => refresh(data.channelsChecked)}><RefreshCw size={17}/></button>
          </header>
          <div className="ce-catalog-filters ce-desk-filters">
            <label className="ce-catalog-query">Tìm nội dung<span><Search size={18} aria-hidden="true"/><input type="search" maxLength={100} value={query} onChange={e=>selectQuery(e.target.value)} placeholder="Tên bài, thẻ hoặc chủ đề…"/>{query && <button className="ce-search-clear" type="button" aria-label="Xóa từ tìm" onClick={() => selectQuery("")}><X size={16}/></button>}</span></label>
            <label>Khu vực<select value={area} onChange={e=>selectArea(e.target.value as EditorialArea | "all")}>
              <option value="all">Tất cả khu vực</option>{OVERVIEW_AREAS.map(a=><option key={a} value={a}>{EDITORIAL_AREA_LABELS[a]} ({items.filter(row=>row.area===a).length})</option>)}</select></label>
            <label>Trạng thái<select value={filter} onChange={e=>selectFilter(e.target.value as OverviewFilter)}>
              {Object.entries(OVERVIEW_FILTERS).map(([id, label])=><option key={id} value={id}>{label}</option>)}</select></label>
          </div>
          <div className="ce-desk-result">
            <span role="status">{results.length} nội dung{(query || area !== "all" || filter !== "all") && " phù hợp"}</span>
            {(query || area !== "all" || filter !== "all") && <button type="button" className="ce-text-button" onClick={reset}>Xóa bộ lọc</button>}
          </div>
          {!results.length ? <div className="ce-desk-empty">
            <Search size={22}/><strong>{filter === "delivery" && !known ? "Chưa có kết quả đối chiếu" : "Không có nội dung trong bộ lọc này"}</strong>
            <p>{filter === "delivery" && !known ? "Kiểm tra kho bản cài để biết có mục nào cần gửi." : filter === "delivery" && unread ? "Chưa thấy mục cần gửi trong các kênh đã đọc được." : "Thử đổi từ khóa hoặc xem tất cả nội dung."}</p>
          </div> : <ul className="ce-desk-list">
            {results.slice(0, limit).map(row => <OverviewRow key={row.area+":"+row.id} row={row} onOpen={onOpen}/>)}
          </ul>}
          {results.length > limit && <button type="button" className="ce-secondary ce-desk-more" onClick={() => setLimit(n => n + PAGE_SIZE)}>Hiện thêm {Math.min(PAGE_SIZE, results.length-limit)} mục <ChevronRight size={16}/></button>}
        </section>
      </>}
    </div>
  </main>;
}

function OverviewRow({ row, onOpen }: { row: OverviewItem; onOpen: (target: EditorialRef) => void }) {
  const Icon = row.area === "apps" ? LayoutGrid : row.area === "laundry" ? WashingMachine : BookOpen;
  const install = row.install.revision ? " · v"+row.install.revision : "";
  const draft = DRAFT_STATUS[row.draftState];
  const action = "Mở biên tập";
  return <li className="ce-desk-row" data-area={row.area}>
    <div className="ce-desk-item">
      <span className="ce-desk-icon" data-tone={row.area==="apps"?"all":row.area==="laundry"?"edit":"web"}><Icon size={18}/></span>
      <div><span className="ce-desk-kicker">{EDITORIAL_AREA_LABELS[row.area]}{row.group && row.group !== EDITORIAL_AREA_LABELS[row.area] ? " · "+row.group : ""}</span>
        <strong>{row.title}</strong>
        {row.liveTitle && row.liveTitle !== row.title && <small>Trên web: {row.liveTitle}</small>}
      </div>
    </div>
    <div className="ce-desk-status">
      <span className="ce-desk-pill" data-state={row.webState}><Globe size={13}/><span>{WEB_STATUS[row.webState]}{webVersion(row)}</span></span>
      {!!draft && row.draftState !== "same" && <span className="ce-desk-pill" data-state={row.draftState}><FileText size={13}/><span>{draft}</span></span>}
      {(row.webRevision > 0 || row.install.revision) ? <span className="ce-desk-pill" data-state={row.install.state}><Smartphone size={13}/><span>{INSTALL_STATUS[row.install.state]}{install}</span></span> : null}
      {row.reviewIssues.length > 0 && <small className="ce-desk-issue">{row.reviewIssues[0]}{row.reviewIssues.length > 1 ? " · Còn "+(row.reviewIssues.length-1)+" mục" : ""}</small>}
    </div>
    <button className="ce-secondary ce-desk-open" type="button" aria-label={action+": "+row.title} onClick={() => onOpen(row)}>
      {action} <ArrowUpRight size={15}/>
    </button>
  </li>;
}
