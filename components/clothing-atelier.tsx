'use client';
import {useEffect,useRef,useState,type CSSProperties,type RefObject} from 'react';
import {ArrowRight,BookOpen,ChevronLeft,ChevronRight,GripHorizontal,Layers,LockKeyhole,PackageOpen,WashingMachine} from 'lucide-react';
import {CLOTHING_SLOTS,type ClothingPiece,type ClothingSelection,type ClothingSlot} from '../content/clothing-catalog';
import {CLOTHING_DRAWER_GEOMETRY,clothingDrawerEntries,clothingDrawerActive,stepClothingDrawer,clothingCareStep,clothingCareGuideId} from '../lib/clothing-atelier.mjs';
import {ClothingPhysicalSurface} from './clothing-materials';
import {ClothingSolidCard} from './clothing-volumes';
import {GarmentSketch} from './clothing-art';
import {ClothingCareNotes} from './clothing-dayflow';
import {ClothingSticker} from './clothing-stickers';

type Wardrobe=Record<string,'ready'|'laundry'>;
type DrawerProps={selection:ClothingSelection;catalog:ClothingPiece[];wardrobe:Wardrobe;locked:ClothingSlot[];activeSlot:ClothingSlot;still:boolean;onSlot:(slot:ClothingSlot)=>void;onCare:(piece:ClothingPiece)=>void};
type DrawerState={position:number;velocity:number};
const drawerStatus={combined:'Dùng váy liền',missing:'Chọn lại món',empty:'Không thêm món',ready:'Sẵn sàng',laundry:'Đang giặt',unrecorded:'Chưa ghi trong tủ'};
type DrawerEntry={slot:ClothingSlot;title:string;piece:ClothingPiece|null;disabled:boolean;status:keyof typeof drawerStatus;locked:boolean};

export function ClothingDrawerRackView({selection,catalog,wardrobe,locked,activeSlot,still,open,onToggle,onSlot,onCare,sceneRef,positions}:DrawerProps&{open:boolean;onToggle:()=>void;sceneRef?:RefObject<HTMLDivElement|null>;positions?:Record<string,DrawerState>}){
 const entries=clothingDrawerEntries(CLOTHING_SLOTS,selection,catalog,wardrobe,locked) as DrawerEntry[],laundry=entries.filter(entry=>entry.status==='laundry'),geometry=CLOTHING_DRAWER_GEOMETRY;
 const selected=clothingDrawerActive(entries,activeSlot),current=entries.find(entry=>entry.slot===selected);
 const style={'--drawer-width':geometry.width+'px','--drawer-height':geometry.height+'px','--drawer-depth':geometry.depth+'px','--drawer-half-depth':geometry.depth/2+'px','--drawer-pitch':geometry.pitch+'px','--drawer-front-z':geometry.frontZ+'px'} as CSSProperties;
 for(const entry of entries)(style as Record<string,string>)['--drawer-'+entry.slot+'-travel']=(positions?.[entry.slot]?.position??(open&&entry.slot===selected?geometry.travel:0))+'px';
 return <section className="clothing-drawer-rack">
  <div className="clothing-material-heading"><div><span className="clothing-kicker">MIX CABINET / KHAY CỦA MÌNH</span><h3>Rút một ngăn. Đổi một món.</h3></div><button type="button" className="clothing-material-toggle" aria-label={open?'Đẩy ngăn đang chọn vào tủ':'Kéo ngăn đang chọn ra'} aria-expanded={open} onClick={onToggle}><GripHorizontal size={17}/>{open?'Đẩy vào':'Kéo khay'}</button></div>
  <ClothingPhysicalSurface material="metal" still={still} className="clothing-drawer-surface"><div className="clothing-drawer-scene" ref={sceneRef} style={style}>
   <span className="clothing-drawer-ground" aria-hidden="true"/><div className="clothing-drawer-housing" aria-hidden="true"><span>MẶC GÌ / MIX DESK</span><i/><i/></div>
   {entries.map((entry,index)=>{const chosen=selected===entry.slot;
    return <div key={entry.slot} className={'clothing-drawer-unit tone-'+index+(chosen?' is-selected':'')+(entry.disabled?' is-combined':'')} style={{'--drawer-row':index,'--drawer-travel':'var(--drawer-'+entry.slot+'-travel)'} as CSSProperties}>
     <div className="clothing-drawer-felt" aria-hidden="true">{entry.piece&&entry.status!=='empty'&&entry.status!=='combined'?<GarmentSketch piece={entry.piece}/>:<PackageOpen size={22}/>}</div>
     <span className="clothing-drawer-wall drawer-wall-left" aria-hidden="true"/><span className="clothing-drawer-wall drawer-wall-right" aria-hidden="true"/>
     <div className="clothing-drawer-front"><ClothingSolidCard kind="tag" front={<button type="button" className="clothing-drawer-handle" aria-label={'Mở ngăn '+entry.title.toLowerCase()+' · '+(entry.piece?.name||'Chọn lại món')+(entry.locked?' · Đang giữ':'')} aria-pressed={chosen} aria-expanded={chosen&&open} disabled={entry.disabled} onClick={()=>onSlot(entry.slot as ClothingSlot)}>
      <span className="clothing-drawer-thumbnail" aria-hidden="true">{entry.piece&&!entry.disabled?<GarmentSketch piece={entry.piece}/>:<Layers size={21}/>}</span><span className="clothing-drawer-label"><strong>{entry.title}</strong><small>{entry.disabled?'Đã có váy liền':entry.piece?.name||'Món không còn trong tủ'}</small></span>
      <span className="clothing-drawer-marker" aria-hidden="true">{entry.locked?<LockKeyhole size={15}/>:String(index+1).padStart(2,'0')}</span><i className="clothing-drawer-metal-pull" aria-hidden="true"/>
     </button>} back={<span className="clothing-drawer-lining"/>}/></div>
    </div>;
   })}
  </div></ClothingPhysicalSurface>
  <div className="clothing-drawer-summary"><span><strong>{entries.filter(entry=>entry.locked).length} phần đang giữ</strong><small>Chọn ngăn để mở nhóm món bên dưới.</small></span><span className={'clothing-drawer-state '+(current?.status||'missing')}>{drawerStatus[current?.status||'missing']}</span></div>
  {laundry.length>0&&<div className="clothing-drawer-laundry"><span><WashingMachine size={18}/><strong>{laundry.length} món trong bộ đang giặt</strong></span><button type="button" aria-label={'Chăm món trong bản phối: '+laundry[0].piece!.name} onClick={()=>onCare(laundry[0].piece!)}>Chăm {laundry[0].piece!.name}<ArrowRight size={16}/></button></div>}
 </section>;
}

