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
