// Biểu mẫu của trang Liên lạc: điền sẵn từ mục đang có, rồi đọc lại thành dữ liệu để lưu hoặc trả về một câu báo lỗi dễ hiểu.
import type { ContactLog, GiftGot, GiftPlan, ImportantDate, LentItem, Person, SocialLog } from './life-spaces.ts';
import { amountOf } from './ledger.ts';
import { lunarToSolar } from './lunar.ts';
import type { DateView, PersonView } from './people.ts';

const digits = (n: number | null | undefined) => n == null ? '' : String(n);
const number = (raw: string) => raw.trim() ? Number(raw) : null;
type DayParts = { day: string; month: string; year: string; lunar: boolean };
/** Ngày, tháng và năm (nếu nhớ); ngày dương có ghi năm thì so đúng số ngày của tháng đó. */
function readDay({ day, month, year, lunar }: DayParts): { day: number; month: number; year: number | null } | { error: string } {
  const d = number(day), m = number(month), y = number(year);
  if (!d || !m) return { error: 'Ghi cả ngày và tháng.' };
  if (m > 12) return { error: 'Tháng từ 1 đến 12.' };
  if (y !== null && (y < 1900 || y > 2100)) return { error: 'Năm từ 1900 đến 2100.' };
  const last = lunar ? 30 : new Date(Date.UTC(y ?? 2024, m, 0)).getUTCDate();
  return d > last ? { error: lunar ? 'Tháng âm lịch nhiều nhất là 30 ngày.' : `Tháng ${m}${y === null ? '' : `/${y}`} chỉ có ${last} ngày.` } : { day: d, month: m, year: y };
}

// ---------------------------------------------------------------- Người
export type PersonForm = DayParts & { id: string | null; name: string; relation: Person['relation']; phone: string; cycleDays: number; note: string };
export const personForm = (start: Partial<PersonForm> = {}): PersonForm => ({ id: null, name: '', relation: 'family', phone: '', cycleDays: 30, note: '', day: '', month: '', year: '', lunar: false, ...start });
export const personFormOf = ({ id, person, birthday }: PersonView) => personForm({ id, ...person, day: digits(birthday?.date.dayOfMonth), month: digits(birthday?.date.month), year: digits(birthday?.date.year), lunar: birthday?.date.lunar ?? false });
/** `birthday` để null khi không ghi ngày sinh. */
export function readPersonForm(form: PersonForm): { person: Person; birthday: Pick<ImportantDate, 'dayOfMonth' | 'month' | 'year' | 'lunar'> | null } | { error: string } {
  const name = form.name.trim(), phone = form.phone.trim();
  if (!name) return { error: 'Nhập tên hoặc cách bạn gọi.' };
  if (phone && !/^[+\d][\d .-]{2,19}$/.test(phone)) return { error: 'Số điện thoại chỉ gồm chữ số, dấu cách, dấu chấm hoặc gạch.' };
  const person: Person = { name, relation: form.relation, phone, cycleDays: form.cycleDays, note: form.note.trim() };
  if (!form.day.trim() && !form.month.trim()) return form.year.trim() ? { error: 'Ngày sinh: ghi cả ngày và tháng.' } : { person, birthday: null };
  const read = readDay(form);
  return 'error' in read ? { error: `Ngày sinh: ${read.error.charAt(0).toLocaleLowerCase('vi')}${read.error.slice(1)}` } : { person, birthday: { dayOfMonth: read.day, month: read.month, year: read.year, lunar: form.lunar } };
}

// ---------------------------------------------------------------- Ngày quan trọng
export type DateForm = DayParts & { id: string | null; title: string; kind: ImportantDate['kind']; leap: boolean; remindDays: number; personId: string | null; note: string };
export const dateForm = (start: Partial<DateForm> = {}): DateForm => ({ id: null, title: '', kind: 'birthday', day: '', month: '', year: '', lunar: false, leap: false, remindDays: 3, personId: null, note: '', ...start });
export const dateFormOf = ({ id, date }: DateView) => dateForm({ id, title: date.title, kind: date.kind, day: digits(date.dayOfMonth), month: digits(date.month), year: digits(date.year), lunar: date.lunar, leap: date.leap, remindDays: date.remindDays, personId: date.personId, note: date.note });
export function readDateForm(form: DateForm): { date: ImportantDate } | { error: string } {
  const title = form.title.trim();
  if (!title) return { error: 'Đặt tên cho dịp này.' };
  const read = readDay(form);
  if ('error' in read) return read;
  const leap = form.lunar && form.leap;
  if (leap && read.year !== null && !lunarToSolar(read.day, read.month, read.year, true)) return { error: `Năm ${read.year} không có tháng ${read.month} nhuận.` };
  return { date: { title, kind: form.kind, month: read.month, dayOfMonth: read.day, year: read.year, lunar: form.lunar, leap, remindDays: form.remindDays, personId: form.personId, note: form.note.trim() } };
}

