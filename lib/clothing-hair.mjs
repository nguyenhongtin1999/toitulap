// Chọn kiểu tóc cho một bộ đồ: trước hết theo gu của bộ, rồi nhìn cổ áo, mũ, khuyên tai, kẹp tóc và dịp đi.
// Kiểu nào vướng mũ, che mất món đang khoe hoặc lạc với dịp thì không đưa ra. Không chấm khuôn mặt, không nói kiểu nào “hợp mặt” ai.
import {CLOTHING_HAIR,clothingHair} from '../content/clothing-hair.ts';
import {effectiveClothing} from './clothing-os.mjs';
import {readScene} from './clothing-poses.mjs';
import {styleWord} from './clothing-trends.mjs';
import {fitsWearer} from './clothing-wearer.mjs';

/** @typedef {import('../content/clothing-hair').HairStyle} Hair */
/** @typedef {import('../content/clothing-catalog').ClothingLook} Look */
/** Số kiểu giữ được trong “Kiểu tóc đã lưu”. */
export const HAIR_SAVES=24;
/** Danh sách đã lưu: bỏ mã lạ, bỏ trùng, không quá giới hạn. */
export const readHairs=value=>Array.isArray(value)?[...new Set(value.filter(id=>typeof id==='string'&&clothingHair(id)))].slice(0,HAIR_SAVES):[];
/** Bấm dấu trang: đang lưu thì bỏ, chưa lưu thì đưa lên đầu. */
export const toggleHair=(list,id)=>list.includes(id)?list.filter(item=>item!==id):[id,...list].slice(0,HAIR_SAVES);

// Nơi trang nghiêm thì chỉ giữ kiểu gọn; đi viếng thì không bày kiểu tóc.
const EVENTS={'vieng-tang':[],
 'le-chua':['bui-thap','nua-dau','thang-muot','uon-om','hush-dai','bob-tassel','duoi-ngua','side-part','dandy','dau-phay','layer-ru','crop'],
 'phong-van':['bui-thap','nua-dau','uon-om','thang-muot','bob-tassel','lob-hat','duoi-ngua','side-part','dandy','dau-phay','phong-64','crop'],
 'dam-cuoi':['bui-thap','nua-dau','elizabeth','uon-build','uon-om','thang-muot','hush-dai','side-part','phong-64','dau-phay','dandy','leaf']};
const BACK=['varsity','bomber','biker','denim'],TOUGH=['biker','bomber','varsity'];

