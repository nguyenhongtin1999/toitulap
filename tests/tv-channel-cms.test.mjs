import test from "node:test";
import assert from "node:assert/strict";
import {DatabaseSync} from "node:sqlite";
import {readFileSync,readdirSync} from "node:fs";
import {TV_CMS_ADMIN,TV_CMS_IDS,TV_CMS_TEMPLATES,parseTvCmsDoc,tvCmsIssues,tvCmsKey,tvTeamShort} from "../lib/tv-channel-cms.ts";
import {tvCmsPreview} from "../lib/tv-channel-preview.ts";
import {handleTvChannelCms} from "../server/tv-channel-cms.ts";
import {firebaseTestEnv,signedIn} from "./firebase-identity-fixture.mjs";

const origin="https://cms.test",owner="editor@example.test",start=Date.parse("2026-12-19T15:00:00Z");
const src=path=>readFileSync(new URL("../"+path,import.meta.url),"utf8");
function harness(){
  const sql=new DatabaseSync(":memory:");
  for(const f of readdirSync(new URL("../drizzle/",import.meta.url)).filter(f=>f.endsWith(".sql")).sort())sql.exec(readFileSync(new URL("../drizzle/"+f,import.meta.url),"utf8"));
  const env={...firebaseTestEnv,ADMIN_GOOGLE_EMAIL:owner,DB:{prepare(q){let args=[];return {bind(...v){args=v;return this;},async first(){return sql.prepare(q).get(...args)??null;},
    async all(){return {results:sql.prepare(q).all(...args),meta:{}};},async run(){return {meta:sql.prepare(q).run(...args)};}};}}};
  const call=(path,{body,role="owner",now=start,headers={}}={})=>handleTvChannelCms(new Request(origin+path,{method:body===undefined?"GET":"POST",
    headers:{Origin:origin,"X-TTL-Editorial":"1",...(body===undefined?{}:{"Content-Type":"application/json"}),...(role==="guest"?{}:role==="owner"?signedIn(owner,"owner-subject"):signedIn("other@example.test","other")),...headers},
    body:body===undefined?undefined:JSON.stringify(body)}),env,now);
  return {sql,call};
}
const template=id=>TV_CMS_TEMPLATES.find(t=>t.id===id);
const withValues=(id,values)=>({...template(id).defaults,values:{...template(id).defaults.values,...values}});

test("Sáu kênh lưu ở trang quản trị: mẫu gốc hợp lệ, trường lạ và giá trị sai bị từ chối, có lời nhắc rõ ràng",()=>{
  assert.deepEqual(TV_CMS_IDS,["air","football","gold","laundry","year","payday"]);
  assert.deepEqual(TV_CMS_TEMPLATES.map(t=>t.name),["Không khí và tia UV","Lịch thi đấu đội tuyển","Giá vàng và tỷ giá","Phơi đồ hôm nay","Năm cũ sắp qua","Ngày nhận lương"]);
  for(const t of TV_CMS_TEMPLATES){assert.deepEqual(parseTvCmsDoc(t.id,t.defaults),t.defaults,t.id);assert.deepEqual(tvCmsIssues(t.id,t.defaults),[],t.id);}
  assert.equal(parseTvCmsDoc("air",withValues("air",{aqi:"501"})),null);
  assert.equal(parseTvCmsDoc("air",withValues("air",{aqi:"12.5"})),null);
  assert.equal(parseTvCmsDoc("air",{...template("air").defaults,values:{...template("air").defaults.values,secret:"x"}}),null);
  assert.equal(parseTvCmsDoc("air",{...template("air").defaults,tag:"Một cái tên rất dài quá mức"}),null);
  assert.equal(parseTvCmsDoc("air",{...template("air").defaults,tag:"Không\u202ekhí"}),null);
  assert.equal(parseTvCmsDoc("football",withValues("football",{date:"2027-02-30"})),null);
  assert.equal(parseTvCmsDoc("football",withValues("football",{time:"25:00"})),null);
  assert.equal(parseTvCmsDoc("football",withValues("football",{homeFlag:"xx"})),null);
  assert.equal(parseTvCmsDoc("laundry",withValues("laundry",{dryBefore:"15",takeInBefore:"15"})),null);
  assert.equal(parseTvCmsDoc("gold",withValues("gold",{sjcBuy:"157",sjcSell:"156.4"})),null);
  assert.equal(parseTvCmsDoc("gold",withValues("gold",{sjcSell:"156.40"})).values.sjcSell,"156.4");
  assert.equal(parseTvCmsDoc("year",withValues("year",{prompts:Array.from({length:8},(_,n)=>"Câu "+n).join("\n")})),null);
  assert.equal(parseTvCmsDoc("year",withValues("year",{prompts:"Câu một\n\n  Câu hai  \n"})).values.prompts,"Câu một\nCâu hai");
  assert.deepEqual(tvCmsIssues("air",withValues("air",{aqi:"900"})),["Chỉ số AQI: nhập số từ 0 đến 500."]);
  assert.deepEqual(tvCmsIssues("laundry",withValues("laundry",{dryBefore:"16",takeInBefore:"15"})),["Giờ nhắc cất đồ phải muộn hơn giờ nhắc phơi."]);
  assert.equal(tvTeamShort("Việt Nam","vn"),"Việt Nam");
  assert.equal(tvTeamShort("Hàn Quốc nhé","kr"),"KOR");
  assert.equal(tvCmsKey("gold"),"tv-channel:gold");
});

