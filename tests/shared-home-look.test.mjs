import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readdirSync, statSync } from 'node:fs';
import { HOUSE_ARTS, HOUSE_TOPICS, checkLifeChange } from '../lib/life-spaces.ts';
import * as home from '../lib/shared-home.ts';
import * as look from '../lib/shared-home-look.ts';
import * as forms from '../lib/shared-home-forms.ts';

const T = '2027-01-02', G = 'kgnhaminh0000001', names = ['Mình', 'Hân', 'Khoa'], url = path => new URL('../public' + path, import.meta.url), plain = text => text.replace(/\u00a0/g, ' ');
const item = (id, kind, data, day = null) => ({ id, kind, day, data }), money = [item(G, 'sgroup', { name: 'Nhà mình', kind: 'house', members: names, me: 'Mình', note: '' })], house = home.houseOf([], money);
const turnOf = (more = {}) => home.turnViews([item('ht0000000000', 'hturn', { title: 'Đổ rác', art: 'bin', repeat: 'daily', due: T, people: names, at: 0, everyone: true, ...more })], house, T)[0];
const billOf = (more = {}) => home.billViews([item('hb0000000000', 'hbill', { title: 'Tiền điện', amount: 450000, dueDay: 10, payer: 'Hân', since: T, paidOn: null, ...more })], house, T)[0];

test('Hình của trang Ở ghép: đủ hai cỡ, không có tệp thừa, không tệp nào nặng; hình mượn của trang khác vẫn còn', () => {
  for (const art of [...look.HOME_ART, ...look.SHARED_HOME_ART]) { const { large, small, width } = look.homeArt(art); for (const path of [large, small]) assert.ok(existsSync(url(path)), path); assert.ok(width >= 480); }
  const files = readdirSync(url('/shared-home-art')); assert.equal(files.length, look.HOME_ART.length * 2 + 1, 'mỗi hình hai cỡ, thêm hàng dép'); assert.ok(existsSync(url(look.SLIPPERS_ROW.src))); for (const file of files) assert.ok(statSync(url('/shared-home-art/' + file)).size < 60_000, file);
  for (const topic of HOUSE_TOPICS) assert.ok(look.TOPICS[topic].options.length >= 3, topic); for (const art of HOUSE_ARTS) assert.ok(look.CHORES[art].name && look.CHORES[art].place, art); assert.deepEqual([...look.CHORE_ORDER].sort(), [...HOUSE_ARTS].sort());
});

test('Mỗi cách chọn sẵn đều có câu ngắn, câu đầy đủ và lưu được; câu tự viết thì dùng đúng câu đã viết', () => {
  for (const topic of HOUSE_TOPICS) { const { options, say, line, ask, title } = look.TOPICS[topic]; assert.ok(ask.endsWith('?') && title); for (const [value, name] of options) { assert.ok(name && say(value) && line(value) && !/undefined/.test(say(value) + line(value)), `${topic} ${value}`); const rule = home.ruleViews([])[HOUSE_TOPICS.indexOf(topic)]; assert.ok(checkLifeChange('home', home.agreeRule(rule, value, '', T).home[0]).ok, `${topic} ${value}`); } }
  const rule = (more = {}) => ({ id: 'hr-quiet', topic: 'quiet', title: '', value: '23:00', text: '', agreed: true, agreedOn: T, legacy: false, ...more });
  assert.equal(plain(look.ruleSay(rule())), 'Sau 23:00, nói nhỏ.'); assert.equal(look.ruleLine(rule()), 'Sau 23:00, nói nhỏ và đeo tai nghe'); assert.equal(look.ruleSay(rule({ text: 'Nhỏ tiếng giúp.' })), 'Nhỏ tiếng giúp.', 'không thành hai dấu chấm'); assert.equal(look.ruleTitle(rule({ topic: 'custom', title: 'Máy giặt' })), 'Máy giặt');
  assert.equal(look.houseText([rule(), rule({ agreed: false }), rule({ topic: 'custom', title: 'Máy giặt', text: 'Giặt trước 21:00' })]), 'Nhà mình chốt:\n- Sau 23:00, nói nhỏ và đeo tai nghe\n- Giặt trước 21:00');
});

