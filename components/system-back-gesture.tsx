'use client';
import {useEffect,useRef} from 'react';
import {dispatchSystemBack,finishBackSwipe,moveBackSwipe,startBackSwipe,topSystemBackModal,type BackSwipe} from '../lib/system-back';

export function SystemBackGesture({contextKey,onBack}:{contextKey:string;onBack:(modalOpen:boolean)=>void}){
 const gesture=useRef<{swipe:BackSwipe;context:string;modal:HTMLElement|null}|null>(null);
 const currentContext=useRef(contextKey);currentContext.current=contextKey;
 useEffect(()=>{
  const cancel=()=>{gesture.current=null;};
  const multiTouch=(event:PointerEvent)=>{if(!event.isPrimary)cancel();};
  window.addEventListener('blur',cancel);window.addEventListener('resize',cancel);window.addEventListener('pointerdown',multiTouch,true);
  return()=>{window.removeEventListener('blur',cancel);window.removeEventListener('resize',cancel);window.removeEventListener('pointerdown',multiTouch,true);};
 },[]);
 return <div className="system-back-gesture" aria-hidden="true"
  onPointerDown={event=>{
   event.stopPropagation();
   const swipe=startBackSwipe(event),root=event.currentTarget.closest<HTMLElement>('.iphone-shell');
   gesture.current=swipe&&root?{swipe,context:contextKey,modal:topSystemBackModal(root)}:null;
   if(gesture.current)event.currentTarget.setPointerCapture(event.pointerId);
  }}
  onPointerMove={event=>{
   event.stopPropagation();
   if(!gesture.current)return;
   const swipe=moveBackSwipe(gesture.current.swipe,event);
   gesture.current=swipe?{...gesture.current,swipe}:null;
  }}
  onPointerUp={event=>{
   event.stopPropagation();
   const start=gesture.current;gesture.current=null;
   const root=event.currentTarget.closest<HTMLElement>('.iphone-shell');
   if(event.currentTarget.hasPointerCapture(event.pointerId))event.currentTarget.releasePointerCapture(event.pointerId);
   if(start&&root&&start.context===currentContext.current&&start.modal===topSystemBackModal(root)&&finishBackSwipe(start.swipe,event))dispatchSystemBack(root,onBack);
  }}
  onPointerCancel={()=>{gesture.current=null;}}
  onLostPointerCapture={()=>{gesture.current=null;}}
  onClick={event=>{event.preventDefault();event.stopPropagation();}}
 />;
}
