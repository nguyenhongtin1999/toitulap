import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { letterJourney, reflectFocus, storyExcerpt, weekRhythm } from '../lib/reflect-bento.ts';

const src = path => readFileSync(new URL('../' + path, import.meta.url), 'utf8');

test('Khối đầu trang theo nhóm: Ký ức (thư đến ngày mở, rồi ngày này năm xưa), Bài học (quyết định đến hẹn, rồi tổng kết tuần), Nhìn lại không có', () => {
  const none = { memories: [], letters: [], decisions: [], week: null };
  const all = { memories: ['m1'], letters: ['l1', 'l2', 'l3'], decisions: ['d1', 'd2'], week: '2026-12-07' };
  assert.equal(reflectFocus(none, 'keep'), null); assert.equal(reflectFocus(none, 'learn'), null);
  assert.deepEqual(reflectFocus(all, 'keep'), { kind: 'letter', item: 'l1', more: 2 });
  assert.deepEqual(reflectFocus({ ...all, letters: [] }, 'keep'), { kind: 'memory', item: 'm1', more: 0 });
  assert.equal(reflectFocus({ ...none, decisions: ['d1'], week: '2026-12-07' }, 'keep'), null, 'Ký ức không kéo việc của Bài học lên');
  assert.deepEqual(reflectFocus(all, 'learn'), { kind: 'decision', item: 'd1', more: 1 });
  assert.deepEqual(reflectFocus({ ...all, decisions: [] }, 'learn'), { kind: 'week', monday: '2026-12-07' });
  assert.equal(reflectFocus(all, 'review'), null);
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

test('Đoạn trích câu chuyện gộp khoảng trắng và cắt ở ranh giới từ', () => {
  assert.equal(storyExcerpt('  Ngắn   gọn \n thôi '), 'Ngắn gọn thôi');
  const long = 'Lần đầu tự nấu Tết xa nhà, mình gọi video cho mẹ để hỏi cách gói bánh chưng, cuối cùng bánh méo nhưng ngon.';
  const cut = storyExcerpt(long, 60);
  assert.ok(cut.endsWith('…') && cut.length <= 61, cut);
  assert.ok(long.startsWith(cut.slice(0, -1)), 'cắt từ đầu câu chuyện');
  assert.ok(!/[ ,]…$/.test(cut), 'không để dấu phẩy hay khoảng trắng trước dấu ba chấm');
});

test('Ký ức & bài học theo Color Bento và Calm: đầu trang, khối Hôm nay có ảnh, ô phần có ảnh, thẻ ký ức, thanh đáy', () => {
  const css = src('app/reflect-bento.css'), page = src('components/reflect-workspace.tsx');
  for (const f of [css, page, src('lib/reflect-bento.ts')]) assert.match(f, /ScreenBench/);
  assert.match(css, /MIT, Copyright \(c\) 2026 ScreenBench/); assert.doesNotMatch(css, /border: 1px solid/, 'Color Bento và Calm không viền');
  assert.match(src('THIRD_PARTY_NOTICES.md'), /app\/reflect-bento\.css/);
  for (const file of ['app/layout.tsx', 'web-pages/app-styles.ts']) assert.match(src(file), /growth-bento\.css";\n\s*import "(\.\/|\.\.\/app\/)reflect-bento\.css";/, file);
  for (const part of ['className="rx-head bento"', 'className="rx-hero bento"', 'className="rx-hero-art"', 'className="rx-note"', 'className="rx-tiles bento" role="tablist" aria-label="Phần"', 'aria-selected={tab === id}', 'className="rx-memories"', 'className="rx-list"', 'className="rx-dock-wrap bento" aria-label="Nhóm"', '<MonthRitualPanel', '<YearPanel', '<MemoryModes', '<MemoryInterviewPanel', '<DecisionTopicStats']) assert.ok(page.includes(part), part);
  for (const name of ['memory', 'letter', 'decision', 'week', 'month', 'year']) { assert.ok(page.includes(`'/reflect-art/${name}-v1.webp'`), name); assert.ok(existsSync(new URL(`../public/reflect-art/${name}-v1.webp`, import.meta.url)), name); }
  for (const tag of ['childhood', 'family', 'school', 'friends', 'love', 'homeland', 'milestone', 'other']) { assert.ok(page.includes(`'/reflect-art/tag-${tag}-v1.webp'`), tag); assert.ok(existsSync(new URL(`../public/reflect-art/tag-${tag}-v1.webp`, import.meta.url)), tag); }
  for (const part of ['className="rx-envelopes"', 'className="rx-journey" role="img"', 'className="rx-rhythm"', 'aria-label="Tổng kết 8 tuần gần nhất"', "group === 'review' ? null", '<div className="rx-section bento"><MonthRitualPanel', '<div className="rx-section bento"><YearPanel']) assert.ok(page.includes(part), part);
  assert.match(page, /alt="" aria-hidden="true"/, 'ảnh minh hoạ không đọc thành tiếng');
  assert.doesNotMatch(page, /className="reflect-hero"|commit-tabs records-tabs/, 'khối đầu trang và hàng tab cũ đã thay');
  // Tiêu đề chữ có chân kiểu Calm cho tên nhóm, ký ức và năm.
  assert.match(css, /--rx-serif: ui-serif/); for (const sel of ['.rx-head h2', '.rx-note-title', '.rx-memory-body strong', '.rx-year']) assert.match(css, new RegExp(sel.replace(/[.]/g, '\\.') + ' \\{[^}]*font-family: var\\(--rx-serif\\)'), sel);
  // Ảnh ký ức vẫn chỉ hiện ở chế độ tài khoản.
  assert.match(page, /m\.data\.photos\[0\] && canPhoto \? <img className="rx-memory-photo" src=\{photoUrl/);
  assert.ok(page.indexOf('<nav className="rx-dock-wrap') > page.indexOf('<LifeSyncCard'), 'thanh đáy nằm cuối trang');
  assert.match(css, /prefers-reduced-motion: no-preference/); assert.match(css, /html:not\(\[data-reduce-motion="true"\]\)/);
});
