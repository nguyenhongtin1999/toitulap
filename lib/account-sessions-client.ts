// Gọi các API Thiết bị đã đăng nhập từ app. Máy đã bị đăng xuất từ xa thì báo cho AccountProvider để thoát ra.
import { SESSION_REVOKED_CODE, SESSION_REVOKED_EVENT, SESSION_REVOKED_MESSAGE } from './account-sessions.mjs';

export type AccountSession = { id: string; label: string; signedInAt: number; lastSeen: number; current: boolean };

/** Lời đáp 401 của một phiên đã bị đăng xuất từ xa (có code, hoặc đúng câu báo từ các dịch vụ khác). */
export function isRevokedReply(status: number, body: { code?: unknown; error?: unknown } | null | undefined) {
  return status === 401 && (body?.code === SESSION_REVOKED_CODE || body?.error === SESSION_REVOKED_MESSAGE);
}
export function announceRevoked() { window.dispatchEvent(new Event(SESSION_REVOKED_EVENT)); }

async function call(path: string, options: RequestInit = {}) {
  const response = await fetch(path, { signal: AbortSignal.timeout(12000), ...options, credentials: 'same-origin', cache: 'no-store', headers: { 'X-TTL-Request': '1', ...options.headers } });
  const body = await response.json().catch(() => ({ error: 'Không nhận được phản hồi hợp lệ.' }));
  if (isRevokedReply(response.status, body)) announceRevoked();
  if (!response.ok) throw new Error(typeof body?.error === 'string' ? body.error : 'Chưa kết nối được tài khoản.');
  return body as { sessions: AccountSession[]; revoked?: number };
}
export const listAccountSessions = () => call('/api/account/sessions');
export const revokeAccountSession = (accountId: string, id: string) => call('/api/account/sessions/revoke', { method: 'POST', headers: { 'Content-Type': 'application/json', 'X-TTL-Account': accountId }, body: JSON.stringify({ id }) });
export const revokeOtherAccountSessions = (accountId: string) => call('/api/account/sessions/revoke-others', { method: 'POST', headers: { 'X-TTL-Account': accountId } });

/** "Vừa dùng", "25 phút trước", "3 giờ trước", "Hôm qua", "4 ngày trước", hoặc ngày. */
export function lastSeenText(time: number, now = Date.now()) {
  const minutes = Math.max(0, Math.round((now - time) / 60000));
  if (minutes < 15) return 'Vừa dùng';
  if (minutes < 60) return `${minutes} phút trước`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours} giờ trước`;
  const days = Math.floor(hours / 24);
  if (days === 1) return 'Hôm qua';
  if (days < 7) return `${days} ngày trước`;
  return new Date(time).toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit', year: 'numeric' });
}
