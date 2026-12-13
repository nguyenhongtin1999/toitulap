import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {compareCounts, dependencyOrder, orderedDataBatches, parseJsonOutput, rowsOf, safeTable, splitStatements, tableReferences} from '../scripts/cloudflare/restore-drill.mjs';

test('đọc kết quả wrangler và so số dòng giữa D1 thật và D1 khôi phục', () => {
  assert.deepEqual(rowsOf('🌀 Executing\n[{"results":[{"name":"accounts"}],"success":true}]'), [{name: 'accounts'}]);
  assert.deepEqual(parseJsonOutput('noise {"bookmark":"b1"}'), {bookmark: 'b1'});
  assert.equal(safeTable('accounts'), true);
  for (const name of ['sqlite_sequence', '_cf_KV', 'd1_migrations', 'x; DROP TABLE y']) assert.equal(safeTable(name), false);
  assert.equal(compareCounts({a: 3, b: 0}, {a: 3, b: 0}).passed, true);
  assert.equal(compareCounts({a: 3}, {a: 2}).passed, false);
  assert.equal(compareCounts({a: 3}, {}).passed, false);
  assert.equal(compareCounts({}, {}).passed, false);
});

test('diễn tập chỉ chạy khi đẩy nhánh riêng, luôn xoá D1 tạm, báo cáo không có dữ liệu', () => {
  const wf = readFileSync(new URL('../.github/workflows/restore-drill.yml', import.meta.url), 'utf8');
  assert.match(wf, /branches: \[ops\/restore-drill\]/);
  assert.doesNotMatch(wf, /workflow_dispatch|schedule/);
  const script = readFileSync(new URL('../scripts/cloudflare/restore-drill.mjs', import.meta.url), 'utf8');
  assert.match(script, /finally \{[^]*"d1", "delete", temp[^]*rmSync\(dir/);
  assert.doesNotMatch(script, /time-travel", "restore"/);
  assert.match(script, /"--no-data", "--output", schema[^]*"--no-schema", "--output", data/);
  assert.match(script, /"--file", schema\]\)\);\n    for \(const \[i, batch\] of batches\.entries\(\)\)[^]*"execute", temp, "--remote", "--yes", "--file", file/);
  assert.match(script, /tables: \[\], passed: false/);
});

test('restore drill imports parent tables before child tables, keeping row order', () => {
  const schema = `CREATE TABLE "accounts" ("id" text PRIMARY KEY);
CREATE TABLE "account_data" ("account_id" text NOT NULL REFERENCES "accounts"("id") ON DELETE cascade, "v" text);
CREATE TABLE \`community_profiles\` (\`id\` text PRIMARY KEY, \`account_id\` text, FOREIGN KEY (\`account_id\`) REFERENCES \`accounts\`(\`id\`));
CREATE TABLE "community_posts" ("id" text, "profile_id" text REFERENCES community_profiles(id), "parent" text REFERENCES community_posts(id));
CREATE INDEX "x" ON "account_data" ("account_id");`;
  assert.deepEqual(tableReferences(schema).account_data, ['accounts']);
  assert.deepEqual(tableReferences(schema).community_posts, ['community_profiles']);
  assert.deepEqual(dependencyOrder(['account_data', 'accounts', 'community_posts', 'community_profiles'], tableReferences(schema)), ['accounts', 'account_data', 'community_profiles', 'community_posts']);
  const data = `PRAGMA defer_foreign_keys=TRUE;
INSERT INTO "account_data" ("account_id","v") VALUES('a1','x; y ''quoted''');
INSERT INTO "account_data" ("account_id","v") VALUES('a1','dòng
mới');
INSERT INTO "accounts" ("id") VALUES('a1');
INSERT INTO "community_posts" ("id","profile_id","parent") VALUES('p1','c1',NULL);
INSERT INTO "community_posts" ("id","profile_id","parent") VALUES('p2','c1','p1');
INSERT INTO "community_profiles" ("id","account_id") VALUES('c1','a1');
INSERT INTO "sqlite_sequence" VALUES('t',3);`;
  assert.equal(splitStatements(data).length, 8);
  const batches = orderedDataBatches(data, schema);
  assert.deepEqual(batches.map((b) => [b.table, b.rows]), [['accounts', 1], ['account_data', 2], ['community_profiles', 1], ['community_posts', 2], ['(khác)', 1]]);
  assert.ok(batches.slice(0, 4).every((b) => b.sql.startsWith('PRAGMA defer_foreign_keys = true;\n')));
  assert.ok(batches[1].sql.includes(`'x; y ''quoted''');\nINSERT INTO "account_data" ("account_id","v") VALUES('a1','dòng\nmới');`));
  assert.ok(batches[3].sql.indexOf("'p1','c1',NULL") < batches[3].sql.indexOf("'p2','c1','p1'"));
});

test('restore drill counts orphan rows in production read-only and names the failing table', () => {
  const script = readFileSync(new URL('../scripts/cloudflare/restore-drill.mjs', import.meta.url), 'utf8');
  assert.match(script, /query\(D1_NAME, "PRAGMA foreign_key_check"\)/);
  assert.match(script, /report\.failedTable = batch\.table/);
  assert.doesNotMatch(script, /execute", D1_NAME, "--remote", "--yes", "--file"/);
});
