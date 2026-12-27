// Nhìn lại tháng: những bộ đã bấm “Đã mặc”, kể lại bằng màu hay mặc, ba món chủ lực và một tờ lịch.
// Không điểm, không xếp hạng, không so với ai. Nhật ký nằm trong cuốn sổ ở máy này (clothing-day.mjs), không gửi lên tài khoản.
import {effectiveClothing} from './clothing-os.mjs';
import {garmentAccent,garmentShort,garmentTone,garmentTraits,outfitKey} from './clothing-match.mjs';

/** @typedef {import('../content/clothing-catalog').ClothingPiece} Piece */
/** @typedef {import('../content/clothing-catalog').ClothingSelection} Selection */
/** @typedef {import('../content/clothing-catalog').ClothingOccasion} Occasion */
/** Một bộ đã mặc: mã năm món theo thứ tự áo, phần dưới, lớp ngoài, giày, túi, rồi tới buổi. @typedef {string[]} WornRow */
/** @typedef {{day:string,looks:{selection:Selection,occasion:string}[],pieces:Piece[]}} WornDay */

const SLOTS=['top','bottom','layer','shoes','bag'],two=n=>String(n).padStart(2,'0');
/** Giữ chừng bốn tháng, đủ để xem lại tháng trước và tháng trước nữa. */
export const LOG_KEEP=124;
const isDay=value=>/^\d{4}-\d{2}-\d{2}$/.test(value),isRow=row=>Array.isArray(row)&&row.length===6&&row.every(item=>typeof item==='string'&&item.length<=80);
/** Đọc nhật ký từ sổ đã lưu: ngày hỏng hay dòng hỏng thì bỏ, còn lại giữ nguyên. @param {unknown} raw @returns {Record<string,WornRow[]>} */
export function readWornLog(raw){
 if(!raw||typeof raw!=='object'||Array.isArray(raw))return {};
 return Object.fromEntries(Object.entries(raw).filter(([day,rows])=>isDay(day)&&Array.isArray(rows)&&rows.some(isRow)).sort((a,b)=>b[0].localeCompare(a[0])).slice(0,LOG_KEEP).map(([day,rows])=>[day,rows.filter(isRow).slice(0,3).map(row=>[...row])]));
}
const sameRow=(row,other)=>row.slice(0,5).join()===other.slice(0,5).join();
/**
 * Ghi hay gỡ một bộ đã mặc của một ngày. Một ngày giữ nhiều nhất ba bộ, bộ mới nhất đứng cuối.
 * @template {{log?:Record<string,WornRow[]>}} T
 * @param {T} book @param {string} day @param {{selection:Selection,occasion?:string}} worn @param {boolean} on @returns {T}
 */
export function noteWorn(book,day,{selection,occasion=''},on){
 const row=[...SLOTS.map(slot=>selection[slot]||''),occasion],rest=(book.log?.[day]||[]).filter(item=>!sameRow(item,row)),rows=on?[...rest,row].slice(-3):rest,log={...(book.log||{})};
 if(rows.length)log[day]=rows;else delete log[day];
 const next={...book,log:readWornLog(log)};if(!Object.keys(next.log).length)delete next.log;return next;
}

const pick=row=>/** @type {Selection} */(Object.fromEntries(SLOTS.map((slot,index)=>[slot,row[index]||slot+'-none'])));
/** Bộ ghép lại từ những món đã ghi lần mặc trong một ngày, dùng cho những ngày trước khi có nhật ký. */
function fromWears(ids,catalog){
 const pieces=ids.flatMap(id=>catalog.filter(piece=>piece.id===id)),of=slot=>pieces.find(piece=>piece.slot===slot)?.id||'',top=pieces.find(piece=>piece.slot==='top');
 return top&&(top.kind==='dress'||of('bottom'))&&of('shoes')?pick([of('top'),top.kind==='dress'?'':of('bottom'),of('layer'),of('shoes'),of('bag')]):null;
}
/**
 * Những ngày đã mặc của một tháng (`2026-12`), ngày sớm đứng trước. Nhật ký là chính; ngày nào chưa có thì đọc từ bộ đã đánh dấu mặc và sổ lần mặc của từng món.
 * @param {{log?:Record<string,WornRow[]>,boards?:any[],wears?:{pieceId:string,day:string}[],catalog:Piece[],month:string}} input @returns {WornDay[]}
 */
