import { EDITORIAL_IMAGE_MAX, parseLaundryEditorialSnapshot, type LaundryEditorialSnapshot } from "../lib/laundry-editorial.ts";

export const NATIVE_EDITORIAL_PUBLISH_PATH = "/api/native-editorial/v1/publish";
export const NATIVE_EDITORIAL_MAX_BYTES = 380 * 1024;
export const validNativeEditorialKey = (value: unknown): value is string => typeof value === "string" && /^[a-f0-9]{64}$/.test(value);

type MediaType = "image/jpeg" | "image/png" | "image/webp";
type NativeMedia = { type: MediaType; base64: string };
export type NativeEditorialBundle = { snapshot: LaundryEditorialSnapshot; image: NativeMedia | null };

export function rasterMime(bytes: Uint8Array): MediaType | null {
  if (bytes.length < 16) return null;
  if (bytes[0] === 255 && bytes[1] === 216 && bytes[2] === 255 && bytes.at(-2) === 255 && bytes.at(-1) === 217) return "image/jpeg";
  if ([137,80,78,71,13,10,26,10,0,0,0,13,73,72,68,82].every((byte, i) => bytes[i] === byte)) return "image/png";
  if ([82,73,70,70].every((byte, i) => bytes[i] === byte) && [87,69,66,80].every((byte, i) => bytes[8 + i] === byte) &&
      new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength).getUint32(4, true) === bytes.length - 8) return "image/webp";
  return null;
}

export async function readNativeBounded(body: ReadableStream<Uint8Array> | null, limit: number): Promise<Uint8Array<ArrayBuffer>> {
  if (!body) return new Uint8Array();
  const reader = body.getReader();
  const chunks: Uint8Array[] = [];
  let size = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > limit) {
        void reader.cancel().catch(() => {});
        throw new RangeError("Native editorial payload too large");
      }
      chunks.push(value);
    }
  } finally { reader.releaseLock(); }
  const bytes = new Uint8Array(size);
  let cursor = 0;
  for (const chunk of chunks) {
    bytes.set(chunk, cursor);
    cursor += chunk.byteLength;
  }
  return bytes;
}

export function makeNativeMedia(bytes: Uint8Array, contentType: unknown): NativeMedia | null {
  const type = rasterMime(bytes);
  if (!type || type !== contentType || bytes.length > EDITORIAL_IMAGE_MAX) return null;
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return { type, base64: btoa(binary) };
}

export function decodeNativeMedia(value: unknown): { media: NativeMedia; bytes: Uint8Array<ArrayBuffer> } | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  const { type, base64 } = value as Record<string, unknown>;
  if (typeof base64 !== "string" || base64.length > 4 * Math.ceil(EDITORIAL_IMAGE_MAX / 3) ||
      !base64 || base64.length % 4 !== 0 || /[^A-Za-z0-9+/=]/.test(base64)) return null;
  try {
    const bytes = Uint8Array.from(atob(base64), char => char.charCodeAt(0));
    const media = makeNativeMedia(bytes, type);
    return media && media.base64 === base64 ? { media, bytes } : null;
  } catch { return null; }
}

export function parseNativeEditorialBundle(value: unknown): { bundle: NativeEditorialBundle; bytes: Uint8Array<ArrayBuffer> | null } | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  const { snapshot, image } = value as Record<string, unknown>;
  const entry = parseLaundryEditorialSnapshot(snapshot);
  if (!entry || entry.revision === 0) return null;
  if (entry.entry.imageId === null) return image === null ? { bundle: { snapshot: entry, image: null }, bytes: null } : null;
  const decoded = decodeNativeMedia(image);
  return decoded ? { bundle: { snapshot: entry, image: decoded.media }, bytes: decoded.bytes } : null;
}
