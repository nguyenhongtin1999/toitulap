// Nhà & bếp bổ sung (ported from the package): thực đơn tuần và nấu gộp, nơi cất đồ quan trọng,
// dọn sâu theo phòng, dự báo tiền điện từ sổ chỉ số.
import type { DeepClean, LifeChange, LifeItem, MealPlanEntry, MeterReading, MyDish, StashItem } from './life-spaces.ts';
import { CLEAN_ROOMS, MEAL_SLOTS } from './life-spaces.ts';
import { addDays } from './health-records.ts';

type Row<T> = { id: string; day: string | null; data: T };
const of = <T>(items: readonly LifeItem[] | undefined, kind: string): Row<T>[] => (items ?? []).filter(i => i.kind === kind).map(i => ({ id: i.id, day: i.day, data: i.data as unknown as T }));
const rid = (prefix: string) => prefix + Array.from(crypto.getRandomValues(new Uint8Array(12)), b => (b % 36).toString(36)).join('');
const compact = (day: string) => day.replace(/-/g, '');
const fold = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[đĐ]/g, 'd').toLowerCase().replace(/\s+/g, ' ').trim();
const daysBetween = (a: string, b: string) => Math.round((Date.parse(b + 'T00:00:00Z') - Date.parse(a + 'T00:00:00Z')) / 86400000);
const addMonths = (day: string, n: number) => { const [y, m, d] = day.split('-').map(Number), last = new Date(Date.UTC(y, m - 1 + n + 1, 0)).getUTCDate(); return new Date(Date.UTC(y, m - 1 + n, Math.min(d, last))).toISOString().slice(0, 10); };

