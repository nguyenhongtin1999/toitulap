'use client';
import {useState,type ComponentProps,type CSSProperties} from 'react';
import {ArrowRight,CalendarDays,CassetteTape,Check,LockKeyhole,Palette,RotateCw,Shirt,WashingMachine} from 'lucide-react';
import type {ClothingLook,ClothingPiece} from '../content/clothing-catalog';
import {clothingLookFrame,CLOTHING_LOOK_FRAME_GEOMETRY} from '../lib/clothing-look-studio.mjs';
import {CLOTHING_RETRO_FINISHES,clothingRetroFinish} from '../lib/clothing-retro-desk.mjs';
import {ClothingPhysicalSurface} from './clothing-materials';
import {ClothingSolidCard} from './clothing-volumes';
import {ClothingFinishPicker} from './clothing-color-desk';
import {ClothingPhoto,ClothingLookDetail} from './clothing-ui';
import {GarmentSketch} from './clothing-art';

export type ClothingQuickDestination='cassette'|'palette'|'rewear'|'calendar';
export function ClothingQuickLab({looks,palettes,boards,still,onOpen}:{looks:number;palettes:number;boards:number;still:boolean;onOpen:(destination:ClothingQuickDestination)=>void}){
 const entries=[{id:'cassette' as const,title:'Băng gu',note:looks+' bộ trong Lookbook',Icon:CassetteTape,tone:'blue'},{id:'palette' as const,title:'Chơi màu',note:palettes+' bảng màu để thử',Icon:Palette,tone:'pink'},{id:'rewear' as const,title:'Mặc lại',note:'Giữ một món, ghép cách mới',Icon:Shirt,tone:'mint'},{id:'calendar' as const,title:'Lịch mặc',note:boards?boards+' bộ đã lưu':'Lưu một bộ để chọn ngày',Icon:CalendarDays,tone:'butter'}];
 return <section className="clothing-quick-lab" aria-label="Góc thử gu Mặc gì"><div className="clothing-section-line"><h3>Góc thử gu.</h3><span>Chạm để mở</span></div><div className="clothing-quick-lab-rail">{entries.map(({id,title,note,Icon,tone},index)=><ClothingPhysicalSurface key={id} material="metal" still={still}><button type="button" className={'clothing-foil-pass foil-'+tone} aria-label={'Mở '+title+' từ Góc thử gu'} onClick={()=>onOpen(id)}><span className="clothing-foil-pass-index" aria-hidden="true">0{index+1} / TRY THIS</span><Icon size={24} strokeWidth={1.5}/><strong>{title}</strong><small>{note}</small><span className="clothing-foil-pass-stub"><span>MẶC GÌ</span><ArrowRight size={15}/></span></button></ClothingPhysicalSurface>)}</div></section>;
}

