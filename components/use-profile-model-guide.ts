'use client';
import {useEffect,useRef,type RefObject} from 'react';
import type {ProfileModelId} from '../lib/profile-models';

export type ProfileModelGuideLaunch={model:ProfileModelId;app:string;owner:string;nonce:number};
const SELECTORS:Record<ProfileModelId,string>={fridge:'.mini-fridge-model',washer:'.la-machine-model',kitchen:'.mini-kitchen-model',wardrobe:'.wardrobe-figure',suitcase:'.packing-colorfigure'};
/** Navigation only: open the original model, never start a course or change its data. */
export function useProfileModelGuide(launch:ProfileModelGuideLaunch|null,activeApp:string|null,owner:string,scroll:RefObject<HTMLElement|null>,onHandled:()=>void){
  const handled=useRef(onHandled);handled.current=onHandled;
  useEffect(()=>{
    if(!launch||launch.owner!==owner||launch.app!==activeApp)return;
    let closed=false,frame=0,observer:MutationObserver|null=null;
    const reveal=()=>{
      const root=scroll.current,target=root?.querySelector<HTMLElement>(SELECTORS[launch.model]);if(!root||!target||closed)return false;
      root.scrollTo({top:Math.max(0,target.getBoundingClientRect().top-root.getBoundingClientRect().top+root.scrollTop-126),behavior:'instant'});
      target.tabIndex=-1;target.focus({preventScroll:true});observer?.disconnect();handled.current();return true;
    };
    frame=requestAnimationFrame(()=>{frame=requestAnimationFrame(()=>{if(reveal())return;const root=scroll.current;if(root){observer=new MutationObserver(()=>reveal());observer.observe(root,{childList:true,subtree:true});}});});
    const timeout=setTimeout(()=>{observer?.disconnect();handled.current();},2500);
    return()=>{closed=true;cancelAnimationFrame(frame);clearTimeout(timeout);observer?.disconnect();};
  },[launch?.nonce,activeApp,owner,scroll]);
}
