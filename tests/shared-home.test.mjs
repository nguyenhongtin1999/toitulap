import test from 'node:test';
import assert from 'node:assert/strict';
import { checkLifeChange } from '../lib/life-spaces.ts';
import * as home from '../lib/shared-home.ts';
import { groupViews } from '../lib/split-groups.ts';

const T = '2027-01-02', G = 'kgnhaminh0000001';
const item = (id, kind, data, day = null) => ({ id, kind, day, data });
const group = (members, more = {}, id = G) => item(id, 'sgroup', { name: 'Nhà mình', kind: 'house', members, me: 'Mình', note: '', ...more });
const spend = (id, day, amount, payer, participants, more = {}) => item(id, 'sexp', { groupId: G, title: 'Gạo', amount, payer, participants, expenseId: null, ...more }, day);
const turn = (id, more = {}) => item(id, 'hturn', { title: 'Đổ rác', art: 'bin', repeat: 'daily', due: T, people: ['Mình', 'Hân', 'Khoa'], at: 0, everyone: true, ...more });
const bill = (id, more = {}) => item(id, 'hbill', { title: 'Tiền điện', amount: 450000, dueDay: 10, payer: 'Hân', since: '2026-12-20', paidOn: null, ...more });
/** Áp thay đổi như kho thật: mọi mục đều phải qua được khâu kiểm tra của app. */
const apply = (space, items, changes = []) => { const map = new Map(items.map(row => [row.id, row])); for (const change of changes) { const checked = checkLifeChange(space, change); assert.ok(checked.ok, `${space} ${JSON.stringify(change)} ${checked.reason ?? ''}`); if ('deleted' in checked.change) map.delete(change.id); else map.set(change.id, { day: null, ...checked.change }); } return [...map.values()]; };
const play = (state, changes) => ({ home: apply('home', state.home, changes.home), money: apply('money', state.money, changes.money) });
const houseOf = state => home.houseOf(state.home, state.money);
const names = ['Mình', 'Hân', 'Khoa'];

test('Sổ nhà nhận đúng sáu loại mới và từ chối dữ liệu sai', () => {
  const ok = (id, kind, data, day = null) => checkLifeChange('home', { id, kind, day, data }).ok;
  const rule = { topic: 'quiet', title: '', value: '23:00', text: '', agreed: true, agreedOn: T };
  assert.ok(ok('hr-quiet', 'hrule', rule)); assert.ok(ok('hr-x0123456789', 'hrule', { ...rule, topic: 'custom', title: 'Máy giặt', value: '', text: 'Giặt trước 21:00' }));
  assert.ok(!ok('hr-quiet', 'hrule', { ...rule, topic: 'kitchen' }), 'mã và chủ đề phải khớp nhau'); assert.ok(!ok('hr-hacker', 'hrule', rule)); assert.ok(!ok('hr-quiet', 'hrule', { ...rule, value: '', text: '' }), 'đã chốt thì phải có câu'); assert.ok(!ok('hr-x0123456789', 'hrule', { ...rule, topic: 'custom', title: '', text: 'abc' }));
  const t = turn('ht0000000000').data; assert.ok(ok('ht0000000000', 'hturn', t)); for (const bad of [{ at: 3 }, { people: [] }, { due: '2027-02-31' }, { art: 'mèo' }, { repeat: 'hourly' }, { title: '  ' }]) assert.ok(!ok('ht0000000000', 'hturn', { ...t, ...bad }), JSON.stringify(bad));
  const b = bill('hb0000000000').data; assert.ok(ok('hb0000000000', 'hbill', b)); for (const bad of [{ dueDay: 0 }, { dueDay: 32 }, { amount: 0 }, { payer: '' }, { paidOn: 'hôm qua' }]) assert.ok(!ok('hb0000000000', 'hbill', { ...b, ...bad }), JSON.stringify(bad));
  assert.ok(ok('hd0000000000', 'hdone', { turnId: 'ht0000000000', title: 'Đổ rác', who: 'Hân' }, T)); assert.ok(!ok('hd0000000000', 'hdone', { turnId: 'ht0000000000', title: 'Đổ rác', who: 'Hân' }), 'lượt đã làm phải có ngày');
  assert.ok(ok('hg0000000000', 'hguest', { name: 'Mẹ', host: 'Hân', nights: 2 }, T)); assert.ok(!ok('hg0000000000', 'hguest', { name: 'Mẹ', host: 'Hân', nights: -1 }, T)); assert.ok(ok('hs-home', 'hsetup', { groupId: G, away: [] })); assert.ok(!ok('hs-khac', 'hsetup', { groupId: G, away: [] }));
});

