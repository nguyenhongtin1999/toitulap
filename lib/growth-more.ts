// Chờ xem/đọc, dự án cá nhân có mốc, lịch nội dung sáng tạo và bảng tầm nhìn năm (ported from
// the package's watchlist, projects, content calendar and vision board). Pure helpers.
import type { ContentItem, Goal, LifeChange, LifeItem, Project, ProjectTask, VisionBoard, VisionItem, WatchItem } from './life-spaces.ts';
export type { ContentItem, Project, VisionBoard, WatchItem } from './life-spaces.ts';
import { addDays } from './health-records.ts';

type Row<T> = { id: string; day: string | null; data: T };
const of = <T>(items: readonly LifeItem[], kind: string): Row<T>[] => items.filter(item => item.kind === kind).map(item => ({ id: item.id, day: item.day, data: item.data as unknown as T }));
const rid = (prefix: string) => prefix + Array.from(crypto.getRandomValues(new Uint8Array(12)), b => (b % 36).toString(36)).join('');
export const newKey = () => Array.from(crypto.getRandomValues(new Uint8Array(8)), b => (b % 36).toString(36)).join('');
const diff = (from: string, to: string) => Math.round((Date.parse(to + 'T00:00:00Z') - Date.parse(from + 'T00:00:00Z')) / 86400000);
const change = (id: string, kind: string, data: object): LifeChange => ({ id, kind, day: null, data: data as Record<string, unknown> });
export const minutesText = (m: number) => m >= 60 ? `${Math.floor(m / 60)} giờ${m % 60 ? ` ${m % 60} phút` : ''}` : `${m} phút`;

// ---- Chờ xem/đọc ----
export const WATCH_KIND_LABELS: Record<WatchItem['kind'], string> = { phim: 'Phim', sach: 'Sách', 'bai-viet': 'Bài viết', video: 'Video' };
export const WATCH_PRIORITY_LABELS: Record<WatchItem['priority'], string> = { cao: 'Ưu tiên cao', thuong: 'Thường', thap: 'Thấp' };
const PRIORITY_ORDER: WatchItem['priority'][] = ['cao', 'thuong', 'thap'];
export function watchViews(items: readonly LifeItem[], today: string) {
  const rows = of<WatchItem>(items, 'watch');
  const pending = rows.filter(r => !r.data.doneDate).sort((a, b) => PRIORITY_ORDER.indexOf(a.data.priority) - PRIORITY_ORDER.indexOf(b.data.priority) || (a.data.estMinutes || 9999) - (b.data.estMinutes || 9999) || a.data.title.localeCompare(b.data.title, 'vi'));
  const done = rows.filter(r => r.data.doneDate).sort((a, b) => b.data.doneDate!.localeCompare(a.data.doneDate!));
  const doneYear = done.filter(r => r.data.doneDate!.startsWith(today.slice(0, 4)));
  return { pending, done, pendingMinutes: pending.reduce((s, r) => s + r.data.estMinutes, 0), doneThisYear: doneYear.length, minutesThisYear: doneYear.reduce((s, r) => s + r.data.estMinutes, 0), doneThisMonth: done.filter(r => r.data.doneDate!.startsWith(today.slice(0, 7))).length };
}
// "Có X phút rảnh?": the most important item that fits, then the shortest one.
export function watchPick(items: readonly LifeItem[], today: string, freeMinutes: number | null) {
  const { pending } = watchViews(items, today);
  const fits = freeMinutes === null ? pending : pending.filter(r => r.data.estMinutes > 0 && r.data.estMinutes <= freeMinutes);
  return fits[0] ?? null;
}
export const watchChange = (id: string | null, item: WatchItem) => change(id ?? rid('wl'), 'watch', item);
export const watchDoneChange = (row: Row<WatchItem>, day: string | null) => change(row.id, 'watch', { ...row.data, doneDate: day });

