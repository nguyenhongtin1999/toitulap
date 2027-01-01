// Gợi ý thông minh, quy tắc tự động, thư của Cò và thử thách theo tuần (ported from the package's
// getInsights, automation rules, companion letters and weekly challenge). Everything is read from
// the books on the device; the only write a rule makes on its own is adding items to Cần mua.
import type { AutoLogEntry, AutoState, CategoryBudget, CoachLetter, Expense, Habit, Income, LifeChange, LifeItem, Project, SleepLog, SavingsJar, WeeklyChallenge, WorkoutLog } from './life-spaces.ts';
import { AUTO_RULES } from './life-spaces.ts';
import { addDays, sleepMinutes } from './health-records.ts';
import { AREAS, mondayOf, scoreWeek, type AreaKey, type ScoreBooks } from './self-score.ts';
import { personViews } from './people.ts';
import { courseViews } from './growth.ts';
import { screenLimit } from './quit.ts';
import { billViews } from './commitments.ts';
import { commitId, commitLine } from './week-commit.ts';
import { purchaseViews } from './money-plans.ts';
import { cashForecast, moneyYear, processRecurring } from './cash-plan.ts';
import { deepCleanViews } from './home-more.ts';
import { calmWeek } from './calm.ts';
import { lowMoodToday } from './wellbeing-more.ts';
import { calmCount, calmLetterParagraph } from './tidy-more.ts';
import { weeklyBudget, wishViews } from './money-insights.ts';
import { TAX_PAPERS, bonusId, checklistOf, currentSettlement, investExtras, taxCheckId, tetEvent, tetInfo, tripSavings } from './money-long.ts';
import type { EventBudget } from './life-spaces.ts';

type Row<T> = { id: string; day: string | null; data: T };
const of = <T>(items: readonly LifeItem[] | undefined, kind: string): Row<T>[] => (items ?? []).filter(item => item.kind === kind).map(item => ({ id: item.id, day: item.day, data: item.data as unknown as T }));
const diff = (from: string, to: string) => Math.round((Date.parse(to + 'T00:00:00Z') - Date.parse(from + 'T00:00:00Z')) / 86400000);
const vnd = (n: number) => n.toLocaleString('vi-VN') + ' đ';
const short = (day: string) => `${Number(day.slice(8, 10))}/${Number(day.slice(5, 7))}`;
const avg = (xs: number[]) => xs.length ? xs.reduce((s, x) => s + x, 0) / xs.length : null;
const round1 = (n: number) => Math.round(n * 10) / 10;

export type CoachBooks = ScoreBooks & Partial<Record<'kitchen' | 'coach' | 'people' | 'quit' | 'goals' | 'learning' | 'home' | 'papers' | 'garage', readonly LifeItem[]>>;
export type Suggestion = { key: string; tone: 'good' | 'warn' | 'info'; title: string; text: string; target: { app: string; view?: string } | null };

