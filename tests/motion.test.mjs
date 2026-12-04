import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { SPRINGS, css, springAt, springLinear } from '../scripts/motion-springs.mjs';

const src = path => readFileSync(new URL('../' + path, import.meta.url), 'utf8');

test('Lò xo kiểu SwiftUI theo thông số Motionary: tệp CSS sinh ra khớp bộ sinh, đường cong đi từ 0 tới 1', () => {
  assert.equal(src('app/motion-springs.css'), css(), 'chạy lại: node scripts/motion-springs.mjs');
  // spring(response, damping) có độ cứng (2π/response)²: damping < 1 thì vượt quá đích rồi về.
  assert.ok(springAt(0.2, 0.35, 0.6) > 1 && Math.abs(springAt(1, 0.35, 0.6) - 1) < 0.001);
  assert.equal(springAt(0, 0.5, 0.8), 0);
  for (const [name, r, z] of SPRINGS) {
    const { duration, linear } = springLinear(r, z), v = linear.slice(7, -1).split(', ').map(Number);
    assert.ok(duration >= 300 && duration <= 900, name);
    assert.equal(v[0], 0, name); assert.equal(v.at(-1), 1, name);
    assert.ok(Math.max(...v) < 1.2, name);
    assert.match(src('app/motion-springs.css'), new RegExp(`--mo-${name}: linear\\(`), name);
  }
});

test('Chuyển động chỉ chạy khi không bật giảm chuyển động, có ghi công MIT và được nạp ở cả hai bản', () => {
  const motion = src('app/motion.css');
  assert.match(motion, /MIT License, Copyright \(c\) 2026 Feiyu \(Alan\) Chang/);
  assert.match(src('app/motion-springs.css'), /MIT License, Copyright \(c\) 2026 Feiyu \(Alan\) Chang/);
  const body = motion.slice(motion.indexOf('@media (prefers-reduced-motion: no-preference) {'), motion.indexOf('@keyframes'));
  assert.ok(body.length > 1000);
  // Mọi quy tắc có animation hoặc transition trong khối đều đi qua cổng tuỳ chọn giảm chuyển động của app.
  for (const rule of body.split('}').filter(r => /animation:|transition:/.test(r))) assert.match(rule, /html:not\(\[data-reduce-motion="true"\]\)/, rule.trim().slice(0, 80));
  for (const name of ['mo-rise', 'mo-toast-in', 'mo-sheet-in', 'mo-fill', 'mo-stamp', 'mo-wash', 'mo-squash', 'mo-ink', 'mo-bloom', 'mo-shake', 'mo-digits']) assert.match(motion, new RegExp(`@keyframes ${name} `), name);
  // Hiệu ứng tích chỉ chạy ngay sau khi chạm.
  for (const sel of ['.fix-steps button[aria-pressed="true"][data-motion-tap]', '.fix-sheet .life-actions .life-primary[aria-pressed="true"][data-motion-tap]']) assert.ok(motion.includes(sel), sel);
  const layout = src('app/layout.tsx'), guest = src('web-pages/app-styles.ts');
  assert.match(layout, /import '\.\/motion-springs\.css';\nimport '\.\/motion\.css';/);
  assert.match(guest, /import "\.\.\/app\/motion-springs\.css";\nimport "\.\.\/app\/motion\.css";\n$/);
  assert.ok(layout.indexOf('motion.css') > layout.lastIndexOf('privacy-information.css'));
  assert.match(src('app/page.tsx'), /<MotionTouch \/>/);
  assert.match(src('components/motion-touch.tsx'), /setTimeout\(\(\) => el\.removeAttribute\('data-motion-tap'\), 1000\)/);
  assert.match(src('components/fix-tools-panels.tsx'), /<strong key=\{result\.headline\} className="fix-tool-headline">/);
});

test('Widget Motionary đợt 1: ly nước, vòng thói quen, hoa thở, mặt đồng hồ tập trung gắn đúng chỗ', () => {
  const widgets = src('components/motion-widgets.tsx'), css = src('app/motion-widgets.css');
  for (const name of ['WaterGlassWidget', 'HabitRingWidget', 'BreathFlowerWidget', 'FocusDialWidget']) assert.match(widgets, new RegExp(`export function ${name}\\(`), name);
  assert.match(widgets, /MIT, © 2026 Feiyu \(Alan\) Chang/); assert.match(css, /Copyright \(c\) 2026 Feiyu \(Alan\) Chang/);
  // Thông số chuyển động của bản gốc.
  assert.match(widgets, /useSpring\(Math\.min\(ml \/ capacity, 1\), 0\.6, 0\.6, 300\)/);
  assert.match(widgets, /useSpring\(ratio, 0\.9, 0\.85\)/);
  assert.match(widgets, /rotate\(\$\{\(calm \? 0 : 120 \* amount\) - 90\}deg\)/);
  assert.match(widgets, /for \(let i = 0; i < 60; i\+\+\)/);
  // Dữ liệu vẫn đi qua sổ cũ: thêm nước gọi water.add, thói quen giữ nút tích cũ, thở vẫn ghi phiên, Focus giữ nhãn trợ năng.
  const wellness = src('components/wellness-panel.tsx');
  assert.match(wellness, /<WaterGlassWidget ml=\{todayMl\} goal=\{water\.goal\} disabled=\{!water\.ready\} onAdd=\{drink\} \/>/);
  assert.match(wellness, /const drink = \(amount: number\) => \{ const ok = !!water\.add\(today, amount\);/);
  assert.match(wellness, /<WaterGlassWidget ml=\{todayMl\} goal=\{week\.goal\}/);
  const today = src('components/today-life-cards.tsx');
  assert.match(today, /<HabitRingWidget done=\{done\} total=\{habitList\.length\} best=\{Math\.max\(0, \.\.\.habitList\.map\(view => view\.streak\)\)\} onOpen=\{onOpenHabits\} \/>/);
  assert.match(today, /className="today-daily-check" aria-pressed=\{view\.doneToday\}/);
  assert.match(src('components/quick-breath.tsx'), /<BreathFlowerWidget startedAt=\{startedAt\} seconds=\{QUICK_BREATH_SECONDS\} onStop=\{stop\} \/>/);
  assert.match(src('components/focus-workspace.tsx'), /<FocusDialWidget seconds=\{c\.seconds\} duration=\{s\.duration\} running=\{c\.running\} ariaLabel=\{`Còn \$\{time\(c\.seconds\)\}\. \$\{FOCUS_STATES\[s\.state\]\}`\}/);
  // Vòng lặp vẽ chỉ chạy khi widget đang thấy, và tắt khi giảm chuyển động.
  assert.match(widgets, /new IntersectionObserver/); assert.match(widgets, /prefers-reduced-motion: reduce/);
  assert.match(css, /@media \(prefers-reduced-motion: no-preference\)/);
  assert.match(src('app/layout.tsx'), /import '\.\/motion-widgets\.css';/); assert.match(src('web-pages/app-styles.ts'), /import "\.\.\/app\/motion-widgets\.css";/);
});
