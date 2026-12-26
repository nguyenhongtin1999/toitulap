import {recentScreenStore} from './recent-screen-persistence.ts';
import {clearIncidentActions} from './incident-action-repository.ts';
import {clearGarmentPhotos} from './garment-photos.ts';
// Only the selected owner's device namespace is removed. Guest and other owners stay intact.
export function ownedDeviceKey(key:string,owner:string){
 if(!owner||owner==='guest'||!key.startsWith('ttl-'))return false;
 return [owner,encodeURIComponent(owner)].some(id=>key.endsWith(':'+id)||key.startsWith('ttl-pending-v1:'+id+':'));
}
export async function clearOwnedDeviceData(owner:string){
 if(!owner||owner==='guest')throw new Error('Thiếu chủ sở hữu cần xoá.');
 for(const storage of [localStorage,sessionStorage])for(const key of Object.keys(storage))if(ownedDeviceKey(key,owner))storage.removeItem(key);
 await recentScreenStore.retain(owner,new Set());
 await clearIncidentActions(owner);
 await clearGarmentPhotos(owner);
 await new Promise<void>((resolve,reject)=>{
  let abandoned=false;
  const opening=indexedDB.open('toi-tu-lap-music',2);
  opening.onupgradeneeded=()=>{const db=opening.result;for(const name of ['tracks','collections'])if(!db.objectStoreNames.contains(name))db.createObjectStore(name,{keyPath:'id'}).createIndex('owner','owner');};
  opening.onerror=()=>reject(opening.error);opening.onblocked=()=>{abandoned=true;reject(new Error('Đóng các cửa sổ cũ để xoá nhạc trên thiết bị.'));};
  opening.onsuccess=()=>{const db=opening.result;if(abandoned){db.close();return;}const tx=db.transaction(['tracks','collections'],'readwrite');for(const name of ['tracks','collections']){const cursor=tx.objectStore(name).index('owner').openCursor(owner);cursor.onsuccess=()=>{const row=cursor.result;if(row){row.delete();row.continue();}};}tx.oncomplete=()=>{db.close();resolve();};tx.onerror=tx.onabort=()=>{db.close();reject(tx.error);};};
 });
}
