import test from 'node:test';
import assert from 'node:assert/strict';
import { knownItems, priceChange, priceGroups } from '../lib/price-book.ts';
import { checkLifeChange } from '../lib/life-spaces.ts';

test('prices group by item and unit, with change, range and best store', () => {
  const rows = [
    priceChange('pa00000000001', '2026-11-01', { item: 'Thịt ba chỉ', price: 130000, unit: 'kg', store: 'Chợ Bến Thành', note: '' }),
    priceChange('pa00000000002', '2026-11-15', { item: 'thịt ba chỉ', price: 150000, unit: 'kg', store: 'Co.op', note: '' }),
    priceChange('pa00000000003', '2026-11-28', { item: 'Thịt Ba Chỉ', price: 140000, unit: 'kg', store: 'Chợ Bến Thành', note: '' }),
    priceChange('pa00000000004', '2026-11-20', { item: 'Trứng gà', price: 36000, unit: 'vỉ', store: '', note: '' }),
    priceChange('pa00000000005', '2026-11-22', { item: 'Trứng gà', price: 3500, unit: 'quả', store: '', note: '' }),
  ];
  for (const r of rows) assert.equal(checkLifeChange('prices', r).ok, true);
  assert.equal(checkLifeChange('prices', priceChange(null, '2026-11-01', { item: 'X', price: 1, unit: 'tấn', store: '', note: '' })).ok, false);
  const groups = priceGroups(rows);
  assert.deepEqual(groups.map(g => [g.item, g.unit, g.entries.length]), [['Thịt Ba Chỉ', 'kg', 3], ['Trứng gà', 'quả', 1], ['Trứng gà', 'vỉ', 1]]);
  const pork = groups[0];
  assert.deepEqual([pork.change, pork.min.log.price, pork.max.log.price], [-7, 130000, 150000]);
  assert.deepEqual(pork.stores.map(s => [s.store, s.latest.log.price]), [['Chợ Bến Thành', 140000], ['Co.op', 150000]]);
  assert.deepEqual(priceGroups(rows, 'co.op').length, 1);
  assert.deepEqual(priceGroups(rows, 'trung').length, 2);
  assert.equal(knownItems(rows).length, 2);
});
