// Điểm Tự Lập, cấp độ và huy hiệu (ported from the package's getSelfScore, levelFor and
// computeAchievements). Everything is worked out on the device from the books the person keeps,
// so nothing extra is stored or sent, and a book that is not used is simply left out.
import type { EnergyLog, ScreenLog, Challenge, Chore, Debt, Expense, Habit, Income, LifeItem, SavingsJar, CategoryBudget, Book, Flashcard, Goal, BucketItem, Course, Decision, SleepLog, Appointment, SafetyCheck, Medication } from './life-spaces.ts';
import { addDays, sleepMinutes, activeOn, medLogId } from './health-records.ts';
import { longestStreak } from './habits.ts';
import { WATER_DEFAULT_GOAL, type WaterRow } from './wellness.ts';
import { quitViews, screenLimit } from './quit.ts';
import { runwayView } from './cash-plan.ts';
import { bodyProfile, sickPlan, waterPlan } from './health-more.ts';
import { interviewState, memoryProfile, stageOf } from './memories.ts';
import { energyByHour, pillWeek, sickMode } from './health-more.ts';
import { kitRows, safetyRows } from './home-book.ts';
import { KIT_ITEMS } from '../content/home-book.ts';
import { readCount, readTopics } from './library.ts';
import { CHECKOUT_KEYS } from './life-spaces.ts';
import { moneyBadgeCounts } from './money-insights.ts';
import { longBadgeCounts } from './money-long.ts';
import { splitBadgeCounts } from './split-groups.ts';
import { wellbeingBadgeCounts } from './wellbeing-more.ts';
import { tidyBadgeCounts, type ToolCounts } from './tidy-more.ts';

export type ScoreBooks = Partial<Record<'habits' | 'money' | 'chores' | 'health' | 'learning' | 'goals' | 'reflect' | 'people' | 'garage' | 'home' | 'papers' | 'evening' | 'mood' | 'quit' | 'kitchen' | 'coach' | 'plan' | 'prices', readonly LifeItem[]>> & { water?: readonly WaterRow[]; waterGoal?: number; tools?: ToolCounts };
export type AreaKey = 'habits' | 'money' | 'home' | 'health' | 'learning';
export const AREAS: { key: AreaKey; label: string; weight: number; app: string; tip: string }[] = [
  { key: 'habits', label: 'Thói quen', weight: 30, app: 'habits', tip: 'Điểm danh một thói quen nhỏ hôm nay, kể cả khi chỉ làm phiên bản ngắn.' },
  { key: 'money', label: 'Tiền bạc', weight: 20, app: 'money', tip: 'Ghi các khoản chi hôm nay và xem nhóm nào đang vượt nhịp ngân sách.' },
  { key: 'home', label: 'Nhà cửa & việc nhà', weight: 20, app: 'homecare', tip: 'Chọn một việc nhà đến hạn, làm trong 15 phút rồi đánh dấu xong.' },
  { key: 'health', label: 'Sức khoẻ', weight: 15, app: 'health', tip: 'Ghi giờ ngủ đêm qua, cộng nước uống và đánh dấu thuốc nếu có.' },
  { key: 'learning', label: 'Học & đọc', weight: 15, app: 'growth', tip: 'Đọc hoặc học 20 phút rồi ghi lại số phút.' },
];

const of = <T>(items: readonly LifeItem[] | undefined, kind: string) => (items ?? []).filter(item => item.kind === kind).map(item => ({ id: item.id, day: item.day, data: item.data as unknown as T }));
const inRange = (day: string | null | undefined, from: string, to: string) => !!day && day >= from && day <= to;
const pct = (n: number) => Math.max(0, Math.min(100, Math.round(n * 100)));
const vnd = (n: number) => n.toLocaleString('vi-VN') + ' đ';
export function mondayOf(day: string) {
  const weekday = new Date(day + 'T00:00:00Z').getUTCDay();
  return addDays(day, -((weekday + 6) % 7));
}
const daysBetween = (from: string, to: string) => Math.round((Date.parse(to + 'T00:00:00Z') - Date.parse(from + 'T00:00:00Z')) / 86400000);

export type AreaScore = { key: AreaKey; label: string; weight: number; score: number | null; detail: string };
export type WeekScore = { weekStart: string; weekEnd: string; total: number | null; areas: AreaScore[] };

// One week, counted up to `today` when the week is still running.
export function scoreWeek(books: ScoreBooks, weekStart: string, today: string): WeekScore {
  const weekEnd = addDays(weekStart, 6), end = weekEnd < today ? weekEnd : today;
  const scores: Record<AreaKey, { score: number | null; detail: string }> = {
    habits: { score: null, detail: 'Chưa có thói quen nào để theo dõi.' },
    money: { score: null, detail: 'Chưa có ngân sách hoặc khoản thu trong tháng để đối chiếu.' },
    home: { score: null, detail: 'Không có việc nhà nào đến hạn trong tuần.' },
    health: { score: null, detail: 'Chưa ghi giấc ngủ, nước uống, năng lượng hay thuốc trong tuần.' },
    learning: { score: null, detail: 'Chưa ghi phút đọc hay học trong tuần. Mốc tham khảo là 150 phút.' },
  };
  if (end >= weekStart) {
    // Thói quen: lượt đã điểm danh trên lượt cần làm (mục tiêu tuần, hoặc mỗi ngày).
    const checks = new Map<string, Set<string>>();
    for (const c of of<{ habitId: string }>(books.habits, 'check')) if (c.day && inRange(c.day, weekStart, end)) {
      if (!checks.has(c.data.habitId)) checks.set(c.data.habitId, new Set());
      checks.get(c.data.habitId)!.add(c.day);
    }
    let need = 0, got = 0;
    for (const h of of<Habit>(books.habits, 'habit')) {
      if (h.data.createdDay > end) continue;
      const from = h.data.createdDay > weekStart ? h.data.createdDay : weekStart, active = daysBetween(from, end) + 1;
      const expected = h.data.weeklyTarget === null ? active : Math.min(h.data.weeklyTarget, active);
      need += expected; got += Math.min(expected, checks.get(h.id)?.size ?? 0);
    }
    if (need) scores.habits = { score: pct(got / need), detail: `Đã điểm danh ${got}/${need} lượt cần làm trong tuần.` };

    // Tiền bạc: chi trong các nhóm có ngân sách so với nhịp của tháng; nếu chưa đặt thì so với khoản thu.
    const month = end.slice(0, 7), monthStart = month + '-01';
    const expenses = of<Expense>(books.money, 'expense').filter(e => inRange(e.day, monthStart, end));
    const budgets = of<CategoryBudget>(books.money, 'budget');
    const income = of<Income>(books.money, 'income').filter(e => inRange(e.day, monthStart, end)).reduce((s, e) => s + e.data.amount, 0);
    const spent = expenses.reduce((s, e) => s + e.data.amount, 0);
    if (budgets.length) {
      const limit = budgets.reduce((s, b) => s + b.data.limit, 0), cats = new Set(budgets.map(b => b.data.category));
      const used = expenses.filter(e => cats.has(e.data.category)).reduce((s, e) => s + e.data.amount, 0);
      const [y = 1970, m = 1] = month.split('-').map(Number), days = new Date(Date.UTC(y, m, 0)).getUTCDate();
      const expected = Number(end.slice(8, 10)) / days, actual = used / limit;
      scores.money = { score: actual <= expected ? 100 : Math.max(0, Math.round(100 - (actual - expected) * 100)), detail: `Nhóm có ngân sách: đã chi ${vnd(used)} / ${vnd(limit)}, ${actual <= expected ? 'đang trong nhịp tháng' : 'đang nhanh hơn nhịp tháng'}.` };
    } else if (income > 0) {
      scores.money = { score: Math.max(0, Math.min(100, Math.round(50 + (income - spent) / income * 100))), detail: `Từ đầu tháng: thu ${vnd(income)}, chi ${vnd(spent)}.` };
    } else if (spent > 0) scores.money.detail = `Đã chi ${vnd(spent)} từ đầu tháng. Đặt ngân sách trong Ví tự lập để được chấm mảng này.`;

    // Nhà cửa: việc nhà xong trong tuần trên tổng việc xong và việc đến hạn chưa làm.
    let done = 0, due = 0;
    for (const c of of<Chore>(books.chores, 'chore')) {
      const finished = c.data.repeat === 'none' ? inRange(c.data.doneDate, weekStart, end) : inRange(c.data.lastDoneDate, weekStart, end) || inRange(c.data.prevLastDoneDate, weekStart, end);
      if (finished) done++;
      else if ((c.data.repeat !== 'none' || c.data.doneDate === null) && c.data.dueDate !== null && c.data.dueDate <= end) due++;
    }
    if (done + due) scores.home = { score: pct(done / (done + due)), detail: `Đã xong ${done} việc nhà, còn ${due} việc đến hạn chưa làm.` };

    // Sức khoẻ: giấc ngủ trung bình so với 8 tiếng, và thuốc đã uống so với lịch.
    const parts: number[] = [], notes: string[] = [];
    const slept = of<SleepLog>(books.health, 'sleep').filter(s => inRange(s.day, weekStart, end)).map(s => sleepMinutes(s.data)).filter((m): m is number => m !== null);
    if (slept.length) { const avg = slept.reduce((s, m) => s + m, 0) / slept.length; parts.push(Math.min(1, avg / 480)); notes.push(`ngủ trung bình ${Math.floor(avg / 60)} giờ ${String(Math.round(avg % 60)).padStart(2, '0')}`); }
    const logs = new Set(of<unknown>(books.health, 'medlog').map(l => l.id));
    let planned = 0, taken = 0;
    for (const med of of<Medication>(books.health, 'med')) for (let day = weekStart; day <= end; day = addDays(day, 1)) {
      if (!activeOn(med.data, day)) continue;
      for (const slot of med.data.slots) { planned++; if (logs.has(medLogId(med.id, day, slot))) taken++; }
    }
    if (planned) { parts.push(taken / planned); notes.push(`uống thuốc ${taken}/${planned} lần theo lịch`); }
    const goal = books.waterGoal || WATER_DEFAULT_GOAL, perDay = new Map<string, number>();
    for (const w of books.water ?? []) if (inRange(w.day, weekStart, end)) perDay.set(w.day, (perDay.get(w.day) ?? 0) + w.ml);
    if (perDay.size) { const avg = [...perDay.values()].reduce((s, v) => s + v, 0) / perDay.size; parts.push(Math.min(1, avg / goal)); notes.push(`nước ${Math.round(avg).toLocaleString('vi-VN')}/${goal.toLocaleString('vi-VN')} ml mỗi ngày đã ghi`); }
    const energy = of<EnergyLog>(books.health, 'energy').filter(e => inRange(e.day, weekStart, end)).flatMap(e => [e.data.morning, e.data.afternoon, e.data.evening]).filter((v): v is number => v !== null);
    if (energy.length) { const avg = energy.reduce((s, v) => s + v, 0) / energy.length; parts.push(avg / 5); notes.push(`pin năng lượng ${String(Math.round(avg * 10) / 10).replace('.', ',')}/5`); }
    if (parts.length) scores.health = { score: pct(parts.reduce((s, p) => s + p, 0) / parts.length), detail: `Tuần này: ${notes.join(', ')}.` };

    // Học & đọc: phút đọc sách và phút học, mốc 150 phút mỗi tuần.
    const minutes = [...of<{ minutes: number }>(books.learning, 'read'), ...of<{ minutes: number }>(books.learning, 'practice')].filter(r => inRange(r.day, weekStart, end)).reduce((s, r) => s + r.data.minutes, 0);
    if (minutes > 0) scores.learning = { score: Math.min(100, Math.round(minutes / 150 * 100)), detail: `Đã đọc và học ${minutes} phút trong tuần (mốc tham khảo 150 phút).` };
  }
  const areas = AREAS.map(a => ({ key: a.key, label: a.label, weight: a.weight, ...scores[a.key] }));
  let weight = 0, sum = 0;
  for (const a of areas) if (a.score !== null) { weight += a.weight; sum += a.score * a.weight; }
  return { weekStart, weekEnd, total: weight ? Math.round(sum / weight) : null, areas };
}

