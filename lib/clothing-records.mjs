import {validLaundryFlow} from './laundry-flow-records.mjs';
import {validWardrobeV2} from './wardrobe-domain.mjs';
import {CLOTHING_LOOKS,CLOTHING_PIECES,CLOTHING_SLOTS,CLOTHING_OCCASIONS,CLOTHING_PREPARE} from '../content/clothing-catalog.ts';
import {clothingReady} from './clothing-os.mjs';
import {validClothingLayout} from './clothing-fit.mjs';
import {validTaskDate} from './task-records.mjs';
import {validClothingStorage} from './clothing-storage.mjs';
import {EXTRA_PIECES} from '../content/clothing-extras.ts';
import {validExtras,validExtraSpots} from './clothing-extras.mjs';

export const CLOTHING_WEATHER=['Chưa chọn','Nóng','Có thể mưa','Phòng máy lạnh','Se lạnh'];
export const CLOTHING_BOARD_LIMIT=40;
/** Số món người dùng tự thêm. Ảnh nằm trong kho riêng nên dữ liệu tủ đồ vẫn nhẹ. */
export const PERSONAL_LIMIT=60;
export function emptyClothing(){return {version:1,updatedAt:0,selection:{...CLOTHING_LOOKS[0].selection},locked:[],name:'',note:'',planDay:'',mixEntered:false,pins:[],boards:[],wardrobe:{},occasion:'Đi chơi',weather:'Chưa chọn',checks:{},still:false,onlyOwned:false};}
const object=v=>!!v&&typeof v==='object'&&!Array.isArray(v);
const text=(v,n)=>typeof v==='string'&&v.length<=n;
const list=(v,allowed,max)=>Array.isArray(v)&&v.length<=max&&new Set(v).size===v.length&&v.every(id=>allowed.includes(id));
const selection=(v,pieces)=>object(v)&&Object.keys(v).length===CLOTHING_SLOTS.length&&CLOTHING_SLOTS.every(s=>pieces.some(p=>p.slot===s.id&&p.id===v[s.id]))&&clothingReady(v,pieces);
const photo=v=>typeof v==='string'&&v.length<=9000&&/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/]+={0,2}$/.test(v);
const PHOTO_ID=/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/;
export function validPersonalClothing(items){return Array.isArray(items)&&items.length<=PERSONAL_LIMIT&&new Set(items.map(p=>p?.id)).size===items.length&&items.every(p=>object(p)&&typeof p.id==='string'&&/^own-[a-zA-Z0-9-]{1,80}$/.test(p.id)&&CLOTHING_SLOTS.some(s=>s.id===p.slot)&&text(p.name,80)&&p.name.trim()&&text(p.color,40)&&p.color.trim()&&/^#[0-9a-fA-F]{6}$/.test(p.hex)&&text(p.note,300)&&(p.kind===undefined||p.kind==='dress'&&p.slot==='top'||p.kind==='skirt'&&p.slot==='bottom')&&(p.image===undefined||photo(p.image))&&(p.photo===undefined||typeof p.photo==='string'&&PHOTO_ID.test(p.photo))&&(p.ratio===undefined||Number.isFinite(p.ratio)&&p.ratio>=.1&&p.ratio<=8)&&(p.make===undefined||text(p.make,24))&&(p.like===undefined||text(p.like,40))&&(p.for===undefined||list(p.for,CLOTHING_OCCASIONS.map(o=>o.id),CLOTHING_OCCASIONS.length)));}
export function validClothing(v){
 if(!object(v)||![1,2].includes(v.version)||!Number.isSafeInteger(v.updatedAt)||v.updatedAt<0||v.updatedAt>8640000000000000||JSON.stringify(v).length>140000)return false;
 if(v.version===1&&(v.entries!==undefined||v.care!==undefined))return false;
 if(v.personal!==undefined&&!validPersonalClothing(v.personal))return false;
 if(v.cityId!==undefined&&!['','can-tho','ho-chi-minh','ha-noi','da-nang','hue','da-lat'].includes(v.cityId))return false;
 if(v.shape!==undefined&&!['all','separates','dress'].includes(v.shape))return false;
 // Phụ kiện chỉ có mặt trong sổ “sẵn sàng” và trong `extras` của bản phối; năm phần của bộ đồ vẫn chỉ nhận quần áo, giày, túi.
 const pieces=[...CLOTHING_PIECES,...v.personal||[]],owned=[...pieces,...EXTRA_PIECES];
 if(v.version===2&&(!validWardrobeV2(v,owned)||Object.keys(v).some(k=>!['version','updatedAt','selection','locked','name','note','planDay','mixEntered','pins','boards','wardrobe','occasion','weather','checks','still','onlyOwned','personal','cityId','shape','storage','entries','care','activity','laundryFlow'].includes(k))))return false;
 if(v.laundryFlow!==undefined&&!validLaundryFlow(v.laundryFlow))return false;
 if(v.storage!==undefined&&!validClothingStorage(v.storage,v,pieces))return false;
 if(!selection(v.selection,pieces)||!list(v.locked,CLOTHING_SLOTS.map(s=>s.id),5)||!text(v.name,60)||!text(v.note,500)||typeof v.mixEntered!=='boolean'||typeof v.still!=='boolean'||typeof v.onlyOwned!=='boolean')return false;
 if(typeof v.planDay!=='string'||(v.planDay!==''&&!validTaskDate(v.planDay)))return false;
 if(!list(v.pins,CLOTHING_LOOKS.map(l=>l.id),CLOTHING_LOOKS.length)||!CLOTHING_OCCASIONS.some(o=>o.id===v.occasion)||!CLOTHING_WEATHER.includes(v.weather))return false;
 if(!object(v.wardrobe)||Object.keys(v.wardrobe).length>owned.length||!Object.entries(v.wardrobe).every(([id,state])=>owned.some(p=>p.id===id&&p.kind!=='none')&&['ready','laundry'].includes(state)))return false;
 if(!Array.isArray(v.boards)||v.boards.length>CLOTHING_BOARD_LIMIT||new Set(v.boards.map(b=>b?.id)).size!==v.boards.length||!v.boards.every(b=>object(b)&&text(b.id,100)&&b.id.trim()&&text(b.name,60)&&text(b.note,500)&&CLOTHING_OCCASIONS.some(o=>o.id===b.occasion)&&selection(b.selection,pieces)&&typeof b.day==='string'&&(b.day===''||validTaskDate(b.day))&&(b.layout===undefined||validClothingLayout(b.layout))&&(b.wornOn===undefined||validTaskDate(b.wornOn))&&(b.auto===undefined||typeof b.auto==='boolean')&&(b.event===undefined||text(b.event,24))&&(b.uniform===undefined||typeof b.uniform==='boolean')&&(b.week===undefined||[1,2].includes(b.week))&&(b.extras===undefined||validExtras(b.extras))&&(b.extraAt===undefined||validExtraSpots(b.extraAt,b.extras))))return false;
 const checksets={prepare:CLOTHING_PREPARE,...Object.fromEntries(CLOTHING_OCCASIONS.map(o=>[o.id,o.checks]))};
 return object(v.checks)&&Object.keys(v.checks).length<=Object.keys(checksets).length&&Object.entries(v.checks).every(([key,values])=>checksets[key]&&list(values,checksets[key],checksets[key].length));
}
