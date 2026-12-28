import {normalizeRecords} from './account-data.mjs';
import {CHECKLIST_KEY} from './checklists.mjs';
import {COLLECTIONS_KEY} from './collections-records.mjs';
import {COACH_HISTORY_KEY} from './coach-history.mjs';
import {HOME_APPS_KEY} from './home-apps.mjs';
import {HOME_WALLPAPER_KEY} from './home-wallpapers.mjs';
import {LAUNDRY_RECEIPTS_KEY} from './laundry-records.mjs';
import {LIFE_CONSENT_KEY,LIFE_RECORD_GROUPS} from './life-records.mjs';

// Gộp thay đổi của hai máy cùng một tài khoản theo từng mục, so với bản mà cả hai máy cùng xuất phát.
// Máy nào chỉ thêm, bớt hoặc sửa mục của mình thì giữ hết. Chỉ khi cả hai cùng sửa một mục thì mới phải hỏi.

// Cách bày biện và tuỳ chọn: hai máy có khác nhau thì lấy lần chỉnh sau cùng, không hỏi.
const LATEST=new Set([HOME_APPS_KEY,HOME_WALLPAPER_KEY,'ttl-os-widgets','ttl-os-widgets-layout-version','ttl-os-day-mode','ttl-os-appearance','ttl-os-first-relief-seen-v1','ttl-os-reduce-motion','ttl-os-menu-large-text','ttl-os-text-size','ttl-os-saved-weekly-insight','ttl-os-quick-favorites','ttl-os-action-profile','ttl-os-notification-settings','ttl-os-offline-pack']);
// Trong hai nhóm này có lẫn vài tuỳ chọn cạnh nội dung người dùng viết.
const LATEST_FIELDS={'ttl-os-tool-state':field=>field!=='messageDraft',[COACH_HISTORY_KEY]:field=>field!=='conversations'};
/** Công cụ mà các phần bên trong ràng buộc nhau (số dư, tồn kho, tủ đồ, bản nháp): hai máy cùng đổi thì hỏi, không tự gộp bên trong. Các công cụ dạng danh sách khác gộp theo từng mục. */
const WHOLE=new Set(['writing','home','finance','pantry','moving','clothing','pets']);
const whole=key=>WHOLE.has(LIFE_RECORD_GROUPS[key]);

const LABELS={'ttl-os-quick-captures':'Việc và ghi chú','ttl-os-user-profile':'Hồ sơ','ttl-os-incident-tickets':'Phiếu sự cố','ttl-os-documents':'Giấy tờ cần mang','ttl-os-pack-checks':'Soạn đồ','ttl-os-custom-reminders':'Lời nhắc','ttl-os-tool-state':'Bản nháp tin nhắn',[CHECKLIST_KEY]:'Checklist',[COLLECTIONS_KEY]:'Bộ sưu tập',[LAUNDRY_RECEIPTS_KEY]:'Phiếu giặt',[COACH_HISTORY_KEY]:'Trò chuyện với Cò Vàng',[LIFE_CONSENT_KEY]:'Lựa chọn lưu vào tài khoản'};
const LIFE_LABELS={packing:'Soạn đồ nhanh',writing:'Soạn lời',home:'Nhà ở',guides:'Cẩm nang',shopping:'Cần mua gì',finance:'Ví tự lập',diary:'Lịch và nhật ký',pantry:'Ăn uống',moving:'Chỗ ở',papers:'Giấy tờ',clothing:'Mặc gì',pets:'Thú cưng'};
/** Tên các nhóm dạng danh sách đang có mục, để báo người dùng đã mang theo những gì. */
export function filledLabels(records){
 return recordLabels(Object.keys(records).filter(key=>{
  if(!Object.hasOwn(LABELS,key))return false;
  try{const list=JSON.parse(records[key]);return Array.isArray(list)&&list.some(item=>!item?.deletedAt);}catch{return false;}
 }));
}
/** Tên dễ hiểu của các nhóm đang cần chọn. */
export const recordLabels=keys=>[...new Set(keys.map(key=>LABELS[key]||LIFE_LABELS[LIFE_RECORD_GROUPS[key]]||'Dữ liệu của bạn'))].join(', ');

