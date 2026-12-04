// Sức khoẻ, ký ức, Bình Yên (GĐ10.5): tương quan trong dữ liệu của chính bạn, độ đều giấc ngủ, ngủ trưa,
// thẻ khẩn cấp, ngày này các năm trước, tổng kết hành trình 7 ngày và thống kê quyết định theo chủ đề.
// Mọi con số tính từ những gì bạn đã tự ghi; tương quan chỉ là hai thứ hay đi cùng nhau, không phải nguyên nhân.
import type { CalmCorner, CalmLog, CalmRun, Decision, EmergencyCard, EnergyLog, EveningEntry, Expense, LifeChange, LifeItem, Medication, Memory, MoodEntry, SleepLog } from './life-spaces.ts';
import { addDays, sleepChange, sleepId, sleepMinutes } from './health-records.ts';
import { billExpenseIds } from './money-insights.ts';
import { calmState } from './calm-program.ts';
import { DECISION_TOPICS } from './reflect.ts';
import type { WaterRow } from './wellness.ts';

type Row<T> = { id: string; day: string | null; data: T };
const of = <T>(items: readonly LifeItem[] | undefined, kind: string): Row<T>[] => (items ?? []).filter(i => i.kind === kind).map(i => ({ id: i.id, day: i.day, data: i.data as unknown as T }));
const avg = (xs: readonly number[]) => xs.length ? xs.reduce((s, x) => s + x, 0) / xs.length : null;
const round1 = (n: number) => Math.round(n * 10) / 10;
export const comma = (n: number) => String(n).replace('.', ',');
const dayDiff = (from: string, to: string) => Math.round((Date.parse(to + 'T00:00:00Z') - Date.parse(from + 'T00:00:00Z')) / 86400000);
const minutesOf = (clock: string) => Number(clock.slice(0, 2)) * 60 + Number(clock.slice(3, 5));
export const hhmm = (minutes: number) => { const m = ((Math.round(minutes) % 1440) + 1440) % 1440; return `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`; };
const hoursLabel = (minutes: number) => { const m = Math.round(minutes); return `${Math.floor(m / 60)} giờ${m % 60 ? ` ${m % 60} phút` : ''}`; };
const money = (n: number) => Math.round(n / 1000) * 1000 === 0 ? '0 ₫' : `${(Math.round(n / 1000) * 1000).toLocaleString('vi-VN')} ₫`;

// ---------- Tâm trạng quy ra điểm (để so, không để chấm mình) ----------
export const FEELING_LABELS: Record<MoodEntry['feeling'], string> = { joy: 'Vui', steady: 'Bình yên', tired: 'Mệt', tense: 'Căng', sad: 'Buồn', lonely: 'Cô đơn', angry: 'Bực', mixed: 'Lẫn lộn' };
export const MOOD_SCORE: Record<MoodEntry['feeling'], number> = { joy: 5, steady: 4, mixed: 3, tired: 3, tense: 2, angry: 2, lonely: 2, sad: 1 };
export const MOOD_SCORE_NOTE = 'Tâm trạng quy ra điểm: Vui 5 · Bình yên 4 · Lẫn lộn, Mệt 3 · Căng, Bực, Cô đơn 2 · Buồn 1.';
export const LOW_FEELINGS: readonly MoodEntry['feeling'][] = ['sad', 'tense', 'angry', 'lonely'];
export const moodTodayChange = (day: string, entry: MoodEntry): LifeChange => ({ id: `md-${day.replace(/-/g, '')}`, kind: 'entry', day, data: entry as unknown as Record<string, unknown> });
export const moodEntryOf = (items: readonly LifeItem[], day: string) => (items.find(i => i.id === `md-${day.replace(/-/g, '')}` && i.kind === 'entry')?.data as unknown as MoodEntry | undefined) ?? null;

