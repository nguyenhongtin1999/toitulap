'use client';

import { useEffect, useId, useLayoutEffect, useRef, useState, type ReactNode, type RefObject } from 'react';
import { Image, LayoutGrid, Minus, Plus, RotateCcw, Search } from 'lucide-react';
import { LifeDialog } from './life-dialog';
import { addHomeApp, DEFAULT_HOME_APPS, moveHomeApp, removeHomeApp } from '../lib/home-apps.mjs';
import { DEFAULT_HOME_WALLPAPER } from '../lib/home-wallpapers.mjs';
import type { HomeWallpaperState } from '../lib/wallpaper-image';
import { HomeWallpaperPicker } from './home-wallpaper';

type HomeApp = { id:string; title:string; shortTitle:string; subtitle:string; keywords:string[] };
type GridProps = {
  apps:HomeApp[]; ids:string[]; ready:boolean; open:boolean;
  wallpaper:HomeWallpaperState; onWallpaperChange:(value:HomeWallpaperState)=>void; dark:boolean;
  onChange:(ids:string[])=>void; onOpenChange:(open:boolean)=>void;
  /** Tab mở đầu khi phần sắp xếp được mở (từ Cài đặt có thể vào thẳng Hình nền). */
  initialTab?:'apps'|'wallpaper';
  renderApp:(id:string)=>ReactNode; renderGlyph:(id:string, small?:boolean)=>ReactNode;
};

function useGridMotion(ref:RefObject<HTMLElement|null>, ids:string[], dragging:string|null = null) {
  const previous = useRef(new Map<string,{x:number;y:number}>());
  useLayoutEffect(() => {
    const next = new Map<string,{x:number;y:number}>();
    const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches || document.documentElement.dataset.reduceMotion === 'true';
    ref.current?.querySelectorAll<HTMLElement>('[data-home-app-id]').forEach(node => {
      const id=node.dataset.homeAppId!;
      const point={x:node.offsetLeft,y:node.offsetTop}, before=previous.current.get(id);
      next.set(id,point);
      if (!reduced && id !== dragging && before && (before.x!==point.x || before.y!==point.y)) {
        node.getAnimations().forEach(animation=>animation.cancel());
        node.animate([{transform:'translate('+ (before.x-point.x) +'px,'+ (before.y-point.y) +'px)'},{transform:'none'}],{duration:220,easing:'cubic-bezier(.2,.8,.2,1)'});
      }
    });
    previous.current=next;
  },[ids,dragging,ref]);
}

export function HomeAppGrid(props:GridProps) {
  const grid=useRef<HTMLElement>(null);
  useGridMotion(grid,props.ids);
  return <>
    <section ref={grid} className="app-grid home-app-grid" aria-label="Các mini app">
      {props.ids.map(id=><div key={id} className="home-app-slot" data-home-app-id={id}>{props.renderApp(id)}</div>)}
      <div className="home-app-slot" data-home-app-id="add"><button type="button" className="home-app-icon home-app-add" disabled={!props.ready} data-widget-control aria-label="Thêm và sắp xếp ứng dụng" onClick={()=>props.onOpenChange(true)}><span className="app-glyph home-app-add-glyph"><span className="glyph-shine" aria-hidden="true"/><Plus size={28} strokeWidth={2.35}/></span><span>Thêm</span></button></div>
    </section>
    {props.open && <HomeAppEditor {...props}/>}
  </>;
}

