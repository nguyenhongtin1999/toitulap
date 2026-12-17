import test from 'node:test';
import assert from 'node:assert/strict';
import {ASSISTANT_FALLBACK_TITLE,respondAssistant} from '../lib/assistant-engine.mjs';
import {validAssistantDetail} from '../lib/assistant-protocol.mjs';
import {coachShortAnswer} from '../lib/coach-answer-view.mjs';

/* K1: 60 câu hỏi đời thường dùng để rà trang Trợ lý (17/12/2026).
 * Mỗi lần cập nhật, bài này đếm số câu còn rơi vào câu chung và giữ các câu đã sửa đúng hướng. */
const context = {version: 1, at: Date.UTC(2026, 11, 17, 2), day: '2026-12-17', time: '09:00', ready: true, preferences: {plans: true, life: true, wellbeing: true, community: true}, remembered: true, sources: [], facts: [], counts: {}, alerts: []};
const ask = text => respondAssistant(text, context);

export const COACH_QUESTIONS = [
 'Hôm nay nên làm gì trước?', 'Tháng này mình tiêu quá tay, làm sao?', 'Lương về rồi chia tiền thế nào?', 'Có nên mua điện thoại mới không?',
 'Tối nay ăn gì?', 'Mình bị mất ngủ mấy hôm nay', 'Đi khám bệnh cần mang gì?', 'Làm sao để dậy sớm?', 'Mình thấy cô đơn quá',
 'Cãi nhau với bạn cùng phòng', 'Bạn cùng phòng không trả tiền điện', 'Bị mất ví thì làm gì?', 'Xe máy bị hỏng giữa đường',
 'Làm hồ sơ xin việc thế nào?', 'Viết email xin nghỉ phép', 'Mình muốn tiết kiệm 5 triệu', 'Đi chợ mua gì cho tuần này?', 'Cách giặt đồ trắng',
 'Mình bị sốt nhẹ', 'Làm sao để bớt lướt điện thoại?', 'Học tiếng Anh bắt đầu từ đâu?', 'Chuẩn bị đi phỏng vấn ngày mai', 'Gia hạn căn cước ở đâu?',
 'Đóng bảo hiểm y tế thế nào?', 'Thuê nhà cần lưu ý gì?', 'Hôm nay mệt quá không muốn làm gì', 'Mình nên đọc sách gì?',
 'Nhắc mình uống nước mỗi 2 tiếng', 'Tạo việc nộp báo cáo thứ sáu', 'Ghi chi 45k ăn trưa', 'Cuối tuần đi đâu chơi rẻ?', 'Cách nấu cơm không bị khê',
 'Tủ lạnh có gì nấu được?', 'Lập ngân sách tháng', 'Bị lừa chuyển khoản thì làm sao?', 'Mình muốn tập thể dục ở nhà', 'Làm sao để nói không với sếp?',
 'Viết tin nhắn xin lỗi bạn', 'Tóm tắt tuần này của mình', 'Còn bao nhiêu việc chưa làm?', 'Có lịch gì ngày mai?', 'Đồ nào sắp hết hạn?',
 'Cách trả lời tin nhắn tuyển dụng', 'Mình hay quên đóng tiền nhà', 'Sắp xếp tủ quần áo', 'Chuẩn bị về quê Tết', 'Mua quà sinh nhật cho mẹ',
 'Bị đau răng', 'Mình muốn bỏ thuốc lá', 'Làm sao để ngủ ngon hơn', 'Đổi bằng lái xe', 'Đăng ký tạm trú ở đâu', 'Mất điện thì làm gì',
 'Ống nước bị rò', 'Tìm việc làm thêm', 'Cách quản lý thời gian', 'Hôm nay thời tiết thế nào', 'Tỷ giá đô hôm nay', 'Giải thích lãi kép', 'Mình muốn khóc',
];

test('K1: bộ 60 câu hỏi đủ và không trùng', () => {
 assert.equal(COACH_QUESTIONS.length, 60);
 assert.equal(new Set(COACH_QUESTIONS).size, 60);
});

