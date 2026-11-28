import {CMS_MAX_BYTES,CMS_PUSH,CMS_READ,parseCmsChannel,type CmsRecord} from "../lib/guide-cms.ts";
import type {EditorialArea} from "../lib/laundry-editorial.ts";
import {readNativeBounded,type NativeEditorialBundle} from "./native-editorial-contract.ts";
import type {NativeEditorialTarget} from "./native-editorial-publish.ts";
export async function readCmsNative(target:NativeEditorialTarget,area:EditorialArea){
 const abort=new AbortController(),timer=setTimeout(()=>abort.abort(),6000);
 try{const r=await fetch(new URL(CMS_READ+"/"+area,target.url),{credentials:"omit",redirect:"error",cache:"no-store",signal:abort.signal});
 if(!r.ok||!r.headers.get("Content-Type")?.includes("application/json")){void r.body?.cancel().catch(()=>{});return null;}
 return parseCmsChannel(area,JSON.parse(new TextDecoder("utf-8",{fatal:true}).decode(await readNativeBounded(r.body,CMS_MAX_BYTES))));}
 catch{return null;}finally{clearTimeout(timer);}
}
export async function deliverCmsRecord(target:NativeEditorialTarget,record:CmsRecord,image:NativeEditorialBundle["image"]):Promise<"sent"|"conflict"|"unavailable">{
 const abort=new AbortController(),timer=setTimeout(()=>abort.abort(),10000);
 try{const r=await fetch(new URL(CMS_PUSH,target.url),{method:"POST",credentials:"omit",redirect:"error",signal:abort.signal,headers:{"Content-Type":"application/json",Authorization:"Bearer "+target.key},body:JSON.stringify({record,image})});
 if(r.status===409)return "conflict";if(!r.ok)return "unavailable";
 return JSON.parse(new TextDecoder().decode(await readNativeBounded(r.body,2048))).revision===record.revision?"sent":"unavailable";}
 catch{return "unavailable";}finally{clearTimeout(timer);}
}
