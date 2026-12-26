'use client';
// Bản thiết kế Khám phá đang dùng trên máy này: nhớ bản lần trước để mở là đúng ngay, rồi hỏi lại máy chủ xem người quản trị có đổi không.
import { createContext, useContext, useSyncExternalStore } from 'react';
import { EXPLORE_DESIGN_DEFAULT, EXPLORE_DESIGN_READ, isExploreDesign, parseExploreDesignLive, type ExploreDesign } from './explore-design';

const KEY = 'ttl-explore-design', AGAIN = 60_000;
let current: ExploreDesign | null = null, checkedAt = 0;
const listeners = new Set<() => void>();
function read(): ExploreDesign {
  if (current) return current;
  let kept: string | null = null;
  try { kept = localStorage.getItem(KEY); } catch { /* Trình duyệt chặn lưu trữ: dùng bản mặc định. */ }
  return current = isExploreDesign(kept) ? kept : EXPLORE_DESIGN_DEFAULT;
}
const subscribe = (listener: () => void) => { listeners.add(listener); return () => { listeners.delete(listener); }; };

/** Đổi bản trên máy này ngay (sau khi máy chủ trả lời, hoặc ngay sau khi người quản trị vừa đổi). */
export function applyExploreDesign(design: ExploreDesign) {
  if (read() === design) return;
  current = design;
  try { if (design === EXPLORE_DESIGN_DEFAULT) localStorage.removeItem(KEY); else localStorage.setItem(KEY, design); } catch { /* Không lưu được thì lần sau hỏi lại máy chủ. */ }
  for (const listener of [...listeners]) listener();
}
/** Hỏi máy chủ bản đang dùng, nhiều nhất mỗi phút một lần. Không gửi gì về người dùng; hỏi không được thì giữ bản đang có. */
export async function checkExploreDesign(now = Date.now()) {
  if (now - checkedAt < AGAIN && now >= checkedAt) return;
  checkedAt = now;
  try {
    const response = await fetch(EXPLORE_DESIGN_READ, { cache: 'no-store', credentials: 'omit' });
    const live = response.ok ? parseExploreDesignLive(await response.json()) : null;
    if (live) applyExploreDesign(live.design);
  } catch { /* Mất mạng: giữ bản đang có. */ }
}
/** Làm lúc máy rảnh, sau khi mở app: biết trước bản đang dùng và có sẵn phông tiêu đề, để mở Khám phá không thấy chữ hay giao diện đổi giữa chừng. */
export async function warmExploreDesign() {
  await checkExploreDesign();
  if (read() === 'tui-mu') await document.fonts?.load?.("20px 'Dela Gothic One'", 'Hôm nay mở được gì?').catch(() => undefined);
}
/** Trang xem thử ở Quản trị nội dung ghim một bản, không theo máy chủ. */
export const ExploreDesignPin = createContext<ExploreDesign | null>(null);
export function useExploreDesign(): ExploreDesign {
  const live = useSyncExternalStore(subscribe, read, () => EXPLORE_DESIGN_DEFAULT);
  return useContext(ExploreDesignPin) ?? live;
}