export type SelfScore = WeekScore & { deltaPrev: number | null; strongest: AreaScore | null; weakest: AreaScore | null; explanation: string; trend: { weekStart: string; total: number | null }[]; /** Đủ năm mảng của từng tuần trong `trend`, cho trang Tiến độ. */ weeks: WeekScore[] };
export function selfScore(books: ScoreBooks, today: string, weeks = 8): SelfScore {
  const monday = mondayOf(today);
  const trend = Array.from({ length: weeks }, (_, i) => scoreWeek(books, addDays(monday, -7 * (weeks - 1 - i)), today));
  const cur = trend[trend.length - 1]!, prev = trend[trend.length - 2];
  const scored = cur.areas.filter((a): a is AreaScore & { score: number } => a.score !== null);
  const strongest = scored.length >= 2 ? [...scored].sort((a, b) => b.score - a.score || b.weight - a.weight)[0]! : null;
  const weakest = scored.length >= 2 ? [...scored].sort((a, b) => a.score - b.score || b.weight - a.weight)[0]! : null;
  const deltaPrev = cur.total !== null && prev?.total != null ? cur.total - prev.total : null;
  const explanation = cur.total === null
    ? 'Tuần này chưa đủ dữ liệu. Điểm danh một thói quen, ghi một khoản chi hoặc giờ ngủ là điểm sẽ hiện ra.'
    : strongest && weakest && strongest.key !== weakest.key
      ? `“${strongest.label}” đang kéo điểm lên (${strongest.score}). “${weakest.label}” đang thấp nhất (${weakest.score}), cải thiện mảng này tăng điểm nhanh nhất.`
      : `Mới có ${scored.length} mảng có dữ liệu. Ghi thêm ở các mảng còn trống để điểm phản ánh đủ tuần của bạn.`;
  return { ...cur, deltaPrev, strongest, weakest, explanation, trend: trend.map(w => ({ weekStart: w.weekStart, total: w.total })), weeks: trend };
}

// Cấp độ: mỗi lần điểm danh thói quen hoặc thử thách là một điểm kinh nghiệm.
export const LEVELS = [
  { min: 0, name: 'Hạt mầm', desc: 'Mới gieo những thói quen đầu tiên' },
  { min: 7, name: 'Mầm non', desc: 'Đã nảy mầm, giữ nhịp đều nhé' },
  { min: 21, name: 'Cây con', desc: 'Ba tuần bền bỉ, rễ đã bám chắc' },
  { min: 50, name: 'Cây xanh', desc: 'Tán lá đang xoè rộng mỗi ngày' },
  { min: 100, name: 'Cây cổ thụ', desc: 'Một trăm lần điểm danh, vững như cổ thụ' },
  { min: 200, name: 'Khu vườn rực rỡ', desc: 'Thói quen nở hoa thành lối sống' },
] as const;
export function levelOf(books: ScoreBooks) {
  const xp = of<unknown>(books.habits, 'check').length + of<Challenge>(books.goals, 'challenge').reduce((s, c) => s + c.data.checkins.length, 0);
  let index = 0;
  LEVELS.forEach((level, i) => { if (xp >= level.min) index = i; });
  const level = LEVELS[index]!, next = LEVELS[index + 1] ?? null;
  return { xp, index, level, next, toNext: next ? next.min - xp : 0, progress: next ? Math.round((xp - level.min) / (next.min - level.min) * 100) : 100 };
}

export type BadgeGroup = 'habits' | 'money' | 'home' | 'health' | 'learning' | 'goals' | 'life' | 'score';
export const BADGE_GROUPS: Record<BadgeGroup, string> = { habits: 'Thói quen', money: 'Tiền bạc', home: 'Nhà cửa', health: 'Sức khoẻ', learning: 'Học & đọc', goals: 'Mục tiêu', life: 'Đời sống', score: 'Điểm tuần' };
export type Badge = { key: string; group: BadgeGroup; name: string; desc: string; current: number; target: number; unlocked: boolean };

