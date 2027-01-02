'use client';
import {createContext,memo,useContext,useEffect,useLayoutEffect,useRef,useState,type ReactNode,type RefObject} from 'react';

/** Cách lùi một bước của từng trang đang mở, theo số thứ tự của trang. */
export type BackSteps=Map<number,()=>void>;
type Hold=(back:()=>void)=>()=>void;
const Covered=createContext(false),Step=createContext<Hold|null>(null);

/** Trang này đang nằm dưới một trang khác. Bảng riêng của trang bị che thì cất đi, trở về là hiện lại như cũ. */
export const usePageCovered=()=>useContext(Covered);

/**
 * Trang nào làm theo từng bước thì báo ở đây: khi `on`, nút trở về trên thanh tiêu đề lùi một bước ngay trong trang.
 * Hết bước để lùi thì nút đó mới rời trang. Cả “Mặc gì” chỉ có một nút trở về.
 */
export function useBackStep(on:boolean,back:()=>void){
 const hold=useContext(Step),latest=useRef(back);
 useEffect(()=>{latest.current=back;});
 useEffect(()=>on&&hold?hold(()=>latest.current()):undefined,[on,hold]);
}

/**
 * Trang có bước con thì mỗi bước nhớ chỗ cuộn của nó: bước mới mở ở đầu trang, lùi về bước trước thì đứng đúng chỗ lúc rời.
 * `depth` là bước thứ mấy tính từ ngoài vào.
 */
export function useStepPlace(depth:number){
 const seen=useRef(0),held=useRef(new Map<number,number>()),before=useRef(depth);
 useEffect(()=>{const box=scroller();if(!box)return;const note=()=>{seen.current=box.scrollTop;};note();box.addEventListener('scroll',note,{passive:true});return()=>box.removeEventListener('scroll',note);},[]);
 useLayoutEffect(()=>{
  const last=before.current;if(last===depth)return;before.current=depth;
  // Trình duyệt tự kéo trang ngắn lại trước khi tới đây, nên đọc chỗ đã ghi từ lần cuộn cuối chứ không đọc chỗ đang đứng.
  held.current.set(last,seen.current);const top=depth<last?held.current.get(depth)||0:0;scroller()?.scrollTo({top});seen.current=top;
 },[depth]);
}
const scroller=()=>document.querySelector<HTMLElement>('.app-clothing .mini-app-scroll');

const HANDS=['pointerdown','touchstart','wheel','keydown'] as const;
/**
 * Giữ trang đứng yên ở chỗ vừa đặt thêm vài nhịp. Đà cuộn của trang trước còn trôi trên iPhone, hay trang vừa dựng lại chưa đủ dài,
 * đều không kéo trang đi chỗ khác. Người dùng chạm vào là thôi ngay.
 */
export function holdScroll(box:HTMLElement,top:number){
 let frame=0,beat=0;
 const stop=()=>{cancelAnimationFrame(frame);for(const hand of HANDS)box.removeEventListener(hand,stop);};
 const again=()=>{const off=Math.abs(box.scrollTop-top)>1;if(off)box.scrollTo({top});if(++beat<(off?48:12))frame=requestAnimationFrame(again);else stop();};
 for(const hand of HANDS)box.addEventListener(hand,stop,{passive:true});
 frame=requestAnimationFrame(again);return stop;
}

/** Trang bị che không vẽ lại nữa, nên trở về là thấy đúng như lúc rời rồi mới cập nhật những gì vừa đổi. */
const Still=memo(function Still({children}:{on:boolean;children:ReactNode}){return children;},(_,next)=>!next.on);

/** Một trang trong đường đi. Trang bên dưới vẫn còn nguyên, chỉ khuất mắt và không bấm được. */
export function TrailPage({n,on,steps,children}:{n:number;on:boolean;steps:RefObject<BackSteps>;children:ReactNode}){
 const [hold]=useState<Hold>(()=>(back:()=>void)=>{const all=steps.current;all.set(n,back);return()=>{if(all.get(n)===back)all.delete(n);};});
 return <Covered.Provider value={!on}><Step.Provider value={hold}><div className="cl-page" data-page={n} data-under={on?undefined:''} inert={!on}><Still on={on}>{children}</Still></div></Step.Provider></Covered.Provider>;
}
