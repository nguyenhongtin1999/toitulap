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

test('K1: số câu rơi vào câu chung không tăng (đợt 2: tối đa 2/60)', () => {
 const fallback = COACH_QUESTIONS.filter(question => ask(question).detail.title === ASSISTANT_FALLBACK_TITLE);
 assert.ok(fallback.length <= 2, 'Câu chung: ' + fallback.length + '\n' + fallback.join('\n'));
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
 const question = 'Nên mở tài khoản ngân hàng nào?';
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
 assert.equal(ask('Tóm tắt tuần này của mình').detail.followUps.length, 4);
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

/* N1 (đợt 2): mỗi chủ đề được trả lời cả với câu gốc lẫn cách nói khác. */
const TOPIC_CASES = {
 'Tiêu quá tay: kéo lại từ hôm nay': ['Tháng này mình tiêu quá tay, làm sao?', 'Mình tiêu hoang quá', 'Tháng nào cũng tiêu hết lương'],
 'Để dành tiền theo từng tuần': ['Mình muốn tiết kiệm 5 triệu', 'Làm sao để dành được 10 triệu', 'Muốn tiết kiệm tiền mua laptop'],
 'Lãi kép là gì': ['Giải thích lãi kép', 'Lãi kép là gì'],
 'Dậy sớm hơn, từng chút một': ['Làm sao để dậy sớm?', 'Sáng nào cũng ngủ nướng', 'Khó dậy sớm quá'],
 'Một đêm dễ ngủ hơn': ['Làm sao để ngủ ngon hơn', 'Làm sao ngủ sâu hơn', 'Mình bị mất ngủ mấy hôm nay'],
 'Bớt lướt điện thoại mà không gồng': ['Làm sao để bớt lướt điện thoại?', 'Mình nghiện TikTok', 'Lướt mạng xã hội cả ngày'],
 'Bỏ thuốc lá, từng bước': ['Mình muốn bỏ thuốc lá', 'Muốn cai thuốc lá', 'Làm sao bỏ hút thuốc'],
 'Quản lý thời gian, bắt đầu từ hôm nay': ['Cách quản lý thời gian', 'Mình hay trì hoãn', 'Không đủ thời gian làm hết việc'],
 'Chuẩn bị cho buổi phỏng vấn': ['Chuẩn bị đi phỏng vấn ngày mai', 'Mai phỏng vấn, cần chuẩn bị gì?'],
 'Làm hoặc đổi thẻ căn cước': ['Gia hạn căn cước ở đâu?', 'Căn cước hết hạn thì làm sao', 'Đổi CCCD ở đâu'],
 'Đổi giấy phép lái xe': ['Đổi bằng lái xe', 'Bằng lái hết hạn phải làm gì', 'Đổi GPLX online'],
 'Đăng ký tạm trú': ['Đăng ký tạm trú ở đâu', 'Thuê trọ mới có cần đăng ký tạm trú không', 'Khai báo tạm trú thế nào'],
 'Đóng bảo hiểm y tế': ['Đóng bảo hiểm y tế thế nào?', 'Gia hạn BHYT hộ gia đình', 'Thẻ bảo hiểm y tế hết hạn'],
 'Mất điện: xem từng bước': ['Mất điện thì làm gì', 'Phòng tự nhiên mất điện', 'Nhảy aptomat liên tục'],
 'Rò nước: chặn trước, sửa sau': ['Ống nước bị rò', 'Vòi nước bị rỉ', 'Nhà bị rò nước'],
 'Bị lừa hoặc chuyển nhầm tiền: làm ngay': ['Bị lừa chuyển khoản thì làm sao?', 'Mình chuyển khoản nhầm', 'Bị lừa mất tiền qua mạng'],
 'Mất giấy tờ: làm từng việc một': ['Mất căn cước', 'Mất bằng lái xe'],
 'Chuẩn bị điều muốn hỏi khi đi khám': ['Bị đau răng', 'Đau răng quá', 'Bị sâu răng'],
 'Nấu cơm ngon, không bị khê': ['Cách nấu cơm không bị khê', 'Cơm bị nhão thì sao'],
 'Cuối tuần vui mà nhẹ ví': ['Cuối tuần đi đâu chơi rẻ?', 'Cuối tuần làm gì cho vui mà rẻ', 'Đi chơi ở đâu không tốn tiền'],
 'Nói không mà vẫn giữ quan hệ tốt': ['Làm sao để nói không với sếp?', 'Không dám từ chối bạn bè'],
};

test('N1: mỗi chủ đề trả lời đúng với câu gốc và cách nói khác', () => {
 for (const [title, questions] of Object.entries(TOPIC_CASES)) for (const question of questions) {
  const reply = ask(question);
  assert.equal(reply.detail.title, title, question);
  assert.equal(validAssistantDetail(reply.detail), true, question);
  assert.ok(reply.detail.actions.length || reply.detail.outline || reply.detail.choices?.length, question + ': có chỗ để bấm tiếp');
  assert.doesNotMatch(reply.text, /[Gg]ọi (?:thêm )?115(?!\d| vẫn được|')/, question);
 }
});

test('N1: câu gần giống nhưng khác ý vẫn đi đường cũ', () => {
 assert.equal(ask('Mất điện thoại rồi').detail.title, 'Chọn đúng chuyện vừa xảy ra');
 assert.equal(ask('Tin nhắn lừa đảo nhận biết sao').detail.title, 'Chọn đúng chuyện vừa xảy ra');
 assert.equal(ask('Dọn phòng cuối tuần nên làm thế nào?').detail.outline.layout, 'timed');
 assert.equal(ask('Cuối tuần này mình chuyển trọ, cần làm gì?').detail.outline.layout, 'tree');
 for (const question of ['Cách từ chối khéo', 'Soạn lời từ chối khéo', 'Nhắc tôi đi ngủ lúc 23:00 mỗi ngày']) assert.ok(ask(question).quickRequest, question + ': vẫn là bản soạn sẵn');
 for (const question of ['Tiết kiệm điện thế nào', 'Thi bằng lái A1 ở đâu', 'Chụp căn cước gửi người lạ có sao không']) assert.notEqual(ask(question).detail.mode, 'prepare', question);
});

test('N1: thông tin thủ tục và số liệu đúng như đã đối chiếu tháng 12/2026', () => {
 assert.match(ask('Gia hạn căn cước ở đâu?').text, /Từ 15\/3\/2026.*VNeID.*Cổng Dịch vụ công quốc gia/);
 const residence = ask('Đăng ký tạm trú ở đâu').text;
 for (const fact of ['Công an cấp xã', 'CT01', 'không cần công chứng', '3 ngày làm việc']) assert.ok(residence.includes(fact), fact);
 assert.match(ask('Đổi bằng lái xe').text, /Thông tư 108\/2026\/TT-BCA/);
 assert.match(ask('Mình muốn bỏ thuốc lá').text, /1800 6606/);
 assert.match(ask('Mất điện thì làm gì').text, /gọi 114/);
 assert.deepEqual(ask('Giải thích lãi kép').detail.steps, ['Năm thứ nhất: 10.000.000 đ + 600.000 đ = 10.600.000 đ', 'Năm thứ hai: 10.600.000 đ + 636.000 đ = 11.236.000 đ']);
 assert.equal(Math.round(10_000_000 * 1.06 * 1.06), 11_236_000);
 assert.deepEqual(ask('Mình muốn tiết kiệm 5 triệu').detail.steps.slice(0, 2), ['Trong 10 tuần: 500.000 đ mỗi tuần', 'Trong 20 tuần: 250.000 đ mỗi tuần']);
 assert.equal(ask('Bị lừa chuyển khoản thì làm sao?').detail.actions[0].incidentId, 'scam');
 assert.equal(ask('Ống nước bị rò').detail.actions[0].incidentId, 'power');
});
