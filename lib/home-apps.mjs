import {liveAppIds} from './retired-apps.mjs';
export const HOME_APPS_KEY = 'ttl-os-home-apps';
export const DEFAULT_HOME_APPS = ['incident','money','meal','homecare','message','laundry','documents','clothing','transport','mood','health'];

export function restoreHomeApps(raw, allowedIds) {
  const allowed = new Set(allowedIds);
  const fallback = () => DEFAULT_HOME_APPS.filter(id => allowed.has(id));
  if (raw == null) return fallback();
  let parsed;
  try { parsed = JSON.parse(raw); } catch { return fallback(); }
  if (!Array.isArray(parsed)) return fallback();
  // Biểu tượng của trang đã gỡ được thay bằng trang thay thế, đứng đúng chỗ cũ.
  return liveAppIds(parsed).filter(id => typeof id === 'string' && allowed.has(id));
}

export function addHomeApp(ids, id, allowedIds) {
  return allowedIds.includes(id) && !ids.includes(id) ? [...ids, id] : ids;
}

export function removeHomeApp(ids, id) {
  return ids.filter(current => current !== id);
}

export function moveHomeApp(ids, id, position) {
  const from = ids.indexOf(id);
  if (from < 0 || !Number.isInteger(position)) return ids;
  const to = Math.max(0, Math.min(ids.length - 1, position));
  if (to === from) return ids;
  const next = [...ids];
  next.splice(from, 1);
  next.splice(to, 0, id);
  return next;
}
