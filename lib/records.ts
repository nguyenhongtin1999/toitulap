// Kỷ lục cá nhân và dòng thời gian Mốc đời (ported from the package's getPersonalRecords and
// getLifeTimeline). Computed from the books; a record or milestone without a real date stays undated.
import type { BucketItem, Challenge, Expense, Goal, Habit, Income, LifeItem, Program30Run, Project, QuitHabit, QuitLog, ReadSession, WorkoutLog } from './life-spaces.ts';
import { addDays } from './health-records.ts';
import { LEVELS } from './self-score.ts';
import { quitStats } from './quit.ts';

type Row<T> = { id: string; day: string | null; data: T };
const of = <T>(items: readonly LifeItem[] | undefined, kind: string): Row<T>[] => (items ?? []).filter(item => item.kind === kind).map(item => ({ id: item.id, day: item.day, data: item.data as unknown as T }));
const mondayOf = (day: string) => addDays(day, -((new Date(day + 'T00:00:00Z').getUTCDay() + 6) % 7));
export type RecordBooks = Partial<Record<'habits' | 'money' | 'quit' | 'health' | 'learning' | 'goals' | 'mood', readonly LifeItem[]>> & { water?: readonly { day: string; ml: number }[] };
export type PersonalRecord = { key: string; title: string; value: number; unit: string; date: string | null; detail: string; current: number; currentLabel: string; near: boolean; hint: string | null };

// Longest run of consecutive days in a set, with the day it ended.
function bestRun(days: ReadonlySet<string>) {
  let best = 0, end: string | null = null;
  for (const d of days) { if (days.has(addDays(d, -1))) continue; let n = 0, x = d; while (days.has(x)) { n++; x = addDays(x, 1); } if (n > best || (n === best && end !== null && addDays(x, -1) > end)) { best = n; end = addDays(x, -1); } }
  return { best, end };
}
const currentRun = (days: ReadonlySet<string>, today: string) => { let n = 0; for (let d = days.has(today) ? today : addDays(today, -1); days.has(d); d = addDays(d, -1)) n++; return n; };
const maxBy = <T>(entries: Iterable<[T, number]>) => { let key: T | null = null, value = 0; for (const [k, v] of entries) if (v > value) { key = k; value = v; } return { key, value }; };
const fmt = (n: number) => n.toLocaleString('vi-VN');
const short = (day: string) => `${Number(day.slice(8, 10))}/${Number(day.slice(5, 7))}/${day.slice(0, 4)}`;

