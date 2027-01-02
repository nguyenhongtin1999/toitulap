import test from 'node:test';
import assert from 'node:assert/strict';
import { boardPeople, boardRows, monthName, monthOf, monthRange, personMonth, shiftMonth, weekDays, weekRange } from '../lib/shared-home-board.ts';
import { finishTurn, houseOf, slotAfter, turnSlots, turnViews } from '../lib/shared-home.ts';

const T = '2027-01-02', G = 'kgnhaminh0000001', item = (id, kind, data, day = null) => ({ id, kind, day, data });
const money = [item(G, 'sgroup', { name: 'Nhà mình', kind: 'house', members: ['Mình', 'Hân', 'Khoa', 'Vy'], me: 'Mình', note: '' })];
const turn = (id, title, art, repeat, due, at, more = {}) => item(id, 'hturn', { title, art, repeat, due, people: ['Mình', 'Hân', 'Khoa', 'Vy'], at, everyone: true, ...more });
const done = (id, day, turnId, title, who) => item(id, 'hdone', { turnId, title, who }, day);
const TURNS = [turn('htmua0000000', 'Mua đồ dùng chung', 'basket', 'monthly', '2027-01-09', 2), turn('httam0000000', 'Cọ nhà tắm', 'bucket', 'weekly', T, 2), turn('htrac0000000', 'Đổ rác', 'bin', 'daily', T, 0), turn('htbep0000000', 'Lau bếp', 'spray', 'weekly', '2027-01-03', 1)];
const DONE = [done('hd0000000001', '2026-11-12', 'htmua0000000', 'Mua đồ dùng chung', 'Vy'), done('hd0000000002', '2026-12-29', 'htrac0000000', 'Đổ rác', 'Mình'), done('hd0000000003', '2026-12-30', 'htrac0000000', 'Đổ rác', 'Hân'), done('hd0000000004', '2026-12-30', 'htcua0000000', 'Lau cửa sổ', 'Hân'), done('hd0000000005', '2026-12-26', 'htrac0000000', 'Đổ rác', 'Hân'), done('hd0000000006', '2026-12-26', 'httam0000000', 'Cọ nhà tắm', 'Hân')];
const desk = (rows = [...TURNS, ...DONE]) => { const house = houseOf(rows, money); return { home: rows, house, turns: turnViews(rows, house, T) }; };
const week = ({ home, turns }, shift) => boardRows(home, turns, weekDays(T, shift), T), marks = row => row.cells.map(cell => cell.map(slot => `${slot.who[0]}${slot.done ? '✓' : slot.late ? '!' : ''}`).join('+')).join(' ').trim();

test('Tuần bắt đầu từ Thứ Hai; lùi được tới tuần đầu tiên có ghi, xem trước sáu tuần', () => {
  assert.deepEqual(weekDays(T, 0), ['2026-12-28', '2026-12-29', '2026-12-30', '2026-12-31', '2027-01-01', '2027-01-02', '2027-01-03']); assert.equal(weekDays(T, -1)[0], '2026-12-21'); assert.equal(weekDays('2027-01-04', 0)[0], '2027-01-04');
  assert.deepEqual(weekRange(desk().home, T), [-7, 6]); assert.equal(weekDays(T, -7)[3], '2026-11-12', 'tuần đầu có đúng ngày ghi lượt đầu tiên'); assert.deepEqual(weekRange(TURNS, T), [0, 6], 'chưa ghi lượt nào thì không lùi');
});

test('Bảng tuần: việc làm thường xuyên đứng trên, lượt đã làm và lượt sắp tới nằm đúng ngày', () => {
  const rows = week(desk(), 0); assert.deepEqual(rows.map(row => row.title), ['Đổ rác', 'Cọ nhà tắm', 'Lau bếp', 'Mua đồ dùng chung', 'Lau cửa sổ']);
  assert.deepEqual(rows[0].cells.map(cell => cell.map(slot => slot.who + (slot.done ? ' xong' : '')).join()), ['', 'Mình xong', 'Hân xong', '', '', 'Mình', 'Hân']); assert.equal(rows[1].cells[5][0].who, 'Khoa'); assert.equal(rows[2].cells[6][0].who, 'Hân');
  assert.deepEqual([rows[3].next.day, rows[3].next.who], ['2027-01-09', 'Khoa'], 'tuần này không có lượt thì báo lượt kế'); assert.equal(rows[0].next, null); assert.ok(rows[3].open);
  assert.deepEqual([rows[4].open, rows[4].art, rows[4].cells[2][0].who], [false, 'spray', 'Hân'], 'việc đã xoá vẫn còn trong tuần có người làm');
  const next = week(desk(), 1); assert.equal(marks(next[0]), 'K V M H K V M'); assert.equal(next[1].cells[5][0].who, 'Vy'); assert.equal(next[3].cells[5][0].who, 'Khoa'); assert.equal(next.length, 4, 'tuần không ai làm việc đã xoá thì không có hàng ấy');
  const past = week(desk(), -1); assert.deepEqual(past.map(row => row.next), [null, null, null, null], 'tuần cũ không báo lượt kế'); assert.equal(past[1].cells[5][0].done, true);
});

