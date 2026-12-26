// Bản thiết kế Khám phá đang dùng cho mọi người (lib/explore-design.ts), đổi ở trang Quản trị nội dung, mục Trang Khám phá.
// - Đường đọc công khai chỉ trả tên bản và số lần đổi, không kèm thông tin người quản trị.
// - Đổi bản cần đúng tài khoản Google quản trị và mã xác thực 6 chữ số, như mọi thao tác đổi app chính. Mỗi lần đổi là một dòng trong
//   editorial_releases, khoá "app-design:explore"; dòng mới nhất là bản đang dùng. Hai máy đổi cùng lúc thì máy sau nhận lỗi 409.
import {
  EXPLORE_DESIGN_ADMIN, EXPLORE_DESIGN_DEFAULT, EXPLORE_DESIGN_READ, isExploreDesign,
  type ExploreDesign, type ExploreDesignChange, type ExploreDesignDesk, type ExploreDesignLive,
} from "../lib/explore-design.ts";
import { HttpError, bodyJson } from "./account-service.ts";
import { acceptCode, authenticator, checkAdminMutation, editorialErrorBody, requireOwner, type EditorialEnv } from "./editorial-service.ts";
import { isEditorialMfaKey } from "./editorial-mfa.ts";

const KEY = "app-design:explore", HISTORY = 6;
type Row = { revision: number; entry_json: string; published_at: number };
function fail(status: number, message: string): never { throw new HttpError(status, message); }
const reply = (data: unknown, status = 200) => Response.json(data, { status, headers: { "Cache-Control": "no-store, private", "Vary": "Cookie", "X-Content-Type-Options": "nosniff" } });
/** Bản đã ghi không còn trong app (mã mới đã gỡ) thì coi như bản mặc định. */
function designOf(row: Row): ExploreDesign {
  let design: unknown;
  try { design = (JSON.parse(row.entry_json) as { design?: unknown }).design; } catch { design = null; }
  return isExploreDesign(design) ? design : EXPLORE_DESIGN_DEFAULT;
}
const readChanges = async (db: D1Database, limit: number): Promise<ExploreDesignChange[]> =>
  (await db.prepare("SELECT revision,entry_json,published_at FROM editorial_releases WHERE content_key=? ORDER BY revision DESC LIMIT ?").bind(KEY, limit).all<Row>())
    .results.map(row => ({ design: designOf(row), revision: row.revision, publishedAt: row.published_at }));
const liveOf = (latest?: ExploreDesignChange): ExploreDesignLive => ({ schemaVersion: 1, design: latest?.design ?? EXPLORE_DESIGN_DEFAULT, revision: latest?.revision ?? 0 });

async function desk(db: D1Database, env: EditorialEnv, subject: string): Promise<ExploreDesignDesk> {
  const [history, auth] = await Promise.all([readChanges(db, HISTORY), authenticator(db, subject)]);
  return { live: liveOf(history[0]), history, authenticator: auth?.enabled_at == null ? "setup" : "enabled", mfaReady: isEditorialMfaKey(env.TTL_CONTENT_MFA_KEY) };
}

export async function handleExploreDesign(request: Request, env: EditorialEnv, now = Date.now()): Promise<Response> {
  try {
    const url = new URL(request.url);
    if (url.search) fail(400, "Yêu cầu không hợp lệ.");
    if (url.pathname === EXPLORE_DESIGN_READ) {
      if (request.method !== "GET") fail(405, "Chỉ hỗ trợ đọc bản đang dùng.");
      return reply(liveOf(env.DB ? (await readChanges(env.DB, 1))[0] : undefined));
    }
    if (url.pathname !== EXPLORE_DESIGN_ADMIN) fail(404, "Không tìm thấy trang.");
    const actor = await requireOwner(request, env);
    const db = env.DB ?? fail(503, "Kho nội dung chưa sẵn sàng. Hãy thử lại sau.");
    if (request.method === "GET") return reply(await desk(db, env, actor.subject));
    if (request.method !== "POST") fail(405, "Hành động không được hỗ trợ.");
    checkAdminMutation(request);
    const input = await bodyJson(request, 1024) as Record<string, unknown> | null;
    if (!input || typeof input !== "object" || Array.isArray(input) || !isExploreDesign(input.design)) fail(400, "Chọn một bản có trong kho.");
    const key = env.TTL_CONTENT_MFA_KEY;
    if (!isEditorialMfaKey(key)) fail(503, "Xác thực hai bước chưa sẵn sàng.");
    const live = liveOf((await readChanges(db, 1))[0]);
    if (input.expectedLiveRevision !== live.revision) fail(409, "Trang Khám phá vừa đổi ở nơi khác. Hãy tải lại.");
    if (input.design === live.design) fail(409, "App đang dùng bản này rồi.");
    await acceptCode(db, actor.subject, key, input.code, now, false);
    const result = await db.prepare("INSERT INTO editorial_releases(content_key,revision,entry_json,image_id,action,restored_from,published_at,actor) SELECT ?,?,?,NULL,'publish',NULL,?,? " +
      "WHERE COALESCE((SELECT MAX(revision) FROM editorial_releases WHERE content_key=?),0)=?")
      .bind(KEY, live.revision + 1, JSON.stringify({ design: input.design }), now, actor.email, KEY, live.revision).run();
    if (Number(result.meta.changes) !== 1) fail(409, "Trang Khám phá vừa đổi ở nơi khác. Hãy tải lại.");
    return reply(await desk(db, env, actor.subject));
  } catch (error) {
    if (error instanceof HttpError) return reply(editorialErrorBody(error), error.status);
    console.error("[explore-design] Request failed", request.method);
    return reply({ error: "Chưa xử lý được trang Khám phá. Hãy thử lại." }, 503);
  }
}
