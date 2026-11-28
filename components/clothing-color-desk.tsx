'use client';
import {useState,type CSSProperties,type ReactNode} from 'react';
import {ArrowRight,BookOpen,Check,ChevronLeft,ChevronRight,Layers,Palette,WashingMachine} from 'lucide-react';
import {CLOTHING_APPS,type ClothingGuide,type ClothingPiece} from '../content/clothing-catalog';
import {CLOTHING_MATERIAL_FINISHES,clothingMaterialFinish,clothingColorItems,clothingGuideCardStack,CLOTHING_GUIDE_BOX_GEOMETRY} from '../lib/clothing-color-desk.mjs';
import {clothingVolumeCursor} from '../lib/clothing-volumes.mjs';
import {ClothingPhysicalSurface} from './clothing-materials';
import {ClothingSolidCard} from './clothing-volumes';
import {GarmentSketch} from './clothing-art';
import {ClothingSticker} from './clothing-stickers';

export type ClothingColorPalette={id:string;title:string;note:string;colors:string[][];looks:string[]};
const finishStyle=(id:string)=>{const finish=clothingMaterialFinish(id);return {'--desk-shell':finish.shell,'--desk-edge':finish.edge,'--desk-liner':finish.liner} as CSSProperties;};
export function ClothingFinishPicker({selected,onPick,label,finishes=CLOTHING_MATERIAL_FINISHES}:{selected:string;onPick:(id:string)=>void;label:string;finishes?:typeof CLOTHING_MATERIAL_FINISHES}){
 return <div className="clothing-finish-picker"><span>{label}</span><div>{finishes.map(finish=><button type="button" key={finish.id} style={{'--desk-shell':finish.shell,'--desk-edge':finish.edge,'--desk-liner':finish.liner} as CSSProperties} aria-label={label+': '+finish.label} aria-pressed={selected===finish.id} onClick={()=>onPick(finish.id)}><i aria-hidden="true"/>{selected===finish.id&&<Check size={14}/>}</button>)}</div></div>;
}
type TrayProps={palette:ClothingColorPalette;catalog:ClothingPiece[];wardrobe:Record<string,'ready'|'laundry'>;still:boolean;onUse:(piece:ClothingPiece)=>void;onCare:(piece:ClothingPiece)=>void;onCloset:()=>void};
type ColorMatch={label:string;hex:string;items:{piece:ClothingPiece;state:'ready'|'laundry';canUse:boolean}[]};
export function ClothingColorTrayView({palette,catalog,wardrobe,still,onUse,onCare,onCloset,selectedHex,finish,onColor,onFinish}:TrayProps&{selectedHex:string;finish:string;onColor:(hex:string)=>void;onFinish:(id:string)=>void}){
 const match=clothingColorItems(palette,selectedHex,catalog,wardrobe) as ColorMatch;
 return <section className="clothing-color-tray" style={finishStyle(finish)}>
  <div className="clothing-color-tray-heading"><span><span className="clothing-kicker">COLOR TRAY / CHỌN MỘT SẮC</span><h3>{palette.title}</h3></span><ClothingSticker id="choi-mau"/></div>
  <ClothingPhysicalSurface material="fabric" still={still} resetKey={palette.id} className="clothing-color-tray-surface"><div className="clothing-color-tray-scene">
   <div className="clothing-color-tray-base" aria-hidden="true"><span/><i className="tray-side-left"/><i className="tray-side-right"/><i className="tray-side-front"/><small>MẶC GÌ / COLOR SAMPLES</small></div>
   <div className="clothing-color-samples">{palette.colors.map(([label,color],index)=><div className={'clothing-color-sample'+(match.hex===color.toLowerCase()?' is-selected':'')} key={label} style={{'--sample-color':color,'--sample-index':index} as CSSProperties}><ClothingSolidCard front={<button type="button" className="clothing-color-sample-button" aria-label={'Chọn màu '+label+' trong bảng '+palette.title} aria-pressed={match.hex===color.toLowerCase()} onClick={()=>onColor(color)}><i className="clothing-color-sample-seam" aria-hidden="true"/><span>{String(index+1).padStart(2,'0')}</span><span className="clothing-color-sample-check" aria-hidden="true">{match.hex===color.toLowerCase()&&<Check size={15}/>}</span></button>} back={<span className="clothing-color-sample-backing"/>}/></div>)}</div>
  </div></ClothingPhysicalSurface>
  <div className="clothing-color-labels">{palette.colors.map(([label,color])=><span key={label}><strong>{label}</strong><small>{color.toUpperCase()}</small></span>)}</div>
  <ClothingFinishPicker selected={clothingMaterialFinish(finish).id} onPick={onFinish} label="Màu khay"/>
  <p className="clothing-caption">{palette.note}</p>
  <div className="clothing-section-line"><h3>{match.label||'Màu đang chọn'} trong tủ</h3><span>{match.items.length} món</span></div>
  {match.items.length?<div className="clothing-color-wardrobe">{match.items.map(({piece,state,canUse})=><article key={piece.id}><span className="clothing-color-item-art"><GarmentSketch piece={piece}/></span><span><strong>{piece.name}</strong><small>{state==='ready'?'Sẵn sàng':'Đang giặt'} · Màu bạn ghi</small></span><button type="button" className="clothing-secondary" aria-label={(canUse?'Giữ màu để phối: ':'Chăm món cùng màu: ')+piece.name} onClick={()=>canUse?onUse(piece):onCare(piece)}>{canUse?<Palette size={15}/>:<WashingMachine size={15}/>}<span>{canUse?'Giữ để phối':'Chăm món'}</span><ArrowRight size={14}/></button></article>)}</div>:<div className="clothing-color-empty"><Layers size={22}/><span>Chưa có món được ghi cùng màu này trong tủ.</span><button type="button" className="clothing-secondary" onClick={onCloset}>Cập nhật Tủ đồ<ArrowRight size={16}/></button></div>}
  <p className="clothing-caption">Dựa trên màu và trạng thái bạn đã ghi; ảnh không tự nhận diện màu. Chọn mẫu không tự đổi bản phối.</p>
 </section>;
}
export function ClothingColorTray(props:TrayProps){
 const [picked,setPicked]=useState({palette:'',hex:''}),[finish,setFinish]=useState('lilac');
 return <ClothingColorTrayView {...props} selectedHex={picked.palette===props.palette.id?picked.hex:''} finish={finish} onColor={hex=>setPicked({palette:props.palette.id,hex})} onFinish={setFinish}/>;
}

