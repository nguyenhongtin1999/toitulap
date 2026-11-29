import test from 'node:test';
import assert from 'node:assert/strict';
import { checkLifeChange } from '../lib/life-spaces.ts';
import { AUTO_DEFAULT, autoChange, autoStateOf, composeLetter, letterReadChange, letterViews, missingLetters, runRules, smartSuggestions, weeklyChange, weeklyView, withLog } from '../lib/coach.ts';
import { currentPeriod, periodRange, periodReport, previousPeriod, reportHtml } from '../lib/print-report.ts';
import { buildPack, packChoices, parsePack, planPackImport } from '../lib/content-pack.ts';
import { LIFE_ARTICLES } from '../content/life-articles.ts';
import { badges } from '../lib/self-score.ts';
import { addDays } from '../lib/health-records.ts';

const T = '2026-11-30';
const store = (space, changes, items = []) => {
  const map = new Map(items.map(i => [i.id, i]));
  for (const c of changes) { const r = checkLifeChange(space, c); assert.equal(r.ok, true, space + ' ' + JSON.stringify(c).slice(0, 300) + (r.reason ?? '')); if (r.change.deleted) map.delete(c.id); else map.set(c.id, r.change); }
  return [...map.values()];
};
const habit = (id, name, createdDay = '2026-09-01') => ({ id, kind: 'habit', day: null, data: { name, note: '', tone: 'mint', weeklyTarget: null, ifTrigger: '', ifAction: '', dailyTarget: null, dailyUnit: '', adaptReduced: false, origDailyTarget: null, adaptDismissedUntil: null, createdDay, order: 0 } });
const check = (h, d) => ({ id: `${h}.${d}`, kind: 'check', day: d, data: { habitId: h } });
const expense = (id, day, amount, category = 'Ăn uống') => ({ id, kind: 'expense', day, data: { amount, category, note: '', method: null, emotion: null } });
const sleep = (day, bed, wake) => ({ id: `sl-${day.replace(/-/g, '')}`, kind: 'sleep', day, data: { bed, wake, quality: null, napMinutes: null, note: '' } });

test('smart suggestions: sleep vs next-day habits, spending spike, budget, water, positive streak', () => {
  const H = 'hsamplehab001', H2 = 'hsamplehab002';
  const nights = Array.from({ length: 12 }, (_, i) => addDays(T, -2 - i * 2));
  const habits = store('habits', [habit(H, 'Đi bộ'), habit(H2, 'Đọc sách'), ...nights.flatMap((d, i) => i % 2 ? [] : [check(H, addDays(d, 1)), check(H2, addDays(d, 1))]), ...Array.from({ length: 7 }, (_, i) => [check(H, addDays(T, -1 - i)), check(H2, addDays(T, -1 - i))]).flat().filter((c, i, a) => a.findIndex(x => x.id === c.id) === i)]);
  const health = store('health', nights.map((d, i) => i % 2 ? sleep(d, '01:30', '07:00') : sleep(d, '23:00', '07:00')));
  const money = store('money', [expense('xsampleexp0001', '2026-10-10', 400000), expense('xsampleexp0002', '2026-11-12', 900000), { id: 'bud-an-uong', kind: 'budget', day: null, data: { category: 'Ăn uống', limit: 1000000 } }]);
  const water = Array.from({ length: 6 }, (_, i) => ({ day: addDays(T, -1 - i), ml: 900 }));
  const s = smartSuggestions({ habits, health, money, water, waterGoal: 2000 }, T);
  const keys = s.map(x => x.key);
  assert.ok(keys.includes('spend-Ăn uống'), keys.join(','));
  assert.ok(keys.includes('budget-Ăn uống'));
  assert.ok(keys.includes('water-low'));
  assert.ok(keys.includes('habits-good'));
  assert.equal(s.find(x => x.key === 'spend-Ăn uống').title, 'Chi “Ăn uống” tăng 125%');
  assert.deepEqual(smartSuggestions({}, T), []);
});

