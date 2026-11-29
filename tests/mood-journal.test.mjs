import test from 'node:test';
import assert from 'node:assert/strict';
import { moodDays, moodEntryChange } from '../lib/mood-journal.ts';
import { MOOD_FEELINGS, checkLifeChange } from '../lib/life-spaces.ts';
import { MOODS } from '../content/mood-catalog.ts';

test('the saved feelings are the same eight the check-in offers', () => {
  assert.deepEqual([...MOOD_FEELINGS], MOODS.map(m => m.id));
});

test('one entry a day, shown back over four weeks', () => {
  const T = '2026-11-29';
  const items = [moodEntryChange(T, { feeling: 'tired', energy: 2, note: 'Chạy deadline' }), moodEntryChange('2026-11-28', { feeling: 'steady', energy: 4, note: '' }), moodEntryChange('2026-11-20', { feeling: 'tired', energy: null, note: '' }), moodEntryChange('2026-10-01', { feeling: 'joy', energy: 5, note: '' })];
  for (const c of items) assert.equal(checkLifeChange('mood', c).ok, true);
  const view = moodDays(items, T);
  assert.equal(view.rows.length, 28);
  assert.deepEqual([view.rows[0].day, view.rows[27].day], ['2026-11-02', T]);
  assert.deepEqual([view.logged, view.energy, view.today.feeling], [3, 3, 'tired']);
  assert.deepEqual(view.counts, [{ feeling: 'tired', count: 2 }, { feeling: 'steady', count: 1 }]);
  assert.equal(checkLifeChange('mood', { ...moodEntryChange(T, { feeling: 'joy', energy: null, note: '' }), day: '2026-11-28' }).ok, false);
  assert.equal(checkLifeChange('mood', moodEntryChange(T, { feeling: 'happy', energy: null, note: '' })).ok, false);
  assert.equal(checkLifeChange('mood', moodEntryChange(T, { feeling: 'joy', energy: 6, note: '' })).ok, false);
});
