'use client';
import {useState} from 'react';
import {Shirt,Sofa,WandSparkles} from 'lucide-react';
import {type ClothingOccasion,type ClothingPiece,type ClothingSelection,type ClothingWearer} from '../content/clothing-catalog';
import {swapClothingPiece} from '../lib/clothing-fit.mjs';
import {outfitFit} from '../lib/clothing-match.mjs';
import {wearerSlot} from '../lib/clothing-wearer.mjs';
import {ClothingBack} from './clothing-detail';
import {GarmentTile,OutfitFit} from './clothing-fit';
import type {ClothingWardrobe} from './clothing-now';
import {ClothingPick,occasionChoices,type ClothingChoice} from './clothing-pick';
import type {ClothingHabits} from './use-clothing-day';

const NAMES=['Chủ nhật','Thứ Hai','Thứ Ba','Thứ Tư','Thứ Năm','Thứ Sáu','Thứ Bảy'],ORDER=[1,2,3,4,5,6,0],WORKDAYS=[1,2,3,4,5];
/** Hai lựa chọn chỉ có khi xếp tuần: mặc đồng phục, và ở nhà thì khỏi xếp. */
export const uniformChoice:ClothingChoice={id:'dong-phuc',title:'Đồng phục',section:'Khác',mark:<Shirt size={19} strokeWidth={2.1}/>},restChoice:ClothingChoice={id:'nghi',title:'Ở nhà',section:'Khác',mark:<Sofa size={19} strokeWidth={2.1}/>};
const CHOICES:ClothingChoice[]=[...occasionChoices(),uniformChoice,restChoice],titleOf=(id:string)=>CHOICES.find(choice=>choice.id===id)?.title||id;
const PARTS=['top','bottom','shoes'] as const;

type Props={who:ClothingWearer;/** Tuần thường đang có, hoặc tuần trang đoán giúp ở lần đầu. */week:ClothingHabits;first:boolean;uniform:ClothingSelection|null;base:ClothingOccasion;catalog:ClothingPiece[];wardrobe:ClothingWardrobe;onBack:()=>void;onSave:(week:ClothingHabits,uniform:ClothingSelection|null)=>void};
/** Một tuần thường của bạn: trang điền sẵn, chỗ nào chưa đúng thì sửa một lần, những tuần sau chỉ còn một chạm. */
export function ClothingWeekHabits({who,week,first,uniform,base,catalog,wardrobe,onBack,onSave}:Props){
 const [days,setDays]=useState(week.o),[ride,setRide]=useState(week.ride),[same,setSame]=useState<{from:string;to:string}|null>(null),wears=days.includes('dong-phuc');
 const pieces=(slot:string)=>{const all=catalog.filter(piece=>piece.slot===slot&&piece.kind!=='none'&&piece.kind!=='dress'),mine=all.filter(piece=>wardrobe[piece.id]);return mine.length?mine:all;};
 // Đồng phục hay gặp nhất là áo trắng với quần tối: đặt sẵn để chỉ phải sửa món khác đi.
 const [outfit,setOutfit]=useState<ClothingSelection>(()=>{if(uniform)return uniform;const pick=(slot:string,liked:RegExp)=>(pieces(slot).find(piece=>liked.test(piece.id+' '+(piece.like||'')))||pieces(slot)[0])?.id||'',top=pick('top',/shirt-white|polo-white|tee-white|shirt-blue/),bottom=pick('bottom',/trouser-navy|trouser-charcoal|jean-black/),blank={top,bottom,layer:'layer-none',shoes:'',bag:'bag-none'};
  return {...blank,shoes:pieces('shoes').map(piece=>({id:piece.id,score:outfitFit({selection:{...blank,shoes:piece.id},catalog,occasion:base,sky:{t:null},who})-(/heel/.test(piece.like||piece.id)?3:0)})).sort((a,b)=>b.score-a.score)[0]?.id||'sneaker-white'} as ClothingSelection;});
 const set=(at:number,to:string)=>{const from=days[at],next=days.map((value,index)=>index===at?to:value);setDays(next);setSame(WORKDAYS.includes(at)&&WORKDAYS.some(day=>next[day]===from)?{from,to}:null);};
 return <section className="cl-habits">
  <header><div><ClothingBack onBack={onBack}/><h2 tabIndex={-1} data-page-title>Một tuần của bạn</h2></div><p>Trang đã điền sẵn. Sửa chỗ chưa đúng một lần, những tuần sau chỉ còn một chạm.</p></header>
  <div className="cl-snap-card">{ORDER.map(at=><ClothingPick key={at} lead={NAMES[at]} label={NAMES[at]} value={days[at]} choices={CHOICES} say={titleOf(days[at])} mark={CHOICES.find(choice=>choice.id===days[at])?.mark} tone="sun" onChange={to=>set(at,to)}/>)}</div>
  {same&&<button type="button" className="cl-pill cl-habits-same" onClick={()=>{setDays(days.map((value,index)=>WORKDAYS.includes(index)&&value===same.from?same.to:value));setSame(null);}}>Các ngày {titleOf(same.from).toLowerCase()} khác cũng đổi thành {titleOf(same.to).toLowerCase()}</button>}
  {wears&&<><div className="cl-line"><h2>Bộ đồng phục</h2></div><div className="cl-habits-uniform" data-tone="sky"><OutfitFit selection={outfit} catalog={catalog} bag={false} label="Bộ đồng phục của bạn" eager/><div>{PARTS.map(slot=><div key={slot} role="group" aria-label={wearerSlot(slot,who)+' đồng phục'}><strong>{wearerSlot(slot,who)}</strong><div className="cl-tray">{pieces(slot).map(piece=><button type="button" key={piece.id} aria-label={piece.name} aria-pressed={outfit[slot]===piece.id} onClick={()=>setOutfit(swapClothingPiece(outfit,slot,piece.id,catalog) as ClothingSelection)}><span><GarmentTile piece={piece}/></span></button>)}</div></div>)}</div></div></>}
  <section className="cl-switches"><label className="cl-switch"><span>Tôi đi xe máy<small>{who==='nam'?'Bớt tà áo dài, guốc và dép khi ghép':'Bớt tà dài, váy và giày gót khi ghép'}</small></span><input type="checkbox" role="switch" checked={ride} onChange={event=>setRide(event.target.checked)}/></label></section>
  <div className="cl-bar"><button type="button" className="cl-button is-sun" onClick={()=>onSave({o:days,ride},wears?outfit:null)}><WandSparkles size={20} strokeWidth={2.1}/>{first?'Xếp cả tuần':'Lưu tuần này'}</button></div>
  <p className="cl-note">Tuần thường chỉ nằm trên máy của bạn. Ngày nào lịch trong app có hẹn thì trang theo lịch trước.</p>
 </section>;
}