type BoxProps={guides:ClothingGuide[];still:boolean;onOpen:(guide:ClothingGuide)=>void;onUse:(guide:ClothingGuide)=>void;list:ReactNode};
export function ClothingGuideBoxView({guides,still,onOpen,onUse,list,activeId,grid,finish,onPick,onStep,onMode,onFinish}:BoxProps&{activeId:string;grid:boolean;finish:string;onPick:(id:string)=>void;onStep:(step:number)=>void;onMode:()=>void;onFinish:(id:string)=>void}){
 const stack=clothingGuideCardStack(guides,activeId) as {id:string;index:number;count:number;guide:ClothingGuide|null;back:ClothingGuide[]};if(!stack.guide)return null;
 const current=stack.guide,geometry=CLOTHING_GUIDE_BOX_GEOMETRY,target=CLOTHING_APPS.find(app=>app.id===current.target)?.title||'Khám phá';
 const style={...finishStyle(finish),'--guide-slot-top':geometry.slotTop+'px','--guide-slot-height':geometry.slotHeight+'px','--guide-card-top':geometry.cardTop+'px','--guide-card-height':geometry.cardHeight+'px','--guide-card-width':geometry.cardWidth+'px','--guide-mouth':geometry.mouth+'px','--guide-bottom':geometry.bottom+'px'} as CSSProperties;
 return <section className={'clothing-guide-box'+(grid?' is-grid':'')} style={style}>
  <div className="clothing-material-heading"><div><span className="clothing-kicker">IDEA BOX / MỘT MẸO ĐÚNG LÚC</span><h3>Mở một thẻ. Gỡ một việc.</h3></div><button type="button" className="clothing-material-toggle" aria-label={grid?'Xem hộp thẻ Cẩm nang':'Xem lưới Cẩm nang'} aria-pressed={grid} onClick={onMode}>{grid?<BookOpen size={16}/>:<Layers size={16}/>} {grid?'Hộp thẻ':'Lưới'}</button></div>
  {grid?list:<>
   <ClothingPhysicalSurface material="paper" still={still} resetKey={current.id} className="clothing-guide-box-surface"><div className="clothing-guide-box-scene" aria-hidden="true">
    <span className="clothing-guide-box-ground"/><div className="clothing-guide-box-backplate"/>
    <div className="clothing-guide-box-slot"><div className="clothing-guide-box-stack">
     {stack.back.map((guide,index)=><div key={guide.id} className={'clothing-guide-box-card back-card card-tone-'+index} style={{'--guide-card-offset':index} as CSSProperties}><ClothingSolidCard front={<><span className="clothing-guide-box-tab">{guide.category}</span><strong>{guide.title}</strong></>} back={<span/>}/></div>)}
     <div key={current.id} className="clothing-guide-box-card active-card"><ClothingSolidCard front={<><span className="clothing-guide-box-tab">{current.category}</span><BookOpen size={25}/><strong>{current.title}</strong><small>{current.steps.length} bước để thử</small><span className="clothing-guide-box-rule"/></>} back={<span/>}/></div>
    </div></div>
    <div className="clothing-guide-box-pocket"><ClothingSolidCard kind="cover" front={<><span className="clothing-guide-box-plaque"><BookOpen size={17}/><span>MỘT PHÚT<br/>CÓ GU.</span></span><small>{stack.count} THẺ / MẶC GÌ</small><i className="clothing-guide-box-rivet rivet-left"/><i className="clothing-guide-box-rivet rivet-right"/></>} back={<span/>}/></div>
   </div></ClothingPhysicalSurface>
   <ClothingFinishPicker selected={clothingMaterialFinish(finish).id} onPick={onFinish} label="Màu hộp"/>
   <div className="clothing-guide-box-navigation"><button type="button" className="clothing-round" disabled={stack.count<2} aria-label="Xem thẻ Cẩm nang trước" onClick={()=>onStep(-1)}><ChevronLeft size={19}/></button><span aria-live="polite">{stack.index+1} / {stack.count} thẻ trong bộ lọc</span><button type="button" className="clothing-round" disabled={stack.count<2} aria-label="Xem thẻ Cẩm nang tiếp theo" onClick={()=>onStep(1)}><ChevronRight size={19}/></button></div>
   <label className="clothing-volume-select">Chọn thẻ trong hộp<select aria-label="Chọn hướng dẫn trong hộp thẻ" value={current.id} onChange={event=>onPick(event.target.value)}>{guides.map(guide=><option key={guide.id} value={guide.id}>{guide.title}</option>)}</select></label>
   <div className="clothing-guide-box-current"><span className="clothing-kicker">{current.category}</span><h3>{current.title}</h3><p>{current.note}</p></div>
   <div className="clothing-guide-box-actions"><button type="button" className="clothing-primary" aria-label={'Đọc thẻ '+current.title} onClick={()=>onOpen(current)}><BookOpen size={17}/>Đọc {current.steps.length} bước<ArrowRight size={16}/></button><button type="button" className="clothing-secondary" aria-label={'Từ thẻ '+current.title+' mở '+target} onClick={()=>onUse(current)}>Mở {target}<ArrowRight size={16}/></button></div>
  </>}
 </section>;
}
export function ClothingGuideBox(props:BoxProps){
 const [activeId,setActiveId]=useState(''),[grid,setGrid]=useState(false),[finish,setFinish]=useState('mint');
 return <ClothingGuideBoxView {...props} activeId={activeId} grid={grid} finish={finish} onPick={id=>{if(props.guides.some(guide=>guide.id===id))setActiveId(id);}} onStep={step=>setActiveId(current=>clothingVolumeCursor(props.guides,current,step).id)} onMode={()=>setGrid(value=>!value)} onFinish={setFinish}/>;
}
