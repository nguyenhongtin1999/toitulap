import {
  DEFAULT_LAUNDRY_EDITORIAL, LAUNDRY_EDITORIAL_PATH, EDITORIAL_IMAGE_MAX, EDITORIAL_IMAGE_TYPES,
  LAUNDRY_EDITORIAL_ID, isEditorialImageId, parseLaundryEditorialSnapshot, editorialImagePath, type LaundryEditorialId, type LaundryEditorialSnapshot,
} from "./laundry-editorial.ts";

import {CMS_READ,cmsArea,cmsImagePath,isCmsGuideId} from "./guide-cms.ts";
import {editorialCardsFor} from "./editorial-directory.ts";

export function parseEditorialOrigin(value: unknown): string | null {
  if (typeof value !== "string" || !value.trim()) return null;
  try {
    const url = new URL(value.trim());
    return url.protocol === "https:" && !url.username && !url.password && !url.port &&
      url.pathname === "/" && !url.search && !url.hash ? url.origin : null;
  } catch { return null; }
}

export function isNativeEditorialRead(url: URL, method: string, origin: string | null) {
  if (!origin || url.origin !== origin || method.toUpperCase() !== "GET" || url.search || url.hash) return false;
  if(url.pathname.startsWith(CMS_READ+"/")){
    try{const [area,...parts]=url.pathname.slice(CMS_READ.length+1).split("/").map(decodeURIComponent);
      return cmsArea(area)&&(!parts.length||parts.length===3&&parts[0]==="images"&&isEditorialImageId(parts[2])&&(isCmsGuideId(area,parts[1])||editorialCardsFor(area).some(c=>c.id===parts[1])));}
    catch{return false;}
  }
  return url.pathname === LAUNDRY_EDITORIAL_PATH ||
    (url.pathname.startsWith(LAUNDRY_EDITORIAL_PATH + "/images/") &&
     isEditorialImageId(url.pathname.slice((LAUNDRY_EDITORIAL_PATH + "/images/").length)));
}

// undefined is the web client; null is a native build with no configured public feed.
let nativeOrigin: string | null | undefined;
export function configureNativeEditorial(value: unknown) {
  return nativeOrigin = parseEditorialOrigin(value);
}
export function isNativeEditorialClient() { return nativeOrigin !== undefined; }
export function readEditorialOrigin() {
  if (nativeOrigin !== undefined) return nativeOrigin;
  const origin = typeof window === "undefined" ? "" : window.location?.origin || "";
  return /^https?:\/\//.test(origin) ? origin : null;
}
const readOrigin=readEditorialOrigin;
const credentials = (): RequestCredentials => nativeOrigin === undefined ? "same-origin" : "omit";
const cacheKey = (origin: string) => "editorial.ttl:laundry-rescue:v1:" + origin;
export const initialEditorialSnapshot = () => DEFAULT_LAUNDRY_EDITORIAL;
let loadedOrigin = "";
let current = initialEditorialSnapshot();
let inflight: Promise<void> | null = null;
let lastRefresh = 0;
const listeners = new Set<() => void>();
export const readEditorialSnapshot = () => current;
type EditorialSyncPhase = "not-configured" | "checking" | "connected" | "offline" | "unavailable";
let syncState: { phase: EditorialSyncPhase; revision: number } = { phase: "not-configured", revision: 0 };
const syncListeners = new Set<() => void>();
export const readEditorialSyncState = () => syncState;
function setSyncPhase(phase: EditorialSyncPhase) {
  if (syncState.phase === phase && syncState.revision === current.revision) return;
  syncState = { phase, revision: current.revision };
  for (const listener of syncListeners) listener();
}

function setSnapshot(snapshot: LaundryEditorialSnapshot) {
  current = snapshot;
  for (const listener of listeners) listener();
}

export function acceptEditorialSnapshot(value: unknown, previous: LaundryEditorialSnapshot): LaundryEditorialSnapshot {
  const next = parseLaundryEditorialSnapshot(value);
  return next && next.revision > previous.revision ? next : previous;
}

