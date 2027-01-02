// Chọn dáng chụp cho một bộ đồ: nhìn áo khoác, quần, váy, giày và phụ kiện rồi nói mỗi dáng khoe được gì.
// Dáng nào che mất món đẹp nhất, khó làm hoặc hở với bộ đó thì không đưa ra.
import {CLOTHING_POSES,clothingPose} from '../content/clothing-poses.ts';
import {clothingExtra,readOutfit} from './clothing-extras.mjs';
import {fitsWearer} from './clothing-wearer.mjs';

/** @typedef {import('../content/clothing-poses').ClothingPose} Pose */
/** Số dáng giữ được trong “Dáng đã lưu”. */
export const POSE_SAVES=24;
/** Danh sách đã lưu: bỏ mã lạ, bỏ trùng, không quá giới hạn. */
export const readPoses=value=>Array.isArray(value)?[...new Set(value.filter(id=>typeof id==='string'&&clothingPose(id)))].slice(0,POSE_SAVES):[];
/** Bấm dấu trang: đang lưu thì bỏ, chưa lưu thì đưa lên đầu. */
export const togglePose=(list,id)=>list.includes(id)?list.filter(item=>item!==id):[id,...list].slice(0,POSE_SAVES);

const BACK=['varsity','bomber','biker','denim','tweed','fur','wind','hoodie'],LAPEL=['biker','blazer','denim','bomber','varsity','coat','overshirt','wind'];
// Nơi trang nghiêm: viếng tang thì không bày dáng chụp; đi lễ chùa, đi phỏng vấn thì chỉ giữ dáng chỉn chu.
const CALM=['nu-cheo','nu-buoc','nu-ngoai','nu-chap','nu-non','nu-guong','nam-buoc','nam-ngoai','nam-tayao','nam-tet','nam-guong'],EVENTS={'vieng-tang':[],'le-chua':CALM,'phong-van':[...CALM,'nam-dut']};

/** Đọc bộ đồ thành những điều một dáng chụp hay một kiểu tóc cần biết. */
export function readScene(pieces,extras){
 const look=readOutfit(pieces);if(!look)return null;
 const worn=extras.map(id=>clothingExtra(id)).filter(Boolean),has=(...kinds)=>worn.some(item=>kinds.includes(item.kind)),under=look.bottom?.piece,id=under?.like||under?.id||'',layer=look.layer?.type||'';
 return {...look,has,over:layer,layered:!!look.layer,/** Tóc hay đầu đang có mũ. */hat:has('mu','mu-len','non','mu-noi'),pants:!!under&&under.kind!=='none'&&!look.skirt&&look.bottom.type!=='shorts',
  wide:/^(?:jean-wide|wide|flow|cargo|trouser|jogger)-/.test(id),long:look.dress&&!look.aodai&&!look.legs||look.skirt&&!look.legs,boots:look.shoes.type==='boot',street:['tee','sport','tank','sweat',''].includes(look.top.type)&&!look.shirt&&!['blazer','vest','tweed'].includes(layer),
  sleeves:!look.short&&layer!=='denim'||['blazer','coat','cardigan','overshirt'].includes(layer),pack:look.bag?.piece.id==='backpack-black',shown:!layer&&(look.top.piece.print||look.dress)};
}

