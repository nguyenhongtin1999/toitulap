import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { cycleProgress, initialsOf, nextCheckIn, weekAhead } from '../lib/people-bento.ts';

const src = path => readFileSync(new URL('../' + path, import.meta.url), 'utf8');
const person = (name, cycleDays, daysSince, extra = {}) => {
  const due = cycleDays > 0 && (daysSince === null || daysSince >= cycleDays);
  return { id: name, person: { name, relation: 'family', phone: '', cycleDays, note: '' }, daysSince, due, overdueDays: due && daysSince !== null ? daysSince - cycleDays : 0, ...extra };
};
const date = (title, next) => ({ id: title, next, date: { title } });

test('Giữ liên lạc · 7 ngày tới: tính cả hôm nay, đánh dấu ngày có dịp đã ghi', () => {
  const week = weekAhead([date('Sinh nhật Mẹ', '2026-12-15'), date('Giỗ ông nội', '2026-12-16'), date('Tết', '2027-02-17')], '2026-12-10');
  assert.deepEqual(week.map(c => c.label), ['T5', 'T6', 'T7', 'CN', 'T2', 'T3', 'T4']);
  assert.deepEqual(week.map(c => c.number), [10, 11, 12, 13, 14, 15, 16]);
  assert.ok(week[0].today && !week[1].today);
  assert.deepEqual(week.map(c => c.marks.length), [0, 0, 0, 0, 0, 1, 1]);
  assert.deepEqual(week[5].marks, ['Sinh nhật Mẹ']);
});

test('Giữ liên lạc · chu kỳ và người nên hỏi thăm trước: không đặt chu kỳ thì không tính; quá hạn lâu nhất đứng trước', () => {
  assert.deepEqual(cycleProgress(person('Linh', 14, 9)), { ratio: 9 / 14, text: '9/14 ngày' });
  assert.deepEqual(cycleProgress(person('Mẹ', 7, 12)), { ratio: 1, text: '12/7 ngày' });
  assert.deepEqual(cycleProgress(person('Bà', 14, null)), { ratio: 1, text: 'Chưa hỏi thăm lần nào' });
  assert.deepEqual(cycleProgress(person('Sếp', 0, 40)), { ratio: null, text: 'Không đặt chu kỳ' });
  const sorted = [person('Mẹ', 7, 12), person('Bà', 14, null), person('Linh', 14, 9)];
  const due = nextCheckIn(sorted);
  assert.equal(due.view.person.name, 'Mẹ'); assert.equal(due.due, true); assert.equal(due.others, 1);
  const calm = nextCheckIn([person('Linh', 14, 9), person('Tuấn', 30, 20), person('Sếp', 0, 3)]);
  assert.equal(calm.view.person.name, 'Linh'); assert.equal(calm.due, false); assert.equal(calm.daysLeft, 5);
  assert.equal(nextCheckIn([person('Sếp', 0, 3)]), null, 'không ai đặt chu kỳ thì không gợi ý ai');
  assert.equal(initialsOf('bà ngoại'), 'BN'); assert.equal(initialsOf('  Mẹ '), 'M'); assert.equal(initialsOf(''), '?');
});

test('Giữ liên lạc theo mẫu Bento Sống: đầu trang, khối hỏi thăm, 7 ngày, thẻ người và ngày, thanh đáy; hộp thoại và phần khác giữ nguyên', () => {
  const css = src('app/people-bento.css'), page = src('components/people-workspace.tsx');
  for (const f of [css, page, src('lib/people-bento.ts')]) assert.match(f, /ScreenBench/);
  for (const file of ['app/layout.tsx', 'web-pages/app-styles.ts']) assert.match(src(file), /life-items\.css";\n\s*import "(\.\/|\.\.\/app\/)people-bento\.css";/, file);
  for (const part of ["tab === 'dates' ? 'Thêm ngày quan trọng' : 'Thêm người'", 'Hỏi thăm<br />', 'className="px-hero bento"', 'aria-label="7 ngày tới"', 'className="px-bento"', 'className="px-quick"', 'Ngày sắp tới', 'className="px-dock-wrap bento" aria-label="Phần"', '<LendPanel', '<GiftPanel', '<BatteryPanel']) assert.ok(page.includes(part), part);
  assert.match(page, /href=\{`tel:\$\{phoneOf\(next\.view\.person\.phone\)\}`\}/, 'nút Gọi chỉ dùng số người dùng đã lưu');
  assert.match(page, /next \? setLog\(\{ view: next\.view, kind: 'call', day: today, note: '' \}\)/, 'nút đã liên lạc mở hộp ghi như cũ, không tự ghi');
  assert.match(page, /className="px-pill" onClick=\{\(\) => setLog\(\{ view, kind: 'call', day: today, note: '' \}\)\}/);
  assert.match(css, /MIT, Copyright \(c\) 2026 ScreenBench/); assert.doesNotMatch(css, /border: 1px solid/, 'Color Bento không viền');
  assert.doesNotMatch(page, /className="commit-tabs commit-tabs-scroll" role="tablist"/, 'thanh đáy thay hàng tab ở đầu trang');
  assert.ok(page.indexOf('<nav className="px-dock-wrap') > page.indexOf('<LifeSyncCard'), 'thanh đáy nằm cuối trang');
  for (const old of ['.people-hero', '.commit-list', '.habits-sheet', '.life-card']) assert.ok(!css.includes(old), old);
  assert.match(css, /prefers-reduced-motion: no-preference/); assert.match(css, /html:not\(\[data-reduce-motion="true"\]\)/);
});
