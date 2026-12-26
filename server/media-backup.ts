// Sao lưu ảnh và tệp trong R2 sang một bucket riêng (MEDIA_BACKUP), chạy theo lịch mỗi giờ.
// - Mỗi lượt so một đoạn của bucket chính với bucket sao lưu theo thứ tự tên khoá, chép tệp mới/đổi.
// - Tệp đã biến mất ở bucket chính được giữ trong bản sao tối đa 30 ngày (để cứu ảnh xoá nhầm),
//   trừ khi tài khoản chủ ảnh đã bị xoá: khi đó bản sao bị xoá ngay.
// - Trạng thái nằm ở _backup/state.json trong bucket sao lưu; không ghi gì vào bucket chính.
// Tệp này không import gì để kiểm thử chạy trực tiếp bằng Node.

export type MediaObject = {
  key: string;
  etag: string;
  size: number;
  httpMetadata?: Record<string, unknown>;
  customMetadata?: Record<string, string>;
};
export type MediaBody = MediaObject & { arrayBuffer(): Promise<ArrayBuffer> };
export type MediaList = { objects: MediaObject[]; truncated: boolean; cursor?: string };
export type MediaBucket = {
  list(options: { startAfter?: string; cursor?: string; limit?: number; include?: ("httpMetadata" | "customMetadata")[] }): Promise<MediaList>;
  get(key: string): Promise<MediaBody | null>;
  put(key: string, value: ArrayBuffer | string, options?: { httpMetadata?: Record<string, unknown>; customMetadata?: Record<string, string>; onlyIf?: { etagMatches?: string } }): Promise<{ etag: string } | null>;
  delete(keys: string | string[]): Promise<unknown>;
};
export type MediaBackupOptions = {
  now?: number;
  /** Số khoá đọc ở bucket chính mỗi lượt. */
  listLimit?: number;
  /** Số tệp chép tối đa mỗi lượt. */
  copyLimit?: number;
  /** Trả về các mã tài khoản còn tồn tại trong số mã được hỏi. */
  accountsThatExist?: (ids: string[]) => Promise<Set<string>>;
  /** MD5 dạng hex, để đọc lại một bản sao và so với etag của bucket chính. */
  md5?: (bytes: ArrayBuffer) => Promise<string | null>;
};

export const MEDIA_BACKUP_STATE = "_backup/state.json";
export const MEDIA_BACKUP_RETENTION_MS = 30 * 86_400_000;
export const MEDIA_BACKUP_MAX_BYTES = 50 * 1024 * 1024;
const INTERNAL = "_backup/";
const OWNED = /^(avatars|wallpapers|memories|garments|community)\/([A-Za-z0-9_-]{1,80})\//;

type Pass = { startedAt: number; objects: number; bytes: number; copied: number; identical: number; failed: number; skippedLarge: number };
export type MediaBackupState = {
  version: 1;
  cursor: string;
  missing: Record<string, number>;
  pass: Pass;
  lastFullPass: (Pass & { finishedAt: number; keptAfterDelete: number; purged: number }) | null;
  purgedThisPass: number;
  lastRun: { at: number; copied: number; purged: number; failed: number; complete: boolean } | null;
  lastVerify: { at: number; ok: boolean; method: "md5" | "size" } | null;
};

const freshPass = (now: number): Pass => ({ startedAt: now, objects: 0, bytes: 0, copied: 0, identical: 0, failed: 0, skippedLarge: 0 });
export const freshMediaBackupState = (now: number): MediaBackupState => ({ version: 1, cursor: "", missing: {}, pass: freshPass(now), lastFullPass: null, purgedThisPass: 0, lastRun: null, lastVerify: null });
/** Chủ của ảnh thuộc tài khoản (avatars/<mã>/…); null với ảnh biên tập. */
export const mediaOwner = (key: string) => key.match(OWNED)?.[2] ?? null;

