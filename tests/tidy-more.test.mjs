import test from 'node:test';
import assert from 'node:assert/strict';
import { checkLifeChange } from '../lib/life-spaces.ts';
import { addDays, sleepChange } from '../lib/health-records.ts';
import { eventChange, assetChange } from '../lib/money-more.ts';
import { calmLogChange } from '../lib/calm.ts';
import { memoryProfileChange } from '../lib/memories.ts';
import { memoryChange } from '../lib/reflect.ts';
import { composeLetter } from '../lib/coach.ts';
import { yearReview, yearStory } from '../lib/review.ts';
import { correlations, moodTodayChange } from '../lib/wellbeing-more.ts';
import { yearJournalHtml } from '../lib/print-books.ts';
import { badges } from '../lib/self-score.ts';
import { practiceChange, goalChange } from '../lib/growth.ts';
import { contentChange, visionChange } from '../lib/growth-more.ts';
import { personChange, contactChange } from '../lib/people.ts';
import { packChange, logChange } from '../lib/workouts.ts';
import {
  TRIP_TASK_IDEAS, addTripTasks, toggleTripTask, removeTripTask, missingTripIdeas, tripTaskProgress,
  emptyLostInfo, lostInfoChange, lostInfoOf, lostFilledCount, calmLetterParagraph, yearCalm, yearMemories,
  memoryCardText, quickBreathLog, moodBeforeFromToday, tidyBadgeCounts, toolCounts,
} from '../lib/tidy-more.ts';

const T = '2026-12-03';
const store = (space, changes, items = []) => {
  const map = new Map(items.map(i => [i.id, i]));
  for (const c of changes) { const r = checkLifeChange(space, c); assert.equal(r.ok, true, space + ' ' + JSON.stringify(c).slice(0, 160) + ' ' + (r.reason ?? '')); if (r.change.deleted) map.delete(c.id); else map.set(c.id, { ...r.change }); }
  return [...map.values()];
};
const trip = { name: 'Đà Lạt cuối năm', eventDate: '2026-12-20', note: '', closed: false, trip: { destination: 'Đà Lạt', endDate: '2026-12-23', savingsTarget: null, saved: 0 } };

test('trip tasks: add ideas once, toggle, remove, and stay within the event size limit', () => {
  let { ev, added } = addTripTasks(trip, ['Đặt vé đi và về', '  đặt VÉ đi và về ', '', 'Gửi chìa khoá cho Lan']);
  assert.equal(added, 2); assert.deepEqual(ev.trip.tasks.map(t => t.title), ['Đặt vé đi và về', 'Gửi chìa khoá cho Lan']);
  ev = toggleTripTask(ev, 1);
  assert.deepEqual(tripTaskProgress(ev), { done: 1, total: 2 });
  assert.ok(!missingTripIdeas(ev).includes('Đặt vé đi và về'));
  const full = addTripTasks(ev, [...TRIP_TASK_IDEAS, ...Array.from({ length: 20 }, (_, i) => `Việc thêm số ${i + 1} cho chuyến đi xa ngày cuối năm`)]);
  assert.equal(full.ev.trip.tasks.length, 20); assert.equal(full.full, true);
  const saved = store('money', [eventChange(null, full.ev)]);
  assert.equal(saved[0].data.trip.tasks.length, 20);
  ev = removeTripTask(removeTripTask(ev, 0), 0);
  assert.equal('tasks' in ev.trip, false, 'no empty list is stored');
  assert.equal(checkLifeChange('money', eventChange(null, { ...trip, trip: { ...trip.trip, tasks: [{ title: 'A', done: false }, { title: 'a', done: true }] } })).ok, false, 'duplicates are rejected');
});

test('lost-items info lives in the papers book and counts the three key fields', () => {
  assert.deepEqual(lostInfoChange(emptyLostInfo()), { id: 'lost-guide', deleted: true });
  let papers = store('papers', [lostInfoChange({ ...emptyLostInfo(), bankHotline: '1900 54 54 13<b>', phoneSerial: '35-209900-176148-1' })]);
  const info = lostInfoOf(papers);
  assert.equal(info.bankHotline, '1900 54 54 13'); assert.equal(lostFilledCount(info), 2);
  papers = store('papers', [lostInfoChange({ ...info, backupDocsLocation: 'Bản chụp trong hộp thư, bản giấy ở ngăn kéo bàn' })], papers);
  assert.equal(lostFilledCount(lostInfoOf(papers)), 3);
  assert.equal(tidyBadgeCounts({ papers }, T).lostFilled, 3);
  assert.equal(checkLifeChange('papers', { id: 'lost-guide', kind: 'lostinfo', day: null, data: emptyLostInfo() }).ok, false);
});

