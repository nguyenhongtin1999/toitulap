import test from 'node:test';
import assert from 'node:assert/strict';
import { morningBriefing } from '../lib/briefing.ts';
import { checkLifeChange } from '../lib/life-spaces.ts';
import { quitChange } from '../lib/quit.ts';
import { addMealWater } from '../lib/wellness.ts';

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
    water: addMealWater({ water: [], preferences: { waterGoal: 0 } }, T, 250).water,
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

test('an overdue lent item and a gift in three days join the deadlines and open the people app', async () => {
  const { lentChange, giftChange } = await import('../lib/circle.ts');
  const people = [
    ok('people', lentChange(null, { itemName: 'Máy khoan', borrower: 'Anh Tuấn', personId: null, borrowedDate: '2026-11-01', dueDate: '2026-11-25', returnedDate: null, note: '' })),
    ok('people', giftChange(null, { recipient: 'Mẹ', personId: null, occasion: 'Sinh nhật mẹ', occasionDate: '2026-12-01', idea: '', budget: 0, actual: null, status: 'pending', note: '' })),
    ok('people', giftChange(null, { recipient: 'Bố', personId: null, occasion: 'Tết', occasionDate: '2027-02-06', idea: '', budget: 0, actual: null, status: 'pending', note: '' })),
  ];
  const [item] = morningBriefing({ people }, T, 8, new Set(), kit);
  assert.equal(item.group, 'deadlines');
  assert.equal(item.title, 'Anh Tuấn mượn Máy khoan: quá hẹn 4 ngày');
  assert.equal(item.target, 'lend');
  assert.equal(item.text, 'Còn 1 mục khác đến hạn trong 3 ngày.');
  const gift = morningBriefing({ people: people.slice(1) }, T, 8, new Set(), kit)[0];
  assert.deepEqual([gift.title, gift.target], ['Quà Sinh nhật mẹ: còn 2 ngày, chưa mua', 'gifts']);
});

test('việc đặt cho hôm nay và lời nhắc cũng là hạn chót: không còn câu “không có hạn chót” khi đang có việc hôm nay', () => {
  const marks = [{ kind: 'task', id: 't1', title: 'Nộp báo cáo tháng', day: T }, { kind: 'reminder', id: 'r1', title: 'Đóng tiền mạng', day: '2026-12-01' }, { kind: 'task', id: 't2', title: 'Mua vé xe Tết', day: '2026-12-20' }];
  const [item] = morningBriefing({ marks }, T, 8, new Set(), kit);
  assert.deepEqual(item, { group: 'deadlines', title: 'Nộp báo cáo tháng: hạn hôm nay', text: 'Còn 1 mục khác đến hạn trong 3 ngày.', target: 'task', recordId: 't1' });
  assert.deepEqual(morningBriefing({ marks: marks.slice(2) }, T, 8, new Set(), kit), [], 'việc còn xa hơn 3 ngày thì chưa nhắc');
  assert.deepEqual(morningBriefing({ marks }, T, 8, new Set(['deadlines']), kit), [], 'tắt phần Hạn chót thì không nhắc');
});

test('a planned workout shows under health when nothing else is due, and goes once logged', async () => {
  const { planChange, logFromPlan } = await import('../lib/workouts.ts');
  const plan = ok('health', planChange(null, { name: 'Chạy bộ sáng', kind: 'chay-bo', weekdays: [0], minutes: 30, note: '' }));
  const [item] = morningBriefing({ health: [plan] }, T, 8, new Set(), kit);
  assert.deepEqual([item.group, item.title, item.target], ['health', 'Lịch tập hôm nay: Chạy bộ sáng', 'workout']);
  const done = ok('health', logFromPlan({ id: plan.id, day: null, data: plan.data }, T));
  assert.deepEqual(morningBriefing({ health: [plan, done] }, T, 8, new Set(), kit), []);
});