test("Xem trước dùng đúng chương trình của từng kênh và số liệu đang chỉnh",()=>{
  const today="2026-12-19";
  const kinds=TV_CMS_TEMPLATES.map(t=>tvCmsPreview(t.id,t.defaults,today).show.kind);
  assert.deepEqual(kinds,["air","football","gold","laundry","year","payday"]);
  const air=tvCmsPreview("air",withValues("air",{aqi:"45",advice:""}),today).show;
  assert.equal(air.level,"Tốt");assert.deepEqual(air.advice,{long:"Không khí trong lành",short:"Trong lành"});
  const match=tvCmsPreview("football",withValues("football",{time:"18:30"}),today).show;
  assert.equal(match.days,22);assert.equal(match.small,"10/1 lúc 18:30");
  const gold=tvCmsPreview("gold",template("gold").defaults,today).show;
  assert.deepEqual(gold.rows,[{name:"SJC",buy:"154,4",sell:"156,4"},{name:"USD",buy:"26.095",sell:"26.405"}]);
  const laundry=tvCmsPreview("laundry",withValues("laundry",{dryBefore:"9",sky:"sun"}),today).show;
  assert.equal(laundry.line,"Cất đồ trước 17 giờ");
  assert.equal(tvCmsPreview("laundry",withValues("laundry",{sky:"rain"}),today).show.headline,"Đang mưa");
  const year=tvCmsPreview("year",template("year").defaults,today).show;
  assert.deepEqual([year.days,year.day,year.month,year.weekday],[12,19,12,"Thứ Bảy"]);
  assert.equal(tvCmsPreview("year",template("year").defaults,"2027-03-02").show.day,1);
  const pay=tvCmsPreview("payday",template("payday").defaults,today).show;
  assert.deepEqual([pay.days,pay.small],[12,"Tiêu 185.000 đ/ngày"]);
  assert.match(tvCmsPreview("gold",template("gold").defaults,today).label,/^Xem trước kênh Giá vàng và tỷ giá\./);
});