test('weekly letter gains a Bình Yên paragraph, and a calm-only week still gets a letter', () => {
  const from = '2026-11-23', to = '2026-11-29';
  const mood = store('mood', [
    calmLogChange('2026-11-24', { kind: 'guided', seconds: 300, moodBefore: 2, peaceAfter: 4, detail: 'buong-bo' }),
    calmLogChange('2026-11-25', { kind: 'guided', seconds: 240, moodBefore: null, peaceAfter: 5, detail: 'buong-bo' }),
    calmLogChange('2026-11-26', { kind: 'breath', seconds: 120, moodBefore: null, peaceAfter: null, detail: 'even' }),
  ]);
  const para = calmLetterParagraph(mood, from, to);
  assert.equal(para, 'Về Bình Yên: tuần này bạn dành 11 phút qua 3 phiên, nhiều nhất là phiên chủ đích (hay nhất là “Buông bỏ”). Sau phiên, bạn tự chấm mức bình yên trung bình 4,5/5.');
  assert.match(calmLetterParagraph(store('mood', [calmLogChange('2026-11-24', { kind: 'breath', seconds: 40, moodBefore: null, peaceAfter: null, detail: 'even' })]), from, to), /40 giây qua 1 phiên.*chấm mức bình yên sau phiên/);
  const week = composeLetter({ mood }, 'week', from, to, T);
  assert.ok(week, 'calm sessions alone make a letter');
  assert.ok(week.letter.body.includes(para));
  const month = composeLetter({ mood }, 'month', '2026-11-01', '2026-11-30', T);
  assert.ok(!month.letter.body.includes('Về Bình Yên'), 'monthly letters stay as before');
  assert.equal(calmLetterParagraph(mood, '2026-12-01', '2026-12-07'), null);
});

test('year review: calm minutes by month, featured memory, and a story line for each', () => {
  const mood = store('mood', [
    calmLogChange('2026-03-02', { kind: 'breath', seconds: 600, moodBefore: null, peaceAfter: 4, detail: 'even' }),
    calmLogChange('2026-07-10', { kind: 'scene', seconds: 900, moodBefore: null, peaceAfter: 5, detail: 'rain' }),
    calmLogChange('2026-07-11', { kind: 'meditation', seconds: 300, moodBefore: null, peaceAfter: null, detail: 'body' }),
    calmLogChange('2025-07-11', { kind: 'meditation', seconds: 9000, moodBefore: null, peaceAfter: null, detail: 'body' }),
  ]);
  const c = yearCalm(mood, '2026');
  assert.deepEqual(c, { minutes: 30, sessions: 3, byKind: { scene: 1, breath: 1, meditation: 1, guided: 0 }, avgPeace: 4.5, bestMonth: 7, bestMonthMinutes: 20 });
  assert.equal(yearCalm(mood, '2024'), null);
  const reflect = store('reflect', [memoryProfileChange({ birthYear: 1998 }),
    memoryChange(null, { title: 'Bữa cơm cả nhà', story: 'Ngắn.', year: 2026, month: 3, dayOfMonth: 8, approx: false, people: '', place: '', photos: [], tag: 'family' }),
    memoryChange(null, { title: 'Chuyến Huế', story: 'Một câu chuyện dài hơn nhiều so với cái kia.', year: 2026, month: 6, dayOfMonth: null, approx: false, people: '', place: 'Huế', photos: [], tag: 'travel' }),
    memoryChange(null, { title: 'Năm khác', story: '', year: 2020, month: null, dayOfMonth: null, approx: false, people: '', place: '', photos: [], tag: 'other' })]);
  const m = yearMemories(reflect, '2026');
  assert.equal(m.total, 2); assert.deepEqual(m.featured, { id: m.featured.id, title: 'Chuyến Huế', why: 'câu chuyện kể dài nhất' });
  assert.equal(m.age, 28);
  const r = yearReview({ mood, reflect }, '2026');
  assert.equal(r.hasData, true, 'a year with only calm sessions and memories still opens');
  const story = yearStory(r);
  assert.match(story, /• Bình yên: 30 phút qua 3 phiên, mức bình yên trung bình 4,5\/5; yên nhất là tháng 7\./);
  assert.match(story, /• Ký ức: 2 ký ức của năm, nổi bật nhất là “Chuyến Huế”\./);
});

