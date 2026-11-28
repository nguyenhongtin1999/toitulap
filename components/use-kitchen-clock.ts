'use client';
import {useEffect,useState} from 'react';

/** Refresh from the real deadline, then stop scheduling once it is reached. */
export function useKitchenClock(deadline:number|null|undefined){
 const [now,setNow]=useState(Date.now);
 useEffect(()=>{
  let handle:number|undefined;
  const refresh=()=>{
   if(handle!==undefined)window.clearTimeout(handle);handle=undefined;
   const current=Date.now();setNow(current);
   if(deadline!=null&&current<deadline)handle=window.setTimeout(refresh,Math.min(500,deadline-current));
  };
  refresh();if(deadline==null)return;
  document.addEventListener('visibilitychange',refresh);
  return()=>{if(handle!==undefined)window.clearTimeout(handle);document.removeEventListener('visibilitychange',refresh);};
 },[deadline]);
 return now;
}
