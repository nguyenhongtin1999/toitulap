'use client';
import {useEffect,useRef,useState,type CSSProperties,type ReactNode,type PointerEvent as ReactPointerEvent,type MouseEvent as ReactMouseEvent} from 'react';
import {ChevronDown,ChevronUp,NotebookPen,UnfoldVertical} from 'lucide-react';
import {clothingRestPose,clothingRestSpring,stepClothingSpring,clothingDragIntent,clothingSwipeDirection,clothingDragPose,clothingHoverPose,clothingPoseStyle,clothingMaterialMotion,clothingBlockPointerClick,clothingSwatchAngle} from '../lib/clothing-physics.mjs';

type Material='print'|'paper'|'fabric'|'metal';
type Direction='next'|'previous';
type Gesture={id:number;startX:number;startY:number;lastX:number;lastAt:number;velocity:number;horizontal:boolean};

/** One surface, one short-lived RAF loop; scroll, keyboard and action buttons stay native. */
export function ClothingPhysicalSurface({children,material='paper',still=false,swipe,drag=false,dragSelector,resetKey,className=''}:{children:ReactNode;material?:Material;still?:boolean;swipe?:(direction:Direction)=>void;drag?:boolean;dragSelector?:string;resetKey?:string;className?:string}){
 const draggable=drag||!!swipe;
 const node=useRef<HTMLDivElement>(null),spring=useRef(clothingRestSpring()),target=useRef(clothingRestPose()),frame=useRef<number|null>(null),started=useRef(0),lastFrame=useRef(0),enabled=useRef(false),gesture=useRef<Gesture|null>(null),suppressUntil=useRef(0),mounted=useRef(false);
 const [motion,setMotion]=useState(false);
 const paint=()=>{if(!node.current)return;const values=clothingPoseStyle(spring.current.position);node.current.style.transform=values.transform;node.current.style.setProperty('--material-light-x',values.lightX);node.current.style.setProperty('--material-light-y',values.lightY);node.current.style.setProperty('--material-metal-angle',values.metalAngle);node.current.style.setProperty('--material-shadow-y',values.shadowY);node.current.style.setProperty('--material-shadow-blur',values.shadowBlur);node.current.style.setProperty('--material-shadow-opacity',values.shadowOpacity);};
 const stop=()=>{if(frame.current!==null)cancelAnimationFrame(frame.current);frame.current=null;spring.current=clothingRestSpring();target.current=clothingRestPose();paint();};
 const release=()=>{const current=gesture.current;gesture.current=null;if(current&&node.current?.hasPointerCapture(current.id))node.current.releasePointerCapture(current.id);};
 const advance=(now:number)=>{
  if(!mounted.current||!enabled.current){stop();return;}
  const state=stepClothingSpring(spring.current,target.current,lastFrame.current?(now-lastFrame.current)/1000:1/60,material);spring.current={position:state.position,velocity:state.velocity};lastFrame.current=now;paint();
  if(state.settled||now-started.current>=450){spring.current={position:{...target.current},velocity:clothingRestPose()};paint();frame.current=null;return;}
  frame.current=requestAnimationFrame(advance);
 };
 const aim=(pose:ReturnType<typeof clothingRestPose>)=>{if(!enabled.current)return;target.current=pose;started.current=performance.now();if(frame.current===null){lastFrame.current=0;frame.current=requestAnimationFrame(advance);}};
 useEffect(()=>{
  mounted.current=true;const media=window.matchMedia('(prefers-reduced-motion: reduce)');
  const sync=()=>{enabled.current=clothingMaterialMotion(still,media.matches);setMotion(enabled.current);if(!enabled.current){release();stop();suppressUntil.current=0;}};
  sync();media.addEventListener('change',sync);
  return()=>{mounted.current=false;enabled.current=false;media.removeEventListener('change',sync);release();stop();};
 },[still]);
 useEffect(()=>{release();if(enabled.current)aim(clothingRestPose());else stop();},[resetKey]);
 const interactiveTarget=(event:ReactPointerEvent<HTMLDivElement>)=>{const element=event.target as Element;const control=element.closest?.('button,a,input,textarea,select,summary');if(!draggable)return !!control?.matches('input,textarea,select,summary');return !!control&&(!dragSelector||!control.matches(dragSelector));};
 const down=(event:ReactPointerEvent<HTMLDivElement>)=>{
  if(!enabled.current||!event.isPrimary||event.button!==0||interactiveTarget(event)||gesture.current&&gesture.current.id!==event.pointerId)return;suppressUntil.current=0;
  if(!draggable){aim({...clothingRestPose(),lift:1,tiltX:1});return;}
  gesture.current={id:event.pointerId,startX:event.clientX,startY:event.clientY,lastX:event.clientX,lastAt:event.timeStamp,velocity:0,horizontal:false};
 };
 const move=(event:ReactPointerEvent<HTMLDivElement>)=>{
  if(!enabled.current)return;const current=gesture.current;
  if(current&&current.id===event.pointerId){
   const dx=event.clientX-current.startX,dy=event.clientY-current.startY,intent=clothingDragIntent(dx,dy);
   if(!current.horizontal){if(intent==='wait')return;if(intent==='vertical'){release();aim(clothingRestPose());return;}current.horizontal=true;event.currentTarget.setPointerCapture(event.pointerId);}
   const elapsed=event.timeStamp-current.lastAt;if(elapsed>0)current.velocity=(event.clientX-current.lastX)/elapsed;current.lastX=event.clientX;current.lastAt=event.timeStamp;aim(clothingDragPose(dx,dy,material));return;
  }
  if(event.pointerType==='mouse'&&!interactiveTarget(event)){const rect=event.currentTarget.getBoundingClientRect();if(rect.width&&rect.height)aim(clothingHoverPose(((event.clientX-rect.left)/rect.width-.5)*2,((event.clientY-rect.top)/rect.height-.5)*2,material));}
 };
 const up=(event:ReactPointerEvent<HTMLDivElement>)=>{
  const current=gesture.current;
  if(current&&current.id!==event.pointerId)return;
  if(current?.id===event.pointerId){
   const direction=current.horizontal?clothingSwipeDirection(event.clientX-current.startX,event.clientY-current.startY,event.timeStamp-current.lastAt<100?current.velocity:0):null;
   if(current.horizontal)suppressUntil.current=Date.now()+450;release();aim(clothingRestPose());if(direction)swipe?.(direction);return;
  }
  aim(clothingRestPose());
 };
 const cancel=()=>{if(gesture.current?.horizontal)suppressUntil.current=Date.now()+450;release();aim(clothingRestPose());};
 const click=(event:ReactMouseEvent<HTMLDivElement>)=>{if(clothingBlockPointerClick(event.detail,Date.now(),suppressUntil.current,!dragSelector||!!(event.target as Element).closest?.(dragSelector))){event.preventDefault();event.stopPropagation();suppressUntil.current=0;}};
 return <div className={'clothing-physical-surface material-'+material+(swipe?' can-swipe':'')+(draggable?' can-drag':'')+(className?' '+className:'')} data-material-motion={motion?'on':'off'}><div ref={node} className="clothing-physical-body" onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={event=>{if(!gesture.current||gesture.current.id===event.pointerId)cancel();}} onLostPointerCapture={event=>{if(gesture.current?.id===event.pointerId)cancel();}} onPointerLeave={()=>{if(gesture.current&&!gesture.current.horizontal)release();if(!gesture.current)aim(clothingRestPose());}} onClickCapture={click} onDragStartCapture={event=>{if(enabled.current&&draggable&&(!dragSelector||(event.target as Element).closest?.(dragSelector)))event.preventDefault();}}>{children}</div>{draggable&&<p className="clothing-physical-hint">{motion?(swipe?'Kéo ngang để đổi bộ · Thả tay để ảnh trở về':'Kéo nhẹ thẻ sang bên · Thả tay để thẻ trở về'):(swipe?'Dùng mũi tên để đổi bộ cảm hứng':'Dùng nút Lật thẻ để xem mặt sau')}</p>}</div>;
}

