// Sổ sức khoẻ: pure views over the health space. Shows what the person recorded; never judges values.
import type { Appointment, HealthMetric, LifeChange, LifeItem, MedLog, MedSlot, Medication, SleepLog, Symptom, Vaccination } from './life-spaces.ts';
import { MED_SLOTS, METRIC_TYPES } from './life-spaces.ts';
import { daysBetween, dueState, type DueState } from './commitments.ts';

export type { Appointment, HealthMetric, Medication, MedSlot, SleepLog, Symptom, Vaccination } from './life-spaces.ts';
const rid = (prefix: string) => prefix + Array.from(crypto.getRandomValues(new Uint8Array(12)), b => (b % 36).toString(36)).join('');
const of = <T>(items: readonly LifeItem[], kind: string) => items.filter(item => item.kind === kind).map(item => ({ id: item.id, day: item.day, data: item.data as unknown as T }));
const compact = (day: string) => day.replace(/-/g, '');
export const addDays = (day: string, step: number) => { const d = new Date(day + 'T00:00:00Z'); d.setUTCDate(d.getUTCDate() + step); return d.toISOString().slice(0, 10); };

export const SLOT_LABELS: Record<MedSlot, string> = { sang: 'Sáng', trua: 'Trưa', chieu: 'Chiều', toi: 'Tối' };
export const APPOINTMENT_LABELS = { kham: 'Khám', taikham: 'Tái khám', xetnghiem: 'Xét nghiệm', nhakhoa: 'Nha khoa', khac: 'Khác' } as const;
export const METRIC_INFO: Record<typeof METRIC_TYPES[number], { label: string; unit: string; hint: string }> = {
  weight: { label: 'Cân nặng', unit: 'kg', hint: '58,5' },
  bp: { label: 'Huyết áp', unit: 'mmHg', hint: '120 / 80' },
  glucose: { label: 'Đường huyết', unit: 'mmol/L', hint: '5,6' },
  pulse: { label: 'Nhịp tim', unit: 'lần/phút', hint: '72' },
  temp: { label: 'Nhiệt độ', unit: '°C', hint: '37,2' },
};
export const decimal = (n: number) => String(n).replace('.', ',');
export const metricText = (m: HealthMetric) => m.type === 'bp' ? `${m.value}/${m.value2}` : decimal(m.value);

// Medicines due today, slot by slot, and whether each was marked taken.
export const medLogId = (medId: string, day: string, slot: MedSlot) => `ml-${medId}-${compact(day)}-${slot}`;
export const activeOn = (med: Medication, day: string) => med.active && med.startDate <= day && (med.endDate === null || med.endDate >= day);
export type MedView = { id: string; med: Medication; today: boolean; expiry: DueState | null; taken7: number; planned7: number };
export function medViews(items: readonly LifeItem[], today: string): MedView[] {
  const logs = new Set(items.filter(item => item.kind === 'medlog').map(item => item.id));
  return of<Medication>(items, 'med').map(({ id, data }) => {
    let taken = 0, planned = 0;
    for (let i = 0; i < 7; i++) { const day = addDays(today, -i); if (!activeOn(data, day)) continue; for (const slot of data.slots) { planned++; if (logs.has(medLogId(id, day, slot))) taken++; } }
    const expiry = data.expiry && daysBetween(today, data.expiry) <= 30 ? { ...dueState(data.expiry, today), label: data.expiry < today ? 'Đã hết hạn' : `Hết hạn sau ${daysBetween(today, data.expiry)} ngày` } : null;
    return { id, med: data, today: activeOn(data, today), expiry, taken7: taken, planned7: planned };
  }).sort((a, b) => Number(b.today) - Number(a.today) || a.med.name.localeCompare(b.med.name, 'vi'));
}
export type DoseRow = { id: string; medId: string; name: string; dosage: string; slot: MedSlot; taken: boolean };
export function dosesOn(items: readonly LifeItem[], day: string): { slot: MedSlot; rows: DoseRow[] }[] {
  const logs = new Set(items.filter(item => item.kind === 'medlog').map(item => item.id));
  const meds = of<Medication>(items, 'med').filter(row => activeOn(row.data, day)).sort((a, b) => a.data.name.localeCompare(b.data.name, 'vi'));
  return MED_SLOTS.map(slot => ({ slot, rows: meds.filter(row => row.data.slots.includes(slot)).map(row => ({ id: medLogId(row.id, day, slot), medId: row.id, name: row.data.name, dosage: row.data.dosage, slot, taken: logs.has(medLogId(row.id, day, slot)) })) })).filter(group => group.rows.length);
}
export const toggleDose = (row: DoseRow, day: string): LifeChange => row.taken ? { id: row.id, deleted: true } : { id: row.id, kind: 'medlog', day, data: { medId: row.medId, slot: row.slot } as unknown as Record<string, unknown> };
// Deleting a medicine also drops its taken marks.
export const deleteMedicine = (items: readonly LifeItem[], medId: string): LifeChange[] => [{ id: medId, deleted: true }, ...items.filter(item => item.kind === 'medlog' && (item.data as unknown as MedLog).medId === medId).map(item => ({ id: item.id, deleted: true as const }))];
export const medChange = (id: string | null, med: Medication): LifeChange => ({ id: id ?? rid('m'), kind: 'med', day: null, data: med as unknown as Record<string, unknown> });

