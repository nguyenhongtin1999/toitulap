import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { SPRINGS, css, springAt, springLinear } from '../scripts/motion-springs.mjs';
import { balanceRanges, balanceSeries, forecastBars, shortMoney, sparkPath } from '../lib/wallet-widget.ts';
import { agendaNowY } from '../lib/day-blocks.ts';
import { bentoLayout, notifyStackLayout, stampCard, stampSeed, walletStackLayout } from '../lib/card-stacks.ts';

const src = path => readFileSync(new URL('../' + path, import.meta.url), 'utf8');

test('Lò xo kiểu SwiftUI theo thông số Motionary: tệp CSS sinh ra khớp bộ sinh, đường cong đi từ 0 tới 1', () => {
  assert.equal(src('app/motion-springs.css'), css(), 'chạy lại: node scripts/motion-springs.mjs');
  // spring(response, damping) có độ cứng (2π/response)²: damping < 1 thì vượt quá đích rồi về.
  assert.ok(springAt(0.2, 0.35, 0.6) > 1 && Math.abs(springAt(1, 0.35, 0.6) - 1) < 0.001);
  assert.equal(springAt(0, 0.5, 0.8), 0);
  for (const [name, r, z] of SPRINGS) {
    const { duration, linear } = springLinear(r, z), v = linear.slice(7, -1).split(', ').map(Number);
    assert.ok(duration >= 300 && duration <= 1000, name);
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
  // Ví (Bento Sống): thẻ số dư Motionary được thay bằng khối số dư + cột dự tính theo mẫu đã duyệt; widget vẫn còn để dùng nơi khác.
  // Hôm nay: một chạm vẫn đánh dấu xong qua blockToggle, vẫn mở được trình xếp khung giờ.
  const blocks = src('components/day-blocks.tsx');
  assert.match(blocks, /<DayAgendaWidget today=\{today\} now=\{now\}/);
  assert.match(blocks, /onToggle=\{id => \{ const row = rows\.find\(r => r\.id === id\); if \(row\) toggle\(row\); \}\} onOpenPlanner=\{\(\) => setOpen\(today\)\}/);
  assert.match(css, /\.mw-agenda-block\[data-past\]\{opacity:\.55\}/);
  // Giảm chuyển động (hệ thống hoặc tuỳ chọn trong app): lật, trượt và giãn khung đổi ngay.
  for (const gate of ['@media (prefers-reduced-motion: reduce){.mw-balance-inner,.mw-range-pill,.mw-agenda-block', 'html[data-reduce-motion="true"] :is(.mw-balance-inner,.mw-range-pill,.mw-agenda-block']) assert.ok(css.includes(gate), gate);
});

test('Chồng thẻ Ví và chồng thông báo: vị trí đúng thông số Motionary', () => {
  const fan = walletStackLayout(3, null);
  assert.deepEqual(fan.slots.map(x => x.y), [0, 46, 92]); assert.equal(fan.height, 92 + 168);
  assert.deepEqual(fan.slots.map(x => x.z), [1, 2, 3]);
  const pick = walletStackLayout(3, 1);
  assert.deepEqual(pick.slots[1], { y: 0, scale: 1, z: 4, covered: false });
  assert.deepEqual([pick.slots[0].y, pick.slots[2].y], [178, 188]);
  assert.deepEqual([pick.slots[0].scale, pick.slots[2].scale], [0.9, 0.93]);
  assert.equal(pick.height, 178 + 10 + 46);
  assert.deepEqual(walletStackLayout(4, 0).slots.slice(1).map(x => x.scale), [0.9, 0.93, 0.96]);
  assert.equal(walletStackLayout(3, 7).height, fan.height, 'chọn ngoài phạm vi thì coi như xoè');

  const shut = notifyStackLayout(4, false);
  assert.deepEqual(shut.slots.map(x => x.y), [0, 12, 24, 24]);
  assert.deepEqual(shut.slots.map(x => x.scale), [1, 0.95, 0.9, 0.9]);
  assert.deepEqual(shut.slots.map(x => x.hidden), [false, false, false, true]);
  assert.equal(shut.height, 64 + 24);
  const open = notifyStackLayout(4, true);
  assert.deepEqual(open.slots.map(x => x.y), [0, 70, 140, 210]); assert.equal(open.height, 4 * 70 - 6);
  assert.equal(notifyStackLayout(2, false).height, 64 + 12);
});

test('Thẻ đóng dấu: mỗi ngày trong chuỗi một dấu, đủ 8 là trọn chặng', () => {
  const days = (end, n) => new Set(Array.from({ length: n }, (_, i) => { const d = new Date(end + 'T00:00:00Z'); d.setUTCDate(d.getUTCDate() - i); return d.toISOString().slice(0, 10); }));
  const today = '2026-12-05';
  const empty = stampCard(new Set(), today);
  assert.equal(empty.filled, 0); assert.equal(empty.next, 0); assert.equal(empty.slots[0].day, today); assert.equal(empty.slots[0].today, true);
  // Hôm nay chưa làm, chuỗi 3 ngày đến hôm qua: 3 dấu, ô thứ 4 là hôm nay.
  const three = stampCard(days('2026-12-04', 3), today);
  assert.equal(three.filled, 3); assert.equal(three.next, 3); assert.equal(three.slots[0].day, '2026-12-02'); assert.equal(three.slots[3].day, today);
  assert.deepEqual(three.slots.map(x => x.stamped), [true, true, true, false, false, false, false, false]);
  // Làm cả hôm nay: 4 dấu, không còn ô để đóng hôm nay.
  const four = stampCard(days(today, 4), today);
  assert.equal(four.filled, 4); assert.equal(four.next, -1); assert.equal(four.slots[3].today, true);
  const full = stampCard(days(today, 8), today);
  assert.equal(full.full, true); assert.equal(full.fresh, false); assert.equal(full.chapter, 1); assert.equal(full.filled, 8);
  // Đủ chặng đến hôm qua, hôm nay chưa làm: mặt trước là chặng mới, hôm nay là ô đầu.
  const fresh = stampCard(days('2026-12-04', 8), today);
  assert.equal(fresh.fresh, true); assert.equal(fresh.filled, 0); assert.equal(fresh.next, 0); assert.equal(fresh.slots[0].day, today);
  const nine = stampCard(days(today, 9), today);
  assert.equal(nine.chapter, 2); assert.equal(nine.filled, 1); assert.equal(nine.full, false);
  // Đứt chuỗi thì về 0.
  assert.equal(stampCard(days('2026-12-02', 5), today).filled, 0);
  const a = stampSeed('2026-12-05'), b = stampSeed('2026-12-05');
  assert.deepEqual(a, b); assert.ok(Math.abs(a.tilt) <= 12); assert.equal(a.specks.length, 7);
  assert.ok(a.specks.every(p => { const r = Math.hypot(p.x, p.y); return r >= 20.5 && r <= 29.5; }), 'giọt mực văng 3–11 khỏi vành dấu');
  assert.notDeepEqual(stampSeed('2026-12-06').tilt, a.tilt);
});

test('Đợt 3: thẻ lật, chồng thẻ Ví, chồng thông báo và thẻ đóng dấu được nối đúng chỗ', () => {
  const cards = src('components/motion-cards.tsx'), css = src('app/motion-cards.css');
  assert.match(cards, /MIT, © 2026 Feiyu \(Alan\) Chang/); assert.match(css, /Copyright \(c\) 2026 Feiyu \(Alan\) Chang/);
  for (const name of ['FlipCard', 'WalletStackWidget', 'NotifyStack', 'StampCardWidget']) assert.match(cards, new RegExp(`export function ${name}\\(`), name);
  for (const spring of ['cardflip', 'wallet', 'notify', 'reward']) assert.match(css, new RegExp(`var\\(--mo-${spring}-dur,`), spring);
  assert.match(css, /calc\(var\(--i,0\) \* 35ms\)/, 'chồng thẻ Ví lệch nhau 35 ms');
  assert.match(cards, /\['--d' as string\]: `\$\{order \* 40\}ms`/, 'chồng thông báo lệch nhau 40 ms, thu lại theo thứ tự ngược');
  assert.match(css, /@keyframes mc-slam\{from\{opacity:0;transform:rotate\(var\(--tilt,0deg\)\) scale\(2\.4\)\}\}/);
  assert.match(css, /\.mc-stamp-mark\[data-fresh\]\{animation:mc-slam \.16s/);
  for (const gate of ['@media (prefers-reduced-motion: reduce){:root .mc-flip .mc-flip-inner', 'html[data-reduce-motion="true"] :is(.mc-flip .mc-flip-inner']) assert.ok(css.includes(gate), gate);
  assert.match(src('app/layout.tsx'), /import '\.\/motion-widgets\.css';\nimport '\.\/motion-cards\.css';/);
  assert.match(src('web-pages/app-styles.ts'), /import "\.\.\/app\/motion-widgets\.css";\nimport "\.\.\/app\/motion-cards\.css";/);
  // Thẻ ghi nhớ: lật bằng chạm thẻ hoặc nút, chấm điểm xong thì thẻ mới mở ở mặt trước.
  const growth = src('components/growth-workspace.tsx');
  assert.match(growth, /<FlipCard key=\{`\$\{card\.id\}:\$\{review\.done\}`\} turns=\{review\.turns\}/);
  assert.match(growth, /setReview\(\{ \.\.\.review, turns: 0, done: review\.done \+ 1 \}\)/);
  assert.doesNotMatch(growth, /review\.flipped/);
  // Ví: ba thẻ cũ thành chồng thẻ, mỗi thẻ vẫn mở đúng công cụ.
  const wallet = src('components/wallet-workspace.tsx');
  assert.match(wallet, /<WalletStackWidget cards=\{stackCards\} selected=\{stack>=0\?stack:null\}/);
  for (const tool of ['budget', 'fund', 'small']) assert.match(wallet, new RegExp(`onOpen:\\(\\)=>open\\('${tool}'\\)`), tool);
  // Hôm nay: việc hẹn làm tiếp vẫn mở và dời được, nhiều việc thì xếp chồng.
  const today = src('components/fixes-today.tsx');
  assert.match(today, /<NotifyStack items=\{items\} expanded=\{expanded\}/);
  assert.match(today, /onOpen: \(\) => onOpen\('fixes', 'fix:' \+ row\.fix\.ref\)/);
  assert.match(today, /onSnooze: \(\) => snooze\(i\)/);
  // Thói quen: chạm thẻ đóng dấu là đánh dấu hôm nay, như nút tròn.
  const habit = src('components/habit-workspace.tsx');
  assert.match(habit, /const stamp = stampCard\(view\.dates, today\);/);
  assert.match(habit, /onStamp=\{\(\) => onToggle\(today\)\}/);
});

test('Lưới bento: hai cột, ô lẻ trải ngang; chọn một ô thì ô đó lớn lên, ô khác thành dải giữ thứ tự', () => {
  const grid = bentoLayout(4, null, 350, 240);
  assert.deepEqual(grid.frames.map(f => [f.x, f.y, f.w, f.h]), [[0, 0, 170, 112], [180, 0, 170, 112], [0, 122, 170, 112], [180, 122, 170, 112]]);
  assert.equal(grid.height, 234);
  const three = bentoLayout(3, null, 350, 240);
  assert.deepEqual(three.frames[2], { x: 0, y: 122, w: 350, h: 112 }, 'ô lẻ cuối trải hết bề ngang');
  const pick = bentoLayout(4, 2, 350, 240);
  assert.deepEqual(pick.frames[2], { x: 0, y: 0, w: 350, h: 240 });
  assert.deepEqual([0, 1, 3].map(i => [pick.frames[i].x, pick.frames[i].y, pick.frames[i].h]), [[0, 250, 62], [120, 250, 62], [240, 250, 62]]);
  assert.equal(pick.frames[0].w, 110); assert.equal(pick.height, 240 + 10 + 62);
  const two = bentoLayout(2, 1, 350, 200);
  assert.deepEqual(two.frames[0], { x: 0, y: 210, w: 350, h: 62 }); assert.equal(two.height, 272);
});

test('Lưới bento nhiều ô (9 góc sống của Xem nhanh): dải ô nhỏ xuống hàng, mỗi hàng tối đa 4 ô', () => {
  const grid = bentoLayout(9, null, 378, 0, 10, 120);
  assert.equal(grid.height, 5 * 130 - 10);
  assert.deepEqual(grid.frames[8], { x: 0, y: 520, w: 378, h: 120 }, 'ô thứ chín trải hết bề ngang');
  const pick = bentoLayout(9, 4, 378, 300);
  assert.deepEqual(pick.frames[4], { x: 0, y: 0, w: 378, h: 300 });
  const rest = [0, 1, 2, 3, 5, 6, 7, 8].map(i => pick.frames[i]);
  assert.deepEqual(rest.map(f => [f.x, f.y]), [[0, 310], [97, 310], [194, 310], [291, 310], [0, 382], [97, 382], [194, 382], [291, 382]]);
  assert.ok(rest.every(f => f.w === 87 && f.h === 62), 'ô nhỏ đủ rộng để chạm');
  assert.equal(pick.height, 300 + 10 + 62 * 2 + 10);
  // Bốn ô trở xuống vẫn nằm một hàng như các góc Hôm nay.
  assert.deepEqual(bentoLayout(5, 0, 350, 240).frames.slice(1).map(f => f.y), [250, 250, 250, 250]);
});

test('Đợt 4: Gỡ rối thành thẻ accordion, các góc Hôm nay thành lưới bento', () => {
  const ex = src('components/motion-expand.tsx'), css = src('app/motion-expand.css');
  assert.match(ex, /MIT, © 2026 Feiyu \(Alan\) Chang/); assert.match(css, /Copyright \(c\) 2026 Feiyu \(Alan\) Chang/);
  for (const name of ['AccordionCard', 'StepBars', 'TodayTileCard', 'BentoToday']) assert.match(ex, new RegExp(`export function ${name}\\(`), name);
  assert.match(ex, /inert=\{!open\}/, 'phần chi tiết đang thu không nhận chạm và không đọc');
  assert.match(css, /\.mx-acc\[data-recede\]\{transform:scale\(\.97\);opacity:\.6\}/);
  assert.match(css, /grid-template-rows var\(--mo-accordion-dur,\.65s\) var\(--mo-accordion,ease\)/);
  assert.match(css, /\.mx-tile\[data-state="hero"\] \.mx-tile-glyph\{transform:scale\(1\.4\)/);
  assert.match(css, /animation:mx-rise \.3s ease-out \.15s backwards/);
  for (const gate of ['@media (prefers-reduced-motion: reduce){.mx-acc,.mx-acc-panel', 'html[data-reduce-motion="true"] :is(.mx-acc,.mx-acc-panel']) assert.ok(css.includes(gate), gate);
  assert.match(src('app/layout.tsx'), /import '\.\/motion-cards\.css';\nimport '\.\/motion-expand\.css';/);
  assert.match(src('web-pages/app-styles.ts'), /import "\.\.\/app\/motion-cards\.css";\nimport "\.\.\/app\/motion-expand\.css";/);
  // Gỡ rối: chạm để xem trước, nút trong thẻ mới mở bài; công cụ và phiếu mở thẳng đúng tab.
  const fixes = src('components/fixes-workspace.tsx');
  assert.match(fixes, /<AccordionCard key=\{fix\.ref\} className="fix-acc"/);
  assert.match(fixes, /onClick=\{\(\) => openFix\(fix\.ref\)\}/);
  assert.match(fixes, /openFix\(fix\.ref, 'tool'\)/); assert.match(fixes, /openFix\(fix\.ref, 'slip'\)/);
  assert.match(fixes, /Cách nhẹ hơn: \{fix\.light\}/);
  // Hôm nay: mỗi góc vẫn chỉ hiện khi có việc; một góc thì vẫn là thẻ như cũ.
  const today = src('components/today-life-cards.tsx');
  assert.match(today, /\{corners\.length > 1 \? <BentoToday tiles=\{corners\} \/> : corners\.map\(tile => <TodayTileCard key=\{tile\.id\} tile=\{tile\} \/>\)\}/);
  for (const [file, hook, guard] of [
    ['components/health-records.tsx', 'useHealthTodayTile', /if \(!health\.ready \|\| \(!view\.total && !view\.visits\.length\)\) return null;/],
    // Thẻ Hôm nay của các ứng dụng này nằm ở *-today.tsx để màn ứng dụng tải riêng.
    ['components/people-today.tsx', 'usePeopleTodayTile', /if \(!space\.ready \|\| \(!view\.dates\.length && !view\.people\.length\)\) return null;/],
    ['components/growth-today.tsx', 'useGrowthTodayTile', /if \(!learning\.ready \|\| !goals\.ready \|\| \(!view\.due && !view\.challenges\.length && !view\.reading\)\) return null;/],
    ['components/reflect-today.tsx', 'useReflectTodayTile', /if \(!rows\.length\) return null;/],
  ]) { const code = src(file); assert.match(code, new RegExp(`export function ${hook}\\(`), hook); assert.match(code, guard, hook); assert.match(today, new RegExp(`${hook}\\(today`), hook); }
  // Các thao tác cũ trong thẻ vẫn còn: uống thuốc, điểm danh thử thách.
  assert.match(src('components/health-records.tsx'), /health\.apply\(\[toggleDose\(row, today\)\]\)/);
  assert.match(src('components/growth-today.tsx'), /goals\.apply\(\[toggleCheckin\(c\.id, c\.challenge, today\)\]\)/);
});

test('Widget và thẻ Motionary có bản sáng: giao diện sáng nền giấy chữ mực, giao diện tối giữ kiểu Signature', () => {
  const css = src('app/motion-widgets.css'), cards = src('app/motion-cards.css'), widgets = src('components/motion-widgets.tsx');
  const dark = ':is(.iphone-shell[data-theme="dark"],html[data-theme="dark"] .iphone-shell)';
  // Mặc định (sáng): mực gần đen trên nền trắng; tối: mực trắng trên nền than chì.
  assert.match(css, /\.mw-card\{[^}]*--mw-fg:23 23 26;--mw-text:#17171A;[^}]*--mw-surface:linear-gradient\(#FFFFFF,#F6F6F9\)/);
  assert.ok(css.includes(`${dark} .mw-card{--mw-fg:255 255 255;--mw-text:#fff;`), 'giao diện tối giữ thẻ tối');
  assert.match(css, /background:var\(--mw-surface\);color:var\(--mw-text\);box-shadow:var\(--mw-shadow\)/);
  // Không còn màu trắng cố định ngoài khối giao diện tối và vệt sáng trên thành ly.
  const rest = css.split('\n').filter(l => !l.includes(dark) && !l.trimStart().startsWith('--mw-rim-a:rgb(255') && !l.startsWith('.mw-glass-shine'));
  assert.deepEqual(rest.filter(l => /rgb\(255 255 255 \/|color:#fff\b/.test(l)), []);
  // Chữ màu chanh, bạc hà và liên kết dùng bản đậm khi nền sáng.
  for (const v of ['--mw-lime-ink', '--mw-mint-ink', '--mw-link']) assert.match(css, new RegExp(`color:var\\(${v}\\)`), v);
  assert.match(css, /mix-blend-mode:var\(--mw-petal-blend\)/, 'cánh hoa thở hoà màu kiểu nhân trên nền sáng, kiểu sáng trên nền tối');
  // Canvas vẽ bằng mực của giao diện và vẽ lại khi đổi sáng/tối.
  assert.match(widgets, /getComputedStyle\(el\)\.getPropertyValue\('--mw-fg'\)/);
  assert.match(widgets, /attributeFilter: \['data-theme'\]/);
  assert.doesNotMatch(widgets, /rgb\(255 255 255/);
  // Thẻ ghi nhớ: giấy trắng khi sáng, than chì khi tối; thẻ Ví thứ ba màu trời khi sáng.
  assert.match(cards, /\.mc-flip\{[^}]*--mc-face:linear-gradient\(150deg,#FFFFFF,#F4F4F8\);--mc-ink:#17171A/);
  assert.ok(cards.includes(`${dark} .mc-flip{--mc-face:linear-gradient(150deg,#2D2D33,#17171A);--mc-ink:#fff`));
  assert.match(cards, /\.mc-wallet-card\[data-tone="graphite"\]\{background:linear-gradient\(135deg,#6CB8FF,#2F6FE0\)\}/);
  assert.ok(cards.includes(`${dark} .mc-wallet-card[data-tone="graphite"]{background:linear-gradient(135deg,#3A3C45,#1C1D22)}`));
});

test('Bento Sống · Ví: cột dự tính 7 ngày chỉ dựa trên số dư và lịch thu chi đã nhập', () => {
  const projection = [{ day: '2026-12-05', balance: 9_000_000 }, { day: '2026-12-09', balance: 8_350_000 }, { day: '2026-12-10', balance: 23_350_000 }];
  const f = forecastBars(12_500_000, projection, '2026-12-03');
  assert.deepEqual(f.bars.map(b => b.day.slice(5)), ['12-04', '12-05', '12-06', '12-07', '12-08', '12-09', '12-10']);
  assert.deepEqual(f.bars.map(b => b.label), ['12,5', '9', '9', '9', '9', '8,4', '23,4']);
  assert.deepEqual(f.bars.map(b => b.tone), ['ink', 'ink', 'ink', 'ink', 'ink', 'ink', 'high']);
  assert.ok(f.bars.every(b => b.height >= 34 && b.height <= 100)); assert.equal(Math.max(...f.bars.map(b => b.height)), 100);
  assert.equal(f.percent, 86.8); assert.deepEqual(f.lowest, { day: '2026-12-09', value: 8_350_000 });
  // Không có lịch thu chi: cột bằng nhau, không có điểm thấp nhất, không bày phần trăm.
  const flat = forecastBars(5_000_000, [], '2026-12-03');
  assert.equal(flat.moves, false); assert.equal(flat.lowest, null); assert.ok(flat.bars.every(b => b.tone === 'ink' && b.height === flat.bars[0].height));
  // Dự tính âm thì cột báo đỏ.
  assert.equal(forecastBars(1_000_000, [{ day: '2026-12-04', balance: -500_000 }], '2026-12-03').bars[0].tone, 'neg');
  assert.equal(shortMoney(650_000), '650k'); assert.equal(shortMoney(-2_000_000), '−2'); assert.equal(shortMoney(12_540_000), '12,5');
});

test('Bento Sống · Ví: bộ quy chuẩn sáng/tối, ghi công ScreenBench, nút và thanh đáy theo mẫu', () => {
  const tokens = src('app/bento.css'), css = src('app/wallet-bento.css'), top = src('components/wallet-bento.tsx'), wallet = src('components/wallet-workspace.tsx');
  for (const f of [tokens, css, top]) assert.match(f, /ScreenBench/);
  assert.match(tokens, /MIT License, Copyright \(c\) 2026 ScreenBench/);
  assert.match(tokens, /\.bento \{[^}]*--bt-canvas: #ECEBE7;[^}]*--bt-accent: #D8EE2E;/);
  assert.match(tokens, /html\[data-theme="dark"\] \.iphone-shell\) \.bento \{[^}]*--bt-canvas: #111113;/);
  for (const file of ['app/layout.tsx', 'web-pages/app-styles.ts']) assert.match(src(file), /wallet-genz\.css";\n\s*import "(\.\/|\.\.\/app\/)bento\.css";\n\s*import "(\.\/|\.\.\/app\/)wallet-bento\.css";/, file);
  // Ô công cụ, thẻ Tết, Sổ chi tiêu và các thẻ, nút khác giữ đúng bản Gen Z ban đầu: không ghi đè bảng màu --wg-* hay thẻ cũ.
  assert.doesNotMatch(css, /--wg-[a-z-]+\s*:/);
  for (const old of ['.wallet-genz-tool-grid', '.wallet-genz-mini-apps', '.ml-tet-home', '.wallet-widget-stack', '.life-card', '.wallet-os-quick', '.wallet-control-grid', '.life-primary']) assert.ok(!css.includes(old), old);
  // Thanh đáy dùng chung BentoDock (mẫu 3 + 4): màu bạc hà của Ví, nút tròn Ghi chi; không còn kiểu riêng cho dock cũ.
  assert.match(wallet, /<BentoDock label="Dock Ví" accent="mint"[^\n]*add=\{\{label:'Ghi chi',onClick:\(\)=>edit\('expense'\)\}\}/);
  assert.ok(!css.includes('.wallet-os-dock'), 'không còn kiểu dock cũ');
  assert.match(css, /animation: wb-grow/); assert.match(css, /prefers-reduced-motion: no-preference/);
  // Viền ngoài kiểu Ví cũ chỉ cho Tiền thực có, Dự tính 7 ngày, Sắp đến hạn và thanh đáy.
  assert.match(css, /--wb-frame-shadow: 0 0 0 2px #FFFFFF, 0 4px 0 rgb\(32 34 39 \/ \.125\), 0 10px 18px/);
  const frame = css.match(/:is\(\.wb-balance, \.wb-forecast, \.wb-due\) \{ border: 1px solid var\(--wb-frame-line\); box-shadow: var\(--wb-frame-shadow\); \}/);
  assert.ok(frame, 'quy tắc viền ngoài thẻ');
  assert.equal((css.match(/var\(--wb-frame-shadow\)/g) || []).length, 1, 'các thẻ khác giữ đúng Bento Sống');
  // Ví dùng khối mới: đủ nút ghi chi, ghi thu, dành riêng, sửa số dư, mở từng khoản; tìm kiếm ở thanh tiêu đề, nút ẩn/hiện tiền trong thẻ Tiền thực có.
  assert.match(wallet, /className="mini-app-content life-app everyday-app workspace-v69 life-wallet-page wallet-os wallet-genz bento"/);
  assert.match(wallet, /<WalletBentoTop balance=\{s\.budget\.balance\} hidden=\{privateAmounts\}/);
  assert.match(wallet, /onExpense=\{\(\)=>\{open\('cash'\);edit\('expense'\);\}\} onIncome=\{\(\)=>\{open\('cash'\);edit\('income'\);\}\}/);
  assert.match(wallet, /onReserve=\{\(\)=>\{open\('budget'\);edit\('reserve'\);\}\}/);
  assert.match(wallet, /onEditBalance=\{\(\)=>edit\('balance'\)\}/);
  assert.doesNotMatch(wallet, /WalletBentoTools|wb-subbar/);
  assert.match(wallet, /useAppTool\('money'/);
  assert.doesNotMatch(wallet, /wallet-os-tools/);
  assert.doesNotMatch(top, /Trung tâm điều khiển Ví|className="wb-head"/);
  assert.match(top, /<span className="wb-eyebrow">SỐ DƯ CỦA BẠN<\/span>\n\s*<div className="wb-amount-row" data-hidden=\{hidden \|\| undefined\}>/); assert.match(top, /<\/strong><\/button>\}\n\s*<button type="button" className="wb-eye"/);
  assert.match(top, /Nhập số tiền hiện có/); assert.match(top, /Chưa có khoản cần đối chiếu/);
});