// ---------- Tương quan ----------
export function pearson(xs: readonly number[], ys: readonly number[]) {
  const n = xs.length;
  if (n < 3 || ys.length !== n) return null;
  const mx = avg(xs)!, my = avg(ys)!;
  let sxy = 0, sxx = 0, syy = 0;
  for (let i = 0; i < n; i++) { const dx = xs[i]! - mx, dy = ys[i]! - my; sxy += dx * dy; sxx += dx * dx; syy += dy * dy; }
  return sxx === 0 || syy === 0 ? null : sxy / Math.sqrt(sxx * syy);
}
// Tương quan thứ hạng (Spearman): tâm trạng là thang thứ bậc, và một ngày chi rất lớn không kéo lệch cả kết quả.
export function spearman(xs: readonly number[], ys: readonly number[]) {
  if (xs.length !== ys.length) return null;
  const rank = (values: readonly number[]) => {
    const order = values.map((v, i) => [v, i] as const).sort((a, b) => a[0] - b[0]), out = new Array<number>(values.length);
    for (let i = 0; i < order.length;) { let j = i; while (j + 1 < order.length && order[j + 1]![0] === order[i]![0]) j++; for (let k = i; k <= j; k++) out[order[k]![1]] = (i + j) / 2 + 1; i = j + 1; }
    return out;
  };
  return pearson(rank(xs), rank(ys));
}

export const CORRELATION_DAYS = 180, CORRELATION_MIN = 10;
export type PairKey = 'sleep-mood' | 'water-energy' | 'spend-mood' | 'calm-sleep' | 'nap-energy';
export type Strength = 'none' | 'weak' | 'clear';
export type PairResult = { key: PairKey; title: string; n: number; enough: boolean; rho: number | null; strength: Strength | null; text: string; split: { highLabel: string; high: string; lowLabel: string; low: string } | null };
export type CorrelationInput = { health?: readonly LifeItem[]; mood?: readonly LifeItem[]; money?: readonly LifeItem[]; water?: readonly WaterRow[]; waterGoal?: number };

const strengthOf = (rho: number | null): Strength | null => rho === null ? null : Math.abs(rho) < 0.2 ? 'none' : Math.abs(rho) < 0.4 ? 'weak' : 'clear';
const PAIR_TEXT: Record<PairKey, { title: string; up: string; down: string }> = {
  'sleep-mood': { title: 'Giấc ngủ và tâm trạng', up: 'đêm ngủ dài hơn thì hôm đó tâm trạng thường tốt hơn', down: 'đêm ngủ dài hơn thì hôm đó tâm trạng thường kém hơn' },
  'water-energy': { title: 'Nước uống và pin năng lượng', up: 'ngày uống nhiều nước hơn thì pin năng lượng thường cao hơn', down: 'ngày uống nhiều nước hơn thì pin năng lượng thường thấp hơn' },
  'spend-mood': { title: 'Chi tiêu và tâm trạng', up: 'ngày chi nhiều hơn thường là ngày tâm trạng tốt hơn', down: 'ngày chi nhiều hơn thường là ngày tâm trạng kém hơn' },
  'calm-sleep': { title: 'Bình Yên và giấc ngủ', up: 'ngày có nhiều phút Bình Yên hơn thì đêm đó thường ngủ dài hơn', down: 'ngày có nhiều phút Bình Yên hơn thì đêm đó thường ngủ ngắn hơn' },
  'nap-energy': { title: 'Ngủ trưa và pin buổi chiều', up: 'giấc trưa dài hơn thì pin buổi chiều thường cao hơn', down: 'giấc trưa dài hơn thì pin buổi chiều thường thấp hơn' },
};

