// Giữ liên lạc: people to check in with, the last time you did, and the dates that matter to them.
import type { ContactLog, ImportantDate, LifeChange, LifeItem, Person } from './life-spaces.ts';
import { daysBetween } from './commitments.ts';
import { addDays } from './health-records.ts';
import { lunarInYear, lunarToSolar, solarToLunar } from './lunar.ts';

export type { ContactLog, ImportantDate, Person } from './life-spaces.ts';
const rid = (prefix: string) => prefix + Array.from(crypto.getRandomValues(new Uint8Array(12)), b => (b % 36).toString(36)).join('');
const pad = (n: number) => String(n).padStart(2, '0');
export const RELATION_LABELS = { family: 'Gia đình', friend: 'Bạn bè', work: 'Đồng nghiệp', other: 'Khác' } as const;
export const CONTACT_LABELS = { call: 'Gọi', message: 'Nhắn tin', meet: 'Gặp', other: 'Khác' } as const;
export const DATE_LABELS = { birthday: 'Sinh nhật', anniversary: 'Kỷ niệm', memorial: 'Ngày giỗ', other: 'Ngày khác' } as const;
export const CYCLE_OPTIONS = [[0, 'Không nhắc'], [7, 'Mỗi tuần'], [14, 'Hai tuần'], [30, 'Mỗi tháng'], [60, 'Hai tháng'], [90, 'Ba tháng'], [180, 'Nửa năm'], [365, 'Mỗi năm']] as const;
export const cycleLabel = (days: number) => CYCLE_OPTIONS.find(([d]) => d === days)?.[1] ?? `${days} ngày`;

// The next time a yearly date comes round, on or after today.
export function nextOccurrence(date: Pick<ImportantDate, 'month' | 'dayOfMonth' | 'lunar'>, today: string): { day: string; year: number } {
  if (!date.lunar) {
    for (const year of [Number(today.slice(0, 4)), Number(today.slice(0, 4)) + 1]) {
      const leapYear = year % 4 === 0 && (year % 100 !== 0 || year % 400 === 0);
      const dom = date.month === 2 && date.dayOfMonth === 29 && !leapYear ? 28 : date.dayOfMonth;
      const day = `${year}-${pad(date.month)}-${pad(dom)}`;
      if (day >= today) return { day, year };
    }
  }
  const lunarYear = solarToLunar(today).year;
  for (const year of [lunarYear - 1, lunarYear, lunarYear + 1]) {
    const day = lunarInYear(date.dayOfMonth, date.month, year);
    if (day >= today) return { day, year };
  }
  return { day: lunarInYear(date.dayOfMonth, date.month, lunarYear + 2), year: lunarYear + 2 };
}
export const dateText = (date: Pick<ImportantDate, 'month' | 'dayOfMonth' | 'lunar' | 'leap'>) => `${date.dayOfMonth}/${date.month}${date.lunar ? ` âm lịch${date.leap ? ' (nhuận)' : ''}` : ''}`;
// The original solar day of a lunar date with a year, when it can be worked out.
export const originalSolar = (date: ImportantDate) => date.year === null ? null : date.lunar ? lunarToSolar(date.dayOfMonth, date.month, date.year, date.leap) : `${date.year}-${pad(date.month)}-${pad(date.dayOfMonth)}`;

export type DateView = { id: string; date: ImportantDate; next: string; daysLeft: number; years: number | null; label: string; person: string | null };
export function dateViews(items: readonly LifeItem[], today: string): DateView[] {
  const names = new Map(items.filter(item => item.kind === 'person').map(item => [item.id, (item.data as unknown as Person).name]));
  return items.filter(item => item.kind === 'date').map(item => {
    const date = item.data as unknown as ImportantDate, next = nextOccurrence(date, today), daysLeft = daysBetween(today, next.day);
    const years = date.year === null ? null : next.year - date.year;
    const when = daysLeft === 0 ? 'Hôm nay' : daysLeft === 1 ? 'Ngày mai' : `Còn ${daysLeft} ngày`;
    const what = years === null || years <= 0 ? '' : date.kind === 'birthday' ? ` · tròn ${years} tuổi` : date.kind === 'memorial' ? ` · giỗ lần ${years}` : ` · ${years} năm`;
    return { id: item.id, date, next: next.day, daysLeft, years, label: when + what, person: date.personId ? names.get(date.personId) ?? null : null };
  }).sort((a, b) => a.daysLeft - b.daysLeft || a.date.title.localeCompare(b.date.title, 'vi'));
}

