import test from 'node:test';
import assert from 'node:assert/strict';
import { appointmentChange, deleteMedicine, dosesOn, healthToday, medChange, medLogId, medViews, metricChange, metricsByType, sleepChange, sleepMinutes, sleepWeek, symptomChange, symptomViews, toggleDose, upcomingVisits, vaccineChange, visitSummary } from '../lib/health-records.ts';
import { checkLifeChange } from '../lib/life-spaces.ts';

const T = '2026-11-29';
const apply = (items, changes) => { const map = new Map(items.map(item => [item.id, item])); for (const c of changes) { if (c.deleted) map.delete(c.id); else map.set(c.id, c); } return [...map.values()]; };
const med = (extra = {}) => ({ name: 'Amoxicillin', dosage: '1 viên', slots: ['sang', 'toi'], startDate: '2026-11-25', endDate: '2026-12-01', expiry: null, note: '', active: true, ...extra });
const ok = change => assert.equal(checkLifeChange('health', change).ok, true, JSON.stringify(change));
const bad = change => assert.equal(checkLifeChange('health', change).ok, false, JSON.stringify(change));

test('medicines: today by slot, marks per slot, and deleting removes the marks', () => {
  let items = [medChange('mamox00000001', med()), medChange('mvitc00000001', med({ name: 'Vitamin C', slots: ['trua'], startDate: '2026-11-01', endDate: null, expiry: '2026-12-10' })), medChange('mold000000001', med({ name: 'Cũ', endDate: '2026-11-20', startDate: '2026-11-10' }))];
  items.forEach(ok);
  let doses = dosesOn(items, T);
  assert.deepEqual(doses.map(g => [g.slot, g.rows.map(r => r.name)]), [['sang', ['Amoxicillin']], ['trua', ['Vitamin C']], ['toi', ['Amoxicillin']]]);
  const mark = toggleDose(doses[0].rows[0], T);
  ok(mark);
  assert.equal(mark.id, 'ml-mamox00000001-20261129-sang');
  items = apply(items, [mark, { id: medLogId('mamox00000001', '2026-11-28', 'sang'), kind: 'medlog', day: '2026-11-28', data: { medId: 'mamox00000001', slot: 'sang' } }]);
  doses = dosesOn(items, T);
  assert.equal(doses[0].rows[0].taken, true);
  assert.deepEqual(healthToday(items, T).left, 2);
  const views = medViews(items, T);
  const amox = views.find(v => v.id === 'mamox00000001');
  // 25–29/11: five days, two slots each.
  assert.deepEqual([amox.taken7, amox.planned7], [2, 10]);
  assert.equal(views.find(v => v.id === 'mvitc00000001').expiry.label, 'Hết hạn sau 11 ngày');
  assert.equal(views.find(v => v.id === 'mold000000001').today, false);
  assert.equal(toggleDose(doses[0].rows[0], T).deleted, true);
  items = apply(items, deleteMedicine(items, 'mamox00000001'));
  assert.equal(items.some(i => i.kind === 'medlog'), false);
  // A mark must match its id: medicine, date and slot.
  bad({ id: 'ml-mamox00000001-20261129-sang', kind: 'medlog', day: '2026-11-28', data: { medId: 'mamox00000001', slot: 'sang' } });
  bad({ id: 'ml-mamox00000001-20261129-sang', kind: 'medlog', day: T, data: { medId: 'mamox00000001', slot: 'toi' } });
  bad(medChange(null, med({ slots: [] })));
  bad(medChange(null, med({ endDate: '2026-11-01' })));
});

