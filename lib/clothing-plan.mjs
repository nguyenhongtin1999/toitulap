// Xếp giúp cả tuần, tìm món lâu chưa mặc, thử một món định mua và xếp vali: những việc nghĩ hộ dựa trên cùng một bộ luật ghép.
import {effectiveClothing} from './clothing-os.mjs';
import {garmentFamily,toneGap} from './clothing-fit.mjs';
import {garmentKind,isAoDai} from './clothing-kinds.mjs';
import {bagFits,clothingHistory,garmentAccent,garmentTone,garmentTraits,outfitName,pairOutfits,suggestOutfits} from './clothing-match.mjs';

/** @typedef {import('../content/clothing-catalog').ClothingPiece} Piece */
/** @typedef {import('../content/clothing-catalog').ClothingLook} Look */
/** @typedef {{t:number|null,rain?:boolean,ac?:boolean}} Sky */

const DAY=86400000,gapDays=(a,b)=>Math.round((Date.parse(a+'T00:00:00Z')-Date.parse(b+'T00:00:00Z'))/DAY);
export const weekdayOf=day=>new Date(day+'T12:00:00Z').getUTCDay();

/** Mặc lại cùng một món trong tuần thì trừ bao nhiêu. Áo mặc một lần là phải giặt nên càng sát ngày càng trừ nặng; quần mặc lại được; lớp khoác ít phải giặt nhưng mặc liền hai ngày thì nhìn như một bộ. */
const reuse=(slot,gap)=>slot==='top'?gap<=1?11:gap===2?5.5:gap===3?4:3:slot==='bottom'?gap<=1?1.8:.9:slot==='layer'?gap<=1?2.4:gap===2?1.4:.7:slot==='shoes'?.15:0;
/**
 * Điểm trừ cho món đã nằm ở một ngày khác trong tuần. Dịp cần để ý thì chỉ xét ngày liền kề (`within` là 1): đi đám cưới thứ Bảy vẫn mặc lại được chiếc sơ mi của thứ Hai.
 * @param {{day:string,selection:any}[]} boards @param {string} day @param {Piece[]} catalog @param {number} [within] @returns {Record<string,number>}
 */
export function weekSpent(boards,day,catalog,within=6){
 const spent={};
 for(const board of boards){
  if(!board.day||board.day===day)continue;const gap=Math.abs(gapDays(board.day,day));if(gap>within)continue;
  for(const piece of effectiveClothing(board.selection,catalog)){const cost=reuse(piece.slot,gap);if(cost)spent[piece.id]=(spent[piece.id]||0)+cost;}
 }
 return spent;
}

/** Tuần thường của một người, tính từ Chủ nhật, trang điền trước: theo những lần đã chọn, chưa có thì ngày thường đi làm hoặc đi học, cuối tuần đi chơi. */
export function guessWeek(usual,base='Đi làm'){
 const work=['Đi học','Đi làm'].includes(base)?base:'Đi làm';
 return Array.from({length:7},(_,weekday)=>usual(weekday)||(weekday===0||weekday===6?'Đi chơi':work));
}

/** Ngày khó mặc thì giữ được bộ hợp hơn khi hai ngày cùng cần một món; dịp cần để ý và tiệc chỉ chọn trong những bộ gần hợp nhất, các ngày khác nhường. */
const weight=slot=>slot.event?slot.event.weight??1.7:slot.occasion==='Dự tiệc'?1.4:slot.occasion==='Đi làm'?1.1:1,close=slot=>slot.event?slot.event.close??(slot.event.tet?Infinity:1.6):slot.occasion==='Dự tiệc'?2.6:Infinity;
/** Mỗi dịp riêng chỉ né hai ngày liền kề; các ngày Tết đi liền nhau nên né cả tuần như ngày thường. */
export const reachOf=event=>event&&!event.tet?1:6;
/**
 * Xếp cả tuần. Mỗi ngày lấy những bộ hợp nhất với buổi và trời, rồi chọn cách ghép cả bảy ngày sao cho áo cách nhau xa nhất mà ngày nào cũng còn hợp;
 * chọn lần lượt từng ngày thì hai ngày cuối hay phải mặc lại cùng một chiếc áo.
 * `pick` trả về các bộ hợp với một ngày, đã trừ những món có ở ngày người dùng tự chọn; `old` là bộ cũ của ngày đó khi xếp lại, để lần sau ra bộ khác.
 * Dịp cần để ý mà tủ không có bộ hợp thì để trống, không xếp cho có.
 * @template {{day:string,occasion:string,event?:{id:string,tet?:boolean,weight?:number,close?:number}|null,uniform?:any,old?:any}} Slot
 * @param {{slots:Slot[],boards:any[],pick:(slot:Slot,boards:any[],spent:Record<string,number>)=>{selection:any,title:string,exact:boolean,score?:number}[],catalog:Piece[]}} input
 * @returns {{chosen:(Slot&{selection:any,title:string})[],empty:Slot[]}}
 */
