import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync,readFileSync} from 'node:fs';
import {COACH_REVEAL_FRESH_MS,COACH_REVEAL_STEP_MS,coachRevealFresh,coachRevealRowState,coachRevealSteps,coachSeenLabel} from '../lib/coach-reveal.mjs';
import {coachFollowUpArt} from '../lib/coach-art.mjs';

test('mẫu 212: mỗi nguồn một nhịp và một nhịp Xong, tối đa khoảng một giây', () => {
 assert.equal(coachRevealSteps(0), 2);
 assert.equal(coachRevealSteps(1), 2);
 assert.equal(coachRevealSteps(2), 3);
 assert.equal(coachRevealSteps(9), 4);
 assert.ok(coachRevealSteps(9) * COACH_REVEAL_STEP_MS <= 1300);
 assert.deepEqual([0, 1, 2].map(index => coachRevealRowState(index, 1)), ['done', 'reading', 'waiting']);
});

test('mẫu 212: chỉ câu trả lời vừa tạo mới chờ, câu mở lại từ lịch sử hiện ngay', () => {
 const now = 1_800_000_000_000;
 assert.equal(coachRevealFresh({role: 'assistant', id: now, detail: {at: now - 200}}, now), true);
 assert.equal(coachRevealFresh({role: 'assistant', id: now, detail: {at: now - COACH_REVEAL_FRESH_MS - 1}}, now), false);
 assert.equal(coachRevealFresh({role: 'user', id: now}, now), false);
 assert.equal(coachRevealFresh(undefined, now), false);
});

test('mẫu 212: dòng Đã xem gọn theo số nguồn', () => {
 assert.equal(coachSeenLabel([]), '');
 assert.equal(coachSeenLabel(['Việc']), 'Đã xem Việc');
 assert.equal(coachSeenLabel(['Việc', 'Lịch']), 'Đã xem Việc và Lịch');
 assert.equal(coachSeenLabel(['Việc', 'Lịch', 'Việc', 'Ví tự lập']), 'Đã xem Việc, Lịch và Ví tự lập');
 assert.equal(coachSeenLabel(['Việc', 'Lịch', 'Ví tự lập', 'Thực đơn']), 'Đã xem Việc, Lịch và 2 nguồn khác');
});

test('mẫu 213: gợi ý hỏi tiếp có hình theo nội dung, hình nào cũng có tệp', () => {
 assert.equal(coachFollowUpArt('Bước tiếp theo là gì?'), '/fix-art/t-goals.webp');
 assert.equal(coachFollowUpArt('Chia nhỏ việc này'), '/fix-art/t-goals.webp');
 assert.equal(coachFollowUpArt('Chia 360k cho 3 người'), '/fix-art/t-shared-bill.webp');
 assert.equal(coachFollowUpArt('Mai 8h nhắc mang hồ sơ'), '/fix-art/t-alarm.webp');
 assert.equal(coachFollowUpArt('Ngắn hơn'), '/fix-art/t-notepad.webp');
 assert.equal(coachFollowUpArt('Ăn gì cho đỡ phải nghĩ?'), '/fix-art/t-lunchbox.webp');
 assert.equal(coachFollowUpArt('Hỏi điều khác', 'write'), '/writing-art/messages-v1.webp');
 assert.equal(coachFollowUpArt('Hỏi điều khác'), '/fix-art/t-key.webp');
 const prompts = readFileSync(new URL('../lib/assistant-engine.mjs', import.meta.url), 'utf8').match(/'[^'\n]{3,80}\?'/g) || [];
 for (const prompt of [...prompts, "'Cập nhật lại'", "'Chuẩn bị một việc từ checklist'"]) {
  const file = coachFollowUpArt(prompt.slice(1, -1));
  assert.ok(existsSync(new URL('../public' + file, import.meta.url)), file);
 }
});

test('mẫu 212 và 213: trang Trò chuyện dùng thẻ đang trả lời, dòng Đã xem và hàng gợi ý trên ô nhắn', () => {
 const workspace = readFileSync(new URL('../components/coach-workspace.tsx', import.meta.url), 'utf8');
 const composer = readFileSync(new URL('../components/coach-composer.tsx', import.meta.url), 'utf8');
 const css = readFileSync(new URL('../app/coach-workspace.css', import.meta.url), 'utf8');
 assert.match(workspace, /Cò Vàng đang xem dữ liệu của bạn…/);
 assert.match(workspace, /revealId===latest\.id&&!safetyVisible\(latest\)/, 'sự cố và sức khỏe không phải chờ');
 // K2: phần Trợ lý của trang chính nằm ở app/coach-controller.tsx.
  const page = readFileSync(new URL('../app/page.tsx', import.meta.url), 'utf8') + readFileSync(new URL('../app/coach-controller.tsx', import.meta.url), 'utf8');
 assert.equal((page.match(/matchMedia\("\(prefers-reduced-motion: reduce\)"\)\.matches\)\)setCoachReveal\(answer\.id\)/g) || []).length, 3, 'giảm chuyển động thì hiện ngay (câu mới, riêng tư, câu sửa)');
 assert.equal((page.match(/setCoachReveal\(answer\.id\)/g) || []).length, 3, 'mọi chỗ báo mã đều qua kiểm tra giảm chuyển động');
 assert.match(workspace, /className="cg-follow-row" role="group" aria-label="Gợi ý hỏi tiếp"/);
 assert.match(composer, /className="coach-suggest-host"/);
 assert.match(css, /grid-template-areas:"text text text text" "ctx \. mic send"/);
 assert.match(css, /\.coach-chat-composer\[data-variant="chat"\] \.coach-suggest-host \{position:absolute;left:0;right:0;bottom:calc\(100% - 4px\);margin:0;pointer-events:none;\}/, 'hàng gợi ý nổi trên nội dung, không có dải nền');
 assert.match(css, /\.cg-follow-row button \{pointer-events:auto;box-shadow:inset 0 0 0 1px var\(--cg-line\),0 2px 6px rgba\(17,24,39,\.05\);\}/, 'bóng thẻ gợi ý nhẹ');
 assert.match(css, /:has\(> \.coach-chat-composer\[data-variant="chat"\]\) > \.mini-app-scroll \{\n --cg-fade:44px;\n -webkit-mask-image:linear-gradient/, 'nội dung mờ dần phía trên ô nhắn');
 assert.match(css, /\.coach-chat-composer:has\(\.coach-voice-status,\.cg-quick-chip,\.cg-composer-attached,\.cg-edit-banner,\.cg-quote-chip\) \.coach-suggest-host \{display:none;\}/);
});
