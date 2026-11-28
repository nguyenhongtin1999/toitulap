import {
  EDITORIAL_IMAGE_MAX, EDITORIAL_IMAGE_TYPES, LAUNDRY_EDITORIAL_CARDS, LAUNDRY_EDITORIAL_PATH, LAUNDRY_WEB_EDITORIAL_CARDS,
  LAUNDRY_WEB_EDITORIAL_PATH, isEditorialImageId, isEditorialRevision, parseCardEntry, parseLaundryEditorialSnapshot,
  type EditorialAdmin, type EditorialCard, type EditorialEntry, type EditorialSnapshot, type WebEditorialArea,
  type LaundryEditorialNativeStatus, type LaundryEditorialRelease,
} from "../lib/laundry-editorial.ts";
import { publishedLaundryEdits } from "../lib/editorial-release-review.ts";
import { editorialCardsFor, editorialFeedArea, matchEditorialRoute } from "../lib/editorial-directory.ts";
import { EDITORIAL_CATALOG_PATH, catalogItem, editorialCatalogArea, type EditorialCatalog } from "../lib/editorial-catalog.ts";
import { HttpError, bodyJson, boundedBody, type AccountEnv } from "./account-service.ts";
import { IdentityError, isAdminIdentity, requestIdentity, type FirebaseEnv } from "./firebase-identity.ts";
import { editorialMfaUri, isEditorialMfaKey, isEditorialOtp, matchEditorialOtp, newEditorialMfaSecret, openEditorialMfa, sealEditorialMfa } from "./editorial-mfa.ts";
import { makeNativeMedia, rasterMime, readNativeBounded } from "./native-editorial-contract.ts";
import { deliverNativeEditorial, nativeEditorialTarget, readNativeEditorial, type NativeEditorialPublisherEnv } from "./native-editorial-publish.ts";

export type EditorialEnv = Pick<AccountEnv, "DB" | "BUCKET"> & FirebaseEnv & NativeEditorialPublisherEnv & {
  TTL_CONTENT_MFA_KEY?: string;
};
type DraftRow = { revision: number; entry_json: string; updated_at: number };
type ReleaseRow = { revision: number; entry_json: string; actor: string; action: "publish" | "restore"; restored_from: number | null; published_at: number };
type AuthRow = { sealed_secret: string; setup_until: number; enabled_at: number | null; last_step: number };
const mobileOrigins = new Set(["https://localhost", "capacitor://localhost"]);
const releaseColumns = "revision, entry_json, actor, action, restored_from, published_at";
const authTable = "editorial_authenticators";
const maxHistory = 24;

