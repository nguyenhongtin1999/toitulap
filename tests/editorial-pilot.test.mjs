import test, { mock } from "node:test";
import assert from "node:assert/strict";
import { createHmac } from "node:crypto";
import { readFileSync, readdirSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";
import { DEFAULT_LAUNDRY_EDITORIAL, LAUNDRY_EDITORIAL_ADMIN_PATH, LAUNDRY_EDITORIAL_PATH, LAUNDRY_WEB_EDITORIAL_CARDS, LAUNDRY_WEB_EDITORIAL_PATH, parseLaundryWebEditorial } from "../lib/laundry-editorial.ts";
import { editorialEntryDifferences, nativeReleaseRelation, publishedLaundryEdits } from "../lib/editorial-release-review.ts";
import { editorialCardsFor, editorialFeedPath, editorialWebCard, parseEditorialWebReleases, WEB_EDITORIAL_AREAS } from "../lib/editorial-directory.ts";
import { orderWebEditorialItems, presentGuide, presentLibraryApp } from "../lib/editorial-presentation.ts";
import { APP_LIBRARY_GROUPS, searchLibraryApps } from "../lib/app-library.ts";
import { MINI_APP_DIRECTORY } from "../content/mini-app-directory.ts";
import { GUIDES } from "../content/guides.ts";
import { acceptEditorialSnapshot, isNativeEditorialRead, parseEditorialOrigin, readEditorialSnapshot, readEditorialSyncState, subscribeEditorial } from "../lib/editorial-client.ts";
import { handleEditorialRequest } from "../server/editorial-service.ts";
import { EDITORIAL_CATALOG_PATH, parseEditorialCatalog, catalogItem } from "../lib/editorial-catalog.ts";
import { matchEditorialOtp, openEditorialMfa, sealEditorialMfa } from "../server/editorial-mfa.ts";

const origin = "https://editorial.test";
const owner = "publisher@example.test";
const start = 1_800_000_000_000;
const png = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jYPcAAAAASUVORK5CYII=", "base64");
const sample = { ...DEFAULT_LAUNDRY_EDITORIAL.entry, label: "Máy giặt dừng khi vắt", keywords: ["lồng đứng yên", "vắt chưa khô"], hint: "Chọn dấu hiệu đang thấy.", position: 0 };

test("release review compares actual card fields and keeps web and installed revisions separate", () => {
  const initial = DEFAULT_LAUNDRY_EDITORIAL;
  const web = { ...initial, revision: 2, entry: sample };
  const imageId = "1499d333-1db2-4bd2-aa98-d34aa92f3acf";
  assert.deepEqual(editorialEntryDifferences(initial.entry, { ...sample, imageId }), ["label", "hint", "keywords", "position", "imageId"]);
  assert.deepEqual(editorialEntryDifferences(sample, { ...sample, keywords: [...sample.keywords] }), []);
  assert.equal(nativeReleaseRelation(initial, initial), "bundled");
  assert.equal(nativeReleaseRelation(web, { ...web, revision: 1 }), "behind");
  assert.equal(nativeReleaseRelation(web, structuredClone(web)), "in-sync");
  assert.equal(nativeReleaseRelation(web, { ...web, entry: { ...sample, imageId } }), "different");
  assert.equal(nativeReleaseRelation(web, { ...web, revision: 3 }), "ahead");
});

function harness() {
  const sql = new DatabaseSync(":memory:");
  for (const file of readdirSync(new URL("../drizzle/", import.meta.url)).filter(name => name.endsWith(".sql")).sort()) {
    sql.exec(readFileSync(new URL("../drizzle/" + file, import.meta.url), "utf8"));
  }
  const objects = new Map();
  const env = {
    DB: { prepare(query) {
      let values = [];
      return {
        bind(...args) { values = args; return this; },
        async first() { return sql.prepare(query).get(...values) ?? null; },
        async all() { return { success: true, results: sql.prepare(query).all(...values), meta: {} }; },
        async run() { return { success: true, results: [], meta: sql.prepare(query).run(...values) }; },
      };
    } },
    BUCKET: {
      async put(key, bytes, options) { objects.set(key, { bytes, type: options.httpMetadata.contentType }); },
      async get(key) {
        const image = objects.get(key);
        return image ? { body: new Blob([image.bytes]).stream(), httpMetadata: { contentType: image.type } } : null;
      },
    },
    TTL_CONTENT_EDITOR_EMAIL: owner,
    TTL_CONTENT_MFA_KEY: "b6".repeat(32),
  };
  const request = (path, { method = "GET", json, file, type, role = "owner", now = start, headers = {} } = {}) => {
    const identity = role === "owner" ? owner : role === "viewer" ? "viewer@example.test" : null;
    return handleEditorialRequest(new Request(origin + path, {
      method,
      headers: {
        Origin: origin, "X-TTL-Editorial": "1",
        ...(identity ? { "oai-authenticated-user-email": identity, "oai-authenticated-user-id": identity + "-subject" } : {}),
        ...(json ? { "Content-Type": "application/json" } : type ? { "Content-Type": type } : {}),
        ...headers,
      },
      body: file || (json ? JSON.stringify(json) : undefined),
    }), env, now);
  };
  const admin = (suffix, options) => request(LAUNDRY_EDITORIAL_ADMIN_PATH + suffix, options);
  const publicRead = (suffix = "", options = {}) => request(LAUNDRY_EDITORIAL_PATH + suffix, { role: "guest", ...options });
  return { sql, request, admin, publicRead, env };
}

test("private catalogue derives each saved state from one scoped database read and never expands a public feed", async () => {
  const h = harness();
  const read = (area, options) => h.request(EDITORIAL_CATALOG_PATH + "?area=" + area, options);
  assert.equal((await read("apps", { role: "guest" })).status, 401);
  assert.equal((await read("apps", { role: "viewer" })).status, 403);
  assert.equal((await read("invalid")).status, 400);
  assert.equal((await read("apps", { method: "POST", json: {} })).status, 405);
  assert.equal((await h.request("/api/content/v1/editorial/catalog", { role: "guest" })).status, 404);
  assert.equal((await h.publicRead("/catalog")).status, 404);
  for (const area of ["laundry", ...WEB_EDITORIAL_AREAS]) {
    const response = await read(area);
    assert.equal(response.status, 200);
    assert.equal(response.headers.get("Cache-Control"), "no-store, private");
    assert.equal(response.headers.get("Access-Control-Allow-Origin"), null);
    const data = parseEditorialCatalog(area, await response.json());
    assert.ok(data);
    assert.equal(data.items.length, editorialCardsFor(area).length);
    assert.ok(data.items.every(item => item.state === "bundled" && item.draftRevision === null && item.liveRevision === 0));
  }
  const [card, other] = editorialCardsFor("apps");
  const entry = { ...card.bundled.entry, label: "Bản nháp riêng", keywords: ["không đưa ra ngoài"] };
  const write = await h.request(card.adminPath + "/draft", { method: "POST", json: { entry, expectedDraftRevision: 0 } });
  assert.equal(write.status, 200);
  let row = (await (await read("apps")).json()).items.find(item => item.id === card.id);
  assert.equal(row.state, "draft");
  assert.equal(row.label, entry.label);
  assert.equal(row.liveLabel, card.bundled.entry.label);
  assert.equal(row.pendingChanges, 2);
  h.sql.prepare("INSERT INTO editorial_releases (content_key,revision,entry_json,image_id,action,published_at,actor) VALUES (?,?,?,?,?,?,?)")
    .run(card.key, 1, JSON.stringify(entry), null, "publish", start, owner);
  const released = await (await read("apps")).json();
  row = released.items.find(item => item.id === card.id);
  assert.equal(row.state, "published");
  assert.equal(row.liveRevision, 1);
  assert.equal(row.pendingChanges, 0);
  assert.equal(row.publishedAt, start);
  assert.equal(released.items.find(item => item.id === other.id).state, "bundled");
  const nextEntry = { ...entry, label: "Nháp mới sau xuất bản" };
  await h.request(card.adminPath + "/draft", { method: "POST", now: start + 1000, json: { entry: nextEntry, expectedDraftRevision: 1 } });
  const changed = await (await read("apps")).json();
  row = changed.items.find(item => item.id === card.id);
  assert.equal(row.state, "changed");
  assert.equal(row.updatedAt, start + 1000);
  assert.equal(row.liveLabel, entry.label);
  assert.equal(row.label, nextEntry.label);
  const publicFeed = JSON.stringify(await (await h.request(editorialFeedPath("apps"), { role: "guest" })).json());
  assert.ok(publicFeed.includes(entry.label));
  assert.ok(!publicFeed.includes(nextEntry.label));
  assert.ok(!publicFeed.includes("draftRevision"));
  assert.ok(!JSON.stringify(changed).includes("entry_json"));
  assert.ok(!JSON.stringify(changed).includes("sealed_secret"));
  // Restoring a different web release keeps the newer draft and its pending status.
  h.sql.prepare("INSERT INTO editorial_releases (content_key,revision,entry_json,image_id,action,published_at,actor) VALUES (?,?,?,?,?,?,?)")
    .run(card.key, 2, JSON.stringify(card.bundled.entry), null, "restore", start + 2000, owner);
  row = (await (await read("apps")).json()).items.find(item => item.id === card.id);
  assert.equal(row.liveRevision, 2);
  assert.equal(row.state, "changed");
  assert.equal(row.label, nextEntry.label);
  assert.equal(row.liveLabel, card.bundled.entry.label);
  assert.ok(parseEditorialCatalog("apps", await (await read("apps")).json()));
  assert.equal((await (await read("house")).json()).items.every(item => item.state === "bundled"), true);
  h.sql.close();
});

test("catalogue validation rejects missing, repeated, unrelated or inconsistent state without trusting unknown fields", () => {
  const area = "apps", cards = editorialCardsFor(area);
  const data = { schemaVersion: 1, area, checkedAt: start,
    items: cards.map(card => catalogItem(card, null, { ...card.bundled, publishedAt: null })) };
  assert.deepEqual(parseEditorialCatalog(area, data), data);
  for (const change of [
    value => { value.items.pop(); },
    value => { value.items[1] = value.items[0]; },
    value => { value.items[0].id = "house:unrelated"; },
    value => { value.items[0].state = "published"; },
    value => { value.items[0].pendingChanges = 2; },
    value => { value.items[0].draftRevision = -1; },
    value => { value.items[0].publishedAt = start; },
    value => { value.items[0].label = "x".repeat(500); },
    value => { value.items[0].updatedAt = Infinity; },
    value => { value.area = "house"; },
    value => { value.checkedAt = -1; },
  ]) {
    const invalid = structuredClone(data);
    change(invalid);
    assert.equal(parseEditorialCatalog(area, invalid), null);
  }
  const extra = { ...data, secret: "discard", items: data.items.map(item => ({ ...item, unrelated: "discard" })) };
  assert.deepEqual(parseEditorialCatalog(area, extra), data);
});

test("only the owner can read fresh native status; the read never forwards credentials or drafts", async () => {
  const h = harness();
  const suffix = "/native-status";
  assert.deepEqual(await (await h.admin(suffix)).json(), { state: "not-configured" });
  h.env.TTL_NATIVE_EDITORIAL_ORIGIN = "https://isolated-feed.test";
  h.env.TTL_NATIVE_EDITORIAL_WRITE_KEY = "a6".repeat(32);
  let upstream = () => Response.json({ ...DEFAULT_LAUNDRY_EDITORIAL, internal: "never expose" });
  const network = mock.method(globalThis, "fetch", async (url, init) => {
    assert.equal(url.href, h.env.TTL_NATIVE_EDITORIAL_ORIGIN + LAUNDRY_EDITORIAL_PATH);
    assert.equal(init.method, "GET");
    assert.equal(init.credentials, "omit");
    assert.equal(init.redirect, "error");
    assert.deepEqual(init.headers, { Accept: "application/json" });
    assert.equal(init.body, undefined);
    return upstream();
  });
  try {
    assert.equal((await h.admin(suffix, { role: "guest" })).status, 401);
    assert.equal((await h.admin(suffix, { role: "viewer" })).status, 403);
    assert.equal((await h.publicRead(suffix)).status, 404);
    assert.equal(network.mock.callCount(), 0);

    await h.admin("/draft", { method: "POST", json: { entry: sample, expectedDraftRevision: 0 } });
    const ready = await h.admin(suffix);
    assert.equal(ready.headers.get("Cache-Control"), "no-store, private");
    assert.deepEqual(await ready.json(), { state: "ready", snapshot: DEFAULT_LAUNDRY_EDITORIAL, checkedAt: start });
    const native = { ...DEFAULT_LAUNDRY_EDITORIAL, revision: 3, entry: { ...sample, label: "Chỉ có ở kho bản cài" } };
    upstream = () => Response.json(native);
    assert.deepEqual(await (await h.admin(suffix, { now: start + 500 })).json(), { state: "ready", snapshot: native, checkedAt: start + 500 });
    upstream = () => Response.json({ ...native, revision: "3" });
    assert.deepEqual(await (await h.admin(suffix)).json(), { state: "unavailable" });
    upstream = () => new Response("x".repeat(8193), { headers: { "Content-Type": "application/json" } });
    assert.deepEqual(await (await h.admin(suffix)).json(), { state: "unavailable" });
    assert.equal(network.mock.callCount(), 4);
    assert.deepEqual(await (await h.publicRead()).json(), DEFAULT_LAUNDRY_EDITORIAL);
  } finally { network.mock.restore(); }
});

test("web cards isolate drafts, releases and images without extending the native channel", async () => {
  const h = harness();
  const [dose, urgent, tissue] = LAUNDRY_WEB_EDITORIAL_CARDS;
  const readWeb = async () => parseLaundryWebEditorial(await (await h.request(LAUNDRY_WEB_EDITORIAL_PATH, { role: "guest" })).json());
  const save = (card, entry) => h.request(card.adminPath + "/draft", { method: "POST", json: { entry, expectedDraftRevision: 0 } });
  const image = await h.request(dose.adminPath + "/images", { method: "POST", file: png, type: "image/png" });
  assert.equal(image.status, 201);
  const { imageId } = await image.json();
  const picture = "/images/" + imageId;
  const editedDose = { ...dose.bundled.entry, label: "Đong theo nắp chai", imageId };
  const editedTissue = { ...tissue.bundled.entry, label: "Gỡ vụn giấy", keywords: ["giấy dính đồ"] };

  assert.equal((await h.request(dose.adminPath, { role: "viewer" })).status, 403);
  assert.equal((await h.request(dose.readPath + picture)).status, 404);
  assert.equal((await h.request(urgent.adminPath + picture)).status, 404);
  assert.equal((await save(urgent, editedDose)).status, 400);
  assert.equal((await save(urgent, { ...urgent.bundled.entry, imageId })).status, 400);
  assert.equal((await save(dose, editedDose)).status, 200);
  assert.equal((await save(tissue, editedTissue)).status, 200);
  assert.equal((await h.request(dose.readPath + picture)).status, 404);
  assert.deepEqual(await readWeb(), LAUNDRY_WEB_EDITORIAL_CARDS.map(card => card.bundled));
  assert.equal((await h.request(LAUNDRY_WEB_EDITORIAL_PATH, { headers: { Origin: "https://localhost" } })).headers.get("Access-Control-Allow-Origin"), null);
  assert.equal((await h.request(dose.adminPath + "/native-status")).status, 404);
  assert.equal((await h.request(dose.adminPath + "/native", { method: "POST", json: {} })).status, 404);

  const secret = await enableMfa(h);
  const publish = (card, now) => h.request(card.adminPath + "/publish", { method: "POST", now, json: {
    expectedDraftRevision: 1, expectedLiveRevision: 0, code: code(secret, now),
  } });
  assert.equal((await publish(dose, start + 60_000)).status, 200);
  assert.deepEqual(await (await h.admin("")).json().then(view => view.relatedEntries), { dose: editedDose });
  assert.equal((await (await h.request(dose.readPath + picture)).arrayBuffer()).byteLength, png.length);
  assert.equal((await h.request(LAUNDRY_EDITORIAL_PATH + picture)).status, 404);
  assert.equal((await publish(tissue, start + 120_000)).status, 200);
  assert.deepEqual(publishedLaundryEdits(await readWeb()), { dose: editedDose, tissue: editedTissue });
  assert.deepEqual(await (await h.publicRead()).json(), DEFAULT_LAUNDRY_EDITORIAL);
  const undoAt = start + 180_000;
  assert.equal((await h.request(dose.adminPath + "/restore", { method: "POST", now: undoAt, json: {
    expectedLiveRevision: 1, targetRevision: 0, code: code(secret, undoAt),
  } })).status, 200);
  assert.deepEqual(publishedLaundryEdits(await readWeb()), { tissue: editedTissue });
  assert.equal((await (await h.request(dose.adminPath)).json()).draft.entry.label, editedDose.label);
});

test("app library and all four handbook shelves use their own authenticated editorial releases", async () => {
  const h = harness();
  const app = editorialWebCard("apps", "laundry");
  const guide = editorialWebCard("explore", GUIDES[0].id);
  assert.deepEqual(WEB_EDITORIAL_AREAS.map(area => editorialCardsFor(area).length), [27, 25, 24, 20, 21]);
  const ids = WEB_EDITORIAL_AREAS.flatMap(area => editorialCardsFor(area).map(card => card.id));
  assert.equal(new Set(ids).size, ids.length);
  const read = async area => {
    const response = await h.request(editorialFeedPath(area), { role: "guest", headers: { Origin: "https://localhost" } });
    assert.equal(response.status, 200);
    assert.equal(response.headers.get("Access-Control-Allow-Origin"), null);
    return parseEditorialWebReleases(area, await response.json());
  };
  assert.equal((await h.request(app.adminPath, { role: "viewer" })).status, 403);
  assert.equal((await h.request(app.adminPath + "/images", { method: "POST", file: png, type: "image/png" })).status, 415);
  assert.equal((await h.request(app.adminPath + "/native-status")).status, 404);
  const uploaded = await h.request(guide.adminPath + "/images", { method: "POST", file: png, type: "image/png" });
  assert.equal(uploaded.status, 201);
  const { imageId } = await uploaded.json();
  const photo = guide.readPath + "/images/" + imageId;
  const appEdit = { ...app.bundled.entry, label: "Chăm đồ trong nhà", hint: "Tìm các công cụ chăm đồ.", position: 0, keywords: ["góc giặt gọn"] };
  const guideEdit = { ...guide.bundled.entry, label: "Dọn một góc trong 10 phút", hint: "Bắt đầu với góc dùng ngay.", keywords: ["góc nhỏ gọn"], imageId };
  const save = (card, entry) => h.request(card.adminPath + "/draft", { method: "POST", json: { entry, expectedDraftRevision: 0 } });
  assert.equal((await save(app, { ...appEdit, position: app.positionCount })).status, 400);
  assert.equal((await save(app, { ...appEdit, imageId })).status, 400);
  assert.equal((await save(app, appEdit)).status, 200);
  assert.equal((await save(guide, guideEdit)).status, 200);
  assert.equal((await read("apps")).size, 0);
  assert.equal((await h.request(photo)).status, 404);

  const secret = await enableMfa(h);
  const publish = (card, now) => h.request(card.adminPath + "/publish", { method: "POST", now, json: {
    expectedDraftRevision: 1, expectedLiveRevision: 0, code: code(secret, now),
  } });
  assert.equal((await publish(app, start + 60_000)).status, 200);
  const releases = await read("apps");
  assert.deepEqual([...releases.values()], [{ schemaVersion: 1, revision: 1, entry: appEdit }]);
  assert.equal((await read("explore")).size, 0);
  const originalApp = MINI_APP_DIRECTORY.find(app => app.id === "laundry");
  const editedApp = presentLibraryApp(originalApp, releases);
  assert.equal(editedApp.id, originalApp.id);
  assert.equal(editedApp.tone, originalApp.tone);
  assert.equal(searchLibraryApps([editedApp], "goc giat gon")[0].id, originalApp.id);
  assert.equal(searchLibraryApps([editedApp], "Giặt đồ")[0].id, originalApp.id);
  const group = APP_LIBRARY_GROUPS.find(group => group.ids.includes("laundry"));
  assert.equal(orderWebEditorialItems("apps", group.ids, id => id, releases)[0], originalApp.id);

  assert.equal((await publish(guide, start + 120_000)).status, 200);
  assert.deepEqual(Buffer.from(await (await h.request(photo)).arrayBuffer()), png);
  const shownGuide = presentGuide("explore", GUIDES[0], await read("explore"));
  assert.equal(shownGuide.title, guideEdit.label);
  assert.equal(shownGuide.steps, GUIDES[0].steps);
  assert.equal(shownGuide.caution, GUIDES[0].caution);
  assert.equal(shownGuide.target, GUIDES[0].target);
  assert.equal(shownGuide.editorialImage, photo);
  assert.ok(shownGuide.editorialTerms.includes(GUIDES[0].title));

  for (const [i, area] of ["house", "clothing", "meal"].entries()) {
    const card = editorialCardsFor(area)[0];
    const entry = { ...card.bundled.entry, keywords: ["thẻ thử trong nhóm " + area] };
    assert.equal((await save(card, entry)).status, 200);
    assert.equal((await publish(card, start + (i + 3) * 60_000)).status, 200);
    assert.deepEqual([...await read(area)].map(([id]) => id), [card.id]);
  }
  const undoAt = start + 360_000;
  assert.equal((await h.request(app.adminPath + "/restore", { method: "POST", now: undoAt, json: {
    expectedLiveRevision: 1, targetRevision: 0, code: code(secret, undoAt),
  } })).status, 200);
  assert.equal(presentLibraryApp(originalApp, await read("apps")).title, originalApp.title);
  assert.equal((await (await h.request(app.adminPath)).json()).draft.entry.label, appEdit.label);
  assert.deepEqual(await (await h.publicRead()).json(), DEFAULT_LAUNDRY_EDITORIAL);
});

function unbase32(value) {
  const alphabet = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";
  let bits = 0, acc = 0;
  const result = [];
  for (const char of value) {
    acc = (acc << 5) + alphabet.indexOf(char);
    bits += 5;
    if (bits >= 8) { bits -= 8; result.push((acc >> bits) & 255); }
  }
  return Buffer.from(result);
}
function code(secret, time) {
  const bytes = Buffer.alloc(8);
  bytes.writeBigUInt64BE(BigInt(Math.floor(time / 30_000)));
  const mac = createHmac("sha1", secret).update(bytes).digest();
  return String((mac.readUInt32BE(mac[19] & 15) & 0x7fffffff) % 1_000_000).padStart(6, "0");
}
async function enableMfa(h) {
  const res = await h.admin("/authenticator/setup", { method: "POST", json: {} });
  assert.equal(res.status, 200);
  const setup = await res.json();
  assert.equal(new URL(setup.uri).searchParams.get("secret"), setup.setupKey);
  const secret = unbase32(setup.setupKey);
  const verify = await h.admin("/authenticator/confirm", { method: "POST", json: { code: code(secret, start) } });
  assert.equal(verify.status, 200);
  const state = await verify.json();
  assert.equal(state.authenticator, "enabled");
  assert.ok(!JSON.stringify(state).includes(setup.setupKey));
  assert.equal((await h.admin("/authenticator/setup", { method: "POST", json: {} })).status, 409);
  return secret;
}

test("reader starts from the bundled card; administrator endpoints and writes are separately guarded", async () => {
  const h = harness();
  const read = await h.publicRead();
  assert.deepEqual(await read.json(), DEFAULT_LAUNDRY_EDITORIAL);
  assert.equal((await h.admin("", { role: "guest" })).status, 401);
  assert.equal((await h.admin("", { role: "viewer" })).status, 403);
  assert.equal((await h.admin("/access")).status, 200);
  const crossSite = await h.admin("/draft", { method: "POST", json: { entry: sample, expectedDraftRevision: 0 }, headers: { Origin: "https://foreign.test" } });
  assert.equal(crossSite.status, 403);
  assert.equal(crossSite.headers.get("Access-Control-Allow-Origin"), null);
  assert.equal((await h.publicRead("", { method: "POST", json: {} })).status, 405);
  assert.equal((await h.publicRead("", { headers: { Origin: "capacitor://localhost" } })).headers.get("Access-Control-Allow-Origin"), "capacitor://localhost");
  assert.equal((await h.publicRead("", { headers: { Origin: "https://foreign.test" } })).headers.get("Access-Control-Allow-Origin"), null);
});

test("draft, raster asset, MFA publication and restore are durable and separate from the public response", async () => {
  const h = harness();
  assert.equal((await h.admin("/images", { method: "POST", file: Buffer.from("<svg></svg>"), type: "image/svg+xml" })).status, 415);
  const image = await h.admin("/images", { method: "POST", file: png, type: "image/png" });
  assert.equal(image.status, 201);
  const { imageId } = await image.json(), imagePath = "/images/" + imageId;
  assert.equal((await h.publicRead(imagePath)).status, 404);
  assert.deepEqual(Buffer.from(await (await h.admin(imagePath)).arrayBuffer()), png);

  const entry = { ...sample, imageId };
  const save = await h.admin("/draft", { method: "POST", json: { expectedDraftRevision: 0, entry } });
  assert.equal(save.status, 200);
  assert.equal((await save.json()).draft.revision, 1);
  assert.equal((await h.admin("/draft", { method: "POST", json: { expectedDraftRevision: 0, entry } })).status, 409);
  assert.equal((await h.publicRead(imagePath)).status, 404);
  assert.deepEqual(await (await h.publicRead()).json(), DEFAULT_LAUNDRY_EDITORIAL);

  const secret = await enableMfa(h);
  const now = start + 60_000;
  const publication = await h.admin("/publish", { method: "POST", now, json: { expectedDraftRevision: 1, expectedLiveRevision: 0, code: code(secret, now) } });
  assert.equal(publication.status, 200);
  assert.equal((await publication.json()).history[0].actor, owner);
  assert.deepEqual(await (await h.publicRead()).json(), { schemaVersion: 1, revision: 1, entry });
  const releasedImage = await h.publicRead(imagePath);
  assert.equal(releasedImage.headers.get("Content-Type"), "image/png");
  assert.deepEqual(Buffer.from(await releasedImage.arrayBuffer()), png);
  const replay = await h.admin("/restore", { method: "POST", now, json: { targetRevision: 0, expectedLiveRevision: 1, code: code(secret, now) } });
  assert.equal(replay.status, 403);
  const later = now + 60_000;
  const restore = await h.admin("/restore", { method: "POST", now: later, json: { targetRevision: 0, expectedLiveRevision: 1, code: code(secret, later) } });
  assert.equal(restore.status, 200);
  const next = await restore.json();
  assert.equal(next.history[0].restoredFrom, 0);
  assert.equal(next.draft.entry.label, sample.label);
  assert.deepEqual(await (await h.publicRead()).json(), { ...DEFAULT_LAUNDRY_EDITORIAL, revision: 2 });
});

test("authenticator uses standard counters, rejects replays and isolates sealed secrets by subject", async () => {
  const secret = new TextEncoder().encode("12345678901234567890");
  assert.equal(await matchEditorialOtp(secret, "287082", 59_000, -1), 1);
  assert.equal(await matchEditorialOtp(secret, "287082", 59_000, 1), null);
  const key = "e7".repeat(32), encrypted = await sealEditorialMfa(secret, key, "owner");
  assert.deepEqual(await openEditorialMfa(encrypted, key, "owner"), secret);
  await assert.rejects(() => openEditorialMfa(encrypted, key, "other"));
  const h = harness(), active = await enableMfa(h);
  assert.equal((await h.admin("/draft", { method: "POST", json: { entry: sample, expectedDraftRevision: 0 } })).status, 200);
  const now = start + 60_000;
  const allowed = new Set([-30_000, 0, 30_000].map(diff => code(active, now + diff)));
  const wrong = ["000000", "000001", "000002", "000003"].find(x => !allowed.has(x));
  for (let i = 0; i < 6; i++) {
    const response = await h.admin("/publish", { method: "POST", now, json: { code: wrong, expectedDraftRevision: 1, expectedLiveRevision: 0 } });
    assert.equal(response.status, 403);
  }
  assert.equal((await h.admin("/publish", { method: "POST", now, json: { code: code(active, now), expectedDraftRevision: 1, expectedLiveRevision: 0 } })).status, 429);
  assert.deepEqual(await (await h.publicRead()).json(), DEFAULT_LAUNDRY_EDITORIAL);
});

test("native reader accepts only the configured HTTPS origin and the two editorial GET routes", () => {
  const service = parseEditorialOrigin("https://feed.example.test");
  const at = path => new URL(path, service);
  assert.equal(parseEditorialOrigin("http://feed.example.test"), null);
  assert.equal(parseEditorialOrigin("https://feed.example.test/admin"), null);
  assert.equal(isNativeEditorialRead(at(LAUNDRY_EDITORIAL_PATH), "GET", service), true);
  assert.equal(isNativeEditorialRead(at(LAUNDRY_EDITORIAL_PATH), "POST", service), false);
  assert.equal(isNativeEditorialRead(at("/api/account/session"), "GET", service), false);
  assert.equal(isNativeEditorialRead(at(LAUNDRY_EDITORIAL_ADMIN_PATH), "GET", service), false);
  assert.equal(isNativeEditorialRead(at(LAUNDRY_WEB_EDITORIAL_PATH), "GET", service), false);
  assert.equal(isNativeEditorialRead(at(LAUNDRY_WEB_EDITORIAL_CARDS[0].readPath), "GET", service), false);
  assert.equal(isNativeEditorialRead(at(LAUNDRY_EDITORIAL_PATH + "?draft=1"), "GET", service), false);
  assert.equal(isNativeEditorialRead(at(LAUNDRY_EDITORIAL_PATH + "/images/" + crypto.randomUUID()), "GET", service), true);
  assert.equal(isNativeEditorialRead(at(LAUNDRY_EDITORIAL_PATH + "/images/private-avatar"), "GET", service), false);
  assert.equal(isNativeEditorialRead(new URL("https://other.example.test" + LAUNDRY_EDITORIAL_PATH), "GET", service), false);
});

test("offline reader keeps the last valid snapshot and reconnects after either subscriber closes", { timeout: 3000 }, async () => {
  const cached = { schemaVersion: 1, revision: 4, entry: sample };
  const reverted = { ...DEFAULT_LAUNDRY_EDITORIAL, revision: 5 };
  assert.equal(acceptEditorialSnapshot({ ...cached, schemaVersion: 2 }, cached), cached);
  assert.equal(acceptEditorialSnapshot({ ...cached, revision: 3 }, cached), cached);
  assert.deepEqual(acceptEditorialSnapshot(reverted, cached), reverted);
  const storage = new Map([["editorial.ttl:laundry-rescue:v1:" + origin, JSON.stringify(cached)]]);
  let online = false;
  const window = Object.assign(new EventTarget(), { location: { origin }, setTimeout });
  const globals = {
    window,
    document: Object.assign(new EventTarget(), { visibilityState: "visible" }),
    localStorage: { getItem: key => storage.get(key), setItem: (key, val) => storage.set(key, val) },
    navigator: { get onLine() { return online; } },
  };
  const original = Object.fromEntries(Object.keys(globals).map(key => [key, Object.getOwnPropertyDescriptor(globalThis, key)]));
  for (const [key, value] of Object.entries(globals)) Object.defineProperty(globalThis, key, { value, configurable: true });
  const fetchMock = mock.method(globalThis, "fetch", async () => Response.json(reverted));
  let closeFirst, closeSecond;
  try {
    closeFirst = subscribeEditorial(() => {});
    assert.deepEqual(readEditorialSnapshot(), cached);
    assert.deepEqual(readEditorialSyncState(), { phase: "offline", revision: 4 });
    assert.equal(fetchMock.mock.callCount(), 0);
    let refreshDone;
    const synced = new Promise(resolve => { refreshDone = resolve; });
    closeSecond = subscribeEditorial(refreshDone);
    closeFirst();
    online = true;
    window.dispatchEvent(new Event("online"));
    await synced;
    assert.deepEqual(readEditorialSnapshot(), reverted);
    assert.deepEqual(readEditorialSyncState(), { phase: "connected", revision: 5 });
    assert.equal(fetchMock.mock.callCount(), 1);
    assert.equal(JSON.parse(storage.get("editorial.ttl:laundry-rescue:v1:" + origin)).revision, 5);
  } finally {
    closeFirst?.(); closeSecond?.(); fetchMock.mock.restore();
    for (const [key, desc] of Object.entries(original)) {
      if (desc) Object.defineProperty(globalThis, key, desc);
      else delete globalThis[key];
    }
  }
});

test("a separately confirmed native send uses only the live card and leaves the next draft on the web", async () => {
  const h = harness();
  const secret = await enableMfa(h);
  h.env.TTL_NATIVE_EDITORIAL_ORIGIN = "https://isolated-feed.test";
  h.env.TTL_NATIVE_EDITORIAL_WRITE_KEY = "e3".repeat(32);
  const network = mock.method(globalThis, "fetch", async (url, init) => {
    assert.equal(url.href, "https://isolated-feed.test/api/native-editorial/v1/publish");
    assert.equal(init.method, "POST");
    assert.equal(init.redirect, "error");
    assert.deepEqual(Object.keys(init.headers).sort(), ["Authorization", "Content-Type"]);
    const data = JSON.parse(init.body);
    assert.deepEqual(data, { snapshot: { schemaVersion: 1, revision: 1, entry: sample }, image: null });
    return Response.json({ revision: 1 }, { status: 201 });
  });
  try {
    assert.equal((await (await h.admin("")).json()).nativeConfigured, true);
    assert.equal((await h.admin("/draft", { method: "POST", json: { entry: sample, expectedDraftRevision: 0 } })).status, 200);
    const now = start + 60000;
    assert.equal((await h.admin("/publish", { method: "POST", now, json: { expectedDraftRevision: 1, expectedLiveRevision: 0, code: code(secret, now) } })).status, 200);
    assert.equal(network.mock.callCount(), 0);
    const nextDraft = { ...sample, label: "Chỉ là nháp" };
    assert.equal((await h.admin("/draft", { method: "POST", json: { entry: nextDraft, expectedDraftRevision: 1 } })).status, 200);
    const deliverAt = now + 60000;
    const native = { method: "POST", now: deliverAt, json: { expectedLiveRevision: 1, code: code(secret, deliverAt) } };
    assert.equal((await h.admin("/native", { ...native, role: "viewer" })).status, 403);
    const sent = await h.admin("/native", native);
    assert.equal(sent.status, 200);
    const view = await sent.json();
    assert.equal(view.nativeSentRevision, 1);
    assert.equal(view.draft.entry.label, nextDraft.label);
    assert.equal(network.mock.callCount(), 1);
    assert.equal((await h.admin("/native", native)).status, 403);
    assert.equal(network.mock.callCount(), 1);
  } finally { network.mock.restore(); }
});
