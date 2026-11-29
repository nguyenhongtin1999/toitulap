import test from 'node:test';
import assert from 'node:assert/strict';
import { allPhotoIds, decisionChange, decisions, letterChange, letters, memoryChange, memoryWhen, memoryYears, mondayOf, onThisDay, reflectToday, weekChange, weekToReview, withoutPhotos } from '../lib/reflect.ts';
import { checkLifeChange } from '../lib/life-spaces.ts';

const T = '2026-11-29';
const ok = c => assert.equal(checkLifeChange('reflect', c).ok, true, JSON.stringify(c));
const bad = c => assert.equal(checkLifeChange('reflect', c).ok, false, JSON.stringify(c));
const photo = '3f2b8c1e-4a5d-4e6f-9a7b-1c2d3e4f5a6b';
const mem = (extra = {}) => ({ title: 'Lần đầu đi biển', story: '', year: 2015, month: 11, dayOfMonth: 29, approx: false, people: 'Mẹ', place: 'Vũng Tàu', photos: [], ...extra });

test('memories sort by date, group by year and come back on the same day', () => {
  const items = [memoryChange('mbeach0000001', mem({ photos: [photo] })), memoryChange('mcamp00000001', mem({ title: 'Cắm trại', year: 2020, month: 6, dayOfMonth: null })), memoryChange('mold000000001', mem({ title: 'Nhà ngoại', year: 2005, month: null, dayOfMonth: null, approx: true })), memoryChange('mnone00000001', mem({ title: 'Không nhớ', year: null, month: null, dayOfMonth: null }))];
  items.forEach(ok);
  assert.deepEqual(memoryYears(items).map(g => [g.year, g.list.map(m => m.data.title)]), [['2020', ['Cắm trại']], ['2015', ['Lần đầu đi biển']], ['2005', ['Nhà ngoại']], ['Chưa rõ năm', ['Không nhớ']]]);
  assert.deepEqual(memoryYears(items, 'cắm trại').length, 1);
  assert.deepEqual([memoryWhen(items[0].data), memoryWhen(items[1].data), memoryWhen(items[2].data)], ['29/11/2015', 'Tháng 6/2020', 'Khoảng năm 2005']);
  assert.deepEqual(onThisDay(items, T).map(m => m.data.title), ['Lần đầu đi biển']);
  assert.deepEqual(allPhotoIds(items), [photo]);
  assert.deepEqual(withoutPhotos(items).map(c => c.data.photos), [[]]);
  bad(memoryChange(null, mem({ photos: ['../../etc'] })));
  bad(memoryChange(null, mem({ year: null })));
  bad(memoryChange(null, mem({ photos: Array(7).fill(photo) })));
});

test('letters stay sealed until their day; decisions come back for review', () => {
  const l1 = letterChange('lfuture000001', '2025-11-20', { title: 'Gửi mình 1 năm sau', body: 'Chào', openOn: '2026-11-20', opened: false });
  const l2 = letterChange('lfuture000002', T, { title: 'Năm 2027', body: 'Hẹn', openOn: '2027-11-29', opened: false });
  [l1, l2].forEach(ok);
  bad(letterChange(null, T, { title: 'X', body: 'Y', openOn: T, opened: false }));
  const m = letters([l1, l2], T);
  assert.deepEqual([m.ready.map(l => l.id), m.sealed.map(l => [l.id, l.daysLeft])], [['lfuture000001'], [['lfuture000002', 365]]]);
  const d1 = decisionChange('djob000000001', '2026-08-01', { title: 'Chuyển việc', topic: 'work', decision: 'Nhận việc mới', reason: '', expected: 'Lương tốt hơn', reviewOn: '2026-11-01', reviewedOn: null, outcome: '', rating: null, lesson: '' });
  const d2 = decisionChange('dbike00000001', '2026-01-10', { title: 'Mua xe', topic: 'money', decision: 'Mua xe cũ', reason: '', expected: '', reviewOn: '2026-07-10', reviewedOn: '2026-07-12', outcome: 'Ổn', rating: 4, lesson: 'Xem xe kỹ' });
  [d1, d2].forEach(ok);
  const view = decisions([d1, d2], T);
  assert.deepEqual([view.due.map(d => d.id), view.average], [['djob000000001'], 4]);
});

test('weekly review: Monday ids and which week to write', () => {
  assert.equal(mondayOf('2026-11-29'), '2026-11-23');
  assert.equal(mondayOf('2026-11-23'), '2026-11-23');
  const w = weekChange('2026-11-16', { good: ['Đi bộ 4 buổi', '', 'Đọc xong sách'], notGood: '', lesson: 'Ngủ sớm', nextFocus: '' });
  ok(w);
  assert.deepEqual(checkLifeChange('reflect', w).change.data.good, ['Đi bộ 4 buổi', 'Đọc xong sách']);
  bad(weekChange('2026-11-17', { good: ['x'], notGood: '', lesson: '', nextFocus: '' }));
  assert.equal(weekToReview([w], T), '2026-11-23');
  assert.equal(weekToReview([w], '2026-11-24'), null);
  assert.equal(weekToReview([], '2026-11-24'), '2026-11-16');
  assert.equal(weekToReview([], '2026-11-26'), null);
  const today = reflectToday([memoryChange('mbeach0000001', mem())], T);
  assert.deepEqual([today.memories.length, today.week], [1, '2026-11-23']);
});
