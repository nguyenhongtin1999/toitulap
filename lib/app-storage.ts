import { normalizeRecords, ACCOUNT_KEYS } from './account-data.mjs';
import { mergeRecord } from './merge-records.mjs';
import { CHECKLIST_KEY } from './checklists.mjs';
import { COLLECTIONS_KEY } from './collections-records.mjs';
import { LAUNDRY_RECEIPTS_KEY } from './laundry-records.mjs';
import { LIFE_CONSENT_KEY, LIFE_RECORD_GROUPS } from './life-records.mjs';
export type AppRecords = Record<string,string>;
let mode:'guest'|'member'='guest';
let records:AppRecords={};
let guestWriteFailed=false;
/** Thay đổi vừa gộp từ máy khác, kèm bản mà các màn hình trên máy này đang biết. */
export type RemoteChange={before:string|null};
type Listener=(key:string,value:string|null,remote?:RemoteChange)=>void;
const listeners=new Set<Listener>();
// Bản mà màn hình đang mở còn biết của những nhóm vừa được gộp từ máy khác. Nhờ vậy màn hình chưa đọc lại
// không ghi đè lên phần máy kia vừa thêm.
const seen=new Map<string,string|null>();
// Mọi nơi sửa các nhóm này đều đọc lại bản mới nhất khi được báo.
const REREAD=new Set<string>([CHECKLIST_KEY,COLLECTIONS_KEY,LAUNDRY_RECEIPTS_KEY,'ttl-os-saved-items',LIFE_CONSENT_KEY,...Object.keys(LIFE_RECORD_GROUPS)]);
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
export function configureAppStorage(nextMode:'guest'|'member',data:AppRecords={}) {mode=nextMode;records={...data};guestWriteFailed=false;seen.clear();}
/** Bản đã lưu trong tài khoản trả về, không phải thay đổi mới. */
export function refreshRecords(data:AppRecords){records={...data};}
/** Nhận bản đã gộp với thay đổi của máy khác khi app đang mở, rồi báo cho các màn hình đọc lại. */
export function receiveRecords(data:AppRecords){
  const previous=records;records={...data};
  for(const key of new Set([...Object.keys(previous),...Object.keys(data)])){
    const before=previous[key]??null,value=data[key]??null;if(before===value)continue;
    const known=seen.has(key)?seen.get(key)!:before;
    if(REREAD.has(key))seen.delete(key);else seen.set(key,known);
    listeners.forEach(listener=>listener(key,value,{before:known}));
  }
}
export function currentRecords():AppRecords {return {...records};}
export function subscribeAppStorage(listener:Listener){listeners.add(listener);return ()=>{listeners.delete(listener);};}
function write(key:string,value:string|null){
  if(!ACCOUNT_KEYS.has(key)) return false;
  if(seen.has(key)){
    const known=seen.get(key)!;
    if(value===known) return true;
    if(value===(records[key]??null)) seen.delete(key);
    else {seen.set(key,value);value=mergeRecord(key,known,value,records[key]??null).value;}
  }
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
 seen.delete(key);
 return write(key,value);
}
export const appStorage = {
  get length(){return Object.keys(records).length;},
  key(index:number){return Object.keys(records)[index]??null;},
  getItem(key:string){return records[key]??null;},
  setItem(key:string,value:string){return write(key,String(value));},
  removeItem(key:string){return write(key,null);},
};
