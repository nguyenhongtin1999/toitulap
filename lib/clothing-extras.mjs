// Gợi ý phụ kiện cho một bộ đồ: nhìn cổ áo, màu giày, chiếc túi, trời và buổi đi rồi nói rõ vì sao nên thêm món đó.
// Ba điều giữ xuyên suốt: mỗi chỗ một món, cả bộ một món nổi, dịp trang nghiêm thì thật ít.
import {CLOTHING_EXTRAS,EXTRA_GROUPS,EXTRA_SIDES} from '../content/clothing-extras.ts';
import {wornSide} from './clothing-fit.mjs';
import {fitsWearer} from './clothing-wearer.mjs';
import {clothingPart,garmentTone} from './clothing-match.mjs';
import {effectiveClothing,foldClothing} from './clothing-os.mjs';
import {isAoDai} from './clothing-kinds.mjs';
import {bareShoulders} from './clothing-events.mjs';

/** @typedef {import('../content/clothing-extras').ClothingExtra} Extra */
/** Số phụ kiện tối đa của một bộ. */
export const EXTRA_LIMIT=4;
/** Mỗi bên một danh sách, món nào có mẫu riêng thì mang mẫu của bên đó. */
const sideList=who=>CLOTHING_EXTRAS.map(item=>EXTRA_SIDES[item.id]?.[who]?{...item,...EXTRA_SIDES[item.id][who]}:item),SIDES={nam:sideList('nam'),nu:sideList('nu')},listOf=who=>who==='nam'||who==='nu'?SIDES[who]:CLOTHING_EXTRAS;
/** Một phụ kiện theo mã. Có `who` thì trả về đúng mẫu của bên đó; không có thì là mẫu chung, đủ để đọc tên và chỗ đeo. @param {string} id @param {'nam'|'nu'|null} [who] @returns {Extra|null} */
export const clothingExtra=(id,who=null)=>listOf(who).find(item=>item.id===id)||null;
/** @param {'nam'|'nu'|null} who @returns {Extra[]} */
export const wearerExtras=who=>listOf(who).filter(item=>fitsWearer(item,who));
/** Các nhóm phụ kiện của một bên: nhóm nào bên đó không có món thì không hiện. @param {'nam'|'nu'} who */
export const extraGroups=who=>EXTRA_GROUPS.filter(group=>wearerExtras(who).some(item=>group.places.includes(item.place))).map(group=>who==='nam'&&group.nam?{...group,title:group.nam}:group);
/** Danh sách đã lưu: bỏ mã lạ, bỏ trùng, không quá giới hạn. */
export const readExtras=value=>Array.isArray(value)?[...new Set(value.filter(id=>typeof id==='string'&&clothingExtra(id)))].slice(0,EXTRA_LIMIT):[];
export const sameExtras=(a=[],b=[])=>a.length===b.length&&a.every(id=>b.includes(id));
/** Bấm vào một phụ kiện: đang đeo thì tháo; chưa đeo thì thêm và thay món cũ ở cùng chỗ. Đủ bốn món thì báo lại. */
export function toggleExtra(list,id){
 if(list.includes(id))return {ok:true,list:list.filter(item=>item!==id),out:''};
 const item=clothingExtra(id);if(!item)return {ok:false,list,out:''};
 const same=list.find(other=>clothingExtra(other)?.place===item.place),rest=list.filter(other=>other!==same);
 if(rest.length>=EXTRA_LIMIT)return {ok:false,list,out:''};
 return {ok:true,list:[...rest,id],out:same||''};
}

const cap=text=>text.replace(/^./,letter=>letter.toUpperCase());
// Sọc mảnh trên sơ mi đứng xa nhìn như vải trơn nên không tính là món nổi.
const isPrinted=piece=>!!piece?.print&&piece.id!=='shirt-stripe';

