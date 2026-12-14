import test from 'node:test';
import assert from 'node:assert/strict';
import { checkLifeChange } from '../lib/life-spaces.ts';
import { LIBRARY, LIBRARY_ALIASES, LIBRARY_TOPICS, SEASON_INFO, libraryArticle } from '../content/library-articles.ts';
import { aliasRecordDeletes, articlePoints, articleStates, filterLibrary, libraryProgress, nextArticle, readCount, seasonPicks, toggleRead, toggleSaved } from '../lib/library.ts';
import { badges } from '../lib/self-score.ts';

const T = '2026-12-03';
const store = (space, changes, items = []) => {
  const map = new Map(items.map(i => [i.id, i]));
  for (const c of changes) { const r = checkLifeChange(space, c); assert.equal(r.ok, true, JSON.stringify(c) + ' ' + (r.reason ?? '')); if (r.change.deleted) map.delete(c.id); else map.set(c.id, { ...r.change }); }
  return [...map.values()];
};

test('library content: 74 articles after merging duplicates, every topic known, no stale screen names, legal facts current', () => {
  assert.equal(LIBRARY.length, 74);
  assert.equal(new Set(LIBRARY.map(a => a.id)).size, 74);
  const perTopic = Object.fromEntries(LIBRARY_TOPICS.map(t => [t, LIBRARY.filter(a => a.topic === t).length]));
  assert.deepEqual(perTopic, { 'Tài chính': 12, 'Sức khoẻ': 11, 'Nhà cửa': 12, 'Nấu ăn': 11, 'Năng suất': 13, 'Kỹ năng sống': 15 });
  for (const a of LIBRARY) {
    assert.ok(LIBRARY_TOPICS.includes(a.topic), a.id);
    assert.ok(a.body.length >= 4 && a.minutes >= 2, a.id);
    if (a.season) assert.ok(SEASON_INFO[a.season], a.id);
    const text = [a.title, ...a.body, ...a.sections.map(s => s.heading), ...a.tryToday, a.example.title, a.example.text].join(' ');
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
  assert.ok(money.length >= 10 && money.every(a => a.topic === 'Tài chính'));
  assert.ok(filterLibrary(st, { topic: null, season: null, saved: false, unread: false, query: 'qua cau tuyet' }).some(a => a.id === 'snowball-hay-avalanche'), 'search ignores accents');
  assert.ok(filterLibrary(st, { topic: null, season: null, saved: false, unread: false, query: 'tien dien' }).some(a => a.id === 'tien-dien-phong-tro'));
  assert.deepEqual(seasonPicks(st, T).map(a => a.season), ['cuoi-nam'], 'December brings the year-end article');
  const p = libraryProgress(st); assert.equal(p.read, 0); assert.equal(p.total, 74);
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

test('every article: lead, 3–4 sections with short headings, 3 things to try today, an example and https sources', () => {
  const W = s => s.split(/\s+/).filter(Boolean).length;
  for (const a of LIBRARY) {
    assert.ok(a.lead.length > 80, a.id);
    assert.ok(a.sections.length >= 3 && a.sections.length <= 4, `${a.id}: ${a.sections.length} mục`);
    for (const s of a.sections) {
      assert.ok(s.heading.length <= 52 && !/[.…]$/.test(s.heading), `${a.id}: "${s.heading}"`);
      assert.ok(s.paragraphs.length >= 1 && s.paragraphs.every(p => p.length > 40), `${a.id}: ${s.heading}`);
    }
    assert.deepEqual(articlePoints(a), a.sections.map(s => s.heading), a.id);
    assert.equal(a.tryToday.length, 3, a.id);
    assert.ok(a.example.title && a.example.text.length > 80, a.id);
    for (const r of a.refs) assert.match(r.url, /^https:\/\//, a.id);
    const words = [...a.body, ...a.tryToday, a.example.text].reduce((n, s) => n + W(s), 0);
    assert.ok(words >= 350, `${a.id}: ${words} chữ`);
  }
  const withRefs = id => libraryArticle(id).refs.length > 0;
  for (const id of ['quy-khan-cap', 'ngu-du-giac', 'uong-du-nuoc', 'van-dong-30-phut', 'an-toan-thuc-pham', 'an-toan-dien-gas', 'chat-tay-rua-dung-viec', 'tien-dien-phong-tro', 'giay-to-quan-trong', 'bao-duong-xe-co-ban', 'sap-xep-tu-lanh-nho']) assert.ok(withRefs(id), id);
  const power = libraryArticle('tien-dien-phong-tro').body.join(' ');
  assert.match(power, /1\.901 đồng/); assert.match(power, /3\.844 đồng/); assert.match(power, /Nghị định 133\/2026\/NĐ-CP/); assert.match(power, /20–30 triệu đồng/);
  assert.match(libraryArticle('chat-tay-rua-dung-viec').body.join(' '), /amoniac[^]*axit/);
  assert.match(libraryArticle('an-toan-thuc-pham').body.join(' '), /dưới 5°C[^]*3–4 ngày/);
});

test('merged articles: old ids open the article that carries their content and keep reading state', () => {
  assert.equal(Object.keys(LIBRARY_ALIASES).length, 14);
  for (const [old, id] of Object.entries(LIBRARY_ALIASES)) {
    assert.equal(LIBRARY.some(a => a.id === old), false, old);
    assert.equal(libraryArticle(old)?.id, id, old);
  }
  let items = store('learning', [toggleRead(new Map(), 'tra-no-qua-cau-tuyet', T), toggleSaved(new Map(), 'pomodoro-tap-trung')]);
  let st = articleStates(items);
  assert.deepEqual(st.get('snowball-hay-avalanche'), { saved: false, readOn: T });
  assert.deepEqual(st.get('pomodoro'), { saved: true, readOn: null });
  assert.equal(st.has('tra-no-qua-cau-tuyet'), false);
  assert.equal(libraryProgress(st).read, 1);
  assert.equal(readCount(items), 1);
  const deletes = aliasRecordDeletes(items, 'pomodoro');
  assert.deepEqual(deletes, [{ id: 'ar-pomodoro-tap-trung', deleted: true }]);
  items = store('learning', [toggleSaved(st, 'pomodoro'), ...deletes], items); st = articleStates(items);
  assert.equal(st.has('pomodoro'), false, 'clearing the bookmark also drops the old record');
  assert.deepEqual(aliasRecordDeletes(items, 'pomodoro'), []);
});
