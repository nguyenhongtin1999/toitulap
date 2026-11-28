import { DEFAULT_LAUNDRY_EDITORIAL, LAUNDRY_EDITORIAL_PATH, isEditorialImageId } from "../lib/laundry-editorial.ts";
import { NATIVE_EDITORIAL_MAX_BYTES, NATIVE_EDITORIAL_PUBLISH_PATH, parseNativeEditorialBundle, readNativeBounded, validNativeEditorialKey } from "./native-editorial-contract.ts";

const objectKey = "native/laundry-quick-rescue/current.json";
const webViews = new Set(["https://localhost", "capacitor://localhost"]);
const picturePath = LAUNDRY_EDITORIAL_PATH + "/images/";
type CurrentObject = { httpEtag: string; size: number; text(): Promise<string> };
type FeedBucket = {
  get(key: string): Promise<CurrentObject | null>;
  put(key: string, value: string, options: { onlyIf: Headers; httpMetadata: { contentType: string } }): Promise<unknown | null>;
};
export type NativeEditorialFeedEnv = { BUCKET?: FeedBucket; TTL_NATIVE_EDITORIAL_WRITE_KEY?: string };

function publicHeaders(request: Request) {
  const headers = new Headers({ "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff", "Vary": "Origin" });
  const origin = request.headers.get("Origin");
  if (origin && webViews.has(origin)) headers.set("Access-Control-Allow-Origin", origin);
  return headers;
}

function json(request: Request, payload: unknown, status: number, reader = false) {
  const headers = reader ? publicHeaders(request) : new Headers({ "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff" });
  headers.set("Content-Type", "application/json; charset=utf-8");
  return new Response(request.method === "HEAD" ? null : JSON.stringify(payload), { status, headers });
}

async function readCurrent(bucket: FeedBucket) {
  const object = await bucket.get(objectKey);
  if (!object) return null;
  if (object.size > NATIVE_EDITORIAL_MAX_BYTES) throw new Error("Invalid stored release size");
  const text = await object.text();
  const parsed = parseNativeEditorialBundle(JSON.parse(text));
  if (!parsed) throw new Error("Invalid stored release");
  return { ...parsed, httpEtag: object.httpEtag, text };
}

function authorized(request: Request, configured: unknown) {
  if (!validNativeEditorialKey(configured)) return false;
  const provided = request.headers.get("Authorization")?.slice(7);
  if (!request.headers.get("Authorization")?.startsWith("Bearer ") || !validNativeEditorialKey(provided)) return false;
  let difference = 0;
  for (let i = 0; i < configured.length; i++) difference |= provided.charCodeAt(i) ^ configured.charCodeAt(i);
  return difference === 0;
}

async function receive(request: Request, env: NativeEditorialFeedEnv) {
  if (request.method !== "POST") return json(request, { error: "Method not allowed" }, 405);
  if (!authorized(request, env.TTL_NATIVE_EDITORIAL_WRITE_KEY)) return json(request, { error: "Unauthorized" }, 401);
  const bucket = env.BUCKET;
  if (!bucket) return json(request, { error: "Feed unavailable" }, 503);
  if (request.headers.get("Content-Type")?.split(";")[0]?.trim().toLowerCase() !== "application/json") {
    return json(request, { error: "Expected JSON" }, 415);
  }
  if (Number(request.headers.get("Content-Length") || 0) > NATIVE_EDITORIAL_MAX_BYTES) return json(request, { error: "Payload too large" }, 413);
  let parsed: ReturnType<typeof parseNativeEditorialBundle>;
  try {
    const body = await readNativeBounded(request.body, NATIVE_EDITORIAL_MAX_BYTES);
    parsed = parseNativeEditorialBundle(JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(body)));
  } catch (error) { return json(request, { error: "Invalid payload" }, error instanceof RangeError ? 413 : 400); }
  if (!parsed) return json(request, { error: "Invalid release" }, 400);
  const text = JSON.stringify(parsed.bundle);
  const revision = parsed.bundle.snapshot.revision;
  for (let attempt = 0; attempt < 3; attempt++) {
    const current = await readCurrent(bucket);
    if (current && current.bundle.snapshot.revision >= revision) {
      if (current.bundle.snapshot.revision === revision && current.text === text) return json(request, { revision }, 200);
      return json(request, { error: "Release conflict" }, 409);
    }
    const onlyIf = current ? new Headers({ "If-Match": current.httpEtag }) : new Headers({ "If-None-Match": "*" });
    if (await bucket.put(objectKey, text, { onlyIf, httpMetadata: { contentType: "application/json" } })) return json(request, { revision }, 201);
  }
  return json(request, { error: "Release conflict" }, 409);
}

function landing(request: Request) {
  const html = '<!doctype html><html lang="vi"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Nội dung cho bản cài · Tôi Tự Lập</title><style>body{font:17px/1.6 system-ui;background:#f7f6f1;color:#17181a;margin:0;padding:10vh 7vw}main{max-width:540px;margin:auto;padding:32px;background:#fffefa;border-radius:22px;border:1px solid #dfdbce}small{color:#56565e}h1{font-size:34px;line-height:1.15}mark{background:#ffdc49;border-radius:6px;padding:2px 8px}</style><main><mark>TÔI TỰ LẬP</mark><h1>Nội dung cho bản cài</h1><p>Kênh đọc thẻ thử nghiệm “Máy không vắt” cho ứng dụng.</p><small>Chỉ những nội dung được người quản trị chọn gửi đến bản cài mới xuất hiện ở đây.</small></main></html>';
  return new Response(request.method === "HEAD" ? null : html, { headers: {
    "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff",
    "Content-Security-Policy": "default-src 'none'; style-src 'unsafe-inline'; frame-ancestors 'none'; base-uri 'none'",
  } });
}

export async function handleNativeEditorialFeed(request: Request, env: NativeEditorialFeedEnv) {
  const url = new URL(request.url);
  const { pathname, search } = url;
  const imageId = pathname.startsWith(picturePath) ? pathname.slice(picturePath.length) : null;
  const isReader = pathname === LAUNDRY_EDITORIAL_PATH || isEditorialImageId(imageId);
  try {
    if (search) return json(request, { error: "Not found" }, 404, isReader);
    if (pathname === NATIVE_EDITORIAL_PUBLISH_PATH) return await receive(request, env);
    if (pathname === "/" && (request.method === "GET" || request.method === "HEAD")) return landing(request);
    if (!isReader) return json(request, { error: "Not found" }, 404);
    if (request.method === "OPTIONS") {
      const headers = publicHeaders(request);
      headers.set("Access-Control-Allow-Methods", "GET, HEAD, OPTIONS");
      return new Response(null, { status: 204, headers });
    }
    if (!["GET", "HEAD"].includes(request.method)) return json(request, { error: "Method not allowed" }, 405, true);
    if (!env.BUCKET) return json(request, { error: "Feed unavailable" }, 503, true);
    const current = await readCurrent(env.BUCKET);
    if (pathname === LAUNDRY_EDITORIAL_PATH) return json(request, current?.bundle.snapshot ?? DEFAULT_LAUNDRY_EDITORIAL, 200, true);
    if (!current?.bytes || current.bundle.snapshot.entry.imageId !== imageId) return json(request, { error: "Not found" }, 404, true);
    const headers = publicHeaders(request);
    headers.set("Content-Type", current.bundle.image!.type);
    return new Response(request.method === "HEAD" ? null : current.bytes, { headers });
  } catch {
    return json(request, { error: "Feed unavailable" }, 503, isReader);
  }
}

export default { fetch: handleNativeEditorialFeed };
