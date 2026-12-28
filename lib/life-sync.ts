// Device copy of an item space, with optional sync to the signed-in account.
// Rule kept from the app's other personal tools: nothing leaves the device until the
// person turns saving to the account on. The account copy exists only while that is on,
// so a second device that finds rows there knows saving was chosen.
import { LIFE_BATCH_MAX, checkLifeChange, lifeKindLimit, type LifeChange, type LifeItem } from './life-spaces.ts';

export type LifeSyncMode = 'device' | 'account' | 'unknown';
export type LifeSyncStatus = 'idle' | 'saving' | 'saved' | 'offline' | 'error';
type Stored = { kind: string; day: string | null; data: Record<string, unknown> };
type DeviceState = { v: 1; mode: LifeSyncMode; cursor: number; items: Record<string, Stored>; pending: Record<string, Stored | null> };
export type LifeSnapshot = { items: LifeItem[]; mode: LifeSyncMode; status: LifeSyncStatus; message: string; pending: number; ready: boolean };

const KEY = 'ttl-life-items-v1';
export const lifeDeviceKey = (space: string, owner: string) => `${KEY}:${space}:${owner}`;
const empty = (): DeviceState => ({ v: 1, mode: 'unknown', cursor: 0, items: {}, pending: {} });

type KeyValue = Pick<Storage, 'getItem' | 'setItem'>;
const deviceStorage = (): KeyValue => localStorage;

function readState(space: string, owner: string, storage: KeyValue): { state: DeviceState; damaged: boolean } {
  let raw: string | null = null;
  try { raw = storage.getItem(lifeDeviceKey(space, owner)); } catch { return { state: empty(), damaged: true }; }
  if (!raw) return { state: empty(), damaged: false };
  try {
    const parsed = JSON.parse(raw);
    if (!parsed || parsed.v !== 1 || typeof parsed.items !== 'object' || typeof parsed.pending !== 'object') throw new Error('shape');
    const state: DeviceState = { v: 1, mode: ['device', 'account', 'unknown'].includes(parsed.mode) ? parsed.mode : 'unknown', cursor: Number.isSafeInteger(parsed.cursor) && parsed.cursor >= 0 ? parsed.cursor : 0, items: {}, pending: {} };
    for (const [id, item] of Object.entries(parsed.items as Record<string, Stored>)) {
      const checked = checkLifeChange(space, { id, ...item });
      if (checked.ok && !('deleted' in checked.change)) state.items[id] = { kind: checked.change.kind, day: checked.change.day, data: checked.change.data };
    }
    for (const [id, item] of Object.entries(parsed.pending as Record<string, Stored | null>)) {
      if (item === null) { if (checkLifeChange(space, { id, deleted: true }).ok) state.pending[id] = null; continue; }
      const checked = checkLifeChange(space, { id, ...item });
      if (checked.ok && !('deleted' in checked.change)) state.pending[id] = { kind: checked.change.kind, day: checked.change.day, data: checked.change.data };
    }
    return { state, damaged: false };
  } catch {
    return { state: empty(), damaged: true };
  }
}

type Fetcher = (input: string, init?: RequestInit) => Promise<Response>;
async function call(fetcher: Fetcher, owner: string, path: string, init: RequestInit = {}) {
  const response = await fetcher(path, { ...init, credentials: 'same-origin', cache: 'no-store', signal: AbortSignal.timeout(15000), headers: { 'X-TTL-Request': '1', 'X-TTL-Account': owner, ...(init.body ? { 'Content-Type': 'application/json' } : {}), ...init.headers } });
  const data = response.headers.get('Content-Type')?.includes('application/json') ? await response.json() : null;
  if (!response.ok) throw Object.assign(new Error(data?.error || 'Chưa kết nối được kho dữ liệu.'), { status: response.status });
  return data;
}

export class LifeSpaceStore {
  private state: DeviceState;
  private listeners = new Set<() => void>();
  private status: LifeSyncStatus = 'idle';
  private message = '';
  private running: Promise<void> | null = null;
  private again = false;
  private snapshotCache: LifeSnapshot | null = null;
  private timer: ReturnType<typeof setTimeout> | null = null;
  readonly space: string;
  readonly owner: string;
  readonly member: boolean;
  private fetcher: Fetcher;
  private storage: KeyValue;
  constructor(space: string, owner: string, member: boolean, fetcher: Fetcher = (i, o) => fetch(i, o), storage: KeyValue = deviceStorage()) {
    this.space = space; this.owner = owner; this.member = member; this.fetcher = fetcher; this.storage = storage;
    const { state, damaged } = readState(space, owner, storage);
    this.state = state;
    if (!member) this.state.mode = 'device';
    if (damaged) { this.status = 'error'; this.message = 'Bản lưu trên máy này không đọc được. Bản mới sẽ được tạo khi bạn lưu.'; }
  }

