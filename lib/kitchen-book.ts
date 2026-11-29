// Món tủ của tôi, sổ quán ngon và tiếp khách (ported from the package's custom recipes with
// their rating and cook history, restaurants and guest events). Pure helpers, no storage.
import type { Eatery, HostCheck, HostEvent, LifeChange, LifeItem, MyDish } from './life-spaces.ts';
export type { Eatery, HostEvent, MyDish } from './life-spaces.ts';

type Row<T> = { id: string; day: string | null; data: T };
const of = <T>(items: readonly LifeItem[], kind: string): Row<T>[] => items.filter(item => item.kind === kind).map(item => ({ id: item.id, day: item.day, data: item.data as unknown as T }));
const rid = (prefix: string) => prefix + Array.from(crypto.getRandomValues(new Uint8Array(12)), b => (b % 36).toString(36)).join('');
const diff = (from: string, to: string) => Math.round((Date.parse(to + 'T00:00:00Z') - Date.parse(from + 'T00:00:00Z')) / 86400000);
const change = (id: string, kind: string, data: object): LifeChange => ({ id, kind, day: null, data: data as Record<string, unknown> });
const fold = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D').toLowerCase().replace(/\s+/g, ' ').trim();
export const splitLines = (raw: string, max: number) => raw.split('\n').map(line => line.replace(/^\s*(?:[-•*]|\d+[.)])\s*/, '').trim()).filter(Boolean).slice(0, max);

// ---- Món tủ của tôi ----
export type DishSort = 'name' | 'rating' | 'cooked';
export function dishViews(items: readonly LifeItem[], sort: DishSort = 'name', query = '') {
  const q = fold(query);
  return of<MyDish>(items, 'dish').filter(d => !q || fold(d.data.name).includes(q) || d.data.ingredients.some(i => fold(i).includes(q)))
    .sort((a, b) => sort === 'rating' ? b.data.rating - a.data.rating || b.data.cookCount - a.data.cookCount || a.data.name.localeCompare(b.data.name, 'vi')
      : sort === 'cooked' ? b.data.cookCount - a.data.cookCount || (b.data.lastCooked ?? '').localeCompare(a.data.lastCooked ?? '') || a.data.name.localeCompare(b.data.name, 'vi')
        : a.data.name.localeCompare(b.data.name, 'vi'));
}
export const dishChange = (id: string | null, dish: MyDish) => change(id ?? rid('d'), 'dish', dish);
export const dishCookedChange = (row: Row<MyDish>, today: string) => change(row.id, 'dish', { ...row.data, cookCount: row.data.cookCount + 1, lastCooked: today });
export const dishRateChange = (row: Row<MyDish>, rating: number) => change(row.id, 'dish', { ...row.data, rating: row.data.rating === rating ? 0 : rating });
export function dishSummary(items: readonly LifeItem[], today: string) {
  const dishes = of<MyDish>(items, 'dish');
  const cooked = dishes.reduce((s, d) => s + d.data.cookCount, 0);
  const thisMonth = dishes.filter(d => d.data.lastCooked?.startsWith(today.slice(0, 7))).length;
  const forgotten = dishes.filter(d => d.data.cookCount > 0 && d.data.lastCooked && diff(d.data.lastCooked, today) >= 30).sort((a, b) => b.data.rating - a.data.rating);
  return { count: dishes.length, cooked, thisMonth, forgotten };
}

// ---- Sổ quán ngon ----
export type EateryFilter = 'all' | 'tried' | 'want';
export function eateryViews(items: readonly LifeItem[], filter: EateryFilter = 'all', area = '') {
  return of<Eatery>(items, 'eatery').filter(r => (filter === 'all' || r.data.status === filter) && (!area || r.data.area === area))
    .sort((a, b) => Number(a.data.status === 'want') - Number(b.data.status === 'want')
      || (a.data.status === 'tried' ? (b.data.rating ?? 0) - (a.data.rating ?? 0) || (b.data.lastVisit ?? '').localeCompare(a.data.lastVisit ?? '') : 0)
      || a.data.name.localeCompare(b.data.name, 'vi'));
}
export const eateryAreas = (items: readonly LifeItem[]) => [...new Set(of<Eatery>(items, 'eatery').map(r => r.data.area))].sort((a, b) => a.localeCompare(b, 'vi'));
export const eateryChange = (id: string | null, eatery: Eatery) => change(id ?? rid('r'), 'eatery', eatery);
export const eateryTriedChange = (row: Row<Eatery>, visit: { rating: number | null; bestDish: string; avgPrice: number | null; day: string }) =>
  change(row.id, 'eatery', { ...row.data, status: 'tried', rating: visit.rating, bestDish: visit.bestDish, avgPrice: visit.avgPrice ?? row.data.avgPrice, lastVisit: visit.day, wantReason: '', wantSource: '' });
