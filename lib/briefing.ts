// Bản tin sáng (ported from the package's getMorningBriefing): the few things that matter most
// today, in a fixed order of priority, built from the books on this device.
import type { LifeItem } from './life-spaces.ts';
import { dueSoon, dueState } from './commitments.ts';
import { garageDue } from './vehicle-book.ts';
import { homeDue } from './home-book.ts';
import { papersDue } from './papers-book.ts';
import { habitViews } from './habits.ts';
import { challengeViews } from './growth.ts';
import { healthToday } from './health-records.ts';
import { quitViews } from './quit.ts';
import { giftViews, lentViews } from './circle.ts';
import { workoutWeek } from './workouts.ts';
import { WATER_DEFAULT_GOAL, waterOn, type WaterRow } from './wellness.ts';

export type BriefGroup = 'streak' | 'deadlines' | 'health' | 'challenge' | 'ifthen' | 'quit';
export const BRIEF_GROUPS: [BriefGroup, string][] = [['streak', 'Giữ chuỗi thói quen'], ['deadlines', 'Hạn chót 3 ngày tới'], ['health', 'Thuốc, lịch khám, nước, lịch tập'], ['challenge', 'Thử thách hôm nay'], ['ifthen', 'Kế hoạch nếu – thì'], ['quit', 'Cai thói quen']];
export type BriefTarget = 'habits' | 'recurring' | 'debt' | 'garage' | 'home' | 'papers' | 'health' | 'growth' | 'quit' | 'lend' | 'gifts' | 'workout' | 'task' | 'reminder';
export type BriefItem = { group: BriefGroup; title: string; text: string; target: BriefTarget; recordId?: string };
/** Mốc có ngày người dùng tự đặt: việc ở app Việc, lời nhắc ở Lịch nhỏ. */
export type BriefMark = { kind: 'task' | 'reminder'; id: string; title: string; day: string };
export type BriefBooks = Partial<Record<'habits' | 'money' | 'garage' | 'home' | 'papers' | 'goals' | 'health' | 'quit' | 'people', readonly LifeItem[]>> & { water?: readonly WaterRow[]; waterGoal?: number; marks?: readonly BriefMark[] };
type KitInfo = Parameters<typeof homeDue>[2];
const vnd = (n: number) => n.toLocaleString('vi-VN') + ' đ';
const more = (n: number, what: string) => n > 0 ? ` Và ${n} ${what} khác.` : '';