test('visits: upcoming appointments and next vaccine doses, soonest first', () => {
  const items = [
    appointmentChange('adent00000001', '2026-12-05', { title: 'Lấy cao răng', kind: 'nhakhoa', time: '09:30', place: 'Nha khoa A', note: '', done: false }),
    appointmentChange('apast00000001', '2026-11-20', { title: 'Khám tổng quát', kind: 'kham', time: null, place: '', note: '', done: true }),
    vaccineChange('vflu000000001', '2026-11-01', { name: 'Cúm', dose: 'Mũi 1', place: 'VNVC', nextDate: '2026-12-01', note: '' }),
  ];
  items.forEach(ok);
  assert.deepEqual(upcomingVisits(items, T).map(r => [r.title, r.due.label]), [['Cúm: mũi tiếp theo', 'Còn 2 ngày'], ['Lấy cao răng', 'Còn 6 ngày']]);
  assert.equal(upcomingVisits(items, T)[1].detail, 'Nha khoa · 09:30 · Nha khoa A');
  assert.deepEqual(healthToday(items, T).visits.length, 2);
  bad(vaccineChange(null, T, { name: 'Cúm', dose: '', place: '', nextDate: T, note: '' }));
  bad(appointmentChange(null, T, { title: 'X', kind: 'kham', time: '25:00', place: '', note: '', done: false }));
});

test('metrics: ranges per type, blood pressure needs both numbers, latest first', () => {
  const w1 = metricChange('hw00000000001', '2026-11-20', { type: 'weight', value: 58.5, value2: null, time: null, note: '' });
  const w2 = metricChange('hw00000000002', T, { type: 'weight', value: 58.2, value2: null, time: '07:00', note: '' });
  const bp = metricChange('hbp0000000001', T, { type: 'bp', value: 118, value2: 76, time: null, note: '' });
  [w1, w2, bp].forEach(ok);
  assert.equal(checkLifeChange('health', metricChange(null, T, { type: 'temp', value: 37.25, value2: null, time: null, note: '' })).change.data.value, 37.3);
  bad(metricChange(null, T, { type: 'bp', value: 118, value2: null, time: null, note: '' }));
  bad(metricChange(null, T, { type: 'bp', value: 80, value2: 120, time: null, note: '' }));
  bad(metricChange(null, T, { type: 'weight', value: 5800, value2: null, time: null, note: '' }));
  bad(metricChange(null, T, { type: 'weight', value: 58, value2: 3, time: null, note: '' }));
  const groups = metricsByType([w1, w2, bp]);
  assert.deepEqual(groups.map(g => [g.type, g.rows[0].metric.value]), [['weight', 58.2], ['bp', 118]]);
});

test('symptoms count days and sleep handles midnight', () => {
  const s = symptomChange('ycough0000001', '2026-11-26', { name: 'Ho', severity: 2, endDate: null, medication: '', note: '' });
  ok(s);
  assert.deepEqual(symptomViews([s], T).map(v => [v.ongoing, v.days]), [[true, 4]]);
  bad(symptomChange(null, T, { name: 'Ho', severity: 6, endDate: null, medication: '', note: '' }));
  bad(symptomChange(null, T, { name: 'Ho', severity: 2, endDate: '2026-11-01', medication: '', note: '' }));
  assert.equal(sleepMinutes({ bed: '23:30', wake: '06:45' }), 435);
  assert.equal(sleepMinutes({ bed: '01:00', wake: '07:00' }), 360);
  const nights = [sleepChange(T, { bed: '23:30', wake: '06:30', quality: 4, napMinutes: null, note: '' }), sleepChange('2026-11-28', { bed: '00:30', wake: '07:00', quality: null, napMinutes: 20, note: '' }), sleepChange('2026-11-27', { bed: '23:00', wake: '06:00', quality: 3, napMinutes: null, note: '' })];
  nights.forEach(ok);
  const week = sleepWeek(nights, T);
  assert.deepEqual([week.nightsLogged, week.average, week.bedSpread], [3, Math.round((420 + 390 + 420) / 3), 90]);
  bad({ ...sleepChange(T, { bed: null, wake: null, quality: null, napMinutes: null, note: '' }) });
  bad({ ...sleepChange(T, { bed: '23:00', wake: null, quality: null, napMinutes: null, note: '' }), day: '2026-11-28' });
  const summary = visitSummary([...nights, s, medChange('mamox00000001', med())], T);
  assert.match(summary, /Amoxicillin, 1 viên \(sáng, tối\)/);
  assert.match(summary, /Ho, mức 2\/5, từ 2026-11-26 \(còn\)/);
  assert.match(summary, /Giấc ngủ 7 đêm: trung bình 6 giờ 50 phút/);
});
