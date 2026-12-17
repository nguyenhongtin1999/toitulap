import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {prepareQuickAction,suggestQuickEnvelope} from '../lib/quick-start.mjs';
import {addQuickExpense,quickPreparationErrors,sameQuickWrite} from '../lib/quick-actions.ts';
import {withActivity} from '../lib/day-activity.mjs';
import {quickReceiptLabel,quickSavedDestination} from '../lib/quick-receipt.mjs';
import {coachQuickRequest} from '../lib/coach-quick-tools.mjs';

/* Đợt 3 (N2): ghi chi ngay trong trò chuyện. Thẻ chỉ là bản soạn sẵn; chỉ lưu vào Ví khi bạn bấm Lưu. */
const now = new Date('2026-12-17T02:00:00Z');
const finance = () => ({version: 1, updatedAt: 0, balance: '4800000', end: '', lines: [], outing: {people: 2, buffer: '', lines: []}, bill: {names: ['Bạn', 'Người 2'], method: 'equal', weights: ['1', '1'], paid: ['', ''], discount: '', fee: '', lines: []}, fund: {title: '', target: '', entries: []}, compare: {title: '', price: '', dayCost: '', mealCost: ''}});

test('N2: câu ghi chi thành bản soạn sẵn với số tiền, nội dung và ngày', () => {
 const cases = {
  'Ghi chi 45k ăn trưa': ['Ăn trưa', '45000', '2026-12-17'],
  'Ghi chi: 45k ăn trưa': ['Ăn trưa', '45000', '2026-12-17'],
  'Chi 45k ăn trưa': ['Ăn trưa', '45000', '2026-12-17'],
  'Ghi chi ăn sáng 30 nghìn': ['Ăn sáng', '30000', '2026-12-17'],
  'Đã chi 120k đổ xăng hôm qua': ['Đổ xăng', '120000', '2026-12-16'],
  'Vừa chi 1.200.000đ tiền điện': ['Tiền điện', '1200000', '2026-12-17'],
  'Ghi chi tiêu 50k cà phê': ['Cà phê', '50000', '2026-12-17'],
 };
 for (const [text, [title, amount, day]] of Object.entries(cases)) {
  const draft = prepareQuickAction(text, now);
  assert.equal(draft.kind, 'expense', text);
  assert.deepEqual([draft.title, draft.amount, draft.day, draft.envelopeId], [title, amount, day, null], text);
  assert.match(draft.note, /Số dư hiện có không tự trừ/);
 }
 // Câu có chữ “chi” nhưng không phải ghi chi vẫn đi đường cũ.
 assert.notEqual(prepareQuickAction('Chi tiết khoản chi tháng này', now).kind, 'expense');
 // Chip “Ghi chi” thêm tiền tố một lần.
 assert.equal(coachQuickRequest('expense', '45k ăn trưa'), 'Ghi chi: 45k ăn trưa');
 assert.equal(coachQuickRequest('expense', 'Đã chi 20k gửi xe'), 'Đã chi 20k gửi xe');
});

test('N2: thiếu nội dung hoặc số tiền thì báo ngay trên thẻ, không lưu', () => {
 const empty = prepareQuickAction('Ghi chi', now);
 assert.deepEqual(Object.keys(quickPreparationErrors(empty)).sort(), ['amount', 'title']);
 assert.throws(() => addQuickExpense(finance(), empty, 'x1', 1), /Nhập/);
 assert.equal(quickPreparationErrors({...empty, title: 'Ăn trưa', amount: '0'}).amount, 'Nhập số tiền đã chi, tối đa 99.999.999.999đ.');
 assert.equal(quickPreparationErrors({...empty, title: 'Ăn trưa', amount: '45000', day: '2026-02-30'}).day, 'Chọn ngày đã chi.');
});

test('N2: lưu thành khoản đã chi trong Dòng tiền; gán hũ khi bạn chọn', () => {
 const draft = prepareQuickAction('Ghi chi 45k ăn trưa', now);
 const saved = addQuickExpense(finance(), draft, 'exp-1', 99);
 assert.deepEqual(saved.lines, [{id: 'exp-1', title: 'Ăn trưa', amount: '45000', day: '2026-12-17', kind: 'expense', paid: true}]);
 assert.equal(saved.balance, '4800000', 'số dư không tự trừ');
 assert.equal(saved.updatedAt, 99);
 const withBudget = {...finance(), budget: {version: 1, revision: 1, activeId: 'c1', cycles: [{id: 'c1', status: 'active', title: 'Tháng 12', envelopes: [{id: 'e-food', name: 'Tiền chợ'}]}], commands: []}};
 const assigned = addQuickExpense(withBudget, {...draft, envelopeId: 'e-food'}, 'exp-2', 100);
 assert.deepEqual(assigned.lines[0].budget, {cycleId: 'c1', envelopeId: 'e-food'});
 assert.throws(() => addQuickExpense(withBudget, {...draft, envelopeId: 'gone'}, 'exp-3', 101), /Hũ đã chọn không còn/);
 assert.throws(() => addQuickExpense({...finance(), lines: Array.from({length: 200}, (_, i) => ({id: 'l' + i, title: 'x', amount: '1', day: '2026-12-01', kind: 'expense', paid: true}))}, draft, 'exp-4', 1), /200 khoản/);
 assert.deepEqual(quickSavedDestination(draft), {label: 'Xem trong Dòng tiền', appId: 'money', variant: 'cash'});
 assert.equal(quickReceiptLabel(draft, true), 'Đã lưu · Ví');
});

