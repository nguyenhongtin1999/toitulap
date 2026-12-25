import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { MIN_HOURLY, WAGE_ZONE_LIST, wageCheck } from '../lib/min-wage.ts';

test('bảng lương giờ tối thiểu đúng Nghị định 293/2025 và 399/2026', () => {
  assert.deepEqual(MIN_HOURLY.map(t => [t.from, [...t.hourly], t.decree]), [
    ['2026-01-01', [25500, 22700, 20000, 17800], 'Nghị định 293/2025/NĐ-CP'],
    ['2027-01-01', [27400, 24400, 21400, 19400], 'Nghị định 399/2026/NĐ-CP'],
  ]);
  assert.deepEqual([...MIN_HOURLY].map(t => t.from), MIN_HOURLY.map(t => t.from).sort(), 'bảng xếp theo ngày áp dụng');
  assert.match(WAGE_ZONE_LIST, /^https:\/\/xaydungchinhsach\.chinhphu\.vn\//);
});

test('lời nhắc đổi đúng mức vào ngày 1/1/2027', () => {
  const before = wageCheck(25000, '2026-12-31');
  assert.equal(before.level, 'some');
  assert.equal(before.title, 'Thấp hơn lương giờ tối thiểu ở vùng I');
  assert.deepEqual(before.rows.map(r => [r.label, r.below]), [['Năm 2026', [true, false, false, false]], ['Từ 2027', [true, false, false, false]]]);
  const after = wageCheck(24000, '2027-01-01');
  assert.equal(after.title, 'Thấp hơn lương giờ tối thiểu ở vùng I, II');
  assert.deepEqual(after.rows.map(r => [r.label, r.hourly[0]]), [['Từ 2027', 27400]]);
});

test('đủ mức hiện nay nhưng thiếu từ năm sau thì báo trước, riêng ca đã ghi chỉ xét ngày của ca', () => {
  const soon = wageCheck(26000, '2026-12-23');
  assert.deepEqual([soon.level, soon.title], ['soon', 'Từ 1/1/2027 sẽ thấp hơn lương giờ tối thiểu ở vùng I']);
  assert.equal(wageCheck(26000, '2026-12-23', false), null);
  assert.equal(wageCheck(26000, '2027-01-02', false).level, 'some');
  assert.equal(wageCheck(25000, '2026-12-23', false).rows.length, 1);
});

test('mức bằng đúng tối thiểu thì không nhắc; dưới cả bốn vùng thì nói rõ', () => {
  assert.equal(wageCheck(27400, '2026-12-23'), null);
  assert.equal(wageCheck(27400, '2027-06-01'), null);
  assert.equal(wageCheck(25500, '2026-12-23', false), null);
  const all = wageCheck(15000, '2026-12-23');
  assert.deepEqual([all.level, all.title], ['all', 'Thấp hơn lương giờ tối thiểu ở cả 4 vùng']);
});

test('chưa nhập, đang gõ dở hoặc ca trước khi có bảng thì không nhắc', () => {
  for (const rate of [null, 2, 25, 250, 2500]) assert.equal(wageCheck(rate, '2026-12-23'), null);
  assert.equal(wageCheck(10000, '2025-12-31'), null);
});

test('Ca làm thêm nhắc ở nơi làm, ở ca và ngay dưới danh sách nơi làm; ví dụ không thấp hơn mức nào', () => {
  const screen = readFileSync(new URL('../components/sidejob-event.tsx', import.meta.url), 'utf8');
  assert.match(screen, /placeWage && <WageNote check=\{placeWage\}/);
  assert.match(screen, /shiftWage && <WageNote check=\{shiftWage\}/);
  assert.match(screen, /lowPlaces\.length > 0 && <WageNote/);
  assert.match(screen, /wageCheck\(amountOf\(shift\.rate\), shift\.day, false\)/, 'ca xét theo ngày làm, không theo hôm nay');
  // Ô lương không còn số ví dụ; nếu sau này có lại thì ví dụ không được thấp hơn mức tối thiểu cao nhất.
  for (const [, example] of screen.matchAll(/value=\{(?:place|shift)\.rate\}[^>]*placeholder="(\d+)k"/g)) assert.ok(Number(example) * 1000 >= Math.max(...MIN_HOURLY.at(-1).hourly));
  assert.match(screen, /<PanelAmount big label="Lương mỗi giờ" value=\{place\.rate\}/);
});
