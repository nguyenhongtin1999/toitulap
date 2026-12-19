// Mục Kênh tivi (trang Quản trị nội dung): bản nháp và các lần đưa lên tivi của từng kênh.
// - Chỉ người quản trị đọc và lưu nháp; mỗi kênh một bản nháp trong editorial_drafts, khoá "tv-channel:<kênh>", lưu theo số phiên bản
//   (lưu đè cùng lúc thì trả lỗi 409).
// - Đưa lên tivi hay gỡ khỏi tivi cần mã xác thực 6 chữ số (như xuất bản cẩm nang); mỗi lần là một bản trong editorial_releases cùng khoá,
//   bản mới nhất quyết định kênh có trên tivi không. Đưa lên tivi dùng đúng bản nháp đã lưu, và chỉ khi không còn việc cần làm
//   (số liệu nhập tay có nguồn và còn mới, trận đấu chưa qua).
// - Đường đọc công khai chỉ trả các kênh đang trên tivi, không kèm thông tin người quản trị.
import {
  TV_CMS_ADMIN, TV_CMS_IDS, TV_CMS_MAX_BYTES, TV_CMS_READ, isTvCmsId, parseTvCmsDoc, tvCmsDay, tvCmsKey, tvCmsPublishIssues,
  type TvCmsDoc, type TvCmsFeed, type TvCmsId, type TvCmsItem, type TvCmsList, type TvCmsRelease,
} from "../lib/tv-channel-cms.ts";
import { HttpError, bodyJson } from "./account-service.ts";
import { acceptCode, authenticator, checkAdminMutation, editorialErrorBody, requireOwner, type EditorialEnv } from "./editorial-service.ts";
import { isEditorialMfaKey } from "./editorial-mfa.ts";

type DraftRow = { revision: number; entry_json: string; updated_at: number };
type ReleaseRow = { revision: number; entry_json: string; published_at: number };
function fail(status: number, message: string): never { throw new HttpError(status, message); }
const reply = (data: unknown, status = 200) => Response.json(data, { status, headers: { "Cache-Control": "no-store, private", "Vary": "Cookie", "X-Content-Type-Options": "nosniff" } });

const readDraft = (db: D1Database, id: TvCmsId) =>
  db.prepare("SELECT revision,entry_json,updated_at FROM editorial_drafts WHERE content_key=?").bind(tvCmsKey(id)).first<DraftRow>();
const readReleases = (db: D1Database, id: TvCmsId, limit: number) =>
  db.prepare("SELECT revision,entry_json,published_at FROM editorial_releases WHERE content_key=? ORDER BY revision DESC LIMIT ?").bind(tvCmsKey(id), limit).all<ReleaseRow>();
function release(id: TvCmsId, row: ReleaseRow): TvCmsRelease {
  const data = JSON.parse(row.entry_json) as { document?: unknown; visible?: unknown }, document = parseTvCmsDoc(id, data.document);
  if (!document || typeof data.visible !== "boolean") throw new Error("Invalid TV channel release");
  return { revision: row.revision, visible: data.visible, publishedAt: row.published_at, document };
}
async function item(db: D1Database, id: TvCmsId): Promise<TvCmsItem> {
  const [draft, releases] = await Promise.all([readDraft(db, id), readReleases(db, id, 6)]);
  const document = draft ? parseTvCmsDoc(id, JSON.parse(draft.entry_json)) : null;
  if (draft && !document) throw new Error("Invalid TV channel draft");
  const history = releases.results.map(row => release(id, row));
  return { id, draft: draft ? { revision: draft.revision, document: document!, updatedAt: draft.updated_at } : null, live: history[0] ?? null,
    history: history.map(({ revision, visible, publishedAt }) => ({ revision, visible, publishedAt })) };
}
/** Các kênh đang trên tivi, cho tivi ở Xem nhanh của mọi người dùng. */
export async function tvChannelFeed(db: D1Database): Promise<TvCmsFeed> {
  const latest = await Promise.all(TV_CMS_IDS.map(async id => ({ id, row: (await readReleases(db, id, 1)).results[0] })));
  return { schemaVersion: 1, channels: latest.flatMap(({ id, row }) => {
    if (!row) return [];
    const live = release(id, row);
    return live.visible ? [{ id, revision: live.revision, publishedAt: live.publishedAt, document: live.document }] : [];
  }) };
}
/** Thêm một bản đưa lên hoặc gỡ xuống, chỉ khi bản mới nhất vẫn là bản người quản trị đang xem (và bản nháp chưa đổi, nếu có). */
async function addRelease(db: D1Database, id: TvCmsId, document: TvCmsDoc, visible: boolean, expected: number, actor: string, now: number, draftRevision?: number) {
  const key = tvCmsKey(id);
  const sql = "INSERT INTO editorial_releases(content_key,revision,entry_json,image_id,action,restored_from,published_at,actor) SELECT ?,?,?,NULL,?,NULL,?,? " +
    "WHERE COALESCE((SELECT MAX(revision) FROM editorial_releases WHERE content_key=?),0)=?" +
    (draftRevision === undefined ? "" : " AND EXISTS(SELECT 1 FROM editorial_drafts WHERE content_key=? AND revision=?)");
  const args: unknown[] = [key, expected + 1, JSON.stringify({ document, visible }), visible ? "publish" : "unpublish", now, actor, key, expected];
  if (draftRevision !== undefined) args.push(key, draftRevision);
  const result = await db.prepare(sql).bind(...args).run();
  if (Number(result.meta.changes) !== 1) fail(409, "Kênh vừa thay đổi ở nơi khác. Hãy tải lại.");
}

