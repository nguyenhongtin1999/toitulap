import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {COACH_RETURN_AFTER_MS,coachHistoryAtStart,coachReturnedAfterAway,restoreCoachHistory,validCoachHistoryRecord} from '../lib/coach-history.mjs';

const thread = {id: 'coach-1', updatedAt: 2, messages: [{id: 1, role: 'assistant', text: 'Chào bạn'}, {id: 2, role: 'user', text: 'Cuối tuần này mình chuyển trọ, cần làm gì?'}]};
const stored = JSON.stringify({conversations: [thread], activeId: 'coach-1', drafts: {'coach-1': 'Còn hỏi thêm', new: 'Câu mới'}, answerLength: 'short'});

test('mở lại ứng dụng: Trợ lý vào màn bắt đầu, cuộc cũ và chữ soạn dở vẫn còn', () => {
 const restored = restoreCoachHistory(stored);
 assert.equal(restored.activeId, 'coach-1');
 const start = coachHistoryAtStart(restored);
 assert.equal(start.activeId, null);
 assert.deepEqual(start.conversations, restored.conversations, 'không xóa cuộc trò chuyện nào');
 assert.deepEqual(start.drafts, {'coach-1': 'Còn hỏi thêm', new: 'Câu mới'}, 'chữ soạn dở ở cuộc cũ vẫn chờ khi mở lại từ Lịch sử');
 assert.equal(start.answerLength, 'short', 'giữ cài đặt');
 assert.equal(validCoachHistoryRecord(start), true);
 assert.equal(coachHistoryAtStart(start), start, 'đã ở màn bắt đầu thì giữ nguyên');
});

test('chạy nền từ 15 phút rồi mở lại được tính như vào lại ứng dụng', () => {
 assert.equal(COACH_RETURN_AFTER_MS, 15 * 60 * 1000);
 const at = Date.UTC(2026, 11, 16, 12);
 assert.equal(coachReturnedAfterAway(at, at + 14 * 60 * 1000), false, 'chuyển sang app khác một lúc vẫn giữ cuộc đang trò chuyện');
 assert.equal(coachReturnedAfterAway(at, at + 15 * 60 * 1000), true);
 assert.equal(coachReturnedAfterAway(at, at + 3 * 60 * 60 * 1000), true);
 assert.equal(coachReturnedAfterAway(null, at), false);
});

test('trang chính dùng màn bắt đầu khi mở ứng dụng và khi quay lại sau thời gian chạy nền', () => {
 // K2: phần Trợ lý của trang chính nằm ở app/coach-controller.tsx.
  const page = readFileSync(new URL('../app/page.tsx', import.meta.url), 'utf8') + readFileSync(new URL('../app/coach-controller.tsx', import.meta.url), 'utf8');
 assert.match(page, /setCoachHistory\(coachHistoryAtStart\(restoreCoachHistory\(/);
 assert.match(page, /if\(document\.hidden\)\{coachHiddenAtRef\.current=Date\.now\(\);return;\}/);
 assert.match(page, /coachReturnedAfterAway\(hiddenAt,Date\.now\(\)\)/);
 assert.match(page, /setCoachHistory\(current=>coachHistoryAtStart\(current\)/);
});
