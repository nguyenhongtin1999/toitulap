// Điểm danh tủ đồ: chạm món giống đồ của mình là ghi vào tủ; màu khác thì tô đúng dáng đó bằng màu mình chọn.
import {garmentFamily,toneGap} from './clothing-fit.mjs';

/** @typedef {import('../content/clothing-catalog').ClothingPiece} Piece */

/** Màu quần áo hay gặp, mỗi hàng ba màu gần nhau: sáng, xám đen, xanh trầm, xanh sáng, rêu nâu vàng, cam đỏ, hồng tím. */
export const ROLL_COLOURS=[['Trắng','#fafafa'],['Kem','#eadfc8'],['Be','#bfa47c'],['Xám','#a3a8af'],['Xám đậm','#55585e'],['Đen','#23262d'],['Navy','#273752'],['Xanh jean','#4d6f9b'],['Xanh dương','#345bdd'],['Xanh nhạt','#a7cbe4'],['Xanh ngọc','#2f9d95'],['Xanh lá','#4f9a5b'],['Xanh rêu','#66744f'],['Nâu','#6b4328'],['Vàng','#eac75c'],['Cam','#df8446'],['Đỏ','#b52d3f'],['Đỏ rượu','#6d2a3c'],['Hồng','#f2b9c7'],['Hồng đậm','#dc4f87'],['Tím','#8d7bb5']].map(([name,hex])=>({name,hex}));
/** Tên món viết liền một hơi: “Sơ mi tay ngắn hồng nhạt”. Quần jean màu xanh jean thì chỉ cần gọi là quần jean xanh. */
export const garmentTitle=(word,colour)=>word+' '+(/jean/i.test(word)?colour.replace(/ jean$/i,''):colour).toLowerCase();
// Món hay gặp đứng trước để ai cũng thấy đồ của mình ngay hàng đầu.
const ORDER=['tee-white','tee-black','shirt-blue','shirt-white','polo-navy','polo-white','dress-blue','shirt-pink','tee-sky','shirt-black','dress-black','ao-dai-red','ao-dai-navy','tee-cream','tee-butter','dress-rose','baby-tee-white','shirt-long-white','shirt-stripe','sweat-grey','knit-cream','rib-black','rib-white','cami-black','cami-white','tank-white','tank-black','polo-brown','tee-print-white','tee-print-black','turtle-black','knit-navy','knit-pink','jersey-blue','jersey-red','jersey-green','polo-stripe','dress-floral','dress-bow','dress-dot','dress-pinafore','ao-dai-pink','ao-dai-moss','ao-dai-maroon','jean-blue','jean-wide-blue','trouser-charcoal','wide-black','jean-black','jean-wide-grey','trouser-navy','skirt-charcoal','trouser-khaki','short-khaki','short-cream','trouser-cream','skirt-cream','skirt-mini-black','skirt-plaid','wide-grey','wide-beige','jogger-grey','skirt-mini-white','skirt-denim','flow-black','jort-blue','short-black','short-grey','skirt-long-brown','skirt-long-silver','skirt-leather','skirt-tartan','cargo-stone','cargo-black','cargo-camo','blazer-navy','blazer-cream','hoodie-grey','cardigan-cream','cardigan-grey','blazer-black','wind-navy','biker-black','leather-black','bomber-black','overshirt-navy','flannel-red','denim-indigo','wind-blue','hoodie-black','overshirt-olive','overshirt-cream','cardigan-pink','cardigan-brown','trench-beige','varsity-navy','tweed-cream','bomber-olive','blazer-check','vest-black','vest-ivory','vest-burgundy','vest-puffer-black','fur-brown','sneaker-white','sneaker-black','loafer-black','mary-jane-black','boot-black','flat-cream','heel-black','sneaker-brown','sandal-brown','slide-cream','slide-black','loafer-brown','heel-cream','sneaker-grey','sneaker-silver','boot-tall','boot-lace','guoc-moc','backpack-black','crossbody-black','tote-black','bag-black','canvas-cream','bag-burgundy','bag-silver','bag-straw'];
/** Món tự thêm đứng đầu, rồi tới món mẫu theo mức quen thuộc. */
export const rollOrder=pieces=>[...pieces].sort((a,b)=>ORDER.indexOf(a.id)-ORDER.indexOf(b.id));

