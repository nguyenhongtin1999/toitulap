'use client';
import {useEffect,useRef,useState,type CSSProperties} from 'react';
import {Bookmark,Check,ChevronDown,ChevronRight,Shirt,SlidersHorizontal} from 'lucide-react';
import {CLOTHING_OCCASIONS,type ClothingPalette,type ClothingWearer,type ClothingLook,type ClothingOccasion,type ClothingPiece,type ClothingSelection} from '../content/clothing-catalog';
import type {ClothingBoard,ClothingWeather} from '../lib/clothing-types';
import {CLOTHING_WEATHER} from '../lib/clothing-records.mjs';
import {clothingOccasionMinute} from '../lib/clothing-day-station.mjs';
import {clothingToneBands} from '../lib/clothing-fit.mjs';
import {GarmentPhoto,OutfitFit,outfitTitle} from './clothing-fit';
import type {ClothingWardrobe} from './clothing-now';

export type ClothingAnswer={look:ClothingLook;reason:string;available:number;total:number;laundry:string[]};
const SKY:Record<ClothingWeather,string>={'Chưa chọn':'chưa rõ thời tiết','Nóng':'trời nóng','Có thể mưa':'trời có thể mưa','Phòng máy lạnh':'ngồi phòng máy lạnh','Se lạnh':'trời se lạnh'};
const SKY_SHORT:Partial<Record<ClothingWeather,string>>={'Có thể mưa':'có thể mưa','Phòng máy lạnh':'phòng máy lạnh'};
const TONES=['sky','sun','pink','lime','lilac','peach'] as const;

/** Chỗ trống trong câu: nhìn là một viên màu, chạm vào mở đúng bảng chọn của máy. */
function Blank({value,label,options,say,tone,onChange}:{value:string;label:string;options:readonly string[];say:(value:string)=>string;tone:string;onChange:(value:string)=>void}){
 return <span className="cl-blank" data-tone={tone}><span aria-hidden="true">{say(value)}<ChevronDown size={20} strokeWidth={2.6}/></span><select aria-label={label} value={value} onChange={event=>onChange(event.target.value)}>{options.map(option=><option key={option} value={option}>{say(option).replace(/^./,letter=>letter.toUpperCase())}</option>)}</select></span>;
}

/** Câu có ba chỗ trống: đi đâu, trời thế nào, thích kiểu gì. Trang chính dùng câu ngắn, trang Đi đâu dùng câu đủ. */
export function ClothingSentence({short=false,occasion,weather,style,styles,onOccasion,onWeather,onStyle}:{short?:boolean;occasion:ClothingOccasion;weather:ClothingWeather;style:string;styles:string[];onOccasion:(value:ClothingOccasion)=>void;onWeather:(value:ClothingWeather)=>void;onStyle:(value:string)=>void}){
 const words=<>{!short&&'Hôm nay '}<span className="cl-hold"><Blank value={occasion} label="Chọn dịp mặc" options={CLOTHING_OCCASIONS.map(item=>item.id)} say={value=>short?value:value.toLowerCase()} tone="sun" onChange={value=>onOccasion(value as ClothingOccasion)}/>{!short&&','}</span> <span className="cl-hold"><Blank value={weather} label="Chọn điều kiện nơi đến" options={CLOTHING_WEATHER} say={value=>short&&SKY_SHORT[value as ClothingWeather]||SKY[value as ClothingWeather]} tone="peach" onChange={value=>onWeather(value as ClothingWeather)}/>{!short&&','}</span> thích mặc kiểu <Blank value={style} label="Chọn gu" options={['Tất cả',...styles]} say={value=>value==='Tất cả'?'nào cũng được':value.toLowerCase()} tone="sky" onChange={onStyle}/></>;
 return short?<p className="cl-tell">{words}</p>:<h2>{words}</h2>;
}

