import test, { mock } from 'node:test';
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { readFileSync, readdirSync } from 'node:fs';
import { handleAccountRequest } from '../server/account-service.ts';
import { deviceLabel, touchSession, SESSION_SEEN_STEP } from '../server/account-sessions.ts';
import { SESSION_REVOKED_CODE, SESSION_REVOKED_MESSAGE } from '../lib/account-sessions.mjs';
import { isRevokedReply, lastSeenText } from '../lib/account-sessions-client.ts';

// Thiết bị đã đăng nhập (Đợt 3, mục 3.2): chạy đúng mã xác thực, cookie và D1 của app; chỉ giả lời đáp của Firebase.
const authority = new Map();
const project = 'ttl-test-project';
const IPHONE = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_2 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.2 Mobile/15E148 Safari/604.1';
const WINDOWS = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36';
const ANDROID_APP = 'Mozilla/5.0 (Linux; Android 15; Pixel 8; wv) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/131.0.0.0 Mobile Safari/537.36';
function tokenFor(subject, authTime) {
  const now = Math.floor(Date.now() / 1000);
  const encoded = value => Buffer.from(JSON.stringify(value)).toString('base64url');
  const token = [encoded({ alg: 'RS256', kid: 'isolated-test-key' }), encoded({ aud: project, iss: `https://securetoken.google.com/${project}`, sub: subject, exp: now + 3600, iat: now, auth_time: authTime, firebase: { sign_in_provider: 'google.com' } }), crypto.randomUUID().replaceAll('-', '')].join('.');
  authority.set(token, { localId: subject, email: `${subject}@example.test`, emailVerified: true, displayName: `Người ${subject}` });
  return token;
}
mock.method(globalThis, 'fetch', async (url, options) => {
  assert.equal(url, 'https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=isolated-public-key');
  const user = authority.get(JSON.parse(options.body).idToken);
  return user ? Response.json({ users: [user] }) : Response.json({ error: { message: 'INVALID_ID_TOKEN' } }, { status: 400 });
});
function harness() {
  const sqlite = new DatabaseSync(':memory:'); sqlite.exec('PRAGMA foreign_keys=ON;');
  for (const file of readdirSync(new URL('../drizzle/', import.meta.url)).filter(f => f.endsWith('.sql')).sort()) sqlite.exec(readFileSync(new URL('../drizzle/' + file, import.meta.url), 'utf8'));
  const prepare = sql => { let values = []; return { bind(...args) { values = args; return this; }, async first() { return sqlite.prepare(sql).get(...values) || null; }, async run() { return { success: true, meta: sqlite.prepare(sql).run(...values) }; }, async all() { return { success: true, results: sqlite.prepare(sql).all(...values) }; } }; };
  const env = { DB: { prepare, async batch(statements) { sqlite.exec('BEGIN'); try { const out = []; for (const s of statements) out.push(await s.run()); sqlite.exec('COMMIT'); return out; } catch (e) { sqlite.exec('ROLLBACK'); throw e; } } },
    FIREBASE_API_KEY: 'isolated-public-key', FIREBASE_PROJECT_ID: project, FIREBASE_AUTH_DOMAIN: `${project}.firebaseapp.com`, FIREBASE_APP_ID: 'isolated-app' };
  async function request(path, { token, accountId, method = 'GET', body, ua = IPHONE } = {}) {
    const headers = { 'X-TTL-Request': '1', Origin: 'https://app.test', 'User-Agent': ua, Authorization: `Bearer ${token}` };
    if (accountId) headers['X-TTL-Account'] = accountId;
    if (body !== undefined) headers['Content-Type'] = 'application/json';
    return handleAccountRequest(new Request(`https://app.test/api/account/${path}`, { method, headers, body: body === undefined ? undefined : JSON.stringify(body) }), env);
  }
  return { request, sqlite, env };
}
const base = Math.floor(Date.now() / 1000) - 600;

test('tên thiết bị dễ hiểu theo máy và trình duyệt, kể cả ứng dụng Android', () => {
  assert.equal(deviceLabel(IPHONE), 'iPhone · Safari');
  assert.equal(deviceLabel(WINDOWS), 'Windows · Chrome');
  assert.equal(deviceLabel(ANDROID_APP), 'Android · Ứng dụng Tôi Tự Lập');
  assert.equal(deviceLabel('Mozilla/5.0 (Macintosh; Intel Mac OS X 14_5) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Safari/605.1.15'), 'Mac · Safari');
  assert.equal(deviceLabel('Mozilla/5.0 (X11; Linux x86_64; rv:133.0) Gecko/20100101 Firefox/133.0'), 'Linux · Firefox');
  assert.equal(deviceLabel(''), 'Thiết bị khác · Trình duyệt');
});

