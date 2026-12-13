import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {appLinkOrigin, configureNativeApi, configureNativeGoogle, nativeApiTarget, nativeGoogleAvailable, nativeGoogleIdToken, nativeIdToken, nativePlatform, setNativeTokenProvider} from '../lib/native-session.ts';

const read = path => readFileSync(new URL('../' + path, import.meta.url), 'utf8');
const API = 'https://toi-tu-lap.example.workers.dev';

test('chỉ chuyển tiếp /api của chính app tới máy chủ https đã cấu hình', () => {
  assert.equal(configureNativeApi('http://insecure.test'), null);
  assert.equal(configureNativeApi('https://evil.test/path'), null);
  assert.equal(configureNativeApi(API + '/'), API);
  assert.equal(nativeApiTarget('/api/account/session', API, 'https://localhost'), API + '/api/account/session');
  assert.equal(nativeApiTarget('https://localhost/api/community/feed?scope=all', API, 'https://localhost'), API + '/api/community/feed?scope=all');
  assert.equal(nativeApiTarget('/health-art/a.webp', API, 'https://localhost'), null);
  assert.equal(nativeApiTarget('https://other.test/api/x', API, 'https://localhost'), null);
  assert.equal(nativeApiTarget('/api/account/session', null, 'https://localhost'), null);
  assert.equal(appLinkOrigin(), API);
  configureNativeApi(null);
});

test('token chỉ lấy từ phiên Firebase; lỗi thì coi như chưa đăng nhập', async () => {
  assert.equal(await nativeIdToken(), null);
  setNativeTokenProvider(async () => 'a.b.c'); assert.equal(await nativeIdToken(), 'a.b.c');
  setNativeTokenProvider(async () => { throw new Error('x'); }); assert.equal(await nativeIdToken(), null);
  setNativeTokenProvider(null);
  assert.equal(nativePlatform(), null);
});

test('đăng nhập Google native chỉ bật khi có plugin và Web client ID hợp lệ', async () => {
  const calls = [];
  const plugin = { initialize: async o => { calls.push(['init', o]); }, login: async o => { calls.push(['login', o]); return { result: { idToken: 'google.id.token', responseType: 'online' } }; } };
  const setup = (available, webClientId) => configureNativeGoogle({ registerPlugin: () => plugin, isPluginAvailable: () => available, webClientId });
  assert.equal(setup(false, '123-abc.apps.googleusercontent.com'), false); assert.equal(nativeGoogleAvailable(), false);
  assert.equal(setup(true, 'not-a-client-id'), false);
  await assert.rejects(nativeGoogleIdToken(), /chưa có đăng nhập Google/);
  assert.equal(setup(true, '123-abc.apps.googleusercontent.com'), true);
  assert.equal(await nativeGoogleIdToken(), 'google.id.token');
  assert.deepEqual(calls[0], ['init', { google: { webClientId: '123-abc.apps.googleusercontent.com', mode: 'online' } }]);
  plugin.login = async () => { throw Object.assign(new Error('cancel'), { code: 'USER_CANCELLED' }); };
  await assert.rejects(nativeGoogleIdToken(), /huỷ đăng nhập Google/);
});

test('app Android: mã toitulap.app, nối máy chủ và Google qua biến build, không lộ cấu hình', () => {
  const config = read('mobile/capacitor.config.ts'), main = read('mobile/main.tsx');
  assert.match(config, /appId:'toitulap\.app',appName:'Tôi Tự Lập'/);
  assert.match(config, /SocialLogin:\{providers:\{google:true/);
  assert.match(read('mobile/android/app/build.gradle'), /applicationId "toitulap\.app"/);
  assert.match(read('mobile/android/app/src/main/java/toitulap/app/MainActivity.java'), /^package toitulap\.app;/);
  assert.match(main, /configureNativeApi\(import\.meta\.env\.VITE_TTL_API_ORIGIN\)/);
  assert.match(main, /webClientId:import\.meta\.env\.VITE_TTL_GOOGLE_WEB_CLIENT_ID/);
  assert.doesNotMatch(main + config, /apps\.googleusercontent\.com|AIza|workers\.dev/);
  const fb = read('lib/firebase-client.ts');
  assert.match(fb, /initializeAuth\(app, \{ persistence: indexedDBLocalPersistence \}\)/);
  assert.match(fb, /signInWithCredential\(auth, GoogleAuthProvider\.credential\(await nativeGoogleIdToken\(\)\)\)/);
  assert.match(fb, /url: `\$\{appLinkOrigin\(\)\}\/tai-khoan`/);
  const api = read('mobile/local-api.ts');
  assert.match(api, /credentials:'omit'/);
  assert.match(api, /headers\.set\('Authorization','Bearer '\+token\)/);
  assert.match(read('components/account-panel.tsx'), /\{googleShown&&<><button className="auth-google"/);
});
