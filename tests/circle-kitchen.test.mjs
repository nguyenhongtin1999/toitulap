import test from 'node:test';
import assert from 'node:assert/strict';
import { checkLifeChange } from '../lib/life-spaces.ts';
import { giftChange, giftStatusChange, giftViews, giftYear, gotChange, gotThankChange, gotViews, lentChange, lentReturnChange, lentSummary, lentViews, socialChange, socialGoalChange, socialStats, energyText } from '../lib/circle.ts';
import { dishChange, dishCookedChange, dishRateChange, dishSummary, dishViews, eateryChange, eateryPick, eateryTriedChange, eateryViews, eateryAreas, hostChange, hostDefaultChecklist, hostIngredients, hostToggleChange, hostViews, splitLines } from '../lib/kitchen-book.ts';
import { orderChange, orderStatusChange, orderSummary, orderViews } from '../lib/online-orders.ts';
import { CALM_DAYS, calmChange, calmComplete, calmRunOf, calmStart, calmState } from '../lib/calm-program.ts';

const T = '2026-11-29';
const store = (space, changes, items = []) => {
  const map = new Map(items.map(i => [i.id, i]));
  for (const c of changes) { const r = checkLifeChange(space, c); assert.equal(r.ok, true, JSON.stringify(c) + (r.reason ?? '')); if (r.change.deleted) map.delete(c.id); else map.set(c.id, r.change); }
  return [...map.values()];
};
const refused = (space, change) => assert.equal(checkLifeChange(space, change).ok, false, JSON.stringify(change));

test('lent items: overdue first, return and undo, dates checked', () => {
  let items = store('people', [
    lentChange(null, { itemName: 'Máy khoan', borrower: 'Anh Tuấn', personId: null, borrowedDate: '2026-11-01', dueDate: '2026-11-20', returnedDate: null, note: '' }),
    lentChange(null, { itemName: 'Sách Atomic Habits', borrower: 'Mai', personId: null, borrowedDate: '2026-11-25', dueDate: '2026-12-01', returnedDate: null, note: '' }),
    lentChange(null, { itemName: 'Lều', borrower: 'Nam', personId: null, borrowedDate: '2026-10-01', dueDate: null, returnedDate: null, note: '' }),
  ]);
  let views = lentViews(items, T);
  assert.deepEqual(views.map(v => v.data.itemName), ['Máy khoan', 'Sách Atomic Habits', 'Lều']);
  assert.equal(views[0].label, 'Quá hẹn 9 ngày');
  assert.equal(views[1].dueSoon, true);
  assert.equal(views[2].label, 'Đã mượn 59 ngày');
  assert.deepEqual(lentSummary(views), { out: 3, overdue: 1, dueSoon: 1, returned: 0 });
  items = store('people', [lentReturnChange(views[0], T)], items);
  views = lentViews(items, T);
  assert.equal(views.at(-1).data.itemName, 'Máy khoan');
  assert.equal(views.at(-1).label, 'Đã trả sau 28 ngày');
  items = store('people', [lentReturnChange(views.at(-1), null)], items);
  assert.equal(lentSummary(lentViews(items, T)).overdue, 1);
  refused('people', lentChange(null, { itemName: 'X', borrower: 'Y', personId: null, borrowedDate: '2026-11-10', dueDate: '2026-11-01', returnedDate: null, note: '' }));
  refused('people', lentChange(null, { itemName: 'X', borrower: 'Y', personId: 'not-a-person', borrowedDate: '2026-11-10', dueDate: null, returnedDate: null, note: '' }));
});

