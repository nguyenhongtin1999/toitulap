// Cho mượn đồ, sổ quà tặng và pin xã hội (ported from the package's lent items, gifts,
// received gifts and social battery). Everything is computed on the device from the items.
import type { GiftGot, GiftPlan, LentItem, LifeChange, LifeItem, SocialGoal, SocialLog } from './life-spaces.ts';
export type { GiftGot, GiftPlan, LentItem, SocialLog } from './life-spaces.ts';
import { addDays } from './health-records.ts';

type Row<T> = { id: string; day: string | null; data: T };
const of = <T>(items: readonly LifeItem[], kind: string): Row<T>[] => items.filter(item => item.kind === kind).map(item => ({ id: item.id, day: item.day, data: item.data as unknown as T }));
const rid = (prefix: string) => prefix + Array.from(crypto.getRandomValues(new Uint8Array(12)), b => (b % 36).toString(36)).join('');
const diff = (from: string, to: string) => Math.round((Date.parse(to + 'T00:00:00Z') - Date.parse(from + 'T00:00:00Z')) / 86400000);
const change = (id: string, kind: string, day: string | null, data: object): LifeChange => ({ id, kind, day, data: data as Record<string, unknown> });

// ---- Cho mượn đồ ----
export type LentView = Row<LentItem> & { returned: boolean; overdue: boolean; dueSoon: boolean; daysOut: number; daysLeft: number | null; label: string };
export function lentViews(items: readonly LifeItem[], today: string): LentView[] {
  return of<LentItem>(items, 'lend').map(row => {
    const d = row.data, returned = d.returnedDate !== null, daysLeft = d.dueDate ? diff(today, d.dueDate) : null;
    const overdue = !returned && daysLeft !== null && daysLeft < 0, dueSoon = !returned && daysLeft !== null && daysLeft >= 0 && daysLeft <= 3;
    const daysOut = Math.max(0, diff(d.borrowedDate, returned ? d.returnedDate! : today));
    const label = returned ? `Đã trả sau ${daysOut} ngày` : overdue ? `Quá hẹn ${-daysLeft!} ngày` : daysLeft === 0 ? 'Hẹn trả hôm nay' : daysLeft !== null ? `Còn ${daysLeft} ngày tới hẹn trả` : `Đã mượn ${daysOut} ngày`;
    return { ...row, returned, overdue, dueSoon, daysOut, daysLeft, label };
  }).sort((a, b) => Number(a.returned) - Number(b.returned) || Number(b.overdue) - Number(a.overdue)
    || (a.returned ? b.data.returnedDate!.localeCompare(a.data.returnedDate!) : (a.data.dueDate ?? '9999').localeCompare(b.data.dueDate ?? '9999') || a.data.borrowedDate.localeCompare(b.data.borrowedDate)));
}
export const lentChange = (id: string | null, item: LentItem) => change(id ?? rid('ln'), 'lend', null, item);
export const lentReturnChange = (view: Row<LentItem>, day: string | null) => change(view.id, 'lend', null, { ...view.data, returnedDate: day });
export function lentSummary(views: readonly LentView[]) {
  const out = views.filter(v => !v.returned);
  return { out: out.length, overdue: out.filter(v => v.overdue).length, dueSoon: out.filter(v => v.dueSoon).length, returned: views.length - out.length };
}

// ---- Sổ quà tặng ----
export const GIFT_STATUS_LABELS: Record<GiftPlan['status'], string> = { pending: 'Chưa mua', bought: 'Đã mua', given: 'Đã tặng' };
export type GiftView = Row<GiftPlan> & { daysLeft: number | null; upcoming: boolean; overBudget: boolean; label: string };
export function giftViews(items: readonly LifeItem[], today: string): GiftView[] {
  return of<GiftPlan>(items, 'gift').map(row => {
    const d = row.data, daysLeft = d.occasionDate ? diff(today, d.occasionDate) : null;
    const upcoming = d.status !== 'given' && daysLeft !== null && daysLeft >= 0 && daysLeft <= 14;
    const overBudget = d.budget > 0 && d.actual !== null && d.actual > d.budget;
    const label = d.status === 'given' ? 'Đã tặng' : daysLeft === null ? 'Chưa chọn ngày' : daysLeft < 0 ? `Dịp đã qua ${-daysLeft} ngày` : daysLeft === 0 ? 'Hôm nay' : `Còn ${daysLeft} ngày`;
    return { ...row, daysLeft, upcoming, overBudget, label };
  }).sort((a, b) => Number(a.data.status === 'given') - Number(b.data.status === 'given')
    || (a.data.status === 'given' ? (b.data.occasionDate ?? '').localeCompare(a.data.occasionDate ?? '') : (a.data.occasionDate ?? '9999').localeCompare(b.data.occasionDate ?? '9999')));
}
export const giftChange = (id: string | null, gift: GiftPlan) => change(id ?? rid('gf'), 'gift', null, gift);
export const giftStatusChange = (view: Row<GiftPlan>, status: GiftPlan['status']) => change(view.id, 'gift', null, { ...view.data, status });
export function giftYear(views: readonly GiftView[], year: string) {
  const mine = views.filter(v => (v.data.occasionDate ?? '').startsWith(year));
  const spent = mine.reduce((s, v) => s + (v.data.actual ?? 0), 0), budget = mine.reduce((s, v) => s + v.data.budget, 0);
  return { count: mine.length, given: mine.filter(v => v.data.status === 'given').length, spent, budget, overBudget: mine.filter(v => v.overBudget).length };
}
export const gotViews = (items: readonly LifeItem[]) => of<GiftGot>(items, 'gotgift').sort((a, b) => Number(a.data.thanked) - Number(b.data.thanked) || b.data.receivedDate.localeCompare(a.data.receivedDate));
export const gotChange = (id: string | null, gift: GiftGot) => change(id ?? rid('gr'), 'gotgift', null, gift);
export const gotThankChange = (row: Row<GiftGot>, thanked: boolean) => change(row.id, 'gotgift', null, { ...row.data, thanked });
export const GIFT_OCCASIONS = ['Sinh nhật', 'Tết', '8/3', '20/10', 'Kỷ niệm', 'Tân gia', 'Đám cưới', 'Cảm ơn'];

