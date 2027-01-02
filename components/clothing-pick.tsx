'use client';
import {createElement,Fragment,useEffect,useLayoutEffect,useRef,useState,type KeyboardEvent as ReactKeyboardEvent,type ReactNode} from 'react';
import {createPortal} from 'react-dom';
import {AirVent,Briefcase,BrushCleaning,Bus,Check,ChevronDown,CircleHelp,Cloud,CloudRain,CloudSun,Coffee,FileUser,Flower,Flower2,Gem,Gift,GraduationCap,House,MoonStar,PartyPopper,Ribbon,School,Soup,Sun,TrainFront,TreePalm,Users,UsersRound,Wind,type LucideIcon} from 'lucide-react';
import {CLOTHING_OCCASIONS,type ClothingLook,type ClothingOccasion,type ClothingPiece} from '../content/clothing-catalog';
import type {ClothingWeather} from '../lib/clothing-types';
import {effectiveClothing} from '../lib/clothing-os.mjs';
import {CLOTHING_EVENTS} from '../lib/clothing-events.mjs';
import {TET_EVENTS} from '../lib/clothing-tet.mjs';
import {WEATHER_CITIES} from '../lib/widget-weather.mjs';
import type {ClothingTrend} from '../content/clothing-trends';
import {trendOfStyle,trendParts} from '../lib/clothing-trends.mjs';
import {GarmentPhoto} from './clothing-fit';
import {useSystemBack} from './use-system-back';

export type ClothingChoice={id:string;title:string;mark?:ReactNode;/** Nhóm chứa lựa chọn này, khi bảng có hàng nhóm ở trên. */group?:string;/** Tên phần, viết một dòng nhỏ trước lựa chọn đầu tiên của phần đó. */section?:string;/** Chữ nhỏ bên phải, ví dụ trời của ngày đó. */note?:ReactNode};
export type ClothingChoiceGroup={id:string;title:string};
export const OCCASION_ICONS:Record<ClothingOccasion,LucideIcon>={'Đi học':GraduationCap,'Đi làm':Briefcase,'Đi chơi':TreePalm,'Hẹn gặp':Coffee,'Dự tiệc':PartyPopper,'Di chuyển':TrainFront};
export const EVENT_ICONS:Record<string,LucideIcon>={'phong-van':FileUser,'dam-cuoi':Gem,'le-chua':Flower2,'vieng-tang':Ribbon,'tet':House,'tet-don':BrushCleaning,'tet-tat-nien':Soup,'tet-giao-thua':MoonStar,'tet-chuc':Gift,'tet-ngoai':UsersRound,'tet-thay':School,'tet-xuan':Flower,'tet-ban':Users,'tet-duong':Bus};
export const whenIcon=(occasion:ClothingOccasion,event?:string)=>event&&EVENT_ICONS[event]||OCCASION_ICONS[occasion];
/** Biểu tượng trời của một ngày trong bảng chọn ngày và trong lịch bảy ngày. */
export const skyIcon=(sky:{t:number;rain:boolean;text:string}):LucideIcon=>sky.rain?CloudRain:/nắng/.test(sky.text)?Sun:/râm|mát/.test(sky.text)?CloudSun:sky.t<22?Cloud:Sun;
export const SkyMark=({sky,size=17}:{sky:{t:number;rain:boolean;text:string};size?:number})=>createElement(skyIcon(sky),{size,strokeWidth:2.2,'aria-hidden':true});
const WEATHER:Record<ClothingWeather,[string,LucideIcon]>={'Chưa chọn':['Chưa rõ',CircleHelp],'Nóng':['Trời nóng',Sun],'Có thể mưa':['Có thể mưa',CloudRain],'Phòng máy lạnh':['Máy lạnh',AirVent],'Se lạnh':['Se lạnh',Wind]};
const mark=(Icon:LucideIcon)=><Icon size={19} strokeWidth={2.1}/>;

