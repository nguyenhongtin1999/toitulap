import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync,readFileSync} from 'node:fs';
import {COACH_NEWS,COACH_NEWS_ID,COACH_NOTICE_OPTIONS,COACH_TIPS,COACH_TOUR_STEPS,coachDataUse,coachNewsUnseen,coachNoticeCount,coachNotices,coachNoticeSettings,coachPreviousConversation,coachSpeechText,coachTodaySummary,coachVoiceSettings} from '../lib/coach-more.mjs';
import {createCoachDictationSession} from '../lib/coach-dictation.mjs';

const read = path => readFileSync(new URL('../' + path, import.meta.url), 'utf8');

test('mẫu 354: thông báo từ Cò Vàng mặc định tắt, chỉ hiện khi đến giờ và có lý do', () => {
 assert.deepEqual(coachNoticeSettings(null), {morning: false, unfinished: false, pinned: false});
 assert.deepEqual(coachNoticeSettings('{"morning":true,"pinned":"yes"}'), {morning: true, unfinished: false, pinned: false});
 assert.deepEqual(coachNoticeSettings('hỏng'), {morning: false, unfinished: false, pinned: false});
 const all = {morning: true, unfinished: true, pinned: true};
 assert.equal(coachNoticeCount(all), 3);
 const base = {day: '2026-12-20', weekday: 0, todayTasks: 2, pinned: {id: 'coach-1', title: 'Kế hoạch chuyển trọ'}};
 assert.deepEqual(coachNotices(all, {...base, time: '06:59'}), [], 'chưa đến 7:00');
 const morning = coachNotices(all, {...base, time: '07:00'});
 assert.deepEqual(morning.map(item => item.kind), ['morning']);
 assert.equal(morning[0].id, 'notify-coach-morning-2026-12-20', 'mỗi ngày một thông báo mới');
 assert.deepEqual(coachNotices(all, {...base, time: '09:30'}).map(item => item.kind), ['morning', 'pinned']);
 assert.equal(coachNotices(all, {...base, time: '09:30'})[1].threadId, 'coach-1');
 assert.deepEqual(coachNotices(all, {...base, time: '21:00'}).map(item => item.kind), ['morning', 'unfinished', 'pinned']);
 assert.deepEqual(coachNotices(all, {...base, time: '21:00', weekday: 3, todayTasks: 0}).map(item => item.kind), ['morning'], 'không còn việc thì không nhắc; không phải Chủ nhật thì không nhắc cuộc ghim');
 assert.deepEqual(coachNotices({morning: false, unfinished: false, pinned: false}, {...base, time: '21:00'}), []);
 assert.ok(COACH_NOTICE_OPTIONS.every(option => option.note.includes(option.time.replace(/^0/, ''))));
});

test('mẫu 360: ngôn ngữ khi nói, tự gửi và đọc to', () => {
 assert.deepEqual(coachVoiceSettings(undefined), {lang: 'vi-VN', autoSend: false, readAloud: false, voice: ''});
 assert.deepEqual(coachVoiceSettings('{"lang":"en-US","autoSend":true,"readAloud":true,"voice":"Linh"}'), {lang: 'en-US', autoSend: true, readAloud: true, voice: 'Linh'});
 assert.equal(coachVoiceSettings('{"lang":"fr-FR"}').lang, 'vi-VN');
 const recognition = {};
 createCoachDictationSession(recognition, {onText() {}, onError() {}, onEnd() {}}, {lang: 'en-US'});
 assert.equal(recognition.lang, 'en-US');
 const fallback = {};
 createCoachDictationSession(fallback, {onText() {}, onError() {}, onEnd() {}});
 assert.equal(fallback.lang, 'vi-VN');
 assert.equal(coachSpeechText({text: 'Làm việc nhỏ trước.', detail: {title: 'Việc nào trước'}}), 'Việc nào trước. Làm việc nhỏ trước.');
 const long = coachSpeechText({text: 'Câu một khá dài để thử. '.repeat(40), detail: {title: 'Tiêu đề'}});
 assert.ok(long.length <= 401 && long.endsWith('.'), 'cắt ở cuối câu');
});

