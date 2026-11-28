"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { EDITORIAL_CATALOG_PATH, parseEditorialCatalog, type EditorialCatalog } from "../lib/editorial-catalog";
import type { EditorialArea } from "../lib/laundry-editorial";
import { editorialFetch } from "../lib/editorial-session";

export type EditorialCatalogRead = { phase: "loading" | "ready" | "error"; data: EditorialCatalog | null; error: string; locked?: 401 | 403 };
export function useEditorialCatalog(area: EditorialArea) {
  const [epoch, setEpoch] = useState(0);
  const [result, setResult] = useState<EditorialCatalogRead>({ phase: "loading", data: null, error: "" });
  const active = useRef<AbortController | null>(null);
  const refresh = useCallback(() => setEpoch(value => value + 1), []);
  useEffect(() => {
    const attempt = new AbortController();
    active.current = attempt;
    setResult(previous => ({ phase: "loading", data: null, error: "", locked: previous.locked }));
    const timeout = window.setTimeout(() => attempt.abort(), 8500);
    void (async () => {
      let locked: 401 | 403 | undefined;
      try {
        const response = await editorialFetch(EDITORIAL_CATALOG_PATH + "?area=" + area, {
          credentials: "same-origin", cache: "no-store", signal: attempt.signal,
        });
        if (!response.ok) {
          if (response.status === 401 || response.status === 403) locked = response.status;
          throw new Error(locked ? "Hãy đăng nhập lại bằng tài khoản quản trị để xem trạng thái." : "Chưa tải được trạng thái. Hãy thử lại.");
        }
        const data = parseEditorialCatalog(area, await response.json());
        if (!data) throw new Error("Trạng thái chưa hợp lệ. Hãy thử tải lại.");
        if (active.current === attempt && !attempt.signal.aborted) setResult({ phase: "ready", data, error: "" });
      } catch (cause) {
        if (active.current === attempt) setResult(previous => ({ phase: "error", data: null, locked: locked ?? previous.locked, error: attempt.signal.aborted
          ? "Tải trạng thái mất nhiều thời gian. Hãy thử lại."
          : cause instanceof Error ? cause.message : "Chưa tải được trạng thái. Hãy thử lại." }));
      } finally {
        window.clearTimeout(timeout);
      }
    })();
    return () => {
      if (active.current === attempt) active.current = null;
      attempt.abort();
      window.clearTimeout(timeout);
    };
  }, [area, epoch]);
  useEffect(() => {
    const visible = () => { if (document.visibilityState === "visible") refresh(); };
    document.addEventListener("visibilitychange", visible);
    return () => document.removeEventListener("visibilitychange", visible);
  }, [refresh]);
  return {
    activity: result.data && result.data.area !== area ? { phase: "loading" as const, data: null, error: "" } : result,
    refresh,
  };
}
