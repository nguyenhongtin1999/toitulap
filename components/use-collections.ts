'use client';
import {useEffect,useState,useSyncExternalStore} from 'react';
import {appStorage,currentRecords,subscribeAppStorage} from '../lib/app-storage';
import {normalizeRecords} from '../lib/account-data.mjs';
import {COLLECTIONS_KEY,emptyCollections,validCollectionsRecord,reduceCollections} from '../lib/collections-records.mjs';
import type {CollectionsRecord} from '../lib/collections';
import {useAccount} from './account-provider';

const empty = emptyCollections() as CollectionsRecord;
let cachedRaw:string|null|undefined, cached:{data:CollectionsRecord;error:string}={data:empty,error:''};
const serverSnapshot={data:empty,error:''};
function snapshot(){
  const raw=appStorage.getItem(COLLECTIONS_KEY);
  if(raw!==cachedRaw){
    cachedRaw=raw;
    try{const data=raw?JSON.parse(raw):empty;if(!validCollectionsRecord(data))throw new Error();cached={data,error:''};}
    catch{cached={data:empty,error:'Chưa đọc được bộ sưu tập đã lưu. Hãy tải bản sao dữ liệu trước khi kiểm tra lại.'};}
  }
  return cached;
}
const subscribe=(listener:()=>void)=>subscribeAppStorage(key=>{if(key===COLLECTIONS_KEY)listener();});
export function useCollections(){
  const account=useAccount();
  const value=useSyncExternalStore(subscribe,snapshot,()=>serverSnapshot),[ready,setReady]=useState(false);
  useEffect(()=>setReady(true),[]);
  const write=(data:CollectionsRecord)=>{
    if(!ready)throw new Error('Đang mở bộ sưu tập. Thử lại sau một chút.');
    if(!validCollectionsRecord(data))throw new Error('Nội dung chưa hợp lệ hoặc bộ sưu tập đã đầy. Thử ảnh nhỏ hơn.');
    const raw=JSON.stringify(data);
    normalizeRecords({...currentRecords(),[COLLECTIONS_KEY]:raw},!account.isMember);
    const previous=appStorage.getItem(COLLECTIONS_KEY);
    if(!appStorage.setItem(COLLECTIONS_KEY,raw)){
      if(previous===null)appStorage.removeItem(COLLECTIONS_KEY);else appStorage.setItem(COLLECTIONS_KEY,previous);
      throw new Error('Chưa lưu được trên thiết bị. Giữ nội dung đang nhập và thử lại.');
    }
    return data;
  };
  const change=(action:any)=>{const current=snapshot();if(current.error)throw new Error(current.error);return write(reduceCollections(current.data,action) as CollectionsRecord);};
  return {...value,ready,write,change};
}
