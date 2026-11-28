import { LAUNDRY_EDITORIAL_CARDS, type EditorialEntry, type EditorialSnapshot, type LaundryEditorialEntries, type LaundryEditorialSnapshot } from "./laundry-editorial.ts";

export const editorialReviewFields = {
  label: "Tiêu đề thẻ",
  hint: "Mô tả trong kết quả tìm kiếm",
  keywords: "Từ khóa bổ sung",
  position: "Vị trí trong dải gợi ý",
  imageId: "Ảnh minh họa",
} as const;
export type EditorialReviewField = keyof typeof editorialReviewFields;

export function editorialEntryDifferences(before: EditorialEntry, after: EditorialEntry): EditorialReviewField[] {
  return (Object.keys(editorialReviewFields) as EditorialReviewField[]).filter(field =>
    field === "keywords"
      ? before.keywords.length !== after.keywords.length || before.keywords.some((word, i) => word !== after.keywords[i])
      : before[field] !== after[field],
  );
}

export function nativeReleaseRelation(web: EditorialSnapshot, installed: EditorialSnapshot) {
  if (installed.revision > web.revision) return "ahead";
  if (installed.revision < web.revision) return "behind";
  if (editorialEntryDifferences(web.entry, installed.entry).length) return "different";
  return web.revision === 0 ? "bundled" : "in-sync";
}

export function publishedLaundryEdits(releases: readonly LaundryEditorialSnapshot[]): LaundryEditorialEntries {
  const edits: LaundryEditorialEntries = {};
  for (const release of releases) {
    const bundled = LAUNDRY_EDITORIAL_CARDS.find(card => card.id === release.entry.id)?.bundled.entry;
    if (bundled && release.revision > 0 && editorialEntryDifferences(bundled, release.entry).length) edits[release.entry.id] = release.entry;
  }
  return edits;
}
