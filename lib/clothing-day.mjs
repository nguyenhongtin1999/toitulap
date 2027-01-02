// Một ngày của trang Mặc gì: đang hỏi hôm nay hay ngày mai, trời thế nào, thường đi đâu, đã chọn bộ nào và đã mặc những món gì.
// Phần nào chỉ đúng trong ngày (trời tự chọn, dấu kiểm, việc để sẵn) nằm trong một cuốn sổ nhỏ ở máy này, không gửi lên tài khoản.
import {effectiveClothing} from './clothing-os.mjs';
import {isVest} from './clothing-fit.mjs';
import {isAoDai} from './clothing-kinds.mjs';
import {CLOTHING_EVENT_IDS} from './clothing-events.mjs';
import {readHue} from './clothing-hue.mjs';
import {readSizeCard} from './clothing-size.mjs';
import {readWornLog} from './clothing-month.mjs';
import {readHairs} from './clothing-hair.mjs';
import {readPoses} from './clothing-poses.mjs';
import {garmentShort,garmentTraits} from './clothing-match.mjs';
import {widgetDay} from './home-widgets.mjs';
import {migrateClothing,wardrobeCare} from './wardrobe-domain.mjs';

/** @typedef {import('../content/clothing-catalog').ClothingPiece} Piece */

const two=n=>String(n).padStart(2,'0');
export const dayAfter=(day,count=1)=>{const at=new Date(day+'T12:00:00Z');at.setUTCDate(at.getUTCDate()+count);return at.toISOString().slice(0,10);};
const weekday=day=>new Date(day+'T12:00:00Z').getUTCDay();
const LONG=['Chủ nhật','Thứ Hai','Thứ Ba','Thứ Tư','Thứ Năm','Thứ Sáu','Thứ Bảy'];
/** Gọi tên một ngày sắp tới: đầu câu, giữa câu, trong bảng chọn ngày và trên nút mặc. */
export function dayNames(day,today){
 const long=LONG[weekday(day)],[,month,date]=day.split('-').map(Number),near=day===today?['Hôm nay','Mặc bộ này']:day===dayAfter(today)?['Ngày mai','Mai mặc bộ này']:null,title=near?.[0]||long;
 return {title,low:title.replace(/^./,letter=>letter.toLowerCase()),date:date+'/'+month,choice:near?title:long+', '+date+'/'+month,wear:near?.[1]||long+' mặc bộ này'};
}
/** Từ 18 giờ, câu đáng hỏi là ngày mai mặc gì. */
export const CLOTHING_EVENING=18;
export const isClothingEvening=now=>now.getHours()>=CLOTHING_EVENING;

const RAIN=new Set([51,53,55,56,57,61,63,65,66,67,80,81,82,95,96,99]);
/** Chữ trên viên thời tiết: đủ ngắn để đứng gọn một dòng cạnh người mẫu, đọc lên vẫn là lời nói thường. */
function skyWord(t,rain,code,night){
 if(rain)return 'mưa';
 if(t<15)return 'rét';
 if(t<19)return 'lạnh';
 if(t<26)return 'mát';
 if(night)return 'ấm';
 if(code<=2)return 'nắng';
 return t>=31?'nóng':'râm';
}
/**
 * Trời để mặc trong một ngày, đọc từ dự báo của thành phố đang chọn. Ban ngày lấy lúc nóng nhất; sau 17 giờ thì lấy trời ngay lúc này.
 * Không có số liệu của đúng ngày đó thì trả về null, không mượn số của ngày khác.
 * @returns {{text:string,t:number,rain:boolean,at:number,city:string}|null}
 */
export function daySky(reading,day,now=new Date()){
 if(!reading)return null;
 const row=[...(reading.ahead||[]),...(reading.forecast||[])].find(item=>item.day===day),today=widgetDay(now)===day,fresh=today&&reading.forecastDay===day&&now.getTime()-reading.observedAt<=4*3600000;
 const late=fresh&&now.getHours()>=17,code=late?reading.code:row?.code??(fresh?reading.code:null),t=late?reading.temperature:row?.max??(fresh?reading.max:null);
 if(code===null||t===null||!Number.isFinite(t))return null;
 // Mã thời tiết của cả ngày lấy lúc xấu nhất, nên có thêm khả năng mưa thì tin con số đó hơn.
 const chance=late?undefined:row?.rain,rain=chance===undefined?RAIN.has(code):RAIN.has(code)&&chance>=45||chance>=65,degrees=Math.round(t);
 return {text:'trời '+skyWord(degrees,rain,code,late&&!reading.isDay)+' '+degrees+'°',t:degrees,rain,at:reading.checkedAt||reading.observedAt,city:reading.city||''};
}
export const clockText=at=>{const date=new Date(at);return date.getHours()+':'+two(date.getMinutes());};

