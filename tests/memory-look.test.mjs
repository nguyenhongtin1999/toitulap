import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import * as look from '../lib/memory-look.ts';
import { MEMORY_TAGS } from '../lib/life-spaces.ts';
import { monthlyRitual, yearEndGuide, yearReview } from '../lib/review.ts';

const has = path => existsSync(new URL('../public' + path, import.meta.url));
const memory = (id, data) => ({ id, kind: 'memory', day: null, rev: 1, data: { title: id, story: '', year: null, month: null, dayOfMonth: null, approx: false, people: '', place: '', photos: [], tag: 'other', ...data } });

test('Mỗi chủ đề có màu và ít nhất hai cảnh 3D; mọi hình của trang đều có tệp ở cả hai cỡ', () => {
  for (const tag of MEMORY_TAGS) { const { name, tone, scenes } = look.TAG_LOOK[tag]; assert.ok(name && look.TONE_HEX[tone], tag); assert.ok(scenes.length >= 2, tag); for (const scene of scenes) assert.ok(look.MEMORY_SCENES.includes(scene), scene); }
  const used = new Set(MEMORY_TAGS.flatMap(tag => look.TAG_LOOK[tag].scenes));
  for (const scene of look.MEMORY_SCENES) { assert.ok(used.has(scene), `${scene} có chủ đề dùng tới`); assert.ok(look.SCENE_FOCUS[scene] >= 0 && look.SCENE_FOCUS[scene] <= 100, scene); assert.ok(has(look.sceneSrc(scene)) && has(look.sceneSrc(scene, true)), scene); }
  for (const art of look.MEMORY_ART) assert.ok(has(look.memoryArtSrc(art)) && has(look.memoryArtSrc(art, true)), art);
  for (const year of [...look.YEARBOOKS, '2040']) assert.ok(has(look.yearbookSrc(year)), year);
  assert.equal(look.yearbookSrc('2040'), look.yearbookSrc('2019'), 'năm chưa có bìa riêng dùng bìa trống');
});

test('Cảnh của ký ức chưa có ảnh: theo chữ trong tên, so trọn từ, không đổi giữa các lần mở', () => {
  assert.equal(look.sceneOf('milestone', 'a', 'Ngày dọn ra ở riêng'), 'milestone-2'); assert.equal(look.sceneOf('milestone', 'a', 'Sinh nhật 20 tuổi'), 'milestone-3');
  assert.equal(look.sceneOf('school', 'a', 'Nhận bằng TỐT NGHIỆP'), 'school-2'); assert.equal(look.sceneOf('family', 'a', 'Gói bánh tét với mẹ'), 'family-2'); assert.equal(look.sceneOf('childhood', 'a', 'Đêm Trung thu ở xóm'), 'childhood-2');
  const plain = look.sceneOf('love', 'x1', 'Người từng thương');
  assert.equal(plain, look.sceneOf('love', 'x1'), '“thương” không bị đọc thành “thư”'); assert.equal(plain, look.sceneOf('love', 'x1', 'Người từng thương'));
  const spread = new Set(Array.from({ length: 30 }, (_, i) => look.sceneOf('milestone', `id${i}`))); assert.equal(spread.size, 3, 'không có chữ gợi thì rải đều các cảnh');
});

test('Câu chữ ngắn: số đi liền đơn vị, trích trọn câu, thời gian còn lại, tiền và giờ', () => {
  assert.equal(look.units('19 ký ức, từ năm 2009'), '19\u00a0ký ức, từ năm\u00a02009'); assert.equal(look.units('từ tháng 7/2026'), 'từ tháng\u00a07/2026'); assert.equal(look.units('3 năm sau'), '3\u00a0năm sau');
  assert.equal(look.wholeSentences('Câu một. Câu hai dài hơn một chút. Câu ba.', 20), 'Câu một.');
  const cut = look.wholeSentences('chữ '.repeat(80), 60); assert.ok(cut.endsWith('…') && cut.length <= 61 && !/\s…$/.test(cut), cut);
  assert.deepEqual([look.timeLeft(35), look.timeLeft(365), look.timeLeft(2000)], [{ value: '35', unit: 'ngày nữa' }, { value: '1', unit: 'năm nữa' }, { value: '5', unit: 'năm nữa' }]);
  assert.equal(look.shortMoney(13_682_000), '13,7 tr'); assert.equal(look.shortMoney(92_000), '92.000\u00a0đ'); assert.equal(look.hoursText(45), '45 phút'); assert.equal(look.hoursText(120), '2 giờ'); assert.equal(look.hoursText(466), '7 giờ 46');
  assert.equal(look.lower('Năm 2009'), 'năm 2009'); assert.equal(look.lower('TP Hồ Chí Minh'), 'TP Hồ Chí Minh');
});

