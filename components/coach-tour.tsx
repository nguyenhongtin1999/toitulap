'use client';
import {useEffect,useId,useRef,useState} from 'react';
import {COACH_TOUR_STEPS} from '../lib/coach-more.mjs';

type Spot={x:number;y:number;w:number;h:number};

/**
 * Mẫu 352: hướng dẫn nhanh 4 bước trên màn bắt đầu của Trợ lý.
 * Lớp phủ tối, khoét sáng đúng phần đang giới thiệu; Bỏ qua bất cứ lúc nào.
 */
export function CoachTour({selector,onClose}:{selector:string;onClose:()=>void}){
 const [step,setStep]=useState(0),[spot,setSpot]=useState<Spot|null>(null),[height,setHeight]=useState(844);
 const primary=useRef<HTMLButtonElement>(null),titleId=useId(),total=COACH_TOUR_STEPS.length,current=COACH_TOUR_STEPS[step];
 useEffect(()=>{
  let frame=0,tries=0;
  const measure=()=>{
   const container=document.querySelector<HTMLElement>(selector);
   if(!container){if(tries++<30)frame=window.requestAnimationFrame(measure);return;}
   const targets=(Array.isArray(current.target)?current.target:[current.target]).map(query=>container.querySelector<HTMLElement>(query)).filter((node):node is HTMLElement=>!!node);
   if(!targets.length){if(tries++<30)frame=window.requestAnimationFrame(measure);else setSpot(null);return;}
   targets[0].scrollIntoView({block:'nearest'});
   const box=container.getBoundingClientRect(),scale=box.height/(container.offsetHeight||box.height)||1,rects=targets.map(node=>node.getBoundingClientRect());
   const left=Math.min(...rects.map(rect=>rect.left)),top=Math.min(...rects.map(rect=>rect.top)),right=Math.max(...rects.map(rect=>rect.right)),bottom=Math.max(...rects.map(rect=>rect.bottom));
   setHeight(container.offsetHeight||844);
   setSpot({x:(left-box.left)/scale-6,y:(top-box.top)/scale-6,w:(right-left)/scale+12,h:(bottom-top)/scale+12});
  };
  frame=window.requestAnimationFrame(measure);
  const again=()=>{window.cancelAnimationFrame(frame);tries=0;frame=window.requestAnimationFrame(measure);};
  window.addEventListener('resize',again);
  return()=>{window.cancelAnimationFrame(frame);window.removeEventListener('resize',again);};
 },[selector,current]);
 useEffect(()=>{primary.current?.focus({preventScroll:true});},[step]);
 const below=!spot||spot.y+spot.h+200<height;
 const tipStyle=spot?(below?{top:spot.y+spot.h+12}:{bottom:height-spot.y+12}):{top:'40%'};
 return <div className="cg-tour" role="dialog" aria-modal="true" aria-labelledby={titleId} onKeyDown={event=>{if(event.key==='Escape'){event.preventDefault();onClose();}}}>
  {spot?<div className="cg-tour-spot" style={{left:spot.x,top:spot.y,width:spot.w,height:spot.h}}/>:<div className="cg-tour-shade"/>}
  <div className="cg-tour-tip" style={tipStyle}>
   <p className="cg-tour-count">Bước {step+1}/{total}</p>
   <h3 id={titleId}>{current.title}</h3>
   <p>{current.body}</p>
   <div className="cg-tour-actions">
    <button type="button" onClick={onClose}>Bỏ qua</button>
    {step>0&&<button type="button" onClick={()=>setStep(step-1)}>Quay lại</button>}
    <button type="button" ref={primary} className="is-primary" onClick={()=>step<total-1?setStep(step+1):onClose()}>{step<total-1?'Tiếp':'Xong'}</button>
   </div>
  </div>
 </div>;
}
