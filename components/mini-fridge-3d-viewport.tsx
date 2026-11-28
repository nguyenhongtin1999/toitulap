'use client';
import {useEffect,useId,useRef,useState,type ReactNode} from 'react';
import {ChevronDown,RotateCcw,ScanSearch,ZoomIn,ZoomOut} from 'lucide-react';
import {fitMiniFridgeFallbackAnchor} from '../lib/mini-fridge-figure.mjs';
import type {FridgeMarker} from '../lib/mini-fridge-learning';
import {fridgeBusy,type FridgeState} from '../lib/mini-fridge-state';
import {createPacking3DInput,PACKING_3D_ZOOM} from '../lib/packing-3d-camera.mjs';
import {MINI_FRIDGE_3D_HOME,MINI_FRIDGE_3D_VIEWS,normalizeMiniFridge3DCamera} from '../lib/mini-fridge-3d-camera.mjs';
import {SmartModelGuide,useSmartModelGuide} from './smart-model-guide';
import {modelGuideName} from '../lib/model-guide-placement.mjs';
type View={yaw:number;pitch:number;zoom:number;panX:number;panY:number;panZ:number};
type Renderer=ReturnType<typeof import('../lib/mini-fridge-3d-renderer.mjs').createMiniFridge3DRenderer>;
type Props={frame:FridgeState&{colour:string;decoration:string};suspended:boolean;onAction:(event:string)=>void;children:ReactNode;guidance?:ReactNode;marker?:FridgeMarker|null;fallbackAnchor?:{x:number;y:number}|null};

