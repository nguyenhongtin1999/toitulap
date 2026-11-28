import { test, mock } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";
import { CMS_GUIDE_SEEDS } from "../content/guide-cms-seeds.generated.ts";
import { editorialCardsFor } from "../lib/editorial-directory.ts";
import { EDITORIAL_OVERVIEW_PATH, OVERVIEW_AREAS, filterOverview, parseEditorialOverview } from "../lib/editorial-overview.ts";
import { CMS_READ, blankCmsGuide, cmsReviewDay } from "../lib/guide-cms.ts";
import { DEFAULT_LAUNDRY_EDITORIAL, LAUNDRY_EDITORIAL_PATH } from "../lib/laundry-editorial.ts";
import { handleEditorialOverview } from "../server/editorial-overview.ts";
import { firebaseSubject, firebaseTestEnv, mockNetwork, signedIn } from "./firebase-identity-fixture.mjs";

const owner = "editor@example.test", now = Date.parse("2026-11-15T18:00:00.000Z"), feed = "https://native.example.test";
const secret = "d".repeat(64), subject = firebaseSubject("dashboard-fixture");
function harness() {
  const sql = new DatabaseSync(":memory:");
  for (const file of readdirSync(new URL("../drizzle/", import.meta.url)).filter(name=>name.endsWith(".sql")).sort()) {
    sql.exec(readFileSync(new URL("../drizzle/"+file, import.meta.url), "utf8"));
  }
  const env = {
    ...firebaseTestEnv, ADMIN_GOOGLE_EMAIL: owner, TTL_NATIVE_EDITORIAL_ORIGIN: feed, TTL_NATIVE_EDITORIAL_WRITE_KEY: secret,
    DB: { prepare(query) {
      let args = []; return { bind(...v) { args = v; return this; }, async all() { return { results: sql.prepare(query).all(...args) }; } };
    } },
  };
  const putDraft = (key, entry) => sql.prepare("INSERT INTO editorial_drafts (content_key,revision,entry_json,updated_at) VALUES (?,1,?,?)").run(key, JSON.stringify(entry), now);
  const putRelease = (key, entry, rev, action="publish") => sql.prepare("INSERT INTO editorial_releases (content_key,revision,entry_json,action,published_at,actor) VALUES (?,?,?,?,?,?)")
    .run(key, rev, JSON.stringify(entry), action, now-3000, owner);
  const read = (query="", role="owner", method="GET", e=env) => handleEditorialOverview(new Request("https://ttl.example.test"+EDITORIAL_OVERVIEW_PATH+query, {
    method, headers: role === "guest" ? {} : role === "owner" ? signedIn(owner, "dashboard-fixture") : signedIn("visitor@example.test", "visitor"),
  }), e, now);
  return { sql, env, putDraft, putRelease, read };
}
const titled=(area,index=0)=>CMS_GUIDE_SEEDS.filter(d=>d.area===area)[index];

test("owner summary covers all areas and marks actionable drafts without exposing full draft, actor or secrets", async t => {
  const h = harness(); t.after(()=>h.sql.close());
  const network = mockNetwork(async () => { throw new Error("Overview should not check channels without a request"); });
  t.after(()=>network.mock.restore());
  assert.equal((await h.read("?native=1","guest")).status,401);
  assert.equal((await h.read("?native=1","viewer")).status,403);
  assert.equal((await h.read("", "owner","POST")).status,405);
  assert.equal((await h.read("?native=1&origin=https://other.example.test")).status,400);
  const [app] = editorialCardsFor("apps"), guide = titled("explore"), edited = titled("explore",1), same = titled("meal");
  const legacy = editorialCardsFor("clothing")[0];
  const custom = blankCmsGuide("house","house:cms_1499d333-1db2-4bd2-aa98-d34aa92f3acf","Bài nhà mới","Bếp nhỏ");
  const ok = {...edited, reviewedAt:"2026-11-16"};
  h.sql.prepare("INSERT INTO cms_guide_items(id,area,title,category,created_at) VALUES (?,?,?,?,?)").run(custom.id,custom.area,custom.title,custom.category,now);
  h.putDraft("cms-guide:"+custom.id,custom);
  h.putDraft(app.key,{...app.bundled.entry,label:"Ghi chép đổi tên"});
  h.putDraft("cms-guide:"+guide.id,{...guide,title:"Cẩm nang đang soạn",description:"PRIVATE_BODY_FIXTURE",sources:[]});
  h.putDraft("cms-guide:"+ok.id,ok);
  h.putDraft("cms-guide:"+same.id,same);
  h.putRelease("cms-guide:"+same.id,{document:same,visibility:"visible"},1);
  h.putRelease(legacy.key,{...legacy.bundled.entry,label:"Thẻ web đã cập nhật"},2);
  const response = await h.read(), data = await response.json();
  assert.equal(response.status,200); assert.match(response.headers.get("Cache-Control"),/private/);
  assert.ok(parseEditorialOverview(data)); assert.equal(data.items.length,123); assert.equal(data.channelsChecked,false);
  assert.equal(network.mock.callCount(),0);
  for (const sensitive of ["PRIVATE_BODY_FIXTURE",owner,secret,subject]) assert.ok(!JSON.stringify(data).includes(sensitive));
  assert.ok(data.items.every(item=>item.install.state==="unchecked"));
  const row=id=>data.items.find(i=>i.id===id);
  assert.equal(row(guide.id).draftState,"review");
  assert.equal(row(ok.id).draftState,"pending","Vietnam's new day is already valid");
  assert.equal(cmsReviewDay(now),"2026-11-16");
  assert.equal(row(same.id).draftState,"same");
  assert.equal(row(custom.id).webState,"unpublished");
  assert.equal(row(legacy.id).legacyWebRevision,2);
  assert.equal(row(legacy.id).webState,"card-only");
  assert.equal(filterOverview(data.items,"cam nang dang soan","all","draft")[0].id,guide.id);
  assert.equal(filterOverview(data.items,"bai nha moi","house","review")[0].id,custom.id);
  assert.equal(filterOverview(data.items,"","all","delivery").length,0);
});