test('Xong một lượt thì bảng đổi theo; lượt trễ đứng chờ ở hôm nay', () => {
  const before = desk(), view = before.turns.find(row => row.turn.title === 'Đổ rác'), rows = [...before.home.filter(row => row.id !== view.id)]; for (const change of finishTurn(view, before.home, T).home) rows.push({ day: null, ...change });
  const after = week(desk(rows), 0)[0]; assert.deepEqual([after.cells[5][0].who, after.cells[5][0].done, after.cells[6][0].who], ['Mình', true, 'Hân']);
  const late = desk([turn('htrac0000000', 'Đổ rác', 'bin', 'daily', '2026-12-30', 1), ...DONE]), row = week(late, 0)[0]; assert.deepEqual([row.cells[5][0].late, row.cells[5][0].who, row.cells[6][0].late, row.cells[6][0].who], [true, 'Hân', false, 'Khoa']); assert.equal(row.cells[3].length, 0);
});

test('Hàng tên gồm cả nhà, kèm người đã dọn đi mà tuần ấy có làm', () => {
  const rows = [...TURNS, ...DONE, done('hd0000000009', '2026-12-31', 'htrac0000000', 'Đổ rác', 'Ngọc Anh')], { house } = desk(rows); assert.deepEqual(boardPeople(house, week(desk(rows), 0)), ['Mình', 'Hân', 'Khoa', 'Vy', 'Ngọc Anh']); assert.deepEqual(boardPeople(house, week(desk(rows), 1)), ['Mình', 'Hân', 'Khoa', 'Vy']);
});

test('Lịch tháng của một người: đủ ô từ Thứ Hai, đếm đúng từng việc, lượt kế gom các việc cùng ngày', () => {
  const { home, turns } = desk(), past = personMonth(home, turns, 'hân', '2026-12', T); assert.equal(past.cells.length, 35); assert.equal(past.cells[0], null); assert.equal(past.cells[1], '2026-12-01'); assert.equal(past.total, 4); assert.deepEqual(past.chores.map(row => [row.title, row.times]), [['Đổ rác', 2], ['Cọ nhà tắm', 1], ['Lau cửa sổ', 1]]); assert.equal(past.on('2026-12-26').length, 2); assert.deepEqual(past.next, []);
  const now = personMonth(home, turns, 'Hân', '2027-01', T); assert.equal(now.total, 0); assert.deepEqual(now.next.map(slot => [slot.day, slot.title]), [['2027-01-03', 'Đổ rác'], ['2027-01-03', 'Lau bếp']]);
  assert.deepEqual(monthRange(home, T), ['2026-11', '2027-03']); assert.deepEqual(monthRange(TURNS, T), ['2027-01', '2027-03']); assert.deepEqual([shiftMonth('2026-12', 1), shiftMonth('2027-01', -1), shiftMonth('2027-01', -14)], ['2027-01', '2026-12', '2025-11']); assert.equal(monthName(monthOf(T)), 'Tháng\u00a01/2027');
});

test('Tính lượt: cùng ngày thì lượt đã làm đứng trước, tìm được lượt kế dù cách xa', () => {
  const { home, turns } = desk(), slots = turnSlots(home, turns, '2026-12-26', '2027-01-03', T); assert.deepEqual(slots.map(slot => slot.day), [...slots.map(slot => slot.day)].sort()); assert.ok(slots.findLastIndex(slot => slot.done) < slots.findIndex(slot => !slot.done));
  const monthly = turns.find(row => row.turn.repeat === 'monthly'); assert.deepEqual([slotAfter(monthly, '2027-01-08', T), slotAfter(monthly, '2027-01-09', T), slotAfter(monthly, '2027-03-31', T)].map(slot => [slot.day, slot.who]), [['2027-01-09', 'Khoa'], ['2027-02-09', 'Vy'], ['2027-04-09', 'Hân']]);
});
