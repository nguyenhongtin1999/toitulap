import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readdirSync } from 'node:fs';
import * as look from '../lib/people-look.ts';
import { giftViews, lentViews, socialWeekText } from '../lib/circle.ts';
import { CONTACT_KINDS, DATE_KINDS, PERSON_RELATIONS, checkLifeChange } from '../lib/life-spaces.ts';
import { dateViews, personViews } from '../lib/people.ts';

const T = '2027-01-02', has = path => existsSync(new URL('../public' + path, import.meta.url)), plain = text => text.replace(/\u00a0/g, ' ');
const item = (id, kind, data, day = null) => ({ id, kind, day, rev: 1, data });
const person = (id, name, cycleDays = 14, more = {}) => item(id, 'person', { name, relation: 'friend', phone: '', cycleDays, note: '', ...more });
const contact = (id, personId, day, kind = 'call', note = '') => item(id, 'contact', { personId, kind, note }, day);
const date = (id, title, kind, dayOfMonth, month, more = {}) => item(id, 'date', { title, kind, dayOfMonth, month, year: null, lunar: false, leap: false, remindDays: 3, personId: null, note: '', ...more });
const gift = (id, data) => item(id, 'gift', { recipient: 'Mẹ', personId: null, occasion: 'Tết', occasionDate: null, idea: '', budget: 0, actual: null, status: 'pending', note: '', ...data });
const lent = (id, data) => item(id, 'lend', { itemName: 'Máy khoan', borrower: 'Khoa', personId: null, borrowedDate: '2026-12-10', dueDate: null, returnedDate: null, note: '', ...data });
const view = (name, more = {}, logs = []) => personViews([person('p', name, 14, more), ...logs], T)[0];

test('Hình của trang Liên lạc: đủ hai cỡ, không có tệp thừa, hình mượn của trang khác vẫn còn', () => {
  for (const art of [...look.PEOPLE_ART, ...look.SHARED_ART]) { const { large, small } = look.peopleArt(art); assert.ok(has(large), large); assert.ok(has(small), small); }
  assert.equal(readdirSync(new URL('../public/people-art', import.meta.url)).length, look.PEOPLE_ART.length * 2, 'không để tệp hình thừa');
  for (const [table, keys] of [[look.RELATION_LOOK, PERSON_RELATIONS], [look.DATE_LOOK, DATE_KINDS], [look.MEET_LOOK, ['friends', 'family', 'colleagues', 'date', 'other']]]) for (const key of keys) assert.ok(table[key].art && table[key].tone, key);
  for (const kind of CONTACT_KINDS) assert.ok(look.CONTACT_PAST[kind], kind);
});

test('Màu riêng của từng người: chín người đầu chín màu, thêm người không làm đổi màu người có trước', () => {
  const people = Array.from({ length: 20 }, (_, i) => person(`pabc${i * 7919}`, `Người ${i}`)), tones = list => { const tone = look.personTones(list); return list.map(p => tone(p.id)); };
  assert.equal(new Set(tones(people.slice(0, 9))).size, 9); assert.deepEqual(tones(people).slice(0, 12), tones(people.slice(0, 12)));
  const tone = look.personTones(people); assert.equal(tone(null), undefined); assert.equal(tone('không có'), undefined);
  const gifts = ['g1', 'g2', 'g3', 'g4'].map(id => gift(id, {})); assert.equal(new Set(gifts.map(g => look.giftLooks(gifts)(g.id).art)).size, 4, 'bốn hộp quà đầu khác nhau');
});