// ---- Gợi ý thông minh ----
export function smartSuggestions(b: CoachBooks, today: string, nowMs = Date.now()): Suggestion[] {
  const out: Suggestion[] = [];
  const habits = of<Habit>(b.habits, 'habit'), checks = of<{ habitId: string }>(b.habits, 'check');
  const checksByDay = new Map<string, number>();
  for (const c of checks) checksByDay.set(c.day!, (checksByDay.get(c.day!) ?? 0) + 1);
  // 1) Giấc ngủ và điểm danh hôm sau (30 đêm gần nhất, cần ít nhất 4 đêm mỗi phía).
  if (habits.length) {
    const nights = of<SleepLog>(b.health, 'sleep').filter(s => s.day! >= addDays(today, -31) && s.day! < today).map(s => ({ day: s.day!, minutes: sleepMinutes(s.data) })).filter((s): s is { day: string; minutes: number } => s.minutes !== null);
    const rate = (day: string) => (checksByDay.get(addDays(day, 1)) ?? 0) / habits.length;
    const good = nights.filter(n => n.minutes >= 420).map(n => rate(n.day)), short7 = nights.filter(n => n.minutes < 390).map(n => rate(n.day));
    if (good.length >= 4 && short7.length >= 4) {
      const g = Math.round(avg(good)! * 100), s = Math.round(avg(short7)! * 100);
      if (g - s >= 15) out.push({ key: 'sleep-habits', tone: 'info', title: 'Ngủ đủ thì hôm sau làm được nhiều hơn', text: `Sau những đêm ngủ từ 7 tiếng, bạn hoàn thành ${g}% thói quen hôm sau; sau đêm ngủ dưới 6,5 tiếng chỉ ${s}%. Thử đi ngủ sớm hơn 30 phút tối nay.`, target: { app: 'health', view: 'sleep' } });
    }
  }
  // 2) Pin năng lượng buổi sáng theo giấc ngủ đêm trước.
  const energy = of<{ morning: number | null }>(b.health, 'energy');
  const sleepByDay = new Map(of<SleepLog>(b.health, 'sleep').map(s => [s.day!, sleepMinutes(s.data)]));
  const pairs = energy.filter(e => e.data.morning && e.day! >= addDays(today, -30)).map(e => ({ e: e.data.morning!, m: sleepByDay.get(addDays(e.day!, -1)) ?? sleepByDay.get(e.day!) ?? null })).filter((p): p is { e: number; m: number } => p.m !== null);
  const hi = pairs.filter(p => p.m >= 420).map(p => p.e), lo = pairs.filter(p => p.m < 390).map(p => p.e);
  if (hi.length >= 3 && lo.length >= 3 && avg(hi)! - avg(lo)! >= 0.8) out.push({ key: 'sleep-energy', tone: 'info', title: 'Pin buổi sáng đi theo giấc ngủ', text: `Sáng sau đêm ngủ đủ, pin của bạn trung bình ${String(round1(avg(hi)!)).replace('.', ',')}/5; sau đêm ngủ ít chỉ ${String(round1(avg(lo)!)).replace('.', ',')}/5.`, target: { app: 'health', view: 'water' } });
  // 3) Nhóm chi tăng mạnh so với cùng kỳ tháng trước (tính tới cùng ngày trong tháng).
  const month = today.slice(0, 7), dayOfMonth = today.slice(8, 10);
  const prevMonthDate = new Date(Date.UTC(Number(month.slice(0, 4)), Number(month.slice(5, 7)) - 2, 1)).toISOString().slice(0, 7);
  const expenses = of<Expense>(b.money, 'expense');
  const byCat = (m: string) => { const map = new Map<string, number>(); for (const e of expenses) if (e.day!.startsWith(m) && e.day!.slice(8, 10) <= dayOfMonth) map.set(e.data.category, (map.get(e.data.category) ?? 0) + e.data.amount); return map; };
  const now = byCat(month), before = byCat(prevMonthDate);
  const spike = [...now].map(([cat, amt]) => ({ cat, amt, prev: before.get(cat) ?? 0 })).filter(x => x.prev >= 200_000 && x.amt >= x.prev * 1.5 && x.amt - x.prev >= 300_000).sort((a, b) => (b.amt - b.prev) - (a.amt - a.prev))[0];
  if (spike) out.push({ key: `spend-${spike.cat}`, tone: 'warn', title: `Chi “${spike.cat}” tăng ${Math.round((spike.amt / spike.prev - 1) * 100)}%`, text: `Tới ngày ${Number(dayOfMonth)} tháng này bạn đã chi ${vnd(spike.amt)} cho ${spike.cat.toLowerCase()}, cùng kỳ tháng trước là ${vnd(spike.prev)}. Xem lại vài khoản lớn nhất nhé.`, target: { app: 'money', view: 'ledger' } });
  // 4) Ngân sách sắp chạm.
  const budgets = of<CategoryBudget>(b.money, 'budget');
  const near = budgets.map(x => ({ cat: x.data.category, limit: x.data.limit, spent: [...expenses].filter(e => e.day!.startsWith(month) && e.data.category === x.data.category).reduce((s, e) => s + e.data.amount, 0) })).filter(x => x.spent >= x.limit * 0.8).sort((a, c) => c.spent / c.limit - a.spent / a.limit)[0];
  if (near) out.push({ key: `budget-${near.cat}`, tone: 'warn', title: near.spent > near.limit ? `“${near.cat}” đã vượt ngân sách` : `“${near.cat}” đã dùng ${Math.round(near.spent / near.limit * 100)}% ngân sách`, text: `${vnd(near.spent)} / ${vnd(near.limit)} trong tháng. ${near.spent > near.limit ? 'Tạm dừng các khoản không cần thiết ở nhóm này tới cuối tháng.' : `Còn ${vnd(near.limit - near.spent)} cho ${diff(today, new Date(Date.UTC(Number(month.slice(0, 4)), Number(month.slice(5, 7)), 0)).toISOString().slice(0, 10))} ngày còn lại.`}`, target: { app: 'money', view: 'ledger-budget' } });
  // 4b) Ngân sách tuần (GĐ10.1): đã vượt phần của tuần, hoặc đã dùng từ 80% khi tuần chưa hết.
  const week = weeklyBudget(b.money ?? [], today);
  if (week?.total && (week.total.pace === 'over' || week.total.pace === 'ahead' && week.total.spent >= week.total.allocation * 0.8 && week.daysLeft >= 2)) out.push({ key: 'week-budget', tone: week.total.pace === 'over' ? 'warn' : 'info', title: week.total.pace === 'over' ? 'Tuần này đã vượt phần ngân sách' : 'Tuần này đang chi nhanh hơn nhịp', text: `Đã chi ${vnd(week.total.spent)} trên ${vnd(week.total.allocation)} dành cho tuần này (${short(week.from)}–${short(week.to)}). ${week.total.pace === 'over' ? 'Mấy ngày còn lại ưu tiên khoản thiết yếu là đủ.' : `Còn ${week.daysLeft} ngày, mỗi ngày khoảng ${vnd(week.total.perDay)} là vừa.`}`, target: { app: 'money', view: 'ledger-budget' } });
  // 4c) Món trong Danh sách chờ mua đã hết giờ chờ.
  const readyWishes = wishViews(b.money ?? [], nowMs).filter(v => !v.wish.decision && v.ready);
  if (readyWishes.length) out.push({ key: 'wish-ready', tone: 'info', title: readyWishes.length === 1 ? `“${readyWishes[0]!.wish.name}” đã hết giờ chờ` : `${readyWishes.length} món đã hết giờ chờ`, text: 'Giờ là lúc quyết: vẫn thấy cần thì mua, không còn muốn thì bấm “Thôi” để giữ lại tiền.', target: { app: 'money', view: 'wish' } });
  // 4d) GĐ10.2: khoản đầu tư lâu chưa cập nhật, chuyến đi để dành chưa đủ, hạn quyết toán, Tết gần kề.
  const money = b.money ?? [];
  const stale = investExtras(money, today).stale;
  if (stale.length) out.push({ key: 'invest-stale', tone: 'info', title: stale.length === 1 ? `“${stale[0]!.name}” ${stale[0]!.days} ngày chưa cập nhật` : `${stale.length} khoản đầu tư lâu chưa cập nhật`, text: 'Ghi giá trị mới để tài sản ròng và phân bổ danh mục còn đúng.', target: { app: 'money', view: 'invest' } });
  const behindTrip = money.filter(i => i.kind === 'event').map(i => ({ ev: i.data as unknown as EventBudget, s: tripSavings(i.data as unknown as EventBudget, today) })).find(t => t.s?.behind);
  if (behindTrip?.s) out.push({ key: 'trip-behind', tone: 'warn', title: `${behindTrip.ev.name}: mới để dành ${behindTrip.s.pct}%`, text: `Còn ${behindTrip.s.daysTo} ngày tới ngày đi, còn thiếu ${vnd(behindTrip.s.left)}. Bớt một khoản không gấp tuần này để bù vào nhé.`, target: { app: 'money', view: 'event' } });
  const settle = currentSettlement(today), papers = checklistOf(money, taxCheckId(settle.taxYear));
  if (money.some(i => i.id === taxCheckId(settle.taxYear)) && papers.length < TAX_PAPERS.length && settle.selfDays >= 0 && settle.selfDays <= 30) out.push({ key: 'tax-settle', tone: 'warn', title: `Còn ${settle.selfDays} ngày tới hạn tự quyết toán thuế`, text: `Giấy tờ đã chuẩn bị ${papers.length}/${TAX_PAPERS.length}. Xem lại danh sách trong Thuế TNCN.`, target: { app: 'money', view: 'tax' } });
  const tet = tetInfo(today);
  if (tet && tet.days > 0 && tet.days <= 45 && !money.some(i => i.id === bonusId(tet.lunarYear)) && !tetEvent(money, tet.lunarYear)) out.push({ key: 'tet-plan', tone: 'info', title: `Tết còn ${tet.days} ngày`, text: 'Chia trước thưởng Tết và đặt ngân sách Tết để không bị cuốn theo mua sắm cuối năm.', target: { app: 'money', view: 'tet' } });
  // 5) Nước 7 ngày qua thấp.
  const water = new Map<string, number>();
  for (const w of b.water ?? []) if (w.day >= addDays(today, -7) && w.day < today) water.set(w.day, (water.get(w.day) ?? 0) + w.ml);
  const goal = b.waterGoal || 2000;
  if (water.size >= 4) { const a = Math.round(avg([...water.values()])!); if (a < goal * 0.7) out.push({ key: 'water-low', tone: 'warn', title: 'Tuần này uống ít nước', text: `Trung bình ${a.toLocaleString('vi-VN')} ml mỗi ngày, mốc của bạn là ${goal.toLocaleString('vi-VN')} ml. Để sẵn một chai nước trên bàn làm việc.`, target: { app: 'meal', view: 'water' } }); }
  // 6) Dự án sắp tới hạn mà còn nhiều việc.
  for (const p of of<Project>(b.goals, 'project')) {
    if (p.data.status !== 'active' || !p.data.deadline) continue;
    const left = p.data.tasks.filter(t => !t.done).length, days = diff(today, p.data.deadline);
    if (days >= 0 && days <= 14 && left >= 3 && left > days / 2) { out.push({ key: `project-${p.id}`, tone: 'warn', title: `Dự án “${p.data.name}” còn ${left} việc, ${days} ngày`, text: 'Chọn một việc nhỏ nhất làm ngay hôm nay, hoặc lùi hạn cho thật với sức mình.', target: { app: 'growth', view: 'projects' } }); break; }
  }
  // 7) Khoá học đang học mà tuần này chưa luyện.
  const idle = courseViews(b.learning ?? [], today).find(c => c.course.status === 'active' && c.total > c.done && c.weekMinutes === 0);
  if (idle) out.push({ key: `course-${idle.id}`, tone: 'info', title: `7 ngày chưa luyện “${idle.course.title}”`, text: `Còn ${idle.total - idle.done} bài. 15 phút hôm nay là đủ giữ nhịp.`, target: { app: 'growth', view: 'courses' } });
  // 8) Người lâu chưa hỏi thăm nhất.
  const late = personViews(b.people ?? [], today).find(p => p.due && p.overdueDays >= 7);
  if (late) out.push({ key: `people-${late.id}`, tone: 'info', title: `Lâu rồi chưa hỏi thăm ${late.person.name}`, text: late.daysSince !== null ? `Đã ${late.daysSince} ngày kể từ lần liên lạc gần nhất. Một tin nhắn ngắn cũng được.` : 'Bạn chưa ghi lần liên lạc nào. Một tin nhắn ngắn cũng được.', target: { app: 'people' } });
  // 9) Màn hình 7 ngày vượt giới hạn.
  const limit = screenLimit(b.quit ?? []), screen = of<{ minutes: number }>(b.quit, 'screen').filter(s => s.day! >= addDays(today, -7) && s.day! < today);
  if (screen.length >= 4) { const a = Math.round(avg(screen.map(s => s.data.minutes))!); if (a > limit) out.push({ key: 'screen-over', tone: 'warn', title: 'Điện thoại đang vượt giới hạn', text: `Trung bình ${Math.floor(a / 60)} giờ ${a % 60} phút mỗi ngày, giới hạn bạn đặt là ${Math.floor(limit / 60)} giờ${limit % 60 ? ` ${limit % 60} phút` : ''}.`, target: { app: 'habits', view: 'screen' } }); }
  // 10) Quỹ dự phòng so với chi tiêu tháng.
  const jars = of<SavingsJar>(b.money, 'jar'), saved = jars.reduce((s, j) => s + j.data.saved, 0);
  const lastMonths = [1, 2, 3].map(i => new Date(Date.UTC(Number(month.slice(0, 4)), Number(month.slice(5, 7)) - 1 - i, 1)).toISOString().slice(0, 7));
  const monthly = lastMonths.map(m => expenses.filter(e => e.day!.startsWith(m)).reduce((s, e) => s + e.data.amount, 0)).filter(x => x > 0);
  if (monthly.length >= 2) { const per = avg(monthly)!, months = saved / per; if (!saved) out.push({ key: 'fund-thin', tone: 'info', title: 'Chưa có quỹ dự phòng', text: `Bạn chi trung bình ${vnd(Math.round(per / 1000) * 1000)} mỗi tháng. Nhiều người đặt mốc quỹ dự phòng 3–6 tháng chi tiêu; mở một hũ nhỏ là bắt đầu được rồi.`, target: { app: 'money', view: 'fund-jars' } });
    else if (months < 3) out.push({ key: 'fund-thin', tone: 'info', title: `Quỹ đang bằng ${String(round1(months)).replace('.', ',')} tháng chi tiêu`, text: `Các hũ đang có ${vnd(saved)}, chi trung bình ${vnd(Math.round(per / 1000) * 1000)} mỗi tháng. Nhiều người đặt mốc quỹ dự phòng 3–6 tháng chi tiêu.`, target: { app: 'money', view: 'fund-jars' } }); }
  // 11) Tập luyện: có lịch mà 10 ngày chưa ghi buổi nào.
  const plans = of(b.health, 'wplan'), logs = of<WorkoutLog>(b.health, 'wlog');
  if (plans.length && !logs.some(l => l.day! >= addDays(today, -10))) out.push({ key: 'workout-idle', tone: 'info', title: '10 ngày chưa ghi buổi tập', text: 'Bắt đầu lại bằng một buổi ngắn 15 phút, ít mà đều thắng nhiều mà bỏ.', target: { app: 'health', view: 'workout' } });
  // 12) Điểm sáng: điểm danh 7 ngày qua cao.
  if (habits.length) {
    const days = Array.from({ length: 7 }, (_, i) => addDays(today, -1 - i)), done = days.reduce((s, d) => s + (checksByDay.get(d) ?? 0), 0), rate = done / (habits.length * 7);
    if (rate >= 0.8) out.push({ key: 'habits-good', tone: 'good', title: `7 ngày qua bạn giữ ${Math.round(rate * 100)}% thói quen`, text: 'Nhịp rất tốt. Giữ nguyên, đừng thêm việc mới vội.', target: { app: 'habits' } });
  }
  // 13) Đầu tuần chưa có lời hứa tuần (chỉ khi đã từng viết, để không làm phiền người chưa dùng).
  const weekday = new Date(today + 'T00:00:00Z').getUTCDay(), monday = mondayOf(today);
  const commits = (b.goals ?? []).filter(i => i.kind === 'commit');
  if ((weekday === 1 || weekday === 2) && commits.length && !commits.some(c => c.id === commitId(monday))) out.push({ key: 'commit-week', tone: 'info', title: 'Viết lời hứa cho tuần này', text: 'Một câu cụ thể, một mảng muốn giữ. Cuối tuần điểm của mảng đó cho biết bạn đã giữ lời chưa.', target: { app: 'progress', view: 'week' } });
  // 14) Kế hoạch mua món lớn chậm hơn nhịp đã đặt từ một tháng tiền góp trở lên.
  for (const v of purchaseViews(b.money ?? [], today)) if (!v.bought && !v.ready && v.behind >= v.p.monthly) { out.push({ key: `bigbuy-${v.id}`, tone: 'info', title: `“${v.p.name}” chậm nhịp ${vnd(v.behind)}`, text: `Theo kế hoạch ${vnd(v.p.monthly)} mỗi tháng, đến nay nên có ${vnd(v.expected)}; bạn đang có ${vnd(v.saved)}. Góp thêm hoặc dời ngày dự kiến cho vừa sức.`, target: { app: 'money', view: 'bigbuy' } }); break; }
  // 16) Thu/chi định kỳ đang chờ xác nhận.
  const waiting = processRecurring(b.money ?? [], today).pending;
  if (waiting.length) out.push({ key: 'recur-confirm', tone: 'info', title: `${waiting.length} khoản định kỳ chờ xác nhận`, text: `${waiting.slice(0, 3).map(w => w.row.r.title).join(', ')} đã tới kỳ. Ghi hoặc bỏ qua để sổ đúng.`, target: { app: 'money', view: 'recurring-auto' } });
  // 17) Dự báo 30 ngày có ngày số dư xuống dưới 0 (chỉ khi đã có số dư tiền mặt, tài khoản).
  const fc = cashForecast(b.money ?? [], today);
  if (fc.hasBalance && fc.firstNegative) out.push({ key: 'cash-negative', tone: 'warn', title: `Dự báo hụt tiền ngày ${Number(fc.firstNegative.slice(8, 10))}/${Number(fc.firstNegative.slice(5, 7))}`, text: `Theo số dư hiện có, mức chi thường ngày và các khoản sắp đến hạn, số dư có thể xuống dưới 0. Xem Lịch tiền để biết khoản nào nặng nhất.`, target: { app: 'money', view: 'cashplan' } });
  // 18) Tháng tới nặng tiền (từ 1,5 lần mức trung bình 12 tháng trở lên).
  const year = moneyYear(b, today);
  if (year.heavyNext) out.push({ key: 'heavy-month', tone: 'info', title: `Tháng ${Number(year.heavyNext.month.slice(5, 7))} nặng tiền: ${vnd(year.heavyNext.total)}`, text: `Cao hơn hẳn mức trung bình ${vnd(year.avg)} mỗi tháng của 12 tháng tới. Để dành dần từ tháng này cho nhẹ.`, target: { app: 'money', view: 'moneyyear' } });
  // 15) Từ thứ Năm, tuần này chưa có khoảng nào cho mình (chỉ khi đã từng ghi).
  const meTimes = (b.mood ?? []).filter(i => i.kind === 'metime');
  if ((weekday === 0 || weekday >= 4) && meTimes.length && !meTimes.some(m => m.day! >= monday)) out.push({ key: 'metime-none', tone: 'info', title: 'Tuần này chưa có khoảng nào cho mình', text: 'Mười phút đi dạo, nghe nhạc hay ngồi yên cũng tính. Ghi lại để thấy tuần mình có chỗ thở.', target: { app: 'mood', view: 'joy' } });
  // Góc Bình Yên: đã đặt mục tiêu tuần mà tới thứ Sáu vẫn chưa được nửa.
  const calm = calmWeek(b.mood ?? [], today);
  if (calm.goal && (weekday === 0 || weekday >= 5) && (calm.pct ?? 0) < 50) out.push({ key: 'calm-week', tone: 'info', title: `Tuần này mới ${calm.minutes}/${calm.goal} phút bình yên`, text: 'Một phiên thở 5 phút hay một phiên Ngủ ngon trước khi ngủ là đủ để nhích lên, không cần bù hết.', target: { app: 'mood', view: 'peace' } });
  // Góc Bình Yên: hôm nay tâm trạng ghi Buồn, Căng, Bực, Cô đơn hoặc năng lượng thấp, mà chưa thử phiên Buông bỏ.
  const heavy = lowMoodToday(b.mood ?? [], today);
  if (heavy.low && !heavy.released) out.push({ key: 'release-low', tone: 'info', title: 'Hôm nay có vẻ hơi nặng lòng', text: 'Thử phiên Buông bỏ vài phút: nghe mưa, viết ra điều đang đè nặng rồi để nó trôi đi. Những gì bạn viết không được lưu lại.', target: { app: 'mood', view: 'peace-release' } });
  // Dọn sâu: phòng đã quá kỳ (chỉ phòng bạn đã lên lịch).
  const dirty = deepCleanViews(b.home ?? [], today).filter(r => r.due && r.daysLeft !== null).sort((x, y) => x.daysLeft! - y.daysLeft!);
  if (dirty.length) out.push({ key: `deepclean-${dirty[0].room}`, tone: 'info', title: `Tới kỳ dọn sâu ${dirty[0].label.toLowerCase()}`, text: dirty[0].daysLeft! < 0 ? `Đã quá ${-dirty[0].daysLeft!} ngày so với lịch ${dirty[0].d!.cycleMonths} tháng một lần. Chia nhỏ: mỗi ngày tick vài việc trong danh sách.` : 'Hôm nay tới kỳ. Chia nhỏ: mỗi ngày tick vài việc trong danh sách.', target: { app: 'homecare', view: 'deepclean' } });
  return out;
}

