// Giai đoạn 10.1 · Tiền hằng ngày: ngân sách tháng và tuần, phong bì, đề xuất ngân sách tháng sau,
// các báo cáo trong Sổ chi tiêu, chi theo cảm xúc, danh sách chờ mua và rò rỉ tiền.
// Ported from the package's getWeeklyBudget, listEnvelopes, getBudgetProposal, getDailyLivingCost,
// getPeriodComparison, getWeekdaySpending, getPaymentMethodReport, getEmotionSpendingReport,
// getIncomeYearReport, getMoneyLeaks, getMonthlyReport and the wishlist actions. Everything is
// computed from the money book on the device; nothing here writes unless a change is returned.
import { EXPENSE_CATEGORIES, EXPENSE_EMOTIONS, INCOME_SOURCES, PAYMENT_METHODS, type Bill, type BillPayment, type CategoryBudget, type Debt, type Expense, type Income, type LifeChange, type LifeItem, type MonthBudget, type SavingsJar, type Subscription, type Wish } from './life-spaces.ts';
import { EMOTION_LABELS, METHOD_LABELS, budgetChange, expenseChange, shiftMonth, stripVi, vnd } from './ledger.ts';

type Row<T> = { id: string; day: string | null; data: T };
type Category = Expense['category'];
const of = <T>(items: readonly LifeItem[], kind: string): Row<T>[] => items.filter(item => item.kind === kind).map(item => ({ id: item.id, day: item.day, data: item.data as unknown as T }));
const utc = (day: string) => Date.parse(day + 'T00:00:00Z');
const pad = (n: number) => String(n).padStart(2, '0');
export const addDays = (day: string, step: number) => new Date(utc(day) + step * 86_400_000).toISOString().slice(0, 10);
export const dayDiff = (from: string, to: string) => Math.round((utc(to) - utc(from)) / 86_400_000);
export const daysInMonth = (month: string) => new Date(Date.UTC(Number(month.slice(0, 4)), Number(month.slice(5, 7)), 0)).getUTCDate();
const lastDayOf = (month: string) => `${month}-${pad(daysInMonth(month))}`;
// 0 = thứ hai … 6 = chủ nhật.
export const weekdayOf = (day: string) => (new Date(utc(day)).getUTCDay() + 6) % 7;
export const WEEKDAYS = ['Thứ hai', 'Thứ ba', 'Thứ tư', 'Thứ năm', 'Thứ sáu', 'Thứ bảy', 'Chủ nhật'] as const;
const share = (part: number, whole: number) => whole ? Math.round(part / whole * 1000) / 10 : 0;
const change = (now: number, before: number) => before ? Math.round((now - before) / before * 1000) / 10 : null;
const total = (rows: readonly Row<{ amount: number }>[]) => rows.reduce((s, r) => s + r.data.amount, 0);
const expenses = (items: readonly LifeItem[]) => of<Expense>(items, 'expense');
const inMonth = (items: readonly LifeItem[], month: string) => expenses(items).filter(e => e.day!.startsWith(month));
const between = (items: readonly LifeItem[], from: string, to: string) => expenses(items).filter(e => e.day! >= from && e.day! <= to);
export const monthName = (month: string) => `tháng ${Number(month.slice(5, 7))}`;
export const shortDay = (day: string) => `${Number(day.slice(8, 10))}/${Number(day.slice(5, 7))}`;
export const pctText = (n: number) => String(Math.round(n * 10) / 10).replace('.', ',') + '%';
// Phần chia theo ngày làm tròn tới 1.000 đ cho dễ đọc.
const k = (n: number) => Math.round(n / 1000) * 1000;
const kDown = (n: number) => Math.floor(n / 1000) * 1000;
const rid = (prefix: string) => prefix + Array.from(crypto.getRandomValues(new Uint8Array(14)), b => (b % 36).toString(36)).join('');

// ---------- Ngân sách tổng tháng ----------
export const MONTH_BUDGET = 'mbudget';
export const monthBudget = (items: readonly LifeItem[]) => (items.find(item => item.id === MONTH_BUDGET && item.kind === 'mbudget')?.data as unknown as MonthBudget | undefined)?.limit ?? null;
export const monthBudgetChange = (limit: number | null): LifeChange => limit === null ? { id: MONTH_BUDGET, deleted: true } : { id: MONTH_BUDGET, kind: 'mbudget', day: null, data: { limit } };
export type BudgetTone = 'ok' | 'low' | 'over';
const toneOf = (spent: number, limit: number): BudgetTone => spent > limit ? 'over' : spent >= limit * 0.8 ? 'low' : 'ok';
export function monthBudgetView(items: readonly LifeItem[], today: string) {
  const limit = monthBudget(items);
  if (limit === null) return null;
  const month = today.slice(0, 7), spent = total(inMonth(items, month)), remaining = limit - spent;
  const daysLeft = daysInMonth(month) - Number(today.slice(8, 10)) + 1;
  return { month, limit, spent, remaining, pct: Math.round(spent / limit * 100), tone: toneOf(spent, limit), daysLeft, perDay: remaining > 0 ? kDown(remaining / daysLeft) : 0 };
}

