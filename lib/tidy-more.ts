// GĐ10.7 · Dọn nốt: việc trước chuyến đi, chuẩn bị sẵn khi mất đồ, đoạn Bình Yên trong thư tuần của Cò,
// năm bình yên & ký ức, thẻ chữ cho ký ức, và huy hiệu cho những tính năng app đã có.
import type { CalmLog, Challenge, ContentItem, EventBudget, Goal, LifeChange, LifeItem, LostInfo, Memory, MoodEntry, OnlineOrder, PriceLog, Practice, Subscription, TripTask, VisionBoard, WorkoutLog, WorkoutPackage } from './life-spaces.ts';
import { KIND_LABELS, GUIDED_PRESETS } from './calm.ts';
import { MEMORY_STAGES, MEMORY_TAG_LABELS, memoryProfile, stageOf, tagOf } from './memories.ts';
import { personViews } from './people.ts';
import { MOOD_SCORE, napDaysTotal } from './wellbeing-more.ts';

type Row<T> = { id: string; day: string | null; data: T };
const of = <T>(items: readonly LifeItem[] | undefined, kind: string): Row<T>[] => (items ?? []).filter(i => i.kind === kind).map(i => ({ id: i.id, day: i.day, data: i.data as unknown as T }));
const avg = (xs: readonly number[]) => xs.length ? xs.reduce((s, x) => s + x, 0) / xs.length : null;
const round1 = (n: number) => Math.round(n * 10) / 10;
const comma = (n: number) => String(n).replace('.', ',');
const addDays = (day: string, n: number) => { const d = new Date(day + 'T00:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
const minutesText = (seconds: number) => seconds < 60 ? `${Math.round(seconds)} giây` : `${Math.round(seconds / 60)} phút`;

// ---------------------------------------------------------------- Việc trước chuyến đi
export const TRIP_TASK_LIMIT = 20;
export const TRIP_TASK_IDEAS = ['Đặt vé đi và về', 'Đặt chỗ ở', 'Kiểm tra căn cước, giấy tờ', 'Nhờ người trông nhà, cây, thú cưng', 'Sạc đầy pin dự phòng', 'Mua bảo hiểm du lịch', 'Báo ngân hàng nếu đi nước ngoài', 'Đổi ít tiền mặt'] as const;
export const tripTasks = (ev: EventBudget): TripTask[] => ev.trip?.tasks ?? [];
const withTasks = (ev: EventBudget, tasks: TripTask[]): EventBudget => {
  const trip = { destination: '', endDate: null, savingsTarget: null, saved: 0, ...ev.trip };
  if (tasks.length) trip.tasks = tasks; else delete trip.tasks;
  return { ...ev, trip };
};
// Thêm nhiều việc một lần; bỏ qua việc trùng tên (không phân biệt hoa thường) và việc rỗng.
export function addTripTasks(ev: EventBudget, titles: readonly string[]): { ev: EventBudget; added: number; full: boolean } {
  const tasks = [...tripTasks(ev)], seen = new Set(tasks.map(t => t.title.toLocaleLowerCase('vi')));
  let added = 0, full = false;
  for (const raw of titles) {
    const title = raw.replace(/\s+/g, ' ').trim().slice(0, 80);
    if (!title || seen.has(title.toLocaleLowerCase('vi'))) continue;
    if (tasks.length >= TRIP_TASK_LIMIT) { full = true; break; }
    tasks.push({ title, done: false }); seen.add(title.toLocaleLowerCase('vi')); added++;
  }
  return { ev: withTasks(ev, tasks), added, full };
}
export const toggleTripTask = (ev: EventBudget, index: number): EventBudget => withTasks(ev, tripTasks(ev).map((t, i) => i === index ? { ...t, done: !t.done } : t));
export const removeTripTask = (ev: EventBudget, index: number): EventBudget => withTasks(ev, tripTasks(ev).filter((_, i) => i !== index));
export const missingTripIdeas = (ev: EventBudget) => { const have = new Set(tripTasks(ev).map(t => t.title.toLocaleLowerCase('vi'))); return TRIP_TASK_IDEAS.filter(t => !have.has(t.toLocaleLowerCase('vi'))); };
export const tripTaskProgress = (ev: EventBudget) => { const t = tripTasks(ev); return { done: t.filter(x => x.done).length, total: t.length }; };

// ---------------------------------------------------------------- Chuẩn bị sẵn khi mất đồ
export const LOST_KEY = 'lost-guide';
export const LOST_INCIDENTS: readonly string[] = ['phone', 'lost-documents'];
export const emptyLostInfo = (): LostInfo => ({ bankHotline: '', phoneSerial: '', backupDocsLocation: '', note: '' });
export const lostInfoOf = (items: readonly LifeItem[]) => (items.find(i => i.id === LOST_KEY && i.kind === 'lostinfo')?.data as unknown as LostInfo | undefined) ?? null;
export const lostFilledCount = (info: LostInfo | null) => info ? [info.bankHotline, info.phoneSerial, info.backupDocsLocation].filter(v => v.trim()).length : 0;
export const lostInfoChange = (info: LostInfo): LifeChange => Object.values(info).some(v => v.trim()) ? { id: LOST_KEY, kind: 'lostinfo', day: null, data: info as unknown as Record<string, unknown> } : { id: LOST_KEY, deleted: true };

// ---------------------------------------------------------------- Thư tuần của Cò: đoạn Bình Yên
export function calmLetterParagraph(moodItems: readonly LifeItem[] | undefined, from: string, to: string) {
  const logs = of<CalmLog>(moodItems, 'calmlog').filter(r => !!r.day && r.day >= from && r.day <= to);
  if (!logs.length) return null;
  const seconds = logs.reduce((s, r) => s + r.data.seconds, 0);
  const byKind = new Map<CalmLog['kind'], number>();
  for (const r of logs) byKind.set(r.data.kind, (byKind.get(r.data.kind) ?? 0) + 1);
  const top = [...byKind].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))[0]!;
  let kindText = KIND_LABELS[top[0]].toLowerCase();
  if (top[0] === 'guided') {
    const presets = new Map<string, number>();
    for (const r of logs) if (r.data.kind === 'guided') presets.set(r.data.detail, (presets.get(r.data.detail) ?? 0) + 1);
    const best = [...presets].sort((a, b) => b[1] - a[1])[0];
    const label = best && GUIDED_PRESETS.find(p => p.key === best[0])?.label;
    if (label) kindText += ` (hay nhất là “${label}”)`;
  }
  const rated = logs.map(r => r.data.peaceAfter).filter((p): p is number => p !== null);
  const peace = rated.length ? `Sau phiên, bạn tự chấm mức bình yên trung bình ${comma(round1(avg(rated)!))}/5.` : 'Lần tới, chấm mức bình yên sau phiên nhé, để Cò biết kiểu phiên nào hợp với bạn.';
  return `Về Bình Yên: tuần này bạn dành ${minutesText(seconds)} qua ${logs.length} phiên, nhiều nhất là ${kindText}. ${peace}`;
}
export const calmCount = (moodItems: readonly LifeItem[] | undefined, from: string, to: string) => of<CalmLog>(moodItems, 'calmlog').filter(r => !!r.day && r.day >= from && r.day <= to).length;

