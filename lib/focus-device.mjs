import {FOCUS_DEVICE_KEY,emptyFocus,validFocus,reduceFocus} from './focus-session.mjs';
export const focusDeviceKey=owner=>FOCUS_DEVICE_KEY+':'+owner;
export function readFocusDevice(storage,owner){const raw=storage.getItem(focusDeviceKey(owner));if(raw===null)return {raw:null,value:emptyFocus()};let value;try{value=JSON.parse(raw);}catch{throw new Error('Chưa đọc được đồng hồ đã lưu trên máy này. Bản cũ vẫn được giữ nguyên.');}if(!validFocus(value))throw new Error('Đồng hồ đã lưu trên máy này chưa hợp lệ. Bản cũ vẫn được giữ nguyên.');return {raw,value};}
// A read/write IDB transaction also serializes browsers without Web Locks.
// This database holds lock metadata only, never objectives or source data.
function withIDBLock(owner,write,dbFactory){return new Promise((resolve,reject)=>{
 let blocked=false;const opening=dbFactory.open('ttl-focus-lock-v1',1);opening.onupgradeneeded=()=>opening.result.createObjectStore('owners');opening.onerror=()=>reject(new Error('Chưa khóa được phiên giữa các cửa sổ. Giữ nội dung và thử lại.'));opening.onblocked=()=>{blocked=true;reject(new Error('Một cửa sổ cũ đang giữ đồng hồ. Đóng cửa sổ đó rồi thử lại.'));};
 opening.onsuccess=()=>{const db=opening.result;if(blocked){db.close();return;}let result,cause;try{const tx=db.transaction('owners','readwrite'),store=tx.objectStore('owners');store.get(owner).onsuccess=()=>{try{result=write();store.delete(owner);}catch(e){cause=e;tx.abort();}};tx.oncomplete=()=>{db.close();resolve(result);};tx.onabort=tx.onerror=()=>{db.close();reject(cause||new Error('Chưa khóa được phiên giữa các cửa sổ.'));};}catch(e){db.close();reject(e);}};
});}
export async function writeFocusDevice(storage,owner,expected,command,at,locks,canWrite=()=>true,dbFactory=globalThis.indexedDB){
 const write=()=>{if(!canWrite())throw new Error('Phạm vi dữ liệu đã đổi hoặc ứng dụng đã khóa; chưa ghi thay đổi.');const current=readFocusDevice(storage,owner);if(current.raw!==expected)throw new Error('Phiên đã đổi ở cửa sổ khác. Hãy mở bản mới trước khi tiếp tục.');const value=reduceFocus(current.value,command,typeof at==='function'?at():at);if(value===current.value)return current;const raw=JSON.stringify(value);storage.setItem(focusDeviceKey(owner),raw);if(storage.getItem(focusDeviceKey(owner))!==raw)throw new Error('Chưa xác nhận được bản vừa lưu. Hãy kiểm tra bản mới trước khi tiếp tục.');return {raw,value};};
 if(locks?.request)return locks.request(focusDeviceKey(owner),{mode:'exclusive'},write);
 if(dbFactory)return withIDBLock(owner,write,dbFactory);
 if(typeof window!=='undefined')throw new Error('Trình duyệt chưa khóa được phiên giữa các cửa sổ. Hãy dùng trình duyệt hỗ trợ Web Locks hoặc IndexedDB.');
 return write();
}
