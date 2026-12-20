// Thiết bị đã đăng nhập (Đợt 3, mục 3.2). Mỗi lần đăng nhập Firebase có một auth_time riêng, giữ nguyên khi token
// được làm mới, nên (tài khoản, auth_time) là một phiên. Đăng xuất từ xa đánh dấu revoked_at; từ đó mọi yêu cầu
// mang token của lần đăng nhập ấy đều bị từ chối, kể cả token làm mới sau đó. Muốn dùng lại phải đăng nhập lại.
import { SESSION_REVOKED_CODE, SESSION_REVOKED_MESSAGE } from '../lib/account-sessions.mjs';
import { IdentityError } from './firebase-identity.ts';

type Db = D1Database;
type Row = { auth_time: number; label: string; created_at: number; last_seen: number };
/** Là một lỗi xác thực (401) để mọi dịch vụ dùng accountFor trả về đúng lỗi; app nhận ra qua code hoặc câu báo. */
export class SessionRevokedError extends IdentityError {
  code = SESSION_REVOKED_CODE;
  constructor() { super(401, SESSION_REVOKED_MESSAGE); }
}
/** Lần dùng gần nhất chỉ ghi lại sau mỗi 10 phút để không ghi D1 ở mọi yêu cầu. */
export const SESSION_SEEN_STEP = 10 * 60 * 1000;
const LIST_LIMIT = 30;

/** Tên thiết bị dễ hiểu từ User-Agent, ví dụ "iPhone · Safari" hay "Android · Ứng dụng Tôi Tự Lập". */
export function deviceLabel(userAgent: string | null | undefined) {
  const ua = String(userAgent || '').slice(0, 400);
  const platform = /iPhone/.test(ua) ? 'iPhone' : /iPad/.test(ua) ? 'iPad' : /Android/.test(ua) ? 'Android'
    : /Macintosh|Mac OS X/.test(ua) ? 'Mac' : /Windows/.test(ua) ? 'Windows' : /CrOS/.test(ua) ? 'Chromebook' : /Linux/.test(ua) ? 'Linux' : 'Thiết bị khác';
  const browser = /; wv\)/.test(ua) ? 'Ứng dụng Tôi Tự Lập' : /EdgA?\/|Edg\//.test(ua) ? 'Edge' : /SamsungBrowser/.test(ua) ? 'Samsung Internet'
    : /Firefox\/|FxiOS/.test(ua) ? 'Firefox' : /OPR\/|Opera/.test(ua) ? 'Opera' : /CriOS|Chrome\//.test(ua) ? 'Chrome' : /Safari\//.test(ua) ? 'Safari' : 'Trình duyệt';
  return `${platform} · ${browser}`;
}

/** Ghi nhận lần dùng của phiên này; phiên đã bị đăng xuất từ xa thì báo lỗi. */
export async function touchSession(db: Db, accountId: string, authTime: number, userAgent: string | null, now = Date.now()) {
  if (!Number.isSafeInteger(authTime) || authTime <= 0) return;
  let row: { last_seen: number; revoked_at: number | null } | null;
  try {
    row = await db.prepare('SELECT last_seen, revoked_at FROM account_sessions WHERE account_id = ? AND auth_time = ?').bind(accountId, authTime).first();
  } catch (error) {
    // Bảng chưa có (bản dữ liệu chưa chạy migration): tài khoản vẫn dùng được, chỉ chưa có danh sách thiết bị.
    if (/no such table/i.test(String((error as Error)?.message))) return;
    throw error;
  }
  if (row?.revoked_at) throw new SessionRevokedError();
  if (!row) {
    await db.prepare('INSERT INTO account_sessions (account_id, auth_time, label, created_at, last_seen) VALUES (?, ?, ?, ?, ?) ON CONFLICT(account_id, auth_time) DO NOTHING')
      .bind(accountId, authTime, deviceLabel(userAgent), now, now).run();
    return;
  }
  if (now - row.last_seen >= SESSION_SEEN_STEP) {
    await db.prepare('UPDATE account_sessions SET last_seen = ?, label = ? WHERE account_id = ? AND auth_time = ? AND revoked_at IS NULL')
      .bind(now, deviceLabel(userAgent), accountId, authTime).run();
  }
}

/** Các thiết bị còn đăng nhập, máy đang dùng đứng đầu. */
export async function listSessions(db: Db, accountId: string, currentAuthTime: number) {
  const { results } = await db.prepare(`SELECT auth_time, label, created_at, last_seen FROM account_sessions WHERE account_id = ? AND revoked_at IS NULL ORDER BY last_seen DESC LIMIT ${LIST_LIMIT}`).bind(accountId).all<Row>();
  return (results || []).map(row => ({ id: String(row.auth_time), label: row.label || 'Thiết bị khác', signedInAt: row.created_at, lastSeen: row.last_seen, current: row.auth_time === currentAuthTime }))
    .sort((a, b) => Number(b.current) - Number(a.current));
}

/** Đăng xuất từ xa một thiết bị (không phải máy đang dùng). Trả về false khi không tìm thấy. */
export async function revokeSession(db: Db, accountId: string, id: unknown, currentAuthTime: number, now = Date.now()) {
  const authTime = typeof id === 'string' && /^\d{1,12}$/.test(id) ? Number(id) : NaN;
  if (!Number.isSafeInteger(authTime)) return 'invalid' as const;
  if (authTime === currentAuthTime) return 'current' as const;
  const result = await db.prepare('UPDATE account_sessions SET revoked_at = ? WHERE account_id = ? AND auth_time = ? AND revoked_at IS NULL').bind(now, accountId, authTime).run();
  return Number(result.meta?.changes ?? 0) > 0 ? 'revoked' as const : 'missing' as const;
}

/** Đăng xuất mọi thiết bị khác, giữ máy đang dùng. Trả về số thiết bị đã đăng xuất. */
export async function revokeOtherSessions(db: Db, accountId: string, currentAuthTime: number, now = Date.now()) {
  const result = await db.prepare('UPDATE account_sessions SET revoked_at = ? WHERE account_id = ? AND auth_time != ? AND revoked_at IS NULL').bind(now, accountId, currentAuthTime).run();
  return Number(result.meta?.changes ?? 0);
}