  subscribe = (listener: () => void) => { this.listeners.add(listener); return () => { this.listeners.delete(listener); }; };
  snapshot = (): LifeSnapshot => {
    if (!this.snapshotCache) this.snapshotCache = {
      items: Object.entries(this.state.items).map(([id, item]) => ({ id, ...item })),
      mode: this.state.mode, status: this.status, message: this.message, pending: Object.keys(this.state.pending).length, ready: true,
    };
    return this.snapshotCache;
  };
  private emit() { this.snapshotCache = null; this.listeners.forEach(listener => listener()); }
  private persist(next: DeviceState) {
    try { this.storage.setItem(lifeDeviceKey(this.space, this.owner), JSON.stringify(next)); }
    catch { return false; }
    this.state = next;
    return true;
  }
  // Another window changed the same space: take its copy.
  reloadFromDevice() { const { state } = readState(this.space, this.owner, this.storage); if (!this.member) state.mode = 'device'; this.state = state; this.emit(); }

  // Apply changes on the device first; queue them for the account when saving is on.
  apply(changes: LifeChange[]): { ok: true } | { ok: false; reason: string } {
    const next: DeviceState = { ...this.state, items: { ...this.state.items }, pending: { ...this.state.pending } };
    for (const raw of changes) {
      const checked = checkLifeChange(this.space, raw);
      if (!checked.ok) return checked;
      const change = checked.change;
      if ('deleted' in change) { delete next.items[change.id]; if (next.mode === 'account') next.pending[change.id] = null; }
      else { const stored = { kind: change.kind, day: change.day, data: change.data }; next.items[change.id] = stored; if (next.mode === 'account') next.pending[change.id] = stored; }
    }
    if (!this.persist(next)) return { ok: false, reason: 'Máy này đã hết chỗ lưu hoặc đang chặn lưu trữ. Thay đổi chưa được lưu.' };
    this.emit();
    if (next.mode === 'account') this.schedule();
    return { ok: true };
  }

  private schedule() { if (this.timer) clearTimeout(this.timer); this.timer = setTimeout(() => { this.timer = null; void this.sync(); }, 400); }

  // Push queued changes, then pull everything newer than the device's cursor.
  sync(): Promise<void> {
    if (!this.member) return Promise.resolve();
    if (this.running) { this.again = true; return this.running; }
    this.running = (async () => {
      try {
        do { this.again = false; await this.round(); } while (this.again);
      } finally { this.running = null; }
    })();
    return this.running;
  }

  private async round() {
    if (this.state.mode === 'device') return;
    this.status = 'saving'; this.emit();
    try {
      if (this.state.mode === 'account') {
        const queued = Object.entries(this.state.pending);
        for (let i = 0; i < queued.length; i += LIFE_BATCH_MAX) {
          const part = queued.slice(i, i + LIFE_BATCH_MAX);
          await call(this.fetcher, this.owner, `/api/life/${this.space}`, { method: 'POST', body: JSON.stringify({ changes: part.map(([id, item]) => item ? { id, ...item } : { id, deleted: true }) }) });
          const pending = { ...this.state.pending };
          for (const [id, item] of part) if (pending[id] === item) delete pending[id];
          if (!this.persist({ ...this.state, pending })) throw new Error('Máy này đã hết chỗ lưu.');
        }
      }
      let cursor = this.state.cursor, first = true, total = 0, more = true;
      const rows: Array<{ id: string; deleted?: boolean; kind?: string; day?: string | null; data?: Record<string, unknown> }> = [];
      while (more) {
        const page = await call(this.fetcher, this.owner, `/api/life/${this.space}?since=${cursor}`);
        if (first) { total = page.total; first = false; }
        rows.push(...page.items);
        cursor = page.cursor; more = page.more;
      }
      // Merge into the latest device copy: edits made while waiting are kept and win.
      const items = { ...this.state.items };
      for (const row of rows) {
        if (Object.hasOwn(this.state.pending, row.id)) continue;
        if (row.deleted) { delete items[row.id]; continue; }
        const checked = checkLifeChange(this.space, row);
        if (checked.ok && !('deleted' in checked.change)) items[row.id] = { kind: checked.change.kind, day: checked.change.day, data: checked.change.data };
      }
      if (this.state.mode === 'unknown') {
        // First visit on this device: rows in the account mean saving was turned on elsewhere.
        if (total === 0) { this.persist({ ...this.state, mode: 'device' }); this.status = 'idle'; this.message = ''; this.emit(); return; }
        const pending: DeviceState['pending'] = {};
        const onServer = new Set(rows.filter(row => !row.deleted).map(row => row.id));
        for (const [id, item] of Object.entries(this.state.items)) if (!onServer.has(id) && items[id]) pending[id] = item;
        if (!this.persist({ ...this.state, mode: 'account', cursor, items, pending })) throw new Error('Máy này đã hết chỗ lưu.');
        this.status = 'saved'; this.message = ''; this.emit();
        if (Object.keys(pending).length) this.again = true;
        return;
      }
      if (total === 0 && this.state.cursor > 0 && !Object.keys(this.state.pending).length) {
        // The account copy was removed from another device: keep this device's copy, stop syncing.
        this.persist({ ...this.state, mode: 'device', cursor: 0, pending: {} });
        this.status = 'idle'; this.message = 'Bản trong tài khoản đã được xoá từ thiết bị khác. Phần này hiện chỉ lưu trên máy này.'; this.emit(); return;
      }
      if (!this.persist({ ...this.state, cursor, items })) throw new Error('Máy này đã hết chỗ lưu.');
      this.status = Object.keys(this.state.pending).length ? 'saving' : 'saved'; this.message = ''; this.emit();
    } catch (error) {
      const status = (error as { status?: number }).status;
      this.status = status === undefined || status >= 500 ? 'offline' : 'error';
      this.message = this.status === 'offline' ? 'Chưa kết nối được. Thay đổi vẫn trên máy này và sẽ được gửi lại.' : (error as Error).message;
      this.emit();
    }
  }

