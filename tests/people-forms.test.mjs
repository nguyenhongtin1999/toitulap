import test from 'node:test';
import assert from 'node:assert/strict';
import { checkLifeChange } from '../lib/life-spaces.ts';
import { giftChange, gotChange, lentChange, socialChange } from '../lib/circle.ts';
import { dateChange, dateViews, personChange, personViews } from '../lib/people.ts';
import * as forms from '../lib/people-forms.ts';

const T = '2027-01-02', item = (id, kind, data, day = null) => ({ id, kind, day, rev: 1, data }), stored = change => { const checked = checkLifeChange('people', change); assert.ok(checked.ok, checked.reason); };

test('Người: báo đúng chỗ thiếu hay sai, sinh nhật bỏ trống được, lưu rồi mở lại vẫn đủ', () => {
  const { personForm, readPersonForm } = forms, error = part => readPersonForm(personForm({ name: 'Cô Sáu', ...part })).error;
  assert.equal(error({ name: '  ' }), 'Nhập tên hoặc cách bạn gọi.'); assert.match(error({ phone: 'gọi tôi' }), /^Số điện thoại chỉ gồm/);
  assert.equal(error({ day: '31', month: '2' }), 'Ngày sinh: tháng 2 chỉ có 29 ngày.'); assert.equal(error({ day: '30' }), 'Ngày sinh: ghi cả ngày và tháng.'); assert.equal(error({ year: '1960' }), 'Ngày sinh: ghi cả ngày và tháng.'); assert.equal(error({ day: '1', month: '13' }), 'Ngày sinh: tháng từ 1 đến 12.'); assert.equal(error({ day: '1', month: '1', year: '60' }), 'Ngày sinh: năm từ 1900 đến 2100.');
  const read = readPersonForm(personForm({ name: ' Cô Sáu ', relation: 'other', phone: ' 0912.345.678 ', cycleDays: 7, note: ' Bán bún ', day: '30', month: '2', year: '1960', lunar: true }));
  assert.deepEqual(read, { person: { name: 'Cô Sáu', relation: 'other', phone: '0912.345.678', cycleDays: 7, note: 'Bán bún' }, birthday: { dayOfMonth: 30, month: 2, year: 1960, lunar: true } }); stored(personChange(null, read.person));
  assert.equal(readPersonForm(personForm({ name: 'Ba' })).birthday, null);
  const view = personViews([item('p', 'person', read.person), item('e', 'date', { title: 'Sinh nhật cô Sáu', kind: 'birthday', ...read.birthday, leap: false, remindDays: 3, personId: 'p', note: '' })], T)[0];
  assert.deepEqual(readPersonForm(forms.personFormOf(view)), read);
});

test('Ngày quan trọng: so đúng số ngày của tháng, tháng nhuận chỉ nhận khi năm đó có', () => {
  const { dateForm, readDateForm } = forms, error = part => readDateForm(dateForm({ title: 'Giỗ ông', day: '12', month: '12', ...part })).error;
  assert.equal(error({ title: '' }), 'Đặt tên cho dịp này.'); assert.equal(error({ day: '' }), 'Ghi cả ngày và tháng.'); assert.equal(error({ day: '29', month: '2', year: '2026' }), 'Tháng 2/2026 chỉ có 28 ngày.'); assert.equal(error({ day: '29', month: '2', year: '2024' }), undefined); assert.equal(error({ day: '31', lunar: true }), 'Tháng âm lịch nhiều nhất là 30 ngày.');
  assert.equal(error({ lunar: true, leap: true, year: '2015' }), 'Năm 2015 không có tháng 12 nhuận.'); assert.equal(error({ lunar: true, leap: true, month: '6', year: '2025' }), undefined);
  const { date } = readDateForm(dateForm({ title: ' Giỗ ông ', kind: 'memorial', day: '12', month: '12', year: '2015', lunar: true, remindDays: 7, personId: null, note: ' Mua hoa ' }));
  assert.deepEqual(date, { title: 'Giỗ ông', kind: 'memorial', month: 12, dayOfMonth: 12, year: 2015, lunar: true, leap: false, remindDays: 7, personId: null, note: 'Mua hoa' }); stored(dateChange(null, date));
  assert.equal(readDateForm(dateForm({ title: 'A', day: '1', month: '1', leap: true })).date.leap, false, 'dương lịch thì không có tháng nhuận');
  assert.deepEqual(readDateForm(forms.dateFormOf(dateViews([item('e', 'date', date)], T)[0])).date, date);
});

test('Mượn, quà, quà đã nhận, buổi gặp: đủ chữ mới lưu, ngày và tiền đọc đúng', () => {
  const lend = part => forms.readLendForm(forms.lendForm(T, { itemName: 'Máy khoan', borrower: 'Khoa', ...part }));
  assert.equal(lend({ borrower: ' ' }).error, 'Ghi món đồ và người mượn.'); assert.equal(lend({ dueDate: '2027-01-01' }).error, 'Ngày hẹn trả phải sau ngày cho mượn.'); assert.equal(lend({ returnedDate: '2026-12-30' }).error, 'Ngày cho mượn phải trước ngày đã trả.');
  const { item: tool } = lend({ dueDate: '2027-01-09' }); assert.deepEqual(tool, { itemName: 'Máy khoan', borrower: 'Khoa', personId: null, borrowedDate: T, dueDate: '2027-01-09', returnedDate: null, note: '' }); stored(lentChange(null, tool)); assert.deepEqual(forms.readLendForm(forms.lendFormOf('ln', tool)).item, tool); assert.equal(lend({}).item.dueDate, null);
  const gift = part => forms.readGiftForm(forms.giftForm({ recipient: 'Mẹ', occasion: 'Tết', ...part }));
  assert.equal(gift({ occasion: '' }).error, 'Ghi người nhận và dịp tặng.'); assert.equal(gift({ budget: 'abc' }).error, 'Số tiền chưa đọc được, ví dụ 300k.'); assert.equal(gift({ actual: 'nhiều' }).error, 'Số tiền chưa đọc được, ví dụ 300k.');
  const { gift: plan } = gift({ budget: '300k', actual: '350.000', status: 'bought' }); assert.deepEqual([plan.budget, plan.actual, plan.status, plan.occasionDate], [300000, 350000, 'bought', null]); stored(giftChange(null, plan)); assert.deepEqual(forms.readGiftForm(forms.giftFormOf('gf', plan)).gift, plan); assert.deepEqual([gift({}).gift.budget, gift({}).gift.actual], [0, null], 'chưa chi thì để trống, không phải 0 đồng');
  assert.equal(forms.readGotForm({ ...forms.gotForm(T), giver: 'Hân' }).error, 'Ghi món quà và người tặng.'); const { gift: got } = forms.readGotForm({ ...forms.gotForm(T), giver: ' Hân ', giftName: 'Hộp bánh' }); assert.equal(got.giver, 'Hân'); stored(gotChange(null, got));
  assert.equal(forms.readMeetForm({ id: null, title: '', day: T, kind: 'friends', energy: 1, note: '' }).error, 'Ghi tên buổi gặp hoặc nhóm bạn.'); stored(socialChange(null, T, forms.readMeetForm({ id: null, title: 'Cà phê', day: T, kind: 'friends', energy: -2, note: ' mệt ' }).log));
});
