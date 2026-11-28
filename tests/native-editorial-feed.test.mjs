import test from "node:test";
import assert from "node:assert/strict";
import { Miniflare } from "miniflare";
import { build } from "esbuild";
import { DEFAULT_LAUNDRY_EDITORIAL, LAUNDRY_EDITORIAL_PATH, LAUNDRY_WEB_EDITORIAL_PATH } from "../lib/laundry-editorial.ts";
import { makeNativeMedia, NATIVE_EDITORIAL_PUBLISH_PATH } from "../server/native-editorial-contract.ts";

const fixtureKey = "f2".repeat(32);
const origin = "https://native-content.test";
const png = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jYPcAAAAASUVORK5CYII=", "base64");
const entry = { ...DEFAULT_LAUNDRY_EDITORIAL.entry, label: "Máy giặt dừng khi vắt", imageId: "1499d333-1db2-4bd2-aa98-d34aa92f3acf" };
const withImage = { snapshot: { schemaVersion: 1, revision: 1, entry }, image: makeNativeMedia(png, "image/png") };

test("isolated Worker and R2 keep a monotonic copy with a restricted read interface", { timeout: 18000 }, async t => {
  const result = await build({ entryPoints: ["server/native-editorial-feed.ts"], bundle: true, format: "esm", platform: "browser", target: "es2022", write: false });
  const mf = new Miniflare({ modules: true, script: result.outputFiles[0].text, compatibilityDate: "2025-10-01", r2Buckets: ["BUCKET"], bindings: { TTL_NATIVE_EDITORIAL_WRITE_KEY: fixtureKey } });
  t.after(() => mf.dispose());
  const get = (path, options) => mf.dispatchFetch(origin + path, options);
  const publish = (body, key = fixtureKey) => get(NATIVE_EDITORIAL_PUBLISH_PATH, {
    method: "POST", headers: { "Content-Type": "application/json", ...(key ? { Authorization: "Bearer " + key } : {}) }, body: JSON.stringify(body),
  });
  const empty = await get(LAUNDRY_EDITORIAL_PATH, { headers: { Origin: "https://localhost" } });
  assert.equal(empty.headers.get("Access-Control-Allow-Origin"), "https://localhost");
  assert.deepEqual(await empty.json(), DEFAULT_LAUNDRY_EDITORIAL);
  assert.equal((await get(LAUNDRY_WEB_EDITORIAL_PATH)).status, 404);
  assert.equal((await get("/api/content/v1/editorial/apps")).status, 404);
  assert.equal((await get("/api/content/v1/editorial/house/measure")).status, 404);
  assert.equal((await publish({ snapshot: { ...withImage.snapshot, entry: { ...entry, id: "dose" } }, image: withImage.image })).status, 400);
  assert.equal((await get("/api/admin/content/laundry-quick-rescue")).status, 404);
  assert.equal((await get("/api/account/session")).status, 404);
  assert.equal((await publish(withImage, "")).status, 401);
  assert.equal((await publish(withImage, "00".repeat(32))).status, 401);
  assert.equal((await publish({ ...withImage, image: { ...withImage.image, type: "image/svg+xml" } })).status, 400);
  assert.equal((await publish({ ...withImage, image: null })).status, 400);
  assert.equal((await publish({ ...withImage, audit: "never store", snapshot: { ...withImage.snapshot, actor: "editor@example.test" } })).status, 201);
  assert.equal((await publish(withImage)).status, 200);
  assert.equal((await publish({ ...withImage, snapshot: { ...withImage.snapshot, entry: { ...entry, label: "Same revision, different body" } } })).status, 409);
  const content = await get(LAUNDRY_EDITORIAL_PATH, { headers: { Origin: "https://other.example.test" } });
  assert.equal(content.headers.get("Access-Control-Allow-Origin"), null);
  assert.deepEqual(await content.json(), withImage.snapshot);
  const photo = await get(LAUNDRY_EDITORIAL_PATH + "/images/" + entry.imageId);
  assert.equal(photo.headers.get("Content-Type"), "image/png");
  assert.deepEqual(Buffer.from(await photo.arrayBuffer()), png);
  const restore = revision => ({ snapshot: { ...DEFAULT_LAUNDRY_EDITORIAL, revision }, image: null });
  const concurrent = await Promise.all([publish(restore(2)), publish(restore(3))]);
  assert.equal(concurrent[1].status, 201);
  assert.ok([201, 409].includes(concurrent[0].status));
  assert.deepEqual(await (await get(LAUNDRY_EDITORIAL_PATH)).json(), restore(3).snapshot);
  assert.equal((await publish(withImage)).status, 409);
  assert.equal((await get(LAUNDRY_EDITORIAL_PATH + "/images/" + entry.imageId)).status, 404);
});