// ---- Dự án cá nhân có mốc ----
export type ProjectView = ReturnType<typeof projectViews>[number];
export function projectViews(items: readonly LifeItem[], today: string) {
  return of<Project>(items, 'project').map(row => {
    const p = row.data, total = p.tasks.length, done = p.tasks.filter(t => t.done).length;
    const daysLeft = p.deadline ? diff(today, p.deadline) : null;
    const groups = [...p.milestones.map(m => ({ key: m.key as string | null, title: m.title, tasks: p.tasks.filter(t => t.milestone === m.key) })), { key: null, title: 'Việc lẻ', tasks: p.tasks.filter(t => t.milestone === null) }]
      .filter(g => g.key !== null || g.tasks.length).map(g => ({ ...g, done: g.tasks.filter(t => t.done).length, complete: g.tasks.length > 0 && g.tasks.every(t => t.done) }));
    const next = p.milestones.map(m => p.tasks.find(t => t.milestone === m.key && !t.done)).find(Boolean) ?? p.tasks.find(t => !t.done) ?? null;
    const weekDone = p.tasks.filter(t => t.doneDate && t.doneDate > addDays(today, -7)).length;
    return { ...row, total, done, pct: total ? Math.round(done / total * 100) : 0, daysLeft, overdue: p.status === 'active' && daysLeft !== null && daysLeft < 0, groups, next, weekDone, milestonesDone: groups.filter(g => g.key !== null && g.complete).length };
  }).sort((a, b) => Number(a.data.status === 'done') - Number(b.data.status === 'done') || (a.data.status === 'done' ? (b.data.doneDate ?? '').localeCompare(a.data.doneDate ?? '') : (a.data.deadline ?? '9999').localeCompare(b.data.deadline ?? '9999')) || a.data.name.localeCompare(b.data.name, 'vi'));
}
export const projectChange = (id: string | null, p: Project) => change(id ?? rid('pj'), 'project', p);
export function projectToggleTask(row: Row<Project>, key: string, today: string) {
  return projectChange(row.id, { ...row.data, tasks: row.data.tasks.map(t => t.key === key ? { ...t, done: !t.done, doneDate: t.done ? null : today } : t) });
}
export function projectAddTask(row: Row<Project>, title: string, milestone: string | null): LifeChange | string {
  const clean = title.trim().slice(0, 120);
  if (!clean) return 'Ghi tên việc.';
  if (row.data.tasks.length >= 80) return 'Một dự án tối đa 80 việc.';
  return projectChange(row.id, { ...row.data, tasks: [...row.data.tasks, { key: newKey(), milestone, title: clean, done: false, doneDate: null }] });
}
export function projectAddMilestone(row: Row<Project>, title: string): LifeChange | string {
  const clean = title.trim().slice(0, 80);
  if (!clean) return 'Ghi tên mốc.';
  if (row.data.milestones.length >= 20) return 'Một dự án tối đa 20 mốc.';
  return projectChange(row.id, { ...row.data, milestones: [...row.data.milestones, { key: newKey(), title: clean }] });
}
// Removing a milestone keeps its tasks as loose tasks; removing a task just drops it.
export const projectRemoveMilestone = (row: Row<Project>, key: string) => projectChange(row.id, { ...row.data, milestones: row.data.milestones.filter(m => m.key !== key), tasks: row.data.tasks.map(t => t.milestone === key ? { ...t, milestone: null } : t) });
export const projectRemoveTask = (row: Row<Project>, key: string) => projectChange(row.id, { ...row.data, tasks: row.data.tasks.filter(t => t.key !== key) });
export function projectMoveMilestone(row: Row<Project>, key: string, step: -1 | 1) {
  const list = [...row.data.milestones], i = list.findIndex(m => m.key === key), j = i + step;
  if (i < 0 || j < 0 || j >= list.length) return null;
  [list[i], list[j]] = [list[j]!, list[i]!];
  return projectChange(row.id, { ...row.data, milestones: list });
}
export const projectStatusChange = (row: Row<Project>, status: Project['status'], today: string) => projectChange(row.id, { ...row.data, status, doneDate: status === 'done' ? today : null });
export const PROJECT_TEMPLATES: { name: string; milestones: { title: string; tasks: string[] }[] }[] = [
  { name: 'Học tiếng Anh giao tiếp', milestones: [{ title: 'Giai đoạn 1: nền tảng', tasks: ['Chọn một giáo trình hoặc app', 'Học 500 từ thông dụng', 'Luyện phát âm 15 phút mỗi ngày'] }, { title: 'Giai đoạn 2: nói', tasks: ['Tìm bạn luyện nói', 'Nói chuyện 10 phút mỗi tuần'] }] },
  { name: 'Làm lại góc làm việc', milestones: [{ title: 'Lên ý tưởng', tasks: ['Đo kích thước góc', 'Lưu 5 ảnh tham khảo', 'Lên ngân sách'] }, { title: 'Thực hiện', tasks: ['Mua bàn ghế', 'Đi dây điện gọn', 'Thêm đèn bàn'] }] },
];
export const projectFromTemplate = (t: typeof PROJECT_TEMPLATES[number]): Project => {
  const milestones = t.milestones.map(m => ({ key: newKey(), title: m.title }));
  return { name: t.name, description: '', deadline: null, status: 'active', doneDate: null, milestones, tasks: t.milestones.flatMap((m, i) => m.tasks.map(title => ({ key: newKey(), milestone: milestones[i]!.key, title, done: false, doneDate: null }) as ProjectTask)) };
};

