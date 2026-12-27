// Những dịp cần để ý hơn ngày thường: phỏng vấn, đám cưới, đi lễ chùa, viếng tang, về quê ăn Tết.
// Mỗi dịp dựa trên một buổi quen (`base`) nên bộ đã lưu, tủ đồ và bản app cũ vẫn đọc được như trước; tên dịp nằm ở khóa riêng `event`.
// Điều nên và điều tránh viết lại từ các nguồn ghi ở `sources`, đọc ngày 27/12/2026. Đây là phép lịch sự thường gặp, không phải luật cứng.

import {TET_EVENTS} from './clothing-tet.mjs';

/** @typedef {import('../content/clothing-catalog').ClothingOccasion} Occasion */
/** @typedef {{piece:import('../content/clothing-catalog').ClothingPiece,dress:number,warm:number,type:string,tone:{light:number,chroma:number,hue:number},accent:number}} Part */
/** @typedef {{key:string,icon:'warn'|'do'|'avoid',text:string}} Line */
/** @typedef {{id:string,title:string,say:string,go:string,head:string,base:Occasion,tone:string,dress:[number,number],easy:Record<string,number>,bag?:RegExp[],darkBag?:boolean,should:Record<'nam'|'nu',string[]>,avoid:Record<'nam'|'nu',string[]>,checks:string[],night:string,guide?:string,sources:{label:string,url:string}[],tet?:boolean,weight?:number,close?:number,late?:boolean}} ClothingEvent `tet` là việc của một ngày Tết, xem clothing-tet.mjs. */

