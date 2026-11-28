"use client";
import {useEffect,useRef,useState,type ChangeEvent,type ReactNode} from "react";
import {ArrowLeft,ArrowUpRight,BookOpen,ChevronRight,Clock3,Eye,EyeOff,FilePlus2,ImagePlus,LayoutGrid,LockKeyhole,RefreshCw,Search,ShieldCheck,Sparkles,X} from "lucide-react";
import {CMS_GUIDE_SEEDS} from "../content/guide-cms-seeds.generated";
import {CMS_ADMIN,GUIDE_AREAS,blankCmsGuide,cmsPublishIssues,cmsReviewDay,cmsRaw,parseCmsGuide,type CmsAdmin,type CmsGuide,type CmsSummary,type GuideArea} from "../lib/guide-cms";
import {EDITORIAL_AREA_LABELS} from "../lib/editorial-directory";
import {EDITORIAL_IMAGE_MAX,EDITORIAL_IMAGE_TYPES} from "../lib/laundry-editorial";
import {normalizeLibraryQuery} from "../lib/app-library";
import {CmsGuideContent,CmsGuideUnavailable} from "./cms-guide-content";
import {dateText} from "./editorial-release-overview";
import type {ReportEditGuard} from "../lib/editorial-overview";
import {editorialFetch,EDITORIAL_APP_HOME,EDITORIAL_SIGN_IN_HINT} from "../lib/editorial-session";
const labels={visible:"Đang hiển thị",hidden:"Đã ẩn",withdrawn:"Đã thu hồi",bundled:"Nội dung gốc"};
const setupPath="/api/admin/content/laundry-quick-rescue/authenticator/";
const today=cmsReviewDay;
class CmsError extends Error{
 readonly status:number;readonly otpRejected:boolean;
 constructor(status:number,message:string,reason:unknown){super(message);this.status=status;this.otpRejected=reason==="otp-invalid";}
}
async function api<T>(path:string,body?:unknown,signal?:AbortSignal):Promise<T>{
 const file=body instanceof Blob,r=await editorialFetch(path,{method:body===undefined?"GET":"POST",credentials:"same-origin",cache:"no-store",redirect:"error",signal,headers:body===undefined?undefined:{"X-TTL-Editorial":"1","Content-Type":file?body.type:"application/json"},body:body===undefined?undefined:file?body:JSON.stringify(body)});
 const data=r.headers.get("Content-Type")?.includes("application/json")?await r.json():null;if(!r.ok||!data)throw new CmsError(r.status,data?.error??"Chưa kết nối được với kho nội dung.",data?.reason);return data;
}
function baseline(s:CmsAdmin,liveOnly=false):CmsGuide{
 if(!liveOnly&&s.draft)return s.draft.document;if(s.live?.document)return s.live.document;
 const seed=CMS_GUIDE_SEEDS.find(g=>g.id===s.id)??blankCmsGuide(s.area,s.id,"Bài mới","Cẩm nang"),edit=(!liveOnly?s.legacy?.draft:null)??s.legacy?.live;
 return edit?{...seed,title:edit.label,description:edit.hint||seed.description,imageId:edit.imageId,imageScope:"legacy"}:structuredClone(seed);
}
async function picture(file:File){
 if(!EDITORIAL_IMAGE_TYPES.some(t=>t===file.type)||file.size>12*1024*1024)throw new Error("Chọn ảnh PNG, JPG hoặc WebP dưới 12 MB.");
 const url=URL.createObjectURL(file);
 try{const img=new Image();img.src=url;await img.decode();const ratio=Math.min(1,720/Math.max(img.naturalWidth,img.naturalHeight)),canvas=document.createElement("canvas");
 canvas.width=Math.max(1,Math.round(img.naturalWidth*ratio));canvas.height=Math.max(1,Math.round(img.naturalHeight*ratio));const ctx=canvas.getContext("2d");if(!ctx)throw new Error("Không xử lý được ảnh.");ctx.drawImage(img,0,0,canvas.width,canvas.height);
 const blob=await new Promise<Blob|null>(resolve=>canvas.toBlob(resolve,"image/webp",.82));if(!blob||blob.size>EDITORIAL_IMAGE_MAX)throw new Error("Ảnh quá lớn sau khi thu nhỏ. Chọn ảnh khác.");return blob;}
 finally{URL.revokeObjectURL(url);}
}
const rowId=()=>crypto.randomUUID().replaceAll("-","");
type Operation={kind:"publish"|"hide"|"withdraw"|"restore"|"native";revision?:number};
export function GuideCmsStudio({area,initialId,onArea,onLegacy,navigation,reportEditGuard}:{
 area:GuideArea;initialId?:string;onArea:(area:GuideArea)=>void;onLegacy:(area:"apps"|"laundry")=>void;
 navigation?:ReactNode;reportEditGuard?:ReportEditGuard;
}){
 const [items,setItems]=useState<CmsSummary[]>([]),[selected,setSelected]=useState(""),[state,setState]=useState<CmsAdmin|null>(null),[form,setForm]=useState<CmsGuide|null>(null);
 const [query,setQuery]=useState(""),[filter,setFilter]=useState("all"),[group,setGroup]=useState(""),[busy,setBusy]=useState("load"),[error,setError]=useState(""),[notice,setNotice]=useState(""),[locked,setLocked]=useState(false);
 const [creating,setCreating]=useState(false),[newTitle,setNewTitle]=useState(""),[newCategory,setNewCategory]=useState(""),[operation,setOperation]=useState<Operation|null>(null),[otp,setOtp]=useState(""),[reviewed,setReviewed]=useState(false);
 const [preview,setPreview]=useState<"draft"|"live">("draft"),[native,setNative]=useState<{state:string;revision?:number}|null>(null),[setup,setSetup]=useState<{setupKey:string;uri:string;expiresAt:number}|null>(null),[qr,setQr]=useState("");
 const mounted=useRef(true),accessDenied=useRef(false),loadSequence=useRef(0),catalogSequence=useRef(0),busyRef=useRef(busy),dialog=useRef<HTMLFormElement>(null);
 busyRef.current=busy;
 const saved=state?baseline(state):null,changed=!!form&&JSON.stringify(form)!==JSON.stringify(saved),valid=form&&parseCmsGuide(form),issues=valid?cmsPublishIssues(valid,today()):["Kiểm tra lại các trường và độ dài nội dung (tối đa 16 KB mỗi bài)."];
 const base=selected?CMS_ADMIN+"/"+area+"/"+encodeURIComponent(cmsRaw(selected)):"";
 function failure(e:unknown){
  if(e instanceof CmsError&&e.otpRejected)setOtp("");
  if(e instanceof CmsError&&[401,403].includes(e.status)&&!e.otpRejected){accessDenied.current=true;loadSequence.current++;catalogSequence.current++;setBusy("");setLocked(true);setState(null);setForm(null);setItems([]);setOperation(null);setCreating(false);setSetup(null);setQr("");setOtp("");}
  setError(e instanceof Error?e.message:"Chưa thực hiện được.");
 }
 async function catalogue(){const seq=++catalogSequence.current;try{const data=await api<{items:CmsSummary[]}>(CMS_ADMIN+"/"+area);if(mounted.current&&seq===catalogSequence.current&&!accessDenied.current){setItems(data.items);return data.items;}}catch(e){if(mounted.current&&seq===catalogSequence.current)failure(e);}return null;}
 async function load(id=selected){if(!id||accessDenied.current)return;const seq=++loadSequence.current;setBusy("load");setError("");setNotice("");setState(null);setForm(null);setNative(null);setPreview("draft");setSetup(null);
  try{const s=await api<CmsAdmin>(CMS_ADMIN+"/"+area+"/"+encodeURIComponent(cmsRaw(id)));if(mounted.current&&seq===loadSequence.current&&!accessDenied.current){setState(s);setForm(baseline(s));setReviewed(false);}}
  catch(e){if(mounted.current&&seq===loadSequence.current)failure(e);}finally{if(mounted.current&&seq===loadSequence.current)setBusy("");}}
 useEffect(()=>{mounted.current=true;return()=>{mounted.current=false;loadSequence.current++;catalogSequence.current++;};},[]);
 useEffect(()=>{
  let active=true;setSelected("");setItems([]);setState(null);setForm(null);setQuery("");setGroup("");setFilter("all");setBusy("load");
  void catalogue().then(rows=>{
   if(!active||!mounted.current)return;
   const id=rows?.find(row=>row.id===initialId)?.id??rows?.[0]?.id;
   if(id){setSelected(id);void load(id);}else setBusy("");
  });
  return()=>{active=false;loadSequence.current++;catalogSequence.current++;};
 },[area,initialId]);
 const guardBusy=!!busy||!locked&&(!!operation||creating||!!setup);
 useEffect(()=>{
  reportEditGuard?.("guide",{dirty:changed&&!locked,busy:guardBusy});
  return()=>reportEditGuard?.("guide",null);
 },[changed,locked,guardBusy,reportEditGuard]);
 useEffect(()=>{let pending:AbortController|null=null,active=true;const verify=()=>{if(pending||accessDenied.current||document.visibilityState!=="visible")return;
  const controller=new AbortController();pending=controller;const timer=setTimeout(()=>controller.abort(),6500);void api(setupPath.replace(/authenticator\/$/,"access"),undefined,controller.signal).catch(e=>{if(active&&e instanceof CmsError&&[401,403].includes(e.status))failure(e);}).finally(()=>{clearTimeout(timer);pending=null;});};
  window.addEventListener("focus",verify);document.addEventListener("visibilitychange",verify);return()=>{active=false;pending?.abort();window.removeEventListener("focus",verify);document.removeEventListener("visibilitychange",verify);};},[]);
 useEffect(()=>{if(!changed)return;const h=(event:BeforeUnloadEvent)=>{event.preventDefault();event.returnValue="";};window.addEventListener("beforeunload",h);return()=>window.removeEventListener("beforeunload",h);},[changed]);
 useEffect(()=>{if(!setup){setQr("");return;}let active=true;void import("qrcode").then(m=>m.default.toDataURL(setup.uri,{width:208,margin:2})).then(s=>{if(active)setQr(s);}).catch(()=>{});return()=>{active=false;};},[setup]);
 useEffect(()=>{if(!operation&&!creating)return;const key=(e:KeyboardEvent)=>{
  if(e.key==="Escape"&&!busyRef.current){e.preventDefault();setOperation(null);setCreating(false);}
  if(e.key==="Tab"){const nodes=[...(dialog.current?.querySelectorAll<HTMLElement>("button:not(:disabled),input:not(:disabled),select:not(:disabled),textarea:not(:disabled),a[href]")??[])],first=nodes[0],last=nodes.at(-1);if(e.shiftKey&&document.activeElement===first){e.preventDefault();last?.focus();}else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first?.focus();}}
 };document.addEventListener("keydown",key);return()=>document.removeEventListener("keydown",key);},[!!operation,creating]);
 function leave(action:()=>void){if(!busy&&(!changed||window.confirm("Bạn có thay đổi chưa lưu. Bỏ phần chưa lưu để chuyển bài?")))action();}
 function field<K extends keyof CmsGuide>(key:K,value:CmsGuide[K]){setForm(d=>d?{...d,[key]:value}:d);setReviewed(false);}
 async function run(kind:string,action:()=>Promise<void>){if(busy||accessDenied.current)return;setBusy(kind);setError("");setNotice("");try{await action();}catch(e){if(mounted.current)failure(e);}finally{if(mounted.current)setBusy("");}}
 function update(s:CmsAdmin,replace=false){if(!mounted.current||accessDenied.current)return;setState(s);if(replace)setForm(baseline(s));void catalogue();}
 function save(){if(!valid||!state)return;void run("draft",async()=>{update(await api<CmsAdmin>(base+"/draft",{document:valid,expectedDraftRevision:state.draft?.revision??0}),true);setNotice("Đã lưu nháp. Nội dung người dùng đang xem chưa thay đổi.");});}
 function create(){void run("create",async()=>{const s=await api<CmsAdmin>(CMS_ADMIN+"/"+area+"/new",{title:newTitle,category:newCategory});setSelected(s.id);update(s,true);setCreating(false);setNewTitle("");setNewCategory("");setNotice("Đã tạo bài mới ở dạng nháp riêng tư.");});}
 function upload(e:ChangeEvent<HTMLInputElement>){const file=e.target.files?.[0];e.target.value="";if(!file)return;void run("image",async()=>{const r=await api<{imageId:string}>(base+"/images",await picture(file));if(!accessDenied.current){setForm(d=>d?{...d,imageId:r.imageId,imageScope:"cms"}:d);setNotice("Ảnh đã sẵn sàng. Lưu nháp để giữ thay đổi.");}});}
 function open(kind:Operation["kind"],revision?:number){setError("");setOtp("");setReviewed(false);setOperation({kind,revision});}
 function confirm(){if(!state||!operation)return;void run(operation.kind,async()=>{
  const s=await api<CmsAdmin&{nativeSentRevision?:number}>(base+"/"+operation.kind,{code:otp,expectedLiveRevision:state.live?.revision??0,expectedDraftRevision:state.draft?.revision??0,targetRevision:operation.revision,reviewConfirmed:reviewed,...(!state.live&&(operation.kind==="hide"||operation.kind==="withdraw")?{document:baseline(state,true)}:{})});
  update(s);if(operation.kind==="native")setNative({state:"ready",revision:s.nativeSentRevision});setNotice(operation.kind==="native"?"Kho bản cài đã nhận bản web.":operation.kind==="withdraw"?"Đã thu hồi trên web. Gửi đến bản cài để đồng bộ lệnh thu hồi.":"Đã cập nhật bản xuất bản trên web. Bản nháp vẫn được giữ.");setOperation(null);setOtp("");setReviewed(false);
 });}
 const livePreview=state&&(state.live?.document??(!state.custom?baseline(state,true):null));
 const view=preview==="live"?livePreview:valid,groups=[...new Set(items.map(i=>i.category))],words=normalizeLibraryQuery(query).split(/\s+/).filter(Boolean);
 const matches=items.filter(i=>(!group||i.category===group)&&words.every(w=>normalizeLibraryQuery(i.title+" "+i.category).includes(w))&&(filter==="all"||filter==="draft"&&i.draftRevision>0||i.visibility===filter));
 const ready=state?.authenticator==="enabled",canChangeVisibility=!!state&&(!!state.live||!state.custom);
 return <main className="ce-admin"><div className="ce-wrap" inert={!!operation||creating}>
 <header className="ce-top"><a className="ce-back" href="/"><ArrowLeft size={18}/> Về Tôi Tự Lập</a><span className="ce-private"><LockKeyhole size={14}/> Quản trị riêng</span></header>
 <section className="ce-heading"><p className="ce-kicker"><LayoutGrid size={16}/> TÔI TỰ LẬP <ChevronRight size={14}/> BIÊN TẬP</p><h1>Quản trị nội dung</h1><p>Soạn cẩm nang đầy đủ, xem trước và quản lý từng lần xuất bản.</p></section>
 {navigation}
 {error&&<p className="ce-banner ce-error" role="alert">{error}</p>}{notice&&<p className="ce-banner ce-success" role="status">{notice}</p>}
 <section className="ce-card ce-catalog"><p className="ce-kicker">DANH MỤC</p><h2>Chọn nội dung để biên tập</h2>
 <div className="ce-catalog-areas" role="group" aria-label="Loại nội dung"><button type="button" data-content-type="apps" aria-pressed={false} onClick={()=>onLegacy("apps")}><LayoutGrid size={19}/><span>Thư viện ứng dụng</span></button><button type="button" data-content-type="suggestions" aria-pressed={false} onClick={()=>onLegacy("laundry")}><Sparkles size={19}/><span>Thẻ gợi ý</span></button><button type="button" data-content-type="guides" aria-pressed={true}><BookOpen size={19}/><span>Cẩm nang</span></button></div>
 {!locked&&<><div className="ce-catalog-filters"><label className="ce-catalog-location">Nơi hiển thị<select value={area} disabled={!!busy} onChange={e=>leave(()=>onArea(e.target.value as GuideArea))}>{GUIDE_AREAS.map(a=><option key={a} value={a}>{EDITORIAL_AREA_LABELS[a]}</option>)}</select></label>
 <label className="ce-catalog-query">Tìm bài<span><Search size={16}/><input type="search" value={query} maxLength={100} placeholder="Tên bài hoặc chủ đề…" onChange={e=>setQuery(e.target.value)}/></span></label>
 <label>Nhóm nội dung<select value={group} onChange={e=>setGroup(e.target.value)}><option value="">Tất cả nhóm</option>{groups.map(g=><option key={g}>{g}</option>)}</select></label></div>
 <div className="ce-catalog-statuses" role="group" aria-label="Trạng thái bài">{[["all","Tất cả"],["draft","Có bản nháp"],["visible","Đang hiển thị"],["hidden","Đã ẩn"],["withdrawn","Đã thu hồi"]].map(([value,label])=><button key={value} type="button" aria-pressed={filter===value} onClick={()=>setFilter(value)}>{label}</button>)}</div>
 <div className="ce-catalog-sync"><span>{matches.length}/{items.length} bài</span><div className="ce-actions"><button className="ce-secondary" type="button" disabled={!!busy} onClick={()=>void catalogue()}><RefreshCw size={15}/> Làm mới</button><button className="ce-primary" type="button" disabled={!!busy} onClick={()=>leave(()=>setCreating(true))}><FilePlus2 size={16}/> Tạo cẩm nang</button></div></div>
 <div className="ce-catalog-grid" data-catalog-area={area} role="group" aria-label="Các bài cẩm nang">{matches.map(i=><button type="button" className="ce-catalog-tile" data-card={i.id} key={i.id} aria-pressed={i.id===selected} disabled={!!busy} onClick={()=>{if(i.id!==selected)leave(()=>{setSelected(i.id);void load(i.id);});}}><span className="ce-catalog-icon"><BookOpen size={17}/></span><span className="ce-catalog-copy"><strong>{i.title}</strong><small>{i.category}</small><span className="ce-catalog-state">{labels[i.visibility]}{i.draftRevision>0?" · Có nháp":""}{i.custom?" · Bài mới":""}</span></span></button>)}</div>
 {!matches.length&&<p className="ce-muted">{busy?"Đang tải danh mục…":"Không có bài phù hợp."}</p>}</>}
 </section>
 {locked?<section className="ce-card ce-entry"><ShieldCheck size={30}/><h2>Chỉ dành cho người quản trị</h2><p>{EDITORIAL_SIGN_IN_HINT}</p><a className="ce-primary" target="_top" href={EDITORIAL_APP_HOME}>Mở ứng dụng để đăng nhập</a></section>:!state||!form?<section className="ce-card"><p>{busy?"Đang mở nội dung…":"Chọn một bài để bắt đầu."}</p>{!busy&&selected&&<button className="ce-secondary" onClick={()=>void load()}>Thử lại</button>}</section>:<>
 <section className="ce-card cms-release"><div><span className="ce-kicker">{EDITORIAL_AREA_LABELS[area]}</span><h2>{state.live?labels[state.live.visibility]:"Chưa có lần xuất bản mới"}</h2><p className="ce-muted">{state.live?"Web · v"+state.live.revision+" · "+dateText(state.live.publishedAt):state.custom?"Bài mới chỉ có trong trang quản trị.":"Người dùng vẫn đang xem nội dung gốc đi kèm ứng dụng."}</p></div><span className="ce-tag">{changed?"Chưa lưu thay đổi":state.draft?"Đã lưu nháp":"Nội dung gốc"}</span></section>
 <div className="ce-grid cms-grid"><form className="ce-card ce-editor" onSubmit={e=>{e.preventDefault();save();}}>
 <header className="ce-card-head"><div><p className="ce-kicker">SOẠN CẨM NANG</p><h2>Nội dung bài</h2></div><button type="button" className="ce-icon" aria-label="Tải lại bản đã lưu" disabled={!!busy} onClick={()=>leave(()=>void load())}><RefreshCw size={17}/></button></header>
 <fieldset className="ce-fields" disabled={!!busy}>
 <label>Tiêu đề<input required maxLength={96} value={form.title} onChange={e=>field("title",e.target.value)}/></label>
 <div className="cms-two"><label>Nhóm nội dung<input required maxLength={64} list="cms-groups" value={form.category} onChange={e=>field("category",e.target.value)}/><datalist id="cms-groups">{groups.map(g=><option key={g} value={g}/>)}</datalist></label><label>Thời lượng / nhãn ngắn<input maxLength={48} value={form.duration} onChange={e=>field("duration",e.target.value)} placeholder="Ví dụ: 5 phút"/></label></div>
 <label>Mô tả thẻ<textarea rows={2} maxLength={300} value={form.description} onChange={e=>field("description",e.target.value)}/></label>
 <div className="ce-upload"><span className="ce-picture">{form.imageId?<img src={base+"/images/"+form.imageId} alt="Ảnh minh họa"/>:<BookOpen size={24}/>}</span><div><strong>Ảnh minh họa</strong><small>PNG, JPG, WebP · tối đa 256 KB sau xử lý</small></div><label className="ce-secondary ce-file"><ImagePlus size={16}/> Chọn ảnh<input type="file" accept={EDITORIAL_IMAGE_TYPES.join(",")} onChange={upload}/></label>{form.imageId&&<button type="button" className="ce-icon" aria-label="Bỏ ảnh" onClick={()=>field("imageId",null)}><X size={18}/></button>}</div>
 <label>Giới thiệu<textarea rows={4} maxLength={10000} value={form.intro.join("\n\n")} onChange={e=>field("intro",e.target.value.split("\n\n"))}/><small>Tách các đoạn bằng một dòng trống.</small></label>
 {(["sections","steps","checklist"] as const).map(type=><section className="cms-rows" key={type}><div className="ce-card-head"><h3>{type==="sections"?"Các phần nội dung":type==="steps"?"Các bước thực hiện":"Danh sách kiểm tra"}</h3><button type="button" className="ce-secondary" disabled={form[type].length>=30} onClick={()=>field(type,[...form[type],{id:rowId(),text:"",...(type==="sections"?{title:""}:{})}] as typeof form[typeof type])}>+ Thêm</button></div>
 {form[type].map((row,index)=><div className="cms-row" key={row.id}><div className="cms-row-tools"><strong>{index+1}</strong><div>{[-1,1].map(delta=><button type="button" key={delta} aria-label={(delta<0?"Đưa lên ":"Đưa xuống ")+(index+1)} disabled={index+delta<0||index+delta>=form[type].length} onClick={()=>{const next=[...form[type]];[next[index],next[index+delta]]=[next[index+delta],next[index]];field(type,next as typeof form[typeof type]);}}>{delta<0?"↑":"↓"}</button>)}<button type="button" aria-label={"Bỏ dòng "+(index+1)} onClick={()=>field(type,form[type].filter((_,i)=>i!==index) as typeof form[typeof type])}><X size={15}/></button></div></div>
 {type==="sections"&&<label>Tiêu đề phần<input maxLength={120} value={(row as CmsGuide["sections"][number]).title} onChange={e=>field(type,form.sections.map((r,i)=>i===index?{...r,title:e.target.value}:r))}/></label>}
 <label>{type==="sections"?"Nội dung":"Nội dung dòng "+(index+1)}<textarea rows={type==="sections"?4:2} maxLength={2400} value={row.text} onChange={e=>field(type,form[type].map((r,i)=>i===index?{...r,text:e.target.value}:r) as typeof form[typeof type])}/></label></div>)}
 </section>)}
 {([["light","Cách bắt đầu nhẹ hơn",2000],["caution","Điều cần lưu ý",3000],["outcome","Kết quả có thể ghi nhận",1200]] as const).map(([key,label,max])=><label key={key}>{label}<textarea rows={3} maxLength={max} value={form[key]} onChange={e=>field(key,e.target.value)}/></label>)}
 <section className="cms-rows"><div className="ce-card-head"><h3>Nguồn & biên soạn</h3><button type="button" className="ce-secondary" disabled={form.sources.length>=12} onClick={()=>field("sources",[...form.sources,{title:"",url:"",note:""}])}>+ Thêm nguồn</button></div>
 {form.sources.map((s,i)=><div className="cms-row" key={i}><div className="cms-row-tools"><strong>Nguồn {i+1}</strong><button type="button" aria-label={"Bỏ nguồn "+(i+1)} onClick={()=>field("sources",form.sources.filter((_,n)=>n!==i))}><X size={16}/></button></div>{(["title","url","note"] as const).map(k=><label key={k}>{k==="title"?"Tên nguồn / đơn vị biên soạn":k==="url"?"Đường dẫn HTTPS (nếu có)":"Ghi chú nguồn"}<input type={k==="url"?"url":"text"} maxLength={k==="title"?180:k==="url"?1000:600} value={s[k]} onChange={e=>field("sources",form.sources.map((v,n)=>n===i?{...v,[k]:e.target.value}:v))}/></label>)}</div>)}</section>
 <label>Ngày rà soát<input type="date" max={today()} value={form.reviewedAt} onChange={e=>field("reviewedAt",e.target.value)}/><small>Kiểm tra lại thông tin và nguồn trước khi xuất bản.</small></label>
 </fieldset>
 <footer className="ce-actions"><button className="ce-secondary" type="submit" disabled={!!busy||!valid||(!changed&&!!state.draft)}>{busy==="draft"?"Đang lưu…":state.draft||changed?"Lưu nháp":"Đưa nội dung gốc vào nháp"}</button><button className="ce-primary" type="button" disabled={!!busy||changed||!state.draft||!!issues.length||!ready} onClick={()=>open("publish")}>Xuất bản trên web <ArrowUpRight size={16}/></button></footer>
 {!!issues.length&&<div className="cms-issues"><strong>Trước khi xuất bản</strong><ul>{issues.map(issue=><li key={issue}>{issue}</li>)}</ul></div>}
 </form>
 <aside className="ce-card ce-preview cms-preview"><header className="ce-card-head"><div><p className="ce-kicker"><Eye size={16}/> XEM TRƯỚC</p><h2>Nội dung người dùng đọc</h2></div></header><div className="ce-preview-modes"><button type="button" aria-pressed={preview==="draft"} onClick={()=>setPreview("draft")}>Đang chỉnh</button><button type="button" aria-pressed={preview==="live"} onClick={()=>setPreview("live")}>Bản xuất bản</button></div>
 {preview==="live"&&state.live?.visibility==="withdrawn"?<CmsGuideUnavailable/>:view?<div className="cms-article">{view.imageId&&<img className="cms-cover" src={base+"/images/"+view.imageId} alt=""/>}<p className="ce-kicker">{view.category}{view.duration?" · "+view.duration:""}</p><h2>{view.title}</h2><p>{view.description}</p><CmsGuideContent document={view}/></div>:<p className="ce-muted">{preview==="live"?"Chưa có bản xuất bản.":"Kiểm tra lại nội dung đang nhập."}</p>}</aside></div>
 <section className="ce-card"><header className="ce-card-head"><div><p className="ce-kicker">PHÂN PHỐI NỘI DUNG</p><h2>Hiển thị & bản cài</h2></div><span className="ce-tag">{ready?"Có xác thực hai bước":"Cần liên kết xác thực"}</span></header>
 <div className="cms-two"><div><p className="ce-muted">Ẩn bỏ bài khỏi danh sách, liên kết đã lưu vẫn mở được. Thu hồi ngừng hiển thị nội dung và giữ ghi chú riêng.</p><div className="ce-actions"><button className="ce-secondary" type="button" disabled={!!busy||!ready||!canChangeVisibility||state.live?.visibility==="hidden"||state.live?.visibility==="withdrawn"} onClick={()=>open("hide")}><EyeOff size={16}/>Ẩn khỏi danh sách</button><button className="ce-secondary" type="button" disabled={!!busy||!ready||!canChangeVisibility||state.live?.visibility==="withdrawn"} onClick={()=>open("withdraw")}>Thu hồi bài</button></div></div>
 <div><p className="ce-muted">Xuất bản web và gửi đến bản cài là hai thao tác riêng. Thiết bị cần trình đọc mới.</p><p role="status">{native?.state==="ready"?native.revision?"Kho bản cài · v"+native.revision:"Kho bản cài chưa nhận bài này":native?.state==="unavailable"?"Chưa đọc được kho bản cài.":"Chưa kiểm tra kho bản cài trong lần mở này."}</p><div className="ce-actions"><button className="ce-secondary" type="button" disabled={!!busy||!state.nativeConfigured} onClick={()=>void run("check",async()=>setNative(await api(base+"/native-status")))}>Kiểm tra</button><button className="ce-primary" type="button" disabled={!!busy||!state.nativeConfigured||!state.live||!ready} onClick={()=>open("native")}>Gửi đến bản cài</button></div></div></div>
 {!ready&&!setup&&<button className="ce-secondary" type="button" disabled={!!busy} onClick={()=>void run("setup",async()=>setSetup(await api(setupPath+"setup",{})))}><ShieldCheck size={16}/>Liên kết ứng dụng xác thực</button>}
 {setup&&<form className="ce-setup" onSubmit={e=>{e.preventDefault();void run("confirm",async()=>{await api(setupPath+"confirm",{code:otp});setSetup(null);setOtp("");setState(s=>s?{...s,authenticator:"enabled"}:s);});}}>{qr&&<img className="ce-qr" src={qr} alt="QR liên kết ứng dụng xác thực" width={168} height={168}/>}<div className="ce-fields"><p>Thiết lập hết hạn lúc {dateText(setup.expiresAt)}.</p><code className="ce-key">{setup.setupKey}</code><a className="ce-secondary" href={setup.uri}>Thêm vào ứng dụng xác thực trên máy này</a><label>Mã xác thực<input inputMode="numeric" autoComplete="one-time-code" maxLength={6} value={otp} onChange={e=>setOtp(e.target.value.replace(/\D/g,""))}/></label><div className="ce-actions"><button type="button" className="ce-secondary" onClick={()=>setSetup(null)}>Đóng</button><button className="ce-primary" disabled={!!busy||!/^\d{6}$/.test(otp)}>Xác nhận liên kết</button></div></div></form>}
 </section>
 <section className="ce-card ce-history"><header className="ce-card-head"><div><p className="ce-kicker"><Clock3 size={16}/> THEO DÕI THAY ĐỔI</p><h2>Lịch sử xuất bản</h2></div></header>{!state.history.length?<p className="ce-muted">Chưa có lần xuất bản nào.</p>:<ul>{state.history.map(h=><li key={h.revision}><div><strong>{h.title}</strong><small>v{h.revision} · {labels[h.visibility]} · {dateText(h.publishedAt)} · {h.actor}{h.restoredFrom?" · Khôi phục v"+h.restoredFrom:""}</small></div>{state.live?.revision===h.revision?<span className="ce-tag">Web</span>:<button className="ce-secondary" type="button" disabled={!!busy||!ready} onClick={()=>open("restore",h.revision)}>Khôi phục</button>}</li>)}</ul>}</section>
 </>}</div>
 {creating&&!locked&&<div className="ce-overlay"><form ref={dialog} className="ce-card ce-dialog" role="dialog" aria-modal="true" aria-labelledby="cms-new-title" onSubmit={e=>{e.preventDefault();create();}}><header className="ce-card-head"><h2 id="cms-new-title">Tạo cẩm nang mới</h2><button className="ce-icon" type="button" aria-label="Đóng" disabled={!!busy} onClick={()=>setCreating(false)}><X size={20}/></button></header><div className="ce-fields"><label>Tiêu đề<input autoFocus required maxLength={96} value={newTitle} onChange={e=>setNewTitle(e.target.value)}/></label><label>Nhóm nội dung<input required maxLength={64} list="cms-new-groups" value={newCategory} onChange={e=>setNewCategory(e.target.value)}/><datalist id="cms-new-groups">{groups.map(g=><option key={g} value={g}/>)}</datalist></label><p className="ce-muted">Bài mới là nháp riêng tư, chưa xuất hiện trong ứng dụng.</p>{error&&<p role="alert">{error}</p>}<button className="ce-primary" disabled={!!busy||!newTitle.trim()||!newCategory.trim()}>Tạo bản nháp</button></div></form></div>}
 {operation&&state&&!locked&&<div className="ce-overlay"><form ref={dialog} className="ce-card ce-dialog" role="dialog" aria-modal="true" aria-labelledby="cms-action-title" onSubmit={e=>{e.preventDefault();confirm();}}><header className="ce-card-head"><h2 id="cms-action-title">{operation.kind==="publish"?"Xuất bản bản nháp?":operation.kind==="native"?"Gửi đến bản cài?":operation.kind==="hide"?"Ẩn khỏi danh sách?":operation.kind==="withdraw"?"Thu hồi nội dung bài?":"Khôi phục v"+operation.revision+"?"}</h2><button className="ce-icon" type="button" aria-label="Đóng" disabled={!!busy} onClick={()=>setOperation(null)}><X size={20}/></button></header>
 <p>{operation.kind==="native"?"Gửi đúng bản web v"+state.live?.revision+". Thiết bị dùng trình đọc mới nhận thay đổi khi kết nối lại.":operation.kind==="withdraw"?"Bài sẽ ngừng hiển thị trên web. Ghi chú riêng vẫn được giữ. Gửi riêng lệnh này đến bản cài để đồng bộ.":operation.kind==="hide"?"Bài không còn trong danh sách. Liên kết đã lưu vẫn có thể mở.":"Thao tác tạo phiên bản xuất bản mới. Bản nháp đang soạn được giữ nguyên."}</p>
 {operation.kind==="publish"&&<label className="cms-review-check"><input type="checkbox" checked={reviewed} onChange={e=>setReviewed(e.target.checked)}/>Tôi đã kiểm tra nội dung, nguồn và ngày rà soát.</label>}
 {error&&<p className="ce-banner ce-error" role="alert">{error}</p>}<label className="ce-fields">Mã xác thực 6 chữ số<input autoFocus inputMode="numeric" autoComplete="one-time-code" maxLength={6} value={otp} onChange={e=>setOtp(e.target.value.replace(/\D/g,""))}/></label>
 <footer className="ce-actions"><button type="button" className="ce-secondary" disabled={!!busy} onClick={()=>setOperation(null)}>Quay lại</button><button className="ce-primary" disabled={!!busy||!/^\d{6}$/.test(otp)||operation.kind==="publish"&&!reviewed}>{busy?"Đang xử lý…":"Xác nhận"}</button></footer></form></div>}
 </main>;
}
