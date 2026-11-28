'use client';
import {useEffect,useRef,useState} from 'react';
import {KITCHEN_PROGRESS_KEY,kitchenCheckpoint,parseKitchenCheckpoint,type KitchenCheckpoint} from '../lib/mini-kitchen-progress';
import type {KitchenState} from '../lib/mini-kitchen-state';

export function useMiniKitchenProgress(state:KitchenState){
 const [pending,setPending]=useState<KitchenCheckpoint|null>(null),[available,setAvailable]=useState(true),last=useRef(''),ready=useRef(false),current=useRef<KitchenCheckpoint|null>(null);
 useEffect(()=>{try{const raw=window.localStorage.getItem(KITCHEN_PROGRESS_KEY);current.current=parseKitchenCheckpoint(raw);setPending(current.current);}catch{setAvailable(false);}ready.current=true;},[]);
 const draft=kitchenCheckpoint(state,0),signature=draft?JSON.stringify(draft):'',finished=state.done&&!!(state.recipe||state.technique)&&!draft;
 useEffect(()=>{
  if(!ready.current)return;
  try{
   if(finished){window.localStorage.removeItem(KITCHEN_PROGRESS_KEY);current.current=null;last.current='';setPending(null);}
   else if(signature&&signature!==last.current){const checkpoint={...JSON.parse(signature),updatedAt:Date.now()};window.localStorage.setItem(KITCHEN_PROGRESS_KEY,JSON.stringify(checkpoint));current.current=checkpoint;last.current=signature;setPending(null);}
  }catch{setAvailable(false);}
 },[signature,finished]);
 const active=!!(state.recipe||state.technique||state.lesson);
 useEffect(()=>{if(!active&&ready.current)setPending(current.current);},[active]);
 return {pending,available,dismiss:()=>{setPending(null);current.current=null;try{window.localStorage.removeItem(KITCHEN_PROGRESS_KEY);}catch{setAvailable(false);}last.current='';},hide:()=>setPending(null)};
}
