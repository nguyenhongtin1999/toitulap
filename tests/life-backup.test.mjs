import test from 'node:test';
import assert from 'node:assert/strict';
import { LIFE_BOOKS, buildLifeBackup, parseLifeBackup, planRestore } from '../lib/life-backup.ts';
import { LIFE_SPACES } from '../lib/life-spaces.ts';

const habit = (id, name = 'Đi bộ') => ({ id, kind: 'habit', day: null, data: { name, note: '', tone: 'mint', weeklyTarget: null, ifTrigger: '', ifAction: '', dailyTarget: null, dailyUnit: '', adaptReduced: false, origDailyTarget: null, adaptDismissedUntil: null, createdDay: '2026-11-01', order: 0 } });
const check = (habitId, day) => ({ id: `${habitId}.${day}`, kind: 'check', day, data: { habitId } });
const HA = 'haaaaaaaaaaa', HB = 'hbbbbbbbbbbb';
const photo = '3f2b8c1e-4a5d-4e6f-9a7b-1c2d3e4f5a6b';
const memory = { id: 'maaaaaaaaaa1', kind: 'memory', day: null, data: { title: 'Biển', story: '', year: 2020, month: null, dayOfMonth: null, approx: false, people: '', place: '', photos: [photo] } };

test('every book has a label and the backup round-trips', () => {
  assert.deepEqual([...LIFE_BOOKS].sort(), Object.keys(LIFE_SPACES).sort());
  const file = JSON.stringify(buildLifeBackup({ habits: [habit(HA), check(HA, '2026-11-20')], money: [] }, '2026-11-29T08:00:00.000Z'));
  const parsed = parseLifeBackup(file);
  assert.equal(parsed.exportedAt, '2026-11-29T08:00:00.000Z');
  assert.deepEqual(parsed.books.map(b => [b.space, b.items.length, b.skipped]), [['habits', 2, 0]]);
});

test('parsing accepts the full export, skips bad rows and refuses other files', () => {
  const full = { app: 'Tôi Tự Lập', exportedAt: 'x', data: {}, deviceTools: {}, lifeSpaces: { habits: [habit(HA), { id: 'bad', kind: 'habit', day: null, data: {} }, check(HA, '2026-13-40')], unknownbook: [1], reflect: [memory] } };
  const parsed = parseLifeBackup(JSON.stringify(full));
  assert.deepEqual(parsed.books.map(b => [b.space, b.items.length, b.skipped]), [['habits', 1, 2], ['reflect', 1, 0]]);
  assert.deepEqual(parsed.ignored, ['unknownbook']);
  assert.throws(() => parseLifeBackup('{'), /JSON/);
  assert.throws(() => parseLifeBackup(JSON.stringify({ app: 'Khác', lifeSpaces: {} })), /nhận diện/);
  assert.throws(() => parseLifeBackup(JSON.stringify({ app: 'Tôi Tự Lập', data: {} })), /không có sổ/);
  assert.throws(() => parseLifeBackup(JSON.stringify({ app: 'Tôi Tự Lập', lifeSpaces: { habits: [{ id: 'x' }] } })), /hợp lệ/);
});

test('merge adds and updates, replace also removes, identical rows are left alone', () => {
  const current = [habit(HA), habit(HB, 'Đọc sách'), check(HA, '2026-11-20')];
  const incoming = [habit(HA), habit(HB, 'Đọc 10 trang'), check(HA, '2026-11-21')];
  const merge = planRestore('habits', current, incoming, 'merge');
  assert.deepEqual([merge.added, merge.updated, merge.removed, merge.unchanged], [1, 1, 0, 1]);
  assert.deepEqual(merge.changes.map(c => c.id).sort(), [HB, `${HA}.2026-11-21`].sort());
  const replace = planRestore('habits', current, incoming, 'replace');
  assert.deepEqual([replace.added, replace.updated, replace.removed, replace.unchanged], [1, 1, 1, 1]);
  assert.ok(replace.changes.some(c => c.id === `${HA}.2026-11-20` && c.deleted));
  assert.equal(planRestore('habits', current, incoming, 'skip').changes.length, 0);
});

test('limits are checked on the result and memory photos can be dropped', () => {
  const many = Array.from({ length: 61 }, (_, i) => habit('h' + String(i).padStart(11, '0')));
  const plan = planRestore('habits', [], many, 'merge');
  assert.match(plan.problem, /giới hạn 60/);
  assert.equal(plan.changes.length, 0);
  const keep = planRestore('reflect', [], [memory], 'merge');
  assert.deepEqual(keep.changes[0].data.photos, [photo]);
  const drop = planRestore('reflect', [], [memory], 'merge', { dropPhotos: true });
  assert.deepEqual(drop.changes[0].data.photos, []);
});
