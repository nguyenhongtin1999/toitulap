// Tám công thức phối. Mỗi công thức là một điều kiện đọc được từ loại đồ và màu của từng món, nên trang tự tìm ra bộ đúng công thức
// trong tủ, và nhìn một bộ là biết nó đang theo công thức nào.
import {clothingPart,garmentAccent,garmentTone,suggestOutfits} from './clothing-match.mjs';
import {effectiveClothing} from './clothing-os.mjs';
import {fitLayout,isVest,toneGap} from './clothing-fit.mjs';
import {isAoDai} from './clothing-kinds.mjs';

/** @typedef {import('../content/clothing-catalog').ClothingPiece} Piece */
/** @typedef {import('../content/clothing-catalog').ClothingSelection} Selection */
/** @typedef {ReturnType<typeof clothingPart>} Part */

const at=(parts,slot)=>parts.find(part=>part.piece.slot===slot),gap=(a,b)=>toneGap(a.piece.hex,b.piece.hex),apart=(a,b)=>Math.abs(a.tone.light-b.tone.light);
/** Hai món đọc là cùng một màu: trắng với trắng, đen với đen. Navy cạnh đen thì chưa phải. */
const same=(a,b)=>gap(a,b)<6;
const turn=(a,b)=>{const d=Math.abs(a-b)%360;return d>180?360-d:d;};
/** Hai mã màu có đọc thành một màu không: gần như trùng, hoặc hai sắc sát nhau cùng tối, cùng nhạt màu hay cùng một góc màu. */
function oneColour(a,b){const g=toneGap(a,b);if(g<5.5)return true;if(g>=9)return false;const x=garmentTone(a),y=garmentTone(b);return x.light<.4&&y.light<.4||x.chroma<.03&&y.chroma<.03||turn(x.hue,y.hue)<22;}
/** Mắt đếm được mấy màu, trả về mỗi màu một mã. @param {string[]} hexes */
export function countColours(hexes){const seen=[];for(const hex of hexes)if(!seen.some(other=>oneColour(other,hex)))seen.push(hex);return seen;}

/** Họ màu của một món, để biết áo và quần có phải đậm nhạt của cùng một màu không. */
function kin(part){
 const {light,chroma,hue}=part.tone;
 if(chroma<.022)return light>.9?'sang':'xam';
 if(hue>=210&&hue<=295)return 'xanh';
 if(hue>=38&&hue<=112)return chroma<.095?'be':'vang';
 if(hue>=335||hue<38)return 'hong';
 return 'la';
}
/** Trắng và trắng ngà đi được với họ be; xám với đen là một họ. */
const related=(a,b)=>{const [x,y]=[kin(a),kin(b)];return x===y&&x!=='sang'||[x,y].includes('sang')&&[x,y].includes('be');};

const LOW=['shorts','cargo'],smart=part=>part.dress>=1.8,plainShoe=shoes=>!shoes.type&&shoes.dress<=1.3;
/**
 * `test` xem một bộ (áo, phần dưới, lớp ngoài, giày) có đúng công thức không; `pair` loại sớm những cặp áo quần chắc chắn không đúng.
 * @type {Record<string,{pair?:(top:Part,bottom:Part|null)=>boolean,test:(parts:Part[])=>boolean}>}
 */
const RULES={
 'kep-mau':{pair:(top,bottom)=>!!bottom,test(parts){const top=at(parts,'top'),bottom=at(parts,'bottom');return !!bottom&&!at(parts,'layer')&&same(top,at(parts,'shoes'))&&gap(top,bottom)>=18;}},
 'mon-thu-ba':{pair:(top,bottom)=>!!bottom,test(parts){const top=at(parts,'top'),layer=at(parts,'layer');return !!layer&&!!at(parts,'bottom')&&gap(layer,top)>=12;}},
 'giay-lech-tong':{test(parts){const top=at(parts,'top'),bottom=at(parts,'bottom')||top,shoes=at(parts,'shoes'),layer=at(parts,'layer');if(isAoDai(top.piece))return false;return smart(top)&&smart(bottom)&&plainShoe(shoes)||top.dress<=1.2&&bottom.dress<=1.5&&bottom!==top&&shoes.type==='leather'&&!LOW.includes(bottom.type)&&(!layer||layer.dress<=1.8);}},
 'mot-phan-ba':{pair:(top,bottom)=>!!bottom&&top.type!=='sport'&&!LOW.includes(bottom.type)&&apart(top,bottom)>=.2,test:parts=>{const layer=at(parts,'layer');return !layer||isVest(layer.piece);}},
 'mot-mau':{pair:(top,bottom)=>!!bottom&&related(top,bottom)&&apart(top,bottom)>=.1&&(kin(top)!=='xam'||apart(top,bottom)<=.42),test(parts){const top=at(parts,'top'),bottom=at(parts,'bottom'),layer=at(parts,'layer');return (!layer||related(layer,top)||related(layer,bottom))&&!at(parts,'shoes').accent;}},
 'ba-mau':{pair:(top,bottom)=>!!bottom,test:parts=>countColours(parts.map(part=>part.piece.hex)).length===3},
 'mot-mon-noi':{pair:(top,bottom)=>!!bottom,test:parts=>parts.filter(part=>part.accent>=.3).length===1&&parts.every(part=>part.accent>=.3||!part.accent)},
 'cot-mau':{pair:(top,bottom)=>!!bottom&&oneColour(top.piece.hex,bottom.piece.hex),test(parts){const top=at(parts,'top'),layer=at(parts,'layer');return !!layer&&!isVest(layer.piece)&&gap(layer,top)>=16;}}
};
export const FORMULA_IDS=Object.keys(RULES);