// Cuốn sổ trong ngày: {v, days:{ngày:{o: buổi, e: dịp cần để ý, w: trời tự chọn, r: ở nhà, u: mặc đồng phục}}, event:{day, id, items}: việc chuẩn bị cho dịp đó, week: thói quen để xếp cả tuần, tet: {y, p: nơi ăn Tết, d: việc đã xong}, sort: {day, n món của lượt này, k giữ, f sửa, g cho} khi dọn tủ, group: ai mặc màu gì trong ảnh nhóm, checks: ngày của dấu kiểm, skip: món đã nói là không có, tonight:{day, items}, closed: ngày đã trả lời xong chuyện giặt, log:{ngày:[[năm món, buổi]]}: những bộ đã mặc, để cuối tháng nhìn lại}
export const clothingDayKeyFor=owner=>'ttl-clothing-day-v1:'+owner;
/** Một tuần thường của người dùng, tính từ Chủ nhật: mỗi thứ là một buổi, “dong-phuc” hoặc “nghi” (ở nhà, không cần xếp). */
export const WEEK_EXTRA=['dong-phuc','nghi'];
export const emptyDayBook=()=>({v:1,days:{},checks:'',skip:[],tonight:{day:'',items:[]},closed:''});
const isDay=value=>typeof value==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(value),words=(value,max,size)=>Array.isArray(value)?[...new Set(value.filter(item=>typeof item==='string'&&item.length<=size))].slice(0,max):[];
export function readDayBook(text,occasions,weathers){
 const book=emptyDayBook();let raw;try{raw=JSON.parse(text||'null');}catch{return book;}
 if(!raw||typeof raw!=='object'||raw.v!==1)return book;
 const days=raw.days&&typeof raw.days==='object'&&!Array.isArray(raw.days)?Object.entries(raw.days):[];
 for(const [day,note] of days.filter(([day])=>isDay(day)).sort((a,b)=>b[0].localeCompare(a[0])).slice(0,42)){
  const entry={...(occasions.includes(note?.o)?{o:note.o}:{}),...(occasions.includes(note?.o)&&CLOTHING_EVENT_IDS.includes(note?.e)?{e:note.e}:{}),...(weathers.includes(note?.w)?{w:note.w}:{}),...(note?.r===1?{r:1}:note?.u===1?{u:1}:{})};if(Object.keys(entry).length)book.days[day]=entry;
 }
 if(isDay(raw.checks))book.checks=raw.checks;
 if(isDay(raw.closed))book.closed=raw.closed;
 book.skip=words(raw.skip,60,100);
 if(isDay(raw.tonight?.day))book.tonight={day:raw.tonight.day,items:words(raw.tonight.items,8,120)};
 if(isDay(raw.event?.day)&&CLOTHING_EVENT_IDS.includes(raw.event.id))book.event={day:raw.event.day,id:raw.event.id,items:words(raw.event.items,8,120)};
 if(Number.isInteger(raw.tet?.y))book.tet={y:raw.tet.y,p:typeof raw.tet.p==='string'?raw.tet.p.slice(0,24):'',d:words(raw.tet.d,12,110)};
 if(isDay(raw.sort?.day))book.sort={day:raw.sort.day,n:Number.isInteger(raw.sort.n)&&raw.sort.n>=0?Math.min(raw.sort.n,12):0,k:words(raw.sort.k,130,120),f:words(raw.sort.f,130,120),g:words(raw.sort.g,130,120)};
 const people=raw.group?.p;if(Array.isArray(people)&&people.length>=2&&people.length<=8&&people.every(row=>row&&typeof row.n==='string'&&['nam','nu'].includes(row.w)&&Number.isInteger(row.s)&&row.s>=0&&row.s<10))book.group={t:String(raw.group.t||'').slice(0,16),c:String(raw.group.c||'').slice(0,24),p:people.map(({n,w,s,m})=>({n:n.slice(0,14),w,s,...(m?{m:1}:{})}))};
 const hue=readHue(raw.hue);if(hue)book.hue=hue;
 const fit=readSizeCard(raw.fit);if(fit)book.fit=fit;
 const log=readWornLog(raw.log);if(Object.keys(log).length)book.log=log;
 const poses=readPoses(raw.poses);if(poses.length)book.poses=poses;
 const hairs=readHairs(raw.hairs);if(hairs.length)book.hairs=hairs;
 if(Array.isArray(raw.week?.o)&&raw.week.o.length===7&&raw.week.o.every(item=>occasions.includes(item)||WEEK_EXTRA.includes(item)))book.week={o:[...raw.week.o],ride:raw.week.ride===true};
 return book;
}
/** Ghi một điều cho đúng ngày đó; để trống thì bỏ ghi. */
export function noteDay(book,day,change){
 const next={...(book.days[day]||{}),...change},days={...book.days};for(const key of Object.keys(next))if(!next[key])delete next[key];
 if(Object.keys(next).length)days[day]=next;else delete days[day];
 return {...book,days};
}

