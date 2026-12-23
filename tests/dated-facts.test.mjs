import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { paperTemplate } from '../content/papers-catalog.ts';

const incidents = readFileSync(new URL('../content/incident-life-cases.ts', import.meta.url), 'utf8');

// Thông tư 73/2024/TT-BTC: cấp lại 70.000đ. Thông tư 64/2025/TT-BTC giảm một nửa, chỉ tới hết 31/12/2026.
test('phí làm lại căn cước ghi mức gốc trước, mức giảm kèm hạn cuối nên không sai sau ngày 31/12/2026', () => {
  assert.match(incidents, /Lệ phí cấp lại 70\.000đ; nộp đến hết 31\/12\/2026 thì được giảm còn 35\.000đ\./);
  assert.doesNotMatch(incidents, /đang giảm 50%/);
});

// Thông tư 154/2025/TT-BTC: từ 1/1/2026 đổi, cấp lại bằng lái là 115.000đ, không còn 135.000đ.
test('Sự Cố và Giấy tờ ghi cùng một mức lệ phí cho cùng một giấy', () => {
  const full = (id, what) => paperTemplate(id).fees.find((fee) => fee.what === what);
  assert.doesNotMatch(incidents, /135\.000đ/);
  assert.ok(incidents.includes(`cấp lại giấy phép lái xe; lệ phí ${full('licence', 'Đổi hoặc làm lại, online hay trực tiếp').price}.`));
  const card = full('identity', 'Làm lại do mất, hỏng');
  assert.ok(incidents.includes(`Lệ phí cấp lại ${card.price}; nộp đến hết 31/12/2026 thì được giảm còn ${card.sale}.`));
});
