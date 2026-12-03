import test from 'node:test';
import assert from 'node:assert/strict';
import { checkLifeChange } from '../lib/life-spaces.ts';
import { breathAt, calmLogChange, calmSettingsChange, calmTrends, calmWeek, cornerChange, cycleSeconds, detailLabel, guidedSteps, meditationAt, meditationSeconds, quoteChange, sleepVolume, stepSeconds } from '../lib/calm.ts';
import { draftDone, interviewAnswer, interviewCancel, interviewStart, interviewState, interviewStop, interviewView, memoryProfileChange, memoryTimeline, peopleIndex, placeIndex, splitPeople, stageOf, visitMemory } from '../lib/memories.ts';
import { memoryChange } from '../lib/reflect.ts';

const T = '2026-12-03';
const store = (space, changes, items = []) => {
  const map = new Map(items.map(i => [i.id, i]));
  for (const c of changes) { const r = checkLifeChange(space, c); assert.equal(r.ok, true, space + ' ' + JSON.stringify(c).slice(0, 200) + ' ' + (r.reason ?? '')); if (r.change.deleted) map.delete(c.id); else map.set(c.id, { ...r.change }); }
  return [...map.values()];
};
const mem = (title, year, extra = {}) => memoryChange(null, { title, story: '', year, month: null, dayOfMonth: null, approx: false, people: '', place: '', photos: [], ...extra });

test('breath patterns move through phases and rounds', () => {
  assert.equal(cycleSeconds('478'), 19); assert.equal(cycleSeconds('box'), 16);
  assert.deepEqual(breathAt('478', 0).phase, 'Hít vào');
  const hold = breathAt('478', 5); assert.equal(hold.phase, 'Giữ'); assert.equal(hold.left, 6); assert.equal(hold.scale, 1.3);
  const out = breathAt('478', 15); assert.equal(out.phase, 'Thở ra'); assert.ok(out.scale < 1.3 && out.scale > 1);
  assert.equal(breathAt('even', 21).round, 3);
  assert.equal(breathAt('nope', 0).phase, 'Hít vào');
});

test('meditation scripts advance paragraph by paragraph; guided steps add up', () => {
  assert.equal(meditationAt('dem-hoi-tho', 0).index, 0);
  assert.equal(meditationAt('dem-hoi-tho', 13).index, 1);
  assert.equal(meditationAt('dem-hoi-tho', meditationSeconds('dem-hoi-tho')).done, true);
  const steps = guidedSteps('ngu-ngon', 15);
  assert.deepEqual(steps.map(s => s.type), ['breath', 'sleep']);
  assert.equal(stepSeconds(steps[0]), 57); assert.equal(stepSeconds(steps[1]), 900);
  assert.deepEqual(guidedSteps('buong-bo').map(s => s.type), ['scene', 'release', 'breath']);
  assert.equal(sleepVolume(0.5, 100, 1000), 0.5); assert.equal(sleepVolume(0.5, 800, 1000), 0.25); assert.equal(sleepVolume(0.5, 1000, 1000), 0);
});

