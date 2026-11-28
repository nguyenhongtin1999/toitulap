import { LAUNDRY_EDITORIAL_PATH, parseLaundryEditorialSnapshot, type LaundryEditorialSnapshot } from "../lib/laundry-editorial.ts";
import { NATIVE_EDITORIAL_PUBLISH_PATH, readNativeBounded, validNativeEditorialKey, type NativeEditorialBundle } from "./native-editorial-contract.ts";

export type NativeEditorialPublisherEnv = {
  TTL_NATIVE_EDITORIAL_ORIGIN?: string;
  TTL_NATIVE_EDITORIAL_WRITE_KEY?: string;
};

export function nativeEditorialTarget(env: NativeEditorialPublisherEnv) {
  if (!env.TTL_NATIVE_EDITORIAL_ORIGIN || !validNativeEditorialKey(env.TTL_NATIVE_EDITORIAL_WRITE_KEY)) return null;
  try {
    const url = new URL(env.TTL_NATIVE_EDITORIAL_ORIGIN.trim());
    if (url.protocol !== "https:" || url.username || url.password || url.port || url.pathname !== "/" || url.search || url.hash) return null;
    return { url: new URL(NATIVE_EDITORIAL_PUBLISH_PATH, url), readUrl: new URL(LAUNDRY_EDITORIAL_PATH, url), key: env.TTL_NATIVE_EDITORIAL_WRITE_KEY };
  } catch { return null; }
}

export type NativeEditorialTarget = NonNullable<ReturnType<typeof nativeEditorialTarget>>;

export async function readNativeEditorial(url: URL): Promise<LaundryEditorialSnapshot | null> {
  const abort = new AbortController();
  const timeout = setTimeout(() => abort.abort(), 5000);
  try {
    const response = await fetch(url, {
      method: "GET", redirect: "error", credentials: "omit", signal: abort.signal,
      cache: "no-store", headers: { Accept: "application/json" },
    });
    if (!response.ok || response.headers.get("Content-Type")?.split(";")[0]?.trim().toLowerCase() !== "application/json") {
      void response.body?.cancel().catch(() => {});
      return null;
    }
    const bytes = await readNativeBounded(response.body, 8192);
    return parseLaundryEditorialSnapshot(JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(bytes)));
  } catch { return null; }
  finally { clearTimeout(timeout); }
}

export async function deliverNativeEditorial(
  target: NativeEditorialTarget, snapshot: LaundryEditorialSnapshot, image: NativeEditorialBundle["image"],
): Promise<"sent" | "conflict" | "unavailable"> {
  const abort = new AbortController();
  const timeout = setTimeout(() => abort.abort(), 8000);
  try {
    const response = await fetch(target.url, {
      method: "POST", redirect: "error", credentials: "omit", signal: abort.signal,
      headers: { Authorization: "Bearer " + target.key, "Content-Type": "application/json" },
      body: JSON.stringify({ snapshot, image } satisfies NativeEditorialBundle),
    });
    if (response.status === 409) return "conflict";
    if (!response.ok) return "unavailable";
    const bytes = await readNativeBounded(response.body, 2048);
    return JSON.parse(new TextDecoder().decode(bytes))?.revision === snapshot.revision ? "sent" : "unavailable";
  } catch { return "unavailable"; }
  finally { clearTimeout(timeout); }
}
