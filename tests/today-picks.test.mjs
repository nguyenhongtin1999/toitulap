import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync, readFileSync} from 'node:fs';
import {TODAY_PICKS} from '../content/today-picks.ts';
import {CITY_PLACES, TODAY_PLACES} from '../content/today-places.ts';
import {PICK_LISTS, QUESTION_TEXT, TODAY_PLAN} from '../content/today-questions.ts';
import {costText, daysBetween, daysToTet, fillText, findPick, isPickSlot, messagesOf, minutesToLeave, momentNote, nextSlot, pickArt, pickClock, pickLink, pickQuestions, pickReason, pickSky, questionNote, questionRows, reminderTimes, shiftDay, sunset, timeText, tonesOf} from '../lib/today-picks.ts';
import {chosenIn, emptyPicksBook, PICKS_KEEP_DAYS, readPicksBook, recentPicks, setChosen, setHidden} from '../lib/today-picks-book.ts';
import {emptyDayRhythm} from '../lib/day-rhythm.mjs';
import {BOOK_PARTS, isBookPart} from '../lib/today-book.ts';
import {P30_TASKS} from '../lib/program30.ts';
import {EXPLORE_EDITORIAL, EXPLORE_PODCASTS, EXPLORE_VIDEOS} from '../content/explore-catalog.ts';

const read = path => readFileSync(new URL('../' + path, import.meta.url), 'utf8');
const SLOTS = ['overnight', 'early', 'morning', 'noon', 'afternoon', 'homeward', 'evening', 'winddown'];
const PLANS = {
  none: {},
  work: {mode: 'worker', wakeAt: '06:30', startAt: '08:00', endAt: '17:30', sleepAt: '23:00', commuteMinutes: 25, days: [1, 2, 3, 4, 5]},
  school: {mode: 'student', wakeAt: '05:50', startAt: '07:00', endAt: '17:00', sleepAt: '23:30', commuteMinutes: 20, days: [1, 2, 3, 4, 5, 6]},
  night: {mode: 'night', wakeAt: '14:00', startAt: '22:00', endAt: '06:00', sleepAt: '07:30', commuteMinutes: 20, days: [0, 1, 2, 3, 4, 5, 6]},
};
const rhythm = name => { const base = emptyDayRhythm(); return {...base, settings: {...base.settings, ...PLANS[name]}}; };
const at = (day, time) => Date.parse(`${day}T${time}:00+07:00`);
const clockAt = (plan, day, time, preview = null) => pickClock(at(day, time), rhythm(plan), preview);
const settings = (more = {}) => ({city: 'can-tho', sky: null, hidden: new Set(), recent: new Map(), ...more});
const ids = question => question.picks.map(pick => pick.id);
const ask = (clock, id, more) => pickQuestions(clock, settings(more)).find(question => question.id === id);
const MONDAY = '2027-01-04', SUNDAY = '2027-01-03';
const ALL = [...TODAY_PICKS, ...TODAY_PLACES];

test('mỗi gợi ý một mã, có hình thật trong app, chữ không còn chỗ trống', () => {
  assert.equal(new Set(ALL.map(pick => pick.id)).size, ALL.length, 'không trùng mã');
  assert.ok(TODAY_PICKS.length > 600 && TODAY_PLACES.length >= 90, 'đủ nhiều để mỗi ngày một khác');
  const missing = ALL.filter(pick => !existsSync(new URL(`../public/today-picks/${pickArt(pick)}.webp`, import.meta.url)));
  assert.deepEqual(missing.map(pick => pick.id), []);
  for (const pick of ALL) {
    for (const key of ['name', 'line']) assert.ok(pick[key]?.trim(), `${pick.id}.${key}`);
    const words = JSON.stringify([pick.line, pick.tip, pick.opener, pick.fact].map(text => text && fillText(text, MONDAY, 'can-tho')));
    assert.doesNotMatch(words, /[{}]|undefined|NaN/, pick.id);
    if (pick.price) assert.ok(pick.price[0] <= pick.price[1], `${pick.id} giá từ thấp tới cao`);
    if (pick.shopping) assert.ok(pick.steps?.length, `${pick.id} có đồ cần mua thì có cách nấu`);
  }
});

