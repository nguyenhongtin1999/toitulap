// Nghi thức đầu tháng, nhìn lại năm và tổng kết cuối năm (ported from the package's monthly
// ritual, year review and year-end guide). Everything is read from the books on the device.
import { yearCalm, yearMemories } from './tidy-more.ts';
import type { Book, Challenge, Expense, Goal, Habit, Income, LifeChange, LifeItem, MonthRitual, ReadSession, SleepLog, WorkoutLog, YearEnd } from './life-spaces.ts';
import { RITUAL_CHECKS, YEAR_END_CHECKS, YEAR_END_ROOMS } from './life-spaces.ts';
import { monthSummary, shiftMonth } from './ledger.ts';
import { billViews } from './commitments.ts';
import { addDays, sleepMinutes } from './health-records.ts';

type Row<T> = { id: string; day: string | null; data: T };
const of = <T>(items: readonly LifeItem[] | undefined, kind: string): Row<T>[] => (items ?? []).filter(item => item.kind === kind).map(item => ({ id: item.id, day: item.day, data: item.data as unknown as T }));
const sum = (xs: number[]) => xs.reduce((s, x) => s + x, 0);
export const monthLabel = (month: string) => `tháng ${Number(month.slice(5, 7))}/${month.slice(0, 4)}`;

// ---- Nghi thức đầu tháng ----
export const ritualId = (month: string) => `rt-${month.replace('-', '')}`;
export const ritualOf = (items: readonly LifeItem[] | undefined, month: string): MonthRitual => ((items ?? []).find(i => i.id === ritualId(month))?.data as unknown as MonthRitual | undefined) ?? { checks: {}, focus: '' };
export const ritualChange = (month: string, ritual: MonthRitual): LifeChange => ({ id: ritualId(month), kind: 'ritual', day: null, data: ritual as unknown as Record<string, unknown> });
export const ritualCheck = (items: readonly LifeItem[] | undefined, month: string, key: typeof RITUAL_CHECKS[number]) => { const r = ritualOf(items, month); return ritualChange(month, { ...r, checks: { ...r.checks, [key]: true } }); };
export function monthlyRitual(books: { money?: readonly LifeItem[]; habits?: readonly LifeItem[]; reflect?: readonly LifeItem[] }, month: string, today: string) {
  const prevMonth = shiftMonth(month, -1), ritual = ritualOf(books.reflect, month);
  const prev = monthSummary(books.money ?? [], prevMonth, today), now = monthSummary(books.money ?? [], month, today);
  const prevCheckins = of(books.habits, 'check').filter(c => c.day?.startsWith(prevMonth)).length;
  const bills = billViews(books.money ?? [], today, month).map(b => ({ id: b.id, name: b.bill.name, amount: b.bill.amount, dueDay: b.bill.dueDay, paid: !!b.payment, late: b.due.tone === 'late' }));
  const budgets = now.categories.filter(c => c.limit !== null).map(c => ({ category: c.category, limit: c.limit!, spent: c.spent, over: c.spent > c.limit! }));
  const steps = { review: !!ritual.checks.review, budget: !!ritual.checks.budget, bills: !!ritual.checks.bills, focus: !!ritual.focus.trim() };
  const done = Object.values(steps).filter(Boolean).length;
  // Trọng tâm các tháng trước, newest first.
  const pastFocus = of<MonthRitual>(books.reflect, 'ritual').filter(r => r.data.focus && r.id < ritualId(month)).map(r => ({ month: `${r.id.slice(3, 7)}-${r.id.slice(7, 9)}`, focus: r.data.focus })).sort((a, b) => b.month.localeCompare(a.month)).slice(0, 6);
  return {
    month, prevMonth, ritual, steps, done, pct: Math.round(done / 4 * 100),
    prev: { spent: prev.spent, income: prev.income, balance: prev.income - prev.spent, checkins: prevCheckins, hasData: prev.count > 0 || prevCheckins > 0, top: prev.categories[0] ?? null },
    budgets, bills, billsTotal: sum(bills.map(b => b.amount)), unpaid: bills.filter(b => !b.paid).length, pastFocus,
  };
}
// Shown on Hôm nay during the first week of a month until the four steps are done.
export const ritualDue = (books: Parameters<typeof monthlyRitual>[0], today: string) => Number(today.slice(8, 10)) <= 7 && monthlyRitual(books, today.slice(0, 7), today).done < 4;

