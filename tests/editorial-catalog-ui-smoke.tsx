import assert from "node:assert/strict";
import {CMS_GUIDE_SEEDS} from "../content/guide-cms-seeds.generated";
import {CMS_ADMIN} from "../lib/guide-cms";
import React from "react";
import { parseHTML } from "linkedom";
import { EditorialStudio } from "../components/editorial-studio";
import { editorialCardsFor, matchEditorialRoute, WEB_EDITORIAL_AREAS } from "../lib/editorial-directory";
import { EDITORIAL_CATALOG_PATH, catalogItem, type EditorialCatalog } from "../lib/editorial-catalog";
import type { EditorialAdmin, EditorialArea, EditorialCard } from "../lib/laundry-editorial";

const { window, document } = parseHTML('<html><body><main id="root"></main></body></html>');
Object.assign(globalThis, { window, document, HTMLElement: window.HTMLElement, IS_REACT_ACT_ENVIRONMENT: true });
Object.defineProperty(document, "visibilityState", { value: "visible", writable: true });
const { createRoot } = await import("react-dom/client");
const root = createRoot(document.getElementById("root")!);
const records = new Map<string, EditorialAdmin>();
for (const area of ["laundry", ...WEB_EDITORIAL_AREAS] as EditorialArea[]) for (const card of editorialCardsFor(area)) {
  records.set(card.id, { draft: null, live: card.bundled, history: [], authenticator: "enabled", nativeConfigured: false });
}
const app = editorialCardsFor("apps").find(card => card.id === "apps:laundry")!;
records.get(app.id)!.live = { ...app.bundled, revision: 1, entry: { ...app.bundled.entry, label: "Chăm đồ mỗi ngày" } };
const now = 1_800_000_000_000;
const index = (area: EditorialArea): EditorialCatalog => ({
  schemaVersion: 1, area, checkedAt: now, items: editorialCardsFor(area).map(card => {
    const state = records.get(card.id)!;
    return catalogItem(card, state.draft, { ...state.live, publishedAt: state.live.revision ? now : null });
  }),
});
let mode: "ready" | "offline" | "bad" | "hold" | "denied" = "ready";
const held: { resolve: (response: Response) => void; signal?: AbortSignal | null; area: EditorialArea }[] = [];
let reads = 0, writes = 0;
globalThis.fetch = async (input, options) => {
  const url = new URL(String(input), "https://editorial.test");
  assert.ok(url.pathname.startsWith("/api/admin/content/")||url.pathname.startsWith(CMS_ADMIN+"/"), "No private state goes to a public reader");
  assert.equal(options?.credentials, "same-origin");
  assert.equal(options?.cache, "no-store");
  if(url.pathname.startsWith(CMS_ADMIN+"/")){
    const [area,raw]=url.pathname.slice(CMS_ADMIN.length+1).split("/");
    if(!raw)return Response.json({area,items:CMS_GUIDE_SEEDS.filter(d=>d.area===area).map(d=>({id:d.id,title:d.title,category:d.category,custom:false,draftRevision:0,liveRevision:0,visibility:"bundled",updatedAt:null}))});
    return Response.json({id:area+":"+raw,area,custom:false,draft:null,live:null,history:[],authenticator:"enabled",nativeConfigured:false,legacy:null});
  }
  if (url.pathname === EDITORIAL_CATALOG_PATH) {
    reads++;
    const area = url.searchParams.get("area") as EditorialArea;
    if (mode === "offline") return Response.json({ error: "unavailable" }, { status: 503 });
    if (mode === "denied") return Response.json({ error: "unauthorized" }, { status: 401 });
    if (mode === "bad") return Response.json({ schemaVersion: 1, area, checkedAt: now, items: [] });
    if (mode === "hold" && area === "apps") return await new Promise<Response>(resolve => held.push({ resolve, signal: options?.signal, area }));
    return Response.json(index(area));
  }
  const route = matchEditorialRoute(url.pathname);
  assert.ok(route && !route.read);
  const state = records.get(route.card.id)!;
  if (url.pathname.endsWith("/draft")) {
    writes++;
    const { entry } = JSON.parse(String(options?.body));
    state.draft = { entry, revision: (state.draft?.revision ?? 0) + 1, updatedAt: now };
  }
  return Response.json(state);
};
const scope=()=>[...document.querySelectorAll<HTMLElement>("main.ce-admin")].find(item=>!item.closest("[hidden]"))!;
const node = (selector: string) => {
  const element = scope().querySelector<HTMLElement>(selector);
  assert.ok(element, selector);
  return element;
};
const tiles = () => [...scope().querySelectorAll<HTMLButtonElement>(".ce-catalog-tile")];
const button = (name: string, selector = "button") => {
  const found = [...scope().querySelectorAll<HTMLButtonElement>(selector)].find(item => item.textContent?.trim().startsWith(name));
  assert.ok(found, name);
  return found;
};
const click = (element: HTMLElement) => React.act(async () => {
  assert.ok(!element.hasAttribute("disabled"), element.textContent || "enabled");
  element.dispatchEvent(new window.Event("click", { bubbles: true }));
});
// Linkedom has no trusted browser input tracker. Drive React's real input handler.
const change = (element: HTMLElement, value: string) => React.act(async () => {
  const key = Object.keys(element).find(key => key.startsWith("__reactProps"));
  assert.ok(key);
  (element as any)[key].onChange({ target: { value } });
});
const field = () => node(".ce-fields input") as HTMLInputElement;
const setQuery = (text: string) => change(node(".ce-catalog-query input"), text);
const filter = (name: string) => button(name, ".ce-catalog-statuses button");
await React.act(async () => root.render(<EditorialStudio/>));
assert.equal(tiles().length, 4);
assert.deepEqual([...scope().querySelectorAll(".ce-catalog-areas button")].map(item => item.textContent?.trim()),
  ["Thư viện ứng dụng", "Thẻ gợi ý", "Cẩm nang"], "The primary row groups content types, never a single mini app");