function pairResult(key: PairKey, pairs: { x: number; y: number }[], split: (pairs: { x: number; y: number }[]) => PairResult['split'], extraNeed = '') {
  const n = pairs.length, words = PAIR_TEXT[key];
  const enough = n >= CORRELATION_MIN && !extraNeed;
  const rho = enough ? spearman(pairs.map(p => p.x), pairs.map(p => p.y)) : null;
  const strength = strengthOf(rho);
  const text = !enough ? (n < CORRELATION_MIN ? `Cần thêm ${CORRELATION_MIN - n} ngày có đủ cả hai dữ liệu (đang có ${n}).` : extraNeed)
    : rho === null ? `Có ${n} ngày nhưng số liệu gần như không đổi, nên chưa so được.`
    : strength === 'none' ? `Chưa thấy liên hệ rõ trong ${n} ngày.`
    : strength === 'weak' ? `Có vẻ ${rho > 0 ? words.up : words.down}, nhưng chỉ nhẹ (${n} ngày).`
    : `Khá rõ trong ${n} ngày: ${rho > 0 ? words.up : words.down}.`;
  return { key, title: words.title, n, enough, rho: rho === null ? null : Math.round(rho * 100) / 100, strength, text, split: enough ? split(pairs) : null } satisfies PairResult;
}
// Chia hai nhóm theo một ngưỡng có nghĩa; nhóm nào dưới 3 ngày thì chia theo trung vị.
function twoGroups(pairs: { x: number; y: number }[], threshold: number) {
  let cut = threshold;
  const count = (c: number) => [pairs.filter(p => p.x >= c).length, pairs.filter(p => p.x < c).length];
  if (count(cut).some(c => c < 3)) { const xs = pairs.map(p => p.x).sort((a, b) => a - b); cut = xs[Math.floor(xs.length / 2)]!; }
  const high = pairs.filter(p => p.x >= cut).map(p => p.y), low = pairs.filter(p => p.x < cut).map(p => p.y);
  return high.length >= 3 && low.length >= 3 ? { cut, high: avg(high)!, low: avg(low)! } : null;
}