/** Đọc những gì phụ kiện cần biết từ một bộ đồ. */
export function readOutfit(pieces){
 const parts=pieces.map(clothingPart),at=slot=>parts.find(part=>part.piece.slot===slot),top=at('top'),bottom=at('bottom'),layer=at('layer'),shoes=at('shoes'),bag=at('bag');
 if(!top||!shoes)return null;
 const name=foldClothing(top.piece.name),dress=top.piece.kind==='dress',aodai=isAoDai(top.piece),levels=[top.dress,(bottom||top).dress,shoes.dress,...(layer?[layer.dress]:[])];
 const shirt=top.type==='shirt',short=/tay ngan|coc tay|sat nach|hai day|ba lo/.test(name)||!shirt&&!/tay dai|\blen\b|\bni\b|co lo|tay bong|giu nhiet|hoodie/.test(name)&&!aodai;
 const under=bottom?.piece.like||bottom?.piece.id||'',mini=/^skirt-(?:plaid|mini|leather|denim|tartan)/.test(under)||/ngan|mini/.test(foldClothing(bottom?.piece.name));
 return {parts,top,bottom,layer,shoes,bag,dress,aodai,shirt,/** Sơ mi dài tay thì mới thắt cà vạt. */longShirt:shirt&&!short,short:short&&!layer,polo:top.type==='polo',level:levels.reduce((sum,value)=>sum+value,0)/levels.length,
  round:!shirt&&!aodai&&top.type!=='polo'&&!/co lo|co cao|\byem\b|no nguc/.test(name),/** Cổ áo đã kín sẵn. */high:/co lo|co cao/.test(name),bare:bareShoulders(top.piece),
  /** Chân để lộ nên thấy tất: quần ngắn, chân váy ngắn. */legs:bottom?.type==='shorts'||mini||/^dress-pinafore/.test(top.piece.like||top.piece.id),/** Chân váy jean có đỉa nên vẫn luồn được thắt lưng. */loops:/^skirt-denim/.test(under),/** Bốt cao cổ che gần hết chân. */tall:/^boot-tall/.test(shoes.piece.like||shoes.piece.id),skirt:!!bottom&&(bottom.piece.kind==='skirt'||/^skirt-/.test(bottom.piece.like||bottom.piece.id)),
  printed:parts.some(part=>isPrinted(part.piece)),accent:parts.filter(part=>part.piece.slot!=='bag').reduce((most,part)=>Math.max(most,part.accent),0),
  dark:part=>part.tone.light<.5&&part.tone.chroma<.045,brown:part=>part.tone.hue>=35&&part.tone.hue<=85&&part.tone.chroma>.035&&part.tone.light<.62,silver:part=>/silver|bac\b/.test(part.piece.id+' '+foldClothing(part.piece.color)),
  pale:part=>part.tone.light>.8};
}

const CALM=['belt-black','belt-brown','claw-tortoise','glasses-metal'],NEAT=[...CALM,'watch-gold','hairclip-pearl','tie-stripe','tie-black','pearl-necklace'];
// Dịp trang nghiêm chỉ mở đúng những món này; ngoài danh sách thì không gợi ý.
const EVENT_ONLY={'vieng-tang':CALM,'phong-van':NEAT,'le-chua':[...CALM,'watch-gold','scarf-silk','hairclip-pearl','non-la'],'tet-don':['claw-tortoise'],'tet-thay':[...NEAT,'scarf-silk','brooch-star','ribbon-black'],'dam-cuoi':[...NEAT,'scarf-silk','brooch-star','ribbon-black','bow-black','earring-hoop','bracelet-charm']};
// Món nổi gọi đúng một màu có sẵn trong hoạ tiết thì vẫn êm: nơ đỏ với hoa đỏ trên váy, khăn đỏ với viền áo đỏ.
const ECHO={'dress-floral':['bow-red'],'baby-tee-white':['bandana-red','bow-red']},echoes=(extra,look)=>look.parts.some(part=>ECHO[part.piece.like||part.piece.id]?.includes(extra.id));
const OUT=['Đi chơi','Di chuyển'],DAY=['Đi học',...OUT],IDOL=['BTS','NewJeans','IVE','BLACKPINK','aespa','LE SSERAFIM'];

/**
 * Một phụ kiện có hợp với bộ này không: trả về điểm và câu lý do, hoặc null khi không nên đeo.
 * @param {Extra} extra @param {any} look @param {{occasion:string,event:any,sky:any,style:string,who:string}} context
 */