// ---- Quy tắc tự động ----
export const AUTO_LABELS: Record<typeof AUTO_RULES[number], { title: string; text: string }> = {
  budgetCut: { title: 'Cảnh báo ngân sách', text: 'Nhóm chi dùng từ 80% hạn mức tháng thì nhắc trên Hôm nay.' },
  pantryShopping: { title: 'Đồ hết hạn → Cần mua', text: 'Món trong Tủ lạnh quá hạn hoặc đã dùng hết thì tự thêm vào Cần mua gì.' },
  billNotice: { title: 'Hoá đơn sắp đến hạn', text: 'Hoá đơn còn 3 ngày mà chưa trả thì nhắc kèm số tiền.' },
  streakRescue: { title: 'Cứu chuỗi thói quen', text: 'Thói quen 2 ngày chưa điểm danh thì nhắc làm một phiên nhỏ.' },
};
export const AUTO_DEFAULT: AutoState = { rules: { budgetCut: true, pantryShopping: false, billNotice: false, streakRescue: true }, log: [], hidden: false };
export const autoStateOf = (items: readonly LifeItem[] | undefined): AutoState => ((items ?? []).find(i => i.id === 'ar-state')?.data as unknown as AutoState | undefined) ?? AUTO_DEFAULT;
export const autoChange = (state: AutoState): LifeChange => ({ id: 'ar-state', kind: 'auto', day: null, data: state as unknown as Record<string, unknown> });
type PantryItem = { id: string; title: string; expiry: string; used: boolean };
type ShopItem = { title: string; bought: boolean; deletedAt?: number };
export type AutoNotice = { rule: typeof AUTO_RULES[number]; key: string; message: string; target: { app: string; view?: string } | null };
// What the enabled rules see today. `add` lists pantry items to put on the shopping list.
export function runRules(b: CoachBooks, state: AutoState, pantry: readonly PantryItem[], shopping: readonly ShopItem[], today: string) {
  const notices: AutoNotice[] = [], add: string[] = [];
  const month = today.slice(0, 7);
  if (state.rules.budgetCut) {
    const expenses = of<Expense>(b.money, 'expense').filter(e => e.day!.startsWith(month));
    const worst = of<CategoryBudget>(b.money, 'budget').map(x => ({ cat: x.data.category, limit: x.data.limit, spent: expenses.filter(e => e.data.category === x.data.category).reduce((s, e) => s + e.data.amount, 0) })).filter(x => x.limit > 0 && x.spent >= x.limit * 0.8).sort((a, c) => c.spent / c.limit - a.spent / a.limit)[0];
    if (worst) { const over = worst.spent >= worst.limit; notices.push({ rule: 'budgetCut', key: `budgetCut|${month}|${worst.cat}|${over ? 'over' : 'near'}`, message: over ? `“${worst.cat}” đã vượt ngân sách: ${vnd(worst.spent)} / ${vnd(worst.limit)}. Tạm dừng khoản không cần thiết ở nhóm này tới cuối tháng.` : `“${worst.cat}” đã dùng ${Math.round(worst.spent / worst.limit * 100)}% ngân sách tháng, còn ${vnd(worst.limit - worst.spent)}.`, target: { app: 'money', view: 'ledger-budget' } }); }
  }
  if (state.rules.pantryShopping) {
    const pending = new Set(shopping.filter(s => !s.bought && !s.deletedAt).map(s => s.title.trim().toLowerCase()));
    const logged = new Set(state.log.map(e => e.key));
    for (const p of pantry) {
      const reason = p.used ? 'used' : p.expiry && p.expiry < today ? 'expired' : null;
      if (!reason || pending.has(p.title.trim().toLowerCase()) || logged.has(`pantryShopping|${p.id}|${reason}`)) continue;
      add.push(p.title); pending.add(p.title.trim().toLowerCase());
      notices.push({ rule: 'pantryShopping', key: `pantryShopping|${p.id}|${reason}`, message: `Đã thêm “${p.title}” vào Cần mua vì ${reason === 'used' ? 'đã dùng hết' : `quá hạn từ ${short(p.expiry)}`}.`, target: { app: 'shopping' } });
    }
  }
  if (state.rules.billNotice) {
    for (const bill of billViews(b.money ?? [], today, month)) if (!bill.payment && bill.due.daysLeft <= 3) notices.push({ rule: 'billNotice', key: `billNotice|${month}|${bill.id}`, message: `Hoá đơn “${bill.bill.name}” ${vnd(bill.bill.amount)} ${bill.due.daysLeft < 0 ? `đã quá hạn ${-bill.due.daysLeft} ngày` : bill.due.daysLeft === 0 ? 'đến hạn hôm nay' : `còn ${bill.due.daysLeft} ngày`}.`, target: { app: 'money', view: 'bill' } });
  }
  if (state.rules.streakRescue) {
    const habits = of<Habit>(b.habits, 'habit'), checks = of<{ habitId: string }>(b.habits, 'check');
    const stale = habits.filter(h => { const last = checks.filter(c => c.data.habitId === h.id).map(c => c.day!).sort().at(-1); return last && diff(last, today) >= 2; });
    if (stale.length) notices.push({ rule: 'streakRescue', key: `streakRescue|${today}|${stale.map(h => h.id).join(',')}`, message: `${stale.length} thói quen đã 2 ngày chưa điểm danh: ${stale.slice(0, 3).map(h => h.data.name).join(', ')}${stale.length > 3 ? '…' : ''}. Làm một phiên nhỏ để giữ nhịp.`, target: { app: 'habits' } });
  }
  return { notices, add };
}
// New log entries first, at most 40, each key once.
export function withLog(state: AutoState, notices: readonly AutoNotice[], today: string): AutoState | null {
  const seen = new Set(state.log.map(e => e.key));
  const fresh: AutoLogEntry[] = notices.filter(n => !seen.has(n.key)).map(n => ({ rule: n.rule, key: n.key.slice(0, 160), date: today, message: n.message.slice(0, 400) }));
  return fresh.length ? { ...state, log: [...fresh, ...state.log].slice(0, 40) } : null;
}

