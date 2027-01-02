// Hẹn màu chụp ảnh: chọn bảng màu và số người, trang chia ai mặc màu gì rồi dựng cho mỗi người một bộ mẫu đúng màu đó.
// Cách chia theo lời khuyên của thợ chụp ảnh nhóm: hai ba màu ăn nhau thêm một màu trung tính, cứ ba người thì một người mặc màu nổi, đứng cạnh nhau không trùng màu.
import {CLOTHING_PIECES} from '../content/clothing-catalog.ts';
import {toneGap} from './clothing-fit.mjs';
import {garmentKind} from './clothing-kinds.mjs';
import {garmentAccent,garmentTone} from './clothing-match.mjs';
import {trialPiece} from './clothing-roll.mjs';
import {wearerPieces} from './clothing-wearer.mjs';

/** @typedef {import('../content/clothing-catalog').ClothingPiece} Piece */
/** @typedef {{name:string,hex:string}} Shade */
/** @typedef {{n:string,w:'nam'|'nu',s:number,m?:1}} Person `n` tên gọi, `s` màu thứ mấy của bảng, `m` là chính người dùng */

export const GROUP_SOURCES=[{label:'Shoott',url:'https://www.shoott.com/blog/what-to-wear-for-family-photos'},{label:'Lilach Bullock',url:'https://www.lilachbullock.com/family-photo-outfit-ideas-coordinate-colours'}];
/** `min`, `max` là số người; `head` là tên ghi trên ảnh, `send` là chữ trên nút gửi. */
export const GROUP_KINDS=[
 {id:'nha',title:'cả nhà',head:'Ảnh nhà mình',tet:'Ảnh Tết nhà mình',each:'Mỗi người giữ một màu nhé!',send:'Gửi cả nhà',count:4,min:2,max:8,names:[['Ba','nam'],['Mẹ','nu'],['Mình','me'],['Em','nu'],['Ông','nam'],['Bà','nu'],['Anh','nam'],['Chị','nu']]},
 {id:'doi',title:'hai người',head:'Đồ đôi của tụi mình',tet:'Ảnh Tết của tụi mình',each:'Mỗi người giữ một màu nhé!',send:'Gửi người kia',count:2,min:2,max:2,names:[['Mình','me'],['Bạn','other']]},
 {id:'ban',title:'nhóm bạn',head:'Ảnh nhóm mình',tet:'Ảnh Tết nhóm mình',each:'Mỗi người giữ một màu nhé!',send:'Gửi vào nhóm',count:4,min:2,max:8,names:[['Mình','me'],...Array.from({length:7},(_,index)=>['Bạn '+(index+2),index%2?'me':'other'])]},
 {id:'lop',title:'kỷ yếu lớp',head:'Ảnh kỷ yếu lớp mình',tet:'Ảnh kỷ yếu lớp mình',each:'Mỗi tổ giữ một màu nhé!',send:'Gửi vào nhóm lớp',count:4,min:2,max:8,names:Array.from({length:8},(_,index)=>['Tổ '+(index+1),index%2?'nam':'nu'])}
];
/** Bốn bảng màu hợp ngày Tết. Màu đầu là màu nổi, các màu sau đỡ cho màu đó. */
export const GROUP_PALETTES=[
 {id:'do-kem',title:'Đỏ và kem',colors:[['Đỏ tươi','#c62f35'],['Navy','#2a3a55'],['Kem','#efe2c4'],['Đỏ trầm','#7d2436']]},
 {id:'dao-be',title:'Hồng đào và be',colors:[['Hồng đào','#ef9ba4'],['Be','#c9a878'],['Trắng ngà','#f4ecdc'],['Nâu','#74503a']]},
 {id:'mai-la',title:'Vàng mai và xanh lá',colors:[['Vàng mai','#f2bf36'],['Xanh lá','#2f6a4a'],['Kem','#efe2c4'],['Rêu','#74804f']]},
 {id:'ngoc-kem',title:'Xanh ngọc và kem',colors:[['Xanh ngọc','#2b928c'],['Kem','#efe2c4'],['Navy','#2a3a55'],['Xanh nhạt','#b9d6e4']]}
];
/** Màu của một bảng, màu nổi nhất đứng đầu. @param {{colors:string[][]}} palette @returns {Shade[]} */
export function groupShades(palette){
 const shades=palette.colors.map(([name,hex])=>({name,hex})),power=({hex})=>garmentAccent(garmentTone(hex)),top=shades.reduce((best,shade)=>power(shade)>power(best)+.05?shade:best,shades[0]);
 return [top,...shades.filter(shade=>shade!==top)];
}
/** Số người mỗi hàng trên ảnh. */
export const groupRows=count=>count<4?[count]:count===4?[2,2]:count===5?[3,2]:count===6?[3,3]:count===7?[4,3]:[4,4];
/** Ai đứng cạnh, đứng trên ai trên ảnh, theo số ô của từng hàng. */
function neighbours(count){
 const pairs=[];let start=0,above=null;for(const size of groupRows(count)){for(let at=0;at<size;at++){if(at)pairs.push([start+at-1,start+at]);if(above){const left=at/size,right=(at+1)/size;for(let up=0;up<above.size;up++)if(up/above.size<right-.01&&(up+1)/above.size>left+.01)pairs.push([above.start+up,start+at]);}}above={start,size};start+=size;}
 return pairs;
}
const random=seed=>()=>{seed=seed+0x6d2b79f5|0;let t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return ((t^t>>>14)>>>0)/4294967296;};
/**
 * Chia màu: cứ ba người một người mặc màu nổi, các màu còn lại chia đều, hai người cạnh nhau không trùng.
 * Người dùng được ưu tiên màu mà tủ của họ thật sự có (`mine` là thứ tự các màu đó). `turn` tăng dần thì ra cách chia khác.
 * @param {{people:Person[],shades:Shade[],mine?:number[],turn?:number}} input @returns {Person[]}
 */