test('Giờ yên lặng: chưa tới thì còn bao lâu, đang trong giờ thì còn bao lâu nữa hết', () => {
  const at = (h, m = 0) => h * 60 + m; assert.deepEqual(look.quietNow('23:00', at(17, 40)), { inside: false, left: 320 }); assert.deepEqual(look.quietNow('23:00', at(23, 30)), { inside: true, left: 390 }); assert.deepEqual(look.quietNow('23:00', at(2)), { inside: true, left: 240 }); assert.deepEqual(look.quietNow('23:00', at(6)), { inside: false, left: 1020 });
  assert.deepEqual(look.quietNow('24:00', at(23)), { inside: false, left: 60 }); assert.deepEqual(look.quietNow('24:00', at(0, 30)), { inside: true, left: 330 }); assert.equal(look.quietNow('', 0), null); assert.deepEqual([320, 60, 5, 0].map(look.spanWords).map(plain), ['5 giờ 20 phút', '1 giờ', '5 phút', 'vài giây']);
});

test('Ngày hẹn viết cho người đọc, người và số không bị tách thành hai dòng', () => {
  const when = (left, day, hour = 9) => plain(look.whenWords(left, day, hour)); assert.deepEqual([when(0, T), when(0, T, 19), when(1, '2027-01-03'), when(4, '2027-01-06'), when(1 + 6, '2027-01-09'), when(-2, '2026-12-31')], ['Hôm nay', 'Tối nay', 'Ngày mai', 'Thứ Tư', 'Thứ Bảy 9/1', 'Trễ 2 ngày']); assert.match(look.whenWords(4, '2027-01-06', 9), /Thứ\u00a0Tư/); assert.match(look.leftWords(3), /Còn\u00a03\u00a0ngày/); assert.equal(look.shortDay('2027-01-10') + look.shortDay('2027-01-05'), 'CNT3');
  assert.deepEqual([look.short(160000), look.short(1520000), look.short(900), look.short(6000000)].map(plain), ['160k', '1,52 tr', '900 đ', '6 tr']);
});

test('Hình đoán theo tên việc, tên khoản; so trọn từ nên không nhầm', () => {
  const chores = { 'Đổ rác': 'bin', 'Rửa chén': 'dishes', 'rửa bát tối': 'dishes', 'Lau bếp': 'spray', 'Cọ nhà tắm': 'bucket', 'Quét và lau nhà': 'broom', 'Dọn tủ lạnh': 'fridge', 'Đổi nước': 'jug', 'Tưới cây': 'plant', 'Nấu cơm': 'cook', 'Đi chợ': 'bag', 'Mua đồ dùng chung': 'basket', 'Mua nước rửa chén': 'basket', 'Trực nhật': 'house', 'Vắt khăn': 'house' }; for (const [title, art] of Object.entries(chores)) assert.equal(look.choreArt(title), art, title);
  const bills = { 'Tiền nhà tháng 1': 'house', 'Tiền điện': 'bulb', 'Điện thoại bàn': 'bulb', Internet: 'router', 'Wi-Fi': 'router', 'Tiền nước': 'jug', 'Giấy, nước rửa chén': 'basket', 'Phí rác': 'bin', 'Đổi bình gas': 'pot', 'Gạo ST25': 'bag', 'Sửa khoá': 'bill' }; for (const [title, art] of Object.entries(bills)) assert.equal(look.moneyLook(title).art, art, title);
  for (const [title, art] of look.CHORE_STARTS) assert.equal(look.choreArt(title), art, title);
});

