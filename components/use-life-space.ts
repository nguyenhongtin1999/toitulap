'use client';
import { useEffect, useMemo, useSyncExternalStore } from 'react';
import { useAccount } from './account-provider';
import { LifeSpaceStore, lifeDeviceKey, type LifeSnapshot } from '../lib/life-sync';
import type { LifeChange } from '../lib/life-spaces';

const stores = new Map<string, LifeSpaceStore>();
// The shared store for one space and owner, also used by backup and restore.
export function lifeStoreFor(space: string, owner: string, member: boolean) {
  const key = `${space}|${owner}`;
  let found = stores.get(key);
  if (!found) { found = new LifeSpaceStore(space, owner, member); stores.set(key, found); }
  return found;
}
export const lifeOwner = (account: ReturnType<typeof useAccount>) => account.isMember && account.session.account?.id ? account.session.account.id : 'guest';
const loading: LifeSnapshot = { items: [], mode: 'unknown', status: 'idle', message: '', pending: 0, ready: false };
const noop = () => () => {};

// One store per space and owner, shared by every screen that shows the same records.
export function useLifeSpace(space: string) {
  const account = useAccount();
  const owner = lifeOwner(account);
  const member = owner !== 'guest';
  const store = useMemo(() => typeof window === 'undefined' ? null : lifeStoreFor(space, owner, member), [space, owner, member]);
  const snapshot = useSyncExternalStore(store?.subscribe ?? noop, store?.snapshot ?? (() => loading), () => loading);
  useEffect(() => {
    if (!store) return;
    void store.sync();
    const again = () => { void store.sync(); };
    const other = (event: StorageEvent) => { if (event.key === lifeDeviceKey(space, owner)) store.reloadFromDevice(); };
    const visible = () => { if (document.visibilityState === 'visible') again(); };
    window.addEventListener('online', again); window.addEventListener('focus', again); window.addEventListener('storage', other); document.addEventListener('visibilitychange', visible);
    return () => { window.removeEventListener('online', again); window.removeEventListener('focus', again); window.removeEventListener('storage', other); document.removeEventListener('visibilitychange', visible); };
  }, [store, space, owner]);
  return {
    ...snapshot,
    member,
    apply: (changes: LifeChange[]) => store ? store.apply(changes) : { ok: false as const, reason: 'Đang mở dữ liệu…' },
    enableAccount: () => store?.enableAccount() ?? Promise.resolve(),
    disableAccount: () => store?.disableAccount() ?? Promise.resolve(),
    retry: () => store?.sync() ?? Promise.resolve(),
  };
}
