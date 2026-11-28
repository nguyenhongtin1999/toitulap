import test from 'node:test';
import assert from 'node:assert/strict';
import { normalizeRecords } from '../lib/account-data.mjs';
import { AVATAR_FRAMES } from '../lib/avatar-frames.mjs';
import { readStoredProfileAppearance } from '../lib/profile-avatar.ts';

test('guest reload preserves every available frame with or without an uploaded photo', () => {
  for (const frame of AVATAR_FRAMES.filter(frame => frame.available)) {
    for (const avatar of ['', 'data:image/png;base64,aGVsbG8=']) {
      const records = normalizeRecords({ 'ttl-os-user-profile': JSON.stringify({ name: 'An', avatar, avatarFrame: frame.id }) }, true);
      const restored = readStoredProfileAppearance({ getItem: key => records[key] ?? null });
      assert.deepEqual(restored, { avatar, frame: frame.id });
    }
  }
});

test('legacy or damaged profiles safely fall back; guest imports cannot unlock Plus or Pro', () => {
  for (const raw of [null, '{', 'null', JSON.stringify({ name: 'An', avatar: 'https://untrusted.test/photo.png' })]) {
    assert.deepEqual(readStoredProfileAppearance({ getItem: () => raw }), { avatar: '', frame: 'none' });
  }
  for (const avatarFrame of ['plus', 'pro', '__proto__', 'unknown', { id: 'pro' }, null]) {
    const records = normalizeRecords({ 'ttl-os-user-profile': JSON.stringify({ name: 'An', avatarFrame, plan: 'pro' }) }, true);
    assert.equal(JSON.parse(records['ttl-os-user-profile']).avatarFrame, 'none');
    assert.equal(JSON.parse(records['ttl-os-user-profile']).plan, undefined);
  }
});

test('Admin frame entitlement preserves Plus and Pro without changing the default guest rules', () => {
  for (const frame of ['plus', 'pro']) {
    const raw = { 'ttl-os-user-profile': JSON.stringify({ name: 'Admin', avatarFrame: frame, plan: 'pro' }) };
    const admin = normalizeRecords(raw, false, true);
    assert.equal(JSON.parse(admin['ttl-os-user-profile']).avatarFrame, frame);
    assert.deepEqual(readStoredProfileAppearance({ getItem: key => admin[key] ?? null }, true), { avatar: '', frame });
    assert.equal(JSON.parse(normalizeRecords(raw)['ttl-os-user-profile']).avatarFrame, 'none');
  }
});