test('Vòng nhịp: vừa liên lạc thì đầy, vơi dần, tới hẹn thì cạn; không đặt nhắc thì không có vòng', () => {
  const left = (cycleDays, daysSince) => look.rhythmLeft({ person: { cycleDays }, daysSince });
  assert.deepEqual([left(14, 0), left(14, 7), left(14, 14), left(14, 40), left(0, 3), left(14, null)], [1, .5, 0, 0, null, null]);
  const people = personViews([person('a', 'An', 30), contact('ka', 'a', '2026-12-20'), person('b', 'Bình', 7), contact('kb', 'b', '2026-12-20', 'message'), person('c', 'Chi', 14), contact('kc', 'c', '2026-12-10'), person('d', 'Duy', 0), person('e', 'Em', 14), contact('ke', 'e', '2026-12-20'), person('f', 'Phong', 7), contact('kf', 'f', T, 'other')], T);
  assert.deepEqual(look.byTurn(people).map(v => v.person.name), ['Chi', 'Bình', 'Em', 'Phong', 'An', 'Duy'], 'trễ lâu nhất trước, rồi người sắp tới lượt, người không đặt nhắc ở cuối');
  const text = Object.fromEntries(people.map(v => [v.person.name, [plain(look.turnText(v)), plain(look.sinceText(v))]]));
  assert.deepEqual(text, { An: ['Còn 17 ngày', '13 ngày trước, gọi điện'], 'Bình': ['Quá 6 ngày', '13 ngày trước, nhắn tin'], Chi: ['Quá 9 ngày', '23 ngày trước, gọi điện'], Duy: ['Không nhắc', 'Chưa ghi lần nào'], Em: ['Ngày mai', '13 ngày trước, gọi điện'], Phong: ['Còn 7 ngày', 'Hôm nay'] }, 'chỉ bấm dấu thì không bịa thêm cách liên lạc');
  assert.equal(plain(look.turnText(view('Hân'))), 'Chưa hỏi thăm'); assert.equal(look.lastText(view('Hân')), 'Ghi lần đầu để app tính lượt'); assert.equal(look.lastText(view('Hân', { cycleDays: 0 })), 'Chưa ghi lần nào');
  assert.deepEqual([0, 7, 14, 45].map(days => plain(look.rhythmText(days))), ['không đặt nhắc', 'hẹn mỗi tuần một lần', 'hẹn hai tuần một lần', 'hẹn 45 ngày một lần']);
  assert.equal(look.lastTalk(view('Hân', {}, [contact('k1', 'p', '2026-12-30'), contact('k2', 'p', '2026-12-01', 'meet', 'Hỏi chuyện thi cử')])).log.note, 'Hỏi chuyện thi cử', 'lần gần nhất có ghi chuyện');
  assert.deepEqual(['Bà ngoại', 'Hân', 'Cậu Út', ''].map(look.letterOf), ['N', 'H', 'Ú', '?']);
});

test('Ngày quan trọng: thứ, ngày âm gốc, số năm; chia theo tháng, sang năm sau thì ghi cả năm', () => {
  const views = dateViews([date('e1', 'Giỗ ông ngoại', 'memorial', 12, 12, { lunar: true, year: 2015 }), date('e2', 'Sinh nhật mẹ', 'birthday', 15, 1, { year: 1973 }), date('e3', 'Ngày cưới', 'anniversary', 1, 1, { year: 1999 }), date('e4', 'Họp lớp', 'other', 3, 1)], T);
  assert.deepEqual(views.map(v => plain(look.dateWords(v))), ['Chủ nhật 3/1', 'Thứ Sáu 15/1, tròn 54 tuổi', 'Thứ Ba 19/1, 12/12 âm lịch, giỗ lần 11', 'Thứ Bảy 1/1, 29 năm']);
  assert.deepEqual(look.byMonth(views, T).map(m => [m.title, m.views.length]), [['Tháng 1', 3], ['Tháng 1/2028', 1]]);
  assert.deepEqual([0, 1, 13].map(n => plain(look.leftWords(n))), ['Hôm nay', 'Ngày mai', 'Còn 13 ngày']);
  assert.deepEqual([T, '2027-01-03', '2027-01-01', '2026-12-28', '2026-03-01'].map(d => look.dayWords(d, T)), ['Hôm nay', 'Ngày mai', 'Hôm qua', 'Thứ Hai 28/12', '1/3/2026']);
  assert.deepEqual(look.recentDays(T), [[T, 'Hôm nay'], ['2027-01-01', 'Hôm qua'], ['2026-12-31', 'Thứ Năm']]);
});

