import { EDITORIAL_AREA_LABELS, editorialCardsFor } from "./editorial-directory.ts";
import { cmsArea, isCmsGuideId, guideArea } from "./guide-cms.ts";
import { isEditorialRevision, type EditorialArea } from "./laundry-editorial.ts";

export const EDITORIAL_OVERVIEW_PATH = "/api/admin/content/overview";
export const OVERVIEW_AREAS = ["explore", "house", "clothing", "meal", "apps", "laundry"] as const;
export type EditorialRef = { area: EditorialArea; id: string };
export type EditGuard = { dirty: boolean; busy: boolean };
export type ReportEditGuard = (editor: "card" | "guide" | "tv", guard: EditGuard | null) => void;
export const WEB_STATUS = {
  original: "Nội dung gốc", "card-only": "Thẻ web đã chỉnh", unpublished: "Chưa xuất bản",
  visible: "Đang hiển thị", hidden: "Đã ẩn", withdrawn: "Đã thu hồi",
} as const;
export const DRAFT_STATUS = {
  none: "", pending: "Nháp chưa xuất bản", review: "Nháp cần rà soát", same: "Nháp đã lên web", legacy: "Nháp thẻ cũ",
} as const;
export const INSTALL_STATUS = {
  unchecked: "Chưa kiểm tra", unconfigured: "Chưa kết nối kho", unavailable: "Chưa kiểm tra được",
  empty: "Chưa có bản gửi", pending: "Cần gửi bản web", synced: "Khớp bản web",
  ahead: "Kho có bản mới hơn", different: "Cùng phiên bản, khác nội dung",
} as const;
export type OverviewItem = EditorialRef & {
  title: string; liveTitle: string; group: string;
  webState: keyof typeof WEB_STATUS; webRevision: number; legacyWebRevision: number;
  draftState: keyof typeof DRAFT_STATUS; reviewIssues: string[];
  updatedAt: number | null; publishedAt: number | null;
  install: { state: keyof typeof INSTALL_STATUS; revision: number | null };
};
export type EditorialOverview = { schemaVersion: 1; checkedAt: number; channelsChecked: boolean; items: OverviewItem[] };
export const isPendingDraft = (row: OverviewItem) => ["pending", "review", "legacy"].includes(row.draftState);
export const isDeliveryNeeded = (row: OverviewItem) => row.install.state === "pending";
export const isDeliveryProblem = (row: OverviewItem) => row.install.state === "ahead" || row.install.state === "different";
export const isVisibleRelease = (row: OverviewItem) => row.webState === "visible" || row.webState === "card-only";
export const OVERVIEW_FILTERS = {
  all: "Tất cả", draft: "Nháp cần xử lý", review: "Thiếu thông tin rà soát", delivery: "Cần gửi bản cài",
  mismatch: "Lệch phiên bản", web: "Đang hiện trên web", hidden: "Đã ẩn", withdrawn: "Đã thu hồi",
} as const;
export type OverviewFilter = keyof typeof OVERVIEW_FILTERS;
export function matchesOverviewFilter(row: OverviewItem, filter: OverviewFilter) {
  switch (filter) {
    case "draft": return isPendingDraft(row);
    case "review": return row.draftState === "review";
    case "delivery": return isDeliveryNeeded(row);
    case "mismatch": return isDeliveryProblem(row);
    case "web": return isVisibleRelease(row);
    case "hidden": return row.webState === "hidden";
    case "withdrawn": return row.webState === "withdrawn";
    default: return true;
  }
}
function fold(value: string) {
  return value.toLocaleLowerCase("vi").normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/đ/g, "d").trim();
}
export function filterOverview(items: readonly OverviewItem[], query: string, area: EditorialArea | "all", filter: OverviewFilter) {
  const words = fold(query).split(/\s+/).filter(Boolean);
  return items.filter(item => {
    if (area !== "all" && item.area !== area || !matchesOverviewFilter(item, filter)) return false;
    if (!words.length) return true;
    const originTitle = editorialCardsFor(item.area).find(card => card.id === item.id)?.bundled.entry.label ?? "";
    const text = fold([item.title, item.liveTitle, originTitle, item.group, EDITORIAL_AREA_LABELS[item.area]].join(" "));
    return words.every(word => text.includes(word));
  }).sort((a, b) => {
    const urgency = (row: OverviewItem) => row.webState === "withdrawn" && isDeliveryNeeded(row) ? 0
      : isDeliveryProblem(row) ? 1 : isPendingDraft(row) || isDeliveryNeeded(row) ? 2 : 3;
    return urgency(a) - urgency(b) || (b.updatedAt ?? 0) - (a.updatedAt ?? 0) || a.title.localeCompare(b.title, "vi");
  });
}
const dateNumber = (value: unknown): value is number => Number.isSafeInteger(value) && (value as number) >= 0 && (value as number) <= 8_640_000_000_000_000;
export function parseEditorialOverview(value: unknown): EditorialOverview | null {
  if (!value || typeof value !== "object") return null;
  const data = value as Partial<EditorialOverview>;
  if (data.schemaVersion !== 1 || typeof data.channelsChecked !== "boolean" || !dateNumber(data.checkedAt) ||
      !Array.isArray(data.items) || data.items.length > 600) return null;
  const seen = new Set<string>();
  for (const row of data.items) {
    if (!row || !cmsArea(row.area) || typeof row.id !== "string" ||
        !(guideArea(row.area) ? isCmsGuideId(row.area, row.id) : editorialCardsFor(row.area).some(card => card.id === row.id)) ||
        typeof row.title !== "string" || !row.title.trim() || row.title.length > 96 ||
        typeof row.liveTitle !== "string" || row.liveTitle.length > 96 ||
        typeof row.group !== "string" || row.group.length > 100 ||
        !Object.hasOwn(WEB_STATUS, row.webState) || !Object.hasOwn(DRAFT_STATUS, row.draftState) ||
        !isEditorialRevision(row.webRevision) || !isEditorialRevision(row.legacyWebRevision) ||
        !(row.updatedAt === null || dateNumber(row.updatedAt)) || !(row.publishedAt === null || dateNumber(row.publishedAt)) ||
        !Array.isArray(row.reviewIssues) || row.reviewIssues.length > 5 ||
        row.reviewIssues.some(issue => typeof issue !== "string" || issue.length > 200) ||
        !row.install || !Object.hasOwn(INSTALL_STATUS, row.install.state) ||
        !(row.install.revision === null || isEditorialRevision(row.install.revision))) return null;
    const key = row.area + "/" + row.id;
    if (seen.has(key)) return null;
    seen.add(key);
  }
  return data as EditorialOverview;
}
