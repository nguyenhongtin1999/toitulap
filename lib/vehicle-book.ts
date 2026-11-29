// Sổ xe: vehicles, services, km-based care, paper expiries and fuel, as plain views.
import type { FuelLog, KmPlan, LifeChange, LifeItem, Vehicle, VehiclePaper, VehicleService } from './life-spaces.ts';
import { daysBetween, dueState, type DueState } from './commitments.ts';
import { expenseChange } from './ledger.ts';

export type { FuelLog, KmPlan, Vehicle, VehiclePaper, VehicleService } from './life-spaces.ts';
const rid = (prefix: string) => prefix + Array.from(crypto.getRandomValues(new Uint8Array(12)), b => (b % 36).toString(36)).join('');
const of = <T>(items: readonly LifeItem[], kind: string, vehicleId?: string) => items.filter(item => item.kind === kind && (!vehicleId || (item.data as { vehicleId?: string }).vehicleId === vehicleId)).map(item => ({ id: item.id, day: item.day, data: item.data as unknown as T }));
export const VEHICLE_TYPE_LABELS = { motorbike: 'Xe máy', car: 'Ô tô', ebike: 'Xe điện', bicycle: 'Xe đạp', other: 'Khác' } as const;
export const PAPER_LABELS = { inspection: 'Đăng kiểm', roadfee: 'Phí sử dụng đường bộ', insurance: 'Bảo hiểm bắt buộc', license: 'Giấy phép, thẻ khác', other: 'Giấy tờ khác' } as const;
export const SERVICE_SUGGESTIONS = ['Thay nhớt', 'Thay lốp', 'Phanh', 'Ắc quy', 'Nhông sên dĩa / dây curoa', 'Bugi & lọc gió', 'Bảo dưỡng tổng quát', 'Rửa xe', 'Sửa chữa khác'];
export const KM_PRESETS: [string, number][] = [['Thay nhớt', 2000], ['Kiểm tra lốp', 10000], ['Kiểm tra phanh', 10000], ['Thay bugi', 10000], ['Thay lọc gió', 12000], ['Thay dây curoa / nhông sên', 20000]];
export const kmText = (n: number) => n.toLocaleString('vi-VN') + ' km';

export const vehicles = (items: readonly LifeItem[]) => of<Vehicle>(items, 'vehicle').sort((a, b) => a.data.name.localeCompare(b.data.name, 'vi'));
export const vehicleChange = (id: string | null, vehicle: Vehicle): LifeChange => ({ id: id ?? rid('v'), kind: 'vehicle', day: null, data: vehicle as unknown as Record<string, unknown> });
// Logging a higher odometer reading also moves the vehicle's current km.
export function withKm(items: readonly LifeItem[], vehicleId: string, km: number | null, day: string): LifeChange[] {
  const row = items.find(item => item.id === vehicleId);
  if (!row || km === null) return [];
  const v = row.data as unknown as Vehicle;
  return v.currentKm !== null && v.currentKm >= km ? [] : [vehicleChange(vehicleId, { ...v, currentKm: km, kmOn: day })];
}

export type ServiceView = { id: string; day: string; service: VehicleService; nextDue: DueState | null; kmLeft: number | null };
export function serviceViews(items: readonly LifeItem[], vehicleId: string, today: string, currentKm: number | null): ServiceView[] {
  return of<VehicleService>(items, 'service', vehicleId).map(({ id, day, data }) => ({ id, day: day!, service: data, nextDue: data.nextDate ? dueState(data.nextDate, today) : null, kmLeft: data.nextKm !== null && currentKm !== null ? data.nextKm - currentKm : null })).sort((a, b) => b.day.localeCompare(a.day));
}
// The newest service of each title is the one whose "next" still matters.
export function nextServices(views: readonly ServiceView[]) {
  const seen = new Set<string>();
  return views.filter(v => { const key = v.service.title.toLowerCase(); if (seen.has(key)) return false; seen.add(key); return v.nextDue !== null || v.kmLeft !== null; });
}
// Changes go to two books: the garage, and (when asked) Sổ chi tiêu in the money space.
export function serviceChanges(items: readonly LifeItem[], id: string | null, day: string, service: Omit<VehicleService, 'expenseId'>, logExpense: boolean, previous?: VehicleService): { garage: LifeChange[]; money: LifeChange[] } {
  const money: LifeChange[] = [];
  let expenseId = previous?.expenseId ?? null;
  if (logExpense && service.cost > 0) { const ex = expenseChange(expenseId, day, { amount: service.cost, category: 'Đi lại', note: service.title, method: null, emotion: null }); expenseId = ex.id; money.push(ex); }
  const record: LifeChange = { id: id ?? rid('s'), kind: 'service', day, data: { ...service, expenseId } as unknown as Record<string, unknown> };
  return { garage: [record, ...withKm(items, service.vehicleId, service.km, day)], money };
}

export type KmView = { id: string; plan: KmPlan; nextAt: number | null; left: number | null; tone: 'late' | 'soon' | 'later' | 'unknown' };
export function kmViews(items: readonly LifeItem[], vehicleId: string, currentKm: number | null): KmView[] {
  return of<KmPlan>(items, 'kmplan', vehicleId).map(({ id, data }) => {
    const nextAt = data.lastDoneKm === null ? null : data.lastDoneKm + data.intervalKm, left = nextAt !== null && currentKm !== null ? nextAt - currentKm : null;
    const tone = left === null ? 'unknown' : left <= 0 ? 'late' : left <= Math.max(300, data.intervalKm * 0.1) ? 'soon' : 'later';
    return { id, plan: data, nextAt, left, tone } as KmView;
  }).sort((a, b) => (a.left ?? 1e9) - (b.left ?? 1e9));
}
export const kmPlanChange = (id: string | null, plan: KmPlan): LifeChange => ({ id: id ?? rid('k'), kind: 'kmplan', day: null, data: plan as unknown as Record<string, unknown> });