const both=rows=>({nam:rows,nu:rows});
/** @type {ClothingEvent[]} */
export const CLOTHING_EVENTS=[
 {id:'phong-van',title:'Phỏng vấn',say:'phỏng vấn',go:'đi phỏng vấn',head:'Đi phỏng vấn',base:'Đi làm',tone:'sky',dress:[2.6,.5],easy:{shorts:7,sandal:5,hoodie:5,wind:3.4,polo:.6,aodai:7,denim:2.6,sport:6,cargo:5},
  should:{nam:['Sơ mi, quần vải dài và giày kín mũi','Màu trung tính như trắng, xanh navy, xám, đen','Đồ vừa người, ủi phẳng, giày lau sạch'],nu:['Sơ mi hoặc áo kiểu kín đáo, đi với quần dài hay chân váy qua gối','Màu trung tính như trắng, xanh navy, xám, đen','Đồ vừa người, ủi phẳng, giày kín mũi']},
  avoid:{nam:['Áo thun, quần jean, quần short, dép','Màu quá sặc sỡ, nhiều họa tiết','Nước hoa quá nồng'],nu:['Giày quá cao, phụ kiện rườm rà','Màu quá sặc sỡ, nhiều họa tiết','Nước hoa quá nồng']},
  checks:['Đọc lại thư mời xem có dặn trang phục','Mặc thử cả bộ, ngồi xuống xem có vướng','Ủi áo, lau giày rồi treo sẵn từ tối'],night:'Hồ sơ và bút để sẵn trong túi',guide:'la-so-mi',
  sources:[{label:'CareerLink, mặc gì khi đi phỏng vấn',url:'https://www.careerlink.vn/cam-nang-viec-lam/phong-van-viec-lam/mac-gi-khi-di-phong-van'}]},
 {id:'dam-cuoi',title:'Đám cưới',say:'đám cưới',go:'đi đám cưới',head:'Đi ăn cưới',base:'Dự tiệc',tone:'pink',dress:[2.55,.6],easy:{shorts:7,sandal:4,hoodie:6,wind:4,polo:1.4,aodai:0,denim:3.2,sport:6,cargo:5},
  should:{nam:['Sơ mi hoặc polo có cổ, quần dài, giày kín','Thêm một chút màu cho hợp không khí','Mang theo áo khoác mỏng nếu làm lễ ở nhà thờ'],nu:['Váy, áo dài hoặc áo kiểu đi với quần dài','Thêm một chút màu cho hợp không khí','Mang theo khăn hoặc áo khoác mỏng nếu làm lễ ở nhà thờ']},
  avoid:{nam:['Đen cả bộ, trừ khi thiệp ghi màu đen','Đồ jean, đồ rách, áo thun','Trắng cả bộ'],nu:['Trắng cả bộ, dễ lẫn với cô dâu','Đen cả bộ, trừ khi thiệp ghi màu đen','Đồ jean, đồ quá hở hay quá lấp lánh']},
  checks:['Xem giờ, chỗ và màu chủ đạo trên thiệp','Chuẩn bị phong bì mừng','Thử giày vì sẽ đứng và đi lại nhiều'],night:'Phong bì mừng đã chuẩn bị',guide:'dress-code',
  sources:[{label:'Znews, lưu ý mặc đồ đi đám cưới',url:'https://znews.vn/luu-y-mac-do-di-dam-cuoi-post1367270.html'},{label:'VnExpress, mặc gì khi dự tiệc cưới',url:'https://vnexpress.net/mac-gi-khi-du-tiec-cuoi-2263613.html'}]},
 {id:'le-chua',title:'Đi lễ chùa',say:'đi lễ chùa',go:'đi lễ chùa',head:'Đi lễ chùa',base:'Hẹn gặp',tone:'mint',dress:[1.9,1.1],easy:{shorts:9,sandal:0,hoodie:1.2,wind:1,polo:0,aodai:-1.4,denim:.3,sport:2.4,cargo:.8,heel:2.2},bag:[/canvas|tote/,/deo cheo|crossbody/,/bag-black/],
  should:{nam:['Quần dài, áo có tay','Màu nhã như trắng, xám, nâu, đen','Giày bệt hoặc dép dễ cởi ở cửa'],nu:['Quần, váy dài qua gối, áo kín vai','Màu nhã như trắng, xám, nâu, đen','Giày bệt hoặc dép dễ cởi ở cửa']},
  avoid:{nam:['Quần short, áo ba lỗ','Màu sặc sỡ, áo in hình to'],nu:['Đồ ngắn, hở vai, bó sát hay xuyên thấu','Màu sặc sỡ, nổi bật']},
  checks:['Xem chùa có dặn riêng về trang phục','Mang tất sạch vì có nơi phải cởi giày','Bỏ sẵn áo khoác mỏng để che khi cần'],night:'Áo khoác mỏng bỏ sẵn trong túi',
  sources:[{label:'VTC News, đi chùa nên mặc gì',url:'https://vtcnews.vn/di-chua-nen-mac-gi-ar820080.html'}]},
 {id:'vieng-tang',title:'Viếng tang',say:'viếng tang',go:'đi viếng',head:'Đi viếng',base:'Hẹn gặp',tone:'ash',dress:[2.1,.9],easy:{shorts:9,sandal:3,hoodie:2,wind:1,polo:0,aodai:1,denim:2.4,sport:4,cargo:2},darkBag:true,
  should:{nam:['Màu trầm: đen, xám, nâu, xanh đậm, có thể đi với trắng','Áo có tay, quần dài','Đồ trơn, giản dị'],nu:['Màu trầm: đen, xám, nâu, xanh đậm, có thể đi với trắng','Áo có tay, quần hoặc váy dài','Đồ trơn, giản dị']},
  avoid:{nam:['Màu đỏ và các màu tươi','Quần short, áo in hình, dép lê'],nu:['Màu đỏ và các màu tươi','Đồ ngắn, hở, nhiều họa tiết','Trang điểm đậm, trang sức lấp lánh']},
  checks:['Hỏi trước giờ viếng và nơi viếng','Chuẩn bị phong bì phúng viếng','Để điện thoại im lặng'],night:'Phong bì phúng viếng đã chuẩn bị',
  sources:[{label:'Hoa Viên Bình An, khi đi đám tang',url:'https://hoavienbinhan.vn/nhung-dieu-kieng-ky-khi-di-dam-tang'}]},
 {id:'tet',title:'Về quê ăn Tết',say:'ăn Tết',go:'về quê ăn Tết',head:'Ngày Tết',base:'Đi chơi',tone:'peach',dress:[2,1],easy:{shorts:4,sandal:1.4,hoodie:1.4,wind:.8,polo:0,aodai:-3.4,denim:.4,sport:2,cargo:1.4},
  should:{nam:['Có một món màu tươi cho hợp không khí','Đủ gọn để ngồi mâm và phụ một tay','Thêm một lớp ấm nếu quê đang lạnh'],nu:['Có một món màu tươi cho hợp không khí','Đủ gọn để ngồi mâm và phụ một tay','Thêm một lớp ấm nếu quê đang lạnh']},
  avoid:both(['Đen hoặc trắng cả bộ ngày mùng 1, nhiều nhà kiêng','Đồ quá ngắn khi đi chúc Tết người lớn']),
  checks:['Hỏi nhà có kiêng màu nào không','Xem trời ở quê trước khi xếp đồ','Để riêng một bộ tươm tất cho mùng 1'],night:'Bao lì xì để sẵn trong túi',
  sources:[{label:'Znews, bảy điều kiêng kỵ ngày mùng 1 Tết',url:'https://znews.vn/7-dieu-kieng-ky-vao-mung-1-tet-post1628214.html'}]}
];
/** @type {ClothingEvent[]} */
const ALL=[...CLOTHING_EVENTS,...TET_EVENTS];
export const CLOTHING_EVENT_IDS=ALL.map(event=>event.id);
/** @returns {ClothingEvent|null} */
export const clothingEvent=id=>ALL.find(event=>event.id===id)||null;
/** Tên buổi của một bộ đã lưu: dịp riêng thì gọi đúng tên dịp. */
export const boardWhen=board=>clothingEvent(board?.event)?.title||board?.occasion||'';

