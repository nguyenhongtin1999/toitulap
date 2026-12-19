import test from "node:test";
import assert from "node:assert/strict";
import {DatabaseSync} from "node:sqlite";
import {readFileSync,readdirSync} from "node:fs";
import {createHmac} from "node:crypto";
import {TV_CMS_ADMIN,TV_CMS_IDS,TV_CMS_READ,TV_CMS_TEMPLATES,parseTvCmsDoc,parseTvCmsFeed,tvCmsFresh,tvCmsIssues,tvCmsKey,tvCmsPublishIssues,tvTeamShort} from "../lib/tv-channel-cms.ts";
import {tvCmsLive,tvCmsPreview} from "../lib/tv-channel-preview.ts";
import {handleTvChannelCms} from "../server/tv-channel-cms.ts";
import {sealEditorialMfa} from "../server/editorial-mfa.ts";
import {firebaseSubject,firebaseTestEnv,signedIn} from "./firebase-identity-fixture.mjs";

const origin="https://cms.test",owner="editor@example.test",start=Date.parse("2026-12-19T15:00:00Z"),key="12".repeat(32),secret=new TextEncoder().encode("12345678901234567890");
const code=now=>{const b=Buffer.alloc(8);b.writeBigUInt64BE(BigInt(Math.floor(now/30000)));const mac=createHmac("sha1",secret).update(b).digest();return String((mac.readUInt32BE(mac[19]&15)&0x7fffffff)%1000000).padStart(6,"0");};
const src=path=>readFileSync(new URL("../"+path,import.meta.url),"utf8");
function harness(){
  const sql=new DatabaseSync(":memory:");
  for(const f of readdirSync(new URL("../drizzle/",import.meta.url)).filter(f=>f.endsWith(".sql")).sort())sql.exec(readFileSync(new URL("../drizzle/"+f,import.meta.url),"utf8"));
  const env={...firebaseTestEnv,ADMIN_GOOGLE_EMAIL:owner,TTL_CONTENT_MFA_KEY:key,DB:{prepare(q){let args=[];return {bind(...v){args=v;return this;},async first(){return sql.prepare(q).get(...args)??null;},
    async all(){return {results:sql.prepare(q).all(...args),meta:{}};},async run(){return {meta:sql.prepare(q).run(...args)};}};}}};
  const call=(path,{body,role="owner",now=start,headers={}}={})=>handleTvChannelCms(new Request(origin+path,{method:body===undefined?"GET":"POST",
    headers:{Origin:origin,"X-TTL-Editorial":"1",...(body===undefined?{}:{"Content-Type":"application/json"}),...(role==="guest"?{}:role==="owner"?signedIn(owner,"owner-subject"):signedIn("other@example.test","other")),...headers},
    body:body===undefined?undefined:JSON.stringify(body)}),env,now);
  return {sql,call,async mfa(){sql.prepare("INSERT INTO editorial_authenticators(subject,sealed_secret,setup_until,enabled_at) VALUES(?,?,?,?)").run(firebaseSubject("owner-subject"),await sealEditorialMfa(secret,key,firebaseSubject("owner-subject")),start,start);}};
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
  assert.deepEqual(list.items.map(i=>[i.id,i.draft,i.live,i.history]),TV_CMS_IDS.map(id=>[id,null,null,[]]));
  assert.deepEqual([list.authenticator,list.mfaReady],["setup",true]);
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
  assert.equal((await h.call(TV_CMS_ADMIN+"/gold/restore",{body:{document,expectedDraftRevision:2}})).status,404);
  assert.equal((await h.call(TV_CMS_ADMIN+"/gold/draft")).status,405);
  const again=await (await h.call(TV_CMS_ADMIN)).json();
  assert.equal(again.items.find(i=>i.id==="gold").draft.revision,2);
  assert.deepEqual(h.sql.prepare("SELECT content_key,revision FROM editorial_drafts ORDER BY content_key").all().map(r=>[r.content_key,r.revision]),[["cms-guide:house:x",3],["tv-channel:gold",2]]);
});