function judge(extra,look,{occasion,event,sky,style,who}){
 const {top,bottom,layer,shoes,bag}=look,t=sky?.t??null,rain=!!sky?.rain,casual=DAY.includes(occasion)&&!event,only=event&&EVENT_ONLY[event.id];
 if(only&&!only.includes(extra.id))return null;
 if(look.level<extra.level[0]-.15||look.level>extra.level[1]+.25)return null;
 let score=extra.styles.includes(style)?2.4:0,text='';const say=(points,line)=>{score+=points;if(line&&!text)text=line;};
 /** Cả bộ chỉ có trắng, đen, xám, jean: có chỗ cho một món màu nổi. */const calm=!look.printed&&look.accent<.3&&extra.styles.includes(style);
 const like=part=>!!part&&Math.abs(part.tone.light-hexLight(extra.hex))<.12&&hueNear(part,extra.hex);
 switch(extra.kind){
  case 'mu':{
   if(look.aodai||look.dress&&extra.id!=='bucket-denim'||rain||layer?.type==='blazer'||layer?.type==='vest'||!casual)return null;
   if(layer?.type==='denim'&&extra.id==='bucket-denim')return null;
   if(extra.id==='cap-red'){if(!calm||style==='Y2K')return null;say(2.4,'Cả bộ trầm màu, chiếc mũ đỏ là chỗ nhấn');}
   if(t!==null&&t>=30)say(2.2,'Nắng '+t+'°, có vành che mặt');
   if(like(top))say(1.1,'Cùng màu với chiếc áo nên không rối');else if(like(shoes))say(1.1,'Cùng màu với đôi giày, trên dưới gọi nhau');
   if(top.type==='sport')say(.8,'Áo đấu đi với mũ lưỡi trai là hợp nhất');
   say(OUT.includes(occasion)?.6:.2,'Che nắng mà vẫn gọn mặt');break;}
  case 'mu-len':if(rain||look.aodai||look.dress||!casual||t!==null&&t>=23||t===null&&!layer)return null;if(extra.id==='beanie-red'){if(!calm)return null;say(2.4,t!==null?'Trời '+t+'°, mũ đỏ vừa ấm vừa sáng bộ đồ':'Mũ đỏ làm sáng bộ đồ trầm màu');}say(t!==null&&t<20?2.6:1.2,t!==null?'Trời '+t+'°, đội cho ấm tai':'Có lớp khoác rồi, thêm mũ cho ấm tai');break;
  case 'mu-noi':if(look.aodai||rain||event||occasion==='Đi làm'||t!==null&&t>=29||['hoodie','wind','puffer'].includes(layer?.type||'')||top.type==='sport')return null;if(look.dress&&look.dark(top))say(2,'Váy đen thêm mũ nồi là có nét riêng ngay');if(t!==null&&t<23)say(1.5,'Trời '+t+'°, mũ nồi vừa ấm vừa gọn tóc');if(layer?.type==='coat')say(1,'Măng tô với mũ nồi là một cặp quen');say(-.2,'Bộ trơn thêm mũ nồi là có nét riêng');break;
  case 'bang-do':if(event||rain||look.aodai||top.type==='sport'||['hoodie','wind','bomber','varsity','puffer'].includes(layer?.type||''))return null;if(layer?.type==='tweed')say(2.6,'Áo tweed với băng đô là một cặp quen');if(look.skirt||look.dress)say(1.3,'Váy đi với băng đô, gọn mà điệu');say(-.1,'Giữ mái gọn cả buổi');break;
  case 'kep-mau':if(!casual||look.aodai||look.printed&&style!=='NewJeans')return null;if(style==='NewJeans')say(2.4,'Vài chiếc kẹp màu ở mái là vui ngay');else if(calm)say(1.4,'Bộ trơn nên vài chiếc kẹp màu là vừa vui');say(-.4,'Kẹp một bên mái cho gọn');break;
  case 'khan-len':
   if(look.aodai||rain||look.high||event&&event.id!=='tet'||occasion==='Dự tiệc'||t!==null&&t>=23||t===null&&!layer||layer?.type==='hoodie')return null;
   if(extra.loud){if(!calm||!look.dark(top))return null;say(2.2,'Bộ trơn sẫm màu, chiếc khăn da báo là điểm nhìn');}
   else{if(look.printed)score-=1.2;say(t!==null&&t<19?2.8:1.4,t!==null?'Trời '+t+'°, quàng khăn cho ấm cổ':'Có lớp khoác rồi, thêm khăn cho ấm cổ');if(layer?.type==='coat')say(.8,'');}break;
  case 'choker':if(!look.round||look.shirt||event||!casual&&occasion!=='Hẹn gặp'||['vest','cardigan'].includes(layer?.type||''))return null;if(/hai day|sat nach/.test(foldClothing(top.piece.name)))say(1.8,'Cổ áo rộng, thêm một vòng đen là vừa');if(layer?.type==='biker')say(1.2,'Đi với áo da rất ăn ý');say(-.3,'Một vòng đen nhỏ ở cổ');break;
  case 'bit-tai':if(rain||look.aodai||!casual||t===null||t>=20)return null;say(2.4,'Trời '+t+'°, ấm tai mà tóc không xẹp');break;
  case 'xich':if(!bottom||look.skirt||look.dress||bottom.type==='sport'||!casual||look.level>1.8||who==='nu'&&!extra.styles.includes(style))return null;say(calm?1.5:-1,'Quần trơn thêm sợi xích bạc cho có điểm nhấn');break;
  case 'non':if(!look.aodai||rain)return null;if(t!==null&&t>=30)say(3.2,'Nắng '+t+'°, nón lá che được cả vai');say(1.6,'Che nắng và đi với áo dài thì khỏi bàn');break;
  case 'kep':if(t!==null&&t>=30)say(1.7,'Trời nóng, kẹp tóc lên cho mát gáy');if(look.shirt||look.polo)say(1.2,'Tóc gọn lên thì cổ áo mới đẹp');if(layer)say(.7,'Khoác thêm lớp ngoài thì tóc gọn lên cho đỡ vướng');say(.5,'Gọn tóc trong mười giây');break;
  case 'no':
   if(top.type==='sport'||layer?.type==='hoodie'||layer?.type==='wind'||rain&&extra.loud)return null;
   if(extra.id==='bow-red'&&look.accent>.45&&!(top.tone.hue<40||top.tone.hue>340))return null;
   if(echoes(extra,look))say(2.2,look.dress?'Đỏ của nơ gọi màu hoa trên váy':'Nơ đỏ gọi đúng màu viền áo');else if(look.dress&&!look.aodai)say(1.5,look.printed?'Buộc tóc lên cho thấy hết cổ váy':'Một chiếc nơ là váy trơn cũng có duyên');if(look.skirt)say(1,'Nơ đi với chân váy rất ngọt');if(look.dark(shoes)&&extra.id==='bow-black')say(.5,'Cùng màu đen với đôi giày');say(.1,'Điệu một chút ở mái tóc');break;
  case 'kep-ngoc':if(look.aodai)say(3,'Cổ áo dài đã cao nên chỗ sáng để ở tóc');else if(!look.dress&&occasion!=='Dự tiệc'&&occasion!=='Hẹn gặp')return null;if(occasion==='Dự tiệc'||occasion==='Hẹn gặp')say(1.1,'Có chỗ sáng gần mặt nên lên ảnh rất tươi');say(.2,'Sáng phần tóc');break;
  case 'kinh-ram':
   if(rain||!OUT.includes(occasion)&&!(event&&['tet-xuan','tet-ban'].includes(event.id)))return null;
   if(extra.id==='glasses-sport'){if(top.type!=='sport'&&style!=='Sporty')return null;if(style==='Bóng đá')score-=2.6;}
   if(t!==null&&t>=28)say(1.9,'Nắng '+t+'° thì kính râm là món cần nhất');
   if(extra.id==='glasses-tortoise'){if(look.brown(shoes)||look.brown(bag||shoes))say(1.4,'Nâu của gọng gọi nâu của giày');else if(![top,bottom].some(part=>part&&(look.pale(part)||look.brown(part))))return null;else say(.5,'Gọng nâu ấm hợp đồ sáng màu');}
   else if(look.dark(shoes)||look.dark(top))say(.8,'Đen ở kính nối với đen ở bộ đồ');say(.4,'Đeo vào là bộ đơn giản có kiểu ngay');break;
  case 'kinh':if(extra.id==='glasses-black'){if(event)return null;if(look.shirt||look.high)say(1.1,'Cổ áo kín đi với gọng dày, nhìn rất chững');if(layer?.type==='cardigan'||layer?.type==='vest')say(1,'Len với gọng đen dày, ra ngay vẻ học trò');say(occasion==='Đi học'||occasion==='Đi làm'?.7:.1,'Gọng dày làm gương mặt rõ nét hơn');break;}
   if(DAY.includes(occasion)&&occasion!=='Đi học'&&style!=='Acubi')say(-.4,'');if(occasion==='Đi làm'||occasion==='Đi học')say(1.2,'Gọng mảnh, đi học đi làm đều hợp');if(event)say(.5,'Gọng mảnh nên vẫn kín đáo');say(.3,'Gọng nhẹ làm gương mặt sáng hơn');break;
  case 'day':
   if(!look.round||layer?.type==='vest'||occasion==='Đi làm'&&!layer)return null;
   if(top.type==='sport')say(1.5,'Áo đấu đã nổi nên chỉ thêm một sợi bạc');else if([shoes,bag].some(part=>part&&look.silver(part)))say(2,'Cùng màu bạc với '+(look.silver(shoes)?'đôi giày':'chiếc túi'));
   if(top.accent<.12&&!isPrinted(top.piece))say(1.3,'Cổ áo tròn còn trống, thêm một sợi là vừa');say(extra.id==='chain-pendant'?.1:.3,'Nhấn nhẹ ở cổ áo');if(isPrinted(top.piece)&&extra.id==='chain-pendant')score-=1.6;break;
  case 'ngoc':
   if(!look.round||top.type==='sport'||look.level<1.7&&!look.dress)return null;
   if(top.piece.id==='dress-dot')say(2.6,'Chấm trắng trên váy gọi ngọc trai ở cổ');else if(look.dress)say(1.9,'Váy cổ tròn đeo ngọc trai là sáng mặt');if(layer?.type==='blazer')say(1.4,'Mở vạt blazer là thấy ngọc trai');say(occasion==='Dự tiệc'||occasion==='Hẹn gặp'?.9:.2,'Làm sáng gương mặt');break;
  case 'ca-vat':
   if(!look.longShirt||t!==null&&t>=31||OUT.includes(occasion)&&style!=='Preppy'&&layer?.type!=='vest')return null;
   if(extra.id==='tie-stripe'&&top.piece.id==='shirt-stripe')return null;
   if(layer?.type==='vest')say(2.8,'Cổ gile chữ V để thấy nút cà vạt');if(layer?.type==='blazer'||occasion==='Dự tiệc')say(1.5,'Sơ mi dài tay thắt thêm cà vạt là đủ lịch sự');if(top.piece.id==='shirt-stripe')say(.9,'Áo đã có sọc nên cà vạt để trơn');else if(extra.id==='tie-stripe')say(.9,'Sơ mi trơn nên cà vạt có kẻ cho vui mắt');say(.2,'Thắt lỏng một nấc cho đỡ nghiêm');break;
  case 'no-co':
   if(!look.shirt||event||t!==null&&t>=34||['hoodie','wind','bomber','varsity','puffer'].includes(layer?.type||'')||!extra.styles.includes(style)&&layer?.type!=='vest')return null;
   if(extra.id==='ribbon-stripe'&&top.piece.id==='shirt-stripe')return null;
   if(layer?.type==='vest')say(2.8,'Cổ gile chữ V để thấy chiếc nơ');if(look.skirt)say(1.3,'Nơ ở cổ áo đi với chân váy rất ngọt');
   if(top.piece.id==='shirt-stripe')say(.9,'Áo đã có sọc nên nơ để trơn');else if(extra.id==='ribbon-stripe')say(.9,'Sơ mi trơn nên nơ có kẻ cho vui mắt');say(.2,'Buộc lỏng dưới cổ áo cho mềm');break;
  case 'khan-lua':
   if(top.type==='sport'||layer?.type==='hoodie'||layer?.type==='wind'||look.printed&&!bag)return null;
   if(look.aodai)say(1.2,'Áo dài thêm khăn lụa cho ngày se lạnh');else if(bag&&look.dark(bag)&&look.level>=2)say(1.6,'Buộc vào quai cho chiếc túi đen bớt trơn');else if(look.level<1.9)return null;
   if(occasion==='Đi làm')say(.8,'Đồ đi làm màu trầm, thêm khăn cho mềm lại');say(.2,'Thắt hờ ở cổ cho mềm bộ đồ');break;
  case 'bandana':
   if(!casual||look.aodai||look.dress||look.shirt&&!look.short||look.accent>.45&&!(top.tone.hue<40||top.tone.hue>340))return null;
   if(top.piece.id==='baby-tee-white')say(2.2,'Khăn đỏ gọi đúng màu viền áo');if(bottom?.type==='denim'||/^jort/.test(bottom?.piece.id||''))say(1.1,'Đỏ một chút trên nền jean');say(-.2,'Buộc cổ, buộc tóc hay treo ở quần đều được');break;
  case 'khuyen':if(look.aodai)say(.9,'Cổ áo cao thì điểm nhấn chuyển lên tai');if(top.type==='sport')say(2,'Áo thể thao thêm khuyên tròn là mềm ngay');if(look.shirt||look.polo)say(1,'Cổ áo đã kín nên đeo khuyên thay dây chuyền');say(.3,'Buộc tóc lên là thấy rõ');break;
  case 'tai-nghe':if(!casual||look.aodai||look.dress)return null;if(layer?.type==='hoodie')say(1.8,'Hoodie với tai nghe vòng cổ là một cặp quen');if(occasion==='Đi học'||occasion==='Di chuyển')say(1.1,'Đi đường có nhạc, tới nơi thì vòng xuống cổ');say(.1,'Vòng xuống cổ cũng thành điểm nhấn');break;
  case 'nhan':if(look.aodai||occasion==='Đi làm')return null;if(look.short)say(1.1,'Áo ngắn tay nên bàn tay là chỗ dễ thấy');if(look.dark(top))say(.7,'Áo tối màu, bạc ở tay nổi lên vừa đủ');say(.3,'Nhỏ thôi mà nhìn là thấy');break;
  case 'vong':if(look.aodai||!look.short)return null;if(extra.loud&&(look.printed||look.accent>.6))return null;say(1,'Áo ngắn tay, cổ tay còn trống');if(look.dress)say(.6,'Đi với váy rất hợp');break;
  case 'dong-ho':
   if(extra.id==='watch-gold'){if(look.brown(shoes)||bag&&look.brown(bag))say(1.5,'Vàng đi với nâu lúc nào cũng ấm');if(occasion==='Đi làm'||event)say(1.3,'Một món nhỏ ở cổ tay là đủ chỉn chu');say(.5,'Một chấm vàng nhỏ ở cổ tay');}
   else{if(occasion==='Đi làm'||look.dress)return null;say(top.type==='sport'||bottom?.type==='cargo'?1.3:.5,'Nhẹ và dễ xem giờ, hợp đồ thoải mái');}break;
  case 'may-anh':if(rain||!(occasion==='Đi chơi'||occasion==='Di chuyển')||event&&event.id!=='tet-xuan')return null;say(.8,'Đi chơi thì mang theo để có ảnh');break;
  case 'that-lung':{
   if(!bottom||look.skirt&&!look.loops||look.dress||bottom.type==='sport')return null;
   if(extra.id==='belt-wide'){if(!casual&&occasion!=='Hẹn gặp'||event||look.level>2||layer?.type==='coat')return null;if(top.type==='tank')say(1.9,'Áo trơn sơ vin gọn, mặt khoá to là chỗ nhấn');if(look.loops)say(1.4,'Chân váy jean có đỉa nên luồn được bản to');if(layer?.type==='biker')say(1,'Khoá bạc gọi khoá kéo của áo da');say(extra.styles.includes(style)?.6:-1.6,'Chia đôi trên dưới cho chân dài hơn');break;}
   const eyelet=extra.id==='belt-eyelet';if(eyelet&&(!casual||look.level>1.6))return null;
   if(!eyelet){if(extra.id==='belt-brown'){if(!look.brown(shoes))return null;say(2.3,'Cùng màu nâu với đôi giày');}else{if(look.brown(shoes))return null;say(look.dark(shoes)?1.8:.5,look.dark(shoes)?'Cùng màu đen với đôi giày':'Chốt lại phần eo khi sơ vin');}}
   else say(style==='Y2K'||style==='Đường phố'?1:-.6,'Quần rộng có thêm khoen bạc ở eo cho vui mắt');
   if((look.shirt||look.polo)&&!eyelet)say(.7,'');if(top.type==='sport')score-=1.4;break;}
  case 'tat':
   if(shoes.type==='sandal'||shoes.type==='heel'||shoes.type==='moc'||look.aodai||look.tall)return null;
   if(/^sock-knee/.test(extra.id)){const black=extra.id==='sock-knee-black';if(!look.legs||!look.skirt&&!look.dress||t!==null&&t>=30||occasion==='Đi làm')return null;if(black){if(!look.dark(shoes))return null;say(1.9,'Nối liền với giày đen nên chân dài hẳn');}else{if(look.dark(shoes)&&shoes.type==='boot')return null;say(look.pale(bottom||top)||look.pale(shoes)?2:1,'Tất trắng tới gối cho chân gọn và ấm');}break;}
   if(extra.id==='sock-ruffle'){if(!(look.skirt||look.dress))return null;say(shoes.type==='leather'?2:.6,shoes.type==='leather'?'Bèo trắng trên nền giày đen rất rõ':'Thêm chút bèo ngay cổ chân');}
   else{if(!look.legs)return null;say(shoes.type==='leather'?1.9:1.7,look.skirt?'Chân váy ngắn thêm tất cao cho gọn chân':'Lấp khoảng trống giữa quần ngắn và giày');}
   if(t!==null&&t>=33)score-=1.2;break;
  case 'ong-len':if(!look.legs&&!(look.dress&&!look.aodai)||shoes.type==='sandal'||shoes.type==='heel'||t!==null&&t>=27)return null;say(t!==null&&t<23?2:1,'Ấm bắp chân khi mặc '+(look.skirt||look.dress?'váy':'quần ngắn'));break;
  case 'charm':if(extra.id==='photocard'){if(!bag||event||!casual)return null;say(IDOL.includes(style)?2.2:-.9,'Đi xem nhạc nhớ mang tấm thẻ ảnh theo');break;}
   if(!bag||event||occasion==='Đi làm'||occasion==='Dự tiệc'||bag.piece.id==='bag-straw')return null;if(extra.loud&&(look.printed||look.accent>.5))return null;say(1.2,look.dark(bag)?'Chiếc túi đen trơn thêm chút vui':'Treo vào quai, khỏi đeo thêm trang sức');break;
  case 'tram':if(layer?.type==='blazer')say(2.6,'Cài trên ve áo blazer');else if(look.dress&&!look.aodai&&!look.printed&&look.level>=2)say(1.2,'Cài trước ngực chiếc váy trơn');else return null;break;
  default:return null;
 }
 // Bộ đã có hình, có màu mạnh thì món nổi phải lùi lại.
 if(extra.loud&&(look.printed||look.accent>.6)&&!echoes(extra,look))score-=2.2;
 return {score,text:text||extra.note.replace(/\.$/,'')};
}
const hexLight=hex=>garmentTone(hex).light;
const hueNear=(part,hex)=>{const tone=garmentTone(hex);if(tone.chroma<.04||part.tone.chroma<.04)return Math.abs(tone.chroma-part.tone.chroma)<.035;const gap=Math.abs(tone.hue-part.tone.hue)%360;return Math.min(gap,360-gap)<28;};

