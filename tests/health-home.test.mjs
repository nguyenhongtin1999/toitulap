import test from 'node:test';
import assert from 'node:assert/strict';
import { checkLifeChange } from '../lib/life-spaces.ts';
import { adherence, bodyChange, bodyView, goalTooLow, energyByHour, goldenStart, healthCsv, pillToggle, pillWeek, sickMode, sickSwitch, sickTouch, toggleWaterSlot, waterPlanChange, waterPlanProblem, waterSlotView, waterSlots } from '../lib/health-more.ts';
import { cleanChange, cleanDone, cleanSetup, deepCleanViews, electricCost, electricForecast, mealPlanChange, mealPrep, mealWeek, mergeIngredients, splitQty, stashChange } from '../lib/home-more.ts';
import { weekSlots, weekText } from '../lib/meal-merge.ts';
import { setEnergy } from '../lib/wellness.ts';

const T = '2026-12-03';
const store = (space, changes, items = []) => {
  const map = new Map(items.map(i => [i.id, i]));
  for (const c of changes) { const r = checkLifeChange(space, c); assert.equal(r.ok, true, space + ' ' + JSON.stringify(c).slice(0, 220) + ' ' + (r.reason ?? '')); if (r.change.deleted) map.delete(c.id); else map.set(c.id, r.change); }
  return [...map.values()];
};
const weight = (id, day, kg) => ({ id, kind: 'metric', day, data: { type: 'weight', value: kg, value2: null, time: null, note: '' } });

test('BMI and weight goal', () => {
  assert.equal(checkLifeChange('health', bodyChange({ heightCm: 90, goalKg: null })).ok, false);
  const health = store('health', [bodyChange({ heightCm: 168, goalKg: 60 }), weight('hsamplewgt001', '2026-11-01', 65), weight('hsamplewgt002', T, 62.5)]);
  const v = bodyView(health);
  assert.equal(v.bmi, 22.1); assert.equal(v.band, 1);
  assert.deepEqual(v.goal, { target: 60, left: 2.5, pct: 50 });
  assert.deepEqual(v.series.map(s => s.bmi), [23, 22.1]);
});

test('mục tiêu cân nặng dưới mức thiếu cân không được theo dõi', () => {
  assert.equal(goalTooLow(53, 170), true);
  assert.equal(goalTooLow(53.5, 170), false);
  const low = bodyView(store('health', [bodyChange({ heightCm: 170, goalKg: 45 }), weight('hsamplewgt003', '2026-11-01', 60), weight('hsamplewgt004', T, 58)]));
  assert.equal(low.goal, null); assert.equal(low.goalBlocked, true);
  const noHeight = bodyView(store('health', [bodyChange({ heightCm: null, goalKg: 55 }), weight('hsamplewgt005', T, 58)]));
  assert.equal(noHeight.goal, null); assert.equal(noHeight.goalBlocked, true);
  const ok = bodyView(store('health', [bodyChange({ heightCm: 170, goalKg: 60 }), weight('hsamplewgt006', '2026-11-01', 66), weight('hsamplewgt007', T, 63)]));
  assert.equal(ok.goalBlocked, false); assert.deepEqual(ok.goal, { target: 60, left: 3, pct: 50 });
});

test('water schedule: even slots, tick adds and untick takes back', () => {
  assert.deepEqual(waterSlots({ wake: '06:30', sleep: '22:30', count: 8 }, 2000).map(s => `${s.time}/${s.ml}`), ['06:30/250', '08:30/250', '10:30/250', '12:30/250', '14:30/250', '16:30/250', '18:30/250', '20:30/250']);
  assert.deepEqual(waterSlots({ wake: '07:00', sleep: '23:00', count: 4 }, 2000).map(s => `${s.time}/${s.ml}`), ['07:00/500', '11:00/500', '15:00/500', '19:00/500']);
  assert.match(waterPlanProblem({ wake: '22:00', sleep: '07:00', count: 8 }), /sau giờ thức/);
  assert.equal(checkLifeChange('health', waterPlanChange({ wake: '22:00', sleep: '07:00', count: 8 })).ok, false);
  let health = [];
  const t1 = toggleWaterSlot(health, T, 0, 250);
  assert.equal(t1.deltaMl, 250); health = store('health', [t1.change], health);
  const v = waterSlotView(health, 2000, T, '09:15');
  assert.equal(v.done, 1); assert.equal(v.next.time, '10:30');
  const t2 = toggleWaterSlot(health, T, 0, 250);
  assert.equal(t2.deltaMl, -250); assert.equal(t2.change.deleted, true);
});