test('Nhà lấy từ nhóm chia tiền loại Ở ghép: thêm người, dọn đi, đón về, đổi tên', () => {
  let state = { home: [], money: [] }; assert.deepEqual(houseOf(state).people, []);
  state = play(state, home.addPerson(houseOf(state), ' Hân ')); const made = state.money[0]; assert.equal(made.data.kind, 'house'); assert.deepEqual(made.data.members, ['Mình', 'Hân'], 'người đầu tiên thì lập luôn nhóm của nhà');
  state = play(state, home.addPerson(houseOf(state), 'Khoa')); assert.deepEqual(houseOf(state).people, names); assert.equal(home.seatOf(houseOf(state), 'khoa'), 2);
  const fresh = play(state, home.removePerson(houseOf(state), 'Khoa')); assert.deepEqual(fresh.money[0].data.members, ['Mình', 'Hân'], 'chưa dính khoản nào thì bỏ hẳn khỏi nhóm'); assert.equal(fresh.home.length, 0);
  state = { ...state, money: [{ ...state.money[0], id: G }, spend('kx00000000000001', T, 90000, 'Khoa', names), item('ks00000000000001', 'ssettle', { groupId: G, from: 'Hân', to: 'Khoa', amount: 30000 }, T)] };
  const left = play(state, home.removePerson(houseOf(state), 'Khoa')); assert.deepEqual(houseOf(left).people, ['Mình', 'Hân']); assert.deepEqual(left.money[0].data.members, names, 'còn trong khoản chung thì giữ lại trong nhóm'); assert.equal(home.seatOf(houseOf(left), 'Khoa'), 2, 'người khác không đổi màu');
  const back = play(left, home.addPerson(houseOf(left), 'khoa')); assert.deepEqual(houseOf(back).people, names, 'người từng dọn đi thì về đúng chỗ cũ');
  state.home = [turn('ht0000000000'), item('hd0000000000', 'hdone', { turnId: 'ht0000000000', title: 'Đổ rác', who: 'Khoa' }, T), bill('hb0000000000', { payer: 'Khoa' }), item('hg0000000000', 'hguest', { name: 'Mẹ', host: 'Khoa', nights: 0 }, T)];
  const renamed = play(state, home.renamePerson(houseOf(state), state.home, 'Khoa', 'Đăng Khoa')), said = JSON.stringify(renamed); assert.ok(!/"Khoa"/.test(said), said); assert.equal(said.match(/"Đăng Khoa"/g).length, 8, 'nhóm, người trả, người chia, lần trả, lượt việc, lượt đã làm, khoản hằng tháng, khách');
  const mine = play(state, home.renamePerson(houseOf(state), state.home, 'Mình', 'Tín')); assert.equal(houseOf(mine).me, 'Tín'); assert.deepEqual(houseOf(mine).people, ['Tín', 'Hân', 'Khoa']); assert.ok(home.isMe(houseOf(mine), 'tín'));
});

