// Editorial tests sign in exactly like the app: a Firebase ID token in the request, verified
// through the provider's lookup endpoint. Only that external HTTPS reply is simulated here.
import { mock } from 'node:test';

export const FIREBASE_TEST_PROJECT = 'ttl-editorial-test';
export const firebaseTestEnv = {
  FIREBASE_API_KEY: 'editorial-test-key',
  FIREBASE_PROJECT_ID: FIREBASE_TEST_PROJECT,
  FIREBASE_AUTH_DOMAIN: `${FIREBASE_TEST_PROJECT}.firebaseapp.com`,
  FIREBASE_APP_ID: '1:1:web:editorial-test',
};
const LOOKUP = 'https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=' + encodeURIComponent(firebaseTestEnv.FIREBASE_API_KEY);
const authority = new Map();

export const firebaseSubject = localId => `firebase:${FIREBASE_TEST_PROJECT}:${localId}`;

export function firebaseToken(email, localId = email, provider = 'google.com') {
  const now = Math.floor(Date.now() / 1000);
  const encoded = value => Buffer.from(JSON.stringify(value)).toString('base64url');
  const token = [
    encoded({ alg: 'RS256', kid: 'editorial-test-key' }),
    encoded({ aud: FIREBASE_TEST_PROJECT, iss: `https://securetoken.google.com/${FIREBASE_TEST_PROJECT}`, sub: localId, exp: now + 3600, iat: now, auth_time: now - 5, firebase: { sign_in_provider: provider } }),
    crypto.randomUUID().replaceAll('-', ''),
  ].join('.');
  authority.set(token, { localId, email, emailVerified: true });
  return token;
}

export const signedIn = (email, localId) => ({ Authorization: 'Bearer ' + firebaseToken(email, localId) });

function identityReply(url, init) {
  if (String(url instanceof URL ? url.href : url) !== LOOKUP) return null;
  const user = authority.get(JSON.parse(String(init?.body)).idToken);
  return user ? Response.json({ users: [user] }) : Response.json({ error: { message: 'INVALID_ID_TOKEN' } }, { status: 400 });
}
const withIdentity = impl => async (url, init) => identityReply(url, init) ?? impl(url, init);

// Default: sign-in lookups answer, anything else is an unexpected network call.
mock.method(globalThis, 'fetch', withIdentity(async url => { throw new Error('Unexpected network call: ' + url); }));

// A test's own network double. Counts and calls cover only that test's traffic, not sign-in lookups.
export function mockNetwork(impl) {
  const inner = mock.fn(impl);
  const outer = mock.method(globalThis, 'fetch', withIdentity(inner));
  return { mock: { callCount: () => inner.mock.callCount(), get calls() { return inner.mock.calls; }, restore: () => outer.mock.restore() } };
}