// ---- Lịch nội dung sáng tạo ----
export const CONTENT_PLATFORMS = ['Facebook', 'TikTok', 'YouTube', 'Instagram', 'Khác'];
export const CONTENT_STATUS_LABELS: Record<ContentItem['status'], string> = { idea: 'Ý tưởng', draft: 'Bản nháp', filmed: 'Đã quay/chụp', published: 'Đã đăng' };
const STATUS_ORDER: ContentItem['status'][] = ['idea', 'draft', 'filmed', 'published'];
export const nextContentStatus = (s: ContentItem['status']) => STATUS_ORDER[STATUS_ORDER.indexOf(s) + 1] ?? null;
export function contentViews(items: readonly LifeItem[], today: string) {
  const rows = of<ContentItem>(items, 'content').map(r => {
    const late = r.data.status !== 'published' && r.data.plannedDate !== null && r.data.plannedDate < today;
    return { ...r, late, onTime: r.data.status === 'published' && r.data.plannedDate !== null && r.data.publishedDate !== null ? r.data.publishedDate <= r.data.plannedDate : null };
  });
  const open = rows.filter(r => r.data.status !== 'published').sort((a, b) => (a.data.plannedDate ?? '9999').localeCompare(b.data.plannedDate ?? '9999') || STATUS_ORDER.indexOf(b.data.status) - STATUS_ORDER.indexOf(a.data.status));
  const published = rows.filter(r => r.data.status === 'published').sort((a, b) => (b.data.publishedDate ?? '').localeCompare(a.data.publishedDate ?? ''));
  return { rows, open, published, counts: STATUS_ORDER.map(s => ({ status: s, count: rows.filter(r => r.data.status === s).length })) };
}
export function contentStats(items: readonly LifeItem[], today: string) {
  const { published } = contentViews(items, today), month = today.slice(0, 7);
  const timed = published.filter(r => r.onTime !== null);
  const platforms = new Map<string, number>();
  for (const r of published) platforms.set(r.data.platform, (platforms.get(r.data.platform) ?? 0) + 1);
  return { thisMonth: published.filter(r => r.data.publishedDate?.startsWith(month)).length, total: published.length, onTimeRate: timed.length ? Math.round(timed.filter(r => r.onTime).length / timed.length * 100) : null, byPlatform: [...platforms].map(([platform, count]) => ({ platform, count })).sort((a, b) => b.count - a.count) };
}
// Month grid (Monday first) with the items planned or published on each day.
export function contentMonth(items: readonly LifeItem[], month: string) {
  const rows = of<ContentItem>(items, 'content');
  const first = month + '-01', lead = (new Date(first + 'T00:00:00Z').getUTCDay() + 6) % 7, days = new Date(Date.UTC(Number(month.slice(0, 4)), Number(month.slice(5, 7)), 0)).getUTCDate();
  const cells: ({ day: string; items: Row<ContentItem>[] } | null)[] = Array.from({ length: lead }, () => null);
  for (let d = 1; d <= days; d++) { const day = `${month}-${String(d).padStart(2, '0')}`; cells.push({ day, items: rows.filter(r => (r.data.status === 'published' ? r.data.publishedDate ?? r.data.plannedDate : r.data.plannedDate) === day) }); }
  while (cells.length % 7) cells.push(null);
  return cells;
}
export const contentChange = (id: string | null, item: ContentItem) => change(id ?? rid('ct'), 'content', item);
export const contentStatusChange = (row: Row<ContentItem>, status: ContentItem['status'], today: string) => contentChange(row.id, { ...row.data, status, publishedDate: status === 'published' ? row.data.publishedDate ?? today : null });

// ---- Bảng tầm nhìn năm ----
export const visionOf = (items: readonly LifeItem[], year: string): VisionBoard => (items.find(i => i.id === `vb-${year}`)?.data as unknown as VisionBoard | undefined) ?? { focusNote: '', items: [] };
export const visionChange = (year: string, board: VisionBoard): LifeChange => board.items.length || board.focusNote.trim() ? change(`vb-${year}`, 'vision', board) : { id: `vb-${year}`, deleted: true };
export function visionViews(items: readonly LifeItem[], year: string, today: string) {
  const board = visionOf(items, year);
  const goals = new Map(of<Goal>(items, 'goal').map(g => [g.id, g.data]));
  return {
    board,
    items: board.items.map((it: VisionItem) => {
      const goal = it.goalId ? goals.get(it.goalId) ?? null : null;
      return { ...it, goal, pct: goal ? (goal.done ? 100 : goal.target ? Math.min(100, Math.round(goal.current / goal.target * 100)) : null) : null };
    }),
    // Goals that are still open and not on the board yet.
    unpinned: [...goals].filter(([id, g]) => !g.archived && !board.items.some(it => it.goalId === id)).map(([id, g]) => ({ id, title: g.title })),
    daysLeft: diff(today, `${year}-12-31`),
  };
}
export const visionAdd = (board: VisionBoard, item: Omit<VisionItem, 'key'>): VisionBoard | string => board.items.length >= 24 ? 'Bảng tầm nhìn tối đa 24 mục.' : { ...board, items: [...board.items, { ...item, key: newKey() }] };