export async function handleTvChannelCms(request: Request, env: EditorialEnv, now = Date.now()): Promise<Response> {
  try {
    const url = new URL(request.url);
    if (url.pathname === TV_CMS_READ) {
      if (request.method !== "GET" || url.search) fail(405, "Chỉ hỗ trợ đọc kênh đang trên tivi.");
      const db = env.DB ?? fail(503, "Kho nội dung chưa sẵn sàng. Hãy thử lại sau.");
      return reply(await tvChannelFeed(db));
    }
    const path = url.pathname.slice(TV_CMS_ADMIN.length).replace(/\/$/, "");
    const actor = await requireOwner(request, env);
    const db = env.DB ?? fail(503, "Kho nội dung chưa sẵn sàng. Hãy thử lại sau.");
    if (!path) {
      if (request.method !== "GET") fail(405, "Hành động không được hỗ trợ.");
      const [items, auth] = await Promise.all([Promise.all(TV_CMS_IDS.map(id => item(db, id))), authenticator(db, actor.subject)]);
      const list: TvCmsList = { items, authenticator: auth?.enabled_at == null ? "setup" : "enabled", mfaReady: isEditorialMfaKey(env.TTL_CONTENT_MFA_KEY) };
      return reply(list);
    }
    const [, id, action, ...extra] = path.split("/");
    if (!isTvCmsId(id) || extra.length) fail(404, "Không tìm thấy kênh.");
    if (!action) {
      if (request.method !== "GET") fail(405, "Hành động không được hỗ trợ.");
      return reply(await item(db, id));
    }
    if (!["draft", "publish", "unpublish"].includes(action)) fail(404, "Không tìm thấy hành động.");
    if (request.method !== "POST") fail(405, "Hành động không được hỗ trợ.");
    checkAdminMutation(request);
    const input = await bodyJson(request, TV_CMS_MAX_BYTES * 2);
    if (!input || typeof input !== "object" || Array.isArray(input)) fail(400, "Yêu cầu không hợp lệ.");
    if (action === "draft") {
      const document = parseTvCmsDoc(id, input.document), expected = input.expectedDraftRevision;
      if (!document || !Number.isSafeInteger(expected) || expected < 0) fail(400, "Kiểm tra lại nội dung kênh.");
      const data = JSON.stringify(document);
      const result = expected === 0
        ? await db.prepare("INSERT INTO editorial_drafts(content_key,revision,entry_json,updated_at) VALUES (?,1,?,?) ON CONFLICT(content_key) DO NOTHING").bind(tvCmsKey(id), data, now).run()
        : await db.prepare("UPDATE editorial_drafts SET revision=revision+1,entry_json=?,updated_at=? WHERE content_key=? AND revision=?").bind(data, now, tvCmsKey(id), expected).run();
      if (Number(result.meta.changes) !== 1) fail(409, "Bản nháp vừa thay đổi ở nơi khác. Hãy tải lại.");
      return reply(await item(db, id));
    }
    const key = env.TTL_CONTENT_MFA_KEY;
    if (!isEditorialMfaKey(key)) fail(503, "Xác thực hai bước chưa sẵn sàng.");
    const latest = (await readReleases(db, id, 1)).results[0], live = latest ? release(id, latest) : null, liveRevision = live?.revision ?? 0;
    if (input.expectedLiveRevision !== liveRevision) fail(409, "Kênh vừa thay đổi ở nơi khác. Hãy tải lại.");
    if (action === "publish") {
      const draft = await readDraft(db, id), document = draft ? parseTvCmsDoc(id, JSON.parse(draft.entry_json)) : null;
      if (!draft || !document || draft.revision !== input.expectedDraftRevision) fail(409, "Lưu nháp trước khi đưa lên tivi.");
      const issues = tvCmsPublishIssues(id, document, tvCmsDay(now));
      if (issues.length) fail(400, issues[0]);
      if (input.reviewConfirmed !== true) fail(400, "Xác nhận đã kiểm tra nội dung và nguồn số liệu.");
      await acceptCode(db, actor.subject, key, input.code, now, false);
      await addRelease(db, id, document, true, liveRevision, actor.email, now, draft.revision);
    } else {
      if (!live?.visible) fail(409, "Kênh này đang không có trên tivi.");
      await acceptCode(db, actor.subject, key, input.code, now, false);
      await addRelease(db, id, live.document, false, liveRevision, actor.email, now);
    }
    return reply(await item(db, id));
  } catch (error) {
    if (error instanceof HttpError) return reply(editorialErrorBody(error), error.status);
    console.error("[tv-channel-cms] Request failed", request.method);
    return reply({ error: "Chưa xử lý được kênh tivi. Hãy thử lại." }, 503);
  }
}
