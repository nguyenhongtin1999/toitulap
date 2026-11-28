import test from 'node:test';
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { readdirSync, readFileSync } from 'node:fs';
import { firebaseTestEnv, firebaseToken } from './firebase-identity-fixture.mjs';
import { handleAccountRequest } from '../server/account-service.ts';
import { handleLifeRequest } from '../server/life-store.ts';
import { LifeSpaceStore, lifeDeviceKey } from '../lib/life-sync.ts';
import { adaptSuggestion, computeStreak, habitChange, habitViews, longestStreak, monthGrid, removeHabit, shiftDay, toggleCheck, weekStart } from '../lib/habits.ts';
import { normalizeHabit } from '../lib/life-spaces.ts';

const habit = (extra = {}) => ({ name: 'Đọc sách', note: '', tone: 'mint', weeklyTarget: 5, ifTrigger: '', ifAction: '', dailyTarget: null, dailyUnit: '', adaptReduced: false, origDailyTarget: null, adaptDismissedUntil: null, createdDay: '2026-11-01', order: 0, ...extra });
const H = 'habc1234567890';

test('streaks, weeks and month grids match the source app', () => {
  const days = new Set(['2026-11-27', '2026-11-28', '2026-11-29', '2026-11-20', '2026-11-21', '2026-11-22', '2026-11-23']);
  assert.equal(computeStreak(days, '2026-11-29'), 3);
  assert.equal(computeStreak(days, '2026-11-30'), 3, 'today not yet done keeps yesterday’s streak');
  assert.equal(computeStreak(days, '2026-12-01'), 0);
  assert.equal(longestStreak(days), 4);
  assert.equal(weekStart('2026-11-29'), '2026-11-23'); // Sunday belongs to the week starting Monday
  assert.equal(weekStart('2026-11-30'), '2026-11-30');
  assert.equal(shiftDay('2026-03-01', -1), '2026-02-28');
  const grid = monthGrid(2026, 10); // November 2026 starts on Sunday
  assert.equal(grid.indexOf('2026-11-01'), 6); assert.equal(grid.length % 7, 0); assert.ok(grid.includes('2026-11-30'));
  const items = [habitChange(H, habit()), ...['2026-11-23', '2026-11-25', '2026-11-29'].map(d => toggleCheck(H, d, false))];
  const [view] = habitViews(items, '2026-11-29');
  assert.equal(view.weekDone, 3); assert.equal(view.doneToday, true); assert.equal(view.streak, 1); assert.equal(view.total, 3);
  assert.deepEqual(view.week.map(d => d.done), [true, false, true, false, false, false, true]);
  assert.deepEqual(removeHabit(H, view.dates).map(c => c.id).sort(), [H, `${H}.2026-11-23`, `${H}.2026-11-25`, `${H}.2026-11-29`].sort());
});

test('adaptive target suggestions follow the source rules', () => {
  const recent = n => new Set(Array.from({ length: n }, (_, i) => shiftDay('2026-11-29', -i)));
  assert.equal(adaptSuggestion(habit(), recent(1), '2026-11-29'), null, 'no daily target, no suggestion');
  assert.deepEqual(adaptSuggestion(habit({ dailyTarget: 20 }), new Set(['2026-11-20', '2026-11-21']), '2026-11-29'), { kind: 'shrink', suggestedTarget: 10, reason: 'streak' });
  assert.deepEqual(adaptSuggestion(habit({ dailyTarget: 9 }), new Set(['2026-11-29', '2026-11-27']), '2026-11-29'), { kind: 'shrink', suggestedTarget: 5, reason: 'rate' });
  assert.equal(adaptSuggestion(habit({ dailyTarget: 1 }), new Set(), '2026-11-29'), null);
  assert.equal(adaptSuggestion(habit({ dailyTarget: 20, createdDay: '2026-11-28' }), new Set(['2026-11-28']), '2026-11-29'), null, 'too new to judge');
  assert.equal(adaptSuggestion(habit({ dailyTarget: 20, adaptDismissedUntil: '2026-12-01' }), new Set(['2026-11-20']), '2026-11-29'), null);
  assert.deepEqual(adaptSuggestion(habit({ dailyTarget: 10, adaptReduced: true, origDailyTarget: 20 }), recent(6), '2026-11-29'), { kind: 'restore', suggestedTarget: 20, reason: 'recover' });
  assert.equal(adaptSuggestion(habit({ dailyTarget: 10, adaptReduced: true, origDailyTarget: 20 }), recent(5), '2026-11-29'), null);
  assert.equal(normalizeHabit(H, null, habit({ name: '  ', tone: 'mint' })), null);
  assert.equal(normalizeHabit(H, null, habit({ dailyTarget: null, adaptReduced: true, origDailyTarget: 5 })).adaptReduced, false);
});

