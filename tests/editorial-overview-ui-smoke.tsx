import assert from "node:assert/strict";
import React from "react";
import { parseHTML } from "linkedom";
import { EditorialWorkspace } from "../components/editorial-workspace";
import { CMS_ADMIN } from "../lib/guide-cms";
import { EDITORIAL_OVERVIEW_PATH, OVERVIEW_AREAS, type OverviewItem } from "../lib/editorial-overview";
import { CMS_GUIDE_SEEDS } from "../content/guide-cms-seeds.generated";
import { EDITORIAL_CATALOG_PATH, catalogItem } from "../lib/editorial-catalog";
import { editorialCardsFor, matchEditorialRoute } from "../lib/editorial-directory";
import type { EditorialArea } from "../lib/laundry-editorial";

const { window, document } = parseHTML('<html><body><div id="root"></div></body></html>');
Object.assign(globalThis, { window, document, HTMLElement: window.HTMLElement, IS_REACT_ACT_ENVIRONMENT: true });
Object.defineProperty(document, "visibilityState", { value: "visible", writable: true });
const { createRoot } = await import("react-dom/client");
const root = createRoot(document.getElementById("root")!);
const now = Date.parse("2026-11-16T04:00Z");
const guide = CMS_GUIDE_SEEDS.filter(doc=>doc.area==="house")[3];
const second = CMS_GUIDE_SEEDS.filter(doc=>doc.area==="house")[4];
const app = editorialCardsFor("apps")[3];
let requests:string[] = [], allow = false, prompts = 0, denied = false;
window.confirm = () => { prompts++; return allow; };
const index = (area: EditorialArea) => ({ schemaVersion: 1, area, checkedAt: now, items: editorialCardsFor(area).map(card=>catalogItem(card,null,{...card.bundled,publishedAt:null})) });
function rows(checked: boolean): OverviewItem[] {
  return OVERVIEW_AREAS.flatMap(area=>editorialCardsFor(area).map(card=>{
    const published = card.id === app.id, draft = card.id === guide.id;
    return {
      area, id:card.id, title:card.bundled.entry.label, liveTitle:card.bundled.entry.label, group:card.group,
      webState:published?"visible":"original",webRevision:published?2:0,legacyWebRevision:0,draftState:draft?"review":"none",
      reviewIssues:draft?["Chọn ngày rà soát hợp lệ."]:[],updatedAt:published||draft?now:null,publishedAt:published?now:null,
      install:checked ? {state:published?"pending":"empty",revision:0} : {state:"unchecked",revision:null},
    };
  }));
}
globalThis.fetch = async (input, opts) => {
  const url = new URL(String(input),"https://workspace.test");
  assert.equal(opts?.method??"GET","GET","Overview opens editors without writes");
  assert.equal(opts?.credentials,"same-origin");
  requests.push(url.pathname+url.search);
  if(url.pathname===EDITORIAL_OVERVIEW_PATH){
    if(denied)return Response.json({error:"Owner only"},{status:403});
    const channelsChecked=url.search==="?native=1";
    return Response.json({schemaVersion:1,checkedAt:now,channelsChecked,items:rows(channelsChecked)});
  }
  if(url.pathname.startsWith(CMS_ADMIN+"/")){
    const [area,raw]=url.pathname.slice(CMS_ADMIN.length+1).split("/");
    if(!raw)return Response.json({area,items:CMS_GUIDE_SEEDS.filter(d=>d.area===area).map(d=>({id:d.id,title:d.title,category:d.category,visibility:"bundled",updatedAt:null}))});
    return Response.json({id:area+":"+raw,area,custom:false,draft:null,live:null,history:[],authenticator:"enabled",nativeConfigured:false,legacy:null});
  }
  if(url.pathname===EDITORIAL_CATALOG_PATH)return Response.json(index(url.searchParams.get("area") as EditorialArea));
  const route=matchEditorialRoute(url.pathname);
  assert.ok(route&&!route.read,url.pathname);
  return Response.json({draft:null,live:route.card.bundled,history:[],authenticator:"enabled",nativeConfigured:false});
};
const scope=()=>[...document.querySelectorAll<HTMLElement>("main.ce-admin")].find(x=>!x.closest("[hidden]"))!;
const node=(s:string)=>{const el=scope().querySelector<HTMLElement>(s);assert.ok(el,s);return el;};
const button=(name:string,s="button")=>{const b=[...scope().querySelectorAll<HTMLElement>(s)].find(el=>el.textContent?.trim().includes(name)||el.getAttribute("aria-label")?.includes(name));assert.ok(b,name);return b;};
const click=(el:HTMLElement)=>React.act(async()=>{
  assert.ok(!el.hasAttribute("disabled"));el.dispatchEvent(new window.Event("click",{bubbles:true}));
});
const change=(el:HTMLElement,value:string)=>React.act(async()=>{
  const props=Object.keys(el).find(k=>k.startsWith("__reactProps"));assert.ok(props);(el as any)[props].onChange({target:{value}});
});
const title=()=>node(".ce-editor input") as HTMLInputElement;
const nav=(name:string)=>button(name,".ce-desk-nav button");
const search=()=>node('.ce-desk-filters input');
const fold=(s:string)=>s.normalize("NFD").replace(/[\u0300-\u036f]/g,"").replace(/đ/g,"d");
await React.act(async()=>root.render(<EditorialWorkspace/>));
assert.deepEqual(requests,[EDITORIAL_OVERVIEW_PATH]);
assert.equal(scope().querySelectorAll(".ce-desk-row").length,12);
assert.match(node(".ce-desk-result").textContent??"",/135 nội dung/);
await click(button("Kiểm tra kho bản cài"));
assert.ok(requests.includes(EDITORIAL_OVERVIEW_PATH+"?native=1"));
assert.match(node(".ce-desk-channel [role=status]").textContent??"", /1 mục cần gửi\./);
await click(button("Cần gửi bản cài",".ce-desk-metric"));
assert.equal(scope().querySelectorAll(".ce-desk-row").length,1);
await click(button("Mở biên tập",".ce-desk-open"));
assert.equal(title().value,app.bundled.entry.label);
await change(title(),"Phần nhập chưa lưu");
await click(nav("Tổng quan"));
await click(button("Xóa bộ lọc"));
await change(search(),fold(guide.title));
assert.equal(scope().querySelectorAll(".ce-desk-row").length,1);
await click(button("Mở biên tập",".ce-desk-open"));
assert.equal(prompts,1);
assert.ok(scope().classList.contains("ce-overview"));
await click(nav("Biên tập"));
assert.equal(title().value,"Phần nhập chưa lưu","view switching preserves typed values");
await click(nav("Tổng quan"));
allow = true;
await click(button("Mở biên tập",".ce-desk-open"));
assert.equal(prompts,2);
assert.equal(title().value,guide.title,"overview selects the exact guide, not the area's first item");
await click(nav("Tổng quan"));
await change(search(),fold(second.title));
await click(button("Mở biên tập",".ce-desk-open"));
assert.equal(title().value,second.title);
await click(nav("Tổng quan"));
denied=true;
await click(button("Làm mới danh mục"));
assert.equal(scope().querySelector(".ce-desk-row"),null);
assert.match(scope().textContent??"",/Chỉ dành cho người quản trị/);
// Mục Thẻ tài khoản: kho mẫu thẻ ở đầu Cài đặt và hoạt động, xem được khi chưa mở kho nội dung.
await click(nav("Thẻ tài khoản"));
assert.ok(scope().classList.contains("acl"));
assert.deepEqual([...scope().querySelectorAll(".acl-design h2")].map(h=>h.textContent),["Mẫu 1 · Nắng góc","Mẫu 2 · Dải nắng","Mẫu 3 · Thẻ ví","Mẫu 4 · Gọn như Cài đặt","Mẫu 5 · Ba ô thông tin","Mẫu 10 · Hồ sơ ở giữa","Mẫu 41 · Thẻ ví loang tinh chỉnh","Mẫu 43 · Kính nổi","Mẫu 47 · Viền loang","Mẫu 103 · Kính trọn thẻ","Mẫu 113 · Kính viền loang","Mẫu 132 · Vàng chanh","Mẫu 141 · Vàng vừa","Mẫu 142 · Thẻ ví vàng chanh","Mẫu 183 · Hào quang","Mẫu 194 · Dải chanh trình chiếu","Mẫu 351 · Biểu tượng trên viền"]);
assert.equal(scope().querySelectorAll(".acl-design[data-live]").length,2);
assert.deepEqual([...scope().querySelectorAll(".acl-design[data-live] .acl-live")].map(e=>e.textContent),["Đang dùng cho thẻ xem thử","Đang dùng cho thẻ tài khoản"]);
assert.match(node(".acl-design[data-live] h2").textContent??"",/Mẫu 194/);
assert.match([...scope().querySelectorAll(".acl-design[data-live] h2")].at(-1)?.textContent??"",/Mẫu 351/);
assert.equal(scope().querySelectorAll(".acl-stage .acd.is-member").length,17);
assert.equal(scope().querySelectorAll(".acl-stage .acd.is-guest").length,17);
await click(button("Tối",".acl-seg button"));
assert.ok([...scope().querySelectorAll(".acl-stage")].every(stage=>stage.getAttribute("data-theme")==="dark"));
await click(button("Chưa đồng bộ",".acl-seg button"));
assert.equal(scope().querySelectorAll(".acl-stage .acd.sync-error").length,17);
await click(nav("Tổng quan"));
assert.ok(scope().classList.contains("ce-overview"));
await React.act(async()=>root.unmount());
console.log("PASS: overview filters, native check, exact source navigation, draft guard and private-state clearing.");
