import { editorialCardsFor, WEB_EDITORIAL_AREAS } from "./editorial-directory.ts";
import { editorialEntryDifferences } from "./editorial-release-review.ts";
import { isEditorialRevision, parseCardEntry, type EditorialArea, type EditorialCard, type EditorialEntry } from "./laundry-editorial.ts";

export const EDITORIAL_CATALOG_PATH = "/api/admin/content/catalog";
export const EDITORIAL_CATALOG_STATES = {
  bundled: "Nội dung gốc",
  draft: "Nháp đã lưu",
  changed: "Nháp có thay đổi",
  published: "Đã xuất bản",
} as const;
export type EditorialCatalogState = keyof typeof EDITORIAL_CATALOG_STATES;
export type EditorialCatalogFilter = "all" | EditorialCatalogState;
export type EditorialCatalogItem = {
  id: string; label: string; liveLabel: string; state: EditorialCatalogState;
  draftRevision: number | null; liveRevision: number; pendingChanges: number;
  updatedAt: number | null; publishedAt: number | null;
};
export type EditorialCatalog = { schemaVersion: 1; area: EditorialArea; items: EditorialCatalogItem[]; checkedAt: number };
export function editorialCatalogArea(value: unknown): EditorialArea | null {
  return value === "laundry" || WEB_EDITORIAL_AREAS.some(area => area === value) ? value as EditorialArea : null;
}
export function catalogItem(card: EditorialCard,
  draft: { revision: number; entry: EditorialEntry; updatedAt: number | null } | null,
  live: { revision: number; entry: EditorialEntry; publishedAt: number | null },
): EditorialCatalogItem {
  const pendingChanges = draft ? editorialEntryDifferences(live.entry, draft.entry).length : 0;
  return {
    id: card.id, label: draft?.entry.label ?? live.entry.label, liveLabel: live.entry.label,
    state: !live.revision ? draft ? "draft" : "bundled" : pendingChanges ? "changed" : "published",
    draftRevision: draft?.revision ?? null, liveRevision: live.revision, pendingChanges,
    updatedAt: draft?.updatedAt ?? null, publishedAt: live.publishedAt,
  };
}
const timestamp = (value: unknown) => typeof value === "number" && Number.isSafeInteger(value) && value >= 0 && value <= 8_640_000_000_000_000;
export function parseEditorialCatalog(area: EditorialArea, value: unknown): EditorialCatalog | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  const data = value as Record<string, unknown>, cards = editorialCardsFor(area);
  if (data.schemaVersion !== 1 || data.area !== area || !timestamp(data.checkedAt) || !Array.isArray(data.items) || data.items.length !== cards.length) return null;
  const known = new Map(cards.map(card => [card.id, card])), seen = new Set();
  const items: EditorialCatalogItem[] = [];
  for (const item of data.items) {
    if (!item || typeof item !== "object" || Array.isArray(item)) return null;
    const card = known.get(item.id);
    if (!card || seen.has(item.id) || !isEditorialRevision(item.liveRevision) ||
      !(item.draftRevision === null || isEditorialRevision(item.draftRevision) && item.draftRevision > 0) ||
      !Number.isInteger(item.pendingChanges) || item.pendingChanges < 0 || item.pendingChanges > 5 ||
      !(item.updatedAt === null || timestamp(item.updatedAt)) || !(item.publishedAt === null || timestamp(item.publishedAt))) return null;
    const label = parseCardEntry({ ...card.bundled.entry, label: item.label }, card)?.label;
    const liveLabel = parseCardEntry({ ...card.bundled.entry, label: item.liveLabel }, card)?.label;
    if (!label || !liveLabel || item.pendingChanges && item.draftRevision === null ||
      (item.draftRevision === null) !== (item.updatedAt === null) || (!item.liveRevision) !== (item.publishedAt === null)) return null;
    const state = !item.liveRevision ? item.draftRevision ? "draft" : "bundled" : item.pendingChanges ? "changed" : "published";
    if (item.state !== state) return null;
    seen.add(card.id);
    items.push({ id: card.id, label, liveLabel, state, draftRevision: item.draftRevision, liveRevision: item.liveRevision,
      pendingChanges: item.pendingChanges, updatedAt: item.updatedAt, publishedAt: item.publishedAt });
  }
  return { schemaVersion: 1, area, items, checkedAt: data.checkedAt as number };
}
