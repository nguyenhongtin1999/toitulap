'use client';
import {useEffect,useRef,useState,type CSSProperties,type ReactNode} from 'react';
import {Bookmark,Check,ChevronRight,Shirt,SlidersHorizontal} from 'lucide-react';
import {type ClothingPalette,type ClothingWearer,type ClothingLook,type ClothingOccasion,type ClothingPiece,type ClothingSelection} from '../content/clothing-catalog';
import type {ClothingBoard,ClothingOutfit,ClothingWeather} from '../lib/clothing-types';
import {clockText} from '../lib/clothing-day.mjs';
import {clothingOccasionMinute} from '../lib/clothing-day-station.mjs';
import {clothingToneBands} from '../lib/clothing-fit.mjs';
import {GarmentPhoto,OutfitFit,outfitTitle} from './clothing-fit';
import {outfitLabel,type ClothingWardrobe} from './clothing-now';
import {ClothingPick,cityChoices,occasionChoices,weatherChoices,type ClothingChoice} from './clothing-pick';
import type {ClothingSky} from './use-clothing-day';

const SKY:Record<ClothingWeather,string>={'Chưa chọn':'chưa rõ thời tiết','Nóng':'trời nóng','Có thể mưa':'trời có thể mưa','Phòng máy lạnh':'ngồi phòng máy lạnh','Se lạnh':'trời se lạnh'};
const TONES=['sky','sun','pink','lime','lilac','peach'] as const;

type SentenceProps={target:'today'|'tomorrow';occasion:ClothingOccasion;/** Trời người dùng tự chọn cho ngày này; rỗng là đi theo dự báo. */weather:ClothingWeather|'';sky:ClothingSky|null;cityId:string;style:string;styles:ClothingChoice[];
 onTarget:(target:'today'|'tomorrow')=>void;onOccasion:(value:ClothingOccasion)=>void;onWeather:(value:ClothingWeather|'')=>void;onCity:(id:string)=>void;onStyle:(value:string)=>void};
/** Câu có ba chỗ trống: đi đâu, trời thế nào, thích kiểu gì. Trang điền sẵn theo dự báo và thói quen, chạm chỗ nào sửa chỗ đó.
 * Đầu trang chính và trang Đi đâu dùng chung một câu này. */
export function ClothingSentence({target,occasion,weather,sky,cityId,style,styles,onTarget,onOccasion,onWeather,onCity,onStyle}:SentenceProps){
 const auto=!weather&&!!sky,say=auto?sky.text:SKY[weather||'Chưa chọn'],tomorrow=target==='tomorrow';
 return <section className="cl-stage cl-say" data-long={say.length>13||undefined} aria-label="Đi đâu"><h2>{tomorrow?'Ngày mai':'Hôm nay'} <span className="cl-hold"><ClothingPick label="Chọn dịp mặc" value={occasion} choices={occasionChoices()} say={occasion.toLowerCase()} tone="sun" onChange={value=>onOccasion(value as ClothingOccasion)}/>,</span> <span className="cl-hold"><ClothingPick label="Chọn điều kiện nơi đến" value={auto?'auto':weather||'Chưa chọn'} choices={weatherChoices(!!sky)} say={say} tone="peach" onChange={value=>onWeather(value==='auto'?'':value as ClothingWeather)}/>,</span> <span className="cl-phrase">thích mặc kiểu <ClothingPick label="Chọn gu" value={style} choices={styles} say={style==='Tất cả'?'nào cũng được':style.toLowerCase()} tone="sky" onChange={onStyle}/></span></h2>
  <div className="cl-say-note"><p>{auto?<>Trời <ClothingPick text columns label="Đổi thành phố xem thời tiết" value={cityId} choices={cityChoices} say={sky.city} tone="sun" onChange={onCity}/>, {tomorrow?'dự báo ngày mai':'cập nhật '+clockText(sky.at)}</>:weather?tomorrow?'Trời do bạn chọn cho ngày mai.':'Trời do bạn chọn cho hôm nay.':'Chưa có dự báo, chạm để tự chọn trời.'}</p><button type="button" className="cl-text" onClick={()=>onTarget(tomorrow?'today':'tomorrow')}>{tomorrow?'Xem hôm nay':'Xem ngày mai'}</button></div></section>;
}

