export const LAUNDRY_EDITORIAL_KEY = "laundry-quick-rescue";
export const LAUNDRY_EDITORIAL_PATH = "/api/content/v1/laundry-quick-rescue";
export const LAUNDRY_EDITORIAL_ADMIN_PATH = "/api/admin/content/laundry-quick-rescue";
export const LAUNDRY_EDITORIAL_PAGE = "/quan-tri/noi-dung";
export const LAUNDRY_EDITORIAL_ID = "rescue";
export const LAUNDRY_EDITORIAL_SAVED_ID = "laundry-guide:rescue";
export const LAUNDRY_EDITORIAL_SOURCE = "laundry-guide";
export const LAUNDRY_EDITORIAL_QUERY = "máy không vắt";
export const LAUNDRY_WEB_EDITORIAL_PATH = "/api/content/v1/laundry-quick-suggestions";
export const EDITORIAL_IMAGE_MAX = 256 * 1024;
export const EDITORIAL_IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp"] as const;
export const EDITORIAL_LIMITS = { label: 40, hint: 140, keywords: 6, keyword: 38, positions: 24 } as const;

const cardDefinitions = [
  [LAUNDRY_EDITORIAL_ID, "Máy không vắt", 1],
  ["dose", "Đong nước giặt", 6],
  ["urgent", "Cần mặc gấp", 2],
  ["tissue", "Khăn giấy bám", 4],
] as const;
export type LaundryEditorialId = typeof cardDefinitions[number][0];
export type WebEditorialArea = "apps" | "explore" | "house" | "clothing" | "meal";
export type EditorialArea = "laundry" | WebEditorialArea;
export type EditorialEntry<Id extends string = string> = {
  id: Id;
  label: string;
  hint: string;
  keywords: string[];
  position: number;
  imageId: string | null;
};

export type LaundryEditorialEntry = EditorialEntry<LaundryEditorialId>;
export type EditorialSnapshot<Id extends string = string> = {
  schemaVersion: 1;
  revision: number;
  entry: EditorialEntry<Id>;
};
export type LaundryEditorialSnapshot = EditorialSnapshot<LaundryEditorialId>;

export type LaundryEditorialNativeStatus =
  | { state: "ready"; snapshot: LaundryEditorialSnapshot; checkedAt: number }
  | { state: "not-configured" | "unavailable" };

export type LaundryEditorialRelease = {
  revision: number;
  label: string;
  publishedAt: number | null;
  actor: string | null;
  action: "bundled" | "publish" | "restore";
  restoredFrom: number | null;
};

export type EditorialAdmin<Id extends string = string> = {
  draft: { revision: number; entry: EditorialEntry<Id>; updatedAt: number | null } | null;
  live: EditorialSnapshot<Id>;
  history: LaundryEditorialRelease[];
  authenticator: "setup" | "enabled";
  nativeConfigured: boolean;
  nativeSentRevision?: number;
  relatedEntries?: LaundryEditorialEntries;
};
export type LaundryEditorialAdmin = EditorialAdmin<LaundryEditorialId>;

export type LaundryEditorialEntries = Partial<Record<LaundryEditorialId, LaundryEditorialEntry>>;
export type EditorialCard<Id extends string = string> = {
  id: Id;
  area: EditorialArea;
  group: string;
  key: string;
  readPath: string;
  adminPath: string;
  native: boolean;
  labelLimit: number;
  positionCount: number;
  imageAllowed: boolean;
  bundled: EditorialSnapshot<Id>;
};
export type LaundryEditorialCard = EditorialCard<LaundryEditorialId> & { area: "laundry" };
export const LAUNDRY_EDITORIAL_CARDS: readonly LaundryEditorialCard[] = cardDefinitions.map(([id, label, position]) => {
  const key = "laundry-quick-" + id;
  return {
    id, key, area: "laundry", group: "Gợi ý nhanh", labelLimit: EDITORIAL_LIMITS.label, positionCount: EDITORIAL_LIMITS.positions, imageAllowed: true,
    readPath: "/api/content/v1/" + key, adminPath: "/api/admin/content/" + key, native: id === LAUNDRY_EDITORIAL_ID,
    bundled: { schemaVersion: 1, revision: 0, entry: { id, label, position, hint: "", keywords: [], imageId: null } },
  };
});
export const LAUNDRY_WEB_EDITORIAL_CARDS = LAUNDRY_EDITORIAL_CARDS.filter(card => !card.native);
export const DEFAULT_LAUNDRY_EDITORIAL = LAUNDRY_EDITORIAL_CARDS[0].bundled;

