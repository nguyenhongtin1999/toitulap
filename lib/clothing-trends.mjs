// Các gu đang được mặc: lọc theo bên đang xem, tìm bộ mẫu của từng gu và đếm món người dùng đã có.
import {CLOTHING_TRENDS} from '../content/clothing-trends.ts';
import {fitsWearer} from './clothing-wearer.mjs';

/** @param {'nam'|'nu'|null} who */
export const wearerTrends=who=>CLOTHING_TRENDS.filter(trend=>fitsWearer(trend,who));
export const clothingTrend=id=>CLOTHING_TRENDS.find(trend=>trend.id===id)||null;
/** Gu này có trang riêng không (bấm từ tên gu của một bộ). */
export const trendOfStyle=(style,who)=>wearerTrends(who).find(trend=>trend.style===style)||null;
/** Tên gu viết giữa câu: “theo kiểu thanh lịch”, nhưng Y2K, Acubi và Nét Việt giữ chữ hoa. */
export const styleWord=style=>({'Y2K':'Y2K','Acubi':'Acubi','Nét Việt':'nét Việt'})[style]||String(style).toLowerCase();
/** Bộ mẫu của gu: bộ có phụ kiện đứng trước vì kể rõ gu hơn. @param {any[]} looks bộ của bên đang xem */
export const trendLooks=(trend,looks)=>looks.filter(look=>look.style===trend.style).sort((a,b)=>Number(!!b.extras?.length)-Number(!!a.extras?.length));
/**
 * Buổi để ghép thử một gu: gu có bộ cho buổi đang chọn thì giữ nguyên, không thì lấy buổi gu đó hay được mặc nhất.
 * @param {any} trend @param {any[]} looks @param {string} occasion @returns {string}
 */
export function trendOccasion(trend,looks,occasion){
 const count=new Map();for(const look of trendLooks(trend,looks))for(const id of look.occasions)count.set(id,(count.get(id)||0)+1);
 return count.has(occasion)?occasion:[...count].sort((a,b)=>b[1]-a[1])[0]?.[0]||occasion;
}
/**
 * Món làm nên gu, kèm món nào người dùng đã có. Món tự thêm “giống” món mẫu thì tính là có.
 * @param {any} trend @param {'nam'|'nu'} who @param {{pieces:any[],extras:any[],wardrobe:Record<string,string>,personal?:any[]}} input
 */
export function trendKeys(trend,who,{pieces,extras,wardrobe,personal=[]}){
 return trend.keys[who].flatMap(id=>{
  const piece=pieces.find(item=>item.id===id),extra=piece?null:extras.find(item=>item.id===id);if(!piece&&!extra)return [];
  return [{id,piece:piece||null,extra,owned:!!wardrobe[id]||personal.some(item=>item.like===id)}];
 });
}
