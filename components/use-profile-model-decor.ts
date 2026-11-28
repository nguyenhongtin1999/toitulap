'use client';
import {useEffect,useRef,useState} from 'react';
import {useAccount} from './account-provider';
import {modelDecorKey,normalizeModelDecor,parseModelDecorLibrary,type ModelDecor,type ModelDecorLibrary} from '../lib/profile-model-decor';
import type {ProfileModelId} from '../lib/profile-models';

export function useProfileModelDecor(){
  const account=useAccount(),owner=account.isMember?account.session.account!.id:'guest',currentOwner=useRef(owner);currentOwner.current=owner;
  const [state,setState]=useState<{owner:string;looks:ModelDecorLibrary;ready:boolean}>({owner,looks:{},ready:false}),latest=useRef(state);latest.current=state;
  useEffect(()=>{
    let looks:ModelDecorLibrary={};try{looks=parseModelDecorLibrary(localStorage.getItem(modelDecorKey(owner)));}catch{}
    const next={owner,looks,ready:true};latest.current=next;setState(next);
    const storage=(event:StorageEvent)=>{if(event.key!==modelDecorKey(owner))return;const value={owner,looks:parseModelDecorLibrary(event.newValue),ready:true};latest.current=value;setState(value);};window.addEventListener('storage',storage);return()=>window.removeEventListener('storage',storage);
  },[owner]);
  const save=(id:ProfileModelId,look:ModelDecor)=>{
    const source=latest.current;if(currentOwner.current!==owner||source.owner!==owner||!source.ready)return false;
    const next={owner,looks:{...source.looks,[id]:normalizeModelDecor(look,id)},ready:true};
    try{localStorage.setItem(modelDecorKey(owner),JSON.stringify(next.looks));latest.current=next;setState(next);return true;}catch{return false;}
  };
  return {looks:state.owner===owner?state.looks:{},ready:state.owner===owner&&state.ready,save};
}
