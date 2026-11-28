'use client';
import {useEffect,useId,useRef,useState,type ReactNode} from 'react';
import {RotateCcw,ZoomIn,ZoomOut,Hand,ScanSearch} from 'lucide-react';
import type {Packing} from '../lib/life-tools';
import {isPackingFigureItem,packingFigureKind,type PackingFigureFlight} from '../lib/packing-figure-state.mjs';
import {packingItemImage} from '../lib/packing-visuals.mjs';
import {createPacking3DInput,normalizePacking3DCamera,PACKING_3D_HOME,packing3DSpan,PACKING_3D_VIEWS,PACKING_3D_ZOOM} from '../lib/packing-3d-camera.mjs';
type Frame={packing:Packing;selectedId?:string;zone:string;open:number;laid:number;flight:PackingFigureFlight|null;appearance?:{colour:string;decoration:string}};
type Camera={yaw:number;pitch:number;zoom:number;panX:number;panY:number;panZ:number};
type Action={zone?:string;item?:string;lid?:boolean};
type Props={frame:Frame;suspended:boolean;label:string;onAction:(action:Action)=>void;onReadyChange?:(ready:boolean)=>void;children:ReactNode};
type Renderer=ReturnType<typeof import('../lib/packing-3d-renderer.mjs').createPacking3DRenderer>;

