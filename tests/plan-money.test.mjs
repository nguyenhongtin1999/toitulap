import test from 'node:test';
import assert from 'node:assert/strict';
import { checkLifeChange } from '../lib/life-spaces.ts';
import { applyTemplate, blockChange, blockGaps, blockProblem, blocksOn, nowAndNext, weekTemplateRows } from '../lib/day-blocks.ts';
import { addToPurchase, cardViews, nextMonthDay, payCard, purchaseChange, purchaseViews } from '../lib/money-plans.ts';
import { dueSoon } from '../lib/commitments.ts';
import { commitChange, commitLine, commitView } from '../lib/week-commit.ts';
import { dreamChange, dreamRows, dreamTagStats, meTimeChange, meTimeWeek } from '../lib/me-dream.ts';
import { composeLetter, smartSuggestions } from '../lib/coach.ts';
import { badges } from '../lib/self-score.ts';
import { addDays } from '../lib/health-records.ts';

const T = '2026-11-30'; // a Monday
const store = (space, changes, items = []) => {
  const map = new Map(items.map(i => [i.id, i]));
  for (const c of changes) { const r = checkLifeChange(space, c); assert.equal(r.ok, true, space + ' ' + JSON.stringify(c).slice(0, 300) + (r.reason ?? '')); if (r.change.deleted) map.delete(c.id); else map.set(c.id, r.change); }
  return [...map.values()];
};
const refused = (space, change) => assert.equal(checkLifeChange(space, change).ok, false, JSON.stringify(change).slice(0, 200));
const block = (start, end, title, extra = {}) => ({ start, end, title, source: 'custom', sourceId: null, done: false, ...extra });
const habit = (id, name) => ({ id, kind: 'habit', day: null, data: { name, note: '', tone: 'mint', weeklyTarget: null, ifTrigger: '', ifAction: '', dailyTarget: null, dailyUnit: '', adaptReduced: false, origDailyTarget: null, adaptDismissedUntil: null, createdDay: '2026-09-01', order: 0 } });
const check = (h, d) => ({ id: `${h}.${d}`, kind: 'check', day: d, data: { habitId: h } });

test('time blocks: validation, overlaps, gaps, now/next, week templates', () => {
  refused('plan', { id: 'tbsampleblk001', kind: 'block', day: T, data: block('09:00', '08:30', 'Ngược giờ') });
  refused('plan', { id: 'tbsampleblk001', kind: 'block', day: null, data: block('09:00', null, 'Thiếu ngày') });
  refused('plan', { id: 'tbsampleblk001', kind: 'block', day: T, data: block('25:00', null, 'Giờ sai') });
  const custom = checkLifeChange('plan', { id: 'tbsampleblk001', kind: 'block', day: T, data: block('09:00', null, 'Tự ghi', { sourceId: 'hsamplehab001' }) });
  assert.equal(custom.change.data.sourceId, null, 'custom blocks keep no source id');

  let items = store('plan', [
    blockChange('tbsampleblk001', T, block('08:00', '09:00', 'Gym')),
    blockChange('tbsampleblk002', T, block('09:30', null, 'Email')),
    blockChange('tbsampleblk003', T, block('11:00', '12:00', 'Học tiếng Anh', { source: 'habit', sourceId: 'hsamplehab001' })),
    blockChange('tbsampleblk004', addDays(T, 2), block('19:00', '20:00', 'Nấu ăn')),
  ]);
  const rows = blocksOn(items, T);
  assert.deepEqual(rows.map(r => r.data.title), ['Gym', 'Email', 'Học tiếng Anh']);
  assert.match(blockProblem(rows, { title: 'Họp', start: '08:30', end: '09:15' }, null), /Trùng với “Gym”/);
  assert.match(blockProblem(rows, { title: 'Họp', start: '09:45', end: null }, null), /Trùng với “Email”/, 'a block without end counts as 30 minutes');
  assert.equal(blockProblem(rows, { title: 'Họp', start: '10:00', end: '11:00' }, null), null);
  assert.equal(blockProblem(rows, { title: 'Gym dài hơn', start: '08:00', end: '09:20' }, 'tbsampleblk001'), null, 'editing a block does not clash with itself');
  assert.match(blockProblem(rows, { title: '', start: '10:00', end: null }, null), /Nhập nội dung/);
  assert.deepEqual(blockGaps(rows), [{ start: '09:00', end: '09:30', minutes: 30 }, { start: '10:00', end: '11:00', minutes: 60 }], 'gaps of 30 minutes or more; Email is assumed to end at 10:00');
  assert.deepEqual(blockGaps(rows, 45), [{ start: '10:00', end: '11:00', minutes: 60 }]);
  const at = nowAndNext(rows, '09:40');
  assert.equal(at.current.data.title, 'Email');
  assert.equal(at.next.data.title, 'Học tiếng Anh');

  const tplRows = weekTemplateRows(items, T);
  assert.deepEqual(tplRows.map(r => [r.weekday, r.title]), [[0, 'Gym'], [0, 'Email'], [0, 'Học tiếng Anh'], [2, 'Nấu ăn']]);
  items = store('plan', [{ id: 'ttsampletpl001', kind: 'tpl', day: null, data: { name: 'Tuần đi làm', blocks: tplRows } }], items);
  // Next week already has a clashing Gym on Monday: that one is skipped, the rest are added.
  const nextMonday = addDays(T, 7);
  items = store('plan', [blockChange('tbsampleblk005', nextMonday, block('08:30', '09:30', 'Đi khám'))], items);
  const { changes, skipped } = applyTemplate(items, { name: 'Tuần đi làm', blocks: tplRows }, nextMonday);
  assert.equal(skipped, 1);
  assert.equal(changes.length, 3);
  assert.deepEqual(changes.map(c => c.day), [nextMonday, nextMonday, addDays(nextMonday, 2)]);
  for (const c of changes) assert.equal(checkLifeChange('plan', c).ok, true);
});

