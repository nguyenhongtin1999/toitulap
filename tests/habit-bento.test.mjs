import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { mkdir, mkdtemp, rm } from 'node:fs/promises';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { build } from 'esbuild';
import { freshTone, habitWeek, inSentence, joinUnits, namedDay, quitDays, recentDays, shortDay, suggestionTone, weekdayIndex } from '../lib/habit-bento.ts';
import { stampCard } from '../lib/card-stacks.ts';
import { HABIT_SUGGESTIONS, habitChange, habitViews, toggleCheck } from '../lib/habits.ts';
import { HABIT_TONES } from '../lib/life-spaces.ts';
import { artSrc, habitArt, quitArt } from '../lib/habit-art.ts';
import { CALENDAR_SPOTS, calendarDiscs, calendarSpots } from '../lib/habit-calendar.ts';
import { QUIT_IDEAS, quitChange, quitLogChange, quitViews } from '../lib/quit.ts';

const src = path => readFileSync(new URL('../' + path, import.meta.url), 'utf8');
const view = (days, weeklyTarget = null, weekDone = 0) => ({ dates: new Set(days), doneToday: days.includes('2026-12-03'), weekDone, habit: { weeklyTarget } });

test('Thói quen · đầu trang và 30 ngày: chỉ tính ngày đã đánh dấu; mục tiêu tuần không đặt thì tính mỗi ngày', () => {
  const read = view(['2026-12-01', '2026-12-02', '2026-12-03'], null, 3), walk = view(['2026-12-01', '2026-12-02'], 4, 2);
  assert.deepEqual(habitWeek([read, walk]), { count: 2, done: 5, target: 11, today: 1 });
  const days = recentDays([read, walk], '2026-12-03');
  assert.equal(days.length, 30); assert.equal(days[0].day, '2026-11-04'); assert.equal(days.at(-1).day, '2026-12-03'); assert.ok(days.at(-1).today);
  assert.deepEqual(days.slice(-3).map(d => d.level), ['all', 'all', 'some']);
  assert.ok(days.slice(0, -3).every(d => d.level === 'none'));
  assert.deepEqual(recentDays([read, walk], '2026-12-03', 7).map(d => d.count), [0, 0, 0, 0, 2, 2, 1]);
  assert.ok(recentDays([], '2026-12-03').every(d => d.level === 'none'), 'chưa có thói quen thì không tô ngày nào');
});

test('Thói quen · thẻ 8 ngày: ngày đã làm có viên màu, hôm nay chưa làm là viên có vòng, đủ 8 ngày là đầy thẻ', () => {
  const walk = stampCard(new Set(['2026-12-01', '2026-12-02']), '2026-12-03');
  assert.deepEqual(walk.slots.map(s => [s.stamped, s.today]).slice(0, 4), [[true, false], [true, false], [false, true], [false, false]]);
  const days = Array.from({ length: 8 }, (_, i) => `2026-11-${String(26 + i).padStart(2, '0')}`).map(d => d > '2026-11-30' ? `2026-12-0${Number(d.slice(8)) - 30}` : d);
  const read = stampCard(new Set(days), '2026-12-03');
  assert.equal(read.full, true); assert.equal(read.chapter, 1); assert.ok(read.slots.at(-1).today && read.slots.at(-1).stamped);
});