test('N2: thẻ trong trò chuyện có Lưu vào Ví, Sửa, Hoàn tác và nhắc số dư không tự trừ', () => {
 const ui = readFileSync(new URL('../components/smart-start.tsx', import.meta.url), 'utf8');
 assert.match(ui, /expense:\{art:'\/fix-art\/t-shared-bill\.webp',app:'Ví',save:'Lưu vào Ví'\}/);
 assert.match(ui, /else if\(p\.kind==='expense'\)\{write\('finance',addQuickExpense\(life\.values\.finance,\{\.\.\.p,envelopeId:expenseEnvelope\},uid\(\),at\)\);finish\('Đã ghi khoản chi vào Ví\.'\);\}/);
 assert.match(ui, /' Số dư hiện có trong Ví không tự trừ\.'/);
 assert.match(ui, /<option value="">Chưa gán hũ<\/option>/);
});

test('N2: hũ được đoán theo nội dung khi kỳ ngân sách có hũ hợp; không chắc thì để trống', () => {
  const envelopes = [{id: 'o', name: 'Chỗ ở'}, {id: 'f', name: 'Ăn uống'}, {id: 't', name: 'Đi lại'}, {id: 'k', name: 'Khoản khác'}];
  // “Ghi chi 45k ăn trưa” → 45.000 đ, Ăn uống, hôm nay.
  const draft = prepareQuickAction('Ghi chi 45k ăn trưa', now);
  assert.equal(draft.amount, '45000');
  assert.equal(suggestQuickEnvelope(draft.title, envelopes), 'f');
  assert.equal(suggestQuickEnvelope('Cà phê sáng', envelopes), 'f');
  assert.equal(suggestQuickEnvelope('Đổ xăng', envelopes), 't');
  assert.equal(suggestQuickEnvelope('Grab về nhà', envelopes), 't');
  assert.equal(suggestQuickEnvelope('Tiền chỗ ở tháng 12', envelopes), 'o', 'tên hũ có trong nội dung được ưu tiên');
  assert.equal(suggestQuickEnvelope('Mua đồ an toàn', envelopes), null, '“an toàn” không phải ăn uống');
  assert.equal(suggestQuickEnvelope('Sách', envelopes), null);
  assert.equal(suggestQuickEnvelope('Ăn trưa', []), null);
  assert.equal(suggestQuickEnvelope('Ăn trưa', [{id: 'x', name: 'Tiền nhà'}]), null, 'không có hũ ăn uống thì không đoán');
  const smart = readFileSync(new URL('../components/smart-start.tsx', import.meta.url), 'utf8');
  assert.match(smart, /prepared\.envelopeChosen\?prepared\.envelopeId:suggestQuickEnvelope\(prepared\.title,budgetCycle\.envelopes\)/);
  assert.match(smart, /addQuickExpense\(life\.values\.finance,\{\.\.\.p,envelopeId:expenseEnvelope\}/);
  assert.match(smart, /chọn theo nội dung, bạn đổi được/);
});

test('N2: Hoàn tác được ngay sau khi lưu, dù Ví tự thêm dấu “đã trả” vào Nhật ký', () => {
  const before = finance();
  const draft = prepareQuickAction('Ghi chi 45k ăn trưa', now);
  const after = addQuickExpense(before, draft, 'exp-1', now.getTime());
  const stored = withActivity('finance', before, after, now.getTime()).value;
  assert.equal(stored.activity.events[0].kind, 'paid', 'kho dữ liệu ghi dấu đã trả khi lưu');
  assert.ok(sameQuickWrite(stored, after), 'phần Nhật ký tự thêm không chặn Hoàn tác');
  const changed = {...stored, lines: [...stored.lines, {id: 'other', title: 'Khác', amount: '1000', day: '2026-12-17', kind: 'expense', paid: true}]};
  assert.ok(!sameQuickWrite(changed, after), 'đổi tiếp trong Ví thì vẫn chặn Hoàn tác');
  const smart = readFileSync(new URL('../components/smart-start.tsx', import.meta.url), 'utf8');
  assert.match(smart, /if\(!sameQuickWrite\(life\.values\[undo\.group\],undo\.after\)\)throw new Error\('Dữ liệu đã thay đổi tiếp/);
});