test('Máy ảnh: đúng ngày này năm trước đứng đầu (năm tròn trước, cả nhật ký tối), mỗi ký ức chỉ ra một lần', () => {
  const items = [memory('m1', { year: 2025, month: 1, dayOfMonth: 1 }), memory('m2', { year: 2017, month: 1, dayOfMonth: 1 }), memory('m3', { year: 2020, month: 5 }), memory('m4', { year: 2012, approx: true }), memory('m5', {})];
  const evening = [{ id: 'e20260101', kind: 'entry', day: '2026-01-01', rev: 1, data: { oneLine: 'Một ngày yên', note: 'Ngủ sớm.', gratitude: [], learned: '' } }];
  const shots = look.cameraShots(items, evening, '2027-01-01', 2003);
  assert.deepEqual(shots.slice(0, 3).map(s => s.key), ['m2', 'm1', 'journal-e20260101']); assert.equal(shots[0].label, '10\u00a0năm trước, đúng hôm nay'); assert.equal(shots[2].journal.title, 'Một ngày yên');
  assert.deepEqual(shots.filter(s => s.memory).map(s => s.key).sort(), ['m1', 'm2', 'm3', 'm4', 'm5']); assert.equal(new Set(shots.map(s => s.key)).size, shots.length);
  assert.equal(look.cameraShots(items.slice(2, 3), [], '2027-01-01', 2003)[0].label, 'Năm bạn 17\u00a0tuổi'); assert.deepEqual(look.cameraShots([], [], '2027-01-01', null), []);
});

test('Album: theo năm mới nhất trước, theo chặng đời từ nhỏ tới lớn, chưa có năm sinh thì theo thập niên', () => {
  const items = [memory('a', { year: 2012 }), memory('b', { year: 2026, month: 3 }), memory('c', { year: 2026, month: 8 }), memory('d', {})];
  const years = look.albumsOf(items, 'year', 2003);
  assert.deepEqual(years.map(a => [a.label, a.rows.map(r => r.id).join('')]), [['2026', 'cb'], ['2012', 'a'], ['Chưa rõ', 'd']]); assert.equal(years[0].note, 'Năm bạn 23\u00a0tuổi'); assert.equal(years[2].year, null);
  assert.deepEqual(look.albumsOf(items, 'stage', 2003).map(a => a.label), ['Thơ ấu', 'Thanh xuân', 'Chưa rõ']); assert.deepEqual(look.albumsOf(items, 'stage', null).map(a => a.label), ['2010–2019', '2020–2029', 'Chưa rõ']);
});

