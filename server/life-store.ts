import { accountFor, bodyJson, checkMutation, dbFor, HttpError, type AccountEnv } from './account-service.ts';
import { IdentityError } from './firebase-identity.ts';
import { LIFE_BATCH_MAX, LIFE_SPACES, checkLifeChange, isLifeSpace, lifeKindLimit, type LifeChange } from '../lib/life-spaces.ts';

export const LIFE_API = '/api/life/';
const PAGE = 500;
type Row = { id: string; kind: string; day: string | null; data_json: string; deleted: number; seq: number };

const json = (value: unknown, status = 200) => Response.json(value, { status, headers: { 'Cache-Control': 'no-store, private', 'Vary': 'Cookie, Authorization', 'X-Content-Type-Options': 'nosniff' } });

// Every statement is bound to the signed-in account; a space or id from the browser can
// never reach another person's rows. Sequence numbers only grow per account, even after a
// space is cleared, so a device's cursor never skips newer rows.
export async function handleLifeRequest(request: Request, env: AccountEnv, now = Date.now()): Promise<Response> {
  try {
    const url = new URL(request.url);
    const space = decodeURIComponent(url.pathname.slice(LIFE_API.length));
    if (!isLifeSpace(space)) throw new HttpError(404, 'Không tìm thấy mục lưu.');
    if (request.method !== 'GET') checkMutation(request);
    const { account } = await accountFor(request, env);
    const db = dbFor(env);

    if (request.method === 'GET') {
      const since = Number(url.searchParams.get('since') || 0);
      if (!Number.isSafeInteger(since) || since < 0) throw new HttpError(400, 'Mốc đồng bộ không hợp lệ.');
      const rows = await db.prepare('SELECT id, kind, day, data_json, deleted, seq FROM life_items WHERE account_id=? AND space=? AND seq>? ORDER BY seq LIMIT ?')
        .bind(account.id, space, since, PAGE + 1).all<Row>();
      const list = rows.results.slice(0, PAGE);
      const total = await db.prepare('SELECT COUNT(*) AS n FROM life_items WHERE account_id=? AND space=?').bind(account.id, space).first<{ n: number }>();
      return json({
        items: list.map(row => row.deleted ? { id: row.id, deleted: true, seq: row.seq } : { id: row.id, kind: row.kind, day: row.day, data: JSON.parse(row.data_json), seq: row.seq }),
        cursor: list.length ? list[list.length - 1].seq : since,
        more: rows.results.length > PAGE,
        total: total?.n ?? 0,
      });
    }

    if (request.method === 'DELETE') {
      // Keep only the account's highest sequence number (no content) so later rows still sort after old cursors.
      await db.batch([
        db.prepare(`INSERT INTO life_items (account_id, space, id, kind, day, data_json, deleted, seq, updated_at)
          VALUES (?1, '_seq', '_seq', '_seq', NULL, '{}', 1, (SELECT COALESCE(MAX(seq),0) FROM life_items WHERE account_id=?1), ?2)
          ON CONFLICT(account_id, space, id) DO UPDATE SET seq=excluded.seq, updated_at=excluded.updated_at`).bind(account.id, now),
        db.prepare('DELETE FROM life_items WHERE account_id=? AND space=?').bind(account.id, space),
      ]);
      return json({ ok: true });
    }

    if (request.method !== 'POST') throw new HttpError(405, 'Hành động này không được hỗ trợ.');
    const payload = await bodyJson(request, 256_000);
    const raw = Array.isArray(payload?.changes) ? payload.changes : null;
    if (!raw || raw.length === 0 || raw.length > LIFE_BATCH_MAX) throw new HttpError(400, 'Danh sách thay đổi không hợp lệ.');
    const changes: LifeChange[] = [];
    const seen = new Set<string>();
    for (const item of raw) {
      const checked = checkLifeChange(space, item);
      if (!checked.ok) throw new HttpError(400, checked.reason);
      if (seen.has(checked.change.id)) throw new HttpError(400, 'Một mục bị gửi hai lần.');
      seen.add(checked.change.id);
      changes.push(checked.change);
    }

    // Count limits per kind, on what the space would hold after this batch.
    const ids = changes.map(change => change.id);
    const existing = new Map<string, { kind: string; deleted: number }>();
    for (let i = 0; i < ids.length; i += 90) {
      const part = ids.slice(i, i + 90);
      const found = await db.prepare(`SELECT id, kind, deleted FROM life_items WHERE account_id=? AND space=? AND id IN (${part.map(() => '?').join(',')})`)
        .bind(account.id, space, ...part).all<{ id: string; kind: string; deleted: number }>();
      for (const row of found.results) existing.set(row.id, row);
    }
    for (const kind of Object.keys(LIFE_SPACES[space].kinds)) {
      const delta = changes.reduce((sum, change) => {
        const before = existing.get(change.id), was = before && !before.deleted && before.kind === kind ? 1 : 0;
        const will = 'deleted' in change ? 0 : change.kind === kind ? 1 : 0;
        return sum + will - was;
      }, 0);
      if (delta <= 0) continue;
      const count = await db.prepare('SELECT COUNT(*) AS n FROM life_items WHERE account_id=? AND space=? AND kind=? AND deleted=0').bind(account.id, space, kind).first<{ n: number }>();
      if ((count?.n ?? 0) + delta > lifeKindLimit(space, kind)) throw new HttpError(413, 'Đã đạt số mục tối đa cho phần này.');
    }

    const next = '(SELECT COALESCE(MAX(seq),0)+1 FROM life_items WHERE account_id=?1)';
    await db.batch(changes.map(change => 'deleted' in change
      ? db.prepare(`UPDATE life_items SET deleted=1, data_json='{}', day=NULL, seq=${next}, updated_at=?2 WHERE account_id=?1 AND space=?3 AND id=?4 AND deleted=0`)
        .bind(account.id, now, space, change.id)
      : db.prepare(`INSERT INTO life_items (account_id, space, id, kind, day, data_json, deleted, seq, updated_at) VALUES (?1, ?3, ?4, ?5, ?6, ?7, 0, ${next}, ?2)
          ON CONFLICT(account_id, space, id) DO UPDATE SET kind=excluded.kind, day=excluded.day, data_json=excluded.data_json, deleted=0, seq=excluded.seq, updated_at=excluded.updated_at`)
        .bind(account.id, now, space, change.id, change.kind, change.day, JSON.stringify(change.data))));
    // The device pulls afterwards from its own cursor, so changes from other devices are never skipped.
    return json({ ok: true, saved: changes.length });
  } catch (error) {
    if (error instanceof HttpError || error instanceof IdentityError) return json({ error: error.message }, error.status);
    console.error('Life store request failed', error instanceof Error ? error.message : 'unknown');
    return json({ error: 'Chưa kết nối được kho dữ liệu. Thay đổi vẫn được giữ trên máy này; hãy thử lại.' }, 503);
  }
}