// ---------------------------------------------------------------- Thực đơn tuần & nấu gộp
export type MealSlot = typeof MEAL_SLOTS[number];
export const MEAL_SLOT_LABELS: Record<MealSlot, string> = { sang: 'Sáng', trua: 'Trưa', toi: 'Tối', phu: 'Phụ' };
export type RecipeRef = { id: string; title: string; minutes: number; ingredients: readonly { name: string; quantity: string }[] };
export const mealPlanId = (day: string, slot: MealSlot) => `mp-${compact(day)}-${slot}`;
export const mealPlanChange = (day: string, slot: MealSlot, entry: MealPlanEntry | null): LifeChange => entry ? { id: mealPlanId(day, slot), kind: 'mealplan', day, data: entry as unknown as Record<string, unknown> } : { id: mealPlanId(day, slot), deleted: true };
export function mealWeek(items: readonly LifeItem[], monday: string) {
  const plans = new Map(of<MealPlanEntry>(items, 'mealplan').map(r => [r.id, r.data]));
  const days = Array.from({ length: 7 }, (_, i) => { const day = addDays(monday, i); return { day, slots: Object.fromEntries(MEAL_SLOTS.map(s => [s, plans.get(mealPlanId(day, s)) ?? null])) as Record<MealSlot, MealPlanEntry | null> }; });
  return { days, planned: days.reduce((n, d) => n + MEAL_SLOTS.filter(s => d.slots[s]).length, 0) };
}
export const mealsOn = (items: readonly LifeItem[], day: string) => MEAL_SLOTS.map(s => ({ slot: s, entry: (items.find(i => i.id === mealPlanId(day, s))?.data as unknown as MealPlanEntry | undefined) ?? null })).filter(x => x.entry);
// What a planned meal points at: one of the app's recipes (r:) or one of your own dishes (d:).
export function refDetails(ref: string | null, recipes: readonly RecipeRef[], dishes: readonly Row<MyDish>[]) {
  if (!ref) return null;
  if (ref.startsWith('r:')) { const r = recipes.find(x => x.id === ref.slice(2)); return r ? { minutes: r.minutes, lines: r.ingredients.map(i => ({ name: i.name, qty: i.quantity })) } : null; }
  const d = dishes.find(x => x.id === ref.slice(2));
  return d ? { minutes: d.data.minutes, lines: d.data.ingredients.map(line => splitQty(line)) } : null;
}
// "200g thịt bò" → { qty: '200g', name: 'thịt bò' }; a line without a leading amount keeps it all as the name.
export function splitQty(line: string) {
  const m = /^\s*(\d+(?:[.,]\d+)?(?:\/\d+)?\s*(?:g|kg|ml|l|lít|muỗng|thìa|quả|trái|củ|bó|gói|hộp|lát|tép|chén|bát|cái|miếng)?)\s+(.+)$/i.exec(line);
  return m ? { qty: m[1].trim(), name: m[2].trim() } : { qty: '', name: line.trim() };
}
const qtyNumber = (q: string) => { const m = /^(\d+)(?:[.,](\d+))?(?:\/(\d+))?\s*(.*)$/.exec(q.trim()); if (!m) return null; const v = m[3] ? Number(m[1]) / Number(m[3]) : Number(`${m[1]}.${m[2] ?? 0}`); return { v, unit: m[4].trim().toLowerCase() }; };
// Gộp nguyên liệu trùng tên: cùng đơn vị thì cộng số lượng, khác thì nối bằng " + ".
export function mergeIngredients(lines: readonly { name: string; qty: string }[]) {
  const map = new Map<string, { name: string; qtys: string[] }>();
  for (const l of lines) { const key = fold(l.name); if (!key) continue; const cur = map.get(key) ?? { name: l.name, qtys: [] }; if (l.qty) cur.qtys.push(l.qty); map.set(key, cur); }
  return [...map.values()].map(({ name, qtys }) => {
    const nums = qtys.map(qtyNumber);
    if (qtys.length > 1 && nums.every(n => n && n.unit === nums[0]!.unit)) { const total = Math.round(nums.reduce((s, n) => s + n!.v, 0) * 100) / 100; return { name, qty: `${String(total).replace('.', ',')}${nums[0]!.unit ? (/^[a-z]/i.test(nums[0]!.unit) && nums[0]!.unit.length <= 3 ? '' : ' ') + nums[0]!.unit : ''}` }; }
    return { name, qty: qtys.join(' + ') };
  }).sort((a, b) => a.name.localeCompare(b.name, 'vi'));
}
// Nấu gộp một ngày: món có công thức xếp theo thời gian nấu giảm dần, nguyên liệu gộp lại.
export function mealPrep(entries: readonly MealPlanEntry[], recipes: readonly RecipeRef[], dishes: readonly Row<MyDish>[]) {
  const known: { title: string; minutes: number | null }[] = [], freeform: string[] = [], lines: { name: string; qty: string }[] = [];
  for (const e of entries) { const d = refDetails(e.ref, recipes, dishes); if (!d) { freeform.push(e.title); continue; } known.push({ title: e.title, minutes: d.minutes }); lines.push(...d.lines); }
  known.sort((a, b) => (b.minutes ?? 0) - (a.minutes ?? 0));
  return { order: known, totalMinutes: known.reduce((s, k) => s + (k.minutes ?? 0), 0), ingredients: mergeIngredients(lines), freeform };
}
export function weekIngredientNames(items: readonly LifeItem[], monday: string, recipes: readonly RecipeRef[], dishes: readonly Row<MyDish>[]) {
  const entries = mealWeek(items, monday).days.flatMap(d => MEAL_SLOTS.map(s => d.slots[s]).filter((e): e is MealPlanEntry => !!e));
  return mergeIngredients(entries.flatMap(e => refDetails(e.ref, recipes, dishes)?.lines ?? [])).map(i => i.name);
}
export function weekText(items: readonly LifeItem[], monday: string) {
  const names = ['Thứ hai', 'Thứ ba', 'Thứ tư', 'Thứ năm', 'Thứ sáu', 'Thứ bảy', 'Chủ nhật'];
  return mealWeek(items, monday).days.map((d, i) => { const parts = MEAL_SLOTS.filter(s => d.slots[s]).map(s => `${MEAL_SLOT_LABELS[s]}: ${d.slots[s]!.title}`); return parts.length ? `${names[i]} ${Number(d.day.slice(8, 10))}/${Number(d.day.slice(5, 7))}: ${parts.join(' · ')}` : null; }).filter(Boolean).join('\n');
}

