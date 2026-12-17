'use client';
// Phần của app được tải riêng (không nằm trong gói chính): tải ngay khi mở, hoặc tải sẵn lúc máy rảnh.
import { useCallback, useEffect, useState } from 'react';
import type { ModuleLoader } from '../lib/module-loader';

/** Chờ bao lâu sau khi mở app thì tải sẵn, nếu trình duyệt không báo lúc rảnh. */
export const LAZY_PREFETCH_MS = 2000;

type IdleWindow = Window & { requestIdleCallback?: (callback: () => void, options?: { timeout: number }) => number; cancelIdleCallback?: (id: number) => void };

/** Người dùng bật Tiết kiệm dữ liệu (Save-Data): chỉ tải khi mở, không tải sẵn. */
export function saveDataOn(): boolean {
  return typeof navigator !== 'undefined' && !!(navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData;
}

/** Gọi callback lúc máy rảnh, hoặc sau LAZY_PREFETCH_MS nếu trình duyệt không báo lúc rảnh. Trả về hàm huỷ. */
export function whenIdle(callback: () => void): () => void {
  const idle = window as IdleWindow;
  if (idle.requestIdleCallback && idle.cancelIdleCallback) {
    const id = idle.requestIdleCallback(callback, { timeout: LAZY_PREFETCH_MS * 2 });
    return () => idle.cancelIdleCallback?.(id);
  }
  const timer = window.setTimeout(callback, LAZY_PREFETCH_MS);
  return () => window.clearTimeout(timer);
}

/**
 * open: phần này đang được mở, cần tải ngay.
 * prefetch: khi chưa mở thì có tải sẵn lúc máy rảnh không (để lần mở đầu không phải chờ, kể cả khi mất mạng sau đó).
 *   true: tải sẵn, trừ khi người dùng bật Tiết kiệm dữ liệu. 'always': luôn tải sẵn (hướng dẫn sự cố, cần có cả khi mất mạng).
 */
export function useLazyModule<T>(loader: ModuleLoader<T>, open: boolean, prefetch: boolean | 'always' = true) {
  const [loaded, setLoaded] = useState<T | null>(() => loader.peek());
  const [failures, setFailures] = useState(0);
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    if (loaded || (!open && (!prefetch || (prefetch !== 'always' && saveDataOn())))) return;
    let live = true;
    const start = () => { loader.load().then(value => { if (live) setLoaded(() => value); }, () => { if (live && open) setFailures(count => count + 1); }); };
    if (open) { start(); return () => { live = false; }; }
    const cancel = whenIdle(start);
    return () => { live = false; cancel(); };
  }, [loader, loaded, open, prefetch, attempt]);
  const retry = useCallback(() => setAttempt(value => value + 1), []);
  return { module: loaded, failures: loaded ? 0 : failures, retry };
}

/** Hiện ở chỗ của một màn hình khi phần mã của nó chưa tải xong hoặc tải lỗi. */
export function LazySectionWaiting({ name, failures, onRetry, note }: { name: string; failures: number; onRetry: () => void; note?: string }) {
  if (!failures) return <div className="lazy-section-waiting" role="status"><p>Đang mở {name}…</p></div>;
  return <div className="lazy-section-waiting" role="alert">
    <p>Chưa mở được {name}. Kiểm tra kết nối mạng rồi thử lại.</p>
    {note && <p className="lazy-section-note">{note}</p>}
    {failures < 2
      ? <button type="button" onClick={onRetry}>Thử lại</button>
      : <button type="button" onClick={() => window.location.reload()}>Tải lại ứng dụng</button>}
  </div>;
}
