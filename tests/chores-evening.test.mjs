import test from 'node:test';
import assert from 'node:assert/strict';
import { choreViews, lastDoneViews, nextDue, toggleChore, choreChange, lastDoneChange } from '../lib/chores.ts';
import { EVENING_KINDS, eveningChange, eveningFor, recentEvenings, suggestedKind } from '../lib/evening.ts';
import { checkLifeChange } from '../lib/life-spaces.ts';

const chore = (extra = {}) => ({ title: 'Lau nhà', area: 'Nhà ở', repeat: 'weekly', dueDate: '2026-11-29', doneDate: null, lastDoneDate: null, prevDueDate: null, prevLastDoneDate: null, createdDay: '2026-11-01', order: 0, ...extra });
const C = 'cabc1234567890', L = 'labc1234567890';

test('repeating chores move their due date forward and can be undone the same day', () => {
  assert.equal(nextDue('daily', '2026-11-29'), '2026-11-30');
  assert.equal(nextDue('weekly', '2026-11-29'), '2026-12-06');
  assert.equal(nextDue('monthly', '2026-01-31'), '2026-02-28');
  assert.equal(nextDue('monthly', '2026-12-15'), '2027-01-15');
  const done = toggleChore(chore(), '2026-11-29');
  assert.deepEqual([done.dueDate, done.lastDoneDate, done.prevDueDate], ['2026-12-06', '2026-11-29', '2026-11-29']);
  const undone = toggleChore(done, '2026-11-29');
  assert.deepEqual([undone.dueDate, undone.lastDoneDate], ['2026-11-29', null]);
  // Done late: the next date counts from today, as in the source app.
  assert.equal(toggleChore(chore({ dueDate: '2026-11-20' }), '2026-11-29').dueDate, '2026-12-06');
  // Done early: the next date counts from the planned date.
  assert.equal(toggleChore(chore({ dueDate: '2026-12-01' }), '2026-11-29').dueDate, '2026-12-08');
  const once = toggleChore(chore({ repeat: 'none', dueDate: null }), '2026-11-29');
  assert.equal(once.doneDate, '2026-11-29'); assert.equal(toggleChore(once, '2026-11-29').doneDate, null);
});

test('chores due today and overdue come first; last-done items sort like the source', () => {
  const items = [
    choreChange('c1aaaaaaaaaaa', chore({ title: 'A', dueDate: '2026-12-03' })),
    choreChange('c2aaaaaaaaaaa', chore({ title: 'B', dueDate: '2026-11-27' })),
    choreChange('c3aaaaaaaaaaa', chore({ title: 'C', dueDate: '2026-12-06', lastDoneDate: '2026-11-29', prevDueDate: '2026-11-29' })),
    choreChange('c4aaaaaaaaaaa', chore({ title: 'D', dueDate: '2026-11-29' })),
  ];
  const views = choreViews(items, '2026-11-29');
  assert.deepEqual(views.map(v => v.chore.title), ['B', 'D', 'A', 'C']);
  assert.equal(views[0].overdueDays, 2); assert.equal(views[1].dueToday, true); assert.equal(views[3].done, true);
  const lasts = lastDoneViews([
    lastDoneChange('l1aaaaaaaaaaa', { name: 'Lọc nước', category: 'Nhà cửa', suggestedDays: 90, lastDoneDate: '2026-11-01', note: '' }),
    lastDoneChange('l2aaaaaaaaaaa', { name: 'Máy lạnh', category: 'Nhà cửa', suggestedDays: 30, lastDoneDate: '2026-09-01', note: '' }),
    lastDoneChange('l3aaaaaaaaaaa', { name: 'Cắt tóc', category: 'Cá nhân', suggestedDays: 30, lastDoneDate: null, note: '' }),
  ], '2026-11-29');
  assert.deepEqual(lasts.map(v => v.item.name), ['Máy lạnh', 'Cắt tóc', 'Lọc nước']);
  assert.equal(lasts[0].overdueDays, 59); assert.equal(lasts[2].daysSince, 28);
});

test('evening writing keeps one record per day and removes it when emptied', () => {
  assert.deepEqual(new Set(['2026-11-29', '2026-11-30', '2026-12-01', '2026-12-02'].map(suggestedKind)).size, EVENING_KINDS.length);
  const change = eveningChange('2026-11-29', { note: '  ', gratitude: [' Ăn ngon ', '', 'Gặp bạn', 'thừa', 'x'], oneLine: 'Ngày dài', learned: '' });
  assert.deepEqual(change, { id: 'e2026-11-29', kind: 'entry', day: '2026-11-29', data: { note: '', gratitude: ['Ăn ngon', 'Gặp bạn', 'thừa'], oneLine: 'Ngày dài', learned: '' } });
  assert.deepEqual(eveningChange('2026-11-29', { note: '', gratitude: ['', ' '], oneLine: '', learned: '' }), { id: 'e2026-11-29', deleted: true });
  assert.equal(eveningFor([change], '2026-11-29').oneLine, 'Ngày dài');
  assert.deepEqual(recentEvenings([change, { ...change, id: 'e2026-11-30', day: '2026-11-30' }]).map(r => r.day), ['2026-11-30', '2026-11-29']);
});

test('the shared rules refuse malformed chores and evening records', () => {
  const ok = c => checkLifeChange('chores', c).ok;
  assert.ok(ok(choreChange(C, chore())));
  assert.ok(!ok(choreChange(C, chore({ area: 'Ban công' }))));
  assert.ok(!ok(choreChange(C, chore({ repeat: 'yearly' }))));
  assert.ok(!ok(choreChange(C, chore({ dueDate: '2026-02-30' }))));
  assert.ok(!ok(choreChange(L, chore())), 'chore data under a last-done id is refused');
  assert.ok(ok(lastDoneChange(L, { name: 'Lọc nước', category: 'Nhà cửa', suggestedDays: 90, lastDoneDate: null, note: '' })));
  assert.ok(!ok(lastDoneChange(L, { name: 'Lọc nước', category: 'Nhà cửa', suggestedDays: 0, lastDoneDate: null, note: '' })));
  assert.equal(checkLifeChange('chores', choreChange(C, chore({ repeat: 'weekly', doneDate: '2026-11-29' }))).change.data.doneDate, null, 'only one-off chores keep a done date');
  const ev = data => checkLifeChange('evening', { id: 'e2026-11-29', kind: 'entry', day: '2026-11-29', data }).ok;
  assert.ok(ev({ oneLine: 'Ổn' }));
  assert.ok(!ev({ note: '' }), 'an empty day is not stored');
  assert.ok(!checkLifeChange('evening', { id: 'e2026-11-29', kind: 'entry', day: '2026-11-28', data: { oneLine: 'x' } }).ok);
  assert.ok(!checkLifeChange('habits', { id: 'e2026-11-29', kind: 'entry', day: '2026-11-29', data: { oneLine: 'x' } }).ok, 'kinds stay in their own space');
});