/** All five drawers share one short RAF loop; no gesture competes with page scrolling. */
export function ClothingDrawerRack(props:DrawerProps){
 const activeSlot=clothingDrawerActive(clothingDrawerEntries(CLOTHING_SLOTS,props.selection,props.catalog,props.wardrobe,props.locked),props.activeSlot) as ClothingSlot;
 const [open,setOpen]=useState(true),scene=useRef<HTMLDivElement>(null),goals=useRef({open,slot:activeSlot});goals.current={open,slot:activeSlot};
 const initial=()=>Object.fromEntries(CLOTHING_SLOTS.map(slot=>[slot.id,{position:slot.id===activeSlot?CLOTHING_DRAWER_GEOMETRY.travel:0,velocity:0}]));
 const positions=useRef<Record<string,DrawerState>>(initial()),enabled=useRef(false),mounted=useRef(false),frame=useRef<number|null>(null),started=useRef(0),last=useRef(0);
 const target=(slot:string)=>goals.current.open&&goals.current.slot===slot?CLOTHING_DRAWER_GEOMETRY.travel:0;
 const paint=()=>{for(const slot of CLOTHING_SLOTS)scene.current?.style.setProperty('--drawer-'+slot.id+'-travel',positions.current[slot.id].position.toFixed(3)+'px');};
 const stop=()=>{if(frame.current!==null)cancelAnimationFrame(frame.current);frame.current=null;};
 const snap=()=>{stop();for(const slot of CLOTHING_SLOTS)positions.current[slot.id]={position:target(slot.id),velocity:0};paint();};
 const advance=(now:number)=>{
  if(!mounted.current||!enabled.current){snap();return;}let settled=true;
  for(const slot of CLOTHING_SLOTS){const next=stepClothingDrawer(positions.current[slot.id],target(slot.id),last.current?(now-last.current)/1000:1/60);positions.current[slot.id]=next;settled&&=next.settled;}last.current=now;paint();
  if(settled||now-started.current>=450){snap();return;}frame.current=requestAnimationFrame(advance);
 };
 const aim=()=>{if(!enabled.current){snap();return;}started.current=performance.now();if(frame.current===null){last.current=0;frame.current=requestAnimationFrame(advance);}};
 useEffect(()=>{mounted.current=true;const media=window.matchMedia('(prefers-reduced-motion: reduce)');const sync=()=>{enabled.current=!props.still&&!media.matches;if(!enabled.current)snap();};sync();media.addEventListener('change',sync);return()=>{mounted.current=false;enabled.current=false;media.removeEventListener('change',sync);stop();};},[props.still]);
 useEffect(()=>{aim();},[open,activeSlot]);
 return <ClothingDrawerRackView {...props} activeSlot={activeSlot} open={open} onToggle={()=>setOpen(value=>!value)} onSlot={slot=>{setOpen(true);props.onSlot(slot);}} sceneRef={scene} positions={positions.current}/>;
}

