import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {keptToday} from '../lib/kept-today.ts';
import {appointmentChange, medChange, medLogId} from '../lib/health-records.ts';
import {sickSwitch} from '../lib/health-more.ts';
import {dateChange, personChange} from '../lib/people.ts';
import {decisionChange, letterChange} from '../lib/reflect.ts';
import {choreChange} from '../lib/chores.ts';
import {blockChange} from '../lib/day-blocks.ts';

const DAY = '2027-01-04', at = (h, m = 0) => h * 60 + m;
const none = {day: DAY, minute: at(10), health: [], people: [], reflect: [], chores: [], plan: [], kitchen: [], meals: [], reminders: [], tasks: [], due: [], fixes: []};
const kept = more => keptToday({...none, ...more}), lines = rows => rows.map(row => `${row.when}: ${row.title}`);
const med = (name, slots) => medChange('m' + name, {name, dosage: '1 viên', slots, startDate: '2027-01-01', endDate: null, expiry: null, note: '', active: true});
const birthday = (title, month, dayOfMonth, remindDays = 7) => dateChange('e' + title, {title, kind: 'birthday', month, dayOfMonth, year: null, lunar: false, leap: false, remindDays, personId: null, note: ''});
const block = (id, start, end, title, done = false) => blockChange(id, DAY, {start, end, title, source: 'custom', sourceId: null, done});

test('chưa ghi gì thì mục “Hôm nay cần nhớ” không có dòng nào', () => assert.deepEqual(kept({}), []));

test('thuốc còn lại hôm nay đứng đầu, uống đủ rồi thì thôi nhắc', () => {
  const meds = [med('Vitamin C', ['sang']), med('Amlodipin', ['sang', 'toi'])];
  const rows = kept({health: meds, tasks: [{id: 't1', text: 'Nộp hồ sơ'}]});
  assert.deepEqual(lines(rows), ['Thuốc: Còn 3 liều: Amlodipin, Vitamin C', 'Hôm nay: Nộp hồ sơ']);
  assert.deepEqual(rows[0].go, {to: 'app', app: 'health', kind: 'health:records', title: 'Sổ sức khoẻ'});
  const log = (id, slot) => ({id: medLogId(id, DAY, slot), kind: 'medlog', day: DAY, data: {medId: id, slot}});
  assert.deepEqual(kept({health: [...meds, log('mVitamin C', 'sang'), log('mAmlodipin', 'sang'), log('mAmlodipin', 'toi')]}), []);
});

test('lịch khám trong ba ngày tới, ngày ốm đang bật', () => {
  const visit = (id, day, title) => appointmentChange(id, day, {title, kind: 'kham', time: '08:30', place: 'Bệnh viện', note: '', done: false});
  const health = [visit('a1', '2027-01-05', 'Khám răng'), visit('a2', '2027-01-12', 'Tái khám'), sickSwitch([], DAY, true)];
  assert.deepEqual(lines(kept({health})), ['Ngày ốm: Nghỉ, uống đủ nước, ăn nhẹ', 'Mai: Khám răng']);
  assert.deepEqual(kept({health})[0].go, {to: 'book', part: null});
  const reminders = [{id: 'r1', title: 'Gọi cho mẹ', time: '19:30', occurrence: DAY}];
  assert.deepEqual(lines(kept({health: [visit('a1', '2027-01-05', 'Khám răng')], reminders})), ['19:30: Gọi cho mẹ', 'Mai: Khám răng']);
  assert.deepEqual(lines(kept({health: [visit('a1', DAY, 'Khám răng')], reminders})), ['Hôm nay: Khám răng', '19:30: Gọi cho mẹ']);
});

test('lời nhắc và khung giờ xếp chung theo giờ; lời nhắc ngày khác không lẫn vào', () => {
  const reminders = [{id: 'r2', title: 'Gọi cho mẹ', time: '19:30', occurrence: DAY}, {id: 'r1', title: 'Uống nước', time: '09:00', occurrence: DAY}, {id: 'r3', title: 'Họp lớp', time: '08:00', occurrence: '2027-01-06'}];
  const plan = [block('b1', '09:30', '10:30', 'Viết báo cáo'), block('b2', '14:00', null, 'Dọn kho')];
  assert.deepEqual(lines(kept({reminders, plan})), ['9:00: Uống nước', 'Bây giờ: Viết báo cáo', '19:30: Gọi cho mẹ']);
  assert.deepEqual(lines(kept({reminders, plan, minute: at(12)})), ['9:00: Uống nước', '14:00: Dọn kho', '19:30: Gọi cho mẹ']);
  assert.deepEqual(lines(kept({plan: [block('b1', '09:30', '10:30', 'Viết báo cáo', true)]})), []);
});

