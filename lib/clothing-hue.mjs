// Màu hợp với bạn: tám lượt, mỗi lượt hai màu cùng vai trò nhưng một ấm một mát đặt cạnh mặt, người dùng tự chọn bên nhìn tươi hơn.
// Trang không chấm điểm và không xếp loại da: chỉ giữ lại đúng những màu đã được chọn, trên máy này.
import {lab} from './clothing-snap.mjs';

/** Mỗi lượt: màu ấm đứng trước, màu mát đứng sau. Tên viết như người ta hay gọi khi mua áo. */
export const HUE_ROUNDS=[
 [['San hô','#ea7b63'],['Hồng phấn','#ee9fb7']],
 [['Trắng kem','#f3e9d2'],['Trắng tinh','#ffffff']],
 [['Vàng mù tạt','#d69f2e'],['Vàng chanh','#f4e468']],
 [['Be','#cbb08a'],['Xám nhạt','#bcc1c8']],
 [['Đỏ cam','#cf4527'],['Đỏ mận','#93203f']],
 [['Xanh ô liu','#7a7f45'],['Xanh ngọc','#2a9c8e']],
 [['Nâu','#74492e'],['Đen','#23262d']],
 [['Xanh cổ vịt','#1d6b72'],['Xanh dương','#3463cf']]
].map(pair=>pair.map(([name,hex])=>({name,hex})));
/** @typedef {{d:string,c:number[],off?:1}} Hue `c` là tám lựa chọn: 0 màu ấm, 1 màu mát, 2 như nhau. `off` là không dùng khi gợi ý. */

const toneOf=hex=>lab(...[1,3,5].map(at=>parseInt(hex.slice(at,at+2),16)));
/** Hai màu mặc lên có giống nhau không: sáng tối lệch một chút không sao, khác sắc thì thấy ngay (hồng nhạt và xanh nhạt rất gần về độ sáng). */
export const wornGap=(a,b)=>{const x=toneOf(a),y=toneOf(b);return Math.hypot((x[0]-y[0])*.7,(x[1]-y[1])*2.2,(x[2]-y[2])*2.2);};

/** Chỉ nhận đúng tám lựa chọn hợp lệ. @returns {Hue|null} */
export function readHue(value){
 if(!value||!/^\d{4}-\d{2}-\d{2}$/.test(value.d)||!Array.isArray(value.c)||value.c.length!==HUE_ROUNDS.length||!value.c.every(item=>[0,1,2].includes(item)))return null;
 return {d:value.d,c:[...value.c],...(value.off===1?{off:/** @type {const} */(1)}:{})};
}
/** Màu đã chọn ở một lượt; “như nhau” thì giữ cả hai. */
export const hueOf=(round,choice)=>choice===2?HUE_ROUNDS[round]:[HUE_ROUNDS[round][choice]];
export const hueColours=c=>c.flatMap((choice,round)=>hueOf(round,choice));
/** Một câu về bảng màu, chỉ nói về màu đã chọn. */
export function hueSay(c){
 const warm=c.filter(item=>item===0).length,cool=c.filter(item=>item===1).length;
 return warm-cool>=3?'Bạn nghiêng về màu ấm.':cool-warm>=3?'Bạn nghiêng về màu mát.':'Bạn hợp cả màu ấm lẫn màu mát.';
}
/** Món nằm gần mặt mới xét: áo, váy và lớp khoác. */
export const nearFace=piece=>piece.kind!=='none'&&(piece.slot==='top'||piece.slot==='layer');
const BLUE=HUE_ROUNDS.length-1;
/** Hai màu cùng một họ: gần nhau, cùng sắc, không lấy màu xám thay cho màu tươi. */
export function kin(a,b){
 const x=toneOf(a),y=toneOf(b),c=[Math.hypot(x[1],x[2]),Math.hypot(y[1],y[2])],turn=Math.abs((Math.atan2(x[2],x[1])-Math.atan2(y[2],y[1]))*180/Math.PI),apart=Math.min(turn,360-turn);
 return Math.abs(c[0]-c[1])<=Math.max(4,Math.max(...c)*.45)&&(Math.min(...c)<2.6||apart<=24);
}
/**
 * Một màu có nằm trong bảng màu của bạn không. Màu lạ, không cùng họ với màu nào trong tám lượt, thì trả về null: trang không đoán.
 * @param {string} hex @param {Hue|null|undefined} hue @returns {{ok:boolean,pick:{name:string,hex:string}}|null} `pick` là màu bạn đã chọn ở lượt đó
 */
export function hueFit(hex,hue){
 if(!hue)return null;const good=(round,side)=>hue.c[round]===2||hue.c[round]===side,tone=toneOf(hex),turn=Math.atan2(tone[2],tone[1])*180/Math.PI;
 // Navy, xanh jean, xanh nhạt đều là họ xanh dương, dù đậm nhạt khác nhau nhiều.
 if(Math.hypot(tone[1],tone[2])>4.5&&turn>-135&&turn<-75)return {ok:good(BLUE,1),pick:HUE_ROUNDS[BLUE][good(BLUE,1)?1:0]};
 const near=HUE_ROUNDS.flatMap((pair,round)=>pair.map((colour,side)=>({colour,side,round,gap:wornGap(hex,colour.hex)}))).filter(item=>item.gap<=13.5&&kin(hex,item.colour.hex)).sort((x,y)=>x.gap-y.gap),[first]=near;if(!first)return null;
 const close=near.find(item=>good(item.round,item.side)&&item.gap-first.gap<2.5);
 return close?{ok:true,pick:close.colour}:{ok:false,pick:hueOf(first.round,hue.c[first.round])[0]};
}
/** Cộng trừ nhẹ khi gợi ý: đủ để bộ đúng màu đứng trước khi hai bộ ngang nhau, không đủ để đổi một bộ hợp dịp thành bộ lệch dịp. */
export const hueScore=(pieces,hue)=>hue&&!hue.off?pieces.filter(nearFace).reduce((sum,piece)=>{const fit=hueFit(piece.hex,hue);return sum+(fit?fit.ok?.7:-.45:0);},0):0;
/** Áo, váy, lớp khoác trong tủ thuộc bảng màu. @param {any[]} closet @param {Record<string,string>} wardrobe @param {Hue} hue */
export const huePieces=(closet,wardrobe,hue)=>closet.filter(piece=>nearFace(piece)&&wardrobe[piece.id]&&hueFit(piece.hex,hue)?.ok);
