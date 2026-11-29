// Sổ nhà: repairs, meter readings, home info, safety, emergency kit, plants and the lease.
import type { HomeInfo, HomeRepair, KitItem, Lease, LifeChange, LifeItem, MeterReading, Plant, SafetyCheck } from './life-spaces.ts';
import { HOME_INFO_GROUPS, KIT_KEYS, SAFETY_KEYS } from './life-spaces.ts';
import { addMonths, daysBetween, dueInMonth, dueState, type DueState } from './commitments.ts';
import { addDays } from './health-records.ts';

export type { HomeInfo, HomeRepair, KitItem, Lease, MeterReading, Plant, SafetyCheck } from './life-spaces.ts';
const rid = (prefix: string) => prefix + Array.from(crypto.getRandomValues(new Uint8Array(12)), b => (b % 36).toString(36)).join('');
const of = <T>(items: readonly LifeItem[], kind: string) => items.filter(item => item.kind === kind).map(item => ({ id: item.id, day: item.day, data: item.data as unknown as T }));

export const repairs = (items: readonly LifeItem[], today: string) => of<HomeRepair>(items, 'repair').map(r => ({ ...r, day: r.day!, underWarranty: !!r.data.warrantyUntil && r.data.warrantyUntil >= today })).sort((a, b) => b.day.localeCompare(a.day));
export const repairChange = (id: string | null, day: string, repair: HomeRepair): LifeChange => ({ id: id ?? rid('r'), kind: 'repair', day, data: repair as unknown as Record<string, unknown> });

// Meter readings: one per kind per month; usage is the difference with the previous month that has a reading.
export const meterId = (kind: MeterReading['kind'], month: string) => `m-${kind}-${month.replace('-', '')}`;
export function meterRows(items: readonly LifeItem[], kind: MeterReading['kind']) {
  const rows = items.filter(item => item.kind === 'meter' && (item.data as unknown as MeterReading).kind === kind).map(item => ({ id: item.id, month: `${item.id.slice(-6, -2)}-${item.id.slice(-2)}`, reading: (item.data as unknown as MeterReading).reading, note: (item.data as unknown as MeterReading).note })).sort((a, b) => a.month.localeCompare(b.month));
  return rows.map((row, i) => { const prev = rows[i - 1]; const gap = prev ? (Number(row.month.slice(0, 4)) * 12 + Number(row.month.slice(5))) - (Number(prev.month.slice(0, 4)) * 12 + Number(prev.month.slice(5))) : 0; return { ...row, usage: prev && row.reading >= prev.reading ? Math.round((row.reading - prev.reading) * 10) / 10 : null, months: gap }; }).reverse();
}
export const meterChange = (kind: MeterReading['kind'], month: string, reading: number, note = ''): LifeChange => ({ id: meterId(kind, month), kind: 'meter', day: null, data: { kind, reading, note } });

export const infoGroups = (items: readonly LifeItem[]) => HOME_INFO_GROUPS.map(group => ({ group, rows: of<HomeInfo>(items, 'info').filter(r => r.data.group === group).sort((a, b) => a.data.label.localeCompare(b.data.label, 'vi')) }));
export const infoChange = (id: string | null, info: HomeInfo): LifeChange => ({ id: id ?? rid('i'), kind: 'info', day: null, data: info as unknown as Record<string, unknown> });

