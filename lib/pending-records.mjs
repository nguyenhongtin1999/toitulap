import { createRecordId } from './record-id.mjs';
import {normalizeRecords, ACCOUNT_KEYS} from './account-data.mjs';
import {mergeRecord} from './merge-records.mjs';
export const pendingPrefix=owner=>`ttl-pending-v1:${encodeURIComponent(owner)}:`;
export const pendingKey=(owner,tab)=>pendingPrefix(owner)+tab;
// A page instance gets its own queue even when a browser duplicates sessionStorage.
// Queues from a closed/reloaded page remain available for explicit recovery.
let pageTab;
export function pendingTab(storage){if(!pageTab)pageTab=createRecordId();storage.setItem('ttl-pending-tab',pageTab);return pageTab;}
export function validPending(value){
 if(!value||value.version!==1||typeof value.owner!=='string'||typeof value.tab!=='string'||!Number.isInteger(value.revision)||value.revision<0||!Number.isFinite(value.updatedAt)||!value.changes||typeof value.changes!=='object'||Array.isArray(value.changes))return false;
 try{const clean=normalizeRecords(Object.fromEntries(Object.entries(value.changes).filter(([,v])=>v!==null)));return Object.entries(value.changes).every(([k,v])=>ACCOUNT_KEYS.has(k)&&(v===null||typeof v==='string'&&typeof clean[k]==='string'))&&JSON.stringify(value).length<650000&&value.base&&typeof value.base==='object'&&!Array.isArray(value.base);}catch{return false;}
}
export function readPending(storage,owner,tab){try{const value=JSON.parse(storage.getItem(pendingKey(owner,tab))||'null');return validPending(value)&&value.owner===owner&&value.tab===tab?value:null;}catch{return null;}}
export function listPending(storage,owner){const result=[];for(let i=0;i<storage.length;i++){const key=storage.key(i);if(key?.startsWith(pendingPrefix(owner))){try{const value=JSON.parse(storage.getItem(key));if(validPending(value)&&value.owner===owner&&Object.keys(value.changes).length)result.push(value);}catch{}}}return result.sort((a,b)=>b.updatedAt-a.updatedAt);}
export function savePending(storage,owner,tab,revision,base,changes){const key=pendingKey(owner,tab);if(!Object.keys(changes).length){storage.removeItem(key);return;}const value={version:1,owner,tab,revision,updatedAt:Date.now(),base:Object.fromEntries(Object.keys(changes).map(k=>[k,base[k]??null])),changes};if(!validPending(value))throw new Error('Không thể lưu bản dự phòng: dữ liệu chưa hợp lệ.');storage.setItem(key,JSON.stringify(value));}
/**
 * Đặt thay đổi đang chờ lên bản mới hơn trong tài khoản, gộp theo từng mục. Nhóm có mục bị cả hai máy cùng sửa nằm trong `conflicts` và giữ nguyên bản của máy này;
 * truyền `prefer` khi người dùng đã chọn bản muốn giữ cho các mục đó.
 */
export function recoverPending(remote,draft,prefer){
 const data={...remote},changes={},conflicts=[];
 for(const [key,value] of Object.entries(draft?.changes||{})){
  const theirs=remote[key]??null,merged=mergeRecord(key,draft.base[key]??null,value,theirs,prefer||'local');
  const next=merged.conflict&&!prefer?value:merged.value;
  if(merged.conflict&&!prefer)conflicts.push(key);
  if(next===theirs)continue;
  changes[key]=next;if(next===null)delete data[key];else data[key]=next;
 }
 return {data,changes,conflicts};
}