export function planWeek({slots,boards,pick,catalog}){
 const chosen=[],empty=[],fixed=[...boards],days=[];
 for(const slot of slots)if(slot.uniform){chosen.push({...slot,selection:{...slot.uniform},title:'Đồng phục'});fixed.push({day:slot.day,occasion:slot.occasion,selection:slot.uniform});}
 for(const slot of slots.filter(slot=>!slot.uniform)){
  const old=slot.old,fit=pick(slot,fixed,weekSpent(fixed,slot.day,catalog,reachOf(slot.event))).filter(item=>item.exact||!slot.event||slot.event.tet),best=Math.max(...fit.map(item=>item.score??0)),list=fit.filter(item=>(item.score??best)>=best-close(slot));if(!list.length){empty.push(slot);continue;}
  // Xếp lại mà chỉ khác đôi giày thì nhìn như chưa đổi gì, nên cùng áo cùng phần dưới là bị lùi xuống.
  const again=item=>!old||item.selection.top!==old.top?0:item.selection.bottom===old.bottom?9:1.5;
  days.push({slot,list:list.map((item,index)=>({item,pieces:effectiveClothing(item.selection,catalog),body:item.selection.top+'|'+item.selection.bottom,worth:(item.score??-index)*weight(slot)-(item.exact?0:6)-again(item)}))});
 }
 // Giữ 90 cách xếp tốt nhất sau mỗi ngày: đủ để thấy cách nhường áo cho nhau, mà vẫn xong trong vài phần nghìn giây.
 let ways=[{worth:0,rows:[]}];
 for(const {slot,list} of days.sort((a,b)=>a.slot.day.localeCompare(b.slot.day)))ways=ways.flatMap(way=>list.map(row=>{
  let worth=way.worth+row.worth;for(const before of way.rows){const gap=Math.abs(gapDays(before.day,slot.day));for(const piece of row.pieces)if(before.row.pieces.includes(piece))worth-=reuse(piece.slot,gap);if(before.row.body===row.body)worth-=1.5;}
  return {worth,rows:[...way.rows,{day:slot.day,slot,row}]};
 })).sort((a,b)=>b.worth-a.worth).slice(0,90);
 for(const {slot,row} of ways[0].rows)chosen.push({...slot,selection:{...row.item.selection},title:row.item.title});
 return {chosen:chosen.sort((a,b)=>a.day.localeCompare(b.day)),empty};
}
/**
 * Chiếc áo phải mặc lại trong tuần thì cần giặt ở giữa: trả về chiếc cần nhắc sớm nhất, kèm ngày mặc lại.
 * @param {{day:string,selection:any,uniform?:boolean}[]} boards @param {Piece[]} catalog
 */
export function weekWash(boards,catalog){
 const seen=new Map(),again=[];
 for(const board of [...boards].filter(board=>board.day).sort((a,b)=>a.day.localeCompare(b.day))){const top=catalog.find(piece=>piece.id===board.selection.top);if(!top)continue;if(seen.has(top.id))again.push({piece:top,day:board.day,first:seen.get(top.id)});seen.set(top.id,board.day);}
 return again[0]||null;
}

