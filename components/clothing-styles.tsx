'use client';
import type {ClothingLook} from '../content/clothing-catalog';
import {ArrowRight} from 'lucide-react';
import {ClothingSticker,type ClothingStickerId} from './clothing-stickers';

const styleStickers:Record<string,ClothingStickerId>={'Tất cả':'gu-rieng','Tối giản':'chill','Thanh lịch':'city','Denim':'remix','Sporty':'sport','Preppy':'gu-rieng','Mềm mại':'soft','Utility':'mac-lai'};
export function ClothingStyleRail({looks,selected,onSelect}:{looks:ClothingLook[];selected:string;onSelect:(style:string)=>void}){
 const styles=['Tất cả',...new Set(looks.map(look=>look.style))];
 return <section className="clothing-style-panel" aria-label="Chọn gu theo phong cách">
  <div className="clothing-style-heading"><span>Chọn một gu</span><small>Vuốt để xem thêm<ArrowRight size={13}/></small></div>
  <div className="clothing-style-rail">{styles.map(style=>{
   const count=style==='Tất cả'?looks.length:looks.filter(look=>look.style===style).length;
   return <button type="button" key={style} className="clothing-style-ticket" aria-label={'Chọn gu '+style+' · '+count+' bộ tham khảo'} aria-pressed={selected===style} onClick={()=>onSelect(style)}><ClothingSticker id={styleStickers[style]||'gu-rieng'}/><span><strong>{style}</strong><small>{count} bộ tham khảo</small></span></button>;
  })}</div>
 </section>;
}
