import test from 'node:test';
import assert from 'node:assert/strict';
import { addMonthsDay, careChange, careViews, clearPet, deletePetMed, foodChange, foodView, markCareDone, petMedChange, petMedViews, toggleDose } from '../lib/pet-care-book.ts';
import { checkLifeChange } from '../lib/life-spaces.ts';

const T = '2026-11-29', PET = '1f0c2a9e-5b7d-4c3e-9a11-2b3c4d5e6f70';
const ok = c => assert.equal(checkLifeChange('petcare', c).ok, true, JSON.stringify(c));
test('repeating care moves forward from the day it was done', () => {
  assert.equal(addMonthsDay('2026-11-30', 3), '2027-02-28');
  const deworm = careChange('cdeworm000001', { petId: PET, kind: 'deworm', name: 'Tẩy giun', dueDate: '2026-11-25', doneDate: null, repeatMonths: 3, note: '' });
  const vaccine = careChange('cvaccine00001', { petId: PET, kind: 'vaccine', name: 'Dại', dueDate: '2026-12-10', doneDate: null, repeatMonths: 12, note: '' });
  const other = careChange('cother0000001', { petId: 'another-pet', kind: 'checkup', name: 'Khám', dueDate: T, doneDate: null, repeatMonths: 0, note: '' });
  [deworm, vaccine, other].forEach(ok);
  const view = careViews([deworm, vaccine, other], PET, T);
  assert.deepEqual(view.open.map(v => [v.care.name, v.due.label]), [['Tẩy giun', 'Quá hạn 4 ngày'], ['Dại', 'Còn 11 ngày']]);
  const done = markCareDone(view.open[0], T);
  done.forEach(ok);
  assert.deepEqual([done[0].data.doneDate, done[1].data.dueDate, done[1].data.doneDate], [T, '2027-02-28', null]);
  assert.equal(markCareDone(careViews([other], 'another-pet', T).open[0], T).length, 1);
  assert.equal(checkLifeChange('petcare', careChange(null, { petId: 'Bad Id', kind: 'deworm', name: 'x', dueDate: T, doneDate: null, repeatMonths: 0, note: '' })).ok, false);
});

test('doses per day and food that runs out', () => {
  const med = petMedChange('qmed000000001', { petId: PET, name: 'Kháng sinh', dosesPerDay: 2, startDate: '2026-11-27', endDate: '2026-12-03', note: 'Nửa viên' });
  ok(med);
  let items = [med];
  let [view] = petMedViews(items, PET, T);
  assert.deepEqual([view.active, view.doses.length, view.doses[0].id], [true, 2, 'pd-qmed000000001-20261129-1']);
  const mark = toggleDose(view.id, view.doses[1], T);
  ok(mark);
  items = [...items, mark];
  [view] = petMedViews(items, PET, T);
  assert.deepEqual(view.doses.map(d => d.taken), [false, true]);
  assert.equal(deletePetMed(items, 'qmed000000001').length, 2);
  assert.equal(checkLifeChange('petcare', { ...mark, data: { medId: 'qmed000000001', dose: 1 } }).ok, false);
  const food = foodChange('ffood00000001', { petId: PET, name: 'Hạt', stockGrams: 2000, dailyGrams: 60, updatedOn: '2026-11-20' });
  ok(food);
  const f = foodView([food], PET, T);
  assert.deepEqual([f.left, f.daysLeft, f.runsOut], [1460, 24, '2026-12-23']);
  assert.equal(foodView([food], PET, '2027-02-01').left, 0);
  assert.equal(clearPet([...items, food], PET).length, 3);
});