// ---------- Ngân sách tuần: phần của tuần này trong ngân sách tháng ----------
export type Pace = 'over' | 'ahead' | 'onpace' | 'behind';
export const PACE_LABELS: Record<Pace, string> = { over: 'Đã vượt phần của tuần', ahead: 'Đang chi nhanh hơn nhịp', onpace: 'Đúng nhịp', behind: 'Chậm hơn nhịp' };
function paceOf(spent: number, allocation: number, expected: number): Pace {
  if (spent > allocation) return 'over';
  const gap = spent - expected, slack = Math.max(allocation * 0.05, 10_000);
  return Math.abs(gap) <= slack ? 'onpace' : gap > 0 ? 'ahead' : 'behind';
}
// Tuần thứ hai → chủ nhật chứa hôm nay, chỉ phần ngày nằm trong tháng này (tuần vắt qua tháng thì
// mỗi tháng nhận phần của mình): phần của tuần = ngân sách tháng × số ngày đó / số ngày của tháng.
export function weeklyBudget(items: readonly LifeItem[], today: string) {
  const month = today.slice(0, 7), dim = daysInMonth(month), limit = monthBudget(items), limits = of<CategoryBudget>(items, 'budget');
  if (limit === null && !limits.length) return null;
  const monday = addDays(today, -weekdayOf(today)), sunday = addDays(monday, 6);
  const from = monday < `${month}-01` ? `${month}-01` : monday, to = sunday > lastDayOf(month) ? lastDayOf(month) : sunday;
  const weekDays = dayDiff(from, to) + 1, passed = dayDiff(from, today) + 1, daysLeft = weekDays - passed + 1, part = weekDays / dim;
  const rows = between(items, from, today), spent = total(rows);
  const line = (budget: number, used: number) => {
    const allocation = k(budget * part), expected = k(allocation * passed / weekDays), remaining = allocation - used;
    return { allocation, spent: used, expected, remaining, perDay: remaining > 0 ? kDown(remaining / daysLeft) : 0, pace: paceOf(used, allocation, expected) };
  };
  const categories = limits.map(b => ({ category: b.data.category, ...line(b.data.limit, total(rows.filter(r => r.data.category === b.data.category))) }))
    .sort((a, b) => b.spent / Math.max(1, b.allocation) - a.spent / Math.max(1, a.allocation));
  return { from, to, weekDays, passed, daysLeft, total: limit === null ? null : line(limit, spent), spent, categories };
}

// ---------- Phong bì: hạn mức từng danh mục nhìn như tiền nạp đầu tháng ----------
// Số dư tính theo tháng: sang tháng mới mỗi phong bì tự đầy lại theo hạn mức, không cộng dồn phần dư.
export function envelopes(items: readonly LifeItem[], month: string) {
  const rows = inMonth(items, month);
  const list = of<CategoryBudget>(items, 'budget').map(b => {
    const spent = total(rows.filter(r => r.data.category === b.data.category)), balance = b.data.limit - spent;
    return { category: b.data.category, amount: b.data.limit, spent, balance, pctUsed: Math.round(spent / b.data.limit * 100), tone: toneOf(spent, b.data.limit) };
  }).sort((a, b) => EXPENSE_CATEGORIES.indexOf(a.category) - EXPENSE_CATEGORIES.indexOf(b.category));
  return { list, funded: list.reduce((s, e) => s + e.amount, 0), left: list.reduce((s, e) => s + Math.max(0, e.balance), 0), low: list.filter(e => e.tone === 'low').length, over: list.filter(e => e.tone === 'over').length };
}