export type ClothingCareEntry={id:string;title:string;note:string;steps:string[]};
type BookProps={entries:ClothingCareEntry[];selectedId:string;still:boolean;onGroup:(id:string)=>void;onGuide:(id:string)=>void};
export function ClothingCareBookView({entries,selectedId,still,stepIndex,all,onGroup,onGuide,onPrevious,onNext,onMode}:BookProps&{stepIndex:number;all:boolean;onPrevious:()=>void;onNext:()=>void;onMode:()=>void}){
 const current=clothingCareStep(entries,selectedId,stepIndex);if(!current)return null;
 const {entry,index,count,text}=current;
 return <section className={'clothing-care-book'+(all?' is-all':'')}>
  <div className="clothing-material-heading"><div><span className="clothing-kicker">CARE FILE / SỔ CHĂM ĐỒ</span><h3>Chăm từng chút. Mặc lâu hơn.</h3></div><button type="button" className="clothing-material-toggle" aria-label={all?'Xem hướng dẫn từng bước':'Xem toàn bộ hướng dẫn chăm đồ'} aria-pressed={all} onClick={onMode}><BookOpen size={16}/>{all?'Từng bước':'Xem tất cả'}</button></div>
  <div className="clothing-chips" aria-label="Chọn nhóm chăm đồ">{entries.map(item=><button type="button" key={item.id} aria-pressed={entry.id===item.id} onClick={()=>onGroup(item.id)}>{item.title}</button>)}</div>
  {all?<ClothingCareNotes {...entry}/>:<>
   <div className="clothing-care-book-caption"><span><strong>{entry.title}</strong><small>{entry.note}</small></span><ClothingSticker id="doc-nhan"/></div>
   {count>0?<ClothingPhysicalSurface material="paper" still={still} className="clothing-care-book-surface"><div className="clothing-care-book-scene">
    <span className="clothing-care-book-ground" aria-hidden="true"/><div className="clothing-care-book-cover" aria-hidden="true"><i/><i/><i/></div>
    <div className="clothing-care-book-leaf" key={entry.id+':'+index}><ClothingSolidCard front={<>
     <i className="clothing-care-book-hole hole-left" aria-hidden="true"/><i className="clothing-care-book-hole hole-right" aria-hidden="true"/>
     <span className="clothing-care-book-page-top"><span>BƯỚC {String(index+1).padStart(2,'0')}</span><WashingMachine size={17}/></span>
     <p className="clothing-care-book-instruction">{text}</p><span className="clothing-care-book-page-foot">ĐỌC NHÃN TRƯỚC · {index+1}/{count}</span>
    </>} back={<span className="clothing-care-book-page-back">CHĂM ĐỒ<br/>THEO NHÃN.</span>}/></div>
    <span className="clothing-care-book-ring ring-left" aria-hidden="true"/><span className="clothing-care-book-ring ring-right" aria-hidden="true"/>
   </div></ClothingPhysicalSurface>:<p className="clothing-caption">Nhóm này chưa có bước hướng dẫn.</p>}
   <div className="clothing-care-book-navigation"><button type="button" className="clothing-round" aria-label="Xem bước chăm đồ trước" disabled={!current.previous} onClick={onPrevious}><ChevronLeft size={19}/></button><span aria-live="polite">{count?'Bước '+(index+1)+' / '+count:'Chưa có bước'}</span><button type="button" className="clothing-round" aria-label="Xem bước chăm đồ tiếp theo" disabled={!current.next} onClick={onNext}><ChevronRight size={19}/></button></div>
  </>}
  <button type="button" className="clothing-secondary clothing-full" aria-label={'Mở cẩm nang chăm đồ cho '+entry.title} onClick={()=>onGuide(clothingCareGuideId(entry.id))}><BookOpen size={17}/>Mở cẩm nang liên quan<ArrowRight size={16}/></button>
  <p className="clothing-caption">Lật trang chỉ đổi bước đang xem. Ghi Sẵn sàng ở phần món đồ khi bạn đã kiểm tra xong.</p>
 </section>;
}

export function ClothingCareBook(props:BookProps){
 const [pages,setPages]=useState<Record<string,number>>({}),[all,setAll]=useState(false),index=pages[props.selectedId]||0;
 const turn=(step:number)=>setPages(current=>{const next=clothingCareStep(props.entries,props.selectedId,current[props.selectedId]||0,step);return {...current,[props.selectedId]:next?.index||0};});
 return <ClothingCareBookView {...props} stepIndex={index} all={all} onPrevious={()=>turn(-1)} onNext={()=>turn(1)} onMode={()=>setAll(value=>!value)}/>;
}
