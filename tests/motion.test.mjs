import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { SPRINGS, css, springAt, springLinear } from '../scripts/motion-springs.mjs';
import { balanceRanges, balanceSeries, sparkPath } from '../lib/wallet-widget.ts';
import { agendaNowY } from '../lib/day-blocks.ts';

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

test('Thẻ số dư (Live Balance Card): đường dự tính chỉ dựa trên số dư và lịch thu chi đã nhập', () => {
  assert.deepEqual(balanceRanges('2026-12-04', null).map(r => r.label), ['7 ngày', '14 ngày', '30 ngày']);
  assert.deepEqual(balanceRanges('2026-12-04', '2026-12-31').at(-1), { id: 'end', label: 'Cả kỳ', days: 27 });
  assert.equal(balanceRanges('2026-12-04', '2026-12-04').length, 3);
  const projection = [{ day: '2026-12-10', balance: 7_000_000 }, { day: '2026-12-06', balance: 9_000_000 }, { day: '2026-12-25', balance: 12_000_000 }];
  const week = balanceSeries(10_000_000, projection, '2026-12-04', 7);
  assert.equal(week.points.length, 8); assert.equal(week.points[0].value, 10_000_000);
  assert.equal(week.points[2].value, 9_000_000); assert.equal(week.end, '2026-12-11');
  assert.equal(week.last, 7_000_000); assert.equal(week.diff, -3_000_000); assert.equal(week.percent, -30); assert.equal(week.moves, true);
  const month = balanceSeries(10_000_000, projection, '2026-12-04', 30);
  assert.equal(month.last, 12_000_000); assert.equal(month.percent, 20);
  // Không có khoản nào trong khoảng xem: đường phẳng, không bày phần trăm thay đổi.
  const flat = balanceSeries(10_000_000, [], '2026-12-04', 7);
  assert.equal(flat.moves, false); assert.ok(flat.points.every(p => p.value === 10_000_000));
  assert.equal(balanceSeries(0, projection, '2026-12-04', 7).percent, null);
  const path = sparkPath(week.points.map(p => p.value), 280, 64);
  assert.match(path.line, /^M0\.0,/); assert.match(path.area, / Z$/); assert.equal(path.tip.x, 280);
  assert.ok(path.tip.y > 32, 'số dư giảm thì đầu đường nằm thấp');
  assert.equal(sparkPath([5, 5, 5], 280, 64).tip.y, 32);
});

test('Lịch trong ngày (Day Agenda): đường bây giờ đi theo giờ thật, kể cả khi một khung đang mở rộng', () => {
  const spans = [{ start: '08:00', end: '09:00' }, { start: '10:00', end: null }, { start: '13:00', end: '14:00' }];
  const even = [46, 46, 46];
  assert.equal(agendaNowY(spans, even, 8 * 60 + 30), 23);
  assert.equal(agendaNowY(spans, even, 10 * 60 + 15), 52 + 23);
  assert.ok(agendaNowY(spans, even, 9 * 60 + 30) > 46 && agendaNowY(spans, even, 9 * 60 + 30) < 52);
  assert.ok(agendaNowY(spans, even, 7 * 60) <= 0);
  assert.equal(agendaNowY(spans, even, 23 * 60), 46 * 3 + 6 * 2 + 4);
  // Khung thứ hai mở rộng 82, các khung khác co 28: đường vẫn ở giữa khung đang diễn ra.
  assert.equal(agendaNowY(spans, [28, 82, 28], 10 * 60 + 15), 34 + 41);
  assert.equal(agendaNowY([], [], 600), 0);

  const plan = src('components/motion-widgets-plan.tsx'), css = src('app/motion-widgets.css');
  assert.match(plan, /MIT, © 2026 Feiyu \(Alan\) Chang/);
  for (const name of ['LiveBalanceWidget', 'DayAgendaWidget']) assert.match(plan, new RegExp(`export function ${name}\\(`), name);
  assert.match(plan, /const NORMAL = 46, OPEN = 82, SQUEEZED = 28;/);
  for (const spring of ['flip', 'pill', 'agenda']) assert.match(css, new RegExp(`var\\(--mo-${spring},ease\\)`), spring);
  assert.match(css, /\.mw-balance\[data-flipped\] \.mw-balance-inner\{transform:rotateY\(180deg\)\}/);
  assert.match(css, /animation:mw-draw \.7s ease-out/);
  // Ví: chưa có số dư vẫn mời nhập như cũ; đã có thì thẻ số dư lấy đúng số liệu và vẫn mở được ô sửa.
  const wallet = src('components/wallet-workspace.tsx');
  assert.match(wallet, /\{s\.budget\.balance===null\?<><div className="wallet-genz-balance-paper">/);
  assert.match(wallet, /<LiveBalanceWidget balance=\{s\.budget\.balance\} hidden=\{privateAmounts\} format=\{money\} today=\{today\} end=\{f\.end\|\|null\} projection=\{s\.projection\} onToggleHidden=\{\(\)=>setPrivateAmounts\(!privateAmounts\)\} onEdit=\{\(\)=>edit\('balance'\)\}/);
  // Hôm nay: một chạm vẫn đánh dấu xong qua blockToggle, vẫn mở được trình xếp khung giờ.
  const blocks = src('components/day-blocks.tsx');
  assert.match(blocks, /<DayAgendaWidget today=\{today\} now=\{now\}/);
  assert.match(blocks, /onToggle=\{id => \{ const row = rows\.find\(r => r\.id === id\); if \(row\) toggle\(row\); \}\} onOpenPlanner=\{\(\) => setOpen\(today\)\}/);
  assert.match(css, /\.mw-agenda-block\[data-past\]\{opacity:\.55\}/);
  // Giảm chuyển động (hệ thống hoặc tuỳ chọn trong app): lật, trượt và giãn khung đổi ngay.
  for (const gate of ['@media (prefers-reduced-motion: reduce){.mw-balance-inner,.mw-range-pill,.mw-agenda-block', 'html[data-reduce-motion="true"] :is(.mw-balance-inner,.mw-range-pill,.mw-agenda-block']) assert.ok(css.includes(gate), gate);
});
