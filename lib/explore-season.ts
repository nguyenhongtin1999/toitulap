// Khám phá · Túi theo mùa. Túi Tết lên kệ sáu tuần trước mùng 1, cất đi sau rằm tháng Giêng.
import {addDays,dayDiff} from './money-insights.ts';
import {lunarToSolar} from './lunar.ts';
import type {TagParts} from './explore-tag.ts';

/** Tên chủ đề của túi Tết. */
export const TET='Tết';
/** Những cái Tết đã rà nội dung: đêm giao thừa là ngày nào, vé xe, số ngày giữ đồ ăn. Năm sau rà xong thì thêm năm đó vào cuối. */
export const TET_READY:readonly number[]=[2027];
const BEFORE=42,AFTER=14;

export type TetSeason={/** Ngày mùng 1. */day:string;/** Còn mấy ngày tới mùng 1; mùng 1 là 0, sau đó là số âm. */left:number};
/** Mùa Tết đang diễn ra vào ngày `today`; ngoài mùa thì trả null và túi Tết không có trên kệ. */
export function tetSeason(today:string):TetSeason|null{
 for(const year of TET_READY){const day=lunarToSolar(1,1,year)!;if(addDays(day,-BEFORE)<=today&&today<=addDays(day,AFTER))return {day,left:dayDiff(today,day)};}
 return null;
}
/** Dòng nhỏ dưới tên túi: còn mấy ngày, hôm nay là mùng mấy. */
export const tetCount=({left}:TetSeason)=>left>1?`Còn ${left} ngày là mùng 1`:left===1?'Mai là mùng 1':left>-10?`Hôm nay là mùng ${1-left}`:`Hôm nay là ${1-left} tháng Giêng`;
/** Cùng ý đó cho nhãn ở đầu trang của túi: con số đứng đầu, “41 / ngày nữa là mùng 1”. */
export const tetTag=({left}:TetSeason):TagParts=>left>1?{count:left,lines:['ngày nữa','là mùng 1']}:{icon:'tet',lines:left===1?['Mai là','mùng 1']:left>-10?['Hôm nay',`là mùng ${1-left}`]:['Hôm nay là',`${1-left} tháng Giêng`]};
/** Chủ đề này có đang được bày không. Mọi chủ đề khác Tết thì quanh năm. */
export const inSeason=(topic:string,today:string)=>topic!==TET||!!tetSeason(today);
