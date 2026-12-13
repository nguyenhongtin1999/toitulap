// Sức khoẻ bổ sung (ported from the package): BMI & cân nặng mục tiêu, lịch uống nước theo khung,
// hộp thuốc tuần, kế hoạch ngày ốm, năng lượng theo giờ & giờ vàng, xuất CSV. Figures are worked out
// from what the person logged; nothing here is a diagnosis.
import type { BodyProfile, EnergyLog, HealthMetric, LifeChange, LifeItem, Medication, MedLog, MedSlot, SickMode, SickPlan, SleepLog, Symptom, WaterPlan, WaterSlotMarks } from './life-spaces.ts';
import { MED_SLOTS } from './life-spaces.ts';
import { SLOT_LABELS, activeOn, addDays, medLogId } from './health-records.ts';
import type { WaterRow } from './wellness.ts';

type Row<T> = { id: string; day: string | null; data: T };
const of = <T>(items: readonly LifeItem[] | undefined, kind: string): Row<T>[] => (items ?? []).filter(i => i.kind === kind).map(i => ({ id: i.id, day: i.day, data: i.data as unknown as T }));
const compact = (day: string) => day.replace(/-/g, '');
const toMin = (t: string) => Number(t.slice(0, 2)) * 60 + Number(t.slice(3, 5));
const fromMin = (m: number) => `${String(Math.floor(m / 60) % 24).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
const round1 = (v: number) => Math.round(v * 10) / 10;
export const comma = (v: number) => String(v).replace('.', ',');

// ---------------------------------------------------------------- BMI & cân nặng mục tiêu
// Thang BMI cho người lớn của WHO. Với người châu Á, WHO (2004) gợi ý thêm các mốc hành động 23 và 27,5.
export const BMI_BANDS = [{ max: 18.5, label: 'Thiếu cân' }, { max: 25, label: 'Bình thường' }, { max: 30, label: 'Thừa cân' }, { max: Infinity, label: 'Béo phì' }] as const;
export const BMI_SOURCE = 'https://pubmed.ncbi.nlm.nih.gov/14726171/';
export const bmiOf = (kg: number, cm: number) => round1(kg / ((cm / 100) ** 2));
export const bmiBand = (bmi: number) => BMI_BANDS.findIndex(b => bmi < b.max);
// Mục tiêu cân nặng không được dưới ngưỡng thiếu cân của người lớn (WHO): app không đặt hay theo dõi mục tiêu như vậy.
export const GOAL_MIN_BMI = 18.5;
export const goalTooLow = (goalKg: number, heightCm: number) => goalKg / ((heightCm / 100) ** 2) < GOAL_MIN_BMI;
export const bodyProfile = (items: readonly LifeItem[]): BodyProfile => (items.find(i => i.id === 'hp-body')?.data as unknown as BodyProfile | undefined) ?? { heightCm: null, goalKg: null };
export const bodyChange = (p: BodyProfile): LifeChange => p.heightCm === null && p.goalKg === null ? { id: 'hp-body', deleted: true } : { id: 'hp-body', kind: 'body', day: null, data: p as unknown as Record<string, unknown> };
export function bodyView(items: readonly LifeItem[]) {
  const profile = bodyProfile(items);
  const weights = of<HealthMetric>(items, 'metric').filter(m => m.data.type === 'weight' && m.day).map(m => ({ day: m.day!, time: m.data.time ?? '', kg: m.data.value }))
    .sort((a, b) => a.day.localeCompare(b.day) || a.time.localeCompare(b.time));
  const latest = weights.at(-1) ?? null, first = weights[0] ?? null;
  const bmi = latest && profile.heightCm ? bmiOf(latest.kg, profile.heightCm) : null;
  const series = profile.heightCm ? weights.slice(-30).map(w => ({ day: w.day, bmi: bmiOf(w.kg, profile.heightCm!) })) : [];
  let goal: { target: number; left: number; pct: number } | null = null;
  const goalBlocked = profile.goalKg !== null && (!profile.heightCm || goalTooLow(profile.goalKg, profile.heightCm));
  if (profile.goalKg !== null && !goalBlocked && latest && first) {
    const total = first.kg - profile.goalKg, done = first.kg - latest.kg;
    goal = { target: profile.goalKg, left: round1(latest.kg - profile.goalKg), pct: total === 0 ? 100 : Math.max(0, Math.min(100, Math.round(done / total * 100))) };
  }
  return { profile, latest, count: weights.length, bmi, band: bmi === null ? null : bmiBand(bmi), series, goal, goalBlocked };
}

// ---------------------------------------------------------------- Lịch uống nước theo khung
export const WATER_PLAN_DEFAULT: WaterPlan = { wake: '06:30', sleep: '22:30', count: 8 };
export const waterPlan = (items: readonly LifeItem[]): WaterPlan => (items.find(i => i.id === 'wsch-settings')?.data as unknown as WaterPlan | undefined) ?? WATER_PLAN_DEFAULT;
export const waterPlanChange = (p: WaterPlan): LifeChange => ({ id: 'wsch-settings', kind: 'waterplan', day: null, data: p as unknown as Record<string, unknown> });
// Mốc nước chia đều thành các khung trong giờ thức: khung i lúc thức + i × (giờ thức ÷ số khung).
export function waterSlots(plan: WaterPlan, goalMl: number) {
  const step = (toMin(plan.sleep) - toMin(plan.wake)) / plan.count, ml = Math.max(50, Math.round(goalMl / plan.count / 10) * 10);
  return Array.from({ length: plan.count }, (_, index) => ({ index, time: fromMin(Math.round((toMin(plan.wake) + index * step) / 5) * 5), ml }));
}
export const waterSlotId = (day: string) => `wsl-${compact(day)}`;
export function waterSlotView(items: readonly LifeItem[], goalMl: number, day: string, now: string) {
  const plan = waterPlan(items), marks = (items.find(i => i.id === waterSlotId(day))?.data as unknown as WaterSlotMarks | undefined) ?? null;
  const slots = waterSlots(plan, goalMl).map(s => ({ ...s, done: !!marks?.marks.includes(s.index) }));
  const next = slots.find(s => !s.done && s.time >= now) ?? slots.find(s => !s.done) ?? null;
  return { plan, slots, next, done: slots.filter(s => s.done).length, markedMl: marks?.ml ?? null };
}
// Ticking a slot adds its water to the day; unticking takes the same amount back off.
export function toggleWaterSlot(items: readonly LifeItem[], day: string, index: number, ml: number): { change: LifeChange; deltaMl: number } {
  const cur = (items.find(i => i.id === waterSlotId(day))?.data as unknown as WaterSlotMarks | undefined) ?? { marks: [], ml };
  const on = cur.marks.includes(index), marks = on ? cur.marks.filter(m => m !== index) : [...cur.marks, index].sort((a, b) => a - b);
  const change: LifeChange = marks.length ? { id: waterSlotId(day), kind: 'waterslot', day, data: { marks, ml: cur.ml } } : { id: waterSlotId(day), deleted: true };
  return { change, deltaMl: on ? -cur.ml : cur.ml };
}
export function waterPlanProblem(p: WaterPlan) {
  if (p.sleep <= p.wake) return 'Giờ ngủ phải sau giờ thức trong cùng ngày.';
  if (toMin(p.sleep) - toMin(p.wake) < p.count * 30) return 'Khung cách nhau ít nhất 30 phút: bớt số khung hoặc nới giờ thức.';
  return null;
}

// ---------------------------------------------------------------- Hộp thuốc tuần
export type PillCell = { day: string; state: 'future' | 'off' | 'taken' | 'missed' | 'todo'; id: string };
export function pillWeek(items: readonly LifeItem[], monday: string, today: string) {
  const days = Array.from({ length: 7 }, (_, i) => addDays(monday, i)), taken = new Set(of<MedLog>(items, 'medlog').map(l => l.id));
  const meds = of<Medication>(items, 'med').filter(m => days.some(d => activeOn(m.data, d)));
  const rows = meds.flatMap(m => MED_SLOTS.filter(slot => m.data.slots.includes(slot)).map(slot => ({
    medId: m.id, name: m.data.name, dosage: m.data.dosage, slot, label: SLOT_LABELS[slot], time: m.data.times?.[slot] ?? null, expired: !!m.data.expiry && m.data.expiry < today,
    cells: days.map((day): PillCell => { const id = medLogId(m.id, day, slot); return { day, id, state: day > today ? 'future' : !activeOn(m.data, day) ? 'off' : taken.has(id) ? 'taken' : day < today ? 'missed' : 'todo' }; }),
  }))).sort((a, b) => MED_SLOTS.indexOf(a.slot) - MED_SLOTS.indexOf(b.slot) || (a.time ?? '').localeCompare(b.time ?? '') || a.name.localeCompare(b.name, 'vi'));
  const cells = rows.flatMap(r => r.cells).filter(c => c.state !== 'future' && c.state !== 'off');
  return { days, rows, week: cells.length ? Math.round(cells.filter(c => c.state === 'taken').length / cells.length * 100) : null, month: adherence(items, `${today.slice(0, 7)}-01`, today) };
}
// Tỉ lệ liều đã uống trên liều dự kiến (chỉ tính ngày thuốc đang dùng, không tính ngày tương lai).
export function adherence(items: readonly LifeItem[], from: string, to: string) {
  const taken = new Set(of<MedLog>(items, 'medlog').map(l => l.id));
  let expected = 0, done = 0;
  for (const m of of<Medication>(items, 'med')) for (let d = from; d <= to; d = addDays(d, 1)) if (activeOn(m.data, d)) for (const slot of m.data.slots) { expected++; if (taken.has(medLogId(m.id, d, slot))) done++; }
  return expected ? Math.round(done / expected * 100) : null;
}
export const pillToggle = (cell: PillCell, medId: string, slot: MedSlot): LifeChange => cell.state === 'taken' ? { id: cell.id, deleted: true } : { id: cell.id, kind: 'medlog', day: cell.day, data: { medId, slot } };

// ---------------------------------------------------------------- Kế hoạch ngày ốm
export const SICK_PLAN_EMPTY: SickPlan = { contacts: [], meds: '', dishIds: [], pause: '' };
export const sickPlan = (items: readonly LifeItem[]): SickPlan | null => (items.find(i => i.id === 'sick-plan')?.data as unknown as SickPlan | undefined) ?? null;
export const sickMode = (items: readonly LifeItem[]): SickMode => (items.find(i => i.id === 'sick-mode')?.data as unknown as SickMode | undefined) ?? { since: null, days: [] };
export const sickPlanChange = (p: SickPlan): LifeChange => ({ id: 'sick-plan', kind: 'sick', day: null, data: p as unknown as Record<string, unknown> });
// Bật: ghi ngày bắt đầu và đếm hôm nay. Tắt (đã khoẻ): bỏ ngày bắt đầu, giữ các ngày đã đếm.
export function sickSwitch(items: readonly LifeItem[], today: string, on: boolean): LifeChange {
  const m = sickMode(items), days = on && !m.days.includes(today) ? [...m.days, today].sort().slice(-400) : m.days;
  return { id: 'sick-mode', kind: 'sick', day: null, data: { since: on ? (m.since ?? today) : null, days } };
}
// While sick mode stays on, each new day it is seen is counted too.
export function sickTouch(items: readonly LifeItem[], today: string): LifeChange | null {
  const m = sickMode(items);
  return m.since && !m.days.includes(today) ? sickSwitch(items, today, true) : null;
}

// ---------------------------------------------------------------- Năng lượng theo giờ & giờ vàng
export const ENERGY_BANDS = [
  { key: 'early', label: 'Sáng sớm', from: 5, to: 8 }, { key: 'morning', label: 'Buổi sáng', from: 8, to: 11 }, { key: 'noon', label: 'Trưa', from: 11, to: 14 },
  { key: 'afternoon', label: 'Chiều', from: 14, to: 17 }, { key: 'evening', label: 'Chiều tối', from: 17, to: 21 }, { key: 'late', label: 'Tối muộn', from: 21, to: 5 },
] as const;
const bandOf = (h: number) => ENERGY_BANDS.find(b => b.from < b.to ? h >= b.from && h < b.to : h >= b.from || h < b.to)!;
export const GOLDEN_MIN_SAMPLES = 10;
export function energyByHour(items: readonly LifeItem[], today: string) {
  const since = addDays(today, -179), sums = new Map<string, { total: number; count: number }>();
  let samples = 0;
  for (const e of of<EnergyLog>(items, 'energy')) {
    if (!e.day || e.day < since || e.day > today || !e.data.hours) continue;
    for (const part of ['morning', 'afternoon', 'evening'] as const) {
      const h = e.data.hours[part], v = e.data[part];
      if (h === undefined || v === null) continue;
      const band = bandOf(h), cur = sums.get(band.key) ?? { total: 0, count: 0 };
      sums.set(band.key, { total: cur.total + v, count: cur.count + 1 }); samples++;
    }
  }
  const bands = ENERGY_BANDS.map(b => { const s = sums.get(b.key); return { ...b, count: s?.count ?? 0, avg: s ? round1(s.total / s.count) : null }; });
  const best = bands.filter(b => b.avg !== null).sort((a, b) => b.avg! - a.avg! || b.count - a.count)[0] ?? null;
  return { bands, samples, golden: samples >= GOLDEN_MIN_SAMPLES && best && best.count >= 3 ? best : null };
}
// First whole hour inside the golden band that a 25-minute focus block fits without clashing.
// Giờ trống đầu tiên trong khung giờ vàng (mỗi nửa giờ một mốc) cho một phiên 25 phút; với hôm nay thì không chọn giờ đã qua.
export function goldenStart(band: { from: number; to: number }, taken: readonly { start: string; end: string | null }[], notBefore: number | null = null) {
  const hours = band.from < band.to ? Array.from({ length: band.to - band.from }, (_, i) => band.from + i) : [...Array.from({ length: 24 - band.from }, (_, i) => band.from + i), ...Array.from({ length: band.to }, (_, i) => i)];
  const clash = (m: number) => taken.some(t => { const s = toMin(t.start), e = t.end ? toMin(t.end) : s + 30; return m < e && s < m + 25; });
  const slots = hours.flatMap(h => [h * 60, h * 60 + 30]).filter(m => m + 25 < 24 * 60 && (notBefore === null || m >= notBefore));
  const free = slots.find(m => !clash(m));
  return { start: fromMin(free ?? hours[0] * 60), taken: free === undefined };
}

// ---------------------------------------------------------------- Xuất CSV
const cell = (v: string | number | null | undefined) => { const s = v === null || v === undefined ? '' : String(v); return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; };
// Một bảng dài: mỗi dòng là một lần ghi (chỉ số, giấc ngủ, liều thuốc đã uống, triệu chứng, pin năng lượng, nước).
export function healthCsv(items: readonly LifeItem[], water: readonly WaterRow[] = []) {
  const rows: (string | number | null)[][] = [];
  const meds = new Map(of<Medication>(items, 'med').map(m => [m.id, m.data]));
  for (const m of of<HealthMetric>(items, 'metric')) rows.push([m.day, m.data.time, ({ weight: 'Cân nặng', bp: 'Huyết áp', glucose: 'Đường huyết', pulse: 'Nhịp tim', temp: 'Nhiệt độ' } as const)[m.data.type], m.data.value, m.data.value2, ({ weight: 'kg', bp: 'mmHg', glucose: 'mmol/L', pulse: 'lần/phút', temp: '°C' } as const)[m.data.type], m.data.note]);
  for (const s of of<SleepLog>(items, 'sleep')) rows.push([s.day, s.data.bed, 'Giấc ngủ', s.data.wake, s.data.quality, s.data.napMinutes ? `ngủ trưa ${s.data.napMinutes} phút` : '', s.data.note]);
  for (const l of of<MedLog>(items, 'medlog')) rows.push([l.day, meds.get(l.data.medId)?.times?.[l.data.slot] ?? SLOT_LABELS[l.data.slot], 'Đã uống thuốc', meds.get(l.data.medId)?.name ?? '', meds.get(l.data.medId)?.dosage ?? '', '', '']);
  for (const s of of<Symptom>(items, 'symptom')) rows.push([s.day, null, 'Triệu chứng', s.data.name, s.data.severity, s.data.endDate ? `đến ${s.data.endDate}` : '', s.data.note]);
  for (const e of of<EnergyLog>(items, 'energy')) for (const [part, label] of [['morning', 'sáng'], ['afternoon', 'chiều'], ['evening', 'tối']] as const) if (e.data[part] !== null) rows.push([e.day, e.data.hours?.[part] !== undefined ? `${String(e.data.hours[part]).padStart(2, '0')}:00` : null, `Pin năng lượng ${label}`, e.data[part], null, '/5', '']);
  for (const w of water) if (w.ml > 0) rows.push([w.day, null, 'Nước uống', w.ml, null, 'ml', '']);
  rows.sort((a, b) => String(a[0]).localeCompare(String(b[0])) || String(a[1] ?? '').localeCompare(String(b[1] ?? '')));
  return '﻿' + [['Ngày', 'Giờ', 'Loại', 'Giá trị', 'Giá trị 2', 'Đơn vị / thêm', 'Ghi chú'], ...rows].map(r => r.map(cell).join(',')).join('\r\n') + '\r\n';
}