test("Trang Quản trị nội dung có thẻ Kênh tivi; máy chủ chuyển đúng đường dẫn; tivi trong app không còn kênh mẫu",()=>{
  const worker=src("worker/index.ts"),workspace=src("components/editorial-workspace.tsx"),desk=src("components/tv-channel-desk.tsx"),channels=src("components/quick-tv-channels.ts");
  assert.match(worker,/if\(url\.pathname===TV_CMS_ADMIN\|\|url\.pathname\.startsWith\(TV_CMS_ADMIN\+"\/"\)\|\|url\.pathname===TV_CMS_READ\)return handleTvChannelCms\(request,env\);/);
  assert.match(workspace,/<button type="button" aria-pressed=\{current === "tv"\} onClick=\{\(\) => choose\("tv"\)\}><Tv size=\{17\}\/> Kênh tivi<\/button>/);
  assert.match(workspace,/<TvChannelDesk navigation=\{tabs\("tv"\)\} reportEditGuard=\{report\}\/>/);
  assert.match(desk,/<TvPreview info=\{info\}\/>/);
  assert.match(desk,/reportEditGuard\?\.\("tv", \{ dirty: changed && !locked/);
  assert.match(desk,/"X-TTL-Editorial": "1"/);
  assert.doesNotMatch(desk+src("lib/tv-channel-cms.ts")+src("server/tv-channel-cms.ts"),/@gmail\.com|firebaseapp\.com|AIza/);
  for(const id of TV_CMS_IDS)assert.doesNotMatch(channels,new RegExp("id:'"+id+"'"));
});

test("Đưa kênh lên tivi và gỡ xuống: cần bản nháp đã lưu, nguồn và ngày số liệu, xác nhận đã kiểm tra, mã xác thực; tivi chỉ đọc kênh đang lên",async t=>{
  const h=harness();t.after(()=>h.sql.close());
  const feed=async()=>(await h.call(TV_CMS_READ,{role:"guest"})).json();
  assert.deepEqual(await feed(),{schemaVersion:1,channels:[]});
  assert.equal((await h.call(TV_CMS_READ+"?x=1",{role:"guest"})).status,405);
  const gold=withValues("gold",{date:"2026-12-19",source:"Công ty SJC, Vietcombank"}),base=TV_CMS_ADMIN+"/gold";
  const at=n=>start+30000*n,act=(op,n,body)=>h.call(base+"/"+op,{now:at(n),body:{code:code(at(n)),...body}});
  // Chưa liên kết ứng dụng xác thực, chưa có bản nháp.
  assert.equal((await act("publish",0,{expectedLiveRevision:0,expectedDraftRevision:0,reviewConfirmed:true})).status,409);
  assert.equal((await h.call(base+"/draft",{body:{document:{...gold,values:{...gold.values,source:""}},expectedDraftRevision:0}})).status,200);
  assert.equal((await act("publish",0,{expectedLiveRevision:0,expectedDraftRevision:1,reviewConfirmed:true})).status,400);
  assert.equal((await h.call(base+"/draft",{body:{document:gold,expectedDraftRevision:1}})).status,200);
  assert.equal((await act("publish",0,{expectedLiveRevision:0,expectedDraftRevision:2,reviewConfirmed:true})).status,409);
  await h.mfa();
  assert.equal((await act("publish",1,{expectedLiveRevision:0,expectedDraftRevision:2})).status,400);
  assert.equal((await act("publish",1,{expectedLiveRevision:0,expectedDraftRevision:1,reviewConfirmed:true})).status,409);
  const wrong=await h.call(base+"/publish",{now:at(1),body:{code:code(at(1))==="000000"?"111111":"000000",expectedLiveRevision:0,expectedDraftRevision:2,reviewConfirmed:true}});
  assert.equal(wrong.status,403);assert.equal((await wrong.json()).reason,"otp-invalid");
  assert.equal((await h.call(base+"/publish",{now:at(1),role:"viewer",body:{code:code(at(1)),expectedLiveRevision:0,expectedDraftRevision:2,reviewConfirmed:true}})).status,403);
  const published=await act("publish",2,{expectedLiveRevision:0,expectedDraftRevision:2,reviewConfirmed:true});
  assert.equal(published.status,200);
  const item=await published.json();
  assert.deepEqual([item.live.revision,item.live.visible,item.history.length],[1,true,1]);
  const live=await feed();
  assert.deepEqual(live.channels.map(c=>[c.id,c.revision]),[["gold",1]]);
  assert.deepEqual(live.channels[0].document,gold);
  assert.ok(!JSON.stringify(live).includes(owner));
  assert.deepEqual(parseTvCmsFeed(live).map(c=>c.id),["gold"]);
  // Bản nháp mới không đổi kênh trên tivi cho tới khi đưa lên lại; dùng lại mã cũ hay bản cũ đều bị từ chối.
  assert.equal((await h.call(base+"/draft",{body:{document:{...gold,values:{...gold.values,sjcSell:"157.2"}},expectedDraftRevision:2}})).status,200);
  assert.equal((await feed()).channels[0].document.values.sjcSell,"156.4");
  const reused=await act("publish",2,{expectedLiveRevision:1,expectedDraftRevision:3,reviewConfirmed:true});
  assert.equal(reused.status,403);assert.equal((await reused.json()).reason,"otp-invalid");
  assert.equal((await act("publish",3,{expectedLiveRevision:0,expectedDraftRevision:3,reviewConfirmed:true})).status,409);
  assert.equal((await act("publish",4,{expectedLiveRevision:1,expectedDraftRevision:3,reviewConfirmed:true})).status,200);
  assert.equal((await feed()).channels[0].document.values.sjcSell,"157.2");
  // Gỡ khỏi tivi: tivi không còn kênh, bản nháp vẫn còn; gỡ lần nữa thì báo kênh không có trên tivi.
  assert.equal((await act("unpublish",5,{expectedLiveRevision:2})).status,200);
  assert.deepEqual((await feed()).channels,[]);
  assert.equal((await act("unpublish",6,{expectedLiveRevision:3})).status,409);
  const after=await (await h.call(base)).json();
  assert.deepEqual([after.live.visible,after.draft.revision,after.history.map(r=>[r.revision,r.visible])],[false,3,[[3,false],[2,true],[1,true]]]);
  // Kênh khác: trận đấu đã qua thì không đưa lên được; kênh Năm cũ không cần nguồn.
  assert.equal((await h.call(TV_CMS_ADMIN+"/year/draft",{body:{document:TV_CMS_TEMPLATES.find(x=>x.id==="year").defaults,expectedDraftRevision:0}})).status,200);
  assert.equal((await h.call(TV_CMS_ADMIN+"/year/publish",{now:at(7),body:{code:code(at(7)),expectedLiveRevision:0,expectedDraftRevision:1,reviewConfirmed:true}})).status,200);
  assert.deepEqual((await feed()).channels.map(c=>c.id),["year"]);
  assert.deepEqual(h.sql.prepare("SELECT DISTINCT content_key FROM editorial_releases ORDER BY content_key").all().map(r=>r.content_key),["tv-channel:gold","tv-channel:year"]);
});

test("Kênh đưa lên tự ẩn khi thiếu dữ liệu hoặc số liệu đã cũ; việc cần làm trước khi đưa lên",()=>{
  const ctx={today:"2026-12-19",hour:9,weather:null,pay:null},noop=()=>{};
  const gold=withValues("gold",{date:"2026-12-19",source:"SJC"});
  assert.deepEqual(tvCmsPublishIssues("gold",withValues("gold",{date:"2026-12-17"}),"2026-12-19"),["Ghi nguồn số liệu.","Ngày cập nhật giá phải là hôm nay hoặc hôm qua."]);
  assert.deepEqual(tvCmsPublishIssues("gold",gold,"2026-12-19"),[]);
  assert.deepEqual(tvCmsPublishIssues("football",withValues("football",{date:"2026-12-18",source:"VFF"}),"2026-12-19"),["Ngày thi đấu đã qua."]);
  assert.deepEqual(tvCmsPublishIssues("year",TV_CMS_TEMPLATES.find(x=>x.id==="year").defaults,"2026-12-19"),[]);
  assert.deepEqual([tvCmsFresh("2026-12-19","2026-12-19"),tvCmsFresh("2026-12-18","2026-12-19"),tvCmsFresh("2026-12-17","2026-12-19"),tvCmsFresh("2026-12-20","2026-12-19"),tvCmsFresh("","2026-12-19")],[true,true,false,false,false]);
  assert.equal(tvCmsLive("gold",gold,ctx,noop).id,"cms-gold");
  assert.equal(tvCmsLive("gold",gold,{...ctx,today:"2026-12-21"},noop),null);
  assert.equal(tvCmsLive("air",withValues("air",{checked:"2026-12-19"}),{...ctx,hour:20},noop).show.sub,"PM2.5: 48 µg/m³");
  assert.equal(tvCmsLive("air",withValues("air",{checked:""}),ctx,noop),null);
  const match=withValues("football",{date:"2026-12-19"});
  assert.equal(tvCmsLive("football",match,ctx,noop).show.days,0);
  assert.equal(tvCmsLive("football",match,{...ctx,today:"2026-12-20"},noop),null);
  assert.equal(tvCmsLive("laundry",TV_CMS_TEMPLATES.find(x=>x.id==="laundry").defaults,ctx,noop),null);
  const weather={code:61,isDay:true,forecastDay:"2026-12-19",forecast:[{day:"2026-12-19",code:61}]};
  assert.deepEqual([tvCmsLive("laundry",TV_CMS_TEMPLATES.find(x=>x.id==="laundry").defaults,{...ctx,weather},noop).show.headline,tvCmsLive("laundry",TV_CMS_TEMPLATES.find(x=>x.id==="laundry").defaults,{...ctx,weather},noop).show.sky],["Đang mưa","rain"]);
  const year=TV_CMS_TEMPLATES.find(x=>x.id==="year").defaults;
  assert.equal(tvCmsLive("year",year,ctx,noop).show.days,12);
  assert.equal(tvCmsLive("year",year,{...ctx,today:"2027-01-05"},noop),null);
  assert.equal(tvCmsLive("year",{...year,values:{...year.values,fromDay:"20"}},ctx,noop),null);
  const pay=TV_CMS_TEMPLATES.find(x=>x.id==="payday").defaults;
  assert.equal(tvCmsLive("payday",pay,ctx,noop),null);
  assert.equal(tvCmsLive("payday",pay,{...ctx,pay:{days:5,day:"2026-12-24",perDay:200000}},noop).show.small,"Tiêu 200.000 đ/ngày");
  assert.equal(tvCmsLive("payday",{...pay,values:{...pay.values,within:"3"}},{...ctx,pay:{days:5,day:"2026-12-24",perDay:200000}},noop),null);
  assert.match(tvCmsLive("gold",gold,ctx,noop).label,/Mở Ví$/);
  assert.deepEqual(parseTvCmsFeed({schemaVersion:1,channels:[{id:"gold",revision:1,publishedAt:1,document:gold},{id:"gold",revision:2,publishedAt:2,document:gold},{id:"bad",revision:1,publishedAt:1,document:gold},{id:"air",revision:0,publishedAt:1,document:gold}]}).map(c=>[c.id,c.revision]),[["gold",1]]);
  assert.deepEqual(parseTvCmsFeed({schemaVersion:2,channels:[]}),[]);
});

test("Trang quản trị có nút Đưa lên tivi, Gỡ khỏi tivi và hộp nhập mã; tivi trong app đọc kênh đã đưa lên",()=>{
  const worker=src("worker/index.ts"),desk=src("components/tv-channel-desk.tsx"),channels=src("components/quick-tv-channels.ts"),feed=src("lib/tv-channel-feed.ts");
  assert.match(worker,/url\.pathname===TV_CMS_READ\)return handleTvChannelCms\(request,env\);/);
  assert.match(desk,/<MonitorUp size=\{16\}\/> \{onTv \? "Cập nhật trên tivi" : "Đưa lên tivi"\}/);
  assert.match(desk,/<MonitorOff size=\{16\}\/> Gỡ khỏi tivi/);
  assert.match(desk,/Mã xác thực 6 chữ số<input autoFocus inputMode="numeric" autoComplete="one-time-code" maxLength=\{6\}/);
  assert.match(desk,/Tôi đã kiểm tra nội dung, xem trước và nguồn số liệu\./);
  assert.match(channels,/published=usePublishedTvChannels\(\)/);
  assert.match(channels,/info=tvCmsLive\(row\.id,row\.document,\{today,hour,weather,pay\}/);
  assert.match(feed,/fetch\(TV_CMS_READ, \{ cache: 'no-store', credentials: 'omit', signal: controller\.signal \}\)/);
});