/**
 * Tối đa bốn phụ kiện hợp với bộ, món đang có đứng trước, mỗi món một câu lý do.
 * @param {{selection:any,catalog:any[],occasion:string,event?:any,sky?:any,who?:'nam'|'nu',style?:string,wardrobe?:Record<string,string>,picked?:string[],limit?:number}} input
 * @returns {{extra:Extra,text:string,owned:boolean,picked:boolean}[]}
 */
export function suggestExtras({selection,catalog,occasion,event=null,sky=null,who='nam',style='',wardrobe={},picked=[],limit=EXTRA_LIMIT}){
 const look=readOutfit(effectiveClothing(selection,catalog));if(!look)return [];
 const context={occasion,event,sky,style,who},out=[],used=new Set(),chosen=picked.flatMap(id=>clothingExtra(id,who)||[]);
 const add=(extra,text,isPicked)=>{used.add(extra.place);if(extra.place==='dau')used.add('toc');if(extra.place==='toc')used.add('dau');if(extra.kind==='khuyen')used.add('co');if(['day','ngoc','choker'].includes(extra.kind))used.add('tai');out.push({extra,text,owned:!!wardrobe[extra.id],picked:isPicked});};
 for(const extra of chosen)add(extra,judge(extra,look,context)?.text||extra.note.replace(/\.$/,''),true);
 const pool=wearerExtras(who).filter(extra=>!picked.includes(extra.id)).flatMap(extra=>{const found=judge(extra,look,context);return found&&found.score>0?[{extra,text:found.text,score:found.score+(wardrobe[extra.id]?2.5:0)}]:[];}).sort((a,b)=>b.score-a.score||a.extra.id.localeCompare(b.extra.id));
 // Một món nổi là đủ. Kim loại đã chọn bạc thì đi tiếp với bạc; chỉ khi hết món cùng màu mới gợi ý món khác màu.
 for(const mixed of [false,true])for(const {extra,text} of pool){
  if(out.length>=limit)break;if(used.has(extra.place)||extra.loud&&out.some(item=>item.extra.loud))continue;
  if(!mixed&&extra.metal&&out.some(item=>item.extra.metal&&item.extra.metal!==extra.metal))continue;
  add(extra,text,false);
 }
 return out;
}