assert.equal(node('.ce-catalog-areas [aria-pressed="true"]').getAttribute("data-content-type"), "suggestions");
assert.ok(node(".ce-catalog-location output").textContent?.includes("Giặt đồ"));
await setQuery("khan giay");
assert.equal(tiles().length, 1, "Laundry suggestions use the same accentless search controls");
assert.equal(tiles()[0].getAttribute("data-card"), "tissue");
await setQuery("");
await click(button("Cẩm nang", ".ce-catalog-areas button"));
assert.equal(scope().querySelectorAll(".ce-catalog-location select option").length, 4);
let guideCount = 0;
for (const [area, expected] of [["house", 24], ["clothing", 20], ["meal", 21], ["explore", 25]] as const) {
  await change(node(".ce-catalog-location select"), area);
  assert.equal(node(".ce-catalog-grid").getAttribute("data-catalog-area"), area);
  assert.equal(tiles().length, expected);
  guideCount += expected;
}
assert.equal(guideCount + 27 + 4, 121, "The two-level navigation still reaches the complete existing catalogue");
await change(node(".ce-catalog-location select"), "house");
await click(button("Thẻ gợi ý", ".ce-catalog-areas button"));
assert.ok(node(".ce-catalog-location output").textContent?.includes("Giặt đồ"));
assert.equal(tiles().length, 4);
await click(button("Cẩm nang", ".ce-catalog-areas button"));
assert.equal(node(".ce-catalog-grid").getAttribute("data-catalog-area"), "house", "The guide location survives a content-type detour");
await change(node(".ce-catalog-location select"), "explore");
await click(button("Thư viện ứng dụng", ".ce-catalog-areas button"));
assert.equal(tiles().length, 27);
await click(filter("Đã xuất bản"));
assert.equal(tiles().length, 1);
assert.equal(tiles()[0].getAttribute("data-card"), app.id);
assert.ok(tiles()[0].textContent?.includes("Chăm đồ mỗi ngày"));
await setQuery("giat do");
assert.equal(tiles().length, 1, "Original app names remain searchable after renaming");
await click(tiles()[0]);
assert.equal(field().value, "Chăm đồ mỗi ngày");
await change(field(), "Tên mới đã lưu");
await setQuery("");
await click(filter("Nội dung gốc"));
assert.equal(tiles().length, 26);
assert.equal(field().value, "Tên mới đã lưu", "Filtering never resets the active editor");
await click(tiles()[0]);
assert.ok(node(".ce-switch").textContent?.includes("thay đổi chưa lưu"));
await click(button("Ở lại", ".ce-switch button"));
assert.equal(field().value, "Tên mới đã lưu");
const before = reads;
await React.act(async () => node(".ce-fields").closest("form")!.dispatchEvent(new window.Event("submit", { bubbles: true, cancelable: true })));
assert.equal(writes, 1);
assert.ok(reads > before, "Saving a real editor draft refreshes the catalogue");
await click(filter("Nháp có thay đổi"));
assert.equal(tiles().length, 1);
assert.ok(tiles()[0].textContent?.includes("Tên mới đã lưu"));
await setQuery("ten moi");
assert.equal(tiles().length, 1, "A saved draft name is searchable without accents");
await setQuery("cham do");
assert.equal(tiles().length, 1, "The current published title remains searchable too");
await setQuery("");
mode = "offline";
await click(node(".ce-catalog-refresh"));
assert.ok(node(".ce-catalog-sync [role=alert]").textContent?.includes("Chưa tải"));
assert.equal(scope().querySelectorAll(".ce-catalog-state").length, 0, "A failed refresh never marks cached cards as untouched");
assert.ok([...scope().querySelectorAll(".ce-catalog-statuses button")].every(item => item.hasAttribute("disabled")));
assert.equal(tiles().length, 27);
assert.equal(field().value, "Tên mới đã lưu", "Reading failure does not discard the editor");
mode = "bad";
await click(node(".ce-catalog-refresh"));
assert.ok(node(".ce-catalog-sync [role=alert]").textContent?.includes("chưa hợp lệ"));
mode = "ready";
await click(node(".ce-catalog-refresh"));
assert.equal(tiles().length, 1);
const visibleReads = reads;
await React.act(async () => document.dispatchEvent(new window.Event("visibilitychange")));
assert.equal(reads, visibleReads + 1);
mode = "denied";
await click(node(".ce-catalog-refresh"));
assert.equal(scope().querySelector(".ce-fields"), null, "Expired authorization hides the private editor immediately");
assert.equal(scope().querySelector(".ce-catalog"), null);
assert.ok(node(".ce-entry a").getAttribute("href")?.startsWith("/signin-with-chatgpt?return_to="));
mode = "offline";
await React.act(async () => document.dispatchEvent(new window.Event("visibilitychange")));
assert.equal(scope().querySelector(".ce-fields"), null, "A failed background refresh cannot reopen an authorization-locked editor");
mode = "ready";
await React.act(async () => document.dispatchEvent(new window.Event("visibilitychange")));
assert.equal(field().value, "Tên mới đã lưu", "Only a successful authorized read unlocks the retained editor");
mode = "ready";
await React.act(async () => root.render(<EditorialStudio key="new-authorized-page"/>));
await click(button("Thư viện ứng dụng", ".ce-catalog-areas button"));
mode = "hold";
await click(node(".ce-catalog-refresh"));
assert.equal(held.length, 1);
assert.ok(node(".ce-catalog-sync").textContent?.includes("Đang tải"));
await click(button("Cẩm nang", ".ce-catalog-areas button"));
assert.equal(node(".ce-catalog-grid").getAttribute("data-catalog-area"), "explore");
assert.equal(tiles().length, 25);
assert.equal(held[0].signal?.aborted, true);
await React.act(async () => held[0].resolve(Response.json(index("apps"))));
assert.equal(tiles().length, 25, "A late response from another area cannot replace the active catalogue");
await click(button("Thư viện ứng dụng", ".ce-catalog-areas button"));
assert.equal(held.length, 2);
await React.act(async () => root.unmount());
assert.equal(held[1].signal?.aborted, true);
held[1].resolve(Response.json(index("apps")));
console.log("PASS: real editor + catalogue preserve unsaved fields, save/switch guard, filters, renamed titles, refresh, failure recovery and out-of-order reads; no public requests.");