function fail(status: number, message: string): never { throw new HttpError(status, message); }
class EditorialOtpError extends HttpError {}
export function editorialErrorBody(error: HttpError) {
  return error instanceof EditorialOtpError ? { error: error.message, reason: "otp-invalid" } : { error: error.message };
}
const changed = (result: D1Result) => Number(result.meta.changes) === 1;
const keyForImage = (card: EditorialCard, id: string) => "editorial/" + card.key + "/" + id;
function database(env: EditorialEnv) {
  return env.DB ?? fail(503, "Kho nội dung chưa sẵn sàng. Hãy thử lại sau.");
}
function headersFor(request: Request, publicRead: boolean) {
  const headers = new Headers({
    "Cache-Control": "no-store, private",
    "X-Content-Type-Options": "nosniff",
    "Vary": publicRead ? "Origin, Cookie" : "Cookie",
  });
  const origin = request.headers.get("Origin");
  const path = new URL(request.url).pathname;
  if (publicRead && (path === LAUNDRY_EDITORIAL_PATH || path.startsWith(LAUNDRY_EDITORIAL_PATH + "/")) &&
      origin && mobileOrigins.has(origin)) headers.set("Access-Control-Allow-Origin", origin);
  return headers;
}
function reply(request: Request, data: unknown, status = 200, publicRead = false) {
  return Response.json(data, { status, headers: headersFor(request, publicRead) });
}
// Editors are the app's own administrator: the Google account in ADMIN_GOOGLE_EMAIL, verified
// by Firebase on every request. Identity headers sent by the browser are never trusted.
export async function requireOwner(request: Request, env: EditorialEnv) {
  let identity: Awaited<ReturnType<typeof requestIdentity>>;
  try {
    identity = await requestIdentity(request, env);
  } catch (error) {
    if (error instanceof IdentityError && error.status === 503) fail(503, error.message);
    fail(401, "Phiên đăng nhập đã hết hạn. Hãy mở ứng dụng và đăng nhập lại.");
  }
  if (!identity) fail(401, "Hãy đăng nhập trong ứng dụng bằng tài khoản Google quản trị.");
  if (!isAdminIdentity(identity, env)) fail(403, "Tài khoản này không có quyền biên tập.");
  return { subject: identity.id, email: identity.email.trim().toLowerCase() };
}
export function checkAdminMutation(request: Request) {
  if (request.headers.get("Origin") !== new URL(request.url).origin ||
      request.headers.get("Sec-Fetch-Site") === "cross-site" ||
      request.headers.get("X-TTL-Editorial") !== "1") fail(403, "Yêu cầu cần được gửi từ trang quản trị.");
}
function storedEntry<Id extends string>(card: EditorialCard<Id>, json: string) {
  const entry = parseCardEntry(JSON.parse(json), card);
  if (!entry) throw new Error("Invalid editorial record");
  return entry;
}
function snapshot<Id extends string>(card: EditorialCard<Id>, row: ReleaseRow | null): EditorialSnapshot<Id> {
  return row ? { schemaVersion: 1, revision: row.revision, entry: storedEntry(card, row.entry_json) } : card.bundled;
}
function latest(db: D1Database, card: EditorialCard) {
  return db.prepare("SELECT " + releaseColumns + " FROM editorial_releases WHERE content_key=? ORDER BY revision DESC LIMIT 1")
    .bind(card.key).first<ReleaseRow>();
}
function draft(db: D1Database, card: EditorialCard) {
  return db.prepare("SELECT revision, entry_json, updated_at FROM editorial_drafts WHERE content_key=?")
    .bind(card.key).first<DraftRow>();
}
export function authenticator(db: D1Database, subject: string) {
  return db.prepare("SELECT sealed_secret, setup_until, enabled_at, last_step FROM " + authTable + " WHERE subject=?").bind(subject).first<AuthRow>();
}
async function adminState(db: D1Database, subject: string, env: EditorialEnv, card: EditorialCard): Promise<EditorialAdmin> {
  const others = card.area === "laundry" ? LAUNDRY_EDITORIAL_CARDS.filter(item => item.id !== card.id) : [];
  const [currentDraft, list, auth, neighboring] = await Promise.all([
    draft(db, card),
    db.prepare("SELECT " + releaseColumns + " FROM editorial_releases WHERE content_key=? ORDER BY revision DESC LIMIT ?")
      .bind(card.key, maxHistory).all<ReleaseRow>(),
    authenticator(db, subject),
    Promise.all(others.map(async item => snapshot(item, await latest(db, item)))),
  ]);
  const history: LaundryEditorialRelease[] = list.results.map(row => ({
    revision: row.revision, label: storedEntry(card, row.entry_json).label, actor: row.actor, action: row.action,
    publishedAt: row.published_at, restoredFrom: row.restored_from,
  }));
  history.push({ revision: 0, label: card.bundled.entry.label, actor: null, action: "bundled", publishedAt: null, restoredFrom: null });
  const relatedEntries = publishedLaundryEdits(neighboring);
  return {
    draft: currentDraft ? { revision: currentDraft.revision, entry: storedEntry(card, currentDraft.entry_json), updatedAt: currentDraft.updated_at } : null,
    live: snapshot(card, list.results[0] ?? null), history, relatedEntries,
    authenticator: auth?.enabled_at == null ? "setup" : "enabled",
    nativeConfigured: card.native && nativeEditorialTarget(env) !== null,
  };
}
async function uploadImage(request: Request, env: EditorialEnv, card: EditorialCard) {
  if (!card.imageAllowed) fail(415, "Thẻ ứng dụng dùng biểu tượng có sẵn.");
  const bucket = env.BUCKET ?? fail(503, "Kho ảnh chưa sẵn sàng.");
  const bytes = await boundedBody(request, EDITORIAL_IMAGE_MAX);
  const type = rasterMime(bytes);
  if (!type || request.headers.get("Content-Type") !== type) fail(415, "Chỉ dùng ảnh PNG, JPG hoặc WebP hợp lệ.");
  const id = crypto.randomUUID();
  await bucket.put(keyForImage(card, id), bytes.buffer, { httpMetadata: { contentType: type } });
  return reply(request, { imageId: id }, 201);
}
async function readImage(request: Request, env: EditorialEnv, card: EditorialCard, id: string, admin: boolean) {
  if (!card.imageAllowed || !isEditorialImageId(id)) fail(404, "Không tìm thấy ảnh.");
  if (!admin && !(await database(env).prepare("SELECT revision FROM editorial_releases WHERE content_key=? AND image_id=? LIMIT 1").bind(card.key, id).first())) {
    fail(404, "Không tìm thấy ảnh.");
  }
  const object = await env.BUCKET?.get(keyForImage(card, id));
  const type = EDITORIAL_IMAGE_TYPES.find(value => value === object?.httpMetadata?.contentType);
  if (!object || !type) fail(404, "Không tìm thấy ảnh.");
  const headers = headersFor(request, !admin);
  headers.set("Content-Type", type);
  if (!admin) headers.set("Cache-Control", "private, max-age=86400, immutable");
  return new Response(object.body, { headers });
}

