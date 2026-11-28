"use client";
import { useEffect, useState, useSyncExternalStore } from "react";
import { initialEditorialSnapshot, isNativeEditorialClient, readEditorialSnapshot, subscribeEditorial } from "../lib/editorial-client";
import { LAUNDRY_WEB_EDITORIAL_PATH, parseLaundryWebEditorial, type LaundryEditorialEntries, type LaundryEditorialSnapshot } from "../lib/laundry-editorial";
import {useCmsChannel} from "./use-cms-channel";
import { publishedLaundryEdits } from "../lib/editorial-release-review";

const idle = () => () => {};
export const useLaundryEditorial = (enabled = true) => useSyncExternalStore(enabled ? subscribeEditorial : idle, readEditorialSnapshot, initialEditorialSnapshot);

const webCacheKey = "editorial.ttl:laundry-web:v1";
export function useLaundryWebEditorial() {
  const native=useCmsChannel("laundry",isNativeEditorialClient());
  const [entries, setEntries] = useState<LaundryEditorialEntries>({});
  useEffect(() => {
    if (isNativeEditorialClient()) return;
    let active = true, lastFetch = 0;
    let inflight: AbortController | null = null;
    let latest: LaundryEditorialSnapshot[] | null = null;
    try {
      latest = parseLaundryWebEditorial(JSON.parse(localStorage.getItem(webCacheKey) ?? "null"));
      if (latest) setEntries(publishedLaundryEdits(latest));
    } catch { /* Built-in suggestions remain available. */ }
    const refresh = () => {
      if (inflight || navigator.onLine === false || Date.now() - lastFetch < 10_000) return;
      lastFetch = Date.now();
      const attempt = new AbortController();
      inflight = attempt;
      const timeout = window.setTimeout(() => attempt.abort(), 6500);
      void fetch(LAUNDRY_WEB_EDITORIAL_PATH, { credentials: "same-origin", cache: "no-store", redirect: "error", signal: attempt.signal })
        .then(async response => {
          if (!response.ok || !response.headers.get("Content-Type")?.includes("application/json")) return;
          const current = parseLaundryWebEditorial(await response.json());
          if (!active || !current) return;
          const prior = latest;
          latest = prior ? current.map((item, i) => item.revision > prior[i].revision ? item : prior[i]) : current;
          if (prior && latest.every((item, i) => item === prior[i])) return;
          setEntries(publishedLaundryEdits(latest));
          try { localStorage.setItem(webCacheKey, JSON.stringify({ schemaVersion: 1, releases: latest })); } catch { /* Memory fallback. */ }
        })
        .catch(() => undefined)
        .finally(() => { window.clearTimeout(timeout); inflight = null; });
    };
    const online = () => { lastFetch = 0; refresh(); };
    const resume = () => { if (document.visibilityState === "visible") refresh(); };
    refresh();
    window.addEventListener("online", online);
    window.addEventListener("focus", resume);
    document.addEventListener("visibilitychange", resume);
    return () => {
      active = false;
      inflight?.abort();
      window.removeEventListener("online", online);
      window.removeEventListener("focus", resume);
      document.removeEventListener("visibilitychange", resume);
    };
  }, []);
  return isNativeEditorialClient()?publishedLaundryEdits((native?.records??[]).flatMap(r=>r.kind==="card"?[r.snapshot as LaundryEditorialSnapshot]:[])):entries;
}
