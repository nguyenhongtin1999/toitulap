import { EDITORIAL_DIRECTORY_SOURCE } from "../content/editorial-directory.generated.ts";
import {
  EDITORIAL_LIMITS, LAUNDRY_EDITORIAL_CARDS, isEditorialRevision, matchLaundryEditorialRoute, parseCardEntry,
  type EditorialArea, type EditorialCard, type EditorialSnapshot, type WebEditorialArea,
} from "./laundry-editorial.ts";

const adminRoot = "/api/admin/content/";
const readRoot = "/api/content/v1/editorial/";
export const WEB_EDITORIAL_AREAS = ["apps", "explore", "house", "clothing", "meal"] as const;
export const EDITORIAL_AREA_LABELS: Record<EditorialArea, string> = {
  laundry: "Giặt đồ", apps: "Thư viện ứng dụng", explore: "Khám phá", house: "Nhà ở", clothing: "Mặc gì", meal: "Ăn uống",
};
const webCards = Object.fromEntries(WEB_EDITORIAL_AREAS.map(area => {
  const counters = new Map<string, number>();
  const cards: EditorialCard[] = EDITORIAL_DIRECTORY_SOURCE[area].map(row => {
    const position = counters.get(row.group) ?? 0;
    counters.set(row.group, position + 1);
    const id = area + ":" + row.id;
    return {
      id, area, group: row.group, key: "editorial-" + area + "-" + row.id,
      readPath: readRoot + area + "/" + row.id, adminPath: adminRoot + area + "/" + row.id,
      native: false, positionCount: 0, labelLimit: area === "apps" ? 30 : 72, imageAllowed: area !== "apps",
      bundled: { schemaVersion: 1, revision: 0, entry: { id, label: row.label, hint: row.hint.slice(0, EDITORIAL_LIMITS.hint), keywords: [], position, imageId: null } },
    };
  });
  for (const card of cards) card.positionCount = counters.get(card.group)!;
  return [area, cards];
})) as Record<WebEditorialArea, EditorialCard[]>;

const byId = new Map(WEB_EDITORIAL_AREAS.flatMap(area => webCards[area].map(card => [card.id, card] as const)));
export const editorialCardsFor = (area: EditorialArea): readonly EditorialCard[] => area === "laundry" ? LAUNDRY_EDITORIAL_CARDS : webCards[area];
export const editorialWebCard = (area: WebEditorialArea, id: string) => byId.get(area + ":" + id);
export const editorialFeedPath = (area: WebEditorialArea) => readRoot + area;
export const editorialFeedArea = (path: string) => WEB_EDITORIAL_AREAS.find(area => path === editorialFeedPath(area));

export function matchEditorialRoute(path: string) {
  const old = matchLaundryEditorialRoute(path);
  if (old) return old;
  const read = path.startsWith(readRoot);
  const root = read ? readRoot : adminRoot;
  if (!path.startsWith(root)) return null;
  const [area, id, ...suffix] = path.slice(root.length).split("/");
  const card = byId.get(area + ":" + id);
  return card ? { card, read, suffix: suffix.length ? "/" + suffix.join("/") : "" } : null;
}

export type EditorialWebReleases = ReadonlyMap<string, EditorialSnapshot>;
export function parseEditorialWebReleases(area: WebEditorialArea, value: unknown): Map<string, EditorialSnapshot> | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  const { schemaVersion, releases } = value as Record<string, unknown>;
  if (schemaVersion !== 1 || !Array.isArray(releases) || releases.length > webCards[area].length) return null;
  const result = new Map<string, EditorialSnapshot>();
  for (const record of releases) {
    if (!record || typeof record !== "object" || record.schemaVersion !== 1 || !isEditorialRevision(record.revision) || record.revision === 0) return null;
    const card = typeof record.entry?.id === "string" ? byId.get(record.entry.id) : undefined;
    if (!card || card.area !== area || result.has(card.id)) return null;
    const entry = parseCardEntry(record.entry, card);
    if (!entry) return null;
    result.set(card.id, { schemaVersion: 1, revision: record.revision, entry });
  }
  return result;
}