test('credit cards: last 4 digits only, due dates, payments, due soon', () => {
  const card = { bank: 'Vietcombank', last4: '1234', limit: 30_000_000, statementDay: 20, dueDay: 2, debt: 6_500_000, note: '', payments: [] };
  refused('money', { id: 'ccsamplecard01', kind: 'ccard', day: null, data: { ...card, last4: '4111111111111111' } });
  refused('money', { id: 'ccsamplecard01', kind: 'ccard', day: null, data: { ...card, dueDay: 31 } });
  assert.equal(nextMonthDay('2026-11-30', 2), '2026-12-02');
  assert.equal(nextMonthDay('2026-11-30', 30 - 2), '2026-12-28');
  assert.equal(nextMonthDay('2026-12-15', 15), '2026-12-15');
  assert.equal(nextMonthDay('2026-12-20', 5), '2027-01-05', 'rolls over the year');
  const items = store('money', [{ id: 'ccsamplecard01', kind: 'ccard', day: null, data: card }, { id: 'ccsamplecard02', kind: 'ccard', day: null, data: { ...card, bank: 'TPBank', last4: '9876', debt: 0 } }]);
  const [first, second] = cardViews(items, T);
  assert.equal(first.card.bank, 'Vietcombank');
  assert.equal(first.due.label, 'Còn 2 ngày');
  assert.equal(first.usedPct, 22);
  assert.equal(second.due, null, 'a card with no balance has nothing due');
  const due = dueSoon(items, T, 3);
  assert.deepEqual(due.map(d => [d.kind, d.title, d.amount]), [['card', 'Trả thẻ Vietcombank ••1234', 6_500_000]]);

  assert.equal(payCard(first, 7_000_000, T, false).ok, false, 'cannot pay more than the balance');
  const paid = payCard(first, 2_000_000, T, false);
  assert.equal(paid.ok, true); assert.equal(paid.left, 4_500_000); assert.equal(paid.changes.length, 1);
  const withExpense = payCard(first, 6_500_000, T, true);
  assert.equal(withExpense.changes.length, 2);
  assert.equal(withExpense.changes[1].kind, 'expense'); assert.equal(withExpense.changes[1].data.category, 'Hóa đơn');
  const after = store('money', withExpense.changes, items);
  assert.equal(cardViews(after, T).find(v => v.card.last4 === '1234').card.debt, 0);
  assert.ok(badges({ money: after }, T, []).find(b => b.key === 'card-clean-1').unlocked);
});

test('big purchases: saved, months left, behind the pace, withdrawals', () => {
  const plan = { name: 'Laptop mới', target: 24_000_000, monthly: 2_000_000, startDate: '2026-08-15', note: '', adds: [{ day: '2026-09-15', amount: 2_000_000 }, { day: '2026-10-15', amount: 2_000_000 }], boughtDay: null };
  refused('money', { id: 'mlsamplebuy001', kind: 'bigbuy', day: null, data: { ...plan, adds: [{ day: T, amount: -1 }] } });
  let items = store('money', [purchaseChange('mlsamplebuy001', plan)]);
  let [v] = purchaseViews(items, T);
  assert.equal(v.saved, 4_000_000); assert.equal(v.left, 20_000_000); assert.equal(v.monthsLeft, 10);
  assert.equal(v.eta, '2027-09');
  assert.equal(v.expected, 6_000_000, '3 whole months since 15/8'); assert.equal(v.behind, 2_000_000);
  const s = smartSuggestions({ money: items }, T).find(x => x.key === 'bigbuy-mlsamplebuy001');
  assert.ok(s, 'a plan behind by a month of savings gets a suggestion');
  assert.equal(addToPurchase(v.p, -5_000_000, T).ok, false);
  // Rút bớt: số âm nằm đầu danh sách vẫn là bản ghi hợp lệ, kho phải nhận.
  const back = purchaseViews(store('money', [purchaseChange('mlsamplebuy001', addToPurchase(v.p, -500_000, T).p)], items), T)[0];
  assert.equal(back.saved, 3_500_000); assert.deepEqual(back.p.adds[0], { day: T, amount: -500_000 });
  const r = addToPurchase(v.p, 20_000_000, T);
  items = store('money', [purchaseChange('mlsamplebuy001', r.p)], items);
  [v] = purchaseViews(items, T);
  assert.equal(v.ready, true); assert.equal(v.eta, null);
  const list = badges({ money: items }, T, []);
  assert.ok(list.find(b => b.key === 'bigbuy-1').unlocked); assert.ok(list.find(b => b.key === 'bigbuy-done-1').unlocked);
});