test('pill box week and adherence; dose times only for chosen slots', () => {
  const med = { name: 'Vitamin D', dosage: '1 viên', slots: ['sang', 'toi'], startDate: '2026-11-30', endDate: null, expiry: '2026-12-01', note: '', active: true, times: { sang: '07:00', toi: '21:00', trua: '12:00' } };
  let health = store('health', [{ id: 'msamplemed0001', kind: 'med', day: null, data: med }]);
  assert.deepEqual(health[0].data.times, { sang: '07:00', toi: '21:00' });
  health = store('health', [
    { id: 'ml-msamplemed0001-20261130-sang', kind: 'medlog', day: '2026-11-30', data: { medId: 'msamplemed0001', slot: 'sang' } },
    { id: 'ml-msamplemed0001-20261201-sang', kind: 'medlog', day: '2026-12-01', data: { medId: 'msamplemed0001', slot: 'sang' } },
    { id: 'ml-msamplemed0001-20261201-toi', kind: 'medlog', day: '2026-12-01', data: { medId: 'msamplemed0001', slot: 'toi' } },
  ], health);
  const w = pillWeek(health, '2026-11-30', T);
  assert.equal(w.rows.length, 2); assert.equal(w.rows[0].time, '07:00'); assert.equal(w.rows[0].expired, true);
  assert.deepEqual(w.rows[1].cells.map(c => c.state), ['missed', 'taken', 'missed', 'todo', 'future', 'future', 'future']);
  assert.equal(w.week, Math.round(3 / 8 * 100), '3 of the 8 doses due up to today');
  assert.equal(adherence(health, '2026-12-01', '2026-12-02'), 50);
  const toggled = pillToggle(w.rows[1].cells[3], 'msamplemed0001', 'toi');
  assert.equal(checkLifeChange('health', toggled).ok, true);
});

test('sick day mode counts each day it is on', () => {
  let health = store('health', [sickSwitch([], T, true)]);
  assert.deepEqual(sickMode(health), { since: T, days: [T] });
  const next = sickTouch(health, '2026-12-04');
  health = store('health', [next], health);
  assert.deepEqual(sickMode(health).days, [T, '2026-12-04']);
  health = store('health', [sickSwitch(health, '2026-12-05', false)], health);
  assert.deepEqual(sickMode(health), { since: null, days: [T, '2026-12-04'] });
  assert.equal(sickTouch(health, '2026-12-06'), null);
  assert.equal(checkLifeChange('health', { id: 'sick-plan', kind: 'sick', day: null, data: { contacts: [{ name: 'Mẹ', phone: '0901 234 567', relation: 'mẹ' }], meds: 'Hạ sốt', dishIds: ['r:chao-ga'], pause: '' } }).ok, true);
});

test('energy by hour needs ten samples before naming a golden band', () => {
  let health = [];
  for (let i = 0; i < 4; i++) {
    const day = `2026-11-${String(20 + i).padStart(2, '0')}`;
    health = store('health', [setEnergy(health, day, 'morning', 5, 9)], health);
    health = store('health', [setEnergy(health, day, 'afternoon', 2, 15)], health);
    health = store('health', [setEnergy(health, day, 'evening', 3, 20)], health);
  }
  const e = energyByHour(health, T);
  assert.equal(e.samples, 12); assert.equal(e.golden.key, 'morning'); assert.equal(e.golden.avg, 5);
  assert.equal(energyByHour(health.slice(0, 2), T).golden, null);
  assert.deepEqual(goldenStart({ from: 8, to: 11 }, [{ start: '08:00', end: '09:00' }]), { start: '09:00', taken: false });
  assert.deepEqual(goldenStart({ from: 8, to: 11 }, [{ start: '08:00', end: '11:00' }]), { start: '08:00', taken: true });
  // Today at 9:40: past half-hours are skipped, and nothing is left once the band has gone by.
  assert.deepEqual(goldenStart({ from: 8, to: 11 }, [], 9 * 60 + 40), { start: '10:00', taken: false });
  assert.equal(goldenStart({ from: 8, to: 11 }, [], 11 * 60).taken, true);
  assert.deepEqual(goldenStart({ from: 21, to: 5 }, [], 23 * 60 + 10), { start: '23:30', taken: false });
  const cleared = setEnergy(health, '2026-11-20', 'morning', null);
  assert.equal(cleared.data.hours.morning, undefined);
});