test('Có hơn một nhà: lấy nhà có ghi chép gần nhất, đổi nhà thì nhớ', () => {
  const old = group(['Mình', 'Tú'], { name: 'Nhà cũ' }, 'kgnhacu000000001'), money = [old, group(names), item('kx00000000000002', 'sexp', { groupId: old.id, title: 'Điện', amount: 100000, payer: 'Tú', participants: ['Mình', 'Tú'], expenseId: null }, '2026-10-01'), spend('kx00000000000001', T, 90000, 'Mình', names), item('kgdichoi00000001', 'sgroup', { name: 'Đà Lạt', kind: 'trip', members: names, me: 'Mình', note: '' })];
  const house = home.houseOf([], money); assert.equal(house.group.id, G); assert.equal(house.houses.length, 2, 'nhóm đi chơi không tính là nhà');
  const state = play({ home: [item('hs-home', 'hsetup', { groupId: null, away: ['Hân'] })], money }, home.chooseHouse(house, old.id)); assert.equal(houseOf(state).group.group.name, 'Nhà cũ'); assert.deepEqual(houseOf(state).away, [], 'danh sách dọn đi là của nhà trước nên bỏ');
});

test('Quy ước: chốt, đổi, bỏ chốt, tự thêm; điều đã ghi nhận ở bản cũ được mang sang', () => {
  let state = { home: [], money: [] }; const views = legacy => home.ruleViews(state.home, legacy); assert.equal(views().length, 8); assert.ok(views().every(rule => !rule.agreed));
  const old = views(['quiet', 'bills', 'khác']); assert.deepEqual(home.agreedIds(old), ['quiet', 'bills']); assert.equal(old[0].text, 'Sau 23:00, báo trước nếu có việc'); assert.ok(old[0].legacy); assert.equal(old[0].agreedOn, null);
  state = play(state, home.agreeRule(views()[0], '22:30', '', T)); assert.equal(views()[0].value, '22:30'); assert.equal(views()[0].agreedOn, T);
  state = play(state, home.agreeRule(views()[0], '23:00', ' Nhỏ tiếng giúp ', '2027-02-01')); assert.deepEqual([views()[0].agreedOn, views()[0].text], [T, 'Nhỏ tiếng giúp'], 'giữ ngày chốt đầu tiên');
  state = play(state, home.dropRule(views()[0])); assert.equal(views(['quiet'])[0].agreed, false, 'đã bỏ chốt thì danh sách cũ không kéo nó trở lại'); assert.equal(views()[0].value, '23:00', 'vẫn nhớ cách đã chọn');
  state = play(state, { home: [home.ownRule('Máy giặt', 'Giặt trước 21:00', T)] }); const own = views().at(-1); assert.equal(own.topic, 'custom'); assert.equal(home.agreedIds(views()).length, 1); state = play(state, home.dropRule(own)); assert.equal(views().length, 8, 'điều tự thêm bỏ chốt là xoá');
});

test('Việc nhà xoay vòng: xong thì sang người kế, trễ thì hẹn lại từ hôm nay, đổi lượt giữ nguyên vòng', () => {
  const state = { home: [turn('ht0000000000', { due: '2026-12-31' }), turn('ht0000000001', { title: 'Lau bếp', repeat: 'weekly', at: 1, due: T }), turn('ht0000000002', { title: 'Mua đồ', repeat: 'monthly', at: 2, due: '2027-01-31' })], money: [group(names)] }, views = s => home.turnViews(s.home, houseOf(s), T);
  const [trash, kitchen, shop] = views(state); assert.deepEqual([trash.who, trash.mine, trash.daysLeft, home.waitsForMe(trash)], ['Mình', true, -2, true]); assert.equal(home.myTurns(views(state)).length, 1);
  assert.deepEqual([0, 1, 2, 3].map(step => home.turnAhead(trash, step, T)), [{ who: 'Mình', day: '2026-12-31' }, { who: 'Hân', day: '2027-01-03' }, { who: 'Khoa', day: '2027-01-04' }, { who: 'Mình', day: '2027-01-05' }], 'trễ thì lượt sau tính từ hôm nay');
  assert.equal(home.turnAhead(kitchen, 1, T).day, '2027-01-09'); assert.equal(home.turnAhead(shop, 1, T).day, '2027-02-28', 'tháng thiếu ngày');
  const done = play(state, home.finishTurn(trash, state.home, T)), after = views(done).find(view => view.turn.title === 'Đổ rác'); assert.deepEqual([after.who, after.turn.due], ['Hân', '2027-01-03']); assert.equal(home.turnsDone(done.home, 'Mình', T), 1); assert.equal(home.turnsDone(done.home, 'Hân', T), 0);
  const swapped = play(state, home.swapTurn(trash)); assert.deepEqual(views(swapped).find(view => view.turn.title === 'Đổ rác').people, ['Hân', 'Mình', 'Khoa']); const last = play(state, home.swapTurn(shop)); assert.deepEqual(views(last).find(view => view.turn.title === 'Mua đồ').people, ['Khoa', 'Hân', 'Mình'], 'người cuối vòng đổi với người đầu vòng');
  const mineLate = [turn('ht0000000003', { title: 'Của Hân', at: 1, due: '2026-12-20' }), turn('ht0000000004', { title: 'Của mình', due: T })]; assert.deepEqual(home.turnViews(mineLate, houseOf(state), T).map(view => view.turn.title), ['Của mình', 'Của Hân'], 'việc đang chờ mình đứng đầu');
});