test('Câu nhắn soạn sẵn: đúng tên, đúng số, xưng “mình” với tên của mình', () => {
  assert.equal(plain(look.turnNote(turnOf({ at: 2 }), 19)), 'Khoa ơi, tối nay tới lượt Khoa đổ rác nha. Bận thì nhắn mình đổi lượt.'); assert.match(plain(look.turnNote(turnOf({ at: 1, due: '2026-12-30' }), 9)), /^Hân ơi, mấy bữa nay tới lượt Hân đổ rác nha/);
  assert.equal(plain(look.billNote(billOf(), house)), 'Nhắc nhẹ nè, tiền điện hạn ngày 10/1, mỗi người 150k. Cả nhà chuyển cho Hân trước hạn một ngày nha.'); assert.match(plain(look.billNote(billOf({ payer: 'Mình' }), house)), /chuyển cho mình trước hạn/);
  assert.match(plain(look.billNote(billOf({ dueDay: 1, since: '2026-12-01' }), house)), /^Nhắc nhẹ nè, tiền điện trễ hạn 1 ngày rồi, .* Cả nhà chuyển cho Hân trong hôm nay nha\.$/); assert.match(plain(look.billNote(billOf({ dueDay: 2 }), house)), /tiền điện hôm nay tới hạn, .* trong hôm nay nha\.$/); assert.match(plain(look.billNote(billOf({ dueDay: 3 }), house)), /tiền điện mai tới hạn, .* trong hôm nay nha\.$/);
  assert.match(plain(look.owedNote(house, { from: 'Khoa', to: 'Mình', amount: 160000 })), /^Khoa ơi, cộng mấy khoản chung thì Khoa chuyển mình 160k là đủ nha/); assert.match(plain(look.owedNote(house, { from: 'Mình', to: 'Hân', amount: 315000 })), /^Hân ơi, .* mình còn gửi Hân 315k, tối nay mình chuyển nha\.$/); assert.equal(look.owedSay(house, { from: 'Mình', to: 'Hân' }), 'Bạn chuyển Hân');
  const guest = (host, nights, daysLeft = 1) => plain(look.guestNote({ day: '2027-01-03', daysLeft, guest: { name: 'Mẹ', host, nights } }, house, 9)); assert.equal(guest('Hân', 2), 'Ngày mai mẹ của Hân ghé nhà mình, ở lại 2 đêm nha. Ai bận gì hôm đó thì nhắn lại giúp mình.'); assert.match(guest('Mình', 0), /^Ngày mai mẹ ghé nhà mình, về trong ngày nha/);
  const stay = (day, daysLeft, guest) => plain(look.guestNote({ day, daysLeft, guest }, house, 9)); assert.match(stay('2027-01-03', 1, { name: 'Mẹ Hân', host: 'Hân', nights: 1 }), /^Ngày mai mẹ Hân ghé nhà mình, ở lại 1 đêm nha/, 'tên khách đã có tên chủ nhà thì không nhắc lại'); assert.equal(stay('2027-01-01', -1, { name: 'Mẹ', host: 'Khoa', nights: 3 }), 'Mẹ của Khoa đang ở nhà mình, tới 4/1 thì về nha. Ai thấy bất tiện gì thì nhắn mình liền.'); assert.match(stay('2026-12-31', -2, { name: 'Tú', host: 'Mình', nights: 2 }), /^Tú đang ở nhà mình, hôm nay về nha\./); assert.match(stay(T, 0, { name: 'Tú', host: 'Mình', nights: 1 }), /^Hôm nay Tú ghé nhà mình, ở lại 1 đêm nha\. Ai bận gì thì nhắn lại giúp mình\.$/);
  assert.deepEqual([[T, 0, 0], [T, 0, 2], ['2027-01-01', -1, 3], ['2026-12-31', -2, 2]].map(([day, daysLeft, nights]) => plain(look.guestStay({ day, daysLeft, guest: { name: 'Tú', host: 'Mình', nights } }))), ['Về trong ngày', 'Ở lại 2 đêm', 'Ở tới 4/1', 'Hôm nay về']);
  assert.equal(plain(look.turnSay(turnOf({ at: 1, due: '2026-12-31' }), house, 9)), 'Trễ 2 ngày, Hân đổ rác'); assert.equal(look.nextSay(turnOf(), house, T), 'Mai tới Hân'); assert.equal(look.nextSay(turnOf({ people: ['Mình'], everyone: false, repeat: 'weekly' }), house, T), 'Lượt sau lại tới bạn');
});