const fold=text=>String(text||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/đ/gi,'d').toLowerCase();
const white=part=>part.tone.light>.86&&part.tone.chroma<.045,black=part=>part.tone.light<.47&&part.tone.chroma<.035,warmHue=part=>part.accent>.12&&(part.tone.hue<112||part.tone.hue>325);
/** Món không che vai: áo ba lỗ, hai dây, váy sát nách. Khoác thêm một lớp ngoài thì coi như đã kín. */
export const bareShoulders=piece=>['dress-black','dress-dot'].includes(piece?.like||piece?.id)||['tank','cami'].includes(piece?.make)||/\b(?:hai day|ba lo|sat nach|croptop|tre vai|ho vai|ho lung|cup nguc)\b/.test(fold(piece?.name));
const shortSkirt=piece=>/\b(?:ngan|mini)\b/.test(fold(piece?.name).replace(/tay ngan|ngan tay/g,''))&&(piece?.kind==='skirt'||piece?.kind==='dress')||['dress-pinafore'].includes(piece?.like||piece?.id);

/**
 * Bộ này hợp với dịp đó tới đâu. `bad` là điều gần như ai cũng tránh, bộ như vậy chỉ hiện khi tủ không còn cách nào khác.
 * Dòng đầu nói về chính bộ đang xem, các dòng sau là điều nên nhớ của dịp.
 * @param {ClothingEvent} event @param {Part[]} parts @param {'nam'|'nu'} who
 * @returns {{score:number,bad:boolean,lines:Line[]}}
 */
