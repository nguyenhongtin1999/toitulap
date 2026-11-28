import {CMS_MAX_BYTES,CMS_PUSH,CMS_READ,cmsArea,cmsRecordImage,parseCmsChannel,parseCmsRecord,type CmsChannel} from "../lib/guide-cms.ts";
import {isEditorialImageId} from "../lib/laundry-editorial.ts";
import {decodeNativeMedia,readNativeBounded,validNativeEditorialKey} from "./native-editorial-contract.ts";
type Obj={httpEtag:string;size:number;httpMetadata?:{contentType?:string};body:ReadableStream<Uint8Array>;text():Promise<string>;arrayBuffer():Promise<ArrayBuffer>};
type Bucket={get(key:string):Promise<Obj|null>;put(key:string,value:string|Uint8Array,options:{onlyIf:Headers;httpMetadata:{contentType:string}}):Promise<unknown|null>};
export type CmsFeedEnv={BUCKET?:Bucket;TTL_NATIVE_EDITORIAL_WRITE_KEY?:string};
const file=(area:string)=>"native/v2/"+area+"/current.json",mediaKey=(area:string,id:string,image:string)=>"native/v2/"+area+"/images/"+id+"/"+image;
function headers(request:Request){const h=new Headers({"Cache-Control":"no-store","X-Content-Type-Options":"nosniff",Vary:"Origin"}),origin=request.headers.get("Origin");if(origin&&["https://localhost","capacitor://localhost"].includes(origin))h.set("Access-Control-Allow-Origin",origin);return h;}
function json(request:Request,value:unknown,status=200){const h=headers(request);h.set("Content-Type","application/json; charset=utf-8");return new Response(request.method==="HEAD"?null:JSON.stringify(value),{status,headers:h});}
function authorized(request:Request,key:unknown){const token=request.headers.get("Authorization");if(!validNativeEditorialKey(key)||!token?.startsWith("Bearer "))return false;const value=token.slice(7);if(!validNativeEditorialKey(value))return false;let diff=0;for(let i=0;i<key.length;i++)diff|=key.charCodeAt(i)^value.charCodeAt(i);return diff===0;}
async function current(bucket:Bucket,area:Parameters<typeof parseCmsChannel>[0]){
 const o=await bucket.get(file(area));if(!o)return {channel:{schemaVersion:2,area,records:[]} as CmsChannel,etag:null};if(o.size>CMS_MAX_BYTES)throw new Error("Invalid channel size");const channel=parseCmsChannel(area,JSON.parse(await o.text()));if(!channel)throw new Error("Invalid channel");return {channel,etag:o.httpEtag};
}
export async function handleCmsFeed(request:Request,env:CmsFeedEnv):Promise<Response>{
 const url=new URL(request.url);try{
  if(url.search)return json(request,{error:"Not found"},404);
  if(url.pathname===CMS_PUSH){
   if(request.method!=="POST")return json(request,{error:"Method not allowed"},405);
   if(!authorized(request,env.TTL_NATIVE_EDITORIAL_WRITE_KEY))return json(request,{error:"Unauthorized"},401);
   if(!env.BUCKET)return json(request,{error:"Feed unavailable"},503);
   if(request.headers.get("Content-Type")?.split(";")[0]!=="application/json")return json(request,{error:"Expected JSON"},415);
   let value;try{value=JSON.parse(new TextDecoder("utf-8",{fatal:true}).decode(await readNativeBounded(request.body,440*1024)));}catch(e){return json(request,{error:"Invalid payload"},e instanceof RangeError?413:400);}
   const record=parseCmsRecord(value?.record);if(!record)return json(request,{error:"Invalid record"},400);
   const id=cmsRecordImage(record),image=id?decodeNativeMedia(value.image):null;if(id?!image:value.image!==null)return json(request,{error:"Invalid image"},400);
   for(let attempt=0;attempt<3;attempt++){
    const old=await current(env.BUCKET,record.area),prior=old.channel.records.find(r=>r.kind===record.kind&&r.id===record.id);
    if(prior&&prior.revision>=record.revision)return prior.revision===record.revision&&JSON.stringify(prior)===JSON.stringify(record)?json(request,{revision:record.revision}):json(request,{error:"Release conflict"},409);
    if(!prior&&old.channel.records.length>=256)return json(request,{error:"Channel full"},409);
    if(image&&id){const path=mediaKey(record.area,record.id,id),existing=await env.BUCKET.get(path);
     if(existing){const bytes=new Uint8Array(await existing.arrayBuffer());if(existing.httpMetadata?.contentType!==image.media.type||bytes.length!==image.bytes.length||bytes.some((b,i)=>b!==image.bytes[i]))return json(request,{error:"Image conflict"},409);}
     else if(!await env.BUCKET.put(path,image.bytes,{onlyIf:new Headers({"If-None-Match":"*"}),httpMetadata:{contentType:image.media.type}}))continue;
    }
    const next={...old.channel,records:[...old.channel.records.filter(r=>r.kind!==record.kind||r.id!==record.id),record]},text=JSON.stringify(next);
    if(new TextEncoder().encode(text).length>CMS_MAX_BYTES)return json(request,{error:"Channel full"},413);
    const onlyIf=old.etag?new Headers({"If-Match":old.etag}):new Headers({"If-None-Match":"*"});
    if(await env.BUCKET.put(file(record.area),text,{onlyIf,httpMetadata:{contentType:"application/json"}}))return json(request,{revision:record.revision},201);
   }
   return json(request,{error:"Release conflict"},409);
  }
  if(!url.pathname.startsWith(CMS_READ+"/"))return json(request,{error:"Not found"},404);
  const [area,...parts]=url.pathname.slice(CMS_READ.length+1).split("/").map(decodeURIComponent);if(!cmsArea(area))return json(request,{error:"Not found"},404);
  if(request.method==="OPTIONS"){const h=headers(request);h.set("Access-Control-Allow-Methods","GET, HEAD, OPTIONS");return new Response(null,{status:204,headers:h});}
  if(!["GET","HEAD"].includes(request.method))return json(request,{error:"Method not allowed"},405);if(!env.BUCKET)return json(request,{error:"Feed unavailable"},503);
  const {channel}=await current(env.BUCKET,area);if(!parts.length)return json(request,channel);
  if(parts.length!==3||parts[0]!=="images"||!isEditorialImageId(parts[2])||!channel.records.some(r=>r.id===parts[1]&&cmsRecordImage(r)===parts[2]))return json(request,{error:"Not found"},404);
  const image=await env.BUCKET.get(mediaKey(area,parts[1],parts[2]));if(!image)return json(request,{error:"Not found"},404);const h=headers(request);h.set("Content-Type",image.httpMetadata?.contentType??"application/octet-stream");return new Response(request.method==="HEAD"?null:image.body,{headers:h});
 }catch{return json(request,{error:"Feed unavailable"},503);}
}
