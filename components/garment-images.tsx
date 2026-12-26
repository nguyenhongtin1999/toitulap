'use client';
import {createContext,useContext,useEffect,useMemo,useSyncExternalStore,type ReactNode} from 'react';

// Ảnh món đồ người dùng tự chụp nằm trong kho riêng của máy. Lớp này đổi mã ảnh thành địa chỉ xem được, mỗi ảnh chỉ đọc một lần cho cả app.
type Row={url:string|null;state:'loading'|'ready'|'missing'};
type Store={owner:string;cloud:boolean;rows:Map<string,Row>;listeners:Set<()=>void>};
const Images=createContext<Store|null>(null);
const tell=(store:Store)=>{for(const listener of store.listeners)listener();};
async function load(store:Store,id:string){
 store.rows.set(id,{url:null,state:'loading'});
 const {loadGarmentPhoto}=await import('../lib/garment-photos');
 const blob=await loadGarmentPhoto(store.owner,id,store.cloud).catch(()=>null);
 store.rows.set(id,blob?{url:URL.createObjectURL(blob),state:'ready'}:{url:null,state:'missing'});tell(store);
}

export function GarmentImages({owner,cloud,ready,used,children}:{owner:string;cloud:boolean;/** Dữ liệu tủ đồ đã đọc xong và không vướng gì, được phép dọn và đồng bộ ảnh. */ready:boolean;used:string[];children:ReactNode}){
 const store=useMemo<Store>(()=>({owner,cloud,rows:new Map(),listeners:new Set()}),[owner,cloud]);
 useEffect(()=>()=>{for(const row of store.rows.values())if(row.url)URL.revokeObjectURL(row.url);store.rows.clear();},[store]);
 const key=used.join(' ');
 useEffect(()=>{
  if(!ready)return;let live=true,timer=0;
  // Vừa bật lưu tài khoản thì lựa chọn cần vài giây mới lên tới nơi, nên gặp lỗi thì thử lại hai lần rồi để lần mở sau.
  const attempt=(turn:number)=>{timer=window.setTimeout(async()=>{
   try{const photos=await import('../lib/garment-photos');if(!live||!key&&!photos.hasGarmentPhotos(owner))return;await photos.reconcileGarmentPhotos(owner,key?key.split(' '):[],cloud);}
   catch{if(live&&turn<2)attempt(turn+1);}
  },[1800,15000,60000][turn]);};
  attempt(0);
  return()=>{live=false;window.clearTimeout(timer);};
 },[ready,owner,cloud,key]);
 return <Images.Provider value={store}>{children}</Images.Provider>;
}

const EMPTY:Row={url:null,state:'missing'},still=()=>()=>{},none=()=>EMPTY;
/** Địa chỉ ảnh của một món; `missing` nghĩa là máy này không có và tài khoản cũng không có. */
export function useGarmentImage(id:string|undefined):Row{
 const store=useContext(Images);
 const [subscribe,read]=useMemo(()=>store&&id?[(listener:()=>void)=>{store.listeners.add(listener);if(!store.rows.has(id))void load(store,id);return()=>{store.listeners.delete(listener);};},()=>store.rows.get(id)||LOADING] as const:[still,none] as const,[store,id]);
 return useSyncExternalStore(subscribe,read,none);
}
const LOADING:Row={url:null,state:'loading'};
/** Vừa chụp xong thì đưa thẳng ảnh vào kho đang mở, khỏi chờ đọc lại từ máy. */
export function useKeepGarmentImage(){
 const store=useContext(Images);
 return (id:string,blob:Blob)=>{if(!store)return;const old=store.rows.get(id);if(old?.url)URL.revokeObjectURL(old.url);store.rows.set(id,{url:URL.createObjectURL(blob),state:'ready'});tell(store);};
}