export function matchLaundryEditorialRoute(path: string) {
  for (const card of LAUNDRY_EDITORIAL_CARDS) {
    for (const [prefix, read] of [[card.readPath, true], [card.adminPath, false]] as const) {
      if (path === prefix || path.startsWith(prefix + "/")) return { card, read, suffix: path.slice(prefix.length) };
    }
  }
  return null;
}

const controls = /[\u0000-\u001f\u007f-\u009f\u202a-\u202e\u2066-\u2069]/u;
const idPattern = /^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/;

export const isEditorialImageId = (value: unknown): value is string => typeof value === "string" && idPattern.test(value);
export const isEditorialRevision = (value: unknown): value is number =>
  typeof value === "number" && Number.isSafeInteger(value) && value >= 0 && value < 1_000_000_000;

function textField(value: unknown, max: number, required = false): string | null {
  if (typeof value !== "string" || controls.test(value) || value.length > max) return null;
  const result = value.normalize("NFC").trim();
  return (required && !result) || result.length > max ? null : result;
}

export function parseEditorialEntry<Id extends string>(
  value: unknown, expectedId: Id, labelLimit: number, positionCount: number, imageAllowed = true,
): EditorialEntry<Id> | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  const { id, label, hint, keywords, position, imageId } = value as Record<string, unknown>;
  const name = textField(label, labelLimit, true);
  const summary = textField(hint, EDITORIAL_LIMITS.hint);
  if (id !== expectedId || name === null || summary === null ||
      !Array.isArray(keywords) || keywords.length > EDITORIAL_LIMITS.keywords ||
      typeof position !== "number" || !Number.isInteger(position) || position < 0 || position >= positionCount ||
      (imageId !== null && (!imageAllowed || !isEditorialImageId(imageId)))) return null;
  const words: string[] = [];
  for (const word of keywords) {
    const clean = textField(word, EDITORIAL_LIMITS.keyword, true);
    if (clean === null) return null;
    if (!words.some(existing => existing.toLocaleLowerCase("vi") === clean.toLocaleLowerCase("vi"))) words.push(clean);
  }
  return { id: expectedId, label: name, hint: summary, keywords: words, position, imageId };
}

export function parseLaundryEditorialEntry(value: unknown, expectedId: LaundryEditorialId = LAUNDRY_EDITORIAL_ID): LaundryEditorialEntry | null {
  return parseEditorialEntry(value, expectedId, EDITORIAL_LIMITS.label, EDITORIAL_LIMITS.positions);
}

export function parseCardEntry<Id extends string>(value: unknown, card: EditorialCard<Id>) {
  return parseEditorialEntry(value, card.id, card.labelLimit, card.positionCount, card.imageAllowed);
}

export function parseLaundryEditorialSnapshot(value: unknown, expectedId: LaundryEditorialId = LAUNDRY_EDITORIAL_ID): LaundryEditorialSnapshot | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  const { schemaVersion, revision, entry } = value as Record<string, unknown>;
  const data = parseLaundryEditorialEntry(entry, expectedId);
  if (schemaVersion !== 1 || !isEditorialRevision(revision) || !data) return null;
  return { schemaVersion, revision, entry: data };
}

export function parseLaundryWebEditorial(value: unknown): LaundryEditorialSnapshot[] | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  const { schemaVersion, releases } = value as Record<string, unknown>;
  if (schemaVersion !== 1 || !Array.isArray(releases) || releases.length !== LAUNDRY_WEB_EDITORIAL_CARDS.length) return null;
  const result = [];
  for (const [i, card] of LAUNDRY_WEB_EDITORIAL_CARDS.entries()) {
    const snapshot = parseLaundryEditorialSnapshot(releases[i], card.id);
    if (!snapshot) return null;
    result.push(snapshot);
  }
  return result;
}

export function editorialImagePath(imageId: string, admin = false, cardId: LaundryEditorialId = LAUNDRY_EDITORIAL_ID): string {
  const card = LAUNDRY_EDITORIAL_CARDS.find(item => item.id === cardId)!;
  return cardImagePath(card, imageId, admin);
}

export function cardImagePath(card: EditorialCard, imageId: string, admin = false) {
  return (admin ? card.adminPath : card.readPath) + "/images/" + imageId;
}