export function monthDays({log={},boards=[],wears=[],catalog,month}){
 const days=new Map(),add=(day,selection,occasion)=>{
  const pieces=/** @type {Piece[]} */(effectiveClothing(selection,catalog)).filter(piece=>piece.kind!=='none'),top=pieces.find(piece=>piece.slot==='top');if(!top||top.kind!=='dress'&&!pieces.some(piece=>piece.slot==='bottom'))return;
  const row=days.get(day)||{day,looks:[],pieces:[]};if(row.looks.some(look=>outfitKey(look.selection)===outfitKey(selection)))return;
  row.looks.push({selection,occasion});row.pieces.push(...pieces.filter(piece=>!row.pieces.some(item=>item.id===piece.id)));days.set(day,row);
 };
 for(const [day,rows] of Object.entries(log))if(day.startsWith(month))for(const row of rows)add(day,pick(row),row[5]);
 for(const board of boards)if(board.wornOn?.startsWith(month)&&!log[board.wornOn])add(board.wornOn,board.selection,board.occasion);
 const loose=new Map();for(const wear of wears)if(wear.day.startsWith(month)&&!days.has(wear.day))loose.set(wear.day,[...(loose.get(wear.day)||[]),wear.pieceId]);
 for(const [day,ids] of loose){const selection=fromWears(ids,catalog);if(selection)add(day,selection,'');}
 return [...days.values()].sort((a,b)=>a.day.localeCompare(b.day));
}
/** Những tháng có gì để xem, mới nhất đứng trước; tháng đang xem luôn có mặt. @param {{log?:Record<string,WornRow[]>,boards?:any[],wears?:{day:string}[],today:string}} input @returns {string[]} */
export function wornMonths({log={},boards=[],wears=[],today}){
 const now=today.slice(0,7),seen=new Set([now,...Object.keys(log),...boards.map(board=>board.wornOn||''),...wears.map(wear=>wear.day)].map(day=>day.slice(0,7)).filter(month=>/^\d{4}-\d{2}$/.test(month)&&month<=now));
 return [...seen].sort().reverse().slice(0,6);
}

/** Màu của một món gọi bằng tiếng thường, gom những sắc gần nhau vào một họ. @param {string} hex @returns {string} */
export function colourWord(hex){
 const {light:l,chroma:c,hue:h}=garmentTone(hex);
 if(c<.02)return l>.9?'trắng':l>.4?'xám':'đen';
 if(h>=45&&h<115)return c<.045&&l>.86?'kem':h>=78&&l>.8&&c>=.06?'vàng':c>=.12?l>.6?h>=78?'vàng':'cam':'nâu':l>.55?'be':'nâu';
 if(h>=115&&h<170)return c<.075?'olive':'xanh lá';
 if(h>=170&&h<292)return l<.4?c<.026?'đen':'navy':'xanh';
 if(h>=292&&h<330)return 'tím';
 return l>.7?'hồng':'đỏ';
}
/** Mỗi phần của bộ đồ chiếm chừng bao nhiêu diện tích khi nhìn vào. */
const AREA={top:3,bottom:3,layer:3,shoes:.7,bag:.5};
const area=piece=>piece.kind==='dress'?6:AREA[piece.slot]||0;
/**
 * Kể lại một tháng: màu hay mặc (cộng lại đủ 100), ba món chủ lực kèm số ngày mặc, và ba từ gọi tên cả tháng. Mới ghi dưới năm ngày thì chưa gọi tên.
 * @param {WornDay[]} days
 * @returns {{days:number,looks:number,colours:{word:string,hex:string,share:number,dark:boolean}[],heroes:{piece:Piece,name:string,times:number}[],words:string[]}}
 */
