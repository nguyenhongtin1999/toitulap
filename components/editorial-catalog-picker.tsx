import { BookOpen, Check, LayoutGrid, RefreshCw, Search, Sparkles, WashingMachine } from "lucide-react";
import { normalizeLibraryQuery } from "../lib/app-library";
import { EDITORIAL_AREA_LABELS, WEB_EDITORIAL_AREAS, editorialCardsFor } from "../lib/editorial-directory";
import type { EditorialArea, EditorialCard } from "../lib/laundry-editorial";
import { EDITORIAL_CATALOG_STATES, type EditorialCatalogFilter } from "../lib/editorial-catalog";
import type { EditorialCatalogRead } from "./use-editorial-catalog";

const guideAreas = WEB_EDITORIAL_AREAS.filter(area => area !== "apps");
const contentTypes: readonly { id: string; label: string; areas: readonly EditorialArea[]; Icon: typeof LayoutGrid }[] = [
  { id: "apps", label: "Thư viện ứng dụng", areas: ["apps"], Icon: LayoutGrid },
  { id: "suggestions", label: "Thẻ gợi ý", areas: ["laundry"], Icon: Sparkles },
  { id: "guides", label: "Cẩm nang", areas: guideAreas, Icon: BookOpen },
];
export type EditorialCatalogView = { area: EditorialArea; guideArea: typeof guideAreas[number]; group: string; query: string; status: EditorialCatalogFilter };
export const initialCatalogView: EditorialCatalogView = { area: "laundry", guideArea: "explore", group: "", query: "", status: "all" };

export function EditorialCatalogPicker({ view, current, disabled, onView, onSelect, activity, onRefresh }: {
  view: EditorialCatalogView; current: EditorialCard; disabled: boolean;
  onView: (view: EditorialCatalogView) => void; onSelect: (card: EditorialCard) => void;
  activity: EditorialCatalogRead; onRefresh: () => void;
}) {
  const all = editorialCardsFor(view.area);
  const contentType = contentTypes.find(type => type.areas.includes(view.area))!;
  const locations = contentType.areas;
  const groups = [...new Set(all.map(card => card.group))];
  const terms = normalizeLibraryQuery(view.query).split(/\s+/).filter(Boolean);
  const data = activity.data?.area === view.area ? activity.data : null;
  const states = new Map(data?.items.map(item => [item.id, item]));
  const matching = all.filter(card => {
    const item = states.get(card.id);
    const text = normalizeLibraryQuery([card.bundled.entry.label, card.group, card.bundled.entry.hint, item?.label, item?.liveLabel].filter(Boolean).join(" "));
    return (!view.group || card.group === view.group) && terms.every(word => text.includes(word));
  });
  const cards = matching.filter(card => !data || view.status === "all" || states.get(card.id)?.state === view.status);
  const filters = [["all", "Tất cả"], ...Object.entries(EDITORIAL_CATALOG_STATES)] as [EditorialCatalogFilter, string][];
  const changeArea = (area: EditorialArea) => onView({
    area, guideArea: area === "laundry" || area === "apps" ? view.guideArea : area, query: "", group: "", status: "all",
  });
  const Icon = view.area === "laundry" ? WashingMachine : view.area === "apps" ? LayoutGrid : BookOpen;

  return <>
    <p className="ce-catalog-label" id="ce-content-type">Loại nội dung</p>
    <div className="ce-catalog-areas" role="group" aria-labelledby="ce-content-type">
      {contentTypes.map(type => <button type="button" key={type.id} data-content-type={type.id}
        aria-pressed={contentType.id === type.id} onClick={() => changeArea(type.id === "guides" ? view.guideArea : type.areas[0])}>
        <type.Icon size={19} aria-hidden="true"/><span>{type.label}</span>
      </button>)}
    </div>
    <div className="ce-catalog-filters">
      <label className="ce-catalog-location">Nơi hiển thị
        {locations.length === 1
          ? <output aria-label="Nơi hiển thị" aria-live="off"><Icon size={16} aria-hidden="true"/>{EDITORIAL_AREA_LABELS[view.area]}</output>
          : <select aria-label="Nơi hiển thị" value={view.area} onChange={event => {
            const area = locations.find(item => item === event.target.value);
            if (area) changeArea(area);
          }}>{locations.map(area => <option key={area} value={area}>{EDITORIAL_AREA_LABELS[area]}</option>)}</select>}
      </label>
      <label className="ce-catalog-query">Tìm thẻ<span><Search size={16}/><input type="search" value={view.query}
        onChange={event => onView({ ...view, query: event.target.value })} placeholder="Tên thẻ hoặc chủ đề…" maxLength={100}/></span></label>
      {groups.length > 1 && <label>Nhóm nội dung<select value={view.group} onChange={event => onView({ ...view, group: event.target.value })}>
        <option value="">Tất cả nhóm</option>{groups.map(group => <option key={group}>{group}</option>)}
      </select></label>}
    </div>
    <div className="ce-catalog-statuses" role="group" aria-label="Lọc trạng thái biên tập" aria-busy={activity.phase === "loading"}>
      {filters.map(([status, label]) => <button type="button" key={status} aria-pressed={view.status === status}
        disabled={!data} onClick={() => onView({ ...view, status })}>
        {label}<span>{data ? matching.filter(card => status === "all" || states.get(card.id)?.state === status).length : "—"}</span>
      </button>)}
    </div>
    <div className="ce-catalog-sync">
      <span role={activity.phase === "error" ? "alert" : "status"}>{activity.phase === "loading" ? "Đang tải trạng thái…"
        : activity.phase === "error" ? activity.error + " Danh mục gốc vẫn có thể mở."
          : "Trạng thái các bản đã lưu · thay đổi đang nhập chưa được tính"}</span>
      <button type="button" className="ce-catalog-refresh" onClick={onRefresh} disabled={activity.phase === "loading" || disabled}
        aria-label="Làm mới trạng thái"><RefreshCw size={14}/> Làm mới</button>
    </div>
    <div className="ce-catalog-meta"><span>{cards.length}{cards.length !== all.length ? "/" + all.length : ""} thẻ</span>
      <span>Đang mở: {current.bundled.entry.label}</span></div>
    <div className="ce-catalog-grid" data-catalog-area={view.area} role="group" aria-label="Các thẻ để biên tập">
      {cards.map(card => { const item = states.get(card.id); return <button type="button" key={card.id} className="ce-catalog-tile" data-card={card.id}
        aria-pressed={card.id === current.id} disabled={disabled} onClick={() => onSelect(card)}>
        <span className="ce-catalog-icon" aria-hidden="true">{card.id === current.id ? <Check size={17}/> : <Icon size={17}/>}</span>
        <span className="ce-catalog-copy"><strong>{item?.label ?? card.bundled.entry.label}</strong>
          <small>{view.area === "laundry" ? card.native ? "Web và bản cài" : "Web · Kênh bản cài mới" : card.group}</small>
          {item && <span className="ce-catalog-state" data-state={item.state}>{EDITORIAL_CATALOG_STATES[item.state]}
            {item.liveRevision > 0 && <span> · v{item.liveRevision}</span>}</span>}
        </span>
      </button>; })}
    </div>
    {!cards.length && <p className="ce-muted">Không có thẻ phù hợp. Thử tên khác, đổi nhóm hoặc chọn trạng thái khác.</p>}
  </>;
}
