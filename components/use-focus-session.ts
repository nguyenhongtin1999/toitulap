'use client';
import {useCallback,useEffect,useRef,useState} from 'react';
import {appStorage} from '../lib/app-storage';
import {emptyFocus,focusRemaining,focusClockJump,isTaskFocus,legacyFocusSeconds} from '../lib/focus-session.mjs';
import {focusDeviceKey,readFocusDevice,writeFocusDevice} from '../lib/focus-device.mjs';
import {createRecordId} from '../lib/record-id.mjs';
import type {FocusRecord} from '../lib/focus-types';
type Loaded={owner:string;raw:string|null;value:FocusRecord;ready:boolean;error:string;conflict:boolean;legacy:number|null};
export function useFocusSession(owner:string,enabled:boolean,locked:boolean){
 const [loaded,setLoaded]=useState<Loaded>({owner:'',raw:null,value:emptyFocus(),ready:false,error:'',conflict:false,legacy:null}),[at,setAt]=useState(0);
 const state=useRef(loaded),scope=useRef({owner,enabled,locked}),queue=useRef(Promise.resolve());scope.current={owner,enabled,locked};
 const update=(next:Loaded)=>{state.current=next;setLoaded(next);};
 const reload=useCallback(()=>{
  if(!enabled||locked)return;let raw:string|null=null;
  try{raw=localStorage.getItem(focusDeviceKey(owner));const found=readFocusDevice(localStorage,owner);let legacy:number|null=null;if(raw===null){try{legacy=legacyFocusSeconds(JSON.parse(appStorage.getItem('ttl-os-tool-state')||'null'));}catch{}}
   update({owner,...found,ready:true,error:'',conflict:false,legacy});setAt(Date.now());
  }catch(e){update({owner,raw,value:emptyFocus(),ready:false,error:e instanceof Error?e.message:'Chưa mở được Focus.',conflict:false,legacy:null});}
 },[owner,enabled,locked]);
 useEffect(()=>{reload();},[reload]);
 const send=useCallback((command:Record<string,unknown>):Promise<FocusRecord|null>=>{
  const requested=scope.current.owner,target=state.current.value.session?.id;
  let result:FocusRecord|null=null;
  const job=async()=>{
   const current=state.current;
   if(scope.current.owner!==requested||!scope.current.enabled||scope.current.locked||current.owner!==requested||!current.ready||current.conflict)return;
   // Draft keystrokes may queue; session controls must still refer to the same session.
   if(command.type!=='draft'&&command.type!=='prepare'&&command.type!=='sound'&&target!==current.value.session?.id)return;
   try{
    const saved=await writeFocusDevice(localStorage,requested,current.raw,{...command,revision:current.value.revision,opId:createRecordId()},Date.now,navigator.locks,()=>scope.current.owner===requested&&scope.current.enabled&&!scope.current.locked);
    if(scope.current.owner!==requested||scope.current.locked)return;
    result=saved.value;update({...current,...saved,error:'',legacy:null});setAt(Date.now());
   }catch(e){if(scope.current.owner!==requested)return;const error=e instanceof Error?e.message:'Chưa lưu được phiên. Giữ nội dung và thử lại.';let conflict=false;try{conflict=localStorage.getItem(focusDeviceKey(requested))!==current.raw;}catch{}update({...current,error,conflict});}
  };
  const promise=queue.current.then(job,job);queue.current=promise.catch(()=>{});return promise.then(()=>result);
 },[]);
 useEffect(()=>{
  if(!enabled||locked||loaded.owner!==owner||!loaded.ready)return;
  const changed=(e:StorageEvent)=>{if(e.key!==focusDeviceKey(owner))return;const current=state.current;if(e.newValue!==current.raw)update({...current,conflict:true,error:'Phiên đã đổi ở cửa sổ khác. Hãy mở bản mới trước khi điều khiển.'});};
  window.addEventListener('storage',changed);return()=>window.removeEventListener('storage',changed);
 },[owner,enabled,locked,loaded.ready,loaded.owner]);
 useEffect(()=>{
  if(!enabled||locked||loaded.owner!==owner||!loaded.ready||loaded.conflict||loaded.value.session?.state!=='running')return;
  let wall=Date.now(),mono=performance.now(),busy=false;
  const tick=()=>{const current=state.current,s=current.value.session,now=Date.now(),monotonic=performance.now();setAt(now);
   if(s?.state==='running'&&!busy){/* Phiên mở từ trang Việc: khoá màn hình rồi mở lại thì giờ vẫn trôi như thường, không bắt xem lại giờ. */const jump=focusClockJump(now-wall,monotonic-mono)&&!(isTaskFocus(s.id)&&now>=wall);if(jump||now<s.updatedAt-1000||focusRemaining(current.value,now)===0){busy=true;void send(jump?{type:'clock-review',seconds:focusRemaining(current.value,wall)}:{type:'reconcile'}).finally(()=>{busy=false;});}}
   wall=now;mono=monotonic;
  };
  tick();const timer=window.setInterval(tick,1000);const visible=()=>{if(!document.hidden)tick();};window.addEventListener('focus',visible);document.addEventListener('visibilitychange',visible);
  return()=>{window.clearInterval(timer);window.removeEventListener('focus',visible);document.removeEventListener('visibilitychange',visible);};
 },[owner,enabled,locked,loaded.owner,loaded.ready,loaded.conflict,loaded.value.revision,send]);
 const readable=enabled&&!locked&&loaded.owner===owner,ready=readable&&loaded.ready&&!loaded.conflict;
 const value:FocusRecord=readable?loaded.value:emptyFocus();
 const seconds=focusRemaining(value,at||Date.now());
 return {record:value,ready,seconds,running:ready&&value.session?.state==='running'&&seconds>0,error:readable?loaded.error:'',conflict:readable&&loaded.conflict,raw:readable?loaded.raw:null,legacy:readable?loaded.legacy:null,send,reload};
}
export type FocusController=ReturnType<typeof useFocusSession>;