test('Vòng việc nhà theo người đang ở: người dọn đi thì bỏ qua, người mới vào việc chung, việc chia riêng thì không', () => {
  const house = people => ({ people, me: 'Mình', group: null, houses: [], setup: { groupId: null, away: [] }, away: [] }), view = (data, people) => home.turnViews([turn('ht0000000000', data)], house(people), T)[0];
  assert.deepEqual(view({ at: 1 }, ['Mình', 'Khoa']).who, 'Khoa', 'Hân đang tới lượt mà đã đi thì tới Khoa'); assert.deepEqual(view({}, [...names, 'Vy']).people, [...names, 'Vy']); assert.deepEqual(view({ everyone: false, people: ['Mình', 'Hân'] }, [...names, 'Vy']).people, ['Mình', 'Hân']); assert.deepEqual(view({ everyone: false, people: ['Hân'] }, ['Mình', 'Khoa']).people, ['Mình', 'Khoa'], 'không còn ai trong vòng thì cả nhà cùng làm');
  const saved = (data, input) => home.saveTurn(data && view(data, names), house(names), { title: ' Rửa chén ', art: 'dishes', repeat: 'daily', due: T, ...input }).home[0].data;
  assert.deepEqual(saved(null, { people: names, first: 'Khoa' }), { title: 'Rửa chén', art: 'dishes', repeat: 'daily', due: T, people: names, at: 2, everyone: true }); const two = saved({ people: ['Khoa', 'Hân', 'Mình'], at: 1 }, { people: ['Mình', 'Khoa'], first: 'Mình' }); assert.deepEqual([two.people, two.at, two.everyone], [['Khoa', 'Mình'], 1, false], 'bỏ bớt người thì giữ nguyên thứ tự vòng');
});

test('Sổ lượt đã làm không phình mãi: quá bốn nghìn lượt thì bỏ những lượt cũ nhất', () => {
  const old = Array.from({ length: 4000 }, (_, i) => item(`hd${String(i).padStart(10, '0')}`, 'hdone', { turnId: 'ht0000000000', title: 'Đổ rác', who: 'Hân' }, i < 60 ? '2020-01-01' : '2026-06-01')), rows = [turn('ht0000000000'), ...old], state = { home: rows, money: [group(names)] }, view = home.turnViews(rows, houseOf(state), T)[0];
  const changes = home.finishTurn(view, rows, T).home, gone = changes.filter(change => change.deleted); assert.equal(gone.length, 50); assert.ok(gone.every(change => old.find(row => row.id === change.id).day === '2020-01-01')); assert.equal(home.finishTurn(view, rows.slice(0, 100), T).home.length, 2);
});