export const occasionChoices=(all=''):ClothingChoice[]=>[...(all?[{id:'Tất cả',title:all}]:[]),...CLOTHING_OCCASIONS.map(({id})=>({id,title:id,mark:mark(OCCASION_ICONS[id])}))];
/** Việc của một ngày Tết, thêm đi lễ chùa. */
export const tetChoices=():ClothingChoice[]=>[...TET_EVENTS,...CLOTHING_EVENTS.filter(event=>event.id==='le-chua')].map(({id,title})=>({id,title,mark:mark(EVENT_ICONS[id])}));
/** Buổi thường ngày, rồi tới những dịp cần để ý hơn; chọn dịp nào thì cả trang ghép theo dịp đó. Từ 28 Chạp tới mùng 5 thì việc ngày Tết đứng trước. */
export const whenChoices=(tet=false):ClothingChoice[]=>[...(tet?tetChoices():[]),...occasionChoices().map(choice=>tet?{...choice,section:'Buổi thường ngày'}:choice),...CLOTHING_EVENTS.filter(event=>!tet||!['le-chua','tet'].includes(event.id)).map(({id,title})=>({id,title,section:'Dịp cần để ý hơn',mark:mark(EVENT_ICONS[id])}))];
/** Có dự báo thì mục đầu là “Theo dự báo”; chưa có thì mục đầu là “Chưa rõ”. */
export const weatherChoices=(forecast=false):ClothingChoice[]=>[...(forecast?[{id:'auto',title:'Theo dự báo',mark:mark(CloudSun)}]:[]),...(['Chưa chọn','Nóng','Có thể mưa','Phòng máy lạnh','Se lạnh'] as ClothingWeather[]).slice(forecast?1:0).map(id=>({id,title:WEATHER[id][0],mark:mark(WEATHER[id][1])}))];
export const cityChoices:ClothingChoice[]=Object.entries(WEATHER_CITIES).map(([id,{name}])=>({id,title:name}));
/** Mỗi gu đi kèm đúng món nổi nhất của một bộ trong gu đó, nhìn là hiểu Preppy hay Utility nghĩa là gì. Gu đang được mặc đứng trước, gu quen thuộc đứng sau. */
export const styleChoices=(all:string,looks:ClothingLook[],catalog:ClothingPiece[]):ClothingChoice[]=>{
 const who=looks[0]?.who||'nu',used=new Set(looks.map(look=>look.style)),{douyin,kpop,other}=trendParts(who) as {douyin:ClothingTrend|null;kpop:ClothingTrend[];other:ClothingTrend[]},hot=[...(douyin?[douyin]:[]),...kpop,...other].map(trend=>trend.style).filter(style=>used.has(style));
 return [{id:'Tất cả',title:all},...[...hot,...[...used].filter(style=>!hot.includes(style))].map(style=>{
  const trend=trendOfStyle(style,who) as ClothingTrend|null,pieces=effectiveClothing(looks.find(look=>look.style===style)!.selection,catalog) as ClothingPiece[],piece=trend&&catalog.find(item=>item.id===trend.mark[who])||pieces.find(item=>item.slot==='layer')||pieces.find(item=>item.slot==='top');
  return {id:style,title:style,section:trend?.part?'Douyin và K-pop':trend?'Gu khác đang hot':'Quen thuộc',mark:piece?<GarmentPhoto piece={piece} eager/>:undefined};})];
};

/** Khoảng từ viên tới bảng (vừa đúng chiều cao mũi tên) và khoảng tối thiểu từ mũi tên tới góc bo của bảng. */
const GAP=12,CORNER=36;
const useMeasure=typeof window==='undefined'?useEffect:useLayoutEffect;

