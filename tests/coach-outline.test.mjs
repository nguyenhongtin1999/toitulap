import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync,readFileSync} from 'node:fs';
import {respondAssistant} from '../lib/assistant-engine.mjs';
import {validAssistantDetail} from '../lib/assistant-protocol.mjs';
import {ASSISTANT_OUTLINE_ART,ASSISTANT_PLANS,assistantOutlineLines,assistantPlan,assistantPlanOutline,outlineMinutesLabel,outlineTotalMinutes,validAssistantOutline} from '../lib/assistant-plans.mjs';
import {coachConversationText,validCoachHistoryRecord} from '../lib/coach-history.mjs';
import {coachShortAnswer} from '../lib/coach-answer-view.mjs';
import {coachFollowUpArt} from '../lib/coach-art.mjs';

const context = {version: 1, at: Date.UTC(2026, 11, 16, 3), day: '2026-12-16', time: '10:00', ready: true, preferences: {plans: true, life: true, wellbeing: true, community: true}, remembered: true, sources: [], facts: [], counts: {}, alerts: []};
const read = path => readFileSync(new URL('../' + path, import.meta.url), 'utf8');

test('mẫu 298 và 301: mỗi chủ đề dùng đúng một kiểu, không trộn hai kiểu', () => {
 const layouts = Object.fromEntries(ASSISTANT_PLANS.map(plan => [plan.id, plan.layout]));
 assert.deepEqual(layouts, {moving: 'tree', interview: 'tree', 'living-alone': 'tree', cleaning: 'timed', study: 'timed', 'meal-prep': 'timed'});
 for (const plan of ASSISTANT_PLANS) {
  const outline = assistantPlanOutline(plan);
  assert.equal(validAssistantOutline(outline), true, plan.id);
  if (plan.layout === 'tree') assert.ok(outline.parts.every(part => part.minutes === undefined), plan.id + ': sơ đồ nhánh không có giờ');
  else assert.ok(outline.parts.every(part => Number.isInteger(part.minutes)), plan.id + ': phần nào cũng có giờ');
  assert.ok(plan.parts.every(part => part.art && ASSISTANT_OUTLINE_ART[part.art]), plan.id + ': hình của từng phần');
 }
});

test('mẫu 298 và 301: câu hỏi cần kế hoạch mới ra câu trả lời chia phần', () => {
 const cases = {
  'Cuối tuần này mình chuyển trọ, cần làm gì?': 'tree', 'Tôi cần chuẩn bị chuyển phòng': 'tree', 'Mai phỏng vấn, cần chuẩn bị gì?': 'tree',
  'Lần đầu ra ở riêng cần lo gì?': 'tree', 'Dọn phòng cuối tuần nên làm thế nào?': 'timed', 'Tối nay ôn bài, chia giúp mình các phần': 'timed',
  'Nấu sẵn đồ ăn cho cả tuần thế nào?': 'timed',
 };
 for (const [question, layout] of Object.entries(cases)) {
  const reply = respondAssistant(question, context);
  assert.equal(reply.detail?.outline?.layout, layout, question);
  assert.equal(validAssistantDetail(reply.detail), true, question);
  assert.deepEqual(reply.detail.sourceIds, [], question + ': gợi ý chung, không ghi là đã xem dữ liệu');
  assert.equal(reply.detail.outline.general, true);
  assert.ok(reply.detail.actions.length >= 1);
 }
 // Lệnh tạo việc, lời nhắc và câu chỉ nêu chủ đề vẫn đi đường cũ.
 for (const question of ['Dọn phòng cuối tuần', 'Nhắc tôi dọn phòng 9h sáng mai', 'Thêm việc dọn nhà', 'Phòng bừa, bắt đầu từ đâu?', 'Soạn tin báo chủ trọ trả phòng', 'Tìm trọ ở đâu?', 'Ăn gì cho đỡ phải nghĩ?']) {
  assert.equal(assistantPlan(question), null, question);
  assert.equal(respondAssistant(question, context).detail?.outline, undefined, question);
 }
});

test('mẫu 298 và 301: gợi ý hỏi tiếp đều đi tới câu trả lời có sẵn', () => {
 for (const plan of ASSISTANT_PLANS) for (const prompt of plan.followUps) {
  const reply = respondAssistant(prompt, context);
  assert.ok(reply.detail?.title, prompt);
  assert.notEqual(reply.detail.title, 'Chọn một chuyện cụ thể', prompt);
 }
 assert.equal(coachFollowUpArt('Tôi cần một khoảng tập trung'), '/fix-art/t-course.webp', '“khoảng” không bị hiểu là khoản tiền');
 assert.equal(coachFollowUpArt('Xem khoản chi'), '/fix-art/t-shared-bill.webp');
});