export type PersonView = { id: string; person: Person; last: string | null; lastKind: ContactLog['kind'] | null; daysSince: number | null; due: boolean; overdueDays: number; logs: { id: string; day: string; log: ContactLog }[]; birthday: DateView | null };
export function personViews(items: readonly LifeItem[], today: string): PersonView[] {
  const logs = items.filter(item => item.kind === 'contact').map(item => ({ id: item.id, day: item.day!, log: item.data as unknown as ContactLog })).sort((a, b) => b.day.localeCompare(a.day));
  const dates = dateViews(items, today);
  return items.filter(item => item.kind === 'person').map(item => {
    const person = item.data as unknown as Person, mine = logs.filter(row => row.log.personId === item.id), last = mine[0] ?? null;
    const daysSince = last ? daysBetween(last.day, today) : null;
    const due = person.cycleDays > 0 && (daysSince === null || daysSince >= person.cycleDays);
    return { id: item.id, person, last: last?.day ?? null, lastKind: last?.log.kind ?? null, daysSince, due, overdueDays: due && daysSince !== null ? daysSince - person.cycleDays : 0, logs: mine, birthday: dates.find(d => d.date.personId === item.id && d.date.kind === 'birthday') ?? null };
  }).sort((a, b) => Number(b.due) - Number(a.due) || (b.due ? b.overdueDays - a.overdueDays : 0) || a.person.name.localeCompare(b.person.name, 'vi'));
}

export const personChange = (id: string | null, person: Person): LifeChange => ({ id: id ?? rid('p'), kind: 'person', day: null, data: person as unknown as Record<string, unknown> });
export const contactChange = (personId: string, day: string, kind: ContactLog['kind'], note = ''): LifeChange => ({ id: rid('k'), kind: 'contact', day, data: { personId, kind, note } });
export const dateChange = (id: string | null, date: ImportantDate): LifeChange => ({ id: id ?? rid('e'), kind: 'date', day: null, data: date as unknown as Record<string, unknown> });
// Removing a person removes their check-ins and unlinks (keeps) their dates.
export function deletePerson(items: readonly LifeItem[], personId: string): LifeChange[] {
  return [{ id: personId, deleted: true }, ...items.filter(item => item.kind === 'contact' && (item.data as unknown as ContactLog).personId === personId).map(item => ({ id: item.id, deleted: true as const })),
    ...items.filter(item => item.kind === 'date' && (item.data as unknown as ImportantDate).personId === personId).map(item => dateChange(item.id, { ...(item.data as unknown as ImportantDate), personId: null })),
    // Lent items and gifts keep the typed name; only the link to the deleted person goes.
    ...items.filter(item => (item.kind === 'lend' || item.kind === 'gift') && item.data.personId === personId).map(item => ({ id: item.id, kind: item.kind, day: item.day, data: { ...item.data, personId: null } }))];
}

// For Hôm nay: dates inside their reminder window (at least today) and people due for a check-in.
export function peopleToday(items: readonly LifeItem[], today: string) {
  const dates = dateViews(items, today).filter(view => view.daysLeft <= Math.max(view.date.remindDays, 0));
  const people = personViews(items, today).filter(view => view.due).slice(0, 3);
  return { dates, people };
}
export const lastText = (view: PersonView) => view.last === null ? 'Chưa ghi lần liên lạc nào' : view.daysSince === 0 ? `Hôm nay · ${CONTACT_LABELS[view.lastKind!].toLowerCase()}` : `${view.daysSince} ngày trước · ${CONTACT_LABELS[view.lastKind!].toLowerCase()}`;
export const yesterday = (today: string) => addDays(today, -1);