export function morningBriefing(books: BriefBooks, today: string, hour: number, off: ReadonlySet<BriefGroup>, kit: KitInfo, max = 5): BriefItem[] {
  const items: BriefItem[] = [];
  const habits = habitViews(books.habits ?? [], today);
  if (!off.has('streak')) {
    const risky = habits.filter(h => !h.doneToday && h.streak >= 2).sort((a, b) => b.streak - a.streak);
    if (risky.length) items.push({ group: 'streak', title: `Giữ chuỗi ${risky[0]!.streak} ngày “${risky[0]!.habit.name}”`, text: `Chưa điểm danh hôm nay.${more(risky.length - 1, 'thói quen')}`, target: 'habits' });
  }
  if (!off.has('deadlines')) {
    const due: { title: string; label: string; days: number; target: BriefTarget; recordId?: string }[] = [
      ...(books.marks ?? []).map(m => { const state = dueState(m.day, today); return { title: m.title, label: state.label, days: state.daysLeft, target: m.kind, recordId: m.id }; }),
      ...dueSoon(books.money ?? [], today, 3).map(d => ({ title: d.title, label: d.due.label, days: d.due.daysLeft, target: d.tool as BriefTarget })),
      ...garageDue(books.garage ?? [], today).map(d => ({ title: d.title, label: d.due.label, days: d.due.daysLeft, target: 'garage' as const })),
      ...homeDue(books.home ?? [], today, kit).map(d => ({ title: d.title, label: d.due.label, days: d.due.daysLeft, target: 'home' as const })),
      ...papersDue(books.papers ?? [], today).map(d => ({ title: d.title, label: d.due.label, days: d.due.daysLeft, target: 'papers' as const })),
      ...lentViews(books.people ?? [], today).filter(v => !v.returned && v.daysLeft !== null).map(v => ({ title: `${v.data.borrower} mượn ${v.data.itemName}`, label: v.label, days: v.daysLeft!, target: 'lend' as const })),
      ...giftViews(books.people ?? [], today).filter(v => v.data.status !== 'given' && v.daysLeft !== null && v.daysLeft >= 0).map(v => ({ title: `Quà ${v.data.occasion}`, label: v.data.status === 'bought' ? `${v.label}, đã mua` : `${v.label}, chưa mua`, days: v.daysLeft!, target: 'gifts' as const })),
    ].filter(d => d.days <= 3).sort((a, b) => a.days - b.days || a.title.localeCompare(b.title, 'vi'));
    if (due.length) items.push({ group: 'deadlines', title: `${due[0]!.title}: ${due[0]!.label.toLowerCase()}`, text: due.length > 1 ? `Còn ${due.length - 1} mục khác đến hạn trong 3 ngày.` : 'Xử lý sớm để khỏi trễ.', target: due[0]!.target, ...(due[0]!.recordId ? { recordId: due[0]!.recordId } : {}) });
  }
  if (!off.has('health')) {
    const h = healthToday(books.health ?? [], today);
    const visitToday = h.visits.find(v => v.due.daysLeft === 0);
    if (visitToday) items.push({ group: 'health', title: `Hôm nay: ${visitToday.title}`, text: visitToday.detail || 'Lịch khám trong Sổ sức khoẻ.', target: 'health' });
    else if (h.left > 0) items.push({ group: 'health', title: `Còn ${h.left} liều thuốc hôm nay`, text: `Đã uống ${h.total - h.left}/${h.total}.`, target: 'health' });
    else if (hour >= 14 && (books.water ?? []).length) {
      const water = waterOn(books.water ?? [], today), goal = books.waterGoal || WATER_DEFAULT_GOAL;
      if (water < goal / 2) items.push({ group: 'health', title: `Mới uống ${water.toLocaleString('vi-VN')}/${goal.toLocaleString('vi-VN')} ml nước`, text: 'Rót thêm một ly nhé.', target: 'health' });
    }
    if (!items.some(i => i.group === 'health')) {
      const plan = workoutWeek(books.health ?? [], today).dueToday[0];
      if (plan) items.push({ group: 'health', title: `Lịch tập hôm nay: ${plan.data.name}`, text: `${plan.data.minutes} phút. Tập xong chạm để ghi.`, target: 'workout' });
    }
  }
  if (!off.has('challenge')) {
    const open = challengeViews(books.goals ?? [], today).filter(c => c.challenge.status === 'active' && c.started && !c.over && !c.checkedToday);
    if (open.length) items.push({ group: 'challenge', title: `Thử thách “${open[0]!.challenge.title}” ngày ${open[0]!.dayNo}/${open[0]!.challenge.days}`, text: `Chưa đánh dấu hôm nay.${more(open.length - 1, 'thử thách')}`, target: 'growth' });
  }
  if (!off.has('ifthen')) {
    const plan = habits.find(h => !h.doneToday && h.habit.ifTrigger && h.habit.ifAction);
    if (plan) items.push({ group: 'ifthen', title: `Nếu ${plan.habit.ifTrigger.replace(/^nếu\s+/i, '')} thì ${plan.habit.ifAction.replace(/^thì\s+/i, '')}`, text: `Kế hoạch cho “${plan.habit.name}”.`, target: 'habits' });
  }
  if (!off.has('quit')) {
    const q = quitViews(books.quit ?? [], today).filter(v => !v.habit.archived && v.started).sort((a, b) => b.currentStreak - a.currentStreak)[0];
    if (q) items.push({ group: 'quit', title: q.slippedToday ? `Cai “${q.habit.name}”: mai làm lại` : `Cai “${q.habit.name}”: ngày thứ ${q.currentStreak} không trượt`, text: q.habit.dailyCost ? `Đã để dành ${vnd(q.moneySaved)}.` : `Kỷ lục ${q.bestStreak} ngày.`, target: 'quit' });
  }
  return items.slice(0, max);
}
