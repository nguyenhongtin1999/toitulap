import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {compareCounts, parseJsonOutput, rowsOf, safeTable, withDeferredKeys} from '../scripts/cloudflare/restore-drill.mjs';

test('đọc kết quả wrangler và so số dòng giữa D1 thật và D1 khôi phục', () => {
  assert.deepEqual(rowsOf('🌀 Executing\n[{"results":[{"name":"accounts"}],"success":true}]'), [{name: 'accounts'}]);
  assert.deepEqual(parseJsonOutput('noise {"bookmark":"b1"}'), {bookmark: 'b1'});
  assert.equal(safeTable('accounts'), true);
  for (const name of ['sqlite_sequence', '_cf_KV', 'd1_migrations', 'x; DROP TABLE y']) assert.equal(safeTable(name), false);
  assert.equal(compareCounts({a: 3, b: 0}, {a: 3, b: 0}).passed, true);
  assert.equal(compareCounts({a: 3}, {a: 2}).passed, false);
  assert.equal(compareCounts({a: 3}, {}).passed, false);
  assert.equal(compareCounts({}, {}).passed, false);
  assert.match(withDeferredKeys('INSERT INTO a VALUES(1);'), /^PRAGMA defer_foreign_keys = true;\n/);
  assert.equal(withDeferredKeys('PRAGMA defer_foreign_keys=TRUE;\nINSERT'), 'PRAGMA defer_foreign_keys=TRUE;\nINSERT');
});

test('diễn tập chỉ chạy khi đẩy nhánh riêng, luôn xoá D1 tạm, báo cáo không có dữ liệu', () => {
  const wf = readFileSync(new URL('../.github/workflows/restore-drill.yml', import.meta.url), 'utf8');
  assert.match(wf, /branches: \[ops\/restore-drill\]/);
  assert.doesNotMatch(wf, /workflow_dispatch|schedule/);
  const script = readFileSync(new URL('../scripts/cloudflare/restore-drill.mjs', import.meta.url), 'utf8');
  assert.match(script, /finally \{[^]*"d1", "delete", temp[^]*rmSync\(dir/);
  assert.doesNotMatch(script, /time-travel", "restore"/);
  assert.match(script, /"--no-data", "--output", schema[^]*"--no-schema", "--output", data/);
  assert.match(script, /"--file", schema\]\)\);\n    wrangler\(withConfig\(\["d1", "execute", temp, "--remote", "--yes", "--file", data/);
  assert.match(script, /tables: \[\], passed: false/);
});
