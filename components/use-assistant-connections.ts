'use client';
import {useEffect,useState} from 'react';
import {appStorage,subscribeAppStorage} from '../lib/app-storage';
import {CHECKLIST_KEY,emptyChecklists,validChecklistRecord} from '../lib/checklists.mjs';
import {useCommunityActivity} from './community-activity';
type Checklists=ReturnType<typeof emptyChecklists>;
export function useAssistantConnections(owner:string,ready:boolean,communityActive:boolean){
 const [record,setRecord]=useState<{owner:string;value:Checklists|null}>({owner:'',value:null});
 useEffect(()=>{
  if(!ready)return;
  const read=()=>{let value=emptyChecklists();try{const stored=JSON.parse(appStorage.getItem(CHECKLIST_KEY)||'null');if(validChecklistRecord(stored))value=stored;}catch{}setRecord({owner,value});};
  read();
  return subscribeAppStorage(key=>{if(key===CHECKLIST_KEY)read();});
 },[owner,ready]);
 const community=useCommunityActivity(communityActive&&ready);
 return {checklists:ready&&record.owner===owner?record.value:null,ready:ready&&record.owner===owner&&!!record.value,community};
}