test('gifts: upcoming window, status, yearly totals and received thanks', () => {
  let items = store('people', [
    giftChange(null, { recipient: 'Mẹ', personId: null, occasion: 'Sinh nhật mẹ', occasionDate: '2026-12-05', idea: 'Khăn len', budget: 500000, actual: null, status: 'pending', note: '' }),
    giftChange(null, { recipient: 'Lan', personId: null, occasion: 'Tân gia', occasionDate: '2026-11-15', idea: '', budget: 300000, actual: 420000, status: 'given', note: '' }),
    giftChange(null, { recipient: 'Bố', personId: null, occasion: 'Tết', occasionDate: '2027-02-06', idea: '', budget: 0, actual: null, status: 'pending', note: '' }),
    gotChange(null, { giver: 'Chị Hà', occasion: 'Sinh nhật', giftName: 'Bình giữ nhiệt', receivedDate: '2026-11-20', thanked: false, note: '' }),
  ]);
  const views = giftViews(items, T);
  assert.deepEqual(views.map(v => v.data.recipient), ['Mẹ', 'Bố', 'Lan']);
  assert.equal(views[0].upcoming, true);
  assert.equal(views[0].label, 'Còn 6 ngày');
  assert.equal(views[1].upcoming, false);
  assert.equal(views[2].overBudget, true);
  assert.deepEqual(giftYear(views, '2026'), { count: 2, given: 1, spent: 420000, budget: 800000, overBudget: 1 });
  items = store('people', [giftStatusChange(views[0], 'bought')], items);
  assert.equal(giftViews(items, T)[0].data.status, 'bought');
  const got = gotViews(items);
  assert.equal(got[0].data.thanked, false);
  items = store('people', [gotThankChange(got[0], true)], items);
  assert.equal(gotViews(items)[0].data.thanked, true);
  refused('people', giftChange(null, { recipient: 'A', personId: null, occasion: 'B', occasionDate: null, idea: '', budget: -1, actual: null, status: 'pending', note: '' }));
  refused('people', giftChange(null, { recipient: 'A', personId: null, occasion: 'B', occasionDate: null, idea: '', budget: 0, actual: null, status: 'lost', note: '' }));
});

test('social battery: week total, goal, charging kinds and four weeks', () => {
  const items = store('people', [
    socialChange(null, '2026-11-24', { title: 'Cà phê nhóm đại học', kind: 'friends', energy: 2, note: '' }),
    socialChange(null, '2026-11-26', { title: 'Họp phòng', kind: 'colleagues', energy: -2, note: '' }),
    socialChange(null, '2026-11-28', { title: 'Ăn tối nhà ngoại', kind: 'family', energy: 1, note: '' }),
    socialChange(null, '2026-11-12', { title: 'Tiệc công ty', kind: 'colleagues', energy: -1, note: '' }),
    socialGoalChange(2),
  ]);
  const s = socialStats(items, T);
  assert.equal(s.weekStart, '2026-11-23');
  assert.equal(s.count, 3);
  assert.equal(s.net, 1);
  assert.equal(s.weeklyGoal, 2);
  assert.equal(s.reachedGoal, true);
  assert.equal(s.mostCharging, 'friends');
  assert.equal(s.mostDraining, 'colleagues');
  assert.deepEqual(s.weeks.map(w => w.count), [0, 1, 0, 3]);
  assert.equal(s.text, 'Tuần thiên về nạp pin.');
  assert.equal(energyText(-1.5), '-1,5');
  refused('people', socialChange(null, T, { title: 'X', kind: 'friends', energy: 3, note: '' }));
  refused('people', socialGoalChange(20));
});

test('my dishes: cook count, rating toggle, sorting and ingredient search', () => {
  let items = store('kitchen', [
    dishChange(null, { name: 'Canh chua cá', minutes: 30, cost: 60000, servings: 2, ingredients: splitLines('- Cá basa\n- Cà chua\n2. Dứa', 30), steps: ['Nấu nước', 'Cho cá'], note: '', rating: 0, cookCount: 0, lastCooked: null }),
    dishChange(null, { name: 'Bánh xèo', minutes: 45, cost: null, servings: null, ingredients: ['Bột', 'Tôm'], steps: [], note: '', rating: 0, cookCount: 0, lastCooked: null }),
  ], []);
  let views = dishViews(items);
  assert.deepEqual(views.map(d => d.data.name), ['Bánh xèo', 'Canh chua cá']);
  assert.deepEqual(views[1].data.ingredients, ['Cá basa', 'Cà chua', 'Dứa']);
  items = store('kitchen', [dishCookedChange(views[1], '2026-10-20'), dishRateChange(views[0], 5)], items);
  views = dishViews(items, 'cooked');
  assert.equal(views[0].data.name, 'Canh chua cá');
  assert.equal(dishViews(items, 'rating')[0].data.name, 'Bánh xèo');
  items = store('kitchen', [dishRateChange(dishViews(items, 'rating')[0], 5)], items);
  assert.equal(dishViews(items, 'rating')[0].data.rating, 0);
  assert.deepEqual(dishViews(items, 'name', 'dua').map(d => d.data.name), ['Canh chua cá']);
  const sum = dishSummary(items, T);
  assert.equal(sum.cooked, 1);
  assert.equal(sum.forgotten.length, 1);
});