/** Đồ lễ, blazer, và áo khoác ấm lúc trời nóng: lâu chưa mặc là chuyện bình thường. */
export const outOfSeason=(piece,traits,t)=>traits.type==='aodai'||traits.type==='blazer'||piece.slot==='layer'&&traits.warm>=1.5&&(t??27)>=25;
/**
 * Món sẵn sàng mà lâu rồi chưa mặc, lâu nhất đứng trước, kèm một bộ mới có đúng món đó. Đồ trái mùa và đồ lễ thì không nhắc.
 * Món chưa ghi lần mặc nào chỉ được nhắc khi người dùng vẫn đều đặn ghi các món khác, để không trách nhầm.
 * @param {{catalog:Piece[],wardrobe:Record<string,string>,entries?:Record<string,{updatedAt:number}>,boards?:any[],wears?:{pieceId:string,day:string}[],day:string,occasion:string,sky:Sky,looks?:Look[],who?:'nam'|'nu',ride?:boolean,limit?:number,after?:number}} input
 * @returns {{piece:Piece,days:number,never:boolean,selection:any,title:string,occasion:string}[]}
 */
export function forgottenPieces({catalog,wardrobe,entries={},boards=[],wears=[],day,occasion,sky,looks=[],who='nam',ride=false,limit=4,after=60}){
 const history=clothingHistory({boards,wears,day}),recent=new Set([...wears.map(wear=>wear.day),...boards.map(board=>board.wornOn).filter(Boolean)].filter(date=>date<=day&&gapDays(day,date)<=after)),steady=recent.size>=8;
 const pool=catalog.filter(piece=>piece.kind!=='none'&&piece.slot!=='bag'&&wardrobe[piece.id]==='ready'),out=[];
 const rows=pool.flatMap(piece=>{
  if(outOfSeason(piece,garmentTraits(piece),sky.t))return [];const last=history.gap(piece.id);if(last<Infinity)return last>=after?[{piece,days:last,never:false}]:[];
  const since=entries[piece.id]?.updatedAt?Math.floor((Date.parse(day+'T12:00:00Z')-entries[piece.id].updatedAt)/DAY):0;return steady&&since>=after?[{piece,days:since,never:true}]:[];
 }).sort((a,b)=>b.days-a.days);
 // Chỉ thử tám món lâu nhất để trang mở vẫn nhanh dù tủ có vài chục món.
 for(const row of rows.slice(0,8)){
  if(out.length>=limit)break;
  // Ghép cho buổi đang hỏi trước; món đó không hợp buổi này thì tìm buổi nó hợp nhất.
  let best=null;for(const when of [occasion,'Đi chơi','Đi làm','Dự tiệc'].filter((item,index,all)=>all.indexOf(item)===index)){const [first]=suggestOutfits({catalog,wardrobe,occasion:when,sky,looks,boards,wears,day,who,ride,limit:1,must:row.piece.id});if(first?.exact){best={...first,occasion:when};break;}best=best||first&&{...first,occasion:when};}
  if(best&&!out.some(item=>JSON.stringify(item.selection)===JSON.stringify(best.selection)))out.push({...row,selection:best.selection,title:best.title,occasion:best.occasion});
 }
 return out;
}

const WHENS=['Đi học','Đi làm','Đi chơi','Hẹn gặp','Dự tiệc','Di chuyển'];
/** Hai màu mà đứng xa nhìn tưởng một: gần nhau cả sáng tối lẫn sắc, và không phải một bên xám, một bên có màu. */
const alikeColour=(a,b)=>{const x=garmentTone(a),y=garmentTone(b),turn=Math.abs(x.hue-y.hue)%360;return toneGap(a,b)<7&&!(x.chroma<.025!==y.chroma<.025&&Math.abs(x.chroma-y.chroma)>.03)&&(x.chroma<.04||y.chroma<.04||Math.min(turn,360-turn)<40);};
const sameKind=(a,b)=>a.slot===b.slot&&(a.kind||'')===(b.kind||'')&&(garmentFamily(a)&&garmentFamily(a)===garmentFamily(b)||!!garmentKind(a.make)&&a.make===b.make);
/**
 * Thử một món định mua với đúng tủ đang có: ghép được mấy bộ đáng mặc, hợp những buổi nào, và có trùng món đang có không.
 * Chỉ đếm những cách ghép ăn nhập, không nhân số món với nhau.
 * @param {{piece:Piece,catalog:Piece[],wardrobe:Record<string,string>,wears?:{pieceId:string}[],looks?:Look[],who?:'nam'|'nu'}} input
 * @returns {{total:number,mates:{fit:number,all:number,slot:string},whens:string[],outfits:{occasion:string,selection:any,title:string}[],twins:{piece:Piece,wears:number}[]}}
 */