// ---------------------------------------------------------------- Nơi cất đồ quan trọng
export const STASH_LABELS: Record<StashItem['group'], string> = { keys: 'Chìa khoá', docs: 'Giấy tờ gốc', devices: 'Dữ liệu & thiết bị', money: 'Tiền & két', other: 'Khác' };
export const STASH_SAMPLES: { name: string; group: StashItem['group'] }[] = [
  { name: 'Chìa khoá dự phòng', group: 'keys' }, { name: 'Hợp đồng thuê nhà bản gốc', group: 'docs' }, { name: 'Hộ chiếu', group: 'docs' }, { name: 'Sổ hộ khẩu, giấy khai sinh', group: 'docs' },
  { name: 'Ổ cứng sao lưu ảnh', group: 'devices' }, { name: 'Hộp điện thoại cũ, IMEI', group: 'devices' }, { name: 'Tiền mặt dự phòng', group: 'money' },
];
export const stashRows = (items: readonly LifeItem[]) => of<StashItem>(items, 'stash').map(r => ({ id: r.id, s: r.data })).sort((a, b) => a.s.group.localeCompare(b.s.group) || a.s.name.localeCompare(b.s.name, 'vi'));
export const stashChange = (id: string | null, s: StashItem): LifeChange => ({ id: id ?? rid('sc'), kind: 'stash', day: null, data: s as unknown as Record<string, unknown> });

// ---------------------------------------------------------------- Dọn sâu theo phòng
export type CleanRoom = typeof CLEAN_ROOMS[number];
export const ROOM_INFO: Record<CleanRoom, { label: string; tasks: string[] }> = {
  'phong-ngu': { label: 'Phòng ngủ', tasks: ['Giặt chăn, ga, vỏ gối', 'Hút bụi gầm giường', 'Lau quạt, điều hoà', 'Sắp lại tủ quần áo'] },
  bep: { label: 'Bếp', tasks: ['Cọ máy hút mùi, lưới lọc', 'Lau trong tủ lạnh, bỏ đồ hết hạn', 'Cọ bếp, lò vi sóng', 'Lau tủ bếp, kệ gia vị'] },
  'phong-tam': { label: 'Phòng tắm', tasks: ['Cọ ron gạch, vòi sen', 'Thông cống thoát nước', 'Giặt thảm, rèm tắm', 'Lau gương, kệ'] },
  'phong-khach': { label: 'Phòng khách', tasks: ['Lau cửa kính, rèm', 'Hút bụi sofa, gầm ghế', 'Lau quạt, đèn', 'Dọn kệ sách, đồ trang trí'] },
  'ban-cong': { label: 'Ban công', tasks: ['Quét dọn, lau lan can', 'Tỉa cây, thay đất', 'Lau cửa lưới, cửa kính', 'Sắp lại đồ cất'] },
};
export const CLEAN_DEFAULT_MONTHS = 3;
export function deepCleanViews(items: readonly LifeItem[], today: string) {
  const saved = new Map(of<DeepClean>(items, 'deepclean').map(r => [r.id.slice(3) as CleanRoom, r.data]));
  return CLEAN_ROOMS.map(room => {
    const d = saved.get(room) ?? null, next = d?.lastDone ? addMonths(d.lastDone, d.cycleMonths) : null, daysLeft = next ? daysBetween(today, next) : null;
    return { room, label: ROOM_INFO[room].label, d, configured: !!d, next, daysLeft, due: !!d && (daysLeft === null || daysLeft <= 0), done: d?.tasks.filter(t => t.done).length ?? 0, total: d?.tasks.length ?? 0 };
  });
}
export const cleanChange = (room: CleanRoom, d: DeepClean): LifeChange => ({ id: `dc-${room}`, kind: 'deepclean', day: null, data: d as unknown as Record<string, unknown> });
export const cleanSetup = (room: CleanRoom, cycleMonths = CLEAN_DEFAULT_MONTHS, lastDone: string | null = null): DeepClean => ({ cycleMonths, lastDone, tasks: ROOM_INFO[room].tasks.map(text => ({ text, done: false })), logs: lastDone ? [lastDone] : [] });
// Đã dọn xong hôm nay: ghi một đợt, đặt lại checklist cho lần sau.
export const cleanDone = (d: DeepClean, today: string): DeepClean => ({ ...d, lastDone: today, logs: [today, ...d.logs.filter(l => l !== today)].slice(0, 24), tasks: d.tasks.map(t => ({ ...t, done: false })) });

