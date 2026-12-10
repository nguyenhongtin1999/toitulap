import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { reflectFocus, storyExcerpt } from '../lib/reflect-bento.ts';

const src = path => readFileSync(new URL('../' + path, import.meta.url), 'utf8');

test('Khối Hôm nay của Ký ức: thư đến ngày mở, rồi ngày này năm xưa, rồi quyết định đến hẹn, rồi tổng kết tuần', () => {
  const none = { memories: [], letters: [], decisions: [], week: null };
  assert.equal(reflectFocus(none), null);
  assert.deepEqual(reflectFocus({ ...none, week: '2026-12-07' }), { kind: 'week', monday: '2026-12-07' });
  assert.deepEqual(reflectFocus({ ...none, decisions: ['d1', 'd2'], week: '2026-12-07' }), { kind: 'decision', item: 'd1', more: 1 });
  assert.deepEqual(reflectFocus({ ...none, memories: ['m1'], decisions: ['d1'] }), { kind: 'memory', item: 'm1', more: 0 });
  assert.deepEqual(reflectFocus({ memories: ['m1'], letters: ['l1', 'l2', 'l3'], decisions: ['d1'], week: '2026-12-07' }), { kind: 'letter', item: 'l1', more: 2 });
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
  assert.match(page, /alt="" aria-hidden="true"/, 'ảnh minh hoạ không đọc thành tiếng');
  assert.doesNotMatch(page, /className="reflect-hero"|commit-tabs records-tabs/, 'khối đầu trang và hàng tab cũ đã thay');
  // Tiêu đề chữ có chân kiểu Calm cho tên nhóm, ký ức và năm.
  assert.match(css, /--rx-serif: ui-serif/); for (const sel of ['.rx-head h2', '.rx-note-title', '.rx-memory-body strong', '.rx-year']) assert.match(css, new RegExp(sel.replace(/[.]/g, '\\.') + ' \\{[^}]*font-family: var\\(--rx-serif\\)'), sel);
  // Ảnh ký ức vẫn chỉ hiện ở chế độ tài khoản.
  assert.match(page, /m\.data\.photos\[0\] && canPhoto \? <img src=\{photoUrl/);
  assert.ok(page.indexOf('<nav className="rx-dock-wrap') > page.indexOf('<LifeSyncCard'), 'thanh đáy nằm cuối trang');
  assert.match(css, /prefers-reduced-motion: no-preference/); assert.match(css, /html:not\(\[data-reduce-motion="true"\]\)/);
});
