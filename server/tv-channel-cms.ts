// Kho nháp của mục Kênh tivi (trang Quản trị nội dung): chỉ người quản trị đọc và lưu; mỗi kênh một bản nháp trong editorial_drafts,
// khoá "tv-channel:<kênh>", lưu theo số phiên bản (lưu đè cùng lúc thì trả lỗi 409). Chưa có bản xuất bản: kênh ở đây chưa lên tivi.
import { TV_CMS_ADMIN, TV_CMS_IDS, TV_CMS_MAX_BYTES, isTvCmsId, parseTvCmsDoc, tvCmsKey, type TvCmsId, type TvCmsItem } from "../lib/tv-channel-cms.ts";
import { HttpError, bodyJson } from "./account-service.ts";
import { checkAdminMutation, editorialErrorBody, requireOwner, type EditorialEnv } from "./editorial-service.ts";

type Row = { content_key: string; revision: number; entry_json: string; updated_at: number };
function fail(status: number, message: string): never { throw new HttpError(status, message); }
const reply = (data: unknown, status = 200) => Response.json(data, { status, headers: { "Cache-Control": "no-store, private", "Vary": "Cookie", "X-Content-Type-Options": "nosniff" } });

function item(id: TvCmsId, row: Row | null | undefined): TvCmsItem {
  if (!row) return { id, draft: null };
  const document = parseTvCmsDoc(id, JSON.parse(row.entry_json));
  if (!document) throw new Error("Invalid TV channel draft");
  return { id, draft: { revision: row.revision, document, updatedAt: row.updated_at } };
}
const read = (db: D1Database, id: TvCmsId) =>
  db.prepare("SELECT content_key,revision,entry_json,updated_at FROM editorial_drafts WHERE content_key=?").bind(tvCmsKey(id)).first<Row>();

export async function handleTvChannelCms(request: Request, env: EditorialEnv, now = Date.now()): Promise<Response> {
  try {
    const path = new URL(request.url).pathname.slice(TV_CMS_ADMIN.length).replace(/\/$/, "");
    await requireOwner(request, env);
    const db = env.DB ?? fail(503, "Kho nội dung chưa sẵn sàng. Hãy thử lại sau.");
    if (!path) {
      if (request.method !== "GET") fail(405, "Hành động không được hỗ trợ.");
      const rows = await db.prepare("SELECT content_key,revision,entry_json,updated_at FROM editorial_drafts WHERE content_key IN (" + TV_CMS_IDS.map(() => "?").join(",") + ")")
        .bind(...TV_CMS_IDS.map(tvCmsKey)).all<Row>();
      const byKey = new Map(rows.results.map(row => [row.content_key, row]));
      return reply({ items: TV_CMS_IDS.map(id => item(id, byKey.get(tvCmsKey(id)))) });
    }
    const [, id, action, ...extra] = path.split("/");
    if (!isTvCmsId(id) || extra.length) fail(404, "Không tìm thấy kênh.");
    if (!action) {
      if (request.method !== "GET") fail(405, "Hành động không được hỗ trợ.");
      return reply(item(id, await read(db, id)));
    }
    if (action !== "draft") fail(404, "Không tìm thấy hành động.");
    if (request.method !== "POST") fail(405, "Hành động không được hỗ trợ.");
    checkAdminMutation(request);
    const input = await bodyJson(request, TV_CMS_MAX_BYTES * 2);
    const document = parseTvCmsDoc(id, input?.document), expected = input?.expectedDraftRevision;
    if (!document || !Number.isSafeInteger(expected) || expected < 0) fail(400, "Kiểm tra lại nội dung kênh.");
    const data = JSON.stringify(document);
    const result = expected === 0
      ? await db.prepare("INSERT INTO editorial_drafts(content_key,revision,entry_json,updated_at) VALUES (?,1,?,?) ON CONFLICT(content_key) DO NOTHING").bind(tvCmsKey(id), data, now).run()
      : await db.prepare("UPDATE editorial_drafts SET revision=revision+1,entry_json=?,updated_at=? WHERE content_key=? AND revision=?").bind(data, now, tvCmsKey(id), expected).run();
    if (Number(result.meta.changes) !== 1) fail(409, "Bản nháp vừa thay đổi ở nơi khác. Hãy tải lại.");
    return reply(item(id, await read(db, id)));
  } catch (error) {
    if (error instanceof HttpError) return reply(editorialErrorBody(error), error.status);
    console.error("[tv-channel-cms] Request failed", request.method);
    return reply({ error: "Chưa xử lý được kênh tivi. Hãy thử lại." }, 503);
  }
}