test('Hình 3D chọn theo tên: đúng món, khớp theo tiếng, nhận cả tên không dấu, tệp nào cũng có đủ hai cỡ', () => {
  const habit = { 'Dậy sớm': 'clock', 'Uống đủ nước': 'water', 'Đọc sách 15 phút': 'book', 'Tập thể dục': 'gym', 'Dọn phòng': 'clean', 'Học tiếng Anh': 'language', 'Không lướt điện thoại trước khi ngủ': 'phone-off', 'Viết nhật ký': 'journal',
    'Ngủ trước 23 giờ': 'sleep', 'Chạy bộ 2 km': 'run', 'Đi bộ 1 tiếng': 'run', 'Thiền 10 phút': 'calm', 'Nấu cơm nhà': 'cook', 'Ăn trái cây': 'fruit', 'Ăn chay thứ Hai': 'fruit', 'Đánh răng tối': 'teeth', 'Rửa mặt, dưỡng da': 'skincare', 'Rửa chén': 'clean', 'Uống vitamin': 'medicine', 'Tưới cây': 'plant',
    'Gọi cho mẹ': 'call', 'Ghi chi tiêu': 'savings', 'Nghe podcast': 'music', 'Tập vẽ': 'paint', 'Ôn bài': 'study', 'Tập trung học 1 giờ': 'study', 'uong nuoc': 'water', 'doc sach': 'book', 'Phát triển bản thân': 'loop', 'Việc gì đó': 'loop', '': 'loop',
    'Không uống trà sữa': 'milk-tea', 'Bớt ăn vặt': 'late-food', 'Không hút thuốc': 'smoking', 'Không thức khuya': 'sleep' };
  for (const [name, art] of Object.entries(habit)) assert.equal(habitArt(name), art, name);
  assert.equal(habitArt('Uống đủ nước'.normalize('NFD')), 'water', 'chữ gõ kiểu tách dấu vẫn nhận ra');
  const quit = { 'Trà sữa': 'milk-tea', 'Thuốc lá': 'smoking', 'Lướt điện thoại khuya': 'scrolling', 'Đặt đồ ăn khuya': 'late-food', 'Nước ngọt': 'soda', 'Mua sắm online lúc buồn': 'shopping', 'tra sua': 'milk-tea', 'Thức khuya': 'sleep', 'Cắn móng tay': 'shield' };
  for (const [name, art] of Object.entries(quit)) assert.equal(quitArt(name), art, name);
  assert.deepEqual(QUIT_IDEAS.map(([name]) => quitArt(name)).includes('shield'), false, 'gợi ý cai nào cũng có hình riêng');
  // WebP có kênh trong suốt: bề rộng nằm ở byte 24 của khối VP8X.
  const width = file => { const head = readFileSync(new URL('../public' + file, import.meta.url)); return head.toString('latin1', 12, 16) === 'VP8X' ? 1 + head.readUIntLE(24, 3) : 0; };
  const arts = new Set([...Object.values(habit), ...Object.values(quit), 'calendar-empty', 'screen-time']);
  for (const art of arts) { assert.equal(width(artSrc(art, true)), 192, art + ' cỡ nhỏ'); assert.ok(width(artSrc(art)) >= 400, art + ' cỡ lớn'); }
  const layers = ['calendar-loop', 'calendar-page', 'calendar-stars', 'disc-empty', ...HABIT_TONES.map(tone => 'disc-' + tone)];
  for (const name of layers) assert.ok(existsSync(new URL(`../public/habit-art/${name}-v1.webp`, import.meta.url)), name);
  assert.equal(readdirSync(new URL('../public/habit-art', import.meta.url)).length, arts.size * 2 + layers.length, 'không để tệp hình thừa');
});

test('Tờ lịch: mỗi thói quen một viên nằm gọn trong trang lịch, không chồng lên nhau; quá 12 thì sáng theo tỉ lệ', () => {
  for (let count = 1; count <= CALENDAR_SPOTS; count++) {
    const spots = calendarSpots(count); assert.equal(spots.length, count);
    for (const s of spots) { assert.ok(s.left - s.width / 2 > 18 && s.left + s.width / 2 < 74, `${count} viên: lệch ngang`); assert.ok(s.top - s.width / 2 > 38 && s.top + s.width / 2 < 79, `${count} viên: lệch dọc`); }
    for (const [i, a] of spots.entries()) for (const b of spots.slice(i + 1)) assert.ok(Math.hypot(a.left - b.left, a.top - b.top) >= (a.width + b.width) / 2 * .84, `${count} viên: hai viên đè nhau`);
  }
  assert.deepEqual(calendarSpots(0), []);
  const five = HABIT_TONES.map((tone, i) => ({ id: 'h' + i, tone, done: i < 2 })), discs = calendarDiscs(five, 'mint');
  assert.deepEqual(discs.map(d => [d.id, d.tone, d.on]), five.map(h => [h.id, h.tone, h.done]));
  const many = Array.from({ length: 20 }, (_, i) => ({ id: 'h' + i, tone: 'coral', done: i < 19 }));
  assert.equal(calendarDiscs(many, 'mint').length, 12); assert.equal(calendarDiscs(many, 'mint').filter(d => d.on).length, 11, 'còn một việc thì chưa sáng hết');
  assert.ok(calendarDiscs(many.map(h => ({ ...h, done: true })), 'mint').every(d => d.on && d.tone === 'mint'));
});

