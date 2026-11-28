import { normalizeRecords, ACCOUNT_KEYS } from './account-data.mjs';
export type AppRecords = Record<string,string>;
let mode:'guest'|'member'='guest';
let records:AppRecords={};
let guestWriteFailed=false;
const listeners=new Set<(key:string,value:string|null)=>void>();
const GUEST_KEY='ttl-guest-data-v1';
export function readGuestRecords():AppRecords {
  try {
    const current=localStorage.getItem(GUEST_KEY);
    if(current) return normalizeRecords(JSON.parse(current),true);
    const legacy:AppRecords={};
    for(let i=0;i<localStorage.length;i++){const key=localStorage.key(i);if(key&&ACCOUNT_KEYS.has(key)) legacy[key]=localStorage.getItem(key)||'';}
    const data=normalizeRecords(legacy,true);
    localStorage.setItem(GUEST_KEY,JSON.stringify(data));
    for(const key of Object.keys(legacy))localStorage.removeItem(key);
    return data;
  } catch {return {};}
}
export function configureAppStorage(nextMode:'guest'|'member',data:AppRecords={}) {mode=nextMode;records={...data};guestWriteFailed=false;}
export function currentRecords():AppRecords {return {...records};}
export function subscribeAppStorage(listener:(key:string,value:string|null)=>void){listeners.add(listener);return ()=>{listeners.delete(listener);};}
function write(key:string,value:string|null){
  if(!ACCOUNT_KEYS.has(key)) return false;
  if((records[key]??null)===value && !guestWriteFailed) return true;
  const next={...records};
  if(value===null) delete next[key];else next[key]=value;
  if(mode==='guest'){try{localStorage.setItem(GUEST_KEY,JSON.stringify(next));guestWriteFailed=false;window.dispatchEvent(new CustomEvent('ttl-storage-recovered'));}catch{guestWriteFailed=true;window.dispatchEvent(new CustomEvent('ttl-storage-error'));}}
  records=next;
  listeners.forEach(listener=>listener(key,value));
  return mode==='member'||!guestWriteFailed;
}
// A guarded write reads the real guest vault again. It merges just the chosen
// key, preserving changes from another window and refusing damaged snapshots.
function latestGuardedRecords():AppRecords {
 if(mode==='member')return {...records};
 const raw=localStorage.getItem(GUEST_KEY);
 if(raw===null)return {};
 try{const data=JSON.parse(raw);if(!data||typeof data!=='object'||Array.isArray(data)||!Object.values(data).every(v=>typeof v==='string'))throw new Error();return data;}
 catch{throw new Error('Chưa đọc được bản đang lưu trên thiết bị. Bản gốc và phần đang nhập vẫn được giữ.');}
}
export function readLatestAppItem(key:string){
 if(!ACCOUNT_KEYS.has(key))throw new Error('Mục lưu chưa hợp lệ.');
 const latest=latestGuardedRecords(),value=latest[key]??null;
 if(value!==null&&normalizeRecords({[key]:value},mode==='guest')[key]===undefined)throw new Error('Bản đang lưu chưa hợp lệ. Tải bản sao trước khi tiếp tục.');
 return value;
}
export function writeAppItemGuarded(key:string,value:string,expected:string|null){
 if(!ACCOUNT_KEYS.has(key)||normalizeRecords({[key]:value},mode==='guest')[key]===undefined)throw new Error('Nội dung chưa hợp lệ hoặc đã vượt dung lượng.');
 const latest=latestGuardedRecords();
 if((latest[key]??null)!==expected)throw new Error('Nội dung đã đổi ở cửa sổ khác. Giữ bản đang nhập và xem lại bản mới.');
 // Check the combined limit before writing, so a later reload can still read it.
 normalizeRecords({...latest,[key]:value},mode==='guest');
 if(mode==='guest'&&guestWriteFailed&&[...new Set([...Object.keys(records),...Object.keys(latest)])].some(k=>k!==key&&records[k]!==latest[k]))throw new Error('Còn thay đổi khác chưa lưu được. Giữ trang mở và thử lưu lại thay đổi đó trước.');
 if(mode==='guest')records={...latest};
 return write(key,value);
}
export const appStorage = {
  get length(){return Object.keys(records).length;},
  key(index:number){return Object.keys(records)[index]??null;},
  getItem(key:string){return records[key]??null;},
  setItem(key:string,value:string){return write(key,String(value));},
  removeItem(key:string){return write(key,null);},
};