const plain=v=>!!v&&typeof v==='object'&&!Array.isArray(v);
const scalar=v=>typeof v==='string'||typeof v==='number';
/** So nội dung, không kể thứ tự các trường. */
export function sameValue(a,b){
 if(a===b)return true;
 if(Array.isArray(a)&&Array.isArray(b))return a.length===b.length&&a.every((v,i)=>sameValue(v,b[i]));
 if(!plain(a)||!plain(b))return false;
 const keys=Object.keys(a);return keys.length===Object.keys(b).length&&keys.every(k=>Object.hasOwn(b,k)&&sameValue(a[k],b[k]));
}
const unique=list=>new Set(list).size===list.length;
const listOf=(lists,check)=>lists.every(list=>list===undefined||Array.isArray(list)&&list.every(check));
// Bản của máy kia giữ nguyên thứ tự; mục máy này thêm vào đứng ở đúng phía đã thêm (đầu hoặc cuối danh sách).
function joinLists(base,local,remote,id,pick){
 const at=list=>new Map(list.map(item=>[id(item),item])),b=at(base),l=at(local),r=at(remote),kept=[],front=[],back=[];
 for(const [key,item] of r){const merged=pick(b.get(key),l.get(key),item);if(merged!==undefined)kept.push(merged);}
 let old=false;const anyOld=local.some(item=>b.has(id(item)));
 for(const [key,item] of l){if(b.has(key))old=true;if(r.has(key))continue;const merged=pick(b.get(key),item,undefined);if(merged!==undefined)(anyOld&&!old?front:back).push(merged);}
 return [...front,...kept,...back];
}
function merge(base,local,remote,ctx,field=''){
 if(sameValue(local,remote)||sameValue(remote,base))return local;
 if(sameValue(local,base))return remote;
 if(plain(local)&&plain(remote)&&(base===undefined||plain(base))){
  const out={};
  for(const key of new Set([...Object.keys(remote),...Object.keys(local)])){const value=merge(base?.[key],local[key],remote[key],ctx,key);if(value!==undefined)out[key]=value;}
  return out;
 }
 if(Array.isArray(local)&&Array.isArray(remote)&&(base===undefined||Array.isArray(base))){
  const lists=[base,local,remote];
  if(listOf(lists,scalar)&&lists.every(list=>!list||unique(list)))return joinLists(base||[],local,remote,v=>v,(b,l,r)=>b===undefined?l??r:l===undefined||r===undefined?undefined:r);
  if(listOf(lists,item=>plain(item)&&scalar(item.id))&&lists.every(list=>!list||unique(list.map(item=>item.id))))return joinLists(base||[],local,remote,item=>item.id,(b,l,r)=>merge(b,l,r,ctx));
 }
 // Mốc giờ của cùng một lần gộp: lấy lần muộn hơn.
 if(/At$/.test(field)&&Number.isFinite(local)&&Number.isFinite(remote))return Math.max(local,remote);
 ctx.conflict=true;
 return ctx.prefer==='remote'?remote:local;
}
const read=raw=>{if(raw===null||raw===undefined)return undefined;try{return JSON.parse(raw);}catch{return raw;}};
/** Hai bản lưu có cùng nội dung không. */
export const sameRecord=(a,b)=>a===b||a!==null&&b!==null&&sameValue(read(a),read(b));
/**
 * Gộp một nhóm dữ liệu. `base` là bản cả hai máy cùng xuất phát, null là không có.
 * @param {string} key @param {string|null} base @param {string|null} local @param {string|null} remote @param {'local'|'remote'} [prefer]
 * @returns {{value:string|null;conflict:boolean}}
 */
export function mergeRecord(key,base,local,remote,prefer='local'){
 const pick=conflict=>({value:prefer==='remote'?remote:local,conflict});
 if(local===remote||remote===base)return {value:local,conflict:false};
 if(local===base)return {value:remote,conflict:false};
 if(LATEST.has(key))return pick(false);
 if(whole(key))return pick(true);
 const b=read(base),l=read(local),r=read(remote);
 if(l===undefined||r===undefined)return pick(true);
 const ctx={conflict:false,prefer},latest=LATEST_FIELDS[key];
 let value;
 if(latest&&plain(l)&&plain(r)){
  value={};
  for(const field of new Set([...Object.keys(r),...Object.keys(l)])){
   const one=latest(field)?(sameValue(l[field],b?.[field])||prefer==='remote'&&!sameValue(r[field],b?.[field])?r[field]:l[field]):merge(b?.[field],l[field],r[field],ctx,field);
   if(one!==undefined)value[field]=one;
  }
 }else value=merge(b,l,r,ctx);
 const raw=JSON.stringify(value);
 // Bản gộp phải còn hợp lệ (đúng dạng, chưa quá giới hạn). Không thì để người dùng chọn, không tự bỏ bớt.
 try{const clean=normalizeRecords({[key]:raw},false,true);if(typeof clean[key]!=='string')return pick(true);}catch{return pick(true);}
 return {value:raw,conflict:ctx.conflict};
}