test('Chữ trong Bảng phân công: tên gọn cho chỗ hẹp, câu cho từng ngày, câu nhắn trước lượt kế', () => {
  const slot = (title, who, more = {}) => ({ day: '2027-01-05', turnId: 'ht0000000000', title, who, done: false, late: false, ...more }), plain = text => text.replace(/\u00a0/g, ' ');
  assert.deepEqual(['Cọ nhà tắm', 'Quét và lau nhà', 'Mua đồ dùng chung', 'Đổ rác', 'Tưới cây ban công'].map(look.shortChore), ['Nhà tắm', 'Quét nhà', 'Mua đồ', 'Đổ rác', 'Tưới cây ban công']); assert.deepEqual(['Hân', 'Ngọc Anh', 'Nguyễn Ngọc Bảo Hân'].map(look.shortName), ['Hân', 'Ngọc Anh', 'Hân']);
  assert.deepEqual([0, -1, 1, -3, 4].map(look.weekWords).map(plain), ['Tuần này', 'Tuần trước', 'Tuần sau', '3 tuần trước', '4 tuần nữa']);
  assert.equal(plain(look.slotSay(house, slot('Cọ nhà tắm', 'Hân', { done: true, day: '2026-12-30' }), T)), 'Thứ Tư 30/12, Hân cọ nhà tắm, đã làm'); assert.equal(plain(look.slotSay(house, slot('Đổ rác', 'Mình', { late: true, day: T }), T)), 'Hôm nay, bạn đổ rác, đang trễ');
  const did = slot('Đổ rác', 'Hân', { done: true }), next = slot('Lau bếp', 'Hân'); assert.equal(plain(look.daySay(house, 'Hân', [])), 'Hân không có việc'); assert.equal(plain(look.daySay(house, 'Hân', [did, { ...did, title: 'Cọ nhà tắm' }])), 'Hân đã đổ rác và cọ nhà tắm'); assert.equal(plain(look.daySay(house, 'Hân', [did, next])), 'Hân đã đổ rác, còn lau bếp'); assert.equal(plain(look.daySay(house, 'Mình', [next])), 'Tới lượt bạn lau bếp');
  assert.equal(plain(look.aheadSay([next, { ...next, title: 'Đổ rác' }], T, 20)), 'Thứ Ba lau bếp và đổ rác'); assert.equal(plain(look.aheadNote([next], T, 20)), 'Hân ơi, thứ Ba tới lượt Hân lau bếp nha. Bận thì nhắn mình đổi lượt.'); assert.match(plain(look.aheadNote([{ ...next, day: T, late: true }], T, 20)), /mấy bữa nay tới lượt Hân lau bếp/);
});

test('Năm chuyện khó nói: mỗi chuyện ba câu khác nhau, tiền điện điền đúng số của nhà', () => {
  const plainTalks = look.talks([], house), filled = look.talks([billOf({ title: 'Internet' }), billOf()], house), own = look.talks([billOf({ payer: 'Mình' })], house), late = look.talks([billOf({ payer: 'Mình', dueDay: 1, since: '2026-12-01' })], house); assert.equal(plainTalks.length, 5); for (const talk of [...plainTalks, ...filled, ...own, ...late]) { assert.equal(new Set(talk.lines).size, 3); for (const line of talk.lines) assert.ok(line.length <= 200 && !/undefined|NaN/.test(line), line); }
  assert.equal(plain(filled[2].lines[0]), 'Điện tháng này 450k, mỗi người 150k nha. Hạn ngày 10/1, bạn chuyển Hân trước một ngày giúp với.', 'ai đứng ra đóng thì chuyển cho người đó'); assert.match(filled[2].lines[1], /Hân còn thiếu phần của bạn.* Bạn chuyển Hân trong tối nay/); assert.match(plain(own[2].lines[0]), /bạn chuyển mình trước một ngày giúp với/); assert.match(plain(own[2].lines[1]), /mình còn thiếu phần của bạn 150k\. Bạn chuyển trong tối nay nhé/); assert.match(plain(late[2].lines[0]), /Trễ hạn 1 ngày rồi, bạn chuyển mình trong hôm nay giúp với/); assert.match(late[2].lines[1], /^Tiền điện trễ hạn rồi/); assert.doesNotMatch(plainTalks[2].lines.slice(0, 2).join(), /\d+k/, 'chưa ghi tiền điện thì không bịa số'); for (const topic of Object.values(look.TOPICS)) if (topic.talk) assert.ok(plainTalks.some(talk => talk.id === topic.talk), topic.title);
  const every = [...plainTalks.flatMap(talk => talk.lines), ...Object.values(look.TOPICS).flatMap(topic => [topic.ask, ...topic.options.flatMap(([value]) => [topic.say(value), topic.line(value)])])].join('\n'); assert.doesNotMatch(every, /[—–·…]|\.\./, 'câu viết cho người đọc, không có ký hiệu lạ');
});