test('không còn câu đố, đố vui trong bất kỳ gợi ý hay câu hỏi nào', () => {
  const all = ['content/today-picks.ts', 'content/today-questions.ts', 'content/today-places.ts', 'lib/today-picks.ts', 'components/today-picks.tsx', 'components/today-picks-sheets.tsx'].map(read).join('\n').normalize('NFC');
  assert.doesNotMatch(all, /câu đố|đố vui|đố chữ|giải đố|đố mẹo|trắc nghiệm|đố nhau/i);
});

test('mỗi danh sách chỉ gồm gợi ý có thật, và gợi ý nào cũng có chỗ xuất hiện', () => {
  const used = new Set();
  for (const [name, list] of Object.entries(PICK_LISTS)) {
    for (const id of [...list.ids, ...list.kinds.flatMap(kind => kind.ids)]) { if (id !== '@city') { assert.ok(findPick(id), `${name}: ${id}`); used.add(id); } }
    for (const kind of list.kinds) for (const id of kind.ids) assert.ok(id === '@city' || list.ids.includes(id), `${name}: lọc “${kind.label}” có ${id} ngoài danh sách`);
  }
  for (const places of Object.values(CITY_PLACES)) for (const id of [...places.early, ...places.day, ...places.evening]) { assert.ok(findPick(id), id); used.add(id); }
  assert.deepEqual(ALL.filter(pick => !used.has(pick.id)).map(pick => pick.id), []);
  for (const [name, slot] of Object.entries(TODAY_PLAN)) for (const [id, , , list] of slot.rows) { assert.ok(QUESTION_TEXT[id], `${name}: ${id}`); assert.ok(PICK_LISTS[list], `${name}: ${list}`); }
});

