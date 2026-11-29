import test from 'node:test';
import assert from 'node:assert/strict';
import { deleteVehicle, fuelChanges, fuelStats, garageDue, kmPlanChange, kmViews, nextServices, paperChange, serviceChanges, serviceViews, vehicleChange } from '../lib/vehicle-book.ts';
import { checkLifeChange } from '../lib/life-spaces.ts';

const T = '2026-11-29', V = 'vwave00000001';
const okG = c => assert.equal(checkLifeChange('garage', c).ok, true, JSON.stringify(c));
const apply = (items, changes) => { const map = new Map(items.map(i => [i.id, i])); for (const c of changes) { if (c.deleted) map.delete(c.id); else map.set(c.id, c); } return [...map.values()]; };
const bike = vehicleChange(V, { name: 'Wave', type: 'motorbike', plate: '59X1-123.45', currentKm: 12000, kmOn: '2026-11-01', note: '' });

test('a service writes to the garage and, when asked, to Sổ chi tiêu; higher km moves the odometer', () => {
  okG(bike);
  const c = serviceChanges([bike], null, '2026-11-20', { vehicleId: V, title: 'Thay nhớt', km: 12400, cost: 120000, nextDate: null, nextKm: 14400, note: '' }, true);
  c.garage.forEach(okG);
  assert.equal(c.money.length, 1);
  assert.equal(checkLifeChange('money', c.money[0]).ok, true);
  assert.deepEqual([c.money[0].data.category, c.money[0].data.amount], ['Đi lại', 120000]);
  assert.equal(c.garage[0].data.expenseId, c.money[0].id);
  assert.equal(c.garage[1].data.currentKm, 12400);
  const quiet = serviceChanges([bike], null, T, { vehicleId: V, title: 'Rửa xe', km: 11000, cost: 30000, nextDate: null, nextKm: null, note: '' }, false);
  assert.deepEqual([quiet.money.length, quiet.garage.length, quiet.garage[0].data.expenseId], [0, 1, null]);
  assert.equal(checkLifeChange('garage', serviceChanges([bike], null, T, { vehicleId: V, title: 'X', km: 12400, cost: 0, nextDate: null, nextKm: 12000, note: '' }, false).garage[0]).ok, false);
  let items = apply([bike], c.garage);
  const views = serviceViews(items, V, T, 12400);
  assert.deepEqual([views[0].kmLeft, nextServices(views).length], [2000, 1]);
});

test('km plans, paper expiries and fuel consumption', () => {
  const oil = kmPlanChange('koil000000001', { vehicleId: V, name: 'Thay nhớt', intervalKm: 2000, lastDoneKm: 10100, note: '' });
  const tire = kmPlanChange('ktire00000001', { vehicleId: V, name: 'Kiểm tra lốp', intervalKm: 10000, lastDoneKm: 4000, note: '' });
  const plug = kmPlanChange('kplug00000001', { vehicleId: V, name: 'Thay bugi', intervalKm: 10000, lastDoneKm: null, note: '' });
  [oil, tire, plug].forEach(okG);
  assert.deepEqual(kmViews([oil, tire, plug], V, 12000).map(k => [k.plan.name, k.left, k.tone]), [['Thay nhớt', 100, 'soon'], ['Kiểm tra lốp', 2000, 'later'], ['Thay bugi', null, 'unknown']]);
  const ins = paperChange('pins000000001', { vehicleId: V, kind: 'insurance', expiry: '2026-12-08', fee: 66000, note: '' });
  okG(ins);
  const fills = [
    { day: '2026-11-01', liters: 3.5, km: 11800, full: true }, { day: '2026-11-10', liters: 2, km: null, full: false },
    { day: '2026-11-20', liters: 1.8, km: 12000, full: true }, { day: T, liters: 3.6, km: 12160, full: true },
  ].map((f, i) => fuelChanges([bike], `ffill0000000${i}`, f.day, { vehicleId: V, liters: f.liters, amount: Math.round(f.liters * 23000), km: f.km, full: f.full, note: '' }, false).garage[0]);
  fills.forEach(okG);
  const stats = fuelStats(fills, V, T);
  // 11800→12000: 2 + 1,8 = 3,8 l / 200 km = 1,9; 12000→12160: 3,6 l / 160 km = 2,25 → 2,3.
  assert.deepEqual(stats.spans.map(s => s.per100), [2.3, 1.9]);
  assert.equal(stats.latest, 2.3);
  assert.equal(stats.monthLiters, 10.9);
  const due = garageDue([bike, oil, tire, plug, ins], T);
  assert.deepEqual(due.map(d => [d.title, d.due.label]), [['Bảo hiểm bắt buộc · Wave', 'Còn 9 ngày'], ['Thay nhớt · Wave', 'Sắp đến mốc km']]);
  assert.equal(deleteVehicle([bike, oil, ins, ...fills], V).length, 7);
});