type Palette={id:string;title:string;colors:string[][]};
export function ClothingSwatchBookView({palettes,selectedId,spread,onToggle,children}:{palettes:Palette[];selectedId:string;spread:boolean;onToggle:()=>void;children?:ReactNode}){
 const selected=palettes.find(item=>item.id===selectedId)||palettes[0];
 if(!selected)return null;
 return <div className={'clothing-swatch-book'+(spread?' is-spread':'')}><div className="clothing-material-heading"><div><span className="clothing-kicker">BỘ MẪU / CHƠI VỚI MÀU</span><h3>Mở một chút cảm hứng.</h3></div><button type="button" className="clothing-material-toggle" aria-label={spread?'Gấp bộ mẫu màu':'Trải bộ mẫu màu'} aria-pressed={spread} onClick={onToggle}><UnfoldVertical size={17}/>{spread?'Gấp lại':'Trải mẫu'}</button></div><div className="clothing-swatch-fan" aria-hidden="true">{palettes.map((palette,index)=>{const angle=clothingSwatchAngle(index,palettes.length,spread);return <div className={'clothing-swatch-leaf'+(palette.id===selected.id?' is-selected':'')} key={palette.id} style={{'--fan-angle':angle+'deg','--fan-depth':palette.id===selected.id?20:index+1,'--fan-delay':index*.015+'s'} as CSSProperties}><span className="clothing-swatch-leaf-top">{palette.colors.map(([label,hex])=><i key={label} style={{backgroundColor:hex}}/>)}</span><strong>{palette.title}</strong><span className="clothing-swatch-leaf-code">MẶC GÌ / COLOR SAMPLE</span></div>;})}<span className="clothing-swatch-rivet"/><span className="clothing-swatch-ground"/></div><p className="clothing-swatch-selected"><strong>{selected.title}</strong><span>Chọn mẫu bên dưới để xem cách phối</span></p>{children}</div>;
}
export function ClothingSwatchBook({palettes,selectedId,children}:{palettes:Palette[];selectedId:string;children?:ReactNode}){
 const [spread,setSpread]=useState(false);
 return <ClothingSwatchBookView palettes={palettes} selectedId={selectedId} spread={spread} onToggle={()=>setSpread(value=>!value)}>{children}</ClothingSwatchBookView>;
}

