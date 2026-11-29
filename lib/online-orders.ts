// Đơn hàng online (ported from the package's online orders): what was ordered, from where,
// for how much and when it should arrive. Nothing is read from any shop.
import type { LifeChange, LifeItem, OnlineOrder } from './life-spaces.ts';
export type { OnlineOrder } from './life-spaces.ts';

type Row = { id: string; data: OnlineOrder };
const rid = () => 'od' + Array.from(crypto.getRandomValues(new Uint8Array(12)), b => (b % 36).toString(36)).join('');
const diff = (from: string, to: string) => Math.round((Date.parse(to + 'T00:00:00Z') - Date.parse(from + 'T00:00:00Z')) / 86400000);

export const ORDER_STATUS_LABELS: Record<OnlineOrder['status'], string> = { 'da-dat': 'Đã đặt', 'dang-giao': 'Đang giao', 'da-nhan': 'Đã nhận', 'da-huy': 'Đã huỷ' };
export const ORDER_SHOPS = ['Shopee', 'Lazada', 'TikTok Shop', 'Tiki', 'Facebook', 'Cửa hàng web'];
export type OrderFilter = 'active' | 'done' | 'all';
export type OrderView = Row & { active: boolean; late: boolean; arrivingToday: boolean; label: string };

export function orderViews(items: readonly LifeItem[], today: string, filter: OrderFilter = 'active'): OrderView[] {
  return items.filter(i => i.kind === 'order').map(i => {
    const data = i.data as unknown as OnlineOrder, active = data.status === 'da-dat' || data.status === 'dang-giao';
    const left = data.expectedDate ? diff(today, data.expectedDate) : null;
    const late = active && left !== null && left < 0, arrivingToday = active && left === 0;
    const label = !active ? (data.status === 'da-nhan' ? `Nhận ${data.receivedDate ? short(data.receivedDate) : ''}`.trim() : 'Đã huỷ')
      : late ? `Trễ ${-left!} ngày` : left === 0 ? 'Dự kiến giao hôm nay' : left !== null ? `Dự kiến còn ${left} ngày` : `Đặt được ${Math.max(0, diff(data.orderDate, today))} ngày`;
    return { id: i.id, data, active, late, arrivingToday, label };
  }).filter(v => filter === 'all' || (filter === 'active') === v.active)
    .sort((a, b) => Number(b.active) - Number(a.active) || Number(b.late) - Number(a.late)
      || (a.active ? (a.data.expectedDate ?? '9999').localeCompare(b.data.expectedDate ?? '9999') : b.data.orderDate.localeCompare(a.data.orderDate)));
}
const short = (day: string) => `${Number(day.slice(8, 10))}/${Number(day.slice(5, 7))}`;
export function orderSummary(items: readonly LifeItem[], today: string) {
  const all = orderViews(items, today, 'all'), month = today.slice(0, 7);
  const monthRows = all.filter(v => v.data.status !== 'da-huy' && v.data.orderDate.startsWith(month));
  const active = all.filter(v => v.active);
  return { active: active.length, late: active.filter(v => v.late).length, today: active.filter(v => v.arrivingToday).length, waitingValue: active.reduce((s, v) => s + v.data.price, 0), monthCount: monthRows.length, monthSpent: monthRows.reduce((s, v) => s + v.data.price, 0) };
}
export const orderChange = (id: string | null, order: OnlineOrder): LifeChange => ({ id: id ?? rid(), kind: 'order', day: null, data: { ...order, receivedDate: order.status === 'da-nhan' ? order.receivedDate : null } as unknown as Record<string, unknown> });
export const orderStatusChange = (row: Row, status: OnlineOrder['status'], today: string) => orderChange(row.id, { ...row.data, status, receivedDate: status === 'da-nhan' ? today : null });