test('Câu mở lời theo cách gọi: ông bà cha mẹ xưng con, anh chị xưng em, bạn bè xưng mình; chữ cuối câu không rơi xuống một mình', () => {
  const first = (name, relation = 'family') => plain(look.openers(view(name, { relation }))[0]);
  assert.equal(first('Bà ngoại'), 'Ngoại ơi, bữa nay ăn cơm chưa ạ?'); assert.equal(first('Mẹ'), 'Mẹ ơi, bữa nay ăn cơm chưa ạ?'); assert.equal(first('Ba mẹ'), 'Ba mẹ ơi, bữa nay ăn cơm chưa ạ?'); assert.equal(first('Cậu Út'), 'Cậu Út ơi, bữa nay ăn cơm chưa ạ?');
  assert.equal(first('Anh Hai'), 'Anh Hai ơi, dạo này nhà mình sao rồi ạ?'); assert.equal(first('Chị Thảo', 'work'), 'Chị Thảo ơi, dạo này công việc sao rồi ạ?'); assert.equal(first('Chú Tám', 'work'), 'Chú Tám ơi, dạo này công việc sao rồi ạ?', 'cô chú ở chỗ làm thì xưng em');
  assert.equal(first('Linh', 'friend'), 'Linh ơi, dạo này sao rồi?'); assert.equal(first('Chị Lan (phòng kế toán)', 'work'), 'Chị Lan ơi, dạo này công việc sao rồi ạ?', 'phần trong ngoặc là ghi thêm cho mình');
  assert.ok(look.openers(view('Mẹ'))[0].endsWith('chưa\u00a0ạ?'));
  const near = personViews([person('p', 'Mẹ', 7), date('e', 'Sinh nhật mẹ', 'birthday', 10, 1, { personId: 'p' })], T)[0];
  assert.match(plain(look.openers(near)[0]), /^Sắp tới sinh nhật mẹ rồi, mẹ thích gì để con chuẩn bị nè\?$/); assert.equal(look.openers(near).length, 4);
  assert.match(plain(look.birthdayWishes('Bà ngoại', 'family')[0]), /^Con chúc mừng sinh nhật ngoại! Chúc ngoại luôn khoẻ và vui ạ\.$/); assert.match(plain(look.birthdayWishes('Hân', 'friend')[0]), /^Chúc mừng sinh nhật Hân!/);
  assert.equal(plain(look.askBacks('Anh Khoa', 'Máy khoan')[0]), 'Anh Khoa ơi, máy khoan dùng xong chưa ạ? Hôm nào tiện em ghé lấy nha.'); assert.equal(plain(look.askBacks('Hân', 'Lều cắm trại')[0]), 'Hân ơi, lều cắm trại dùng xong chưa? Hôm nào tiện cho mình lấy lại nha.');
  assert.equal(plain(look.thankYous('Hân', 'Hộp bánh')[0]), 'Hân ơi, cảm ơn Hân vì hộp bánh nha, mình thích lắm.');
  assert.equal(plain(look.thankYous('Chị Thảo', 'Bình giữ nhiệt')[0]), 'Chị Thảo ơi, em cảm ơn chị vì bình giữ nhiệt ạ, em thích lắm.', 'nhắc lại lần hai thì gọi gọn');
  assert.deepEqual(['Cậu Út', 'Mẹ', 'Bà ngoại', 'Anh chị Hai', 'Ông bà', 'Ba mẹ'].map(name => plain(look.birthdayWishes(name, 'family')[0]).replace(/^.*Chúc | luôn.*$/g, '')), ['cậu', 'mẹ', 'ngoại', 'anh chị', 'ông bà', 'ba mẹ']);
  for (const lines of [look.birthdayWishes('Mẹ', 'family'), look.askBacks('Hân', 'Sách'), look.thankYous('Chị Thảo', 'Áo')]) assert.equal(new Set(lines).size, 2, 'mỗi loại có hai câu để đổi');
  assert.deepEqual(['Mẹ', 'Anh Hai', 'Hân', 'Ông bà'].map(look.callName), ['mẹ', 'anh Hai', 'Hân', 'ông bà']);
  assert.deepEqual(['call', 'message', 'meet', 'other'].map(kind => look.didText(kind, 'Mẹ')), ['gọi cho mẹ', 'nhắn cho mẹ', 'gặp mẹ', 'liên lạc với mẹ']);
  assert.deepEqual(['birthday', 'memorial', 'anniversary', 'other'].map(kind => look.dateTitle(kind, 'Mẹ')), ['Sinh nhật mẹ', 'Giỗ mẹ', '', '']);
});