test('sinh nhật đúng ngày đứng trên, sắp tới thì đứng dưới các khoản đến hạn', () => {
  const people = [birthday('Sinh nhật mẹ', 1, 4), birthday('Sinh nhật Lan', 1, 7), birthday('Sinh nhật Minh', 3, 1)];
  const due = [{key: 'd1', title: 'Tiền mạng', due: {daysLeft: -2}, target: 'recurring'}, {key: 'd2', title: 'Thẻ Vietcombank', due: {daysLeft: 1}, target: 'recurring', card: true}];
  assert.deepEqual(lines(kept({people, due})), ['Hôm nay: Sinh nhật mẹ', 'Trễ hạn: Tiền mạng', 'Mai: Thẻ Vietcombank', '3 ngày: Sinh nhật Lan']);
  assert.deepEqual(kept({due})[1].go, {to: 'due', target: 'recurring', card: true});
  const friends = ['An', 'Bình', 'Chi'].map(name => personChange('p' + name, {name, relation: 'friend', phone: '', cycleDays: 7, note: ''}));
  const [check] = kept({people: friends}); assert.equal(check.when, 'Hỏi thăm'); assert.match(check.title, /, thêm 1 người$/);
});

test('thực đơn hôm nay: bữa đã qua hay đã ăn thì thôi', () => {
  const meal = (id, slot, title, status = 'planned', day = DAY) => ({id, slot, title, status, day, ingredients: '', note: ''});
  const meals = [meal('1', 'sang', 'Phở bò'), meal('2', 'trua', 'Cơm gà', 'eaten'), meal('3', 'toi', 'Cá kho'), meal('4', 'toi', 'Canh chua'), meal('5', 'toi', 'Rau luộc'), meal('6', 'toi', 'Lẩu', 'planned', '2027-01-05')];
  assert.deepEqual(lines(kept({meals, minute: at(8)})), ['Bữa sáng: Phở bò', 'Bữa tối: Cá kho, Canh chua, thêm 1 món']);
  assert.deepEqual(lines(kept({meals, minute: at(18)})), ['Bữa tối: Cá kho, Canh chua, thêm 1 món']);
  assert.deepEqual(kept({meals, minute: at(22)}), []);
});

test('việc nhà đến hạn, bài Gỡ rối đã hẹn, thư tới ngày mở, quyết định tới ngày xem lại', () => {
  const chore = (id, title, dueDate) => choreChange(id, {title, area: 'Nhà ở', repeat: 'weekly', dueDate, doneDate: null, lastDoneDate: null, prevDueDate: null, prevLastDoneDate: null, createdDay: '2026-12-01', order: 0});
  const reflect = [letterChange('l1', '2026-07-01', {title: 'Gửi mình nửa năm sau', body: '…', openOn: DAY, opened: false}), letterChange('l2', '2026-07-01', {title: 'Chưa tới ngày', body: '…', openOn: '2027-02-01', opened: false}),
    decisionChange('d1', '2026-10-01', {title: 'Chuyển trọ', topic: '', decision: '', reason: '', expected: '', reviewOn: '2027-01-02', reviewedOn: null, outcome: '', rating: null, lesson: ''})];
  const rows = kept({chores: [chore('c1', 'Đổ rác', DAY), chore('c2', 'Lau nhà', '2027-01-02'), chore('c3', 'Giặt rèm', DAY), chore('c4', 'Rửa xe', '2027-01-09')], reflect, fixes: [{fix: {ref: 'R01-06', title: 'Xin hoàn tiền vé.'}, follow: {kind: 'waiting'}}, {fix: {ref: 'R02-01', title: 'Huỷ gói cũ'}, follow: {kind: 'later'}}]});
  assert.equal(rows.length, 5);
  assert.match(lines(rows)[0], /^Việc nhà: Lau nhà, .+, thêm 1 việc$/);
  assert.deepEqual(lines(rows).slice(1), ['Hỏi lại: Xin hoàn tiền vé', 'Làm tiếp: Huỷ gói cũ', 'Mở thư: Gửi mình nửa năm sau', 'Xem lại: Chuyển trọ']);
  assert.equal(rows[1].go.kind, 'life:fix:R01-06');
  assert.equal(new Set(rows.map(row => row.key)).size, rows.length);
});

test('mục này không lôi chuyện điểm danh ra: thói quen, điểm tuần, tổng kết tuần nằm trong Sổ ghi', () => {
  const code = readFileSync(new URL('../lib/kept-today.ts', import.meta.url), 'utf8');
  assert.doesNotMatch(code, /habitViews|monthlyRitual|yearEndGuide|view\.week|self-score/);
});