test('automation: budget notice, pantry items to buy once, bill notice, streak rescue, log dedupe', () => {
  const H = 'hsamplehab001';
  const habits = store('habits', [habit(H, 'Đi bộ'), check(H, addDays(T, -3))]);
  const money = store('money', [expense('xsampleexp0003', '2026-11-05', 850000), { id: 'bud-an-uong', kind: 'budget', day: null, data: { category: 'Ăn uống', limit: 1000000 } }, { id: 'bsamplebill01', kind: 'bill', day: null, data: { name: 'Tiền điện', amount: 450000, dueDay: 2, category: 'Hóa đơn', note: '', payeeName: '', payeeBank: '', payeeAccount: '', payeeContent: '' } }]);
  const state = { ...AUTO_DEFAULT, rules: { budgetCut: true, pantryShopping: true, billNotice: true, streakRescue: true } };
  const pantry = [{ id: 'p1', title: 'Sữa tươi', expiry: '2026-11-28', used: false }, { id: 'p2', title: 'Trứng', expiry: '', used: true }, { id: 'p3', title: 'Gạo', expiry: '2027-03-01', used: false }, { id: 'p4', title: 'Rau', expiry: '2026-11-20', used: false }];
  const r = runRules({ habits, money }, state, pantry, [{ title: 'rau', bought: false }], T);
  assert.deepEqual(r.add, ['Sữa tươi', 'Trứng']);
  assert.deepEqual(r.notices.map(n => n.rule), ['budgetCut', 'pantryShopping', 'pantryShopping', 'billNotice', 'streakRescue']);
  assert.match(r.notices[0].message, /đã dùng 85% ngân sách/);
  assert.match(r.notices[3].message, /đã quá hạn 28 ngày/);
  const logged = withLog(state, r.notices, T);
  assert.equal(logged.log.length, 5);
  const coach = store('coach', [autoChange(logged)]);
  assert.equal(withLog(autoStateOf(coach), r.notices, T), null);
  assert.deepEqual(runRules({ habits, money }, autoStateOf(coach), pantry, [{ title: 'rau', bought: false }], T).add, []);
  assert.deepEqual(autoStateOf([]).rules, AUTO_DEFAULT.rules);
});

test('Cò letters: one per ended week and month with data, kept and marked read', () => {
  const H = 'hsamplehab001';
  const habits = store('habits', [habit(H, 'Đi bộ'), ...['2026-11-23', '2026-11-24', '2026-11-25', '2026-10-15'].map(d => check(H, d))]);
  const money = store('money', [expense('xsampleexp0004', '2026-11-24', 120000), { id: 'isampleinc0001', kind: 'income', day: '2026-10-05', data: { amount: 10000000, source: 'Lương', note: '' } }]);
  const one = composeLetter({ habits, money }, 'week', '2026-11-23', '2026-11-29', T);
  assert.equal(one.id, 'cl-week-20261123');
  assert.match(one.letter.body, /3 lượt điểm danh trong 7 ngày/);
  assert.match(one.letter.body, /Về tiền: bạn chi 120\.000 đ/);
  assert.equal(composeLetter({ habits, money }, 'week', '2026-11-02', '2026-11-08', T), null);
  const changes = missingLetters({ habits, money }, T);
  assert.deepEqual(changes.map(c => c.id).sort(), ['cl-month-202610', 'cl-week-20261123']);
  const coach = store('coach', changes);
  assert.deepEqual(missingLetters({ habits, money, coach }, T), []);
  const [first] = letterViews(coach);
  assert.equal(first.data.read, false);
  assert.equal(letterViews(store('coach', [letterReadChange(first)], coach))[0].data.read, true);
});

test('weekly challenge: weakest area of last week, accept, history with final score', () => {
  const H = 'hsamplehab001';
  const habits = store('habits', [habit(H, 'Đi bộ'), check(H, '2026-11-23')]);
  const money = store('money', [expense('xsampleexp0005', '2026-11-24', 100000), { id: 'isampleinc0002', kind: 'income', day: '2026-11-20', data: { amount: 9000000, source: 'Lương', note: '' } }]);
  let v = weeklyView({ habits, money }, T);
  assert.equal(v.monday, T);
  assert.equal(v.challenge.area, 'habits');
  assert.deepEqual([v.challenge.status, v.challenge.basedOn, v.stored], ['suggested', 'last', false]);
  const goals = store('goals', [weeklyChange(T, { ...v.challenge, status: 'accepted' }), weeklyChange('2026-11-23', { area: 'habits', status: 'accepted', basedOn: 'current' })]);
  v = weeklyView({ habits, money, goals }, T);
  assert.deepEqual([v.stored, v.challenge.status, v.history.length, v.history[0].completed], [true, 'accepted', 1, false]);
  assert.equal(checkLifeChange('goals', weeklyChange('2026-11-25', { area: 'habits', status: 'accepted', basedOn: 'last' })).ok, false);
});

