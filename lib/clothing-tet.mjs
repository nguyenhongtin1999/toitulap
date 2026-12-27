// Tết trong trang Mặc gì: còn mấy ngày, mỗi ngày thường làm gì, trời Tết ở từng nơi, và những việc nên xong trước.
// Mỗi việc ngày Tết có đủ các phần như một dịp ở clothing-events.mjs nên cả trang dùng chung một cách ghép, một cách nói lý do.
// Thứ tự thăm hỏi theo câu “Mùng một Tết cha, mùng hai Tết mẹ, mùng ba Tết thầy”, người dùng đổi được từng ngày. Nguồn đọc ngày 27/12/2026.
import {vietnameseLunarDate} from './vietnamese-lunar.mjs';

/** @typedef {import('./clothing-events.mjs').ClothingEvent} ClothingEvent */
/** @typedef {{day:string,label:string,lunar:{day:number,month:number},event:string}} TetDay */

const both=rows=>({nam:rows,nu:rows});
const SOURCES=[{label:'Tạp chí Công Thương, phong tục ba ngày Tết',url:'https://tapchicongthuong.vn/phong-tuc-trong-ngay-tet-co-truyen-mung-ba-tet-thay-68272.htm'},{label:'Znews, bảy điều kiêng kỵ ngày mùng 1 Tết',url:'https://znews.vn/7-dieu-kieng-ky-vao-mung-1-tet-post1628214.html'}];
/**
 * `weight` là ngày này được giữ bộ hợp tới đâu khi hai ngày cùng cần một món, `close` là chỉ chọn trong những bộ kém bộ hợp nhất chừng ấy điểm,
 * `late` là việc của lúc nửa đêm nên tính theo trời lạnh nhất trong ngày.
 * @type {(ClothingEvent&{tet:true,weight?:number,close?:number,late?:boolean})[]}
 */
