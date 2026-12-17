import test from 'node:test';
import assert from 'node:assert/strict';
import {buildAssistantContext,assistantWeekStart} from '../lib/assistant-context.mjs';
import {assistantWeekRows,assistantWeekTitle} from '../lib/assistant-week.mjs';
import {respondAssistant} from '../lib/assistant-engine.mjs';
import {coachTodaySummary} from '../lib/coach-more.mjs';

/* Đợt 3 (N6): trả lời từ dữ liệu bạn đã ghi: tuần này, đồ sắp hết hạn, khoản chưa trả. */
const at = Date.parse('2026-12-17T02:00:00Z'); // thứ năm, 17/12/2026 giờ Việt Nam
const finance = {version: 1, updatedAt: at, balance: '4800000', end: '', lines: [
 {id: 'a', title: 'Ăn trưa', amount: '45000', day: '2026-12-16', kind: 'expense', paid: true},
 {id: 'b', title: 'Đổ xăng', amount: '120000', day: '2026-12-15', kind: 'expense', paid: true},
 {id: 'r', title: 'Hoàn tiền xăng', amount: '20000', day: '2026-12-16', kind: 'refund', paid: true, refundFor: 'b'},
 {id: 'c', title: 'Cà phê', amount: '30000', day: '2026-12-13', kind: 'expense', paid: true},
 {id: 'd', title: 'Tiền nhà', amount: '3000000', day: '2026-12-20', kind: 'expense', paid: false},
 {id: 'e', title: 'Tiền internet', amount: '', day: '2026-12-10', kind: 'expense', paid: false},
 {id: 'f', title: 'Học phí', amount: '2000000', day: '2027-02-01', kind: 'expense', paid: false}],
 outing: {people: 2, buffer: '', lines: []}, bill: {names: ['Bạn', 'Người 2'], method: 'equal', weights: ['1', '1'], paid: ['', ''], discount: '', fee: '', lines: []}, fund: {title: '', target: '', entries: []}, compare: {title: '', price: '', dayCost: '', mealCost: ''}};
const papers = {version: 1, updatedAt: at, dossiers: {}, items: [
 {id: 'p1', title: 'Hộ chiếu', category: 'travel', format: 'original', state: 'have', place: '', expiry: '2027-01-05', note: 'số bí mật', archived: false},
 {id: 'p2', title: 'Thẻ BHYT', category: 'health', format: 'digital', state: 'have', place: '', expiry: '2027-06-30', note: '', archived: false}]};
const pantry = {version: 1, updatedAt: at, items: [
 {id: 'i1', title: 'Sữa chua', quantity: '', place: '', expiry: '2026-12-18', used: false},
 {id: 'i2', title: 'Trứng', quantity: '', place: '', expiry: '2026-12-30', used: false},
 {id: 'i3', title: 'Rau cải', quantity: '', place: '', expiry: '2026-12-16', used: false}],
 meals: [{id: 'm1', title: 'Cơm gà', day: '2026-12-15', status: 'eaten', ingredients: '', note: ''}, {id: 'm2', title: 'Phở', day: '2026-12-10', status: 'eaten', ingredients: '', note: ''}]};
const tasks = [
 {id: 't1', text: 'Nộp báo cáo', createdAt: '', promoted: true, done: true, completedAt: Date.parse('2026-12-15T05:00:00Z')},
 {id: 't0', text: 'Việc tuần trước', createdAt: '', promoted: true, done: true, completedAt: Date.parse('2026-12-11T05:00:00Z')},
 {id: 't2', text: 'Gửi CV', createdAt: '', promoted: true, done: false, dueOn: '2026-12-16'},
 {id: 't3', text: 'Mua quà', createdAt: '', promoted: true, done: false}];
const prefs = {plans: true, life: true, wellbeing: true, community: true};
const context = (extra = {}) => buildAssistantContext({at, values: {finance, papers, pantry}, tasks, ready: true, conflicts: {}, preferences: prefs, ...extra});

test('N6: tuần tính từ thứ hai đến chủ nhật theo giờ Việt Nam', () => {
 assert.equal(assistantWeekStart('2026-12-17'), '2026-12-14');
 assert.equal(assistantWeekStart('2026-12-14'), '2026-12-14');
 assert.equal(assistantWeekStart('2026-12-20'), '2026-12-14');
 const week = context().week;
 assert.deepEqual([week.start, week.end, week.tasksDone, week.tasksOpen, week.tasksLate, week.spentCount, week.spentVnd, week.mealsEaten], ['2026-12-14', '2026-12-20', 1, 2, 1, 2, 145000, 1]);
});