// ---------------------------------------------------------------- Nhìn lại năm: Bình yên & ký ức
export function yearCalm(moodItems: readonly LifeItem[] | undefined, year: string) {
  const logs = of<CalmLog>(moodItems, 'calmlog').filter(r => r.day?.startsWith(year + '-'));
  if (!logs.length) return null;
  const byKind = { scene: 0, breath: 0, meditation: 0, guided: 0 } as Record<CalmLog['kind'], number>;
  const months = new Map<string, { seconds: number; sessions: number }>();
  for (const r of logs) {
    byKind[r.data.kind]++;
    const m = r.day!.slice(0, 7), cur = months.get(m) ?? { seconds: 0, sessions: 0 };
    months.set(m, { seconds: cur.seconds + r.data.seconds, sessions: cur.sessions + 1 });
  }
  // Tháng nhiều phút nhất; hoà phút thì nhiều phiên hơn; hoà nữa thì tháng sớm hơn.
  const best = [...months].sort((a, b) => b[1].seconds - a[1].seconds || b[1].sessions - a[1].sessions || a[0].localeCompare(b[0]))[0]!;
  const rated = logs.map(r => r.data.peaceAfter).filter((p): p is number => p !== null);
  return { minutes: Math.round(logs.reduce((s, r) => s + r.data.seconds, 0) / 60), sessions: logs.length, byKind, avgPeace: rated.length ? round1(avg(rated)!) : null, bestMonth: Number(best[0].slice(5, 7)), bestMonthMinutes: Math.round(best[1].seconds / 60) };
}
export function yearMemories(reflectItems: readonly LifeItem[] | undefined, year: string) {
  const mems = of<Memory>(reflectItems, 'memory').filter(r => r.data.year === Number(year));
  if (!mems.length) return null;
  const tags = new Map<string, number>();
  for (const r of mems) { const t = MEMORY_TAG_LABELS[tagOf(r.data)]; tags.set(t, (tags.get(t) ?? 0) + 1); }
  // Ký ức nổi bật: nhiều ảnh nhất; nếu chưa có ảnh thì câu chuyện dài nhất.
  const withPhotos = [...mems].sort((a, b) => b.data.photos.length - a.data.photos.length || b.data.story.length - a.data.story.length)[0]!;
  const featured = withPhotos.data.photos.length ? { id: withPhotos.id, title: withPhotos.data.title, why: `nhiều ảnh nhất (${withPhotos.data.photos.length} ảnh)` } : { id: withPhotos.id, title: withPhotos.data.title, why: 'câu chuyện kể dài nhất' };
  const st = stageOf(Number(year), memoryProfile(reflectItems ?? []).birthYear);
  return { total: mems.length, byTag: [...tags].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], 'vi')).map(([label, count]) => ({ label, count })), featured, stage: st.stage !== 'unknown' ? MEMORY_STAGES.find(s => s.key === st.stage)!.label : null, age: st.age };
}