test('Biểu mẫu ký ức: báo thiếu tên, báo ngày mà thiếu tháng năm, gợi ý người chạm để thêm rồi chạm để bỏ', () => {
  assert.match(look.readMemoryForm(look.memoryForm()).error, /Đặt tên/); assert.match(look.readMemoryForm(look.memoryForm({ title: 'A', month: '5' })).error, /Ghi năm trước/); assert.match(look.readMemoryForm(look.memoryForm({ title: 'A', year: '2020', day: '3' })).error, /Ghi năm trước/);
  const error = date => look.readMemoryForm(look.memoryForm({ title: 'A', ...date })).error;
  assert.equal(error({ year: '1899' }), 'Năm từ 1900 đến 2100.'); assert.equal(error({ year: '2020', month: '13' }), 'Tháng từ 1 đến 12.'); assert.equal(error({ year: '2024', month: '2', day: '31' }), 'Tháng 2/2024 chỉ có 29 ngày.'); assert.equal(error({ year: '2023', month: '2', day: '28' }), undefined);
  const { memory: saved } = look.readMemoryForm(look.memoryForm({ title: '  Đi biển ', year: '2020', month: '7', people: ' Linh ', tag: 'friends' }));
  assert.deepEqual([saved.title, saved.year, saved.month, saved.dayOfMonth, saved.people, saved.tag], ['Đi biển', 2020, 7, null, 'Linh', 'friends']);
  assert.deepEqual(look.readMemoryForm(look.memoryFormOf({ id: 'x', data: saved })).memory, saved, 'mở ra sửa rồi lưu thì giữ nguyên');
  assert.equal(look.togglePerson('', 'Linh'), 'Linh'); assert.equal(look.togglePerson('Ba, Mẹ', 'Linh'), 'Ba, Mẹ, Linh'); assert.equal(look.togglePerson('ba, Mẹ', 'Ba'), 'Mẹ'); assert.ok(look.hasPerson('Ba và mẹ', 'Mẹ'));
});

test('Bài học mới nhất trước; quyết định tới hẹn đứng đầu, việc còn chờ ngày đứng cuối', () => {
  const choice = (id, decidedOn, d, due = false) => ({ id, decidedOn, due, d: { title: id, topic: 'work', decision: '', reason: '', expected: '', reviewOn: null, reviewedOn: null, outcome: '', rating: null, lesson: '', ...d } });
  const rows = [choice('cho', '2026-12-20', { reviewOn: '2027-03-20' }), choice('xong', '2026-06-01', { reviewedOn: '2026-12-01', lesson: 'Hỏi kỹ trước' }), choice('hen', '2026-08-12', { reviewOn: '2026-12-31' }, true)];
  assert.deepEqual(look.compareOrder(rows).map(r => r.id), ['hen', 'xong', 'cho']);
  assert.deepEqual(look.lessonsOf(rows, [{ monday: '2026-12-21', review: { good: [], notGood: '', lesson: 'Ngủ sớm', nextFocus: '' } }, { monday: '2026-11-02', review: { good: ['a'], notGood: '', lesson: '', nextFocus: '' } }]).map(l => [l.text, l.from]), [['Ngủ sớm', 'Tuần 21/12'], ['Hỏi kỹ trước', 'xong']]);
  assert.equal(look.topicLook('khong-co').art, look.topicLook('other').art);
});

test('Nhìn lại: bốn bước đầu tháng, chỉ hiện tấm số liệu có dữ liệu, năm bước khép lại năm', () => {
  const ritual = monthlyRitual({ money: [], habits: [], reflect: [] }, '2027-01', '2027-01-02'), steps = look.monthSteps(ritual);
  assert.deepEqual(steps.map(s => s.key), ['review', 'budget', 'bills', 'focus']); assert.equal(steps[0].title, 'Nhìn lại tháng 12'); assert.equal(steps[0].note, 'Tháng trước chưa ghi gì');
  assert.deepEqual(look.yearCards(yearReview({}, '2026')), []);
  const money = [{ id: 'i1', kind: 'income', day: '2026-12-01', data: { amount: 2_000_000 } }, { id: 'x1', kind: 'expense', day: '2026-12-02', data: { amount: 2_500_000, category: 'Ăn uống' } }], [card, ...more] = look.yearCards(yearReview({ money }, '2026'));
  assert.deepEqual([card.key, card.value, card.label, card.detail, more.length], ['money', '500.000', 'Hụt sau thu chi', 'money', 0]);
  const close = look.yearSteps(yearEndGuide({ reflect: [], goals: [] }, '2026')); assert.equal(close.length, 5); assert.ok(close.every(s => s.progress === 0 && s.note)); assert.match(close[4].title, /2027/);
});