test('health CSV is one long table with escaping', () => {
  const health = store('health', [weight('hsamplewgt001', '2026-11-01', 65), { id: 'ysamplesym001', kind: 'symptom', day: '2026-11-02', data: { name: 'Đau đầu, chóng mặt', severity: 2, endDate: null, medication: '', note: 'sau "ca đêm"' } }]);
  const csv = healthCsv(health, [{ id: 'w', day: '2026-11-01', ml: 1500 }]);
  const lines = csv.replace('﻿', '').trim().split('\r\n');
  assert.equal(lines[0], 'Ngày,Giờ,Loại,Giá trị,Giá trị 2,Đơn vị / thêm,Ghi chú');
  assert.equal(lines.length, 4);
  assert.ok(lines.includes('2026-11-02,,Triệu chứng,"Đau đầu, chóng mặt",2,,"sau ""ca đêm"""'));
});

test('meal week, merged ingredients and cooking order for a prep day', () => {
  assert.deepEqual(splitQty('200g thịt bò'), { qty: '200g', name: 'thịt bò' });
  assert.deepEqual(mergeIngredients([{ name: 'Thịt bò', qty: '200g' }, { name: 'thịt bò', qty: '100g' }, { name: 'Hành lá', qty: '' }, { name: 'Trứng', qty: '2 quả' }, { name: 'trứng', qty: '1 vỉ' }]),
    [{ name: 'Hành lá', qty: '' }, { name: 'Thịt bò', qty: '300g' }, { name: 'Trứng', qty: '2 quả + 1 vỉ' }]);
  const recipes = [{ id: 'bo-xao', title: 'Bò xào', minutes: 20, ingredients: [{ name: 'Thịt bò', quantity: '200g' }] }];
  const dishes = [{ id: 'dsampledish001', day: null, data: { name: 'Canh chua', minutes: 40, cost: null, servings: 2, ingredients: ['100g thịt bò', 'Me'], steps: [], note: '', rating: 0, cookCount: 0, lastCooked: null } }];
  const kitchen = store('kitchen', [
    mealPlanChange('2026-12-06', 'trua', { ref: 'r:bo-xao', title: 'Bò xào', note: '' }),
    mealPlanChange('2026-12-06', 'toi', { ref: 'd:dsampledish001', title: 'Canh chua', note: '' }),
    mealPlanChange('2026-12-06', 'sang', { ref: null, title: 'Bánh mì', note: '' }),
  ]);
  const w = mealWeek(kitchen, '2026-11-30');
  assert.equal(w.planned, 3); assert.equal(w.days[6].slots.trua.title, 'Bò xào');
  const prep = mealPrep(Object.values(w.days[6].slots).filter(Boolean), recipes, dishes);
  assert.deepEqual(prep.order.map(o => o.title), ['Canh chua', 'Bò xào']); assert.equal(prep.totalMinutes, 60);
  assert.deepEqual(prep.freeform, ['Bánh mì']);
  assert.ok(prep.ingredients.some(i => i.name === 'Thịt bò' && i.qty === '300g'));
  assert.match(weekText(weekSlots(kitchen, [], '2026-11-30').days), /^Chủ nhật 6\/12: Sáng: Bánh mì · Trưa: Bò xào · Tối: Canh chua$/);
});

