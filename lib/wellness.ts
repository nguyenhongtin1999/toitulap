// Nước uống và pin năng lượng trong Sổ sức khoẻ (ported from wellness_logs.water_ml and energy_logs).
import type { EnergyLog, HealthPref, LifeChange, LifeItem, WaterLog } from './life-spaces.ts';
import { addDays } from './health-records.ts';

const compact = (day: string) => day.replace(/-/g, '');
export const WATER_DEFAULT_GOAL = 2000;
export const waterId = (day: string) => `wt-${compact(day)}`;
export const energyId = (day: string) => `en-${compact(day)}`;
export const waterGoal = (items: readonly LifeItem[]) => (items.find(i => i.id === 'hp-water')?.data as unknown as HealthPref | undefined)?.waterGoalMl ?? WATER_DEFAULT_GOAL;
export const waterOn = (items: readonly LifeItem[], day: string) => (items.find(i => i.id === waterId(day))?.data as unknown as WaterLog | undefined)?.ml ?? 0;
export const energyOn = (items: readonly LifeItem[], day: string) => (items.find(i => i.id === energyId(day))?.data as unknown as EnergyLog | undefined) ?? null;
export const goalChange = (ml: number): LifeChange => ({ id: 'hp-water', kind: 'pref', day: null, data: { waterGoalMl: ml } });
export function addWater(items: readonly LifeItem[], day: string, delta: number): LifeChange {
  const ml = Math.max(0, Math.min(10000, waterOn(items, day) + delta));
  return ml === 0 ? { id: waterId(day), deleted: true } : { id: waterId(day), kind: 'water', day, data: { ml } };
}
export type EnergyPart = keyof EnergyLog;
export const ENERGY_PARTS: [EnergyPart, string][] = [['morning', 'Sáng'], ['afternoon', 'Chiều'], ['evening', 'Tối']];
export const ENERGY_LABELS = ['', 'Cạn pin', 'Yếu', 'Bình thường', 'Khá', 'Đầy pin'];
export const partOfDay = (hour: number): EnergyPart => hour < 12 ? 'morning' : hour < 18 ? 'afternoon' : 'evening';
export function setEnergy(items: readonly LifeItem[], day: string, part: EnergyPart, value: number | null): LifeChange {
  const next: EnergyLog = { ...(energyOn(items, day) ?? { morning: null, afternoon: null, evening: null }), [part]: value };
  return next.morning === null && next.afternoon === null && next.evening === null ? { id: energyId(day), deleted: true } : { id: energyId(day), kind: 'energy', day, data: next };
}
export function wellnessWeek(items: readonly LifeItem[], today: string) {
  const goal = waterGoal(items);
  const days = Array.from({ length: 7 }, (_, i) => { const day = addDays(today, i - 6); const e = energyOn(items, day); const values = e ? [e.morning, e.afternoon, e.evening].filter((v): v is number => v !== null) : []; return { day, water: waterOn(items, day), energy: e, energyAvg: values.length ? values.reduce((s, v) => s + v, 0) / values.length : null }; });
  const logged = days.filter(d => d.water > 0), energies = days.map(d => d.energyAvg).filter((v): v is number => v !== null);
  // Pin theo buổi: buổi nào thường thấp nhất trong 7 ngày.
  const byPart = Object.fromEntries(ENERGY_PARTS.map(([part]) => { const v = days.map(d => d.energy?.[part]).filter((x): x is number => x != null); return [part, v.length ? v.reduce((s, x) => s + x, 0) / v.length : null]; })) as Record<EnergyPart, number | null>;
  return { goal, days, waterAvg: logged.length ? Math.round(logged.reduce((s, d) => s + d.water, 0) / logged.length) : null, goalDays: days.filter(d => d.water >= goal).length, energyAvg: energies.length ? Math.round(energies.reduce((s, v) => s + v, 0) / energies.length * 10) / 10 : null, byPart };
}