// Appointments and vaccinations, upcoming first.
export type VisitRow = { id: string; kind: 'appt' | 'vax-next'; title: string; detail: string; date: string; due: DueState; done: boolean };
export function upcomingVisits(items: readonly LifeItem[], today: string): VisitRow[] {
  const rows: VisitRow[] = [];
  for (const { id, day, data } of of<Appointment>(items, 'appt')) if (!data.done && day! >= today) rows.push({ id, kind: 'appt', title: data.title, detail: [APPOINTMENT_LABELS[data.kind], data.time, data.place].filter(Boolean).join(' · '), date: day!, due: dueState(day!, today), done: false });
  for (const { id, data } of of<Vaccination>(items, 'vax')) if (data.nextDate && data.nextDate >= addDays(today, -30)) rows.push({ id, kind: 'vax-next', title: `${data.name}: mũi tiếp theo`, detail: data.place, date: data.nextDate, due: dueState(data.nextDate, today), done: false });
  return rows.sort((a, b) => a.date.localeCompare(b.date));
}
export function pastAppointments(items: readonly LifeItem[], today: string) {
  return of<Appointment>(items, 'appt').filter(row => row.data.done || row.day! < today).sort((a, b) => b.day!.localeCompare(a.day!));
}
export const vaccinations = (items: readonly LifeItem[]) => of<Vaccination>(items, 'vax').sort((a, b) => b.day!.localeCompare(a.day!));
export const appointmentChange = (id: string | null, day: string, appt: Appointment): LifeChange => ({ id: id ?? rid('a'), kind: 'appt', day, data: appt as unknown as Record<string, unknown> });
export const vaccineChange = (id: string | null, day: string, vax: Vaccination): LifeChange => ({ id: id ?? rid('v'), kind: 'vax', day, data: vax as unknown as Record<string, unknown> });

// Measurements: latest per type and the last readings for a small line.
export type MetricRow = { id: string; day: string; metric: HealthMetric };
export function metricsByType(items: readonly LifeItem[]) {
  const rows = of<HealthMetric>(items, 'metric').map(row => ({ id: row.id, day: row.day!, metric: row.data })).sort((a, b) => b.day.localeCompare(a.day) || (b.metric.time ?? '').localeCompare(a.metric.time ?? ''));
  return METRIC_TYPES.map(type => ({ type, rows: rows.filter(row => row.metric.type === type) })).filter(group => group.rows.length);
}
export const metricChange = (id: string | null, day: string, metric: HealthMetric): LifeChange => ({ id: id ?? rid('h'), kind: 'metric', day, data: metric as unknown as Record<string, unknown> });

// Symptom episodes: ongoing ones first, with how many days so far.
export function symptomViews(items: readonly LifeItem[], today: string) {
  return of<Symptom>(items, 'symptom').map(({ id, day, data }) => ({ id, start: day!, symptom: data, ongoing: data.endDate === null, days: daysBetween(day!, data.endDate ?? today) + 1 }))
    .sort((a, b) => Number(b.ongoing) - Number(a.ongoing) || b.start.localeCompare(a.start));
}
export const symptomChange = (id: string | null, day: string, symptom: Symptom): LifeChange => ({ id: id ?? rid('y'), kind: 'symptom', day, data: symptom as unknown as Record<string, unknown> });