export const TET_EVENTS=[
 {id:'tet-don',title:'Dọn nhà',say:'dọn nhà',go:'dọn nhà đón Tết',head:'Dọn nhà đón Tết',base:'Đi chơi',tone:'sun',dress:[.7,1.1],easy:{shorts:-.5,sandal:-.3,sport:-.7,hoodie:.2,denim:-.3,cargo:-.6,wind:.8,polo:.6,shirt:1.8,overshirt:.8,vest:5,blazer:7,leather:4,heel:9,dress:4,pleat:3,aodai:14},weight:.7,
  should:both(['Áo thun cũ, quần dễ cử động','Màu sẫm hoặc món dễ giặt','Giày dép không trơn']),avoid:both(['Đồ trắng, đồ mới, vải khó giặt','Tay áo rộng, dây dài dễ vướng']),
  checks:['Để riêng bộ mặc khi dọn nhà','Tháo nhẫn, đồng hồ trước khi rửa dọn','Giặt ngay sau khi dọn để kịp khô'],night:'Một bộ sạch để thay sau khi dọn'},
 {id:'tet-tat-nien',title:'Ăn tất niên',say:'ăn tất niên',go:'ăn tất niên',head:'Bữa cơm tất niên',base:'Hẹn gặp',tone:'peach',dress:[1.9,1],easy:{shorts:3,sandal:1,hoodie:1,wind:.8,polo:0,aodai:.4,denim:.2,sport:1.8,cargo:1.4,heel:.6,blazer:.8},weight:1,
  should:both(['Tươm tất nhưng vẫn ngồi mâm thoải mái','Thêm một chút màu cho ấm','Đủ gọn để phụ dọn mâm']),avoid:both(['Tay áo rộng khi phụ bếp','Đồ quá chật, quá ngắn']),
  checks:['Hỏi giờ ăn để về cho kịp','Mang theo món góp nếu có hẹn','Để sẵn lớp khoác cho lúc về'],night:'Món góp cho bữa cơm để sẵn ở cửa'},
 {id:'tet-giao-thua',title:'Giao thừa',say:'đón giao thừa',go:'đón giao thừa',head:'Đón giao thừa',base:'Hẹn gặp',tone:'lilac',dress:[2,1],easy:{shorts:4,sandal:1.4,hoodie:.6,wind:.4,polo:0,aodai:-.8,denim:.2,sport:1.6,cargo:1.4,heel:.8,blazer:.4},weight:1.1,close:4,late:true,
  should:both(['Tươm tất để cúng giao thừa','Thêm lớp khoác vì nửa đêm lạnh hơn','Giày dễ đi bộ nếu ra đường xem pháo hoa']),avoid:both(['Đen hoặc trắng cả bộ, nhiều nhà kiêng','Túi to, đồ rườm rà ở chỗ đông']),
  checks:['Xem chỗ bắn pháo hoa và đường cấm','Sạc đầy điện thoại','Để sẵn áo khoác ở cửa'],night:'Áo khoác treo sẵn ở cửa'},
 {id:'tet-chuc',title:'Chúc Tết',say:'chúc Tết',go:'đi chúc Tết',head:'Đi chúc Tết',base:'Dự tiệc',tone:'pink',dress:[2.5,.8],easy:{shorts:7,sandal:3,hoodie:3,wind:2.4,polo:.2,aodai:-5.2,denim:1.2,sport:4,cargo:3,blazer:.2},weight:1.7,close:1.6,
  should:{nam:['Áo dài, hoặc sơ mi với quần dài','Có một món màu tươi cho hợp không khí','Giày dễ cởi vì hay phải bỏ giày ngoài cửa'],nu:['Áo dài, váy qua gối hoặc áo kiểu với quần dài','Có một món màu tươi cho hợp không khí','Giày dễ cởi vì hay phải bỏ giày ngoài cửa']},avoid:both(['Đen hoặc trắng cả bộ ngày mùng 1, nhiều nhà kiêng','Đồ quá ngắn khi đi chúc Tết người lớn']),
  checks:['Mặc thử lại bộ này trước Tết','Mang tất sạch và lành','Chuẩn bị bao lì xì'],night:'Bao lì xì để sẵn trong túi'},
 {id:'tet-ngoai',title:'Về ngoại',say:'về ngoại',go:'về ngoại',head:'Về ngoại ăn Tết',base:'Hẹn gặp',tone:'peach',dress:[1.9,1],easy:{shorts:3.4,sandal:.6,hoodie:1.7,wind:.9,polo:0,aodai:-.4,denim:.2,sport:1.6,cargo:1.2,heel:.8,blazer:1},weight:1.3,close:3,
  should:both(['Tươm tất mà vẫn ngồi chiếu được','Đủ gọn để phụ bếp, bế trẻ con','Có một chút màu tươi']),avoid:both(['Đồ bó hoặc quá ngắn, khó ngồi mâm','Đen hoặc trắng cả bộ nếu nhà có kiêng']),
  checks:['Hỏi giờ ăn để về cho kịp','Quà biếu để sẵn ở cửa','Mang đồ thay nếu ở lại'],night:'Quà biếu để sẵn ở cửa'},
 {id:'tet-thay',title:'Thăm thầy cô',say:'thăm thầy cô',go:'đi thăm thầy cô',head:'Thăm thầy cô',base:'Hẹn gặp',tone:'mint',dress:[2.4,.7],easy:{shorts:8,sandal:3,hoodie:3,wind:2.4,polo:0,aodai:.2,denim:1,sport:4,cargo:3,blazer:0},weight:1.4,close:2.4,
  should:{nam:['Áo có cổ, quần dài','Màu sáng, nhã','Giày sạch, dễ cởi ở cửa'],nu:['Áo có cổ hoặc áo kín đáo, quần hay váy dài','Màu sáng, nhã','Giày sạch, dễ cởi ở cửa']},avoid:both(['Áo in chữ to, đồ rách','Đồ ngắn, hở vai']),
  checks:['Nhắn trước để thầy cô có nhà','Rủ bạn cùng lớp đi chung','Để điện thoại im lặng'],night:'Món quà nhỏ cho thầy cô để sẵn'},
 {id:'tet-xuan',title:'Du xuân',say:'du xuân',go:'đi du xuân',head:'Đi du xuân',base:'Đi chơi',tone:'mint',dress:[1.5,1],easy:{shorts:.8,sandal:.2,hoodie:.4,wind:0,polo:-.2,aodai:.6,denim:-.2,sport:0,cargo:.4,heel:2.6,leather:.6,blazer:1},weight:1,
  should:both(['Giày quen chân vì sẽ đi bộ nhiều','Một món màu tươi để lên ảnh rõ','Lớp khoác mỏng cởi ra được']),avoid:both(['Giày mới chưa đi quen','Đồ quá ngắn nếu có ghé chùa']),
  checks:['Xem trời nơi đến','Mang nước và mũ','Ghé chùa thì mang thêm áo kín vai'],night:'Giày quen chân để sẵn ở cửa'},
 {id:'tet-ban',title:'Gặp bạn bè',say:'gặp bạn bè',go:'gặp bạn bè đầu năm',head:'Gặp bạn bè',base:'Đi chơi',tone:'sky',dress:[1.6,1.1],easy:{shorts:.8,sandal:.6,hoodie:.2,wind:.2,polo:0,aodai:2,denim:-.2,sport:.6,cargo:.6,heel:.8,blazer:.6},weight:.9,
  should:both(['Bộ nào bạn thấy là mình nhất','Một điểm nhấn là đủ','Thoải mái để ngồi lâu']),avoid:both(['Đồ mới chưa mặc thử lần nào','Quá nhiều lớp khi ngồi quán đông']),
  checks:['Chốt giờ và chỗ hẹn','Xem trời lúc về','Mang bao lì xì nếu bạn có con nhỏ'],night:'Chốt lại giờ và chỗ hẹn'},
 {id:'tet-duong',title:'Đi đường xa',say:'đi đường xa',go:'đi đường xa',head:'Đi đường xa',base:'Di chuyển',tone:'sky',dress:[.9,.9],easy:{shorts:.6,sandal:.4,hoodie:-.4,wind:-.4,polo:.2,aodai:9,denim:.4,sport:-.4,cargo:-.3,heel:5,leather:1.4,blazer:2.4,dress:1.4,pleat:1.2,vest:1.4},weight:.8,
  should:both(['Đồ rộng, ngồi lâu không bí','Lớp khoác dễ lấy vì xe hay lạnh','Giày xỏ nhanh, đi êm']),avoid:both(['Quần chật, giày mới','Đồ sáng màu dễ lấm']),
  checks:['Giấy tờ và vé để cùng một chỗ','Sạc đầy điện thoại','Bỏ sẵn áo khoác lên trên cùng'],night:'Giấy tờ, vé và sạc để cùng một chỗ'}
].map(event=>({...event,tet:/** @type {const} */(true),sources:SOURCES}));

