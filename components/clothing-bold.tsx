'use client';
import {useEffect,useState,type CSSProperties} from 'react';
import Image from 'next/image';
import {ArrowRight,ArrowUpRight,Bookmark,ChevronDown,ChevronLeft,ChevronRight,ScanLine} from 'lucide-react';
import {CLOTHING_PALETTES,type ClothingLook,type ClothingPiece} from '../content/clothing-catalog';
import {effectiveClothing} from '../lib/clothing-os.mjs';
import {ClothingPhysicalSurface} from './clothing-materials';
import {ClothingSticker,ClothingStickerPicker,ClothingPinSparkles,type ClothingStickerId} from './clothing-stickers';

export type ClothingBoldDestination='palette'|'rewear'|'cassette'|'calendar';
export type ClothingBoldHeroProps={
 look:ClothingLook;alternatives:ClothingLook[];index:number;total:number;looks:ClothingLook[];catalog:ClothingPiece[];
 pinned:boolean;stickerId:ClothingStickerId;still:boolean;
 onOpen:(look:ClothingLook)=>void;onUse:(look:ClothingLook)=>void;onPick:(look:ClothingLook)=>void;
 onPin:()=>void;onStickerPick:(id:ClothingStickerId)=>void;onMotionToggle:()=>void;
};
const swatch=(hex:string)=>({'--bold-swatch':hex} as CSSProperties);

export function ClothingBoldHeroView({look,alternatives,index,total,looks,catalog,pinned,stickerId,still,onOpen,onUse,onPick,onPin,onStickerPick,onMotionToggle,face,onFace}:ClothingBoldHeroProps&{face:'wear'|'pieces';onFace:(face:'wear'|'pieces')=>void}){
 const canWear=!!look.wearImage,showWear=face==='wear'&&canWear,src=showWear?look.wearImage!:look.editorialImage||look.image;
 const palette=[...new Set((effectiveClothing(look.selection,catalog) as ClothingPiece[]).map(piece=>piece.hex))].slice(0,4);
 const previewIds=new Set([look.id,...alternatives.map(item=>item.id)]);
 const previewLooks=looks.filter(item=>previewIds.has(item.id));
 return <section className="clothing-bold-hero" aria-label="Cảm hứng phối đồ">
  <div className="clothing-bold-feature">
   <div className="clothing-bold-cover-heading"><span className="clothing-bold-eyebrow">ĐỒ QUEN. CÁCH MỚI.</span><div className="clothing-bold-cover-controls"><span className="clothing-bold-cover-number">{String(index+1).padStart(2,'0')} / {String(total).padStart(2,'0')}</span><button type="button" className="clothing-bold-pin" aria-label={(pinned?'Bỏ ghim':'Ghim')+' outfit '+look.title} aria-pressed={pinned} onClick={onPin}><Bookmark size={18} fill={pinned?'currentColor':'none'}/><ClothingPinSparkles key={pinned?'pinned':'unpinned'}/></button></div></div>
   <div className="clothing-bold-focus">
    <div className="clothing-bold-visual"><ClothingPhysicalSurface material="print" still={still} resetKey={look.id+':'+face} dragSelector=".clothing-bold-photo" swipe={total>1&&alternatives.length?direction=>{const item=direction==='next'?alternatives[0]:alternatives.at(-1);if(item)onPick(item);}:undefined} className="clothing-bold-photo-surface"><div className="clothing-bold-photo-frame"><button type="button" className="clothing-bold-photo" aria-label={'Xem bộ '+look.title} onClick={()=>onOpen(look)}><Image unoptimized src={src} alt={showWear?'Ảnh minh họa cách mặc: '+look.alt:look.alt} width={320} height={400} priority/></button>{canWear&&<button type="button" className="clothing-bold-face" aria-label={showWear?'Xem ảnh các món của bộ':'Xem ảnh minh họa cách mặc'} aria-pressed={showWear} onClick={()=>onFace(showWear?'pieces':'wear')}><ScanLine size={18}/></button>}</div></ClothingPhysicalSurface></div>
    <div className="clothing-bold-caption"><span className="clothing-bold-look-style">{look.style}</span><h3>{look.title}</h3><p>{look.note}</p><div className="clothing-bold-mini-palette"><div aria-label="Màu gợi ý trong bản phối">{palette.map(hex=><i key={hex} style={swatch(hex)} aria-label={hex}/>)}</div></div><div className="clothing-bold-actions"><button type="button" className="clothing-primary" onClick={()=>onUse(look)}>Phối bộ này<ArrowRight size={16}/></button></div></div>
   </div>
   <div className="clothing-bold-browse"><span>{total} bộ trong gu đang chọn<small>Ảnh phối minh hoạ</small></span><button type="button" className="clothing-round" aria-label="Xem bộ cảm hứng trước" disabled={total<2||!alternatives.length} onClick={()=>{const item=alternatives.at(-1);if(item)onPick(item);}}><ChevronLeft size={18}/></button><button type="button" className="clothing-round" aria-label="Xem bộ cảm hứng tiếp theo" disabled={total<2||!alternatives.length} onClick={()=>{if(alternatives[0])onPick(alternatives[0]);}}><ChevronRight size={18}/></button></div>
   {previewLooks.length>1&&<div className="clothing-cover-preview-strip clothing-bold-preview" aria-label="Dải ảnh phối nhỏ">{previewLooks.map(item=><button type="button" key={item.id} aria-label={'Chọn cảm hứng '+item.title} aria-pressed={item.id===look.id} title={item.title} onClick={()=>onPick(item)}><Image unoptimized src={item.editorialImage||item.image} alt={item.alt} width={128} height={160}/><span><small>{item.style}</small></span></button>)}</div>}
  </div>
  <details className="clothing-bold-sticker-panel"><summary><ClothingSticker id={stickerId}/><span>Sticker của bạn<small>Đổi chi tiết theo gu</small></span><ChevronDown size={17}/></summary><ClothingStickerPicker selectedId={stickerId} still={still} onPick={onStickerPick} onMotionToggle={onMotionToggle}/></details>
 </section>;
}
export function ClothingBoldHero(props:ClothingBoldHeroProps){
 const [face,setFace]=useState<'wear'|'pieces'>('wear');
 useEffect(()=>setFace('wear'),[props.look.id]);
 return <ClothingBoldHeroView {...props} face={face} onFace={setFace}/>;
}