type FrameProps={look:ClothingLook;catalog:ClothingPiece[];wardrobe:Record<string,'ready'|'laundry'>;onlyOwned:boolean;still:boolean;onHold:(piece:ClothingPiece,onUnavailable:(message:string)=>void)=>void;onCare:(piece:ClothingPiece)=>void;onCloset:(piece:ClothingPiece)=>void};
type FrameViewProps=FrameProps&{selectedId:string;flipped:boolean;finish:string;message:string;onPick:(id:string)=>void;onFlip:()=>void;onFinish:(id:string)=>void;onMessage:(message:string)=>void};
export function ClothingLookFrameView({look,catalog,wardrobe,onlyOwned,still,onHold,onCare,onCloset,selectedId,flipped,finish,message,onPick,onFlip,onFinish,onMessage}:FrameViewProps){
 const model=clothingLookFrame(look,catalog,wardrobe,selectedId,onlyOwned),material=clothingRetroFinish(finish),geometry=CLOTHING_LOOK_FRAME_GEOMETRY;
 const style={'--desk-shell':material.shell,'--desk-edge':material.edge,'--desk-liner':material.liner,'--look-frame-width':geometry.width+'px','--look-frame-height':geometry.height+'px','--look-frame-top':geometry.top+'px','--look-frame-depth':geometry.depth+'px','--look-frame-half':geometry.depth/2+'px','--look-frame-z':geometry.z+'px','--look-post-width':geometry.postWidth+'px','--look-post-top':geometry.postTop+'px','--look-post-height':geometry.postHeight+'px','--look-base-width':geometry.baseWidth+'px','--look-base-length':geometry.baseLength+'px','--look-base-top':geometry.baseTop+'px','--look-base-depth':geometry.baseDepth+'px','--look-base-tilt':geometry.baseTilt+'deg'} as CSSProperties;
 const selected=model.selected;
 return <section className="clothing-look-frame-studio" style={style} aria-label="Khung outfit hai mặt">
  <div className="clothing-material-heading"><div><span className="clothing-kicker">OUTFIT FRAME / NHÌN BỘ, GIỮ MÓN</span><h3>Ngắm bộ. Giữ một món.</h3></div><RotateCw size={22}/></div>
  <ClothingPhysicalSurface material="metal" still={still} resetKey={look.id} className="clothing-look-frame-surface"><div className="clothing-look-frame-scene">
   <span className="clothing-look-frame-ground" aria-hidden="true"/>
   <div className="clothing-look-frame-base" aria-hidden="true"><ClothingSolidCard kind="cover" front={<><span>MẶC GÌ / FRAME LAB</span><i/><i/></>} back={<span/>}/></div>
   <div className="clothing-look-frame-post" aria-hidden="true"><ClothingSolidCard kind="cover" front={<span/>} back={<span/>}/></div>
   <div className="clothing-look-frame-volume"><ClothingSolidCard kind="cover" flipped={flipped} front={<><div className="clothing-look-frame-photo"><ClothingPhoto look={look} priority/></div><span className="clothing-look-frame-label">{look.style} / OUTFIT</span></>} back={<>{selected?<><span className="clothing-look-frame-back-title">MÓN GIỮ LẠI</span><div className="clothing-look-frame-art"><GarmentSketch piece={selected}/></div><strong>{selected.name}</strong><small>{selected.color}</small></>:<span>Chưa có món để chọn.</span>}</>}/></div>
  </div></ClothingPhysicalSurface>
  <button type="button" className="clothing-frame-flip" aria-label={flipped?'Lật về ảnh outfit':'Lật xem món đang chọn'} aria-pressed={flipped} onClick={onFlip}><RotateCw size={17}/>{flipped?'Xem ảnh outfit':'Xem một món phía sau'}</button>
  <ClothingFinishPicker selected={material.id} onPick={onFinish} finishes={CLOTHING_RETRO_FINISHES} label="Màu khung"/>
  <div className="clothing-frame-stock" aria-label="Trạng thái các món trong outfit"><span><Check size={14}/><strong>{model.ready}/{model.pieces.length}</strong> sẵn sàng</span><span><WashingMachine size={14}/>{model.laundry} đang giặt</span><span>{model.unrecorded} chưa ghi</span></div>
  {selected?<div className="clothing-frame-piece-picker"><label className="clothing-volume-select">Món bạn muốn giữ<select aria-label="Chọn món từ outfit để giữ khi phối" value={selected.id} onChange={event=>onPick(event.target.value)}>{model.pieces.map(piece=><option key={piece.id} value={piece.id}>{piece.name} · {wardrobe[piece.id]==='ready'?'Sẵn sàng':wardrobe[piece.id]==='laundry'?'Đang giặt':'Chưa ghi'}</option>)}</select></label><span className="clothing-frame-selected-status">{selected.name} · {selected.color}</span><button type="button" className="clothing-primary clothing-full" aria-label={'Giữ từ outfit: '+selected.name} disabled={!model.canHold} onClick={()=>onHold(selected,onMessage)}><LockKeyhole size={16}/>Giữ món &amp; tự phối<ArrowRight size={16}/></button>{!model.canHold&&<p className="clothing-caption">Đang bật chỉ dùng đồ sẵn sàng. Kiểm tra trạng thái món trong Tủ đồ trước khi giữ.</p>}{model.state==='laundry'?<button type="button" className="clothing-inline" aria-label={'Chăm món trong khung: '+selected.name} onClick={()=>onCare(selected)}><WashingMachine size={16}/>Chăm món đang giặt<ArrowRight size={15}/></button>:model.state==='unrecorded'?<button type="button" className="clothing-inline" aria-label={'Kiểm tra Tủ đồ cho '+selected.name} onClick={()=>onCloset(selected)}>Kiểm tra món trong Tủ đồ<ArrowRight size={15}/></button>:null}</div>:<p className="clothing-caption">Chưa có món hợp lệ trong bộ này.</p>}
  {message&&<p className="clothing-feedback" role="status">{message}</p>}
  <p className="clothing-caption">Hình minh họa bộ và món được chọn. Giữ món mở Phòng phối với món đó được khóa; chưa tự ghi món vào Tủ đồ.</p>
 </section>;
}
function ClothingLookFrame(props:FrameProps){
 const [selectedId,setSelectedId]=useState(''),[flipped,setFlipped]=useState(false),[finish,setFinish]=useState('lilac'),[message,setMessage]=useState('');
 return <ClothingLookFrameView {...props} selectedId={selectedId} flipped={flipped} finish={finish} message={message} onPick={id=>{const model=clothingLookFrame(props.look,props.catalog,props.wardrobe,id,props.onlyOwned);if(model.pieces.some(piece=>piece.id===id)){setSelectedId(id);setFlipped(true);setMessage('');}}} onFlip={()=>setFlipped(value=>!value)} onFinish={setFinish} onMessage={setMessage}/>;
}
export function ClothingLookStudio(props:ComponentProps<typeof ClothingLookDetail>&FrameProps){
 return <ClothingLookDetail {...props} visual={<ClothingLookFrame look={props.look} catalog={props.catalog} wardrobe={props.wardrobe} onlyOwned={props.onlyOwned} still={props.still} onHold={props.onHold} onCare={props.onCare} onCloset={props.onCloset}/>}/>;
}
