import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {validAssistantCompare,validAssistantDetail} from '../lib/assistant-protocol.mjs';
import {cleanCoachQuote,coachConversationText,restoreCoachHistory,validCoachHistoryRecord} from '../lib/coach-history.mjs';

const compare = {columns: [{title: 'Dễ mang', note: 'Bánh mì, xôi', prompt: 'Tôi muốn một món sáng dễ mang'}, {title: 'Ngồi ăn'}], rows: [{label: 'Hợp khi', cells: ['Đang vội', 'Còn 20–30 phút']}], general: true};

test('mẫu 261: bảng so sánh có 2–3 cột, mỗi hàng đủ ô, cột nghiêng về nằm trong bảng', () => {
 assert.equal(validAssistantCompare(compare), true);
 assert.equal(validAssistantCompare({...compare, pick: 1, reason: 'Bạn có hẹn lúc 9:30.'}), true);
 assert.equal(validAssistantCompare({...compare, pick: 2}), false);
 assert.equal(validAssistantCompare({...compare, columns: [compare.columns[0]]}), false);
 assert.equal(validAssistantCompare({...compare, rows: [{label: 'Hợp khi', cells: ['Đang vội']}]}), false);
 assert.equal(validAssistantCompare({...compare, general: false}), false);
 assert.equal(validAssistantCompare({...compare, extra: 1}), false);
 const detail = {title: 'Chốt nhanh một món để mua', mode: 'choose', sourceIds: [], steps: [], followUps: [], actions: [], at: 1, compare};
 assert.equal(validAssistantDetail(detail), true);
 assert.equal(validAssistantDetail({...detail, compare: {...compare, rows: []}}), false);
});

test('mẫu 261: câu hỏi chọn món sáng và mua hay để sau trả về bảng gợi ý chung', () => {
 const engine = readFileSync(new URL('../lib/assistant-engine.mjs', import.meta.url), 'utf8');
 for (const name of ['COMPARE_BREAKFAST', 'COMPARE_MEAL', 'COMPARE_PAUSEBUY']) {
  const literal = engine.match(new RegExp('const ' + name + '=(\\{.*\\});'))?.[1];
  assert.ok(literal, name);
  assert.equal(validAssistantCompare(Function('return ' + literal)()), true, name);
 }
 assert.match(engine, /'choose',undefined,undefined,\[\],COMPARE_PAUSEBUY\)/);
 assert.match(engine, /morning\?COMPARE_BREAKFAST:unavailable\('meal'\)\?undefined:COMPARE_MEAL\)/, 'tắt Thực đơn thì không có bảng, chỉ có thẻ chưa xem được dữ liệu');
});

test('mẫu 263: đoạn trích gọn một dòng, lưu cùng câu hỏi và có trong bản sao', () => {
 assert.equal(cleanCoachQuote('  tạm cất\n trong   Việc '), 'tạm cất trong Việc');
 assert.equal(cleanCoachQuote('a'.repeat(200)).length, 161);
 const thread = {id: 'coach-1', updatedAt: 1, messages: [{id: 1, role: 'assistant', text: 'Chào'}, {id: 4, role: 'user', text: 'Việc nào trước?'}, {id: 5, role: 'assistant', text: 'Tạm cất trong Việc nếu chưa làm.'}, {id: 10, role: 'user', text: 'Tạm cất là sao?', quote: 'tạm cất trong Việc', replyTo: 5}, {id: 11, role: 'assistant', text: 'Là để sau.'}]};
 const history = {conversations: [thread], activeId: 'coach-1', drafts: {}};
 assert.equal(validCoachHistoryRecord(history), true);
 assert.equal(restoreCoachHistory(JSON.stringify(history)).conversations[0].messages[3].quote, 'tạm cất trong Việc');
 assert.equal(validCoachHistoryRecord({...history, conversations: [{...thread, messages: [{id: 11, role: 'assistant', text: 'x', quote: 'y'}]}]}), false);
 assert.match(coachConversationText(thread, 2), /Bạn: \(về “tạm cất trong Việc”\) Tạm cất là sao\?/);
});

test('mẫu 261 và 263 có trong trang Trò chuyện', () => {
 const workspace = readFileSync(new URL('../components/coach-workspace.tsx', import.meta.url), 'utf8');
 // K2: phần Trợ lý của trang chính nằm ở app/coach-controller.tsx.
  const page = readFileSync(new URL('../app/page.tsx', import.meta.url), 'utf8') + readFileSync(new URL('../app/coach-controller.tsx', import.meta.url), 'utf8');
 const css = readFileSync(new URL('../app/coach-workspace.css', import.meta.url), 'utf8');
 assert.match(workspace, /Gợi ý chung, chưa dựa trên dữ liệu của bạn\./);
 assert.match(workspace, /!message\.detail\.compare&&(?:!message\.detail\.outline&&)?<ol className="cg-answer-steps">/, 'có bảng thì không lặp lại các bước');
 assert.match(workspace, /role="toolbar" aria-label="Đoạn đã chọn trong câu trả lời"/);
 assert.match(workspace, /Hỏi về đoạn này/);
 assert.match(page, /className="cg-quote-chip" role="status"/);
 assert.match(page, /if\(quote\)fromMessageId=quote\.answerId;/);
 assert.match(css, /\.app-coach \.coach-answer :is\(h3,p,li,td,th,small\) \{-webkit-user-select:text;user-select:text;\}/);
});