test('Biểu mẫu: thiếu thì báo câu dễ hiểu, đủ thì ra đúng dữ liệu', () => {
  const error = value => value.error; assert.equal(error(forms.readRuleForm(forms.ruleForm())), 'Ghi chuyện gì và cả nhà thống nhất thế nào.');
  const turn = forms.turnForm(house, T, { title: 'Rửa chén' }); assert.equal(forms.artOf(turn), 'dishes'); assert.equal(forms.artOf({ ...turn, art: 'house' }), 'house'); assert.equal(error(forms.readTurnForm({ ...turn, title: ' ' })), 'Ghi tên việc, ví dụ rửa chén.'); assert.equal(error(forms.readTurnForm({ ...turn, people: [] })), 'Chọn ít nhất một người làm việc này.'); assert.equal(forms.readTurnForm({ ...turn, people: ['Hân', 'Khoa'] }).first, 'Hân', 'người làm trước đã bị bỏ khỏi vòng thì lấy người đầu tiên'); assert.equal(forms.turnFormOf(house, turnOf()).art, null, 'hình đoán được thì đổi tên việc hình đổi theo'); assert.equal(forms.turnFormOf(house, turnOf({ art: 'plant' })).art, 'plant');
  const bill = forms.billForm(house, { title: 'Tiền điện', amount: '450k', dueDay: '10' }); assert.deepEqual(forms.readBillForm(bill), { title: 'Tiền điện', amount: 450000, dueDay: 10, payer: 'Mình' }); for (const dueDay of ['', '0', '32']) assert.equal(error(forms.readBillForm({ ...bill, dueDay })), 'Ngày đóng từ 1 đến 31.'); assert.equal(error(forms.readBillForm({ ...bill, amount: 'abc' })), 'Ghi tên khoản và số tiền cả nhà, ví dụ 450k.');
  const spend = (title, more = {}) => forms.readSpendForm({ ...forms.spendForm(house, T, { title, amount: '1tr2' }), ...more }); assert.deepEqual([spend('Tiền điện').category, spend('Gạo ST25').category, spend('Ổ khoá cửa').category, spend('Ổ khoá cửa').amount], ['Hóa đơn', 'Ăn uống', 'Nhà ở', 1200000]); assert.equal(error(spend('Gạo', { participants: [] })), 'Chọn ít nhất một người chia phần.');
  const name = (raw, old) => forms.readPersonName(house, raw, old); assert.deepEqual(name(' Vy '), { name: 'Vy' }); assert.equal(error(name('hân')), 'Trong nhà đã có người tên này.'); assert.deepEqual(name('hân', 'Hân'), { name: 'hân' }, 'chỉ sửa hoa thường thì được'); assert.equal(error(name('')), 'Ghi tên người ở cùng.');
  const gone = home.houseOf([item('hs-home', 'hsetup', { groupId: G, away: ['Khoa'] })], money); assert.deepEqual(forms.readPersonName(gone, 'Khoa'), { name: 'Khoa' }, 'người cũ quay lại'); assert.equal(error(forms.readPersonName(gone, 'Khoa', 'Hân')), 'Trong nhà đã có người tên này.', 'không đổi tên trùng người cũ còn trong khoản chung'); assert.equal(error(forms.readGuestForm(forms.guestForm(house, T))), 'Ghi tên khách.');
});