test('Chữ và màu: ngày có thứ, tên giữa câu, số đi liền đơn vị, màu chọn sẵn là màu ít dùng', () => {
  assert.equal(namedDay('2026-12-31'), 'Thứ Năm, 31/12'); assert.equal(namedDay('2027-01-03'), 'Chủ Nhật, 3/1'); assert.equal(shortDay('2026-12-05'), '5/12');
  assert.equal(weekdayIndex('2026-12-28'), 0); assert.equal(weekdayIndex('2027-01-03'), 6);
  assert.equal(inSentence('Uống đủ nước'), 'uống đủ nước'); assert.equal(inSentence('Đọc sách'), 'đọc sách'); assert.equal(inSentence('IELTS mỗi ngày'), 'IELTS mỗi ngày'); assert.equal(inSentence(''), '');
  assert.equal(joinUnits('Đọc sách 15 phút'), 'Đọc sách 15\u00a0phút'); assert.equal(joinUnits('Chạy 2 km'), 'Chạy 2\u00a0km'); assert.equal(joinUnits('Học 5 từ mới'), 'Học 5\u00a0từ mới'); assert.equal(joinUnits('Học 5 lyrics'), 'Học 5 lyrics');
  for (const name of HABIT_SUGGESTIONS) assert.ok(HABIT_TONES.includes(suggestionTone(name)), name); assert.equal(suggestionTone('Tên khác'), null);
  assert.equal(freshTone([]), 'mint'); assert.equal(freshTone(['mint', 'blue']), 'yellow'); assert.equal(freshTone([...HABIT_TONES, 'mint']), 'blue');
});

test('Cai thói quen · dải 14 ngày: trước ngày bắt đầu, ngày giữ được, ngày trượt; số ngày trượt lấy đúng từ nhật ký', () => {
  const days = quitDays('2026-12-24', new Set(['2026-12-26']), '2026-12-31');
  assert.equal(days.length, 14); assert.equal(days[0].day, '2026-12-18'); assert.ok(days.at(-1).today);
  assert.equal(days.map(d => d.state[0]).join(''), 'bbbbbbccsccccc');
  const change = quitChange(null, { name: 'Trà sữa', dailyCost: 35000, startDate: '2026-12-24', note: '', archived: false });
  const items = [change, quitLogChange(change.id, '2026-12-26', 'slip'), quitLogChange(change.id, '2026-12-30', 'craving')];
  const [quit] = quitViews(items, '2026-12-31');
  assert.deepEqual(quit.slipDays, ['2026-12-26']); assert.equal(quit.currentStreak, 5); assert.equal(quit.moneySaved, 7 * 35000);
});