test('mẫu 352: hướng dẫn nhanh chỉ vào đúng phần có trên màn bắt đầu; mẹo có câu ví dụ', () => {
 const workspace = read('components/coach-workspace.tsx');
 for (const step of COACH_TOUR_STEPS) for (const target of [step.target].flat()) {
  const needle = target.startsWith('.') ? 'className="' + target.slice(1) : target.match(/aria-label="([^"]+)"/)[0];
  assert.ok(workspace.includes(needle), target);
 }
 assert.equal(COACH_TOUR_STEPS.length, 4);
 assert.ok(COACH_TIPS.filter(tip => tip.example).length >= 3);
 const tour = read('components/coach-tour.tsx');
 assert.match(tour, /role="dialog" aria-modal="true"/);
 assert.match(tour, />Bỏ qua</);
 assert.match(read('app/coach-workspace.css'), /prefers-reduced-motion:reduce\) \{\.app-coach \.cg-tour-spot \{transition:none;\}\}/);
});

test('mẫu 362: có gì mới — chấm đỏ cho tới khi xem, hình có thật', () => {
 assert.equal(coachNewsUnseen(''), true);
 assert.equal(coachNewsUnseen(COACH_NEWS_ID), false);
 for (const item of COACH_NEWS) assert.ok(existsSync(new URL('../public' + item.art, import.meta.url)), item.art);
});

test('mẫu 364: tóm tắt hôm nay lấy từ dữ liệu Cò Vàng đang xem, không nhắc một mốc hai lần', () => {
 assert.equal(coachTodaySummary({ready: false}).state, 'loading');
 const context = {ready: true, day: '2026-12-17', counts: {todayTasks: 2, reminders: 5, payments: 1},
  alerts: [{id: 'a1', title: 'Có mốc bạn chọn cần nhớ', note: 'Tập thể dục · 06:30', prompt: 'Lịch hôm nay', icon: 'calendar', sourceIds: ['calendar']}],
  facts: [{id: 'f1', sourceId: 'calendar', text: 'Tập thể dục 06:30', day: '2026-12-17'}, {id: 'f2', sourceId: 'tasks', text: 'Nộp báo cáo', day: '2026-12-17'}, {id: 'f3', sourceId: 'tasks', text: 'Việc hôm qua', day: '2026-12-16'}],
  sources: [{id: 'calendar', title: 'Lịch', state: 'ready'}, {id: 'tasks', title: 'Việc', state: 'ready'}]};
 const summary = coachTodaySummary(context);
 assert.equal(summary.line, '2 việc hẹn hôm nay · 1 khoản đến hạn', 'không đếm lời nhắc của ngày khác');
 assert.deepEqual(summary.rows.map(row => row.id), ['a1', 'f2']);
 assert.equal(coachTodaySummary({...context, alerts: [], facts: [], counts: {}}).state, 'empty');
 assert.equal(coachTodaySummary({...context, alerts: [], facts: [], counts: {}, sources: [{id: 'tasks', title: 'Việc', state: 'disabled'}]}).state, 'off');
});

test('mẫu 384 và 359: nguồn được xem; mở lại cuộc trước', () => {
 assert.deepEqual(coachDataUse({sources: [{title: 'Lịch', state: 'ready'}, {title: 'Ví', state: 'empty'}, {title: 'Giấy tờ', state: 'disabled'}]}), {watching: ['Lịch', 'Ví'], ready: ['Lịch'], off: ['Giấy tờ']});
 const history = {activeId: 'b', conversations: [
  {id: 'a', updatedAt: 10, messages: [{id: 1, role: 'assistant', text: 'Chào'}, {id: 2, role: 'user', text: 'Sáng nay ăn gì?'}]},
  {id: 'b', updatedAt: 30, messages: [{id: 1, role: 'assistant', text: 'Chào'}, {id: 2, role: 'user', text: 'Đang mở'}]},
  {id: 'c', updatedAt: 40, messages: [{id: 1, role: 'assistant', text: 'Chào'}]},
 ]};
 assert.equal(coachPreviousConversation(history).id, 'a', 'bỏ cuộc đang mở và cuộc chưa có câu hỏi');
 assert.equal(coachPreviousConversation({...history, activeId: null}).id, 'b');
 assert.equal(coachPreviousConversation({activeId: null, conversations: []}), null);
});