export function correlations(input: CorrelationInput, today: string): PairResult[] {
  const from = addDays(today, -CORRELATION_DAYS), yesterday = addDays(today, -1);
  const inWindow = (day: string, to = today) => day > from && day <= to;
  const sleep = new Map<string, number>();
  for (const r of of<SleepLog>(input.health, 'sleep')) { const m = r.day ? sleepMinutes(r.data) : null; if (m !== null) sleep.set(r.day!, m); }
  const mood = new Map<string, number>();
  for (const r of of<MoodEntry>(input.mood, 'entry')) if (r.day) mood.set(r.day, MOOD_SCORE[r.data.feeling]);
  const energy = new Map<string, number>();
  for (const r of of<EnergyLog>(input.health, 'energy')) { const v = avg([r.data.morning, r.data.afternoon, r.data.evening].filter((x): x is number => typeof x === 'number')); if (r.day && v !== null) energy.set(r.day, v); }
  const water = new Map<string, number>();
  for (const w of input.water ?? []) water.set(w.day, (water.get(w.day) ?? 0) + w.ml);
  const bills = billExpenseIds(input.money ?? []), spend = new Map<string, number>();
  for (const r of of<Expense>(input.money, 'expense')) if (r.day && !bills.has(r.id) && !r.data.eventId) spend.set(r.day, (spend.get(r.day) ?? 0) + r.data.amount);
  const calm = new Map<string, number>();
  for (const r of of<CalmLog>(input.mood, 'calmlog')) if (r.day) calm.set(r.day, (calm.get(r.day) ?? 0) + r.data.seconds / 60);

  const join = (xs: Map<string, number>, ys: Map<string, number>, to: string) => [...xs].filter(([d]) => inWindow(d, to) && ys.has(d)).map(([d, x]) => ({ x, y: ys.get(d)! }));
  const score = (v: number) => `${comma(round1(v))}/5`;

  const sleepMood = pairResult('sleep-mood', join(sleep, mood, today), p => { const g = twoGroups(p, 420); return g && { highLabel: `Ngủ từ ${hoursLabel(g.cut)}`, high: score(g.high), lowLabel: 'Ngủ ít hơn', low: score(g.low) }; });
  const waterEnergy = pairResult('water-energy', join(water, energy, yesterday), p => { const g = twoGroups(p, input.waterGoal && input.waterGoal > 0 ? input.waterGoal : 2000); return g && { highLabel: `Uống từ ${g.cut.toLocaleString('vi-VN')} ml`, high: score(g.high), lowLabel: 'Uống ít hơn', low: score(g.low) }; });
  const spendMood = pairResult('spend-mood', join(spend, mood, yesterday), p => { const xs = p.map(q => q.x).sort((a, b) => a - b), g = twoGroups(p, xs[Math.floor(xs.length / 2)]!); return g && { highLabel: `Chi từ ${money(g.cut)}`, high: score(g.high), lowLabel: 'Chi ít hơn', low: score(g.low) }; });
  // Phút Bình Yên của ngày D so với giấc ngủ ghi sáng D+1; ngày không có phiên tính 0 phút.
  const calmPairs = [...sleep].filter(([d]) => inWindow(d) && d > addDays(from, 1)).map(([d, y]) => ({ x: calm.get(addDays(d, -1)) ?? 0, y }));
  const calmDays = calmPairs.filter(p => p.x > 0).length, quietDays = calmPairs.length - calmDays;
  const calmSleep = pairResult('calm-sleep', calmPairs, p => { const on = p.filter(q => q.x > 0).map(q => q.y), off = p.filter(q => q.x === 0).map(q => q.y); return on.length >= 3 && off.length >= 3 ? { highLabel: 'Sau ngày có phiên', high: hoursLabel(avg(on)!), lowLabel: 'Sau ngày không có', low: hoursLabel(avg(off)!) } : null; },
    calmPairs.length >= CORRELATION_MIN && (calmDays < 3 || quietDays < 3) ? (calmDays < 3 ? `Cần ít nhất 3 ngày có phiên Bình Yên trước đêm đã ghi giấc ngủ (đang có ${calmDays}).` : 'Ngày nào cũng có phiên Bình Yên nên chưa có ngày để so.') : '');
  // Chỉ những ngày có ghi giấc trưa và pin buổi chiều; chia nhóm 30 phút trở xuống và trên 30 phút.
  const napAfternoon = new Map<string, number>(), napDay = new Map<string, number>();
  for (const r of of<EnergyLog>(input.health, 'energy')) if (r.day && typeof r.data.afternoon === 'number') napAfternoon.set(r.day, r.data.afternoon);
  for (const r of of<SleepLog>(input.health, 'sleep')) if (r.day && (r.data.napMinutes ?? 0) > 0) napDay.set(r.day, r.data.napMinutes!);
  const napEnergy = pairResult('nap-energy', join(napDay, napAfternoon, today), p => { const long = p.filter(q => q.x > 30).map(q => q.y), short = p.filter(q => q.x <= 30).map(q => q.y); return long.length >= 3 && short.length >= 3 ? { highLabel: 'Ngủ trưa trên 30 phút', high: score(avg(long)!), lowLabel: 'Từ 30 phút trở xuống', low: score(avg(short)!) } : null; });
  return [sleepMood, waterEnergy, spendMood, calmSleep, napEnergy];
}