export function dealShades({people,shades,mine=[],turn=0}){
 const count=people.length,strong=Math.max(1,Math.round(count/3)),rest=shades.length-1,pairs=neighbours(count),next=random(turn*7919+count*31+shades.length),first=people.map((_,index)=>index%3===1?0:1+(index-Math.ceil(index/3))%rest);
 const cost=deal=>pairs.reduce((sum,[a,b])=>sum+(deal[a]===deal[b]?5:deal[a]&&deal[b]&&toneGap(shades[deal[a]].hex,shades[deal[b]].hex)<9?1:0),0)+Math.abs(deal.filter(shade=>!shade).length-strong)*6+people.reduce((sum,person,index)=>sum+(person.m&&mine.length&&!mine.includes(deal[index])?4:0),0);
 let best=first,low=cost(first)-(turn?0:.5);if(turn)low=Infinity;
 const was=people.map(person=>person.s).join();
 for(let round=0;round<240;round++){
  const pool=Array.from({length:count},(_,index)=>index<strong?0:1+(index-strong)%rest);for(let at=count-1;at>0;at--){const swap=Math.floor(next()*(at+1));[pool[at],pool[swap]]=[pool[swap],pool[at]];}
  const value=cost(pool)+(turn&&pool.join()===was?3:0);if(value<low){low=value;best=pool;if(value<=0)break;}
 }
 return people.map((person,index)=>({...person,s:best[index]}));
}
/** Danh sách người lúc mới chọn kiểu ảnh. @param {string} kindId @param {number} count @param {'nam'|'nu'} side @param {Person[]} [old] @returns {Person[]} */
export function groupPeople(kindId,count,side,old=[]){
 const kind=GROUP_KINDS.find(item=>item.id===kindId)||GROUP_KINDS[0],other=side==='nam'?'nu':'nam';
 return kind.names.slice(0,Math.max(kind.min,Math.min(kind.max,count))).map(([name,who],index)=>old[index]||({n:name,w:who==='me'?side:who==='other'?other:who,s:0,...(name==='Mình'?{m:1}:{})}));
}

const RECIPES={nam:['polo','overshirt','shirt','vest','short-shirt'],nu:['dress','vest','shirt','short-shirt','overshirt']};
const BOTTOMS={nam:['trouser-khaki','trouser-navy','trouser-charcoal','trouser-cream','jean-blue'],nu:['skirt-cream','trouser-navy','skirt-charcoal','trouser-cream','jean-blue']};
// Loafer nâu là giày nam, nên bên nữ đi giày gót thấp, giày búp bê hoặc loafer đen.
const SHOES={nam:{'trouser-khaki':'loafer-brown','trouser-navy':'loafer-brown','trouser-charcoal':'loafer-black','trouser-cream':'loafer-brown','jean-blue':'sneaker-white'},nu:{'trouser-navy':'heel-black','trouser-cream':'flat-cream','jean-blue':'sneaker-white','skirt-cream':'flat-cream','skirt-charcoal':'loafer-black'}};
const hexOf=id=>CLOTHING_PIECES.find(piece=>piece.id===id).hex;
/**
 * Mỗi người một bộ mẫu: món chính đúng màu của người đó, phần còn lại là màu trung tính ăn với bảng màu. Kiểu áo xoay vòng để không ai giống ai.
 * Ảnh Tết thì người nữ đầu tiên giữ màu nổi mặc áo dài.
 * @param {{people:Person[],shades:Shade[],tet?:boolean}} input @returns {{selection:any,main:Piece}[]}
 */
