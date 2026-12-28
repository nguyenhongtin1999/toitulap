'use client';
import {useCallback,useEffect,useRef,useState} from 'react';
import {emptyFocus,focusRemaining,focusClockJump,isTaskFocus} from '../lib/focus-session.mjs';
import {focusDeviceKey,readFocusDevice,writeFocusDevice} from '../lib/focus-device.mjs';
import {createRecordId} from '../lib/record-id.mjs';
import type {FocusRecord} from '../lib/focus-types';
type Loaded={owner:string;raw:string|null;value:FocusRecord;ready:boolean;error:string};
export function useFocusSession(owner:string,enabled:boolean,locked:boolean){
 const [loaded,setLoaded]=useState<Loaded>({owner:'',raw:null,value:emptyFocus(),ready:false,error:''}),[at,setAt]=useState(0);
 const state=useRef(loaded),scope=useRef({owner,enabled,locked}),queue=useRef(Promise.resolve());scope.current={owner,enabled,locked};
 const update=(next:Loaded)=>{state.current=next;setLoaded(next);};
 const reload=useCallback(()=>{
  if(!enabled||locked)return;let raw:string|null=null;
  try{raw=localStorage.getItem(focusDeviceKey(owner));const found=readFocusDevice(localStorage,owner);
   update({owner,...found,ready:true,error:''});setAt(Date.now());
  }catch(e){update({owner,raw,value:emptyFocus(),ready:false,error:e instanceof Error?e.message:'Chưa mở được đồng hồ. Hãy thử lại sau một chút.'});}
 },[owner,enabled,locked]);
 const latestReload=useRef(reload);latestReload.current=reload;
 useEffect(()=>{reload();},[reload]);
 const send=useCallback((command:Record<string,unknown>):Promise<FocusRecord|null>=>{
  const requested=scope.current.owner,target=state.current.value.session?.id;
  let result:FocusRecord|null=null;
  const job=async()=>{
   const current=state.current;
   if(scope.current.owner!==requested||!scope.current.enabled||scope.current.locked||current.owner!==requested||!current.ready)return;
   // Draft keystrokes may queue; session controls must still refer to the same session.
   if(command.type!=='draft'&&command.type!=='prepare'&&command.type!=='sound'&&target!==current.value.session?.id)return;
   try{
    const saved=await writeFocusDevice(localStorage,requested,current.raw,{...command,revision:current.value.revision,opId:createRecordId()},Date.now,navigator.locks,()=>scope.current.owner===requested&&scope.current.enabled&&!scope.current.locked);
    if(scope.current.owner!==requested||scope.current.locked)return;
    result=saved.value;update({...current,...saved,error:''});setAt(Date.now());
   }catch(e){if(scope.current.owner!==requested)return;
    // Cửa sổ khác vừa đổi phiên: nhận ngay bản mới để lần chạm sau dùng được.
    let changed=false;try{changed=localStorage.getItem(focusDeviceKey(requested))!==current.raw;}catch{}
    if(changed)latestReload.current();else update({...current,error:e instanceof Error?e.message:'Chưa lưu được. Hãy thử lại.'});}
  };
  const promise=queue.current.then(job,job);queue.current=promise.catch(()=>{});return promise.then(()=>result);
 },[]);
 useEffect(()=>{
  if(!enabled||locked||loaded.owner!==owner||!loaded.ready)return;
  // Phiên đổi ở cửa sổ khác thì cửa sổ này theo luôn, để hai nơi cùng một đồng hồ.
  const changed=(e:StorageEvent)=>{if(e.key===focusDeviceKey(owner)&&e.newValue!==state.current.raw)latestReload.current();};
  window.addEventListener('storage',changed);return()=>window.removeEventListener('storage',changed);
 },[owner,enabled,locked,loaded.ready,loaded.owner]);
 useEffect(()=>{
  if(!enabled||locked||loaded.owner!==owner||!loaded.ready||loaded.value.session?.state!=='running')return;
  let wall=Date.now(),mono=performance.now(),busy=false;
  const tick=()=>{const current=state.current,s=current.value.session,now=Date.now(),monotonic=performance.now();setAt(now);
   if(s?.state==='running'&&!busy){/* Khoá màn hình rồi mở lại thì giờ vẫn trôi như thường; chỉ dừng khi giờ máy bị vặn lùi. */const jump=focusClockJump(now-wall,monotonic-mono)&&now<wall;if(jump||now<s.updatedAt-1000||focusRemaining(current.value,now)===0){busy=true;void send(jump?{type:'clock-review',seconds:focusRemaining(current.value,wall)}:{type:'reconcile'}).finally(()=>{busy=false;});}}
   wall=now;mono=monotonic;
  };
  tick();const timer=window.setInterval(tick,1000);const visible=()=>{if(!document.hidden)tick();};window.addEventListener('focus',visible);document.addEventListener('visibilitychange',visible);
  return()=>{window.clearInterval(timer);window.removeEventListener('focus',visible);document.removeEventListener('visibilitychange',visible);};
 },[owner,enabled,locked,loaded.owner,loaded.ready,loaded.value.revision,send]);
 // Phiên cũ không gắn với việc nào mà đang chờ xem lại giờ: giữ phần còn lại ở trạng thái tạm dừng, để đồng hồ vẫn hiện và dừng hẳn được.
 const session=loaded.value.session,review=enabled&&!locked&&loaded.owner===owner&&loaded.ready&&session?.state==='review'&&!isTaskFocus(session.id)?session.id:'';
 useEffect(()=>{if(review)void send({type:'review-accept',seconds:Math.max(1,state.current.value.session?.remaining||1)});},[review,send]);
 const readable=enabled&&!locked&&loaded.owner===owner,ready=readable&&loaded.ready;
 const value:FocusRecord=readable?loaded.value:emptyFocus();
 const seconds=focusRemaining(value,at||Date.now());
 return {record:value,ready,seconds,running:ready&&value.session?.state==='running'&&seconds>0,error:readable?loaded.error:'',send,reload};
}
export type FocusController=ReturnType<typeof useFocusSession>;
