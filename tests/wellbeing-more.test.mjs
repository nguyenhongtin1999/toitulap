import test from 'node:test';
import assert from 'node:assert/strict';
import { checkLifeChange } from '../lib/life-spaces.ts';
import { addDays, sleepChange } from '../lib/health-records.ts';
import { expenseChange, parseQuickLog } from '../lib/ledger.ts';
import { calmLogChange, cornerChange, detailLabel } from '../lib/calm.ts';
import { calmChange } from '../lib/calm-program.ts';
import { decisionChange, memoryChange } from '../lib/reflect.ts';
import {
  activeMedsText, circularClock, correlations, decisionTopicStats, emergencyChange, emergencyFilled, emergencyOf, emergencyText, emptyEmergency, lowMoodToday, mixDetail,
  moodTodayChange, napChange, napOn, napSummary, onThisDayAll, pearson, programSummary, sleepRegularity, spearman, telHref, wellbeingBadgeCounts,
} from '../lib/wellbeing-more.ts';
import { memoryTimelineHtml, yearJournalHtml } from '../lib/print-books.ts';
import { badges } from '../lib/self-score.ts';
import { smartSuggestions } from '../lib/coach.ts';
import { createCalmMixer, validMix, ambienceSamples, LAYER_GAIN, PAD_GAIN, PAD_NOTES } from '../lib/calm-mixer.mjs';

