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
export function copyGuestLifeDevice(owner:string){const raw=localStorage.getItem(lifeDeviceKey('guest'));if(raw)localStorage.setItem(lifeDeviceKey(owner),raw);}
export function clearLifeDevice(owner:string){localStorage.removeItem(lifeDeviceKey(owner));localStorage.removeItem(focusDeviceKey(owner));}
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