test('Gọi và nhắn: bỏ dấu cách trong số, iPhone và Android nối phần chữ khác nhau', () => {
  assert.equal(look.telLink('+84 912.345-678'), 'tel:+84912345678');
  assert.equal(look.smsLink('0912 345 678', 'Mẹ ơi?', true), `sms:0912345678&body=${encodeURIComponent('Mẹ ơi?')}`); assert.equal(look.smsLink('0912 345 678', 'a', false), 'sms:0912345678?body=a'); assert.equal(look.smsLink('0912', '', true), 'sms:0912');
});

test('Đồ cho mượn: hình theo chữ trong tên, so trọn từ; thanh ngày kéo tới hôm nay khi trễ hẹn', () => {
  const cases = { 'Máy khoan': 'drill', 'Lều cắm trại': 'tent', 'Túi ngủ': 'tent', 'Cuốn sách nấu ăn': 'book', 'Tạp chí thời trang': 'book', 'Nồi chiên': 'pot', 'Ô che nắng': 'umbrella', 'Áo mưa bộ': 'umbrella', 'Cáp sạc Type C': 'charger', 'MÁY ẢNH': 'camera', 'Vali 20 inch': 'bag', 'Vợt cầu lông': 'weights', 'Ô tô đồ chơi': 'parcel', 'Áo ấm': 'parcel', 'Bóng đèn': 'parcel', '': 'parcel' };
  for (const [name, art] of Object.entries(cases)) assert.equal(look.itemArt(name), art, name);
  const [late, soon, far, open, back] = ['2026-12-24', '2027-01-04', '2027-02-10', null, null].map((dueDate, i) => lentViews([lent(`l${i}`, { dueDate, returnedDate: i === 4 ? '2026-12-20' : null })], T)[0]);
  assert.deepEqual([late, soon, far, open].map(look.lentTone), ['coral', 'sun', 'blue', 'blue']); assert.deepEqual([late, soon, far, open, back].map(v => plain(look.lentWords(v))), ['Quá hẹn 9 ngày', 'Còn 2 ngày', 'Còn 39 ngày', 'Mượn 23 ngày', 'Đã trả sau 10 ngày']);
  assert.deepEqual(look.lentSpan(late, T), { done: 100, due: 61 }); assert.deepEqual(look.lentSpan(soon, T), { done: 92, due: 100 }); assert.equal(look.lentSpan(open, T), null);
});