// ---------------------------------------------------------------- Thẻ chữ cho ký ức
export function memoryCardText(memory: Memory, birthYear: number | null) {
  const st = stageOf(memory.year, birthYear);
  const tag = MEMORY_TAG_LABELS[tagOf(memory)], stage = st.stage !== 'unknown' ? MEMORY_STAGES.find(s => s.key === st.stage)!.label : '';
  // Bỏ chặng đời khi chủ đề đã nói cùng ý (vd. "Thời thơ ấu" và "Thơ ấu").
  const band = [memory.year === null ? 'Chưa rõ năm' : `${memory.approx ? 'Khoảng ' : ''}${memory.dayOfMonth && memory.month ? `${memory.dayOfMonth}/${memory.month}/` : memory.month ? `Tháng ${memory.month}/` : ''}${memory.year}`, tag, stage && !tag.toLocaleLowerCase('vi').includes(stage.toLocaleLowerCase('vi')) ? stage : '', st.age !== null ? `${st.age} tuổi` : ''].filter(Boolean).join(' · ');
  const story = memory.story.replace(/\s+/g, ' ').trim();
  return { band, title: memory.title, excerpt: story.length > 420 ? story.slice(0, 419).replace(/\s+\S*$/, '') + '…' : story, footer: [memory.people ? `Cùng ${memory.people}` : '', memory.place].filter(Boolean).join(' · ') };
}

// ---------------------------------------------------------------- Thở 60 giây ở Hôm nay
export const QUICK_BREATH_SECONDS = 60, QUICK_BREATH_MIN = 30;
// Tâm trạng hôm nay (nếu đã ghi) làm "trước phiên", quy ra điểm 1–5 giống phần tương quan.
export const moodBeforeFromToday = (moodItems: readonly LifeItem[], today: string) => { const e = moodItems.find(i => i.id === `md-${today.replace(/-/g, '')}` && i.kind === 'entry')?.data as unknown as MoodEntry | undefined; return e ? MOOD_SCORE[e.feeling] : null; };
// Dưới 30 giây thì không ghi (như quy ước phiên thở); đủ thì ghi một phiên "Thở đều 5-5".
export const quickBreathLog = (seconds: number, moodBefore: number | null, peaceAfter: number | null): CalmLog | null => seconds < QUICK_BREATH_MIN ? null : { kind: 'breath', seconds: Math.min(QUICK_BREATH_SECONDS, Math.round(seconds)), moodBefore, peaceAfter, detail: 'even' };

