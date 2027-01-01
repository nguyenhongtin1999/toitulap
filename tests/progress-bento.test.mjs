import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { mkdir, mkdtemp, rm } from 'node:fs/promises';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { build } from 'esbuild';
import { AREA_LOOK, GROUP_LOOK, PROGRESS_ART, RECORD_LOOK, milestoneLook, plantArt, progressArtSrc, progressLayer, roadLook } from '../lib/progress-art.ts';
import { deckPlace } from '../lib/progress-motion.ts';
import { areaDelta, areaReason, deltaText, justStarted, keepUnits, letterLine, levelNext, levelTag, milestoneKind, milestoneTitle, nearBadges, nearRecord, promiseTitle, rankText, recordNote, recordValue, sortRecords, storyCards, weekSpan, weekStack } from '../lib/progress-story.ts';
import { AREAS, BADGE_GROUPS, LEVELS, badges, levelOf, selfScore } from '../lib/self-score.ts';
import { composeLetter } from '../lib/coach.ts';
import { checkLifeChange } from '../lib/life-spaces.ts';
import { P30_TASKS, p30View } from '../lib/program30.ts';
import { lifeTimeline, personalRecords } from '../lib/records.ts';

const src = path => readFileSync(new URL('../' + path, import.meta.url), 'utf8');
const item = (space, change) => { const r = checkLifeChange(space, change); assert.equal(r.ok, true, JSON.stringify(change)); return r.change; };
const T = '2027-01-01', TUESDAY = '2026-12-29'; // Thứ Sáu và thứ Ba của cùng một tuần
const HABIT = 'haaaaaaaaaaa', compact = day => day.replaceAll('-', '');
const add = (day, n) => { const d = new Date(day + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
const days = (from, count) => Array.from({ length: count }, (_, i) => add(from, i));
const habit = item('habits', { id: HABIT, kind: 'habit', day: null, data: { name: 'Đi bộ', note: '', tone: 'mint', weeklyTarget: null, ifTrigger: '', ifAction: '', dailyTarget: null, dailyUnit: '', adaptReduced: false, origDailyTarget: null, adaptDismissedUntil: null, createdDay: '2026-11-01', order: 0 } });
const check = day => item('habits', { id: `${HABIT}.${day}`, kind: 'check', day, data: { habitId: HABIT } });
const sleep = (day, bed, wake) => item('health', { id: `sl-${compact(day)}`, kind: 'sleep', day, data: { bed, wake, quality: null, napMinutes: null, note: '' } });
const read = (id, day, minutes) => item('learning', { id, kind: 'read', day, data: { bookId: 'baaaaaaaaaa1', minutes, pages: 5 } });
const chore = (id, extra) => item('chores', { id, kind: 'chore', day: null, data: { title: 'Lau nhà', area: 'Nhà ở', repeat: 'weekly', dueDate: '2027-01-20', doneDate: null, lastDoneDate: null, prevDueDate: null, prevLastDoneDate: null, createdDay: '2026-11-01', order: 0, ...extra } });
const budget = item('money', { id: 'bud-an-uong', kind: 'budget', day: null, data: { category: 'Ăn uống', limit: 3_000_000 } });
const spend = (id, day, amount) => item('money', { id, kind: 'expense', day, data: { amount, category: 'Ăn uống', note: '', method: null, emotion: null } });
// Tuần trước: 4/7 ngày đi bộ, đọc 60 phút. Tuần này tới thứ Sáu: đủ 5 ngày, đọc 30 phút, ngủ, xong 1 việc nhà, còn 1.
const BOOKS = {
  habits: [habit, ...days('2026-12-21', 4).map(check), ...days('2026-12-28', 5).map(check)],
  learning: [read('raaaaaaaaaa1', '2026-12-22', 60), read('raaaaaaaaaa2', '2026-12-29', 30)],
  health: [sleep('2026-12-29', '23:00', '06:30'), sleep('2026-12-30', '23:30', '07:00')],
  chores: [chore('caaaaaaaaaa1', { lastDoneDate: '2026-12-29' }), chore('caaaaaaaaaa2', { dueDate: '2026-12-31' })],
  money: [budget, spend('xaaaaaaaaaa1', T, 50_000)],
};
const story = (books, today = T, extra = {}) => storyCards({ score: selfScore(books, today), level: levelOf(books), records: personalRecords(books, today), today, ...extra });

test('Hình của trang Tiến độ: tệp nào cũng có đủ cỡ, không thiếu không thừa; đủ 30 ngày của cả hai mùa', () => {
  // WebP có kênh trong suốt: bề rộng nằm ở byte 24 của khối VP8X.
  const width = file => { const head = readFileSync(new URL('../public' + file, import.meta.url)); return head.toString('latin1', 12, 16) === 'VP8X' ? 1 + head.readUIntLE(24, 3) : 0; };
  for (const art of PROGRESS_ART) { assert.equal(width(progressArtSrc(art)), 640, art); assert.equal(width(progressArtSrc(art, true)), 192, art + ' cỡ nhỏ'); }
  const layers = [...Array.from({ length: 10 }, (_, i) => `digit-${i}`), ...LEVELS.map((_, i) => `level-${i + 1}`), ...['violet', 'yellow', 'blue', 'coral', 'mint', 'pink', 'locked'].map(tone => `medal-${tone}`), 'step', 'step-now'];
  for (const name of layers) assert.ok(width(progressLayer(name)) >= 240, name);
  assert.equal(readdirSync(new URL('../public/progress-art', import.meta.url)).length, PROGRESS_ART.length * 2 + layers.length, 'không để tệp hình thừa');

  const used = new Set([...Object.values(AREA_LOOK), ...Object.values(GROUP_LOOK), ...Object.values(RECORD_LOOK)].map(look => look.art));
  for (const season of ['s1', 's2']) {
    assert.equal(P30_TASKS[season].length, 30);
    for (const [i, task] of P30_TASKS[season].entries()) {
      const look = roadLook(season, { ...task, dayIndex: i + 1 }); used.add(look.art);
      if (task.area !== 'Thói quen') assert.notEqual(look.tone, 'violet', `${season} ngày ${i + 1}: mảng ${task.area} có màu riêng`);
      if (i && i < 29) assert.notEqual(look.art, roadLook(season, { ...P30_TASKS[season][i - 1], dayIndex: i }).art, `${season} ngày ${i + 1}: hai ngày liền không trùng hình`);
    }
  }
  LEVELS.forEach((_, i) => used.add(plantArt(i))); for (const art of ['letter', 'letter-open', 'trophy', 'star', 'target', 'promise', 'flag', 'photos']) used.add(art);
  for (const art of used) for (const small of [true, false]) assert.ok(existsSync(new URL('../public' + progressArtSrc(art, small), import.meta.url)), art);
  assert.deepEqual(PROGRESS_ART.filter(art => !used.has(art)), [], 'hình nào cũng có chỗ dùng');
  assert.equal(plantArt(-1), 'plant-1'); assert.equal(plantArt(99), 'plant-6');
  // Đổi tên mảng, nhóm hay kỷ lục ở nơi tính thì ở đây cũng phải đổi theo.
  assert.deepEqual(Object.keys(AREA_LOOK), AREAS.map(area => area.key)); assert.deepEqual(Object.keys(GROUP_LOOK), Object.keys(BADGE_GROUPS)); assert.deepEqual(Object.keys(RECORD_LOOK), personalRecords({}, T).map(record => record.key));
  assert.deepEqual(milestoneLook({ id: 'level-3', kind: 'level' }), { tone: 'mint', art: 'plant-4' }); assert.equal(milestoneLook({ id: 'record-water-day', kind: 'record' }).art, 'water'); assert.equal(milestoneLook({ id: 'bucket-x', kind: 'goal' }).art, 'photos'); assert.equal(milestoneLook({ id: 'goal-x', kind: 'goal' }).art, 'target'); assert.equal(milestoneLook({ id: 'p30', kind: 'journey' }).art, 'flag');
});

test('Chồng thẻ: thẻ điểm tuần trước, rồi mảng sáng nhất, mảng nên chăm, mảng lên nhiều nhất, cây và kỷ lục', () => {
  const score = selfScore(BOOKS, T), cards = story(BOOKS);
  assert.equal(score.weeks.length, 8); assert.equal(score.weeks.at(-1).total, score.total); assert.deepEqual(score.weeks.map(week => week.total), score.trend.map(week => week.total));
  assert.equal(cards[0].id, 'score'); assert.equal(cards[0].tone, 'black'); assert.deepEqual(cards[0].art, { digits: score.total }); assert.equal(cards[0].title, deltaText(score.deltaPrev));
  const best = cards.find(card => card.id === 'best'), care = cards.find(card => card.id === 'care');
  assert.equal(best.title, AREA_LOOK[score.strongest.key].name); assert.equal(best.score, score.strongest.score); assert.ok(!best.open);
  assert.equal(care.title, AREA_LOOK[score.weakest.key].name); assert.equal(care.open, score.weakest.key); assert.equal(care.text, AREAS.find(area => area.key === score.weakest.key).tip);
  const areas = cards.filter(card => ['best', 'care', 'rise'].includes(card.id)).map(card => card.title); assert.equal(new Set(areas).size, areas.length, 'một mảng không lên hai thẻ');
  assert.equal(cards.find(card => card.id === 'level').art.level, levelOf(BOOKS).index);
  assert.ok(cards.length <= 6); assert.equal(new Set(cards.map(card => card.id)).size, cards.length);
  for (const card of cards) { assert.ok(card.title && card.text && card.tag, card.id); assert.doesNotMatch(card.title + card.text, /null|undefined|NaN|\.\./, card.id); }
});

test('Chồng thẻ lúc thiếu dữ liệu: chưa có gì, tuần mới chưa ghi, mới có một mảng, đầu tuần điểm còn thấp', () => {
  const empty = story({});
  assert.deepEqual(empty.map(card => card.id), ['week', 'level']); assert.equal(empty[0].title, 'Bản tin đầu tiên của bạn'); assert.deepEqual(empty[1].art, { level: 0 });
  // Sang tuần mới mà chưa ghi gì: kể lại tuần trước và việc đang chờ của lộ trình. Thói quen để trống thì tuần mới vẫn bị tính, nên chỉ dùng sổ đọc.
  const reading = { learning: BOOKS.learning }, day = p30View('s1', { startDate: '2026-12-31', marks: {}, finishedAt: null, runs: 0 }, new Map(), '2027-01-04').next;
  const fresh = story(reading, '2027-01-04', { road: { season: 's1', day } });
  assert.deepEqual(fresh.map(card => card.id), ['week', 'last', 'level', 'road']); assert.equal(fresh[0].title, 'Tuần này chưa có điểm'); assert.equal(fresh[1].score, selfScore(reading, T).total); assert.equal(fresh[3].title, day.title); assert.match(fresh[3].tag, /^Ngày 1 của lộ trình$/);
  const one = story({ learning: [read('raaaaaaaaaa1', T, 45)] });
  assert.equal(one[0].title, 'Tuần đầu tiên có điểm'); assert.equal(one[0].text, 'Sang tuần sẽ có điểm để so sánh.'); assert.ok(one.some(card => card.id === 'blank' && card.open && card.score === undefined), 'có thẻ mời ghi mảng còn trống'); assert.ok(!one.some(card => card.id === 'care'));
  // Thứ Ba mà kém tuần trước thì nói tuần mới bắt đầu; tới thứ Sáu mới so hơn kém.
  const slow = { habits: [habit, ...days('2026-12-21', 7).map(check)] }, tuesday = selfScore(slow, TUESDAY), friday = selfScore(slow, T);
  assert.ok(tuesday.deltaPrev < 0 && friday.deltaPrev < 0); assert.equal(justStarted(tuesday, TUESDAY), true); assert.equal(justStarted(friday, T), false);
  const early = story(slow, TUESDAY)[0]; assert.equal(early.title, 'Tuần mới vừa bắt đầu'); assert.equal(early.text, `Tuần trước ${tuesday.total - tuesday.deltaPrev} điểm, còn 5 ngày để đuổi kịp.`);
  assert.equal(story(slow, T)[0].title, `Kém tuần trước ${-friday.deltaPrev} điểm`); assert.equal(justStarted({ weekEnd: '2027-01-03', deltaPrev: 4 }, TUESDAY), false); assert.equal(justStarted({ weekEnd: '2027-01-03', deltaPrev: null }, TUESDAY), false);
});

test('Câu lý do của từng mảng đọc đúng câu giải thích do phần tính điểm viết ra', () => {
  const reason = (books, key, today = T) => areaReason(selfScore(books, today).areas.find(area => area.key === key));
  assert.equal(reason(BOOKS, 'habits'), 'Điểm danh 5/5 lượt'); assert.equal(reason(BOOKS, 'learning'), '30/150 phút tuần này'); assert.equal(reason(BOOKS, 'health'), 'Ngủ trung bình 7 giờ 30');
  assert.equal(reason(BOOKS, 'home'), 'Xong 1 việc, còn 1 việc đến hạn'); assert.equal(reason({ chores: [BOOKS.chores[0]] }, 'home'), 'Xong cả 1 việc đến hạn');
  assert.equal(reason(BOOKS, 'money'), 'Chi tiêu trong nhịp tháng'); assert.equal(reason({ money: [budget, spend('xaaaaaaaaaa1', T, 2_900_000)] }, 'money'), 'Chi nhanh hơn nhịp tháng');
  assert.equal(reason({ money: [item('money', { id: 'iaaaaaaaaaa1', kind: 'income', day: T, data: { amount: 9_000_000, source: 'Lương', note: '' } })] }, 'money'), 'Thu chi trong tháng');
  for (const { key } of AREAS) assert.equal(reason({}, key), 'Chưa tính tuần này');
});

test('Câu ngắn quanh con số: thứ hạng, hơn kém, số đi liền đơn vị, tám tuần cộng đúng điểm', () => {
  const trend = [10, 30, null, 20].map(total => ({ total }));
  assert.equal(rankText(30, trend), 'Cao nhất 8 tuần qua'); assert.equal(rankText(20, trend), 'Cao thứ nhì 8 tuần qua'); assert.equal(rankText(10, trend), 'Đứng thứ 3 trong 8 tuần qua'); assert.equal(rankText(null, trend), ''); assert.equal(rankText(5, [{ total: 5 }]), '');
  assert.deepEqual([deltaText(6), deltaText(-4), deltaText(0), deltaText(null)], ['Hơn tuần trước 6 điểm', 'Kém tuần trước 4 điểm', 'Bằng tuần trước', '']);
  assert.equal(areaDelta(54, 48), '54 điểm, hơn tuần trước 6'); assert.equal(areaDelta(54, 60), '54 điểm, kém tuần trước 6'); assert.equal(areaDelta(54, 54), '54 điểm, bằng tuần trước'); assert.equal(areaDelta(54, null), '54 điểm'); assert.equal(areaDelta(null, 5), 'Chưa tính tuần này');
  assert.equal(weekSpan('2026-12-28', '2027-01-03'), 'Tuần 28/12 – 3/1');
  assert.equal(keepUnits('Còn 23 lần nữa, 5 tuần'), 'Còn 23\u00a0lần nữa, 5\u00a0tuần'); assert.equal(keepUnits('3 điều, 2 đường'), '3 điều, 2 đường', 'không dính nhầm chữ bắt đầu bằng đơn vị');
  for (const week of selfScore(BOOKS, T).weeks.filter(week => week.total !== null)) { const sum = weekStack(week).reduce((all, part) => all + part.height, 0); assert.ok(Math.abs(sum - week.total) <= .5 + 1e-9, `${week.weekStart}: ${sum} khác ${week.total}`); }
  assert.equal(promiseTitle('Tuần này mình điểm danh đủ 5 ngày.'), 'Điểm danh đủ 5 ngày'); assert.equal(promiseTitle('ngủ sớm'), 'Ngủ sớm'); assert.equal(promiseTitle('Tuần này mình '), 'Tuần này mình');
  const level = levelOf(BOOKS); assert.match(levelTag(level), /^Cấp \d trên 6$/); assert.match(levelNext(level), /^Còn \d+ lần điểm danh nữa là thành .+\.$/); assert.equal(levelNext({ next: null, toNext: 0 }), 'Bạn đã ở cấp cao nhất.');
  // Lật tới thẻ cuối rồi vòng lại đầu; không có hai thẻ cùng chỗ.
  assert.deepEqual([0, 1, 2, 3].map(i => deckPlace(i, 0, 4)), [0, 1, 2, 3]); assert.deepEqual([0, 1, 2, 3].map(i => deckPlace(i, 3, 4)), [1, 2, 3, 0]);
});

test('Kỷ lục, huy hiệu, thư và mốc đời: số lấy đúng từ sổ, lời ngắn và không lặp', () => {
  const records = personalRecords(BOOKS, T), streak = records.find(record => record.key === 'habit-streak');
  assert.equal(streak.value, 5); assert.equal(recordNote(streak), 'Đang ngang kỷ lục, giữ thêm chút nữa');
  const near = { ...streak, value: 15, current: 13, near: true, date: '2026-12-19' }, old = { ...near, near: false, current: 1 };
  assert.equal(recordNote(near), 'Còn 2 ngày nữa là phá'); assert.equal(recordNote(old), 'Lập ngày 19/12'); assert.equal(recordNote({ ...old, key: 'reading-week' }), 'Lập tuần 19/12'); assert.equal(recordNote({ ...old, key: 'savings-month' }), 'Lập tháng 12');
  assert.deepEqual(recordValue({ key: 'savings-month', value: 6_840_000 }), { text: '6,8', unit: 'tr' }); assert.deepEqual(recordValue({ key: 'water-day', value: 2450 }), { text: '2.450', unit: '' });
  const sorted = sortRecords([...records, near]); assert.equal(sorted[0], near); const values = sorted.slice(1).map(record => record.value > 0); assert.deepEqual(values, [...values].sort((a, b) => Number(b) - Number(a)), 'ô trống đứng cuối'); assert.equal(nearRecord(sorted), near); assert.equal(nearRecord([]), null);
  const list = badges(BOOKS, T, selfScore(BOOKS, T).trend), close = nearBadges(list); assert.ok(close.length > 0); assert.ok(close.every(badge => !badge.unlocked && badge.current / badge.target >= .5)); assert.deepEqual(close, [...close].sort((a, b) => b.current / b.target - a.current / a.target));
  // Thư thật do Cò viết: dòng xem trước lấy đúng điểm và mảng sáng nhất trong thư.
  const { letter } = composeLetter(BOOKS, 'week', '2026-12-28', '2027-01-03', '2027-01-04'); assert.match(letterLine(letter), new RegExp(`^${letter.score} điểm, sáng nhất là .+\\.$`)); assert.ok(letter.body.includes(/sáng nhất là (.+)\./.exec(letterLine(letter))[1])); assert.equal(letterLine({ body: '', score: null }), 'Kỳ này dữ liệu còn thưa, Cò viết vài dòng.');
  const events = lifeTimeline(BOOKS, T); assert.ok(events.length); for (const event of events) { assert.ok(milestoneTitle(event)); assert.doesNotMatch(milestoneTitle(event), /^(Lên cấp|Kỷ lục)/); assert.ok(milestoneKind(event)); }
  assert.equal(milestoneTitle({ id: 'goal-1', kind: 'goal', title: 'Hoàn thành mục tiêu: Để dành 3 triệu' }), 'Để dành 3 triệu'); assert.equal(milestoneKind({ id: 'bucket-1', kind: 'goal' }), 'Đã trải nghiệm');
});

test('Trang Tiến độ: nối đúng kiểu dáng, màu, thanh đáy, lối tắt cũ; không còn lớp của trang cũ', () => {
  const css = src('app/progress-bento.css'), kit = src('app/habit-bento.css'), shell = src('components/progress-workspace.tsx');
  const parts = ['parts', 'week', 'road', 'feats', 'look'].map(name => src(`components/progress-${name}.tsx`)), all = [shell, ...parts].join('\n');
  assert.match(css, /ScreenBench · Color Bento, MIT, Copyright \(c\) 2026 ScreenBench/); assert.match(shell, /ScreenBench/);
  for (const file of ['app/layout.tsx', 'web-pages/app-styles.ts']) assert.match(src(file), /habit-bento\.css";\n\s*import "(\.\/|\.\.\/app\/)progress-bento\.css";/, file);
  assert.match(shell, /<BentoDock label="Phần" accent="lime"/); assert.match(src('app/page.tsx'), /<ProgressWorkspace [^\n]*notify=\{setToast\}/);
  // Lối tắt ở màn hình chính và Cò Vàng vẫn gọi theo tên mục cũ.
  const entry = /const ENTRY[^\n]*= \{(.+)\};/.exec(shell)[1]; for (const old of ['week', 'letters', 'road', 'records', 'timeline', 'badges', 'level']) assert.match(entry, new RegExp(`\\b${old}: \\{ part: '`), old);
  const quick = [...src('lib/app-quick-actions.ts').matchAll(/app:'progress',view:'(\w+)'/g)].map(hit => hit[1]); assert.ok(quick.length); for (const view of quick) assert.match(entry, new RegExp(`\\b${view}:`), view);
  for (const at of ['records', 'level', 'timeline']) assert.ok(all.includes(`data-part="${at}"`), at);
  // Lời báo đứng trên thanh đáy; cử chỉ dọc trên chồng thẻ vẫn cuộn trang.
  assert.match(css, /\.iphone-shell:has\(\.progress-app\) \.ios-toast \{[^}]*bottom: calc\(max\(12px, env\(safe-area-inset-bottom, 0px\)\) \+ 82px\)/); assert.match(css, /\.td-deck \{[^}]*touch-action: pan-y;/);
  assert.match(css, /prefers-reduced-motion: no-preference/); assert.match(css, /html:not\(\[data-reduce-motion="true"\]\)/); assert.match(parts[1], /!calmMotion\(\)/);
  for (const old of ['progress-hero', 'score-areas', 'badge-grid', 'level-ladder', 'p30-grid', 'record-list', 'timeline-list', 'weekly-card', 'commit-card', 'coach-letters']) { assert.ok(!all.includes(old), old); assert.ok(!src('app/life-items.css').includes('.' + old), old + ' không còn kiểu cũ'); }
  for (const gone of ['components/progress-more.tsx', 'components/coach-panels.tsx']) assert.ok(!existsSync(new URL('../' + gone, import.meta.url)), gone);
  // Mỗi lớp td- viết trong trang đều có kiểu dáng và ngược lại; lớp tq- mượn của trang Thói quen thì bên đó phải có.
  const named = (text, kind) => new Set(text.match(new RegExp(`(?<![\\w-])${kind}-[a-z0-9]+(?:-[a-z0-9]+)*`, 'g'))), styled = (text, kind) => new Set(text.replace(/\/\*[\s\S]*?\*\//g, '').match(new RegExp(`(?<=\\.)${kind}-[a-z0-9]+(?:-[a-z0-9]+)*`, 'g')));
  assert.deepEqual([...styled(css, 'td')].filter(name => !named(all, 'td').has(name)), [], 'kiểu dáng thừa'); assert.deepEqual([...named(all, 'td')].filter(name => !styled(css, 'td').has(name)), [], 'lớp chưa có kiểu dáng');
  assert.deepEqual([...named(all, 'tq')].filter(name => !styled(kit + css, 'tq').has(name)), [], 'lớp mượn của trang Thói quen');
});

test('Trang Tiến độ dùng được từ đầu tới cuối', async () => {
  const runtime = new URL('../.sites-runtime/', import.meta.url); await mkdir(runtime, { recursive: true }); const dir = await mkdtemp(new URL('progress-ui-', runtime));
  const stub = { account: 'const guest={isMember:false,session:{account:null}};export const useAccount=()=>guest;', life: 'const life={ready:true,values:{finance:null},conflicts:{}};export const useLife=()=>life,LifeSaveStatus=()=>null;', water: 'const water={ready:true,rows:[],goal:2000};export const useMealWater=()=>water,WaterEnergyPanel=()=>null;' };
  try {
    const outfile = dir + '/smoke.mjs';
    await build({ entryPoints: [new URL('./progress-ui-smoke.tsx', import.meta.url).pathname], outfile, bundle: true, platform: 'node', format: 'esm', packages: 'external', jsx: 'automatic', logLevel: 'warning', plugins: [{ name: 'stubs', setup(api) {
      for (const [name, filter] of [['account', /^\.\/account-provider$/], ['life', /^\.\/life-workspace$/], ['water', /^\.\/wellness-panel$/]]) api.onResolve({ filter }, () => ({ path: name, namespace: 'khach' }));
      api.onLoad({ filter: /.*/, namespace: 'khach' }, ({ path }) => ({ contents: stub[path], loader: 'js' }));
    } }] });
    const result = await promisify(execFile)(process.execPath, [outfile], { cwd: new URL('../', import.meta.url), maxBuffer: 2 * 1024 * 1024 }); console.log(result.stdout.trim());
  } finally { await rm(dir, { recursive: true, force: true }); }
});