/** Mỗi dáng một điều kiện: trả về điểm và điều dáng đó khoe được, hoặc null khi không hợp. */
const RULES={
 'nu-cheo':o=>o.aodai?null:o.pants&&o.wide?[2.8,'Ống rộng vẫn gọn']:[2.7,'Đứng một mình'],
 'nu-hong':o=>o.aodai||['coat','fur','puffer'].includes(o.over)?null:[o.skirt||o.dress?2.6:2.3,'Thấy rõ eo'],
 'nu-buoc':o=>o.over==='coat'?[3.4,'Vạt áo bay nhẹ']:o.aodai?[3,'Tà áo bay nhẹ']:o.long?[2.5,'Váy bay nhẹ']:o.boots?[2.4,'Khoe đôi bốt']:o.wide?[2.2,'Ống quần bay nhẹ']:[1.7,'Nhìn tự nhiên'],
 'nu-ngoai':o=>BACK.includes(o.over)?[3.2,'Khoe lưng áo']:o.aodai?[2.9,'Thấy tà áo sau']:o.has('kep','no','kep-ngoc','kep-mau')?[2.65,'Khoe tóc phía sau']:o.pack?[2.4,'Khoe balo']:o.long?[2.2,'Khoe dáng váy']:[1.5,o.pants?'Khoe dáng quần':'Khoe dáng váy'],
 'nu-toc':o=>o.hat?null:o.has('khuyen')?[2.55,'Khoe khuyên tai']:o.has('dong-ho')?[2.45,'Khoe đồng hồ']:o.has('vong','nhan')?[2.4,'Khoe vòng, nhẫn']:o.has('no-co')?[2.4,'Thấy rõ chiếc nơ']:[1.9,'Nhìn dịu hơn'],
 'nu-sau':o=>o.aodai||o.bottom?.type==='cargo'?null:o.over==='biker'?[1.6,'Bớt vẻ ngầu']:o.shown?[2.5,o.dress?'Thấy trọn thân váy':'Thấy rõ hình áo']:o.skirt?[2.1,'Dáng nhẹ nhàng']:[1.4,'Dáng nhẹ nhàng'],
 'nu-ngoi':o=>o.pants?[2,'Khoe đôi giày']:null,
 'nu-chap':o=>o.aodai?[3.3,'Đúng dáng áo dài']:null,
 'nu-non':o=>o.has('non')?[3.4,'Khoe chiếc nón']:o.aodai?[2.6,'Khi có nón lá']:null,
 'nu-guong':()=>[1,'Chụp một mình'],
 'nam-dut':o=>o.aodai?null:[2.7,'Dễ làm nhất'],
 'nam-coao':o=>LAPEL.includes(o.over)?[3.1,'Khoe ve áo']:o.over==='cardigan'?[2.2,'Khoe áo khoác']:null,
 'nam-buoc':o=>o.over==='coat'?[3.4,'Vạt áo bay nhẹ']:o.aodai?[2.9,'Tà áo bay nhẹ']:o.wide?[2.3,'Ống quần bay nhẹ']:o.boots?[2.2,'Khoe đôi bốt']:o.layered?[2,'Thấy đủ các lớp']:[1.7,'Nhìn tự nhiên'],
 'nam-gay':o=>o.aodai||o.layered||o.has('ca-vat')?null:o.short&&o.has('dong-ho','vong')?[2.6,'Khoe đồng hồ']:[o.short?2.5:1.6,'Vai trông rộng'],
 'nam-ngoai':o=>BACK.includes(o.over)||o.top.type==='sport'?[3.2,'Khoe lưng áo']:o.pack?[2.6,'Khoe balo']:o.aodai?[2.5,'Thấy tà áo sau']:[1.4,'Khoe dáng quần'],
 'nam-tuong':o=>o.aodai||o.has('ca-vat')?null:o.street?[2.4,'Chất đường phố']:[1.8,'Đứng đỡ gượng'],
 'nam-tayao':o=>!o.sleeves?null:o.has('dong-ho')?[2.9,'Khoe đồng hồ']:o.has('nhan')?[2.7,'Khoe nhẫn']:[2.5,'Khoe cổ tay áo'],
 'nam-bac':o=>o.aodai?null:[o.over==='blazer'||o.has('ca-vat')?1.3:2,'Khoe đôi giày'],
 'nam-tet':o=>o.aodai?[3.3,'Đúng dáng áo dài']:null,
 'nam-guong':()=>[1,'Chụp một mình'],
};

/**
 * Những dáng hợp với một bộ, hợp nhất đứng trước, dáng tự chụp đứng cuối.
 * @param {{pieces:import('../content/clothing-catalog').ClothingPiece[],who:'nam'|'nu',extras?:string[],event?:{id:string}|null}} input
 * @returns {{pose:Pose,why:string}[]}
 */
export function posesFor({pieces,who,extras=[],event=null}){
 const outfit=readScene(pieces,extras),only=event&&EVENTS[event.id];if(!outfit)return [];
 return CLOTHING_POSES.filter(pose=>fitsWearer(pose,who)&&(!only||only.includes(pose.id))).flatMap(pose=>{const found=RULES[pose.id]?.(outfit);return found?[{pose,why:found[1],score:found[0]}]:[];})
  .sort((a,b)=>Number(!a.pose.shot)-Number(!b.pose.shot)||b.score-a.score).map(({pose,why})=>({pose,why}));
}
