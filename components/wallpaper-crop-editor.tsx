'use client';

import { useEffect, useId, useRef, useState, type PointerEvent } from 'react';
import { LoaderCircle, Minus, Move, Plus, RotateCcw } from 'lucide-react';
import { constrainWallpaperCrop, INITIAL_WALLPAPER_CROP, MAX_WALLPAPER_ZOOM, wallpaperCropGeometry, zoomWallpaperCrop, type WallpaperCrop } from '../lib/wallpaper-crop.mjs';
import type { LoadedWallpaperImage } from '../lib/wallpaper-image';

type Point={x:number;y:number};
export function WallpaperCropEditor({source,busy,error,onCancel,onApply}:{source:LoadedWallpaperImage;busy:boolean;error:string;onCancel:()=>void;onApply:(aspect:number,crop:WallpaperCrop)=>void}) {
  const frame=useRef<HTMLDivElement>(null),stage=useRef<HTMLDivElement>(null),sliderId=useId();
  const [aspect,setAspect]=useState(9/19.5),[crop,setCrop]=useState<WallpaperCrop>({...INITIAL_WALLPAPER_CROP});
  const [frameHeight,setFrameHeight]=useState(200);
  const current=useRef(crop),points=useRef(new Map<number,Point>()),gesture=useRef<{crop:WallpaperCrop;points:Point[]}|null>(null);
  const width=source.image.naturalWidth,height=source.image.naturalHeight;
  const update=(next:WallpaperCrop)=>{const bounded=constrainWallpaperCrop(width,height,aspect,next);current.current=bounded;setCrop(bounded);};
  useEffect(()=>{
    const scroller=frame.current?.closest('.home-app-manager-scroll');
    if(scroller)scroller.scrollTop=0;
    frame.current?.focus({preventScroll:true});
    const screen=frame.current?.closest('.iphone-shell')?.querySelector('.home-screen');
    if(!screen)return;
    const measure=()=>{
      const rect=screen.getBoundingClientRect();
      if(rect.width<=0||rect.height<=0)return;
      const nextAspect=rect.width/rect.height;
      setAspect(nextAspect);
      const preview=stage.current;
      if(!preview)return;
      const style=getComputedStyle(preview);
      const availableWidth=Math.max(1,preview.clientWidth-parseFloat(style.paddingLeft)-parseFloat(style.paddingRight));
      const availableHeight=Math.max(1,preview.clientHeight-parseFloat(style.paddingTop)-parseFloat(style.paddingBottom));
      setFrameHeight(Math.min(300,availableHeight,availableWidth/nextAspect));
    };
    measure();const observer=new ResizeObserver(measure);observer.observe(screen);if(stage.current)observer.observe(stage.current);return()=>observer.disconnect();
  },[]);
  useEffect(()=>{const next=constrainWallpaperCrop(width,height,aspect,current.current);current.current=next;setCrop(next);},[width,height,aspect]);
  const rebase=()=>{gesture.current={crop:current.current,points:[...points.current.values()]};};
  const finish=(event:PointerEvent<HTMLDivElement>)=>{points.current.delete(event.pointerId);rebase();};
  const changeZoom=(zoom:number)=>update(zoomWallpaperCrop(width,height,aspect,current.current,zoom));
  const geometry=wallpaperCropGeometry(width,height,aspect,crop);
  return <section className="wallpaper-crop-editor" aria-label="Căn khung ảnh nền" aria-busy={busy}>
    <div className="wallpaper-crop-body">
    <div className="wallpaper-crop-heading"><strong>Căn khung ảnh</strong><button type="button" disabled={busy} onClick={()=>update({...INITIAL_WALLPAPER_CROP})}><RotateCcw size={15}/>Đặt lại khung</button></div>
    <p className="wallpaper-crop-help"><Move size={15}/>Kéo ảnh hoặc chụm hai ngón để căn khung.</p>
    <div ref={stage} className="wallpaper-crop-stage">
      <div ref={frame} className="wallpaper-crop-frame" tabIndex={busy?-1:0} role="group" aria-label="Khung ảnh nền. Kéo ảnh hoặc dùng phím mũi tên để di chuyển." aria-disabled={busy} style={{aspectRatio:aspect,width:frameHeight*aspect,height:frameHeight}}
        onPointerDown={event=>{if(busy||event.button!==0)return;event.preventDefault();event.currentTarget.focus({preventScroll:true});points.current.set(event.pointerId,{x:event.clientX,y:event.clientY});event.currentTarget.setPointerCapture(event.pointerId);rebase();}}
        onPointerMove={event=>{
          if(busy||!points.current.has(event.pointerId)||!gesture.current)return;
          points.current.set(event.pointerId,{x:event.clientX,y:event.clientY});
          const start=gesture.current,now=[...points.current.values()],rect=event.currentTarget.getBoundingClientRect();
          if(start.points.length===1&&now.length===1)update({...start.crop,x:start.crop.x+(now[0].x-start.points[0].x)/rect.height,y:start.crop.y+(now[0].y-start.points[0].y)/rect.height});
          else if(start.points.length>=2&&now.length>=2){
            const center=(list:Point[])=>({x:(list[0].x+list[1].x)/2,y:(list[0].y+list[1].y)/2});
            const distance=(list:Point[])=>Math.hypot(list[0].x-list[1].x,list[0].y-list[1].y);
            const before=center(start.points),after=center(now),anchor={x:(before.x-rect.left-rect.width/2)/rect.height,y:(before.y-rect.top-rect.height/2)/rect.height};
            const next=zoomWallpaperCrop(width,height,aspect,start.crop,start.crop.zoom*distance(now)/Math.max(1,distance(start.points)),anchor);
            update({...next,x:next.x+(after.x-before.x)/rect.height,y:next.y+(after.y-before.y)/rect.height});
          }
        }} onPointerUp={finish} onPointerCancel={finish} onLostPointerCapture={finish}
        onKeyDown={event=>{if(busy)return;const delta:Record<string,Point>={ArrowLeft:{x:-.04,y:0},ArrowRight:{x:.04,y:0},ArrowUp:{x:0,y:-.04},ArrowDown:{x:0,y:.04}};if(delta[event.key]){event.preventDefault();const point=delta[event.key],step=event.shiftKey?3:1;update({...current.current,x:current.current.x+point.x*step,y:current.current.y+point.y*step});}else if(event.key==='+'||event.key==='='){event.preventDefault();changeZoom(current.current.zoom+.1);}else if(event.key==='-'){event.preventDefault();changeZoom(current.current.zoom-.1);}}}>
        {/* The exported crop uses the same bounds as this full screen preview. */}
        <img src={source.url} alt="Ảnh đang căn khung" draggable={false} style={{width:`${geometry.imageWidth/aspect*100}%`,height:`${geometry.imageHeight*100}%`,left:`${50+geometry.x/aspect*100}%`,top:`${50+geometry.y*100}%`}}/>
        <span className="wallpaper-crop-guides" aria-hidden="true"/><span className="wallpaper-crop-frame-label" aria-hidden="true">Khung màn hình</span>
      </div>
    </div>
    <div className="wallpaper-crop-zoom-label"><label htmlFor={sliderId}>Phóng to</label><output htmlFor={sliderId}>{Math.round(crop.zoom*100)}%</output></div>
    <div className="wallpaper-crop-zoom-controls"><button type="button" disabled={busy||crop.zoom<=1} aria-label="Thu nhỏ ảnh" onClick={()=>changeZoom(current.current.zoom-.1)}><Minus size={18} strokeWidth={2.4}/></button><input id={sliderId} className="wallpaper-crop-zoom" type="range" min={1} max={MAX_WALLPAPER_ZOOM} step={.01} value={crop.zoom} disabled={busy} aria-valuetext={`${Math.round(crop.zoom*100)}%`} onChange={event=>changeZoom(Number(event.target.value))}/><button type="button" disabled={busy||crop.zoom>=MAX_WALLPAPER_ZOOM} aria-label="Phóng to ảnh" onClick={()=>changeZoom(current.current.zoom+.1)}><Plus size={18} strokeWidth={2.4}/></button></div>
    {error&&<p className="home-wallpaper-error" role="alert">{error}</p>}
    </div>
    <div className="wallpaper-crop-actions"><button type="button" disabled={busy} onClick={onCancel}>Huỷ</button><button type="button" disabled={busy} onClick={()=>onApply(aspect,constrainWallpaperCrop(width,height,aspect,crop))}>{busy&&<LoaderCircle size={17} className="home-wallpaper-loading"/>}{busy?'Đang lưu…':'Đặt hình nền'}</button></div>
  </section>;
}
