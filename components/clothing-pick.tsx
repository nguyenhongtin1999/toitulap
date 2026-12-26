'use client';
import {useEffect,useLayoutEffect,useRef,useState,type KeyboardEvent as ReactKeyboardEvent,type ReactNode} from 'react';
import {createPortal} from 'react-dom';
import {AirVent,Briefcase,Check,ChevronDown,CircleHelp,CloudRain,Coffee,GraduationCap,PartyPopper,Sun,TrainFront,TreePalm,Wind,type LucideIcon} from 'lucide-react';
import {CLOTHING_OCCASIONS,type ClothingLook,type ClothingOccasion,type ClothingPiece} from '../content/clothing-catalog';
import type {ClothingWeather} from '../lib/clothing-types';
import {effectiveClothing} from '../lib/clothing-os.mjs';
import {GarmentPhoto} from './clothing-fit';
import {useSystemBack} from './use-system-back';

export type ClothingChoice={id:string;title:string;mark?:ReactNode};
export const OCCASION_ICONS:Record<ClothingOccasion,LucideIcon>={'Đi học':GraduationCap,'Đi làm':Briefcase,'Đi chơi':TreePalm,'Hẹn gặp':Coffee,'Dự tiệc':PartyPopper,'Di chuyển':TrainFront};
const WEATHER:Record<ClothingWeather,[string,LucideIcon]>={'Chưa chọn':['Chưa rõ thời tiết',CircleHelp],'Nóng':['Trời nóng',Sun],'Có thể mưa':['Có thể mưa',CloudRain],'Phòng máy lạnh':['Phòng máy lạnh',AirVent],'Se lạnh':['Se lạnh',Wind]};
/** Lựa chọn “không kén”: khi số ô bị lẻ thì ô này nằm trọn một hàng. */
const ANY=['Tất cả','Chưa chọn'];
const mark=(Icon:LucideIcon)=><Icon size={19} strokeWidth={2.1}/>;

export const occasionChoices=(all=''):ClothingChoice[]=>[...(all?[{id:'Tất cả',title:all}]:[]),...CLOTHING_OCCASIONS.map(({id})=>({id,title:id,mark:mark(OCCASION_ICONS[id])}))];
export const weatherChoices=():ClothingChoice[]=>(['Nóng','Se lạnh','Có thể mưa','Phòng máy lạnh','Chưa chọn'] as ClothingWeather[]).map(id=>({id,title:WEATHER[id][0],mark:mark(WEATHER[id][1])}));
/** Mỗi gu đi kèm đúng món nổi nhất của một bộ trong gu đó, nhìn là hiểu Preppy hay Utility nghĩa là gì. */
export const styleChoices=(all:string,looks:ClothingLook[],catalog:ClothingPiece[]):ClothingChoice[]=>[{id:'Tất cả',title:all},...[...new Set(looks.map(look=>look.style))].map(style=>{
 const pieces=effectiveClothing(looks.find(look=>look.style===style)!.selection,catalog) as ClothingPiece[],piece=pieces.find(item=>item.slot==='layer')||pieces.find(item=>item.slot==='top');
 return {id:style,title:style,mark:piece?<GarmentPhoto piece={piece} eager/>:undefined};})];

const useMeasure=typeof window==='undefined'?useEffect:useLayoutEffect;

