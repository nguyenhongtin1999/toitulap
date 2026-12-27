// Xếp đồ cho cả Tết: việc của từng ngày, bộ hợp từng ngày, những việc nên xong trước, và gom đúng những món đó thành vali về quê.
import {effectiveClothing} from './clothing-os.mjs';
import {isAoDai} from './clothing-kinds.mjs';
import {clothingEvent} from './clothing-events.mjs';
import {garmentShort,garmentTraits} from './clothing-match.mjs';
import {garmentCall} from './clothing-day.mjs';
import {weekWash} from './clothing-plan.mjs';

/** @typedef {import('../content/clothing-catalog').ClothingPiece} Piece */
/** @typedef {{day:string,selection:any,event?:string,occasion:string,uniform?:boolean}} Board */

const low=text=>text.replace(/^./,letter=>letter.toLowerCase()),list=items=>items.join(', ').replace(/, ([^,]*)$/,' và $1');
/**
 * Một ngày Tết định làm gì: điều người dùng đã chọn cho ngày đó, rồi bộ đã hẹn, rồi tới việc hay làm của ngày ấy.
 * @param {import('./clothing-tet.mjs').TetDay} day @param {{o?:string,e?:string,r?:number}} [note] @param {Board|null} [board]
 */
export function tetWhen(day,note={},board=null){
 const event=clothingEvent(note.o?note.e:board?board.event||(clothingEvent(day.event)?.base===board.occasion?day.event:''):day.event);return {occasion:note.o||board?.occasion||event?.base||'Đi chơi',event,rest:!!note.r&&!board};
}
/**
 * Việc nên xong trước Tết, đọc từ chính những bộ đã xếp: món đang giặt, món lâu chưa mặc, món mặc hai lần, món cần ủi. Nhiều nhất năm việc.
 * @param {{boards:Board[],days:import('./clothing-tet.mjs').TetDay[],catalog:Piece[],wardrobe:Record<string,string>,entries?:Record<string,{careStage:string}>,history:ReturnType<typeof import('./clothing-match.mjs').clothingHistory>,left?:number,sky?:(day:string,late:boolean)=>{t:number}}} input `left` là số ngày còn lại tới mùng 1; `sky` là trời của từng ngày, để nhắc khi trời lạnh mà bộ chưa có lớp khoác
 * @returns {{id:string,title:string,note:string}[]}
 */
export function tetTasks({boards,days,catalog,wardrobe,entries={},history,left=30,sky=undefined}){
 const label=day=>days.find(item=>item.day===day)?.label||'',low1=day=>low(label(day)),rows=[...boards].sort((a,b)=>a.day.localeCompare(b.day)),worn=new Map();
 for(const board of rows)for(const piece of effectiveClothing(board.selection,catalog))if(!worn.has(piece.id))worn.set(piece.id,{piece,day:board.day});
 const all=[...worn.values()],out=[],named=items=>{const more=items.length-2,names=items.slice(0,more>1?2:3).map(({piece})=>low(garmentCall(piece)));return more>1?names.join(', ')+' và '+more+' món nữa':list(names);};
 const wet=all.filter(({piece})=>wardrobe[piece.id]==='laundry');for(const {piece,day} of wet.slice(0,2))out.push(entries[piece.id]?.careStage==='repair'?{id:'sua-'+piece.id,title:'Sửa xong '+low(garmentCall(piece)),note:'Mặc ngày '+low1(day)+', món này đang chờ sửa'}:{id:'giat-'+piece.id,title:'Giặt '+low(garmentCall(piece)),note:'Mặc ngày '+low1(day)+', phơi khô rồi treo riêng'});
 const dress=all.find(({piece})=>isAoDai(piece));if(dress)out.push({id:'ao-dai',title:'Mặc thử lại áo dài',note:left>7?'Chật hay sút chỉ thì còn kịp đem sửa':'Chật hay sút chỉ thì chọn sẵn một bộ khác'});
 const cold=sky?rows.filter(board=>sky(board.day,!!clothingEvent(board.event)?.late).t<22&&!effectiveClothing(board.selection,catalog).some(piece=>piece.slot==='layer')):[];if(cold.length>=2)out.push({id:'am',title:'Chuẩn bị một chiếc khoác ấm',note:cold.length+' ngày trời lạnh mà bộ chưa có lớp khoác'});
 const idle=all.filter(({piece})=>!isAoDai(piece)&&piece.slot!=='bag'&&history.gap(piece.id)>=60&&history.gap(piece.id)<Infinity).sort((a,b)=>history.gap(b.piece.id)-history.gap(a.piece.id))[0];if(idle)out.push({id:'thu-'+idle.piece.id,title:'Mặc thử '+low(garmentShort(idle.piece)),note:history.gap(idle.piece.id)+' ngày chưa mặc, xem còn vừa không'});
 const again=weekWash(rows.filter(board=>!board.uniform),catalog);if(again)out.push({id:'lai-'+again.piece.id,title:'Giặt '+low(garmentCall(again.piece))+' giữa chừng',note:'Mặc '+low1(again.first)+', tới '+low1(again.day)+' mặc lại'});
 const press=all.filter(({piece})=>{const {type,dress:formal}=garmentTraits(piece);return ['shirt','aodai','blazer','pleat'].includes(type)||piece.slot==='bottom'&&formal>=2;}).sort((a,b)=>Number(garmentTraits(b.piece).type==='shirt')-Number(garmentTraits(a.piece).type==='shirt'));if(press.length)out.push({id:'ui',title:'Ủi sẵn '+named(press),note:'Treo riêng một góc tủ trước '+low1(days[0].day)});
 const polish=all.filter(({piece})=>['leather','heel'].includes(garmentTraits(piece).type));if(polish.length)out.push({id:'giay',title:'Lau '+list(polish.slice(0,2).map(({piece})=>low(garmentShort(piece)))),note:'Xem đế và quai có bong chỗ nào không'});
 return out.slice(0,5);
}
/** Gom đúng những món đã xếp cho các ngày còn lại thành một chuyến về quê, mỗi món nhớ mặc ngày nào. */
export function tetTrip({boards,days,catalog,from=''}){
 const rows=days.filter(day=>day.day>=from).flatMap(day=>{const board=boards.find(item=>item.day===day.day);return board?[{label:day.label,selection:board.selection,title:board.name}]:[];}),pieces=[];
 for(const row of rows)for(const piece of effectiveClothing(row.selection,catalog))if(!pieces.some(item=>item.id===piece.id))pieces.push(piece);
 const order=['top','bottom','layer','shoes','bag'];return {pieces:pieces.sort((a,b)=>order.indexOf(a.slot)-order.indexOf(b.slot)),outfits:rows};
}