// ---------------------------------------------------------------- Dự báo tiền điện
// Biểu giá bán lẻ điện sinh hoạt 5 bậc theo Quyết định 2892/QĐ-BCT, áp dụng từ 1/11/2026, chưa gồm thuế GTGT.
// Thuế GTGT 8% áp dụng tới hết 31/12/2026 theo Nghị quyết 204/2025/QH15; sau đó dùng mức 10% nếu không có quy định mới.
export const EVN_TIERS = [{ upTo: 100, price: 1901 }, { upTo: 200, price: 2289 }, { upTo: 400, price: 2894 }, { upTo: 700, price: 3456 }, { upTo: Infinity, price: 3844 }] as const;
export const EVN_SOURCE = 'Biểu giá 5 bậc theo Quyết định 2892/QĐ-BCT, áp dụng từ 1/11/2026';
export const vatFor = (month: string) => month <= '2026-12' ? 0.08 : 0.1;
export function electricCost(kwh: number) {
  let left = Math.max(0, Math.round(kwh)), from = 0, total = 0;
  const tiers: { from: number; to: number | null; kwh: number; price: number; cost: number }[] = [];
  for (const t of EVN_TIERS) {
    if (left <= 0) break;
    const size = t.upTo === Infinity ? left : t.upTo - from, used = Math.min(left, size);
    tiers.push({ from: from + 1, to: t.upTo === Infinity ? null : t.upTo, kwh: used, price: t.price, cost: used * t.price });
    total += used * t.price; left -= used; from = t.upTo === Infinity ? from : t.upTo;
  }
  return { total, tiers };
}
// Sổ chỉ số ghi mỗi tháng một lần (chỉ số đầu tháng). Nhịp dùng mỗi ngày lấy trung bình tối đa 3 kỳ gần nhất,
// nhân với số ngày của tháng này để ra số kWh dự kiến.
const monthStart = (m: string) => `${m}-01`;
const monthAddKey = (m: string, n: number) => new Date(Date.UTC(Number(m.slice(0, 4)), Number(m.slice(5, 7)) - 1 + n, 1)).toISOString().slice(0, 7);
// Mỗi chỉ số gắn với tháng ghi (như danh sách ở Điện nước): lượng dùng của một kỳ là hiệu với lần ghi trước, gọi theo tháng ghi.
// Kỳ tới là lần ghi kế tiếp: tháng này nếu chưa ghi, không thì tháng sau. Thuế GTGT lấy theo tháng ghi kỳ tới.
export function electricForecast(items: readonly LifeItem[], today: string) {
  const reads = of<MeterReading>(items, 'meter').filter(r => r.data.kind === 'dien').map(r => ({ month: `${r.id.slice(7, 11)}-${r.id.slice(11, 13)}`, reading: r.data.reading }))
    .filter(r => r.month <= today.slice(0, 7)).sort((a, b) => a.month.localeCompare(b.month));
  const periods: { month: string; used: number; perDay: number }[] = [];
  for (let i = 1; i < reads.length; i++) {
    const a = reads[i - 1], b = reads[i], days = daysBetween(monthStart(a.month), monthStart(b.month)), used = b.reading - a.reading;
    if (days > 0 && used >= 0) periods.push({ month: b.month, used, perDay: used / days });
  }
  if (!periods.length) return { available: false as const, reason: reads.length ? 'Ghi thêm chỉ số tháng kế tiếp để app tính được nhịp dùng điện.' : 'Ghi chỉ số công tơ điện ở hai tháng liền nhau để app dự báo tiền điện kỳ tới.' };
  const recent = periods.slice(-3), perDay = recent.reduce((s, p) => s + p.perDay, 0) / recent.length;
  const latest = reads[reads.length - 1].month, current = today.slice(0, 7), month = latest < current ? current : monthAddKey(latest, 1);
  const days = daysBetween(monthStart(monthAddKey(month, -1)), monthStart(month));
  const kwh = Math.round(perDay * days), cost = electricCost(kwh), vat = vatFor(month), last = periods[periods.length - 1];
  return {
    available: true as const, month, months: recent.map(p => p.month), perDay: Math.round(perDay * 10) / 10, kwh, cost: cost.total, tiers: cost.tiers, vat, withVat: Math.round(cost.total * (1 + vat)),
    lastMonth: last.month, lastKwh: last.used, lastCost: electricCost(last.used).total, diffPct: last.used > 0 ? Math.round((kwh - last.used) / last.used * 100) : null,
  };
}