test('print report: ranges, figures and an escaped printable page', () => {
  assert.deepEqual(periodRange('quarter', '2026-Q4'), { start: '2026-10-01', end: '2026-12-31', label: 'Quý 4/2026' });
  assert.equal(currentPeriod('quarter', T), '2026-Q4');
  assert.equal(previousPeriod('month', '2026-01'), '2025-12');
  const H = 'hsamplehab001';
  const habits = store('habits', [habit(H, 'Đi bộ', '2026-11-01'), check(H, '2026-11-02'), check(H, '2026-11-03')]);
  const money = store('money', [expense('xsampleexp0006', '2026-11-04', 300000, 'Nhà ở'), expense('xsampleexp0007', '2026-10-04', 200000), { id: 'isampleinc0003', kind: 'income', day: '2026-11-05', data: { amount: 8000000, source: 'Lương', note: '' } }]);
  const r = periodReport({ habits, money }, 'month', '2026-11', T);
  assert.deepEqual([r.income, r.spent, r.prevSpent, r.habitDone, r.habitPossible, r.activeDays], [8000000, 300000, 200000, 2, 30, 2]);
  assert.equal(r.topCategories[0].category, 'Nhà ở');
  const html = reportHtml({ ...r, label: 'Tháng <11>' }, T);
  assert.match(html, /^<!DOCTYPE html>/);
  assert.match(html, /Tháng &lt;11&gt;/);
  assert.match(html, /8\.000\.000 đ/);
  assert.doesNotMatch(html, /<script/);
});

test('content pack: only shareable fields, parse limits, fresh import that skips duplicates', () => {
  const learning = store('learning', [{ id: 'dsampledeck01', kind: 'deck', day: null, data: { name: 'Từ vựng', note: '' } }, { id: 'ksamplecard01', kind: 'card', day: null, data: { deckId: 'dsampledeck01', front: 'apple', back: 'quả táo', interval: 7, due: '2026-12-05', reviews: 4, lastGrade: 'good' } }]);
  const goals = store('goals', [{ id: 'hsamplechal01', kind: 'challenge', day: null, data: { title: 'Đi bộ 21 ngày', why: 'Khoẻ hơn', days: 21, startDate: '2026-11-01', checkins: ['2026-11-01'], status: 'active' } }]);
  const kitchen = store('kitchen', [{ id: 'dsampledish01', kind: 'dish', day: null, data: { name: 'Canh chua', minutes: 30, cost: 50000, servings: 2, ingredients: ['Cá'], steps: ['Nấu'], note: '', rating: 5, cookCount: 9, lastCooked: '2026-11-20' } }]);
  const choices = packChoices({ learning, goals, kitchen });
  assert.deepEqual([choices.decks[0].count, choices.challenges.length, choices.dishes.length], [1, 1, 1]);
  const pack = buildPack({ learning, goals, kitchen }, { decks: ['dsampledeck01'], challenges: ['hsamplechal01'], dishes: ['dsampledish01'] }, T);
  const text = JSON.stringify(pack);
  assert.doesNotMatch(text, /reviews|checkins|cookCount|rating|lastGrade/);
  const parsed = parsePack(text);
  const plan = planPackImport(parsed, { learning, goals, kitchen }, T);
  assert.equal(plan.problem, null);
  assert.deepEqual(plan.summary, { decks: 1, cards: 1, challenges: 0, dishes: 0, skipped: 2 });
  assert.match(plan.learning[0].data.name, /\(gói mới\)$/);
  assert.equal(plan.learning[1].data.reviews, 0);
  const fresh = planPackImport(parsed, {}, T);
  assert.deepEqual(fresh.summary, { decks: 1, cards: 1, challenges: 1, dishes: 1, skipped: 0 });
  assert.equal(fresh.goals[0].data.startDate, T);
  assert.throws(() => parsePack('{"kind":"other"}'), /chưa phải gói nội dung/);
  assert.throws(() => parsePack('nope'), /JSON/);
});

test('articles and the new badges', () => {
  assert.equal(new Set(LIFE_ARTICLES.map(a => a.id)).size, LIFE_ARTICLES.length);
  assert.ok(LIFE_ARTICLES.length >= 14 && LIFE_ARTICLES.every(a => a.paras.length >= 3 && a.tips.length >= 3));
  const health = store('health', [{ id: 'wosamplelog001', kind: 'wlog', day: T, data: { name: 'Chạy', kind: 'chay-bo', minutes: 30, planId: null, packageId: null, note: '' } }]);
  const list = badges({ health }, T, []);
  assert.equal(new Set(list.map(b => b.key)).size, list.length);
  assert.ok(list.length >= 70);
  assert.equal(list.find(b => b.key === 'workout-1').unlocked, true);
  assert.equal(list.find(b => b.key === 'workout-20').unlocked, false);
});