  // Turn saving to the account on: upload what this device has, then keep both in step.
  async enableAccount() {
    if (!this.member) return;
    const pending: DeviceState['pending'] = { ...this.state.pending };
    for (const [id, item] of Object.entries(this.state.items)) pending[id] = item;
    if (!this.persist({ ...this.state, mode: 'account', pending })) { this.status = 'error'; this.message = 'Máy này đã hết chỗ lưu.'; this.emit(); return; }
    this.emit();
    await this.sync();
  }

  // Turn saving off: remove the account copy; this device keeps its own.
  async disableAccount() {
    if (!this.member) return;
    this.status = 'saving'; this.emit();
    try {
      await call(this.fetcher, this.owner, `/api/life/${this.space}`, { method: 'DELETE' });
      this.persist({ ...this.state, mode: 'device', cursor: 0, pending: {} });
      this.status = 'idle'; this.message = '';
    } catch (error) {
      this.status = 'error'; this.message = (error as Error).message || 'Chưa xoá được bản trong tài khoản. Hãy thử lại.';
    }
    this.emit();
  }
}

/** Số mục khách đã ghi trong một sổ trên máy này. */
export function guestLifeCount(space: string, storage: KeyValue = deviceStorage()) { return Object.keys(readState(space, 'guest', storage).state.items).length; }

// "Mang theo dữ liệu xem thử": the guest's book joins the account's copy on this device. Rows the account already has
// are kept as they are, so repeating the copy never doubles or overwrites anything; the guest copy stays in place.
// Saving to the account keeps its own rule: only a book that already has it on sends the new rows.
export function copyGuestLifeSpace(space: string, owner: string, storage: KeyValue = deviceStorage()): number {
  if (!owner || owner === 'guest') throw new Error('Thiếu tài khoản để chuyển dữ liệu.');
  const guest = readState(space, 'guest', storage), mine = readState(space, owner, storage);
  if (guest.damaged || mine.damaged) throw new Error('Bản lưu trên máy này không đọc được.');
  const fresh = Object.entries(guest.state.items).filter(([id]) => !Object.hasOwn(mine.state.items, id) && !Object.hasOwn(mine.state.pending, id));
  if (!fresh.length) return 0;
  const added = Object.fromEntries(fresh), items = { ...mine.state.items, ...added }, counts = new Map<string, number>();
  for (const item of Object.values(items)) counts.set(item.kind, (counts.get(item.kind) ?? 0) + 1);
  for (const [kind, n] of counts) if (n > lifeKindLimit(space, kind)) throw new Error('Sổ này đã đầy.');
  const next: DeviceState = { ...mine.state, items, pending: mine.state.mode === 'account' ? { ...mine.state.pending, ...added } : mine.state.pending };
  const raw = JSON.stringify(next), key = lifeDeviceKey(space, owner);
  storage.setItem(key, raw);
  if (storage.getItem(key) !== raw) throw new Error('Máy này chưa xác nhận bản vừa ghi.');
  return fresh.length;
}

// Copy of every space kept on this device for the owner, for "Tải dữ liệu của tôi".
export function exportLifeSpaces(owner: string, spaces: readonly string[]) {
  const out: Record<string, LifeItem[]> = {};
  for (const space of spaces) out[space] = Object.entries(readState(space, owner, deviceStorage()).state.items).map(([id, item]) => ({ id, ...item }));
  return out;
}