export function judgeEvent(event,parts,who){
 const at=slot=>parts.find(part=>part.piece.slot===slot),top=at('top'),bottom=at('bottom'),layer=at('layer'),shoes=at('shoes'),cloth=[top,bottom,layer].filter(Boolean),body=[...cloth,shoes].filter(Boolean),types=body.map(part=>part.type),has=type=>types.includes(type);
 /** @type {Line[]} */ const warns=[],keep=[];let score=0,bad=false,good='';
 // Áo in hình, kẻ to, hoa, chấm: hợp ngày vui, còn nơi cần nghiêm trang thì nhường cho đồ trơn. Sọc mảnh của sơ mi thì không kể.
 const print=cloth=>cloth.some(part=>part.piece.print&&part.piece.id!=='shirt-stripe');
 const warn=(key,text,cost,hard=false)=>{warns.push({key,icon:'warn',text});score-=cost;if(hard)bad=true;},avoid=(key,text)=>keep.push({key,icon:'avoid',text});
 if(!top||!shoes)return {score:0,bad:false,lines:[]};
 const colour=cloth.reduce((sum,part)=>sum+part.accent,0),bare=bareShoulders(top.piece)&&!layer,brief=has('shorts')||cloth.some(part=>shortSkirt(part.piece)),allWhite=cloth.every(white),allBlack=[top,bottom,layer].filter(Boolean).every(black),tee=top.type===''&&top.dress<1.5,plain=has('denim')||has('hoodie')||tee&&!layer;
 if(event.id==='phong-van'){
  if(brief)warn('ngan','Quần short không hợp buổi phỏng vấn',5,true);
  if(shoes.type==='sandal'||has('sport'))warn('giay',shoes.type==='sandal'?'Dép hở mũi hơi xuề xoà cho phỏng vấn':'Đồ thể thao hơi thoải mái cho phỏng vấn',4,true);
  if(top.type==='aodai')warn('aodai','Áo dài hơi trang trọng cho phỏng vấn',2);
  if(plain)warn('thun',has('denim')?'Đồ jean hơi thoải mái cho phỏng vấn':'Áo hơi đơn giản cho phỏng vấn',1.6);
  if(colour>.75)warn('mau','Màu hơi nổi, đổi một món trầm hơn',1);else if(print(cloth))warn('hoatiet','Hoạ tiết to hơi rối cho phỏng vấn',2.4);
  // Sơ mi sáng màu với quần tối là bộ dễ ghi điểm nhất; càng ít màu và ít lớp càng tốt.
  score-=colour*1.6+(tee?1.8:0)+(layer&&layer.type!=='blazer'?.7:0)+(bottom&&bottom.tone.light>.6?.5:0);if(top.type==='shirt')score+=top.tone.light>.72?1.8:.6;if(layer?.type==='blazer')score+=.6;
  if(shoes.type==='leather'||shoes.type==='heel')score+=1;else if(!has('sport')&&shoes.type!=='sandal')score-=1.4;
  good=(top.type==='shirt'||layer?.type==='blazer')&&(shoes.type==='leather'||shoes.type==='heel')?'Gọn gàng từ áo tới giày':'Gọn gàng, màu dễ chịu';
  avoid('mau','Tránh màu chói, nhiều họa tiết');if(who==='nu')avoid('phukien','Tránh giày quá cao, phụ kiện to');else if(!tee)avoid('thun','Tránh áo thun, quần jean, dép');
 }else if(event.id==='dam-cuoi'){
  if(brief)warn('ngan','Đồ ngắn không hợp tiệc cưới',5,true);
  if(allWhite)warn('trang',who==='nu'?'Trắng cả bộ, dễ lẫn với cô dâu':'Trắng cả bộ hơi nổi trong tiệc cưới',who==='nu'?7:4,true);
  else if(allBlack)warn('den','Đen cả bộ hơi trầm cho ngày vui',3.6);
  if(top.type==='aodai'&&who==='nu'&&top.accent>.5&&(top.tone.hue<40||top.tone.hue>350))warn('do','Áo dài đỏ dễ trùng với cô dâu',2.8);
  if(plain||has('sport')||shoes.type==='sandal')warn('xuexoa',has('denim')?'Đồ jean hơi thoải mái cho tiệc cưới':has('sport')?'Đồ thể thao không hợp tiệc cưới':shoes.type==='sandal'?'Dép hở hơi xuề xoà cho tiệc cưới':'Áo hơi đơn giản cho tiệc cưới',2,has('sport'));
  if(colour>=.12&&colour<=1.3)score+=1.3;score+=(top.type==='dress'?1.4:top.type==='aodai'?1:0)-(tee?1.8:0)-(layer&&layer.type!=='blazer'&&layer.type!=='vest'?1.7:0);
  good=colour>=.12?'Lịch sự, có một chút màu':'Lịch sự, hợp không khí ngày vui';
  if(who==='nu')avoid('trang','Tránh trắng cả bộ, dễ lẫn với cô dâu');avoid('den','Tránh đen cả bộ');if(who==='nam'&&!tee)avoid('xuexoa','Tránh đồ jean, áo thun');
 }else if(event.id==='le-chua'){
  if(brief)warn('ngan',who==='nam'?'Quần short không hợp khi vào chùa':'Đồ ngắn không hợp khi vào chùa',6,true);
  if(bare)warn('vai','Áo hở vai, nên khoác thêm một lớp',5,true);
  if(colour>.7)warn('mau','Màu hơi nổi khi vào chùa',colour*1.8);else if(print(cloth))warn('hoatiet','Hoạ tiết hơi nổi khi vào chùa',1.8);
  score-=Math.min(colour,.7)*2+(layer&&!bareShoulders(top.piece)?.8:0);if(shoes.type==='leather'||shoes.type==='sandal')score+=.6;
  good=top.type==='aodai'?'Áo dài kín đáo, hợp nơi trang nghiêm':shoes.type==='leather'||shoes.type==='sandal'?'Kín đáo, giày dễ cởi ở cửa':'Kín đáo, màu nhã';
  avoid('vai',who==='nam'?'Tránh quần short, áo ba lỗ':'Tránh đồ ngắn, hở vai, bó sát');avoid('mau','Tránh màu sặc sỡ');
 }else if(event.id==='vieng-tang'){
  const worn=[...body,at('bag')].filter(Boolean),loud=worn.reduce((most,part)=>Math.max(most,part.accent),0);
  if(brief)warn('ngan','Đồ ngắn không hợp khi đi viếng',6,true);
  if(bare)warn('vai','Áo hở vai, nên khoác thêm một lớp',5,true);
  if(loud>=.3||worn.some(warmHue))warn('mau','Có màu tươi, nên đổi sang màu trầm',2+loud*6,true);else if(print(cloth))warn('hoatiet','Có hoạ tiết, nên đổi sang đồ trơn',4,true);else score-=loud*5;
  if(shoes.type==='sandal'||has('sport'))warn('giay',shoes.type==='sandal'?'Nên đổi sang giày kín':'Đồ thể thao không hợp khi đi viếng',2);
  // Trắng trơn thì được, còn kem, be sáng và các màu phấn thì nhường chỗ cho màu trầm.
  const deep=body.filter(part=>part.tone.light<.5).length/body.length,pale=cloth.filter(part=>part.tone.light>.62&&!(part===top&&white(part))).length;score+=deep*2.6-pale*1.8-(layer&&layer.type!=='blazer'&&!bareShoulders(top.piece)?.7:0);if(shoes.type==='leather'||shoes.type==='heel')score+=.7;
  good=deep>=.6?'Màu trầm, giản dị':'Màu nhã, giản dị';
  avoid('mau','Tránh đỏ, hồng và màu tươi');avoid('ngan','Tránh đồ ngắn, hở vai');
 }else if(event.id==='tet-don'){
  const pale=cloth.filter(part=>part.tone.light>.82).length;score-=pale*.9;if(pale===cloth.length)warn('sang','Đồ sáng màu, dọn nhà dễ lấm',1);
  good=top.tone.light<.6?'Màu sẫm, dễ giặt, dễ xoay trở':'Dễ giặt, dễ xoay trở';avoid('moi',pale?'Để dành đồ mới cho mùng 1, bộ này giặt ngay sau khi dọn':'Để dành đồ mới, đồ trắng cho mùng 1');avoid('vuong','Tránh tay áo rộng, dây dài');
 }else if(event.id==='tet-thay'){
  if(brief)warn('ngan','Đồ ngắn không hợp khi thăm thầy cô',5,true);if(bare)warn('vai','Áo hở vai, nên khoác thêm một lớp',4,true);
  if(allBlack)warn('den','Tối cả bộ, thêm một món màu cho tươi',1.2);if(tee&&!layer)warn('thun','Áo hơi đơn giản khi thăm thầy cô',1.6);if(has('denim'))warn('jean','Đồ jean hơi thoải mái khi thăm thầy cô',.9);
  if(top.type==='shirt')score+=1.4;else if(top.type==='polo')score+=.7;score-=Math.max(0,colour-.9)*1.4;
  good=top.type==='shirt'||top.type==='polo'?'Áo có cổ, lễ phép':top.type==='aodai'?'Áo dài kín đáo, lễ phép':'Kín đáo, gọn gàng';avoid('in','Tránh áo in chữ to, đồ rách');avoid('giay','Giày sạch, dễ cởi ở cửa');keep.at(-1).icon='do';
 }else if(event.id==='tet-xuan'||event.id==='tet-ban'){
  if(colour>=.12)score+=event.id==='tet-xuan'?1.4:.7;if(allBlack)warn('den','Đen cả bộ hơi trầm cho đầu năm',1.2);if(event.id==='tet-xuan'&&shoes.type!=='heel'&&shoes.type!=='leather')score+=.6;
  good=event.id==='tet-ban'?colour>=.12?'Thoải mái, có một điểm nhấn':'Thoải mái, ngồi lâu vẫn dễ chịu':colour>=.12?'Có màu tươi, lên ảnh rõ':'Gọn gàng, đi cả ngày không mỏi';
  avoid('giay',event.id==='tet-xuan'?'Đi giày đã quen chân':'Mang bao lì xì nếu bạn có con nhỏ');keep.at(-1).icon='do';
 }else if(event.id==='tet-duong'){
  if(layer)score+=.5;good=layer?'Có lớp khoác khi xe lạnh':'Rộng rãi, ngồi lâu không bí';avoid('sang','Tránh đồ sáng màu, dễ lấm dọc đường');
 }else{
  const visit=event.id==='tet'||event.id==='tet-chuc',seen=layer||top,plainTop=black(seen)?'đen':white(seen)?'trắng':'';
  if(allBlack||allWhite||cloth.every(part=>white(part)||black(part)))warn('dentrang',allBlack?'Tối cả bộ, thêm một món màu cho tươi':allWhite?'Trắng cả bộ, nhiều nhà kiêng ngày mùng 1':'Chỉ có đen và trắng, thêm một món màu',2.8);
  if(brief)warn('ngan',visit?'Hơi ngắn khi đi chúc Tết':'Hơi ngắn khi ngồi mâm',2);
  if(colour>=.12)score+=1.4+(cloth.some(warmHue)?.9:0);
  if(event.late&&layer)score+=.6;if(event.tet&&plainTop)score-=.5;
  good=top.type==='aodai'?'Áo dài hợp ngày Tết':event.late&&layer?'Có lớp khoác cho lúc nửa đêm':cloth.some(warmHue)?'Có màu tươi, hợp không khí Tết':colour>=.12?'Có một chút màu cho ngày Tết':visit?'Gọn gàng để đi chúc Tết':event.late?'Gọn gàng để đón giao thừa':tee||has('hoodie')?'Gọn, dễ ngồi mâm và phụ một tay':'Tươm tất mà vẫn thoải mái';
  avoid('dentrang',event.tet&&plainTop?'Nhà có kiêng thì đổi áo '+plainTop+' sang áo có màu':visit?'Nhiều nhà kiêng cả bộ đen, trắng':'Nhiều nhà kiêng cả bộ đen, trắng dịp đầu năm');avoid('ngan',event.late?'Đi giày dễ đi bộ nếu ra đường':top.type==='aodai'?'Đem theo đồ gọn để phụ bếp':visit?'Đủ gọn để ngồi mâm, phụ một tay':'Mang đồ thay nếu ở lại qua đêm');keep.at(-1).icon='do';
 }
 const said=new Set(warns.map(line=>line.key));
 return {score,bad,lines:[...warns,...(bad?[]:[{key:'hop',icon:/** @type {const} */('do'),text:good}]),...keep.filter(line=>!said.has(line.key))]};
}

