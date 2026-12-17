import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {COACH_BAR_LOCK_MS,COACH_BAR_SHOW_TOP,COACH_BAR_STEP,coachBarStart,coachBarStep} from '../lib/coach-bar.mjs';
import {coachListenText} from '../lib/coach-more.mjs';

/* Đợt 2 của trang Trợ lý: N3 (nhóm “Cuộc này”), N4 (nút Nghe), N5 (thêm chỗ đọc trên màn thấp). */
const read = path => readFileSync(new URL('../' + path, import.meta.url), 'utf8');

test('N5: hàng công cụ thu lại khi cuộn xuống, hiện lại khi cuộn lên', () => {
 const run = (steps, state = coachBarStart()) => steps.reduce((current, input) => coachBarStep(current, {max: 4000, active: true, ...input}), state);
 // Gần đầu trang luôn hiện.
 assert.equal(run([{top: 30, now: 10}]).hidden, false);
 // Cuộn xuống đủ xa thì thu lại.
 const hidden = run([{top: 100, now: 10}, {top: 100 + COACH_BAR_STEP, now: 20}]);
 assert.equal(hidden.hidden, true);
 // Ngay sau khi thu, thay đổi vị trí do khung cuộn co giãn bị bỏ qua.
 assert.equal(coachBarStep(hidden, {top: 60, max: 4000, now: 10 + COACH_BAR_LOCK_MS - 1, active: true}).hidden, true);
 // Cuộn lên đủ xa thì hiện lại.
 const shown = run([{top: 500, now: 1000}, {top: 500 - COACH_BAR_STEP, now: 1010}], {...hidden, last: 500});
 assert.equal(shown.hidden, false);
 // Rung tay vài điểm không đổi trạng thái.
 assert.equal(run([{top: 300, now: 2000}, {top: 290, now: 2010}, {top: 300, now: 2020}], {...hidden, last: 300}).hidden, true);
 // Đang ở cuối mà vị trí lùi do khung cuộn cao thêm: không bật lại.
 assert.equal(coachBarStep({...hidden, last: 900, lockUntil: 0}, {top: 860, max: 860, now: 5000, active: true}).hidden, true);
 // Màn bắt đầu (chưa có tin nhắn) luôn hiện; về gần đầu cũng hiện.
 assert.equal(coachBarStep(hidden, {top: 900, max: 4000, now: 9000, active: false}).hidden, false);
 assert.equal(coachBarStep({...hidden, lockUntil: 0}, {top: COACH_BAR_SHOW_TOP, max: 4000, now: 9000, active: true}).hidden, false);
});

test('N5: trang dùng hàng công cụ thu gọn đúng cách và tôn trọng giảm chuyển động', () => {
 // K2: phần Trợ lý của trang chính nằm ở app/coach-controller.tsx.
  const page = read('app/page.tsx') + read('app/coach-controller.tsx');
 assert.match(page, /className="coach-toolbar-host" ref=\{setCoachToolbarHost\} data-hidden=\{coachBarHidden&&coachMessages\.length>0\|\|undefined\} inert=\{coachBarHidden&&coachMessages\.length>0\}/);
 assert.match(page, /coachBarStep\(coachBarRef\.current,\{top:el\.scrollTop,max:el\.scrollHeight-el\.clientHeight,now:event\.timeStamp,active:coachMessages\.length>0\}\)/);
 const css = read('app/coach-workspace.css');
 assert.match(css, /\.iphone-shell \.coach-toolbar-host\[data-hidden\] \{grid-template-rows:0fr;padding-top:0;opacity:0;pointer-events:none;\}/);
 assert.match(css, /@media \(prefers-reduced-motion:reduce\) \{\.iphone-shell \.coach-toolbar-host \{transition:none;\}\}/);
 // Mép mờ chỉ ở phía còn gợi ý bị che.
 for (const side of ['end', 'start', 'start end']) assert.ok(css.includes('.cg-follow-row[data-more="' + side + '"]'), side);
 assert.doesNotMatch(css, /\.cg-follow-row \{[^}]*mask-image/);
 const workspace = read('components/coach-workspace.tsx');
 assert.match(workspace, /node\.dataset\.more=\[node\.scrollLeft>4\?'start':'',rest>4\?'end':''\]/);
 assert.match(workspace, /<div ref=\{followEdges\} className="cg-follow-row"/);
});

