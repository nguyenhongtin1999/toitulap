// Nước uống và pin năng lượng trong Sổ sức khoẻ (ported from wellness_logs.water_ml and energy_logs).
import type { EnergyLog, HealthPref, LifeChange, LifeItem, WaterLog } from './life-spaces.ts';
import { addDays } from './health-records.ts';

const compact = (day: string) => day.replace(/-/g, '');
// Nước uống dùng chung một sổ với app Ăn uống (mục Uống nước): mỗi lần ghi là một dòng {id, day, ml}
// trong dữ liệu Ăn uống, mốc riêng ở preferences.waterGoal (0 = chưa đặt, dùng 2.000 ml tham khảo).
export const WATER_DEFAULT_GOAL = 2000;
export type WaterRow = { id: string; day: string; ml: number };
export type MealWater = { water: WaterRow[]; preferences: { waterGoal: number } };
export const energyId = (day: string) => `en-${compact(day)}`;
export const waterGoalOf = (os: Pick<MealWater, 'preferences'>) => os.preferences.waterGoal > 0 ? os.preferences.waterGoal : WATER_DEFAULT_GOAL;
export const waterGoalSet = (os: Pick<MealWater, 'preferences'>) => os.preferences.waterGoal > 0;
export const waterOn = (rows: readonly WaterRow[], day: string) => rows.filter(w => w.day === day).reduce((s, w) => s + w.ml, 0);
const rid = () => 'w' + Array.from(crypto.getRandomValues(new Uint8Array(10)), b => (b % 36).toString(36)).join('');
// Thêm một lần uống (1–2.000 ml) hoặc bỏ lần ghi gần nhất của ngày; giữ sổ dưới giới hạn 1.200 dòng.
export function addMealWater<T extends MealWater>(os: T, day: string, ml: number): T {
  if (ml < 0) { const last = [...os.water].reverse().find(w => w.day === day); return last ? { ...os, water: os.water.filter(w => w !== last) } : os; }
  let rows = os.water;
  if (rows.length >= 1150) { const cut = addDays(day, -400); rows = rows.filter(w => w.day >= cut).slice(-1100); }
  return { ...os, water: [...rows, { id: rid(), day, ml: Math.min(2000, Math.max(1, Math.round(ml))) }] };
}
export const setMealWaterGoal = <T extends MealWater>(os: T, ml: number): T => ({ ...os, preferences: { ...os.preferences, waterGoal: ml } });
// Bản 7.1 từng ghi nước vào Sổ sức khoẻ: gom lại để chuyển sang sổ chung.
export const legacyWater = (items: readonly LifeItem[]) => items.filter(i => i.kind === 'water' || i.kind === 'pref').map(i => i.kind === 'water' ? { id: i.id, day: i.day!, ml: (i.data as unknown as WaterLog).ml, goal: null } : { id: i.id, day: null, ml: 0, goal: (i.data as unknown as HealthPref).waterGoalMl });
export function moveLegacyWater<T extends MealWater>(os: T, legacy: ReturnType<typeof legacyWater>): T {
  let next = os;
  for (const row of legacy) {
    if (row.day && row.ml > 0) for (let left = row.ml; left > 0; left -= 2000) next = addMealWater(next, row.day, Math.min(2000, left));
    if (row.goal && !waterGoalSet(next)) next = setMealWaterGoal(next, Math.min(5000, row.goal));
  }
  return next;
}
export const energyOn = (items: readonly LifeItem[], day: string) => (items.find(i => i.id === energyId(day))?.data as unknown as EnergyLog | undefined) ?? null;
export type EnergyPart = 'morning' | 'afternoon' | 'evening';
export const ENERGY_PARTS: [EnergyPart, string][] = [['morning', 'Sáng'], ['afternoon', 'Chiều'], ['evening', 'Tối']];
export const ENERGY_LABELS = ['', 'Cạn pin', 'Yếu', 'Bình thường', 'Khá', 'Đầy pin'];
export const partOfDay = (hour: number): EnergyPart => hour < 12 ? 'morning' : hour < 18 ? 'afternoon' : 'evening';
// `hour` is when the level was tapped (0–23); it feeds the energy-by-hour chart. A cleared level drops its hour.
export function setEnergy(items: readonly LifeItem[], day: string, part: EnergyPart, value: number | null, hour: number | null = null): LifeChange {
  const cur = energyOn(items, day) ?? { morning: null, afternoon: null, evening: null };
  const hours = { ...(cur.hours ?? {}) };
  if (value === null) delete hours[part]; else if (hour !== null) hours[part] = hour;
  const next: EnergyLog = { morning: cur.morning, afternoon: cur.afternoon, evening: cur.evening, [part]: value, ...(Object.keys(hours).length ? { hours } : {}) };
  return next.morning === null && next.afternoon === null && next.evening === null ? { id: energyId(day), deleted: true } : { id: energyId(day), kind: 'energy', day, data: next };
}
export function wellnessWeek(items: readonly LifeItem[], water: readonly WaterRow[], goal: number, today: string) {
  const days = Array.from({ length: 7 }, (_, i) => { const day = addDays(today, i - 6); const e = energyOn(items, day); const values = e ? [e.morning, e.afternoon, e.evening].filter((v): v is number => v !== null) : []; return { day, water: waterOn(water, day), energy: e, energyAvg: values.length ? values.reduce((s, v) => s + v, 0) / values.length : null }; });
  const logged = days.filter(d => d.water > 0), energies = days.map(d => d.energyAvg).filter((v): v is number => v !== null);
  // Pin theo buổi: buổi nào thường thấp nhất trong 7 ngày.
  const byPart = Object.fromEntries(ENERGY_PARTS.map(([part]) => { const v = days.map(d => d.energy?.[part]).filter((x): x is number => x != null); return [part, v.length ? v.reduce((s, x) => s + x, 0) / v.length : null]; })) as Record<EnergyPart, number | null>;
  return { goal, days, waterAvg: logged.length ? Math.round(logged.reduce((s, d) => s + d.water, 0) / logged.length) : null, goalDays: days.filter(d => d.water >= goal).length, energyAvg: energies.length ? Math.round(energies.reduce((s, v) => s + v, 0) / energies.length * 10) / 10 : null, byPart };
}
