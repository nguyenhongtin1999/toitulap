'use client';
import {useCallback,useEffect,useState} from 'react';
import {CLOTHING_OCCASIONS} from '../content/clothing-catalog';
import {CLOTHING_WEATHER} from '../lib/clothing-records.mjs';
import {clothingDayKeyFor,dayAfter,dayNames,daySky,emptyDayBook,isClothingEvening,readDayBook} from '../lib/clothing-day.mjs';
import {clothingDayKey} from '../lib/clothing-fit.mjs';
import {loadWidgetWeather} from '../lib/widget-weather.mjs';
import {useWeatherCity} from './weather-city';

/** Một tuần thường, tính từ Chủ nhật, và có đi xe máy không. */
export type ClothingHabits={o:string[];ride:boolean};
export type ClothingDayBook={v:number;days:Record<string,{o?:string;e?:string;w?:string;/** Ở nhà, không cần chọn bộ. */r?:number;/** Mặc đồng phục. */u?:number}>;checks:string;skip:string[];tonight:{day:string;items:string[]};closed:string;event?:{day:string;id:string;items:string[]};week?:ClothingHabits;/** Tết năm nào, ăn Tết ở đâu, việc nào đã xong. */tet?:{y:number;p:string;d:string[]};/** Lần dọn tủ đang làm. */sort?:ClothingSortNote;/** Ai mặc màu gì trong ảnh nhóm. */group?:ClothingGroupNote;/** Bảng màu người dùng tự chọn. */hue?:ClothingHue;/** Số đo món đang vừa nhất. */fit?:ClothingSizeCard;/** Những bộ đã mặc theo từng ngày: năm món rồi tới buổi. */log?:Record<string,string[][]>;/** Dáng chụp đã lưu, mới nhất đứng trước. */poses?:string[];/** Kiểu tóc đã lưu, mới nhất đứng trước. */hairs?:string[]};
/** Áo, quần: bốn số đo A, B, C, D của món trải phẳng; giày: A là chiều dài bàn chân. Đơn vị cm. */
export type ClothingSizeCard=Partial<Record<'ao'|'quan'|'giay',Record<string,number>>>;
/** Ngày chọn, tám lựa chọn (0 màu ấm, 1 màu mát, 2 như nhau), và `off` khi không muốn dùng lúc gợi ý. */
export type ClothingHue={d:string;c:number[];off?:1};
/** Bắt đầu ngày nào, lượt này đã xong mấy món, rồi mã món giữ lại, món đem sửa (kèm việc cần sửa sau dấu |) và món cho đi. */
export type ClothingSortNote={day:string;n:number;k:string[];f:string[];g:string[]};
/** Kiểu ảnh, bảng màu, và từng người: tên gọi, đồ nam hay đồ nữ, giữ màu thứ mấy của bảng, có phải chính người dùng không. */
export type ClothingGroupNote={t:string;c:string;p:{n:string;w:'nam'|'nu';s:number;m?:1}[]};
export type ClothingSky={text:string;t:number;rain:boolean;at:number;city:string};
type Reading=Awaited<ReturnType<typeof loadWidgetWeather>>;
const OCCASIONS=CLOTHING_OCCASIONS.map(item=>item.id);
const read=(owner:string)=>{try{return readDayBook(localStorage.getItem(clothingDayKeyFor(owner)),OCCASIONS,CLOTHING_WEATHER) as ClothingDayBook;}catch{return emptyDayBook() as ClothingDayBook;}};

/** Ngày đang xem (một trong bảy ngày tới), trời của ngày đó và cuốn sổ trong ngày của đúng người đang dùng. Dự báo đi cùng thành phố đã chọn ở Trang chủ. */
export function useClothingDay(owner:string,cityFallback?:string){
 const [now,setNow]=useState(()=>new Date()),[shown,setShown]=useState(''),[cityId,chooseCity]=useWeatherCity(cityFallback),[reading,setReading]=useState<Reading|null>(null);
 const [stored,setStored]=useState(()=>({owner,book:read(owner)})),book=stored.owner===owner?stored.book:read(owner);
 // Để trang mở qua tối hay qua đêm thì lúc quay lại vẫn đúng ngày và đúng trời.
 useEffect(()=>{const wake=()=>{if(!document.hidden)setNow(new Date());},timer=window.setInterval(wake,300000);document.addEventListener('visibilitychange',wake);return()=>{window.clearInterval(timer);document.removeEventListener('visibilitychange',wake);};},[]);
 const today=clothingDayKey(now) as string,tomorrow=dayAfter(today),evening=isClothingEvening(now),start=evening?tomorrow:today,day=shown>=today&&shown<=dayAfter(today,6)?shown:start,target:'today'|'tomorrow'|'later'=day===today?'today':day===tomorrow?'tomorrow':'later',slot=Math.floor(now.getTime()/3600000);
 useEffect(()=>{const controller=new AbortController();loadWidgetWeather(cityId,{signal:controller.signal}).then(value=>{if(!controller.signal.aborted)setReading(value);}).catch(()=>{/* chưa có dự báo: câu đầu trang quay về cách tự chọn */});return()=>controller.abort();},[cityId,today,slot]);
 const update=useCallback((change:(book:ClothingDayBook)=>ClothingDayBook)=>{const next=change(read(owner));setStored({owner,book:next});try{localStorage.setItem(clothingDayKeyFor(owner),JSON.stringify(next));}catch{/* máy không cho ghi: lựa chọn vẫn đúng tới khi rời trang */}},[owner]);
 const own=reading?.cityId===cityId?reading:null,skyOn=(date:string)=>daySky(own,date,now) as ClothingSky|null,sky=skyOn(day);
 return {now,skyOn,today,tomorrow,evening,target,day,names:dayNames(day,today),show:setShown,sky,cityId,chooseCity,book,update};
}
export type ClothingDay=ReturnType<typeof useClothingDay>;