// ---- Nhìn lại năm ----
export type ReviewBooks = Partial<Record<'habits' | 'money' | 'learning' | 'goals' | 'health' | 'reflect' | 'mood' | 'kitchen', readonly LifeItem[]>> & { water?: readonly { day: string; ml: number }[]; waterGoal?: number };
export function yearReview(books: ReviewBooks, year: string) {
  const inYear = (d: string | null | undefined) => !!d && d.startsWith(year);
  const checks = of<{ habitId: string }>(books.habits, 'check').filter(c => inYear(c.day));
  const habits = of<Habit>(books.habits, 'habit');
  const byDay = new Map<string, Set<string>>();
  for (const c of checks) { const set = byDay.get(c.day!) ?? new Set(); set.add(c.data.habitId); byDay.set(c.day!, set); }
  const perfectDays = [...byDay].filter(([day, set]) => { const live = habits.filter(h => h.data.createdDay <= day); return live.length > 0 && live.every(h => set.has(h.id)); }).length;
  let bestStreak = 0;
  for (const day of byDay.keys()) { if (byDay.has(addDays(day, -1))) continue; let n = 0; for (let d = day; byDay.has(d); d = addDays(d, 1)) n++; bestStreak = Math.max(bestStreak, n); }
  const months = Array.from({ length: 12 }, (_, i) => `${year}-${String(i + 1).padStart(2, '0')}`).map(month => {
    const spent = sum(of<Expense>(books.money, 'expense').filter(e => e.day?.startsWith(month)).map(e => e.data.amount));
    const income = sum(of<Income>(books.money, 'income').filter(e => e.day?.startsWith(month)).map(e => e.data.amount));
    return { month, spent, income, checkins: checks.filter(c => c.day!.startsWith(month)).length };
  });
  const cats = new Map<string, number>();
  for (const e of of<Expense>(books.money, 'expense').filter(e => inYear(e.day))) cats.set(e.data.category, (cats.get(e.data.category) ?? 0) + e.data.amount);
  const topCategory = [...cats].sort((a, b) => b[1] - a[1])[0];
  const bestMonth = [...months].sort((a, b) => b.checkins - a.checkins)[0];
  const sleeps = of<SleepLog>(books.health, 'sleep').filter(s => inYear(s.day)).map(s => sleepMinutes(s.data)).filter((m): m is number => typeof m === 'number' && m > 0);
  const water = new Map<string, number>();
  for (const w of books.water ?? []) if (inYear(w.day)) water.set(w.day, (water.get(w.day) ?? 0) + w.ml);
  const workouts = of<WorkoutLog>(books.health, 'wlog').filter(w => inYear(w.day));
  const goalsDone = of<Goal>(books.goals, 'goal').filter(g => g.data.done && of<{ goalId: string; value: number }>(books.goals, 'gprog').some(p => p.data.goalId === g.id && inYear(p.day) && g.data.target !== null && p.data.value >= g.data.target));
  const challengesDone = of<Challenge>(books.goals, 'challenge').filter(c => c.data.status === 'done' && inYear(c.data.checkins.at(-1)));
  const totalSpent = sum(months.map(m => m.spent)), totalIncome = sum(months.map(m => m.income));
  return {
    year, totalCheckins: checks.length, activeDays: byDay.size, perfectDays, bestStreak, months, totalSpent, totalIncome, balance: totalIncome - totalSpent,
    topCategory: topCategory ? { category: topCategory[0], total: topCategory[1] } : null, bestMonth: bestMonth && bestMonth.checkins ? bestMonth : null,
    booksFinished: of<Book>(books.learning, 'book').filter(b => inYear(b.data.finishedOn)).map(b => b.data.title),
    pagesRead: sum(of<ReadSession>(books.learning, 'read').filter(r => inYear(r.day)).map(r => r.data.pages)), readMinutes: sum(of<ReadSession>(books.learning, 'read').filter(r => inYear(r.day)).map(r => r.data.minutes)),
    goalsDone: goalsDone.map(g => g.data.title), challengesDone: challengesDone.map(c => c.data.title),
    avgSleep: sleeps.length ? Math.round(sum(sleeps) / sleeps.length) : null, waterGoalDays: [...water.values()].filter(ml => ml >= (books.waterGoal || 2000)).length,
    workouts: workouts.length, workoutMinutes: sum(workouts.map(w => w.data.minutes)),
    memories: of<{ year: number | null }>(books.reflect, 'memory').filter(m => String(m.data.year) === year).length,
    moodDays: of(books.mood, 'entry').filter(m => inYear(m.day)).length,
    dishesCooked: of<{ lastCooked: string | null; name: string }>(books.kitchen, 'dish').filter(d => inYear(d.data.lastCooked)).length,
    calm: yearCalm(books.mood, year), memory: yearMemories(books.reflect, year),
    hasData: checks.length > 0 || totalSpent > 0 || totalIncome > 0 || calmAny(books.mood, year) || (books.reflect ?? []).some(i => i.kind === 'memory' && (i.data as { year?: unknown }).year === Number(year)),
  };
}
export type YearReview = ReturnType<typeof yearReview>;
const calmAny = (mood: readonly LifeItem[] | undefined, year: string) => (mood ?? []).some(i => i.kind === 'calmlog' && !!i.day?.startsWith(year + '-'));
// A few lines to read back or share; only numbers the person recorded.
export function yearStory(r: YearReview) {
  const vnd = (n: number) => n.toLocaleString('vi-VN') + ' đ';
  const lines = [`Năm ${r.year} của tôi`];
  if (r.totalCheckins) lines.push(`• ${r.totalCheckins} lần điểm danh thói quen trong ${r.activeDays} ngày, chuỗi dài nhất ${r.bestStreak} ngày${r.perfectDays ? `, ${r.perfectDays} ngày hoàn hảo` : ''}.`);
  if (r.totalIncome || r.totalSpent) lines.push(`• Thu ${vnd(r.totalIncome)}, chi ${vnd(r.totalSpent)}, ${r.balance >= 0 ? 'còn lại' : 'hụt'} ${vnd(Math.abs(r.balance))}.`);
  if (r.booksFinished.length) lines.push(`• Đọc xong ${r.booksFinished.length} cuốn sách${r.pagesRead ? `, ${r.pagesRead.toLocaleString('vi-VN')} trang` : ''}.`);
  if (r.workouts) lines.push(`• Tập ${r.workouts} buổi, tổng ${Math.round(r.workoutMinutes / 60)} giờ.`);
  if (r.goalsDone.length || r.challengesDone.length) lines.push(`• Hoàn thành ${r.goalsDone.length} mục tiêu và ${r.challengesDone.length} thử thách.`);
  if (r.calm) lines.push(`• Bình yên: ${r.calm.minutes} phút qua ${r.calm.sessions} phiên${r.calm.avgPeace !== null ? `, mức bình yên trung bình ${String(r.calm.avgPeace).replace('.', ',')}/5` : ''}; yên nhất là tháng ${r.calm.bestMonth}.`);
  if (r.memory) lines.push(`• Ký ức: ${r.memory.total} ký ức của năm, nổi bật nhất là “${r.memory.featured.title}”.`);
  else if (r.memories) lines.push(`• Ghi lại ${r.memories} ký ức của năm.`);
  return lines.join('\n');
}

