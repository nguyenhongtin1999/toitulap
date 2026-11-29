import test from 'node:test';
import assert from 'node:assert/strict';
import { lunarToSolar, lunarYearName, solarToLunar, lunarInYear } from '../lib/lunar.ts';
import { contactChange, dateChange, dateViews, deletePerson, nextOccurrence, peopleToday, personChange, personViews } from '../lib/people.ts';
import { checkLifeChange } from '../lib/life-spaces.ts';

const T = '2026-11-29';
test('lunar calendar matches known Tết days, leap months and round-trips every day 2000–2039', () => {
  assert.deepEqual([2024, 2025, 2026, 2027].map(y => lunarToSolar(1, 1, y)), ['2024-02-10', '2025-01-29', '2026-02-17', '2027-02-06']);
  assert.deepEqual(solarToLunar('2025-07-25'), { day: 1, month: 6, year: 2025, leap: true });
  assert.deepEqual(solarToLunar('2023-03-22'), { day: 1, month: 2, year: 2023, leap: true });
  assert.deepEqual(solarToLunar('2026-09-25'), { day: 15, month: 8, year: 2026, leap: false });
  assert.equal(lunarToSolar(1, 5, 2026, true), null);
  assert.equal(lunarYearName(2026), 'Bính Ngọ');
  // The last month of Ất Tỵ has 29 days: a day-30 date moves to day 29.
  assert.equal(lunarInYear(30, 12, 2025), '2026-02-16');
  let d = new Date('2000-01-01T00:00:00Z'), mismatches = 0;
  while (d.getUTCFullYear() < 2040) { const iso = d.toISOString().slice(0, 10), l = solarToLunar(iso); if (lunarToSolar(l.day, l.month, l.year, l.leap) !== iso) mismatches++; d.setUTCDate(d.getUTCDate() + 1); }
  assert.equal(mismatches, 0);
});

test('yearly dates come round on the right day, solar or lunar', () => {
  assert.deepEqual(nextOccurrence({ month: 12, dayOfMonth: 5, lunar: false }, T), { day: '2026-12-05', year: 2026 });
  assert.deepEqual(nextOccurrence({ month: 3, dayOfMonth: 8, lunar: false }, T), { day: '2027-03-08', year: 2027 });
  assert.equal(nextOccurrence({ month: 2, dayOfMonth: 29, lunar: false }, T).day, '2027-02-28');
  assert.equal(nextOccurrence({ month: 2, dayOfMonth: 29, lunar: false }, '2028-01-01').day, '2028-02-29');
  // 15/8 âm lịch already passed this year (25/9/2026): next is Trung thu 2027.
  assert.equal(nextOccurrence({ month: 8, dayOfMonth: 15, lunar: true }, T).day, lunarToSolar(15, 8, 2027));
  // 1/11 âm lịch 2026 is still ahead.
  assert.equal(nextOccurrence({ month: 11, dayOfMonth: 1, lunar: true }, T).day, lunarToSolar(1, 11, 2026));
  // Early in a solar year, a lunar date can still belong to the previous lunar year.
  assert.equal(nextOccurrence({ month: 12, dayOfMonth: 23, lunar: true }, '2026-01-02').day, lunarToSolar(23, 12, 2025));
});

test('people due for a check-in, birthdays and dates for Hôm nay', () => {
  const mom = personChange('pmom000000001', { name: 'Mẹ', relation: 'family', phone: '0912 345 678', cycleDays: 7, note: '' });
  const linh = personChange('plinh00000001', { name: 'Linh', relation: 'friend', phone: '', cycleDays: 30, note: '' });
  const quiet = personChange('pquiet0000001', { name: 'Sếp cũ', relation: 'work', phone: '', cycleDays: 0, note: '' });
  const call = { ...contactChange('pmom000000001', '2026-11-15', 'call'), id: 'kcall00000001' };
  const text = { ...contactChange('plinh00000001', '2026-11-20', 'message'), id: 'ktext00000001' };
  const bd = dateChange('ebd0000000001', { title: 'Sinh nhật Linh', kind: 'birthday', month: 12, dayOfMonth: 1, year: 2000, lunar: false, leap: false, remindDays: 3, personId: 'plinh00000001', note: '' });
  const gio = dateChange('egio000000001', { title: 'Giỗ ông nội', kind: 'memorial', month: 10, dayOfMonth: 21, year: 2010, lunar: true, leap: false, remindDays: 7, personId: null, note: '' });
  const items = [mom, linh, quiet, call, text, bd, gio];
  for (const c of items) assert.equal(checkLifeChange('people', c).ok, true, JSON.stringify(c));
  const views = personViews(items, T);
  assert.deepEqual(views.map(v => [v.person.name, v.due, v.daysSince]), [['Mẹ', true, 14], ['Linh', false, 9], ['Sếp cũ', false, null]]);
  assert.equal(views[1].birthday.label, 'Còn 2 ngày · tròn 26 tuổi');
  const dates = dateViews(items, T);
  // 21/10 âm lịch 2026 is today (29/11/2026).
  assert.deepEqual(dates.map(d => [d.date.title, d.daysLeft, d.label]), [['Giỗ ông nội', 0, 'Hôm nay · giỗ lần 16'], ['Sinh nhật Linh', 2, 'Còn 2 ngày · tròn 26 tuổi']]);
  const todayView = peopleToday(items, T);
  assert.deepEqual([todayView.dates.length, todayView.people.map(p => p.person.name)], [2, ['Mẹ']]);
  const removed = deletePerson(items, 'plinh00000001');
  assert.deepEqual(removed.filter(c => c.deleted).map(c => c.id), ['plinh00000001', 'ktext00000001']);
  assert.equal(removed.find(c => c.id === 'ebd0000000001').data.personId, null);
  assert.equal(checkLifeChange('people', dateChange(null, { title: 'X', kind: 'other', month: 2, dayOfMonth: 30, year: null, lunar: false, leap: false, remindDays: 0, personId: null, note: '' })).ok, false);
  assert.equal(checkLifeChange('people', dateChange(null, { title: 'X', kind: 'other', month: 2, dayOfMonth: 30, year: null, lunar: true, leap: false, remindDays: 0, personId: null, note: '' })).ok, true);
  assert.equal(checkLifeChange('people', personChange(null, { name: 'A', relation: 'friend', phone: 'gọi tôi', cycleDays: 7, note: '' })).ok, false);
});