test('Quà: ba chặng, đúng món cho đúng dịp, dịp giỗ không nhắc quà', () => {
  assert.deepEqual(['pending', 'bought', 'given'].map(look.giftStep), [0, 1, 2]); assert.deepEqual(['pending', 'bought', 'given'].map(look.giftNext), ['bought', 'given', null]); assert.equal(look.GIFT_STEPS.length, 3);
  const dates = dateViews([date('e1', 'Sinh nhật mẹ', 'birthday', 15, 1, { personId: 'm' }), date('e2', 'Giỗ ông', 'memorial', 20, 1), date('e3', 'Sinh nhật Huy', 'birthday', 30, 1), date('e4', 'Sinh nhật ba', 'birthday', 3, 9)], T);
  const gifts = giftViews([gift('g1', { personId: 'm', occasion: 'Quà cho mẹ', occasionDate: '2027-01-15' }), gift('g2', { occasion: 'Sinh nhật Huy', occasionDate: '2026-01-30', status: 'given' })], T);
  assert.equal(look.giftFor(dates[0], gifts).id, 'g1', 'cùng người, cùng ngày'); assert.equal(look.giftFor(dates[2], gifts), null, 'quà năm ngoái không tính cho năm nay'); assert.deepEqual(look.datesWithoutGift(dates, gifts).map(d => d.id), ['e3']);
  assert.equal(look.giftFor(dates[2], giftViews([gift('g3', { occasion: 'Sinh nhật Huy', occasionDate: '2027-01-30', status: 'given' })], T)).id, 'g3', 'đã tặng cho dịp này rồi thì không rủ chuẩn bị nữa'); assert.equal(look.giftFor(dates[2], giftViews([gift('g4', { occasion: 'Sinh nhật Huy' })], T)).id, 'g4', 'chưa chọn ngày thì so theo tên dịp');
  assert.deepEqual([gift('g', { occasionDate: '2027-01-10' }), gift('g', { occasionDate: '2026-12-30' }), gift('g', {}), gift('g', { status: 'given' })].map(g => plain(look.giftWhen(giftViews([g], T)[0]))), ['Còn 8 ngày', 'Qua 3 ngày', 'Chưa chọn ngày', 'Đã tặng']);
  assert.equal(look.giftTitle({ recipient: 'Mẹ', occasion: 'Sinh nhật mẹ' }), 'Sinh nhật mẹ'); assert.equal(look.giftTitle({ recipient: 'Hân', occasion: 'Tân gia' }), 'Hân, tân gia');
  assert.deepEqual([900, 185000, 1100000, 125500000].map(n => plain(look.brief(n))), ['900 đ', '185k', '1,1 tr', '125,5 tr']);
});

test('Pin: cục pin theo mức và theo tuần; câu của tuần tách thành tên và lời giải thích', () => {
  assert.deepEqual([-2, -1, 0, 1, 2].map(look.batteryOf), [1, 2, 3, 4, 5].map(n => `battery-${n}`)); assert.deepEqual([-5, -3, -1, 0, 2, 3, 9].map(look.weekBattery), [1, 1, 2, 3, 4, 5, 5].map(n => `battery-${n}`));
  assert.deepEqual([[0, 0], [2, 4], [2, 1], [2, -4], [2, -1], [2, 0]].map(([count, net]) => look.weekWords(socialWeekText(count, net))), [{ title: 'Tuần yên ắng', note: 'Chưa ghi buổi gặp nào.' }, { title: 'Tuần nạp pin mạnh', note: 'Các buổi gặp cho bạn nhiều năng lượng.' }, { title: 'Tuần thiên về nạp pin', note: '' }, { title: 'Tuần hao pin rõ', note: 'Thử chừa một khoảng nghỉ cho riêng mình.' }, { title: 'Tuần hơi hao pin', note: '' }, { title: 'Tuần cân bằng', note: 'Gặp gỡ vừa đủ, năng lượng đi ngang.' }]);
});

test('Tìm gõ không dấu cũng ra; hoàn tác trả lại đúng như trước', () => {
  assert.ok(look.matcher('ba ngoai')('Bà ngoại')); assert.ok(look.matcher('đá banh')('Chơi đá banh với Huy')); assert.ok(look.matcher('huy banh')('Chơi đá banh', 'Huy')); assert.ok(!look.matcher('mẹ')('Ba')); assert.ok(!look.matcher('  ')('Mẹ'));
  const [p1, k1, p2] = ['p000000000001', 'k000000000001', 'p000000000002'], items = [person(p1, 'Mẹ'), contact(k1, p1, T)], changes = [{ id: p1, deleted: true }, { id: k1, deleted: true }, { id: p2, kind: 'person', day: null, data: items[0].data }];
  const back = look.undoOf(items, changes); assert.deepEqual(back, [{ id: p1, kind: 'person', day: null, data: items[0].data }, { id: k1, kind: 'contact', day: T, data: items[1].data }, { id: p2, deleted: true }]);
  for (const change of back) { const checked = checkLifeChange('people', change); assert.ok(checked.ok, `${change.id}: ${checked.reason}`); }
});