function PickPanel({label,value,choices:all,groups,tone,columns,from,host,byKeys,onPick,onClose}:{label:string;value:string;choices:ClothingChoice[];groups?:ClothingChoiceGroup[];tone:string;columns:boolean;from:HTMLElement;host:HTMLElement;byKeys:boolean;onPick:(value:string)=>void;onClose:()=>void}){
 const [group,setGroup]=useState(all.find(choice=>choice.id===value)?.group||groups?.[0]?.id||''),choices=groups?all.filter(choice=>choice.group===group):all;
 const panel=useRef<HTMLDivElement>(null),cover=useRef<HTMLSpanElement>(null),moved=useRef<{scroller:Element;top:number;to:number}|null>(null),marked=columns||choices.some(choice=>choice.mark),beside=from.matches('.is-small,.is-text,.is-face,.is-row')||!!from.closest('.cl-front');
 useSystemBack(panel,onClose);
 // Mũi tên chỉ đúng giữa viên vừa chạm. Bảng của câu (Vali, Hẹn màu) luôn thẳng mép trái trang, bảng của ô lọc và của bìa “Lựa chọn” thẳng mép với viên;
 // chỉ dời sang phải khi viên nằm quá góc bảng. Dưới không đủ chỗ (sát thanh đáy) thì mở lên trên.
 useMeasure(()=>{const place=()=>{
   const box=panel.current;if(!box)return;
   const page=host.getBoundingClientRect(),pill=(from.firstElementChild||from).getBoundingClientRect(),scale=page.width/host.offsetWidth||1,scroller=from.closest('.mini-app-scroll'),view=scroller?.getBoundingClientRect();
   const x=(pill.left+pill.width/2-page.left)/scale,top=(pill.top-page.top)/scale,bottom=(pill.bottom-page.top)/scale,width=box.offsetWidth,height=box.offsetHeight,edge=beside?(pill.left-page.left)/scale-4:12,left=Math.max(12,Math.min(Math.max(edge,x-width+CORNER),host.offsetWidth-width-12));
   const floor=view?(view.bottom-page.top)/scale-104:Infinity,roof=view?(view.top-page.top)/scale+118:0,up=bottom+height+GAP+8>floor&&top-height-GAP-8>=roof;
   box.toggleAttribute('data-up',up);box.style.left=left+'px';box.style.top=(up?top-height-GAP:bottom+GAP)+'px';box.style.setProperty('--notch',(x-left).toFixed(1)+'px');
   // Câu có nhiều dòng: che phần chữ và viên của dòng dưới ló ra quanh mũi tên và góc bo của bảng.
   if(cover.current)Object.assign(cover.current.style,{display:up?'none':'',left:left+'px',top:bottom+1+'px',width:width+'px',height:GAP+20+'px'});
   const short=up?0:(bottom+height+GAP+8-floor)*scale;if(short>0&&scroller){if(from.closest('.cl-front'))moved.current={scroller,top:moved.current?.top??scroller.scrollTop,to:scroller.scrollTop+short};scroller.scrollBy({top:short,behavior:'smooth'});}
  };
  place();window.addEventListener('resize',place);return ()=>window.removeEventListener('resize',place);
 },[from,host,beside,group]);
 // Trên bìa “Lựa chọn”, trang vừa nhích lên cho đủ chỗ thì đóng bảng xong lại về chỗ cũ, để thấy trọn người mẫu vừa thay đồ. Người dùng đã tự cuộn đi chỗ khác thì thôi.
 useEffect(()=>()=>{const back=moved.current;if(back&&back.scroller.scrollTop>=back.top&&back.scroller.scrollTop<=back.to+8)back.scroller.scrollTo({top:back.top,behavior:'smooth'});},[]);
 // Mở bằng bàn phím thì đứng sẵn ở mục đang chọn; mở bằng ngón tay thì chỉ chuyển tiêu điểm vào bảng, không vẽ viền.
 useEffect(()=>{const box=panel.current;(byKeys&&box?.querySelector<HTMLElement>('[aria-selected="true"]')||box)?.focus({preventScroll:true});},[byKeys]);
 useEffect(()=>{const outside=(event:Event)=>{if(!host.contains(event.target as Node))onClose();};document.addEventListener('pointerdown',outside);return ()=>document.removeEventListener('pointerdown',outside);});
 const keys=(event:ReactKeyboardEvent<HTMLDivElement>)=>{
  if(event.key==='Escape'||event.key==='Tab'){event.preventDefault();event.stopPropagation();onClose();return;}
  const step=({ArrowDown:1,ArrowRight:1,ArrowUp:-1,ArrowLeft:-1} as Record<string,number>)[event.key],edge=event.key==='Home'?0:event.key==='End'?choices.length-1:-1;if(!step&&edge<0)return;
  event.preventDefault();const items=[...event.currentTarget.querySelectorAll<HTMLElement>('[role="option"]')],here=items.indexOf(document.activeElement as HTMLElement),at=here<0?choices.findIndex(choice=>choice.id===value)-(step||0):here;items[edge>=0?edge:(at+step+items.length)%items.length]?.focus();
 };
 return <div className="cl-pick-layer"><button type="button" className="cl-pick-veil" tabIndex={-1} aria-label="Đóng bảng chọn" onClick={onClose}/>{!beside&&<span ref={cover} className="cl-pick-cover" aria-hidden="true"/>}
  <div ref={panel} className="cl-pick" role="dialog" aria-modal="true" tabIndex={-1} aria-label={label} data-tone={tone} onKeyDown={keys}><svg className="cl-pick-tip" viewBox="0 0 34 13" width="34" height="13" aria-hidden="true"><path d="M0 12C3.6 12 5.6 11.2 7.4 9.3L14.6 1.4C15.9 0 18.1 0 19.4 1.4L26.6 9.3C28.4 11.2 30.4 12 34 12V13H0Z"/><path d="M0 11.75C3.6 11.75 5.6 10.95 7.4 9.05L14.6 1.15C15.9 -.25 18.1 -.25 19.4 1.15L26.6 9.05C28.4 10.95 30.4 11.75 34 11.75"/></svg>{groups&&<nav aria-label="Nhóm đồ">{groups.map(item=><button type="button" key={item.id} aria-pressed={item.id===group} onClick={()=>setGroup(item.id)}>{item.title}</button>)}</nav>}<div role="listbox" aria-label={label} data-pair={groups?true:undefined} data-grid={marked&&!groups?choices.some(choice=>choice.section)?0:choices.length%3:undefined}>{choices.map((choice,index)=><Fragment key={choice.id}>{choice.section&&choice.section!==choices[index-1]?.section&&<p role="presentation">{choice.section}</p>}<button type="button" role="option" aria-selected={choice.id===value} tabIndex={choice.id===value?0:-1} onClick={()=>onPick(choice.id)}>{choice.mark?<i aria-hidden="true">{choice.mark}</i>:null}<span>{choice.title}</span>{choice.note&&<small>{choice.note}</small>}{!marked&&!choice.note&&choice.id===value&&<Check size={18} strokeWidth={2.7} aria-hidden="true"/>}</button></Fragment>)}</div></div></div>;
}