export function personalRecords(b: RecordBooks, today: string): PersonalRecord[] {
  const out: Omit<PersonalRecord, 'near' | 'hint'>[] = [];
  // 1) Chuỗi thói quen dài nhất.
  const habitDays = new Map<string, Set<string>>();
  for (const c of of<{ habitId: string }>(b.habits, 'check')) { const s = habitDays.get(c.data.habitId) ?? new Set(); s.add(c.day!); habitDays.set(c.data.habitId, s); }
  const habits = of<Habit>(b.habits, 'habit');
  let hb = { best: 0, end: null as string | null, name: '', current: 0 };
  for (const h of habits) { const days = habitDays.get(h.id) ?? new Set(); const r = bestRun(days); if (r.best > hb.best) hb = { best: r.best, end: r.end, name: h.data.name, current: currentRun(days, today) }; }
  out.push({ key: 'habit-streak', title: 'Chuỗi thói quen dài nhất', value: hb.best, unit: 'ngày liên tiếp', date: hb.end, detail: hb.best ? `“${hb.name}”, kết thúc ${short(hb.end!)}` : 'Điểm danh một thói quen vài ngày liền để có kỷ lục đầu tiên.', current: hb.current, currentLabel: 'Chuỗi hiện tại' });
  // 2) Chuỗi ngày hoàn hảo: mọi thói quen đang có đều được điểm danh trong ngày.
  const allDays = new Set([...habitDays.values()].flatMap(s => [...s]));
  const perfect = new Set([...allDays].filter(day => { const live = habits.filter(h => h.data.createdDay <= day); return live.length > 0 && live.every(h => habitDays.get(h.id)?.has(day)); }));
  const pr = bestRun(perfect);
  out.push({ key: 'perfect-days', title: 'Chuỗi ngày hoàn hảo dài nhất', value: pr.best, unit: 'ngày hoàn hảo liền', date: pr.end, detail: pr.best ? `Ngày nào cũng xong mọi thói quen, tới ${short(pr.end!)}` : 'Ngày hoàn hảo là ngày điểm danh đủ mọi thói quen.', current: currentRun(perfect, today), currentLabel: 'Chuỗi hiện tại' });
  // 3) Tháng để dành nhiều nhất (thu − chi, chỉ tháng có ghi thu).
  const months = new Map<string, { income: number; spent: number }>();
  for (const r of of<Income>(b.money, 'income')) { const m = r.day!.slice(0, 7), v = months.get(m) ?? { income: 0, spent: 0 }; v.income += r.data.amount; months.set(m, v); }
  for (const r of of<Expense>(b.money, 'expense')) { const m = r.day!.slice(0, 7), v = months.get(m); if (v) v.spent += r.data.amount; }
  const sm = maxBy([...months].filter(([, v]) => v.income > 0).map(([m, v]) => [m, v.income - v.spent] as [string, number]));
  const thisMonth = months.get(today.slice(0, 7));
  out.push({ key: 'savings-month', title: 'Tháng để dành nhiều nhất', value: sm.value, unit: 'đồng còn lại trong tháng', date: sm.key ? sm.key + '-01' : null, detail: sm.key ? `Tháng ${Number(sm.key.slice(5))}/${sm.key.slice(0, 4)}: thu trừ chi` : 'Ghi thu và chi của một tháng để có kỷ lục.', current: thisMonth ? Math.max(0, thisMonth.income - thisMonth.spent) : 0, currentLabel: 'Tháng này' });
  // 4) Chuỗi ngày không chi tiêu.
  const nospend = new Set(of(b.money, 'nospend').map(r => r.day!));
  const ns = bestRun(nospend);
  out.push({ key: 'nospend-streak', title: 'Chuỗi ngày không chi dài nhất', value: ns.best, unit: 'ngày liên tiếp', date: ns.end, detail: ns.best ? `Kết thúc ${short(ns.end!)}` : 'Đánh dấu ngày không chi trong Ví > Tiết kiệm.', current: currentRun(nospend, today), currentLabel: 'Chuỗi hiện tại' });
  // 5) Chuỗi ngày sạch khi cai thói quen.
  const logs = of<QuitLog>(b.quit, 'log');
  let qb = { best: 0, name: '', current: 0, end: null as string | null };
  for (const q of of<QuitHabit>(b.quit, 'quit')) { const s = quitStats(q.id, q.data, logs, today); if (s.bestStreak > qb.best) qb = { best: s.bestStreak, name: q.data.name, current: s.currentStreak, end: s.currentStreak === s.bestStreak ? today : null }; }
  out.push({ key: 'quit-streak', title: 'Chuỗi ngày sạch dài nhất', value: qb.best, unit: 'ngày không trượt', date: qb.end, detail: qb.best ? `Cai “${qb.name}”` : 'Bắt đầu cai một thói quen trong Thói quen > Cai.', current: qb.current, currentLabel: 'Chuỗi hiện tại' });
  // 6) Ngày uống nhiều nước nhất.
  const water = new Map<string, number>();
  for (const w of b.water ?? []) water.set(w.day, (water.get(w.day) ?? 0) + w.ml);
  const wd = maxBy(water);
  out.push({ key: 'water-day', title: 'Ngày uống nhiều nước nhất', value: wd.value, unit: 'ml trong một ngày', date: wd.key, detail: wd.key ? `Ngày ${short(wd.key)}` : 'Ghi nước uống trong Ăn uống hoặc Sổ sức khoẻ.', current: water.get(today) ?? 0, currentLabel: 'Hôm nay' });
  // 7) Tuần tập nhiều nhất.
  const wk = new Map<string, number>();
  for (const l of of<WorkoutLog>(b.health, 'wlog')) wk.set(mondayOf(l.day!), (wk.get(mondayOf(l.day!)) ?? 0) + l.data.minutes);
  const ww = maxBy(wk);
  out.push({ key: 'workout-week', title: 'Tuần tập nhiều nhất', value: ww.value, unit: 'phút trong một tuần', date: ww.key, detail: ww.key ? `Tuần bắt đầu ${short(ww.key)}` : 'Ghi buổi tập trong Sổ sức khoẻ > Tập luyện.', current: wk.get(mondayOf(today)) ?? 0, currentLabel: 'Tuần này' });
  // 8) Tuần đọc nhiều nhất.
  const rd = new Map<string, number>();
  for (const r of of<ReadSession>(b.learning, 'read')) rd.set(mondayOf(r.day!), (rd.get(mondayOf(r.day!)) ?? 0) + r.data.minutes);
  const rw = maxBy(rd);
  out.push({ key: 'reading-week', title: 'Tuần đọc nhiều nhất', value: rw.value, unit: 'phút đọc trong một tuần', date: rw.key, detail: rw.key ? `Tuần bắt đầu ${short(rw.key)}` : 'Ghi phiên đọc trong Học & mục tiêu > Sách.', current: rd.get(mondayOf(today)) ?? 0, currentLabel: 'Tuần này' });
  return out.map(r => {
    const near = r.value > 0 && r.current > 0 && r.current < r.value && r.current >= r.value * 0.6;
    const hint = near ? `Sắp phá kỷ lục: ${r.currentLabel.toLowerCase()} đang ở ${fmt(r.current)}, còn ${fmt(r.value - r.current)} nữa.` : r.value > 0 && r.current >= r.value ? `Bạn đang ngang kỷ lục (${fmt(r.value)}). Giữ thêm chút nữa là có kỷ lục mới.` : null;
    return { ...r, near, hint };
  });
}

