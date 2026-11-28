'use client';
import {useCallback,useEffect,useRef,type RefObject} from 'react';
import {placeModelGuide,svgGuideFootprint} from '../lib/model-guide-placement.mjs';
import './smart-model-guide.css';
type Point={x:number;y:number};type Box={x:number;y:number;width:number;height:number};
export function useSmartModelGuide(surface:RefObject<HTMLDivElement|null>,target?:string,busy=false){
 const root=useRef<HTMLDivElement>(null),point=useRef<HTMLButtonElement>(null),label=useRef<HTMLSpanElement>(null),leader=useRef<SVGSVGElement>(null),path=useRef<SVGPathElement>(null),halo=useRef<SVGPathElement>(null);
 const latest=useRef({target,busy});latest.current={target,busy};
 const last=useRef<{anchor:Point|null;outline:Point[][]|null;fallback:boolean;allowed:boolean;target?:string;box:Box|null}>({anchor:null,outline:null,fallback:false,allowed:false,box:null});
 const refresh=useCallback(()=>{
  const marker=point.current,caption=label.current,line=leader.current,scene=surface.current;if(!marker||!caption||!line||!scene)return;
  caption.style.visibility='hidden';line.style.visibility='hidden';
  const {anchor,allowed}=last.current,show=allowed&&!!anchor&&Number.isFinite(anchor.x)&&Number.isFinite(anchor.y);marker.hidden=!show;
  if(!show||!anchor)return;marker.style.left=anchor.x+'%';marker.style.top=anchor.y+'%';if(latest.current.busy)return;
  // A captionless guide uses a tiny virtual tail, without reserving an empty label box.
  const hasCaption=!!caption.textContent?.trim(),rect=scene.getBoundingClientRect(),bounds=hasCaption?caption.getBoundingClientRect():{width:1,height:1},outline=last.current.fallback?svgGuideFootprint(scene):last.current.outline;if(!outline)return;
  const obstacles=[...scene.querySelectorAll('[data-guide-obstacle]')].map(el=>{const b=el.getBoundingClientRect();return {x:b.left-rect.left,y:b.top-rect.top,width:b.width,height:b.height};});
  const result=placeModelGuide({width:rect.width,height:rect.height,labelWidth:bounds.width,labelHeight:bounds.height,anchor,outline,obstacles,previous:last.current.box,arrowOnly:!hasCaption});if(!result){last.current.box=null;return;}
  last.current.box=result.box;if(hasCaption){caption.style.left=result.box.x/rect.width*100+'%';caption.style.top=result.box.y/rect.height*100+'%';caption.style.visibility='visible';}
  line.setAttribute('viewBox',`0 0 ${rect.width} ${rect.height}`);path.current?.setAttribute('d',result.path);halo.current?.setAttribute('d',result.path);if(result.path)line.style.visibility='visible';
 },[surface]);
 const place=useCallback((anchor:Point|null,outline:Point[][]|null,allowed:boolean,fallback=false)=>{if(last.current.target!==latest.current.target)last.current.box=null;Object.assign(last.current,{anchor,outline,allowed,fallback,target:latest.current.target});refresh();},[refresh]);
 useEffect(()=>{const observer=typeof ResizeObserver==='undefined'?null:new ResizeObserver(refresh);if(root.current)observer?.observe(root.current);if(label.current)observer?.observe(label.current);window.addEventListener('resize',refresh);return()=>{observer?.disconnect();window.removeEventListener('resize',refresh);};},[refresh]);
 useEffect(()=>{if(last.current.target!==target){last.current.anchor=null;last.current.box=null;}refresh();},[target,busy,refresh]);
 return {root,point,label,leader,path,halo,place};
}
export function SmartModelGuide({guide,id,name,actionLabel,disabled,targetAttribute,pointClass,onAction}:{guide:ReturnType<typeof useSmartModelGuide>;id:string;name:string;actionLabel:string;disabled:boolean;targetAttribute:Record<string,string|undefined>;pointClass:string;onAction:()=>void}){
 return <div className="smart-model-guide" ref={guide.root}>
  <svg ref={guide.leader} className="smg-leader" aria-hidden="true" preserveAspectRatio="none"><path ref={guide.halo} className="smg-arrow-halo"/><path ref={guide.path} className="smg-arrow"/></svg>
  <span className="smg-caption" ref={guide.label} id={id} aria-hidden={!name||undefined}>{name}</span>
  <button ref={guide.point} type="button" className={'smg-point '+pointClass} hidden disabled={disabled} {...targetAttribute} aria-describedby={name?id:undefined} aria-label={actionLabel} onClick={onAction}/>
 </div>;
}