export function ClothingAsk({occasion,weather,style,styles,exact,near,boards,catalog,wardrobe,pins,items,checked,isWorn,onOccasion,onWeather,onStyle,onOpen,onWear,onTune,onPin,onBoard,onCheck,onPrepare,onGuide}:{occasion:ClothingOccasion;weather:ClothingWeather;style:string;styles:string[];exact:ClothingAnswer[];near:ClothingAnswer[];boards:ClothingBoard[];catalog:ClothingPiece[];wardrobe:ClothingWardrobe;pins:string[];items:string[];checked:string[];isWorn:(selection:ClothingSelection)=>boolean;
 onOccasion:(value:ClothingOccasion)=>void;onWeather:(value:ClothingWeather)=>void;onStyle:(value:string)=>void;onOpen:(look:ClothingLook)=>void;onWear:(title:string,selection:ClothingSelection)=>void;onTune:(title:string,selection:ClothingSelection)=>void;onPin:(id:string)=>void;onBoard:(board:ClothingBoard)=>void;onCheck:(item:string)=>void;onPrepare:()=>void;onGuide:(id:string)=>void}){
 const rail=useRef<HTMLDivElement>(null),[at,setAt]=useState(0),index=Math.min(at,Math.max(0,exact.length-1)),answer=exact[index],minute=clothingOccasionMinute(occasion),saved=boards.filter(board=>board.occasion===occasion),worn=!!answer&&isWorn(answer.look.selection);
 const measure=()=>{const box=rail.current;if(!box)return;const first=box.children[0] as HTMLElement|undefined,second=box.children[1] as HTMLElement|undefined;if(!first)return;const step=second?second.offsetLeft-first.offsetLeft:first.offsetWidth;setAt(Math.max(0,Math.min(exact.length-1,Math.round(box.scrollLeft/step))));};
 const reset=()=>{setAt(0);rail.current?.scrollTo({left:0});};
 return <div className="cl-ask">
  <section className="cl-stage cl-say"><ClothingSentence {...{occasion,weather,style,styles}} onOccasion={value=>{reset();onOccasion(value);}} onWeather={value=>{reset();onWeather(value);}} onStyle={value=>{reset();onStyle(value);}}/><p>Thời tiết do bạn chọn, không phải dự báo.</p></section>
  <div className="cl-line"><h2>{exact.length?exact.length+' bộ hợp với câu này':'Chưa có bộ khớp cả câu'}</h2>{exact.length>1&&<span>{index+1} trên {exact.length}</span>}</div>
  {exact.length?<><div className="cl-answers" ref={rail} onScroll={measure}>{exact.map((item,order)=><button type="button" key={item.look.id} data-tone={TONES[order%TONES.length]} data-on={order===index||undefined} aria-label={'Xem outfit '+item.look.title} onClick={()=>onOpen(item.look)}><OutfitFit selection={item.look.selection} catalog={catalog} label={item.look.alt} eager={order===0}/><strong>{outfitTitle(item.look.title)}</strong><span>{item.reason}</span>{Object.keys(wardrobe).length>0&&<small>{item.available} trên {item.total} món sẵn sàng{item.laundry.length?', có món đang giặt':''}</small>}</button>)}</div>
  {answer&&<div className="cl-bar"><button type="button" className="cl-button is-sun" data-done={worn||undefined} onClick={()=>onWear(answer.look.title,answer.look.selection)}>{worn&&<Check size={19} strokeWidth={2.6}/>}{worn?'Hôm nay mặc bộ này':'Mặc bộ này'}</button><button type="button" className="cl-round" aria-label={'Chỉnh '+answer.look.title+' trong Phối đồ'} onClick={()=>onTune(answer.look.title,answer.look.selection)}><SlidersHorizontal size={21} strokeWidth={2.1}/></button><button type="button" className="cl-round" aria-label={(pins.includes(answer.look.id)?'Bỏ ghim':'Ghim')+' outfit '+answer.look.title} aria-pressed={pins.includes(answer.look.id)} onClick={()=>onPin(answer.look.id)}><Bookmark size={21} strokeWidth={2.1} fill={pins.includes(answer.look.id)?'currentColor':'none'}/></button></div>}</>:<div className="cl-blank-state"><Shirt size={26} strokeWidth={1.8}/><p>Thử đổi một trong ba chỗ trống, hoặc xem những bộ gần hợp bên dưới.</p><button type="button" className="cl-button is-sun" onClick={()=>{reset();onStyle('Tất cả');}}>Kiểu nào cũng được</button></div>}
  {near.length>0&&<><div className="cl-line"><h2>Gần hợp</h2></div><div className="cl-rows">{near.map((item,order)=><button type="button" key={item.look.id} aria-label={'Xem outfit '+item.look.title} onClick={()=>onOpen(item.look)}><span className="cl-tile is-doll" data-tone={TONES[(order+2)%TONES.length]}><OutfitFit selection={item.look.selection} catalog={catalog} bag={false} label={item.look.alt}/></span><span><strong>{outfitTitle(item.look.title)}</strong><small>Đúng buổi, kiểu {item.look.style.toLowerCase()}</small></span><ChevronRight size={20} strokeWidth={2.1}/></button>)}</div></>}
  {saved.length>0&&<><div className="cl-line"><h2>Bạn đã lưu cho buổi này</h2></div><div className="cl-shelf">{saved.map((board,order)=><button type="button" key={board.id} data-tone={TONES[order%TONES.length]} aria-label={'Mở bản phối '+board.name} onClick={()=>onBoard(board)}><OutfitFit selection={board.selection} catalog={catalog} bag={false}/><strong>{outfitTitle(board.name)}</strong></button>)}</div></>}
  <div className="cl-line"><h2>Trước khi {occasion.toLowerCase()}</h2></div>
  <section className="cl-checks">{items.map(item=><label key={item}><input type="checkbox" checked={checked.includes(item)} onChange={()=>onCheck(item)}/><span>{item}</span></label>)}{minute&&<button type="button" onClick={()=>onGuide(minute.guide)}><span>{minute.title}</span><ChevronRight size={19} strokeWidth={2.1}/></button>}<button type="button" onClick={onPrepare}><span>Kiểm tra cả bộ trước cửa</span><ChevronRight size={19} strokeWidth={2.1}/></button></section>
 </div>;
}