test('nap and afternoon energy pair uses only nap days and splits at 30 minutes', () => {
  let health = [];
  for (let i = 1; i <= 12; i++) {
    const day = addDays(T, -i), nap = i % 2 ? 20 : 45;
    health = store('health', [sleepChange(day, { bed: null, wake: null, quality: null, napMinutes: nap, note: '' }), { id: 'en-' + day.replace(/-/g, ''), kind: 'energy', day, data: { morning: 3, afternoon: nap > 30 ? 2 : 4, evening: null } }], health);
  }
  health = store('health', [{ id: 'en-20261101', kind: 'energy', day: '2026-11-01', data: { morning: 3, afternoon: 5, evening: null } }], health);
  const pair = correlations({ health }, T).find(p => p.key === 'nap-energy');
  assert.equal(pair.n, 12); assert.equal(pair.strength, 'clear'); assert.ok(pair.rho < -0.9);
  assert.match(pair.text, /giấc trưa dài hơn thì pin buổi chiều thường thấp hơn/);
  assert.deepEqual(pair.split, { highLabel: 'Ngủ trưa trên 30 phút', high: '2/5', lowLabel: 'Từ 30 phút trở xuống', low: '4/5' });
});

test('memory text card works without a photo and trims long stories', () => {
  const card = memoryCardText({ title: 'Tết ở nhà ngoại', story: 'Rất dài '.repeat(80), year: 2005, month: 2, dayOfMonth: 8, approx: false, people: 'Ngoại', place: 'Vĩnh Long', photos: [], tag: 'childhood' }, 1998);
  assert.equal(card.band, '8/2/2005 · Thời thơ ấu · 7 tuổi', 'the stage is dropped when the topic already says it');
  assert.ok(card.excerpt.length <= 420 && card.excerpt.endsWith('…'));
  assert.equal(card.footer, 'Cùng Ngoại · Vĩnh Long');
  assert.equal(memoryCardText({ title: 'Không năm', story: '', year: null, month: null, dayOfMonth: null, approx: false, people: '', place: '', photos: [], tag: 'other' }, null).band.startsWith('Chưa rõ năm'), true);
});

test('60-second breath: under 30 seconds is not saved, today\'s mood becomes the before score', () => {
  assert.equal(quickBreathLog(25, null, null), null);
  assert.deepEqual(quickBreathLog(60.4, 3, 4), { kind: 'breath', seconds: 60, moodBefore: 3, peaceAfter: 4, detail: 'even' });
  assert.deepEqual(quickBreathLog(95, null, null).seconds, 60);
  const mood = store('mood', [moodTodayChange(T, { feeling: 'tense', energy: null, note: '' })]);
  assert.equal(moodBeforeFromToday(mood, T), 2); assert.equal(moodBeforeFromToday(mood, '2026-12-02'), null);
  store('mood', [calmLogChange(T, quickBreathLog(45, 2, null))]);
});

test('year journal prints dreams with their tags in the order they were written', () => {
  const health = store('health', [
    { id: 'drsampledream0001', kind: 'dream', day: '2026-05-04', data: { text: 'Bay qua cánh đồng lúa', tags: ['Bay bổng', 'Bình yên'] } },
    { id: 'drsampledream0002', kind: 'dream', day: '2026-05-04', data: { text: 'Lạc trong <chợ>', tags: [] } },
  ]);
  const html = yearJournalHtml('2026', { health }, T);
  assert.match(html, /Giấc mơ · Bay bổng, Bình yên<\/p><p>Bay qua cánh đồng lúa/);
  assert.ok(html.indexOf('Bay qua') < html.indexOf('Lạc trong'));
  assert.match(html, /Lạc trong &lt;chợ&gt;/); assert.match(html, /2 giấc mơ/);
});