// ---------- Đề xuất ngân sách tháng sau ----------
// Dựa trên 3 tháng trọn gần nhất trước tháng này. Đề xuất = trung bình 3 tháng, làm tròn lên bội số
// 10.000đ; chỉ đề xuất khi danh mục có chi ở ít nhất 2 trong 3 tháng.
export function budgetProposal(items: readonly LifeItem[], today: string) {
  const month = today.slice(0, 7), months = [3, 2, 1].map(i => shiftMonth(month, -i)), target = shiftMonth(month, 1);
  const rows = expenses(items).filter(e => months.includes(e.day!.slice(0, 7)));
  const limits = new Map(of<CategoryBudget>(items, 'budget').map(b => [b.data.category, b.data.limit]));
  const lines = EXPENSE_CATEGORIES.filter(c => limits.has(c) || rows.some(r => r.data.category === c)).map(category => {
    const mine = rows.filter(r => r.data.category === category), spent = total(mine), withData = new Set(mine.map(r => r.day!.slice(0, 7))).size;
    const average = Math.round(spent / 3), enough = withData >= 2 && spent > 0;
    const proposed = enough ? Math.max(10_000, Math.ceil(average / 10_000) * 10_000) : null, current = limits.get(category) ?? null;
    const reason = enough ? '' : withData === 0 ? 'Ba tháng trước chưa có khoản chi nào ở mục này, giữ nguyên hạn mức.' : 'Mới có chi ở 1 trong 3 tháng, chưa đủ để đề xuất.';
    return { category, spent, withData, average, proposed, current, diff: proposed !== null && current !== null ? proposed - current : null, reason };
  });
  return { target, months, lines, ready: lines.filter(l => l.proposed !== null && l.proposed !== l.current) };
}
export const proposalChanges = (lines: readonly { category: Category; proposed: number | null }[]) => lines.filter(l => l.proposed !== null).map(l => budgetChange(l.category, l.proposed!));

// ---------- Chi phí một ngày sống ----------
// Cố định = hoá đơn định kỳ của tháng (số thực trả nếu đã trả, chưa trả thì số dự kiến), chia đều cho
// số ngày của tháng. Linh hoạt = mọi khoản chi khác đã ghi (trừ khoản chi do trả hoá đơn tự ghi để không
// tính hai lần), chia cho số ngày đã qua của tháng.
export function dailyLiving(items: readonly LifeItem[], month: string, today: string) {
  const current = today.slice(0, 7), dim = daysInMonth(month);
  const elapsed = month === current ? Number(today.slice(8, 10)) : month < current ? dim : 0;
  if (!elapsed) return null;
  const pays = of<BillPayment>(items, 'billpay'), paid = new Map(pays.filter(p => p.data.month === month).map(p => [p.data.billId, p.data.amount]));
  const billExpense = billExpenseIds(items);
  const fixed = of<Bill>(items, 'bill').reduce((s, b) => s + (paid.get(b.id) ?? b.data.amount), 0);
  const flexible = total(inMonth(items, month).filter(e => !billExpense.has(e.id)));
  const fixedDaily = k(fixed / dim), flexibleDaily = k(flexible / elapsed);
  return { month, fixed, flexible, fixedDaily, flexibleDaily, daily: fixedDaily + flexibleDaily, partial: month === current, hasData: flexible > 0 };
}
export function dailyLivingView(items: readonly LifeItem[], month: string, today: string) {
  const now = dailyLiving(items, month, today);
  if (!now?.hasData) return null;
  const prev = dailyLiving(items, shiftMonth(month, -1), today), three = [1, 2, 3].map(i => dailyLiving(items, shiftMonth(month, -i), today)).filter(x => !!x?.hasData);
  const average3 = three.length ? k(three.reduce((s, x) => s + x!.daily, 0) / three.length) : null;
  return { ...now, prev: prev?.hasData ? prev.daily : null, prevDiff: prev?.hasData ? now.daily - prev.daily : null, prevPct: prev?.hasData ? change(now.daily, prev.daily) : null, average3, months3: three.length };
}

