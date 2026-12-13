import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {MEDIA_BACKUP_RETENTION_MS, MEDIA_BACKUP_STATE, mediaOwner, runMediaBackup} from '../server/media-backup.ts';

const md5 = (bytes) => createHash('md5').update(Buffer.from(bytes)).digest('hex');
/** R2 giả: liệt kê theo thứ tự khoá, etag = MD5 như R2 với tệp tải một lần. */
function bucket(initial = {}) {
  const store = new Map();
  const ops = {get: 0, put: 0, list: 0, delete: 0};
  const write = (key, text, httpMetadata = {}, customMetadata = {}) => {
    const bytes = typeof text === 'string' ? new TextEncoder().encode(text) : new Uint8Array(text);
    store.set(key, {bytes, etag: md5(bytes), httpMetadata, customMetadata});
  };
  for (const [key, text] of Object.entries(initial)) write(key, text, {contentType: 'image/jpeg'});
  const meta = (key) => { const o = store.get(key); return {key, etag: o.etag, size: o.bytes.byteLength, httpMetadata: o.httpMetadata, customMetadata: o.customMetadata}; };
  return {
    store, ops, write,
    async list({startAfter = '', cursor, limit = 1000}) {
      ops.list++;
      const after = cursor ?? startAfter;
      const keys = [...store.keys()].sort().filter((key) => key > after);
      const objects = keys.slice(0, limit).map(meta);
      const truncated = keys.length > limit;
      return {objects, truncated, cursor: truncated ? objects[objects.length - 1].key : undefined};
    },
    async get(key) {
      ops.get++;
      if (!store.has(key)) return null;
      const o = store.get(key);
      return {...meta(key), arrayBuffer: async () => o.bytes.slice().buffer};
    },
    async put(key, value, options = {}) {
      ops.put++;
      if (options.onlyIf?.etagMatches && store.get(key)?.etag !== options.onlyIf.etagMatches) return null;
      write(key, value, options.httpMetadata, options.customMetadata);
      return {etag: store.get(key).etag};
    },
    async delete(keys) { ops.delete++; for (const key of [].concat(keys)) store.delete(key); },
  };
}
const state = async (backup) => JSON.parse(new TextDecoder().decode(await (await backup.get(MEDIA_BACKUP_STATE)).arrayBuffer()));
const day = 86_400_000;

test('sao lưu ảnh: chép mọi tệp, giữ loại tệp, lượt sau không chép lại tệp không đổi', async () => {
  const source = bucket({'avatars/a1/x': 'ảnh-1', 'memories/a1/y': 'ảnh-2', 'editorial/k/z': 'ảnh-3'});
  const backup = bucket();
  let s = await runMediaBackup(source, backup, {now: 1000, md5: async (b) => md5(b)});
  assert.equal(s.lastRun.copied, 3);
  assert.equal(s.lastFullPass.objects, 3);
  assert.equal(s.lastFullPass.identical, 3);
  assert.equal(s.lastVerify.ok, true);
  assert.equal(s.lastVerify.method, 'md5');
  assert.equal(backup.store.get('avatars/a1/x').httpMetadata.contentType, 'image/jpeg');
  assert.equal(backup.store.get('avatars/a1/x').customMetadata.sourceEtag, source.store.get('avatars/a1/x').etag);
  const putsBefore = backup.ops.put;
  s = await runMediaBackup(source, backup, {now: 2000});
  assert.equal(s.lastRun.copied, 0);
  assert.equal(backup.ops.put - putsBefore, 1, 'chỉ ghi lại tệp trạng thái');
  source.write('avatars/a1/x', 'ảnh-1-mới');
  s = await runMediaBackup(source, backup, {now: 3000});
  assert.equal(s.lastRun.copied, 1);
  assert.equal(new TextDecoder().decode(backup.store.get('avatars/a1/x').bytes), 'ảnh-1-mới');
  assert.equal(source.ops.put, 0, 'không bao giờ ghi vào bucket chính');
  assert.equal(source.ops.delete, 0, 'không bao giờ xoá ở bucket chính');
});

