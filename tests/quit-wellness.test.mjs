import test from 'node:test';
import assert from 'node:assert/strict';
import { checkLifeChange } from '../lib/life-spaces.ts';
import { deleteQuit, hoursText, limitChange, parseMinutes, quitChange, quitLogChange, quitViews, screenChange, screenLimit, screenWeek } from '../lib/quit.ts';
import { addWater, goalChange, partOfDay, setEnergy, waterGoal, waterOn, wellnessWeek } from '../lib/wellness.ts';
import { scoreWeek } from '../lib/self-score.ts';

const T = '2026-11-29';
const store = (space, changes, items = []) => {
  const map = new Map(items.map(i => [i.id, i]));
  for (const c of changes) { const r = checkLifeChange(space, c); assert.equal(r.ok, true, JSON.stringify(c) + (r.reason ?? '')); if (r.change.deleted) map.delete(c.id); else map.set(c.id, r.change); }
  return [...map.values()];
};

test('water adds up per day, never below zero, and the goal can change', () => {
  let items = store('health', [addWater([], T, 250)]);
  items = store('health', [addWater(items, T, 500)], items);
  assert.equal(waterOn(items, T), 750);
  items = store('health', [addWater(items, T, -1000)], items);
  assert.equal(waterOn(items, T), 0);
  assert.equal(items.length, 0, 'zero removes the row');
  assert.equal(waterGoal(items), 2000);
  items = store('health', [goalChange(2500)], items);
  assert.equal(waterGoal(items), 2500);
  assert.equal(checkLifeChange('health', goalChange(100)).ok, false);
  assert.equal(checkLifeChange('health', { id: 'wt-20261129', kind: 'water', day: '2026-11-28', data: { ml: 100 } }).ok, false, 'id and day must match');
});

test('energy keeps three parts of the day and the week sums up', () => {
  let items = store('health', [setEnergy([], T, 'morning', 4)]);
  items = store('health', [setEnergy(items, T, 'evening', 2)], items);
  items = store('health', [addWater(items, '2026-11-28', 2000), addWater(items, T, 1000)], items);
  const w = wellnessWeek(items, T);
  assert.equal(w.energyAvg, 3);
  assert.equal(w.byPart.morning, 4);
  assert.equal(w.byPart.afternoon, null);
  assert.equal(w.goalDays, 1);
  assert.equal(w.waterAvg, 1500);
  items = store('health', [setEnergy(items, T, 'morning', null), setEnergy(items, T, 'evening', null)], items);
  assert.equal(items.some(i => i.kind === 'energy'), true, 'second change was built from the old row');
  assert.equal(partOfDay(7), 'morning'); assert.equal(partOfDay(13), 'afternoon'); assert.equal(partOfDay(21), 'evening');
  assert.equal(checkLifeChange('health', { id: 'en-20261129', kind: 'energy', day: T, data: { morning: 6, afternoon: null, evening: null } }).ok, false);
});

test('water and energy feed the health area of the week score', () => {
  const items = store('health', [addWater([], '2026-11-27', 1000), addWater([], '2026-11-28', 2000), setEnergy([], '2026-11-28', 'morning', 4)]);
  const health = scoreWeek({ health: items }, '2026-11-23', T).areas.find(a => a.key === 'health');
  // water 1500/2000 = 0,75; energy 4/5 = 0,8 => 78
  assert.equal(health.score, 78);
  assert.match(health.detail, /nước 1\.500\/2\.000 ml/);
});

test('a slip restarts the run from the next day and money counts clean days', () => {
  const q = quitChange('qmilkteaa0001', { name: 'Trà sữa', dailyCost: 35000, startDate: '2026-11-20', note: '', archived: false });
  let items = store('quit', [q, quitLogChange('qmilkteaa0001', '2026-11-24', 'slip'), quitLogChange('qmilkteaa0001', '2026-11-26', 'craving')]);
  let [v] = quitViews(items, T);
  assert.deepEqual([v.totalDays, v.cleanDays, v.currentStreak, v.bestStreak, v.slips, v.cravings, v.moneySaved], [10, 9, 5, 5, 1, 1, 315000]);
  items = store('quit', [quitLogChange('qmilkteaa0001', T, 'slip')], items);
  [v] = quitViews(items, T);
  assert.equal(v.currentStreak, 0);
  assert.equal(v.slippedToday, true);
  const later = quitViews(store('quit', [quitChange('qfuture000001', { name: 'Thuốc lá', dailyCost: 0, startDate: '2026-12-01', note: '', archived: false })]), T)[0];
  assert.equal(later.started, false);
  assert.equal(later.cleanDays, 0);
  assert.equal(deleteQuit(items, 'qmilkteaa0001').length, 4);
  assert.equal(checkLifeChange('quit', { id: 'uaaaaaaaaaa1', kind: 'log', day: T, data: { quitId: 'nope', kind: 'slip' } }).ok, false);
});

test('screen time compares the last 7 days with the limit', () => {
  const days = ['2026-11-23', '2026-11-24', '2026-11-25', '2026-11-26'];
  let items = store('quit', days.map((d, i) => screenChange(d, 200 + i * 60)));
  assert.equal(screenLimit(items), 300);
  let w = screenWeek(items, T);
  assert.deepEqual([w.logged7, w.over7, w.avg7, w.today], [4, 2, 290, null]);
  items = store('quit', [limitChange(240), screenChange(T, 95)], items);
  w = screenWeek(items, T);
  assert.deepEqual([w.limit, w.over7, w.today], [240, 3, 95]);
  assert.equal(w.days.length, 14);
  assert.equal(checkLifeChange('quit', screenChange(T, 2000)).ok, false);
  assert.equal(checkLifeChange('quit', limitChange(5)).ok, false);
});

test('minutes can be typed the way people say them', () => {
  for (const [raw, want] of [['150', 150], ['2g30', 150], ['2:30', 150], ['2h30', 150], ['2 giờ 30 phút', 150], ['3g', 180], ['3 giờ', 180], ['2,5h', 150], ['45p', 45], ['', null], ['abc', null]]) assert.equal(parseMinutes(raw), want, raw);
  assert.equal(hoursText(45), '45 phút');
  assert.equal(hoursText(150), '2 giờ 30 phút');
  assert.equal(hoursText(120), '2 giờ');
});
