import test from 'node:test';
import assert from 'node:assert/strict';
import { checkLifeChange } from '../lib/life-spaces.ts';
import { contentChange, contentMonth, contentStats, contentStatusChange, contentViews, nextContentStatus, projectAddMilestone, projectAddTask, projectChange, projectFromTemplate, projectMoveMilestone, projectRemoveMilestone, projectStatusChange, projectToggleTask, projectViews, PROJECT_TEMPLATES, visionAdd, visionChange, visionViews, watchChange, watchDoneChange, watchPick, watchViews } from '../lib/growth-more.ts';
import { deletePack, deletePlan, logChange, logFromPlan, packChange, packageViews, planChange, weekdaysText, workoutWeek } from '../lib/workouts.ts';
import { P30_TASKS, p30Change, p30Close, p30Mark, p30Reset, p30RunOf, p30Signals, p30Start, p30View } from '../lib/program30.ts';
import { monthlyRitual, ritualChange, ritualCheck, ritualDue, yearEndChange, yearEndCheck, yearEndGuide, yearEndToggleClean, yearReview, yearStory } from '../lib/review.ts';
import { lifeTimeline, personalRecords } from '../lib/records.ts';
import { addDays } from '../lib/health-records.ts';

const T = '2026-11-29';
const store = (space, changes, items = []) => {
  const map = new Map(items.map(i => [i.id, i]));
  for (const c of changes) { const r = checkLifeChange(space, c); assert.equal(r.ok, true, space + ' ' + JSON.stringify(c).slice(0, 300) + (r.reason ?? '')); if (r.change.deleted) map.delete(c.id); else map.set(c.id, r.change); }
  return [...map.values()];
};
const refused = (space, change) => assert.equal(checkLifeChange(space, change).ok, false, JSON.stringify(change).slice(0, 200));
const habit = (id, name, createdDay = '2026-01-01') => ({ id, kind: 'habit', day: null, data: { name, note: '', tone: 'mint', weeklyTarget: null, ifTrigger: '', ifAction: '', dailyTarget: null, dailyUnit: '', adaptReduced: false, origDailyTarget: null, adaptDismissedUntil: null, createdDay, order: 0 } });
const check = (h, d) => ({ id: `${h}.${d}`, kind: 'check', day: d, data: { habitId: h } });

test('watchlist: priority first, a pick that fits the free time, done this year', () => {
  let items = store('learning', [
    watchChange(null, { title: 'Phim dài', kind: 'phim', estMinutes: 150, priority: 'cao', note: '', doneDate: null }),
    watchChange(null, { title: 'Bài viết ngắn', kind: 'bai-viet', estMinutes: 10, priority: 'thuong', note: '', doneDate: null }),
    watchChange(null, { title: 'Video 20 phút', kind: 'video', estMinutes: 20, priority: 'cao', note: '', doneDate: null }),
  ]);
  const v = watchViews(items, T);
  assert.deepEqual(v.pending.map(r => r.data.title), ['Video 20 phút', 'Phim dài', 'Bài viết ngắn']);
  assert.equal(v.pendingMinutes, 180);
  assert.equal(watchPick(items, T, 15).data.title, 'Bài viết ngắn');
  assert.equal(watchPick(items, T, 30).data.title, 'Video 20 phút');
  assert.equal(watchPick(items, T, 5), null);
  items = store('learning', [watchDoneChange(v.pending[0], T)], items);
  assert.deepEqual([watchViews(items, T).doneThisYear, watchViews(items, T).minutesThisYear], [1, 20]);
  refused('learning', watchChange(null, { title: 'X', kind: 'podcast', estMinutes: 0, priority: 'cao', note: '', doneDate: null }));
});

test('projects: milestones and tasks in one record, progress, order and done', () => {
  const tpl = projectFromTemplate(PROJECT_TEMPLATES[0]);
  let items = store('goals', [projectChange(null, { ...tpl, deadline: '2026-12-31' })]);
  let p = projectViews(items, T)[0];
  assert.deepEqual([p.total, p.done, p.pct, p.daysLeft, p.groups.length], [5, 0, 0, 32, 2]);
  assert.equal(p.next.title, 'Chọn một giáo trình hoặc app');
  items = store('goals', [projectToggleTask(p, p.next.key, T)], items);
  p = projectViews(items, T)[0];
  assert.deepEqual([p.done, p.pct, p.weekDone], [1, 20, 1]);
  const added = projectAddTask(p, 'Xem phim không phụ đề', null);
  items = store('goals', [added], items);
  p = projectViews(items, T)[0];
  assert.equal(p.groups.at(-1).title, 'Việc lẻ');
  items = store('goals', [projectAddMilestone(p, 'Giai đoạn 3')], items);
  p = projectViews(items, T)[0];
  const moved = projectMoveMilestone(p, p.data.milestones[2].key, -1);
  items = store('goals', [moved], items);
  p = projectViews(items, T)[0];
  assert.equal(p.data.milestones[1].title, 'Giai đoạn 3');
  items = store('goals', [projectRemoveMilestone(p, p.data.milestones[0].key)], items);
  p = projectViews(items, T)[0];
  assert.equal(p.data.tasks.filter(t => t.milestone === null).length, 4);
  assert.equal(typeof projectAddTask(p, '  ', null), 'string');
  items = store('goals', [projectStatusChange(p, 'done', T)], items);
  assert.equal(projectViews(items, T)[0].data.doneDate, T);
  refused('goals', projectChange(null, { ...tpl, tasks: [{ key: 'abcd', milestone: 'nope', title: 'x', done: false, doneDate: null }] }));
});

