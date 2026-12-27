'use client';
import {useRef,useState,type CSSProperties,type KeyboardEvent as ReactKeyboardEvent,type PointerEvent as ReactPointerEvent} from 'react';

/**
 * Vuốt ngang (hoặc phím trái, phải) để đổi bộ của một ngày. `turn` trả về false khi không còn bộ nào khác để đổi.
 * Kéo dưới 9 điểm thì vẫn là một cái chạm, kéo quá 54 điểm mới đổi.
 */
export function useTurnSwipe(on:boolean,turn:(step:1|-1)=>boolean){
 const [drag,setDrag]=useState(0),[came,setCame]=useState<'left'|'right'|''>(''),from=useRef<{x:number;id:number}|null>(null),moved=useRef(false);
 const go=(step:1|-1)=>{if(turn(step))setCame(step>0?'right':'left');};
 const end=(keep:boolean)=>{if(!from.current)return;from.current=null;const x=drag;setDrag(0);if(keep&&Math.abs(x)>54)go(x<0?1:-1);};
 return {
  /** Đúng khi lần bấm vừa rồi là một cái chạm, không phải một lần kéo. */tapped:()=>!moved.current,
  bind:{
   'data-came':came||undefined,'data-drag':!!drag||undefined,style:drag?{transform:'translateX('+drag+'px)',opacity:1-Math.abs(drag)/320} as CSSProperties:undefined,
   onPointerDown:(event:ReactPointerEvent)=>{moved.current=false;if(on&&event.isPrimary)from.current={x:event.clientX,id:event.pointerId};},
   onPointerMove:(event:ReactPointerEvent<HTMLElement>)=>{const start=from.current;if(!start||event.pointerId!==start.id)return;const x=event.clientX-start.x;if(!moved.current&&Math.abs(x)<9)return;if(!moved.current){moved.current=true;event.currentTarget.setPointerCapture?.(event.pointerId);}setDrag(Math.max(-150,Math.min(150,x)));},
   onPointerUp:()=>end(true),onPointerCancel:()=>end(false),
   onKeyDown:(event:ReactKeyboardEvent)=>{const step=event.key==='ArrowRight'?1:event.key==='ArrowLeft'?-1:0;if(!step||!on)return;event.preventDefault();go(step);}
  }
 };
}