test("delivery reconciliation distinguishes actual lag, content mismatch, ahead, and unreadable channels", async t => {
  const h=harness();t.after(()=>h.sql.close());
  const rescue=editorialCardsFor("laundry").find(card=>card.native), [app,nextApp]=editorialCardsFor("apps");
  const withdrawn=titled("explore"), different=titled("meal"), aligned=titled("clothing"), unread=titled("house");
  const cardEntry={...app.bundled.entry,label:"Bản đã lên web"};
  h.putRelease(app.key,cardEntry,2);h.putRelease(rescue.key,{...rescue.bundled.entry,label:"Hiển thị Giặt đồ"},1);
  h.putRelease("cms-guide:"+withdrawn.id,{document:withdrawn,visibility:"withdrawn"},3,"withdraw");
  for(const doc of [different,aligned,unread])h.putRelease("cms-guide:"+doc.id,{document:doc,visibility:"visible"},1);
  const guide=(document,revision=1)=>({kind:"guide",id:document.id,area:document.area,document,revision,visibility:"visible",publishedAt:now-3000});
  const card=(c,entry,revision=2)=>({kind:"card",id:c.id,area:c.area,revision,publishedAt:now-3000,snapshot:{schemaVersion:1,revision,entry}});
  const sets={explore:[guide(withdrawn,2)],meal:[guide({...different,title:"Nội dung khác"})],clothing:[guide(aligned)],apps:[card(app,cardEntry),card(nextApp,nextApp.bundled.entry,4)]};
  const paths=new Set();
  const network=mockNetwork(async(input,options)=>{
    const url=new URL(input); paths.add(url.pathname);
    assert.equal(url.origin,feed);assert.equal(options.credentials,"omit");
    assert.notEqual(options.method,"POST");assert.equal(options.body,undefined);assert.ok(!new Headers(options.headers).has("Authorization"));
    if(url.pathname===LAUNDRY_EDITORIAL_PATH)return Response.json(DEFAULT_LAUNDRY_EDITORIAL);
    const area=url.pathname.slice(CMS_READ.length+1);
    if(area==="house")return new Response("Busy",{status:503});
    return Response.json({schemaVersion:2,area,records:sets[area]??[]});
  });
  t.after(()=>network.mock.restore());
  const data=await (await h.read("?native=1")).json();
  assert.ok(parseEditorialOverview(data));assert.equal(data.channelsChecked,true);
  assert.deepEqual(paths,new Set([...OVERVIEW_AREAS.map(a=>CMS_READ+"/"+a),LAUNDRY_EDITORIAL_PATH]));
  const row=id=>data.items.find(r=>r.id===id);
  assert.equal(row(rescue.id).install.state,"pending");
  assert.equal(row(app.id).install.state,"synced");
  assert.equal(row(nextApp.id).install.state,"ahead");
  assert.equal(row(aligned.id).install.state,"synced");
  assert.equal(row(different.id).install.state,"different");
  assert.deepEqual(row(unread.id).install,{state:"unavailable",revision:null});
  assert.deepEqual(row(withdrawn.id).install,{state:"pending",revision:2});
  assert.equal(filterOverview(data.items,"","all","delivery")[0].id,withdrawn.id);
  assert.equal(filterOverview(data.items,"","all","mismatch").length,2);
  const missing = await (await h.read("?native=1","owner","GET",{...h.env,TTL_NATIVE_EDITORIAL_WRITE_KEY:undefined})).json();
  assert.ok(missing.items.every(row=>row.install.state==="unconfigured"));
  assert.equal(network.mock.callCount(),7);
});