test('content calendar: pipeline, late items, month grid and on-time rate', () => {
  let items = store('goals', [
    contentChange(null, { title: 'Video dọn phòng 15 phút', platform: 'TikTok', plannedDate: '2026-11-25', status: 'draft', publishedDate: null, note: '' }),
    contentChange(null, { title: 'Bài chi tiêu tháng 11', platform: 'Facebook', plannedDate: '2026-11-28', status: 'filmed', publishedDate: null, note: '' }),
    contentChange(null, { title: 'Ý tưởng chưa xếp', platform: 'YouTube', plannedDate: null, status: 'idea', publishedDate: '2026-11-01', note: '' }),
  ]);
  const v = contentViews(items, T);
  assert.equal(v.rows.find(r => r.data.status === 'idea').data.publishedDate, null);
  assert.equal(v.open[0].late, true);
  assert.equal(nextContentStatus('filmed'), 'published');
  items = store('goals', [contentStatusChange(v.open[1], 'published', T)], items);
  const s = contentStats(items, T);
  assert.deepEqual([s.thisMonth, s.total, s.onTimeRate], [1, 1, 0]);
  const grid = contentMonth(items, '2026-11');
  assert.equal(grid.length % 7, 0);
  assert.equal(grid.find(c => c && c.day === '2026-11-29').items[0].data.title, 'Bài chi tiêu tháng 11');
});

test('vision board: goals pinned with progress, inspiration notes, at most 24', () => {
  const goal = { id: 'gsamplegoal01', kind: 'goal', day: null, data: { title: 'Tiết kiệm 20 triệu', detail: '', unit: 'triệu', target: 20, current: 5, deadline: null, done: false, archived: false } };
  let board = { focusNote: 'Sống chậm', items: [] };
  board = visionAdd(board, { kind: 'goal', goalId: goal.id, title: 'Tiết kiệm 20 triệu', note: '' });
  board = visionAdd(board, { kind: 'inspiration', goalId: null, title: 'Chuyến đi Đà Lạt', note: 'Ảnh đồi thông' });
  const items = store('goals', [goal, visionChange('2027', board)]);
  const v = visionViews(items, '2027', T);
  assert.deepEqual(v.items.map(i => i.pct), [25, null]);
  assert.equal(v.unpinned.length, 0);
  assert.equal(visionChange('2027', { focusNote: '', items: [] }).deleted, true);
  let full = { focusNote: '', items: [] };
  for (let i = 0; i < 24; i++) full = visionAdd(full, { kind: 'inspiration', goalId: null, title: 'x' + i, note: '' });
  assert.equal(typeof visionAdd(full, { kind: 'inspiration', goalId: null, title: 'y', note: '' }), 'string');
  refused('goals', visionChange('2027', { focusNote: '', items: [{ key: 'abcd', kind: 'goal', goalId: null, title: 'x', note: '' }] }));
});

test('workouts: today plan, week and month totals, packs that count down, deletes keep logs', () => {
  const run = planChange(null, { name: 'Chạy bộ sáng', kind: 'chay-bo', weekdays: [0, 3], minutes: 30, note: '' });
  const gym = planChange(null, { name: 'Gym', kind: 'gym', weekdays: [2], minutes: 60, note: '' });
  const pack = packChange(null, { name: 'Gói gym 20 buổi', total: 20, usedBefore: 3, expiry: '2027-01-29', active: true, note: '' });
  let items = store('health', [run, gym, pack, logChange(null, '2026-11-24', { name: 'Gym', kind: 'gym', minutes: 70, planId: gym.id, packageId: pack.id, note: '' }), logChange(null, '2026-11-15', { name: 'Đi bộ', kind: 'di-bo', minutes: 40, planId: null, packageId: null, note: '' })]);
  let w = workoutWeek(items, T);
  assert.deepEqual([w.sessions, w.minutes, w.plannedSessions, w.plannedMinutes], [1, 70, 3, 120]);
  assert.deepEqual(w.dueToday.map(p => p.data.name), ['Chạy bộ sáng']);
  assert.equal(weekdaysText([0, 3]), 'T4, CN');
  items = store('health', [logFromPlan(w.dueToday[0], T)], items);
  w = workoutWeek(items, T);
  assert.deepEqual([w.dueToday.length, w.sessions, w.streak, w.monthSessions], [0, 2, 1, 3]);
  const pk = packageViews(items, T)[0];
  assert.deepEqual([pk.used, pk.left, pk.daysLeft, pk.usable], [4, 16, 61, true]);
  items = store('health', deletePlan(items, gym.id), items);
  items = store('health', deletePack(items, pack.id), items);
  assert.equal(workoutWeek(items, T).sessions, 2);
  refused('health', planChange(null, { name: 'X', kind: 'gym', weekdays: [1, 1], minutes: 30, note: '' }));
  refused('health', packChange(null, { name: 'X', total: 5, usedBefore: 6, expiry: null, active: true, note: '' }));
});

