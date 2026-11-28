export type ScreenPinRecord = {
  version: 1;
  salt: string;
  verifier: string;
  attempts: number;
  blockedUntil: number;
};

const ITERATIONS = 600_000;
const PREFIX = "ttl-screen-pin-v1:";
const PIN_FORMAT = /^\d{6}$/;

export function pinStorageKey(owner: string) { return PREFIX + encodeURIComponent(owner); }

export function readScreenPin(owner: string): ScreenPinRecord | null {
  try {
    const raw = localStorage.getItem(pinStorageKey(owner));
    if (!raw) return null;
    const value = JSON.parse(raw) as ScreenPinRecord;
    if (value.version !== 1 || !/^[0-9a-f]{32}$/.test(value.salt) || !/^[0-9a-f]{64}$/.test(value.verifier) ||
      !Number.isSafeInteger(value.attempts) || value.attempts < 0 || !Number.isSafeInteger(value.blockedUntil) || value.blockedUntil < 0) return null;
    return value;
  } catch { return null; }
}

export function writeScreenPin(owner: string, record: ScreenPinRecord) {
  localStorage.setItem(pinStorageKey(owner), JSON.stringify(record));
}

export function removeScreenPin(owner: string) { localStorage.removeItem(pinStorageKey(owner)); }

function fromHex(value: string) { return Uint8Array.from(value.match(/../g) ?? [], (byte) => Number.parseInt(byte, 16)); }
function toHex(value: Uint8Array) { return Array.from(value, (byte) => byte.toString(16).padStart(2, "0")).join(""); }

async function derive(pin: string, salt: string) {
  if (!PIN_FORMAT.test(pin)) throw new Error("Mã khoá cần đúng 6 chữ số.");
  const password = new TextEncoder().encode(pin);
  if (globalThis.crypto?.subtle) {
    const key = await crypto.subtle.importKey("raw", password, "PBKDF2", false, ["deriveBits"]);
    const result = await crypto.subtle.deriveBits({ name: "PBKDF2", salt: fromHex(salt), iterations: ITERATIONS, hash: "SHA-256" }, key, 256);
    return toHex(new Uint8Array(result));
  }
  // The supervised HTTP preview is not a secure context. The hosted app uses Web Crypto over HTTPS.
  const [{ pbkdf2Async }, { sha256 }] = await Promise.all([import("@noble/hashes/pbkdf2.js"), import("@noble/hashes/sha2.js")]);
  return toHex(await pbkdf2Async(sha256, password, fromHex(salt), { c: ITERATIONS, dkLen: 32 }));
}

export async function createScreenPin(pin: string): Promise<ScreenPinRecord> {
  const salt = toHex(crypto.getRandomValues(new Uint8Array(16)));
  return { version: 1, salt, verifier: await derive(pin, salt), attempts: 0, blockedUntil: 0 };
}

export async function verifyScreenPin(pin: string, record: ScreenPinRecord) {
  const actual = fromHex(await derive(pin, record.salt));
  const expected = fromHex(record.verifier);
  let difference = 0;
  for (let i = 0; i < expected.length; i++) difference |= actual[i] ^ expected[i];
  return difference === 0;
}

export function nextBlockUntil(attempts: number, now = Date.now()) {
  if (attempts < 5 || attempts % 5 !== 0) return 0;
  return now + (attempts >= 15 ? 10 * 60 : attempts >= 10 ? 2 * 60 : 30) * 1000;
}
