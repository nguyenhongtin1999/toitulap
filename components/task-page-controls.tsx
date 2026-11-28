'use client';
import {useEffect,useRef,useState,type ReactNode} from 'react';
import {Search,X} from 'lucide-react';

const motion=()=>document.documentElement.dataset.reduceMotion==='true'||window.matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth';

/** A bounded horizontal rail. Re-measure after revealing its tab. */
export function TaskChoiceRail({children,label,activeKey,visible=true}:{children:ReactNode;label:string;activeKey:string;visible?:boolean}){
 const rail=useRef<HTMLDivElement>(null),frame=useRef<number|null>(null),[edges,setEdges]=useState({left:false,right:false});
 const measure=()=>{
  const node=rail.current;if(!node||!node.clientWidth)return;
  const max=Math.max(0,node.scrollWidth-node.clientWidth),left=Math.min(max,Math.max(0,node.scrollLeft));
  setEdges(current=>{const next={left:left>2,right:max-left>2};return current.left===next.left&&current.right===next.right?current:next;});
 };
 const keepInView=(button:HTMLButtonElement)=>{
  const node=rail.current;if(!node||!node.clientWidth)return;
  const a=node.getBoundingClientRect(),b=button.getBoundingClientRect(),pad=16;
  let left=node.scrollLeft;
  if(b.left<a.left+pad)left+=b.left-a.left-pad;
  else if(b.right>a.right-pad)left+=b.right-a.right+pad;
  node.scrollTo({left:Math.min(Math.max(0,node.scrollWidth-node.clientWidth),Math.max(0,left)),behavior:motion()});
 };
 useEffect(()=>{
  const node=rail.current;if(!node||!visible)return;
  const observer=new ResizeObserver(measure);observer.observe(node);
  for(const child of Array.from(node.children))observer.observe(child);
  let cancelled=false;document.fonts.ready.then(()=>{if(!cancelled)measure();});
  measure();return()=>{cancelled=true;observer.disconnect();if(frame.current!==null)cancelAnimationFrame(frame.current);};
 },[visible]);
 useEffect(()=>{
  if(!visible)return;const id=requestAnimationFrame(()=>{const selected=rail.current?.querySelector<HTMLButtonElement>('button[aria-pressed="true"]');if(selected)keepInView(selected);measure();});
  return()=>cancelAnimationFrame(id);
 },[activeKey,visible]);
 return <div className="task-choice-rail-wrap" data-fade-left={edges.left||undefined} data-fade-right={edges.right||undefined}>
  <div ref={rail} className="task-choice-rail" role="group" aria-label={label} onScroll={()=>{if(frame.current!==null)cancelAnimationFrame(frame.current);frame.current=requestAnimationFrame(measure);}} onFocus={event=>{const button=(event.target as HTMLElement).closest('button');if(button&&rail.current?.contains(button))keepInView(button);}}>{children}</div>
 </div>;
}

export function TaskSearchField({value,onChange,label}:{value:string;onChange:(value:string)=>void;label:string}){
 return <div className="task-search-field"><Search size={19} aria-hidden="true"/><input type="search" value={value} maxLength={150} onChange={event=>onChange(event.target.value)} placeholder="Tìm kiếm" aria-label={label}/>{value&&<button type="button" aria-label={'Xoá '+label.toLocaleLowerCase('vi-VN')} onClick={()=>onChange('')}><X size={17}/></button>}</div>;
}