test('weekly commitment: Monday ids, progress from the area score, history and letter line', () => {
  refused('goals', { id: 'ck-20261201', kind: 'commit', day: null, data: { text: 'Không phải thứ Hai', area: 'habits', target: 70 } });
  refused('goals', { id: 'ck-20261130', kind: 'commit', day: null, data: { text: '', area: 'habits', target: 70 } });
  const H = 'hsamplehab001', last = addDays(T, -7);
  const habits = [habit(H, 'Đi bộ'), ...Array.from({ length: 7 }, (_, i) => check(H, addDays(last, i))), check(H, T)];
  const goals = store('goals', [commitChange(last, { text: 'Đi bộ mỗi ngày', area: 'habits', target: 70 }), commitChange(T, { text: 'Ghi mọi khoản chi', area: 'money', target: 60 })]);
  const v = commitView({ habits, goals }, T);
  assert.equal(v.current.text, 'Ghi mọi khoản chi'); assert.equal(v.daysLeft, 6);
  assert.equal(v.history.length, 1); assert.equal(v.history[0].met, true); assert.equal(v.metCount, 1);
  assert.match(commitLine({ habits, goals }, last, T), /đã giữ lời/);
  const letter = composeLetter({ habits, goals }, 'week', last, addDays(last, 6), T);
  assert.match(letter.letter.body, /lời hứa tuần “Đi bộ mỗi ngày”/);
  const list = badges({ habits, goals }, T, []);
  assert.ok(list.find(b => b.key === 'commit-1').unlocked);
  assert.equal(list.find(b => b.key === 'commit-met-4').current, 1);
  // Monday with an earlier commitment but none this week: Cò suggests writing one.
  const onlyLast = goals.filter(g => g.id !== 'ck-20261130');
  assert.ok(smartSuggestions({ habits, goals: onlyLast }, T).some(s => s.key === 'commit-week'));
  assert.ok(!smartSuggestions({ habits, goals }, T).some(s => s.key === 'commit-week'));
});

test('dreams and me-time', () => {
  refused('health', { id: 'drsampledream1', kind: 'dream', day: T, data: { text: 'Bay', tags: ['Vui vẻ', 'Buồn', 'Kỳ lạ', 'Mơ hồ'] } });
  refused('health', { id: 'drsampledream1', kind: 'dream', day: T, data: { text: 'Bay', tags: ['Không có'] } });
  const health = store('health', [
    dreamChange('drsampledream1', T, { text: 'Bay qua cánh đồng lúa', tags: ['Bay bổng', 'Vui vẻ'] }),
    dreamChange('drsampledream2', addDays(T, -1), { text: 'Lạc đường trong chợ', tags: ['Lo lắng'] }),
    dreamChange('drsampledream3', addDays(T, -3), { text: 'Gặp lại bạn cũ', tags: ['Vui vẻ', 'Ấm áp'] }),
  ]);
  assert.deepEqual(dreamRows(health).map(r => r.day), [T, addDays(T, -1), addDays(T, -3)]);
  assert.equal(dreamRows(health, { tag: 'Vui vẻ' }).length, 2);
  assert.equal(dreamRows(health, { query: 'CHỢ' }).length, 1);
  assert.deepEqual(dreamTagStats(health)[0], { tag: 'Vui vẻ', count: 2 });

  refused('mood', { id: 'mtsamplemine01', kind: 'metime', day: T, data: { activity: 'Đọc sách', minutes: 0, note: '' } });
  const mood = store('mood', [
    meTimeChange('mtsamplemine01', T, { activity: 'Đọc sách', minutes: 30, note: '' }),
    meTimeChange('mtsamplemine02', T, { activity: 'Đi dạo', minutes: 15, note: '' }),
    meTimeChange('mtsamplemine03', addDays(T, -3), { activity: 'Đọc sách', minutes: 20, note: '' }),
  ]);
  const w = meTimeWeek(mood, T);
  assert.equal(w.week[0].minutes, 45); assert.equal(w.total, 45); assert.equal(w.daysWith, 1);
  assert.deepEqual(w.top[0], { activity: 'Đọc sách', minutes: 50 });
  assert.equal(w.week[6].future, true);
  // Thursday with no me-time this week (but some before): a gentle suggestion.
  assert.ok(smartSuggestions({ mood }, addDays(T, 10)).some(s => s.key === 'metime-none'));
  assert.ok(!smartSuggestions({ mood }, addDays(T, 3)).some(s => s.key === 'metime-none'), 'this week already has some');
  const list = badges({ health, mood, plan: store('plan', [blockChange('tbsampleblk001', T, block('08:00', null, 'Gym', { done: true }))]) }, T, []);
  assert.equal(list.find(b => b.key === 'dream-7').current, 3);
  assert.equal(list.find(b => b.key === 'metime-10').current, 3);
  assert.ok(list.find(b => b.key === 'blocks-1').unlocked);
});
