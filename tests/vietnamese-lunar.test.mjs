import assert from 'node:assert/strict';
import test from 'node:test';
import { widgetDay } from '../lib/home-widgets.mjs';
import { vietnameseLunarDate } from '../lib/vietnamese-lunar.mjs';

test('Vietnamese lunar calendar agrees with published Tet and Mid-Autumn dates', () => {
  // Government firework schedule: 17/02/2026 is 1 Tet (Binh Ngo).
  // Sa Binh commune's 2026 Mid-Autumn programme: 25/09/2026 is 15/8.
  assert.deepEqual(vietnameseLunarDate('2026-02-17'), { day: 1, month: 1, year: 2026, leap: false });
  assert.deepEqual(vietnameseLunarDate('2026-09-25'), { day: 15, month: 8, year: 2026, leap: false });
  assert.deepEqual(vietnameseLunarDate('2026-10-03'), { day: 23, month: 8, year: 2026, leap: false });
});

test('leap month is distinguishable from the regular month with the same number', () => {
  // Independent lunar_date_vi documentation identifies 22/03/2023 as leap 1/2.
  assert.deepEqual(vietnameseLunarDate('2023-03-21'), { day: 30, month: 2, year: 2023, leap: false });
  assert.deepEqual(vietnameseLunarDate('2023-03-22'), { day: 1, month: 2, year: 2023, leap: true });
  assert.deepEqual(vietnameseLunarDate('2023-04-20'), { day: 1, month: 3, year: 2023, leap: false });
});

test('both calendar dates change together at midnight in Vietnam', () => {
  const before = widgetDay(new Date('2026-02-16T16:59:59Z'));
  const after = widgetDay(new Date('2026-02-16T17:00:00Z'));
  assert.equal(before, '2026-02-16');
  assert.equal(after, '2026-02-17');
  assert.deepEqual(vietnameseLunarDate(before), { day: 29, month: 12, year: 2025, leap: false });
  assert.deepEqual(vietnameseLunarDate(after), { day: 1, month: 1, year: 2026, leap: false });
});

test('invalid or unsupported Gregorian dates cannot produce a misleading lunar date', () => {
  for (const day of [null, undefined, new Date(), '2026-2-17', '2026-02-30', '2025-02-29', '2026-13-01', '2026-00-01', '1899-12-31', '2200-01-01', '']) {
    assert.equal(vietnameseLunarDate(day), null);
  }
  assert.notEqual(vietnameseLunarDate('2024-02-29'), null);
});
