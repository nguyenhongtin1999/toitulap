// Khám phá · Kệ của bạn: đọc bài nào thì nhân vật của bài đó về đứng trên kệ. Chỉ nằm trên máy này, không gửi lên máy chủ, không điểm, không quà.
// Chỉ tính bài đọc: điều khoản YouTube không cho thưởng người xem, nên video và podcast không có trên kệ.
import {EXPLORE_EDITORIAL,type ExploreEditorial} from '../content/explore-catalog.ts';
import {inSeason} from './explore-season.ts';
import type {TagParts} from './explore-tag.ts';

const KEY='ttl-explore-shelf',CHANGED='ttl-explore-shelf-changed';
/** Mã bài và ngày đọc lần đầu, theo thứ tự về kệ. */
export type Shelf=Readonly<Record<string,string>>;
const NONE:Shelf={};
let cache:{raw:string|null;value:Shelf}={raw:null,value:NONE};
/** Kệ hiện có. Cùng dữ liệu thì trả về cùng một đối tượng để React không vẽ lại. */
export function readShelf():Shelf{
 let raw:string|null=null;try{raw=localStorage.getItem(KEY);}catch{return cache.value;}
 if(raw===cache.raw)return cache.value;
 let value:Shelf=NONE;
 try{const saved=JSON.parse(raw||'{}');if(saved&&typeof saved==='object'&&!Array.isArray(saved))value=Object.fromEntries(Object.entries(saved).filter(([id,day])=>id.startsWith('editorial:')&&typeof day==='string')) as Shelf;}catch{/* Dữ liệu hỏng: coi như kệ trống. */}
 cache={raw,value};return value;
}
/** Đưa nhân vật của một bài về kệ. Trả về true khi đây là lần đầu. */
export function meetFriend(id:string,day:string){
 const now=readShelf();if(!id.startsWith('editorial:')||now[id])return false;
 const next={...now,[id]:day},raw=JSON.stringify(next);
 // Máy chặn lưu: kệ vẫn đầy lên tới khi đóng trang.
 try{localStorage.setItem(KEY,raw);cache={raw,value:next};}catch{let kept:string|null=null;try{kept=localStorage.getItem(KEY);}catch{/* Không đọc được cũng không sao. */}cache={raw:kept,value:next};}
 if(typeof window!=='undefined')window.dispatchEvent(new Event(CHANGED));
 return true;
}
export function watchShelf(changed:()=>void){
 const other=(event:StorageEvent)=>{if(event.key===KEY)changed();};
 window.addEventListener(CHANGED,changed);window.addEventListener('storage',other);
 return()=>{window.removeEventListener(CHANGED,changed);window.removeEventListener('storage',other);};
}
/** Các bạn có chỗ trên kệ hôm nay. Ai đã về thì đứng trước, bạn mới về đứng đầu. Hết mùa thì bạn nào của túi Tết chưa về sẽ không hiện, đã về rồi thì ở lại. */
export function shelfFriends(shelf:Shelf,today:string){
 const came=Object.keys(shelf),home=came.flatMap(id=>EXPLORE_EDITORIAL.find(item=>item.id===id)??[]).reverse(),away=EXPLORE_EDITORIAL.filter(item=>!shelf[item.id]&&inSeason(item.topic,today));
 return {home,away,total:home.length+away.length} as {home:ExploreEditorial[];away:ExploreEditorial[];total:number};
}
/** “12 bạn đã về, còn 54 bạn trong túi”. */
export const shelfCount=(home:number,away:number)=>!home?`${away} bạn đang chờ trong túi`:!away?`Đủ cả ${home} bạn rồi!`:`${home} bạn đã về, còn ${away}\u00a0bạn trong\u00a0túi`;
/** Nhãn ngắn ở đầu trang của kệ, bên cạnh ba bạn mới về. */
export const shelfTag=(home:number,away:number):TagParts=>!home?{count:away,lines:['bạn','đang chờ']}:{count:home,lines:away?['bạn','đã về']:['bạn đã','về đủ']};