export function monthStory(days){
 const counts=new Map(),families=new Map();let dress=0,worn=0,light=0,loud=0,all=0;
 for(const {day,pieces} of days)for(const piece of pieces){
  const known=counts.get(piece.id)||{piece,times:0,last:''};known.times++;known.last=day;counts.set(piece.id,known);
  const size=area(piece),tone=garmentTone(piece.hex),word=colourWord(piece.hex),family=families.get(word)||{word,size:0,hexes:new Map()};family.size+=size;family.hexes.set(piece.hex,(family.hexes.get(piece.hex)||0)+size);families.set(word,family);
  if(piece.slot!=='bag'){dress+=garmentTraits(piece).dress;worn++;}if(size>=3){light+=tone.light*size;all+=size;if(garmentAccent(tone)>=.3)loud+=size;}
 }
 const ranked=[...families.values()].sort((a,b)=>b.size-a.size),top=ranked.slice(0,5),total=top.reduce((sum,item)=>sum+item.size,0)||1;
 const shares=top.map(item=>Math.round(item.size/total*100));if(shares.length)shares[0]+=100-shares.reduce((sum,value)=>sum+value,0);
 const colours=top.map((item,index)=>{const hex=[...item.hexes].sort((a,b)=>b[1]-a[1])[0][0];return {word:item.word,hex,share:shares[index],/** Nền tối thì chữ trên dải màu là chữ trắng. */dark:garmentTone(hex).light<.58};}).filter(item=>item.share>0);
 const best=(...slots)=>[...counts.values()].filter(item=>slots.includes(item.piece.slot)).sort((a,b)=>b.times-a.times||b.last.localeCompare(a.last)),picked=[];
 for(const row of [best('top'),best('bottom'),best('shoes'),best('layer'),best('bag'),best(...SLOTS)])for(const item of row.slice(0,1))if(picked.length<3&&!picked.includes(item))picked.push(item);
 const heroes=picked.map(({piece,times})=>({piece,times,name:garmentShort(piece).replace(/^./,letter=>letter.toUpperCase())})),level=worn?dress/worn:0;
 const words=days.length<5?[]:[level>=2.35?'Chỉn chu':level>=1.65?'Gọn':'Thoải mái',all&&loud/all>=.22?'tươi':all&&light/all<.5?'trầm':'nhã','mê '+(colours[0]?.word||'đơn giản')];
 return {days:days.length,looks:new Set(days.flatMap(row=>row.looks.map(look=>outfitKey(look.selection)))).size,colours,heroes,words};
}
/**
 * Tờ lịch của một tháng, tuần bắt đầu từ Thứ Hai; ô trống đầu và cuối là chuỗi rỗng.
 * @param {string} month @returns {string[][]}
 */
export function monthGrid(month){
 const [year,number]=month.split('-').map(Number),count=new Date(Date.UTC(year,number,0)).getUTCDate(),lead=(new Date(Date.UTC(year,number-1,1)).getUTCDay()+6)%7;
 const cells=[...Array.from({length:lead},()=>''),...Array.from({length:count},(_,index)=>month+'-'+two(index+1))];while(cells.length%7)cells.push('');
 return Array.from({length:cells.length/7},(_,row)=>cells.slice(row*7,row*7+7));
}
/** Cuối tháng (ba ngày cuối) thì kể tháng này, năm ngày đầu tháng thì kể tháng vừa qua, còn lại thì chỉ để sẵn ở dưới. @param {string} today @returns {{month:string,due:boolean}} */
export function monthTurn(today){
 const [year,number,day]=today.split('-').map(Number),last=new Date(Date.UTC(year,number,0)).getUTCDate();
 return day<=5?{month:number===1?year-1+'-12':year+'-'+two(number-1),due:true}:{month:today.slice(0,7),due:day>last-3};
}
export const monthName=month=>'Tháng '+Number(month.slice(5));