test('Trang Thói quen: nối đúng kiểu dáng, màu, thanh đáy và bảng; không giữ lại lớp của trang cũ', () => {
  const css = src('app/habit-bento.css'), page = src('components/habit-workspace.tsx'), quit = src('components/quit-workspace.tsx'), parts = src('components/habit-parts.tsx');
  for (const f of [css, page, quit, parts, src('lib/habit-bento.ts')]) assert.match(f, /ScreenBench/);
  for (const file of ['app/layout.tsx', 'web-pages/app-styles.ts']) assert.match(src(file), /habits\.css";\n\s*import "(\.\/|\.\.\/app\/)habit-bento\.css";/, file);
  // Màu khối theo đúng trang Học tập, sáng và tối.
  for (const [name, light, dark] of [['lime', '#D8EE2E', '#CFE526'], ['violet', '#A79CF4', '#9488E8'], ['blue', '#9DC4F2', '#86B2E8']]) { assert.ok(css.includes(`--tq-${name}: ${light};`), name); assert.ok(css.includes(`--tq-${name}: ${dark};`), name + ' tối'); }
  for (const f of [src('app/growth-bento.css')]) for (const hex of ['#D8EE2E', '#CFE526', '#A79CF4', '#9488E8', '#9DC4F2', '#86B2E8']) assert.ok(f.includes(hex), hex);
  assert.match(page, /<BentoDock label="Phần" accent="lime"/); assert.match(css, /\.tq-dock \{ display: contents; \}/, 'lớp bọc không được làm thanh đáy hết dính');
  assert.match(page, /if \(!apply\(\[toggleCheck\(view\.id, day, !on\)\]\) \|\| day !== today\) return;\n\s*setMark\(/, 'lưu xong mới chạy hoạt ảnh');
  assert.match(page, /const stamp = stampCard\(view\.dates, today\)/); assert.match(page, /touch|setPointerCapture/); assert.match(css, /\.tq-row \{ position: relative; touch-action: pan-y; \}/);
  assert.match(src('components/life-dialog.tsx'), /name==='tq-panel'/, 'bảng co theo bàn phím'); assert.match(css, /\.tq-panel\[data-short\]/); assert.match(css, /env\(safe-area-inset-bottom\)/);
  assert.match(css, /prefers-reduced-motion: no-preference/); assert.match(css, /html:not\(\[data-reduce-motion="true"\]\)/); assert.match(page, /!calmMotion\(\)/);
  for (const old of ['hx-', 'habits-sheet', 'hb-tone', 'quit-card', 'screen-bars', 'StampCardWidget']) for (const [file, text] of Object.entries({ css, page, quit, parts })) assert.ok(!text.includes(old), `${file}: ${old}`);
  // Mỗi lớp tq- viết trong trang đều có kiểu dáng, và ngược lại không có kiểu dáng thừa.
  const written = new Set([page, quit, parts, src('lib/habit-motion.ts')].join('\n').match(/tq-[a-z0-9]+(?:-[a-z0-9]+)*/g)), styled = new Set(css.replace(/\/\*[\s\S]*?\*\//g, '').match(/(?<=\.)tq-[a-z0-9]+(?:-[a-z0-9]+)*/g));
  assert.deepEqual([...styled].filter(name => !written.has(name)), [], 'kiểu dáng thừa'); assert.deepEqual([...written].filter(name => !styled.has(name)), ['tq-calendar-loop'], 'chỉ vòng lặp quanh lịch không cần kiểu riêng, lớp đó để hoạt ảnh tìm thấy');
});

test('Trang Thói quen dùng được từ đầu tới cuối', async () => {
  const runtime = new URL('../.sites-runtime/', import.meta.url); await mkdir(runtime, { recursive: true }); const dir = await mkdtemp(new URL('habit-ui-', runtime));
  try {
    const outfile = dir + '/smoke.mjs';
    await build({ entryPoints: [new URL('./habit-ui-smoke.tsx', import.meta.url).pathname], outfile, bundle: true, platform: 'node', format: 'esm', packages: 'external', jsx: 'automatic', logLevel: 'warning', plugins: [
      { name: 'account', setup(api) { api.onResolve({ filter: /^\.\/account-provider$/ }, () => ({ path: 'account', namespace: 'khach' })); api.onLoad({ filter: /.*/, namespace: 'khach' }, () => ({ contents: 'const guest={isMember:false,session:{account:null}};export const useAccount=()=>guest;', loader: 'js' })); } }] });
    const result = await promisify(execFile)(process.execPath, [outfile], { cwd: new URL('../', import.meta.url), maxBuffer: 2 * 1024 * 1024 }); console.log(result.stdout.trim());
  } finally { await rm(dir, { recursive: true, force: true }); }
});

test('Thói quen đã lưu từ bản cũ mở ra vẫn nguyên: cùng dữ liệu, cùng cách đánh dấu', () => {
  const habit = { name: 'Đọc sách', note: '', tone: 'violet', weeklyTarget: null, ifTrigger: '', ifAction: '', dailyTarget: null, dailyUnit: '', adaptReduced: false, origDailyTarget: null, adaptDismissedUntil: null, createdDay: '2026-12-01', order: 0 };
  const items = [habitChange('habcdefghij1', habit), toggleCheck('habcdefghij1', '2026-12-02', false), toggleCheck('habcdefghij1', '2026-12-03', false)];
  const [read] = habitViews(items, '2026-12-03');
  assert.equal(read.streak, 2); assert.ok(read.doneToday); assert.equal(read.habit.tone, 'violet');
});