/** Từng món của một bộ, đã đọc loại đồ và màu. @param {Selection} selection @param {Piece[]} catalog */
const partsOf=(selection,catalog)=>effectiveClothing(selection,catalog).map(clothingPart);
/** Một bộ có đúng công thức này không. @param {string} id @param {Selection} selection @param {Piece[]} catalog */
export function followsFormula(id,selection,catalog){
 const rule=RULES[id],parts=partsOf(selection,catalog),top=at(parts,'top'),bottom=at(parts,'bottom')||null;return !!rule&&!!top&&!!at(parts,'shoes')&&(!rule.pair||rule.pair(top,bottom))&&rule.test(parts);
}
/** Một bộ đang theo những công thức nào, công thức dễ thấy nhất đứng trước. @param {Selection} selection @param {Piece[]} catalog @returns {string[]} */
export function formulasOf(selection,catalog){
 // “Áo một phần ba” là cách mặc và “ba màu” thì phần lớn bộ đều đạt, nên không kể ra ở đây.
 return ['kep-mau','cot-mau','giay-lech-tong','mot-mon-noi','mot-mau','mon-thu-ba'].filter(id=>followsFormula(id,selection,catalog));
}

const DAYS=['Đi chơi','Hẹn gặp','Đi làm','Đi học','Dự tiệc'];
/**
 * Tối đa ba bộ trong tủ đang đúng một công thức, mỗi bộ một buổi mặc được. Buổi đang chọn đứng trước. `sample` thì ghép từ món mẫu.
 * @param {{id:string,occasion:string,count?:number,sample?:boolean}&Omit<Parameters<typeof suggestOutfits>[0],'occasion'|'limit'|'rule'|'sample'>} input
 * @returns {{selection:Selection,title:string,occasion:string}[]}
 */
export function formulaOutfits({id,occasion,count=3,sample=false,...input}){
 const rule=RULES[id],out=[],used=new Set();if(!rule)return out;
 for(const when of [occasion,...DAYS.filter(day=>day!==occasion)]){
  for(const outfit of suggestOutfits({...input,occasion:when,sample,rule,limit:4})){
   const {top,bottom,layer}=outfit.selection,key=[top,bottom,layer].join('.');if(!outfit.exact||used.has(key)||used.has(top)&&out.length<count-1&&!sample)continue;
   let selection=outfit.selection;
   // Chiếc túi không được làm hỏng công thức: thêm một màu thứ tư thì để tay không.
   if(id==='ba-mau'&&countColours(effectiveClothing(selection,input.catalog).map(piece=>piece.hex)).length>3||id==='mot-mon-noi'&&garmentAccent(garmentTone(input.catalog.find(piece=>piece.id===selection.bag)?.hex||'#ffffff'))>=.3)selection={...selection,bag:'bag-none'};
   used.add(key);used.add(top);out.push({selection,title:outfit.title,occasion:when});if(out.length===count)return out;
  }
 }
 // Áo quần đều màu trầm mà có chiếc túi màu tươi thì chính chiếc túi là món nổi.
 if(id==='mot-mon-noi')for(const bag of input.catalog.filter(piece=>piece.slot==='bag'&&(sample||input.wardrobe[piece.id]==='ready')&&garmentAccent(garmentTone(piece.hex))>=.3))for(const when of [occasion,...DAYS])for(const outfit of suggestOutfits({...input,occasion:when,sample,rule:{test:parts=>parts.every(part=>!part.accent)},limit:3})){
  if(out.length===count)return out;const {top}=outfit.selection;if(!outfit.exact||used.has(top))continue;used.add(top);out.push({selection:{...outfit.selection,bag:bag.id},title:outfit.title,occasion:when});
 }
 return out;
}

/** Đường eo khi sơ vin, tính theo cm từ vai: áo còn chừng một phần ba, phần dưới hai phần. */
const WAIST=53;
/**
 * Vị trí từng món của một bộ trên cùng một khung, để hai bộ trước và sau chồng khít lên nhau. `tuck` là áo bỏ trong quần, `loose` là áo dài phủ hông.
 * @param {Selection} selection @param {Piece[]} catalog @param {{bag?:boolean,tuck?:boolean,loose?:boolean}} [options]
 */
export function formulaLayout(selection,catalog,{bag=false,tuck=false,loose=false}={}){
 const fit=fitLayout(effectiveClothing(selection,catalog),{bag}),items=fit.items.map(item=>({...item,cutAt:1}));
 const top=items.find(item=>item.piece.slot==='top'),bottom=items.find(item=>item.piece.slot==='bottom');
 if(top&&bottom&&tuck){
  const floor=bottom.y+bottom.h,scale=(floor-WAIST)/bottom.h,middle=bottom.x+bottom.w/2;
  top.cutAt=(WAIST+2.5-top.y)/top.h;bottom.w*=scale;bottom.h*=scale;bottom.x=middle-bottom.w/2;bottom.y=WAIST;bottom.z=top.z+.5;
 }
 if(top&&loose){const middle=top.x+top.w/2;top.w*=1.1;top.h*=1.14;top.x=middle-top.w/2;}
 return {width:bag?120:92,height:Math.max(...items.map(item=>item.y+item.h)),items};
}