test('30-day program: auto days from data, hand marks in order, close once, season 2', () => {
  assert.equal(P30_TASKS.s1.length, 30);
  assert.equal(P30_TASKS.s2.length, 30);
  const start = '2026-11-26';
  const books = { habits: store('habits', [habit('hsamplehab001', 'Đi bộ'), check('hsamplehab001', start)]), money: store('money', [{ id: 'xsampleexp0001', kind: 'expense', day: '2026-11-27', data: { amount: 30000, category: 'Ăn uống', note: '', method: null, emotion: null } }]) };
  let run = p30Start(start, null);
  let signals = p30Signals(books);
  let v = p30View('s1', run, signals, T);
  assert.deepEqual(v.days.slice(0, 5).map(d => d.status), ['done', 'done', 'open', 'open', 'locked']);
  assert.equal(v.days[0].doneVia, 'auto');
  assert.equal(v.currentDay, 4);
  assert.equal(p30Mark('s1', run, signals, T, 4, '').ok, false);
  assert.equal(p30Mark('s1', run, signals, T, 5, '').reason, 'Ngày này chưa mở. Mỗi ngày lộ trình mở thêm một ngày, mai quay lại nhé.');
  let r = p30Mark('s1', run, signals, T, 3, 'Uống được 1,2 lít');
  assert.equal(r.ok, true);
  run = r.run;
  let items = store('goals', [p30Change('s1', run)]);
  assert.equal(p30RunOf(items, 's1').marks['3'].note, 'Uống được 1,2 lít');
  // Mark the rest by hand on day 30 and close the run once.
  const end = addDays(start, 29);
  for (let d = 4; d <= 30; d++) { r = p30Mark('s1', run, signals, end, d, ''); assert.equal(r.ok, true, String(d)); run = r.run; }
  const closed = p30Close('s1', run, signals, end);
  assert.deepEqual([closed.finishedAt, closed.runs], [end, 1]);
  assert.equal(p30Close('s1', closed, signals, end), null);
  assert.equal(p30Mark('s1', closed, signals, end, 1, '').ok, false);
  items = store('goals', [p30Change('s1', closed)], items);
  const reset = p30Reset(closed);
  assert.deepEqual([reset.startDate, reset.runs], [null, 1]);
  assert.equal(p30View('s1', reset, signals, end).started, false);
  refused('goals', p30Change('s1', { startDate: null, marks: {}, finishedAt: end, runs: 0 }));
});

test('monthly ritual: last month numbers, budgets, bills, focus and four steps', () => {
  const money = store('money', [
    { id: 'xsampleexp0002', kind: 'expense', day: '2026-11-10', data: { amount: 2000000, category: 'Ăn uống', note: '', method: null, emotion: null } },
    { id: 'isampleinc0001', kind: 'income', day: '2026-11-05', data: { amount: 9000000, source: 'Lương', note: '' } },
    { id: 'bud-an-uong', kind: 'budget', day: null, data: { category: 'Ăn uống', limit: 3000000 } },
  ]);
  const habits = store('habits', [habit('hsamplehab001', 'Đi bộ'), check('hsamplehab001', '2026-11-03'), check('hsamplehab001', '2026-11-04')]);
  let reflect = [];
  let r = monthlyRitual({ money, habits, reflect }, '2026-12', '2026-12-02');
  assert.deepEqual([r.prev.spent, r.prev.income, r.prev.balance, r.prev.checkins], [2000000, 9000000, 7000000, 2]);
  assert.deepEqual(r.budgets.map(b => [b.category, b.limit, b.spent]), [['Ăn uống', 3000000, 0]]);
  assert.equal(r.done, 0);
  assert.equal(ritualDue({ money, habits, reflect }, '2026-12-02'), true);
  reflect = store('reflect', [ritualCheck(reflect, '2026-12', 'review'), ritualChange('2026-11', { checks: {}, focus: 'Ngủ trước 23h' })]);
  reflect = store('reflect', [ritualCheck(reflect, '2026-12', 'budget'), ritualCheck(store('reflect', [ritualCheck(reflect, '2026-12', 'budget')], reflect), '2026-12', 'bills')], reflect);
  reflect = store('reflect', [ritualChange('2026-12', { ...monthlyRitual({ money, habits, reflect }, '2026-12', '2026-12-02').ritual, focus: 'Nấu ăn ở nhà 5 ngày/tuần' })], reflect);
  r = monthlyRitual({ money, habits, reflect }, '2026-12', '2026-12-02');
  assert.deepEqual([r.done, r.pct, r.pastFocus[0].focus], [4, 100, 'Ngủ trước 23h']);
  assert.equal(ritualDue({ money, habits, reflect }, '2026-12-02'), false);
  assert.equal(ritualDue({ money, habits, reflect: [] }, '2026-12-09'), false);
});