// ---------- Độ đều giấc ngủ (thống kê theo vòng tròn 24 giờ, nên 23:30 và 00:30 cách nhau 1 giờ) ----------
export function circularClock(minutes: readonly number[]) {
  if (!minutes.length) return null;
  const angle = (m: number) => m / 1440 * 2 * Math.PI;
  const c = avg(minutes.map(m => Math.cos(angle(m))))!, s = avg(minutes.map(m => Math.sin(angle(m))))!;
  if (Math.hypot(c, s) < 1e-9) return null;
  const mean = ((Math.atan2(s, c) / (2 * Math.PI)) * 1440 + 1440) % 1440;
  const deviation = avg(minutes.map(m => { const d = Math.abs(m - mean) % 1440; return Math.min(d, 1440 - d); }))!;
  return { mean: Math.round(mean) % 1440, deviation: Math.round(deviation) };
}
export const REGULARITY_MIN = 10;
export const regularityLabel = (dev: number) => dev <= 30 ? 'Rất đều' : dev <= 60 ? 'Khá đều' : dev <= 90 ? 'Hơi lệch' : 'Chưa đều';
export function sleepRegularity(items: readonly LifeItem[], today: string, nights = 30) {
  const logs = of<SleepLog>(items, 'sleep').filter(r => r.day! > addDays(today, -nights) && r.day! <= today && r.data.bed && r.data.wake);
  const bed = circularClock(logs.map(r => minutesOf(r.data.bed!))), wake = circularClock(logs.map(r => minutesOf(r.data.wake!)));
  const slept = logs.map(r => sleepMinutes(r.data)).filter((m): m is number => m !== null);
  const enough = logs.length >= REGULARITY_MIN && !!bed && !!wake;
  return { samples: logs.length, need: Math.max(0, REGULARITY_MIN - logs.length), enough, nights, bedMean: bed ? hhmm(bed.mean) : null, wakeMean: wake ? hhmm(wake.mean) : null, bedDeviation: bed?.deviation ?? null, wakeDeviation: wake?.deviation ?? null, average: slept.length ? Math.round(avg(slept)!) : null, label: enough ? regularityLabel(Math.max(bed!.deviation, wake!.deviation)) : null };
}

// ---------- Ngủ trưa (ghi chung vào giấc ngủ của ngày đó) ----------
export const NAP_CHOICES = [15, 20, 30, 45, 60, 90] as const;
export const napOn = (items: readonly LifeItem[], day: string) => { const m = (items.find(i => i.id === sleepId(day))?.data as unknown as SleepLog | undefined)?.napMinutes ?? null; return m && m > 0 ? m : null; };
export function napChange(items: readonly LifeItem[], day: string, minutes: number | null): LifeChange {
  const cur = items.find(i => i.id === sleepId(day))?.data as unknown as SleepLog | undefined;
  const next: SleepLog = { bed: cur?.bed ?? null, wake: cur?.wake ?? null, quality: cur?.quality ?? null, napMinutes: minutes && minutes > 0 ? Math.min(600, Math.round(minutes)) : null, note: cur?.note ?? '' };
  return !next.bed && !next.wake && next.quality === null && next.napMinutes === null && !next.note ? { id: sleepId(day), deleted: true } : sleepChange(day, next);
}
export function napSummary(items: readonly LifeItem[], today: string, days = 30) {
  const rows = of<SleepLog>(items, 'sleep').filter(r => r.day! > addDays(today, -days) && r.day! <= today && (r.data.napMinutes ?? 0) > 0);
  const minutes = rows.map(r => r.data.napMinutes!);
  const week = Array.from({ length: 7 }, (_, i) => { const day = addDays(today, i - 6); return { day, minutes: napOn(items, day) }; });
  return { days: rows.length, average: minutes.length ? Math.round(avg(minutes)!) : null, long: minutes.filter(m => m > 60).length, today: napOn(items, today), week, period: days };
}
export const napDaysTotal = (items: readonly LifeItem[]) => of<SleepLog>(items, 'sleep').filter(r => (r.data.napMinutes ?? 0) > 0).length;

