// Báo cáo in (ported from the package's getPrintReport): one month, quarter or year on a page the
// browser can print or save as PDF. Built from the books on the device; nothing is sent anywhere.
import type { Book, Challenge, Expense, Goal, Habit, HealthMetric, Income, LifeItem, MoodEntry, SleepLog, WorkoutLog } from './life-spaces.ts';
import { addDays, sleepMinutes } from './health-records.ts';
import { AREAS, mondayOf, scoreWeek, type ScoreBooks } from './self-score.ts';

type Row<T> = { id: string; day: string | null; data: T };
const of = <T>(items: readonly LifeItem[] | undefined, kind: string): Row<T>[] => (items ?? []).filter(item => item.kind === kind).map(item => ({ id: item.id, day: item.day, data: item.data as unknown as T }));
const avg = (xs: number[]) => xs.length ? xs.reduce((s, x) => s + x, 0) / xs.length : null;
const sum = (xs: number[]) => xs.reduce((s, x) => s + x, 0);
const diff = (from: string, to: string) => Math.round((Date.parse(to + 'T00:00:00Z') - Date.parse(from + 'T00:00:00Z')) / 86400000);
const FEELINGS: Record<MoodEntry['feeling'], string> = { joy: 'Vui', steady: 'Bình yên', tired: 'Mệt', tense: 'Căng', sad: 'Buồn', lonely: 'Cô đơn', angry: 'Bực', mixed: 'Lẫn lộn' };

export type PeriodType = 'month' | 'quarter' | 'year';
const ymd = (y: number, m: number, d: number) => new Date(Date.UTC(y, m - 1, d)).toISOString().slice(0, 10);
// Range of a period, e.g. 2026-11, 2026-Q4 or 2026.
export function periodRange(type: PeriodType, period: string) {
  const y = Number(period.slice(0, 4));
  if (type === 'month') { const m = Number(period.slice(5, 7)); return { start: ymd(y, m, 1), end: ymd(y, m + 1, 0), label: `Tháng ${m}/${y}` }; }
  if (type === 'quarter') { const q = Number(period.slice(6)); return { start: ymd(y, q * 3 - 2, 1), end: ymd(y, q * 3 + 1, 0), label: `Quý ${q}/${y}` }; }
  return { start: ymd(y, 1, 1), end: ymd(y, 12, 31), label: `Năm ${y}` };
}
export const currentPeriod = (type: PeriodType, today: string) => type === 'month' ? today.slice(0, 7) : type === 'quarter' ? `${today.slice(0, 4)}-Q${Math.ceil(Number(today.slice(5, 7)) / 3)}` : today.slice(0, 4);
export function previousPeriod(type: PeriodType, period: string) {
  const y = Number(period.slice(0, 4));
  if (type === 'month') { const m = Number(period.slice(5, 7)); return m === 1 ? `${y - 1}-12` : `${y}-${String(m - 1).padStart(2, '0')}`; }
  if (type === 'quarter') { const q = Number(period.slice(6)); return q === 1 ? `${y - 1}-Q4` : `${y}-Q${q - 1}`; }
  return String(y - 1);
}

