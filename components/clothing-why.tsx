'use client';
import {useCareWord} from './clothing-care-word';
import {Check,CircleAlert,CloudRain,CloudSun,History,Palette,Sun,WashingMachine,Wind,X,type LucideIcon} from 'lucide-react';
import type {ClothingOccasion,ClothingPiece} from '../content/clothing-catalog';
import type {ClothingReason} from '../lib/clothing-types';
import type {ClothingExtra} from '../content/clothing-extras';
import {garmentCall} from '../lib/clothing-day.mjs';
import {isAoDai} from '../lib/clothing-kinds.mjs';
import type {ClothingEvent} from '../lib/clothing-events.mjs';
import {ExtraTile} from './clothing-extras';
import {whenIcon} from './clothing-pick';
import type {ClothingWardrobe} from './clothing-now';

// Thẻ trắng ở góc dưới bộ lớn: mỗi lúc chỉ nói một chuyện, đúng chuyện đáng nói nhất lúc đó.
const LOOKS:Record<ClothingReason['icon'],[LucideIcon|null,string]>={rain:[CloudRain,'sky'],hot:[Sun,'sun'],warm:[CloudSun,'sun'],cold:[Wind,'sky'],occasion:[null,'peach'],again:[History,'lime'],colour:[Palette,'pink'],warn:[CircleAlert,'rose'],do:[Check,'mint'],avoid:[X,'pink']};

// Từ ghép đi liền nhau khi xuống dòng, để thẻ hẹp vẫn dễ đọc.
const PAIRS=/quần short|áo thun|quần jean|áo ba lỗ|đồ jean|đồ ngắn|hở vai|bó sát|màu tươi|màu chói|màu sắc|màu nhã|phụ kiện|quá cao|họa tiết|mùng 1|sặc sỡ|cô dâu|đen, trắng|ngồi mâm|một tay|cả bộ|không khí|phỏng vấn|tiệc cưới|ngày vui|mưa dễ lấm|trời mưa/gi,tight=(text:string)=>text.replace(PAIRS,words=>words.replaceAll(' ','\u00a0'));
/** Những lý do ngắn, mỗi dòng một biểu tượng. */
export function ReasonList({reasons,occasion,extras=[],worn=false}:{reasons:ClothingReason[];occasion:ClothingOccasion;/** Phụ kiện nên thêm, hoặc đang đeo kèm bộ đã chọn. */extras?:ClothingExtra[];worn?:boolean}){
 return <ul>{reasons.map(({icon,text})=>{const [known,tone]=LOOKS[icon],Icon=known||whenIcon(occasion);return <li key={text}><i data-tone={tone} aria-hidden="true"><Icon size={18} strokeWidth={2.1}/></i><span>{tight(text)}</span></li>;})}{extras.length>0&&<li key="phu-kien"><i data-tone="lilac" className="is-extra" aria-hidden="true"><ExtraTile extra={extras[0]} size={extras[0].height>extras[0].width*.7?.96:1.2}/></i><span>{(worn?'Đeo kèm ':'Thêm ')+extras.map(extra=>extra.short.replaceAll(' ','\u00a0')).join(', ')}</span></li>}</ul>;
}
/** Vì sao bộ này: tối đa ba lý do ngắn. Dịp cần để ý hơn thì là điều nên và tránh của dịp đó. */
export function ClothingWhy({reasons,occasion,event,changed,extras,worn}:{reasons:ClothingReason[];occasion:ClothingOccasion;event:ClothingEvent|null;changed:boolean;extras?:ClothingExtra[];worn?:boolean}){
 return <><h3>{event?event.head:changed?'Bộ này thế nào?':'Vì sao bộ này?'}</h3><ReasonList {...{reasons,occasion,extras,worn}}/></>;
}

/** Món trong bộ đã chọn còn đang giặt: nói trước, kèm đúng một món thay được. */
export function ClothingFix({piece,other,rest,onSwap,onKeep}:{piece:ClothingPiece;other:ClothingPiece|null;rest:string;onSwap:()=>void;onKeep:()=>void}){
 const careWord=useCareWord(),call=garmentCall(piece) as string,word=isAoDai(piece)?'áo dài':piece.kind==='dress'?'váy':call.split(' ')[0]==='Chân'?'chân váy':piece.slot==='layer'?'khoác':call.split(' ')[0]==='Sơ'?'áo':call.split(' ')[0].toLowerCase();
 return <><h3>{call} còn {careWord(piece.id).toLowerCase()}</h3><p>{other?other.name+(rest?' cũng hợp với '+rest+'.':' cũng hợp với bộ này.'):'Tủ chưa có món nào thay được. Bạn chạm vào món để tự đổi.'}</p><div>{other&&<button type="button" className="cl-button is-ink" onClick={onSwap}>Đổi {word}</button>}<button type="button" className="cl-button is-soft" onClick={onKeep}>{other?'Giữ':'Cứ để vậy'}</button></div></>;
}

/** Mặc xong: món nào cần giặt thì chạm một cái, chạm nhầm thì chạm lại. */
export function ClothingWash({pieces,wardrobe,onWash}:{pieces:ClothingPiece[];wardrobe:ClothingWardrobe;onWash:(piece:ClothingPiece,wash:boolean)=>void}){
 return <><h3>Món nào cần giặt?</h3><div role="group" aria-label="Món cần giặt sau khi mặc">{pieces.map(piece=>{const wash=wardrobe[piece.id]==='laundry';return <button type="button" key={piece.id} aria-pressed={wash} onClick={()=>onWash(piece,!wash)}><i data-tone={wash?'lime':'sky'} aria-hidden="true">{wash?<Check size={18} strokeWidth={2.7}/>:<WashingMachine size={18} strokeWidth={2.1}/>}</i><span>{garmentCall(piece) as string}{wash&&<small>Đang giặt</small>}</span></button>;})}</div></>;
}
