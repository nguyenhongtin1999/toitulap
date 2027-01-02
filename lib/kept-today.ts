// Mục “Hôm nay cần nhớ” của trang Hôm nay: gom những mốc chính người dùng đã ghi ở các nơi trong app và rơi đúng hôm nay hoặc vài ngày tới.
// Chỉ đọc. Không tự nghĩ ra việc, không đếm điểm danh: thói quen, điểm tuần, tổng kết tuần nằm trong Sổ ghi.
import type { LifeItem } from './life-spaces.ts';
import { blocksOn, nowAndNext } from './day-blocks.ts';
import { choreViews } from './chores.ts';
import { healthToday } from './health-records.ts';
import { sickMode } from './health-more.ts';
import { mergeMeals, slotOf, type Meal } from './meal-merge.ts';
import { peopleToday } from './people.ts';
import { reflectToday } from './reflect.ts';

export type KeptIcon = 'bell' | 'task' | 'due' | 'pill' | 'visit' | 'sick' | 'block' | 'date' | 'people' | 'meal' | 'chores' | 'fix' | 'letter' | 'look';
export type KeptGo =
  | { to: 'reminder'; id: string } | { to: 'due'; target: string; card: boolean }
  | { to: 'app'; app: string; kind: string; title: string; record?: string } | { to: 'book'; part: 'blocks' | null };
export type KeptRow = { key: string; icon: KeptIcon; /** Lúc nào, hay là chuyện gì: vài chữ. */ when: string; title: string; go: KeptGo };
export type KeptSources = {
  day: string; minute: number;
  health: readonly LifeItem[]; people: readonly LifeItem[]; reflect: readonly LifeItem[]; chores: readonly LifeItem[]; plan: readonly LifeItem[]; kitchen: readonly LifeItem[];
  meals: readonly Meal[];
  reminders: readonly { id: string; title: string; time: string; occurrence: string }[];
  tasks: readonly { id: string; text: string }[];
  due: readonly { key: string; title: string; due: { daysLeft: number }; target: string; card?: boolean }[];
  fixes: readonly { fix: { ref: string; title: string }; follow: { kind: string } }[];
};
const clock = (time: string) => time.replace(/^0/, ''), hhmm = (minute: number) => `${String(Math.floor(minute / 60)).padStart(2, '0')}:${String(minute % 60).padStart(2, '0')}`;
const ahead = (days: number) => days < 0 ? 'Trễ hạn' : days === 0 ? 'Hôm nay' : days === 1 ? 'Mai' : `${days} ngày`;
const first = (names: readonly string[], rest: string) => names.length <= 2 ? names.join(', ') : `${names.slice(0, 2).join(', ')}, thêm ${names.length - 2} ${rest}`;
/** Bữa nào còn ở phía trước. Bữa phụ thì lúc nào cũng hiện. */
const MEAL_ENDS = { sang: 630, trua: 840, toi: 1290, phu: 1440 } as const, MEAL_WHEN = { sang: 'Bữa sáng', trua: 'Bữa trưa', toi: 'Bữa tối', phu: 'Ăn thêm' } as const;