// "Hôm nay ăn đâu?": one want-to-try place, or a favourite not visited for a while.
export function eateryPick(items: readonly LifeItem[], today: string, area = '', seed = Math.random()) {
  const all = eateryViews(items, 'all', area);
  const want = all.filter(r => r.data.status === 'want');
  const loved = all.filter(r => r.data.status === 'tried' && (r.data.rating ?? 0) >= 4 && (!r.data.lastVisit || diff(r.data.lastVisit, today) >= 21));
  const pool = want.length ? want : loved;
  return pool.length ? { place: pool[Math.floor(seed * pool.length) % pool.length], why: want.length ? 'Quán bạn ghi là muốn thử' : 'Quán bạn chấm cao, lâu rồi chưa quay lại' } : null;
}

// ---- Tiếp khách ----
export const HOST_CHECKLIST: readonly Omit<HostCheck, 'done'>[] = [
  { key: 'don-nha', label: 'Dọn nhà, sắp xếp phòng khách và nhà vệ sinh' },
  { key: 'mua-do', label: 'Mua đồ theo thực đơn (nút bên dưới thêm nguyên liệu vào Cần mua)' },
  { key: 'du-phong', label: 'Đồ dự phòng: khăn giấy, nước uống, đá, túi rác, dép trong nhà' },
];
export const hostDefaultChecklist = (): HostCheck[] => HOST_CHECKLIST.map(c => ({ ...c, done: false }));
export const hostKey = () => 'c' + Array.from(crypto.getRandomValues(new Uint8Array(6)), b => (b % 36).toString(36)).join('');
export type HostView = Row<HostEvent> & { daysLeft: number; past: boolean; done: number; total: number; label: string };
export function hostViews(items: readonly LifeItem[], today: string): HostView[] {
  return of<HostEvent>(items, 'host').map(row => {
    const daysLeft = diff(today, row.data.eventDate), done = row.data.checklist.filter(c => c.done).length;
    return { ...row, daysLeft, past: daysLeft < 0, done, total: row.data.checklist.length, label: daysLeft < 0 ? `Đã qua ${-daysLeft} ngày` : daysLeft === 0 ? 'Hôm nay' : daysLeft === 1 ? 'Ngày mai' : `Còn ${daysLeft} ngày` };
  }).sort((a, b) => Number(a.past) - Number(b.past) || (a.past ? b.data.eventDate.localeCompare(a.data.eventDate) : a.data.eventDate.localeCompare(b.data.eventDate)));
}
export const hostChange = (id: string | null, event: HostEvent) => change(id ?? rid('g'), 'host', event);
export const hostToggleChange = (row: Row<HostEvent>, key: string) => change(row.id, 'host', { ...row.data, checklist: row.data.checklist.map(c => c.key === key ? { ...c, done: !c.done } : c) });
type RecipeLike = { id: string; title: string; ingredients: readonly { name: string }[] };
// Ingredient names of the menu, without repeats; menu refs are r:<recipe id> or d:<dish id>.
export function hostIngredients(event: HostEvent, recipes: readonly RecipeLike[], dishes: readonly Row<MyDish>[]) {
  const seen = new Set<string>(), out: string[] = [];
  for (const m of event.menu) {
    const names = m.ref.startsWith('r:') ? recipes.find(r => r.id === m.ref.slice(2))?.ingredients.map(i => i.name) ?? []
      : dishes.find(d => d.id === m.ref.slice(2))?.data.ingredients ?? [];
    for (const name of names) { const key = fold(name); if (key && !seen.has(key)) { seen.add(key); out.push(name); } }
  }
  return out;
}