/** Mỗi kiểu một điều kiện: trả về điểm và điều kiểu đó làm được cho bộ này; null là không hợp; không trả gì là chỉ xét theo gu. */
const RULES={
 'hush-dai':o=>o.over==='coat'?[2.8,'Thả ngoài măng tô']:o.has('mu','mu-len')?[2.4,'Thả dưới mũ rất hợp']:o.aodai?[2.2,'Mềm bên áo dài']:undefined,
 'hush-vai':o=>o.aodai?null:o.has('mu','mu-len')?[2.5,'Hất nhẹ dưới vành mũ']:undefined,
 'uon-build':o=>o.hat?null:o.aodai?[2.5,'Mềm bên áo dài']:o.dress?[2.9,'Mềm cùng váy']:o.skirt?[2.4,'Mềm cùng chân váy']:undefined,
 'uon-om':o=>o.aodai?[2.6,'Suôn, hợp áo dài']:o.hat?null:o.over==='blazer'?[2.7,'Chỉn chu cùng blazer']:o.over==='cardigan'?[2.6,'Dịu cùng cardigan']:undefined,
 'elizabeth':o=>o.aodai||o.hat?null:o.dress?[2.7,'Sang cùng váy']:o.has('ngoc')?[2.6,'Hợp vòng ngọc trai']:undefined,
 'boho':o=>o.aodai||o.level>2.4?null:o.over==='denim'||o.bottom?.type==='denim'?[2.5,'Vui cùng đồ jean']:undefined,
 'thang-muot':o=>o.has('non')?[3.3,'Đội nón lá vẫn đẹp']:o.aodai?[3.2,'Dịu, hợp áo dài']:o.over==='biker'?[2.3,'Sắc nét cùng áo da']:undefined,
 'hime':o=>o.hat||o.aodai?null:o.has('no','bang-do')?[2.9,'Cài nơ hay băng đô']:undefined,
 'bob-tassel':o=>o.aodai?null:o.has('choker')?[2.9,'Để lộ choker']:o.high?[2.9,'Không vướng cổ lọ']:o.has('khan-len','khan-lua','bandana')?[2.8,'Không vướng khăn']:o.has('khuyen')?[2.7,'Thấy rõ khuyên tai']:undefined,
 'lob-hat':o=>o.aodai?null:undefined,
 'bob-roi':o=>o.aodai?null:o.high?[2.7,'Không vướng cổ lọ']:o.has('khan-len','khan-lua')?[2.6,'Không vướng khăn']:undefined,
 'wolf-cut':o=>o.aodai||o.level>2.3?null:TOUGH.includes(o.over)?[2.7,'Ngầu cùng áo khoác']:undefined,
 'duoi-ngua':o=>o.aodai||o.has('mu-len','mu-noi')?null:o.has('mu')?[2.9,'Luồn qua khoá mũ']:o.has('khuyen')?[2.9,'Khoe khuyên tai']:BACK.includes(o.over)?[2.7,'Thấy rõ lưng áo']:o.high?[2.6,'Không vướng cổ lọ']:o.short?[2.1,'Mát gáy ngày nóng']:undefined,
 'nua-dau':o=>o.hat?null:o.has('no')?[3.2,'Có chỗ cài nơ']:o.has('kep','kep-ngoc')?[3,'Có chỗ cài kẹp']:o.aodai?[2.6,'Gọn mặt, hợp áo dài']:o.has('khuyen')?[2.4,'Khoe khuyên tai']:undefined,
 'bui-thap':o=>o.aodai?[3.5,'Lộ cổ áo dài']:o.has('mu','mu-len')||o.level<1.5?null:o.high?[2.9,'Không vướng cổ lọ']:o.has('khuyen')?[2.8,'Khoe khuyên tai']:o.has('ngoc')?[2.8,'Khoe vòng ngọc trai']:o.over==='blazer'?[2.7,'Chỉn chu cùng blazer']:undefined,
 'hai-bim':o=>o.aodai||o.level>2.2?null:o.has('kep-mau')?[3,'Cài kẹp màu rất vui']:o.has('mu','mu-len')?[2.8,'Đội mũ vẫn vừa']:undefined,
 'layer-ru':o=>o.has('mu-len')?[2.7,'Mái ló dưới mũ len']:['knit','sweat'].includes(o.top.type)?[2.5,'Mềm cùng áo len, nỉ']:undefined,
 'leaf':o=>o.hat?null:o.over==='biker'?[2.6,'Mềm lại một chút']:o.has('ca-vat')?[2.7,'Hợp cà vạt thả lỏng']:undefined,
 'dau-phay':o=>o.hat?null:o.aodai?[2.9,'Mềm mà vẫn gọn']:o.polo?[2.7,'Gọn cùng áo polo']:o.top.type==='knit'?[2.6,'Mềm cùng áo len']:undefined,
 'dandy':o=>o.hat?[2.7,'Đội mũ vẫn gọn']:undefined,
 'phong-64':o=>o.hat?null:o.over==='coat'?[2.8,'Bồng trên cổ măng tô']:o.over==='blazer'?[2.7,'Mềm cùng blazer']:o.over==='cardigan'?[2.6,'Dịu cùng cardigan']:undefined,
 'xoan-shadow':o=>o.aodai||o.hat||o.level>2.5?null:o.over==='denim'||o.bottom?.type==='denim'?[2.5,'Vui cùng đồ jean']:undefined,
 'guile':o=>o.aodai||o.hat?null:o.over==='biker'?[2.8,'Ngầu cùng áo da']:TOUGH.includes(o.over)?[2.6,'Ngầu cùng áo khoác']:undefined,
 'mullet':o=>o.aodai||o.level>2.2?null:TOUGH.includes(o.over)?[2.5,'Chất cùng áo khoác']:o.has('mu')?[2.4,'Gáy ló dưới mũ']:undefined,
 'side-part':o=>o.hat?null:o.aodai?[3.4,'Chỉn chu cùng áo dài']:o.over==='blazer'?[3.1,'Chỉn chu cùng blazer']:o.has('ca-vat')?[2.8,'Hợp với cà vạt']:o.level>2.2?[2.5,'Gọn cho ngày đi làm']:undefined,
 'dung-mai':o=>o.aodai||o.hat||o.level>2.4?null:o.top.type==='tank'?[2.9,'Mát, hợp áo sát nách']:o.top.type==='sport'?[2.6,'Khoẻ cùng áo đấu']:undefined,
 'crop':o=>o.top.type==='sport'?[2.9,'Khoẻ cùng áo đấu']:o.hat?[2.6,'Đội mũ dễ nhất']:undefined,
};
/** Kiểu nào bộ nào cũng mang được thì có câu nói chung; không có tên ở đây nghĩa là chỉ hiện khi đúng gu hay đúng món. */
const PLAIN={'hush-dai':'Bộ nào cũng hợp','hush-vai':'Nhẹ đầu mà vẫn bồng','uon-build':'Nhìn mềm hơn','uon-om':'Suôn mà không cứng','thang-muot':'Gọn, nhìn rõ nét','bob-tassel':'Gọn, sắc nét','lob-hat':'Trẻ và nhanh nhẹn','bob-roi':'Rối nhẹ, tự nhiên','duoi-ngua':'Gọn để đi lại','nua-dau':'Gọn mặt mà vẫn thả','bui-thap':'Gọn cho ngày bận','layer-ru':'Dễ chiều nhất','leaf':'Nhìn mềm hơn','dau-phay':'Mềm mà vẫn gọn','dandy':'Hiền, dễ gần','phong-64':'Bồng, không cần mũ','side-part':'Gọn gàng hơn','crop':'Mát, khỏi chăm','dung-mai':'Gọn mà cá tính','xoan-shadow':'Đổi không khí'};
/** Kiểu này có thuộc gu của bộ không: khớp cả nhánh thì hơn khớp mỗi tên gu. */
const guOf=(hair,style,branch)=>!style?0:branch&&hair.styles.includes(style+'/'+branch)||hair.styles.includes(style)?2.45:hair.styles.some(item=>item.startsWith(style+'/'))?1.5:0;

