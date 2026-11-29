import test from 'node:test';
import assert from 'node:assert/strict';
import { badges, levelOf, mondayOf, scoreWeek, selfScore } from '../lib/self-score.ts';
import { checkLifeChange } from '../lib/life-spaces.ts';

const T = '2026-11-29'; // Chủ nhật
const item = (space, change) => { const r = checkLifeChange(space, change); assert.equal(r.ok, true, JSON.stringify(change)); return r.change; };
const habit = (id, extra = {}) => item('habits', { id, kind: 'habit', day: null, data: { name: 'Đi bộ', note: '', tone: 'mint', weeklyTarget: null, ifTrigger: '', ifAction: '', dailyTarget: null, dailyUnit: '', adaptReduced: false, origDailyTarget: null, adaptDismissedUntil: null, createdDay: '2026-11-01', order: 0, ...extra } });
const check = (habitId, day) => item('habits', { id: `${habitId}.${day}`, kind: 'check', day, data: { habitId } });
const HA = 'haaaaaaaaaaa', HB = 'hbbbbbbbbbbb';

test('week starts on Monday and an empty week has no score', () => {
  assert.equal(mondayOf(T), '2026-11-23');
  assert.equal(mondayOf('2026-11-23'), '2026-11-23');
  const s = selfScore({}, T);
  assert.equal(s.total, null);
  assert.equal(s.trend.length, 8);
  assert.match(s.explanation, /chưa đủ dữ liệu/);
});

test('habits count daily and weekly targets, never above the target', () => {
  const days = ['2026-11-23', '2026-11-24', '2026-11-25', '2026-11-26', '2026-11-27', '2026-11-28', '2026-11-29'];
  const books = { habits: [habit(HA), habit(HB, { weeklyTarget: 3 }), ...days.slice(0, 5).map(d => check(HA, d)), ...days.map(d => check(HB, d))] };
  const w = scoreWeek(books, '2026-11-23', T);
  // HA: 5/7, HB: 3/3 (extra days do not count) => 8/10
  assert.equal(w.areas.find(a => a.key === 'habits').score, 80);
  assert.equal(w.total, 80);
  // A habit created mid-week only counts its own days.
  const late = { habits: [habit(HA, { createdDay: '2026-11-28' }), check(HA, '2026-11-28')] };
  assert.equal(scoreWeek(late, '2026-11-23', T).areas[0].score, 50);
});

test('money follows the month pace of the budgeted groups, then income', () => {
  const budget = item('money', { id: 'bud-an-uong', kind: 'budget', day: null, data: { category: 'Ăn uống', limit: 3_000_000 } });
  const spend = (id, day, amount, category = 'Ăn uống') => item('money', { id, kind: 'expense', day, data: { amount, category, note: '', method: null, emotion: null } });
  // 29/30 days in, spent 2,9tr of 3tr => within pace.
  const calm = scoreWeek({ money: [budget, spend('xaaaaaaaaaa1', '2026-11-10', 2_900_000), spend('xaaaaaaaaaa2', '2026-11-12', 9_000_000, 'Nhà ở')] }, '2026-11-23', T);
  assert.equal(calm.areas.find(a => a.key === 'money').score, 100);
  // Spent 4,5tr of 3tr by day 29 => 150% vs 96,7% => 47.
  const fast = scoreWeek({ money: [budget, spend('xaaaaaaaaaa1', '2026-11-10', 4_500_000)] }, '2026-11-23', T);
  assert.equal(fast.areas.find(a => a.key === 'money').score, 47);
  const income = item('money', { id: 'iaaaaaaaaaa1', kind: 'income', day: '2026-11-05', data: { amount: 10_000_000, source: 'Lương', note: '' } });
  const byIncome = scoreWeek({ money: [income, spend('xaaaaaaaaaa1', '2026-11-10', 6_000_000)] }, '2026-11-23', T);
  assert.equal(byIncome.areas.find(a => a.key === 'money').score, 90);
  assert.equal(scoreWeek({ money: [spend('xaaaaaaaaaa1', '2026-11-10', 6_000_000)] }, '2026-11-23', T).areas.find(a => a.key === 'money').score, null);
});

