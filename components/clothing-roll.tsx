'use client';
import {useEffect,useRef,useState,type CSSProperties} from 'react';
import {Camera,Check} from 'lucide-react';
import {CLOTHING_SLOTS,type ClothingPiece,type ClothingSlot,type ClothingWearer} from '../content/clothing-catalog';
import {garmentFamily} from '../lib/clothing-fit.mjs';
import {nextBestSlot} from '../lib/clothing-match.mjs';
import {ROLL_COLOURS,rollColour,rollSummary} from '../lib/clothing-roll.mjs';
import {wearerSlot} from '../lib/clothing-wearer.mjs';
import {wearerExtras} from '../lib/clothing-extras.mjs';
import {ExtraTile} from './clothing-extras';
import {GarmentTile} from './clothing-fit';
import {ClothingPick,type ClothingChoice} from './clothing-pick';
import type {ClothingWardrobe} from './clothing-now';

const TONES=['sun','pink','sky','lime','lilac','peach','mint'] as const;
const dot=(hex:string)=><b className="cl-dot" style={{'--dot':hex} as CSSProperties}/>;
const COLOURS:ClothingChoice[]=ROLL_COLOURS.map(({name,hex}:{name:string;hex:string})=>({id:name,title:name,mark:dot(hex)}));
/** Nửa bên đồ nữ gọi đúng tên nhóm; nhóm nào có món rồi thì đeo số món. */
type RollProps={who:ClothingWearer;slot:ClothingSlot;pieces:ClothingPiece[];wardrobe:ClothingWardrobe;onSlot:(slot:ClothingSlot)=>void;onToggle:(piece:ClothingPiece)=>void;onColour:(piece:ClothingPiece,colour:{name:string;hex:string})=>void;onPhoto:()=>void;/** Phụ kiện: chạm là ghi, chạm lần nữa là bỏ. */onExtra:(id:string,own:boolean)=>void};

/** Bảng món quen thuộc: chạm món giống đồ của mình là ghi vào tủ, chấm màu để đổi đúng màu mình có. */
export function ClothingRoll({who,slot,pieces,wardrobe,onSlot,onToggle,onColour,onPhoto,onExtra}:RollProps){
 const [more,setMore]=useState(false),extras=wearerExtras(who),owned=extras.filter(extra=>wardrobe[extra.id]).length;
 const chips=useRef<HTMLDivElement>(null),mine=(piece:ClothingPiece)=>!!wardrobe[piece.id]||piece.id.startsWith('own-'),shown=pieces.filter(piece=>piece.slot===slot&&piece.kind!=='none');
 useEffect(()=>{const box=chips.current,on=box?.querySelector<HTMLElement>('[aria-pressed="true"]');if(box&&on&&(on.offsetLeft+on.offsetWidth>box.scrollLeft+box.clientWidth-20||on.offsetLeft<box.scrollLeft))box.scrollLeft=on.offsetLeft-16;},[slot,more]);
 return <section className="cl-roll">
  <h2 tabIndex={-1} data-page-title>Bạn có những món nào?</h2><p>Chạm món giống đồ của bạn. Chưa cần chụp ảnh.</p>
  <div className="cl-chips" ref={chips} role="group" aria-label="Nhóm đồ">{CLOTHING_SLOTS.map(item=>{const count=pieces.filter(piece=>piece.slot===item.id&&piece.kind!=='none'&&mine(piece)).length;return <button type="button" key={item.id} aria-pressed={!more&&slot===item.id} aria-label={wearerSlot(item.id,who)+(count?', đã có '+count+' món':'')} onClick={()=>{setMore(false);onSlot(item.id);}}>{wearerSlot(item.id,who)}{count>0&&<b>{count}</b>}</button>;})}<button type="button" aria-pressed={more} aria-label={'Phụ kiện'+(owned?', đã có '+owned+' món':'')} onClick={()=>setMore(true)}>Phụ kiện{owned>0&&<b>{owned}</b>}</button></div>
  {more?<div className="cl-roll-grid">{extras.map((extra,index)=>{const on=!!wardrobe[extra.id];return <div key={extra.id} data-tone={TONES[index%TONES.length]} data-on={on||undefined}><button type="button" aria-pressed={on} aria-label={extra.name} onClick={()=>onExtra(extra.id,!on)}><span><ExtraTile extra={extra} size={1.06}/>{on&&<em aria-hidden="true"><Check size={17} strokeWidth={3}/></em>}</span><strong>{extra.name}</strong></button></div>;})}</div>:
  <div className="cl-roll-grid">{shown.map((piece,index)=>{const on=mine(piece),colour=rollColour(piece.hex);return <div key={piece.id} data-tone={TONES[index%TONES.length]} data-on={on||undefined}>
   <button type="button" aria-pressed={on} aria-label={piece.name+(wardrobe[piece.id]==='laundry'?', đang giặt':'')} onClick={()=>onToggle(piece)}><span><GarmentTile piece={piece}/>{on&&<em aria-hidden="true"><Check size={17} strokeWidth={3}/></em>}</span><strong>{piece.name}</strong></button>
   {on&&!piece.image&&!piece.photo&&garmentFamily(piece)&&<ClothingPick columns label={'Đổi màu '+piece.name.toLowerCase()} value={colour?.name||''} choices={COLOURS} say={colour?.name||piece.color} tone="sun" face={dot(piece.hex)} onChange={name=>onColour(piece,ROLL_COLOURS.find((item:{name:string})=>item.name===name)!)}/>}</div>;})}
   <div data-tone="soft"><button type="button" onClick={onPhoto}><span><Camera size={30} strokeWidth={1.9} aria-hidden="true"/></span><strong>Chụp món khác</strong></button></div></div>}
 </section>;
}

