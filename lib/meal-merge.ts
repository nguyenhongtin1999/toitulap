// Bữa ăn được ghi ở hai nơi: trang Bữa (dữ liệu Ăn uống) và Thực đơn tuần (sổ bếp). Hai nơi lưu vẫn riêng; ở đây chỉ đọc
// chung, nên món xếp ở nơi này thì nơi kia cũng thấy. Món trùng cả ngày, bữa và tên chỉ hiện một lần.
import type { Pantry } from './everyday.ts';
import { MEAL_SLOTS, type LifeItem, type MealPlanEntry } from './life-spaces.ts';
import { MEAL_SLOT_LABELS, mealWeek, type MealSlot } from './home-more.ts';

export type Meal = Pantry['meals'][number];
const WEEK_MEAL = /^mp-(\d{4})(\d{2})(\d{2})-(sang|trua|toi|phu)$/;
/** Bữa đọc từ Thực đơn tuần giữ mã của ô đã xếp, để mở lại đúng tuần. */
export const isWeekMeal = (id: string) => WEEK_MEAL.test(id);
export const weekMealDay = (id: string) => { const m = WEEK_MEAL.exec(id); return m ? `${m[1]}-${m[2]}-${m[3]}` : null; };
export const slotOf = (meal: { slot?: MealSlot }): MealSlot => meal.slot ?? 'trua';
const fold = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[đĐ]/g, 'd').toLowerCase().replace(/\s+/g, ' ').trim();
const keyOf = (day: string, slot: MealSlot, title: string) => `${day}|${slot}|${fold(title)}`;

/** Bữa ở trang Bữa, thêm các món của Thực đơn tuần dưới dạng bữa dự kiến. Chưa xếp món nào thì trả lại đúng danh sách cũ. */
export function mergeMeals(meals: readonly Meal[], items: readonly LifeItem[] | undefined): Meal[] {
  const plans = (items ?? []).filter(item => item.kind === 'mealplan' && WEEK_MEAL.test(item.id));
  if (!plans.length) return meals as Meal[];
  const known = new Set(meals.map(m => keyOf(m.day, slotOf(m), m.title))), extra: Meal[] = [];
  for (const item of plans) {
    const [, y, m, d, s] = WEEK_MEAL.exec(item.id)!, e = item.data as unknown as MealPlanEntry, day = `${y}-${m}-${d}`, slot = s as MealSlot;
    if (known.has(keyOf(day, slot, e.title))) continue;
    extra.push({ id: item.id, title: e.title, day, slot, status: 'planned', ingredients: '', note: e.note, ...(e.ref?.startsWith('r:') ? { recipeId: e.ref.slice(2) } : {}) });
  }
  return extra.length ? [...meals, ...extra] : meals as Meal[];
}
/** Xác nhận đã ăn một món của Thực đơn tuần: thành một bữa thật ở trang Bữa. Ô trong Thực đơn tuần vẫn giữ nguyên. */
export const eatenFromWeek = (meal: Meal, id: string, ingredients = ''): Meal => ({ ...meal, id, status: 'eaten', ingredients });

export type WeekSlot = { entry: MealPlanEntry | null; own: Meal[] };
/** Một tuần của Thực đơn tuần, mỗi ô kèm các bữa đã ghi ở trang Bữa (không lặp món trùng tên với ô). */
export function weekSlots(items: readonly LifeItem[], meals: readonly Meal[], monday: string) {
  const week = mealWeek(items, monday);
  const days = week.days.map(d => ({ day: d.day, slots: Object.fromEntries(MEAL_SLOTS.map(s => {
    const entry = d.slots[s];
    return [s, { entry, own: meals.filter(m => m.day === d.day && slotOf(m) === s && (!entry || fold(m.title) !== fold(entry.title))) }];
  })) as Record<MealSlot, WeekSlot> }));
  return { days, planned: days.reduce((n, d) => n + MEAL_SLOTS.filter(s => d.slots[s].entry || d.slots[s].own.length).length, 0) };
}
export const slotTitles = (slot: WeekSlot) => [slot.entry?.title, ...slot.own.map(m => m.title)].filter((t): t is string => !!t);

/** Thực đơn cả tuần dạng chữ, để chép gửi người khác. */
export function weekText(days: readonly { day: string; slots: Record<MealSlot, WeekSlot> }[]) {
  const names = ['Thứ hai', 'Thứ ba', 'Thứ tư', 'Thứ năm', 'Thứ sáu', 'Thứ bảy', 'Chủ nhật'];
  return days.map((d, i) => { const parts = MEAL_SLOTS.map(s => [s, slotTitles(d.slots[s]).join(', ')] as const).filter(([, t]) => t).map(([s, t]) => `${MEAL_SLOT_LABELS[s]}: ${t}`); return parts.length ? `${names[i]} ${Number(d.day.slice(8, 10))}/${Number(d.day.slice(5, 7))}: ${parts.join(' · ')}` : null; }).filter(Boolean).join('\n');
}

export type PrepEntry = MealPlanEntry & { lines?: { name: string; qty: string }[] };
// “Trứng · 2 quả” ở ô Nguyên liệu của một bữa → tên và lượng.
const mealLines = (text: string) => text.split('\n').map(line => { const [name, ...qty] = line.split(' · '); return { name: name.trim(), qty: qty.join(' · ').trim() }; }).filter(l => l.name);
/** Món cần nấu của một ngày: ô đã xếp và bữa còn dự kiến ở trang Bữa. Bữa đã ăn không cần chuẩn bị nữa. */
export const prepEntries = (day: { slots: Record<MealSlot, WeekSlot> }): PrepEntry[] => MEAL_SLOTS.flatMap(s => {
  const { entry, own } = day.slots[s];
  return [...(entry ? [entry] : []), ...own.filter(m => m.status === 'planned').map(m => ({ ref: m.recipeId ? `r:${m.recipeId}` : null, title: m.title, note: m.note, ...(!m.recipeId && m.ingredients.trim() ? { lines: mealLines(m.ingredients) } : {}) }))];
});
