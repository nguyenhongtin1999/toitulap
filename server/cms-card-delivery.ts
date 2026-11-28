import {CMS_CARD_ADMIN,cmsArea,type CmsCardRelease} from "../lib/guide-cms.ts";
import {editorialCardsFor} from "../lib/editorial-directory.ts";
import {EDITORIAL_IMAGE_MAX,parseCardEntry} from "../lib/laundry-editorial.ts";
import {HttpError,bodyJson} from "./account-service.ts";
import {editorialErrorBody,requireOwner,checkAdminMutation,acceptCode,type EditorialEnv} from "./editorial-service.ts";
import {isEditorialMfaKey} from "./editorial-mfa.ts";
import {makeNativeMedia,readNativeBounded} from "./native-editorial-contract.ts";
import {nativeEditorialTarget} from "./native-editorial-publish.ts";
import {deliverCmsRecord,readCmsNative} from "./guide-cms-transport.ts";
function fail(status:number,text:string):never{throw new HttpError(status,text);}
const reply=(data:unknown,status=200)=>Response.json(data,{status,headers:{"Cache-Control":"no-store, private","Vary":"Cookie","X-Content-Type-Options":"nosniff"}});
export async function handleCmsCardDelivery(request:Request,env:EditorialEnv,now=Date.now()){
 try{const actor=await requireOwner(request,env),url=new URL(request.url),[area,id,action,...extra]=url.pathname.slice(CMS_CARD_ADMIN.length+1).split("/").map(decodeURIComponent);
  const card=cmsArea(area)?editorialCardsFor(area).find(c=>c.id===id):null;if(!card||extra.length||url.search)fail(404,"Không tìm thấy thẻ.");
  const target=nativeEditorialTarget(env);if(!target)return reply({state:"not-configured"});
  if(request.method==="GET"&&action==="status"){const c=await readCmsNative(target,card.area);return reply(c?{state:"ready",revision:c.records.find(r=>r.kind==="card"&&r.id===card.id)?.revision??0}:{state:"unavailable"});}
  if(request.method!=="POST"||action!=="send")fail(405,"Hành động không hợp lệ.");checkAdminMutation(request);
  const db=env.DB??fail(503,"Kho nội dung chưa sẵn sàng."),input=await bodyJson(request,2048);
  const row=await db.prepare("SELECT revision,entry_json,published_at FROM editorial_releases WHERE content_key=? ORDER BY revision DESC LIMIT 1").bind(card.key).first<{revision:number;entry_json:string;published_at:number}>();
  if(!row||input?.expectedLiveRevision!==row.revision)fail(409,"Xuất bản thẻ và kiểm tra lại phiên bản web trước khi gửi.");
  const entry=parseCardEntry(JSON.parse(row.entry_json),card);if(!entry)fail(409,"Bản xuất bản không hợp lệ.");const mfa=env.TTL_CONTENT_MFA_KEY;if(!isEditorialMfaKey(mfa))fail(503,"Xác thực hai bước chưa sẵn sàng.");await acceptCode(db,actor.subject,mfa,input.code,now,false);
  const latest=await db.prepare("SELECT MAX(revision) AS revision FROM editorial_releases WHERE content_key=?").bind(card.key).first<{revision:number}>();if(latest?.revision!==row.revision)fail(409,"Bản web vừa thay đổi. Hãy tải lại.");
  let image=null;if(entry.imageId){const o=await env.BUCKET?.get("editorial/"+card.key+"/"+entry.imageId);if(!o)fail(409,"Ảnh không còn sẵn sàng.");image=makeNativeMedia(await readNativeBounded(o.body,EDITORIAL_IMAGE_MAX),o.httpMetadata?.contentType);if(!image)fail(409,"Ảnh không hợp lệ.");}
  const record:CmsCardRelease={kind:"card",area:card.area,id:card.id,revision:row.revision,publishedAt:row.published_at,snapshot:{schemaVersion:1,revision:row.revision,entry}};
  const result=await deliverCmsRecord(target,record,image);if(result!=="sent")fail(result==="conflict"?409:503,result==="conflict"?"Kho bản cài đã có một bản mới hơn hoặc nội dung không khớp.":"Chưa gửi được đến bản cài. Thử lại với mã mới.");
  return reply({state:"ready",revision:row.revision});
 }catch(e){return e instanceof HttpError?reply(editorialErrorBody(e),e.status):reply({error:"Chưa đồng bộ được thẻ. Hãy thử lại."},503);}
}