// ---- Mốc đời ----
export type MilestoneKind = 'level' | 'record' | 'goal' | 'journey';
export type Milestone = { id: string; date: string | null; kind: MilestoneKind; title: string; detail: string };
export const MILESTONE_LABELS: Record<MilestoneKind, string> = { level: 'Lên cấp', record: 'Kỷ lục', goal: 'Mục tiêu', journey: 'Hành trình' };
export function lifeTimeline(b: RecordBooks, today: string): Milestone[] {
  const ev: Milestone[] = [];
  // Lên cấp: mỗi lần điểm danh thói quen hoặc thử thách là một điểm, theo thứ tự ngày.
  const xpDays = [...of(b.habits, 'check').map(c => c.day!), ...of<Challenge>(b.goals, 'challenge').flatMap(c => c.data.checkins)].sort();
  LEVELS.forEach((lv, i) => { if (i > 0 && xpDays.length >= lv.min) ev.push({ id: `level-${i}`, date: xpDays[lv.min - 1]!, kind: 'level', title: `Lên cấp ${lv.name}`, detail: lv.desc }); });
  for (const r of personalRecords(b, today)) if (r.value > 0 && r.date) ev.push({ id: `record-${r.key}`, date: r.date, kind: 'record', title: `Kỷ lục: ${r.title.toLowerCase()}`, detail: `${fmt(r.value)} ${r.unit} · ${r.detail}` });
  const progress = of<{ goalId: string; value: number }>(b.goals, 'gprog');
  for (const g of of<Goal>(b.goals, 'goal').filter(g => g.data.done)) {
    const hit = progress.filter(p => p.data.goalId === g.id && g.data.target !== null && p.data.value >= g.data.target).map(p => p.day!).sort()[0] ?? null;
    ev.push({ id: `goal-${g.id}`, date: hit, kind: 'goal', title: `Hoàn thành mục tiêu: ${g.data.title}`, detail: g.data.target !== null ? `Đạt ${fmt(g.data.target)} ${g.data.unit}`.trim() : 'Bạn tự đánh dấu hoàn thành' });
  }
  for (const c of of<Challenge>(b.goals, 'challenge').filter(c => c.data.status === 'done')) ev.push({ id: `challenge-${c.id}`, date: c.data.checkins.at(-1) ?? null, kind: 'goal', title: `Hoàn thành thử thách: ${c.data.title}`, detail: `${c.data.days} ngày` });
  for (const p of of<Project>(b.goals, 'project').filter(p => p.data.status === 'done')) ev.push({ id: `project-${p.id}`, date: p.data.doneDate, kind: 'goal', title: `Xong dự án: ${p.data.name}`, detail: `${p.data.tasks.length} việc, ${p.data.milestones.length} mốc` });
  for (const x of of<BucketItem>(b.goals, 'bucket').filter(x => x.data.doneOn)) ev.push({ id: `bucket-${x.id}`, date: x.data.doneOn, kind: 'goal', title: `Đã trải nghiệm: ${x.data.title}`, detail: x.data.reflection || x.data.category });
  for (const [season, label] of [['s1', 'mùa 1'], ['s2', 'mùa 2']] as const) {
    const run = (b.goals ?? []).find(i => i.id === `p30-${season}`)?.data as unknown as Program30Run | undefined;
    if (run?.finishedAt) ev.push({ id: `p30-${season}`, date: run.finishedAt, kind: 'journey', title: `Đi trọn Lộ trình 30 ngày ${label}`, detail: run.runs > 1 ? `Lần thứ ${run.runs}` : 'Lần đầu tiên' });
  }
  const calm = (b.mood ?? []).find(i => i.kind === 'calm')?.data as { finishedAt?: string | null; completedRuns?: number } | undefined;
  if (calm?.finishedAt) ev.push({ id: 'calm-7', date: calm.finishedAt, kind: 'journey', title: 'Đi hết Góc Bình Yên 7 ngày', detail: (calm.completedRuns ?? 1) > 1 ? `Lần thứ ${calm.completedRuns}` : 'Bảy ngày, bảy câu trả lời' });
  return ev.sort((a, b2) => (b2.date ?? '').localeCompare(a.date ?? '') || a.title.localeCompare(b2.title, 'vi'));
}
