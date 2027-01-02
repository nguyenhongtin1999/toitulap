import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { lessonFocus, letterJourney, weekRhythm } from '../lib/reflect-bento.ts';

const src = path => readFileSync(new URL('../' + path, import.meta.url), 'utf8');

test('Đầu phần Bài học: quyết định tới hẹn trước, rồi tới tuần chưa tổng kết; mở từ lời nhắc tuần thì tuần đứng trước', () => {
  assert.equal(lessonFocus([], null), null);
  assert.deepEqual(lessonFocus(['d1', 'd2'], '2026-12-07'), { kind: 'decision', item: 'd1', more: 1 });
  assert.deepEqual(lessonFocus([], '2026-12-07'), { kind: 'week', monday: '2026-12-07' });
  assert.deepEqual(lessonFocus(['d1'], '2026-12-07', true), { kind: 'week', monday: '2026-12-07' });
  assert.deepEqual(lessonFocus(['d1'], null, true), { kind: 'decision', item: 'd1', more: 0 }, 'tuần đã tổng kết rồi thì vẫn hiện quyết định tới hẹn');
});

test('Quãng đường của thư: từ ngày viết tới ngày mở, giới hạn 0–100', () => {
  assert.equal(letterJourney('2026-01-01', '2027-01-01', '2026-01-01'), 0);
  assert.equal(letterJourney('2026-01-01', '2026-01-11', '2026-01-06'), 50);
  assert.equal(letterJourney('2026-01-01', '2026-01-11', '2026-02-01'), 100);
  assert.equal(letterJourney('2026-01-01', '2026-01-01', '2026-01-01'), 100);
});

test('Nhịp tổng kết tuần: 8 tuần, tuần cuối là tuần này, chuỗi tuần liền không đứt vì tuần này chưa viết', () => {
  const today = '2026-12-10'; // thứ Năm, tuần bắt đầu 7/12
  const r = weekRhythm(['2026-11-23', '2026-11-30', '2026-11-09'], today);
  assert.equal(r.weeks.length, 8); assert.equal(r.weeks[7].monday, '2026-12-07'); assert.equal(r.weeks[0].monday, '2026-10-19');
  assert.ok(r.weeks[7].current && !r.weeks[6].current);
  assert.equal(r.streak, 2, 'tuần 30/11 và 23/11 liền nhau; tuần này chưa viết không làm đứt chuỗi');
  assert.equal(r.doneCount, 3);
  assert.equal(weekRhythm(['2026-12-07', '2026-11-30'], '2026-12-13').streak, 2, 'Chủ nhật vẫn thuộc tuần bắt đầu thứ Hai 7/12');
  assert.equal(weekRhythm(['2026-11-23'], today).streak, 0, 'bỏ một tuần là đứt chuỗi');
});

test('Trang Ký ức: bốn phần ở thanh đáy, lối tắt cũ mở đúng phần, bảng chồng lên nhau và ảnh riêng chỉ hiện khi lưu trong tài khoản', () => {
  const css = src('app/reflect-bento.css'), page = src('components/reflect-workspace.tsx'), parts = src('components/memory-parts.tsx'), wall = src('components/memory-wall.tsx'), panels = src('components/memory-panels.tsx'), lessons = src('components/memory-lessons.tsx'), mail = src('components/memory-letters.tsx'), review = src('components/review-panels.tsx'), print = src('components/memory-print.tsx');
  for (const f of [css, page, parts, src('lib/reflect-bento.ts')]) assert.match(f, /ScreenBench/);
  assert.match(css, /MIT, Copyright \(c\) 2026 ScreenBench/); assert.doesNotMatch(css, /border: 1px solid/, 'khối màu không viền');
  assert.match(src('THIRD_PARTY_NOTICES.md'), /app\/reflect-bento\.css/);
  for (const file of ['app/layout.tsx', 'web-pages/app-styles.ts']) assert.match(src(file), /growth-bento\.css";\n\s*import "(\.\/|\.\.\/app\/)reflect-bento\.css";/, file);
  for (const part of ["['keep', 'Ký ức', BookHeart]", "['letters', 'Thư', Mail]", "['learn', 'Bài học', Lightbulb]", "['review', 'Nhìn lại', CalendarHeart]", '<WallPart', '<LettersPart', '<LessonsPart', '<ReviewPart', '<BentoDock label="Phần" accent="peach"']) assert.ok(page.includes(part), part);
  for (const view of ['memories', 'new', 'letters', 'decisions', 'weeks', 'month', 'year']) assert.match(page, new RegExp(`\\b${view}: '(keep|letters|learn|review)'`), `lối tắt ${view}`);
  assert.ok(page.indexOf('<BentoDock') > page.indexOf('<LifeSyncCard'), 'thanh đáy nằm cuối trang');
  // Thứ tự các khối như mẫu đã chọn.
  const inOrder = (text, list) => list.reduce((from, piece) => { const at = text.indexOf(piece, from); assert.ok(at >= 0, piece); return at; }, 0);
  inOrder(wall, ['<InstantCamera key=', '<Wall items=', '{question}', '<Albums desk=', 'Người trong ký ức', '{extras}']);
  inOrder(mail, ['<Hero tone="sun"', 'Bưu thiếp đang trên đường', 'Đã đọc']);
  inOrder(lessons, ['Điều mình rút ra', 'Mong và thực tế', '<h3>Tổng kết tuần</h3>']);
  inOrder(review, ['<MonthPart', '<YearPart', 'Trọng tâm các tháng trước', 'id="dau-thang"', 'Khép lại năm', 'id="nhin-lai-nam"']);
  // Mọi việc của trang cũ vẫn còn chỗ làm.
  for (const [file, pieces] of [[panels, ['interviewStop', 'interviewCancel', 'draftDone', 'memoryProfileChange', 'placeIndex', '/api/account/memory-photo', 'Mỗi ký ức tối đa 6 ảnh.']], [wall, ['printTimeline', "kind: 'interview'", "kind: 'birth'"]], [lessons, ['decisionTopicStats', 'weekChange', 'reviewedOn']], [review, ['ritualCheck', 'yearEndToggleClean', 'yearStory', 'periodReport', 'printYear', 'months={r.months}']], [print, ['memoryTimelineHtml', 'yearJournalHtml', 'navigator.share', 'canvas.toBlob']]]) for (const piece of pieces) assert.ok(file.includes(piece), piece);
  assert.match(page, /canPhoto = space\.member && space\.mode === 'account'/); assert.match(parts, /const on = useContext\(PhotosOn\), shown = on \? /, 'ảnh riêng chỉ hiện ở chế độ tài khoản');
  assert.match(page, /beforeDisable=\{async \(\) => \{ const ids = allPhotoIds\(items\)/, 'ngừng lưu thì xoá ảnh trong tài khoản trước');
  for (const colour of ['pink', 'sun', 'green', 'lilac']) assert.match(css, new RegExp(`data-tone="${colour}"`));
  assert.match(css, /data-theme="dark"/); assert.match(css, /prefers-reduced-motion: no-preference/); assert.match(css, /html:not\(\[data-reduce-motion="true"\]\)/);
  assert.ok(!existsSync(new URL('../components/memory-more.tsx', import.meta.url)), 'tệp cũ đã gỡ');
});