export function groupOutfits({people,shades,tet=false}){
 const seen={nam:0,nu:0},used=new Map();let robe=tet;
 return people.map((person,index)=>{
  const shade=shades[person.s]||shades[0],{w}=person,pieces=wearerPieces(CLOTHING_PIECES,w),dress=robe&&w==='nu'&&person.s===0&&garmentAccent(garmentTone(shade.hex))>.12;if(dress)robe=false;
  const kindId=dress?'ao-dai':RECIPES[w][seen[w]++%RECIPES[w].length],main=/** @type {Piece} */(trialPiece({kind:/** @type {any} */(garmentKind(kindId)),colour:shade,who:w,pieces,id:'own-hen-'+index})),whole=main.kind==='dress';
  const others=shades.filter(item=>item!==shade),bottom=whole?'bottom-none':BOTTOMS[w].map(id=>{const gap=toneGap(hexOf(id),shade.hex);return {id,score:Math.min(gap,30)*.06-Math.min(...others.map(item=>toneGap(hexOf(id),item.hex)))*.05-(used.get(id)||0)*1.1-(gap<13?5:0)};}).sort((a,b)=>b.score-a.score)[0].id;
  used.set(bottom,(used.get(bottom)||0)+1);const layer=main.slot==='layer';
  return {main,selection:{top:layer?kindId==='vest'?'shirt-white':'tee-white':main.id,bottom,layer:layer?main.id:'layer-none',shoes:whole?garmentTone(shade.hex).light<.45?'loafer-black':'heel-cream':SHOES[w][bottom],bag:'bag-none'}};
 });
}
const PANELS=['#bcd5ff','#f5e6c5','#ffbf80','#ffbfd3','#b9e8d8','#ddd0ff','#dcebad','#ffd43a'];
/** Màu nền của từng ô: khác hẳn màu áo của người đó và khác các ô bên cạnh. @param {string[]} hexes @returns {string[]} */
export function groupPanels(hexes){
 const pairs=neighbours(hexes.length),out=[];
 hexes.forEach((hex,index)=>{const near=pairs.flatMap(([a,b])=>b===index?[out[a]]:a===index?[out[b]]:[]).filter(Boolean),worth=panel=>Math.min(toneGap(panel,hex),24)-out.filter(item=>item===panel).length*7-(near.includes(panel)?40:0);out.push([...PANELS].sort((a,b)=>worth(b)-worth(a)||PANELS.indexOf(a)-PANELS.indexOf(b))[0]);});
 return out;
}
/** Món sẵn sàng trong tủ gần đúng từng màu nhất; món mặc phần trên hoặc váy liền thì lên ảnh rõ hơn. @param {{shades:Shade[],closet:Piece[],wardrobe:Record<string,string>}} input @returns {(Piece|null)[]} */
export function closetShades({shades,closet,wardrobe}){
 const pool=closet.filter(piece=>wardrobe[piece.id]==='ready'&&(piece.slot==='top'||piece.slot==='layer'));
 return shades.map(shade=>{const tone=garmentTone(shade.hex),rows=pool.map(piece=>{const own=garmentTone(piece.hex),turn=Math.abs(own.hue-tone.hue)%360,hue=Math.min(turn,360-turn);return {piece,gap:toneGap(piece.hex,shade.hex)+(own.chroma>.05&&tone.chroma>.05&&hue>32?20:0)};}).sort((a,b)=>a.gap-b.gap);return rows[0]&&rows[0].gap<(tone.light>.8?7.5:11)?rows[0].piece:null;});
}
/** “Đỏ tươi, kem và navy” cho dòng chữ dưới tên ảnh, chỉ kể những màu có người mặc. */
export function shadeLine(people,shades){const names=[...new Set(people.map(person=>person.s))].sort((a,b)=>a-b).map(index=>shades[index]?.name.toLowerCase()).filter(Boolean);return names.join(', ').replace(/, ([^,]*)$/,' và $1').replace(/^./,letter=>letter.toUpperCase());}
