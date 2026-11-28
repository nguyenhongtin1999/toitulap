"use client";
import {useEffect,useState} from "react";
import {CMS_MAX_BYTES,CMS_READ,mergeCmsChannel,parseCmsChannel,type CmsChannel} from "../lib/guide-cms";
import {isNativeEditorialClient,readEditorialOrigin} from "../lib/editorial-client";
import type {EditorialArea} from "../lib/laundry-editorial";
export function useCmsChannel(area:EditorialArea,enabled=true){
 const [display,setDisplay]=useState<CmsChannel|null>(null);
 useEffect(()=>{
  const origin=readEditorialOrigin();if(!enabled||!origin||typeof window==="undefined")return;
  const cache="editorial.ttl:v2:"+origin+":"+area;let active=true,current:CmsChannel={schemaVersion:2,area,records:[]},pending:AbortController|null=null,checked=0;
  try{const parsed=parseCmsChannel(area,JSON.parse(localStorage.getItem(cache)??"null"));if(parsed){current=parsed;setDisplay(current);}}catch{/* Use bundled content. */}
  const refresh=()=>{
   if(pending||navigator.onLine===false||Date.now()-checked<10000)return;checked=Date.now();const controller=new AbortController();pending=controller;const timer=setTimeout(()=>controller.abort(),7000);
   void fetch(new URL(CMS_READ+"/"+area,origin),{cache:"no-store",credentials:isNativeEditorialClient()?"omit":"same-origin",redirect:"error",signal:controller.signal}).then(async r=>{
    if(!r.ok||!r.headers.get("Content-Type")?.includes("application/json"))return;
    const reader=r.body?.getReader();if(!reader)return;const chunks:Uint8Array[]=[];let total=0;
    try{while(true){const {done,value}=await reader.read();if(done)break;total+=value.length;if(total>CMS_MAX_BYTES){await reader.cancel();return;}chunks.push(value);}}finally{reader.releaseLock();}
    const bytes=new Uint8Array(total);let at=0;for(const chunk of chunks){bytes.set(chunk,at);at+=chunk.length;}
    const next=parseCmsChannel(area,JSON.parse(new TextDecoder("utf-8",{fatal:true}).decode(bytes)));if(!active||!next)return;
    current=mergeCmsChannel(current,next);setDisplay(current);try{localStorage.setItem(cache,JSON.stringify(current));}catch{/* In-memory fallback. */}
   }).catch(()=>{}).finally(()=>{clearTimeout(timer);pending=null;});
  };
  const online=()=>{checked=0;refresh();},resume=()=>{if(document.visibilityState==="visible")refresh();};
  refresh();window.addEventListener("online",online);window.addEventListener("focus",resume);document.addEventListener("visibilitychange",resume);
  return()=>{active=false;pending?.abort();window.removeEventListener("online",online);window.removeEventListener("focus",resume);document.removeEventListener("visibilitychange",resume);};
 },[area,enabled]);
 return enabled&&display?.area===area?display:null;
}