test('mẫu 298 và 301: nội dung không có giá tiền, số điện thoại khẩn cấp hay khẳng định quy định', () => {
 const all = ASSISTANT_PLANS.flatMap(plan => [plan.title, plan.copy, ...plan.parts.flatMap(part => [part.title, ...part.items])]).join('\n');
 assert.doesNotMatch(all, /\d+\s*(k|nghìn|ngàn|triệu|đồng|₫|đ)\b/i);
 assert.doesNotMatch(all, /\b11[345]\b/);
 assert.doesNotMatch(all, /bắt buộc|phạt|theo luật/i);
});

test('mẫu 301: thời gian ghi theo giờ và phút, tổng là tổng các phần', () => {
 assert.equal(outlineMinutesLabel(40), '40 phút');
 assert.equal(outlineMinutesLabel(60), '1 giờ');
 assert.equal(outlineMinutesLabel(150), '2,5 giờ');
 assert.equal(outlineMinutesLabel(140), '2 giờ 20 phút');
 const cleaning = assistantPlanOutline(ASSISTANT_PLANS.find(plan => plan.id === 'cleaning'));
 assert.equal(outlineTotalMinutes(cleaning), 85);
 assert.equal(assistantOutlineLines(cleaning)[0], 'Tổng thời gian khoảng 1 giờ 25 phút');
 assert.equal(coachShortAnswer({text: 'x', detail: {title: 'y', outline: cleaning}}).hasMore, true);
});

test('mẫu 298 và 301: kiểm tra dữ liệu khi đọc lại lịch sử', () => {
 const tree = assistantPlanOutline(ASSISTANT_PLANS[0]);
 const timed = assistantPlanOutline(ASSISTANT_PLANS.find(plan => plan.layout === 'timed'));
 assert.equal(validAssistantOutline({...tree, layout: 'mixed'}), false);
 assert.equal(validAssistantOutline({...tree, parts: tree.parts.map(part => ({...part, minutes: 10}))}), false, 'sơ đồ nhánh không mang giờ');
 assert.equal(validAssistantOutline({...timed, parts: timed.parts.map(({minutes, ...part}) => part)}), false, 'thiếu giờ');
 assert.equal(validAssistantOutline({...tree, art: 'https://example.com/a.webp'}), false);
 assert.equal(validAssistantOutline({...tree, parts: [...tree.parts, tree.parts[0]]}), false, 'tối đa 5 phần');
 assert.equal(validAssistantOutline({...tree, parts: [tree.parts[0]]}), false, 'ít nhất 2 phần');
 assert.equal(validAssistantOutline({...tree, general: false}), false);
 for (const path of Object.values(ASSISTANT_OUTLINE_ART)) assert.ok(existsSync(new URL('../public' + path, import.meta.url)), path);

 const reply = respondAssistant('Cuối tuần này mình chuyển trọ, cần làm gì?', context);
 const thread = {id: 'c1', createdAt: 1, updatedAt: 2, messages: [
  {id: 1, role: 'assistant', text: 'Chào bạn'},
  {id: 2, role: 'user', text: 'Cuối tuần này mình chuyển trọ, cần làm gì?'},
  {id: 3, role: 'assistant', ...reply},
 ]};
 const text = coachConversationText(thread);
 assert.match(text, /Đóng gói:\n- Quần áo vào túi lớn/);
 assert.equal(validCoachHistoryRecord({conversations: [thread], drafts: {}, activeId: 'c1'}), true, 'lưu được vào lịch sử');
});

test('mẫu 298 và 301: hỏi “Ngắn hơn” giữ đủ phần, mỗi phần còn hai việc đầu', () => {
 const outline = assistantPlanOutline(ASSISTANT_PLANS[0], true);
 assert.equal(outline.parts.length, 5);
 assert.ok(outline.parts.every(part => part.items.length <= 2));
});

test('mẫu 298 và 301: giao diện có hai kiểu riêng, sáng và tối', () => {
 const view = read('components/coach-workspace.tsx');
 assert.match(view, /function CoachOutlineTree\(/);
 assert.match(view, /function CoachOutlineTimed\(/);
 assert.match(view, /outline\.layout==='tree'\?<CoachOutlineTree/);
 assert.match(view, /aria-expanded=\{isOpen\} aria-controls=\{panel\}/);
 assert.match(view, /hidden=\{!isOpen\}/);
 assert.match(view, /!message\.detail\.outline&&<ol className="cg-answer-steps">/);
 assert.match(view, /assistantOutlineLines\(message\.detail\.outline\)/, 'sao chép có đủ các phần');
 const css = read('app/coach-workspace.css');
 assert.match(css, /\.app-coach \.cg-tree-root \{/);
 assert.match(css, /\.app-coach \.cg-timed-bar \{/);
 assert.match(css, /data-theme="dark"\][^{]*\.app-coach \.cg-tree \{--cg-branch:/);
 assert.match(css, /data-theme="dark"\][^{]*\.app-coach \.cg-timed \{--seg0:/);
});