// ---- Thư của Cò ----
const periodBooks = (b: CoachBooks, from: string, to: string) => {
  const inP = (d: string | null | undefined) => !!d && d >= from && d <= to;
  const habits = of<Habit>(b.habits, 'habit'), checks = of<{ habitId: string }>(b.habits, 'check').filter(c => inP(c.day));
  const expenses = of<Expense>(b.money, 'expense').filter(e => inP(e.day)), incomes = of<Income>(b.money, 'income').filter(e => inP(e.day));
  const water = (b.water ?? []).filter(w => inP(w.day)), sleeps = of<SleepLog>(b.health, 'sleep').filter(s => inP(s.day)).map(s => sleepMinutes(s.data)).filter((m): m is number => m !== null);
  const workouts = of<WorkoutLog>(b.health, 'wlog').filter(w => inP(w.day)), moods = of(b.mood, 'entry').filter(m => inP(m.day));
  return { inP, habits, checks, expenses, incomes, water, sleeps, workouts, moods };
};
export function composeLetter(b: CoachBooks, kind: 'week' | 'month', from: string, to: string, today: string): { id: string; letter: CoachLetter } | null {
  const p = periodBooks(b, from, to);
  // Phiên Bình Yên cũng tính là hoạt động: tuần chỉ có phiên Bình Yên vẫn có thư.
  if (p.checks.length + p.expenses.length + p.incomes.length + p.water.length + p.sleeps.length + p.workouts.length + p.moods.length + calmCount(b.mood, from, to) === 0) return null;
  const days = diff(from, to) + 1, word = kind === 'week' ? 'tuần' : 'tháng';
  const label = kind === 'week' ? `Tuần ${short(from)} – ${short(to)}` : `Tháng ${Number(from.slice(5, 7))}/${from.slice(0, 4)}`;
  // Điểm: tuần lấy Điểm Tự Lập của tuần; tháng lấy trung bình các tuần bắt đầu trong tháng.
  const weeks: string[] = [];
  for (let m = mondayOf(from); m <= to; m = addDays(m, 7)) if (kind === 'week' || m >= from) weeks.push(m);
  const scored = weeks.map(w => scoreWeek(b, w, today));
  const totals = scored.map(s => s.total).filter((t): t is number => t !== null);
  const score = totals.length ? Math.round(avg(totals)!) : null;
  const areaAvg = AREAS.map(a => ({ label: a.label, score: avg(scored.map(s => s.areas.find(x => x.key === a.key)?.score).filter((v): v is number => typeof v === 'number')) })).filter((a): a is { label: string; score: number } => a.score !== null);
  const strongest = [...areaAvg].sort((a, c) => c.score - a.score)[0], weakest = [...areaAvg].sort((a, c) => a.score - c.score)[0];
  const paras: string[] = [];
  paras.push(`Chào bạn, Cò đây. Một ${word} nữa vừa khép lại (${label.toLowerCase()}), Cò ngồi xem lại sổ của bạn và viết vài dòng.` + (score !== null ? ` Điểm Tự Lập ${word} này là ${score}/100${strongest && strongest.score > 0 ? `, mảng sáng nhất là ${strongest.label.toLowerCase()} (${Math.round(strongest.score)} điểm)` : ''}. Con số chỉ để nhìn nhịp sống, không phải để chấm con người bạn.` : ' Kỳ này dữ liệu còn thưa nên Cò chưa chấm điểm, nhưng bạn vẫn ghi chép, thế là quý rồi.'));
  if (p.habits.length) {
    const byDay = new Map<string, Set<string>>();
    for (const c of p.checks) { const s = byDay.get(c.day!) ?? new Set(); s.add(c.data.habitId); byDay.set(c.day!, s); }
    const perfect = [...byDay.values()].filter(s => s.size >= p.habits.length).length;
    paras.push(p.checks.length ? `Về thói quen: ${p.checks.length} lượt điểm danh trong ${days} ngày${perfect ? `, có ${perfect} ngày làm đủ mọi thói quen` : ''}. ${perfect >= days / 2 ? 'Nhịp này rất đáng tự hào.' : 'Ngày nào bận, làm phiên bản 2 phút cũng tính nhé.'}` : `Về thói quen: ${word} này chưa có lượt điểm danh nào. Không sao, bắt đầu lại từ một thói quen nhỏ nhất là được.`);
  }
  if (p.expenses.length || p.incomes.length) {
    const spent = p.expenses.reduce((s, e) => s + e.data.amount, 0), income = p.incomes.reduce((s, e) => s + e.data.amount, 0);
    const cats = new Map<string, number>(); for (const e of p.expenses) cats.set(e.data.category, (cats.get(e.data.category) ?? 0) + e.data.amount);
    const top = [...cats].sort((a, c) => c[1] - a[1])[0];
    paras.push(`Về tiền: bạn chi ${vnd(spent)}${income ? ` và thu ${vnd(income)}` : ''}${top ? `, nhiều nhất cho ${top[0].toLowerCase()} (${vnd(top[1])})` : ''}. ${income && spent <= income ? 'Chi trong mức thu, giữ được như vậy là vững.' : 'Biết tiền đi đâu đã là một nửa chặng đường.'}`);
  }
  const bodyBits: string[] = [];
  if (p.water.length) { const byDay = new Map<string, number>(); for (const w of p.water) byDay.set(w.day, (byDay.get(w.day) ?? 0) + w.ml); bodyBits.push(`uống trung bình ${Math.round(avg([...byDay.values()])!).toLocaleString('vi-VN')} ml nước mỗi ngày đã ghi`); }
  if (p.sleeps.length) { const a = avg(p.sleeps)!; bodyBits.push(`ngủ trung bình ${Math.floor(a / 60)} giờ ${Math.round(a % 60)} phút`); }
  if (p.workouts.length) bodyBits.push(`tập ${p.workouts.length} buổi, ${p.workouts.reduce((s, w) => s + w.data.minutes, 0)} phút`);
  if (bodyBits.length) paras.push(`Về cơ thể: bạn ${bodyBits.join(', ')}.`);
  if (kind === 'week') { const line = commitLine(b, from, today); if (line) paras.push(line); }
  if (weakest && strongest && weakest.label !== strongest.label && weakest.score < 60) paras.push(`${kind === 'week' ? 'Tuần tới' : 'Tháng tới'}, nếu chỉ chọn một việc, Cò gợi ý chăm thêm mảng ${weakest.label.toLowerCase()}: ${AREAS.find(a => a.label === weakest.label)!.tip.charAt(0).toLowerCase() + AREAS.find(a => a.label === weakest.label)!.tip.slice(1)}`);
  if (kind === 'week') { const calm = calmLetterParagraph(b.mood, from, to); if (calm) paras.push(calm); }
  paras.push('Cò vẫn ở đây. Hẹn bạn ở lá thư sau.');
  const id = kind === 'week' ? `cl-week-${from.replace(/-/g, '')}` : `cl-month-${from.slice(0, 7).replace('-', '')}`;
  return { id, letter: { kind, periodLabel: label, periodEnd: to, title: kind === 'week' ? `Thư tuần ${short(from)} – ${short(to)}` : `Thư tháng ${Number(from.slice(5, 7))}/${from.slice(0, 4)}`, body: paras.join('\n\n'), score, createdDate: today, read: false } };
}
// Letters still to write: the last 4 ended weeks and the last 2 ended months that have data.
export function missingLetters(b: CoachBooks, today: string): LifeChange[] {
  const have = new Set((b.coach ?? []).filter(i => i.kind === 'letter').map(i => i.id)), out: LifeChange[] = [];
  const monday = mondayOf(today);
  for (let i = 1; i <= 4; i++) { const from = addDays(monday, -7 * i), id = `cl-week-${from.replace(/-/g, '')}`; if (have.has(id)) continue; const l = composeLetter(b, 'week', from, addDays(from, 6), today); if (l) out.push({ id: l.id, kind: 'letter', day: null, data: l.letter as unknown as Record<string, unknown> }); }
  for (let i = 1; i <= 2; i++) {
    const start = new Date(Date.UTC(Number(today.slice(0, 4)), Number(today.slice(5, 7)) - 1 - i, 1)).toISOString().slice(0, 10);
    const end = addDays(new Date(Date.UTC(Number(today.slice(0, 4)), Number(today.slice(5, 7)) - i, 1)).toISOString().slice(0, 10), -1);
    const id = `cl-month-${start.slice(0, 7).replace('-', '')}`;
    if (have.has(id)) continue;
    const l = composeLetter(b, 'month', start, end, today); if (l) out.push({ id: l.id, kind: 'letter', day: null, data: l.letter as unknown as Record<string, unknown> });
  }
  return out;
}
export const letterViews = (items: readonly LifeItem[] | undefined) => of<CoachLetter>(items, 'letter').sort((a, c) => c.data.periodEnd.localeCompare(a.data.periodEnd) || a.data.kind.localeCompare(c.data.kind));
export const letterReadChange = (row: Row<CoachLetter>): LifeChange => ({ id: row.id, kind: 'letter', day: null, data: { ...row.data, read: true } as unknown as Record<string, unknown> });