function memoryStorage() { const map = new Map(); return { map, getItem: k => map.has(k) ? map.get(k) : null, setItem: (k, v) => map.set(k, String(v)) }; }
function backend() {
  const sqlite = new DatabaseSync(':memory:'); sqlite.exec('PRAGMA foreign_keys=ON;');
  for (const file of readdirSync(new URL('../drizzle/', import.meta.url)).filter(f => f.endsWith('.sql')).sort()) sqlite.exec(readFileSync(new URL('../drizzle/' + file, import.meta.url), 'utf8'));
  const prepare = sql => { let values = []; return { bind(...args) { values = args; return this; }, async first() { return sqlite.prepare(sql).get(...values) || null; }, async run() { return { success: true, meta: sqlite.prepare(sql).run(...values) }; }, async all() { return { success: true, results: sqlite.prepare(sql).all(...values) }; } }; };
  const env = { ...firebaseTestEnv, DB: { prepare, async batch(list) { sqlite.exec('BEGIN'); try { for (const s of list) await s.run(); sqlite.exec('COMMIT'); } catch (e) { sqlite.exec('ROLLBACK'); throw e; } } } };
  let online = true;
  return {
    sqlite, env, setOnline: v => { online = v; },
    async account(name) {
      const token = firebaseToken(name + '@example.test', name);
      const r = await handleAccountRequest(new Request('https://app.test/api/account/register', { method: 'POST', headers: { 'X-TTL-Request': '1', Origin: 'https://app.test', Authorization: 'Bearer ' + token, 'Content-Type': 'application/json' }, body: JSON.stringify({ name, data: {} }) }), env);
      const id = (await r.json()).account.id;
      const fetcher = async (path, init = {}) => {
        if (!online) throw new TypeError('Failed to fetch');
        return handleLifeRequest(new Request('https://app.test' + path, { ...init, headers: { ...init.headers, Origin: 'https://app.test', Authorization: 'Bearer ' + token } }), env);
      };
      return { id, device: (storage = memoryStorage()) => ({ storage, store: new LifeSpaceStore('habits', id, true, fetcher, storage) }) };
    },
  };
}

test('habits stay on the device until saving to the account is turned on, then follow the person to a second device', async () => {
  const b = backend(); const an = await b.account('an');
  const phone = an.device(), laptop = an.device();
  await phone.store.sync();
  assert.equal(phone.store.snapshot().mode, 'device', 'nothing in the account yet: device only');
  assert.ok(phone.store.apply([habitChange(H, habit()), toggleCheck(H, '2026-11-29', false)]).ok);
  await phone.store.sync();
  assert.equal(b.sqlite.prepare('SELECT COUNT(*) AS n FROM life_items').get().n, 0, 'device-only habits never reach the server');
  await phone.store.enableAccount();
  assert.equal(phone.store.snapshot().mode, 'account'); assert.equal(phone.store.snapshot().status, 'saved');
  assert.equal(b.sqlite.prepare('SELECT COUNT(*) AS n FROM life_items WHERE deleted=0').get().n, 2);
  // A second device finds rows in the account and joins, keeping its own device-only additions.
  const H2 = 'hzzz1234567890';
  assert.ok(laptop.store.apply([habitChange(H2, habit({ name: 'Chạy bộ' }))]).ok);
  await laptop.store.sync(); await laptop.store.sync();
  assert.equal(laptop.store.snapshot().mode, 'account');
  assert.deepEqual(laptop.store.snapshot().items.map(i => i.id).sort(), [H, `${H}.2026-11-29`, H2].sort());
  await phone.store.sync();
  assert.ok(phone.store.snapshot().items.some(i => i.id === H2), 'the laptop habit reaches the phone');
  // Unchecking on one device removes the day on the other.
  assert.ok(phone.store.apply([toggleCheck(H, '2026-11-29', true)]).ok);
  await phone.store.sync(); await laptop.store.sync();
  assert.ok(!laptop.store.snapshot().items.some(i => i.id === `${H}.2026-11-29`));
  // Offline: changes wait on the device and are sent later.
  b.setOnline(false);
  assert.ok(phone.store.apply([toggleCheck(H, '2026-11-30', false)]).ok);
  await phone.store.sync();
  assert.equal(phone.store.snapshot().status, 'offline'); assert.equal(phone.store.snapshot().pending, 1);
  b.setOnline(true); await phone.store.sync();
  assert.equal(phone.store.snapshot().pending, 0); await laptop.store.sync();
  assert.ok(laptop.store.snapshot().items.some(i => i.id === `${H}.2026-11-30`));
  // Turning saving off removes the account copy; both devices keep their own copy.
  await phone.store.disableAccount();
  assert.equal(b.sqlite.prepare("SELECT COUNT(*) AS n FROM life_items WHERE space='habits'").get().n, 0);
  assert.equal(phone.store.snapshot().mode, 'device'); assert.ok(phone.store.snapshot().items.length >= 3);
  await laptop.store.sync();
  assert.equal(laptop.store.snapshot().mode, 'device'); assert.ok(laptop.store.snapshot().message.includes('thiết bị khác'));
  assert.ok(laptop.store.snapshot().items.length >= 3);
});

test('another person never receives these habits, and a damaged device copy is reported', async () => {
  const b = backend(); const an = await b.account('an'), binh = await b.account('binh');
  const phone = an.device();
  phone.store.apply([habitChange(H, habit())]); await phone.store.enableAccount();
  const other = binh.device(); await other.store.sync();
  assert.equal(other.store.snapshot().mode, 'device'); assert.deepEqual(other.store.snapshot().items, []);
  const broken = memoryStorage(); broken.setItem(lifeDeviceKey('habits', an.id), '{not json');
  const damaged = new LifeSpaceStore('habits', an.id, true, async () => { throw new Error('offline'); }, broken);
  assert.equal(damaged.snapshot().status, 'error');
  // Guests never call the server.
  let calls = 0; const guest = new LifeSpaceStore('habits', 'guest', false, async () => { calls++; throw new Error(); }, memoryStorage());
  guest.apply([habitChange(H, habit())]); await guest.sync(); await guest.enableAccount();
  assert.equal(calls, 0); assert.equal(guest.snapshot().mode, 'device'); assert.equal(guest.snapshot().items.length, 1);
});