test('mỗi lần đăng nhập là một thiết bị; danh sách đưa máy đang dùng lên đầu', async () => {
  const h = harness();
  const phone = tokenFor('A', base), laptop = tokenFor('A', base + 60);
  const created = await h.request('register', { token: phone, method: 'POST', body: { name: 'Người A', data: {} } });
  assert.equal(created.status, 201);
  const id = (await created.json()).account.id;
  assert.equal((await h.request('session', { token: phone })).status, 200);
  assert.equal((await h.request('session', { token: laptop, ua: WINDOWS })).status, 200);
  const list = await (await h.request('sessions', { token: phone })).json();
  assert.deepEqual(list.sessions.map(s => [s.label, s.current]), [['iPhone · Safari', true], ['Windows · Chrome', false]]);
  assert.equal(list.sessions[1].id, String(base + 60));
  // Token làm mới của cùng lần đăng nhập vẫn là cùng một thiết bị.
  assert.equal((await h.request('session', { token: tokenFor('A', base) })).status, 200);
  assert.equal(h.sqlite.prepare('SELECT COUNT(*) AS n FROM account_sessions WHERE account_id = ?').get(id).n, 2);
});

test('đăng xuất từ xa chặn mọi yêu cầu của lần đăng nhập ấy, kể cả token làm mới; đăng nhập lại thì dùng được', async () => {
  const h = harness();
  const phone = tokenFor('B', base), laptop = tokenFor('B', base + 60);
  const id = (await (await h.request('register', { token: phone, method: 'POST', body: { name: 'Người B', data: {} } })).json()).account.id;
  await h.request('session', { token: laptop, ua: WINDOWS });
  // Đổi trạng thái phải kèm tài khoản đang mở.
  assert.equal((await h.request('sessions/revoke', { token: phone, method: 'POST', body: { id: String(base + 60) } })).status, 401);
  const done = await h.request('sessions/revoke', { token: phone, accountId: id, method: 'POST', body: { id: String(base + 60) } });
  assert.equal(done.status, 200);
  assert.deepEqual((await done.json()).sessions.map(s => s.label), ['iPhone · Safari']);
  for (const token of [laptop, tokenFor('B', base + 60)]) {
    const session = await h.request('session', { token, ua: WINDOWS });
    assert.equal(session.status, 401);
    assert.deepEqual(await session.json(), { error: SESSION_REVOKED_MESSAGE, code: SESSION_REVOKED_CODE });
    const write = await h.request('data', { token, accountId: id, method: 'PUT', ua: WINDOWS, body: { revision: 0, changes: { 'ttl-os-appearance': 'dark' } } });
    assert.equal(write.status, 401);
  }
  // Đăng nhập lại trên máy đó là một lần đăng nhập mới.
  const again = tokenFor('B', base + 120);
  assert.equal((await h.request('session', { token: again, ua: WINDOWS })).status, 200);
  assert.equal((await (await h.request('sessions', { token: phone })).json()).sessions.length, 2);
});

test('không tự đăng xuất máy đang dùng, không chạm được thiết bị của tài khoản khác', async () => {
  const h = harness();
  const a = tokenFor('C', base), b = tokenFor('D', base + 30);
  const aid = (await (await h.request('register', { token: a, method: 'POST', body: { name: 'Người C', data: {} } })).json()).account.id;
  await h.request('register', { token: b, method: 'POST', body: { name: 'Người D', data: {} } });
  await h.request('session', { token: a }); await h.request('session', { token: b });
  assert.equal((await h.request('sessions/revoke', { token: a, accountId: aid, method: 'POST', body: { id: String(base) } })).status, 400);
  assert.equal((await h.request('sessions/revoke', { token: a, accountId: aid, method: 'POST', body: { id: String(base + 30) } })).status, 404);
  assert.equal((await h.request('sessions/revoke', { token: a, accountId: aid, method: 'POST', body: { id: 'abc' } })).status, 400);
  assert.equal((await h.request('session', { token: b })).status, 200);
});