async function startAuthenticator(db: D1Database, subject: string, key: string, now: number) {
  if ((await authenticator(db, subject))?.enabled_at != null) fail(409, "Ứng dụng xác thực đã được liên kết.");
  const { secret, setupKey } = newEditorialMfaSecret();
  const sealed = await sealEditorialMfa(secret, key, subject);
  const until = now + 10 * 60_000;
  const result = await db.prepare("INSERT INTO " + authTable + " (subject,sealed_secret,setup_until) VALUES (?,?,?) ON CONFLICT(subject) DO UPDATE SET sealed_secret=excluded.sealed_secret, setup_until=excluded.setup_until WHERE enabled_at IS NULL")
    .bind(subject, sealed, until).run();
  if (!changed(result)) fail(409, "Ứng dụng xác thực đã được liên kết.");
  return { setupKey, uri: editorialMfaUri(setupKey), expiresAt: until };
}
export async function acceptCode(db: D1Database, subject: string, key: string, code: unknown, now: number, setup: boolean) {
  if (!isEditorialOtp(code)) fail(400, "Nhập mã xác thực gồm 6 chữ số.");
  const current = await authenticator(db, subject);
  if (!current || (setup ? current.enabled_at != null || current.setup_until <= now : current.enabled_at == null)) {
    fail(409, setup ? "Mã thiết lập đã hết hạn hoặc đã dùng. Hãy tải lại trang." : "Hãy liên kết ứng dụng xác thực trước.");
  }
  const row = await db.prepare("UPDATE " + authTable + " SET attempts=CASE WHEN window_until>? THEN attempts+1 ELSE 1 END, window_until=CASE WHEN window_until>? THEN window_until ELSE ? END WHERE subject=? AND sealed_secret=? AND (window_until<=? OR attempts<6) RETURNING sealed_secret,last_step")
    .bind(now, now, now + 5 * 60_000, subject, current.sealed_secret, now).first<Pick<AuthRow, "sealed_secret" | "last_step">>();
  if (!row) fail(429, "Đã thử nhiều lần hoặc thiết lập đã đổi. Hãy thử lại sau 5 phút.");
  const step = await matchEditorialOtp(await openEditorialMfa(row.sealed_secret, key, subject), code, now, row.last_step);
  if (step === null) throw new EditorialOtpError(403, "Mã chưa đúng, đã hết hạn hoặc đã dùng. Hãy nhập mã mới.");
  const result = await db.prepare("UPDATE " + authTable + " SET last_step=?, attempts=0, window_until=0, enabled_at=COALESCE(enabled_at,?) WHERE subject=? AND sealed_secret=? AND last_step<? AND " + (setup ? "enabled_at IS NULL" : "enabled_at IS NOT NULL"))
    .bind(step, now, subject, row.sealed_secret, step).run();
  if (!changed(result)) fail(409, "Mã vừa được dùng. Hãy nhập mã mới.");
}

