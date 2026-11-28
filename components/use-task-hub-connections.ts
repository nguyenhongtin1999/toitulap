'use client';
import {useEffect,useState} from 'react';
import {appStorage,subscribeAppStorage} from '../lib/app-storage';
import {CHECKLIST_KEY,emptyChecklists,validChecklistRecord} from '../lib/checklists.mjs';
import {LAUNDRY_RECEIPTS_KEY,emptyLaundryReceipts,validLaundryReceipts} from '../lib/laundry-records.mjs';
import type {HubExtras} from '../lib/task-hub';

export function useTaskHubConnections(owner:string,ready:boolean){
 const [state,setState]=useState<{owner:string;extras:HubExtras;errors:string[]}>({owner:'',extras:{checklists:null,laundry:null},errors:[]});
 useEffect(()=>{
  if(!ready)return;
  const read=()=>{
   const errors:string[]=[];
   const parse=(key:string,label:string,empty:()=>any,valid:(value:any)=>boolean)=>{try{const raw=appStorage.getItem(key);if(!raw)return empty();const value=JSON.parse(raw);if(valid(value))return value;}catch{}errors.push(label);return null;};
   const checklists=parse(CHECKLIST_KEY,'Checklist',emptyChecklists,validChecklistRecord),laundry=parse(LAUNDRY_RECEIPTS_KEY,'Giặt đồ',emptyLaundryReceipts,validLaundryReceipts);
   setState({owner,extras:{checklists,laundry},errors});
  };
  read();
  return subscribeAppStorage(key=>{if(key===CHECKLIST_KEY||key===LAUNDRY_RECEIPTS_KEY)read();});
 },[owner,ready]);
 const loaded=ready&&state.owner===owner;
 return {ready:loaded,extras:loaded?state.extras:{checklists:null,laundry:null},errors:loaded?state.errors:[]};
}
