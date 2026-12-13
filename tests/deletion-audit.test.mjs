import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {auditCounts} from '../scripts/cloudflare/deletion-audit.mjs';

const cleanD1 = {accounts: 1, foreignKeyViolations: 0, orphanUploads: 0, reportsAboutDeletedProfiles: 0, pendingDeletions: 0, pendingDeletionFiles: 0};

test('kiểm tra xoá tài khoản: sạch khi không còn ảnh, bản sao hay dòng của tài khoản đã xoá', () => {
  const result = auditCounts({accountIds: ['live-1'], fileKeys: ['avatars/live-1/a'], mainKeys: ['avatars/live-1/a', 'editorial/k/i'], backupKeys: ['avatars/live-1/a', 'editorial/k/i', '_backup/state.json'], d1: cleanD1});
  assert.equal(result.clean, true);
  assert.equal(result.r2.backupObjects, 2);
  assert.equal(result.r2.mainOwnedObjects, 1);
});

test('kiểm tra xoá tài khoản: báo ảnh gốc, bản sao và dòng còn sót, chỉ bằng số đếm', () => {
  const result = auditCounts({accountIds: ['live-1'], fileKeys: ['avatars/live-1/a', 'memories/live-1/lost'], mainKeys: ['avatars/live-1/a', 'avatars/deleted-9/x', 'community/live-1/stray'], backupKeys: ['memories/deleted-9/y'], d1: {...cleanD1, pendingDeletions: 1}});
  assert.equal(result.clean, false);
  assert.equal(result.r2.mainOwnedByDeletedAccounts, 1);
  assert.equal(result.r2.backupOwnedByDeletedAccounts, 1);
  assert.equal(result.r2.mainOwnedWithoutFileRow, 2);
  assert.equal(result.r2.fileRowsWithoutObject, 1);
  assert.ok(result.problems.includes('yêu cầu xoá chưa hoàn tất'));
  assert.doesNotMatch(JSON.stringify(result), /deleted-9|live-1|avatars\/|memories\//);
});

test('kiểm tra xoá tài khoản: chỉ đọc, không in câu truy vấn có dữ liệu, không tải báo cáo lên', () => {
  const script = readFileSync(new URL('../scripts/cloudflare/deletion-audit.mjs', import.meta.url), 'utf8');
  assert.doesNotMatch(script, /\b(DELETE FROM|UPDATE |INSERT INTO|DROP TABLE)\b/);
  assert.doesNotMatch(script, /method: "(PUT|DELETE|POST)"/);
  assert.doesNotMatch(script, /console\.log\((accountIds|fileKeys)/);
  const workflow = readFileSync(new URL('../.github/workflows/deletion-audit.yml', import.meta.url), 'utf8');
  assert.match(workflow, /branches: \[ops\/deletion-audit\]/);
  assert.doesNotMatch(workflow, /upload-artifact/);
});