function PickPanel({label,value,choices,tone,from,host,byKeys,onPick,onClose}:{label:string;value:string;choices:ClothingChoice[];tone:string;from:HTMLElement;host:HTMLElement;byKeys:boolean;onPick:(value:string)=>void;onClose:()=>void}){
 const panel=useRef<HTMLDivElement>(null),marked=choices.some(choice=>choice.mark);
 useSystemBack(panel,onClose);
 // Bảng đứng dưới ô vừa chạm, mũi nhọn chỉ đúng ô; dưới không đủ chỗ (sát thanh đáy) thì mở lên trên.
 useMeasure(()=>{const place=()=>{
   const box=panel.current;if(!box)return;
   const page=host.getBoundingClientRect(),pill=(from.firstElementChild||from).getBoundingClientRect(),scale=page.width/host.offsetWidth||1,scroller=from.closest('.mini-app-scroll'),view=scroller?.getBoundingClientRect();
   const x=(pill.left+pill.width/2-page.left)/scale,top=(pill.top-page.top)/scale,bottom=(pill.bottom-page.top)/scale,width=box.offsetWidth,height=box.offsetHeight,left=Math.max(12,Math.min(x-width/2,host.offsetWidth-width-12));
   const floor=view?(view.bottom-page.top)/scale-104:Infinity,roof=view?(view.top-page.top)/scale+118:0,up=bottom+height+12>floor&&top-height-12>=roof;
   box.toggleAttribute('data-up',up);box.style.left=left+'px';box.style.top=(up?top-height-8:bottom+8)+'px';box.style.setProperty('--notch',(x-left).toFixed(1)+'px');
   if(!up&&bottom+height+12>floor)scroller?.scrollBy({top:(bottom+height+12-floor)*scale,behavior:'smooth'});
  };
  place();window.addEventListener('resize',place);return ()=>window.removeEventListener('resize',place);
 },[from,host]);
 // Mở bằng bàn phím thì đứng sẵn ở mục đang chọn; mở bằng ngón tay thì chỉ chuyển tiêu điểm vào bảng, không vẽ viền.
 useEffect(()=>{const box=panel.current;(byKeys&&box?.querySelector<HTMLElement>('[aria-selected="true"]')||box)?.focus({preventScroll:true});},[byKeys]);
 useEffect(()=>{const outside=(event:Event)=>{if(!host.contains(event.target as Node))onClose();};document.addEventListener('pointerdown',outside);return ()=>document.removeEventListener('pointerdown',outside);});
 const keys=(event:ReactKeyboardEvent<HTMLDivElement>)=>{
  if(event.key==='Escape'||event.key==='Tab'){event.preventDefault();event.stopPropagation();onClose();return;}
  const step=({ArrowDown:1,ArrowRight:1,ArrowUp:-1,ArrowLeft:-1} as Record<string,number>)[event.key],edge=event.key==='Home'?0:event.key==='End'?choices.length-1:-1;if(!step&&edge<0)return;
  event.preventDefault();const items=[...event.currentTarget.querySelectorAll<HTMLElement>('[role="option"]')],here=items.indexOf(document.activeElement as HTMLElement),at=here<0?choices.findIndex(choice=>choice.id===value)-(step||0):here;items[edge>=0?edge:(at+step+items.length)%items.length]?.focus();
 };
 return <div className="cl-pick-layer"><button type="button" className="cl-pick-veil" tabIndex={-1} aria-label="Đóng bảng chọn" onClick={onClose}/>
  <div ref={panel} className="cl-pick" role="dialog" aria-modal="true" tabIndex={-1} aria-label={label} data-tone={tone} onKeyDown={keys}><div role="listbox" aria-label={label} data-grid={marked?choices.length%3:undefined} data-odd={marked&&choices.length%2===1||undefined}>{choices.map(choice=><button type="button" role="option" key={choice.id} aria-selected={choice.id===value} data-any={ANY.includes(choice.id)||undefined} tabIndex={choice.id===value?0:-1} onClick={()=>onPick(choice.id)}>{choice.mark?<i aria-hidden="true">{choice.mark}</i>:null}<span>{choice.title}</span>{!marked&&choice.id===value&&<Check size={18} strokeWidth={2.7} aria-hidden="true"/>}</button>)}</div></div></div>;
}

/** Ô chọn của trang Mặc gì: một viên màu, chạm vào thì mở bảng chọn nhỏ ngay bên dưới, chọn xong bảng tự đóng. */
export function ClothingPick({label,value,choices,say,tone,small=false,onChange}:{label:string;value:string;choices:ClothingChoice[];say:string;tone:string;small?:boolean;onChange:(value:string)=>void}){
 const [open,setOpen]=useState<{host:HTMLElement;from:HTMLElement;byKeys:boolean}|null>(null),[quiet,setQuiet]=useState(false);
 const close=()=>{open?.from.focus({preventScroll:true});setOpen(null);};
 const toggle=(from:HTMLElement,byKeys:boolean)=>{const host=from.closest<HTMLElement>('.clothing-os');setQuiet(!byKeys);setOpen(open||!host?null:{host,from,byKeys});};
 return <><button type="button" className={'cl-blank'+(small?' is-small':'')} data-tone={tone} data-quiet={quiet||undefined} aria-haspopup="listbox" aria-expanded={!!open} aria-label={label+': '+say} onBlur={()=>{if(!open)setQuiet(false);}} onClick={event=>toggle(event.currentTarget,event.detail===0)}><span>{say}<ChevronDown size={16} strokeWidth={2.7} aria-hidden="true"/></span></button>{open&&createPortal(<PickPanel {...{label,value,choices}} host={open.host} from={open.from} byKeys={open.byKeys} tone={small?'sun':tone} onPick={next=>{close();if(next!==value)onChange(next);}} onClose={close}/>,open.host)}</>;
}