export function Packing3DViewport({frame,suspended,label,onAction,onReadyChange,children}:Props){
 const id='packing-spatial-'+useId().replace(/[^a-zA-Z0-9_-]/g,''),stage=useRef<HTMLDivElement>(null),canvas=useRef<HTMLCanvasElement>(null);
 const instance=useRef<Renderer|null>(null),camera=useRef<Camera>({...PACKING_3D_HOME}),visible=useRef(true),paint=useRef<(immediate?:boolean)=>void>(()=>{}),pending=useRef(0);
 const [inspecting,setInspecting]=useState(false),savedCamera=useRef<Camera|null>(null);
 const latest=useRef({frame,suspended,onAction,inspecting});latest.current={frame,suspended,onAction,inspecting};
 const selected=frame.packing.items.find(item=>item.id===frame.selectedId),renderView=()=>({...camera.current,inspectionId:latest.current.inspecting?latest.current.frame.selectedId:undefined});
 const [view,setView]=useState<Camera>({...PACKING_3D_HOME}),[status,setStatus]=useState<'loading'|'ready'|'fallback'>('loading'),[attempt,setAttempt]=useState(0),[physicsNote,setPhysicsNote]=useState('Trọng lực · Va chạm · Vải đàn hồi');
 const input=useRef<ReturnType<typeof createPacking3DInput>|null>(null);
 if(!input.current)input.current=createPacking3DInput({
  getView:()=>camera.current,
  setView:(value:Camera)=>{const next=normalizePacking3DCamera(value);camera.current=next;setView(next);paint.current();},
  getSize:()=>{const r=stage.current?.getBoundingClientRect();return {width:r?.width||320,height:r?.height||290,worldHeight:latest.current.inspecting?(instance.current?.span||30):packing3DSpan(latest.current.frame.laid)};},
  onTap:(x:number,y:number)=>{const rect=stage.current?.getBoundingClientRect();if(!rect?.width||!instance.current)return;const action=instance.current.pick((x-rect.left)/rect.width*2-1,-(y-rect.top)/rect.height*2+1);if(action)latest.current.onAction(action);}
 });
 const canInteract=()=>status==='ready'&&!suspended&&visible.current&&!document.hidden;
 useEffect(()=>{onReadyChange?.(status==='ready');},[status,onReadyChange]);
 useEffect(()=>{
  const element=canvas.current,container=stage.current;if(!element||!container)return;
  let closed=false,lastTime=0;const preference=window.matchMedia('(prefers-reduced-motion: reduce)');const canPaint=()=>!closed&&!!instance.current&&!latest.current.suspended&&visible.current&&!document.hidden;
  const stop=()=>{cancelAnimationFrame(pending.current);pending.current=0;lastTime=0;input.current?.cancel();};
  const draw=(now=performance.now())=>{pending.current=0;if(!canPaint())return;const box=container.getBoundingClientRect();if(box.width<1||box.height<1)return;try{
   const renderer=instance.current!;renderer.draw(latest.current.frame,renderView(),box.width,box.height);
   if(preference.matches){renderer.settle();renderer.draw(latest.current.frame,renderView(),box.width,box.height);lastTime=0;}
   else{const dt=lastTime?Math.max(0,Math.min(.075,(now-lastTime)/1000)):1/60;lastTime=now;if(renderer.step(dt)){renderer.draw(latest.current.frame,renderView(),box.width,box.height);if(!pending.current)pending.current=requestAnimationFrame(draw);}else lastTime=0;}
  }catch{stop();instance.current?.dispose();instance.current=null;if(!closed)setStatus('fallback');}};
  paint.current=(immediate=false)=>{if(immediate){cancelAnimationFrame(pending.current);draw();}else if(canPaint()&&!pending.current)pending.current=requestAnimationFrame(draw);};
  const visibility=()=>{stop();if(!canPaint())instance.current?.settle();else draw();};
  const motion=()=>{if(preference.matches){instance.current?.settle();stop();}paint.current(true);};
  const resize=()=>paint.current();
  const lost=(event:Event)=>{event.preventDefault();stop();instance.current?.dispose();instance.current=null;if(!closed)setStatus('fallback');};
  const restored=()=>{if(!closed)setAttempt(value=>value+1);};
  const wheel=(event:WheelEvent)=>{if(canPaint()&&(event.ctrlKey||event.metaKey)){event.preventDefault();input.current?.wheel(event.deltaY);}};
  const observer=typeof IntersectionObserver==='undefined'?null:new IntersectionObserver(entries=>{visible.current=!!entries[0]?.isIntersecting;visibility();},{threshold:.05});observer?.observe(container);
  const resizeObserver=typeof ResizeObserver==='undefined'?null:new ResizeObserver(resize);resizeObserver?.observe(container);
  preference.addEventListener('change',motion);document.addEventListener('visibilitychange',visibility);window.addEventListener('resize',resize);element.addEventListener('webglcontextlost',lost);element.addEventListener('webglcontextrestored',restored);element.addEventListener('wheel',wheel,{passive:false});
  setStatus('loading');
  void (async()=>{
   try{
    if(typeof element.getContext!=='function')throw Error('WebGL2 unavailable');
    const context=element.getContext('webgl2',{alpha:true,antialias:true,preserveDrawingBuffer:true,powerPreference:'low-power'});if(!context||context.isContextLost())throw Error('WebGL2 unavailable');
    const {createPacking3DRenderer}=await import('../lib/packing-3d-renderer.mjs');if(closed)return;
    instance.current=createPacking3DRenderer(element,context,{onInvalidate:()=>paint.current()});const box=container.getBoundingClientRect();instance.current.draw(latest.current.frame,renderView(),Math.max(1,box.width),Math.max(1,box.height));if(instance.current){setStatus('ready');if(instance.current.moving)paint.current();}
   }catch{if(!closed){instance.current?.dispose();instance.current=null;setStatus('fallback');}}
  })();
  return()=>{closed=true;stop();observer?.disconnect();resizeObserver?.disconnect();preference.removeEventListener('change',motion);document.removeEventListener('visibilitychange',visibility);window.removeEventListener('resize',resize);element.removeEventListener('webglcontextlost',lost);element.removeEventListener('webglcontextrestored',restored);element.removeEventListener('wheel',wheel);instance.current?.dispose();instance.current=null;paint.current=()=>{};};
 },[attempt]);
 useEffect(()=>{if(suspended){instance.current?.settle();cancelAnimationFrame(pending.current);pending.current=0;input.current?.cancel();}else paint.current(true);},[frame.packing.items,frame.selectedId,frame.zone,frame.open,frame.laid,frame.flight?.id,frame.flight?.progress,frame.appearance?.colour,frame.appearance?.decoration,suspended,inspecting]);
 const restoreCase=()=>{if(savedCamera.current){camera.current={...savedCamera.current};setView({...savedCamera.current});savedCamera.current=null;}setInspecting(false);};
 useEffect(()=>{if(inspecting&&(!selected||frame.flight))restoreCase();else if(inspecting){camera.current={...PACKING_3D_HOME,yaw:Math.PI*1.75,pitch:.8};setView({...camera.current});paint.current(true);}},[frame.flight?.id,selected?.id]);
 const toggleInspect=()=>{if(suspended||frame.flight)return;if(inspecting)restoreCase();else if(selected){savedCamera.current={...camera.current};camera.current={...PACKING_3D_HOME,yaw:Math.PI*1.75,pitch:.8};setView({...camera.current});setInspecting(true);}};
 const key=(value:string)=>{if(canInteract()){input.current?.key(value);paint.current(true);}};
 return <>
  <div className="pcf-stage" data-spatial={status} data-detail={inspecting||undefined} ref={stage}>
   {children}
   <canvas ref={canvas} role="img" tabIndex={status==='ready'?0:-1} aria-hidden={status!=='ready'} aria-label={(inspecting?'Xem gần '+selected?.title+'.':label)+' Kéo ngang để xoay 360 độ. Chụm hai ngón để thu phóng.'} aria-describedby={id}
    onPointerDown={event=>{if(!canInteract()||event.button!==0)return;if(input.current?.down(event))event.preventDefault();try{event.currentTarget.setPointerCapture(event.pointerId);}catch{}}}
    onPointerMove={event=>{if(canInteract()&&input.current?.move(event))event.preventDefault();}}
    onPointerUp={event=>{if(canInteract()){if(input.current?.up(event))event.preventDefault();paint.current(true);}}}
    onPointerCancel={()=>input.current?.cancel()} onLostPointerCapture={()=>input.current?.cancel()}
    onKeyDown={event=>{if(canInteract()&&input.current?.key(event.key)){event.preventDefault();paint.current(true);}}}/>
   {inspecting&&status!=='ready'&&selected&&<img className="pcf-detail-image" src={packingItemImage({...selected,kind:packingFigureKind(selected)})} alt={'Xem gần '+selected.title} width={512} height={416}/> }
   {status==='ready'&&<span className="pcf-3d-badge" aria-hidden="true">{inspecting?'Xem gần · 360°':'3D · 360°'}</span>}
   {status==='loading'&&<span className="pcf-3d-loading" role="status">Đang mở mô hình 3D…</span>}
  </div>
  {selected&&<div className="pcf-detail-toggle"><span>{inspecting?selected.title:'Xem rõ chất liệu và từng chi tiết'}</span><button type="button" aria-label={inspecting?'Trở lại toàn bộ vali':'Xem gần vật dụng'} aria-pressed={inspecting} disabled={suspended||!!frame.flight} onClick={toggleInspect}><ScanSearch size={15} aria-hidden="true"/>{inspecting?'Toàn bộ vali':'Xem gần'}</button></div>}
  {status==='ready'?<div className="pcf-spatial">
   <p id={id}>Kéo để xoay · Hai ngón để thu phóng, dịch chuyển</p>
   <div className="pcf-view-tools">
    <div className="pcf-view-presets" role="group" aria-label="Xem các mặt vali">{PACKING_3D_VIEWS.map(item=><button key={item.id} type="button" aria-label={'Xem mặt '+item.label.toLowerCase()+' vali'} aria-pressed={Math.abs(view.yaw-item.yaw)<.001} onClick={()=>{if(canInteract()){input.current?.preset(item.id);paint.current(true);}}}>{item.label}</button>)}</div>
    <div className="pcf-zoom-tools" role="group" aria-label="Thu phóng mô hình vali"><button type="button" aria-label="Thu nhỏ vali" disabled={view.zoom<=PACKING_3D_ZOOM[0]+1e-6} onClick={()=>key('-')}><ZoomOut size={16} aria-hidden="true"/></button><output aria-label="Tỷ lệ phóng to">{Math.round(view.zoom*100)}%</output><button type="button" aria-label="Phóng to vali" disabled={view.zoom>=PACKING_3D_ZOOM[PACKING_3D_ZOOM.length-1]-1e-6} onClick={()=>key('+')}><ZoomIn size={16} aria-hidden="true"/></button></div>
    <button type="button" className="pcf-camera-home" aria-label="Đặt lại góc nhìn vali" onClick={()=>key('Home')}><RotateCcw size={15} aria-hidden="true"/></button>
   </div>
   <div className="pcf-physics-tools"><span role="status" aria-live="polite">{physicsNote}</span><button type="button" disabled={suspended||inspecting||!!frame.flight||frame.open<.999||frame.laid<1||!frame.packing.items.some(item=>isPackingFigureItem(item)&&item.state==='PACKED')} onClick={()=>{if(canInteract()&&instance.current?.nudge()){setPhysicsNote('Đã rung nhẹ · Đồ tự ổn định theo trọng lực');paint.current();}}}><Hand size={14} aria-hidden="true"/>Rung nhẹ</button></div>
  </div>:status==='fallback'?<p className="pcf-3d-fallback" id={id}>Chưa mở được 3D trên thiết bị này. <button type="button" onClick={()=>setAttempt(value=>value+1)}>Thử lại 3D</button></p>:null}
 </>;
}
