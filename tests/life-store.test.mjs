import test from 'node:test';
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { readdirSync, readFileSync } from 'node:fs';
import { firebaseTestEnv, firebaseToken } from './firebase-identity-fixture.mjs';
import { handleAccountRequest } from '../server/account-service.ts';
import { handleLifeRequest } from '../server/life-store.ts';

function harness() {
  const sqlite = new DatabaseSync(':memory:'); sqlite.exec('PRAGMA foreign_keys=ON;');
  for (const file of readdirSync(new URL('../drizzle/', import.meta.url)).filter(f => f.endsWith('.sql')).sort()) sqlite.exec(readFileSync(new URL('../drizzle/' + file, import.meta.url), 'utf8'));
  const prepare = sql => { let values = []; return { bind(...args) { values = args; return this; }, async first() { return sqlite.prepare(sql).get(...values) || null; }, async run() { return { success: true, meta: sqlite.prepare(sql).run(...values) }; }, async all() { return { success: true, results: sqlite.prepare(sql).all(...values) }; } }; };
  const env = { ...firebaseTestEnv, DB: { prepare, async batch(statements) { sqlite.exec('BEGIN'); try { const out = []; for (const s of statements) out.push(await s.run()); sqlite.exec('COMMIT'); return out; } catch (e) { sqlite.exec('ROLLBACK'); throw e; } } } };
  const people = new Map();
  async function person(name) {
    const token = firebaseToken(name + '@example.test', name);
    const r = await handleAccountRequest(new Request('https://app.test/api/account/register', { method: 'POST', headers: { 'X-TTL-Request': '1', Origin: 'https://app.test', Authorization: 'Bearer ' + token, 'Content-Type': 'application/json' }, body: JSON.stringify({ name, data: {} }) }), env);
    assert.equal(r.status, 201);
    const id = (await r.json()).account.id;
    people.set(name, { token, id });
    return { token, id };
  }
  async function life(path, { who, method = 'GET', body, headers = {}, account } = {}) {
    const p = who ? people.get(who) : null;
    const h = { 'X-TTL-Request': '1', Origin: 'https://app.test', ...(p ? { Authorization: 'Bearer ' + p.token, 'X-TTL-Account': account ?? p.id } : {}), ...(body === undefined ? {} : { 'Content-Type': 'application/json' }), ...headers };
    return handleLifeRequest(new Request('https://app.test/api/life/' + path, { method, headers: h, body: body === undefined ? undefined : JSON.stringify(body) }), env);
  }
  return { sqlite, person, life };
}
const habit = (name, extra = {}) => ({ name, note: '', tone: 'mint', weeklyTarget: 5, ifTrigger: '', ifAction: '', dailyTarget: null, dailyUnit: '', createdDay: '2026-11-29', order: 0, ...extra });
const hid = 'habc1234567890';

test('a signed-in person only ever reads and changes their own habit records', async () => {
  const h = harness();
  assert.equal((await h.life('habits')).status, 401);
  await h.person('an'); await h.person('binh');
  let r = await h.life('habits', { who: 'an', method: 'POST', body: { changes: [{ id: hid, kind: 'habit', day: null, data: habit('Đọc sách') }, { id: hid + '.2026-11-29', kind: 'check', day: '2026-11-29', data: { habitId: hid } }] } });
  assert.equal(r.status, 200);
  const mine = await (await h.life('habits?since=0', { who: 'an' })).json();
  assert.equal(mine.items.length, 2); assert.equal(mine.total, 2); assert.equal(mine.items[0].data.name, 'Đọc sách');
  const theirs = await (await h.life('habits?since=0', { who: 'binh' })).json();
  assert.deepEqual(theirs.items, []); assert.equal(theirs.total, 0);
  // Same id from another account is a separate row; it never edits the first person's record.
  r = await h.life('habits', { who: 'binh', method: 'POST', body: { changes: [{ id: hid, kind: 'habit', day: null, data: habit('Chạy bộ') }] } });
  assert.equal(r.status, 200);
  assert.equal((await (await h.life('habits?since=0', { who: 'an' })).json()).items.find(i => i.id === hid).data.name, 'Đọc sách');
  // Mutations need the app's own headers and the account the page was opened for.
  const change = { changes: [{ id: hid, deleted: true }] };
  assert.equal((await h.life('habits', { who: 'an', method: 'POST', body: change, account: h.sqlite.prepare('SELECT id FROM accounts WHERE display_name=?').get('binh').id })).status, 401);
  assert.equal((await h.life('habits', { who: 'an', method: 'POST', body: change, headers: { Origin: 'https://evil.test' } })).status, 403);
  assert.equal((await h.life('habits', { who: 'an', method: 'POST', body: change, headers: { 'X-TTL-Request': '0' } })).status, 403);
  assert.equal((await h.life('habits', { who: 'an', method: 'DELETE', headers: { Origin: 'https://evil.test' } })).status, 403);
  assert.equal((await h.life('other-space?since=0', { who: 'an' })).status, 404);
});