// ---------- So sánh cùng kỳ: từ đầu tháng tới hôm nay so với cùng khoảng ngày tháng trước ----------
export function periodCompare(items: readonly LifeItem[], today: string) {
  const month = today.slice(0, 7), prev = shiftMonth(month, -1), cut = Math.min(Number(today.slice(8, 10)), daysInMonth(prev));
  const prevTo = `${prev}-${pad(cut)}`, nowRows = between(items, `${month}-01`, today), prevRows = between(items, `${prev}-01`, prevTo);
  const now = total(nowRows), before = total(prevRows);
  const categories = EXPENSE_CATEGORIES.map(category => {
    const a = nowRows.filter(r => r.data.category === category), b = prevRows.filter(r => r.data.category === category);
    return { category, now: total(a), prev: total(b), delta: total(a) - total(b), biggest: Math.max(0, ...a.map(r => r.data.amount)), count: a.length };
  }).filter(c => c.now || c.prev).sort((a, b) => b.delta - a.delta);
  const riser = categories.find(c => c.delta > 0) ?? null;
  let note = '';
  if (!now && !before) note = '';
  else if (!before) note = `Cùng kỳ ${monthName(prev)} chưa có khoản chi để so.`;
  else if (now > before && riser) note = riser.biggest >= riser.delta * 0.6
    ? `Tăng chủ yếu ở ${riser.category.toLowerCase()}, phần lớn do một khoản ${vnd(riser.biggest)}. Nếu đó là khoản một lần thì nhịp chi thường ngày vẫn ổn.`
    : `Tăng chủ yếu ở ${riser.category.toLowerCase()}: ${riser.count} khoản nhỏ cộng lại. Đây là chi lặp lại, đáng xem lại trước khi hết tháng.`;
  else if (now < before) note = `Bạn đang chi ít hơn cùng kỳ ${vnd(before - now)}. Giữ nhịp này tới cuối tháng nhé.`;
  else note = 'Bằng đúng cùng kỳ tháng trước.';
  return { month, prev, cutDay: cut, now, before, diff: now - before, diffPct: change(now, before), categories: categories.slice(0, 5), riser, note };
}

// ---------- Chi theo thứ trong tuần (từ đầu tháng của 2 tháng trước tới hôm nay) ----------
// Hoá đơn định kỳ (khoản chi tự ghi khi trả hoá đơn) không tính: chúng rơi vào ngày đến hạn, không phải thói quen chi.
export const billExpenseIds = (items: readonly LifeItem[]) => new Set(of<BillPayment>(items, 'billpay').map(p => p.data.expenseId).filter((id): id is string => !!id));
export function weekdaySpending(items: readonly LifeItem[], today: string) {
  const bills = billExpenseIds(items), from = `${shiftMonth(today.slice(0, 7), -2)}-01`, rows = between(items, from, today).filter(e => !bills.has(e.id));
  const occurrences = [0, 0, 0, 0, 0, 0, 0];
  for (let day = from; day <= today; day = addDays(day, 1)) occurrences[weekdayOf(day)]! += 1;
  const days = WEEKDAYS.map((label, i) => {
    const mine = rows.filter(r => weekdayOf(r.day!) === i), sum = total(mine);
    return { label, index: i, total: sum, count: mine.length, occurrences: occurrences[i]!, average: occurrences[i] ? Math.round(sum / occurrences[i]!) : 0 };
  });
  const top = rows.length ? [...days].sort((a, b) => b.average - a.average)[0]! : null;
  const note = !top ? '' : top.index >= 5
    ? `Cuối tuần là lúc chi nhiều nhất (${top.label.toLowerCase()} trung bình ${vnd(top.average)}). Thử đặt sẵn một mức chi cho thứ bảy, chủ nhật.`
    : `${top.label} chi nhiều nhất, trung bình ${vnd(top.average)}. Mang cơm theo hoặc gom mua sắm vào một ngày cố định có thể giúp.`;
  return { from, days, top, count: rows.length, ready: rows.length >= 5, note, max: Math.max(1, ...days.map(d => d.average)) };
}

// ---------- Theo cách trả, có so tháng trước ----------
export type MethodKey = typeof PAYMENT_METHODS[number] | 'none';
export const methodLabel = (key: MethodKey) => key === 'none' ? 'Chưa ghi cách trả' : METHOD_LABELS[key];
// Tháng đang chạy thì so với cùng khoảng ngày của tháng trước, tháng đã qua thì so cả tháng.
export function methodReport(items: readonly LifeItem[], month: string, today: string) {
  const prevMonth = shiftMonth(month, -1), current = month === today.slice(0, 7), cut = current ? Math.min(Number(today.slice(8, 10)), daysInMonth(prevMonth)) : daysInMonth(prevMonth);
  const now = inMonth(items, month), prev = between(items, `${prevMonth}-01`, `${prevMonth}-${pad(cut)}`), all = total(now);
  const keyOf = (e: Row<Expense>): MethodKey => e.data.method ?? 'none';
  const rows = ([...PAYMENT_METHODS, 'none'] as MethodKey[]).map(key => {
    const a = now.filter(e => keyOf(e) === key), b = prev.filter(e => keyOf(e) === key), sum = total(a), before = total(b);
    return { key, label: methodLabel(key), total: sum, count: a.length, pct: share(sum, all), prevTotal: before, prevCount: b.length, diff: sum - before, diffPct: change(sum, before) };
  }).filter(r => r.total > 0 || r.prevTotal > 0);
  return { month, prevMonth, samePeriod: current, cutDay: cut, total: all, prevTotal: total(prev), rows, taggedPct: share(total(now.filter(e => e.data.method)), all) };
}