/** Thanh đếm thay cho thanh đáy khi đang điểm danh: số bộ tăng ngay theo từng cái chạm. */
export function ClothingRollBar({who,count,combos,onDone}:{who:ClothingWearer;count:number;combos:{tops:number;dresses:number;bottoms:number;shoes:number;total:number};onDone:()=>void}){
 const {title,hint}=rollSummary({count,combos,best:nextBestSlot(combos),who});
 return <footer className="cl-roll-bar"><p role="status" aria-live="polite"><strong>{title}</strong><small>{hint}</small></p><button type="button" onClick={onDone}>Xong</button></footer>;
}

/** Vừa chọn một bộ mẫu để mặc: những món chưa ghi trong tủ, bạn có món nào giống không. */
export function ClothingSimilar({pieces,picked,when,onToggle,onKeep,onSkip}:{pieces:ClothingPiece[];picked:string[];/** Ngày sẽ mặc: “hôm nay”, “ngày mai”, “thứ Bảy”. */when:string;onToggle:(id:string)=>void;onKeep:()=>void;onSkip:()=>void}){
 return <div className="cl-similar"><p>Bỏ chọn món bạn không có. Món còn lại được ghi vào tủ, lần sau trang ghép từ đồ thật của bạn.</p>
  <div className="cl-roll-grid">{pieces.map((piece,index)=>{const on=picked.includes(piece.id);return <div key={piece.id} data-tone={TONES[index%TONES.length]} data-on={on||undefined}><button type="button" aria-pressed={on} aria-label={piece.name} onClick={()=>onToggle(piece.id)}><span><GarmentTile piece={piece}/>{on&&<em aria-hidden="true"><Check size={17} strokeWidth={3}/></em>}</span><strong>{piece.name}</strong></button></div>;})}</div>
  <button type="button" className="cl-button is-sun" onClick={picked.length?onKeep:onSkip}>{picked.length?'Ghi vào tủ và mặc bộ này':'Chỉ mặc '+when}</button>{picked.length>0&&<button type="button" className="cl-button is-soft" onClick={onSkip}>{'Chỉ mặc '+when}</button>}
 </div>;
}