// ---- Pin xã hội ----
export const SOCIAL_KIND_LABELS: Record<SocialLog['kind'], string> = { friends: 'Bạn bè', family: 'Gia đình', colleagues: 'Đồng nghiệp', date: 'Hẹn hò', other: 'Khác' };
export const ENERGY_LEVELS: [number, string][] = [[-2, 'Rút cạn'], [-1, 'Hơi hao'], [0, 'Bình thường'], [1, 'Vui, nạp pin'], [2, 'Nạp đầy']];
export const energyText = (n: number) => n > 0 ? `+${String(n).replace('.', ',')}` : n < 0 ? `-${String(-n).replace('.', ',')}` : '0';
export const SOCIAL_GOAL_DEFAULT = 3;
const mondayOf = (day: string) => addDays(day, -((new Date(day + 'T00:00:00Z').getUTCDay() + 6) % 7));
export function socialWeekText(count: number, net: number) {
  if (count === 0) return 'Tuần yên ắng, chưa ghi buổi gặp nào.';
  if (net >= 3) return 'Tuần nạp pin mạnh: các buổi gặp cho bạn nhiều năng lượng.';
  if (net > 0) return 'Tuần thiên về nạp pin.';
  if (net <= -3) return 'Tuần hao pin rõ. Thử chừa một khoảng nghỉ cho riêng mình.';
  if (net < 0) return 'Tuần hơi hao pin.';
  return 'Tuần cân bằng: gặp gỡ vừa đủ, năng lượng đi ngang.';
}
export function socialStats(items: readonly LifeItem[], today: string) {
  const goalRow = of<SocialGoal>(items, 'socialgoal')[0];
  const weeklyGoal = goalRow ? goalRow.data.weeklyGoal : SOCIAL_GOAL_DEFAULT;
  const logs = of<SocialLog>(items, 'social').filter(l => l.day).sort((a, b) => b.day!.localeCompare(a.day!) || b.id.localeCompare(a.id));
  const start = mondayOf(today), end = addDays(start, 6);
  const inRange = (day: string, s: string, e: string) => day >= s && day <= e;
  const week = logs.filter(l => inRange(l.day!, start, end)), net = week.reduce((s, l) => s + l.data.energy, 0);
  const byKind = (Object.keys(SOCIAL_KIND_LABELS) as SocialLog['kind'][]).map(kind => {
    const rows = logs.filter(l => l.data.kind === kind);
    if (!rows.length) return null;
    const total = rows.reduce((s, l) => s + l.data.energy, 0);
    return { kind, count: rows.length, total, avg: Math.round(total / rows.length * 10) / 10 };
  }).filter((k): k is NonNullable<typeof k> => k !== null);
  const ranked = [...byKind].sort((a, b) => b.avg - a.avg || b.count - a.count);
  const weeks = [3, 2, 1, 0].map(back => {
    const s = addDays(start, -7 * back), e = addDays(s, 6), rows = logs.filter(l => inRange(l.day!, s, e));
    return { start: s, count: rows.length, net: rows.reduce((t, l) => t + l.data.energy, 0) };
  });
  return {
    weeklyGoal, weekStart: start, count: week.length, net, reachedGoal: week.length >= weeklyGoal, text: socialWeekText(week.length, net),
    byKind, mostCharging: ranked[0] && ranked[0].avg > 0 ? ranked[0].kind : null, mostDraining: ranked.length && ranked.at(-1)!.avg < 0 ? ranked.at(-1)!.kind : null,
    weeks, recent: logs.slice(0, 30), total: logs.length,
  };
}
export const socialChange = (id: string | null, day: string, log: SocialLog) => change(id ?? rid('sb'), 'social', day, log);
export const socialGoalChange = (weeklyGoal: number) => change('sb-goal', 'socialgoal', null, { weeklyGoal });
