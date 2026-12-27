// Dọn tủ: mỗi lượt mười hai món, bắt đầu từ món bị quên lâu nhất. Mỗi món chỉ hỏi một câu: mặc tiếp, sửa hay cho đi.
import {isAoDai} from './clothing-kinds.mjs';
import {clothingHistory,garmentShort,garmentTraits} from './clothing-match.mjs';
import {effectiveClothing} from './clothing-os.mjs';
import {outOfSeason,tryPurchase} from './clothing-plan.mjs';

/** @typedef {import('../content/clothing-catalog').ClothingPiece} Piece */
/** @typedef {{piece:Piece,days:number,never:boolean,planned:string}} SortRow `planned` là ngày gần nhất đã hẹn mặc món này */

/** Mười hai món là vừa mười lăm phút. */
export const SORT_ROUND=12;
/** Lượt dọn cũ hơn chừng này ngày thì hỏi lại từ đầu, món đang để trong túi cho đi vẫn còn. */
export const SORT_FRESH=60;
const RECENT=14,DAY=86400000,SLOTS=['top','bottom','layer','shoes','bag'];
/**
 * Món nên hỏi, lâu chưa mặc nhất đứng đầu. Áo dài, món mới mặc trong hai tuần, món đang giặt hay chờ sửa thì không hỏi; món đã hẹn ngày mặc xếp cuối.
 * @param {{catalog:Piece[],wardrobe:Record<string,string>,entries?:Record<string,{updatedAt:number}>,boards?:any[],wears?:{pieceId:string,day:string}[],day:string,done?:string[]}} input @returns {SortRow[]}
 */
export function sortQueue({catalog,wardrobe,entries={},boards=[],wears=[],day,done=[]}){
 const history=clothingHistory({boards,wears,day}),plans=new Map(),skip=new Set(done);
 for(const board of [...boards].sort((a,b)=>(a.day||'').localeCompare(b.day||'')))if(board.day>=day||board.uniform)for(const piece of effectiveClothing(board.selection,catalog))if(!plans.has(piece.id))plans.set(piece.id,board.day||'đồng phục');
 const rows=catalog.filter(piece=>piece.kind!=='none'&&wardrobe[piece.id]==='ready'&&!skip.has(piece.id)&&!isAoDai(piece)).flatMap(piece=>{
  const last=history.gap(piece.id),never=last===Infinity,days=never?entries[piece.id]?.updatedAt?Math.max(0,Math.floor((Date.parse(day+'T12:00:00Z')-entries[piece.id].updatedAt)/DAY)):0:last;
  return !never&&days<RECENT?[]:[{piece,days,never,planned:plans.get(piece.id)||''}];
 });
 // Món biết chắc bỏ quên từ hai tháng đứng trước món chưa ghi lần mặc nào. Cùng số ngày thì xen kẽ áo, quần, khoác, giày, túi, để mười hai món không thành mười hai chiếc áo.
 const turn=new Map(),order=row=>{const at=turn.get(row.piece.slot)||0;turn.set(row.piece.slot,at+1);return at*10+SLOTS.indexOf(row.piece.slot);},ranked=rows.map(row=>({row,order:order(row)})),weight=row=>row.never?Math.min(row.days,59):row.days;
 return ranked.sort((a,b)=>Number(!!a.row.planned)-Number(!!b.row.planned)||weight(b.row)-weight(a.row)||a.order-b.order).map(({row})=>row);
}
/**
 * Điều nên biết về một món trước khi quyết: đi được với mấy món trong đúng tủ này, có chiếc nào gần giống mặc thường hơn không.
 * `lean` là hướng trang nghiêng về, kèm lý do; người dùng luôn là người chọn.
 * @param {{row:SortRow,catalog:Piece[],wardrobe:Record<string,string>,boards?:any[],wears?:{pieceId:string,day:string}[],day:string,t?:number|null,looks?:any[],who?:'nam'|'nu',label?:(day:string)=>string}} input
 * @returns {{mates:number,lean:'keep'|'give'|'',say:string}}
 */
export function sortFacts({row,catalog,wardrobe,boards=[],wears=[],day,t=null,looks=[],who='nam',label=value=>value}){
 const {piece,days,never,planned}=row,history=clothingHistory({boards,wears,day}),{mates:{fit:mates,all,slot},twins}=tryPurchase({piece,catalog,wardrobe,wears,looks,who}),twin=twins.find(item=>item.piece.id!==piece.id&&history.gap(item.piece.id)<days),low=text=>text.replace(/^./,letter=>letter.toLowerCase());
 if(planned)return {mates,lean:'keep',say:planned==='đồng phục'?'Đồ đồng phục của bạn.':'Đã hẹn mặc '+label(planned)+'.'};
 if(twin)return {mates,lean:'give',say:'Có '+low(garmentShort(twin.piece))+' gần giống, bạn mặc thường hơn.'};
 if(outOfSeason(piece,garmentTraits(piece),t))return {mates,lean:'keep',say:garmentTraits(piece).type==='blazer'?'Đồ cho dịp chỉn chu, ít mặc là thường.':'Đồ trời lạnh, giữ lại chờ đúng mùa.'};
 if(!mates)return {mates,lean:'give',say:'Chưa ghép được với món nào trong tủ.'};
 if(!never&&days>=180)return {mates,lean:'give',say:'Hơn nửa năm chưa mặc, cho đi cũng nhẹ tủ.'};
 const other=slot==='shoes'?'đôi giày':slot==='bottom'?'chiếc quần':'chiếc áo',every=mates>=all;
 return every&&mates===1?{mates,lean:'',say:'Đi được với '+other+' đang có.'}:every?{mates,lean:'keep',say:'Đi được với cả '+mates+' '+other+' trong tủ, đáng giữ.'}:mates>2||mates*2>=all?{mates,lean:'keep',say:'Đi được với '+mates+' trên '+all+' '+other+', đáng giữ.'}:{mates,lean:'',say:'Chỉ đi được với '+mates+' trên '+all+' '+other+' trong tủ.'};
}
const CLOTH=['Đứt cúc','Bung gấu','Xù lông','Dính bẩn','Chật, rộng'];
/** Việc hay phải sửa của từng loại đồ. */
export const sortFixes=piece=>piece.slot==='shoes'?['Bong đế','Dính bẩn','Đứt quai']:piece.slot==='bag'?['Kẹt khoá','Đứt quai','Dính bẩn']:piece.slot==='bottom'?['Bung gấu','Kẹt khoá','Đứt cúc','Chật, rộng']:CLOTH;
/** Tách mã món và việc cần sửa trong sổ dọn tủ. */
export const fixNote=text=>{const at=text.indexOf('|');return at<0?{id:text,fix:''}:{id:text.slice(0,at),fix:text.slice(at+1)};};
