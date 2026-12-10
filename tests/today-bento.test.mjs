import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dueToday, rhythmBars } from '../lib/today-bento.mjs';
import { emptyDayRhythm } from '../lib/day-rhythm.mjs';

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

test('Hôm nay · Nhịp 24 giờ: mỗi khung một cột, chỉ cao lên theo lời nhắc đã lưu cho hôm nay', () => {
  const r = rhythmBars(reminders, emptyDayRhythm(), at);
  assert.equal(r.bars.length, 8); assert.equal(r.total, 3); assert.equal(r.current, 'morning');
  assert.deepEqual(r.bars.map(b => b.count), [0, 0, 1, 1, 0, 1, 0, 0]);
  assert.ok(r.bars.find(b => b.id === 'morning').now && r.bars.find(b => b.id === 'morning').selected);
  assert.equal(Math.max(...r.bars.map(b => b.height)), 100); assert.equal(Math.min(...r.bars.map(b => b.height)), 40);
  // Xem thử một khung khác: khung hiện tại vẫn được đánh dấu, khung đang xem được chọn.
  const peek = rhythmBars(reminders, emptyDayRhythm(), at, 'evening');
  assert.equal(peek.selected, 'evening'); assert.ok(peek.bars.find(b => b.id === 'morning').now);
  // Không có lời nhắc: các cột bằng nhau, không đoán mốc nào.
  const flat = rhythmBars([], emptyDayRhythm(), at);
  assert.equal(flat.total, 0); assert.ok(flat.bars.every(b => b.height === 40 && b.count === 0));
});

test('Hôm nay · Trước mắt: lời nhắc hôm nay theo giờ rồi việc có ngày hôm nay hoặc đã qua; không lấy việc chưa tới ngày, đã xong hay đã cất', () => {
  const items = [
    task('t1', 'Nộp hồ sơ', { dueOn: '2026-12-03' }),
    task('t2', 'Trả sách', { dueOn: '2026-12-01' }),
    task('t3', 'Đi chợ tuần sau', { dueOn: '2026-12-09' }),
    task('t4', 'Đã xong', { dueOn: '2026-12-03', done: true }),
    task('t5', 'Đã cất', { dueOn: '2026-12-03', archivedAt: 1 }),
    task('t6', 'Không có ngày'),
  ];
  const d = dueToday(items, reminders, at, 10);
  assert.deepEqual(d.rows.map(r => r.title), ['Uống thuốc', 'Gọi chủ nhà', 'Tưới cây', 'Trả sách', 'Nộp hồ sơ']);
  assert.deepEqual(d.rows.map(r => r.badge), ['08:00', '12:30', '18:00', '1/12', 'Nay']);
  assert.equal(d.rows[0].note, 'Đã tới giờ'); assert.equal(d.rows[1].note, '');
  assert.ok(d.rows[3].late && !d.rows[4].late, 'việc đã qua ngày đứng trước');
  assert.equal(d.reminders, 3); assert.equal(d.tasks, 3, 'việc cho hôm nay gồm cả việc không có ngày như danh sách Việc');
  const short = dueToday(items, reminders, at);
  assert.equal(short.rows.length, 3); assert.equal(short.total, 5);
});

test('Hôm nay theo mẫu Ví: đầu trang Bento, ba khối mới và thanh đáy có viền cũ, các thẻ khác giữ nguyên', () => {
  const css = src('app/today-bento.css'), home = src('components/today-home.tsx'), top = src('components/today-bento.tsx'), day = src('components/day-workspace.tsx');
  for (const f of [css, top, src('lib/today-bento.mjs')]) assert.match(f, /ScreenBench/);
  for (const file of ['app/layout.tsx', 'web-pages/app-styles.ts']) assert.match(src(file), /records-genz\.css";\n\s*import "(\.\/|\.\.\/app\/)today-bento\.css";/, file);
  assert.match(css, /:is\(\.hb-now, \.hb-rhythm, \.hb-due\),\n:root \.iphone-shell \.hb-dock-wrap\.bento \.hb-dock \{ border: 1px solid var\(--hb-frame-line\); box-shadow: var\(--hb-frame-shadow\); \}/);
  assert.equal((css.match(/var\(--hb-frame-shadow\)/g) || []).length, 1, 'chỉ bốn phần mới có viền cũ');
  for (const old of ['.today-feature', '.today-daily', '.rhythm-countdown', '.morning-brief', '--tb-']) assert.ok(!css.includes(old), old);
  assert.match(css, /animation: hb-grow/); assert.match(css, /prefers-reduced-motion: no-preference/); assert.match(css, /html:not\(\[data-reduce-motion="true"\]\)/);
  assert.match(home, /className="today-home today-bold bento"/);
  assert.match(home, /intro=\{<TodayBentoTop context=\{context\}/); assert.match(home, /priority=\{null\}/);
  assert.match(top, /aria-label="Đổi gợi ý Hôm nay"/); assert.match(top, /aria-label="Chỉnh giờ sinh hoạt"/); assert.match(top, /aria-label="Xem gợi ý theo khung giờ"/);
  assert.match(top, /Hôm nay chưa có mốc nào/);
  assert.match(day, /<nav className="hb-dock-wrap bento" aria-label="Nhịp ngày">/); assert.match(day, /aria-label="Mục tiêu và nhìn lại"/);
  assert.match(day, /onCalendar=\{\(\)=>navigate\('reminders'\)\}/);
  assert.doesNotMatch(day, /className="day-navigation"/);
});