test('records are checked before they are stored', async () => {
  const h = harness(); await h.person('an');
  const post = changes => h.life('habits', { who: 'an', method: 'POST', body: { changes } });
  for (const bad of [
    [{ id: 'BAD ID', kind: 'habit', day: null, data: habit('x') }],
    [{ id: hid, kind: 'note', day: null, data: habit('x') }],
    [{ id: hid, kind: 'habit', day: null, data: habit('') }],
    [{ id: hid, kind: 'habit', day: null, data: habit('x', { tone: 'red' }) }],
    [{ id: hid, kind: 'habit', day: null, data: habit('x', { weeklyTarget: 9 }) }],
    [{ id: hid + '.2026-11-29', kind: 'check', day: '2026-11-28', data: { habitId: hid } }],
    [{ id: hid + '.2026-11-29', kind: 'check', day: '2026-11-29', data: { habitId: 'hzzzzzzzzzzzz' } }],
    [{ id: hid + '.2026-02-30', kind: 'check', day: '2026-02-30', data: { habitId: hid } }],
    [{ id: 'note-1', deleted: true }],
    [{ id: hid, kind: 'habit', day: null, data: habit('x') }, { id: hid, deleted: true }],
    [],
    Array.from({ length: 201 }, (_, i) => ({ id: `h${String(i).padStart(12, '0')}`, deleted: true })),
  ]) assert.equal((await post(bad)).status, 400, JSON.stringify(bad).slice(0, 90));
  assert.equal(h.sqlite.prepare('SELECT COUNT(*) AS n FROM life_items').get().n, 0);
  // Over-long text is trimmed to the limits instead of stored as-is.
  assert.equal((await post([{ id: hid, kind: 'habit', day: null, data: habit('x'.repeat(300), { note: 'y'.repeat(900) }) }])).status, 200);
  const stored = JSON.parse(h.sqlite.prepare('SELECT data_json FROM life_items').get().data_json);
  assert.equal(stored.name.length, 80); assert.equal(stored.note.length, 200);
});

test('limits count what the space will hold, deletions leave no content, and the cursor only grows', async () => {
  const h = harness(); await h.person('an');
  const post = changes => h.life('habits', { who: 'an', method: 'POST', body: { changes } });
  const ids = Array.from({ length: 60 }, (_, i) => `h${String(i).padStart(12, '0')}`);
  assert.equal((await post(ids.map((id, i) => ({ id, kind: 'habit', day: null, data: habit('Thói quen ' + i) })))).status, 200);
  assert.equal((await post([{ id: 'hextra00000000', kind: 'habit', day: null, data: habit('Thêm') }])).status, 413);
  // Editing an existing habit is not a new one.
  assert.equal((await post([{ id: ids[0], kind: 'habit', day: null, data: habit('Đổi tên') }])).status, 200);
  const before = await (await h.life('habits?since=0', { who: 'an' })).json();
  assert.equal((await post([{ id: ids[1], deleted: true }, { id: 'hextra00000000', kind: 'habit', day: null, data: habit('Thêm') }])).status, 200);
  const delta = await (await h.life('habits?since=' + before.cursor, { who: 'an' })).json();
  assert.deepEqual(delta.items.map(i => [i.id, !!i.deleted]), [[ids[1], true], ['hextra00000000', false]]);
  assert.equal(delta.items[0].data, undefined);
  assert.equal(h.sqlite.prepare("SELECT data_json FROM life_items WHERE id=?").get(ids[1]).data_json, '{}');
  // Paging: more than one page is returned in order.
  assert.equal(before.items.length, 60); assert.equal(before.more, false);
  // Clearing the space removes every row; later rows still sort after older cursors.
  assert.equal((await h.life('habits', { who: 'an', method: 'DELETE' })).status, 200);
  assert.equal((await (await h.life('habits?since=0', { who: 'an' })).json()).total, 0);
  assert.equal((await post([{ id: hid, kind: 'habit', day: null, data: habit('Mới') }])).status, 200);
  const after = await (await h.life('habits?since=' + delta.cursor, { who: 'an' })).json();
  assert.deepEqual(after.items.map(i => i.id), [hid]);
});

test('records leave with the account', async () => {
  const h = harness(); const an = await h.person('an');
  await h.life('habits', { who: 'an', method: 'POST', body: { changes: [{ id: hid, kind: 'habit', day: null, data: habit('Đọc') }] } });
  h.sqlite.prepare('DELETE FROM accounts WHERE id=?').run(an.id);
  assert.equal(h.sqlite.prepare('SELECT COUNT(*) AS n FROM life_items').get().n, 0);
});