/**
 * Một món cho trang chính. Mỗi bộ, mỗi ngày một món trong ba món hợp nhất, để không ngày nào cũng nhắc chiếc thắt lưng; mở lại trong ngày thì vẫn món đó.
 * Có món trong tủ thì chỉ nhắc món trong tủ.
 * @param {{extra:Extra,owned:boolean}[]} rows @param {string} seed ngày và bộ đang xem @returns {Extra[]}
 */
export function dailyExtra(rows,seed){
 const owned=rows.filter(row=>row.owned),pool=owned.length?owned:rows.slice(0,3);if(!pool.length)return [];
 return [pool[[...seed].reduce((sum,letter)=>(sum*31+letter.charCodeAt(0))>>>0,7)%pool.length].extra];
}

/**
 * Nói thẳng khi phụ kiện đang chọn chưa ổn; ổn thì trả về chuỗi rỗng.
 * @param {string[]} picked @param {{selection:any,catalog:any[],occasion?:string,event?:any,sky?:any}} input
 */
export function extrasAdvice(picked,{selection,catalog,occasion='Đi chơi',event=null,sky=null}){
 const items=picked.flatMap(id=>clothingExtra(id)||[]),look=readOutfit(effectiveClothing(selection,catalog));if(!items.length||!look)return '';
 const loud=items.filter(item=>item.loud),metals=new Set(items.map(item=>item.metal).filter(Boolean)),only=event&&EVENT_ONLY[event.id],off=only?items.find(item=>!only.includes(item.id)):null;
 if(event?.id==='vieng-tang'&&off)return 'Đi viếng thì nên tháo '+off.short+' ra.';
 if(off)return cap(off.short)+' hơi nổi cho dịp này, cân nhắc để ở nhà.';
 const tie=items.find(item=>item.kind==='ca-vat');if(tie&&!look.longShirt)return 'Cà vạt cần một chiếc sơ mi dài tay.';if(items.some(item=>item.kind==='no-co')&&!look.shirt)return 'Nơ cổ cần một chiếc sơ mi có cổ.';
 const belt=items.find(item=>item.kind==='that-lung');if(belt&&(look.dress||look.skirt&&!look.loops))return look.dress?'Mặc '+(look.aodai?'áo dài':'váy liền')+' thì không cần thắt lưng.':'Chân váy này không có đỉa để luồn thắt lưng.';
 if(belt&&belt.id==='belt-brown'&&look.dark(look.shoes))return 'Giày đen thì thắt lưng đen liền mạch hơn.';if(belt&&belt.id==='belt-black'&&look.brown(look.shoes))return 'Giày nâu thì thắt lưng nâu liền mạch hơn.';
 const sock=items.find(item=>item.kind==='tat');if(sock&&(look.shoes.type==='sandal'||look.shoes.type==='moc'))return 'Đôi này để chân trần đẹp hơn đi tất.';if(sock&&look.tall)return 'Bốt cao cổ che hết tất, chọn đôi tất mỏng bên trong là đủ.';if(sock&&look.bottom&&!look.legs&&!look.skirt)return 'Quần dài che mất tất, để dành cho hôm mặc quần ngắn.';
 const scarf=items.find(item=>item.kind==='khan-len');if(scarf&&look.high)return 'Cổ áo đã cao, quàng thêm khăn dễ cộm.';if(scarf&&sky?.t>=28)return 'Trời '+sky.t+'° mà quàng khăn len thì nóng.';
 if(items.some(item=>item.id==='belt-wide')&&items.some(item=>item.kind==='xich'))return 'Thắt lưng to rồi thì bỏ dây xích ra cho gọn.';
 const sun=items.find(item=>item.kind==='kinh-ram');if(sun&&sky?.rain)return 'Trời mưa thì chưa cần tới kính râm.';
 if(items.some(item=>item.kind==='mu')&&(occasion==='Đi làm'||occasion==='Dự tiệc'))return 'Tới nơi thì cất mũ vào túi.';
 if(loud.length>1)return 'Có '+(loud.length===2?'hai':loud.length)+' món nổi cùng lúc, bỏ bớt một món sẽ gọn hơn.';
 if(loud.length&&look.printed&&loud[0].kind!=='that-lung'&&!echoes(loud[0],look))return 'Áo quần đã có hoạ tiết, '+loud[0].short+' làm bộ hơi rối.';
 if(metals.size>1&&items.filter(item=>item.metal).length===2)return 'Một món bạc, một món vàng: đổi cho cùng màu sẽ ăn ý hơn.';
 return '';
}

