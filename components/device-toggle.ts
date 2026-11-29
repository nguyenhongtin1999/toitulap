'use client';
import { useSyncExternalStore } from 'react';

// A small on/off choice kept on this device only (for example, whether a card shows on Hôm nay).
const listeners = new Set<() => void>();
const read = (key: string) => { try { return localStorage.getItem(key) !== 'off'; } catch { return true; } };
export function useDeviceToggle(key: string) {
  const on = useSyncExternalStore(listener => { listeners.add(listener); return () => { listeners.delete(listener); }; }, () => read(key), () => true);
  const set = (next: boolean) => { try { if (next) localStorage.removeItem(key); else localStorage.setItem(key, 'off'); } catch { /* storage blocked: keep the default */ } listeners.forEach(l => l()); };
  return [on, set] as const;
}
