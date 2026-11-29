// Lịch chăm & thuốc của bé: due dates that repeat, doses per day and how long the food lasts.
import type { LifeChange, LifeItem, PetCareItem, PetDose, PetFood, PetMed } from './life-spaces.ts';
import { daysBetween, dueState, type DueState } from './commitments.ts';
import { addDays } from './health-records.ts';

export type { PetCareItem, PetFood, PetMed } from './life-spaces.ts';
const rid = (prefix: string) => prefix + Array.from(crypto.getRandomValues(new Uint8Array(12)), b => (b % 36).toString(36)).join('');
export const PET_CARE_LABELS = { vaccine: 'Tiêm phòng', deworm: 'Tẩy giun', flea: 'Phòng ve, rận', checkup: 'Khám định kỳ', other: 'Khác' } as const;
export function addMonthsDay(day: string, months: number) {
  const y = Number(day.slice(0, 4)), m = Number(day.slice(5, 7)) - 1 + months, d = Number(day.slice(8, 10));
  const last = new Date(Date.UTC(y, m + 1, 0)).getUTCDate();
  return new Date(Date.UTC(y, m, Math.min(d, last))).toISOString().slice(0, 10);
}

export type CareView = { id: string; care: PetCareItem; due: DueState | null };
export function careViews(items: readonly LifeItem[], petId: string, today: string): { open: CareView[]; done: CareView[] } {
  const rows = items.filter(item => item.kind === 'care' && (item.data as unknown as PetCareItem).petId === petId).map(item => { const care = item.data as unknown as PetCareItem; return { id: item.id, care, due: care.doneDate ? null : dueState(care.dueDate, today) }; });
  return { open: rows.filter(r => !r.care.doneDate).sort((a, b) => a.care.dueDate.localeCompare(b.care.dueDate)), done: rows.filter(r => r.care.doneDate).sort((a, b) => b.care.doneDate!.localeCompare(a.care.doneDate!)) };
}
// Done today: keep the record and, when it repeats, add the next one counted from the day it was done.
export function markCareDone(view: CareView, today: string): LifeChange[] {
  const changes: LifeChange[] = [careChange(view.id, { ...view.care, doneDate: today })];
  if (view.care.repeatMonths > 0) changes.push(careChange(null, { ...view.care, dueDate: addMonthsDay(today, view.care.repeatMonths), doneDate: null }));
  return changes;
}
export const careChange = (id: string | null, care: PetCareItem): LifeChange => ({ id: id ?? rid('c'), kind: 'care', day: null, data: care as unknown as Record<string, unknown> });

export const petDoseId = (medId: string, day: string, dose: number) => `pd-${medId}-${day.replace(/-/g, '')}-${dose}`;
export type PetMedView = { id: string; med: PetMed; active: boolean; doses: { id: string; dose: number; taken: boolean }[] };
export function petMedViews(items: readonly LifeItem[], petId: string, today: string): PetMedView[] {
  const taken = new Set(items.filter(item => item.kind === 'pdose').map(item => item.id));
  return items.filter(item => item.kind === 'pmed' && (item.data as unknown as PetMed).petId === petId).map(item => {
    const med = item.data as unknown as PetMed, active = med.startDate <= today && (med.endDate === null || med.endDate >= today);
    return { id: item.id, med, active, doses: Array.from({ length: med.dosesPerDay }, (_, i) => ({ id: petDoseId(item.id, today, i + 1), dose: i + 1, taken: taken.has(petDoseId(item.id, today, i + 1)) })) };
  }).sort((a, b) => Number(b.active) - Number(a.active) || a.med.name.localeCompare(b.med.name, 'vi'));
}
export const toggleDose = (medId: string, dose: { id: string; dose: number; taken: boolean }, today: string): LifeChange => dose.taken ? { id: dose.id, deleted: true } : { id: dose.id, kind: 'pdose', day: today, data: { medId, dose: dose.dose } as unknown as Record<string, unknown> };
export const petMedChange = (id: string | null, med: PetMed): LifeChange => ({ id: id ?? rid('q'), kind: 'pmed', day: null, data: med as unknown as Record<string, unknown> });
export const deletePetMed = (items: readonly LifeItem[], medId: string): LifeChange[] => [{ id: medId, deleted: true }, ...items.filter(item => item.kind === 'pdose' && (item.data as unknown as PetDose).medId === medId).map(item => ({ id: item.id, deleted: true as const }))];

// Food: what is left today, and the day it runs out, from the last count.
export function foodView(items: readonly LifeItem[], petId: string, today: string) {
  const row = items.find(item => item.kind === 'food' && (item.data as unknown as PetFood).petId === petId);
  if (!row) return null;
  const food = row.data as unknown as PetFood, used = Math.max(0, daysBetween(food.updatedOn, today)) * food.dailyGrams;
  const left = Math.max(0, food.stockGrams - used), daysLeft = Math.floor(left / food.dailyGrams);
  return { id: row.id, food, left, daysLeft, runsOut: addDays(today, daysLeft) };
}
export const foodChange = (id: string | null, food: PetFood): LifeChange => ({ id: id ?? rid('f'), kind: 'food', day: null, data: food as unknown as Record<string, unknown> });
// Removing a pet's care book entirely.
export const clearPet = (items: readonly LifeItem[], petId: string): LifeChange[] => {
  const meds = new Set(items.filter(item => item.kind === 'pmed' && (item.data as unknown as PetMed).petId === petId).map(item => item.id));
  return items.filter(item => (item.data as { petId?: string }).petId === petId || (item.kind === 'pdose' && meds.has((item.data as unknown as PetDose).medId))).map(item => ({ id: item.id, deleted: true as const }));
};
