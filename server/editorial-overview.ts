import { EDITORIAL_OVERVIEW_PATH, OVERVIEW_AREAS, type EditorialOverview, type OverviewItem } from "../lib/editorial-overview.ts";
import { cmsPublishIssues, cmsReviewDay, guideArea, type CmsGuideRelease } from "../lib/guide-cms.ts";
import { editorialEntryDifferences } from "../lib/editorial-release-review.ts";
import type { EditorialArea, EditorialSnapshot } from "../lib/laundry-editorial.ts";
import { HttpError } from "./account-service.ts";
import { cardCatalogue, requireOwner, type EditorialEnv } from "./editorial-service.ts";
import { guideCatalogue } from "./guide-cms-service.ts";
import { nativeEditorialTarget, readNativeEditorial } from "./native-editorial-publish.ts";
import { readCmsNative } from "./guide-cms-transport.ts";

type Install = OverviewItem["install"];
type Reading = "unchecked" | "unconfigured" | "unavailable" | "ready";
const someEdits = (state?: string) => state === "draft" || state === "changed";

function checkInstall(phase: Reading, webRevision: number, remoteRevision: number, same: () => boolean): Install {
  if (phase !== "ready") return { state: phase, revision: null };
  if (remoteRevision > webRevision) return { state: "ahead", revision: remoteRevision };
  if (remoteRevision < webRevision) return { state: "pending", revision: remoteRevision };
  if (!webRevision) return { state: "empty", revision: 0 };
  return { state: same() ? "synced" : "different", revision: remoteRevision };
}

async function readArea(db: D1Database, env: EditorialEnv, area: EditorialArea, now: number, check: boolean): Promise<OverviewItem[]> {
  const target = nativeEditorialTarget(env);
  // The public feed receives only credential-free reads here; no drafts or authorization are sent.
  const [cards, guides, remote, v1] = await Promise.all([
    cardCatalogue(db, area),
    guideArea(area) ? guideCatalogue(db, area) : null,
    check && target ? readCmsNative(target, area) : null,
    check && target && area === "laundry" ? readNativeEditorial(target.readUrl) : null,
  ]);
  const phase = (available: boolean): Reading => !check ? "unchecked" : !target ? "unconfigured" : available ? "ready" : "unavailable";
  if (guides) {
    const legacy = new Map(cards.map(row => [row.card.id, row.item]));
    const releases = new Map((remote?.records ?? []).flatMap(r => r.kind === "guide" ? [[r.id, r] as const] : []));
    const today = cmsReviewDay(now);
    return guides.map(({ summary, draftDocument, live }) => {
      const meta = legacy.get(summary.id), oldWeb = !live ? meta?.liveRevision ?? 0 : 0;
      const draftSame = draftDocument && live && JSON.stringify(draftDocument) === JSON.stringify(live.document);
      const issues = draftDocument && !draftSame ? cmsPublishIssues(draftDocument, today) : [];
      const install = releases.get(summary.id);
      return {
        area, id: summary.id, title: draftDocument || live ? summary.title : meta?.label ?? summary.title,
        liveTitle: live?.document?.title ?? (summary.custom ? "" : meta?.liveLabel ?? summary.title), group: summary.category,
        webState: live?.visibility ?? (summary.custom ? "unpublished" : oldWeb ? "card-only" : "original"),
        webRevision: live?.revision ?? 0, legacyWebRevision: oldWeb,
        draftState: draftDocument ? draftSame ? "same" : issues.length ? "review" : "pending" : !live && someEdits(meta?.state) ? "legacy" : "none",
        reviewIssues: issues,
        updatedAt: Math.max(summary.updatedAt ?? 0, live?.publishedAt ?? 0, !live ? meta?.updatedAt ?? 0 : 0, !live ? meta?.publishedAt ?? 0 : 0) || null,
        publishedAt: live?.publishedAt ?? (!live ? meta?.publishedAt ?? null : null),
        install: checkInstall(phase(!!remote), live?.revision ?? 0, install?.revision ?? 0, () => sameGuide(live, install)),
      };
    });
  }

  const releases = new Map((remote?.records ?? []).flatMap(r => r.kind === "card" ? [[r.id, r.snapshot] as const] : []));
  return cards.map(({ card, item, live }) => {
    const install: EditorialSnapshot | null | undefined = card.native ? v1 : releases.get(card.id);
    return {
      area, id: card.id, title: item.label, liveTitle: item.liveLabel, group: card.group,
      webState: item.liveRevision ? "visible" : "original", webRevision: item.liveRevision, legacyWebRevision: 0,
      draftState: item.state === "draft" || item.state === "changed" ? "pending" : item.draftRevision ? "same" : "none", reviewIssues: [],
      updatedAt: Math.max(item.updatedAt ?? 0, item.publishedAt ?? 0) || null, publishedAt: item.publishedAt,
      install: checkInstall(phase(card.native ? !!v1 : !!remote), live.revision, install?.revision ?? 0,
        () => !!install && !editorialEntryDifferences(live.entry, install.entry).length),
    };
  });
}

function sameGuide(web: CmsGuideRelease | null, native: CmsGuideRelease | undefined) {
  return !!web && !!native && web.visibility === native.visibility &&
    (web.visibility === "withdrawn" ? native.document === null : JSON.stringify(web.document) === JSON.stringify(native.document));
}

const reply = (data: unknown, status = 200) => Response.json(data, {
  status, headers: { "Cache-Control": "no-store, private", "X-Content-Type-Options": "nosniff", Vary: "Cookie" },
});
export async function handleEditorialOverview(request: Request, env: EditorialEnv, now = Date.now()) {
  try {
    await requireOwner(request, env);
    const url = new URL(request.url);
    if (url.pathname !== EDITORIAL_OVERVIEW_PATH || url.search && url.search !== "?native=1") return reply({ error: "Yêu cầu không hợp lệ." }, 400);
    if (request.method !== "GET") return reply({ error: "Bảng tổng quan chỉ hỗ trợ đọc." }, 405);
    if (!env.DB) return reply({ error: "Kho nội dung chưa sẵn sàng." }, 503);
    const channelsChecked = url.search === "?native=1";
    const items: OverviewItem[] = [];
    // Limit simultaneous response bodies and keep each status tied to its own channel.
    for (let start = 0; start < OVERVIEW_AREAS.length; start += 3) {
      const batch = await Promise.all(OVERVIEW_AREAS.slice(start, start + 3).map(area => readArea(env.DB!, env, area, now, channelsChecked)));
      items.push(...batch.flat());
    }
    return reply({ schemaVersion: 1, checkedAt: now, channelsChecked, items } satisfies EditorialOverview);
  } catch (error) {
    if (error instanceof HttpError) return reply({ error: error.message }, error.status);
    console.error("[editorial-overview] Could not read the catalogue");
    return reply({ error: "Chưa tải được tổng quan. Hãy thử lại." }, 503);
  }
}