function HomeAppEditor({apps,ids,onChange,onOpenChange,renderGlyph,wallpaper,onWallpaperChange,dark,initialTab}:GridProps) {
  const grid=useRef<HTMLDivElement>(null);
  const scroller=useRef<HTMLDivElement>(null);
  const dragFrame=useRef(0);
  const drag=useRef<{pointer:number;id:string;order:string[];x:number;y:number}|null>(null);
  const [draft,setDraft]=useState<string[]|null>(null);
  const [dragging,setDragging]=useState<string|null>(null);
  const [point,setPoint]=useState({x:0,y:0});
  const [query,setQuery]=useState('');
  const [announcement,setAnnouncement]=useState('');
  const [tab,setTab]=useState<'apps'|'wallpaper'>(initialTab??'apps');
  const [photoBusy,setPhotoBusy]=useState(false);
  const panelId=useId();
  const order=draft??ids;
  const appById=Object.fromEntries(apps.map(app=>[app.id,app]));
  const allowed=apps.map(app=>app.id);
  const search=query.trim().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/đ/g,'d').toLowerCase();
  const available=apps.filter(app=>!ids.includes(app.id) && [app.title,app.shortTitle,app.subtitle,...app.keywords].join(' ').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/đ/g,'d').toLowerCase().includes(search));
  useGridMotion(grid,order,dragging);
  useEffect(()=>()=>cancelAnimationFrame(dragFrame.current),[]);

  const locate=(x:number,y:number) => {
    const bounds=grid.current?.getBoundingClientRect();
    if(bounds) setPoint({x:x-bounds.left-27.5,y:y-bounds.top-27.5});
  };
  const reorder=(x:number,y:number) => {
    const current=drag.current,bounds=grid.current?.getBoundingClientRect();
    if(!current||!bounds||x<bounds.left-10||x>bounds.right+10||y<bounds.top-10||y>bounds.bottom+10)return;
    let target=current.id,distance=Infinity;
    grid.current?.querySelectorAll<HTMLElement>('[data-home-app-id]').forEach(node=>{
      const dx=x-bounds.left-node.offsetLeft-node.offsetWidth/2;
      const dy=y-bounds.top-node.offsetTop-node.offsetHeight/2;
      const value=dx*dx+dy*dy;
      if(value<distance){distance=value;target=node.dataset.homeAppId!;}
    });
    if(target!==current.id){current.order=moveHomeApp(current.order,current.id,current.order.indexOf(target));setDraft(current.order);}
  };
  const scrollDrag=() => {
    const current=drag.current,element=scroller.current;
    if(!current||!element)return;
    const bounds=element.getBoundingClientRect(),before=element.scrollTop;
    const step=current.y<bounds.top+36 ? -8 : current.y>bounds.bottom-36 ? 8 : 0;
    if(step){element.scrollTop+=step;if(before!==element.scrollTop){locate(current.x,current.y);reorder(current.x,current.y);}}
    dragFrame.current=requestAnimationFrame(scrollDrag);
  };
  const finish=(cancelled=false) => {
    const current=drag.current;
    if(!current)return;
    drag.current=null;
    cancelAnimationFrame(dragFrame.current);
    if(!cancelled){onChange(current.order);setAnnouncement(appById[current.id].shortTitle+' ở vị trí '+(current.order.indexOf(current.id)+1)+'.');}
    setDraft(null);setDragging(null);
    if(grid.current?.hasPointerCapture(current.pointer))grid.current.releasePointerCapture(current.pointer);
  };

  return <LifeDialog title="Tuỳ chỉnh màn hình chính" initialFocus="panel" onClose={()=>onOpenChange(false)}>
    <div className="home-app-manager">
      <div className="home-app-manager-tabs" role="tablist" aria-label="Tuỳ chỉnh màn hình chính">
        {(['apps','wallpaper'] as const).map(item=><button key={item} type="button" role="tab" id={`${panelId}-${item}`} aria-selected={tab===item} aria-controls={`${panelId}-panel`} tabIndex={tab===item?0:-1} disabled={photoBusy} onClick={()=>setTab(item)} onKeyDown={event=>{if(['ArrowLeft','ArrowRight','Home','End'].includes(event.key)){event.preventDefault();const next=event.key==='Home'?'apps':event.key==='End'?'wallpaper':tab==='apps'?'wallpaper':'apps';setTab(next);document.getElementById(`${panelId}-${next}`)?.focus();}}}>{item==='apps'?<LayoutGrid size={17}/>:<Image size={17}/>}<span>{item==='apps'?'Ứng dụng':'Hình nền'}</span></button>)}
      </div>
      {tab==='apps'&&<p className="home-app-manager-hint">Kéo biểu tượng để đổi vị trí. Chạm dấu − để gỡ.</p>}
      <div ref={scroller} key={tab} className="home-app-manager-scroll" role="tabpanel" id={`${panelId}-panel`} aria-labelledby={`${panelId}-${tab}`}>
        {tab==='apps'?<>
        <div className="home-app-manager-heading"><strong>Đang hiển thị</strong><span>{ids.length} ứng dụng</span></div>
        <div ref={grid} className="home-app-current-grid"
          onPointerMove={event=>{
            const current=drag.current;
            if(!current||current.pointer!==event.pointerId)return;
            current.x=event.clientX;current.y=event.clientY;
            locate(event.clientX,event.clientY);
            reorder(event.clientX,event.clientY);
          }}
          onPointerUp={event=>{if(drag.current?.pointer===event.pointerId)finish();}} onPointerCancel={event=>{if(drag.current?.pointer===event.pointerId)finish(true);}} onLostPointerCapture={event=>{if(drag.current?.pointer===event.pointerId)finish(true);}}>
          {order.map((id,index)=><div key={id} className={'home-app-editor-tile'+(dragging===id?' is-moving':'')} data-home-app-id={id}>
            <button type="button" className="home-app-move" aria-label={'Sắp xếp '+appById[id].shortTitle} aria-describedby="home-app-keyboard-help"
              onPointerDown={event=>{
                if(!event.isPrimary||event.button!==0)return;
                event.preventDefault();
                drag.current={pointer:event.pointerId,id,order:[...ids],x:event.clientX,y:event.clientY};
                setDraft([...ids]);setDragging(id);locate(event.clientX,event.clientY);
                grid.current?.setPointerCapture(event.pointerId);
                dragFrame.current=requestAnimationFrame(scrollDrag);
              }}
              onKeyDown={event=>{
                const steps:Record<string,number>={ArrowLeft:-1,ArrowRight:1,ArrowUp:-4,ArrowDown:4};
                if(steps[event.key]===undefined)return;
                event.preventDefault();
                const next=moveHomeApp(ids,id,index+steps[event.key]);
                onChange(next);setAnnouncement(appById[id].shortTitle+' ở vị trí '+(next.indexOf(id)+1)+'.');
              }}>{renderGlyph(id)}<span>{appById[id].shortTitle}</span></button>
            <button type="button" className="home-app-remove" aria-label={'Gỡ '+appById[id].shortTitle+' khỏi màn hình chính'} onClick={()=>{onChange(removeHomeApp(ids,id));setAnnouncement('Đã gỡ '+appById[id].shortTitle+' khỏi màn hình chính.');}}><Minus size={15}/></button>
          </div>)}
          {dragging && <div className="home-app-drag-ghost" style={{left:point.x,top:point.y}} aria-hidden="true">{renderGlyph(dragging)}</div>}
        </div>
        {!ids.length && <p className="home-app-empty">Chọn ứng dụng bên dưới để thêm vào màn hình chính.</p>}
        <p className="home-app-screen-reader" id="home-app-keyboard-help">Dùng phím mũi tên để đổi vị trí ứng dụng.</p>
        <div className="home-app-manager-heading"><strong>Thêm ứng dụng</strong><span>{available.length} có thể thêm</span></div>
        <label className="home-app-picker-search"><Search size={17}/><input type="search" value={query} placeholder="Tìm ứng dụng" aria-label="Tìm ứng dụng để thêm" onChange={event=>setQuery(event.target.value)}/></label>
        <div className="home-app-available">
          {available.map(app=><button type="button" key={app.id} aria-label={'Thêm '+app.title+' vào màn hình chính'} onClick={()=>{onChange(addHomeApp(ids,app.id,allowed));setAnnouncement('Đã thêm '+app.shortTitle+'.');}}>{renderGlyph(app.id,true)}<span><strong>{app.shortTitle}</strong><small>{app.subtitle}</small></span><Plus size={18}/></button>)}
        </div>
        {!available.length && <p className="home-app-empty">{query?'Không có ứng dụng phù hợp.':'Các ứng dụng đã được thêm hết.'}</p>}
        </>:<HomeWallpaperPicker value={wallpaper} dark={dark} onChange={onWallpaperChange} onBusy={setPhotoBusy}/>}
      </div>
      <p className="home-app-screen-reader" role="status" aria-live="polite">{announcement}</p>
      <div className="home-app-manager-actions"><button type="button" className="home-app-reset" disabled={photoBusy} aria-label={tab==='apps'?'Đặt lại ứng dụng mặc định':'Đặt lại hình nền mặc định'} onClick={()=>{if(tab==='apps'){onChange(DEFAULT_HOME_APPS.filter(id=>allowed.includes(id)));setQuery('');setAnnouncement('Đã khôi phục danh sách và thứ tự ứng dụng mặc định.');}else{onWallpaperChange({...DEFAULT_HOME_WALLPAPER});setAnnouncement('Đã khôi phục hình nền mặc định cho cả ba page.');}}}><RotateCcw size={17}/>Đặt lại</button><button type="button" disabled={photoBusy} onClick={()=>onOpenChange(false)}>Xong</button></div>
    </div>
  </LifeDialog>;
}