function warm(origin: string) {
  if (loadedOrigin === origin) return;
  loadedOrigin = origin;
  try {
    const raw = localStorage.getItem(cacheKey(origin));
    const loaded = raw && parseLaundryEditorialSnapshot(JSON.parse(raw));
    if (loaded) setSnapshot(loaded);
  } catch { /* The bundled card remains available. */ }
}

export function refreshEditorial(force = false) {
  const origin = readOrigin();
  if (!origin) { setSyncPhase("not-configured"); return; }
  warm(origin);
  if (navigator.onLine === false) { setSyncPhase("offline"); return; }
  if (inflight || (!force && Date.now() - lastRefresh < 15_000)) return;
  lastRefresh = Date.now();
  setSyncPhase("checking");
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), 6500);
  inflight = fetch(new URL(LAUNDRY_EDITORIAL_PATH, origin), {
    credentials: credentials(), signal: controller.signal, cache: "no-store", redirect: "error",
  }).then(async response => {
    if (!response.ok || !response.headers.get("Content-Type")?.includes("application/json")) { setSyncPhase("unavailable"); return; }
    const published = parseLaundryEditorialSnapshot(await response.json());
    if (!published || published.revision < current.revision) { setSyncPhase("unavailable"); return; }
    if (published.revision > current.revision) {
      setSnapshot(published);
      try { localStorage.setItem(cacheKey(origin), JSON.stringify(published)); } catch { /* In-memory fallback. */ }
    }
    setSyncPhase("connected");
  }).catch(() => { setSyncPhase(navigator.onLine === false ? "offline" : "unavailable"); }).finally(() => {
    clearTimeout(timer);
    inflight = null;
  });
}

const resume = () => { if (document.visibilityState === "visible") refreshEditorial(); };
const online = () => refreshEditorial(true);
const offline = () => setSyncPhase("offline");
export function subscribeEditorial(listener: () => void) {
  listeners.add(listener);
  if (listeners.size === 1) {
    window.addEventListener("online", online);
    window.addEventListener("offline", offline);
    window.addEventListener("focus", resume);
    document.addEventListener("visibilitychange", resume);
  }
  refreshEditorial();
  return () => {
    listeners.delete(listener);
    if (!listeners.size) {
      window.removeEventListener("online", online);
      window.removeEventListener("offline", offline);
      window.removeEventListener("focus", resume);
      document.removeEventListener("visibilitychange", resume);
    }
  };
}

export function subscribeEditorialSyncState(listener: () => void) {
  syncListeners.add(listener);
  const unsubscribe = subscribeEditorial(() => {});
  return () => { syncListeners.delete(listener); unsubscribe(); };
}

export async function getEditorialImage(id: string, signal: AbortSignal, cardId: LaundryEditorialId = LAUNDRY_EDITORIAL_ID): Promise<Blob | null> {
  const origin = readOrigin();
  if (!origin || !isEditorialImageId(id)) return null;
  const url = new URL(isNativeEditorialClient()&&cardId!==LAUNDRY_EDITORIAL_ID?cmsImagePath("laundry",cardId,id):editorialImagePath(id,false,cardId),origin).href;
  const cache = typeof caches === "undefined" ? null : await caches.open("ttl-editorial-illustrations-v1").catch(() => null);
  const cached = await cache?.match(url).catch(() => undefined);
  if (cached) return cached.blob();
  const response = await fetch(url, { credentials: credentials(), signal, redirect: "error" });
  if (!response.ok || !EDITORIAL_IMAGE_TYPES.some(type => type === response.headers.get("Content-Type"))) return null;
  const saved = response.clone();
  const blob = await response.blob();
  if (!blob.size || blob.size > EDITORIAL_IMAGE_MAX) return null;
  if (cache) await cache.put(url, saved).catch(() => undefined);
  return blob;
}