test('N4: nút Nghe đọc tiêu đề, nội dung, các bước và lựa chọn; bấm lần nữa để dừng', () => {
 const text = coachListenText({text: 'Cảm giác này thật. Chọn một điều nhẹ.', detail: {title: 'Bạn không cần gồng lúc này', steps: ['Khóa thẻ', 'Báo mất'], choices: [{title: 'Nghỉ một chút'}, {title: 'Nghe nhạc nhẹ'}]}});
 assert.equal(text, 'Bạn không cần gồng lúc này. Cảm giác này thật. Chọn một điều nhẹ. Bước 1: Khóa thẻ. Bước 2: Báo mất. Lựa chọn: Nghỉ một chút, Nghe nhạc nhẹ.');
 const long = coachListenText({text: 'Một câu khá dài để thử đọc. '.repeat(80), detail: {title: 'Tiêu đề'}});
 assert.ok(long.length <= 1200 && long.endsWith('.'), 'cắt ở cuối câu, tối đa 1.200 ký tự');
 const workspace = read('components/coach-workspace.tsx');
 assert.match(workspace, /className="coach-copy-action cg-listen" aria-pressed=\{listeningId===message\.id\}/);
 assert.match(workspace, /aria-label=\{listeningId===message\.id\?'Dừng đọc câu trả lời':'Nghe câu trả lời'\}/);
 // K2: phần Trợ lý của trang chính nằm ở app/coach-controller.tsx.
  const page = read('app/page.tsx') + read('app/coach-controller.tsx');
 assert.match(page, /onListen=\{coachSpeechSupported\(\)\?listenCoachAnswer:undefined\} listeningId=\{coachSpeakingId\}/);
 assert.match(page, /if\(coachSpeakingId===message\.id\)\{stopCoachSpeech\(\);setCoachSpeakingId\(null\);return;\}/);
 const speech = read('lib/coach-speech.ts');
 assert.match(speech, /utterance\.onend = \(\) => onEnd\(\); utterance\.onerror = \(\) => onEnd\(\);/);
});

test('N3: menu “…” có nhóm “Cuộc này” khi đang mở một cuộc đã lưu', () => {
 const menu = read('components/coach-more-menu.tsx');
 assert.match(menu, /\{thread&&!privateMode&&onRenameThread&&onPinThread&&onCopyThread&&onDeleteThread&&<>\{group\('Cuộc này'\)\}/);
 for (const label of ["'Đổi tên'", "thread.pinned?'Bỏ ghim':'Ghim lên đầu lịch sử'", "'Sao chép cả cuộc'", "'Xóa cuộc này'"]) assert.ok(menu.includes(label), label);
 assert.ok(menu.indexOf("group('Cuộc này')") < menu.indexOf("group('Bắt đầu')"), 'nhóm Cuộc này đứng đầu');
 // K2: phần Trợ lý của trang chính nằm ở app/coach-controller.tsx.
  const page = read('app/page.tsx') + read('app/coach-controller.tsx');
 assert.match(page, /const coachOpenConversation=!coachPrivate&&coachHistory\.activeId\?/);
 assert.match(page, /<CoachUi\.CoachMoreMenu thread=\{coachOpenThread\}/);
 // Xóa luôn hỏi lại và cho sao chép trước; đổi tên dùng giới hạn độ dài của Lịch sử.
 const sheets = read('components/coach-more-sheets.tsx');
 assert.match(sheets, /export function CoachDeleteSheet/);
 assert.match(sheets, /sẽ bị xóa khỏi Lịch sử và không khôi phục được/);
 assert.match(sheets, /Sao chép trước/);
 assert.match(sheets, /Đã sao chép cả cuộc/);
 assert.match(page, /onCopy=\{\(\)=>copyCoachThread\(coachOpenConversation,true\)\}/);
 assert.match(sheets, /maxLength=\{COACH_THREAD_NAME_MAX\}/);
 assert.match(page, /coachSheet==="delete"&&coachOpenConversation&&<CoachUi\.CoachDeleteSheet/);
 const css = read('app/coach-workspace.css');
 assert.match(css, /\.app-coach \.cg-pop-item\[data-tone="danger"\],\.app-coach \.cg-pop-item\[data-tone="danger"\] > svg \{color:#b42318;\}/);
});