export function MiniFridge3DViewport({frame,suspended,onAction,children,guidance,marker=null,fallbackAnchor=null}:Props){
 const help='fridge-3d-help-'+useId().replace(/[^a-zA-Z0-9_-]/g,''),stage=useRef<HTMLDivElement>(null),canvas=useRef<HTMLCanvasElement>(null),instance=useRef<Renderer|null>(null);
 const camera=useRef<View>({...MINI_FRIDGE_3D_HOME}),saved=useRef<View|null>(null),visible=useRef(true),pending=useRef(0),pressed=useRef<string|null>(null),paint=useRef<(immediate?:boolean)=>void>(()=>{});
 const guide=useSmartModelGuide(stage,marker?.target,fridgeBusy(frame));
 const [view,setView]=useState<View>({...MINI_FRIDGE_3D_HOME}),[status,setStatus]=useState<'loading'|'ready'|'fallback'>('loading'),[attempt,setAttempt]=useState(0),[inspecting,setInspecting]=useState(false);
 const latest=useRef({frame,suspended,onAction,inspecting,status,marker,fallbackAnchor});latest.current={frame,suspended,onAction,inspecting,status,marker,fallbackAnchor};
 const selected=frame.items.find(i=>i.id===frame.selected),busy=fridgeBusy(frame);
 const placeMarker=(anchor:{x:number;y:number}|null,fallback=false,outline:{x:number;y:number}[][]|null=null)=>{
  if(fallback){const box=stage.current?.getBoundingClientRect?.();anchor=fitMiniFridgeFallbackAnchor(anchor,box?.width||330,box?.height||350);}
  // Door handles need no visual annotation, in either native 3D or the SVG fallback.
  const target=latest.current.marker?.target;
  guide.place(anchor,outline,!!target&&target!=='door'&&target!=='freezer'&&!latest.current.suspended&&!latest.current.inspecting&&visible.current&&!document.hidden,fallback);
 };
 const renderView=()=>({...camera.current,inspectionId:latest.current.inspecting?latest.current.frame.selected:undefined});
 const changeView=(value:View)=>{const next=normalizeMiniFridge3DCamera(value);camera.current=next;setView(next);paint.current();};
 const canInteract=()=>latest.current.status==='ready'&&!latest.current.suspended&&visible.current&&!document.hidden;
 const input=useRef<ReturnType<typeof createPacking3DInput>|null>(null);
 if(!input.current)input.current=createPacking3DInput({getView:()=>camera.current,setView:changeView,
  getSize:()=>{const r=stage.current?.getBoundingClientRect();return {width:r?.width||330,height:r?.height||340,worldHeight:instance.current?.span||160};},
  onTap:()=>{if(canInteract()&&pressed.current)latest.current.onAction(pressed.current);}
 });
 useEffect(()=>{
  const element=canvas.current,container=stage.current;if(!element||!container)return;
  let closed=false,last=0;const preference=window.matchMedia('(prefers-reduced-motion: reduce)');
  const canPaint=()=>!closed&&!!instance.current&&!latest.current.suspended&&visible.current&&!document.hidden;
  const stop=()=>{cancelAnimationFrame(pending.current);pending.current=0;last=0;pressed.current=null;input.current?.cancel();};
  const fallback=()=>{stop();instance.current?.dispose();instance.current=null;if(!closed)setStatus('fallback');};
  const draw=(now=performance.now())=>{
   pending.current=0;if(!canPaint())return;const box=container.getBoundingClientRect();if(box.width<1||box.height<1)return;
   try{const renderer=instance.current!;renderer.draw(latest.current.frame,renderView(),box.width,box.height);
    if(preference.matches){renderer.settle();renderer.draw(latest.current.frame,renderView(),box.width,box.height);last=0;}
    else{const dt=last?Math.max(0,Math.min(.075,(now-last)/1000)):1/60;last=now;renderer.step(dt);if(renderer.moving){renderer.draw(latest.current.frame,renderView(),box.width,box.height);pending.current=requestAnimationFrame(draw);}else{renderer.draw(latest.current.frame,renderView(),box.width,box.height);last=0;}}
    const anchor=latest.current.marker?renderer.guideAnchor(latest.current.marker.target):null;placeMarker(anchor,false,anchor&&!fridgeBusy(latest.current.frame)?renderer.guideOutline():null);
   }catch{fallback();}
  };
  paint.current=(immediate=false)=>{if(immediate){cancelAnimationFrame(pending.current);draw();}else if(canPaint()&&!pending.current)pending.current=requestAnimationFrame(draw);};
  const visibility=()=>{stop();if(canPaint())draw();else if(!instance.current)placeMarker(latest.current.fallbackAnchor,true);else placeMarker(null);};
  const resize=()=>{if(instance.current)paint.current();else placeMarker(latest.current.fallbackAnchor,true);},motion=()=>{stop();paint.current(true);};
  const lost=(event:Event)=>{event.preventDefault();fallback();};
  const restored=()=>{if(!closed)setAttempt(i=>i+1);};
  const wheel=(event:WheelEvent)=>{if(canInteract()&&(event.ctrlKey||event.metaKey)){event.preventDefault();input.current?.wheel(event.deltaY);}};
  const observer=typeof IntersectionObserver==='undefined'?null:new IntersectionObserver(entries=>{visible.current=!!entries[0]?.isIntersecting;visibility();},{threshold:.03});observer?.observe(container);
  const resizeObserver=typeof ResizeObserver==='undefined'?null:new ResizeObserver(resize);resizeObserver?.observe(container);
  document.addEventListener('visibilitychange',visibility);window.addEventListener('resize',resize);preference.addEventListener('change',motion);element.addEventListener('webglcontextlost',lost);element.addEventListener('webglcontextrestored',restored);element.addEventListener('wheel',wheel,{passive:false});
  setStatus('loading');
  void(async()=>{try{
   const context=element.getContext?.('webgl2',{alpha:true,antialias:true,preserveDrawingBuffer:true,powerPreference:'low-power'});if(!context||context.isContextLost())throw Error('WebGL2 unavailable');
   const {createMiniFridge3DRenderer}=await import('../lib/mini-fridge-3d-renderer.mjs');if(closed)return;
   instance.current=createMiniFridge3DRenderer(element,context);setStatus('ready');paint.current(true);
  }catch{if(!closed)fallback();}})();
  return()=>{closed=true;stop();observer?.disconnect();resizeObserver?.disconnect();document.removeEventListener('visibilitychange',visibility);window.removeEventListener('resize',resize);preference.removeEventListener('change',motion);element.removeEventListener('webglcontextlost',lost);element.removeEventListener('webglcontextrestored',restored);element.removeEventListener('wheel',wheel);instance.current?.dispose();instance.current=null;paint.current=()=>{};};
 },[attempt]);
 useEffect(()=>{if(suspended){cancelAnimationFrame(pending.current);pending.current=0;pressed.current=null;input.current?.cancel();}else paint.current(true);},[frame,suspended,inspecting]);
 useEffect(()=>{if(status!=='ready')placeMarker(fallbackAnchor,true);else{const anchor=marker?instance.current?.guideAnchor(marker.target)||null:null;placeMarker(anchor,false,anchor&&!busy?instance.current?.guideOutline()||null:null);}},[status,marker?.target,fallbackAnchor,suspended,inspecting]);
 const restore=()=>{if(saved.current){camera.current={...saved.current};setView({...saved.current});saved.current=null;}setInspecting(false);};
 useEffect(()=>{if(inspecting&&(!selected||busy||status!=='ready'))restore();},[busy,selected?.id,status,inspecting]);
 const toggle=()=>{if(!canInteract()||busy)return;if(inspecting)restore();else if(selected){saved.current={...camera.current};camera.current={...MINI_FRIDGE_3D_HOME,pitch:.82};setView({...camera.current});setInspecting(true);}};
 const key=(value:string)=>{if(!canInteract())return;if(value==='Home')changeView({...MINI_FRIDGE_3D_HOME,...(inspecting?{pitch:.82}:{})});else input.current?.key(value);};
 return <>
  <div className="fm-viewport" data-fridge-spatial={status} data-fridge-inspecting={inspecting||undefined} ref={stage}>
   {children}
   <canvas ref={canvas} role="img" tabIndex={status==='ready'?0:-1} aria-hidden={status!=='ready'} aria-describedby={help} aria-label={(inspecting?'Xem gần '+selected?.name:'Tủ lạnh mini 3D hai cửa, hai tay nắm bên trái. Ngăn mát '+(frame.target?'mở':'đóng')+', ngăn đông '+(frame.freezerTarget?'mở':'đóng'))+'. Kéo để xoay 360 độ; hai ngón để thu phóng.'}
    onPointerDown={e=>{if(!canInteract()||e.button!==0)return;const box=stage.current?.getBoundingClientRect();pressed.current=box?.width?instance.current?.pick((e.clientX-box.left)/box.width*2-1,-(e.clientY-box.top)/box.height*2+1)||null:null;if(input.current?.down(e)){pressed.current=null;e.preventDefault();}try{e.currentTarget.setPointerCapture(e.pointerId);}catch{}}}
    onPointerMove={e=>{if(canInteract()&&input.current?.move(e))e.preventDefault();}} onPointerUp={e=>{if(canInteract()&&input.current?.up(e))e.preventDefault();pressed.current=null;}}
    onPointerCancel={()=>{pressed.current=null;input.current?.cancel();}} onLostPointerCapture={()=>{pressed.current=null;input.current?.cancel();}}
    onKeyDown={e=>{if(!canInteract())return;if(e.key==='Home'){e.preventDefault();key('Home');}else if(input.current?.key(e.key))e.preventDefault();}}/>
   <SmartModelGuide guide={guide} id={help+'-guide'} name={modelGuideName('fridge',marker?.target,frame.items)} actionLabel={'Chạm mô hình: '+(marker?.label||'Bộ phận đang học')} pointClass="fm-guide-marker" targetAttribute={{'data-fridge-guide-target':marker?.target}} disabled={suspended||busy||!marker?.action} onAction={()=>{if(marker?.action&&!suspended&&!busy)onAction(marker.action);}}/>
   {marker&&status==='ready'&&!inspecting&&<button type="button" data-guide-obstacle className="fm-guide-front" aria-label="Nhìn bộ phận từ phía trước" disabled={suspended||busy} onClick={()=>{if(canInteract())changeView({...MINI_FRIDGE_3D_HOME,yaw:0,pitch:.12});}}>Xem phía trước</button>}
   <span className="fm-spatial-badge" data-guide-obstacle aria-hidden="true">{status==='ready'?(inspecting?'CHI TIẾT · 360°':'3D · 360°'):status==='loading'?'ĐANG MỞ 3D…':'GÓC NHÌN MINH HOẠ'}</span>
  </div>
  {guidance}
  {status==='ready'?<details className="fm-spatial-tools">
   <summary>Góc nhìn &amp; thu phóng<span>360°<ChevronDown size={15}/></span></summary>
   <div className="fm-spatial-panel">
   <div className="fm-view-row"><div className="fm-view-presets" role="group" aria-label="Các mặt tủ lạnh">{MINI_FRIDGE_3D_VIEWS.map(p=><button type="button" key={p.id} disabled={suspended} aria-label={'Xem mặt '+p.label.toLowerCase()+' tủ lạnh'} aria-pressed={Math.abs(view.yaw-p.yaw)<.001} onClick={()=>{if(canInteract())changeView({...view,yaw:p.yaw,pitch:inspecting?.55:.12,panX:0,panY:0,panZ:0});}}>{p.label}</button>)}</div><button type="button" disabled={suspended} aria-label="Đặt lại góc nhìn tủ lạnh" onClick={()=>key('Home')}><RotateCcw size={15}/></button></div>
   <div className="fm-view-row"><p id={help}>Kéo xoay · Hai ngón thu phóng</p><div className="fm-zoom" role="group" aria-label="Thu phóng tủ lạnh"><button type="button" aria-label="Thu nhỏ tủ lạnh" disabled={suspended||view.zoom<=PACKING_3D_ZOOM[0]} onClick={()=>key('-')}><ZoomOut size={15}/></button><output aria-label="Tỷ lệ phóng tủ lạnh">{Math.round(view.zoom*100)}%</output><button type="button" aria-label="Phóng to tủ lạnh" disabled={suspended||view.zoom>=PACKING_3D_ZOOM.at(-1)!} onClick={()=>key('+')}><ZoomIn size={15}/></button></div></div>
   <div className="fm-detail-row"><span>{inspecting?selected?.name:'Hộp tự ổn định khi đặt xuống'}</span><button type="button" aria-label={inspecting?'Trở lại toàn bộ tủ lạnh':'Xem gần món đang chọn'} aria-pressed={inspecting} disabled={suspended||busy||!selected} onClick={toggle}><ScanSearch size={15}/>{inspecting?'Toàn bộ tủ':'Xem gần'}</button></div>
   </div>
  </details>:<p className="fm-spatial-fallback" id={help}>{status==='loading'?'Đang chuẩn bị mô hình tương tác.':'Thiết bị chưa mở được 3D; bạn vẫn có thể thực hành trên hình minh hoạ.'}{status==='fallback'&&<button type="button" disabled={suspended} onClick={()=>setAttempt(i=>i+1)}>Thử lại 3D</button>}</p>}
 </>;
}
