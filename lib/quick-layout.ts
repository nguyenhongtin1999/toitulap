import { normalizeQuickLayout, type LifeChange, type LifeItem, type QuickLayout } from './life-spaces.ts';

// Xem nhanh, đợt 3: ghim, ẩn và sắp xếp Các góc sống.
// Góc đã ghim đứng đầu, sau đó là các góc khác; trong mỗi nhóm giữ thứ tự bạn xếp. Góc ẩn không hiện trong lưới.
// Lưu là một mục của sổ "quickview": trên máy này trước, chỉ lên tài khoản khi bạn chọn Lưu vào tài khoản.
export type { QuickLayout };
export type ArrangedArea = { key: string; pinned: boolean; hidden: boolean };

export const QUICK_LAYOUT_SPACE = 'quickview';
export const EMPTY_QUICK_LAYOUT: QuickLayout = { order: [], pinned: [], hidden: [] };

/** The saved layout among the space's items, or the default when nothing valid is saved. */
export function readQuickLayout(items: readonly LifeItem[]): QuickLayout {
  const saved = items.find(item => item.id === 'layout' && item.kind === 'layout');
  return (saved && normalizeQuickLayout(saved.id, saved.day, saved.data)) || EMPTY_QUICK_LAYOUT;
}

/** The change that stores a layout; the default layout removes the saved row instead. */
export function quickLayoutChange(layout: QuickLayout): LifeChange {
  return isDefaultLayout(layout) ? { id: 'layout', deleted: true } : { id: 'layout', kind: 'layout', day: null, data: { ...layout } };
}

export const isDefaultLayout = (layout: QuickLayout) => !layout.order.length && !layout.pinned.length && !layout.hidden.length;

// Known corners only, saved order first, new corners (added to the app later) at the end in the app's order.
function fullOrder(layout: QuickLayout, keys: readonly string[]) {
  const known = layout.order.filter(key => keys.includes(key));
  return [...known, ...keys.filter(key => !known.includes(key))];
}

/** Every corner in display order: pinned first, then the rest, each group in the saved order. */
export function arrangeAreas(layout: QuickLayout, keys: readonly string[]): ArrangedArea[] {
  const order = fullOrder(layout, keys), hidden = new Set(layout.hidden.filter(key => keys.includes(key)));
  const pinned = new Set(layout.pinned.filter(key => keys.includes(key) && !hidden.has(key)));
  return [...order.filter(key => pinned.has(key)), ...order.filter(key => !pinned.has(key))].map(key => ({ key, pinned: pinned.has(key), hidden: hidden.has(key) }));
}

// Keep only what differs from the default, so an unchanged layout is not stored at all.
function tidy(order: string[], pinned: string[], hidden: string[], keys: readonly string[]): QuickLayout {
  const same = order.length === keys.length && order.every((key, index) => key === keys[index]);
  return { order: same ? [] : order, pinned: order.filter(key => pinned.includes(key) && !hidden.includes(key)), hidden: order.filter(key => hidden.includes(key)) };
}

/** Pin to the end of the pinned group, or unpin to the start of the other corners. Pinning a hidden corner shows it again. */
export function togglePin(layout: QuickLayout, keys: readonly string[], key: string): QuickLayout {
  if (!keys.includes(key)) return layout;
  const rows = arrangeAreas(layout, keys), wasPinned = rows.find(row => row.key === key)!.pinned;
  const pinned = rows.filter(row => row.pinned && row.key !== key).map(row => row.key);
  const rest = rows.filter(row => !row.pinned && row.key !== key).map(row => row.key);
  // Either way the corner lands between the pinned group and the rest: last pinned, or first of the others.
  return tidy([...pinned, key, ...rest], wasPinned ? pinned : [...pinned, key], layout.hidden.filter(other => other !== key), keys);
}

/** Hide (also unpins) or show a corner. */
export function toggleHidden(layout: QuickLayout, keys: readonly string[], key: string): QuickLayout {
  if (!keys.includes(key)) return layout;
  const rows = arrangeAreas(layout, keys), hidden = rows.find(row => row.key === key)!.hidden;
  return tidy(rows.map(row => row.key), rows.filter(row => row.pinned && row.key !== key).map(row => row.key),
    hidden ? layout.hidden.filter(other => other !== key) : [...layout.hidden, key], keys);
}

/** Move one step up (-1) or down (1) within its group; pinned and other corners never swap places. */
export function moveArea(layout: QuickLayout, keys: readonly string[], key: string, step: -1 | 1): QuickLayout {
  const rows = arrangeAreas(layout, keys), index = rows.findIndex(row => row.key === key), other = rows[index + step];
  if (index < 0 || !other || other.pinned !== rows[index].pinned) return layout;
  const order = rows.map(row => row.key);
  [order[index], order[index + step]] = [order[index + step], order[index]];
  return tidy(order, rows.filter(row => row.pinned).map(row => row.key), layout.hidden, keys);
}

/** Whether a corner can move one step that way (stays inside its group). */
export function canMove(rows: readonly ArrangedArea[], key: string, step: -1 | 1) {
  const index = rows.findIndex(row => row.key === key), other = rows[index + step];
  return index >= 0 && !!other && other.pinned === rows[index].pinned;
}
