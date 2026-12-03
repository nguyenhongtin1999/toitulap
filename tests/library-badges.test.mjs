import test from 'node:test';
import assert from 'node:assert/strict';
import { checkLifeChange } from '../lib/life-spaces.ts';
import { LIBRARY, LIBRARY_TOPICS, SEASON_INFO, libraryArticle } from '../content/library-articles.ts';
import { articleStates, filterLibrary, libraryProgress, nextArticle, seasonPicks, toggleRead, toggleSaved } from '../lib/library.ts';
import { badges } from '../lib/self-score.ts';

const T = '2026-12-03';
const store = (space, changes, items = []) => {
  const map = new Map(items.map(i => [i.id, i]));
  for (const c of changes) { const r = checkLifeChange(space, c); assert.equal(r.ok, true, JSON.stringify(c) + ' ' + (r.reason ?? '')); if (r.change.deleted) map.delete(c.id); else map.set(c.id, { ...r.change }); }
  return [...map.values()];
};

test('library content: 78 articles, every topic known, no stale screen names, legal facts current', () => {
  assert.equal(LIBRARY.length, 78);
  assert.equal(new Set(LIBRARY.map(a => a.id)).size, 78);
  for (const a of LIBRARY) {
    assert.ok(LIBRARY_TOPICS.includes(a.topic), a.id);
    assert.ok(a.body.length >= 2 && a.minutes > 0, a.id);
    if (a.season) assert.ok(SEASON_INFO[a.season], a.id);
    const text = a.body.join(' ');
    assert.doesNotMatch(text, /tab Khám phá|Gợi ý thông minh|Góc tập trung|tab Sức khỏe|mục Chi tiêu|Tủ bếp trong app/, a.id);
  }
  const papers = libraryArticle('giay-to-quan-trong').body.join(' ');
  assert.match(papers, /14, 25, 40 và 60 tuổi/); assert.match(papers, /hạng A1, A không thời hạn/); assert.match(papers, /VNeID/);
  assert.doesNotMatch(papers, /CCCD theo độ tuổi/);
  const bike = libraryArticle('bao-duong-xe-co-ban').body.join(' ');
  assert.match(bike, /1 đến 3 năm/); assert.match(bike, /1\/7\/2027/);
  assert.equal(libraryArticle('doi-giao-dien-theo-gu'), null, 'articles about the package UI are dropped');
});

test('reading state: mark read, save for later, filters, progress and next article', () => {
  const first = LIBRARY[0];
  let items = store('learning', [toggleSaved(new Map(), first.id)]);
  let st = articleStates(items);
  assert.deepEqual(st.get(first.id), { saved: true, readOn: null });
  items = store('learning', [toggleRead(st, first.id, T)], items); st = articleStates(items);
  assert.deepEqual(st.get(first.id), { saved: false, readOn: T }, 'reading clears the bookmark');
  items = store('learning', [toggleRead(st, first.id, T)], items); st = articleStates(items);
  assert.equal(st.has(first.id), false, 'unmarking an unsaved article removes the record');
  assert.equal(checkLifeChange('learning', { id: 'ar-x', kind: 'artread', day: null, data: { saved: true, readOn: null } }).ok, false);
  const money = filterLibrary(st, { topic: 'Tài chính', season: null, saved: false, unread: false, query: '' });
  assert.ok(money.length >= 15 && money.every(a => a.topic === 'Tài chính'));
  assert.ok(filterLibrary(st, { topic: null, season: null, saved: false, unread: false, query: 'qua cau tuyet' }).some(a => a.id === 'tra-no-qua-cau-tuyet'), 'search ignores accents');
  assert.deepEqual(seasonPicks(st, T).map(a => a.season), ['cuoi-nam'], 'December brings the year-end article');
  const p = libraryProgress(st); assert.equal(p.read, 0); assert.equal(p.total, 78);
  items = store('learning', LIBRARY.filter(a => a.topic === 'Nấu ăn').slice(0, 2).map(a => toggleRead(new Map(), a.id, T)));
  st = articleStates(items);
  const next = nextArticle(st, LIBRARY.find(a => a.topic === 'Nấu ăn'));
  assert.equal(next.topic, 'Nấu ăn'); assert.equal(st.get(next.id), undefined);
});

test('ported badges count real data and unlock', () => {
  const day = (n) => new Date(Date.parse('2026-11-01T00:00:00Z') + n * 86400000).toISOString().slice(0, 10);
  const learning = store('learning', LIBRARY.filter((a, i, l) => l.findIndex(b => b.topic === a.topic) === i).map(a => toggleRead(new Map(), a.id, T)));
  const money = store('money', [
    { id: 'xsample00000001', kind: 'expense', day: '2026-10-05', data: { amount: 100000, category: 'Ăn uống', note: '', method: 'cash', emotion: null } },
    { id: 'isample00000001', kind: 'income', day: '2026-10-01', data: { amount: 900000, source: 'Lương', note: '' } },
    ...[0, 1, 2].map(i => ({ id: `ns-${day(i).replace(/-/g, '')}`, kind: 'nospend', day: day(i), data: { note: '' } })),
  ]);
  const list = badges({ learning, money }, T, []);
  const get = k => list.find(b => b.key === k);
  assert.equal(get('library-topics-6').unlocked, true);
  assert.equal(get('library-1').unlocked, true);
  assert.equal(get('month-surplus').unlocked, true);
  assert.equal(get('income-first').unlocked, true);
  assert.equal(get('nospend-streak-3').unlocked, true);
  assert.equal(get('expense-20').unlocked, false);
  assert.ok(list.length >= 180, `badge count ${list.length}`);
  assert.equal(new Set(list.map(b => b.key)).size, list.length, 'badge keys are unique');
});
