import assert from 'node:assert/strict';
import test from 'node:test';
import { readAppData, clearAppData, parseSavedIds, offlineBooklet } from '../lib/personal-library.mjs';

const mockStorage = (data) => ({
  get length() { return Object.keys(data).length; },
  key(index) { return Object.keys(data)[index] ?? null; },
  getItem(key) { return data[key] ?? null; },
  removeItem(key) { delete data[key]; },
});

test('export and deletion stay scoped to app records, preserving session and unrelated values', () => {
  const values = { 'ttl-os-completed': '["one"]', 'ttl-os-offline-pack': '{"guides":[]}', 'session': 'private', 'other-app': 'keep' };
  const storage = mockStorage(values);
  assert.deepEqual(Object.keys(readAppData(storage)), ['ttl-os-completed', 'ttl-os-offline-pack']);
  clearAppData(storage);
  assert.deepEqual(values, { session: 'private', 'other-app': 'keep' });
});

test('saved catalogue recovers from corrupt or outdated storage and deduplicates ids', () => {
  assert.deepEqual(parseSavedIds('bad json', ['app:tasks']), []);
  assert.deepEqual(parseSavedIds('{"id":"app:tasks"}', ['app:tasks']), []);
  assert.deepEqual(parseSavedIds('["app:tasks",null,"removed","app:tasks"]', ['app:tasks']), ['app:tasks']);
});

test('offline booklet includes complete selected content and escapes imported text without external dependencies', () => {
  const html = offlineBooklet([{id:'one',title:'Giấy tờ <script>alert(1)</script>',category:'Mất mát',first:'Bước đầu & tiếp theo',avoid:'Không cung cấp "OTP"',steps:['Giữ giấy tờ','Gọi người tin cậy']}], '2026-09-22T12:00:00Z');
  assert.match(html, /Giữ giấy tờ/);
  assert.match(html, /Gọi người tin cậy/);
  assert.match(html, /Không cung cấp &quot;OTP&quot;/);
  assert.match(html, /&lt;script&gt;alert\(1\)&lt;\/script&gt;/);
  assert.doesNotMatch(html, /<script\b|<link\b|<img\b|https?:\/\//i);
  assert.match(html, /href="#guide-0"/);
  assert.match(html, /id="guide-0"/);
});
