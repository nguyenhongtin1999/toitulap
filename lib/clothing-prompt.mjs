// Câu lệnh cho công cụ tạo ảnh: ghép dáng, đồ, tóc và nền của một bộ thành một đoạn chữ để người dùng tự chép.
// Chỉ ghép chữ ngay trên máy: không gọi mạng, không đọc ảnh, không kèm tên hay điều gì về người dùng.
// Người trong câu luôn là người mẫu trưởng thành, không gọi tên ai; ảnh luôn xin không chữ, không logo.
import {LEVEL_WORDS} from '../content/clothing-poses.ts';
import {clothingExtra} from './clothing-extras.mjs';
import {clothingPart} from './clothing-match.mjs';
import {foldClothing} from './clothing-os.mjs';

/** @typedef {import('../content/clothing-catalog').ClothingPiece} Piece */
/** Một đoạn của câu lệnh; đoạn có `part` thì được tô màu trên trang. @typedef {{text:string,part?:'dang'|'do'|'toc'|'may'}} Bit */
/** @typedef {{id:string,title:string,text:string}} Backdrop */

/** Tên gọi của từng màu nền. */
export const GROUND={sky:'xanh nhạt',pink:'hồng nhạt',rose:'hồng',lime:'xanh cốm',grass:'xanh lá non',lilac:'tím nhạt',peach:'cam đào',mint:'xanh bạc hà',sun:'vàng nắng',card:'trắng'};
const PLACES=[
 {id:'ca-phe',title:'Quán cà phê',text:'trong quán cà phê nhỏ, nắng sớm qua cửa kính'},
 {id:'pho-chieu',title:'Phố chiều',text:'trên con phố nhỏ cuối chiều, nắng vàng nghiêng'},
 {id:'pho-dem',title:'Phố đêm',text:'trên phố buổi tối, đèn neon hắt nhẹ lên người'},
 {id:'phim',title:'Ảnh phim',text:'trước bức tường trắng, kiểu ảnh phim chụp đèn flash'},
 {id:'cong-vien',title:'Công viên',text:'trong công viên buổi sáng, hàng cây mờ phía sau'},
];
const ROOM={id:'phong',title:'Phòng ở nhà',text:'trong căn phòng gọn gàng, ánh sáng cửa sổ dịu'},PORCH={id:'hien-nha',title:'Hiên nhà Tết',text:'dưới hiên nhà cổ có chậu mai vàng, nắng sớm'};
/**
 * Những nền chọn được cho một bộ: nền trơn theo màu trang luôn có; áo dài thêm hiên nhà ngày Tết, dáng soi gương thêm căn phòng.
 * @param {{tone:string,aodai?:boolean,mirror?:boolean}} input @returns {Backdrop[]}
 */
export const promptBackdrops=({tone,aodai=false,mirror=false})=>{const plain={id:'tron',title:'Nền trơn',text:'nền '+(GROUND[tone]||GROUND.sky)+' trơn, ánh sáng phòng chụp dịu'};return mirror?[ROOM,plain]:[plain,...(aodai?[PORCH]:[]),...PLACES];};

const low=text=>text.replace(/^./,letter=>letter.toLowerCase()),OPEN=['biker','blazer','denim','bomber','varsity','coat','overshirt','wind','hoodie','cardigan','tweed','fur','puffer'],ORDER=['layer','top','bottom','shoes','bag'];
const HUES=['trang','den','xam','xanh','navy','be','nau','kem','hong','do','vang','cam','tim','bac','reu','ghi','olive','denim','moc','coi','ran','nhieu mau'];
/** Tên một món đủ để hình dung: chưa có màu trong tên thì thêm màu, bỏ những chữ đã nói rồi. @param {Piece} piece */
export function garmentWords(piece){
 const name=low(piece.name.trim()).replace(/\s*\/\s*/g,' và '),own=foldClothing(name).split(/\s+/);if(own.includes('mau')||HUES.some(hue=>own.includes(hue)))return name;
 const colour=(piece.color||'').trim();if(!colour||colour==='Không màu')return name;
 const words=low(colour).split(/\s+/).filter(word=>!own.includes(foldClothing(word))&&foldClothing(word)!=='mau');return words.length?name+' màu '+words.join(' '):name;
}
/** Cả bộ thành một câu, theo thứ tự nhìn thấy khi mặc: áo khoác ngoài, áo trong, phần dưới, giày, túi rồi tới phụ kiện. @param {Piece[]} pieces @param {string[]} extras */
export function outfitWords(pieces,extras=[]){
 const parts=pieces.map(clothingPart).sort((a,b)=>ORDER.indexOf(a.piece.slot)-ORDER.indexOf(b.piece.slot)),worn=parts.map(({piece,type})=>garmentWords(piece)+(piece.slot!=='layer'?', ':OPEN.includes(type)?' mở vạt, ':' bên ngoài ')).join('').replace(/, $/,'');
 // Thẻ ảnh treo túi dễ làm công cụ vẽ thêm một gương mặt nào đó, nên bỏ khỏi câu.
 const small=extras.filter(id=>id!=='photocard').map(id=>clothingExtra(id)).filter(Boolean).map(extra=>low(extra.name));
 return worn+(small.length?', kèm '+(small.length>1?small.slice(0,-1).join(', ')+' và '+small.at(-1):small[0]):'');
}
/**
 * @param {{pieces:Piece[],extras?:string[],who:'nam'|'nu',pose:import('../content/clothing-poses').ClothingPose,hair:import('../content/clothing-hair').HairStyle,backdrop:Backdrop}} input
 * @returns {Bit[]}
 */
export function lookPrompt({pieces,extras=[],who,pose,hair,backdrop}){
 const cap=text=>text.replace(/^./,letter=>letter.toUpperCase()),half=pose.shot?.frame==='half';
 return [{text:(half?'Ảnh chụp từ giữa đùi lên, ':'Ảnh toàn thân ')+'một người mẫu '+(who==='nu'?'nữ':'nam')+' trưởng thành '},{text:pose.prompt,part:'dang'},{text:', mặc '},{text:outfitWords(pieces,extras),part:'do'},
  {text:', tóc '},{text:hair.prompt,part:'toc'},{text:'. '},{text:(pose.shot?cap(LEVEL_WORDS[pose.shot.level]):'Chụp qua gương')+', '+backdrop.text+'.',part:'may'},{text:' Ảnh dọc 4:5, không chữ, không logo.'}];
}
/** @param {Bit[]} bits */
export const promptText=bits=>bits.map(bit=>bit.text).join('');
