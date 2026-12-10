import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { habitWeek, recentDays } from '../lib/habit-bento.ts';
import { stampCard } from '../lib/card-stacks.ts';

const src = path => readFileSync(new URL('../' + path, import.meta.url), 'utf8');
const view = (days, weeklyTarget = null, weekDone = 0) => ({ dates: new Set(days), doneToday: days.includes('2026-12-03'), weekDone, habit: { weeklyTarget } });

test('Thói quen · đầu trang và 30 ngày: chỉ tính ngày đã đánh dấu; mục tiêu tuần không đặt thì tính mỗi ngày', () => {
  const read = view(['2026-12-01', '2026-12-02', '2026-12-03'], null, 3), walk = view(['2026-12-01', '2026-12-02'], 4, 2);
  assert.deepEqual(habitWeek([read, walk]), { count: 2, done: 5, target: 11, today: 1 });
  const days = recentDays([read, walk], '2026-12-03');
  assert.equal(days.length, 30); assert.equal(days[0].day, '2026-11-04'); assert.equal(days.at(-1).day, '2026-12-03'); assert.ok(days.at(-1).today);
  assert.deepEqual(days.slice(-3).map(d => d.level), ['all', 'all', 'some']);
  assert.ok(days.slice(0, -3).every(d => d.level === 'none'));
  assert.ok(recentDays([], '2026-12-03').every(d => d.level === 'none'), 'chưa có thói quen thì không tô ngày nào');
});

test('Thói quen · chặng 8 ngày: ngày đã làm tô đậm, hôm nay chưa làm là ô viền đứt, đủ 8 ngày là trọn chặng', () => {
  const walk = stampCard(new Set(['2026-12-01', '2026-12-02']), '2026-12-03');
  assert.deepEqual(walk.slots.map(s => [s.stamped, s.today]).slice(0, 4), [[true, false], [true, false], [false, true], [false, false]]);
  const days = Array.from({ length: 8 }, (_, i) => `2026-11-${String(26 + i).padStart(2, '0')}`).map(d => d > '2026-11-30' ? `2026-12-0${Number(d.slice(8)) - 30}` : d);
  const read = stampCard(new Set(days), '2026-12-03');
  assert.equal(read.full, true); assert.equal(read.chapter, 1); assert.ok(read.slots.at(-1).today && read.slots.at(-1).stamped);
});

test('Thói quen theo mẫu Bento Sống: đầu trang, khối hôm nay, thẻ màu, 30 ngày, thanh đáy; hộp thoại và chi tiết giữ nguyên', () => {
  const css = src('app/habit-bento.css'), page = src('components/habit-workspace.tsx');
  for (const f of [css, page, src('lib/habit-bento.ts')]) assert.match(f, /ScreenBench/);
  for (const file of ['app/layout.tsx', 'web-pages/app-styles.ts']) assert.match(src(file), /habits\.css";\n\s*import "(\.\/|\.\.\/app\/)habit-bento\.css";/, file);
  for (const part of ['aria-label="Thêm thói quen"', 'Đánh dấu xong', "'Đã xong' : 'Chưa làm'", '30 ngày gần đây', 'className="hx-dock-wrap bento" aria-label="Phần"', 'className="hx-stage"']) assert.ok(page.includes(part), part);
  assert.match(page, /onClick=\{\(\) => toggle\(nextUp, today\)\}/, 'Đánh dấu xong ghi đúng thói quen kế tiếp của hôm nay');
  assert.match(page, /const stamp = stampCard\(view\.dates, today\);/); assert.match(page, /onStamp=\{\(\) => onToggle\(today\)\}/);
  assert.doesNotMatch(page, /role="tablist" aria-label="Phần"/, 'thanh đáy thay hàng tab ở đầu trang');
  assert.match(css, /prefers-reduced-motion: reduce/); assert.match(css, /html\[data-reduce-motion="true"\]/);
  for (const old of ['.habits-today', '.habit-row', '.habits-sheet', '.life-card']) assert.ok(!css.includes(old), old);
});
