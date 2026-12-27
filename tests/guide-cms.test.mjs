import test from "node:test";
import assert from "node:assert/strict";
import {DatabaseSync} from "node:sqlite";
import {readFileSync,readdirSync} from "node:fs";
import {createHmac} from "node:crypto";
import {Miniflare} from "miniflare";
import {build} from "esbuild";
import {CMS_ADMIN,CMS_READ,CMS_PUSH,blankCmsGuide,parseCmsGuide,parseCmsChannel,mergeCmsChannel,cmsPublishIssues,cmsImagePath,cmsStepKey} from "../lib/guide-cms.ts";
import {CMS_GUIDE_SEEDS} from "../content/guide-cms-seeds.generated.ts";
import {cmsGuideCollection,cmsProject,cmsListed,newHouseGuide,newMealGuide,newClothingGuide,newExploreGuide} from "../lib/cms-guide-presentation.ts";
import {handleGuideCmsRequest} from "../server/guide-cms-service.ts";
import {sealEditorialMfa} from "../server/editorial-mfa.ts";
import {isNativeEditorialRead} from "../lib/editorial-client.ts";
import {makeNativeMedia} from "../server/native-editorial-contract.ts";
import {firebaseSubject,firebaseTestEnv,signedIn} from "./firebase-identity-fixture.mjs";
const origin="https://cms.test",owner="editor@example.test",subject=firebaseSubject("owner-subject"),start=Date.parse("2026-11-11T10:00:00Z"),key="12".repeat(32),secret=new TextEncoder().encode("12345678901234567890");
const png=Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jYPcAAAAASUVORK5CYII=","base64");
const code=now=>{const b=Buffer.alloc(8);b.writeBigUInt64BE(BigInt(Math.floor(now/30000)));const mac=createHmac("sha1",secret).update(b).digest();return String((mac.readUInt32BE(mac[19]&15)&0x7fffffff)%1000000).padStart(6,"0");};
function harness(){
 const sql=new DatabaseSync(":memory:");for(const f of readdirSync(new URL("../drizzle/",import.meta.url)).filter(f=>f.endsWith(".sql")).sort())sql.exec(readFileSync(new URL("../drizzle/"+f,import.meta.url),"utf8"));
 const env={...firebaseTestEnv,ADMIN_GOOGLE_EMAIL:owner,TTL_CONTENT_MFA_KEY:key,DB:{prepare(q){let args=[];return {bind(...v){args=v;return this;},async first(){return sql.prepare(q).get(...args)??null;},async all(){return {results:sql.prepare(q).all(...args),meta:{}};},async run(){return {meta:sql.prepare(q).run(...args)};}};},async batch(statements){sql.exec("BEGIN");try{const out=[];for(const s of statements)out.push(await s.run());sql.exec("COMMIT");return out;}catch(e){sql.exec("ROLLBACK");throw e;}}}};
 const call=(path,{body,role="owner",now=start,headers={}}={})=>handleGuideCmsRequest(new Request(origin+path,{method:body===undefined?"GET":"POST",headers:{Origin:origin,"X-TTL-Editorial":"1",...(body===undefined?{}:{"Content-Type":"application/json"}),...(role==="guest"?{}:role==="owner"?signedIn(owner,"owner-subject"):signedIn("other@example.test","other")),...headers},body:body===undefined?undefined:JSON.stringify(body)}),env,now);
 return {sql,call,async mfa(){sql.prepare("INSERT INTO editorial_authenticators(subject,sealed_secret,setup_until,enabled_at) VALUES(?,?,?,?)").run(subject,await sealEditorialMfa(secret,key,subject),start,start);}};
}
const uuid="1499d333-1db2-4bd2-aa98-d34aa92f3acf";
const ready=d=>({...d,description:"Mô tả rõ ràng",steps:[{id:"one",text:"Nội dung bước thứ nhất"}],sources:[{title:"Bản biên soạn đã kiểm tra",url:"https://example.test/source",note:""}],reviewedAt:"2026-11-10"});
test("121 bundled guide bodies round-trip; invalid URLs, duplicates and invented IDs do not",()=>{
 assert.equal(CMS_GUIDE_SEEDS.length,121);for(const d of CMS_GUIDE_SEEDS)assert.deepEqual(parseCmsGuide(d),d);
 const d=ready(CMS_GUIDE_SEEDS[0]);assert.deepEqual(cmsPublishIssues(d,"2026-11-11"),[]);assert.ok(cmsPublishIssues({...d,reviewedAt:"2027-01-01"},"2026-11-11").length);
 for(const patch of [{id:"house:../../private"},{reviewedAt:"2026-02-30"},{steps:[{id:"one",text:"x"},{id:"one",text:"y"}]},{sources:[{title:"x",url:"javascript:alert(1)",note:""}]}])assert.equal(parseCmsGuide({...d,...patch}),null);
 assert.notEqual(cmsStepKey("one","old"),cmsStepKey("one","new"));assert.equal(parseCmsGuide({...d,privateNote:"secret"}).privateNote,undefined);
});
test("owner-only drafts, CAS, MFA publication, hide, withdraw and restore retain stable IDs",async t=>{
 const h=harness();t.after(()=>h.sql.close());await h.mfa();const seed=CMS_GUIDE_SEEDS.find(d=>d.area==="house"),path=CMS_ADMIN+"/house/"+seed.id.split(":")[1],read=()=>h.call(CMS_READ+"/house",{role:"guest"}).then(r=>r.json());
 assert.equal((await h.call(CMS_ADMIN+"/house",{role:"guest"})).status,401);assert.equal((await h.call(path,{role:"viewer"})).status,403);
 const document=ready({...seed,title:"Tiêu đề nháp riêng tư"});
 assert.equal((await h.call(path+"/draft",{body:{document,expectedDraftRevision:0},headers:{Origin:"https://elsewhere.test"}})).status,403);
 assert.equal((await h.call(path+"/draft",{body:{document,expectedDraftRevision:0}})).status,200);
 assert.equal((await h.call(path+"/draft",{body:{document,expectedDraftRevision:0}})).status,409);
 assert.deepEqual((await read()).records,[]);
 const pub={expectedLiveRevision:0,expectedDraftRevision:1,code:code(start)};
 assert.equal((await h.call(path+"/publish",{body:pub})).status,400);
 const validCodes=new Set([-30000,0,30000].map(delta=>code(start+delta)));
 const wrongCode=["000000","111111","222222","333333"].find(value=>!validCodes.has(value));
 const rejected=await h.call(path+"/publish",{body:{...pub,code:wrongCode,reviewConfirmed:true}});
 assert.equal(rejected.status,403);
 assert.equal((await rejected.json()).reason,"otp-invalid");
 assert.equal((await h.call(path+"/publish",{body:{...pub,reviewConfirmed:true}})).status,200);
 const live=await read();assert.ok(parseCmsChannel("house",live));assert.equal(live.records[0].document.title,document.title);assert.ok(!JSON.stringify(live).includes(owner));
 const action=(op,revision,extra={})=>h.call(path+"/"+op,{now:start+30000*revision,body:{expectedLiveRevision:revision,code:code(start+30000*revision),...extra}});
 assert.equal((await action("hide",1)).status,200);const hidden=await read();assert.equal(hidden.records[0].visibility,"hidden");assert.ok(hidden.records[0].document);
 assert.equal((await action("withdraw",2)).status,200);const removed=await read();assert.equal(removed.records[0].document,null);assert.ok(!JSON.stringify(removed).includes(document.steps[0].text));assert.equal(mergeCmsChannel(mergeCmsChannel(live,removed),live).records[0].document,null);
 assert.equal((await action("restore",3,{targetRevision:1})).status,200);const state=await (await h.call(path)).json();assert.equal(state.live.revision,4);assert.equal(state.history[0].restoredFrom,1);assert.equal(state.draft.revision,1);assert.equal(state.live.document.id,seed.id);
 assert.equal((await action("hide",1)).status,409);
});
test("new guides are private; selected area and image IDs are checked",async t=>{
 const h=harness();t.after(()=>h.sql.close());const response=await h.call(CMS_ADMIN+"/meal/new",{body:{title:"Bài mới",category:"Công thức"}});assert.equal(response.status,201);const s=await response.json();assert.match(s.id,/^meal:cms_/);assert.equal(s.draft.revision,1);
 assert.equal((await (await h.call(CMS_READ+"/meal",{role:"guest"})).json()).records.length,0);const path=CMS_ADMIN+"/meal/"+s.id.split(":")[1];
 assert.equal((await h.call(CMS_ADMIN+"/meal/cms_"+uuid)).status,404);assert.equal((await h.call(path+"/draft",{body:{document:{...s.draft.document,imageId:uuid},expectedDraftRevision:1}})).status,400);
 assert.equal((await h.call(path+"/draft",{body:{document:ready(s.draft.document),expectedDraftRevision:1}})).status,200);
 assert.equal((await h.call(path+"/draft",{body:{document:ready(s.draft.document),expectedDraftRevision:1}})).status,409);
});
test("all four readers append new guides and remove hidden or withdrawn listings",()=>{
 for(const [area,factory] of [["house",newHouseGuide],["clothing",newClothingGuide],["meal",newMealGuide],["explore",newExploreGuide]]){
  const d=ready(blankCmsGuide(area,area+":cms_"+uuid,"Bài mới","Cẩm nang")),r={kind:"guide",id:d.id,area,document:d,visibility:"visible",revision:1,publishedAt:start},all=cmsGuideCollection(area,[],{schemaVersion:2,area,records:[r]},factory);
  assert.equal(all.length,1);assert.equal(all[0].cmsDocument.id,d.id);assert.ok(cmsListed(all[0]));assert.equal(cmsListed(cmsProject(all[0],{...r,visibility:"hidden"})),false);
  assert.equal(cmsProject(all[0],{...r,visibility:"withdrawn",document:null}).cmsDocument,undefined);
 }
});
test("v2 feed verifies authority, publishes monotonically and retires withdrawn images",{timeout:25000},async t=>{
 const b=await build({stdin:{resolveDir:process.cwd(),contents:'import {handleCmsFeed} from "./server/guide-cms-feed.ts";export default {fetch:handleCmsFeed};'},bundle:true,format:"esm",platform:"browser",write:false});
 const mf=new Miniflare({modules:true,script:b.outputFiles[0].text,compatibilityDate:"2025-10-01",r2Buckets:["BUCKET"],bindings:{TTL_NATIVE_EDITORIAL_WRITE_KEY:key}});t.after(()=>mf.dispose());
 const get=(path,o)=>mf.dispatchFetch(origin+path,o),push=(record,image=null,auth=key)=>get(CMS_PUSH,{method:"POST",headers:{"Content-Type":"application/json",Authorization:"Bearer "+auth},body:JSON.stringify({record,image})});
 const d=ready({...CMS_GUIDE_SEEDS[0],imageId:uuid}),r={kind:"guide",id:d.id,area:d.area,document:d,visibility:"visible",revision:1,publishedAt:start},image=makeNativeMedia(png,"image/png"),path=CMS_READ+"/"+d.area,photo=cmsImagePath(d.area,d.id,uuid);
 assert.equal((await push(r,image,"")).status,401);assert.equal((await push(r)).status,400);assert.equal((await push({...r,actor:owner},image)).status,201);assert.equal((await push(r,image)).status,200);
 assert.equal((await push({...r,document:{...d,title:"Khác"}},image)).status,409);
 const read=await get(path,{headers:{Origin:"https://localhost"}});assert.equal(read.headers.get("Access-Control-Allow-Origin"),"https://localhost");assert.ok(!JSON.stringify(await read.json()).includes(owner));assert.equal((await get(photo)).status,200);
 assert.equal((await push({...r,visibility:"withdrawn",document:null,revision:2})).status,201);assert.equal((await get(photo)).status,404);assert.equal((await push(r,image)).status,409);assert.equal((await (await get(path)).json()).records[0].document,null);
 assert.equal((await get(CMS_ADMIN+"/house")).status,404);assert.equal(isNativeEditorialRead(new URL(origin+path),"GET",origin),true);assert.equal(isNativeEditorialRead(new URL(origin+photo),"GET",origin),true);assert.equal(isNativeEditorialRead(new URL(origin+CMS_ADMIN+"/house"),"GET",origin),false);assert.equal(isNativeEditorialRead(new URL(origin+path+"?draft=1"),"GET",origin),false);assert.equal(isNativeEditorialRead(new URL(origin+path),"POST",origin),false);
});