// ---------------------------------------------------------------- Huy hiệu cho tính năng đã có
export type ToolCounts = { pantryItems: number; boughtCount: number; packReady: number };
export function tidyBadgeCounts(books: { money?: readonly LifeItem[]; learning?: readonly LifeItem[]; goals?: readonly LifeItem[]; people?: readonly LifeItem[]; prices?: readonly LifeItem[]; evening?: readonly LifeItem[]; health?: readonly LifeItem[]; papers?: readonly LifeItem[]; tools?: ToolCounts }, today: string) {
  const subs = of<Subscription>(books.money, 'sub');
  const assets = of<{ kind: string; amount: number }>(books.money, 'asset');
  const content = of<ContentItem>(books.goals, 'content'), published = content.filter(c => c.data.status === 'published');
  const goals = of<Goal>(books.goals, 'goal'), challenges = of<Challenge & { archived?: boolean }>(books.goals, 'challenge');
  const packs = of<WorkoutPackage>(books.health, 'wpack'), wlogs = of<WorkoutLog>(books.health, 'wlog');
  const evenings = new Set(of<unknown>(books.evening, 'entry').map(r => r.day).filter((d): d is string => !!d));
  let eveningStreak = 0;
  for (const d of evenings) { if (evenings.has(addDays(d, -1))) continue; let n = 0; for (let x = d; evenings.has(x); x = addDays(x, 1)) n++; eveningStreak = Math.max(eveningStreak, n); }
  const people = personViews(books.people ?? [], today).filter(v => v.person.cycleDays > 0 && v.last !== null && !v.due);
  return {
    firstBill: of<unknown>(books.money, 'billpay').length,
    trialsResolved: subs.filter(s => s.data.trialEnd !== null && s.data.status !== 'trial').length,
    cashSet: assets.some(a => (a.data.kind === 'cash' || a.data.kind === 'bank') && a.data.amount > 0) ? 1 : 0,
    practiceMinutes: of<Practice>(books.learning, 'practice').reduce((s, r) => s + r.data.minutes, 0),
    inspirations: of<VisionBoard>(books.goals, 'vision').reduce((n, v) => n + v.data.items.filter(i => i.kind === 'inspiration').length, 0),
    archived: goals.filter(g => g.data.archived).length + challenges.filter(c => c.data.archived).length,
    contactsOnTrack: people.length,
    priceLogs: of<PriceLog>(books.prices, 'price').length,
    priceItems: new Set(of<PriceLog>(books.prices, 'price').map(p => p.data.item.trim().toLocaleLowerCase('vi'))).size,
    ordersReceived: of<OnlineOrder>(books.prices, 'order').filter(o => o.data.status === 'da-nhan').length,
    eveningStreak,
    workoutPacks: packs.length,
    packsUsedUp: packs.filter(p => p.data.usedBefore + wlogs.filter(l => l.data.packageId === p.id).length >= p.data.total).length,
    contentIdeas: content.length,
    contentPublished: published.length,
    contentOnTime: published.filter(c => c.data.publishedDate && (!c.data.plannedDate || c.data.publishedDate <= c.data.plannedDate)).length,
    lostFilled: lostFilledCount(lostInfoOf(books.papers ?? [])),
    napFirst: napDaysTotal(books.health ?? []),
    pantryItems: books.tools?.pantryItems ?? 0,
    bought: books.tools?.boughtCount ?? 0,
    packReady: books.tools?.packReady ?? 0,
  };
}
// Đếm từ dữ liệu các công cụ trên máy (Tủ bếp, Đi chợ, Soạn đồ).
export function toolCounts(values: { pantry?: { items?: { used?: boolean }[] }; shopping?: { activity?: { events?: { kind: string; ref: string }[] } }; packing?: { ready?: boolean; activity?: { events?: { kind: string }[] } } }): ToolCounts {
  const bought = new Set((values.shopping?.activity?.events ?? []).filter(e => e.kind === 'bought').map(e => e.ref));
  return {
    pantryItems: (values.pantry?.items ?? []).filter(i => !i.used).length,
    boughtCount: bought.size,
    packReady: values.packing?.ready || (values.packing?.activity?.events ?? []).some(e => e.kind === 'pack-ready') ? 1 : 0,
  };
}