// ---- Tổng kết cuối năm ----
export const YEAR_END_ROOM_ITEMS: Record<typeof YEAR_END_ROOMS[number], { label: string; items: string[] }> = {
  'phong-khach': { label: 'Phòng khách', items: ['Lau bụi kệ, mặt bàn và đồ điện tử', 'Hút bụi / lau sàn, giặt thảm nhỏ nếu có', 'Giặt vỏ gối và bọc ghế', 'Lọc đồ không còn dùng: cho, bán hoặc bỏ'] },
  bep: { label: 'Bếp', items: ['Vệ sinh bếp và máy hút mùi', 'Dọn tủ lạnh: bỏ đồ hết hạn, lau sạch kệ', 'Lau tủ bếp, sắp lại gia vị và đồ khô', 'Thông tắc và khử mùi bồn rửa'] },
  'phong-ngu': { label: 'Phòng ngủ', items: ['Giặt chăn ga, phơi nệm và gối', 'Dọn tủ quần áo: lọc đồ không còn mặc', 'Lau bụi đầu giường, đèn và quạt', 'Hút bụi gầm giường và các góc khuất'] },
  'phong-tam': { label: 'Phòng tắm & WC', items: ['Cọ rửa bồn cầu, lavabo và vòi sen', 'Tẩy nấm mốc ở góc tường và đường ron gạch', 'Vệ sinh gương và kệ đựng đồ', 'Thay bàn chải/khăn cũ, kiểm tra ống thoát nước'] },
  'ban-cong-kho': { label: 'Ban công & kho', items: ['Quét dọn ban công, lau lan can', 'Tỉa cây, bỏ cây chết, thay đất nếu cần', 'Sắp lại kho: bỏ đồ hỏng, dán nhãn các hộp', 'Kiểm tra ống nước, vòi và chỗ rò rỉ'] },
};
export const yearEndId = (year: string) => `ye-${year}`;
export const yearEndOf = (items: readonly LifeItem[] | undefined, year: string): YearEnd => ((items ?? []).find(i => i.id === yearEndId(year))?.data as unknown as YearEnd | undefined) ?? { checks: {}, cleaning: {} };
export const yearEndChange = (year: string, state: YearEnd): LifeChange => ({ id: yearEndId(year), kind: 'yearend', day: null, data: state as unknown as Record<string, unknown> });
export const yearEndCheck = (items: readonly LifeItem[] | undefined, year: string, key: typeof YEAR_END_CHECKS[number]) => { const s = yearEndOf(items, year); return yearEndChange(year, { ...s, checks: { ...s.checks, [key]: true } }); };
export function yearEndToggleClean(items: readonly LifeItem[] | undefined, year: string, room: typeof YEAR_END_ROOMS[number], index: number) {
  const s = yearEndOf(items, year), list = [...(s.cleaning[room] ?? [false, false, false, false])];
  list[index] = !list[index];
  return yearEndChange(year, { ...s, cleaning: { ...s.cleaning, [room]: list } });
}
export function yearEndGuide(books: { reflect?: readonly LifeItem[]; goals?: readonly LifeItem[] }, year: string) {
  const s = yearEndOf(books.reflect, year), next = String(Number(year) + 1);
  const cleanedItems = YEAR_END_ROOMS.reduce((n, room) => n + (s.cleaning[room] ?? []).filter(Boolean).length, 0);
  const visionItems = ((books.goals ?? []).find(i => i.id === `vb-${next}`)?.data as { items?: unknown[] } | undefined)?.items?.length ?? 0;
  const hasMotto = (books.goals ?? []).some(i => i.id === `motto-${next}`);
  const steps = [
    { key: 'money', title: 'Chốt sổ tiền bạc', progress: (Number(!!s.checks.moneyReport) + Number(!!s.checks.budgets)) / 2 },
    { key: 'cleaning', title: 'Dọn nhà lớn theo phòng', progress: cleanedItems / 20 },
    { key: 'gifts', title: 'Rà quà tặng và ngày quan trọng', progress: (Number(!!s.checks.gifts) + Number(!!s.checks.dates)) / 2 },
    { key: 'story', title: 'Đọc lại năm của mình', progress: s.checks.story ? 1 : 0 },
    { key: 'vision', title: `Đặt tầm nhìn ${next}`, progress: (Number(hasMotto) + Math.min(3, visionItems) / 3) / 2 },
  ];
  return { year, next, state: s, steps, cleanedItems, visionItems, hasMotto, pct: Math.round(sum(steps.map(st => st.progress)) / steps.length * 100) };
}