test('chores, sleep, medicines and learning minutes each give an area score', () => {
  const chore = (id, extra) => item('chores', { id, kind: 'chore', day: null, data: { title: 'Lau nhà', area: 'Nhà ở', repeat: 'weekly', dueDate: '2026-12-01', doneDate: null, lastDoneDate: null, prevDueDate: null, prevLastDoneDate: null, createdDay: '2026-11-01', order: 0, ...extra } });
  const sleep = (day, bed, wake) => item('health', { id: `sl-${day.replace(/-/g, '')}`, kind: 'sleep', day, data: { bed, wake, quality: null, napMinutes: null, note: '' } });
  const med = item('health', { id: 'mvitamin0001', kind: 'med', day: null, data: { name: 'Vitamin D', dosage: '1 viên', slots: ['sang'], startDate: '2026-11-01', endDate: null, expiry: null, note: '', active: true } });
  const dose = day => item('health', { id: `ml-mvitamin0001-${day.replace(/-/g, '')}-sang`, kind: 'medlog', day, data: { medId: 'mvitamin0001', slot: 'sang' } });
  const read = item('learning', { id: 'raaaaaaaaaa1', kind: 'read', day: '2026-11-25', data: { bookId: 'baaaaaaaaaa1', minutes: 45, pages: 20 } });
  const practice = item('learning', { id: 'paaaaaaaaaa1', kind: 'practice', day: '2026-11-26', data: { courseId: 'caaaaaaaaaa1', minutes: 30, note: '' } });
  const books = {
    chores: [chore('caaaaaaaaaa1', { lastDoneDate: '2026-11-24' }), chore('caaaaaaaaaa2', { dueDate: '2026-11-27' })],
    health: [sleep('2026-11-27', '23:00', '06:00'), sleep('2026-11-28', '00:00', '08:00'), med, ...['2026-11-23', '2026-11-24', '2026-11-25', '2026-11-26', '2026-11-27', '2026-11-28'].map(dose)],
    learning: [read, practice],
  };
  const w = scoreWeek(books, '2026-11-23', T);
  const s = k => w.areas.find(a => a.key === k).score;
  assert.equal(s('home'), 50);
  // Sleep 7h30 avg / 8h = 0,9375; doses 6/7 = 0,857 => 90
  assert.equal(s('health'), 90);
  assert.equal(s('learning'), 50);
  // Weighted: home 50×20, health 90×15, learning 50×15 => (1000+1350+750)/50 = 62
  assert.equal(w.total, 62);
  const full = selfScore(books, T);
  assert.equal(full.strongest.key, 'health');
  assert.equal(full.weakest.key, 'home');
  assert.match(full.explanation, /Nhà cửa/);
});

test('level grows with habit and challenge check-ins', () => {
  assert.equal(levelOf({}).level.name, 'Hạt mầm');
  const days = Array.from({ length: 6 }, (_, i) => `2026-11-${String(20 + i).padStart(2, '0')}`);
  const challenge = item('goals', { id: 'haaaaaaaaaa1', kind: 'challenge', day: null, data: { title: 'Đi bộ', why: '', days: 30, startDate: '2026-11-01', checkins: ['2026-11-01', '2026-11-02'], status: 'active' } });
  const l = levelOf({ habits: [habit(HA), ...days.map(d => check(HA, d))], goals: [challenge] });
  assert.equal(l.xp, 8);
  assert.equal(l.level.name, 'Mầm non');
  assert.equal(l.next.name, 'Cây con');
  assert.equal(l.toNext, 13);
});

test('badges come from the data and show progress until unlocked', () => {
  const days = Array.from({ length: 8 }, (_, i) => `2026-11-${String(20 + i).padStart(2, '0')}`);
  const books = { habits: [habit(HA), habit(HB), ...days.map(d => check(HA, d)), check(HB, '2026-11-21'), check(HB, '2026-11-22')] };
  const list = badges(books, T, [{ total: 72 }, { total: 75 }, { total: 40 }]);
  const get = key => list.find(b => b.key === key);
  assert.equal(get('habit-first').unlocked, true);
  assert.equal(get('streak-7').unlocked, true);
  assert.deepEqual([get('streak-21').current, get('streak-21').target, get('streak-21').unlocked], [8, 21, false]);
  assert.equal(get('perfect-1').unlocked, true);
  assert.equal(get('perfect-7').current, 2);
  assert.equal(get('score-70').unlocked, true);
  assert.equal(get('score-70-4').current, 2);
  assert.equal(new Set(list.map(b => b.key)).size, list.length);
  assert.ok(list.length >= 35);
  assert.ok(list.every(b => b.current <= b.target));
});