test('N6: tóm tắt tuần này chỉ đếm điều đã ghi, có ghi chú về ngày không mở app', () => {
 const reply = respondAssistant('Tóm tắt tuần này của mình', context());
 // Tiêu đề trả lời thẳng, để chế độ “Ngắn” vẫn thấy số chính.
 assert.equal(reply.detail.title, 'Tuần này: xong 1 việc, chi 145.000 đ');
 assert.equal(assistantWeekTitle({week: {tasksDone: 0, tasksOpen: 3, spentCount: 1, spentVnd: 30000}}), 'Tuần này: còn 3 việc đang giữ, chi 30.000 đ', 'không nói “xong 0 việc”');
 assert.equal(assistantWeekTitle({week: {}}), null);
 assert.deepEqual(assistantWeekRows({week: {tasksDone: 0, tasksOpen: 3, tasksLate: 1}}), ['Việc: còn 3 việc đang giữ (1 việc qua ngày dự kiến)']);
 assert.deepEqual(reply.detail.steps, ['Việc: đã xong 1, còn 2 việc đang giữ (1 việc qua ngày dự kiến)', 'Ví: đã ghi chi 2 khoản, tổng 145.000 đ', 'Sắp tới: 2 khoản chưa trả có ngày trong 14 ngày tới', 'Ăn uống: đã ghi 1 bữa']);
 assert.match(reply.text, /ngày không mở app không bị coi là không làm gì/);
 // Câu “tuần vừa qua” giữ đường cũ (không trộn tuần trước với tuần này).
 assert.notEqual(respondAssistant('Nhìn lại tuần vừa qua', context()).detail.title, reply.detail.title);
 // Không có dữ liệu: nói rõ, không bịa.
 const empty = respondAssistant('Tóm tắt tuần này của mình', buildAssistantContext({at, values: {}, tasks: [], ready: true, conflicts: {}, preferences: prefs}));
 assert.deepEqual(empty.detail.steps, []);
 assert.equal(empty.detail.title, 'Tuần này của bạn, theo những gì đã ghi');
 assert.match(empty.text, /chưa có bản ghi nào/);
});

test('N6: đồ sắp hết hạn gồm đồ ăn 3 ngày tới và giấy tờ 30 ngày tới, không lộ ghi chú', () => {
 const reply = respondAssistant('Đồ nào sắp hết hạn?', context());
 assert.equal(reply.detail.title, 'Sắp tới hạn: 2 món ăn và 1 giấy tờ');
 assert.deepEqual(reply.detail.steps, ['“Rau cải” · đã qua ngày 16/12 (Ăn uống)', '“Sữa chua” · ngày 18/12 (Ăn uống)', '“Hộ chiếu” · mốc 05/01 (Giấy tờ)']);
 assert.match(reply.text, /Đồ ăn vẫn cần tự kiểm tra lại trước khi dùng/);
 assert.doesNotMatch(JSON.stringify(context().upcoming), /số bí mật/);
 // Câu hỏi về một loại giấy cụ thể vẫn đi đường thủ tục.
 assert.equal(respondAssistant('Căn cước hết hạn thì làm sao', context()).detail.title, 'Làm hoặc đổi thẻ căn cước');
});

test('N6: khoản chưa trả theo Ví, có ngày trong 14 ngày tới hoặc đã qua ngày', () => {
 const reply = respondAssistant('Còn khoản nào chưa đóng?', context());
 assert.equal(reply.detail.title, 'Còn 2 khoản chưa trả, ít nhất 3.000.000 đ', 'có khoản chưa ghi số tiền thì nói “ít nhất”');
 assert.deepEqual(reply.detail.steps, ['“Tiền internet” · quá ngày 10/12', '“Tiền nhà” · 3.000.000 đ · tới ngày 20/12']);
 assert.match(reply.text, /app không kiểm tra với ngân hàng/);
 assert.equal(reply.detail.actions[0].variant, 'cash');
});

test('N6: nguồn bị tắt thì không đọc; bảng Hôm nay có thêm phần Tuần này', () => {
 const off = context({sourcesOff: ['money']});
 assert.equal(off.week.spentCount, undefined);
 assert.deepEqual(off.upcoming.payments, []);
 assert.match(respondAssistant('Còn khoản nào chưa đóng?', off).text, /Bạn đã tắt dữ liệu phần này/);
 // Nguồn tắt: giữ tiêu đề chung, không nói “không có khoản nào”.
 assert.equal(respondAssistant('Còn khoản nào chưa đóng?', off).detail.title, 'Khoản chưa trả, theo Ví');
 const summary = coachTodaySummary(context());
 assert.equal(summary.weekRange, '14/12–20/12');
 assert.ok(summary.week.length >= 4);
});