export function tryPurchase({piece,catalog,wardrobe,wears=[],looks=[],who='nam'}){
 const owned=catalog.filter(item=>item.kind!=='none'&&wardrobe[item.id]&&item.id!==piece.id),pool=[...owned,piece],sky={t:piece.slot==='layer'?21:null},carry=piece.slot==='bag';
 const good=pairOutfits({catalog:pool,must:carry?'':piece.id,occasions:carry?WHENS.filter(occasion=>bagFits(piece,occasion)):WHENS,sky,looks,who}).filter(item=>item.fine).map(item=>carry?{...item,selection:{...item.selection,bag:piece.id}}:item),bodies=new Set(good.map(item=>item.key)),mateSlot=piece.slot==='top'?piece.kind==='dress'?'shoes':'bottom':'top',mates=new Set(good.map(item=>item.selection[mateSlot]));
 const all=[...catalog.filter(item=>item.kind==='none'),...pool],outfits=[],used=new Set();
 // Mỗi buổi một bộ hợp nhất, mỗi bộ một món đi kèm khác nhau để thấy món này đa dụng tới đâu.
 for(const occasion of WHENS){const worth=item=>item.score-(used.has(item.selection[mateSlot])?1.6:0),best=good.filter(item=>item.occasion===occasion).sort((a,b)=>worth(b)-worth(a))[0];if(!best||outfits.some(item=>JSON.stringify(item.selection)===JSON.stringify(best.selection)))continue;used.add(best.selection[mateSlot]);outfits.push({occasion,selection:best.selection,title:outfitName(best.selection,all)});}
 const same=wardrobe[piece.id]?catalog.filter(item=>item.id===piece.id):[],twins=[...same,...owned.filter(item=>sameKind(item,piece)&&alikeColour(item.hex,piece.hex)||isAoDai(item)&&isAoDai(piece)).sort((a,b)=>toneGap(a.hex,piece.hex)-toneGap(b.hex,piece.hex))].map(item=>({piece:item,wears:wears.filter(wear=>wear.pieceId===item.id).length}));
 return {total:bodies.size,mates:{fit:mates.size,all:owned.filter(item=>item.slot===mateSlot&&(mateSlot!=='top'||piece.slot!=='bottom'||item.kind!=='dress')).length,slot:mateSlot},whens:WHENS.filter(occasion=>good.some(item=>item.occasion===occasion)),outfits:outfits.slice(0,3),twins:twins.slice(0,2)};
}
/** Lấy vài món rải đều trong từng nhóm, đủ để so màu với nhau mà không phải thử cả tủ. */
const sampleCloset=(catalog,wardrobe)=>['top','bottom','shoes'].flatMap(slot=>{const mine=catalog.filter(piece=>piece.slot===slot&&piece.kind!=='none'&&wardrobe[piece.id]),keep=slot==='top'?8:slot==='bottom'?6:4;return mine.length<=keep?mine:Array.from({length:keep},(_,index)=>mine[Math.floor(index*mine.length/keep)]);});
/**
 * Cùng một loại đồ thì màu nào ăn với tủ này nhất: chỉ kể màu ghép được nhiều bộ hơn hẳn màu đang chọn và chưa có món giống trong tủ.
 * Túi thì màu nào cũng đi được với chừng ấy bộ nên không gợi ý.
 * @param {{now:string,colours:{name:string,hex:string}[],build:(colour:{name:string,hex:string})=>Piece,total:number,catalog:Piece[],wardrobe:Record<string,string>,looks?:Look[],who?:'nam'|'nu'}} input
 */
export function kinderColours({now,colours,build,total,catalog,wardrobe,looks=[],who='nam'}){
 const current=colours.find(colour=>colour.name===now);if(!current||build(current).slot==='bag')return [];
 const few=sampleCloset(catalog,wardrobe),count=(colour,pieces)=>tryPurchase({piece:build(colour),catalog:pieces,wardrobe,looks,who}),better=(found,than)=>found>=than*1.3+1,near=count(current,few).total,plain=colour=>garmentAccent(garmentTone(colour.hex));
 return colours.filter(colour=>colour.name!==now).map(colour=>({colour,rough:count(colour,few).total})).filter(item=>better(item.rough,near)).sort((a,b)=>b.rough-a.rough||plain(a.colour)-plain(b.colour)).slice(0,6)
  .map(({colour})=>({colour,result:count(colour,catalog)})).filter(({result})=>better(result.total,total)&&!result.twins.length).sort((a,b)=>b.result.total-a.result.total||plain(a.colour)-plain(b.colour)).slice(0,3).map(({colour,result})=>({colour,total:result.total}));
}