// Safety: a yearly look at each item; "due" when never checked, older than a year, or marked as needing work.
export function safetyRows(items: readonly LifeItem[], today: string) {
  const byId = new Map(items.filter(i => i.kind === 'safety').map(i => [i.id, i.data as unknown as SafetyCheck]));
  return SAFETY_KEYS.map(key => { const check = byId.get(`sf-${key}`) ?? null; return { key, check, due: !check || check.status !== 'ok' || daysBetween(check.checkedOn, today) > 365 }; });
}
export const safetyChange = (key: typeof SAFETY_KEYS[number], check: SafetyCheck): LifeChange => ({ id: `sf-${key}`, kind: 'safety', day: null, data: check as unknown as Record<string, unknown> });
type KitInfo = Record<string, { name: string; recommended: number }>;
export function kitRows(items: readonly LifeItem[], today: string, info: KitInfo) {
  const byId = new Map(items.filter(i => i.kind === 'kit').map(i => [i.id, i.data as unknown as KitItem]));
  return KIT_KEYS.map(key => { const item = byId.get(`kt-${key}`) ?? null; const expiry = item?.expiry ? dueState(item.expiry, today) : null; return { key, item, enough: !!item && item.quantity !== null && item.quantity >= info[key]!.recommended, expiry: expiry && expiry.daysLeft <= 30 ? expiry : null }; });
}
export const kitChange = (key: typeof KIT_KEYS[number], item: KitItem): LifeChange => ({ id: `kt-${key}`, kind: 'kit', day: null, data: item as unknown as Record<string, unknown> });

// Plants: next watering and feeding from the last time, due when today has reached it.
export function plantRows(items: readonly LifeItem[], today: string) {
  return of<Plant>(items, 'plant').map(({ id, data }) => {
    const nextWater = data.lastWater ? addDays(data.lastWater, data.waterDays) : today, nextFert = data.fertDays ? (data.lastFert ? addDays(data.lastFert, data.fertDays) : today) : null;
    return { id, plant: data, nextWater, nextFert, water: nextWater <= today, fert: nextFert !== null && nextFert <= today, waterIn: daysBetween(today, nextWater) };
  }).sort((a, b) => Number(b.water) - Number(a.water) || a.waterIn - b.waterIn || a.plant.name.localeCompare(b.plant.name, 'vi'));
}
export const plantChange = (id: string | null, plant: Plant): LifeChange => ({ id: id ?? rid('p'), kind: 'plant', day: null, data: plant as unknown as Record<string, unknown> });

// Lease: the next rent day, how long is left, and the move-out checklist.
export function leaseView(items: readonly LifeItem[], today: string) {
  const row = of<Lease>(items, 'lease').sort((a, b) => b.data.startDate.localeCompare(a.data.startDate))[0];
  if (!row) return null;
  const lease = row.data, month = today.slice(0, 7);
  let pay = dueInMonth(lease.payDay, month);
  if (pay < today) pay = dueInMonth(lease.payDay, addMonths(month, 1));
  const end: DueState | null = lease.endDate ? dueState(lease.endDate, today) : null;
  return { id: row.id, lease, nextPay: dueState(pay, today), end };
}
export const leaseChange = (id: string | null, lease: Lease): LifeChange => ({ id: id ?? rid('l'), kind: 'lease', day: null, data: lease as unknown as Record<string, unknown> });

export type HomeDue = { key: string; title: string; detail: string; due: DueState };
export function homeDue(items: readonly LifeItem[], today: string, info: KitInfo): HomeDue[] {
  const out: HomeDue[] = [];
  const lease = leaseView(items, today);
  if (lease?.end && lease.end.daysLeft <= 30) out.push({ key: lease.id, title: 'Hợp đồng thuê nhà hết hạn', detail: lease.lease.address, due: lease.end });
  const thirsty = plantRows(items, today).filter(p => p.water);
  if (thirsty.length) out.push({ key: 'plants', title: `Tưới cây: ${thirsty.slice(0, 3).map(p => p.plant.name).join(', ')}${thirsty.length > 3 ? '…' : ''}`, detail: `${thirsty.length} cây`, due: { date: today, daysLeft: 0, label: 'Hôm nay', tone: 'today' } });
  for (const k of kitRows(items, today, info)) if (k.expiry && k.expiry.daysLeft <= 14) out.push({ key: `kt-${k.key}`, title: `Túi khẩn cấp: ${info[k.key]!.name.toLowerCase()}`, detail: 'Sắp hết hạn', due: k.expiry });
  return out;
}