async function saveDraft(db: D1Database, env: EditorialEnv, card: EditorialCard, value: unknown, expected: unknown, now: number) {
  const entry = parseCardEntry(value, card);
  if (!entry || !isEditorialRevision(expected)) fail(400, "Kiểm tra lại tiêu đề, từ khóa và vị trí thẻ.");
  if (entry.imageId && !(await env.BUCKET?.get(keyForImage(card, entry.imageId)))) fail(400, "Ảnh chưa được tải lên cho thẻ này.");
  const data = JSON.stringify(entry);
  const result = expected === 0
    ? await db.prepare("INSERT INTO editorial_drafts (content_key,revision,entry_json,updated_at) VALUES (?,1,?,?) ON CONFLICT(content_key) DO NOTHING").bind(card.key,data,now).run()
    : await db.prepare("UPDATE editorial_drafts SET revision=revision+1,entry_json=?,updated_at=? WHERE content_key=? AND revision=?").bind(data,now,card.key,expected).run();
  if (!changed(result)) fail(409, "Bản nháp vừa đổi ở thiết bị khác. Hãy tải lại trước khi lưu.");
}

async function releaseDraft(db: D1Database, card: EditorialCard, candidate: DraftRow, liveRevision: number, actor: string, now: number) {
  const entry = storedEntry(card, candidate.entry_json);
  const result = await db.prepare("INSERT INTO editorial_releases (content_key,revision,entry_json,image_id,action,published_at,actor) SELECT content_key,?,entry_json,?,'publish',?,? FROM editorial_drafts WHERE content_key=? AND revision=? AND COALESCE((SELECT MAX(revision) FROM editorial_releases WHERE content_key=?),0)=?")
    .bind(liveRevision + 1, entry.imageId, now, actor, card.key, candidate.revision, card.key, liveRevision).run();
  if (!changed(result)) fail(409, "Bản nháp hoặc bản đang hiển thị vừa thay đổi. Hãy tải lại.");
}

async function restoreRelease(db: D1Database, card: EditorialCard, entry: EditorialEntry, target: number, liveRevision: number, actor: string, now: number) {
  const result = await db.prepare("INSERT INTO editorial_releases (content_key,revision,entry_json,image_id,action,restored_from,published_at,actor) SELECT ?,?,?,?,'restore',?,?,? WHERE COALESCE((SELECT MAX(revision) FROM editorial_releases WHERE content_key=?),0)=?")
    .bind(card.key,liveRevision+1,JSON.stringify(entry),entry.imageId,target,now,actor,card.key,liveRevision).run();
  if (!changed(result)) fail(409, "Bản đang hiển thị vừa thay đổi. Hãy tải lại.");
}

async function webReleases(db: D1Database, area: WebEditorialArea) {
  const cards = new Map(editorialCardsFor(area).map(card => [card.key, card]));
  const bind = [...cards.keys()];
  const { results } = await db.prepare(
    "SELECT content_key, revision, entry_json FROM editorial_releases AS current " +
    "WHERE content_key IN (" + bind.map(() => "?").join(",") + ") " +
    "AND revision=(SELECT MAX(previous.revision) FROM editorial_releases AS previous WHERE previous.content_key=current.content_key)",
  ).bind(...bind).all<Pick<ReleaseRow, "revision" | "entry_json"> & { content_key: string }>();
  return results.map(row => ({ schemaVersion: 1, revision: row.revision, entry: storedEntry(cards.get(row.content_key)!, row.entry_json) }));
}

export async function cardCatalogue(db: D1Database, area: EditorialCatalog["area"]) {
  const cards = editorialCardsFor(area);
  type Row = { content_key: string; draft_revision: number | null; draft_json: string | null; updated_at: number | null;
    live_revision: number | null; live_json: string | null; published_at: number | null };
  const { results } = await db.prepare(
    "WITH catalog(content_key) AS (VALUES " + cards.map(() => "(?)").join(",") + "), " +
    "latest AS (SELECT content_key,MAX(revision) AS revision FROM editorial_releases " +
    "WHERE content_key IN (SELECT content_key FROM catalog) GROUP BY content_key) " +
    "SELECT catalog.content_key,d.revision AS draft_revision,d.entry_json AS draft_json,d.updated_at," +
    "r.revision AS live_revision,r.entry_json AS live_json,r.published_at FROM catalog " +
    "LEFT JOIN editorial_drafts d ON d.content_key=catalog.content_key " +
    "LEFT JOIN latest l ON l.content_key=catalog.content_key " +
    "LEFT JOIN editorial_releases r ON r.content_key=l.content_key AND r.revision=l.revision",
  ).bind(...cards.map(card => card.key)).all<Row>();
  const rows = new Map(results.map(row => [row.content_key, row]));
  return cards.map(card => {
    const row = rows.get(card.key);
    if (!row) throw new Error("Incomplete editorial catalogue");
    const live: EditorialSnapshot = row.live_revision === null ? card.bundled : {
      schemaVersion: 1, revision: row.live_revision, entry: storedEntry(card, row.live_json!),
    };
    const item = catalogItem(card, row.draft_revision === null ? null : {
      revision: row.draft_revision, entry: storedEntry(card, row.draft_json!), updatedAt: row.updated_at,
    }, { ...live, publishedAt: row.published_at });
    return { card, item, live };
  });
}