/**
 * Những kiểu tóc hợp với một bộ, hợp nhất đứng trước. Kiểu chỉ có câu nói chung thì vừa đủ cho có bốn lựa chọn.
 * @param {{pieces:import('../content/clothing-catalog').ClothingPiece[],who:'nam'|'nu',extras?:string[],event?:{id:string}|null,style?:string,branch?:string,limit?:number}} input
 * @returns {{hair:Hair,why:string}[]}
 */
export function hairFor({pieces,who,extras=[],event=null,style='',branch='',limit=6}){
 const outfit=readScene(pieces,extras),only=event&&EVENTS[event.id];if(!outfit)return [];
 return CLOTHING_HAIR.filter(hair=>fitsWearer(hair,who)&&(!only||only.includes(hair.id))).flatMap(hair=>{
  const found=RULES[hair.id]?.(outfit),gu=guOf(hair,style,branch);if(found===null)return [];
  if(found)return [{hair,why:found[1],score:found[0]+gu*.4}];
  if(gu)return [{hair,why:'Hợp gu '+styleWord(style),score:gu}];
  return PLAIN[hair.id]?[{hair,why:PLAIN[hair.id],score:1}]:[];
 }).sort((a,b)=>b.score-a.score).filter((row,index)=>row.score>1||index<4).slice(0,limit).map(({hair,why})=>({hair,why}));
}

/**
 * Chiều ngược lại: đang thích một kiểu tóc thì xem những bộ mà kiểu đó đứng trong ba kiểu hợp nhất.
 * @param {Hair} hair @param {Look[]} looks @param {import('../content/clothing-catalog').ClothingPiece[]} catalog
 * @returns {Look[]}
 */
export function looksForHair(hair,looks,catalog,limit=8){
 return looks.filter(look=>fitsWearer(look,hair.who)).flatMap(look=>{const at=hairFor({pieces:effectiveClothing(look.selection,catalog),who:hair.who,extras:look.extras||[],style:look.style,branch:look.branch||'',limit:3}).findIndex(row=>row.hair.id===hair.id);return at<0?[]:[{look,rank:at*2-Math.min(1.5,guOf(hair,look.style,look.branch||''))}];}).sort((a,b)=>a.rank-b.rank).slice(0,limit).map(({look})=>look);
}