test('sao lưu ảnh: chia nhiều lượt theo giới hạn, con trỏ đi hết bucket rồi quay lại đầu', async () => {
  const files = Object.fromEntries(Array.from({length: 23}, (_, i) => [`community/u${i % 3}/${String(i).padStart(3, '0')}`, 'p' + i]));
  const source = bucket(files), backup = bucket();
  const runs = [];
  for (let i = 0; i < 10; i++) { const s = await runMediaBackup(source, backup, {now: 1000 + i, listLimit: 10, copyLimit: 4}); runs.push(s); if (s.lastRun.complete) break; }
  assert.ok(runs.length > 1);
  const last = runs[runs.length - 1];
  assert.equal(last.cursor, '');
  assert.equal(last.lastFullPass.objects, 23);
  assert.equal(last.lastFullPass.copied, 23);
  for (const key of Object.keys(files)) assert.ok(backup.store.has(key), key);
  assert.ok(runs.every((s) => s.lastRun.copied <= 4));
});

test('sao lưu ảnh: ảnh bị xoá được giữ 30 ngày; tài khoản đã xoá thì xoá bản sao ngay', async () => {
  const source = bucket({'memories/a1/keep': 'k', 'memories/a1/gone': 'g', 'avatars/dead/old': 'd', 'editorial/k/img': 'e'});
  const backup = bucket();
  const living = async (ids) => new Set(ids.filter((id) => id !== 'dead'));
  await runMediaBackup(source, backup, {now: 0, accountsThatExist: living});
  source.store.delete('memories/a1/gone');
  source.store.delete('avatars/dead/old');
  source.store.delete('editorial/k/img');
  let s = await runMediaBackup(source, backup, {now: day, accountsThatExist: living});
  assert.ok(!backup.store.has('avatars/dead/old'), 'tài khoản đã xoá: không giữ bản sao');
  assert.ok(backup.store.has('memories/a1/gone'));
  assert.ok(backup.store.has('editorial/k/img'));
  assert.deepEqual(Object.keys(s.missing).sort(), ['editorial/k/img', 'memories/a1/gone']);
  s = await runMediaBackup(source, backup, {now: day + MEDIA_BACKUP_RETENTION_MS - 1, accountsThatExist: living});
  assert.ok(backup.store.has('memories/a1/gone'), 'chưa đủ 30 ngày');
  s = await runMediaBackup(source, backup, {now: day + MEDIA_BACKUP_RETENTION_MS, accountsThatExist: living});
  assert.ok(!backup.store.has('memories/a1/gone'));
  assert.ok(!backup.store.has('editorial/k/img'));
  assert.deepEqual(s.missing, {});
  assert.ok(backup.store.has('memories/a1/keep'));
  // Ảnh lấy lại về bucket chính thì thôi theo dõi.
  source.store.delete('memories/a1/keep');
  await runMediaBackup(source, backup, {now: 100 * day});
  source.write('memories/a1/keep', 'k');
  s = await runMediaBackup(source, backup, {now: 101 * day});
  assert.deepEqual(s.missing, {});
  assert.equal((await state(backup)).lastRun.at, 101 * day);
});

test('sao lưu ảnh: một tệp lỗi không chặn cả lượt và được chép lại ở vòng sau', async () => {
  const source = bucket({'a/1': 'x', 'a/2': 'y', 'a/3': 'z'});
  const realGet = source.get;
  source.get = async (key) => { if (key === 'a/2') throw new Error('lỗi mạng'); return realGet(key); };
  const backup = bucket();
  const s = await runMediaBackup(source, backup, {now: 5});
  assert.equal(s.lastRun.failed, 1);
  assert.equal(s.lastFullPass.failed, 1);
  assert.ok(backup.store.has('a/1') && backup.store.has('a/3') && !backup.store.has('a/2'));
  source.get = realGet;
  const again = await runMediaBackup(source, backup, {now: 6});
  assert.equal(again.lastRun.copied, 1, 'vòng sau chép lại tệp lỗi');
});