// ---------------------------------------------------------------- Lần liên lạc
export type LogForm = { kind: ContactLog['kind']; day: string; note: string };

// ---------------------------------------------------------------- Cho mượn
export type LendForm = { id: string | null; itemName: string; borrower: string; personId: string | null; borrowedDate: string; dueDate: string; returnedDate: string | null; note: string };
export const lendForm = (today: string, start: Partial<LendForm> = {}): LendForm => ({ id: null, itemName: '', borrower: '', personId: null, borrowedDate: today, dueDate: '', returnedDate: null, note: '', ...start });
export const lendFormOf = (id: string, data: LentItem): LendForm => ({ id, ...data, dueDate: data.dueDate ?? '' });
export function readLendForm(form: LendForm): { item: LentItem } | { error: string } {
  const itemName = form.itemName.trim(), borrower = form.borrower.trim();
  if (!itemName || !borrower) return { error: 'Ghi món đồ và người mượn.' };
  if (form.dueDate && form.dueDate < form.borrowedDate) return { error: 'Ngày hẹn trả phải sau ngày cho mượn.' };
  if (form.returnedDate && form.returnedDate < form.borrowedDate) return { error: 'Ngày cho mượn phải trước ngày đã trả.' };
  return { item: { itemName, borrower, personId: form.personId, borrowedDate: form.borrowedDate, dueDate: form.dueDate || null, returnedDate: form.returnedDate, note: form.note.trim() } };
}

// ---------------------------------------------------------------- Quà sẽ tặng, quà đã nhận
export type GiftForm = { id: string | null; recipient: string; personId: string | null; occasion: string; occasionDate: string; idea: string; budget: string; actual: string; status: GiftPlan['status']; note: string };
export const giftForm = (start: Partial<GiftForm> = {}): GiftForm => ({ id: null, recipient: '', personId: null, occasion: '', occasionDate: '', idea: '', budget: '', actual: '', status: 'pending', note: '', ...start });
export const giftFormOf = (id: string, data: GiftPlan): GiftForm => ({ id, ...data, occasionDate: data.occasionDate ?? '', budget: data.budget ? String(data.budget) : '', actual: digits(data.actual) });
export function readGiftForm(form: GiftForm): { gift: GiftPlan } | { error: string } {
  const recipient = form.recipient.trim(), occasion = form.occasion.trim(), budget = form.budget.trim() ? amountOf(form.budget) : 0, actual = form.actual.trim() ? amountOf(form.actual) : null;
  if (!recipient || !occasion) return { error: 'Ghi người nhận và dịp tặng.' };
  if (budget === null || (form.actual.trim() && actual === null)) return { error: 'Số tiền chưa đọc được, ví dụ 300k.' };
  return { gift: { recipient, personId: form.personId, occasion, occasionDate: form.occasionDate || null, idea: form.idea.trim(), budget, actual, status: form.status, note: form.note.trim() } };
}
export type GotForm = { id: string | null; giver: string; occasion: string; giftName: string; receivedDate: string; thanked: boolean; note: string };
export const gotForm = (today: string): GotForm => ({ id: null, giver: '', occasion: '', giftName: '', receivedDate: today, thanked: false, note: '' });
export function readGotForm(form: GotForm): { gift: GiftGot } | { error: string } {
  const giver = form.giver.trim(), giftName = form.giftName.trim();
  return !giver || !giftName ? { error: 'Ghi món quà và người tặng.' } : { gift: { giver, giftName, occasion: form.occasion.trim(), receivedDate: form.receivedDate, thanked: form.thanked, note: form.note.trim() } };
}

// ---------------------------------------------------------------- Buổi gặp
export type MeetForm = { id: string | null; title: string; day: string; kind: SocialLog['kind']; energy: number; note: string };
export function readMeetForm(form: MeetForm): { log: SocialLog } | { error: string } {
  const title = form.title.trim();
  return title ? { log: { title, kind: form.kind, energy: form.energy, note: form.note.trim() } } : { error: 'Ghi tên buổi gặp hoặc nhóm bạn.' };
}
