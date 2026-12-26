// Ảnh món đồ đã tách nền, cất riêng trong máy (IndexedDB) để dữ liệu tủ đồ chỉ giữ một mã ngắn.
// Người dùng bật lưu Mặc gì vào tài khoản thì ảnh đi theo tài khoản; tắt đi thì ảnh được gỡ khỏi tài khoản và vẫn còn trên máy này.
const DB='toi-tu-lap-garments',STORE='photos';
export const GARMENT_PHOTO_BYTES=400_000;
export const garmentPhotoFlag=(owner:string)=>'ttl-garment-photos-v1:'+owner;
export const validGarmentPhotoId=(id:unknown):id is string=>typeof id==='string'&&/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/.test(id);
export type GarmentPhotoRow={key:string;owner:string;id:string;type:string;bytes:ArrayBuffer;at:number;/** Đã có bản trong tài khoản. */cloud:boolean};
// Dấu nhỏ để biết máy này từng có ảnh món đồ: '1' là chỉ trên máy, 'cloud' là đang có bản trong tài khoản.
const flag=(owner:string)=>{try{return localStorage.getItem(garmentPhotoFlag(owner))||'';}catch{return '';}},setFlag=(owner:string,value:string)=>{try{localStorage.setItem(garmentPhotoFlag(owner),value);}catch{/* máy không cho ghi thì lần sau xem lại từ đầu */}};
export const hasGarmentPhotos=(owner:string)=>!!flag(owner);
const keyOf=(owner:string,id:string)=>owner+'/'+id;

function open():Promise<IDBDatabase>{
 return new Promise((resolve,reject)=>{
  if(typeof indexedDB==='undefined'){reject(new Error('Máy này không cho lưu ảnh.'));return;}
  const request=indexedDB.open(DB,1);
  request.onupgradeneeded=()=>{if(!request.result.objectStoreNames.contains(STORE))request.result.createObjectStore(STORE,{keyPath:'key'}).createIndex('owner','owner');};
  request.onsuccess=()=>{const database=request.result;database.onversionchange=()=>database.close();resolve(database);};
  request.onerror=()=>reject(request.error);request.onblocked=()=>reject(new Error('Đóng cửa sổ cũ của app rồi thử lại.'));
 });
}
async function run<T>(mode:IDBTransactionMode,work:(store:IDBObjectStore)=>IDBRequest<T>|void):Promise<T|undefined>{
 const database=await open();
 try{return await new Promise<T|undefined>((resolve,reject)=>{const tx=database.transaction(STORE,mode);let value:T|undefined;const request=work(tx.objectStore(STORE));if(request)request.onsuccess=()=>{value=request.result;};tx.oncomplete=()=>resolve(value);tx.onerror=tx.onabort=()=>reject(tx.error||new Error('Chưa lưu được ảnh trên máy.'));});}
 finally{database.close();}
}
const readRow=(value:unknown):GarmentPhotoRow|null=>{const row=value as Partial<GarmentPhotoRow>|undefined;return row&&typeof row.owner==='string'&&validGarmentPhotoId(row.id)&&row.bytes instanceof ArrayBuffer&&['image/webp','image/png'].includes(row.type||'')?{key:keyOf(row.owner,row.id),owner:row.owner,id:row.id,type:row.type!,bytes:row.bytes,at:Number(row.at)||0,cloud:row.cloud===true}:null;};

export async function putGarmentPhoto(owner:string,id:string,blob:Blob,cloud=false){
 const row:GarmentPhotoRow={key:keyOf(owner,id),owner,id,type:blob.type,bytes:await blob.arrayBuffer(),at:Date.now(),cloud};
 await run('readwrite',store=>{store.put(row);});if(!flag(owner))setFlag(owner,'1');
}
/** Ảnh của đúng người đang dùng; dữ liệu khách vừa chuyển vào tài khoản thì lấy ảnh khách đã lưu trên chính máy này. */
export async function getGarmentPhoto(owner:string,id:string){
 const mine=readRow(await run('readonly',store=>store.get(keyOf(owner,id))));if(mine||owner==='guest')return mine;
 const guest=readRow(await run('readonly',store=>store.get(keyOf('guest',id))));if(!guest)return null;
 const row={...guest,key:keyOf(owner,id),owner,cloud:false};await run('readwrite',store=>{store.put(row);});return row;
}
export async function listGarmentPhotos(owner:string){return ((await run<unknown[]>('readonly',store=>store.index('owner').getAll(owner)))||[]).map(readRow).filter((row):row is GarmentPhotoRow=>!!row);}
export async function markGarmentPhoto(row:GarmentPhotoRow,cloud:boolean){await run('readwrite',store=>{store.put({...row,cloud});});}
export async function dropGarmentPhotos(owner:string,ids:string[]){if(ids.length)await run('readwrite',store=>{for(const id of ids)store.delete(keyOf(owner,id));});}
/** Xoá tài khoản trên máy này: chỉ bỏ ảnh của đúng người đó. */
export async function clearGarmentPhotos(owner:string){if(typeof indexedDB==='undefined')return;await dropGarmentPhotos(owner,(await listGarmentPhotos(owner)).map(row=>row.id));}