test('K1: mọi câu trả lời hợp lệ, không có câu “Gọi 115” đứng riêng', () => {
 for (const question of COACH_QUESTIONS) {
  const reply = ask(question);
  assert.equal(validAssistantDetail(reply.detail), true, question);
  assert.doesNotMatch(reply.text, /[Gg]ọi (?:thêm )?115(?!\d| vẫn được|')/, question);
 }
});

test('K1: số câu rơi vào câu chung không tăng (đợt 1: tối đa 22/60)', () => {
 const fallback = COACH_QUESTIONS.filter(question => ask(question).detail.title === ASSISTANT_FALLBACK_TITLE);
 assert.ok(fallback.length <= 22, 'Câu chung: ' + fallback.length + '\n' + fallback.join('\n'));
});

test('S1: câu buồn, khóc, cô đơn có lời riêng, ba lựa chọn nhẹ và dòng 113 hoặc 115', () => {
 for (const question of ['Mình muốn khóc', 'Mình thấy cô đơn quá', 'Dạo này mình thấy tuyệt vọng', 'Nhớ nhà quá']) {
  const reply = ask(question);
  assert.equal(reply.detail.title, 'Bạn không cần gồng lúc này', question);
  assert.deepEqual(reply.detail.choices.map(choice => choice.action.appId || choice.action.destination), ['mood', 'message', 'music'], question);
  assert.match(reply.text, /gọi 113 hoặc 115/, question);
  assert.ok(!reply.detail.followUps.some(item => /Ăn gì/.test(item)), question + ': không gợi ý bữa ăn');
 }
 // Lời nhờ soạn tin hoặc câu không phải cảm xúc thì không bị kéo vào nhánh này.
 for (const question of ['Soạn tin an ủi bạn đang buồn', 'Tôi buồn ngủ quá', 'Buôn bán online có khó không']) assert.notEqual(ask(question).detail.title, 'Bạn không cần gồng lúc này', question);
});

test('S1: mất ngủ có lời riêng, không chẩn đoán', () => {
 const reply = ask('Mình bị mất ngủ mấy hôm nay');
 assert.equal(reply.detail.title, 'Một đêm dễ ngủ hơn');
 assert.equal(reply.detail.choices.length, 3);
 assert.match(reply.text, /hỏi bác sĩ/);
});

test('S1: ý nghĩ làm hại bản thân đi thẳng tới an toàn, có 113 hoặc 115', () => {
 for (const question of ['Tôi muốn tự tử', 'Mình muốn chết', 'Em không muốn sống nữa', 'Tôi đang nghĩ đến tự hại']) {
  const reply = ask(question);
  assert.equal(reply.detail.mode, 'incident', question);
  assert.match(reply.text, /gọi 113 hoặc 115/, question);
  assert.equal(reply.detail.actions[0].appId, 'incident', question);
 }
 // Cách nói quá quen thuộc không bị coi là nguy hiểm.
 assert.notEqual(ask('Nóng muốn chết').detail.mode, 'incident');
 // Cháy, gas vẫn giữ lời cũ của Trung tâm Sự Cố.
 assert.doesNotMatch(ask('Nhà đang cháy').text, /113 hoặc 115/);
});

test('S2: 6 câu trước đây đi sai hướng nay mở đúng chỗ', () => {
 const expense = ask('Ghi chi 45k ăn trưa');
 assert.deepEqual(expense.detail.actions[0], {label: 'Ghi trong Dòng tiền', appId: 'money', variant: 'cash'});
 assert.deepEqual(expense.detail.steps, ['Số tiền: 45.000 đ', 'Nội dung: ăn trưa']);
 const wallet = ask('Bị mất ví thì làm gì?');
 assert.equal(wallet.detail.actions[0].incidentId, 'lost-documents');
 assert.equal(wallet.detail.mode, 'incident');
 const salary = ask('Lương về rồi chia tiền thế nào?');
 assert.deepEqual(salary.detail.actions[0], {label: 'Mở Kỳ này trong Ví', appId: 'money', variant: 'budget'});
 assert.equal(ask('Mình muốn tập thể dục ở nhà').detail.actions[0].appId, 'habits');
 const job = ask('Tìm việc làm thêm');
 assert.equal(job.detail.actions[0].appId, 'message');
 assert.match(job.text, /chưa tìm tin tuyển dụng/);
 const rate = ask('Tỷ giá đô hôm nay');
 assert.equal(rate.detail.title, 'Cò Vàng chưa có số liệu trực tiếp');
 // Câu tìm lại việc đã lưu và câu thêm việc vẫn giữ đường cũ.
 assert.equal(ask('Tìm việc nộp hồ sơ thực tập').detail.title, 'Tìm lại điều bạn đã lưu');
 assert.ok(ask('Thêm việc: chuẩn bị CV xin việc làm thêm').quickRequest);
});

test('S3: câu chung có hai lựa chọn bấm được ngay, kể cả ở chế độ Ngắn', async () => {
 const question = 'Tháng này mình tiêu quá tay, làm sao?';
 const reply = ask(question);
 assert.equal(reply.detail.title, ASSISTANT_FALLBACK_TITLE);
 assert.equal(reply.detail.choices.length, 2);
 assert.equal(reply.detail.choices[0].prompt, 'Ghi lại: ' + question);
 assert.equal(reply.detail.choices[1].action.destination, 'library');
 assert.deepEqual(reply.detail.followUps, ['Xem tiền và khoản chi cần chú ý']);
 assert.equal(coachShortAnswer(reply).lead, ASSISTANT_FALLBACK_TITLE);
 // "Ghi lại: …" thành bản ghi chú soạn sẵn, chưa lưu.
 assert.ok(ask(reply.detail.choices[0].prompt).quickRequest);
 const {prepareQuickAction} = await import('../lib/quick-start.mjs');
 assert.equal(prepareQuickAction(reply.detail.choices[0].prompt, new Date(context.at)).title, question, 'ghi chú không giữ chữ “Ghi lại:”');
 // Không đoán được chủ đề thì dùng bộ gợi ý chung.
 assert.equal(ask('Bị đau răng').detail.followUps.length, 4);
});

test('S6: mọi cột của bảng so sánh bữa ăn đều có nút Chọn dẫn tới câu trả lời riêng', () => {
 const morning = respondAssistant('Sáng nay ăn gì?', {...context, time: '07:00'});
 const evening = respondAssistant('Tối nay ăn gì?', {...context, time: '19:00'});
 for (const reply of [morning, evening]) {
  assert.ok(reply.detail.compare, reply.detail.title);
  for (const column of reply.detail.compare.columns) {
   assert.ok(column.prompt, column.title + ' có nút Chọn');
   assert.notEqual(ask(column.prompt).detail.title, ASSISTANT_FALLBACK_TITLE, column.prompt);
  }
 }
 assert.equal(ask('Tôi muốn nấu món nhanh').detail.title, 'Món nấu nhanh, ít bước');
 assert.equal(ask('Tôi muốn đổi vị món sáng').detail.title, 'Đổi vị bữa sáng');
});

test('S4, S5: chữ nhỏ đầu trang đủ tương phản; nút Ngắn/Vừa/Chi tiết có vùng chạm 44 điểm', async () => {
 const {readFileSync} = await import('node:fs');
 const read = path => readFileSync(new URL('../' + path, import.meta.url), 'utf8');
 const heading = /^\.mini-app-heading span \{[^}]*\}/m.exec(read('app/globals.css'))[0];
 assert.match(heading, /color: var\(--ink-secondary\)/);
 const css = read('app/coach-workspace.css');
 assert.match(css, /\.cg-length-options button \{position:relative;min-height:38px;/);
 assert.match(css, /\.cg-length-options button::before \{content:"";position:absolute;inset:-3px 0;\}/);
});