test('year review, story and the year-end guide', () => {
  const habits = store('habits', [habit('hsamplehab001', 'Đi bộ', '2026-01-01'), ...['2026-03-01', '2026-03-02', '2026-03-03', '2025-12-31'].map(d => check('hsamplehab001', d))]);
  const money = store('money', [{ id: 'isampleinc0002', kind: 'income', day: '2026-03-05', data: { amount: 10000000, source: 'Lương', note: '' } }, { id: 'xsampleexp0003', kind: 'expense', day: '2026-03-06', data: { amount: 4000000, category: 'Nhà ở', note: '', method: null, emotion: null } }]);
  const r = yearReview({ habits, money }, '2026');
  assert.deepEqual([r.totalCheckins, r.activeDays, r.perfectDays, r.bestStreak, r.balance], [3, 3, 3, 3, 6000000]);
  assert.equal(r.topCategory.category, 'Nhà ở');
  assert.equal(r.bestMonth.month, '2026-03');
  assert.match(yearStory(r), /3 lần điểm danh thói quen trong 3 ngày/);
  let reflect = store('reflect', [yearEndCheck([], '2026', 'moneyReport')]);
  reflect = store('reflect', [yearEndToggleClean(reflect, '2026', 'bep', 0)], reflect);
  reflect = store('reflect', [yearEndToggleClean(reflect, '2026', 'bep', 1)], reflect);
  const goals = store('goals', [{ id: 'motto-2027', kind: 'motto', day: null, data: { text: 'Chậm mà chắc' } }]);
  const g = yearEndGuide({ reflect, goals }, '2026');
  assert.deepEqual(g.steps.map(s => s.progress), [0.5, 0.1, 0, 0, 0.5]);
  assert.equal(g.pct, 22);
  refused('reflect', yearEndChange('2026', { checks: {}, cleaning: { bep: [true] } }));
  refused('reflect', ritualChange('2026-13', { checks: {}, focus: '' }));
});

test('personal records with near-record hints, and the life timeline', () => {
  const days = Array.from({ length: 10 }, (_, i) => addDays('2026-10-01', i));
  const habits = store('habits', [habit('hsamplehab001', 'Đọc sách', '2026-09-01'), ...days.map(d => check('hsamplehab001', d)), ...[addDays(T, -6), addDays(T, -5), addDays(T, -4), addDays(T, -3), addDays(T, -2), addDays(T, -1), T].map(d => check('hsamplehab001', d))]);
  const water = [{ day: '2026-11-20', ml: 2600 }, { day: T, ml: 1800 }];
  const recs = personalRecords({ habits, water }, T);
  const streak = recs.find(r => r.key === 'habit-streak');
  assert.deepEqual([streak.value, streak.current, streak.near, streak.date], [10, 7, true, '2026-10-10']);
  assert.match(streak.hint, /còn 3 nữa/);
  const w = recs.find(r => r.key === 'water-day');
  assert.deepEqual([w.value, w.current, w.near], [2600, 1800, true]);
  const timeline = lifeTimeline({ habits, water, goals: store('goals', [{ id: 'hsamplechal01', kind: 'challenge', day: null, data: { title: 'Đi bộ 3 ngày', why: '', days: 3, startDate: '2026-10-30', checkins: ['2026-10-30', '2026-10-31', '2026-11-01'], status: 'done' } }]) }, T);
  assert.ok(timeline.some(e => e.kind === 'level' && e.title === 'Lên cấp Mầm non' && e.date === '2026-10-07'));
  assert.ok(timeline.some(e => e.title === 'Hoàn thành thử thách: Đi bộ 3 ngày' && e.date === '2026-11-01'));
  assert.ok(timeline.some(e => e.kind === 'record' && e.date === '2026-11-20'));
  assert.deepEqual(timeline.map(e => e.date), [...timeline.map(e => e.date)].sort().reverse());
});
