import test from 'node:test';
import assert from 'node:assert/strict';
import { firebaseTestEnv, firebaseToken } from './firebase-identity-fixture.mjs';
import { EDITORIAL_OVERVIEW_PATH } from '../lib/editorial-overview.ts';
import { handleEditorialOverview } from '../server/editorial-overview.ts';

const admin = 'owner@example.test';
const env = { ...firebaseTestEnv, ADMIN_GOOGLE_EMAIL: admin };
const call = headers => handleEditorialOverview(new Request('https://ttl.example.test' + EDITORIAL_OVERVIEW_PATH, { headers }), env);

test('admin pages trust only the verified Google administrator, never browser identity headers', async () => {
  assert.equal((await call({})).status, 401);
  assert.equal((await call({ 'oai-authenticated-user-id': 'x', 'oai-authenticated-user-email': admin })).status, 401);
  assert.equal((await call({ Authorization: 'Bearer not-a-token' })).status, 401);
  assert.equal((await call({ Authorization: 'Bearer ' + firebaseToken('someone@example.test') })).status, 403);
  assert.equal((await call({ Authorization: 'Bearer ' + firebaseToken(admin, 'pw-user', 'password') })).status, 403);
  assert.equal((await call({ Cookie: '__Host-ttl-session=' + firebaseToken(admin, 'cookie-user') })).status, 503, 'signed-in admin passes; the content store is the next check');
  assert.equal((await call({ Authorization: 'Bearer ' + firebaseToken(admin.toUpperCase(), 'upper') })).status, 503);
  assert.equal((await handleEditorialOverview(new Request('https://ttl.example.test' + EDITORIAL_OVERVIEW_PATH, { headers: { Authorization: 'Bearer ' + firebaseToken(admin) } }), { ...env, ADMIN_GOOGLE_EMAIL: '' })).status, 403);
});