export type ReportBooks = ScoreBooks;
export function periodReport(b: ReportBooks, type: PeriodType, period: string, today: string) {
  const { start, end, label } = periodRange(type, period);
  const prev = periodRange(type, previousPeriod(type, period));
  const last = end < today ? end : today, elapsed = last < start ? 0 : diff(start, last) + 1, days = diff(start, end) + 1;
  const inP = (d: string | null | undefined, s = start, e = end) => !!d && d >= s && d <= e;
  // Điểm các mảng: trung bình Điểm Tự Lập của các tuần bắt đầu trong kỳ.
  const weeks: string[] = [];
  for (let m = mondayOf(start); m <= last; m = addDays(m, 7)) if (m >= start || type !== 'year') weeks.push(m);
  const scored = weeks.map(w => scoreWeek(b, w, today));
  const areas = AREAS.map(a => { const v = avg(scored.map(s => s.areas.find(x => x.key === a.key)?.score).filter((x): x is number => typeof x === 'number')); return { label: a.label, score: v === null ? null : Math.round(v) }; });
  const totals = scored.map(s => s.total).filter((t): t is number => t !== null);
  const money = (s: string, e: string) => ({ income: sum(of<Income>(b.money, 'income').filter(r => inP(r.day, s, e)).map(r => r.data.amount)), spent: sum(of<Expense>(b.money, 'expense').filter(r => inP(r.day, s, e)).map(r => r.data.amount)) });
  const now = money(start, end), before = money(prev.start, prev.end);
  const cats = new Map<string, number>();
  for (const e of of<Expense>(b.money, 'expense').filter(r => inP(r.day))) cats.set(e.data.category, (cats.get(e.data.category) ?? 0) + e.data.amount);
  const habits = of<Habit>(b.habits, 'habit'), checks = of<{ habitId: string }>(b.habits, 'check').filter(c => inP(c.day));
  const byDay = new Map<string, Set<string>>();
  for (const c of checks) { const s = byDay.get(c.day!) ?? new Set(); s.add(c.data.habitId); byDay.set(c.day!, s); }
  const possible = habits.reduce((n, h) => n + Math.max(0, diff(h.data.createdDay > start ? h.data.createdDay : start, last) + 1), 0);
  const water = new Map<string, number>();
  for (const w of b.water ?? []) if (inP(w.day)) water.set(w.day, (water.get(w.day) ?? 0) + w.ml);
  const sleeps = of<SleepLog>(b.health, 'sleep').filter(s => inP(s.day)).map(s => sleepMinutes(s.data)).filter((m): m is number => m !== null);
  const moods = of<MoodEntry>(b.mood, 'entry').filter(m => inP(m.day));
  const feel = new Map<string, number>(); for (const m of moods) feel.set(m.data.feeling, (feel.get(m.data.feeling) ?? 0) + 1);
  const topFeel = [...feel].sort((a, c) => c[1] - a[1])[0];
  const weights = of<HealthMetric>(b.health, 'metric').filter(m => m.data.type === 'weight' && inP(m.day)).sort((a, c) => a.day!.localeCompare(c.day!));
  const workouts = of<WorkoutLog>(b.health, 'wlog').filter(w => inP(w.day));
  const goalsDone = of<Goal>(b.goals, 'goal').filter(g => g.data.done && g.data.target !== null && of<{ goalId: string; value: number }>(b.goals, 'gprog').some(p => p.data.goalId === g.id && inP(p.day) && p.data.value >= g.data.target!)).length;
  return {
    type, period, label, start, end, days, elapsed, isCurrent: today >= start && today <= end,
    areas, overall: totals.length ? Math.round(avg(totals)!) : null,
    income: now.income, spent: now.spent, balance: now.income - now.spent, prevIncome: before.income, prevSpent: before.spent, prevLabel: prev.label,
    topCategories: [...cats].sort((a, c) => c[1] - a[1]).slice(0, 5).map(([category, amount]) => ({ category, amount })),
    habitDone: checks.length, habitPossible: possible, activeDays: byDay.size, perfectDays: [...byDay].filter(([day, s]) => { const live = habits.filter(h => h.data.createdDay <= day); return live.length > 0 && live.every(h => s.has(h.id)); }).length,
    avgWater: water.size ? Math.round(avg([...water.values()])!) : null, waterGoalDays: [...water.values()].filter(ml => ml >= (b.waterGoal || 2000)).length,
    avgSleep: sleeps.length ? Math.round(avg(sleeps)!) : null, moodDays: moods.length, topFeeling: topFeel ? FEELINGS[topFeel[0] as MoodEntry['feeling']] : null,
    weightFirst: weights[0]?.data.value ?? null, weightLast: weights.at(-1)?.data.value ?? null,
    workouts: workouts.length, workoutMinutes: sum(workouts.map(w => w.data.minutes)),
    booksFinished: of<Book>(b.learning, 'book').filter(x => inP(x.data.finishedOn)).map(x => x.data.title),
    challengeCheckins: of<Challenge>(b.goals, 'challenge').reduce((n, c) => n + c.data.checkins.filter(d => inP(d)).length, 0), goalsDone,
  };
}
export type PeriodReport = ReturnType<typeof periodReport>;