test('Khoản hằng tháng: hạn kế tiếp, tháng thiếu ngày, đóng rồi thì hẹn tháng sau, trễ thì nhắc mười ngày', () => {
  const due = (more, today) => home.billDue({ dueDay: 10, since: '2026-01-01', paidOn: null, ...more }, today);
  assert.equal(due({ since: '2027-01-02' }, T), '2027-01-10'); assert.equal(due({ paidOn: '2027-01-10' }, T), '2027-02-10'); assert.equal(due({ dueDay: 31, paidOn: '2027-01-31' }, '2027-02-01'), '2027-02-28'); assert.equal(due({ dueDay: 30, paidOn: '2026-12-30' }, T), '2027-01-30');
  assert.equal(due({ dueDay: 28, paidOn: '2026-11-28' }, T), '2026-12-28', 'tháng trước chưa đóng, mới trễ năm ngày'); assert.equal(due({ dueDay: 15, paidOn: '2026-11-15' }, T), '2027-01-15', 'quá mười ngày thì thôi nhắc chuyện cũ'); assert.equal(due({ dueDay: 1, since: '2027-01-02' }, T), '2027-02-01', 'mới ghi hôm nay thì không báo trễ');
  assert.equal(due({ dueDay: 1, paidOn: '2026-12-01' }, T), '2027-01-01');
  const state = { home: [bill('hb0000000000'), bill('hb0000000001', { title: 'Tiền nhà', amount: 6000000, dueDay: 5, payer: 'Mình' })], money: [group(names)] }, views = home.billViews(state.home, houseOf(state), T); assert.deepEqual(views.map(view => [view.bill.title, view.daysLeft, view.each]), [['Tiền nhà', 3, 2000000], ['Tiền điện', 8, 150000]]);
  const paid = play(state, { home: [home.payBill(views[0])] }); assert.equal(home.billViews(paid.home, houseOf(paid), T)[1].due, '2027-02-05'); const edited = home.saveBill(views[1], { title: ' Điện ', amount: 500000, dueDay: 12, payer: 'Khoa' }, T).data; assert.deepEqual([edited.title, edited.since, edited.paidOn], ['Điện', '2026-12-20', null]);
});

test('Khách ghé: sắp tới và đang ở thì còn thấy, đã về thì thôi', () => {
  const guest = (id, day, nights) => item(id, 'hguest', { name: id.slice(-1), host: 'Hân', nights }, day), views = home.guestViews([guest('hg000000000a', '2027-01-01', 3), guest('hg000000000b', '2027-01-01', 0), guest('hg000000000c', '2027-01-08', 0), guest('hg000000000d', T, 0), guest('hg000000000e', '2026-12-31', 2)], T);
  assert.deepEqual(views.map(view => [view.guest.name, view.daysLeft, view.here]), [['e', -2, true], ['a', -1, true], ['d', 0, true], ['c', 6, false]]);
});

test('Hoàn tác trả đúng cả hai sổ về như trước, kể cả thứ vừa tạo và thứ vừa xoá', () => {
  const state = { home: [turn('ht0000000000'), bill('hb0000000000')], money: [group(names), spend('kx00000000000001', T, 90000, 'Mình', names)] }, view = home.billViews(state.home, houseOf(state), T)[0];
  const changes = { home: [home.payBill(view), { id: 'ht0000000000', deleted: true }], money: [spend('kx00000000000009', T, 450000, 'Hân', names), { id: 'kx00000000000001', deleted: true }] }, after = play(state, changes), back = play(after, home.undoHouse(state.home, state.money, changes)), sorted = rows => [...rows].sort((a, b) => a.id.localeCompare(b.id));
  assert.notDeepEqual(sorted(after.home), sorted(state.home)); assert.deepEqual(sorted(back.home), sorted(state.home)); assert.deepEqual(sorted(back.money), sorted(state.money)); assert.equal(groupViews(back.money)[0].expenses.length, 1);
});