function readState(text: string | null, now: number): MediaBackupState {
  if (!text) return freshMediaBackupState(now);
  try {
    const parsed = JSON.parse(text) as Partial<MediaBackupState>;
    if (parsed?.version !== 1 || typeof parsed.cursor !== "string" || typeof parsed.missing !== "object" || !parsed.pass) return freshMediaBackupState(now);
    return { ...freshMediaBackupState(now), ...parsed } as MediaBackupState;
  } catch {
    return freshMediaBackupState(now);
  }
}

export async function runMediaBackup(source: MediaBucket, backup: MediaBucket, options: MediaBackupOptions = {}) {
  const now = options.now ?? Date.now(), listLimit = options.listLimit ?? 1000, copyLimit = options.copyLimit ?? 50;
  const stored = await backup.get(MEDIA_BACKUP_STATE);
  const state = readState(stored ? new TextDecoder().decode(await stored.arrayBuffer()) : null, now);
  const from = state.cursor;

  // 1. Một đoạn của bucket chính, bắt đầu sau con trỏ.
  const page = await source.list({ ...(from ? { startAfter: from } : {}), limit: listLimit, include: ["httpMetadata", "customMetadata"] });
  let end: string | null = page.truncated && page.objects.length ? page.objects[page.objects.length - 1].key : null;

  // 2. Cùng đoạn đó ở bucket sao lưu.
  const copies = new Map<string, MediaObject>();
  let backupCursor: string | undefined, lastBackupKey: string | null = null, covered = false;
  for (let round = 0; round < 10 && !covered; round++) {
    const listed = await backup.list({ ...(backupCursor ? { cursor: backupCursor } : from ? { startAfter: from } : {}), limit: 1000, include: ["customMetadata"] });
    for (const object of listed.objects) {
      if (end !== null && object.key > end) { covered = true; break; }
      lastBackupKey = object.key;
      if (!object.key.startsWith(INTERNAL)) copies.set(object.key, object);
    }
    if (!listed.truncated) covered = true;
    backupCursor = listed.cursor;
  }
  // Bucket sao lưu có quá nhiều khoá thừa trong đoạn này: thu hẹp đoạn tới khoá cuối đã đọc.
  if (!covered && lastBackupKey !== null) end = lastBackupKey;
  const inRange = (key: string) => key > from && (end === null || key <= end);
  const originals = page.objects.filter((object) => !object.key.startsWith(INTERNAL) && inRange(object.key));

  // 3. Chép tệp mới hoặc đã đổi.
  let copied = 0, failed = 0, stoppedAt: string | null = null, processed: string | null = null;
  for (const object of originals) {
    delete state.missing[object.key];
    const copy = copies.get(object.key);
    if (copy && copy.customMetadata?.sourceEtag === object.etag) {
      state.pass.objects++; state.pass.bytes += object.size;
      if (copy.etag === object.etag) state.pass.identical++;
      processed = object.key;
      continue;
    }
    if (copied >= copyLimit) { stoppedAt = object.key; break; }
    try {
      if (object.size > MEDIA_BACKUP_MAX_BYTES) { state.pass.skippedLarge++; processed = object.key; continue; }
      const body = await source.get(object.key);
      if (body) {
        const written = await backup.put(object.key, await body.arrayBuffer(), {
          httpMetadata: body.httpMetadata,
          customMetadata: { ...(body.customMetadata ?? {}), sourceEtag: body.etag, backedUpAt: String(now) },
        });
        copied++; state.pass.copied++; state.pass.objects++; state.pass.bytes += body.size;
        if (written?.etag === body.etag) state.pass.identical++;
      }
    } catch {
      failed++; state.pass.failed++;
    }
    processed = object.key;
  }
  // Dừng giữa chừng vì đủ số tệp chép: chỉ xét phần đã đi qua.
  if (stoppedAt !== null) end = processed ?? from;

  // 4. Bản sao không còn tệp gốc: giữ 30 ngày, hoặc xoá ngay nếu tài khoản chủ đã bị xoá.
  const present = new Set(originals.map((object) => object.key));
  const orphans = [...copies.keys()].filter((key) => inRange(key) && !present.has(key));
  const owners = [...new Set(orphans.map(mediaOwner).filter((id): id is string => id !== null))];
  const living = owners.length && options.accountsThatExist ? await options.accountsThatExist(owners) : null;
  const purge: string[] = [];
  for (const key of orphans) {
    const owner = mediaOwner(key);
    if (owner && living && !living.has(owner)) { purge.push(key); continue; }
    const since = state.missing[key];
    if (since === undefined) state.missing[key] = now;
    else if (now - since >= MEDIA_BACKUP_RETENTION_MS) purge.push(key);
  }
  for (let i = 0; i < purge.length; i += 500) await backup.delete(purge.slice(i, i + 500));
  for (const key of purge) delete state.missing[key];
  // Mục theo dõi mà bản sao đã không còn (ví dụ đã xoá khi xoá tài khoản).
  for (const key of Object.keys(state.missing)) if (inRange(key) && !copies.has(key)) delete state.missing[key];
  state.purgedThisPass += purge.length;

  // 5. Thỉnh thoảng đọc lại một bản sao để chắc nó đọc được và giống bản gốc.
  const sample = originals.find((object) => object.key === processed) ?? null;
  if (sample && (!state.lastVerify || now - state.lastVerify.at >= 86_400_000)) {
    try {
      const copy = await backup.get(sample.key);
      if (copy) {
        const bytes = await copy.arrayBuffer(), digest = options.md5 ? await options.md5(bytes).catch(() => null) : null;
        const plain = sample.etag.replace(/"/g, "");
        state.lastVerify = digest && /^[0-9a-f]{32}$/i.test(plain)
          ? { at: now, ok: digest.toLowerCase() === plain.toLowerCase(), method: "md5" }
          : { at: now, ok: bytes.byteLength === sample.size, method: "size" };
      }
    } catch {
      state.lastVerify = { at: now, ok: false, method: "size" };
    }
  }

  // 6. Con trỏ: hết bucket thì chốt một vòng đầy đủ và quay lại từ đầu.
  const complete = end === null && stoppedAt === null;
  if (complete) {
    state.lastFullPass = { ...state.pass, finishedAt: now, keptAfterDelete: Object.keys(state.missing).length, purged: state.purgedThisPass };
    state.pass = freshPass(now); state.purgedThisPass = 0; state.cursor = "";
  } else state.cursor = end ?? from;
  state.lastRun = { at: now, copied, purged: purge.length, failed, complete };
  await backup.put(MEDIA_BACKUP_STATE, JSON.stringify(state), { httpMetadata: { contentType: "application/json" }, ...(stored ? { onlyIf: { etagMatches: stored.etag } } : {}) });
  return state;
}

type AccountsDb = { prepare(sql: string): { bind(...values: unknown[]): { all<T>(): Promise<{ results: T[] }> } } };
/** Mã tài khoản còn tồn tại, hỏi theo từng nhóm 50 mã. */
export async function accountsThatExist(db: AccountsDb, ids: string[]) {
  const found = new Set<string>();
  for (let i = 0; i < ids.length; i += 50) {
    const chunk = ids.slice(i, i + 50);
    const rows = await db.prepare(`SELECT id FROM accounts WHERE id IN (${chunk.map(() => "?").join(",")})`).bind(...chunk).all<{ id: string }>();
    for (const row of rows.results) found.add(row.id);
  }
  return found;
}
/** MD5 của Workers (crypto.subtle hỗ trợ MD5 trên Cloudflare); nơi khác trả null. */
export async function workersMd5(bytes: ArrayBuffer) {
  try {
    const digest = await crypto.subtle.digest("MD5", bytes);
    return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, "0")).join("");
  } catch {
    return null;
  }
}
