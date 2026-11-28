import {CMS_ADMIN,CMS_READ,blankCmsGuide,cmsArea,cmsPublishIssues,cmsReviewDay,cmsRaw,cmsRecordImage,cmsText,guideArea,isCmsGuideId,parseCmsGuide,type CmsAdmin,type CmsChannel,type CmsGuide,type CmsGuideRelease,type CmsSummary,type CmsVisibility,type GuideArea} from "../lib/guide-cms.ts";
import {editorialCardsFor,editorialWebCard} from "../lib/editorial-directory.ts";
import {EDITORIAL_IMAGE_MAX,isEditorialImageId,isEditorialRevision,parseCardEntry,type EditorialArea} from "../lib/laundry-editorial.ts";
import {HttpError,bodyJson,boundedBody} from "./account-service.ts";
import {editorialErrorBody,acceptCode,authenticator,checkAdminMutation,requireOwner,type EditorialEnv} from "./editorial-service.ts";
import {isEditorialMfaKey} from "./editorial-mfa.ts";
import {makeNativeMedia,rasterMime,readNativeBounded} from "./native-editorial-contract.ts";
import {nativeEditorialTarget} from "./native-editorial-publish.ts";
import {deliverCmsRecord,readCmsNative} from "./guide-cms-transport.ts";
type Draft={revision:number;entry_json:string;updated_at:number};
type Release={revision:number;entry_json:string;published_at:number;actor:string;restored_from:number|null};
const key=(id:string)=>"cms-guide:"+id,columns="revision,entry_json,published_at,actor,restored_from";
function fail(status:number,message:string):never{throw new HttpError(status,message);}
const responseHeaders={"Cache-Control":"no-store, private","X-Content-Type-Options":"nosniff","Vary":"Cookie"};
const reply=(data:unknown,status=200)=>Response.json(data,{status,headers:responseHeaders});
function stored(row:Release){const d=JSON.parse(row.entry_json),document=parseCmsGuide(d.document);if(!document||!["visible","hidden","withdrawn"].includes(d.visibility))throw new Error("Invalid release");return {document,visibility:d.visibility as CmsVisibility};}
function release(id:string,area:GuideArea,row:Release,reader=false):CmsGuideRelease{const d=stored(row);return {kind:"guide",id,area,revision:row.revision,publishedAt:row.published_at,visibility:d.visibility,document:reader&&d.visibility==="withdrawn"?null:d.document};}
const latest=(db:D1Database,id:string)=>db.prepare("SELECT "+columns+" FROM editorial_releases WHERE content_key=? ORDER BY revision DESC LIMIT 1").bind(key(id)).first<Release>();
const draft=(db:D1Database,id:string)=>db.prepare("SELECT revision,entry_json,updated_at FROM editorial_drafts WHERE content_key=?").bind(key(id)).first<Draft>();
const currentRows=(db:D1Database,area:GuideArea)=>db.prepare("SELECT r.content_key,r.revision,r.entry_json,r.published_at,r.actor,r.restored_from FROM editorial_releases r WHERE r.content_key LIKE ? AND r.revision=(SELECT MAX(p.revision) FROM editorial_releases p WHERE p.content_key=r.content_key) LIMIT 200").bind(key(area+":%")).all<Release&{content_key:string}>();
async function exists(db:D1Database,area:GuideArea,id:string){return isCmsGuideId(area,id)&&(!!editorialWebCard(area,cmsRaw(id))||!!await db.prepare("SELECT id FROM cms_guide_items WHERE id=? AND area=?").bind(id,area).first());}
const imageKey=(doc:CmsGuide,imageId:string)=>doc.imageScope==="legacy"?"editorial/"+editorialWebCard(doc.area,cmsRaw(doc.id))!.key+"/"+imageId:"cms-guides/"+doc.id+"/"+imageId;
async function imageExists(env:EditorialEnv,d:CmsGuide){if(d.imageId){const object=await env.BUCKET?.get(imageKey(d,d.imageId));if(!object)fail(400,"Ảnh chưa có trong kho. Hãy chọn lại ảnh.");void object.body?.cancel().catch(()=>{});}}
async function state(db:D1Database,env:EditorialEnv,subject:string,area:GuideArea,id:string):Promise<CmsAdmin>{
 const card=editorialWebCard(area,cmsRaw(id));
 const [d,h,a,ld,ll]=await Promise.all([draft(db,id),db.prepare("SELECT "+columns+" FROM editorial_releases WHERE content_key=? ORDER BY revision DESC LIMIT 24").bind(key(id)).all<Release>(),authenticator(db,subject),
  card?db.prepare("SELECT entry_json FROM editorial_drafts WHERE content_key=?").bind(card.key).first<{entry_json:string}>():null,card?db.prepare("SELECT entry_json FROM editorial_releases WHERE content_key=? ORDER BY revision DESC LIMIT 1").bind(card.key).first<{entry_json:string}>():null]);
 const doc=d&&parseCmsGuide(JSON.parse(d.entry_json));if(d&&!doc)throw new Error("Invalid draft");
 return {id,area,custom:!card,draft:d?{revision:d.revision,document:doc!,updatedAt:d.updated_at}:null,live:h.results[0]?release(id,area,h.results[0]):null,
  history:h.results.map(row=>{const s=stored(row);return {revision:row.revision,title:s.document.title,visibility:s.visibility,publishedAt:row.published_at,actor:row.actor,restoredFrom:row.restored_from};}),authenticator:a?.enabled_at==null?"setup":"enabled",nativeConfigured:!!nativeEditorialTarget(env),
  legacy:card?{draft:ld?parseCardEntry(JSON.parse(ld.entry_json),card):null,live:ll?parseCardEntry(JSON.parse(ll.entry_json),card):null}:null};
}
export async function guideCatalogue(db:D1Database,area:GuideArea):Promise<{summary:CmsSummary;draftDocument:CmsGuide|null;live:CmsGuideRelease|null}[]>{
 const [custom,drafts,releases]=await Promise.all([db.prepare("SELECT id,title,category FROM cms_guide_items WHERE area=? ORDER BY created_at,id LIMIT 100").bind(area).all<{id:string;title:string;category:string}>(),
  db.prepare("SELECT content_key,revision,entry_json,updated_at FROM editorial_drafts WHERE content_key LIKE ?").bind(key(area+":%")).all<Draft&{content_key:string}>(),currentRows(db,area)]);
 const ds=new Map(drafts.results.map(d=>[d.content_key,d])),rs=new Map(releases.results.map(r=>[r.content_key,r]));
 const all=[...editorialCardsFor(area).map(c=>({id:c.id,title:c.bundled.entry.label,category:c.group,custom:false})),...custom.results.map(c=>({...c,custom:true}))];
 return all.map(item=>{
  const d=ds.get(key(item.id)),r=rs.get(key(item.id)),live=r?release(item.id,area,r):null;
  const draftDocument=d?parseCmsGuide(JSON.parse(d.entry_json)):null;
  if(d&&!draftDocument)throw new Error("Invalid guide draft");
  const doc=draftDocument??live?.document;
  return {summary:{...item,title:doc?.title??item.title,category:doc?.category??item.category,draftRevision:d?.revision??0,
   liveRevision:live?.revision??0,visibility:live?.visibility??"bundled",updatedAt:d?.updated_at??r?.published_at??null},draftDocument,live};
 });
}
export async function cmsPublicChannel(db:D1Database,area:EditorialArea):Promise<CmsChannel>{
 const records:CmsChannel["records"]=[];
 if(guideArea(area))for(const row of (await currentRows(db,area)).results){const id=row.content_key.slice("cms-guide:".length);if(isCmsGuideId(area,id))records.push(release(id,area,row,true));}
 const cards=editorialCardsFor(area),byKey=new Map(cards.map(c=>[c.key,c]));
 const rows=await db.prepare("SELECT r.content_key,r.revision,r.entry_json,r.published_at FROM editorial_releases r WHERE r.content_key IN ("+cards.map(()=>"?").join(",")+") AND r.revision=(SELECT MAX(p.revision) FROM editorial_releases p WHERE p.content_key=r.content_key)").bind(...cards.map(c=>c.key)).all<Release&{content_key:string}>();
 for(const row of rows.results){const card=byKey.get(row.content_key)!,entry=parseCardEntry(JSON.parse(row.entry_json),card);if(!entry)throw new Error("Invalid card");records.push({kind:"card",area,id:card.id,revision:row.revision,publishedAt:row.published_at,snapshot:{schemaVersion:1,revision:row.revision,entry}});}
 return {schemaVersion:2,area,records};
}
async function insertRelease(db:D1Database,id:string,doc:CmsGuide,visibility:CmsVisibility,expected:number,actor:string,now:number,action:string,restored:number|null,draftRevision?:number){
 const sql="INSERT INTO editorial_releases(content_key,revision,entry_json,image_id,action,restored_from,published_at,actor) SELECT ?,?,?,?,?,?,?,? WHERE COALESCE((SELECT MAX(revision) FROM editorial_releases WHERE content_key=?),0)=?"+(draftRevision===undefined?"":" AND EXISTS(SELECT 1 FROM editorial_drafts WHERE content_key=? AND revision=?)");
 const args:unknown[]=[key(id),expected+1,JSON.stringify({document:doc,visibility}),visibility==="withdrawn"?null:doc.imageId,action,restored,now,actor,key(id),expected];if(draftRevision!==undefined)args.push(key(id),draftRevision);
 const r=await db.prepare(sql).bind(...args).run();if(Number(r.meta.changes)!==1)fail(409,"Bản nháp hoặc bản xuất bản vừa thay đổi. Hãy tải lại.");
}
export async function handleGuideCmsRequest(request:Request,env:EditorialEnv,now=Date.now()):Promise<Response>{
 try{
  const url=new URL(request.url),publicRead=url.pathname.startsWith(CMS_READ+"/"),root=publicRead?CMS_READ:CMS_ADMIN;
  const [area,raw,...rest]=url.pathname.slice(root.length+1).split("/").map(decodeURIComponent);
  if(!cmsArea(area))fail(404,"Không tìm thấy khu vực.");
  const actor=publicRead?null:await requireOwner(request,env),db=env.DB??fail(503,"Kho nội dung chưa sẵn sàng.");
  if(publicRead){
   if(request.method!=="GET"||url.search)fail(405,"Chỉ hỗ trợ đọc nội dung đã xuất bản.");
   const channel=await cmsPublicChannel(db,area);if(!raw)return reply(channel);
   if(raw!=="images"||rest.length!==2||!isEditorialImageId(rest[1]))fail(404,"Không tìm thấy ảnh.");
   const r=channel.records.find(r=>r.id===rest[0]&&cmsRecordImage(r)===rest[1]);if(!r)fail(404,"Không tìm thấy ảnh.");
   const image=r.kind==="guide"?imageKey(r.document!,rest[1]):"editorial/"+editorialCardsFor(area).find(c=>c.id===r.id)!.key+"/"+rest[1],object=await env.BUCKET?.get(image);if(!object)fail(404,"Không tìm thấy ảnh.");
   return new Response(object.body,{headers:{...responseHeaders,"Content-Type":object.httpMetadata?.contentType??"application/octet-stream"}});
  }
  if(!actor||!guideArea(area))fail(404,"Chọn một cẩm nang.");
  if(!raw&&request.method==="GET")return reply({area,items:(await guideCatalogue(db,area)).map(row=>row.summary)});
  if(request.method==="POST")checkAdminMutation(request);
  if(raw==="new"&&request.method==="POST"){
   const data=await bodyJson(request,2048),title=cmsText(data?.title,96,true),category=cmsText(data?.category,64,true);if(!title||!category)fail(400,"Nhập tiêu đề và nhóm nội dung.");
   const id=area+":cms_"+crypto.randomUUID(),doc=blankCmsGuide(area,id,title,category);
   const [created]=await db.batch([
    db.prepare("INSERT INTO cms_guide_items(id,area,title,category,created_at) SELECT ?,?,?,?,? WHERE (SELECT COUNT(*) FROM cms_guide_items WHERE area=?)<100").bind(id,area,title,category,now,area),
    db.prepare("INSERT INTO editorial_drafts(content_key,revision,entry_json,updated_at) SELECT ?,1,?,? WHERE EXISTS(SELECT 1 FROM cms_guide_items WHERE id=?)").bind(key(id),JSON.stringify(doc),now,id)]);
   if(Number(created.meta.changes)!==1)fail(409,"Khu vực này đã có 100 bài mới.");
   return reply(await state(db,env,actor.subject,area,id),201);
  }
  const id=area+":"+raw;if(!await exists(db,area,id))fail(404,"Không tìm thấy bài viết.");const suffix=rest.join("/");
  if(request.method==="GET"){
   if(!suffix)return reply(await state(db,env,actor.subject,area,id));
   if(suffix==="native-status"){const target=nativeEditorialTarget(env);if(!target)return reply({state:"not-configured"});const c=await readCmsNative(target,area);return reply(c?{state:"ready",revision:c.records.find(r=>r.kind==="guide"&&r.id===id)?.revision??0,checkedAt:now}:{state:"unavailable"});}
   if(rest[0]==="images"&&rest.length===2&&isEditorialImageId(rest[1])){let o=await env.BUCKET?.get("cms-guides/"+id+"/"+rest[1]);const card=editorialWebCard(area,raw);if(!o&&card)o=await env.BUCKET?.get("editorial/"+card.key+"/"+rest[1]);if(!o)fail(404,"Không tìm thấy ảnh.");return new Response(o.body,{headers:{...responseHeaders,"Content-Type":o.httpMetadata?.contentType??"application/octet-stream"}});}
   fail(404,"Không tìm thấy nội dung.");
  }
  if(request.method!=="POST")fail(405,"Hành động không được hỗ trợ.");
  if(suffix==="images"){const b=await boundedBody(request,EDITORIAL_IMAGE_MAX),type=rasterMime(b);if(!type||request.headers.get("Content-Type")!==type)fail(415,"Chọn ảnh PNG, JPG hoặc WebP hợp lệ.");const bucket=env.BUCKET??fail(503,"Kho ảnh chưa sẵn sàng."),imageId=crypto.randomUUID();await bucket.put("cms-guides/"+id+"/"+imageId,b.buffer,{httpMetadata:{contentType:type}});return reply({imageId},201);}
  const input=await bodyJson(request,64*1024);if(!input||typeof input!=="object"||Array.isArray(input))fail(400,"Yêu cầu không hợp lệ.");
  if(suffix==="draft"){
   const d=parseCmsGuide(input.document);if(!d||d.id!==id||d.area!==area||!isEditorialRevision(input.expectedDraftRevision))fail(400,"Kiểm tra lại nội dung bản nháp.");await imageExists(env,d);
   const r=input.expectedDraftRevision===0?await db.prepare("INSERT INTO editorial_drafts(content_key,revision,entry_json,updated_at) VALUES (?,1,?,?) ON CONFLICT(content_key) DO NOTHING").bind(key(id),JSON.stringify(d),now).run()
    :await db.prepare("UPDATE editorial_drafts SET revision=revision+1,entry_json=?,updated_at=? WHERE content_key=? AND revision=?").bind(JSON.stringify(d),now,key(id),input.expectedDraftRevision).run();
   if(Number(r.meta.changes)!==1)fail(409,"Bản nháp vừa thay đổi. Hãy tải lại.");return reply(await state(db,env,actor.subject,area,id));
  }
  if(!["publish","hide","withdraw","restore","native"].includes(suffix))fail(404,"Không tìm thấy hành động.");
  const current=await latest(db,id),revision=current?.revision??0;if(!isEditorialRevision(input.expectedLiveRevision)||input.expectedLiveRevision!==revision)fail(409,"Bản xuất bản vừa thay đổi. Hãy tải lại.");
  const mfa=env.TTL_CONTENT_MFA_KEY;if(!isEditorialMfaKey(mfa))fail(503,"Xác thực hai bước chưa sẵn sàng.");
  if(suffix==="native"){
   const target=nativeEditorialTarget(env);if(!target||!current)fail(409,"Xuất bản trên web trước khi gửi đến bản cài.");
   await acceptCode(db,actor.subject,mfa,input.code,now,false);if((await latest(db,id))?.revision!==revision)fail(409,"Bản xuất bản vừa thay đổi. Hãy tải lại.");
   const record=release(id,area,current,true),d=record.document;let media=null;
   if(d?.imageId){const o=await env.BUCKET?.get(imageKey(d,d.imageId));if(!o)fail(409,"Ảnh không còn sẵn sàng.");media=makeNativeMedia(await readNativeBounded(o.body,EDITORIAL_IMAGE_MAX),o.httpMetadata?.contentType);if(!media)fail(409,"Ảnh không hợp lệ.");}
   const result=await deliverCmsRecord(target,record,media);if(result!=="sent")fail(result==="conflict"?409:503,result==="conflict"?"Kho bản cài đã có bản mới hơn hoặc nội dung khác.":"Chưa gửi được đến bản cài. Thử lại với mã mới.");
   return reply({...await state(db,env,actor.subject,area,id),nativeSentRevision:revision});
  }
  let doc:CmsGuide|null,visibility:CmsVisibility="visible",restored:number|null=null,draftRevision:number|undefined;
  if(suffix==="restore"){if(!isEditorialRevision(input.targetRevision)||!input.targetRevision||input.targetRevision>=revision)fail(400,"Chọn một phiên bản cũ hơn.");const r=await db.prepare("SELECT "+columns+" FROM editorial_releases WHERE content_key=? AND revision=?").bind(key(id),input.targetRevision).first<Release>();if(!r)fail(404,"Không tìm thấy phiên bản.");({document:doc,visibility}=stored(r));restored=input.targetRevision;}
  else if(suffix==="publish"){const d=await draft(db,id);if(!d||d.revision!==input.expectedDraftRevision)fail(409,"Lưu bản nháp trước khi xuất bản.");doc=parseCmsGuide(JSON.parse(d.entry_json));draftRevision=d.revision;if(!doc)fail(400,"Bản nháp không hợp lệ.");const issues=cmsPublishIssues(doc,cmsReviewDay(now));if(input.reviewConfirmed!==true||issues.length)fail(400,issues.join(" ")||"Xác nhận đã rà soát nội dung và nguồn.");}
  else{doc=current?stored(current).document:parseCmsGuide(input.document);visibility=suffix==="hide"?"hidden":"withdrawn";if(!current&&!editorialWebCard(area,raw))fail(409,"Bài mới chưa xuất bản.");}
  if(!doc||doc.id!==id||doc.area!==area)fail(400,"Nội dung không hợp lệ.");if(visibility!=="withdrawn")await imageExists(env,doc);
  await acceptCode(db,actor.subject,mfa,input.code,now,false);await insertRelease(db,id,doc,visibility,revision,actor.email,now,suffix,restored,draftRevision);
  return reply(await state(db,env,actor.subject,area,id));
 }catch(e){if(e instanceof HttpError)return reply(editorialErrorBody(e),e.status);console.error("[guide-cms] Request failed",request.method);return reply({error:"Chưa xử lý được nội dung. Hãy thử lại."},503);}
}
