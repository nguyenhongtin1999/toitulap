import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { checkinEntry, coversDraft, moodDays, moodEntryChange } from '../lib/mood-journal.ts';
import { MOOD_FEELINGS, checkLifeChange } from '../lib/life-spaces.ts';
import { MOODS } from '../content/mood-catalog.ts';

test('the saved feelings are the same eight the check-in offers', () => {
  assert.deepEqual([...MOOD_FEELINGS], MOODS.map(m => m.id));
});

test('one entry a day, shown back over four weeks', () => {
  const T = '2026-11-29';
  const items = [moodEntryChange(T, { feeling: 'tired', energy: 2, note: 'Chạy deadline' }), moodEntryChange('2026-11-28', { feeling: 'steady', energy: 4, note: '' }), moodEntryChange('2026-11-20', { feeling: 'tired', energy: null, note: '' }), moodEntryChange('2026-10-01', { feeling: 'joy', energy: 5, note: '' })];
  for (const c of items) assert.equal(checkLifeChange('mood', c).ok, true);
  const view = moodDays(items, T);
  assert.equal(view.rows.length, 28);
  assert.deepEqual([view.rows[0].day, view.rows[27].day], ['2026-11-02', T]);
  assert.deepEqual([view.logged, view.energy, view.today.feeling], [3, 3, 'tired']);
  assert.deepEqual(view.counts, [{ feeling: 'tired', count: 2 }, { feeling: 'steady', count: 1 }]);
  assert.equal(checkLifeChange('mood', { ...moodEntryChange(T, { feeling: 'joy', energy: null, note: '' }), day: '2026-11-28' }).ok, false);
  assert.equal(checkLifeChange('mood', moodEntryChange(T, { feeling: 'happy', energy: null, note: '' })).ok, false);
  assert.equal(checkLifeChange('mood', moodEntryChange(T, { feeling: 'joy', energy: 6, note: '' })).ok, false);
});

// Rời Tâm trạng khi chưa lưu: hộp hỏi có nút Lưu, và điều đang chọn thành đúng một dòng của hôm nay.
const LABELS = Object.fromEntries(MOODS.map(m => [m.id, m.label]));
const draft = (patch = {}) => ({ moods: ['joy'], labels: LABELS, energy: '', note: '', ...patch });
test('điều đang chọn → dòng cảm xúc hôm nay: cảm xúc chạm đầu là chính, còn lại vào ghi chú', () => {
  assert.deepEqual(checkinEntry(draft(), null), { feeling: 'joy', energy: null, note: '' });
  assert.deepEqual(checkinEntry(draft({ moods: ['tired', 'tense', 'sad'], energy: 'Ít sức', note: ' Chạy deadline ' }), null), { feeling: 'tired', energy: 2, note: 'Cũng thấy: căng, buồn\nChạy deadline' });
  assert.deepEqual(['Ít sức', 'Vừa sức', 'Còn dư sức', ''].map(energy => checkinEntry(draft({ energy }), null).energy), [2, 3, 5, null]);
  assert.equal(checkinEntry(draft({ moods: [], energy: 'Vừa sức', note: 'x' }), null), null, 'chưa chọn cảm xúc thì phần ghi đi đường Nhật ký');
  for (const entry of [checkinEntry(draft({ note: 'a'.repeat(900) }), { feeling: 'sad', energy: 4, note: 'b'.repeat(500) })]) assert.equal(checkLifeChange('mood', moodEntryChange('2026-12-23', entry)).ok, true);
});
test('hôm nay đã lưu một dòng: đổi cảm xúc nhưng không mất ghi chú, mức sức cũ; lưu lại không lặp chữ', () => {
  const saved = { feeling: 'sad', energy: 2, note: 'Sáng dậy muộn' };
  assert.deepEqual(checkinEntry(draft({ note: 'Chiều đỡ hơn' }), saved), { feeling: 'joy', energy: 2, note: 'Sáng dậy muộn\nChiều đỡ hơn' });
  assert.deepEqual(checkinEntry(draft({ moods: [], note: 'Chiều đỡ hơn' }), saved), { feeling: 'sad', energy: 2, note: 'Sáng dậy muộn\nChiều đỡ hơn' });
  const once = checkinEntry(draft({ note: 'Chiều đỡ hơn' }), saved);
  assert.deepEqual(checkinEntry(draft({ note: 'Chiều đỡ hơn' }), once), once);
});
test('lưu ở thẻ Nhật ký cảm xúc rồi thì rời trang không hỏi lại; còn điều chưa lưu thì vẫn hỏi', () => {
  const d = draft({ energy: 'Vừa sức', note: 'Được khen' });
  assert.equal(coversDraft(checkinEntry(d, null), d), true);
  assert.equal(coversDraft({ feeling: 'joy', energy: 3, note: '' }, d), false);
  assert.equal(coversDraft({ feeling: 'joy', energy: null, note: 'Được khen' }, d), false);
  assert.equal(coversDraft({ feeling: 'sad', energy: 3, note: 'Được khen' }, d), false);
});
test('hộp rời trang của Tâm trạng: nút Lưu là nút chính, lưu xong mới rời; bản viết vẫn cần đồng ý trước khi vào Nhật ký', () => {
  const w = readFileSync(new URL('../components/wellbeing-workspace.tsx', import.meta.url), 'utf8');
  assert.match(w, /footer=\{panel==='exit'\?<div className="mood-exit-actions"><button type="button" className="mood-primary" disabled=\{writings\.length>0&&\(!journalAccepted\|\|/);
  assert.match(w, /onClick=\{saveAndLeave\}><Check size=\{17\} aria-hidden="true"\/>\{checkin&&!writings\.length\?'Lưu cảm xúc hôm nay':'Lưu rồi rời trang'\}<\/button><button type="button" className="mood-secondary" onClick=\{leaveNow\}>Không lưu<\/button>/);
  assert.match(w, /if\(!journalAccepted\|\|!life\.ready\|\|life\.conflicts\.diary\|\|diaryFull\)return;/);
  assert.match(w, /if\(!result\.ok\)\{setFeedback\(result\.reason\);return;\}/, 'lưu lỗi thì ở lại trang, không mất bản viết');
  assert.match(w, /pending\.current=leave;setJournalAccepted\(false\);setFeedback\(''\);setPanel\('exit'\);/);
  assert.match(w, /<MoodJournal draft=\{moodDraft\} onSaved=\{entry=>\{if\(coversDraft\(entry,moodDraft\)\)setSavedTexts\(items=>\[\.\.\.items,record\]\);\}\}\/>/);
});