test("Kho nháp Kênh tivi: chỉ người quản trị, chống gửi chéo trang, lưu theo phiên bản và không đụng nội dung khác",async t=>{
  const h=harness();t.after(()=>h.sql.close());
  h.sql.prepare("INSERT INTO editorial_drafts(content_key,revision,entry_json,updated_at) VALUES(?,?,?,?)").run("cms-guide:house:x",3,"{}",start);
  assert.equal((await h.call(TV_CMS_ADMIN,{role:"guest"})).status,401);
  assert.equal((await h.call(TV_CMS_ADMIN,{role:"viewer"})).status,403);
  const list=await (await h.call(TV_CMS_ADMIN)).json();
  assert.deepEqual(list.items.map(i=>[i.id,i.draft]),TV_CMS_IDS.map(id=>[id,null]));
  const document=withValues("gold",{sjcBuy:"155",sjcSell:"157.2"}),path=TV_CMS_ADMIN+"/gold/draft";
  assert.equal((await h.call(path,{body:{document,expectedDraftRevision:0},headers:{Origin:"https://elsewhere.test"}})).status,403);
  assert.equal((await h.call(path,{body:{document,expectedDraftRevision:0},headers:{"X-TTL-Editorial":"0"}})).status,403);
  assert.equal((await h.call(path,{body:{document,expectedDraftRevision:0},role:"viewer"})).status,403);
  assert.equal((await h.call(path,{body:{document:{...document,values:{...document.values,usdSell:"abc"}},expectedDraftRevision:0}})).status,400);
  const first=await h.call(path,{body:{document,expectedDraftRevision:0}});
  assert.equal(first.status,200);
  assert.deepEqual((await first.json()).draft,{revision:1,document,updatedAt:start});
  assert.equal((await h.call(path,{body:{document,expectedDraftRevision:0}})).status,409);
  const second=await h.call(path,{body:{document:{...document,note:"Đã kiểm tra với SJC"},expectedDraftRevision:1},now:start+1000});
  assert.equal((await second.json()).draft.revision,2);
  assert.equal((await h.call(path,{body:{document,expectedDraftRevision:1}})).status,409);
  assert.equal((await (await h.call(TV_CMS_ADMIN+"/gold")).json()).draft.document.note,"Đã kiểm tra với SJC");
  assert.equal((await h.call(TV_CMS_ADMIN+"/fuel/draft",{body:{document,expectedDraftRevision:0}})).status,404);
  assert.equal((await h.call(TV_CMS_ADMIN+"/gold/publish",{body:{document,expectedDraftRevision:2}})).status,404);
  assert.equal((await h.call(TV_CMS_ADMIN+"/gold/draft")).status,405);
  const again=await (await h.call(TV_CMS_ADMIN)).json();
  assert.equal(again.items.find(i=>i.id==="gold").draft.revision,2);
  assert.deepEqual(h.sql.prepare("SELECT content_key,revision FROM editorial_drafts ORDER BY content_key").all().map(r=>[r.content_key,r.revision]),[["cms-guide:house:x",3],["tv-channel:gold",2]]);
});

test("Trang Quản trị nội dung có thẻ Kênh tivi; máy chủ chuyển đúng đường dẫn; tivi trong app không còn kênh mẫu",()=>{
  const worker=src("worker/index.ts"),workspace=src("components/editorial-workspace.tsx"),desk=src("components/tv-channel-desk.tsx"),channels=src("components/quick-tv-channels.ts");
  assert.match(worker,/if\(url\.pathname===TV_CMS_ADMIN\|\|url\.pathname\.startsWith\(TV_CMS_ADMIN\+"\/"\)\)return handleTvChannelCms\(request,env\);/);
  assert.match(workspace,/<button type="button" aria-pressed=\{current === "tv"\} onClick=\{\(\) => choose\("tv"\)\}><Tv size=\{17\}\/> Kênh tivi<\/button>/);
  assert.match(workspace,/<TvChannelDesk navigation=\{tabs\("tv"\)\} reportEditGuard=\{report\}\/>/);
  assert.match(desk,/<TvPreview info=\{info\}\/>/);
  assert.match(desk,/reportEditGuard\?\.\("tv", \{ dirty: changed && !locked/);
  assert.match(desk,/"X-TTL-Editorial": "1"/);
  assert.doesNotMatch(desk+src("lib/tv-channel-cms.ts")+src("server/tv-channel-cms.ts"),/@gmail\.com|firebaseapp\.com|AIza/);
  for(const id of TV_CMS_IDS)assert.doesNotMatch(channels,new RegExp("id:'"+id+"'"));
});