// ---------- Thẻ khẩn cấp ----------
export const EMERGENCY_KEY = 'emg-card';
export const emptyEmergency = (): EmergencyCard => ({ bloodType: null, allergies: '', conditions: '', medications: '', contactName: '', contactPhone: '', contactRelation: '', note: '' });
export const emergencyOf = (items: readonly LifeItem[]) => (items.find(i => i.id === EMERGENCY_KEY && i.kind === 'emergency')?.data as unknown as EmergencyCard | undefined) ?? null;
export const emergencyFilled = (card: EmergencyCard | null) => !!card && (!!card.bloodType || [card.allergies, card.conditions, card.medications, card.contactName, card.contactPhone, card.contactRelation, card.note].some(v => v.trim()));
export const emergencyChange = (card: EmergencyCard): LifeChange => emergencyFilled(card) ? { id: EMERGENCY_KEY, kind: 'emergency', day: null, data: card as unknown as Record<string, unknown> } : { id: EMERGENCY_KEY, deleted: true };
// Thuốc đang dùng trong Sổ sức khoẻ, để điền nhanh vào thẻ.
export function activeMedsText(items: readonly LifeItem[], today: string) {
  return of<Medication>(items, 'med').filter(m => m.data.active && (!m.data.endDate || m.data.endDate >= today)).map(m => m.data.dosage ? `${m.data.name} (${m.data.dosage})` : m.data.name).join(', ').slice(0, 300);
}
export const telHref = (phone: string) => { const digits = phone.replace(/[^0-9+]/g, ''); return digits.length >= 3 ? `tel:${digits}` : null; };
export function emergencyText(card: EmergencyCard) {
  const line = (label: string, value: string | null) => value && value.trim() ? `${label}: ${value.trim()}` : null;
  const contact = [card.contactName, card.contactRelation ? `(${card.contactRelation})` : '', card.contactPhone].filter(Boolean).join(' ');
  return ['THẺ KHẨN CẤP', line('Nhóm máu', card.bloodType), line('Dị ứng', card.allergies), line('Bệnh nền', card.conditions), line('Thuốc đang dùng', card.medications), line('Người liên hệ', contact), line('Ghi chú', card.note)].filter(Boolean).join('\n');
}

// ---------- Bình Yên: gợi ý Buông bỏ khi lòng đang nặng ----------
export function lowMoodToday(moodItems: readonly LifeItem[], today: string, picked: number | null = null) {
  const entry = moodEntryOf(moodItems, today), logs = of<CalmLog>(moodItems, 'calmlog').filter(r => r.day === today);
  const lowEntry = !!entry && (LOW_FEELINGS.includes(entry.feeling) || (entry.energy !== null && entry.energy <= 2));
  const lowPick = (picked !== null && picked <= 2) || logs.some(r => r.data.moodBefore !== null && r.data.moodBefore <= 2);
  return { low: lowEntry || lowPick, released: logs.some(r => r.data.kind === 'guided' && r.data.detail === 'buong-bo'), feeling: entry?.feeling ?? null };
}

// ---------- Trộn âm: ghi lại tổ hợp trong một chi tiết ngắn ("rain-ocean-pad") ----------
export const mixDetail = (sound: CalmCorner['sound'], sound2: CalmCorner['sound'] | null, pad: boolean) => [sound, ...(sound2 && sound2 !== sound ? [sound2] : []), ...(pad ? ['pad'] : [])].join('-');
export const isMix = (detail: string) => detail.includes('-');

// ---------- Tổng kết hành trình 7 ngày ----------
export function programSummary(run: CalmRun | null, moodItems: readonly LifeItem[], today: string) {
  const st = calmState(run, today);
  if (!st.started) return null;
  const end = st.run.finishedAt ?? today;
  const logs = of<CalmLog>(moodItems, 'calmlog').filter(r => r.day! >= st.run.startDate && r.day! <= end);
  const rated = logs.map(r => r.data.peaceAfter).filter((p): p is number => p !== null);
  return {
    finished: st.finished, startDate: st.run.startDate, finishedAt: st.run.finishedAt, spanDays: dayDiff(st.run.startDate, end) + 1,
    completed: st.completed, currentDay: st.finished ? null : st.nextDay, behind: st.behind,
    completedRuns: st.run.completedRuns, totalAnswers: st.run.totalAnswers,
    sessions: logs.length, minutes: Math.round(logs.reduce((s, r) => s + r.data.seconds, 0) / 60), peace: rated.length ? round1(avg(rated)!) : null,
    days: st.days.filter(d => d.status === 'done').map(d => ({ day: d.day, theme: d.theme, completedDate: d.completedDate, answer: d.answer })),
  };
}

