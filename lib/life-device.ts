import {focusDeviceKey} from './focus-device.mjs';
import {LIFE_RECORD_GROUPS,LIFE_CONSENT_KEY,validLifeRecord} from './life-records.mjs';
export const lifeDeviceKey=(owner:string)=>`ttl-life-device-v1:${owner}`;
export function readLifeDevice(owner:string):Record<string,unknown>{try{const v=JSON.parse(localStorage.getItem(lifeDeviceKey(owner))||'{}');return v&&typeof v==='object'&&!Array.isArray(v)?v:{};}catch{return {};}}
function readDeviceSnapshot(owner:string):Record<string,unknown>{
 try{const parsed=JSON.parse(localStorage.getItem(lifeDeviceKey(owner))||'{}');if(!parsed||typeof parsed!=='object'||Array.isArray(parsed))throw new Error();return parsed;}catch{throw new Error('Chưa đọc được bản trên thiết bị. Bản gốc được giữ; hãy tải bản sao trước khi thử phục hồi.');}
}
export function readLifeDeviceGroup(owner:string,group:string,fallback:unknown){
 const local=readDeviceSnapshot(owner),key=Object.entries(LIFE_RECORD_GROUPS).find(([,name])=>name===group)?.[0],value=local[group]===undefined?fallback:local[group];
 if(!key||!validLifeRecord(key,value))throw new Error('Công cụ đang có bản lưu chưa hợp lệ. Bản gốc và nội dung đang nhập được giữ; hãy kiểm tra bản sao trước khi tiếp tục.');
 return {value,stored:local[group]};
}
// Merge only the changed group into the latest device snapshot. A second tab
// must not overwrite unrelated groups, or silently replace a newer same-group draft.
export function writeLifeDeviceGroup(owner:string,group:string,value:unknown,expected?:{value:unknown}){
 const local=readDeviceSnapshot(owner);
 if(expected&&JSON.stringify(local[group])!==JSON.stringify(expected.value))throw new Error('Công cụ này đã đổi ở cửa sổ khác. Hãy tải bản đang mở trước khi tải lại để xem bản mới; chưa ghi đè dữ liệu.');
 const next={...local,[group]:value};
 localStorage.setItem(lifeDeviceKey(owner),JSON.stringify(next));
 if(['finance','clothing'].includes(group)&&JSON.stringify(readDeviceSnapshot(owner)[group])!==JSON.stringify(value))throw new Error('Công cụ '+(group==='finance'?'Ví':'Mặc gì')+' chưa xác nhận bản vừa ghi. Giữ phần đang nhập để thử lại.');
 return next;
}
// Công cụ nào tài khoản đã có bản trên máy này thì giữ bản đó; chỉ thêm công cụ còn thiếu.
export function copyGuestLifeDevice(owner:string){
 const raw=localStorage.getItem(lifeDeviceKey('guest'));if(!raw)return;
 if(!localStorage.getItem(lifeDeviceKey(owner))){localStorage.setItem(lifeDeviceKey(owner),raw);return;}
 localStorage.setItem(lifeDeviceKey(owner),JSON.stringify({...readDeviceSnapshot('guest'),...readDeviceSnapshot(owner)}));
}
// Dấu của bản gần nhất mà máy này và tài khoản cùng có, theo từng công cụ. Lần mở sau nhìn dấu này để biết bên nào đã đổi.
const lifeSyncedKey=(owner:string)=>`ttl-life-synced-v1:${owner}`;
function markOf(value:unknown){
 const text=JSON.stringify(value)??'';let a=0xdeadbeef,b=0x41c6ce57;
 for(let i=0;i<text.length;i++){const c=text.charCodeAt(i);a=Math.imul(a^c,2654435761);b=Math.imul(b^c,1597334677);}
 return `${text.length}.${(a>>>0).toString(36)}.${(b>>>0).toString(36)}`;
}
function readMarks(owner:string):Record<string,string>{try{const v=JSON.parse(localStorage.getItem(lifeSyncedKey(owner))||'{}');return v&&typeof v==='object'&&!Array.isArray(v)?v:{};}catch{return {};}}
/** `records` là bản tài khoản vừa nhận. `sent` là các nhóm chính máy này vừa lưu lên, nên bản trên máy chắc chắn đi tiếp từ đó. */
export function rememberLifeSync(owner:string,records:Record<string,string>,sent:string[]=[]){
 try{
  const local=readLifeDevice(owner),old=readMarks(owner),next:Record<string,string>={};
  for(const [key,group] of Object.entries(LIFE_RECORD_GROUPS)){
   if(typeof records[key]!=='string')continue;
   const mark=markOf(JSON.parse(records[key]));
   if(sent.includes(key)||local[group]!==undefined&&markOf(local[group])===mark)next[group]=mark;else if(old[group])next[group]=old[group];
  }
  if(JSON.stringify(old)!==JSON.stringify(next))localStorage.setItem(lifeSyncedKey(owner),JSON.stringify(next));
 }catch{/* Không có dấu thì lần sau hỏi người dùng như cũ. */}
}
/** Phần chờ lưu của máy này (`changes`) đã được gộp vào bản tài khoản: máy cứ thế lấy bản gộp. */
export function coverLifeDevice(owner:string,changes:Record<string,string|null>){
 try{
  const local=readLifeDevice(owner),marks=readMarks(owner);
  for(const [key,group] of Object.entries(LIFE_RECORD_GROUPS)){const raw=changes[key];if(typeof raw!=='string'||local[group]===undefined)continue;const mark=markOf(local[group]);if(markOf(JSON.parse(raw))===mark)marks[group]=mark;}
  localStorage.setItem(lifeSyncedKey(owner),JSON.stringify(marks));
 }catch{/* Không có dấu thì lần sau hỏi người dùng như cũ. */}
}
/** Bản trên máy khác bản tài khoản: chỉ một bên đổi từ lần lưu chung trước thì lấy bên đó; cả hai cùng đổi, hoặc chưa rõ, thì phải hỏi. */
export function pickLifeCopy(owner:string,group:string,device:unknown,cloud:unknown):'cloud'|'device'|'ask'{
 const mark=readMarks(owner)[group];
 return !mark?'ask':mark===markOf(device)?'cloud':mark===markOf(cloud)?'device':'ask';
}
export function clearLifeDevice(owner:string){localStorage.removeItem(lifeDeviceKey(owner));localStorage.removeItem(lifeSyncedKey(owner));localStorage.removeItem(focusDeviceKey(owner));}
// An explicit conflict choice overrides the local cache only for synced tools.
// Tools that were never opted in stay private and are not discarded.
export function acceptRemoteLifeDevice(owner:string,remote:Record<string,string>,current:Record<string,string>){
 const local=readLifeDevice(owner);delete local._consent;
 const consent=(records:Record<string,string>)=>{try{return JSON.parse(records[LIFE_CONSENT_KEY]||'{}');}catch{return {};}};
 const before=consent(current),after=consent(remote);
 for(const [key,group] of Object.entries(LIFE_RECORD_GROUPS)){
  if(!before[group]&&!after[group])continue;
  let value;try{value=JSON.parse(remote[key]||'null');}catch{value=null;}
  if(after[group]&&validLifeRecord(key,value))local[group]=value;else delete local[group];
 }
 localStorage.setItem(lifeDeviceKey(owner),JSON.stringify(local));
}

export function acknowledgeLifeConsent(owner:string,records:Record<string,string>){
 try{const local=readLifeDevice(owner);if(local._consent&&JSON.stringify(local._consent)===records[LIFE_CONSENT_KEY]){delete local._consent;localStorage.setItem(lifeDeviceKey(owner),JSON.stringify(local));}}catch{/* Server save succeeded; retrying the same consent after reload is safe. */}
}