// Sleep: minutes asleep from bed and wake times (crossing midnight), the last nights and how regular bedtime is.
export const sleepId = (day: string) => `sl-${compact(day)}`;
const minutesOf = (clock: string) => Number(clock.slice(0, 2)) * 60 + Number(clock.slice(3, 5));
export function sleepMinutes(log: Pick<SleepLog, 'bed' | 'wake'>) {
  if (!log.bed || !log.wake) return null;
  const span = (minutesOf(log.wake) - minutesOf(log.bed) + 1440) % 1440;
  return span === 0 ? null : span;
}
export function sleepWeek(items: readonly LifeItem[], today: string, nights = 7) {
  const byDay = new Map(of<SleepLog>(items, 'sleep').map(row => [row.day!, row.data]));
  const rows = Array.from({ length: nights }, (_, i) => { const day = addDays(today, -i); const log = byDay.get(day) ?? null; return { day, log, minutes: log ? sleepMinutes(log) : null }; });
  const slept = rows.map(row => row.minutes).filter((m): m is number => m !== null);
  // Bedtime spread: minutes around midnight so 23:30 and 00:30 are an hour apart, not 23.
  const beds = rows.map(row => row.log?.bed).filter((b): b is string => !!b).map(b => (minutesOf(b) + 720) % 1440);
  const spread = beds.length >= 3 ? Math.max(...beds) - Math.min(...beds) : null;
  return { rows, average: slept.length ? Math.round(slept.reduce((s, m) => s + m, 0) / slept.length) : null, nightsLogged: slept.length, bedSpread: spread };
}
export const sleepChange = (day: string, log: SleepLog): LifeChange => ({ id: sleepId(day), kind: 'sleep', day, data: log as unknown as Record<string, unknown> });
export const hoursText = (minutes: number) => `${Math.floor(minutes / 60)} giờ${minutes % 60 ? ` ${minutes % 60} phút` : ''}`;

// A short text to show or send before a visit.
export function visitSummary(items: readonly LifeItem[], today: string) {
  const lines: string[] = ['TÓM TẮT SỨC KHOẺ · do tôi tự ghi', ''];
  const meds = medViews(items, today).filter(view => view.today);
  lines.push('Thuốc đang dùng:', ...(meds.length ? meds.map(view => `- ${view.med.name}${view.med.dosage ? `, ${view.med.dosage}` : ''} (${view.med.slots.map(s => SLOT_LABELS[s].toLowerCase()).join(', ')}) từ ${view.med.startDate}`) : ['- Không ghi']));
  const symptoms = symptomViews(items, today).filter(view => view.ongoing || daysBetween(view.symptom.endDate ?? today, today) <= 30);
  lines.push('', 'Triệu chứng 30 ngày gần đây:', ...(symptoms.length ? symptoms.map(view => `- ${view.symptom.name}, mức ${view.symptom.severity}/5, từ ${view.start}${view.ongoing ? ' (còn)' : ` đến ${view.symptom.endDate}`}${view.symptom.medication ? `; đã dùng: ${view.symptom.medication}` : ''}`) : ['- Không ghi']));
  const metrics = metricsByType(items);
  lines.push('', 'Chỉ số gần nhất:', ...(metrics.length ? metrics.map(group => { const last = group.rows[0]!; return `- ${METRIC_INFO[group.type].label}: ${metricText(last.metric)} ${METRIC_INFO[group.type].unit} (${last.day}${last.metric.time ? ' ' + last.metric.time : ''})`; }) : ['- Không ghi']));
  const sleep = sleepWeek(items, today);
  if (sleep.average !== null) lines.push('', `Giấc ngủ 7 đêm: trung bình ${hoursText(sleep.average)} (${sleep.nightsLogged} đêm có ghi).`);
  return lines.join('\n');
}

// For Hôm nay: doses left today and the next visit within a week.
export function healthToday(items: readonly LifeItem[], today: string) {
  const doses = dosesOn(items, today);
  const left = doses.reduce((n, group) => n + group.rows.filter(row => !row.taken).length, 0), total = doses.reduce((n, group) => n + group.rows.length, 0);
  const visits = upcomingVisits(items, today).filter(row => row.due.daysLeft <= 7);
  return { doses, left, total, visits };
}