// ---------- Chi theo cảm xúc ----------
export const NEGATIVE_EMOTIONS = ['buon', 'cang-thang', 'buon-chan'] as const;
type Emotion = typeof EXPENSE_EMOTIONS[number];
const negative = (e: Expense['emotion']) => !!e && (NEGATIVE_EMOTIONS as readonly string[]).includes(e);
function emotionBlock(rows: readonly Row<Expense>[]) {
  const tagged = rows.filter(r => r.data.emotion), taggedTotal = total(tagged);
  const list = EXPENSE_EMOTIONS.map(emotion => {
    const mine = tagged.filter(r => r.data.emotion === emotion), sum = total(mine);
    return { emotion, label: EMOTION_LABELS[emotion], total: sum, count: mine.length, average: mine.length ? Math.round(sum / mine.length) : 0, pct: share(sum, taggedTotal) };
  }).filter(e => e.count > 0).sort((a, b) => b.total - a.total);
  const neg = tagged.filter(r => negative(r.data.emotion)), calm = tagged.filter(r => r.data.emotion === 'binh-thuong');
  return {
    list, taggedTotal, taggedCount: tagged.length, untaggedTotal: total(rows) - taggedTotal, untaggedCount: rows.length - tagged.length,
    negativeTotal: total(neg), negativePct: share(total(neg), taggedTotal), top: (list[0]?.emotion ?? null) as Emotion | null,
    negativeAverage: neg.length ? Math.round(total(neg) / neg.length) : null, calmAverage: calm.length ? Math.round(total(calm) / calm.length) : null,
  };
}
export function emotionReport(items: readonly LifeItem[], month: string) {
  const from = shiftMonth(month, -2), rows3 = expenses(items).filter(e => e.day!.slice(0, 7) >= from && e.day!.slice(0, 7) <= month);
  const now = emotionBlock(inMonth(items, month)), three = emotionBlock(rows3);
  const notes: string[] = [];
  if (now.top) notes.push(`Tháng này bạn chi nhiều nhất lúc “${EMOTION_LABELS[now.top].toLowerCase()}”.`);
  if (now.negativeTotal) notes.push(`Chi lúc buồn, căng thẳng hoặc chán chiếm ${pctText(now.negativePct)} số đã gắn cảm xúc.`);
  if (now.negativeAverage !== null && now.calmAverage !== null && now.negativeAverage > now.calmAverage * 1.2) notes.push(`Mỗi khoản lúc tâm trạng xuống trung bình ${vnd(now.negativeAverage)}, lúc bình thường ${vnd(now.calmAverage)}.`);
  return { month, from, now, three, notes };
}
// Nhắc nhẹ ngay sau khi ghi mới một khoản lớn lúc tâm trạng xuống. Chỉ nhắc, không chặn.
export const NUDGE_FROM = 500_000;
export function emotionNudge(e: Pick<Expense, 'amount' | 'emotion'>) {
  if (e.amount < NUDGE_FROM || !negative(e.emotion)) return null;
  return `Khoản ${vnd(e.amount)} vừa ghi lúc bạn đang thấy ${EMOTION_LABELS[e.emotion!].toLowerCase()}. Không sao cả. Lần tới nếu muốn mua gì lúc như vậy, thử cho vào Danh sách chờ mua 24–72 giờ rồi hãy quyết.`;
}

// ---------- Thu nhập cả năm ----------
export function incomeYear(items: readonly LifeItem[], year: string, today: string) {
  const rows = of<Income>(items, 'income'), prevYear = String(Number(year) - 1);
  const months = Array.from({ length: 12 }, (_, i) => {
    const m = `${year}-${pad(i + 1)}`, p = `${prevYear}-${pad(i + 1)}`;
    return { month: m, index: i + 1, total: total(rows.filter(r => r.day!.startsWith(m))), prev: total(rows.filter(r => r.day!.startsWith(p))) };
  });
  // Năm đang chạy: tháng hiện tại chưa trọn nên không dùng để so, tìm tháng cao/thấp hay tính trung bình.
  const running = year === today.slice(0, 4), done = running ? Number(today.slice(5, 7)) - 1 : 12;
  const sum = months.reduce((s, m) => s + m.total, 0), withData = months.filter(m => m.total > 0 && m.index <= done);
  const sources = INCOME_SOURCES.map(source => { const t = total(rows.filter(r => r.day!.startsWith(year) && r.data.source === source)); return { source, total: t, pct: share(t, sum) }; }).filter(s => s.total > 0).sort((a, b) => b.total - a.total);
  // Năm đang chạy thì so cùng kỳ (từ tháng 1 tới tháng này), năm đã qua thì so cả năm.
  const upto = Math.max(1, done);
  const nowPart = months.slice(0, upto).reduce((s, m) => s + m.total, 0), prevPart = months.slice(0, upto).reduce((s, m) => s + m.prev, 0);
  const best = withData.length ? [...withData].sort((a, b) => b.total - a.total)[0]! : null, worst = withData.length >= 2 ? [...withData].sort((a, b) => a.total - b.total)[0]! : null;
  const years = [...new Set(rows.map(r => r.day!.slice(0, 4)))].sort().reverse();
  return { year, prevYear, running, months, total: sum, average: withData.length ? Math.round(withData.reduce((s, m) => s + m.total, 0) / withData.length) : 0, monthsWithData: withData.length, sources, best, worst, upto, nowPart, prevPart, deltaPct: change(nowPart, prevPart), years: years.includes(year) ? years : [year, ...years], max: Math.max(1, ...months.map(m => Math.max(m.total, m.prev))) };
}