type ClothingBand={label:string;hex:string;ink:string;night:string;nightInk:string;piece:ClothingPiece|null};
const paint=(band:ClothingBand)=>({'--band':band.hex,'--band-ink':band.ink,'--band-night':band.night,'--band-night-ink':band.nightInk}) as CSSProperties;
export function ClothingTones({who,palettes,selectedId,looks,catalog,wardrobe,onSelect,onLook,onUse,onCloset}:{who:ClothingWearer;palettes:ClothingPalette[];selectedId:string;looks:ClothingLook[];catalog:ClothingPiece[];wardrobe:ClothingWardrobe;onSelect:(id:string)=>void;onLook:(look:ClothingLook)=>void;onUse:(piece:ClothingPiece)=>void;onCloset:(piece:ClothingPiece)=>void}){
 const palette=palettes.find(item=>item.id===selectedId)||palettes[0],bands=clothingToneBands(palette,catalog,wardrobe,who) as ClothingBand[],[open,setOpen]=useState('');
 const list=useRef<HTMLDivElement>(null);
 useEffect(()=>{const box=list.current,on=box?.querySelector<HTMLElement>('[aria-pressed="true"]');if(box&&on)box.scrollLeft=on.offsetLeft-16;},[]);
 const matching=looks.filter(look=>palette.looks.includes(look.id)),head=bands[0];
 return <div className="cl-tones">
  <section className="cl-stage cl-bands" style={paint(head)}><h2>{palette.title.replaceAll(' · ',', ')}</h2><p>{palette.note}</p>
   <div>{bands.map((band,index)=><div key={band.hex+index} className="cl-band" data-side={index%2?'left':'right'} data-open={open===band.hex||undefined} data-tall={band.piece&&(band.piece.slot==='bottom'||band.piece.kind==='dress')||undefined} data-small={band.piece&&(band.piece.slot==='shoes'||band.piece.slot==='bag')||undefined} style={{...paint(band),zIndex:index+1}}><button type="button" aria-expanded={band.piece?open===band.hex:undefined} disabled={!band.piece} aria-label={band.label+(band.piece?': '+band.piece.name:'')} onClick={()=>setOpen(open===band.hex?'':band.hex)}><span><strong>{band.label}</strong><small>{band.piece?band.piece.name:'Chưa có món màu này'}</small></span>{band.piece&&<GarmentPhoto piece={band.piece} eager/>}</button>{band.piece&&open===band.hex&&<div className="cl-band-actions"><button type="button" onClick={()=>onUse(band.piece!)}>Phối với món này</button><button type="button" onClick={()=>onCloset(band.piece!)}>{wardrobe[band.piece.id]==='ready'?'Đang sẵn sàng':wardrobe[band.piece.id]==='laundry'?'Đang giặt':'Xem trong tủ'}</button></div>}</div>)}</div>
  </section>
  <div className="cl-chips is-colors" ref={list} role="group" aria-label="Chọn bảng màu">{palettes.map(item=><button type="button" key={item.id} aria-pressed={item.id===palette.id} onClick={()=>{setOpen('');onSelect(item.id);}}><span aria-hidden="true">{item.colors.map(([name,hex])=><i key={name} style={{background:hex}}/>)}</span>{item.title.replaceAll(' · ',', ')}</button>)}</div>
  <div className="cl-line"><h2>Ghép từ dải màu này</h2></div>
  <div className="cl-trio" data-count={matching.length}>{matching.map((look,index)=><button type="button" key={look.id} data-tone={TONES[index]} aria-label={'Xem outfit '+look.title} onClick={()=>onLook(look)}><OutfitFit selection={look.selection} catalog={catalog} label={look.alt}/><strong>{outfitTitle(look.title)}</strong><small>{look.style}</small></button>)}</div>
  <p className="cl-note">Màu là gợi ý, không phải luật. Trang chỉ tìm món cùng màu, không tự đổi màu món đồ của bạn.</p>
 </div>;
}