test('eateries: tried before want, areas, marking tried and a pick for today', () => {
  let items = store('kitchen', [
    eateryChange(null, { name: 'Phở Hòa', area: 'Quận 3', status: 'tried', bestDish: 'Phở tái', rating: 4, avgPrice: 70000, lastVisit: '2026-10-01', wantReason: 'x', wantSource: 'y', note: '' }),
    eateryChange(null, { name: 'Bún chả Hương Liên', area: 'Hai Bà Trưng', status: 'want', bestDish: 'ignored', rating: 5, avgPrice: null, lastVisit: '2026-10-01', wantReason: 'Bạn giới thiệu', wantSource: 'Mai', note: '' }),
  ]);
  const all = eateryViews(items);
  assert.deepEqual(all.map(r => r.data.name), ['Phở Hòa', 'Bún chả Hương Liên']);
  assert.equal(all[0].data.wantReason, '');
  assert.equal(all[1].data.rating, null);
  assert.equal(all[1].data.bestDish, '');
  assert.deepEqual(eateryAreas(items), ['Hai Bà Trưng', 'Quận 3']);
  assert.equal(eateryPick(items, T, '', 0).place.data.name, 'Bún chả Hương Liên');
  assert.equal(eateryPick(items, T, 'Quận 3', 0).why, 'Quán bạn chấm cao, lâu rồi chưa quay lại');
  items = store('kitchen', [eateryTriedChange(all[1], { rating: 5, bestDish: 'Bún chả', avgPrice: 60000, day: T })], items);
  assert.equal(eateryViews(items, 'want').length, 0);
  assert.equal(eateryViews(items, 'tried')[0].data.name, 'Bún chả Hương Liên');
});

test('hosting: checklist progress, ordering and menu ingredients without repeats', () => {
  const dish = dishChange(null, { name: 'Gà chiên mắm', minutes: 40, cost: null, servings: 4, ingredients: ['Gà', 'Nước mắm', 'Tỏi'], steps: [], note: '', rating: 0, cookCount: 0, lastCooked: null });
  let items = store('kitchen', [dish,
    hostChange(null, { title: 'Bạn đại học tới ăn tối', eventDate: '2026-12-05', guestCount: 4, note: '', menu: [{ ref: 'r:com-trung', title: 'Cơm trứng' }, { ref: 'd:' + dish.id, title: 'Gà chiên mắm' }], checklist: hostDefaultChecklist(), shoppingAdded: false }),
    hostChange(null, { title: 'Họp lớp', eventDate: '2026-11-01', guestCount: 10, note: '', menu: [], checklist: [], shoppingAdded: false }),
  ]);
  const views = hostViews(items, T);
  assert.deepEqual(views.map(v => v.label), ['Còn 6 ngày', 'Đã qua 28 ngày']);
  assert.equal(views[0].total, 3);
  items = store('kitchen', [hostToggleChange(views[0], 'don-nha')], items);
  assert.equal(hostViews(items, T)[0].done, 1);
  const recipes = [{ id: 'com-trung', title: 'Cơm trứng', ingredients: [{ name: 'Trứng' }, { name: 'Tỏi' }] }];
  const dishes = dishViews(items);
  assert.deepEqual(hostIngredients(views[0].data, recipes, dishes), ['Trứng', 'Tỏi', 'Gà', 'Nước mắm']);
  refused('kitchen', hostChange(null, { title: 'X', eventDate: T, guestCount: 2, note: '', menu: [{ ref: 'r:a', title: 'A' }, { ref: 'r:a', title: 'A' }], checklist: [], shoppingAdded: false }));
  refused('kitchen', hostChange(null, { title: 'X', eventDate: T, guestCount: 0, note: '', menu: [], checklist: [], shoppingAdded: false }));
});