// ---------- Rò rỉ tiền ----------
export type Leak = { key: string; kind: 'sub' | 'repeat' | 'bill'; title: string; text: string; monthly: number; yearly: number };
export function moneyLeaks(items: readonly LifeItem[], today: string): Leak[] {
  const all = expenses(items), out: Leak[] = [];
  const first = all.reduce<string | null>((min, e) => !min || e.day! < min ? e.day! : min, null);
  // (a) Dịch vụ đang trả sắp gia hạn trong 45 ngày mà app không thấy khoản chi nào nhắc tới tên nó
  // (gói tháng: 65 ngày, gói năm: 370 ngày). Chỉ xét khi sổ chi đã có dữ liệu từ 45 ngày trước.
  if (first && first <= addDays(today, -45)) for (const s of of<Subscription>(items, 'sub')) {
    const sub = s.data;
    if (sub.status !== 'active' || sub.nextRenewal < today || sub.nextRenewal > addDays(today, 45)) continue;
    const window = sub.cycle === 'yearly' ? 370 : 65, key = stripVi(sub.name);
    if (!key || all.some(e => e.day! >= addDays(today, -window) && stripVi(e.data.note).includes(key))) continue;
    const monthly = sub.cycle === 'yearly' ? Math.round(sub.amount / 12) : sub.amount;
    out.push({ key: 'sub-' + s.id, kind: 'sub', title: `${sub.name} gia hạn ngày ${shortDay(sub.nextRenewal)}`, text: `App không thấy khoản chi nào ghi cho ${sub.name} trong ${sub.cycle === 'yearly' ? 'một năm' : 'hai tháng'} qua. Nếu dịch vụ tự gia hạn mà bạn ít dùng, đây là lúc xem lại.`, monthly, yearly: sub.cycle === 'yearly' ? sub.amount : sub.amount * 12 });
  }
  // (b) Khoản nhỏ lặp lại: cùng ghi chú và danh mục từ 4 lần trong 30 ngày, tổng từ 150.000đ, mỗi lần không quá 100.000đ.
  const groups = new Map<string, { note: string; category: Category; rows: Row<Expense>[] }>();
  for (const e of all) {
    if (e.day! <= addDays(today, -30) || e.day! > today || !e.data.note.trim()) continue;
    const key = stripVi(e.data.note) + '|' + e.data.category;
    if (!groups.has(key)) groups.set(key, { note: e.data.note.trim(), category: e.data.category, rows: [] });
    groups.get(key)!.rows.push(e);
  }
  [...groups.values()].map(g => ({ ...g, sum: total(g.rows) })).filter(g => g.rows.length >= 4 && g.sum >= 150_000 && g.sum / g.rows.length <= 100_000)
    .sort((a, b) => b.sum - a.sum).slice(0, 3)
    .forEach(g => out.push({ key: 'repeat-' + stripVi(g.note), kind: 'repeat', title: `“${g.note}” ${g.rows.length} lần trong 30 ngày`, text: `Mỗi lần khoảng ${vnd(Math.round(g.sum / g.rows.length))}, cộng lại ${vnd(g.sum)}. Giữ nhịp này cả năm là khoảng ${vnd(g.sum * 12)}.`, monthly: g.sum, yearly: g.sum * 12 }));
  // (c) Hoá đơn kỳ mới nhất tăng từ 10% và từ 10.000đ so với kỳ trước.
  const bills = new Map(of<Bill>(items, 'bill').map(b => [b.id, b.data]));
  const byBill = new Map<string, BillPayment[]>();
  for (const p of of<BillPayment>(items, 'billpay')) { if (!byBill.has(p.data.billId)) byBill.set(p.data.billId, []); byBill.get(p.data.billId)!.push(p.data); }
  for (const [billId, list] of byBill) {
    const bill = bills.get(billId);
    if (!bill || list.length < 2) continue;
    const [last, before] = [...list].sort((a, b) => b.month.localeCompare(a.month));
    const up = last!.amount - before!.amount;
    if (up >= 10_000 && up >= before!.amount * 0.1) out.push({ key: 'bill-' + billId, kind: 'bill', title: `${bill.name} ${monthName(last!.month)} tăng ${pctText(change(last!.amount, before!.amount) ?? 0)}`, text: `Kỳ này ${vnd(last!.amount)}, kỳ trước ${vnd(before!.amount)}. Nếu không có lý do rõ (thêm người, trời nóng…), nên kiểm tra lại chỉ số hoặc gói cước.`, monthly: up, yearly: up * 12 });
  }
  return out.sort((a, b) => b.yearly - a.yearly);
}