const next=(day,count)=>{const at=new Date(day+'T12:00:00Z');at.setUTCDate(at.getUTCDate()+count);return at.toISOString().slice(0,10);};
const gap=(a,b)=>Math.round((Date.parse(a+'T00:00:00Z')-Date.parse(b+'T00:00:00Z'))/86400000);
/** Mùng 1 Tết của một năm dương lịch luôn rơi vào khoảng 20/1 đến 21/2. */
function newYear(year){for(let index=0;index<34;index++){const day=next(year+'-01-20',index),lunar=vietnameseLunarDate(day);if(lunar?.month===1&&lunar.day===1&&!lunar.leap)return day;}return '';}
const USUAL={1:'tet-chuc',2:'tet-ngoai',3:'tet-thay',4:'tet-xuan',5:'tet-ban'};
/** Trang bắt đầu nhắc Tết từ 45 ngày trước mùng 1, đủ để thử lại, đem sửa và giặt những món cần mặc. */
export const TET_AHEAD=45;
/**
 * Mùa Tết gần nhất nhìn từ một ngày: 28 Chạp tới mùng 5, mỗi ngày kèm việc hay làm. Tháng Chạp thiếu thì giao thừa là 29.
 * `open` là đang trong mùa để hiện trên trang, `left` là số ngày còn lại tới mùng 1 (0 hoặc âm khi đã vào Tết).
 * @param {string} today @returns {{year:number,first:string,left:number,open:boolean,days:TetDay[]}}
 */
export function tetSeason(today){
 const year=Number(today.slice(0,4)),near=newYear(year),first=near&&gap(next(near,4),today)>=0?near:newYear(year+1),left=gap(first,today),last=/** @type {{day:number}} */(vietnameseLunarDate(next(first,-1))).day;
 const days=Array.from({length:last-27+5},(_,index)=>{const day=next(first,index-(last-27)),before=index<last-27,number=before?28+index:index-(last-27)+1;return {day,label:before?number+' Chạp':'Mùng '+number,lunar:{day:number,month:before?12:1},event:before?number===last?'tet-giao-thua':number===28?'tet-don':'tet-tat-nien':USUAL[number]};});
 return {year:Number(first.slice(0,4)),first,left,open:left<=TET_AHEAD&&left>=-4,days};
}
/** Ngày này là ngày nào của Tết; ngoài 28 Chạp tới mùng 5 thì trả về rỗng. @param {string} day @returns {TetDay|null} */
export function tetDay(day){const lunar=vietnameseLunarDate(day);return !lunar||lunar.leap||!(lunar.month===12&&lunar.day>=28||lunar.month===1&&lunar.day<=5)?null:tetSeason(day).days.find(item=>item.day===day)||null;}

/** Nhiệt độ thường gặp vào tháng Hai: thấp nhất lúc gần sáng, cao nhất đầu giờ chiều. Dùng khi còn xa ngày, dự báo chưa tới. */
export const TET_CLIMATE={'ha-noi':[16,22],hue:[18,25],'da-nang':[20,26],'da-lat':[12,24],'ho-chi-minh':[23,33],'can-tho':[23,31]};
export const TET_CLIMATE_SOURCE={label:'Climates to Travel, tháng Hai ở Việt Nam',url:'https://www.climatestotravel.com/temperature/vietnam/february'};
/** Nơi ăn Tết không có trong sáu thành phố thì tự chọn trời. */
export const TET_FEELS=[{id:'lanh',title:'Nơi lạnh',t:16},{id:'mat',title:'Nơi mát',t:23},{id:'nong',title:'Nơi nóng',t:31}];
/** Trời để chọn đồ: ban ngày lấy gần mức ấm nhất, việc lúc nửa đêm thì lấy gần mức lạnh nhất. @returns {{t:number,rain:boolean}} */
export function tetClimate(place,late=false){
 const feel=TET_FEELS.find(item=>item.id===place);if(feel)return {t:feel.t-(late?4:0),rain:false};
 const [low,high]=TET_CLIMATE[place]||TET_CLIMATE['ha-noi'];return {t:late?low+1:Math.round(low+(high-low)*.75),rain:false};
}