// ---------- Quyết định theo chủ đề ----------
export function decisionTopicStats(reflectItems: readonly LifeItem[]) {
  const rows = of<Decision>(reflectItems, 'decision'), known = new Set(DECISION_TOPICS.map(([k]) => k));
  const topics = DECISION_TOPICS.map(([key, label]) => {
    const mine = rows.filter(r => (known.has(r.data.topic) ? r.data.topic : 'other') === key);
    const ratings = mine.map(r => r.data.rating).filter((x): x is number => x !== null);
    return { key, label, count: mine.length, reviewed: mine.filter(r => r.data.reviewedOn).length, rated: ratings.length, average: ratings.length ? round1(avg(ratings)!) : null };
  }).filter(t => t.count).sort((a, b) => b.count - a.count || a.label.localeCompare(b.label, 'vi'));
  const ranked = topics.filter(t => t.rated >= 2).sort((a, b) => b.average! - a.average!);
  return { total: rows.length, topics, topicCount: topics.length, best: ranked.length >= 2 ? ranked[0]! : null, weakest: ranked.length >= 2 ? ranked[ranked.length - 1]! : null };
}

// ---------- Ngày này các năm trước: ký ức tròn năm và nhật ký tối cùng ngày ----------
export const ROUND_YEARS: ReadonlySet<number> = new Set([10, 20, 25, 30, 40, 50]);
export type OnThisDayEntry = { id: string; kind: 'memory' | 'journal'; year: number; yearsAgo: number; title: string; text: string; round: boolean };
const excerpt = (s: string, n = 220) => { const t = s.trim().replace(/\s+/g, ' '); return t.length > n ? t.slice(0, n).trimEnd() + '…' : t; };
export function onThisDayAll(reflectItems: readonly LifeItem[], eveningItems: readonly LifeItem[], today: string): OnThisDayEntry[] {
  const year = Number(today.slice(0, 4)), month = Number(today.slice(5, 7)), dom = Number(today.slice(8, 10)), md = today.slice(5);
  const out: OnThisDayEntry[] = [];
  for (const r of of<Memory>(reflectItems, 'memory')) {
    const m = r.data;
    if (m.approx || m.year === null || m.month !== month || m.dayOfMonth !== dom || m.year >= year) continue;
    const ago = year - m.year;
    out.push({ id: r.id, kind: 'memory', year: m.year, yearsAgo: ago, title: m.title, text: excerpt(m.story) || [m.place, m.people].filter(Boolean).join(' · '), round: ROUND_YEARS.has(ago) });
  }
  for (const r of of<EveningEntry>(eveningItems, 'entry')) {
    const day = r.day ?? r.id.slice(1);
    if (day.slice(5) !== md || day >= today) continue;
    const e = r.data, text = excerpt(e.oneLine || e.note || e.gratitude.join(' · ') || e.learned);
    if (!text) continue;
    const y = Number(day.slice(0, 4));
    out.push({ id: r.id, kind: 'journal', year: y, yearsAgo: year - y, title: e.oneLine && e.note ? excerpt(e.oneLine, 80) : 'Nhật ký tối hôm đó', text: e.oneLine && e.note ? excerpt(e.note) : text, round: false });
  }
  return out.sort((a, b) => b.year - a.year || (a.kind === b.kind ? 0 : a.kind === 'memory' ? -1 : 1));
}

// ---------- Huy hiệu ----------
export function wellbeingBadgeCounts(books: { health?: readonly LifeItem[]; mood?: readonly LifeItem[]; reflect?: readonly LifeItem[]; money?: readonly LifeItem[]; water?: readonly WaterRow[]; waterGoal?: number }, today: string) {
  const reg = sleepRegularity(books.health ?? [], today);
  return {
    emergency: emergencyFilled(emergencyOf(books.health ?? [])) ? 1 : 0,
    napDays: napDaysTotal(books.health ?? []),
    sleepRegular: reg.enough && reg.bedDeviation !== null && reg.bedDeviation <= 45 ? 1 : 0,
    pairsReady: correlations(books, today).filter(p => p.enough).length,
    calmMix: of<CalmLog>(books.mood, 'calmlog').filter(r => r.data.kind === 'scene' && isMix(r.data.detail)).length,
    decisionTopics: decisionTopicStats(books.reflect ?? []).topicCount,
  };
}