export function ClothingAsk({occasion,exact,near,boards,catalog,items,checked,target,isWorn,isSaved,sentence,onAnyStyle,onOpen,onWear,onTune,onSave,onBoard,onCheck,onPrepare,onGuide}:{occasion:ClothingOccasion;exact:ClothingOutfit[];near:ClothingOutfit[];boards:ClothingBoard[];catalog:ClothingPiece[];items:string[];checked:string[];target:'today'|'tomorrow';sentence:ReactNode;isWorn:(selection:ClothingSelection)=>boolean;isSaved:(outfit:ClothingOutfit)=>boolean;
 onAnyStyle:()=>void;onOpen:(outfit:ClothingOutfit)=>void;onWear:(title:string,selection:ClothingSelection)=>void;onTune:(title:string,selection:ClothingSelection)=>void;onSave:(outfit:ClothingOutfit)=>void;onBoard:(board:ClothingBoard)=>void;onCheck:(item:string)=>void;onPrepare:()=>void;onGuide:(id:string)=>void}){
 const list=exact.map(item=>item.key).join('|'),rail=useRef<HTMLDivElement>(null),[view,setView]=useState({list,at:0}),index=view.list===list?Math.min(view.at,Math.max(0,exact.length-1)):0,answer=exact[index],minute=clothingOccasionMinute(occasion),saved=boards.filter(board=>board.occasion===occasion),worn=!!answer&&isWorn(answer.selection),kept=!!answer&&isSaved(answer);
 const measure=()=>{const box=rail.current;if(!box)return;const first=box.children[0] as HTMLElement|undefined,second=box.children[1] as HTMLElement|undefined;if(!first)return;const step=second?second.offsetLeft-first.offsetLeft:first.offsetWidth;setView({list,at:Math.max(0,Math.min(exact.length-1,Math.round(box.scrollLeft/step)))});};
 return <div className="cl-ask">
  {sentence}
  <div className="cl-line"><h2>{exact.length?exact.length+' bộ hợp với câu này':'Chưa có bộ khớp cả câu'}</h2>{exact.length>1&&<span>{index+1} trên {exact.length}</span>}</div>
  {exact.length?<>{/* Câu đổi thì danh sách đổi theo: hàng thẻ dựng lại từ bộ đầu tiên. */}<div className="cl-answers" key={list} ref={rail} onScroll={measure}>{exact.map((item,order)=><button type="button" key={item.key} data-tone={TONES[order%TONES.length]} data-on={order===index||undefined} aria-label={'Xem outfit '+item.title} onClick={()=>onOpen(item)}><OutfitFit selection={item.selection} catalog={catalog} label={item.look.alt} eager={order===0}/><strong>{outfitTitle(item.title)}</strong><span>{(item.reasons.find(reason=>reason.icon==='warn')||item.reasons.at(-1))?.text}</span><small>{outfitLabel(item)}{item.laundry.length?', có món đang giặt':''}</small></button>)}</div>
  {answer&&<div className="cl-bar"><button type="button" className="cl-button is-sun" data-done={worn||undefined} onClick={()=>onWear(answer.title,answer.selection)}>{worn&&<Check size={19} strokeWidth={2.6}/>}{target==='tomorrow'?'Mai mặc bộ này':worn?'Hôm nay mặc bộ này':'Mặc bộ này'}</button><button type="button" className="cl-round" aria-label={'Chỉnh '+answer.title+' trong Phối đồ'} onClick={()=>onTune(answer.title,answer.selection)}><SlidersHorizontal size={21} strokeWidth={2.1}/></button><button type="button" className="cl-round" aria-label={(kept?'Bỏ lưu':'Lưu')+' bộ '+answer.title} aria-pressed={kept} onClick={()=>onSave(answer)}><Bookmark size={21} strokeWidth={2.1} fill={kept?'currentColor':'none'}/></button></div>}</>:<div className="cl-blank-state"><Shirt size={26} strokeWidth={1.8}/><p>Thử đổi một trong ba chỗ trống, hoặc xem những bộ gần hợp bên dưới.</p><button type="button" className="cl-button is-sun" onClick={onAnyStyle}>Kiểu nào cũng được</button></div>}
  {near.length>0&&<><div className="cl-line"><h2>Gần hợp</h2></div><div className="cl-rows">{near.map((item,order)=><button type="button" key={item.key} aria-label={'Xem outfit '+item.title} onClick={()=>onOpen(item)}><span className="cl-tile is-doll" data-tone={TONES[(order+2)%TONES.length]}><OutfitFit selection={item.selection} catalog={catalog} bag={false} label={item.look.alt}/></span><span><strong>{outfitTitle(item.title)}</strong><small>{item.reasons.find(reason=>reason.icon==='warn')?.text||outfitLabel(item)}</small></span><ChevronRight size={20} strokeWidth={2.1}/></button>)}</div></>}
  {saved.length>0&&<><div className="cl-line"><h2>Bạn đã lưu cho buổi này</h2></div><div className="cl-shelf">{saved.map((board,order)=><button type="button" key={board.id} data-tone={TONES[order%TONES.length]} aria-label={'Mở bản phối '+board.name} onClick={()=>onBoard(board)}><OutfitFit selection={board.selection} catalog={catalog} bag={false}/><strong>{outfitTitle(board.name)}</strong></button>)}</div></>}
  <div className="cl-line"><h2>Trước khi {occasion.toLowerCase()}</h2></div>
  <section className="cl-checks">{items.map(item=><label key={item}><input type="checkbox" checked={checked.includes(item)} onChange={()=>onCheck(item)}/><span>{item}</span></label>)}{minute&&<button type="button" onClick={()=>onGuide(minute.guide)}><span>{minute.title.replace(/\.$/,'')}<small>Cẩm nang, đọc một phút</small></span><ChevronRight size={19} strokeWidth={2.1}/></button>}<button type="button" onClick={onPrepare}><span>Kiểm tra cả bộ trước cửa</span><ChevronRight size={19} strokeWidth={2.1}/></button></section>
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
