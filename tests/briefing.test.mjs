import test from 'node:test';
import assert from 'node:assert/strict';
import { morningBriefing } from '../lib/briefing.ts';
import { checkLifeChange } from '../lib/life-spaces.ts';
import { quitChange } from '../lib/quit.ts';
import { addWater } from '../lib/wellness.ts';

const T = '2026-11-29';
const ok = (space, c) => { const r = checkLifeChange(space, c); assert.equal(r.ok, true, JSON.stringify(c)); return r.change; };
const habit = (id, extra = {}) => ok('habits', { id, kind: 'habit', day: null, data: { name: 'Đi bộ', note: '', tone: 'mint', weeklyTarget: null, ifTrigger: '', ifAction: '', dailyTarget: null, dailyUnit: '', adaptReduced: false, origDailyTarget: null, adaptDismissedUntil: null, createdDay: '2026-11-01', order: 0, ...extra } });
const check = (h, d) => ok('habits', { id: `${h}.${d}`, kind: 'check', day: d, data: { habitId: h } });
const HA = 'haaaaaaaaaaa', HB = 'hbbbbbbbbbbb';
const kit = {};

test('nothing to say on an empty device', () => {
  assert.deepEqual(morningBriefing({}, T, 8, new Set(), kit), []);
});

test('items come in priority order, at most five, and groups can be turned off', () => {
  const books = {
    habits: [habit(HA, { name: 'Uống nước' }), habit(HB, { name: 'Đọc sách', ifTrigger: 'ăn tối xong', ifAction: 'đọc 10 trang' }), check(HA, '2026-11-27'), check(HA, '2026-11-28'), check(HB, '2026-11-28')],
    money: [ok('money', { id: 'bdien00000001', kind: 'bill', day: null, data: { name: 'Tiền điện', amount: 500000, dueDay: 30, category: 'Hóa đơn', note: '', payeeName: '', payeeBank: '', payeeAccount: '', payeeContent: '' } })],
    goals: [ok('goals', { id: 'hchallenge001', kind: 'challenge', day: null, data: { title: 'Đi bộ 20 phút', why: '', days: 30, startDate: '2026-11-16', checkins: ['2026-11-28'], status: 'active' } })],
    health: [ok('health', addWater([], T, 250))],
    quit: [ok('quit', quitChange('qmilktea00001', { name: 'Trà sữa', dailyCost: 35000, startDate: '2026-11-20', note: '', archived: false }))],
  };
  const items = morningBriefing(books, T, 15, new Set(), kit);
  assert.deepEqual(items.map(i => i.group), ['streak', 'deadlines', 'health', 'challenge', 'ifthen']);
  assert.match(items[0].title, /Giữ chuỗi 2 ngày “Uống nước”/);
  assert.match(items[1].title, /Tiền điện: hạn ngày mai/);
  assert.equal(items[1].target, 'recurring');
  assert.match(items[2].title, /250\/2\.000 ml/);
  assert.match(items[3].title, /ngày 14\/30/);
  assert.equal(items[4].title, 'Nếu ăn tối xong thì đọc 10 trang');
  const fewer = morningBriefing(books, T, 9, new Set(['streak', 'deadlines']), kit);
  assert.deepEqual(fewer.map(i => i.group), ['challenge', 'ifthen', 'quit'], 'water only after 14h');
  assert.match(fewer[2].title, /ngày thứ 10 không trượt/);
  assert.match(fewer[2].text, /350\.000 đ/);
});
