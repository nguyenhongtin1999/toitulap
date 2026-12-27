'use client';
import {Check,CircleAlert,CloudRain,CloudSun,History,Palette,Sun,WashingMachine,Wind,type LucideIcon} from 'lucide-react';
import type {ClothingOccasion,ClothingPiece} from '../content/clothing-catalog';
import type {ClothingReason} from '../lib/clothing-types';
import {garmentCall} from '../lib/clothing-day.mjs';
import {isAoDai} from '../lib/clothing-kinds.mjs';
import {OCCASION_ICONS} from './clothing-pick';
import type {ClothingWardrobe} from './clothing-now';

// Thẻ trắng ở góc dưới bộ lớn: mỗi lúc chỉ nói một chuyện, đúng chuyện đáng nói nhất lúc đó.
const LOOKS:Record<ClothingReason['icon'],[LucideIcon|null,string]>={rain:[CloudRain,'sky'],hot:[Sun,'sun'],warm:[CloudSun,'sun'],cold:[Wind,'sky'],occasion:[null,'peach'],again:[History,'lime'],colour:[Palette,'pink'],warn:[CircleAlert,'rose']};

/** Vì sao bộ này: tối đa ba lý do ngắn. */
export function ClothingWhy({reasons,occasion,changed}:{reasons:ClothingReason[];occasion:ClothingOccasion;changed:boolean}){
 return <><h3>{changed?'Bộ này thế nào?':'Vì sao bộ này?'}</h3><ul>{reasons.map(({icon,text})=>{const [known,tone]=LOOKS[icon],Icon=known||OCCASION_ICONS[occasion];return <li key={text}><i data-tone={tone} aria-hidden="true"><Icon size={18} strokeWidth={2.1}/></i><span>{text}</span></li>;})}</ul></>;
}

/** Món trong bộ đã chọn còn đang giặt: nói trước, kèm đúng một món thay được. */
export function ClothingFix({piece,other,rest,onSwap,onKeep}:{piece:ClothingPiece;other:ClothingPiece|null;rest:string;onSwap:()=>void;onKeep:()=>void}){
 const call=garmentCall(piece) as string,word=isAoDai(piece)?'áo dài':piece.kind==='dress'?'váy':call.split(' ')[0]==='Chân'?'chân váy':piece.slot==='layer'?'khoác':call.split(' ')[0]==='Sơ'?'áo':call.split(' ')[0].toLowerCase();
 return <><h3>{call} còn đang giặt</h3><p>{other?other.name+(rest?' cũng hợp với '+rest+'.':' cũng hợp với bộ này.'):'Tủ chưa có món nào thay được. Bạn chạm vào món để tự đổi.'}</p><div>{other&&<button type="button" className="cl-button is-ink" onClick={onSwap}>Đổi {word}</button>}<button type="button" className="cl-button is-soft" onClick={onKeep}>{other?'Giữ':'Cứ để vậy'}</button></div></>;
}

/** Mặc xong: món nào cần giặt thì chạm một cái, chạm nhầm thì chạm lại. */
export function ClothingWash({pieces,wardrobe,onWash}:{pieces:ClothingPiece[];wardrobe:ClothingWardrobe;onWash:(piece:ClothingPiece,wash:boolean)=>void}){
 return <><h3>Món nào cần giặt?</h3><div role="group" aria-label="Món cần giặt sau khi mặc">{pieces.map(piece=>{const wash=wardrobe[piece.id]==='laundry';return <button type="button" key={piece.id} aria-pressed={wash} onClick={()=>onWash(piece,!wash)}><i data-tone={wash?'lime':'sky'} aria-hidden="true">{wash?<Check size={18} strokeWidth={2.7}/>:<WashingMachine size={18} strokeWidth={2.1}/>}</i><span>{garmentCall(piece) as string}{wash&&<small>Đang giặt</small>}</span></button>;})}</div></>;
}