export function keptToday(from: KeptSources): KeptRow[] {
  const { day, minute } = from, rows: KeptRow[] = [], now = hhmm(minute);
  // Sức khoẻ đứng đầu.
  if (sickMode(from.health).since) rows.push({ key: 'sick', icon: 'sick', when: 'Ngày ốm', title: 'Nghỉ, uống đủ nước, ăn nhẹ', go: { to: 'book', part: null } });
  const health = healthToday(from.health, day), records = { to: 'app', app: 'health', kind: 'health:records', title: 'Sổ sức khoẻ' } as const;
  if (health.left > 0) rows.push({ key: 'dose', icon: 'pill', when: 'Thuốc', title: `Còn ${health.left} liều: ${first([...new Set(health.doses.flatMap(group => group.rows.filter(row => !row.taken).map(row => row.name)))], 'loại')}`, go: records });
  const visits = (from: number, to: number): KeptRow[] => health.visits.filter(row => row.due.daysLeft >= from && row.due.daysLeft <= to).map(row => ({ key: `visit:${row.id}${row.kind}`, icon: 'visit', when: ahead(row.due.daysLeft), title: row.title, go: records }));
  rows.push(...visits(-Infinity, 0));
  // Những gì có giờ thì xếp theo giờ.
  const { current, next } = nowAndNext(blocksOn(from.plan, day), now), block = current ?? next;
  rows.push(...[
    ...from.reminders.filter(row => row.occurrence === day).map(row => ({ at: row.time, row: { key: `r:${row.id}`, icon: 'bell' as const, when: clock(row.time), title: row.title, go: { to: 'reminder' as const, id: row.id } } })),
    ...(block ? [{ at: block.data.start, row: { key: `b:${block.id}`, icon: 'block' as const, when: current ? 'Bây giờ' : clock(block.data.start), title: block.data.title, go: { to: 'book' as const, part: 'blocks' as const } } }] : []),
  ].sort((a, b) => a.at.localeCompare(b.at)).map(item => item.row));
  const people = peopleToday(from.people, day), contacts = { to: 'app', app: 'people', kind: 'app', title: 'Giữ liên lạc' } as const;
  for (const view of people.dates.filter(view => view.daysLeft === 0)) rows.push({ key: `p:${view.id}`, icon: 'date', when: 'Hôm nay', title: view.date.title, go: contacts });
  rows.push(...from.tasks.map(task => ({ key: `t:${task.id}`, icon: 'task' as const, when: 'Hôm nay', title: task.text, go: { to: 'app' as const, app: 'tasks', kind: 'task', title: 'Việc', record: task.id } })));
  rows.push(...from.due.map(row => ({ key: `d:${row.key}`, icon: 'due' as const, when: ahead(row.due.daysLeft), title: row.title, go: { to: 'due' as const, target: row.target, card: !!row.card } })));
  rows.push(...visits(1, 3));
  // Thực đơn đã lên cho hôm nay, mỗi bữa một dòng.
  const meals = mergeMeals(from.meals.filter(meal => meal.day === day), from.kitchen).filter(meal => meal.day === day && meal.status !== 'eaten');
  for (const slot of ['sang', 'trua', 'toi', 'phu'] as const) { const names = meals.filter(meal => slotOf(meal) === slot).map(meal => meal.title); if (names.length && minute < MEAL_ENDS[slot]) rows.push({ key: `m:${slot}`, icon: 'meal', when: MEAL_WHEN[slot], title: first(names, 'món'), go: { to: 'app', app: 'meal', kind: 'life:plan', title: 'Thực đơn' } }); }
  const chores = choreViews(from.chores, day).filter(view => view.due);
  if (chores.length) rows.push({ key: 'chores', icon: 'chores', when: 'Việc nhà', title: first(chores.map(view => view.chore.title), 'việc'), go: { to: 'app', app: 'homecare', kind: 'house-chores', title: 'Việc nhà' } });
  for (const { fix, follow } of from.fixes) rows.push({ key: `f:${fix.ref}`, icon: 'fix', when: follow.kind === 'waiting' ? 'Hỏi lại' : 'Làm tiếp', title: fix.title.replace(/\.$/, ''), go: { to: 'app', app: 'fixes', kind: `life:fix:${fix.ref}`, title: 'Gỡ rối nhanh' } });
  const looks = reflectToday(from.reflect, day), memory = { to: 'app', app: 'reflect', kind: 'app', title: 'Ký ức' } as const;
  for (const view of looks.letters) rows.push({ key: `l:${view.id}`, icon: 'letter', when: 'Mở thư', title: view.letter.title, go: memory });
  for (const view of looks.decisions) rows.push({ key: `q:${view.id}`, icon: 'look', when: 'Xem lại', title: view.d.title, go: memory });
  for (const view of people.dates.filter(view => view.daysLeft > 0)) rows.push({ key: `p:${view.id}`, icon: 'date', when: ahead(view.daysLeft), title: view.date.title, go: contacts });
  if (people.people.length) rows.push({ key: 'people', icon: 'people', when: 'Hỏi thăm', title: first(people.people.map(view => view.person.name), 'người'), go: contacts });
  return rows;
}