const address=(id:string)=>'/api/account/garment-photo?id='+id;
const headers=(owner:string)=>({'X-TTL-Request':'1','X-TTL-Account':owner});
async function download(owner:string,id:string):Promise<Blob|null>{
 const reply=await fetch(address(id),{credentials:'same-origin',headers:headers(owner)});if(reply.status===404)return null;if(!reply.ok)throw new Error('photo '+reply.status);
 const blob=await reply.blob();return ['image/webp','image/png'].includes(blob.type)&&blob.size<=GARMENT_PHOTO_BYTES?blob:null;
}
/** Đọc ảnh trên máy, chưa có thì lấy từ tài khoản rồi cất lại để lần sau không phải tải. */
export async function loadGarmentPhoto(owner:string,id:string,cloud:boolean):Promise<Blob|null>{
 if(!validGarmentPhotoId(id))return null;
 try{const row=await getGarmentPhoto(owner,id);if(row)return new Blob([row.bytes],{type:row.type});}catch{/* máy không cho đọc kho ảnh: thử lấy từ tài khoản */}
 if(!cloud||owner==='guest')return null;
 try{const blob=await download(owner,id);if(blob)await putGarmentPhoto(owner,id,blob,true).catch(()=>{});return blob;}catch{return null;}
}

const KEEP_UNUSED=86400000;
/**
 * Giữ ảnh trên máy và trên tài khoản khớp với tủ đồ. Bật lưu tài khoản: đưa lên ảnh nào chưa có. Tắt: tải về ảnh còn thiếu rồi gỡ khỏi tài khoản.
 * Ảnh không còn món nào dùng thì bỏ sau một ngày, để kịp hoàn tác. Gặp lỗi mạng thì dừng, lần sau làm tiếp.
 */
export async function reconcileGarmentPhotos(owner:string,used:string[],cloud:boolean,now=Date.now()){
 const member=owner!=='guest',keep=new Set(used.filter(validGarmentPhotoId)),rows=await listGarmentPhotos(owner),have=new Map(rows.map(row=>[row.id,row])),done={sent:0,removed:0,dropped:0};
 for(const id of keep)if(!have.has(id)){const row=await getGarmentPhoto(owner,id);if(row)have.set(id,row);}
 const wasCloud=flag(owner)==='cloud';
 // Vừa tắt lưu tài khoản mà máy này chưa có đủ ảnh: tải về trước, có ảnh trong tay rồi mới gỡ.
 if(member&&!cloud&&wasCloud)for(const id of keep)if(!have.has(id)){const blob=await download(owner,id);if(blob){await putGarmentPhoto(owner,id,blob,true);const row=await getGarmentPhoto(owner,id);if(row)have.set(id,row);}}
 const remove=async(id:string)=>{const reply=await fetch(address(id),{method:'DELETE',credentials:'same-origin',headers:headers(owner)});if(!reply.ok&&reply.status!==404)throw new Error('photo '+reply.status);};
 for(const row of [...have.values()]){
  if(!keep.has(row.id)){if(now-row.at<KEEP_UNUSED)continue;if(member&&row.cloud)await remove(row.id);await dropGarmentPhotos(owner,[row.id]);done.dropped++;continue;}
  if(!member)continue;
  if(cloud&&!row.cloud){
   const form=new FormData();form.append('file',new Blob([row.bytes],{type:row.type}),'mon-do');const reply=await fetch(address(row.id),{method:'POST',credentials:'same-origin',headers:headers(owner),body:form});
   if(!reply.ok)throw new Error('photo '+reply.status);await markGarmentPhoto(row,true);done.sent++;
  }else if(!cloud&&row.cloud){await remove(row.id);await markGarmentPhoto(row,false);done.removed++;}
 }
 if(member&&(have.size||wasCloud))setFlag(owner,cloud?'cloud':'1');
 return done;
}
