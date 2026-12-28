import {applyIncidentAction, validActionSession} from './incident-action-engine.ts';
import {incidentActionKey, type IncidentActionCommand, type IncidentActionDefinition, type IncidentActionRecords} from './incident-action-types.ts';

const databaseName = 'ttl-incident-actions-v1';
const fallbackKey = (owner: string) => databaseName + ':' + encodeURIComponent(owner);
let database: Promise<IDBDatabase> | undefined;

function openDatabase() {
  if (!database) database = new Promise<IDBDatabase>((resolve, reject) => {
    const request = indexedDB.open(databaseName, 1);
    request.onupgradeneeded = () => request.result.createObjectStore('records');
    request.onsuccess = () => {request.result.onversionchange = () => {request.result.close(); database = undefined;}; resolve(request.result);};
    request.onerror = () => {database = undefined; reject(new Error('Chưa mở được nơi lưu tiến độ. Giữ trang mở và thử lại.'));};
    request.onblocked = () => reject(new Error('Đóng tab ứng dụng cũ rồi thử đọc lại tiến độ.'));
  });
  return database;
}

function readRecords(value: unknown): IncidentActionRecords {
  if (value === undefined || value === null) return {};
  if (typeof value !== 'object' || Array.isArray(value)) throw new Error('Chưa đọc được tiến độ cũ. Bản gốc vẫn được giữ.');
  const records = value as IncidentActionRecords;
  if (Object.keys(records).length > 48 || !Object.entries(records).every(([key, session]) => validActionSession(session) && key === incidentActionKey(session.incidentId, session.caseId))) throw new Error('Tiến độ đang lưu cần được kiểm tra. Không ghi đè bản cũ.');
  return records;
}

export async function readIncidentActions(owner: string): Promise<IncidentActionRecords> {
  if (!owner) throw new Error('Chưa xác định được vùng lưu của bạn.');
  if (typeof indexedDB === 'undefined') {
    const raw = localStorage.getItem(fallbackKey(owner));
    try {return readRecords(raw ? JSON.parse(raw) : undefined);} catch {throw new Error('Chưa đọc được tiến độ trên thiết bị. Bản gốc vẫn được giữ.');}
  }
  const db = await openDatabase();
  return new Promise((resolve, reject) => {
    const transaction = db.transaction('records', 'readonly');
    const request = transaction.objectStore('records').get(owner);
    request.onsuccess = () => {try {resolve(readRecords(request.result));} catch (error) {reject(error);}};
    request.onerror = () => reject(new Error('Chưa đọc được tiến độ. Thử lại khi trình duyệt sẵn sàng.'));
  });
}

/** Mang tiến độ sự cố khách đã làm sang tài khoản. Phiếu tài khoản đã có thì giữ nguyên. */
export async function copyGuestIncidentActions(owner: string): Promise<number> {
  if (!owner || owner === 'guest') throw new Error('Chưa xác định được tài khoản nhận dữ liệu.');
  const guest = await readIncidentActions('guest');
  if (!Object.keys(guest).length) return 0;
  const mine = await readIncidentActions(owner), next = {...guest, ...mine}, added = Object.keys(next).length - Object.keys(mine).length;
  if (!added) return 0;
  readRecords(next);
  if (typeof indexedDB === 'undefined') {localStorage.setItem(fallbackKey(owner), JSON.stringify(next)); return added;}
  const db = await openDatabase();
  await new Promise<void>((resolve, reject) => {
    const transaction = db.transaction('records', 'readwrite');
    transaction.objectStore('records').put(next, owner);
    transaction.oncomplete = () => resolve();
    transaction.onerror = transaction.onabort = () => reject(new Error('Chưa chuyển được tiến độ sự cố.'));
  });
  return added;
}

export async function clearIncidentActions(owner: string): Promise<void> {
  if (!owner) throw new Error('Chưa xác định được vùng lưu cần xóa.');
  if (typeof indexedDB === 'undefined') {localStorage.removeItem(fallbackKey(owner)); return;}
  const db = await openDatabase();
  await new Promise<void>((resolve, reject) => {
    const transaction = db.transaction('records', 'readwrite');
    transaction.objectStore('records').delete(owner);
    transaction.oncomplete = () => resolve();
    transaction.onerror = transaction.onabort = () => reject(new Error('Chưa dọn được tiến độ sự cố trên thiết bị.'));
  });
}

// Resolves only after the durable transaction commits. Revision checks prevent another tab's work from being overwritten.
export async function saveIncidentAction(owner: string, definition: IncidentActionDefinition, command: IncidentActionCommand, expectedRevision: number): Promise<IncidentActionRecords> {
  const key = incidentActionKey(definition.incidentId, definition.caseId);
  const update = (records: IncidentActionRecords) => {
    const previous = records[key];
    if (previous?.events.some(event => event.id === command.id)) return records;
    if ((previous?.revision || 0) !== expectedRevision) throw new Error('Tiến độ vừa đổi ở tab khác. Đọc lại trước khi xác nhận.');
    return {...records, [key]: applyIncidentAction(definition, previous, command)};
  };
  if (typeof indexedDB === 'undefined') {
    const raw = localStorage.getItem(fallbackKey(owner));
    const next = update(readRecords(raw ? JSON.parse(raw) : undefined));
    localStorage.setItem(fallbackKey(owner), JSON.stringify(next));
    return next;
  }
  const db = await openDatabase();
  return new Promise((resolve, reject) => {
    const transaction = db.transaction('records', 'readwrite');
    const store = transaction.objectStore('records');
    const request = store.get(owner);
    let next: IncidentActionRecords;
    let failure: unknown;
    request.onsuccess = () => {
      try {next = update(readRecords(request.result)); store.put(next, owner);} catch (error) {failure = error; transaction.abort();}
    };
    transaction.oncomplete = () => resolve(next);
    transaction.onerror = transaction.onabort = () => reject(failure || new Error('Chưa lưu được bước này. Dữ liệu cũ vẫn được giữ; hãy thử lại.'));
  });
}