/** Số món nên mang theo số ngày, cùng cách tính với Soạn đồ: áo mỗi ngày một chiếc tới ba ngày, quần mặc lại được. */
export const tripCounts=days=>({tops:days<=3?days:days<=5?4:5,bottoms:days<=2?1:days<=5?2:3,shoes:days<=3?1:2});
/**
 * Vali gọn: chọn ít món nhất mà mỗi ngày vẫn một bộ, các món đi được với nhau. Món người dùng đã bỏ ra thì không chọn lại, món đã giữ thì luôn có mặt.
 * @param {{days:number,occasion:string,sky:Sky,catalog:Piece[],wardrobe:Record<string,string>,looks?:Look[],who?:'nam'|'nu',keep?:string[],drop?:string[]}} input
 * @returns {{pieces:Piece[],outfits:{selection:any,title:string}[],total:number,missing:string[],cold:boolean}} `cold` là trời lạnh mà tủ chưa có áo khoác sạch
 */
export function packTrip({days,occasion,sky,catalog,wardrobe,looks=[],who='nam',keep=[],drop=[]}){
 const pool=catalog.filter(piece=>piece.kind!=='none'&&wardrobe[piece.id]==='ready'&&!drop.includes(piece.id)&&!isAoDai(piece)),of=slot=>pool.filter(piece=>piece.slot===slot),dress=piece=>piece.kind==='dress';
 const missing=[of('top').length?'':'áo',of('bottom').length||of('top').some(dress)?'':'quần',of('shoes').length?'':'giày'].filter(Boolean);if(missing.length)return {pieces:[],outfits:[],total:0,missing,cold:false};
 const count=tripCounts(days),good=pairOutfits({catalog:pool,occasions:[occasion],sky,looks,who}),calm=pairOutfits({catalog:pool,occasions:[occasion],sky:{t:null},looks,who}).filter(item=>item.score>=-2.4),value=new Map();
 // Điểm của một cặp áo quần với đôi giày hợp nhất trong số giày sẽ mang.
 const shoeScore=new Map();for(const item of good)shoeScore.set(item.selection.shoes,Math.max(shoeScore.get(item.selection.shoes)??-99,0)+Math.max(0,item.score+4));
 const shoes=[...of('shoes')].sort((a,b)=>Number(keep.includes(b.id))-Number(keep.includes(a.id))||(shoeScore.get(b.id)||0)-(shoeScore.get(a.id)||0)).slice(0,Math.max(count.shoes,keep.filter(id=>of('shoes').some(piece=>piece.id===id)).length)),worn=new Set(shoes.map(piece=>piece.id));
 for(const item of good){if(!worn.has(item.selection.shoes))continue;const key=item.selection.top+'|'+item.selection.bottom,old=value.get(key);if(!old||item.score>old.score)value.set(key,item);}
 const pair=(top,bottom)=>value.get(top+'|'+bottom)?.score??-6,tops=of('top').filter(piece=>!dress(piece)),dresses=of('top').filter(dress),bottoms=of('bottom');
 const pickBottoms=()=>{
  const kept=bottoms.filter(piece=>keep.includes(piece.id)),rest=bottoms.filter(piece=>!keep.includes(piece.id)).map(piece=>({piece,score:tops.map(top=>pair(top.id,piece.id)).sort((a,b)=>b-a).slice(0,count.tops).reduce((sum,score)=>sum+score,0)})).sort((a,b)=>b.score-a.score),out=[...kept];
  for(const {piece} of rest){if(out.length>=count.bottoms)break;if(out.some(other=>toneGap(other.hex,piece.hex)<(sameKind(other,piece)?20:6))&&rest.length>count.bottoms)continue;out.push(piece);}
  for(const {piece} of rest){if(out.length>=count.bottoms)break;if(!out.includes(piece))out.push(piece);}
  return out;
 };
 const lower=pickBottoms(),topScore=piece=>dress(piece)?(pair(piece.id,'bottom-none')+.4):lower.length?lower.reduce((sum,bottom)=>sum+pair(piece.id,bottom.id),0)/lower.length+Math.max(...lower.map(bottom=>pair(piece.id,bottom.id)))*.5:-9;
 const upper=[...tops,...dresses].filter(piece=>keep.includes(piece.id)),rank=[...(lower.length?tops:[]),...dresses].filter(piece=>!keep.includes(piece.id)).map(piece=>({piece,score:topScore(piece)})).sort((a,b)=>b.score-a.score);
 for(const {piece} of rank){if(upper.length>=count.tops)break;if(dress(piece)&&upper.filter(dress).length>=Math.max(1,Math.floor(days/3)))continue;if(upper.some(other=>dress(other)===dress(piece)&&toneGap(other.hex,piece.hex)<4)&&rank.length>count.tops+2)continue;upper.push(piece);}
 for(const {piece} of rank){if(upper.length>=count.tops)break;if(!upper.includes(piece))upper.push(piece);}
 // Một lớp khoác khi trời dưới 25 độ, hoặc mưa mà không nóng.
 const chill=(sky.t??27)<25||!!sky.rain&&(sky.t??27)<28||!!sky.ac,layers=of('layer'),layered=chill?pairOutfits({catalog:[...upper,...lower,...shoes,...layers],occasions:[occasion],sky,looks,who,layers:true}).filter(item=>item.selection.layer!=='layer-none'):[],best=layers.map(layer=>{const rows=layered.filter(item=>item.selection.layer===layer.id).map(item=>item.score).sort((a,b)=>b-a).slice(0,days);return {layer,score:rows.reduce((sum,score)=>sum+score,0)-(days-rows.length)*6};}).sort((a,b)=>b.score-a.score)[0]?.layer,outer=layers.filter(piece=>keep.includes(piece.id));
 if(!outer.length&&chill&&best)outer.push(best);
 // Mỗi ngày một bộ: áo xoay vòng, quần không lặp hai ngày liền nếu còn chiếc khác.
 const outfits=[],uses=new Map(),fit=(top,bottom,shoe)=>calm.some(item=>item.selection.top===top&&item.selection.bottom===bottom&&item.selection.shoes===shoe);let last='';
 for(let index=0;index<days;index++){
  const options=upper.flatMap(top=>dress(top)?[[top.id,'bottom-none']]:lower.map(bottom=>[top.id,bottom.id])).map(([top,bottom])=>({top,bottom,score:pair(top,bottom)-(uses.get(top)||0)*7-(uses.get(bottom)||0)*1.1-(bottom!=='bottom-none'&&bottom===last&&lower.length>1?2.4:0)-(uses.get(top+'|'+bottom)||0)*3})).sort((a,b)=>b.score-a.score),choice=options[0];if(!choice)break;
  const known=value.get(choice.top+'|'+choice.bottom),pairShoes=known?.selection.shoes||shoes[0].id,selection={top:choice.top,bottom:choice.bottom,layer:outer.length&&(sky.t??27)<22?outer[0].id:'layer-none',shoes:shoes.length>1&&index%2?shoes.find(piece=>piece.id!==pairShoes&&fit(choice.top,choice.bottom,piece.id))?.id||pairShoes:pairShoes,bag:'bag-none'};
  for(const key of [choice.top,choice.top+'|'+choice.bottom])uses.set(key,(uses.get(key)||0)+1);if(choice.bottom!=='bottom-none')uses.set(choice.bottom,(uses.get(choice.bottom)||0)+1);last=choice.bottom;outfits.push({selection,title:outfitName(selection,catalog)});
 }
 const pieces=[...upper,...lower,...outer,...shoes],have=new Set(pieces.map(piece=>piece.id)),total=new Set(calm.filter(item=>['top','shoes'].every(slot=>have.has(item.selection[slot]))&&(item.selection.bottom==='bottom-none'||have.has(item.selection.bottom))).map(item=>item.selection.top+'|'+item.selection.bottom)).size;
 return {pieces,outfits,total:Math.max(total,outfits.length),missing:[],cold:(sky.t??27)<22&&!outer.length};
}
