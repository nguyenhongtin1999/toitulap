'use client';
// Xem nhanh, đợt 3: mã và CSS của Xem nhanh tải riêng, không nằm trong gói chính, giống các màn ứng dụng.
// Bấm nút tia sét là tải ngay (bắt đầu từ lúc chạm); lúc máy rảnh thì tải sẵn để lần mở đầu không phải chờ,
// trừ khi bạn bật Tiết kiệm dữ liệu. Chưa tải được thì hiện màn chờ có Thử lại; đóng được bằng nút quay lại.
import {useEffect,useRef,type ComponentProps} from 'react';
import {ChevronLeft} from 'lucide-react';
import {moduleLoader} from '../lib/module-loader';
import {LazySectionWaiting,saveDataOn,useLazyModule,whenIdle} from './lazy-section';
import {useSystemBack} from './use-system-back';
import type * as QuickView from './today-view';

export const quickViewLoader=moduleLoader(()=>import('./today-view'));

/** Start loading right away (on the first touch of the lightning button). Errors wait for the screen's Thử lại. */
export function preloadQuickView() { void quickViewLoader.load().catch(()=>undefined); }

/** Load Xem nhanh in the background when the device is idle. Call once on the home page. */
export function usePrefetchQuickView() {
  useEffect(()=>{
    if(quickViewLoader.peek()||saveDataOn())return;
    return whenIdle(preloadQuickView);
  },[]);
}

/** Same props as the real Xem nhanh; shows a waiting screen until its code has arrived. */
export function TodayView(props:ComponentProps<typeof QuickView.TodayView>) {
  const quick=useLazyModule(quickViewLoader,true);
  if(quick.module)return <quick.module.TodayView {...props}/>;
  return <QuickViewWaiting failures={quick.failures} onRetry={quick.retry} onClose={props.onClose}/>;
}

function QuickViewWaiting({failures,onRetry,onClose}:{failures:number;onRetry:()=>void;onClose:()=>void}) {
  const root=useRef<HTMLDivElement>(null),close=useRef(onClose);
  useEffect(()=>{close.current=onClose;});
  useSystemBack(root,()=>close.current());
  useEffect(()=>{
    root.current?.focus();
    const key=(event:KeyboardEvent)=>{if(event.key==='Escape'){event.preventDefault();close.current();}};
    document.addEventListener('keydown',key);
    return()=>document.removeEventListener('keydown',key);
  },[]);
  return <div ref={root} tabIndex={-1} className="system-overlay quick-view-waiting" role="dialog" aria-modal="true" aria-labelledby="quick-view-waiting-title" onPointerDown={event=>event.stopPropagation()} onPointerUp={event=>event.stopPropagation()}>
    <header><button type="button" aria-label="Về màn hình chính" onClick={onClose}><ChevronLeft size={21} aria-hidden="true"/></button><h2 id="quick-view-waiting-title">Xem nhanh</h2></header>
    <LazySectionWaiting name="Xem nhanh" failures={failures} onRetry={onRetry}/>
  </div>;
}