async function catalogState(db: D1Database, area: EditorialCatalog["area"], now: number): Promise<EditorialCatalog> {
  return { schemaVersion: 1, area, checkedAt: now, items: (await cardCatalogue(db, area)).map(row => row.item) };
}

export async function handleEditorialRequest(request: Request, env: EditorialEnv, now = Date.now()): Promise<Response> {
  const path = new URL(request.url).pathname;
  const route = matchEditorialRoute(path);
  const webList = path === LAUNDRY_WEB_EDITORIAL_PATH;
  const feedArea = editorialFeedArea(path);
  const publicRead = !!feedArea || webList || route?.read === true;
  try {
    if (path === EDITORIAL_CATALOG_PATH) {
      await requireOwner(request, env);
      if (request.method !== "GET") fail(405, "Danh mục này chỉ hỗ trợ đọc trạng thái.");
      const area = editorialCatalogArea(new URL(request.url).searchParams.get("area"));
      if (!area) fail(400, "Hãy chọn một khu vực nội dung hợp lệ.");
      return reply(request, await catalogState(database(env), area, now));
    }
    if (feedArea) {
      if (request.method !== "GET") fail(405, "Chỉ có thể đọc nội dung đã xuất bản.");
      return reply(request, { schemaVersion: 1, releases: await webReleases(database(env), feedArea) }, 200, true);
    }
    if (webList) {
      if (request.method !== "GET") fail(405, "Chỉ có thể đọc nội dung đã xuất bản.");
      const db = database(env);
      const releases = await Promise.all(LAUNDRY_WEB_EDITORIAL_CARDS.map(async card => snapshot(card, await latest(db, card))));
      return reply(request, { schemaVersion: 1, releases }, 200, true);
    }
    if (!route) fail(404, "Không tìm thấy nội dung.");
    const { card, suffix } = route;
    if (publicRead) {
      if (request.method === "OPTIONS") {
        const headers = headersFor(request, true);
        headers.set("Access-Control-Allow-Methods", "GET, OPTIONS");
        return new Response(null, { status: 204, headers });
      }
      if (request.method !== "GET") fail(405, "Chỉ có thể đọc nội dung đã xuất bản.");
      if (!suffix) return reply(request, snapshot(card, await latest(database(env), card)), 200, true);
      if (suffix.startsWith("/images/")) return await readImage(request, env, card, suffix.slice(8), false);
      fail(404, "Không tìm thấy nội dung.");
    }
    const actor = await requireOwner(request, env);
    if (!card.native && (suffix === "/native" || suffix === "/native-status")) fail(404, "Thẻ này chỉ xuất bản trên web.");
    if (request.method === "GET" && suffix === "/native-status") {
      const target = nativeEditorialTarget(env);
      if (!target) return reply(request, { state: "not-configured" } satisfies LaundryEditorialNativeStatus);
      const current = await readNativeEditorial(target.readUrl);
      return reply(request, (current
        ? { state: "ready", snapshot: current, checkedAt: now }
        : { state: "unavailable" }) satisfies LaundryEditorialNativeStatus);
    }
    const db = database(env);
    if (request.method === "GET") {
      if (!suffix) return reply(request, await adminState(db, actor.subject, env, card));
      if (suffix === "/access") return reply(request, { canEdit: true });
      if (suffix.startsWith("/images/")) return await readImage(request, env, card, suffix.slice(8), true);
      fail(404, "Không tìm thấy nội dung.");
    }
    if (request.method !== "POST") fail(405, "Hành động này không được hỗ trợ.");
    checkAdminMutation(request);
    if (suffix === "/images") return await uploadImage(request, env, card);
    const data: unknown = await bodyJson(request, 8192);
    if (!data || typeof data !== "object" || Array.isArray(data)) fail(400, "Yêu cầu không đúng định dạng.");
    const input = data as Record<string, unknown>;
    if (suffix === "/draft") {
      await saveDraft(db, env, card, input.entry, input.expectedDraftRevision, now);
      return reply(request, await adminState(db, actor.subject, env, card));
    }
    if (!["/authenticator/setup", "/authenticator/confirm", "/publish", "/restore", "/native"].includes(suffix)) fail(404, "Không tìm thấy hành động.");
    const key = env.TTL_CONTENT_MFA_KEY;
    if (!isEditorialMfaKey(key)) fail(503, "Xác thực hai bước chưa sẵn sàng.");
    if (suffix === "/authenticator/setup") return reply(request, await startAuthenticator(db, actor.subject, key, now));
    if (suffix === "/authenticator/confirm") {
      await acceptCode(db, actor.subject, key, input.code, now, true);
      return reply(request, await adminState(db, actor.subject, env, card));
    }
    const live = await latest(db, card);
    const liveRevision = live?.revision ?? 0;
    if (liveRevision !== input.expectedLiveRevision) fail(409, "Bản đang hiển thị vừa thay đổi. Hãy tải lại.");
    if (suffix === "/native") {
      const target = nativeEditorialTarget(env);
      if (!target) fail(503, "Kênh nội dung cho bản cài chưa được mở.");
      if (!live || liveRevision === 0) fail(409, "Hãy xuất bản một bản trên web trước.");
      await acceptCode(db, actor.subject, key, input.code, now, false);
      if ((await latest(db, card))?.revision !== liveRevision) fail(409, "Bản đang hiển thị vừa thay đổi. Hãy tải lại.");
      const published = parseLaundryEditorialSnapshot(snapshot(card, live));
      if (!published) fail(409, "Thẻ này không có nội dung cho bản cài.");
      let image = null;
      if (published.entry.imageId) {
        const object = await env.BUCKET?.get(keyForImage(card, published.entry.imageId));
        if (!object) fail(409, "Ảnh của bản đã xuất bản không còn sẵn sàng.");
        image = makeNativeMedia(await readNativeBounded(object.body, EDITORIAL_IMAGE_MAX), object.httpMetadata?.contentType);
        if (!image) fail(409, "Ảnh của bản đã xuất bản không hợp lệ.");
      }
      const result = await deliverNativeEditorial(target, published, image);
      if (result === "conflict") fail(409, "Kho bản cài đã nhận một bản mới hơn hoặc nội dung không khớp.");
      if (result !== "sent") fail(503, "Chưa gửi được đến bản cài. Hãy thử lại với mã xác thực mới.");
      return reply(request, { ...(await adminState(db, actor.subject, env, card)), nativeSentRevision: liveRevision });
    } else if (suffix === "/publish") {
      const candidate = await draft(db, card);
      if (!candidate || candidate.revision !== input.expectedDraftRevision) fail(409, "Lưu bản nháp hiện tại trước khi xuất bản.");
      await acceptCode(db, actor.subject, key, input.code, now, false);
      await releaseDraft(db, card, candidate, liveRevision, actor.email, now);
    } else {
      const target = input.targetRevision;
      if (!isEditorialRevision(target) || target >= liveRevision) fail(400, "Chọn một phiên bản cũ hơn.");
      const old = target ? await db.prepare("SELECT " + releaseColumns + " FROM editorial_releases WHERE content_key=? AND revision=?").bind(card.key, target).first<ReleaseRow>() : null;
      if (target && !old) fail(404, "Không tìm thấy phiên bản.");
      await acceptCode(db, actor.subject, key, input.code, now, false);
      await restoreRelease(db, card, snapshot(card, old).entry, target, liveRevision, actor.email, now);
    }
    return reply(request, await adminState(db, actor.subject, env, card));
  } catch (error) {
    if (error instanceof HttpError) return reply(request, editorialErrorBody(error), error.status, publicRead);
    console.error("[editorial] Request failed", request.method, publicRead ? "public" : "admin");
    return reply(request, { error: "Chưa thể xử lý nội dung. Hãy thử lại sau." }, 503, publicRead);
  }
}