test('đăng xuất mọi thiết bị khác giữ lại máy đang dùng', async () => {
  const h = harness();
  const one = tokenFor('E', base), two = tokenFor('E', base + 10), three = tokenFor('E', base + 20);
  const id = (await (await h.request('register', { token: one, method: 'POST', body: { name: 'Người E', data: {} } })).json()).account.id;
  await h.request('session', { token: one }); await h.request('session', { token: two, ua: WINDOWS }); await h.request('session', { token: three, ua: ANDROID_APP });
  const result = await (await h.request('sessions/revoke-others', { token: three, accountId: id, method: 'POST' })).json();
  assert.equal(result.revoked, 2);
  assert.deepEqual(result.sessions.map(s => [s.label, s.current]), [['Android · Ứng dụng Tôi Tự Lập', true]]);
  assert.equal((await h.request('session', { token: one })).status, 401);
  assert.equal((await h.request('session', { token: two, ua: WINDOWS })).status, 401);
  assert.equal((await h.request('session', { token: three, ua: ANDROID_APP })).status, 200);
});

test('lần dùng gần nhất chỉ ghi sau mỗi 10 phút; bảng chưa có thì tài khoản vẫn dùng được', async () => {
  const h = harness();
  const token = tokenFor('F', base);
  const id = (await (await h.request('register', { token, method: 'POST', body: { name: 'Người F', data: {} } })).json()).account.id;
  const t0 = 1_800_000_000_000;
  await touchSession(h.env.DB, id, base + 5, IPHONE, t0);
  await touchSession(h.env.DB, id, base + 5, WINDOWS, t0 + SESSION_SEEN_STEP - 1);
  const seen = () => h.sqlite.prepare('SELECT last_seen, label FROM account_sessions WHERE account_id = ? AND auth_time = ?').get(id, base + 5);
  assert.deepEqual({ ...seen() }, { last_seen: t0, label: 'iPhone · Safari' });
  await touchSession(h.env.DB, id, base + 5, IPHONE, t0 + SESSION_SEEN_STEP);
  assert.equal(seen().last_seen, t0 + SESSION_SEEN_STEP);
  const missing = { prepare() { return { bind() { return this; }, async first() { throw new Error('D1_ERROR: no such table: account_sessions'); } }; } };
  await touchSession(missing, id, base, IPHONE);
});

test('xoá tài khoản xoá luôn danh sách thiết bị', () => {
  const schema = readFileSync(new URL('../drizzle/0015_account_sessions.sql', import.meta.url), 'utf8');
  assert.match(schema, /FOREIGN KEY \(`account_id`\) REFERENCES `accounts`\(`id`\) ON UPDATE no action ON DELETE cascade/);
  assert.match(schema, /PRIMARY KEY\(`account_id`, `auth_time`\)/);
});

test('app: nhận ra lời đáp của máy bị đăng xuất từ xa và ghi lần dùng gần nhất dễ đọc', () => {
  assert.equal(isRevokedReply(401, { code: SESSION_REVOKED_CODE }), true);
  assert.equal(isRevokedReply(401, { error: SESSION_REVOKED_MESSAGE }), true);
  assert.equal(isRevokedReply(401, { error: 'Phiên đăng nhập đã hết hạn.' }), false);
  assert.equal(isRevokedReply(403, { code: SESSION_REVOKED_CODE }), false);
  assert.equal(isRevokedReply(401, null), false);
  const now = Date.UTC(2026, 11, 20, 8, 10), ago = minutes => now - minutes * 60000;
  assert.equal(lastSeenText(ago(3), now), 'Vừa dùng');
  assert.equal(lastSeenText(now + 120000, now), 'Vừa dùng');
  assert.equal(lastSeenText(ago(25), now), '25 phút trước');
  assert.equal(lastSeenText(ago(130), now), '2 giờ trước');
  assert.equal(lastSeenText(ago(23 * 60 + 50), now), '23 giờ trước');
  assert.equal(lastSeenText(ago(30 * 60), now), 'Hôm qua');
  assert.equal(lastSeenText(ago(4 * 1440 + 30), now), '4 ngày trước');
  assert.match(lastSeenText(ago(9 * 1440), now), /^\d{2}\/\d{2}\/2026$/);
});
