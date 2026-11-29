// Sổ giá chợ: the same item over time and across stores.
import type { LifeChange, LifeItem, PriceLog } from './life-spaces.ts';
import { stripVi } from './ledger.ts';

export type { PriceLog } from './life-spaces.ts';
const rid = () => 'p' + Array.from(crypto.getRandomValues(new Uint8Array(12)), b => (b % 36).toString(36)).join('');
export const priceChange = (id: string | null, day: string, log: PriceLog): LifeChange => ({ id: id ?? rid(), kind: 'price', day, data: log as unknown as Record<string, unknown> });
export type PriceEntry = { id: string; day: string; log: PriceLog };
export type PriceGroup = { key: string; item: string; unit: PriceLog['unit']; entries: PriceEntry[]; latest: PriceEntry; previous: PriceEntry | null; change: number | null; min: PriceEntry; max: PriceEntry; stores: { store: string; latest: PriceEntry }[] };
// Items group by name (accents and case ignored) and unit, so "Trứng · vỉ" and "trứng · quả" stay apart.
export function priceGroups(items: readonly LifeItem[], query = ''): PriceGroup[] {
  const q = stripVi(query);
  const map = new Map<string, PriceEntry[]>();
  for (const item of items) {
    if (item.kind !== 'price') continue;
    const log = item.data as unknown as PriceLog, key = `${stripVi(log.item)}|${log.unit}`;
    if (q && !stripVi(log.item).includes(q) && !stripVi(log.store).includes(q)) continue;
    map.set(key, [...(map.get(key) ?? []), { id: item.id, day: item.day!, log }]);
  }
  return [...map.entries()].map(([key, list]) => {
    const entries = list.sort((a, b) => b.day.localeCompare(a.day) || b.id.localeCompare(a.id)), latest = entries[0]!, previous = entries[1] ?? null;
    const byStore = new Map<string, PriceEntry>();
    for (const e of entries) { const s = e.log.store || 'Không ghi nơi mua'; if (!byStore.has(s)) byStore.set(s, e); }
    const sorted = [...entries].sort((a, b) => a.log.price - b.log.price);
    return { key, item: latest.log.item, unit: latest.log.unit, entries, latest, previous, change: previous ? Math.round((latest.log.price - previous.log.price) / previous.log.price * 100) : null, min: sorted[0]!, max: sorted[sorted.length - 1]!, stores: [...byStore.entries()].map(([store, latestAt]) => ({ store, latest: latestAt })).sort((a, b) => a.latest.log.price - b.latest.log.price) };
  }).sort((a, b) => b.latest.day.localeCompare(a.latest.day) || a.item.localeCompare(b.item, 'vi'));
}
export const knownItems = (items: readonly LifeItem[]) => { const seen = new Map<string, string>(); for (const i of items) if (i.kind === 'price') { const name = (i.data as unknown as PriceLog).item, key = stripVi(name); if (!seen.has(key)) seen.set(key, name); } return [...seen.values()].sort((a, b) => a.localeCompare(b, 'vi')); };
export const knownStores = (items: readonly LifeItem[]) => [...new Set(items.filter(i => i.kind === 'price').map(i => (i.data as unknown as PriceLog).store).filter(Boolean))].sort((a, b) => a.localeCompare(b, 'vi'));