/** Màu trong bảng gần với một món nhất; quá khác thì không nhận bừa. */
export function rollColour(hex){const near=ROLL_COLOURS.map(colour=>({...colour,gap:toneGap(colour.hex,hex)})).sort((a,b)=>a.gap-b.gap)[0];return near.gap<9?near:null;}

/** Món mẫu cùng dáng và đúng màu đó thì dùng luôn, khỏi tạo món mới. Món có hoạ tiết thì không: áo trơn màu kem không phải áo kẻ. */
const twinOf=(family,hex,pieces)=>pieces.filter(piece=>!piece.print&&family.ids.includes(piece.id)).map(piece=>({piece,gap:toneGap(piece.hex,hex)})).filter(item=>item.gap<5).sort((a,b)=>a.gap-b.gap)[0]?.piece||null;

/**
 * Đổi màu một món đang điểm danh. Trả về món cần ghi vào tủ (món mẫu có sẵn màu đó, hoặc món mới tô màu) và món cần bỏ ra.
 * @param {{piece:Piece,colour:{name:string,hex:string},pieces:Piece[],personal:Piece[],id:string}} input `pieces` là món mẫu của bên đang xem.
 * @returns {{add:Piece|null,known:boolean,remove:string}|null} null khi dáng này không đổi màu được.
 */
export function recolour({piece,colour,pieces,personal,id}){
 const family=garmentFamily(piece);if(!family)return null;
 const own=personal.some(item=>item.id===piece.id),twin=twinOf(family,colour.hex,pieces),remove=piece.id;
 if(twin)return {add:twin,known:true,remove};
 const same=personal.find(item=>item.id!==piece.id&&item.like&&garmentFamily(item)===family&&toneGap(item.hex,colour.hex)<4);
 if(same)return {add:same,known:true,remove};
 const like=own?piece.like:piece.id,base={slot:piece.slot,name:garmentTitle(family.word,colour.name),color:colour.name,hex:colour.hex,note:'Ghi ở Điểm danh',like,...(piece.kind?{kind:piece.kind}:{})};
 return own?{add:{...piece,...base},known:false,remove:''}:{add:{id,...base},known:false,remove};
}

/**
 * Món định mua, dựng từ loại đồ và màu đang chọn: có món mẫu đúng dáng, đúng màu thì lấy ảnh thật của món đó, không thì tô màu lên dáng.
 * @param {{kind:import('./clothing-kinds.mjs').GarmentKind,colour:{name:string,hex:string},who:'nam'|'nu',pieces:Piece[],id:string}} input `pieces` là món mẫu của bên đang xem.
 * @returns {Piece}
 */
export function trialPiece({kind,colour,who,pieces,id}){
 const like=kind.like[who],family=like?garmentFamily({id:like}):null,twin=family&&twinOf(family,colour.hex,pieces);
 return twin||{id,slot:kind.slot,name:garmentTitle(kind.word,colour.name),color:colour.name,hex:colour.hex,note:'Ghi khi xem có nên mua',make:kind.id,...(kind.kind?{kind:kind.kind}:{}),...(like?{like}:{}),for:[...kind.for]};
}

const COUNT={bottom:{nam:'chiếc quần',nu:'chiếc quần hoặc chân váy'},shoes:{nam:'đôi giày',nu:'đôi giày'},top:{nam:'chiếc áo',nu:'chiếc áo'}};
/**
 * Hai dòng chữ ở thanh đếm: đã có gì, và thêm một món nào thì lợi nhất.
 * @param {{count:number,combos:{tops:number,dresses:number,bottoms:number,shoes:number,total:number},best:{slot:string,next:number},who:'nam'|'nu'}} input
 */
export function rollSummary({count,combos,best,who}){
 if(!count)return {title:'Chạm món đầu tiên',hint:who==='nam'?'Một áo, một quần, một đôi giày là đủ.':'Áo, quần hoặc váy, và giày là đủ.'};
 if(!combos.total){
  const lack=[combos.tops||combos.dresses?'':'áo',combos.bottoms||combos.dresses?'':who==='nam'?'quần':'quần, chân váy',combos.shoes?'':'giày'].filter(Boolean);
  return {title:count+' món',hint:'Thêm '+lack.join(' và ')+' là ghép được bộ.'};
 }
 return {title:count+' món, ghép được '+combos.total+' bộ',hint:best.slot?'Thêm một '+COUNT[best.slot][who]+' nữa là được '+best.next+' bộ.':'Tủ đã đủ để đổi bộ mỗi ngày.'};
}
