"use client";

import {useEffect,useMemo,useState} from "react";
import {useCmsChannel} from "./use-cms-channel";
import { isNativeEditorialClient } from "../lib/editorial-client";
import { editorialFeedPath, parseEditorialWebReleases, type EditorialWebReleases } from "../lib/editorial-directory";
import type { WebEditorialArea } from "../lib/laundry-editorial";

const empty: EditorialWebReleases = new Map();

export function useWebEditorial(area: WebEditorialArea) {
  const native=useCmsChannel(area,isNativeEditorialClient());
  const nativeReleases=useMemo<EditorialWebReleases>(()=>new Map((native?.records??[]).flatMap(r=>r.kind==="card"?[[r.id,r.snapshot]]:[])),[native]);
  const [display, setDisplay] = useState<{ area: WebEditorialArea; releases: EditorialWebReleases } | null>(null);
  useEffect(() => {
    if (typeof window === "undefined" || typeof document === "undefined" || typeof window.fetch !== "function" || isNativeEditorialClient()) return;
    const key = "editorial.ttl:" + area + ":v1";
    let current = new Map(empty), active = true, checked = 0;
    let pending: AbortController | null = null;
    try {
      const saved = parseEditorialWebReleases(area, JSON.parse(window.localStorage.getItem(key) ?? "null"));
      if (saved?.size) { current = saved; setDisplay({ area, releases: saved }); }
    } catch { /* The bundled catalogue is always usable. */ }
    const refresh = () => {
      if (pending || navigator.onLine === false || Date.now() - checked < 10_000) return;
      checked = Date.now();
      const controller = new AbortController();
      pending = controller;
      const timeout = setTimeout(() => controller.abort(), 6500);
      void window.fetch(editorialFeedPath(area), { credentials: "same-origin", cache: "no-store", redirect: "error", signal: controller.signal })
        .then(async response => {
          if (!response.ok || !response.headers.get("Content-Type")?.includes("application/json")) return;
          const latest = parseEditorialWebReleases(area, await response.json());
          if (!active || !latest) return;
          const next = new Map(current);
          let changed = false;
          for (const [id, record] of latest) {
            if (record.revision > (next.get(id)?.revision ?? 0)) { next.set(id, record); changed = true; }
          }
          if (!changed) return;
          current = next;
          setDisplay({ area, releases: current });
          try { window.localStorage.setItem(key, JSON.stringify({ schemaVersion: 1, releases: [...current.values()] })); } catch { /* Memory fallback. */ }
        })
        .catch(() => undefined)
        .finally(() => { clearTimeout(timeout); pending = null; });
    };
    const resume = () => { if (document.visibilityState === "visible") refresh(); };
    const online = () => { checked = 0; refresh(); };
    refresh();
    window.addEventListener("online", online);
    window.addEventListener("focus", resume);
    document.addEventListener("visibilitychange", resume);
    return () => {
      active = false;
      pending?.abort();
      window.removeEventListener("online", online);
      window.removeEventListener("focus", resume);
      document.removeEventListener("visibilitychange", resume);
    };
  }, [area]);
  return isNativeEditorialClient()?nativeReleases:display?.area===area?display.releases:empty;
}