export function ClothingOutfitMemoView({value,folded,onFold,onChange}:{value:string;folded:boolean;onFold:()=>void;onChange:(value:string)=>void}){
 return <section className={'clothing-outfit-memo'+(folded?' is-folded':'')}><div className="clothing-memo-binding" aria-hidden="true"><i/><i/></div><header><span><NotebookPen size={17}/><strong>Ghi chú bản phối</strong></span><button type="button" aria-label={folded?'Mở ghi chú bản phối':'Gấp ghi chú bản phối'} aria-expanded={!folded} onClick={onFold}>{folded?<ChevronDown size={17}/>:<ChevronUp size={17}/>}</button></header><div className="clothing-memo-page" hidden={folded}><label><span className="clothing-kicker">ĐỂ LẦN SAU NHỚ NHANH</span><textarea aria-label="Ghi chú bản phối" rows={4} maxLength={500} placeholder="Đổi giày, mang áo khoác mỏng…" value={value} onChange={event=>onChange(event.target.value)}/></label><small>{value.length}/500 ký tự · Bản đang phối</small></div>{folded&&<p className="clothing-memo-preview">{value||'Chưa ghi chú. Mở sổ để ghi điều muốn nhớ.'}</p>}<span className="clothing-memo-fold" aria-hidden="true"/></section>;
}
export function ClothingOutfitMemo({value,onChange}:{value:string;onChange:(value:string)=>void}){
 const [folded,setFolded]=useState(false);
 return <ClothingOutfitMemoView value={value} folded={folded} onFold={()=>setFolded(current=>!current)} onChange={onChange}/>;
}
