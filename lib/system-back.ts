export const SYSTEM_BACK_EVENT='ttl-system-back';

export type BackPointer={pointerId:number;clientX:number;clientY:number;timeStamp:number;isPrimary:boolean;button:number};
export type BackSwipe={pointerId:number;x:number;y:number;startedAt:number;cancelled:boolean};

/** This recognizer is used only by the narrow left edge; vertical pans stay native. */
export function startBackSwipe(pointer:BackPointer):BackSwipe|null{
 return pointer.isPrimary&&pointer.button===0?{pointerId:pointer.pointerId,x:pointer.clientX,y:pointer.clientY,startedAt:pointer.timeStamp,cancelled:false}:null;
}
export function moveBackSwipe(start:BackSwipe|null,pointer:BackPointer):BackSwipe|null{
 if(!start||pointer.pointerId!==start.pointerId||!pointer.isPrimary)return null;
 const dx=pointer.clientX-start.x,dy=Math.abs(pointer.clientY-start.y);
 return {...start,cancelled:start.cancelled||dx< -18||(dy>24&&dy>Math.abs(dx))};
}
export function finishBackSwipe(start:BackSwipe|null,pointer:BackPointer):boolean{
 if(!start||start.cancelled||!pointer.isPrimary||pointer.pointerId!==start.pointerId)return false;
 const dx=pointer.clientX-start.x,dy=Math.abs(pointer.clientY-start.y),duration=pointer.timeStamp-start.startedAt;
 return duration>=0&&duration<=1000&&dx>=64&&dx>dy*1.7;
}

/** The painted modal gets Back before the page beneath it. Portals remain in this shell. */
export function topSystemBackModal(root:HTMLElement):HTMLElement|null{
 const view=root.ownerDocument.defaultView;
 const modals=Array.from(root.querySelectorAll<HTMLElement>('[role="dialog"][aria-modal="true"],[role="alertdialog"][aria-modal="true"]'))
  .filter(node=>!node.closest('[inert],[hidden],[aria-hidden="true"]')&&node.getClientRects().length>0);
 const layer=(node:HTMLElement)=>{
  let z=0;
  for(let element:HTMLElement|null=node;element&&element!==root;element=element.parentElement){
   const next=Number.parseInt(view?.getComputedStyle(element).zIndex||'',10);
   if(Number.isFinite(next))z=next;
  }
  return z;
 };
 return modals.map((node,index)=>({node,index,z:layer(node)})).sort((a,b)=>a.z-b.z||a.index-b.index).at(-1)?.node??null;
}

export function listenSystemBack(target:HTMLElement,onBack:()=>void):()=>void{
 const back=(event:Event)=>{event.preventDefault();event.stopPropagation();onBack();};
 target.addEventListener(SYSTEM_BACK_EVENT,back);
 return ()=>target.removeEventListener(SYSTEM_BACK_EVENT,back);
}

export function dispatchSystemBack(root:HTMLElement,onPageBack:(modalOpen:boolean)=>void):void{
 const modal=topSystemBackModal(root),EventType=root.ownerDocument.defaultView?.Event;
 if(modal&&EventType){
  const event=new EventType(SYSTEM_BACK_EVENT,{bubbles:true,cancelable:true});
  modal.dispatchEvent(event);
  if(event.defaultPrevented)return;
 }
 onPageBack(Boolean(modal));
}