export function ClothingBoldQuick({looks,palettes,boards,palette=CLOTHING_PALETTES[0],onOpen}:{looks:number;palettes:number;boards:number;palette?:{title:string;colors:string[][]};onOpen:(destination:ClothingBoldDestination)=>void}){
 return <section className="clothing-bold-quick" aria-label="Góc thử gu Mặc gì">
  <div className="clothing-section-line"><h3>Đổi một chút.</h3><span>Góc thử gu</span></div>
  <button type="button" className="clothing-bold-color-tool" aria-label={'Mở Chơi màu · '+palettes+' bảng màu để thử'} onClick={()=>onOpen('palette')}><span className="clothing-bold-palette-copy"><span className="clothing-kicker">{palettes} BẢNG MÀU ĐỂ THỬ</span><strong>Chơi màu.</strong><small>{palette.title}<ArrowUpRight size={17}/></small></span><span className="clothing-bold-palette-sample" aria-hidden="true">{palette.colors.slice(0,3).map(([name,hex])=><i key={name} style={swatch(hex)}/>)}</span></button>
  <div className="clothing-bold-tool-grid">
   <button type="button" className="clothing-bold-rewear-tool" aria-label="Mở Mặc lại · giữ một món, ghép cách mới" onClick={()=>onOpen('rewear')}><span className="clothing-bold-tool-sticker"><ClothingSticker id="mac-lai"/></span><span className="clothing-bold-tool-copy"><strong>Mặc lại</strong><small>Giữ một món quen</small></span><ArrowUpRight size={16}/></button>
   <button type="button" className="clothing-bold-cassette-tool" aria-label={'Mở Lookbook · '+looks+' bộ tham khảo'} onClick={()=>onOpen('cassette')}><span className="clothing-bold-tool-sticker"><ClothingSticker id="remix"/></span><span className="clothing-bold-tool-copy"><strong>Lookbook</strong><small>{looks} bộ tham khảo</small></span><ArrowUpRight size={16}/></button>
   <button type="button" className="clothing-bold-calendar-tool" aria-label={'Mở Lịch mặc · '+boards+' bộ đã lưu'} onClick={()=>onOpen('calendar')}><span className="clothing-bold-tool-sticker"><ClothingSticker id="ready"/></span><span className="clothing-bold-tool-copy"><strong>Lịch mặc</strong><small>{boards?boards+' bộ đã lưu':'Lưu một bộ để chọn ngày'}</small></span><ArrowUpRight size={16}/></button>
  </div>
 </section>;
}