export const paperViews = (items: readonly LifeItem[], vehicleId: string, today: string) => of<VehiclePaper>(items, 'vpaper', vehicleId).map(({ id, data }) => ({ id, paper: data, due: dueState(data.expiry, today) })).sort((a, b) => a.paper.expiry.localeCompare(b.paper.expiry));
export const paperChange = (id: string | null, paper: VehiclePaper): LifeChange => ({ id: id ?? rid('p'), kind: 'vpaper', day: null, data: paper as unknown as Record<string, unknown> });

// Fuel: consumption between two full-tank fills (all litres put in after the earlier one), and this month's spend.
export function fuelStats(items: readonly LifeItem[], vehicleId: string, today: string) {
  const rows = of<FuelLog>(items, 'fuel', vehicleId).map(r => ({ id: r.id, day: r.day!, fuel: r.data })).sort((a, b) => a.day.localeCompare(b.day) || (a.fuel.km ?? 0) - (b.fuel.km ?? 0));
  const spans: { from: string; to: string; km: number; liters: number; per100: number }[] = [];
  let anchor: typeof rows[number] | null = null, liters = 0;
  for (const row of rows) {
    if (anchor) liters += row.fuel.liters;
    if (row.fuel.full && row.fuel.km !== null) {
      if (anchor && anchor.fuel.km !== null && row.fuel.km > anchor.fuel.km) { const dist = row.fuel.km - anchor.fuel.km; spans.push({ from: anchor.day, to: row.day, km: dist, liters: Math.round(liters * 100) / 100, per100: Math.round(liters / dist * 1000) / 10 }); }
      anchor = row; liters = 0;
    }
  }
  const month = today.slice(0, 7), thisMonth = rows.filter(r => r.day.startsWith(month));
  return { rows: rows.slice().reverse(), spans: spans.reverse(), latest: spans[0]?.per100 ?? null, monthAmount: thisMonth.reduce((s, r) => s + r.fuel.amount, 0), monthLiters: Math.round(thisMonth.reduce((s, r) => s + r.fuel.liters, 0) * 100) / 100 };
}
export const fuelChanges = (items: readonly LifeItem[], id: string | null, day: string, fuel: FuelLog, logExpense: boolean): { garage: LifeChange[]; money: LifeChange[] } => ({
  garage: [{ id: id ?? rid('f'), kind: 'fuel', day, data: fuel as unknown as Record<string, unknown> }, ...withKm(items, fuel.vehicleId, fuel.km, day)],
  money: logExpense ? [expenseChange(null, day, { amount: fuel.amount, category: 'Đi lại', note: `Đổ xăng ${String(fuel.liters).replace('.', ',')} lít`, method: null, emotion: null })] : [],
});
// Removing a vehicle removes everything recorded for it (expenses already in Sổ chi tiêu stay).
export const deleteVehicle = (items: readonly LifeItem[], vehicleId: string): LifeChange[] => items.filter(item => item.id === vehicleId || (item.data as { vehicleId?: string }).vehicleId === vehicleId).map(item => ({ id: item.id, deleted: true as const }));

export type GarageDue = { key: string; title: string; detail: string; due: DueState };
export function garageDue(items: readonly LifeItem[], today: string, horizon = 14): GarageDue[] {
  const out: GarageDue[] = [];
  for (const v of vehicles(items)) {
    for (const p of paperViews(items, v.id, today)) if (p.due.daysLeft <= horizon) out.push({ key: p.id, title: `${PAPER_LABELS[p.paper.kind]} · ${v.data.name}`, detail: `Hết hạn ${p.paper.expiry.slice(8)}/${p.paper.expiry.slice(5, 7)}`, due: p.due });
    for (const s of nextServices(serviceViews(items, v.id, today, v.data.currentKm))) {
      if (s.nextDue && s.nextDue.daysLeft <= 7) out.push({ key: s.id, title: `${s.service.title} · ${v.data.name}`, detail: 'Theo ngày hẹn', due: s.nextDue });
      else if (s.kmLeft !== null && s.kmLeft <= 300) out.push({ key: s.id, title: `${s.service.title} · ${v.data.name}`, detail: s.kmLeft <= 0 ? `Đã quá ${kmText(-s.kmLeft)}` : `Còn ${kmText(s.kmLeft)}`, due: { date: today, daysLeft: 0, label: s.kmLeft <= 0 ? 'Đến mốc km' : 'Sắp đến mốc km', tone: s.kmLeft <= 0 ? 'late' : 'soon' } });
    }
    for (const k of kmViews(items, v.id, v.data.currentKm)) if (k.tone === 'late' || k.tone === 'soon') out.push({ key: k.id, title: `${k.plan.name} · ${v.data.name}`, detail: k.left! <= 0 ? `Đã quá ${kmText(-k.left!)}` : `Còn ${kmText(k.left!)}`, due: { date: today, daysLeft: 0, label: k.tone === 'late' ? 'Đến mốc km' : 'Sắp đến mốc km', tone: k.tone } });
  }
  return out;
}
export const kmStale = (v: Vehicle, today: string) => v.kmOn === null || daysBetween(v.kmOn, today) > 30;