// ---- Thử thách theo tuần ----
export const WEEKLY_TARGET = 70;
export const WEEKLY_DEFS: Record<AreaKey, { title: string; text: string }> = {
  habits: { title: 'Tuần giữ nhịp thói quen', text: 'Điểm danh thói quen đều mỗi ngày, làm phiên bản nhỏ nhất cũng tính.' },
  money: { title: 'Tuần chi tiêu trong nhịp', text: 'Ghi mọi khoản chi và giữ các nhóm chi trong ngân sách suốt tuần.' },
  home: { title: 'Tuần nhà cửa gọn gàng', text: 'Làm việc nhà ngay khi đến hạn, đừng để dồn sang tuần sau.' },
  health: { title: 'Tuần chăm cơ thể', text: 'Uống đủ nước, ngủ đủ giấc, uống thuốc đúng buổi nếu có.' },
  learning: { title: 'Tuần học đều tay', text: 'Đọc hoặc học khoảng 20 phút mỗi ngày và ghi lại số phút.' },
};
export const weeklyId = (monday: string) => `wc-${monday.replace(/-/g, '')}`;
export const weeklyChange = (monday: string, c: WeeklyChallenge): LifeChange => ({ id: weeklyId(monday), kind: 'weekly', day: null, data: c as unknown as Record<string, unknown> });
// This week's challenge: the stored one, or a suggestion from the weakest area (last week first).
export function weeklyView(b: CoachBooks, today: string) {
  const monday = mondayOf(today), stored = of<WeeklyChallenge>(b.goals, 'weekly');
  const current = stored.find(r => r.id === weeklyId(monday))?.data ?? null;
  let suggestion: WeeklyChallenge | null = current;
  if (!suggestion) {
    const last = scoreWeek(b, addDays(monday, -7), today), now = scoreWeek(b, monday, today);
    const pick = (w: typeof last) => w.areas.filter(a => a.score !== null).sort((a, c) => a.score! - c.score!)[0] ?? null;
    const fromLast = pick(last), fromNow = fromLast ? null : pick(now);
    const area = (fromLast ?? fromNow)?.key ?? null;
    suggestion = area ? { area, status: 'suggested', basedOn: fromLast ? 'last' : 'current' } : null;
  }
  const score = suggestion ? scoreWeek(b, monday, today).areas.find(a => a.key === suggestion!.area)?.score ?? null : null;
  const history = stored.filter(r => r.id < weeklyId(monday) && r.data.status === 'accepted').map(r => {
    const start = `${r.id.slice(3, 7)}-${r.id.slice(7, 9)}-${r.id.slice(9, 11)}`, final = scoreWeek(b, start, today).areas.find(a => a.key === r.data.area)?.score ?? null;
    return { monday: start, area: r.data.area, final, completed: final !== null && final >= WEEKLY_TARGET };
  }).sort((a, c) => c.monday.localeCompare(a.monday));
  return { monday, daysLeft: diff(today, addDays(monday, 6)), challenge: suggestion, stored: !!current, score, done: suggestion?.status === 'accepted' && score !== null && score >= WEEKLY_TARGET, history: history.slice(0, 6), completedCount: history.filter(h => h.completed).length + (suggestion?.status === 'accepted' && score !== null && score >= WEEKLY_TARGET ? 1 : 0) };
}
