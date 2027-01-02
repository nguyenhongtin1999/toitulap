// Các gu đang được mặc: lọc theo bên đang xem, tìm bộ mẫu của từng gu và đếm món người dùng đã có.
import {CLOTHING_TRENDS} from '../content/clothing-trends.ts';
import {fitsWearer} from './clothing-wearer.mjs';

/** Mỗi bên một danh sách, gu nào có lời riêng cho bên đó thì dùng lời ấy. */
const sideList=who=>CLOTHING_TRENDS.map(trend=>trend.side?.[who]?{...trend,...trend.side[who]}:trend),SIDES={nam:sideList('nam'),nu:sideList('nu')},listOf=who=>who?SIDES[who]:CLOTHING_TRENDS;
/** @param {'nam'|'nu'|null} who */
export const wearerTrends=who=>listOf(who).filter(trend=>fitsWearer(trend,who));
/** @param {string} id @param {'nam'|'nu'|null} [who] */
export const clothingTrend=(id,who=null)=>listOf(who).find(trend=>trend.id===id)||null;
/** Gu này có trang riêng không (bấm từ tên gu của một bộ). */
export const trendOfStyle=(style,who)=>wearerTrends(who).find(trend=>trend.style===style)||null;
/** Tên gu viết giữa câu: “theo kiểu thanh lịch”, nhưng tên riêng như Y2K, Douyin hay tên nhóm nhạc thì giữ nguyên cách viết. */
const PROPER=['Y2K','Acubi','Douyin','aespa','NewJeans','LE SSERAFIM','IVE','BLACKPINK','BTS'];
export const styleWord=style=>style==='Nét Việt'?'nét Việt':PROPER.includes(style)?style:String(style).toLowerCase();
/** Màu nền của gu ở bên đang xem. @param {any} trend @param {'nam'|'nu'} who */
export const trendTone=(trend,who)=>who==='nam'&&trend.toneNam||trend.tone;
/** Nguồn của gu đọc cho bên đang xem, tối đa hai. @param {any} trend @param {'nam'|'nu'} who */
export const trendSources=(trend,who)=>trend.sources.filter(source=>!source.who||source.who===who).slice(0,2);
/** Các phần của thẻ “Đang hot”: Douyin đứng riêng, rồi tới nhóm nhạc K-pop, rồi những gu khác. @param {'nam'|'nu'|null} who */
export function trendParts(who){
 const all=wearerTrends(who),part=name=>all.filter(trend=>(trend.part||'')===name);
 // Bên đồ nam đưa nhóm nhạc nam lên trước để người xem thấy ngay một nhóm cùng phía với mình.
 const kpop=part('kpop').sort((a,b)=>who==='nam'?Number(b.id==='bts')-Number(a.id==='bts'):0);
 return {douyin:part('douyin')[0]||null,kpop,other:part('')};
}
/** Bộ mẫu xếp theo nhánh của gu; gu không chia nhánh thì trả về một nhóm không tên. @param {any} trend @param {any[]} looks @param {'nam'|'nu'} who */
export const trendBranches=(trend,looks,who)=>{const rows=trendLooks(trend,looks),branches=trend.branches?.[who]||[];return branches.length?branches.map(branch=>({...branch,looks:rows.filter(look=>look.branch===branch.id)})):[{id:'',title:'',say:'',looks:rows}];};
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