test('calm sessions: week goal, streak and trends; the release text is never part of a log', () => {
  const logs = [
    calmLogChange('2026-11-17', { kind: 'breath', seconds: 1800, moodBefore: 2, peaceAfter: 4, detail: '478' }),
    calmLogChange('2026-11-24', { kind: 'meditation', seconds: 1500, moodBefore: 3, peaceAfter: 5, detail: 'quet-co-the' }),
    calmLogChange('2026-11-26', { kind: 'guided', seconds: 600, moodBefore: null, peaceAfter: null, detail: 'ngu-ngon' }),
    calmLogChange('2026-12-01', { kind: 'breath', seconds: 600, moodBefore: 2, peaceAfter: 4, detail: '478' }),
    calmLogChange('2026-12-03', { kind: 'scene', seconds: 300, moodBefore: null, peaceAfter: 3, detail: 'rain' }),
    calmSettingsChange({ weekGoal: 30 }),
  ];
  const items = store('mood', logs);
  const w = calmWeek(items, T);
  assert.equal(w.minutes, 15); assert.equal(w.goal, 30); assert.equal(w.pct, 50); assert.equal(w.met, false);
  assert.equal(w.streak, 2, 'two earlier weeks met the 30-minute goal');
  const t = calmTrends(items, T);
  assert.equal(t.weeks.length, 8); assert.equal(t.weeks.at(-1).minutes, 15); assert.equal(t.weeks.at(-2).minutes, 35);
  assert.equal(t.total, 5); assert.equal(t.before, 2.3); assert.equal(t.after, 4.3); assert.equal(t.paired, 3);
  assert.equal(t.byKind.find(k => k.kind === 'breath').peace, 4); assert.deepEqual(t.top, { key: '478', count: 2 });
  assert.equal(detailLabel({ kind: 'guided', detail: 'ngu-ngon' }), 'Ngủ ngon');
  assert.equal(checkLifeChange('mood', calmLogChange(T, { kind: 'breath', seconds: 60, moodBefore: 2, peaceAfter: 4, detail: 'điều nặng lòng' })).ok, false, 'free text cannot ride along');
  assert.equal(checkLifeChange('mood', { id: 'clabcdefghijk', kind: 'calmlog', day: T, data: { kind: 'breath', seconds: 60, moodBefore: null, peaceAfter: null, detail: '', release: 'x' } }).ok, true);
  const stored = store('mood', [{ id: 'clabcdefghijk', kind: 'calmlog', day: T, data: { kind: 'breath', seconds: 60, moodBefore: null, peaceAfter: null, detail: '', release: 'x' } }]);
  assert.equal('release' in stored[0].data, false, 'unknown fields are dropped');
  store('mood', [quoteChange('Mình ổn mà.'), cornerChange(null, { name: 'Trước khi ngủ', sound: 'ocean', volume: 40, breath: '478', minutes: 15 })]);
  assert.equal(checkLifeChange('mood', cornerChange(null, { name: 'X', sound: 'jazz', volume: 40, breath: '478', minutes: 15 })).ok, false);
});

test('memory stages, decades, people and places', () => {
  assert.deepEqual(stageOf(2005, 1999), { stage: 'childhood', age: 6 });
  assert.deepEqual(stageOf(2015, 1999), { stage: 'teen', age: 16 });
  assert.deepEqual(stageOf(1990, 1999), { stage: 'prebirth', age: null });
  assert.equal(stageOf(null, 1999).stage, 'unknown');
  const items = store('reflect', [
    mem('Căn nhà đầu tiên', 2004, { tag: 'childhood', place: 'Nhà ngoại ở Bến Tre', people: 'Mẹ, ông ngoại' }),
    mem('Ngày đầu đi học', 2005, { tag: 'school', people: 'Mẹ' }),
    mem('Tốt nghiệp', 2021, { tag: 'milestone', place: 'nhà ngoại ở bến tre', people: 'Ba và mẹ' }),
    mem('Chuyện ông kể', 1985, { tag: 'family' }),
    mem('Không nhớ năm', null),
    memoryProfileChange({ birthYear: 1999 }),
  ]);
  const stages = memoryTimeline(items, 1999);
  assert.deepEqual(stages.map(g => g.key), ['prebirth', 'childhood', 'youth', 'unknown']);
  assert.equal(stages[1].list[0].age, 5);
  assert.deepEqual(memoryTimeline(items, null).map(g => g.label), ['Thập niên 1980', 'Thập niên 2000', 'Thập niên 2020', 'Chưa rõ năm']);
  assert.equal(memoryTimeline(items, null, 'school')[0].list[0].data.title, 'Ngày đầu đi học');
  assert.deepEqual(splitPeople('Ba và mẹ, chị Hai'), ['Ba', 'mẹ', 'chị Hai']);
  const people = peopleIndex(items);
  assert.equal(people[0].name, 'Mẹ'); assert.equal(people[0].count, 3); assert.equal(people[0].first.data.title, 'Căn nhà đầu tiên'); assert.equal(people[0].last.data.title, 'Tốt nghiệp');
  assert.equal(placeIndex(items)[0].count, 2, 'place names match without accents or case');
  const v = visitMemory(items, T); assert.ok(v && v.data.year !== 2026);
  assert.equal(visitMemory(items, T).id, visitMemory(items, T).id, 'same memory all day');
  assert.equal(checkLifeChange('reflect', mem('x', 2000, { tag: 'nope' })).change.data.tag, 'other');
});

