import assert from 'node:assert/strict';
import test from 'node:test';
import { createRecordId } from '../lib/record-id.mjs';

const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;

test('local records get valid UUIDs in secure browsers', () => {
  assert.match(createRecordId(), uuid);
});

test('HTTP previews can create distinct records without randomUUID', () => {
  const previewCrypto = { getRandomValues: bytes => crypto.getRandomValues(bytes) };
  const ids = Array.from({ length: 32 }, () => createRecordId(previewCrypto));
  ids.forEach(id => assert.match(id, uuid));
  assert.equal(new Set(ids).size, ids.length);
});

test('unsupported browsers fail explicitly instead of creating duplicate IDs', () => {
  assert.throws(() => createRecordId({}), /cập nhật trình duyệt/);
});
