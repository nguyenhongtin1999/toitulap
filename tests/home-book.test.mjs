import test from 'node:test';
import assert from 'node:assert/strict';
import { homeDue, kitChange, kitRows, leaseChange, leaseView, meterChange, meterRows, plantChange, plantRows, repairChange, repairs, safetyChange, safetyRows } from '../lib/home-book.ts';
import { checkLifeChange } from '../lib/life-spaces.ts';
import { KIT_ITEMS, SAFETY_ITEMS, CHECKOUT_ITEMS } from '../content/home-book.ts';
import { KIT_KEYS, SAFETY_KEYS, CHECKOUT_KEYS } from '../lib/life-spaces.ts';

const T = '2026-11-29';
const ok = c => assert.equal(checkLifeChange('home', c).ok, true, JSON.stringify(c));
const bad = c => assert.equal(checkLifeChange('home', c).ok, false, JSON.stringify(c));
const INFO = Object.fromEntries(Object.entries(KIT_ITEMS).map(([k, v]) => [k, { name: v.name, recommended: v.recommended }]));

test('fixed lists match the stored keys', () => {
  assert.deepEqual(Object.keys(SAFETY_ITEMS), [...SAFETY_KEYS]);
  assert.deepEqual(Object.keys(KIT_ITEMS), [...KIT_KEYS]);
  assert.deepEqual(Object.keys(CHECKOUT_ITEMS), [...CHECKOUT_KEYS]);
});

test('repairs, meters and safety', () => {
  const r = repairChange('rac0000000001', '2026-06-10', { title: 'Nạp gas máy lạnh', area: 'Phòng ngủ', device: 'Máy lạnh', cost: 350000, repairer: 'Anh Tư', phone: '0901 234 567', warrantyUntil: '2026-12-10', note: '' });
  ok(r);
  bad(repairChange(null, T, { title: 'X', area: '', device: '', cost: 0, repairer: '', phone: 'gọi anh Tư', warrantyUntil: null, note: '' }));
  assert.equal(repairs([r], T)[0].underWarranty, true);
  const m = [meterChange('dien', '2026-09', 1200), meterChange('dien', '2026-10', 1385.5), meterChange('dien', '2026-12', 1700), meterChange('nuoc', '2026-11', 50)];
  m.forEach(ok);
  bad(meterChange('dien', '2026-13', 1));
  bad({ ...meterChange('dien', '2026-10', 1), data: { kind: 'nuoc', reading: 1, note: '' } });
  assert.deepEqual(meterRows(m, 'dien').map(x => [x.month, x.usage, x.months]), [['2026-12', 314.5, 2], ['2026-10', 185.5, 1], ['2026-09', null, 0]]);
  const s = [safetyChange('fire-extinguisher', { status: 'ok', checkedOn: '2026-03-01', note: '' }), safetyChange('gas-valve', { status: 'fix', checkedOn: T, note: '' }), safetyChange('door-lock', { status: 'ok', checkedOn: '2025-10-01', note: '' })];
  s.forEach(ok);
  bad({ id: 'sf-unknown', kind: 'safety', day: null, data: { status: 'ok', checkedOn: T, note: '' } });
  const rows = safetyRows(s, T);
  assert.deepEqual(rows.filter(x => !x.due).map(x => x.key), ['fire-extinguisher']);
});

test('kit, plants, lease and what Hôm nay shows', () => {
  const water = kitChange('water', { quantity: 6, expiry: '2026-12-05', note: '' }), food = kitChange('dry-food', { quantity: 2, expiry: null, note: '' });
  [water, food].forEach(ok);
  const kit = kitRows([water, food], T, INFO);
  assert.deepEqual([kit[0].enough, kit[0].expiry.label, kit[1].enough, kit[2].item], [true, 'Còn 6 ngày', false, null]);
  const fern = plantChange('pfern00000001', { name: 'Dương xỉ', waterDays: 2, fertDays: 30, lastWater: '2026-11-27', lastFert: null, note: '' });
  const cactus = plantChange('pcactus000001', { name: 'Xương rồng', waterDays: 10, fertDays: null, lastWater: '2026-11-25', lastFert: null, note: '' });
  [fern, cactus].forEach(ok);
  assert.deepEqual(plantRows([fern, cactus], T).map(p => [p.plant.name, p.water, p.fert, p.waterIn]), [['Dương xỉ', true, true, 0], ['Xương rồng', false, false, 6]]);
  const lease = leaseChange('lroom00000001', { address: 'P302, 12 Ngõ Trạm', landlord: 'Cô Hoa', phone: '0912 000 111', rent: 3500000, deposit: 3500000, startDate: '2025-12-15', endDate: '2026-12-15', payDay: 5, checks: ['don-ve-sinh'], note: '' });
  ok(lease);
  bad({ ...lease, data: { ...lease.data, checks: ['khong-co'] } });
  const view = leaseView([lease], T);
  assert.deepEqual([view.nextPay.date, view.end.daysLeft], ['2026-12-05', 16]);
  assert.deepEqual(homeDue([lease, fern, cactus, water], T, INFO).map(d => d.title), ['Hợp đồng thuê nhà hết hạn', 'Tưới cây: Dương xỉ', 'Túi khẩn cấp: nước uống dự trữ']);
});
