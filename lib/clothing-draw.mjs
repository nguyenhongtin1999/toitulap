// Rút một thẻ: bốc một bộ có người mẫu, rồi chọn một dáng và một kiểu tóc đã khớp với đúng bộ đó.
// Không đếm lượt, không điểm, không giới hạn: bí ý tưởng thì rút, chưa ưng thì rút lại. Vừa ra bộ nào thì tạm chưa ra lại bộ đó.
import {wornFigure} from '../content/clothing-worn.ts';
import {hairFor} from './clothing-hair.mjs';
import {skyGap} from './clothing-match.mjs';
import {effectiveClothing} from './clothing-os.mjs';
import {posesFor} from './clothing-poses.mjs';
import {fitsWearer} from './clothing-wearer.mjs';

/** @typedef {import('../content/clothing-catalog').ClothingLook} Look */
/** @typedef {{look:Look,pose:{pose:import('../content/clothing-poses').ClothingPose,why:string},hair:{hair:import('../content/clothing-hair').HairStyle,why:string}}} Drawn */
/** Nhớ mấy bộ vừa ra để lượt sau không gặp lại ngay. */
export const DRAW_MEMORY=12;
/** Lệch với trời quá mức này là nóng hoặc lạnh rõ rệt, không nên bày ra. */
const TOO_FAR=1.35;

/**
 * Những bộ rút được: có người mẫu, đúng bên đang xem, không quá lệch trời; áo dài chỉ có trong mùa Tết.
 * @param {{looks:Look[],catalog:import('../content/clothing-catalog').ClothingPiece[],who:'nam'|'nu',t?:number|null,tet?:boolean}} input @returns {Look[]}
 */
export const drawPool=({looks,catalog,who,t=null,tet=false})=>looks.filter(look=>fitsWearer(look,who)&&wornFigure(look.id)&&(tet||look.style!=='Nét Việt')&&skyGap(effectiveClothing(look.selection,catalog),t)<=TOO_FAR);
const pick=(list,random)=>list[Math.min(list.length-1,Math.floor(random()*list.length))];
/**
 * @param {{looks:Look[],catalog:import('../content/clothing-catalog').ClothingPiece[],who:'nam'|'nu',t?:number|null,tet?:boolean,recent?:string[],random?:()=>number}} input
 * @returns {Drawn|null}
 */
export function drawCards({looks,catalog,who,t=null,tet=false,recent=[],random=Math.random}){
 const pool=drawPool({looks,catalog,who,t,tet}),wide=pool.length?pool:drawPool({looks,catalog,who,tet}),skip=recent.slice(0,Math.min(DRAW_MEMORY,wide.length-1)),fresh=wide.filter(look=>!skip.includes(look.id)),look=pick(fresh.length?fresh:wide,random);if(!look)return null;
 const pieces=effectiveClothing(look.selection,catalog),extras=look.extras||[],poses=posesFor({pieces,who,extras}).filter(({pose})=>pose.shot).slice(0,4),hairs=hairFor({pieces,who,extras,style:look.style,branch:look.branch||'',limit:3});
 return poses.length&&hairs.length?{look,pose:pick(poses,random),hair:pick(hairs,random)}:null;
}
/** Ghi lại bộ vừa ra, mới nhất đứng trước. */
export const rememberDraw=(recent,id)=>[id,...recent.filter(item=>item!==id)].slice(0,DRAW_MEMORY);