// ---------- Báo cáo tháng ra CSV (mở được bằng Excel, Google Sheets) ----------
const cell = (value: string | number | null) => { const s = value === null ? '' : String(value); return /[",;\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; };
export function monthCsv(items: readonly LifeItem[], month: string, today: string) {
  const lines: (string | number | null)[][] = [];
  const spent = inMonth(items, month), incomes = of<Income>(items, 'income').filter(i => i.day!.startsWith(month));
  const out = total(spent), got = total(incomes);
  lines.push([`Báo cáo tháng ${Number(month.slice(5, 7))}/${month.slice(0, 4)}`, `Xuất ngày ${today.split('-').reverse().join('/')}`], [], ['Tổng thu', got], ['Tổng chi', out], ['Còn lại', got - out], []);
  lines.push(['KHOẢN THU'], ['Ngày', 'Nguồn', 'Ghi chú', 'Số tiền (đ)']);
  for (const i of [...incomes].sort((a, b) => a.day!.localeCompare(b.day!))) lines.push([i.day!, i.data.source, i.data.note, i.data.amount]);
  lines.push([], ['KHOẢN CHI'], ['Ngày', 'Danh mục', 'Ghi chú', 'Cách trả', 'Lúc chi', 'Số tiền (đ)']);
  for (const e of [...spent].sort((a, b) => a.day!.localeCompare(b.day!))) lines.push([e.day!, e.data.category, e.data.note, e.data.method ? METHOD_LABELS[e.data.method] : '', e.data.emotion ? EMOTION_LABELS[e.data.emotion] : '', e.data.amount]);
  const pays = new Map(of<BillPayment>(items, 'billpay').filter(p => p.data.month === month).map(p => [p.data.billId, p]));
  lines.push([], ['HOÁ ĐƠN ĐỊNH KỲ'], ['Tên', 'Hạn trong tháng', 'Trạng thái', 'Dự kiến (đ)', 'Thực trả (đ)']);
  for (const b of of<Bill>(items, 'bill')) { const p = pays.get(b.id); lines.push([b.data.name, `${month}-${pad(Math.min(b.data.dueDay, daysInMonth(month)))}`, p ? `Đã trả ${p.day ?? ''}`.trim() : 'Chưa trả', b.data.amount, p ? p.data.amount : null]); }
  lines.push([], ['HŨ TIẾT KIỆM (HIỆN TẠI)'], ['Tên', 'Đã để dành (đ)', 'Mục tiêu (đ)']);
  for (const j of of<SavingsJar>(items, 'jar')) lines.push([j.data.name, j.data.saved, j.data.target]);
  lines.push([], ['NỢ & CHO VAY CÒN MỞ'], ['Khoản', 'Loại', 'Với', 'Tổng (đ)', 'Còn lại (đ)', 'Hạn']);
  for (const d of of<Debt>(items, 'debt')) { const left = d.data.total - d.data.payments.reduce((s, p) => s + p.amount, 0); if (left > 0) lines.push([d.data.title, d.data.kind === 'owe' ? 'Mình nợ' : 'Cho vay', d.data.counterparty, d.data.total, left, d.data.dueDate]); }
  return '﻿' + lines.map(line => line.map(cell).join(',')).join('\r\n') + '\r\n';
}

// ---------- Danh sách chờ mua với luật chờ 24/48/72 giờ ----------
export const wishChange = (id: string | null, day: string, wish: Wish): LifeChange => ({ id: id ?? rid('wl'), kind: 'wish', day, data: wish as unknown as Record<string, unknown> });
export function waitLeft(ms: number) {
  const minutes = Math.max(1, Math.ceil(ms / 60_000)), h = Math.floor(minutes / 60), m = minutes % 60;
  return h ? `${h} giờ${m ? ` ${m} phút` : ''}` : `${m} phút`;
}
export type WishView = { id: string; day: string; wish: Wish; endsAt: number; ready: boolean; left: string; progress: number };
export function wishViews(items: readonly LifeItem[], now: number): WishView[] {
  return of<Wish>(items, 'wish').map(({ id, day, data }) => {
    const endsAt = data.addedAt + data.waitHours * 3_600_000, ready = now >= endsAt;
    return { id, day: day!, wish: data, endsAt, ready, left: ready ? '' : waitLeft(endsAt - now), progress: Math.min(100, Math.max(0, Math.round((now - data.addedAt) / (data.waitHours * 3_600_000) * 100))) };
  }).sort((a, b) => Number(!!a.wish.decision) - Number(!!b.wish.decision) || (a.wish.decision ? (b.wish.decidedOn ?? '').localeCompare(a.wish.decidedOn ?? '') : Number(b.ready) - Number(a.ready) || a.endsAt - b.endsAt));
}
export function wishStats(views: readonly WishView[]) {
  const waiting = views.filter(v => !v.wish.decision), dropped = views.filter(v => v.wish.decision === 'dropped'), bought = views.filter(v => v.wish.decision === 'bought');
  const sum = (list: readonly WishView[]) => list.reduce((s, v) => s + v.wish.price, 0);
  return { waitingCount: waiting.length, waitingTotal: sum(waiting), readyCount: waiting.filter(v => v.ready).length, escapedCount: dropped.length, escapedTotal: sum(dropped), boughtCount: bought.length, boughtTotal: sum(bought) };
}
export function newWish(input: { name: string; price: number; reason?: string; category?: Category; waitHours?: Wish['waitHours'] }, now: number, today: string): LifeChange {
  return wishChange(null, today, { name: input.name.trim().slice(0, 80), price: input.price, reason: (input.reason ?? '').trim().slice(0, 200), category: input.category ?? 'Mua sắm', waitHours: input.waitHours ?? 48, addedAt: now, decision: null, decidedOn: null, expenseId: null });
}
// Hết giờ chờ mới được quyết. "Mua" ghi luôn khoản chi; "Thôi" cộng giá vào số tiền đã giữ lại.
export function decideWish(view: WishView, decision: 'bought' | 'dropped', now: number, today: string): { ok: true; changes: LifeChange[] } | { ok: false; reason: string } {
  if (view.wish.decision) return { ok: false, reason: 'Món này đã được quyết rồi.' };
  if (now < view.endsAt) return { ok: false, reason: `Còn ${waitLeft(view.endsAt - now)} nữa mới hết giờ chờ.` };
  if (decision === 'dropped') return { ok: true, changes: [wishChange(view.id, view.day, { ...view.wish, decision, decidedOn: today, expenseId: null })] };
  const expenseId = rid('x');
  return { ok: true, changes: [
    expenseChange(expenseId, today, { amount: view.wish.price, category: view.wish.category, note: `Mua sau ${view.wish.waitHours} giờ chờ: ${view.wish.name}`.slice(0, 200), method: null, emotion: null }),
    wishChange(view.id, view.day, { ...view.wish, decision, decidedOn: today, expenseId }),
  ] };
}
// Đổi ý sau khi quyết: món quay lại danh sách đã hết giờ chờ, khoản chi tự ghi (nếu có) được xoá.
export const undoWish = (view: WishView): LifeChange[] => [
  wishChange(view.id, view.day, { ...view.wish, decision: null, decidedOn: null, expenseId: null }),
  ...(view.wish.expenseId ? [{ id: view.wish.expenseId, deleted: true as const }] : []),
];

// Huy hiệu: các con số dùng chung với lib/self-score.ts.
export function moneyBadgeCounts(items: readonly LifeItem[], today: string) {
  const views = wishViews(items, Date.parse(today + 'T23:59:59Z')), stats = wishStats(views), limit = monthBudget(items), current = today.slice(0, 7);
  const months = new Map<string, number>();
  for (const e of expenses(items)) { const m = e.day!.slice(0, 7); if (m < current) months.set(m, (months.get(m) ?? 0) + e.data.amount); }
  return { wishes: views.length, dropped: stats.escapedCount, escapedTotal: stats.escapedTotal, monthsInBudget: limit === null ? 0 : [...months.values()].filter(spent => spent <= limit).length };
}