/** Buổi hay đi vào đúng thứ này trong tuần: đọc năm lần gần nhất, hòa thì lấy lần mới hơn. Chưa có lần nào thì trả về rỗng. */
export function usualOccasion(book,boards,day){
 const want=weekday(day),seen=new Map();
 for(const [date,note] of Object.entries(book.days))if(date<day&&weekday(date)===want&&note.o)seen.set(date,note.o);
 for(const board of boards)for(const date of [board.day,board.wornOn])if(date&&date<day&&weekday(date)===want&&!seen.has(date))seen.set(date,board.occasion);
 const last=[...seen].sort((a,b)=>b[0].localeCompare(a[0])).slice(0,5),count={};for(const [,occasion] of last)count[occasion]=(count[occasion]||0)+1;
 return last.map(([,occasion])=>occasion).sort((a,b)=>count[b]-count[a])[0]||'';
}

const PART={top:'Áo',bottom:'Quần',layer:'Áo khoác',shoes:'Giày',bag:'Túi'};
/** Gọi tên một món thật ngắn trong lời nhắc: “Áo đen”, “Chân váy xám”. */
export function garmentCall(piece){
 const name=garmentShort(piece),kind=isAoDai(piece)?'Áo dài':piece.kind==='dress'?'Váy':piece.kind==='skirt'||/^skirt-/.test(piece.like||piece.id)?'Chân váy':isVest(piece)?'Gile':/^(?:sơ mi|polo|hoodie|blazer|sandal|dép|quần jean|quần short)/iu.exec(name)?.[0].replace(/^./,letter=>letter.toUpperCase())||PART[piece.slot];
 const colour=/(trắng ngà|trắng|đen|xám|navy|be|nâu|kem|hồng|đỏ|vàng bơ|vàng|cam|tím|bạc|olive|denim|xanh (?:nhạt|navy|rêu|lá|đậm|dương|biển)|xanh)$/iu.exec(name)?.[1];
 return colour?kind+' '+colour.toLowerCase():name.replace(/^./,letter=>letter.toUpperCase());
}

/**
 * Việc nên để sẵn từ tối: tối đa ba việc, đúng với bộ đã chọn, trời ngày mai và dịp sắp đi.
 * @param {{selection:any,catalog:Piece[],sky?:{t:number|null,rain?:boolean}|null,event?:import('./clothing-events.mjs').ClothingEvent|null}} input
 */
export function tonightList({selection,catalog,sky,event=null}){
 const pieces=effectiveClothing(selection,catalog),out=[],pressed=pieces.find(piece=>garmentTraits(piece).type==='shirt')||pieces.find(piece=>piece.slot==='bottom'&&garmentTraits(piece).dress>=1.8)||pieces.find(piece=>piece.kind==='dress');
 if(pressed)out.push(garmentCall(pressed)+' đã ủi phẳng');
 if(sky?.rain)out.push('Áo mưa bỏ sẵn trong cốp xe');else if(sky?.t>=30)out.push('Áo chống nắng bỏ sẵn trong cốp xe');else if(sky?.t!==null&&sky?.t<=19)out.push('Áo ấm treo sẵn ở cửa');
 if(event)return [...out.slice(0,2),event.night];
 const bag=pieces.find(piece=>piece.slot==='bag');
 out.push(bag?(/balo|backpack/i.test(bag.name+bag.id)?'Balo':'Túi')+' đã xếp đồ cho ngày mai':'Giày lau sạch, để sẵn ở cửa');
 return out.slice(0,3);
}

const KEEP=56,mark=(day,id)=>'mac:'+day+':'+id;
/**
 * “Đã mặc”: ghi một lần mặc cho từng món có trong tủ, để sau này biết món nào lâu chưa dùng. Bấm lại thì gỡ đúng những dòng đó.
 * Món mẫu chưa ghi vào tủ thì bỏ qua. Sổ gần đầy thì dòng tự ghi cũ nhất nhường chỗ, nhưng cố giữ lần mặc gần nhất của từng món để còn nhắc món bị quên;
 * dòng người dùng tự ghi không bao giờ bị bỏ.
 */
export function recordWear(state,pieces,day,{on=true,at=Date.now()}={}){
 const next=migrateClothing(state),care=wardrobeCare(next),ids=pieces.map(piece=>piece.id),mine=new Set(ids.map(id=>mark(day,id)));
 let wears=care.wears.filter(wear=>!mine.has(wear.id));
 if(on){
  const fresh=ids.filter(id=>next.entries[id]&&!wears.some(wear=>wear.pieceId===id&&wear.day===day)).map(id=>({id:mark(day,id),pieceId:id,day,note:'',at}));
  wears=[...fresh,...wears];
  while(wears.length>KEEP){const mine=wears.filter(wear=>wear.id.startsWith('mac:')).sort((a,b)=>a.day.localeCompare(b.day)||a.at-b.at),old=mine.find(wear=>wears.some(other=>other.pieceId===wear.pieceId&&other.day>wear.day))||mine[0];if(!old)break;wears=wears.filter(wear=>wear!==old);}
 }
 return {...next,care:{...care,wears,revision:care.revision+1}};
}
/** Số món đã được ghi lần mặc trong ngày. */
export const wornCount=(state,pieces,day)=>pieces.filter(piece=>wardrobeCare(state).wears.some(wear=>wear.pieceId===piece.id&&wear.day===day)).length;