test('badges for features the app already had count honestly', () => {
  const money = store('money', [assetChange(null, { name: 'Tài khoản lương', kind: 'bank', amount: 12_000_000, note: '' }),
    { id: 'ssampletrial001', kind: 'sub', day: null, data: { name: 'Nhạc', kind: 'service', amount: 59000, cycle: 'monthly', nextRenewal: '2026-12-20', category: 'Giải trí', note: '', status: 'cancelled', trialEnd: '2026-11-20', registrar: '', autoRenew: false } }]);
  const learning = store('learning', [practiceChange(null, { courseId: 'csamplecourse01', minutes: 400, note: '' }, '2026-11-01'), practiceChange(null, { courseId: 'csamplecourse01', minutes: 250, note: '' }, '2026-11-02')]);
  const goals = store('goals', [goalChange(null, { title: 'Chạy 5km', detail: '', unit: '', target: null, current: 0, deadline: null, done: true, archived: true }),
    contentChange(null, { title: 'Clip nấu ăn', platform: 'TikTok', plannedDate: '2026-11-10', status: 'published', publishedDate: '2026-11-09', note: '' }),
    contentChange(null, { title: 'Ý tưởng', platform: 'YouTube', plannedDate: null, status: 'idea', publishedDate: null, note: '' }),
    visionChange('2026', { focusNote: '', items: [{ key: 'insp1', kind: 'inspiration', goalId: null, title: 'Câu nói hay', note: '' }, { key: 'insp2', kind: 'inspiration', goalId: null, title: 'Ảnh biển', note: '' }] })]);
  const people = store('people', [personChange('psamplepersona1', { name: 'Mẹ', relation: 'family', phone: '', cycleDays: 7, note: '' }), contactChange('psamplepersona1', '2026-12-01', 'call')]);
  const evening = store('evening', Array.from({ length: 7 }, (_, i) => ({ id: 'e' + addDays('2026-11-20', i), kind: 'entry', day: addDays('2026-11-20', i), data: { note: 'x', gratitude: [], oneLine: '', learned: '' } })));
  const health = store('health', [packChange('wksamplepack01', { name: 'Yoga 4 buổi', total: 4, usedBefore: 2, expiry: null, active: true, note: '' }),
    logChange(null, '2026-11-02', { name: 'Yoga', kind: 'yoga', minutes: 60, planId: null, packageId: 'wksamplepack01', note: '' }),
    logChange(null, '2026-11-05', { name: 'Yoga', kind: 'yoga', minutes: 60, planId: null, packageId: 'wksamplepack01', note: '' }),
    sleepChange('2026-11-30', { bed: null, wake: null, quality: null, napMinutes: 20, note: '' })]);
  const tools = toolCounts({ pantry: { items: [{ used: false }, { used: true }, {}] }, shopping: { activity: { events: [{ kind: 'bought', ref: 'a' }, { kind: 'bought', ref: 'a' }, { kind: 'bought', ref: 'b' }, { kind: 'paid', ref: 'c' }] } }, packing: { ready: false, activity: { events: [{ kind: 'pack-ready' }] } } });
  assert.deepEqual(tools, { pantryItems: 2, boughtCount: 2, packReady: 1 });
  const td = tidyBadgeCounts({ money, learning, goals, people, evening, health, tools }, T);
  assert.equal(td.trialsResolved, 1); assert.equal(td.cashSet, 1); assert.equal(td.practiceMinutes, 650); assert.equal(td.archived, 1);
  assert.equal(td.inspirations, 2); assert.equal(td.contentIdeas, 2); assert.equal(td.contentPublished, 1); assert.equal(td.contentOnTime, 1);
  assert.equal(td.contactsOnTrack, 1); assert.equal(td.eveningStreak, 7); assert.equal(td.workoutPacks, 1); assert.equal(td.packsUsedUp, 1); assert.equal(td.napFirst, 1);
  const keys = ['bill-first', 'trial-resolved-1', 'cash-set', 'price-first', 'price-5', 'orders-5', 'practice-600', 'inspire-3', 'archive-1', 'content-idea-1', 'content-pub-1', 'content-ontime-5', 'contacts-on-track-3', 'evening-streak-7', 'lost-ready-3', 'wpack-1', 'wpack-used-1', 'nap-1', 'pantry-1', 'pantry-15', 'bought-10', 'pack-ready-1'];
  const list = badges({ money, learning, goals, people, evening, health, tools }, T, []);
  for (const k of keys) assert.ok(list.some(b => b.key === k), k);
  const got = new Set(list.filter(b => b.unlocked).map(b => b.key));
  for (const k of ['trial-resolved-1', 'cash-set', 'practice-600', 'archive-1', 'content-idea-1', 'content-pub-1', 'evening-streak-7', 'wpack-1', 'wpack-used-1', 'nap-1', 'pantry-1', 'pack-ready-1']) assert.ok(got.has(k), k);
  for (const k of ['inspire-3', 'bill-first', 'pantry-15', 'bought-10', 'contacts-on-track-3']) assert.ok(!got.has(k), k);
  assert.equal(new Set(list.map(b => b.key)).size, list.length, 'badge keys are unique');
});