/** Câu ngắn kể phụ kiện của một bộ: “kẹp càng cua và đồng hồ vàng”. */
export const extrasLine=ids=>{const names=ids.flatMap(id=>clothingExtra(id)?.short||[]);return names.length>1?names.slice(0,-1).join(', ')+' và '+names.at(-1):names[0]||'';};

/** Đọc bộ đồ xong mới biết món nào đeo được ngay trên người: dây ở cổ áo tròn, cà vạt trên sơ mi dài tay, khăn len quanh cổ, trâm trên ve blazer. */
const onBody=(extra,look)=>extra.kind==='day'||extra.kind==='ngoc'||extra.kind==='choker'?look.round:extra.kind==='khan-len'?!look.aodai&&!look.high:extra.kind==='ca-vat'?look.longShirt:extra.kind==='no-co'?look.shirt:extra.kind==='tram'?look.layer?.type==='blazer'||look.dress&&!look.aodai:false;
/**
 * Chia phụ kiện của một bộ thành hai phần: món đeo ngay trên hình (kèm chỗ đeo, tính theo cm như `fitLayout`) và món bày bên cạnh.
 * @param {string[]} ids @param {any[]} pieces các món đang mặc @param {{items:{piece:any,x:number,y:number,w:number,h:number}[]}|null} fit
 */