test('memory interview: one question at a time, skip, resume, finish into drafts', () => {
  let items = store('reflect', [interviewStart(interviewState([]), 'family')]);
  let s = interviewState(items);
  assert.equal(interviewView(s).next.title, 'Kỷ niệm với ông bà');
  for (const a of ['Ông dạy mình câu cá.', '', 'Ăn chậm thôi con.']) items = store('reflect', [interviewAnswer(interviewState(items), a).change], items);
  s = interviewState(items);
  assert.equal(interviewView(s).index, 3); assert.equal(interviewView(s).answered, 2);
  const stop = interviewStop(s); items = store('reflect', [stop.change], items);
  s = interviewState(items);
  assert.equal(stop.finished, true); assert.equal(stop.drafts, 2); assert.equal(s.drafts.length, 2); assert.equal(s.topic, null);
  assert.equal(s.drafts[0].tag, 'family'); assert.equal(s.drafts[1].title, 'Câu nói của ba mẹ'); assert.deepEqual(s.topicsDone, ['family']); assert.equal(s.sessions, 1);
  items = store('reflect', [draftDone(s, s.drafts[0].id, true)], items);
  s = interviewState(items); assert.equal(s.drafts.length, 1); assert.equal(s.created, 1);
  items = store('reflect', [interviewStart(s, 'school')], items);
  for (let i = 0; i < 6; i++) { const r = interviewAnswer(interviewState(items), i === 2 ? 'Vui lắm' : ''); items = store('reflect', [r.change], items); if (i === 5) assert.equal(r.finished, true); }
  s = interviewState(items); assert.equal(s.drafts.length, 2); assert.equal(s.sessions, 2);
  items = store('reflect', [interviewStart(s, 'friends')], items);
  items = store('reflect', [interviewCancel(interviewState(items))], items);
  assert.equal(interviewState(items).topic, null); assert.equal(interviewState(items).drafts.length, 2);
});

test('coach nudges a slow calm week at the weekend; new badges count sessions, interviews and stages', async () => {
  const { smartSuggestions } = await import('../lib/coach.ts');
  const { badges } = await import('../lib/self-score.ts');
  const mood = store('mood', [calmSettingsChange({ weekGoal: 60 }), calmLogChange('2026-11-30', { kind: 'breath', seconds: 600, moodBefore: null, peaceAfter: 4, detail: 'even' })]);
  assert.equal(smartSuggestions({ mood }, T).some(t => t.key === 'calm-week'), false, 'Thursday is too early');
  const tip = smartSuggestions({ mood }, '2026-12-05').find(t => t.key === 'calm-week');
  assert.ok(tip); assert.deepEqual(tip.target, { app: 'mood', view: 'peace' }); assert.match(tip.title, /10\/60/);
  let reflect = store('reflect', [memoryProfileChange({ birthYear: 1999 }), mem('A', 2004), mem('B', 2014), mem('C', 2022), interviewStart(interviewState([]), 'family')]);
  reflect = store('reflect', [interviewStop({ ...interviewState(reflect), answers: [{ question: 'q', title: 'Kỷ niệm với ông bà', answer: 'x', skipped: false }] }).change], reflect);
  const list = badges({ mood, reflect }, T, []);
  assert.equal(list.find(b => b.key === 'memory-interview-1').unlocked, true);
  assert.equal(list.find(b => b.key === 'memory-stages-3').unlocked, true);
  assert.equal(list.find(b => b.key === 'calm-60').current, 10);
});
