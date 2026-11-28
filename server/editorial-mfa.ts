const alphabet = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";
const digits = /^\d{6}$/;
const bytesToHex = (bytes: Uint8Array) => Array.from(bytes, byte => byte.toString(16).padStart(2, "0")).join("");
const hexToBytes = (value: string) => Uint8Array.from(value.match(/../g) ?? [], pair => Number.parseInt(pair, 16));
const ascii = (value: string) => new TextEncoder().encode(value);

export const EDITORIAL_MFA_STEP_SECONDS = 30;
export const isEditorialOtp = (value: unknown): value is string => typeof value === "string" && digits.test(value);
export const isEditorialMfaKey = (value: unknown): value is string => typeof value === "string" && /^[a-f0-9]{64}$/.test(value);

function base32(bytes: Uint8Array): string {
  let acc = 0, bits = 0, output = "";
  for (const byte of bytes) {
    acc = (acc << 8) | byte;
    bits += 8;
    while (bits >= 5) {
      bits -= 5;
      output += alphabet[(acc >>> bits) & 31];
    }
  }
  if (bits) output += alphabet[(acc << (5 - bits)) & 31];
  return output;
}

export function newEditorialMfaSecret() {
  const secret = crypto.getRandomValues(new Uint8Array(20));
  return { secret, setupKey: base32(secret) };
}

export function editorialMfaUri(setupKey: string) {
  const issuer = "Tôi Tự Lập";
  const params = new URLSearchParams({ secret: setupKey, issuer, algorithm: "SHA1", digits: "6", period: "30" });
  return "otpauth://totp/" + encodeURIComponent(issuer) + ":Quan%20tri%20noi%20dung?" + params;
}

async function getKey(hex: string) {
  if (!isEditorialMfaKey(hex)) throw new Error("Invalid editorial authenticator key");
  return crypto.subtle.importKey("raw", hexToBytes(hex), "AES-GCM", false, ["encrypt", "decrypt"]);
}

export async function sealEditorialMfa(secret: Uint8Array<ArrayBuffer>, keyHex: string, subject: string): Promise<string> {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const encrypted = await crypto.subtle.encrypt({ name: "AES-GCM", iv, additionalData: ascii("ttl.editorial.totp:" + subject) }, await getKey(keyHex), secret);
  return bytesToHex(iv) + "." + bytesToHex(new Uint8Array(encrypted));
}

export async function openEditorialMfa(sealed: string, keyHex: string, subject: string): Promise<Uint8Array<ArrayBuffer>> {
  if (!/^[a-f0-9]{24}\.[a-f0-9]{72}$/.test(sealed)) throw new Error("Invalid sealed authenticator");
  const [iv, bytes] = sealed.split(".");
  const secret = await crypto.subtle.decrypt({ name: "AES-GCM", iv: hexToBytes(iv), additionalData: ascii("ttl.editorial.totp:" + subject) }, await getKey(keyHex), hexToBytes(bytes));
  return new Uint8Array(secret);
}

async function codeForCounter(key: CryptoKey, counter: number) {
  const buffer = new ArrayBuffer(8);
  new DataView(buffer).setBigUint64(0, BigInt(counter));
  const mac = new Uint8Array(await crypto.subtle.sign("HMAC", key, buffer));
  const i = mac[mac.length - 1] & 15;
  const value = ((mac[i] & 127) << 24) | (mac[i + 1] << 16) | (mac[i + 2] << 8) | mac[i + 3];
  return String(value % 1_000_000).padStart(6, "0");
}

export async function matchEditorialOtp(secret: Uint8Array<ArrayBuffer>, code: string, now: number, after: number): Promise<number | null> {
  if (!isEditorialOtp(code)) return null;
  const counter = Math.floor(now / (1000 * EDITORIAL_MFA_STEP_SECONDS));
  const key = await crypto.subtle.importKey("raw", secret, { name: "HMAC", hash: "SHA-1" }, false, ["sign"]);
  let match: number | null = null;
  for (const step of [counter - 1, counter, counter + 1]) {
    if (step < 0) continue;
    const wanted = await codeForCounter(key, step);
    let diff = 0;
    for (let i = 0; i < wanted.length; i++) diff |= wanted.charCodeAt(i) ^ code.charCodeAt(i);
    if (diff === 0 && step > after) match = step;
  }
  return match;
}