export function placeExtras(ids,pieces,fit=null){
 const who=wornSide(pieces),list=(ids||[]).flatMap(id=>clothingExtra(id,who)||[]),look=list.length?readOutfit(pieces):null,worn=[],side=[];
 for(const extra of list){
  const top=fit?.items.find(item=>item.piece.slot==='top'),layer=fit?.items.find(item=>item.piece.slot==='layer');
  if(!look||!top||!onBody(extra,look)){side.push(extra);continue;}
  const middle=top.x+top.w/2,ratio=extra.height/extra.width,scale=look.layer&&!look.dress?.92:1;
  if(extra.kind==='ca-vat'){const w=13*scale;worn.push({extra,x:middle-w/2,y:top.y+9.5*scale-w*ratio*.225,w,z:3,crop:22});}
  // Nơ cổ: giấu vòng quanh cổ, nút nơ nằm đúng chân cổ áo.
  else if(extra.kind==='no-co'){const w=16.5*scale;worn.push({extra,x:middle-w/2,y:top.y+10.8*scale-w*ratio*.385,w,z:3,crop:27});}
  else if(extra.kind==='khan-len')worn.push({extra,x:middle-extra.cm*.5,y:Math.max(0,(layer&&layer.y<top.y?layer:top).y-3),w:extra.cm,z:5,crop:0});
  else if(extra.kind==='choker')worn.push({extra,x:middle-6.2*scale,y:Math.max(0,top.y-2.4),w:12.4*scale,z:3,crop:0});
  else if(extra.kind==='tram')worn.push({extra,x:middle+(look.layer?10:7),y:(layer||top).y+(look.layer?23:15),w:7,z:5,crop:0});
  else{const w=(extra.id==='chain-pendant'?14.5:15.5)*scale;worn.push({extra,x:middle-w/2,y:top.y+1.6*scale,w,z:3,crop:0});}
 }
 return {worn,side};
}
export const extraSrc=extra=>'/clothing-assets/extra/'+(extra.art||extra.id)+'.webp';
// Chỗ dán ban đầu trên bảng: tâm ngang, tâm dọc (phần nghìn), cỡ (phần trăm), góc xoay (độ). Mỗi chỗ đeo một góc, tránh đè lên tên bộ và hàng nút.
const SPOTS={dau:[180,150,100,-10],toc:[180,150,100,-12],mat:[520,120,100,6],co:[640,250,100,8],tai:[880,300,100,8],tay:[110,560,100,-8],eo:[560,905,100,-4],chan:[380,880,100,8],tui:[610,800,100,10],ve:[500,300,100,8]};
export const extraSpot=extra=>[...(SPOTS[extra.place]||[500,500,100,0])];
/** Bề ngang trên bảng dán, theo phần trăm bề ngang bảng. */
export const extraWidth=extra=>Math.max(9,Math.min(34,extra.cm*1.05));
const place=value=>Array.isArray(value)&&value.length===4&&value.every(Number.isInteger)&&value[0]>=0&&value[0]<=1000&&value[1]>=0&&value[1]<=1000&&value[2]>=40&&value[2]<=220&&value[3]>=-180&&value[3]<=180;
/** Phụ kiện trong một bản phối đã lưu: tối đa bốn mã có thật, không trùng. */
export const validExtras=value=>Array.isArray(value)&&value.length<=EXTRA_LIMIT&&new Set(value).size===value.length&&value.every(id=>typeof id==='string'&&!!clothingExtra(id));
export const validExtraSpots=(value,extras=[])=>!!value&&typeof value==='object'&&!Array.isArray(value)&&Object.entries(value).every(([id,at])=>extras.includes(id)&&place(at));