// Huy hiệu tính lại từ dữ liệu đang có mỗi lần mở, nên xoá dữ liệu thì huy hiệu liên quan cũng mất.
export function badges(books: ScoreBooks, today: string, trend: { total: number | null }[]): Badge[] {
  const list: Omit<Badge, 'unlocked'>[] = [];
  const add = (group: BadgeGroup, key: string, name: string, desc: string, current: number, target: number) => list.push({ group, key, name, desc, current: Math.max(0, current), target });

  const habitChecks = of<{ habitId: string }>(books.habits, 'check'), habits = of<Habit>(books.habits, 'habit');
  const byHabit = new Map<string, Set<string>>(), byDay = new Map<string, Set<string>>();
  for (const c of habitChecks) if (c.day) {
    if (!byHabit.has(c.data.habitId)) byHabit.set(c.data.habitId, new Set()); byHabit.get(c.data.habitId)!.add(c.day);
    if (!byDay.has(c.day)) byDay.set(c.day, new Set()); byDay.get(c.day)!.add(c.data.habitId);
  }
  const best = Math.max(0, ...[...byHabit.values()].map(longestStreak));
  // Ngày trọn vẹn: mọi thói quen đã có vào ngày đó đều được điểm danh (cần từ 2 thói quen).
  let perfect = 0;
  for (const [day, done] of byDay) { const existing = habits.filter(h => h.data.createdDay <= day); if (existing.length >= 2 && existing.every(h => done.has(h.id))) perfect++; }
  add('habits', 'habit-first', 'Bước đầu tiên', 'Điểm danh thói quen lần đầu.', habitChecks.length, 1);
  add('habits', 'streak-7', 'Một tuần liền mạch', 'Giữ một thói quen 7 ngày liên tiếp.', best, 7);
  add('habits', 'streak-21', 'Ba tuần bền bỉ', 'Giữ một thói quen 21 ngày liên tiếp.', best, 21);
  add('habits', 'streak-66', 'Thành nếp', 'Giữ một thói quen 66 ngày liên tiếp.', best, 66);
  add('habits', 'checks-100', 'Trăm lần điểm danh', 'Tổng cộng 100 lần điểm danh thói quen.', habitChecks.length, 100);
  add('habits', 'perfect-1', 'Ngày trọn vẹn', 'Một ngày làm đủ mọi thói quen (từ 2 thói quen).', perfect, 1);
  add('habits', 'perfect-7', 'Bảy ngày trọn vẹn', '7 ngày làm đủ mọi thói quen.', perfect, 7);
  const quits = quitViews(books.quit ?? [], today), limit = screenLimit(books.quit ?? []);
  const bestClean = Math.max(0, ...quits.map(q => q.bestStreak));
  add('habits', 'quit-7', 'Một tuần không trượt', 'Giữ 7 ngày liền không trượt khi cai một thói quen.', bestClean, 7);
  add('habits', 'quit-30', 'Một tháng tự do', 'Giữ 30 ngày liền không trượt.', bestClean, 30);
  add('habits', 'screen-7', 'Làm chủ màn hình', 'Ghi 7 ngày dùng điện thoại không quá giới hạn.', of<ScreenLog>(books.quit, 'screen').filter(r => r.data.minutes <= limit).length, 7);

  const expenses = of<Expense>(books.money, 'expense'), incomes = of<Income>(books.money, 'income'), budgets = of<CategoryBudget>(books.money, 'budget');
  const moneyDays = new Set([...expenses, ...incomes].map(e => e.day));
  let goodMonths = 0;
  if (budgets.length) {
    const cats = new Map(budgets.map(b => [b.data.category, b.data.limit])), months = new Set(expenses.map(e => e.day!.slice(0, 7)));
    for (const month of months) {
      if (month >= today.slice(0, 7)) continue;
      const spent = new Map<string, number>();
      for (const e of expenses) if (e.day!.startsWith(month) && cats.has(e.data.category)) spent.set(e.data.category, (spent.get(e.data.category) ?? 0) + e.data.amount);
      if ([...cats].every(([cat, limit]) => (spent.get(cat) ?? 0) <= limit)) goodMonths++;
    }
  }
  const owedDone = of<Debt>(books.money, 'debt').filter(d => d.data.kind === 'owe' && d.data.payments.reduce((s, p) => s + p.amount, 0) >= d.data.total).length;
  add('money', 'expense-first', 'Ghi chép đầu tiên', 'Ghi khoản chi đầu tiên vào Ví.', expenses.length, 1);
  add('money', 'money-days-30', 'Ba mươi ngày rõ tiền', 'Có ghi thu hoặc chi trong 30 ngày khác nhau.', moneyDays.size, 30);
  add('money', 'budget-set', 'Có kế hoạch chi', 'Đặt ngân sách cho ít nhất một nhóm chi.', budgets.length, 1);
  add('money', 'budget-month', 'Tháng trong ngân sách', 'Một tháng đã qua mà mọi nhóm đều không vượt ngân sách.', goodMonths, 1);
  add('money', 'jar-full', 'Hũ đầy', 'Để dành đủ số mục tiêu của một hũ.', of<SavingsJar>(books.money, 'jar').filter(j => j.data.saved >= j.data.target).length, 1);
  add('money', 'debt-free', 'Nhẹ gánh', 'Trả xong một khoản nợ.', owedDone, 1);
  add('money', 'bills-10', 'Hoá đơn đều đặn', 'Ghi đã trả hoá đơn 10 lần.', of<unknown>(books.money, 'billpay').length, 10);
  add('money', 'nospend-7', 'Bảy ngày không chi', 'Đánh dấu 7 ngày không chi tiêu.', of<unknown>(books.money, 'nospend').length, 7);
  add('money', 'c52-26', 'Nửa chặng 52 tuần', 'Bỏ ống 26 tuần trong thử thách 52 tuần.', Math.max(0, ...of<{ marked: number[] }>(books.money, 'c52').map(c => c.data.marked.length)), 26);
  add('money', 'networth-3', 'Nhìn xa', 'Lưu mốc tài sản ròng 3 tháng.', of<unknown>(books.money, 'networth').length, 3);

  const chores = of<Chore>(books.chores, 'chore');
  add('home', 'chores-3', 'Nhà có lịch', 'Lên lịch cho 3 việc nhà.', chores.length, 3);
  add('home', 'safety-3', 'Nhà an toàn', 'Kiểm tra 3 mục an toàn trong Sổ nhà.', of<SafetyCheck>(books.home, 'safety').filter(s => s.data.status !== 'missing').length, 3);
  add('home', 'meter-3', 'Theo dõi điện nước', 'Ghi chỉ số điện hoặc nước 3 tháng.', of<unknown>(books.home, 'meter').length, 3);
  add('home', 'service-1', 'Xe được chăm', 'Ghi một lần bảo dưỡng xe.', of<unknown>(books.garage, 'service').length, 1);
  add('home', 'papers-5', 'Giấy tờ gọn gàng', 'Lưu 5 mục bảo hành, bảo hiểm hoặc thẻ.', ['warranty', 'policy', 'card'].reduce((s, k) => s + of<unknown>(books.papers, k).length, 0), 5);

  const sleeps = of<SleepLog>(books.health, 'sleep').map(s => sleepMinutes(s.data)).filter((m): m is number => m !== null);
  add('health', 'sleep-7', 'Biết mình ngủ ra sao', 'Ghi giấc ngủ 7 đêm.', sleeps.length, 7);
  add('health', 'sleep-good-7', 'Ngủ đủ giấc', '7 đêm ngủ từ 7 tiếng trở lên.', sleeps.filter(m => m >= 420).length, 7);
  add('health', 'meds-30', 'Uống thuốc đúng giờ', 'Đánh dấu đã uống thuốc 30 lần.', of<unknown>(books.health, 'medlog').length, 30);
  add('health', 'appt-1', 'Đi khám đúng hẹn', 'Đánh dấu xong một lịch khám.', of<Appointment>(books.health, 'appt').filter(a => a.data.done).length, 1);
  add('health', 'mood-14', 'Hiểu cảm xúc', 'Ghi tâm trạng 14 ngày.', of<unknown>(books.mood, 'entry').length, 14);
  add('health', 'evening-7', 'Khép lại ngày', 'Viết buổi tối 7 lần.', of<unknown>(books.evening, 'entry').length, 7);
  const waterDays = new Map<string, number>();
  for (const w of books.water ?? []) waterDays.set(w.day, (waterDays.get(w.day) ?? 0) + w.ml);
  add('health', 'water-7', 'Đủ nước', '7 ngày uống đủ mốc nước.', [...waterDays.values()].filter(ml => ml >= (books.waterGoal || WATER_DEFAULT_GOAL)).length, 7);

  const booksDone = of<Book>(books.learning, 'book').filter(b => b.data.status === 'done').length;
  add('learning', 'book-1', 'Cuốn sách đầu tiên', 'Đọc xong một cuốn sách.', booksDone, 1);
  add('learning', 'book-5', 'Kệ sách nhỏ', 'Đọc xong 5 cuốn sách.', booksDone, 5);
  add('learning', 'read-600', 'Mười giờ đọc', 'Tổng cộng 600 phút đọc sách.', of<{ minutes: number }>(books.learning, 'read').reduce((s, r) => s + r.data.minutes, 0), 600);
  add('learning', 'cards-100', 'Trí nhớ bền', 'Ôn thẻ ghi nhớ 100 lượt.', of<Flashcard>(books.learning, 'card').reduce((s, c) => s + c.data.reviews, 0), 100);
  add('learning', 'course-1', 'Học đến nơi', 'Hoàn thành một khoá học.', of<Course>(books.learning, 'course').filter(c => c.data.status === 'done').length, 1);

  const challenges = of<Challenge>(books.goals, 'challenge');
  add('goals', 'goal-1', 'Về đích', 'Đạt một mục tiêu.', of<Goal>(books.goals, 'goal').filter(g => g.data.done).length, 1);
  add('goals', 'challenge-1', 'Thử thách hoàn thành', 'Làm đủ số ngày của một thử thách.', challenges.filter(c => c.data.status === 'done' || c.data.checkins.length >= c.data.days).length, 1);
  add('goals', 'bucket-1', 'Đã trải nghiệm', 'Làm được một điều trong danh sách muốn trải nghiệm.', of<BucketItem>(books.goals, 'bucket').filter(b => b.data.doneOn).length, 1);

  add('life', 'memory-10', 'Người giữ ký ức', 'Cất 10 ký ức.', of<unknown>(books.reflect, 'memory').length, 10);
  add('life', 'letter-1', 'Gửi mình tương lai', 'Viết một lá thư cho tương lai.', of<unknown>(books.reflect, 'letter').length, 1);
  add('life', 'decision-review-1', 'Nhìn lại để khôn hơn', 'Nhìn lại một quyết định đã ghi.', of<Decision>(books.reflect, 'decision').filter(d => d.data.reviewedOn).length, 1);
  add('life', 'week-4', 'Bốn tuần tổng kết', 'Viết tổng kết 4 tuần.', of<unknown>(books.reflect, 'week').length, 4);
  add('life', 'contact-10', 'Giữ kết nối', 'Ghi 10 lần liên lạc với người thân, bạn bè.', of<unknown>(books.people, 'contact').length, 10);

  let run = 0, bestRun = 0;
  for (const w of trend) { run = w.total !== null && w.total >= 70 ? run + 1 : 0; bestRun = Math.max(bestRun, run); }
  add('score', 'score-70', 'Tuần vững vàng', 'Một tuần đạt Điểm Tự Lập từ 70 (trong 8 tuần gần nhất).', trend.some(w => w.total !== null && w.total >= 70) ? 1 : 0, 1);
  add('score', 'score-70-4', 'Bốn tuần vững vàng', '4 tuần liền đạt từ 70 điểm.', bestRun, 4);

  // Đợt 7.5: huy hiệu cho các phần mới (tập luyện, dự án, quà, bếp riêng, lộ trình…).
  const wlogs = of<{ minutes: number }>(books.health, 'wlog');
  add('health', 'workout-1', 'Buổi tập đầu tiên', 'Ghi buổi tập đầu tiên.', wlogs.length, 1);
  add('health', 'workout-20', 'Thân thể bền bỉ', 'Ghi 20 buổi tập.', wlogs.length, 20);
  add('health', 'workout-600', 'Mười giờ vận động', 'Tổng cộng 600 phút tập luyện.', wlogs.reduce((n, l) => n + l.data.minutes, 0), 600);
  add('health', 'energy-7', 'Hiểu pin cơ thể', 'Ghi pin năng lượng 7 ngày.', of<unknown>(books.health, 'energy').length, 7);
  add('health', 'calm-7', 'Bảy ngày bình yên', 'Đi hết Góc Bình Yên 7 ngày.', of<{ completedRuns: number }>(books.mood, 'calm').reduce((n, c) => n + c.data.completedRuns, 0), 1);
  add('learning', 'watch-10', 'Rảnh có chủ đích', 'Xem hoặc đọc xong 10 mục trong danh sách chờ.', of<{ doneDate: string | null }>(books.learning, 'watch').filter(w => w.data.doneDate).length, 10);
  add('learning', 'program-30', 'Chặng 30 ngày', 'Đi trọn một lượt Lộ trình 30 ngày.', of<{ runs: number }>(books.goals, 'program').reduce((n, p) => n + p.data.runs, 0), 1);
  const projects = of<{ status: string }>(books.goals, 'project');
  add('goals', 'project-1', 'Dự án đầu tiên', 'Tạo một dự án có mốc.', projects.length, 1);
  add('goals', 'project-done-1', 'Dự án về đích', 'Hoàn thành một dự án.', projects.filter(p => p.data.status === 'done').length, 1);
  const visions = of<{ items: { kind: string }[] }>(books.goals, 'vision');
  add('goals', 'vision-1', 'Có tầm nhìn năm', 'Ghim ít nhất một mục lên bảng tầm nhìn.', visions.filter(v => v.data.items.length > 0).length, 1);
  add('goals', 'vision-3', 'Tầm nhìn có mục tiêu', 'Ghim 3 mục tiêu lên bảng tầm nhìn của một năm.', Math.max(0, ...visions.map(v => v.data.items.filter(i => i.kind === 'goal').length)), 3);
  add('goals', 'content-10', 'Đăng đều tay', 'Đăng 10 bài trong Lịch nội dung.', of<{ status: string }>(books.goals, 'content').filter(c => c.data.status === 'published').length, 10);
  const weeklyDone = of<{ area: AreaKey; status: string }>(books.goals, 'weekly').filter(w => w.data.status === 'accepted').filter(w => { const start = `${w.id.slice(3, 7)}-${w.id.slice(7, 9)}-${w.id.slice(9, 11)}`; const sc = scoreWeek(books, start, today).areas.find(a => a.key === w.data.area)?.score; return sc != null && sc >= 70; }).length;
  add('score', 'weekly-1', 'Tuần thử thách đầu tiên', 'Hoàn thành một tuần thử thách.', weeklyDone, 1);
  add('score', 'weekly-4', 'Bốn tuần bứt mảng yếu', 'Hoàn thành 4 tuần thử thách.', weeklyDone, 4);
  const dishes = of<{ cookCount: number }>(books.kitchen, 'dish');
  add('home', 'dish-5', 'Món tủ của tôi', 'Ghi 5 món bạn nấu quen tay.', dishes.length, 5);
  add('home', 'cook-20', 'Bếp nhà đỏ lửa', 'Tổng cộng 20 lần nấu món tủ.', dishes.reduce((n, d) => n + d.data.cookCount, 0), 20);
  add('home', 'eatery-5', 'Sổ quán ngon', 'Ghi 5 quán đã thử.', of<{ status: string }>(books.kitchen, 'eatery').filter(e => e.data.status === 'tried').length, 5);
  add('home', 'host-1', 'Chủ nhà chu đáo', 'Xong trọn việc chuẩn bị cho một buổi tiếp khách.', of<{ checklist: { done: boolean }[] }>(books.kitchen, 'host').filter(h => h.data.checklist.length > 0 && h.data.checklist.every(c => c.done)).length, 1);
  add('life', 'gift-1', 'Tấm lòng đầu tiên', 'Tặng món quà đầu tiên đã ghi trong sổ quà.', of<{ status: string }>(books.people, 'gift').filter(g => g.data.status === 'given').length, 1);
  add('life', 'gift-5', 'Người tặng quà chu đáo', 'Tặng 5 món quà đã ghi.', of<{ status: string }>(books.people, 'gift').filter(g => g.data.status === 'given').length, 5);
  add('life', 'lend-back-3', 'Đồ về đúng chủ', '3 món cho mượn đã được trả lại.', of<{ returnedDate: string | null }>(books.people, 'lend').filter(l => l.data.returnedDate).length, 3);
  add('life', 'social-10', 'Hiểu pin xã hội', 'Ghi 10 buổi gặp kèm mức pin.', of<unknown>(books.people, 'social').length, 10);
  add('life', 'ritual-3', 'Ba tháng có nghi thức', 'Làm đủ 4 bước đầu tháng trong 3 tháng.', of<{ checks: Record<string, boolean>; focus: string }>(books.reflect, 'ritual').filter(r => r.data.checks.review && r.data.checks.budget && r.data.checks.bills && r.data.focus).length, 3);
  add('life', 'yearend-1', 'Khép năm gọn gàng', 'Làm xong các việc kiểm tra và dọn nhà của tổng kết cuối năm.', of<{ checks: Record<string, boolean>; cleaning: Record<string, boolean[]> }>(books.reflect, 'yearend').filter(y => ['moneyReport', 'budgets', 'gifts', 'dates', 'story'].every(k => y.data.checks[k]) && Object.values(y.data.cleaning).flat().filter(Boolean).length >= 20).length, 1);
  add('life', 'letter-co-1', 'Thư từ Cò', 'Đọc một lá thư Cò gửi.', of<{ read: boolean }>(books.coach, 'letter').filter(l => l.data.read).length, 1);
  add('life', 'auto-1', 'Tự động hoá đầu tiên', 'Một quy tắc tự động đã chạy cho bạn.', of<{ log: unknown[] }>(books.coach, 'auto').reduce((n, a) => n + a.data.log.length, 0), 1);
  // Giai đoạn 8: khung giờ, cam kết tuần, thẻ tín dụng, món lớn, giấc mơ, thời gian cho mình.
  const blocks = of<{ done: boolean }>(books.plan, 'block');
  add('life', 'blocks-1', 'Ngày có khung giờ', 'Xếp khung giờ đầu tiên cho một ngày.', blocks.length, 1);
  add('life', 'blocks-done-30', 'Làm đúng giờ', 'Đánh dấu xong 30 khung giờ.', blocks.filter(b => b.data.done).length, 30);
  const commits = of<{ area: AreaKey; target: number }>(books.goals, 'commit');
  const thisMonday = mondayOf(today);
  const commitsMet = commits.filter(c => { const start = `${c.id.slice(3, 7)}-${c.id.slice(7, 9)}-${c.id.slice(9, 11)}`; if (start >= thisMonday) return false; const sc = scoreWeek(books, start, today).areas.find(a => a.key === c.data.area)?.score ?? null; return sc !== null && sc >= c.data.target; }).length;
  add('score', 'commit-1', 'Lời hứa với mình', 'Viết lời hứa tuần đầu tiên.', commits.length, 1);
  add('score', 'commit-met-4', 'Giữ lời bốn tuần', 'Giữ được lời hứa trong 4 tuần.', commitsMet, 4);
  add('money', 'card-clean-1', 'Thẻ sạch nợ', 'Trả hết dư nợ một thẻ tín dụng đã ghi.', of<{ debt: number; payments: unknown[] }>(books.money, 'ccard').filter(c => c.data.debt === 0 && c.data.payments.length > 0).length, 1);
  const buys = of<{ target: number; adds: { amount: number }[] }>(books.money, 'bigbuy');
  add('money', 'bigbuy-1', 'Món lớn có kế hoạch', 'Lập kế hoạch để dành cho một món đồ lớn.', buys.length, 1);
  add('money', 'bigbuy-done-1', 'Đủ tiền mua món lớn', 'Để dành đủ tiền cho một kế hoạch mua món lớn.', buys.filter(b => b.data.adds.reduce((n, a) => n + a.amount, 0) >= b.data.target).length, 1);
  add('health', 'dream-7', 'Người giữ giấc mơ', 'Ghi lại 7 giấc mơ.', of<unknown>(books.health, 'dream').length, 7);
  const meTimes = of<{ minutes: number }>(books.mood, 'metime');
  add('life', 'metime-10', 'Mười khoảng cho mình', 'Ghi 10 lần dành thời gian cho bản thân.', meTimes.length, 10);
  add('life', 'metime-600', 'Mười giờ cho mình', 'Tổng cộng 600 phút dành cho bản thân.', meTimes.reduce((n, m) => n + m.data.minutes, 0), 600);
  // Giai đoạn 9.1: thu chi tự ghi và đường băng tài chính.
  add('money', 'recur-1', 'Tiền tự vào sổ', 'Thêm một khoản thu hoặc chi định kỳ tự ghi.', of<unknown>(books.money, 'recur').length, 1);
  add('money', 'runway-3', 'Đường băng ba tháng', 'Khoản đệm đủ chi phí sống 3 tháng.', Math.floor(runwayView(books.money ?? [], today).months ?? 0), 3);
  // Giai đoạn 9.2: sức khoẻ & nhà bổ sung (không có huy hiệu cho Nơi cất đồ: mục đó chỉ hiện khi bạn tự mở).
  const health = books.health ?? [], slotsNeed = waterPlan(health).count;
  add('health', 'body-1', 'Biết số đo của mình', 'Nhập chiều cao để xem BMI theo lần cân gần nhất.', bodyProfile(health).heightCm ? 1 : 0, 1);
  add('health', 'water-slots-7', 'Uống nước đúng khung', 'Xong đủ các khung nước trong 7 ngày.', of<{ marks: number[] }>(health, 'waterslot').filter(w => w.data.marks.length >= slotsNeed).length, 7);
  add('health', 'sickplan-1', 'Sẵn sàng ngày ốm', 'Soạn kế hoạch ngày ốm khi còn khoẻ.', sickPlan(health) ? 1 : 0, 1);
  add('home', 'meal-week-14', 'Tuần ăn có kế hoạch', 'Xếp trước 14 bữa trong thực đơn tuần.', of<unknown>(books.kitchen, 'mealplan').length, 14);
  add('home', 'deepclean-3', 'Nhà sạch từ gốc', 'Hoàn thành 3 lần dọn sâu theo phòng.', of<{ logs: string[] }>(books.home, 'deepclean').reduce((n, d) => n + d.data.logs.length, 0), 3);
  // Giai đoạn 9.3: Góc Bình Yên và ký ức.
  const calmLogs = of<{ seconds: number }>(books.mood, 'calmlog');
  add('life', 'calm-60', 'Một giờ bình yên', 'Tổng cộng 60 phút trong Góc Bình Yên.', Math.floor(calmLogs.reduce((n, l) => n + l.data.seconds, 0) / 60), 60);
  add('life', 'calm-10', 'Khách quen Góc Bình Yên', 'Hoàn thành 10 phiên thở, thiền hay phiên chủ đích.', calmLogs.length, 10);
  add('life', 'memory-interview-1', 'Người kể chuyện', 'Xong một buổi phỏng vấn ký ức cùng Cò.', interviewState(books.reflect ?? []).sessions, 1);
  const birth = memoryProfile(books.reflect ?? []).birthYear;
  add('life', 'memory-stages-3', 'Dòng đời có hình', 'Có ký ức ở 3 chặng đời khác nhau (cần năm sinh).', birth ? new Set(of<{ year: number | null }>(books.reflect, 'memory').map(m => stageOf(m.data.year, birth).stage).filter(s => s !== 'unknown')).size : 0, 3);
  // Giai đoạn 9.4: huy hiệu bổ sung từ gói (những mục có dữ liệu trong app; không có huy hiệu cho Nơi cất đồ).
  const year = today.slice(0, 4), cnt = (book: readonly LifeItem[] | undefined, kind: string) => of<unknown>(book, kind).length;
  add('habits', 'streak-3', 'Chuỗi 3 ngày', 'Giữ một thói quen 3 ngày liên tiếp.', best, 3);
  add('habits', 'streak-30', 'Chuỗi 30 ngày', 'Giữ một thói quen 30 ngày liên tiếp.', best, 30);
  add('habits', 'checks-year-200', 'Một năm bền bỉ', 'Có 200 lượt điểm danh trong năm nay.', habitChecks.filter(c => c.day?.startsWith(year)).length, 200);
  let weeklyMet = 0;
  for (const h of habits) if (h.data.weeklyTarget) { const weeks = new Map<string, number>(); for (const d of byHabit.get(h.id) ?? []) { const m = mondayOf(d); weeks.set(m, (weeks.get(m) ?? 0) + 1); } if ([...weeks].some(([m, n]) => n >= h.data.weeklyTarget! && addDays(m, 6) < today)) weeklyMet++; }
  add('habits', 'weekly-target-1', 'Đúng hẹn tuần', 'Đạt mục tiêu tuần của một thói quen.', weeklyMet, 1);
  const ifThen = habits.filter(h => h.data.ifTrigger.trim() && h.data.ifAction.trim()).length;
  add('habits', 'ifthen-1', 'Có kế hoạch dự phòng', 'Gắn kế hoạch nếu–thì cho một thói quen.', ifThen, 1);
  add('habits', 'ifthen-3', 'Ba lớp dự phòng', 'Gắn kế hoạch nếu–thì cho 3 thói quen.', ifThen, 3);
  add('habits', 'quit-first', 'Bắt đầu buông bỏ', 'Ghi thói quen xấu đầu tiên muốn cai.', quits.length, 1);
  add('habits', 'quit-save-1m', 'Cai mà giàu thêm', 'Giữ lại 1.000.000 đ nhờ những ngày sạch.', quits.reduce((n, q) => n + q.moneySaved, 0), 1000000);
  add('habits', 'screen-log-7', 'Biết mình dùng bao lâu', 'Ghi giờ dùng điện thoại đủ 7 ngày.', cnt(books.quit, 'screen'), 7);

  const months = new Map<string, number>();
  for (const e of expenses) if (e.day) months.set(e.day.slice(0, 7), (months.get(e.day.slice(0, 7)) ?? 0) - e.data.amount);
  for (const e of incomes) if (e.day) months.set(e.day.slice(0, 7), (months.get(e.day.slice(0, 7)) ?? 0) + e.data.amount);
  const jars = of<SavingsJar>(books.money, 'jar'), debts = of<Debt>(books.money, 'debt'), owes = debts.filter(d => d.data.kind === 'owe');
  const subs = of<{ status: string; trialEnd: string | null }>(books.money, 'sub');
  const nospendDays = new Set(of<unknown>(books.money, 'nospend').map(n => n.day!).filter(Boolean));
  const eventSpent = new Map<string, number>(); for (const e of expenses) if (e.data.eventId) eventSpent.set(e.data.eventId, (eventSpent.get(e.data.eventId) ?? 0) + e.data.amount);
  const eventPlan = new Map<string, number>(); for (const i of of<{ eventId: string; planned: number }>(books.money, 'eventitem')) eventPlan.set(i.data.eventId, (eventPlan.get(i.data.eventId) ?? 0) + i.data.planned);
  const nets = of<{ net: number }>(books.money, 'networth').sort((a, b) => a.id.localeCompare(b.id));
  add('money', 'expense-20', 'Sổ chi tiêu đều tay', 'Ghi 20 khoản chi.', expenses.length, 20);
  add('money', 'income-first', 'Có thu có chi', 'Ghi khoản thu nhập đầu tiên.', incomes.length, 1);
  add('money', 'month-surplus', 'Tháng dư dả', 'Có một tháng đã qua tổng thu lớn hơn tổng chi.', [...months].filter(([m, net]) => m < today.slice(0, 7) && net > 0).length, 1);
  add('money', 'jar-first', 'Hũ đầu tiên', 'Tạo hũ tiết kiệm đầu tiên.', jars.length, 1);
  add('money', 'jar-full-3', 'Ba hũ đầy', 'Để dành đầy 3 hũ tiết kiệm.', jars.filter(j => j.data.saved >= j.data.target).length, 3);
  add('money', 'debt-noted', 'Nợ nần rõ ràng', 'Ghi khoản nợ hoặc khoản cho vay đầu tiên.', debts.length, 1);
  add('money', 'debt-clear', 'Sạch nợ', 'Đã từng ghi nợ và giờ không còn khoản nào chưa trả.', owes.length && owes.every(d => d.data.payments.reduce((n, p) => n + p.amount, 0) >= d.data.total) ? 1 : 0, 1);
  add('money', 'sub-first', 'Đăng ký rõ ràng', 'Ghi dịch vụ đăng ký đầu tiên kèm phí và ngày gia hạn.', subs.length, 1);
  add('money', 'trial-1', 'Dùng thử tỉnh táo', 'Ghi một gói dùng thử kèm ngày hết thử.', subs.filter(x => x.data.trialEnd).length, 1);
  add('money', 'c52-first', 'Tuần tiết kiệm đầu tiên', 'Bỏ ống tuần đầu tiên của thử thách 52 tuần.', Math.max(0, ...of<{ marked: number[] }>(books.money, 'c52').map(c => c.data.marked.length)), 1);
  add('money', 'event-1', 'Sự kiện có ngân sách', 'Tạo ngân sách sự kiện đầu tiên.', cnt(books.money, 'event'), 1);
  add('money', 'event-within-1', 'Chi sự kiện trong tầm tay', 'Một sự kiện đã chi mà vẫn trong tổng dự kiến.', [...eventSpent].filter(([id, spent]) => spent > 0 && spent <= (eventPlan.get(id) ?? 0)).length, 1);
  add('money', 'ccard-1', 'Thẻ tín dụng có sổ', 'Ghi thẻ tín dụng đầu tiên với hạn mức và ngày trả.', cnt(books.money, 'ccard'), 1);
  add('money', 'networth-positive', 'Tài sản ròng dương', 'Mốc tài sản ròng gần nhất lớn hơn 0.', nets.length && nets[nets.length - 1].data.net > 0 ? 1 : 0, 1);
  add('money', 'nospend-streak-3', 'Ba ngày không chi', 'Giữ 3 ngày liên tiếp không chi tiêu.', longestStreak(nospendDays), 3);
  add('money', 'method-10', 'Rõ cách trả tiền', 'Ghi cách trả (tiền mặt, chuyển khoản, thẻ, ví) cho 10 khoản chi.', expenses.filter(e => e.data.method).length, 10);
  // GĐ10.1: danh sách chờ mua và ngân sách tháng.
  const mb = moneyBadgeCounts(books.money ?? [], today);
  add('money', 'wish-first', 'Biết chờ trước khi mua', 'Cho món đầu tiên vào Danh sách chờ mua và để luật chờ làm việc.', mb.wishes, 1);
  add('money', 'wish-drop-1', 'Thoát mua lần đầu', 'Hết giờ chờ và quyết định thôi không mua một món.', mb.dropped, 1);
  add('money', 'wish-drop-5', 'Năm lần thắng cơn muốn', 'Thôi không mua 5 món sau khi hết giờ chờ.', mb.dropped, 5);
  add('money', 'wish-kept-1m', 'Giữ lại một triệu', 'Tổng số tiền giữ lại nhờ luật chờ đạt 1.000.000 đ.', mb.escapedTotal, 1_000_000);
  add('money', 'month-budget-ok', 'Chi tiêu có kỷ luật', 'Có một tháng đã qua tổng chi nằm trong ngân sách tháng.', mb.monthsInBudget, 1);
  // GĐ10.2: tự do tài chính, chuyến đi, chia tiền nhóm, thưởng Tết, quyết toán thuế.
  const ml = longBadgeCounts(books.money ?? [], today), sg = splitBadgeCounts(books.money ?? []);
  add('money', 'fi-25', 'Một phần tư đường tự do', 'Tài sản ròng đạt 25% mục tiêu tự do tài chính.', ml.fiPct, 25);
  add('money', 'trip-save-1', 'Để dành cho chuyến đi', 'Đặt mục tiêu tiết kiệm cho một chuyến đi.', ml.tripTargets, 1);
  add('money', 'trip-save-full', 'Đủ tiền lên đường', 'Để dành đủ 100% mục tiêu cho một chuyến đi.', ml.tripFull, 1);
  add('money', 'split-group-1', 'Chia tiền rõ ràng', 'Tạo nhóm chia tiền đầu tiên.', sg.groups, 1);
  add('money', 'split-balanced-1', 'Sòng phẳng', 'Một nhóm chia tiền về cân bằng, không ai nợ ai.', sg.balanced, 1);
  add('money', 'tet-plan-1', 'Thưởng Tết có kế hoạch', 'Lên kế hoạch chia thưởng Tết trong Trung tâm Tết.', ml.bonusPlans, 1);
  add('money', 'tax-ready-1', 'Hồ sơ quyết toán đủ', 'Đánh dấu đủ 6 loại giấy tờ quyết toán thuế của một năm.', ml.taxReady, 1);

  add('goals', 'goal-3', 'Ba lần chạm đích', 'Đạt 3 mục tiêu.', of<Goal>(books.goals, 'goal').filter(g => g.data.done).length, 3);

  const healthItems = books.health ?? [], meds = of<{ expiry: string | null }>(books.health, 'med'), symptoms = of<{ endDate: string | null }>(books.health, 'symptom');
  const energyDays = of<EnergyLog>(books.health, 'energy').filter(e => e.data.morning !== null || e.data.afternoon !== null || e.data.evening !== null).length;
  const sleepDays = new Set(of<unknown>(books.health, 'sleep').map(r => r.day)), moodDays = new Set(of<unknown>(books.mood, 'entry').map(r => r.day));
  add('health', 'med-first', 'Thuốc men rõ ràng', 'Ghi thuốc đang uống đầu tiên.', meds.length, 1);
  add('health', 'med-expiry-1', 'Thuốc còn hạn rõ ràng', 'Ghi hạn dùng cho một thuốc.', meds.filter(m => m.data.expiry).length, 1);
  add('health', 'appt-noted', 'Có lịch khám', 'Ghi lịch khám hoặc lịch hẹn y tế đầu tiên.', cnt(books.health, 'appt'), 1);
  add('health', 'vax-1', 'Sổ tiêm chủng mở ra', 'Ghi mũi tiêm đầu tiên.', cnt(books.health, 'vax'), 1);
  add('health', 'vax-5', 'Tiêm chủng có sổ', 'Ghi đủ 5 mũi tiêm.', cnt(books.health, 'vax'), 5);
  add('health', 'metric-first', 'Sổ chỉ số đầu tiên', 'Ghi lần đo đầu tiên (huyết áp, cân nặng…).', cnt(books.health, 'metric'), 1);
  add('health', 'symptom-1', 'Lắng nghe cơ thể', 'Ghi đợt triệu chứng đầu tiên.', symptoms.length, 1);
  add('health', 'symptom-10', 'Hiểu rõ cơn đau của mình', 'Ghi đủ 10 đợt triệu chứng.', symptoms.length, 10);
  add('health', 'symptom-closed-5', 'Theo dõi đến nơi đến chốn', 'Khép lại 5 đợt triệu chứng bằng ngày hết.', symptoms.filter(x => x.data.endDate).length, 5);
  add('health', 'energy-30', 'Ba mươi ngày lắng nghe cơ thể', 'Ghi pin năng lượng đủ 30 ngày.', energyDays, 30);
  add('health', 'golden-10', 'Tìm thấy giờ vàng', 'Có 10 lần ghi pin kèm giờ để thấy giờ vàng.', energyByHour(healthItems, today).samples, 10);
  add('health', 'sick-rest-3', 'Biết nghỉ khi ốm', 'Bật chế độ ngày ốm đủ 3 ngày.', sickMode(healthItems).days.length, 3);
  add('health', 'pills-90', 'Uống thuốc đều 90%', 'Tuần này uống từ 90% số liều tới hôm nay.', pillWeek(healthItems, mondayOf(today), today).week ?? 0, 90);
  add('health', 'sleep-mood-10', 'Đủ dữ liệu nhìn mối liên hệ', 'Có 10 ngày ghi cả giấc ngủ và tâm trạng.', [...sleepDays].filter(d => moodDays.has(d)).length, 10);
  const wb = wellbeingBadgeCounts({ health: books.health, mood: books.mood, reflect: books.reflect, money: books.money, water: books.water, waterGoal: books.waterGoal }, today);
  add('health', 'emergency-card', 'Thẻ khẩn cấp sẵn sàng', 'Điền thẻ thông tin khẩn cấp trong Sức khoẻ.', wb.emergency, 1);
  add('health', 'nap-10', 'Giấc trưa có ghi', 'Ghi giấc ngủ trưa đủ 10 ngày.', wb.napDays, 10);
  add('health', 'sleep-regular', 'Giờ ngủ đều đặn', 'Trong 30 ngày có từ 10 đêm ghi giờ ngủ, giờ đi ngủ lệch trung bình không quá 45 phút.', wb.sleepRegular, 1);
  add('life', 'insight-4', 'Hiểu mình qua dữ liệu', 'Đủ 10 ngày dữ liệu cho 4 cặp tương quan.', wb.pairsReady, 4);
  add('life', 'calm-mix-1', 'Bản phối của riêng mình', 'Nghe một phiên trộn hai lớp âm hoặc có đệm nhạc.', wb.calmMix, 1);
  add('life', 'decision-topics-3', 'Nhìn nhiều phía', 'Ghi quyết định ở 3 chủ đề khác nhau.', wb.decisionTopics, 3);
  // GĐ10.7: huy hiệu cho những tính năng app đã có.
  const td = tidyBadgeCounts(books, today);
  add('money', 'bill-first', 'Hoá đơn đầu tiên', 'Ghi đã trả hoá đơn định kỳ lần đầu.', td.firstBill, 1);
  add('money', 'trial-resolved-1', 'Không bị trừ tiền oan', 'Xử lý một gói dùng thử khi hết hạn: chuyển sang trả phí hoặc huỷ.', td.trialsResolved, 1);
  add('money', 'cash-set', 'Nhìn trước 30 ngày', 'Ghi số dư tiền mặt hoặc tài khoản trong Tài sản ròng để Dự báo dòng tiền có điểm xuất phát.', td.cashSet, 1);
  add('money', 'price-first', 'Biết giá chợ', 'Ghi giá đi chợ đầu tiên.', td.priceLogs, 1);
  add('money', 'price-5', 'Rành giá 5 món', 'Theo dõi giá của 5 món đi chợ khác nhau.', td.priceItems, 5);
  add('money', 'orders-5', 'Nhận hàng có theo dõi', 'Nhận đủ 5 đơn hàng online đã ghi.', td.ordersReceived, 5);
  add('learning', 'practice-600', 'Mười giờ luyện tập', 'Tổng cộng 600 phút luyện tập khoá học.', td.practiceMinutes, 600);
  add('goals', 'inspire-3', 'Góc cảm hứng', 'Ghi 3 điều truyền cảm hứng vào Bảng tầm nhìn.', td.inspirations, 3);
  add('goals', 'archive-1', 'Gọn gàng ngăn nắp', 'Lưu trữ một mục tiêu hoặc thử thách đã xong.', td.archived, 1);
  add('goals', 'content-idea-1', 'Ý tưởng đầu tiên lên lịch', 'Thêm ý tưởng đầu tiên vào Lịch nội dung.', td.contentIdeas, 1);
  add('goals', 'content-pub-1', 'Bài đăng đầu tiên lên sóng', 'Đưa một nội dung tới trạng thái Đã đăng.', td.contentPublished, 1);
  add('goals', 'content-ontime-5', 'Đăng bài đúng hẹn', 'Có 5 nội dung đăng không muộn hơn ngày dự kiến.', td.contentOnTime, 5);
  add('life', 'contacts-on-track-3', 'Tình thân bền chặt', 'Có 3 người trong Giữ liên lạc đang đúng chu kỳ.', td.contactsOnTrack, 3);
  add('life', 'evening-streak-7', 'Bảy tối liên tiếp', 'Viết nhật ký tối 7 ngày liền không đứt.', td.eveningStreak, 7);
  add('life', 'lost-ready-3', 'Mất đồ vẫn bình tĩnh', 'Điền đủ 3 thông tin chuẩn bị sẵn khi mất đồ: tổng đài ngân hàng, IMEI, nơi để bản sao giấy tờ.', td.lostFilled, 3);
  add('health', 'wpack-1', 'Mua gói có kế hoạch', 'Ghi gói buổi tập đầu tiên (gym, yoga, lớp học…).', td.workoutPacks, 1);
  add('health', 'wpack-used-1', 'Dùng trọn gói tập', 'Dùng hết số buổi của một gói tập.', td.packsUsedUp, 1);
  add('health', 'nap-1', 'Chợp mắt có ghi', 'Ghi giấc ngủ trưa đầu tiên.', td.napFirst, 1);
  add('home', 'pantry-1', 'Tủ bếp có đồ', 'Ghi món đồ dự trữ đầu tiên vào Tủ bếp.', td.pantryItems, 1);
  add('home', 'pantry-15', 'Kho dự trữ đầy đủ', 'Có 15 món đồ trong Tủ bếp.', td.pantryItems, 15);
  add('home', 'bought-10', 'Đi chợ có danh sách', 'Mua 10 món qua Danh sách đi chợ.', td.bought, 10);
  add('home', 'pack-ready-1', 'Đóng gói gọn gàng', 'Soạn xong toàn bộ đồ cần mang cho một chuyến đi.', td.packReady, 1);

  const cards = of<Flashcard>(books.learning, 'card'), courses = of<Course>(books.learning, 'course');
  add('learning', 'quote-5', 'Sưu tầm câu hay', 'Lưu 5 trích dẫn từ sách.', cnt(books.learning, 'quote'), 5);
  add('learning', 'course-first', 'Khoá học đầu tiên', 'Tạo khoá học hoặc kỹ năng đầu tiên.', courses.length, 1);
  add('learning', 'exam-1', 'Lên dây cót ôn thi', 'Đặt ngày thi cho một khoá học.', courses.filter(c => c.data.examDate).length, 1);
  add('learning', 'cards-known-10', 'Thuộc 10 thẻ', 'Có 10 thẻ ghi nhớ lần ôn gần nhất chấm Nhớ hoặc Dễ.', cards.filter(c => c.data.lastGrade === 'good' || c.data.lastGrade === 'easy').length, 10);
  add('learning', 'srs-7', 'Nhớ lâu theo lịch', 'Có 7 thẻ đạt khoảng ôn từ 7 ngày trở lên.', cards.filter(c => c.data.interval >= 7).length, 7);
  add('learning', 'watch-first', 'Danh sách chờ đầu tiên', 'Lưu mục đầu tiên vào danh sách chờ xem/đọc.', cnt(books.learning, 'watch'), 1);
  add('learning', 'library-1', 'Bài đọc đầu tiên', 'Đọc xong một bài trong Thư viện tự lập.', readCount(books.learning ?? []), 1);
  add('learning', 'library-10', 'Mười bài thư viện', 'Đọc xong 10 bài trong Thư viện tự lập.', readCount(books.learning ?? []), 10);
  add('learning', 'library-topics-6', 'Đọc đủ sáu mảng', 'Đọc ít nhất một bài ở cả 6 chủ đề của Thư viện.', readTopics(books.learning ?? []), 6);

  const dates = of<{ kind: string; lunar: boolean; personId: string | null }>(books.people, 'date'), gotGifts = of<{ thanked: boolean }>(books.people, 'gotgift');
  add('life', 'contact-first', 'Giữ liên lạc', 'Ghi lần liên lạc đầu tiên với người thân, bạn bè.', cnt(books.people, 'contact'), 1);
  add('life', 'date-first', 'Không quên ngày quan trọng', 'Ghi ngày quan trọng đầu tiên.', dates.length, 1);
  add('life', 'lunar-1', 'Ngày âm không quên', 'Ghi một ngày quan trọng theo âm lịch.', dates.filter(d => d.data.lunar).length, 1);
  add('life', 'birthdays-3', 'Không quên sinh nhật ai', 'Ghi sinh nhật của 3 người trong Giữ liên lạc.', dates.filter(d => d.data.kind === 'birthday' && d.data.personId).length, 3);
  add('life', 'lend-first', 'Cho mượn có sổ', 'Ghi món đồ cho mượn đầu tiên.', cnt(books.people, 'lend'), 1);
  add('life', 'gotgift-1', 'Quà nhận có ghi', 'Ghi món quà đã nhận đầu tiên.', gotGifts.length, 1);
  add('life', 'thanked-5', 'Cảm ơn không sót', 'Đánh dấu đã cảm ơn cho 5 món quà đã nhận.', gotGifts.filter(g => g.data.thanked).length, 5);

  const fuel = cnt(books.garage, 'fuel'), vpapers = of<{ vehicleId: string; kind: string }>(books.garage, 'vpaper');
  add('home', 'fuel-1', 'Nhật ký xăng đầu tiên', 'Ghi lần đổ xăng đầu tiên.', fuel, 1);
  add('home', 'fuel-10', 'Mười lần đổ xăng', 'Ghi 10 lần đổ xăng.', fuel, 10);
  add('home', 'kmplan-1', 'Xe chạy theo số km', 'Đặt mốc bảo dưỡng theo số km đầu tiên.', cnt(books.garage, 'kmplan'), 1);
  add('home', 'vpaper-1', 'Xe có giấy tờ rõ ràng', 'Lưu hạn đăng kiểm, bảo hiểm hoặc phí đường bộ đầu tiên.', vpapers.length, 1);
  add('home', 'vehicle-docs', 'Hồ sơ xe đầy đủ', 'Một xe có cả hạn đăng kiểm lẫn phí đường bộ.', [...new Set(vpapers.map(v => v.data.vehicleId))].filter(id => ['inspection', 'roadfee'].every(k => vpapers.some(v => v.data.vehicleId === id && v.data.kind === k))).length, 1);
  add('home', 'repair-1', 'Sửa nhà có nhật ký', 'Ghi lần sửa chữa nhà đầu tiên.', cnt(books.home, 'repair'), 1);
  add('home', 'plant-1', 'Thêm xanh vào nhà', 'Ghi cây đầu tiên trong Sổ nhà.', cnt(books.home, 'plant'), 1);
  add('home', 'safety-all', 'Nhà an toàn trọn gói', 'Cả 7 mục an toàn đều ổn và được kiểm tra trong vòng 1 năm.', safetyRows(books.home ?? [], today).filter(r => !r.due).length, 7);
  const kit = kitRows(books.home ?? [], today, KIT_ITEMS).filter(r => r.enough).length;
  add('home', 'kit-5', 'Túi dự phòng sẵn sàng', 'Túi dự phòng đủ số lượng gợi ý ở 5 hạng mục.', kit, 5);
  add('home', 'kit-all', 'Dự phòng trọn gói', 'Túi dự phòng đủ cả 7 hạng mục.', kit, 7);
  const leases = of<{ checks: string[] }>(books.home, 'lease');
  add('home', 'lease-1', 'Thuê nhà có hợp đồng', 'Lưu hợp đồng thuê nhà đầu tiên.', leases.length, 1);
  add('home', 'lease-out', 'Trả nhà gọn gàng', 'Xong trọn danh sách trả nhà của một hợp đồng.', leases.filter(l => CHECKOUT_KEYS.every(k => l.data.checks.includes(k))).length, 1);
  add('home', 'lastdone-5', 'Sổ lần cuối làm có 5 việc', 'Ghi 5 việc vào Sổ lần cuối làm.', cnt(books.chores, 'lastdone'), 5);
  add('home', 'meter-6', 'Điện nước đều tay', 'Ghi chỉ số điện hoặc nước đủ 6 kỳ.', cnt(books.home, 'meter'), 6);
  add('home', 'warranty-3', 'Bảo hành nắm trong tay', 'Theo dõi 3 món đồ còn bảo hành.', of<{ until: string | null }>(books.papers, 'warranty').filter(w => w.data.until && w.data.until >= today).length, 3);
  add('home', 'policy-1', 'Hồ sơ bảo hiểm đầu tiên', 'Ghi hồ sơ bảo hiểm đầu tiên.', cnt(books.papers, 'policy'), 1);
  add('home', 'member-1', 'Thẻ thành viên đầu tiên', 'Ghi thẻ thành viên đầu tiên.', cnt(books.papers, 'card'), 1);
  add('home', 'points-1000', 'Tích điểm có tổ chức', 'Tổng điểm thưởng trên các thẻ thành viên đạt 1.000.', of<{ points: number | null }>(books.papers, 'card').reduce((n, c) => n + (c.data.points ?? 0), 0), 1000);
  const plans = of<unknown>(books.kitchen, 'mealplan'), planWeeks = new Map<string, Set<string>>();
  for (const m of plans) if (m.day) { const w = mondayOf(m.day); if (!planWeeks.has(w)) planWeeks.set(w, new Set()); planWeeks.get(w)!.add(m.day); }
  const myDishes = of<{ rating: number; cookCount: number }>(books.kitchen, 'dish'), hosts = cnt(books.kitchen, 'host');
  add('home', 'meal-plan-1', 'Bữa ăn có kế hoạch', 'Xếp món đầu tiên vào Thực đơn tuần.', plans.length, 1);
  add('home', 'meal-days-7', 'Cả tuần có thực đơn', 'Một tuần có đủ 7 ngày được xếp ít nhất một bữa.', Math.max(0, ...[...planWeeks.values()].map(d => d.size)), 7);
  add('home', 'host-first', 'Chủ nhà hiếu khách', 'Tạo buổi tiếp khách đầu tiên.', hosts, 1);
  add('home', 'host-3', 'Nhà luôn có khách vui', 'Tổ chức 3 buổi tiếp khách.', hosts, 3);
  add('home', 'cook-first', 'Lần đầu vào bếp có ghi nhận', 'Ghi lần nấu đầu tiên cho một món tủ.', myDishes.reduce((n, d) => n + d.data.cookCount, 0), 1);
  add('home', 'dish-5star', 'Có món tủ 5 sao', 'Chấm 5 sao cho một món tủ.', myDishes.filter(d => d.data.rating >= 5).length, 1);
  add('home', 'dish-fav-3', 'Ba món ruột', 'Có 3 món tủ được chấm từ 4 sao.', myDishes.filter(d => d.data.rating >= 4).length, 3);

  const evenings = of<{ gratitude: string[]; oneLine: string; learned: string }>(books.evening, 'entry');
  const grat = evenings.filter(e => e.data.gratitude.some(g => g.trim())).length, line = evenings.filter(e => e.data.oneLine.trim()).length, learned = evenings.filter(e => e.data.learned.trim()).length;
  add('life', 'gratitude-7', 'Bảy ngày biết ơn', 'Ghi điều biết ơn đủ 7 ngày trong buổi tối.', grat, 7);
  add('life', 'gratitude-30', 'Ba mươi ngày biết ơn', 'Ghi điều biết ơn đủ 30 ngày.', grat, 30);
  add('life', 'oneline-1', 'Dòng đầu tiên', 'Viết một dòng tóm tắt ngày đầu tiên.', line, 1);
  add('life', 'oneline-30', 'Ba mươi ngày ba mươi dòng', 'Viết một dòng mỗi ngày đủ 30 ngày.', line, 30);
  add('life', 'learned-1', 'Hôm nay học được', 'Ghi điều học được đầu tiên trong buổi tối.', learned, 1);
  add('life', 'learned-30', 'Ba mươi ngày ba mươi điều mới', 'Ghi điều học được đủ 30 ngày.', learned, 30);
  add('life', 'metime-first', 'Phút đầu cho mình', 'Ghi lần đầu dành thời gian cho bản thân.', cnt(books.mood, 'metime'), 1);
  add('life', 'letter-open-1', 'Thư từ quá khứ', 'Mở một lá thư gửi tương lai khi tới ngày.', of<{ opened: boolean }>(books.reflect, 'letter').filter(l => l.data.opened).length, 1);
  add('life', 'auto-5', 'Nhà tự vận hành', 'Các quy tắc tự động đã chạy tổng cộng 5 lần.', of<{ log: unknown[] }>(books.coach, 'auto').reduce((n, a) => n + a.data.log.length, 0), 5);
  add('life', 'tpl-1', 'Ngày có mẫu', 'Lưu mẫu khung giờ đầu tiên.', cnt(books.plan, 'tpl'), 1);
  return list.map(b => ({ ...b, current: Math.min(b.current, b.target), unlocked: b.current >= b.target }));
}
