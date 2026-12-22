import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

const incidents = readFileSync(new URL('../content/incident-life-cases.ts', import.meta.url), 'utf8');

// Thông tư 73/2024/TT-BTC: cấp lại 70.000đ. Thông tư 64/2025/TT-BTC giảm một nửa, chỉ tới hết 31/12/2026.
test('phí làm lại căn cước ghi mức gốc trước, mức giảm kèm hạn cuối nên không sai sau ngày 31/12/2026', () => {
  assert.match(incidents, /Lệ phí cấp lại 70\.000đ; nộp đến hết 31\/12\/2026 thì được giảm còn 35\.000đ\./);
  assert.doesNotMatch(incidents, /đang giảm 50%/);
});