test('stash, deep clean and electricity', () => {
  assert.equal(checkLifeChange('papers', stashChange('scsamplestash1', { name: 'Chìa khoá dự phòng', place: '', group: 'keys', note: '' })).ok, false, 'a place is required');
  let home = store('home', [cleanChange('bep', cleanSetup('bep', 2, '2026-09-20'))]);
  let v = deepCleanViews(home, T).find(r => r.room === 'bep');
  assert.equal(v.next, '2026-11-20'); assert.equal(v.due, true); assert.equal(v.total, 4);
  assert.equal(deepCleanViews(home, T).find(r => r.room === 'phong-tam').configured, false);
  home = store('home', [cleanChange('bep', cleanDone({ ...v.d, tasks: v.d.tasks.map(t => ({ ...t, done: true })) }, T))], home);
  v = deepCleanViews(home, T).find(r => r.room === 'bep');
  assert.equal(v.next, '2027-02-03'); assert.equal(v.done, 0); assert.deepEqual(v.d.logs, [T, '2026-09-20']);

  assert.equal(electricCost(150).total, 100 * 1901 + 50 * 2289);
  assert.equal(electricCost(800).total, 2_419_000);
  assert.equal(electricForecast([], T).available, false);
  home = store('home', [
    { id: 'm-dien-202609', kind: 'meter', day: null, data: { kind: 'dien', reading: 1000, note: '' } },
    { id: 'm-dien-202610', kind: 'meter', day: null, data: { kind: 'dien', reading: 1120, note: '' } },
    { id: 'm-dien-202611', kind: 'meter', day: null, data: { kind: 'dien', reading: 1244, note: '' } },
    { id: 'm-dien-202612', kind: 'meter', day: null, data: { kind: 'dien', reading: 1394, note: '' } },
  ], home);
  const f = electricForecast(home, T);
  // December is already read, so the next reading is January 2027: 31 days of December, VAT back to 10%.
  assert.equal(f.available, true); assert.equal(f.month, '2027-01'); assert.deepEqual(f.months, ['2026-10', '2026-11', '2026-12']);
  assert.equal(f.perDay, Math.round((120 / 30 + 124 / 31 + 150 / 30) / 3 * 10) / 10);
  assert.equal(f.kwh, Math.round((120 / 30 + 124 / 31 + 150 / 30) / 3 * 31));
  assert.equal(f.cost, electricCost(f.kwh).total); assert.equal(f.vat, 0.1);
  assert.equal(f.lastKwh, 150); assert.equal(f.lastMonth, '2026-12');
  // Without the December reading the next one is this month: November has 30 days and VAT is still 8%.
  const g = electricForecast(home.filter(i => i.id !== 'm-dien-202612'), T);
  assert.equal(g.month, '2026-12'); assert.equal(g.vat, 0.08); assert.equal(g.lastMonth, '2026-11'); assert.equal(g.kwh, Math.round((120 / 30 + 124 / 31) / 2 * 30));
});

test('coach nudges an overdue deep clean, badges count the new books, stash stays out of both', async () => {
  const { smartSuggestions } = await import('../lib/coach.ts');
  const { badges } = await import('../lib/self-score.ts');
  const home = store('home', [cleanChange('bep', { ...cleanSetup('bep', 3, '2026-08-01'), logs: ['2026-08-01', '2026-05-01', '2026-02-01'] })]);
  const papers = store('papers', [stashChange(null, { name: 'Chìa khoá dự phòng', place: 'Nhờ chị Lan giữ', group: 'keys', note: '' })]);
  const tips = smartSuggestions({ home, papers }, T);
  const tip = tips.find(t => t.key === 'deepclean-bep');
  assert.ok(tip, 'overdue room suggested');
  assert.deepEqual(tip.target, { app: 'homecare', view: 'deepclean' });
  assert.ok(!JSON.stringify(tips).includes('chị Lan') && !JSON.stringify(tips).includes('Chìa khoá dự phòng'), 'stash never leaks into suggestions');
  const health = store('health', [bodyChange({ heightCm: 165, goalKg: null })]);
  const list = badges({ home, papers, health, kitchen: [] }, T, []);
  assert.equal(list.find(b => b.key === 'deepclean-3').unlocked, true);
  assert.equal(list.find(b => b.key === 'body-1').unlocked, true);
  assert.equal(list.find(b => b.key === 'sickplan-1').unlocked, false);
  assert.ok(!list.some(b => /stash|cất/i.test(b.key + b.name)), 'no stash badge');
  const { morningBriefing } = await import('../lib/briefing.ts');
  const brief = JSON.stringify(morningBriefing({ papers, home }, T, 8, new Set(), {}, 20));
  assert.ok(!brief.includes('chị Lan') && !brief.includes('Chìa khoá dự phòng'), 'stash never in the morning briefing');
});

test('nguồn Sức khoẻ đã kiểm lại cho 2026 và trang Khẩn cấp nêu tổng đài 113', async () => {
  const { readFileSync } = await import('node:fs');
  const cat = readFileSync(new URL('../content/health-catalog.ts', import.meta.url), 'utf8');
  const ui = readFileSync(new URL('../components/health-workspace.tsx', import.meta.url), 'utf8');
  assert.match(cat, /HEALTH_READ_AT = '13\/12\/2026'/);
  assert.match(cat, /Thông tư 42\/2026\/TT-BYT/);
  assert.doesNotMatch(cat, /ttcapcuu115\.medinet|ItemID=24836|ItemID=26146/);
  assert.match(ui, /href="tel:113"/);
  assert.match(ui, /href="tel:115"/);
  const more = readFileSync(new URL('../components/health-more.tsx', import.meta.url), 'utf8');
  assert.match(more, /goalTooLow\(goalKg, heightCm\)/);
  assert.match(more, /Nhập chiều cao để đặt cân nặng mục tiêu/);
});