test('menu “…” của Trợ lý: đủ các mục đã chọn, nối vào trang chính', () => {
 const menu = read('components/coach-more-menu.tsx');
 for (const label of ['Mở lại cuộc trước', 'Tóm tắt hôm nay', 'Có gì mới', 'Xem hướng dẫn nhanh', 'Mẹo đặt câu hỏi', 'Cò Vàng dùng dữ liệu thế nào', 'Thông báo từ Cò Vàng', 'Ngôn ngữ và giọng nói', 'Tải bản sao tất cả', 'Dọn cuộc cũ hơn 30 ngày']) assert.ok(menu.includes(label), label);
 assert.match(menu, /role="menu" aria-label="Tuỳ chọn Trợ lý"/);
 assert.doesNotMatch(menu, /'Cuộc riêng tư'|onPrivate/, 'cuộc riêng tư bật bằng nút khoá trên thanh công cụ, không nằm trong menu');
 assert.match(menu, /\{previous&&!privateMode&&<>\{group\('Bắt đầu'\)\}/, 'không có cuộc trước thì không hiện nhóm Bắt đầu trống');
 assert.match(menu, /event\.key==='Escape'/);
 // K2: phần Trợ lý của trang chính nằm ở app/coach-controller.tsx.
  const page = read('app/page.tsx') + read('app/coach-controller.tsx');
 assert.match(page, /moreLabel=\{activeApp==="coach"\?"Tuỳ chọn Trợ lý":undefined\} moreExpanded=/);
 assert.doesNotMatch(page, /moreBadge=/, 'không còn chấm đỏ trên nút “…”');
 assert.match(menu, /useEffect\(\(\)=>\{ref\.current\?\.focus\(\{preventScroll:true\}\);\},\[\]\);/, 'mở menu không tô viền mục đầu');
 assert.match(menu, /role="menu" aria-label="Tuỳ chọn Trợ lý" tabIndex=\{-1\}/);
 assert.match(page, /\.\.\.coachNoticeList\.map\(item=>\(\{id:item\.id,group:item\.group/);
 assert.match(page, /if\(item\.coachAction\)\{openMiniApp\("coach"\);if\(item\.coachAction\.threadId\)coachSelectLatestRef\.current\?\.\(/);
 assert.match(page, /\},\{lang:coachVoice\.lang\}\);/);
 assert.equal((page.match(/speakCoachAnswer\(answer\);/g) || []).length, 3, 'đọc to cả câu sửa lại, cuộc riêng tư và cuộc thường');
 assert.match(page, /if\(coachVoice\.autoSend&&heard\)coachSendLatestRef\.current\?\.\(/);
 assert.match(page, /<CoachUi\.CoachTour selector="\.mini-app-screen\.app-coach"/);
 assert.match(page, /if\(activeApp!=="coach"\)\{setCoachHistoryOpen\(false\);setCoachMoreOpen\(false\);setCoachSheet\(null\);setCoachTourOn\(false\);stopCoachSpeech\(\);\}/);
 assert.match(read('components/coach-workspace.tsx'), /if\(dataRequest!==seenDataRequest\)\{setSeenDataRequest\(dataRequest\);/);
 const sheets = read('components/coach-more-sheets.tsx');
 assert.match(sheets, /App chưa gửi thông báo ra màn hình khoá của iPhone/, 'nói rõ đây không phải thông báo đẩy');
 assert.match(sheets, /Cò Vàng vẫn trả lời bằng tiếng Việt/);
 assert.match(sheets, /role="switch" aria-checked=\{on\}/);
 assert.doesNotMatch(menu + sheets, /[Gg]ọi (?:thêm )?115(?!\d| vẫn được|')/);
});