const lower=text=>String(text||'').normalize('NFC').toLowerCase(),errand=/(?:^|\s)(?:đóng|trả|nộp|gọi|mua|đặt|thanh toán|gia hạn|uống|nhắc|chuyển khoản|đổi mật khẩu)(?:\s|$)/;
// Chữ trong lịch gợi ra dịp nào. Dòng nói về việc vặt (đóng tiền, gọi điện, uống thuốc) thì bỏ qua để không đoán bừa.
const EVENT_WORDS=[['le-chua',/chùa|lễ phật|đi lễ đền/],['vieng-tang',/đám tang|tang lễ|đám ma|đám hiếu|phúng (?:điếu|viếng)|(?:^|\s)viếng(?!\s(?:lăng|mộ))/],['phong-van',/phỏng vấn|interview/],['dam-cuoi',/đám cưới|ăn cưới|tiệc cưới|lễ cưới|đám hỏi|lễ ăn hỏi|(?:^|\s)ăn hỏi|vu quy|thành hôn/],['tet',/chúc tết|về quê ăn tết|ăn tết/]];
const OCCASION_WORDS=[['Dự tiệc',/tiệc|sinh nhật|liên hoan|tất niên|tân niên|thôi nôi|đầy tháng|khai trương|gala|party/],['Đi làm',/(?:^|\s)họp|gặp khách|khách hàng|đi làm|ca (?:sáng|chiều|tối)|công ty|văn phòng/],['Đi học',/đi học|(?:^|\s)thi(?:\s|$)|thuyết trình|bảo vệ (?:đồ án|luận|khóa)|lên lớp|buổi học/],['Di chuyển',/(?:^|\s)bay(?:\s|$)|sân bay|lên tàu|xe khách|về quê/],['Hẹn gặp',/hẹn|cà phê|cafe|gặp|ăn tối|ăn trưa|xem phim/],['Đi chơi',/đi chơi|du lịch|dã ngoại|đá bóng|cầu lông|leo núi|picnic/]];
/**
 * Một lời nhắc trong lịch của app gợi ra dịp nào; không rõ thì im lặng. Lời nhắc của Ví, nhà cửa hay chỗ ở không phải chuyện mặc đồ.
 * @param {{title:string,time?:string,wallet?:unknown,house?:unknown,housing?:unknown}[]} reminders các lời nhắc của đúng ngày đang xem
 * @returns {{event:string,occasion:Occasion,title:string,time:string,word:string}|null} `word` là đúng chữ đã nhận ra, đủ ngắn để nằm trong một viên nhỏ
 */
export function calendarCall(reminders){
 const rows=reminders.filter(row=>!row.wallet&&!row.house&&!row.housing).map(row=>({row,text:lower(row.title)})),word=(text,test)=>(test.exec(text)?.[0]||'').trim().replace(/^./,letter=>letter.toUpperCase());
 for(const [id,test] of EVENT_WORDS){const found=rows.find(({text})=>test.test(text)&&!errand.test(text));if(found)return {event:id,occasion:clothingEvent(id).base,title:found.row.title.trim(),time:found.row.time||'',word:word(found.text,test)};}
 for(const [occasion,test] of OCCASION_WORDS){const found=rows.find(({text})=>test.test(text)&&!errand.test(text));if(found)return {event:'',occasion,title:found.row.title.trim(),time:found.row.time||'',word:word(found.text,test)};}
 return null;
}