test('cả năm, khung giờ nào, lịch nào cũng có đủ thứ để chọn, không chỉ chuyện ăn uống', () => {
  for (let day = '2027-01-01'; day < '2028-01-01'; day = shiftDay(day, 11)) for (const plan of Object.keys(PLANS)) for (const slot of SLOTS) {
    const clock = pickClock(at(day, '12:00'), rhythm(plan), slot), questions = pickQuestions(clock, settings()), name = `${day} ${plan} ${slot}`;
    assert.ok(questions.length >= 5, `${name}: ${questions.length} câu`);
    assert.equal(new Set(questions.map(question => question.id)).size, questions.length, `${name}: câu không lặp`);
    assert.ok(questions.filter(question => !['eat', 'drink', 'dinner', 'tomorrow'].includes(question.id)).length >= 3, `${name}: có chuyện ngoài ăn uống`);
    for (const question of questions) {
      assert.ok(question.picks.length >= 4 && question.fit >= 3, `${name} ${question.id}: ${question.picks.length}, hợp ${question.fit}`);
      assert.equal(new Set(ids(question)).size, question.picks.length, `${name} ${question.id}: gợi ý không lặp`);
      const reason = pickReason(clock, question.id, question.picks[0], settings()); assert.ok(reason && !/undefined|NaN|null/.test(reason), `${name} ${question.id}: ${reason}`);
      const note = questionNote(clock, question.id, settings()); assert.doesNotMatch(note.lead + note.note, /undefined|NaN|null|\{/, `${name} ${question.id}`);
    }
  }
});

test('trong ngày thứ tự đứng yên, sang ngày khác thì đổi', () => {
  const first = clockAt('work', MONDAY, '06:40'), later = clockAt('work', MONDAY, '06:44');
  assert.deepEqual(ids(ask(first, 'eat')), ids(ask(later, 'eat')));
  assert.notDeepEqual(ids(ask(first, 'eat')).slice(0, 8), ids(ask(clockAt('work', '2027-01-05', '06:40'), 'eat')).slice(0, 8));
});

test('bám Giờ sinh hoạt: còn bao lâu phải đi, hết giờ làm về tới nhà lúc nào', () => {
  const morning = clockAt('work', MONDAY, '06:40');
  assert.equal(minutesToLeave(morning), 55);
  assert.match(momentNote(morning).lead, /Còn 55 phút nữa phải đi làm/);
  const evening = clockAt('work', MONDAY, '17:35'), cooked = ask(evening, 'eat').picks.find(pick => pick.how === 'cook' && pick.minutes === 30);
  assert.equal(evening.slot, 'homeward');
  assert.equal(pickReason(evening, 'eat', cooked, settings()), 'Nấu món này thì 18:30 có cơm.');
  // Chưa đặt giờ thì không đoán giờ đi làm.
  const plain = clockAt('none', MONDAY, '06:40');
  assert.equal(minutesToLeave(plain), null);
  assert.doesNotMatch(JSON.stringify([momentNote(plain), questionNote(plain, 'eat', settings())]), /đi làm|tan làm|đi học/);
});

test('ngày nghỉ, cuối tuần thì hỏi kiểu ngày nghỉ; vào làm rồi thì thôi hỏi mặc gì, mang gì', () => {
  assert.equal(clockAt('work', SUNDAY, '09:00').plan, 'off');
  assert.equal(clockAt('none', SUNDAY, '09:00').plan, 'off');
  const before = questionRows(clockAt('work', MONDAY, '07:10')).map(([id]) => id), after = questionRows(clockAt('work', MONDAY, '08:30')).map(([id]) => id);
  assert.ok(before.includes('wear') && before.includes('bring'));
  assert.ok(!after.includes('wear') && !after.includes('bring'));
});

test('ca đêm tính theo giờ vào ca, hết ca, giờ dậy', () => {
  const slot = (time, day = '2027-01-05') => clockAt('night', day, time).slot, clock = clockAt('night', '2027-01-05', '02:40');
  assert.equal(clock.plan, 'night');
  assert.equal(slot('23:00'), 'winddown', 'mới vào ca');
  assert.equal(slot('02:40'), 'overnight', 'giữa ca');
  assert.equal(slot('05:20'), 'early', 'sắp hết ca');
  assert.equal(slot('06:40'), 'morning', 'vừa hết ca');
  assert.equal(slot('11:00'), 'noon', 'đang ngủ');
  assert.equal(slot('14:30'), 'afternoon', 'mới dậy');
  assert.equal(slot('20:30'), 'evening', 'chuẩn bị đi');
});

test('đúng mùa, đúng thứ, đúng dịp Tết', () => {
  for (const pick of ALL.filter(pick => pick.weekdays)) for (const weekday of pick.weekdays) assert.ok(weekday >= 0 && weekday <= 6, pick.id);
  const dragon = TODAY_PLACES.find(pick => pick.weekdays?.length && pick.weekdays.length < 3 && CITY_PLACES['da-nang'].evening.includes(pick.id));
  const has = day => pickQuestions(clockAt('none', day, '18:30'), settings({city: 'da-nang'})).some(question => ids(question).includes(dragon.id));
  assert.ok(has('2027-01-09') || has('2027-01-10'), `${dragon.name} có vào cuối tuần`);
  assert.ok(!has('2027-01-05'), `${dragon.name} không có vào thứ Ba`);
  // Mùng 1 Tết Đinh Mùi là 6/2/2027.
  assert.equal(daysToTet('2027-01-04'), 33); assert.equal(daysToTet('2027-02-06'), null);
  assert.ok(ask(clockAt('work', MONDAY, '17:35'), 'tet'), 'gần Tết thì có câu chuẩn bị Tết');
  assert.equal(ask(clockAt('work', '2027-06-07', '17:35'), 'tet'), undefined, 'giữa năm thì không');
  assert.equal(fillText('Rằm là {15 Chạp}', MONDAY, 'can-tho'), 'Rằm là 22/1');
  const month = pick => pick.months && !(pick.months[0] <= pick.months[1] ? 1 >= pick.months[0] && 1 <= pick.months[1] : 1 >= pick.months[0] || 1 <= pick.months[1]);
  const january = new Set(SLOTS.flatMap(slot => pickQuestions(pickClock(at(MONDAY, '12:00'), rhythm('none'), slot), settings()).flatMap(ids)));
  assert.deepEqual(ALL.filter(pick => month(pick) && january.has(pick.id)).map(pick => pick.id), [], 'tháng 1 không mời đồ trái mùa');
});

test('trời mưa thì chỗ ngoài trời lùi xuống; không có dự báo thì không nhắc tới trời', () => {
  const clock = clockAt('work', MONDAY, '17:35'), wet = pickSky({temperature: 26, code: 63, isDay: true, max: 29, min: 23, forecastDay: MONDAY, ahead: [{day: MONDAY, code: 63, rain: 90}]}, MONDAY);
  assert.ok(wet.raining && wet.wet);
  const first = (sky, tag) => ask(clock, 'go', {sky}).picks.slice(0, 6).filter(pick => pick.tags?.includes(tag)).length;
  assert.equal(first(wet, 'outdoor'), 0);
  assert.ok(first(wet, 'indoor') >= first(null, 'indoor'));
  assert.equal(pickSky({temperature: 26, code: 63, isDay: true, max: 29, min: 23, forecastDay: '2027-01-03'}, MONDAY), null, 'dự báo của ngày khác thì bỏ');
  for (const question of pickQuestions(clock, settings())) for (const pick of question.picks) assert.doesNotMatch(pickReason(clock, question.id, pick, settings()), /mưa|°/, pick.id);
});

test('món hôm qua lùi về cuối, món bảo đừng gợi ý thì biến mất', () => {
  const clock = clockAt('work', MONDAY, '17:35'), all = ids(ask(clock, 'eat')), first = all[0];
  const again = ask(clock, 'eat', {recent: new Map([[first, 1]])});
  assert.ok(ids(again).indexOf(first) >= again.fit - 1, 'món vừa ăn hôm qua đứng cuối nhóm hợp giờ');
  assert.equal(ids(again).length, all.length);
  assert.ok(!ids(ask(clock, 'eat', {hidden: new Set([first])})).includes(first));
  assert.equal(ask(clock, 'eat', {hidden: new Set(all)}), undefined, 'ẩn hết một câu thì bỏ câu đó, trang vẫn chạy');
});

test('sổ nhớ: ghi, đổi, bỏ chọn, tự dọn sau mười ngày, bản hỏng không làm đứng trang', () => {
  let book = setChosen(emptyPicksBook(), MONDAY, 'morning', 'eat', 'phobo');
  book = setChosen(book, MONDAY, 'morning', 'wear', 'macthun'); book = setChosen(book, MONDAY, 'morning', 'eat', 'xoiman');
  assert.deepEqual(chosenIn(book, MONDAY, 'morning'), {wear: 'macthun', eat: 'xoiman'});
  assert.deepEqual(chosenIn(book, MONDAY, 'noon'), {});
  assert.deepEqual(readPicksBook(JSON.stringify(book)), book);
  assert.deepEqual([...recentPicks(book, '2027-01-05')].sort(), [['macthun', 1], ['xoiman', 1]]);
  assert.equal(recentPicks(book, MONDAY).size, 0, 'hôm nay chưa tính là hôm trước');
  const later = setChosen(book, shiftDay(MONDAY, PICKS_KEEP_DAYS), 'morning', 'eat', 'bunbo');
  assert.deepEqual(Object.keys(later.days), [shiftDay(MONDAY, PICKS_KEEP_DAYS)]);
  assert.deepEqual(setChosen(setChosen(book, MONDAY, 'morning', 'eat', null), MONDAY, 'morning', 'wear', null), emptyPicksBook());
  for (const bad of [null, '', '{', '[]', '7', '{"v":2}', '{"v":1,"days":[],"hidden":{}}', '{"v":1,"days":{"hôm nay":{"morning":{"eat":"phobo"}},"2027-01-04":{"khuya":{"eat":"phobo"},"noon":{"eat":"<b>"}}}}']) assert.deepEqual(readPicksBook(bad), emptyPicksBook(), String(bad));
  const hidden = setHidden(setHidden(emptyPicksBook(), 'phobo', true), 'phobo', true);
  assert.deepEqual(hidden.hidden, ['phobo']); assert.deepEqual(setHidden(hidden, 'phobo', false).hidden, []);
});

test('bản đồ, tìm chỗ xem và nơi mở trong app đều đúng chỗ', () => {
  const page = read('app/page.tsx'), entries = new Map([...EXPLORE_EDITORIAL, ...EXPLORE_PODCASTS, ...EXPLORE_VIDEOS].map(entry => [entry.id, entry]));
  for (const pick of ALL) {
    const link = pickLink(pick);
    if (link) { const url = new URL(link.url); assert.equal(url.protocol, 'https:', pick.id); assert.ok(link.label, pick.id); }
    if (!pick.open) continue;
    const {app, kind, ref, label} = pick.open; assert.ok(label, pick.id);
    if (kind === 'explore-entry') assert.ok(entries.has(ref), `${pick.id}: ${ref} có trong Khám phá`);
    else if (app !== 'music') assert.ok(kind === 'app' || page.includes(`'${kind}'`) || ['life:', 'wallet:', 'people:'].some(name => kind.startsWith(name) && page.includes(`'${name}'`)), `${pick.id}: trang chính biết mở ${kind}`);
  }
});

test('lời nhắc: bốn giờ sắp tới, qua nửa đêm thì sang ngày mai', () => {
  const now = reminderTimes(clockAt('work', MONDAY, '17:35'));
  assert.equal(now.length, 4); assert.ok(now.every(row => row.day === MONDAY && row.time > '17:35'), JSON.stringify(now));
  const late = reminderTimes(clockAt('work', MONDAY, '23:50'));
  assert.equal(late.length, 4); assert.ok(late.every(row => row.day === '2027-01-05' && /^\d\d:\d\d$/.test(row.time)), JSON.stringify(late));
});

test('màu ba thẻ cạnh nhau không trùng, khung kế tiếp nối đúng vòng ngày', () => {
  for (const question of pickQuestions(clockAt('work', MONDAY, '11:40'), settings())) { const tones = tonesOf(question.picks, 3); tones.forEach((tone, i) => { if (i % 3) assert.notEqual(tone, tones[i - 1]); if (i >= 3) assert.notEqual(tone, tones[i - 3]); }); }
  assert.equal(nextSlot(clockAt('work', MONDAY, '11:40')).slot, 'afternoon');
  const night = nextSlot(clockAt('work', MONDAY, '22:30')); assert.equal(night.slot, 'morning'); assert.equal(night.when, 'Sáng mai, 6:30');
  assert.ok(SLOTS.every(isPickSlot) && !isPickSlot('nightshift'));
  assert.ok(Math.abs(sunset(MONDAY, 'can-tho') - (17 * 60 + 45)) < 12, 'mặt trời lặn ở Cần Thơ đầu tháng 1');
  assert.equal(daysBetween('2026-12-31', '2027-01-01'), 1);
});

test('câu nhắn sẵn có đủ cho ngày thường và dịp Tết, chi phí nói gọn một dòng', () => {
  for (const pick of ALL.filter(pick => pick.messages)) { assert.ok(messagesOf(pick, '2027-06-07').length >= 1, pick.id); assert.ok(messagesOf(pick, MONDAY).length >= messagesOf(pick, '2027-06-07').length, pick.id); }
  for (const pick of ALL) { const text = costText(pick, 'eat'); assert.ok(text.length <= 60, `${pick.id}: ${text}`); assert.doesNotMatch(text + timeText(pick), /undefined|NaN/, pick.id); }
});

test('trang gợi ý nằm ở gói riêng, chỉ nhắc khi người dùng đặt, không tự thêm việc hay điểm danh', () => {
  const page = read('components/today-picks.tsx'), sheets = read('components/today-picks-sheets.tsx');
  assert.match(read('app/app-screens.tsx'), /today:moduleLoader\(\(\)=>import\("\.\.\/components\/today-picks"\)\)/);
  assert.doesNotMatch(page + sheets, /addTask|onChange=\{items|toggleCheck|streak|điểm danh(?!,)/i);
  assert.equal(page.match(/saveReminders\(/g).length, 2, 'lời nhắc chỉ được ghi khi bấm Nhắc hoặc Bỏ nhắc');
  // Sổ ghi vẫn còn đủ: bản tin, ghi nhanh, nước, bữa ăn, thói quen, việc nhà, viết buổi tối, xếp khung giờ.
  for (const part of ['brief', 'log', 'water', 'meals', 'habits', 'chores', 'evening', 'blocks']) assert.match(sheets, new RegExp(`\\['${part}', '`), part);
});

test('Sổ ghi: chọn phần nào hiện đúng phần đó, nút trở về nằm trên thanh tiêu đề, lộ trình 30 ngày mở thẳng Viết buổi tối', () => {
  const css = read('app/today-bold.css'), day = read('components/day-workspace.tsx'), page = read('app/page.tsx');
  for (const part of BOOK_PARTS.filter(part => part !== 'habits' && part !== 'chores')) assert.ok(css.includes(`.today-book[data-part="${part}"]:has(`), part);
  assert.match(day, /const inside=\['daily','goal','review'\]\.includes\(tab\);/); assert.match(day, /onBackChange\?\.\(\(\)=>setTab\(initial\)\)/);
  assert.match(page, /onBackChange=\{registerDayBack\}/); assert.match(page, /: dayPageOpen \? \(\) => dayBack\.current\?\.\(\)/); assert.match(page, /\|\| dayPageOpen \|\|/);
  // Nút cuối hàng thẻ là hình quyển sổ, không trùng nút “…” của thanh tiêu đề; ở trang nào bấm vào cũng có Sổ ghi.
  assert.match(day, /onClick=\{\(\)=>setMore\(true\)\}><NotebookPen size=\{17\}\/><\/button><\/nav>/); assert.match(day, /<Glyph size=\{17\}\/>/); assert.doesNotMatch(day, /MoreHorizontal/);
  // Biểu tượng Sổ ghi cùng cỡ và cùng màu với ba biểu tượng bên cạnh, ở cả trang Hôm nay lẫn Nhật ký, Lịch.
  const top = read('app/today-picks-top.css'), genz = read('app/records-genz.css');
  assert.match(top, /\.day-navigation button svg \{ flex: none; width: 19px; height: 19px; \}/); assert.match(top, /\.workspace-segment button \{[^}]*color: var\(--tp-text\)/); assert.match(top, /> \.life-icon \{[^}]*color: var\(--tp-text\)/);
  assert.match(genz, /\.workspace-segment button \{[^}]*color:var\(--rg-muted\)/); assert.match(genz, /\.day-navigation>\.life-icon \{[^}]*color:var\(--rg-muted\)/);
  assert.match(day, /<div className="workspace-menu"><button onClick=\{\(\)=>\{if\(initial==='light'\|\|!onOpenBook\)openBook\(null\);else\{setMore\(false\);onOpenBook\(\);\}\}\}>/);
  assert.match(page, /onOpenBook=\{\(\)=>openMiniApp\('today',undefined,undefined,undefined,\{quickView:'daily'\}\)\}/);
  const evening = Object.values(P30_TASKS).flat().filter(task => task.target.app === 'today');
  assert.ok(evening.length >= 6 && evening.every(task => task.target.view === 'evening' && isBookPart(task.target.view)));
  assert.ok(!isBookPart('new-entry') && !isBookPart(undefined));
});

test('cửa sổ: cửa vuông bốn ô kính, mặt trời và mặt trăng luôn nằm gọn trong một ô, mọc và lặn sát đồi', () => {
  const code = read('components/today-window.tsx'), css = read('app/today-picks.css');
  const light = Object.fromEntries([...code.slice(code.indexOf('const LIGHT'), code.indexOf('const SILL')).matchAll(/(\w+): \[([\d.]+), ([\d.]+)\]/g)].map(([, slot, x, y]) => [slot, [Number(x), Number(y)]]));
  assert.deepEqual(Object.keys(light).sort(), [...SLOTS].sort());
  for (const [slot, [x, y]] of Object.entries(light)) { assert.ok(Math.abs(x - 25.1) < 3 || Math.abs(x - 74.1) < 3, `${slot}: giữa ô trái hay ô phải`); assert.ok(y < 31 || ['early', 'homeward'].includes(slot) && y > 65, `${slot}: ô trên, riêng lúc mọc và lặn ở ô dưới`); }
  // Ô kính phẳng cạnh, khớp khung vuông; không còn vòm.
  assert.match(css, /\.tp-pane \{ position: absolute; left: 30\.1%; top: 7\.4%; width: 40%; height: 76\.4%; overflow: hidden; border-radius: 2px; \}/);
  for (const name of ['window-day', 'window-night', 'sun', 'sun-cool', 'moon', 'cloud']) assert.ok(existsSync(new URL(`../public/today-picks/scene/${name}.webp`, import.meta.url)), name);
});