const T = '2026-12-03';
// Áp thay đổi qua đúng bộ kiểm tra của app, như khi người dùng lưu.
const store = (space, changes, items = []) => {
  const map = new Map(items.map(i => [i.id, i]));
  for (const c of changes) { const r = checkLifeChange(space, c); assert.equal(r.ok, true, space + ' ' + JSON.stringify(c).slice(0, 160) + ' ' + (r.reason ?? '')); if (r.change.deleted) map.delete(c.id); else map.set(c.id, { ...r.change }); }
  return [...map.values()];
};
const clock = m => `${String(Math.floor(m / 60) % 24).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;

test('rank correlation is robust to one huge day and to ties', () => {
  assert.equal(pearson([1, 2, 3], [2, 4, 6]).toFixed(6), '1.000000');
  assert.equal(pearson([1, 1, 1], [1, 2, 3]), null);
  assert.equal(spearman([1, 2, 3, 4, 1000], [1, 2, 3, 4, 5]), 1);
  assert.ok(Math.abs(spearman([1, 2, 2, 3], [1, 2, 2, 3]) - 1) < 1e-9);
  assert.ok(spearman([1, 2, 3, 4], [4, 3, 2, 1]) < -0.99);
});

test('sleep and mood: needs 10 shared days, then words stay cautious and show both groups', () => {
  const feelings = ['sad', 'tense', 'tired', 'steady', 'joy'];
  let health = [], mood = [];
  for (let i = 1; i <= 12; i++) {
    const day = addDays(T, -i), hours = 5 + (i % 5);
    health = store('health', [sleepChange(day, { bed: '23:00', wake: clock(23 * 60 + hours * 60), quality: null, napMinutes: null, note: '' })], health);
    mood = store('mood', [moodTodayChange(day, { feeling: feelings[i % 5], energy: null, note: '' })], mood);
  }
  const few = correlations({ health: health.slice(0, 6), mood }, T)[0];
  assert.equal(few.enough, false); assert.match(few.text, /Cần thêm 4 ngày/);
  const [sm, we, sp, cs] = correlations({ health, mood }, T);
  assert.equal(sm.key, 'sleep-mood'); assert.equal(sm.n, 12); assert.equal(sm.enough, true);
  assert.equal(sm.strength, 'clear'); assert.ok(sm.rho > 0.9);
  assert.match(sm.text, /Khá rõ trong 12 ngày: đêm ngủ dài hơn thì hôm đó tâm trạng thường tốt hơn/);
  assert.ok(sm.split); assert.match(sm.split.highLabel, /^Ngủ từ 7 giờ/); assert.match(sm.split.high, /\/5$/);
  assert.equal(we.n, 0); assert.equal(sp.n, 0);
  // Không có phiên Bình Yên nào: cặp Bình Yên–giấc ngủ nói rõ còn thiếu gì, không đưa con số.
  assert.equal(cs.enough, false); assert.equal(cs.rho, null); assert.match(cs.text, /3 ngày có phiên Bình Yên/);
});

test('water–energy uses the water goal and spending skips bills and event costs', () => {
  let health = [], money = [], mood = [];
  const water = [];
  for (let i = 1; i <= 14; i++) {
    const day = addDays(T, -i), ml = i % 2 ? 2500 : 1000;
    water.push({ id: 'w' + i, day, ml });
    health = store('health', [{ id: 'en-' + day.replace(/-/g, ''), kind: 'energy', day, data: { morning: ml > 2000 ? 4 : 2, afternoon: ml > 2000 ? 4 : 3, evening: null } }], health);
    money = store('money', [expenseChange(null, day, { amount: i % 2 ? 300000 : 50000, category: 'Ăn uống', note: '', method: null, emotion: null })], money);
    mood = store('mood', [moodTodayChange(day, { feeling: i % 2 ? 'joy' : 'tense', energy: null, note: '' })], mood);
  }
  // Tiền nhà trả qua sự kiện không được tính vào chi hằng ngày.
  money = store('money', [expenseChange(null, addDays(T, -2), { amount: 5_000_000, category: 'Nhà ở', note: '', method: null, emotion: null, eventId: 'evabcdefghijk' })], money);
  const [, we, sp] = correlations({ health, money, mood, water, waterGoal: 2000 }, T);
  assert.equal(we.n, 14); assert.equal(we.strength, 'clear'); assert.ok(we.rho > 0.9);
  assert.equal(we.split.highLabel, 'Uống từ 2.000 ml'); assert.equal(we.split.high, '4/5'); assert.equal(we.split.low, '2,5/5');
  assert.equal(sp.n, 14); assert.ok(sp.rho > 0.9); assert.match(sp.text, /ngày chi nhiều hơn thường là ngày tâm trạng tốt hơn/);
  assert.match(sp.split.highLabel, /^Chi từ 300\.000 ₫$/);
});

test('calm minutes on a day are compared with the sleep logged the next morning', () => {
  let health = [], mood = [];
  for (let i = 1; i <= 14; i++) {
    const day = addDays(T, -i), calm = i % 2 === 0;
    health = store('health', [sleepChange(addDays(day, 1), { bed: '23:30', wake: calm ? '07:30' : '06:00', quality: null, napMinutes: null, note: '' })], health);
    if (calm) mood = store('mood', [calmLogChange(day, { kind: 'breath', seconds: 600, moodBefore: null, peaceAfter: 4, detail: 'even' })], mood);
  }
  const cs = correlations({ health, mood }, T)[3];
  assert.equal(cs.key, 'calm-sleep'); assert.ok(cs.n >= 10); assert.equal(cs.enough, true); assert.ok(cs.rho > 0.9);
  assert.deepEqual([cs.split.highLabel, cs.split.high, cs.split.lowLabel, cs.split.low], ['Sau ngày có phiên', '8 giờ', 'Sau ngày không có', '6 giờ 30 phút']);
});

test('sleep regularity is circular around midnight and waits for 10 nights', () => {
  assert.deepEqual(circularClock([23 * 60 + 30, 30]), { mean: 0, deviation: 30 });
  assert.equal(circularClock([]), null);
  let health = [];
  for (let i = 0; i < 9; i++) health = store('health', [sleepChange(addDays(T, -i), { bed: i % 2 ? '23:40' : '00:20', wake: '07:00', quality: null, napMinutes: null, note: '' })], health);
  let r = sleepRegularity(health, T);
  assert.equal(r.enough, false); assert.equal(r.need, 1);
  health = store('health', [sleepChange(addDays(T, -9), { bed: '23:40', wake: '07:10', quality: null, napMinutes: null, note: '' })], health);
  r = sleepRegularity(health, T);
  assert.equal(r.enough, true); assert.equal(r.bedMean, '00:00'); assert.equal(r.bedDeviation, 20); assert.equal(r.wakeMean, '07:01'); assert.equal(r.label, 'Rất đều');
  assert.equal(wellbeingBadgeCounts({ health }, T).sleepRegular, 1);
});

test('naps live on that day\'s sleep log, keep the night data and clear cleanly', () => {
  let health = store('health', [sleepChange(T, { bed: '23:00', wake: '06:30', quality: 4, napMinutes: null, note: 'ổn' })]);
  health = store('health', [napChange(health, T, 30)], health);
  assert.equal(napOn(health, T), 30); assert.equal(health[0].data.bed, '23:00'); assert.equal(health[0].data.note, 'ổn');
  health = store('health', [napChange(health, T, null)], health);
  assert.equal(napOn(health, T), null); assert.equal(health.length, 1);
  // Chỉ có giấc trưa: bỏ đi thì xoá luôn bản ghi rỗng.
  health = store('health', [napChange(health, addDays(T, -1), 90)], health);
  assert.equal(health.length, 2);
  assert.deepEqual(napChange(health, addDays(T, -1), null), { id: 'sl-' + addDays(T, -1).replace(/-/g, ''), deleted: true });
  const s = napSummary(health, T);
  assert.equal(s.days, 1); assert.equal(s.average, 90); assert.equal(s.long, 1); assert.equal(s.week.length, 7); assert.equal(s.week[5].minutes, 90);
});

test('emergency card validates, stays one record, and fills medicines from the health book', () => {
  assert.equal(emergencyFilled(emptyEmergency()), false);
  assert.deepEqual(emergencyChange(emptyEmergency()), { id: 'emg-card', deleted: true });
  assert.equal(checkLifeChange('health', { id: 'emg-card', kind: 'emergency', day: null, data: { ...emptyEmergency(), bloodType: 'C+' } }).ok, false);
  assert.equal(checkLifeChange('health', { id: 'emg-card', kind: 'emergency', day: null, data: emptyEmergency() }).ok, false);
  assert.equal(checkLifeChange('health', { id: 'emg-other', kind: 'emergency', day: null, data: { ...emptyEmergency(), allergies: 'tôm' } }).ok, false);
  const card = { ...emptyEmergency(), bloodType: 'O+', allergies: 'Penicillin', contactName: 'Mẹ Lan', contactRelation: 'mẹ', contactPhone: '0901 234 567<script>' };
  let health = store('health', [emergencyChange(card)]);
  const saved = emergencyOf(health);
  assert.equal(saved.contactPhone, '0901 234 567'); assert.equal(telHref(saved.contactPhone), 'tel:0901234567');
  assert.match(emergencyText(saved), /Nhóm máu: O\+\nDị ứng: Penicillin\nNgười liên hệ: Mẹ Lan \(mẹ\) 0901 234 567/);
  health = store('health', [{ id: 'mabcdefghijk', kind: 'med', day: null, data: { name: 'Ventolin', dosage: '2 nhát', slots: ['sang'], startDate: '2026-11-01', endDate: null, expiry: null, note: '', active: true } },
    { id: 'mzzzzzzzzzzz', kind: 'med', day: null, data: { name: 'Kháng sinh', dosage: '', slots: ['sang'], startDate: '2026-10-01', endDate: '2026-10-07', expiry: null, note: '', active: true } }], health);
  assert.equal(activeMedsText(health, T), 'Ventolin (2 nhát)');
  assert.equal(wellbeingBadgeCounts({ health }, T).emergency, 1);
});

test('Bình Yên: naming a feeling writes today\'s mood; heavy days suggest Buông bỏ until it is done', () => {
  let mood = store('mood', [moodTodayChange(T, { feeling: 'steady', energy: 4, note: '' })]);
  assert.equal(lowMoodToday(mood, T).low, false);
  assert.equal(lowMoodToday(mood, T, 2).low, true, 'a face of 2 or less counts even before a session is saved');
  mood = store('mood', [moodTodayChange(T, { feeling: 'sad', energy: 4, note: 'mệt' })], mood);
  assert.equal(mood.length, 1); assert.equal(mood[0].data.feeling, 'sad');
  const heavy = lowMoodToday(mood, T);
  assert.equal(heavy.low, true); assert.equal(heavy.released, false);
  assert.ok(smartSuggestions({ mood }, T).some(s => s.key === 'release-low' && s.target.view === 'peace-release'));
  mood = store('mood', [calmLogChange(T, { kind: 'guided', seconds: 240, moodBefore: 2, peaceAfter: 4, detail: 'buong-bo' })], mood);
  assert.equal(lowMoodToday(mood, T).released, true);
  assert.ok(!smartSuggestions({ mood }, T).some(s => s.key === 'release-low'));
});

test('sound mixes are labelled, stored in corners and counted for the badge', () => {
  assert.equal(mixDetail('rain', 'ocean', true), 'rain-ocean-pad');
  assert.equal(mixDetail('rain', 'rain', false), 'rain');
  assert.equal(detailLabel({ kind: 'scene', detail: 'rain-ocean-pad' }), 'Mưa + Sóng biển + đệm nhạc');
  assert.equal(detailLabel({ kind: 'scene', detail: 'fire' }), 'Lửa tí tách');
  const mood = store('mood', [cornerChange(null, { name: 'Đêm mưa', sound: 'rain', sound2: 'soft', pad: true, volume: 40, breath: '478', minutes: 30 }), calmLogChange(T, { kind: 'scene', seconds: 300, moodBefore: null, peaceAfter: null, detail: 'rain-soft-pad' })]);
  const corner = mood.find(i => i.kind === 'calmcorner').data;
  assert.equal(corner.sound2, 'soft'); assert.equal(corner.pad, true);
  const plain = store('mood', [cornerChange(null, { name: 'Đơn', sound: 'ocean', volume: 40, breath: '478', minutes: 15 })])[0].data;
  assert.equal('sound2' in plain, false); assert.equal('pad' in plain, false);
  assert.equal(checkLifeChange('mood', cornerChange(null, { name: 'Trùng', sound: 'rain', sound2: 'rain', volume: 40, breath: '478', minutes: 15 })).ok, false);
  assert.equal(wellbeingBadgeCounts({ mood }, T).calmMix, 1);
});

test('7-day program summary counts sessions inside the run and keeps answers in order', () => {
  const run = { startDate: '2026-11-20', days: { 1: { answer: 'Đặt xuống chuyện cũ', completedDate: '2026-11-20' }, 2: { answer: 'Ly trà nóng', completedDate: '2026-11-22' } }, finishedAt: null, completedRuns: 1, totalAnswers: 9 };
  const mood = store('mood', [calmChange(run), calmLogChange('2026-11-21', { kind: 'breath', seconds: 300, moodBefore: 2, peaceAfter: 4, detail: 'even' }), calmLogChange('2026-11-25', { kind: 'meditation', seconds: 600, moodBefore: null, peaceAfter: 5, detail: 'body' }), calmLogChange('2026-11-10', { kind: 'breath', seconds: 900, moodBefore: null, peaceAfter: 1, detail: 'even' })]);
  const s = programSummary(run, mood, '2026-11-26');
  assert.equal(s.completed, 2); assert.equal(s.currentDay, 3); assert.equal(s.behind, 4); assert.equal(s.spanDays, 7);
  assert.equal(s.sessions, 2); assert.equal(s.minutes, 15); assert.equal(s.peace, 4.5); assert.equal(s.completedRuns, 1);
  assert.deepEqual(s.days.map(d => d.theme), ['Buông bỏ', 'Biết ơn']);
  assert.equal(programSummary(null, mood, T), null);
});

test('decision stats group by topic and only compare topics with two ratings', () => {
  const d = (topic, rating) => decisionChange(null, '2026-10-01', { title: 'Q ' + topic, topic, decision: 'chọn', reason: '', expected: '', reviewOn: null, reviewedOn: rating ? '2026-11-01' : null, outcome: '', rating, lesson: '' });
  const reflect = store('reflect', [d('money', 5), d('money', 4), d('work', 2), d('work', 3), d('health', null)]);
  const s = decisionTopicStats(reflect);
  assert.equal(s.total, 5); assert.equal(s.topicCount, 3);
  assert.deepEqual(s.topics.map(t => [t.label, t.count, t.reviewed, t.average]), [['Công việc', 2, 2, 2.5], ['Tiền', 2, 2, 4.5], ['Sức khoẻ', 1, 0, null]]);
  assert.equal(s.best.label, 'Tiền'); assert.equal(s.weakest.label, 'Công việc');
  assert.equal(wellbeingBadgeCounts({ reflect }, T).decisionTopics, 3);
});

test('on this day joins exact-date memories (round years marked) and journal entries of earlier years', () => {
  const m = (title, year, month, dayOfMonth, approx = false) => memoryChange(null, { title, story: 'Kể lại ' + title, year, month, dayOfMonth, approx, people: '', place: 'Huế', photos: [], tag: 'family' });
  const reflect = store('reflect', [m('Ngày nhập học', 2016, 12, 3), m('Đi Đà Lạt', 2024, 12, 3), m('Khoảng năm ấy', 2010, 12, 3, true), m('Khác ngày', 2020, 12, 4), m('Hôm nay', 2026, 12, 3)]);
  const evening = store('evening', [
    { id: 'e2025-12-03', kind: 'entry', day: '2025-12-03', data: { note: 'Một ngày dài.', gratitude: ['Mẹ gọi'], oneLine: 'Mưa cả ngày', learned: '' } },
    { id: 'e2026-12-03', kind: 'entry', day: '2026-12-03', data: { note: 'Hôm nay', gratitude: [], oneLine: '', learned: '' } },
    { id: 'e2025-12-02', kind: 'entry', day: '2025-12-02', data: { note: 'Hôm qua năm ngoái', gratitude: [], oneLine: '', learned: '' } },
  ]);
  const list = onThisDayAll(reflect, evening, T);
  assert.deepEqual(list.map(e => [e.kind, e.year, e.yearsAgo, e.round]), [['journal', 2025, 1, false], ['memory', 2024, 2, false], ['memory', 2016, 10, true]]);
  assert.equal(list[0].title, 'Mưa cả ngày'); assert.equal(list[0].text, 'Một ngày dài.');
});

test('printable timeline and year journal escape text, order by date and never include photo links', () => {
  const reflect = store('reflect', [
    memoryChange(null, { title: '<b>Lần đầu</b> đi làm', story: 'Dòng 1\nDòng 2', year: 2020, month: 3, dayOfMonth: 2, approx: false, people: 'An', place: 'Q1', photos: [], tag: 'work' }),
    memoryChange(null, { title: 'Bé tí', story: '', year: 2001, month: null, dayOfMonth: null, approx: true, people: '', place: '', photos: [], tag: 'childhood' }),
    memoryChange(null, { title: 'Không nhớ năm', story: '', year: null, month: null, dayOfMonth: null, approx: false, people: '', place: '', photos: [], tag: 'other' }),
    { id: 'mb-settings', kind: 'mprofile', day: null, data: { birthYear: 1998 } },
  ]);
  const html = memoryTimelineHtml(reflect, 1998, T);
  assert.match(html, /^<!doctype html>/); assert.ok(!html.includes('<b>Lần đầu')); assert.match(html, /&lt;b&gt;Lần đầu&lt;\/b&gt; đi làm/);
  assert.ok(html.indexOf('2001') < html.indexOf('2020') && html.indexOf('2020') < html.indexOf('Chưa rõ năm'));
  assert.match(html, /Thanh xuân<\/small>|Thanh xuân · 22 tuổi/); assert.match(html, /Dòng 1<br>Dòng 2/); assert.ok(!html.includes('memory-photo'));
  const evening = store('evening', [{ id: 'e2026-03-02', kind: 'entry', day: '2026-03-02', data: { note: 'A & B', gratitude: ['Nắng', 'Cơm mẹ nấu'], oneLine: 'Ngày đẹp', learned: 'Chậm lại' } }]);
  const mood = store('mood', [moodTodayChange('2026-03-02', { feeling: 'joy', energy: 4, note: '' }), moodTodayChange('2025-12-31', { feeling: 'sad', energy: null, note: '' })]);
  const reflect26 = store('reflect', [decisionChange(null, '2026-03-05', { title: 'Đổi việc', topic: 'work', decision: 'Nhận lời', reason: 'Gần nhà', expected: '', reviewOn: null, reviewedOn: null, outcome: '', rating: null, lesson: '' })]);
  const year = yearJournalHtml('2026', { evening, mood, reflect: reflect26 }, T);
  assert.match(year, /Nhật ký năm 2026/); assert.match(year, /Thứ hai, 2\/3/); assert.match(year, /Tâm trạng: Vui · năng lượng 4\/5/);
  assert.match(year, /A &amp; B/); assert.match(year, /<li>Cơm mẹ nấu<\/li>/); assert.match(year, /Quyết định · Công việc/);
  assert.match(year, /1 ngày có ghi/); assert.ok(!year.includes('Buồn'), 'entries from another year stay out');
  assert.match(yearJournalHtml('2019', {}, T), /chưa có nhật ký/);
});

test('Ghi nhanh understands “Ký ức: …” and keeps long text as the story', () => {
  const r = parseQuickLog('Ký ức: đi biển với ba mẹ');
  assert.deepEqual(r, { kind: 'memory', title: 'Đi biển với ba mẹ', story: '', summary: 'Cất ký ức “Đi biển với ba mẹ” · hôm nay' });
  assert.equal(parseQuickLog('ky uc - lan dau nau canh').kind, 'memory');
  assert.equal(parseQuickLog('Ký ức:').kind, 'unknown');
  const long = parseQuickLog('ký ức: ' + 'một ngày rất dài '.repeat(10));
  assert.ok(long.title.length <= 91 && long.title.endsWith('…')); assert.ok(long.story.startsWith('Một ngày rất dài'));
  assert.equal(parseQuickLog('chi 35k cơm').kind, 'expense');
  store('reflect', [memoryChange(null, { title: r.title, story: r.story, year: 2026, month: 12, dayOfMonth: 3, approx: false, people: '', place: '', photos: [], tag: 'other' })]);
});

test('six new badges are listed with honest progress', () => {
  const list = badges({}, T, []);
  for (const key of ['emergency-card', 'nap-10', 'sleep-regular', 'insight-4', 'calm-mix-1', 'decision-topics-3']) assert.ok(list.some(b => b.key === key), key);
  assert.ok(list.filter(b => ['emergency-card', 'nap-10', 'sleep-regular', 'insight-4', 'calm-mix-1', 'decision-topics-3'].includes(b.key)).every(b => !b.unlocked && b.current === 0));
});

function mixerRuntime({ pending = false } = {}) {
  const instances = []; let release;
  const param = (value = 0) => ({ value, setTargetAtTime(v) { this.value = v; }, cancelScheduledValues() {}, setValueAtTime() {}, linearRampToValueAtTime(v) { this.ramped = v; } });
  const node = extra => ({ connected: [], connect(to) { this.connected.push(to); }, disconnect() { this.disconnected = (this.disconnected ?? 0) + 1; }, ...extra });
  class Context {
    constructor() { this.state = 'suspended'; this.sampleRate = 100; this.currentTime = 0; this.destination = {}; this.sources = []; this.gains = []; this.oscillators = []; this.closed = 0; instances.push(this); }
    async resume() { if (pending) await new Promise(r => { release = r; }); this.state = 'running'; }
    close() { this.closed++; return Promise.resolve(); }
    createBuffer(_c, length) { const data = new Float32Array(length); return { getChannelData: () => data, data }; }
    createBufferSource() { const n = node({ started: 0, stopped: 0, start() { this.started++; }, stop() { this.stopped++; } }); this.sources.push(n); return n; }
    createGain() { const n = node({ gain: param() }); this.gains.push(n); return n; }
    createBiquadFilter() { return node({ type: '', frequency: param() }); }
    createOscillator() { const n = node({ type: '', frequency: param(), started: 0, stopped: 0, start() { this.started++; }, stop() { this.stopped++; } }); this.oscillators.push(n); return n; }
  }
  return { runtime: { AudioContext: Context }, instances, release: () => release() };
}

test('mixer plays up to two layers and a pad in one context, with bounded levels', async () => {
  assert.equal(validMix({ layers: [{ preset: 'rain', level: 1 }], pad: null }), true);
  assert.equal(validMix({ layers: [], pad: 0.5 }), true);
  assert.equal(validMix({ layers: [{ preset: 'rain', level: 1 }, { preset: 'rain', level: 1 }], pad: null }), false);
  assert.equal(validMix({ layers: [{ preset: 'rain' }, { preset: 'fire' }, { preset: 'fan' }], pad: null }), false);
  assert.equal(validMix({ layers: [{ preset: 'jazz', level: 1 }], pad: null }), false);
  const samples = ambienceSamples('ocean', 100, 800, () => 0.7);
  assert.ok(samples.every(Number.isFinite)); assert.equal(samples.length, 800);
  const a = mixerRuntime(), mixer = createCalmMixer(a.runtime);
  assert.equal(a.instances.length, 0);
  assert.equal(await mixer.start({ layers: [{ preset: 'rain', level: 1 }, { preset: 'ocean', level: 0.5 }], pad: 0.6 }, 0.4), true);
  const c = a.instances[0];
  assert.equal(c.sources.length, 2); assert.ok(c.sources.every(s => s.started === 1 && s.loop));
  assert.equal(c.oscillators.length, PAD_NOTES.length + 1, 'four pad notes and one slow swell');
  const [master, layer1, layer2] = c.gains;
  assert.equal(master.gain.value, 0.4); assert.equal(layer1.gain.value, LAYER_GAIN); assert.equal(layer2.gain.value, 0.5 * LAYER_GAIN);
  mixer.setLevel(1, 9); assert.equal(layer2.gain.value, LAYER_GAIN);
  mixer.setLevel('pad', 0.5); assert.ok(c.gains.some(g => Math.abs(g.gain.value - 0.5 * PAD_GAIN) < 1e-12));
  mixer.setMaster(NaN); assert.equal(master.gain.value, 0);
  assert.equal(mixer.fadeOut(10, 5), true); assert.equal(master.gain.ramped, 0);
  mixer.stop();
  assert.equal(c.closed, 1); assert.ok([...c.sources, ...c.oscillators].every(s => s.stopped === 1));
  assert.equal(mixer.fadeOut(1, 1), false);
  await assert.rejects(() => mixer.start({ layers: [], pad: null }, 0.5), /tối đa hai/);
  await assert.rejects(() => createCalmMixer({}).start({ layers: [{ preset: 'rain', level: 1 }], pad: null }, 0.5), /chưa hỗ trợ/);
});

test('mixer: stop during a pending resume and dispose prevent late playback', async () => {
  const a = mixerRuntime({ pending: true }), mixer = createCalmMixer(a.runtime);
  const started = mixer.start({ layers: [{ preset: 'fire', level: 1 }], pad: null }, 0.5);
  mixer.stop(); a.release();
  assert.equal(await started, false); assert.equal(a.instances[0].sources.length, 0); assert.equal(a.instances[0].closed, 1);
  mixer.dispose();
  assert.equal(await mixer.start({ layers: [{ preset: 'rain', level: 1 }], pad: null }, 0.5), false);
});
