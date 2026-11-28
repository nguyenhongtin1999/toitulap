'use client';
import {useEffect,useId,useMemo,useRef,useState,type PointerEvent} from 'react';
import {ChevronLeft,ChevronRight,RotateCcw,ZoomIn,ZoomOut} from 'lucide-react';
import {createPacking3DInput,PACKING_3D_ZOOM} from '../lib/packing-3d-camera.mjs';
import {createLaundryMachineInput} from '../lib/laundry-machine-3d-input.mjs';
import {LAUNDRY_CAMERA_HOME,LAUNDRY_CAMERA_ZOOM_LEVELS} from '../lib/laundry-machine-camera.mjs';
import type {ModelDisplay,ModelDisplayView} from '../lib/profile-model-display';
import type {ModelDecor} from '../lib/profile-model-decor';
import type {ProfileModelId} from '../lib/profile-models';

type ViewInput={down:(e:PointerEvent<HTMLDivElement>)=>boolean;move:(e:PointerEvent<HTMLDivElement>)=>boolean;up:(e:PointerEvent<HTMLDivElement>)=>boolean;cancel:()=>void;wheel:(delta:number)=>void};
const emptyView:ModelDisplayView={yaw:0,pitch:0,zoom:1,panX:0,panY:0,panZ:0};
export function ProfileModelDisplay({id,name,look,onZoomChange}:{id:ProfileModelId;name:string;look:ModelDecor;onZoomChange:(zoom:number)=>void}){
  const canvas=useRef<HTMLCanvasElement>(null),root=useRef<HTMLDivElement>(null),renderer=useRef<ModelDisplay|null>(null),home=useRef({...emptyView}),view=useRef({...emptyView}),draw=useRef(()=>{}),changeCamera=useRef((next:ModelDisplayView)=>{}),latest=useRef({look,onZoomChange});latest.current={look,onZoomChange};
  const [status,setStatus]=useState<'loading'|'ready'|'svg'|'fallback'>('loading'),[attempt,setAttempt]=useState(0),[washerArt,setWasherArt]=useState({viewBox:'0 0 1 1',markup:''}),[zoom,setZoom]=useState(1);
  const scope='profile-exhibit-'+useId().replace(/[^a-zA-Z0-9_-]/g,''),levels:number[]=id==='washer'?[...LAUNDRY_CAMERA_ZOOM_LEVELS]:[...PACKING_3D_ZOOM],canTurn=status==='ready'||status==='svg',canZoom=status!=='loading';
  changeCamera.current=next=>{const value=Math.max(levels[0],Math.min(levels.at(-1)!,next.zoom));view.current={...next,yaw:canTurn?next.yaw:view.current.yaw,pitch:home.current.pitch,zoom:value,panX:0,panY:0,panZ:0};setZoom(value);latest.current.onZoomChange(value);draw.current();};
  const input=useMemo<ViewInput>(()=>{
    const options={getView:()=>view.current,setView:(v:ModelDisplayView)=>changeCamera.current(v),getSize:()=>{const r=root.current?.getBoundingClientRect();return {width:r?.width||300,height:r?.height||270,worldHeight:160};},onTap:()=>{}};
    if(id==='washer'){const source=createLaundryMachineInput(options);return {down:e=>source.down(e,null),move:source.move,up:source.up,cancel:source.cancel,wheel:source.wheel};}
    return createPacking3DInput(options);
  },[id]);
  useEffect(()=>{
    const element=canvas.current,container=root.current;if(!element||!container)return;
    let closed=false,visible=true,pending=0,booted=false,svgPaint:((v:ModelDisplayView)=>void)|null=null;
    const canPaint=()=>!closed&&visible&&!document.hidden;
    const stop=()=>{cancelAnimationFrame(pending);pending=0;input.cancel();};
    const fallback=()=>{stop();renderer.current?.dispose();renderer.current=null;if(!closed)setStatus('fallback');};
    const paint=()=>{pending=0;if(!canPaint())return;const box=container.getBoundingClientRect();if(box.width<1||box.height<1)return;try{if(svgPaint)svgPaint(view.current);else renderer.current?.draw(view.current,box.width,box.height,latest.current.look);}catch{fallback();}};
    draw.current=()=>{if(canPaint()&&!pending)pending=requestAnimationFrame(paint);};
    async function boot(){
      if(booted||!canPaint())return;booted=true;setStatus('loading');
      try{
        if(id==='washer'){
          const [{createLaundryMachineFigure},{createLaundryMachineState}]=await Promise.all([import('../lib/laundry-machine-figure.mjs'),import('../lib/laundry-machine-simulation.mjs')]);if(closed)return;
          const figure=createLaundryMachineFigure(),state=createLaundryMachineState();
          svgPaint=v=>setWasherArt({viewBox:figure.rotationViewBox,markup:figure.render(state,scope,{yaw:v.yaw,pitch:0,zoom:v.zoom},latest.current.look)});
          home.current={...emptyView,...LAUNDRY_CAMERA_HOME};view.current={...home.current};setZoom(view.current.zoom);latest.current.onZoomChange(view.current.zoom);setStatus('svg');
        }else{
          const {createProfileModelDisplay}=await import('../lib/profile-model-display');if(closed)return;
          const model=await createProfileModelDisplay(id,element!,()=>draw.current());if(closed){model.dispose();return;}
          renderer.current=model;home.current={...model.home};view.current={...home.current};setZoom(view.current.zoom);latest.current.onZoomChange(view.current.zoom);setStatus('ready');
        }
        paint();
      }catch{if(!closed)fallback();}
    }
    const visibility=()=>{stop();if(visible&&!document.hidden){void boot();draw.current();}};
    const observer=new IntersectionObserver(entries=>{visible=!!entries[0]?.isIntersecting;visibility();},{threshold:.03});observer.observe(container);
    const resize=new ResizeObserver(()=>draw.current());resize.observe(container);
    const lost=(event:Event)=>{event.preventDefault();fallback();},restored=()=>{if(!closed)setAttempt(value=>value+1);};
    const wheel=(event:WheelEvent)=>{if(visible&&!document.hidden&&(event.ctrlKey||event.metaKey)){event.preventDefault();input.wheel(event.deltaY);}};
    document.addEventListener('visibilitychange',visibility);element.addEventListener('webglcontextlost',lost);element.addEventListener('webglcontextrestored',restored);container.addEventListener('wheel',wheel,{passive:false});void boot();
    return()=>{closed=true;stop();observer.disconnect();resize.disconnect();document.removeEventListener('visibilitychange',visibility);element.removeEventListener('webglcontextlost',lost);element.removeEventListener('webglcontextrestored',restored);container.removeEventListener('wheel',wheel);renderer.current?.dispose();renderer.current=null;draw.current=()=>{};};
  },[id,attempt,scope,input]);
  useEffect(()=>{draw.current();},[look.colour,look.decoration]);
  const rotate=(delta:number)=>{if(canTurn)changeCamera.current({...view.current,yaw:view.current.yaw+delta});};
  const resize=(direction:number)=>{if(!canZoom)return;const next=direction>0?levels.find(level=>level>view.current.zoom+1e-6)??levels.at(-1)!:levels.findLast(level=>level<view.current.zoom-1e-6)??levels[0];changeCamera.current({...view.current,zoom:next});};
  const reset=()=>changeCamera.current({...home.current});
  return <>
    <div ref={root} className="ps-exhibit-viewport" data-render={status} role="img" aria-label={name+' trưng bày'+(canTurn?'; kéo ngang để xoay':'')+'; dùng hai ngón hoặc nút cộng trừ để thu phóng'} tabIndex={canZoom?0:-1}
      onPointerDown={event=>{if(!canZoom||event.button!==0)return;if(input.down(event))event.preventDefault();try{event.currentTarget.setPointerCapture(event.pointerId);}catch{}}}
      onPointerMove={event=>{if(canZoom&&input.move(event))event.preventDefault();}} onPointerUp={event=>{if(canZoom&&input.up(event))event.preventDefault();}} onPointerCancel={input.cancel} onLostPointerCapture={input.cancel}
      onKeyDown={event=>{if(['ArrowLeft','ArrowRight','Home','+','=','-','_'].includes(event.key)){event.preventDefault();if(event.key==='Home')reset();else if(['+','='].includes(event.key))resize(1);else if(['-','_'].includes(event.key))resize(-1);else rotate(event.key==='ArrowLeft'?-.3:.3);}}}>
      <canvas ref={canvas} aria-hidden="true"/>
      {status==='svg'&&<svg viewBox={washerArt.viewBox} aria-hidden="true" className="ps-exhibit-washer" dangerouslySetInnerHTML={{__html:washerArt.markup}}/>}
      <span className="ps-exhibit-badge">{status==='ready'?'360°':'Trưng bày'}</span>
    </div>
    <div className="ps-exhibit-view-tools" aria-label="Góc nhìn và thu phóng mô hình">
      <button type="button" disabled={!canTurn} aria-label="Xoay mô hình sang trái" onClick={()=>rotate(-.4)}><ChevronLeft size={17}/></button>
      <button type="button" disabled={!canTurn} aria-label="Xoay mô hình sang phải" onClick={()=>rotate(.4)}><ChevronRight size={17}/></button><i aria-hidden="true"/>
      <button type="button" disabled={!canZoom||zoom<=levels[0]} aria-label="Thu nhỏ mô hình" onClick={()=>resize(-1)}><ZoomOut size={17}/></button>
      <output aria-label="Mức thu phóng mô hình">{Math.round(zoom*100)}%</output>
      <button type="button" disabled={!canZoom||zoom>=levels.at(-1)!} aria-label="Phóng to mô hình" onClick={()=>resize(1)}><ZoomIn size={17}/></button>
      <button type="button" disabled={!canZoom} aria-label="Đặt lại góc nhìn mô hình" onClick={reset}><RotateCcw size={15}/></button>
    </div>
    {status==='fallback'&&<button className="ps-exhibit-retry" type="button" onClick={()=>setAttempt(value=>value+1)}>Thử góc nhìn 3D</button>}
  </>;
}
