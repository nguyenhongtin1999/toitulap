import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {ASSISTANT_SOURCE_OFF_TEXT} from '../lib/assistant-engine.mjs';
import {replaceCoachTurn,restoreCoachHistory,validCoachHistoryRecord} from '../lib/coach-history.mjs';
import {COACH_JUMP_PAST_TOP,coachAllowSource,coachBlockedSource,coachJumpTarget,coachQuestionAt,coachQuestionBefore,coachQuestionEditable} from '../lib/coach-turn-tools.mjs';

test('mẫu 243: về câu mới nhất khi nó nằm dưới vùng xem, lên đầu khi đang đọc giữa câu dài', () => {
 const pane = {top: 100, bottom: 700};
 assert.deepEqual(coachJumpTarget(pane, [{id: 1, top: 120, bottom: 400}, {id: 2, top: 900, bottom: 1400}], 2), {kind: 'latest', id: 2});
 assert.deepEqual(coachJumpTarget(pane, [{id: 1, top: 100 - COACH_JUMP_PAST_TOP - 1, bottom: 650}], 1), {kind: 'top', id: 1});
 assert.equal(coachJumpTarget(pane, [{id: 1, top: 120, bottom: 650}], 1), null, 'đầu câu trả lời còn thấy thì không cần nút');
 assert.equal(coachJumpTarget(pane, [], 1), null);
});

test('mẫu 244: chỉ sửa câu tự gõ; dải Đang sửa lấy giờ của câu trả lời đi kèm', () => {
 const messages = [{id: 10, role: 'user', text: 'Việc nào nên làm trước?'}, {id: 11, role: 'assistant', text: 'x', detail: {at: 1_800_000_000_000}},
  {id: 12, role: 'user', text: 'Hỏi về mục này', selectedChoice: 0}, {id: 13, role: 'assistant', text: 'y'}];
 assert.equal(coachQuestionEditable(messages[0]), true);
 assert.equal(coachQuestionEditable(messages[2]), false);
 assert.equal(coachQuestionEditable({id: 1, role: 'user', text: 'Xem checklist', checklist: {}}), false);
 assert.equal(coachQuestionAt(messages, 10), 1_800_000_000_000);
 assert.equal(coachQuestionAt(messages, 12), null);
});

test('mẫu 244: sửa câu hỏi thay đúng câu đó và câu trả lời ngay sau, giữ các lượt sau', () => {
 const thread = {id: 'coach-1', updatedAt: 1, messages: [{id: 1, role: 'assistant', text: 'Chào'}, {id: 10, role: 'user', text: 'Câu cũ'}, {id: 11, role: 'assistant', text: 'Trả lời cũ', liked: true}, {id: 20, role: 'user', text: 'Câu sau'}, {id: 21, role: 'assistant', text: 'Trả lời sau'}]};
 const history = {conversations: [thread], activeId: 'coach-1', drafts: {'coach-1': 'Câu mới'}};
 const next = replaceCoachTurn(history, 'coach-1', {id: 10, role: 'user', text: 'Câu mới', edited: true}, {id: 11, role: 'assistant', text: 'Trả lời mới'}, 5);
 assert.deepEqual(next.conversations[0].messages.map(message => message.text), ['Chào', 'Câu mới', 'Trả lời mới', 'Câu sau', 'Trả lời sau']);
 assert.equal(next.conversations[0].messages.length, 5, 'không thêm dòng mới');
 assert.equal(next.conversations[0].messages[2].liked, undefined, 'câu trả lời mới chưa được đánh dấu');
 assert.equal(next.drafts['coach-1'], '');
 assert.equal(validCoachHistoryRecord(next), true);
 assert.equal(restoreCoachHistory(JSON.stringify(next)).conversations[0].messages[1].edited, true, 'nhãn Đã sửa còn sau khi mở lại');
 assert.equal(replaceCoachTurn(history, 'coach-1', {id: 10, role: 'user', text: 'x'}, {id: 99, role: 'assistant', text: 'y'}, 5), null);
 assert.equal(validCoachHistoryRecord({...history, conversations: [{...thread, messages: [{id: 11, role: 'assistant', text: 'x', edited: true}]}]}), false);
});

test('mẫu 254: nhận ra câu trả lời chỉ nói chung vì nguồn đang tắt, và chỉ bật đúng công cụ đó', () => {
 const context = {sources: [{id: 'tasks', state: 'disabled'}, {id: 'calendar', state: 'ready'}]};
 const answer = {id: 21, role: 'assistant', text: ASSISTANT_SOURCE_OFF_TEXT, detail: {actions: [{label: 'Xem Việc', appId: 'tasks'}]}};
 assert.equal(coachBlockedSource(answer, context), 'tasks');
 assert.equal(coachBlockedSource(answer, {sources: [{id: 'tasks', state: 'ready'}]}), null, 'bật lại rồi thì không hiện thẻ');
 assert.equal(coachBlockedSource({...answer, text: 'Câu trả lời khác'}, context), null);
 assert.equal(coachQuestionBefore([{id: 20, role: 'user', text: ' Việc nào nên làm trước? '}, answer], 21), 'Việc nào nên làm trước?');
 assert.equal(coachQuestionBefore([{id: 20, role: 'user', text: 'Nhắc tôi', tool: 'reminder'}, answer], 21), null);
 const scopeOff = coachAllowSource({preferences: {plans: false, life: true}, sourcesOff: ['money']}, 'tasks');
 assert.equal(scopeOff.preferences.plans, true);
 assert.ok(!scopeOff.sourcesOff.includes('tasks'));
 assert.ok(scopeOff.sourcesOff.includes('calendar'), 'công cụ khác trong nhóm vẫn tắt');
 assert.ok(scopeOff.sourcesOff.includes('money'));
 assert.deepEqual(coachAllowSource({preferences: {plans: true}, sourcesOff: ['tasks', 'money']}, 'tasks'), {preferences: {plans: true}, sourcesOff: ['money']});
 assert.equal(coachAllowSource({preferences: {}}, 'not-a-tool'), null);
});

test('mẫu 243, 244, 254 có trong trang Trò chuyện', () => {
 const workspace = readFileSync(new URL('../components/coach-workspace.tsx', import.meta.url), 'utf8');
 // K2: phần Trợ lý của trang chính nằm ở app/coach-controller.tsx.
  const page = readFileSync(new URL('../app/page.tsx', import.meta.url), 'utf8') + readFileSync(new URL('../app/coach-controller.tsx', import.meta.url), 'utf8');
 assert.match(workspace, /Câu trả lời mới nhất/);
 assert.match(workspace, /Lên đầu câu trả lời/);
 assert.match(workspace, /role="menu" aria-label="Thao tác với câu hỏi"/);
 assert.match(workspace, /Sửa rồi hỏi lại/);
 assert.match(workspace, /Cò Vàng chưa xem được \{title\}/);
 assert.match(workspace, /!privateMode&&!keptGeneral\.includes/, 'trò chuyện riêng tư không mời bật dữ liệu');
 assert.match(page, /className="cg-edit-banner" role="status"/);
 assert.match(page, /sendCoach\(text,after\)/);
 assert.match(page, /resendEditedCoachQuestion\(coachEditingMessage,value\)\)return;/);
 assert.match(page, /replaceCoachTurn\(coachHistory,coachHistory\.activeId,user,answer,at\)/);
 assert.match(page, /coachInputRef\.current\?\.focus\(\{preventScroll:true\}\);/, 'iPhone mở bàn phím ngay khi chọn Sửa');
});