test('sao lưu ảnh: nhận diện chủ ảnh tài khoản, không nhầm ảnh biên tập', () => {
  assert.equal(mediaOwner('avatars/abc-1/x'), 'abc-1');
  assert.equal(mediaOwner('wallpapers/u_2/x'), 'u_2');
  assert.equal(mediaOwner('memories/a/b'), 'a');
  assert.equal(mediaOwner('community/v/i'), 'v');
  assert.equal(mediaOwner('editorial/k/i'), null);
  assert.equal(mediaOwner('cms-guides/g/i'), null);
});

test('sao lưu ảnh: lịch chạy, bucket riêng, xoá tài khoản xoá cả bản sao, chính sách nói rõ 30 ngày', () => {
  const worker = readFileSync(new URL('../worker/index.ts', import.meta.url), 'utf8');
  assert.match(worker, /async scheduled\(/);
  assert.match(worker, /runMediaBackup\(/);
  const deploy = readFileSync(new URL('../scripts/cloudflare/deploy.mjs', import.meta.url), 'utf8');
  assert.match(deploy, /binding: "MEDIA_BACKUP"/);
  assert.match(deploy, /crons: backupBucket \? \[MEDIA_BACKUP_CRON\] : \[\]/);
  const deletion = readFileSync(new URL('../server/account-deletion.ts', import.meta.url), 'utf8');
  assert.equal((deletion.match(/env\.MEDIA_BACKUP\?\.delete\(file\.object_key\)/g) || []).length, 2);
  const privacy = readFileSync(new URL('../content/privacy-catalog.ts', import.meta.url), 'utf8');
  assert.match(privacy, /bản sao dự phòng[^']*mỗi giờ[^']*30 ngày[^']*xoá tài khoản/);
});

test('kiểm tra sao lưu ảnh: chỉ in số liệu, không lộ tên khoá ảnh, báo lỗi khi lịch chạy dừng', async () => {
  const {summarize} = await import('../scripts/cloudflare/media-backup-status.mjs');
  const now = Date.UTC(2026, 11, 14, 0, 30);
  const state = {version: 1, cursor: 'memories/acc-secret/abc', missing: {'avatars/acc-secret/old': now - 1000},
    pass: {startedAt: now - 1000, objects: 3}, purgedThisPass: 0,
    lastFullPass: {startedAt: now - 5000, finishedAt: now - 2000, objects: 10, bytes: 2_097_152, copied: 10, identical: 10, failed: 0, skippedLarge: 0, keptAfterDelete: 1, purged: 0},
    lastRun: {at: now - 600_000, copied: 2, purged: 0, failed: 0, complete: false}, lastVerify: {at: now - 2000, ok: true, method: 'md5'}};
  const summary = summarize(state, now);
  assert.equal(summary.healthy, true);
  assert.equal(summary.fullPass.megabytes, 2);
  assert.equal(summary.keptAfterDelete, 1);
  assert.doesNotMatch(JSON.stringify(summary), /acc-secret|memories\/|avatars\//);
  assert.equal(summarize(state, now + 4 * 3_600_000).healthy, false, 'lịch chạy dừng quá 3 giờ');
  assert.equal(summarize({...state, lastFullPass: {...state.lastFullPass, failed: 1}}, now).healthy, false);
  assert.equal(summarize({...state, lastFullPass: null}, now).healthy, false);
  const workflow = readFileSync(new URL('../.github/workflows/media-backup-status.yml', import.meta.url), 'utf8');
  assert.match(workflow, /branches: \[ops\/media-backup-status\]/);
  assert.doesNotMatch(workflow, /upload-artifact/);
});