/** Ô chọn của trang Mặc gì: một viên màu, chạm vào thì mở bảng chọn nhỏ ngay bên dưới, chọn xong bảng tự đóng. */
export function ClothingPick({label,value,choices,groups,say,tone,small=false,text=false,columns=false,face,lead='',mark:badge,onChange}:{label:string;value:string;choices:ClothingChoice[];/** Nhiều lựa chọn thì chia nhóm: hàng nhóm ở trên, mỗi lần chỉ bày một nhóm. */groups?:ClothingChoiceGroup[];say:string;tone:string;small?:boolean;/** Ô chọn là cả một hàng trong thẻ: tên hàng bên trái, giá trị bên phải. */lead?:string;mark?:ReactNode;/** Ô chọn nằm lẫn trong dòng chữ nhỏ, không có viên màu. */text?:boolean;columns?:boolean;/** Mặt ô chọn thay cho chữ và mũi tên, ví dụ một chấm màu. */face?:ReactNode;onChange:(value:string)=>void}){
 const [open,setOpen]=useState<{host:HTMLElement;from:HTMLElement;byKeys:boolean}|null>(null),[quiet,setQuiet]=useState(false);
 const close=()=>{open?.from.focus({preventScroll:true});setOpen(null);};
 const toggle=(from:HTMLElement,byKeys:boolean)=>{const host=from.closest<HTMLElement>('.clothing-os');setQuiet(!byKeys);setOpen(open||!host?null:{host,from,byKeys});};
 return <><button type="button" className={'cl-blank'+(lead?' is-row':small?' is-small':text?' is-text':face?' is-face':'')} data-tone={tone} data-quiet={quiet||undefined} aria-haspopup="listbox" aria-expanded={!!open} aria-label={label+': '+say} onBlur={()=>{if(!open)setQuiet(false);}} onClick={event=>toggle(event.currentTarget,event.detail===0)}><span>{face||<>{badge}{say}<ChevronDown size={text?14:lead?18:16} strokeWidth={lead?2.3:2.7} aria-hidden="true"/></>}</span>{lead&&<em aria-hidden="true">{lead}</em>}</button>{open&&createPortal(<PickPanel {...{label,value,choices,groups,columns}} host={open.host} from={open.from} byKeys={open.byKeys} tone={small||text||face||lead?'sun':tone} onPick={next=>{close();if(next!==value)onChange(next);}} onClose={close}/>,open.host)}</>;
}