test('online orders: late and today, received date, monthly spending', () => {
  let items = store('prices', [
    orderChange(null, { itemName: 'Tai nghe', shop: 'Shopee', price: 350000, orderDate: '2026-11-20', expectedDate: '2026-11-27', status: 'dang-giao', receivedDate: null, note: '' }),
    orderChange(null, { itemName: 'Ốp lưng', shop: 'Lazada', price: 50000, orderDate: '2026-11-28', expectedDate: T, status: 'da-dat', receivedDate: '2026-11-28', note: '' }),
    orderChange(null, { itemName: 'Giày', shop: '', price: 900000, orderDate: '2026-11-02', expectedDate: null, status: 'da-huy', receivedDate: null, note: '' }),
  ]);
  const views = orderViews(items, T);
  assert.deepEqual(views.map(v => v.label), ['Trễ 2 ngày', 'Dự kiến giao hôm nay']);
  assert.equal(views[1].data.receivedDate, null);
  assert.deepEqual(orderSummary(items, T), { active: 2, late: 1, today: 1, waitingValue: 400000, monthCount: 2, monthSpent: 400000 });
  items = store('prices', [orderStatusChange(views[0], 'da-nhan', T)], items);
  const done = orderViews(items, T, 'done');
  assert.equal(done[0].data.receivedDate, T);
  assert.equal(done[0].label, 'Nhận 29/11');
});

test('seven calm days open by date, in order, and keep answers', () => {
  assert.equal(CALM_DAYS.length, 7);
  assert.ok(CALM_DAYS.every(d => d.intro && d.activity && d.question.endsWith('?')));
  let run = calmStart('2026-11-27', null);
  let s = calmState(run, T);
  assert.equal(s.unlockedDay, 3);
  assert.deepEqual(s.days.map(d => d.status), ['open', 'waiting', 'waiting', 'locked', 'locked', 'locked', 'locked']);
  assert.equal(s.behind, 2);
  assert.equal(calmComplete(run, 2, 'abc', T).ok, false);
  assert.equal(calmComplete(run, 1, '   ', T).ok, false);
  for (const day of [1, 2, 3]) { const r = calmComplete(run, day, 'Câu trả lời ' + day, T); assert.equal(r.ok, true); run = r.run; }
  assert.equal(calmComplete(run, 4, 'sớm', T).reason, 'Ngày này chưa mở. Mỗi ngày hành trình mở thêm một ngày, mai quay lại nhé.');
  const edited = calmComplete(run, 1, 'Sửa lại', T);
  assert.equal(edited.run.days['1'].answer, 'Sửa lại');
  assert.equal(edited.run.totalAnswers, 3);
  let items = store('mood', [calmChange(run)]);
  for (let day = 4; day <= 7; day++) { const r = calmComplete(calmRunOf(items), day, 'Ngày ' + day, '2026-12-03'); assert.equal(r.ok, true); items = store('mood', [calmChange(r.run)], items); }
  run = calmRunOf(items);
  assert.equal(run.finishedAt, '2026-12-03');
  assert.equal(run.completedRuns, 1);
  assert.equal(calmState(run, '2026-12-03').finished, true);
  const again = calmStart('2026-12-10', run);
  assert.deepEqual([again.completedRuns, again.totalAnswers, Object.keys(again.days).length], [1, 7, 0]);
  refused('mood', calmChange({ ...run, days: { 1: run.days['1'], 3: run.days['3'] }, finishedAt: null }));
});
