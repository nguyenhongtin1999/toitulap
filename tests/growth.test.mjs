import test from 'node:test';
import assert from 'node:assert/strict';
import { bookChange, bookViews, challengeChange, challengeViews, courseChange, courseViews, deckChange, deckViews, dueCards, goalChange, goalViews, lessonChange, logReading, newCard, nextInterval, parseCards, practiceChange, readingWeek, reviewCard, toggleCheckin, updateGoal, bucketChange, bucketViews, mottoChange, motto } from '../lib/growth.ts';
import { checkLifeChange } from '../lib/life-spaces.ts';

const T = '2026-11-29';
const okL = c => assert.equal(checkLifeChange('learning', c).ok, true, JSON.stringify(c));
const okG = c => assert.equal(checkLifeChange('goals', c).ok, true, JSON.stringify(c));
const apply = (items, changes) => { const m = new Map(items.map(i => [i.id, i])); for (const c of changes) { if (c.deleted) m.delete(c.id); else m.set(c.id, c); } return [...m.values()]; };

test('reading moves the bookmark, finishes the book and keeps a streak', () => {
  let items = [bookChange('bdacnhantam01', { title: 'Đắc nhân tâm', author: 'Dale Carnegie', totalPages: 320, currentPage: 100, status: 'reading', genre: '', rating: null, note: '', finishedOn: null })];
  okL(items[0]);
  const v = bookViews(items)[0];
  const c1 = logReading(v, '2026-11-28', 30, 150); c1.forEach(okL);
  items = apply(items, c1);
  const c2 = logReading(bookViews(items)[0], T, 45, 400); c2.forEach(okL);
  items = apply(items, c2);
  const b = bookViews(items)[0];
  assert.deepEqual([b.book.currentPage, b.book.status, b.book.finishedOn, b.progress, b.minutes], [320, 'done', T, 100, 75]);
  const w = readingWeek(items, T);
  assert.deepEqual([w.total, w.streak, w.finishedThisYear], [75, 2, 1]);
  assert.equal(checkLifeChange('learning', bookChange(null, { title: 'X', author: '', totalPages: 10, currentPage: 11, status: 'reading', genre: '', rating: null, note: '', finishedOn: null })).ok, false);
});

test('courses count lessons, weekly practice and days to the exam', () => {
  const c = courseChange('cielts0000001', { title: 'IELTS 6.5', source: 'Trung tâm A', status: 'active', examDate: '2027-01-15', note: '' });
  const ls = [lessonChange('llesson000001', { courseId: 'cielts0000001', title: 'Bài 1', order: 1, doneOn: '2026-11-20' }), lessonChange('llesson000002', { courseId: 'cielts0000001', title: 'Bài 2', order: 2, doneOn: null })];
  const pr = [practiceChange(null, { courseId: 'cielts0000001', minutes: 40, note: '' }, '2026-11-27'), practiceChange(null, { courseId: 'cielts0000001', minutes: 30, note: '' }, '2026-11-10')];
  [c, ...ls, ...pr].forEach(okL);
  const v = courseViews([c, ...ls, ...pr], T)[0];
  assert.deepEqual([v.done, v.total, v.weekMinutes, v.examIn, v.next.data.title], [1, 2, 40, 47, 'Bài 2']);
});

test('flashcards: spaced intervals and what is due', () => {
  assert.deepEqual([nextInterval({ interval: 0 }, 'good'), nextInterval({ interval: 1 }, 'good'), nextInterval({ interval: 3 }, 'good'), nextInterval({ interval: 3 }, 'hard'), nextInterval({ interval: 3 }, 'again'), nextInterval({ interval: 3 }, 'easy'), nextInterval({ interval: 300 }, 'good')], [1, 3, 8, 4, 0, 13, 365]);
  const deck = deckChange('denglish00001', { name: 'Từ vựng', note: '' });
  okL(deck);
  const cards = parseCards('apple | quả táo\nbook\tquyển sách\n\nchỉ một mặt\nrun | chạy | (động từ)');
  assert.deepEqual(cards.map(c => c.front), ['apple', 'book', 'run']);
  assert.equal(cards[2].back, 'chạy | (động từ)');
  let items = [deck, ...cards.map(c => newCard('denglish00001', c.front, c.back, T))];
  items.forEach(okL);
  assert.deepEqual(deckViews(items, T).map(d => [d.total, d.due]), [[3, 3]]);
  const first = dueCards(items, 'denglish00001', T)[0];
  const r = reviewCard(first.id, first.data, 'good', T); okL(r);
  items = apply(items, [r]);
  assert.equal(r.data.due, '2026-11-30');
  assert.equal(dueCards(items, null, T).length, 2);
});

test('goals, challenges, bucket list and the year motto', () => {
  const g = goalChange('gsave00000001', { title: 'Để dành 10 triệu', detail: '', unit: 'triệu', target: 10, current: 4, deadline: '2026-12-31', done: false, archived: false });
  okG(g);
  const up = updateGoal('gsave00000001', g.data, 6, T); up.forEach(okG);
  const gv = goalViews(apply([g], up), T)[0];
  assert.deepEqual([gv.progress, gv.daysLeft, Math.round(gv.perDay * 100) / 100, gv.history.length], [60, 32, 0.13, 1]);
  assert.equal(updateGoal('gsave00000001', g.data, 10, T)[0].data.done, true);
  let ch = challengeChange('hwalk00000001', { title: 'Đi bộ 20 phút', why: '', days: 3, startDate: '2026-11-27', checkins: ['2026-11-27', '2026-11-28'], status: 'active' });
  okG(ch);
  let cv = challengeViews([ch], T)[0];
  assert.deepEqual([cv.dayNo, cv.done, cv.checkedToday, cv.run, cv.endOn], [3, 2, false, 2, T]);
  ch = toggleCheckin('hwalk00000001', ch.data, T); okG(ch);
  cv = challengeViews([ch], T)[0];
  assert.deepEqual([cv.challenge.status, cv.run], ['done', 3]);
  assert.equal(toggleCheckin('hwalk00000001', ch.data, T).data.status, 'active');
  assert.equal(checkLifeChange('goals', challengeChange(null, { title: 'X', why: '', days: 30, startDate: T, checkins: ['2026-11-01'], status: 'active' })).ok, false);
  const b = [bucketChange(null, { title: 'Đi Đà Lạt', category: 'Du lịch', cost: 5000000, note: '', doneOn: null, reflection: '' }), bucketChange(null, { title: 'Học bơi', category: '', cost: null, note: '', doneOn: '2026-07-01', reflection: 'Vui' })];
  b.forEach(okG);
  assert.deepEqual([bucketViews(b).open.length, bucketViews(b).done.length, bucketViews(b).cost], [1, 1, 5000000]);
  const m = mottoChange('2026', 'Sống chậm, tiêu ít, học nhiều'); okG(m);
  assert.equal(motto([m], '2026'), 'Sống chậm, tiêu ít, học nhiều');
  assert.equal(mottoChange('2026', ' ').deleted, true);
});
