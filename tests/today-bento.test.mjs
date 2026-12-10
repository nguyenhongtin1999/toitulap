import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { nextReminder, nowPhase, todayNeeds, weekStrip } from '../lib/today-bento.mjs';
import { emptyDayRhythm, rhythmContext } from '../lib/day-rhythm.mjs';

const src = path => readFileSync(new URL('../' + path, import.meta.url), 'utf8');
const at = Date.parse('2026-12-03T09:40:00+07:00');
const reminder = (id, title, day, time, repeat = 'none', extra = {}) => ({ id, title, day, time, repeat, active: true, ack: '', ...extra });
const reminders = [
  reminder('a', 'Uống thuốc', '2026-12-03', '08:00'),
  reminder('b', 'Gọi chủ nhà', '2026-12-03', '12:30'),
  reminder('c', 'Tưới cây', '2026-12-01', '18:00', 'daily'),
  reminder('d', 'Họp nhóm', '2026-12-04', '09:00'),
  reminder('e', 'Đã tắt', '2026-12-03', '10:00', 'none', { active: false }),
];
const task = (id, text, patch = {}) => ({ id, text, createdAt: '2026-12-01T00:00:00Z', promoted: true, done: false, ...patch });

test('Hôm nay · dải 7 ngày: bắt đầu từ thứ Hai, đánh dấu hôm nay và đếm lời nhắc đang bật của từng ngày', () => {
  const week = weekStrip(reminders, '2026-12-03');
  assert.deepEqual(week.map(c => c.label), ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN']);
  assert.deepEqual(week.map(c => c.number), [30, 1, 2, 3, 4, 5, 6]);
  assert.deepEqual(week.map(c => c.today), [false, false, false, true, false, false, false]);
  assert.deepEqual(week.map(c => c.marks), [0, 1, 1, 3, 2, 1, 1], 'lời nhắc mỗi ngày tính cả lần lặp, không tính lời nhắc đã tắt');
  assert.equal(weekStrip([], '2026-12-06')[0].day, '2026-11-30', 'Chủ nhật vẫn thuộc tuần bắt đầu thứ Hai trước đó');
});

test('Hôm nay · Đang diễn ra: khung giờ hiện tại, thời gian còn lại và phần đã qua; xem thử thì không tính', () => {
  const now = nowPhase(rhythmContext(at, emptyDayRhythm()));
  assert.equal(now.title, 'Buổi sáng'); assert.equal(now.detail, '06:00 – 11:00 · còn 1 giờ 20 phút'); assert.equal(now.progress, 73);
  const peek = nowPhase(rhythmContext(at, emptyDayRhythm(), 'evening'), 'evening');
  assert.equal(peek.preview, true); assert.equal(peek.progress, null); assert.equal(peek.title, 'Tối của bạn');
  assert.match(nowPhase(rhythmContext(Date.parse('2026-12-03T10:55:00+07:00'), emptyDayRhythm())).detail, /còn 5 phút$/);
});

test('Hôm nay cần: đếm thói quen, việc của hôm nay và nước khi đã đặt mục tiêu; không đoán thêm', () => {
  const items = [task('t1', 'Nộp hồ sơ', { dueOn: '2026-12-03' }), task('t2', 'Không ngày'), task('t3', 'Tuần sau', { dueOn: '2026-12-09' }),
    task('t4', 'Xong sáng nay', { done: true, completedAt: Date.parse('2026-12-03T08:10:00+07:00') }), task('t5', 'Xong hôm qua', { done: true, completedAt: Date.parse('2026-12-02T20:00:00+07:00') })];
  const needs = todayNeeds({ habits: [{ doneToday: true }, { doneToday: false }], items, today: '2026-12-03', waterMl: 1250, waterGoal: 2000 });
  assert.deepEqual(needs, { done: 2, total: 6, pending: 2, finished: 1 });
  assert.equal(todayNeeds({ habits: [], items: [], today: '2026-12-03', waterMl: 2500, waterGoal: null }).total, 0, 'chưa đặt mục tiêu nước thì không tính nước');
});

test('Hôm nay · lời nhắc kế tiếp: lời nhắc đã tới giờ chưa xem đứng trước, đã xem thì sang lời nhắc sau', () => {
  assert.deepEqual(nextReminder(reminders, at), { id: 'a', title: 'Uống thuốc', time: '08:00', occurrence: '2026-12-03', past: true });
  const seen = reminders.map(r => r.id === 'a' ? { ...r, ack: '2026-12-03' } : r);
  assert.equal(nextReminder(seen, at).title, 'Gọi chủ nhà'); assert.equal(nextReminder(seen, at).past, false);
  assert.equal(nextReminder([], at), null);
});

test('Hôm nay theo mẫu Bento Sống: lời chào, dải 7 ngày, Đang diễn ra, Hôm nay cần, lời nhắc, thanh đáy; thẻ cũ giữ nguyên', () => {
  const css = src('app/today-bento.css'), home = src('components/today-home.tsx'), top = src('components/today-bento.tsx'), day = src('components/day-workspace.tsx');
  for (const f of [css, top, src('lib/today-bento.mjs')]) assert.match(f, /ScreenBench/);
  for (const file of ['app/layout.tsx', 'web-pages/app-styles.ts']) assert.match(src(file), /records-genz\.css";\n\s*import "(\.\/|\.\.\/app\/)today-bento\.css";/, file);
  assert.match(css, /:is\(\.hb-now, \.hb-tile, \.hb-remind\),\n:root \.iphone-shell \.hb-dock-wrap\.bento \.hb-dock \{ border: 1px solid var\(--hb-frame-line\); box-shadow: var\(--hb-frame-shadow\); \}/);
  assert.equal((css.match(/var\(--hb-frame-shadow\)/g) || []).length, 1, 'chỉ các khối mới có viền cũ');
  for (const old of ['.today-feature', '.today-daily', '.rhythm-countdown', '.morning-brief', '.rhythm-rail', '--tb-']) assert.ok(!css.includes(old), old);
  assert.match(css, /prefers-reduced-motion: no-preference/); assert.match(css, /html:not\(\[data-reduce-motion="true"\]\)/);
  for (const part of ['ĐANG DIỄN RA', 'Hôm nay cần', 'Thói quen', 'Tiền thực có', 'Việc cần làm', '+ 250 ml', '>Xong<', 'aria-label="Tuần này"', 'aria-label="Tìm kiếm"']) assert.ok(top.includes(part), part);
  assert.match(top, /ack: next\.occurrence/, 'Xong chỉ đánh dấu đã xem lần nhắc của hôm nay');
  assert.match(home, /className="today-home today-bold bento"/); assert.match(home, /<RhythmRail context=\{context\} preview=\{preview\} onPreview=\{setPreview\}\/>/);
  assert.match(home, /priority=\{null\}/);
  assert.match(day, /<nav className="hb-dock-wrap bento" aria-label="Nhịp ngày">/); assert.match(day, /aria-label="Mục tiêu và nhìn lại"/);
  assert.match(day, /onCalendarDay=\{day=>\{setCalendarFocus/); assert.doesNotMatch(day, /className="day-navigation"/);
  assert.match(src('app/page.tsx'), /<DayWorkspace onSearch=\{\(\)=>setOverlay\("spotlight"\)\}/);
});