const esc = (s: string) => s.replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);
const vnd = (n: number) => n.toLocaleString('vi-VN') + ' đ';
const hm = (m: number) => `${Math.floor(m / 60)} giờ ${m % 60} phút`;
const delta = (now: number, before: number) => !before ? '' : now === before ? ' Chi kỳ này bằng kỳ trước.' : ` Chi kỳ này ${now > before ? 'tăng' : 'giảm'} ${Math.round(Math.abs(now - before) / before * 100)}% so với kỳ trước.`;
// A complete, self-contained HTML page with print styles.
export function reportHtml(r: PeriodReport, printedOn: string) {
  const row = (k: string, v: string) => `<tr><th>${esc(k)}</th><td>${esc(v)}</td></tr>`;
  const areas = r.areas.map(a => `<li><span>${esc(a.label)}</span><b>${a.score ?? '–'}</b><i style="width:${a.score ?? 0}%"></i></li>`).join('');
  const cats = r.topCategories.length ? `<table>${r.topCategories.map(c => row(c.category, vnd(c.amount))).join('')}</table>` : '<p class="muted">Chưa ghi khoản chi nào trong kỳ.</p>';
  const life = [
    r.habitPossible ? row('Điểm danh thói quen', `${r.habitDone}/${r.habitPossible} lượt (${Math.round(r.habitDone / r.habitPossible * 100)}%)`) : '',
    r.activeDays ? row('Ngày có điểm danh', `${r.activeDays} ngày, ${r.perfectDays} ngày làm đủ`) : '',
    r.avgWater !== null ? row('Nước uống', `trung bình ${r.avgWater.toLocaleString('vi-VN')} ml/ngày, ${r.waterGoalDays} ngày đủ mốc`) : '',
    r.avgSleep !== null ? row('Giấc ngủ', `trung bình ${hm(r.avgSleep)}`) : '',
    r.moodDays ? row('Tâm trạng', `ghi ${r.moodDays} ngày${r.topFeeling ? `, nhiều nhất: ${r.topFeeling}` : ''}`) : '',
    r.weightFirst !== null ? row('Cân nặng', r.weightFirst === r.weightLast ? `${r.weightFirst} kg` : `${r.weightFirst} → ${r.weightLast} kg`) : '',
    r.workouts ? row('Tập luyện', `${r.workouts} buổi, ${hm(r.workoutMinutes)}`) : '',
    r.booksFinished.length ? row('Sách đọc xong', r.booksFinished.join(', ')) : '',
    r.challengeCheckins ? row('Ngày thử thách', `${r.challengeCheckins} ngày đã làm`) : '',
    r.goalsDone ? row('Mục tiêu đạt', String(r.goalsDone)) : '',
  ].join('');
  return `<!DOCTYPE html><html lang="vi"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Báo cáo ${esc(r.label)} · Tôi Tự Lập</title><style>
*{box-sizing:border-box}body{font-family:system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;color:#1c2333;margin:0;padding:28px;max-width:780px;margin:auto;line-height:1.5}
h1{font-size:24px;margin:0 0 4px}h2{font-size:16px;margin:26px 0 8px;padding-bottom:4px;border-bottom:2px solid #e3e7ef}.muted{color:#5d6678;font-size:13px}
.score{display:flex;gap:18px;align-items:center;margin:16px 0}.score b{font-size:44px;line-height:1}.areas{list-style:none;padding:0;margin:0;display:grid;gap:8px}
.areas li{display:grid;grid-template-columns:150px 40px 1fr;gap:10px;align-items:center}.areas i{display:block;height:8px;border-radius:5px;background:#3d9d6c}
table{width:100%;border-collapse:collapse;font-size:14px}th,td{text-align:left;padding:6px 4px;border-bottom:1px solid #eef0f4;vertical-align:top}th{font-weight:600;width:42%}
.grid{display:grid;grid-template-columns:repeat(3,1fr);gap:10px}.grid div{border:1px solid #e3e7ef;border-radius:10px;padding:10px}.grid small{display:block;color:#5d6678;font-size:12px}.grid strong{font-size:17px}
.print{margin:18px 0;padding:10px 16px;border:0;border-radius:10px;background:#1f5fd0;color:#fff;font-size:15px}@media print{.print{display:none}body{padding:0}h2{break-after:avoid}}
</style></head><body>
<h1>Báo cáo ${esc(r.label)}</h1><p class="muted">${esc(r.start.split('-').reverse().join('/'))} – ${esc(r.end.split('-').reverse().join('/'))}${r.isCurrent ? ` · đang diễn ra, tính tới hôm nay (${r.elapsed}/${r.days} ngày)` : ''} · in ngày ${esc(printedOn.split('-').reverse().join('/'))}</p>
<button class="print" onclick="window.print()">In hoặc lưu PDF</button>
<h2>Điểm Tự Lập</h2><div class="score"><b>${r.overall ?? '–'}</b><span class="muted">${r.overall === null ? 'Chưa đủ dữ liệu để chấm điểm.' : 'Trung bình điểm các tuần trong kỳ, trên 100.'}</span></div><ul class="areas">${areas}</ul>
<h2>Tiền bạc</h2><div class="grid"><div><small>Thu</small><strong>${vnd(r.income)}</strong></div><div><small>Chi</small><strong>${vnd(r.spent)}</strong></div><div><small>${r.balance >= 0 ? 'Còn lại' : 'Hụt'}</small><strong>${vnd(Math.abs(r.balance))}</strong></div></div>
<p class="muted">${esc(r.prevLabel)}: thu ${vnd(r.prevIncome)}, chi ${vnd(r.prevSpent)}.${esc(delta(r.spent, r.prevSpent))}</p><h3 style="font-size:14px;margin:14px 0 6px">Nhóm chi nhiều nhất</h3>${cats}
<h2>Nhịp sống</h2>${life ? `<table>${life}</table>` : '<p class="muted">Kỳ này chưa có dữ liệu thói quen, sức khoẻ hay học tập.</p>'}
<p class="muted" style="margin-top:28px">Số liệu lấy từ những gì bạn tự ghi trong Tôi Tự Lập, không phải đánh giá y tế hay tài chính.</p>
</body></html>`;
}
