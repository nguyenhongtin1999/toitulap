"use client";
// K4: tải phần giao diện Trợ lý khi cần, để gói mã chính nhỏ hơn và app mở nhanh hơn.
// Gói được tải sẵn khi máy rảnh sau lúc mở app, hoặc ngay khi người dùng mở Trợ lý.
import {useCallback,useEffect,useState} from "react";
import type * as CoachUiModule from "../components/coach-ui";
import {saveDataOn} from "../components/lazy-section";

export type CoachUi=typeof CoachUiModule;

/** Chờ bao lâu sau khi mở app thì tải sẵn Trợ lý, nếu trình duyệt không báo lúc rảnh. */
export const COACH_UI_PREFETCH_MS=2000;

let loadedCoachUi:CoachUi|null=null;
let pendingCoachUi:Promise<CoachUi>|null=null;

/** Tải gói giao diện Trợ lý đúng một lần. Nếu tải lỗi, lần gọi sau sẽ thử lại. */
export function loadCoachUi():Promise<CoachUi>{
  if(loadedCoachUi)return Promise.resolve(loadedCoachUi);
  pendingCoachUi??=import("../components/coach-ui").then(module=>{loadedCoachUi=module;return module;},(error:unknown)=>{pendingCoachUi=null;throw error;});
  return pendingCoachUi;
}

const nothing=()=>null;
// Khi gói chưa về, các phần của Trợ lý không vẽ gì; khung trò chuyện được thay bằng CoachUiWaiting.
const COACH_UI_WAITING={
  CoachWorkspace:nothing,CoachAttachmentCard:nothing,CoachQuickChip:nothing,CoachComposer:nothing,CoachHistoryPanel:nothing,CoachMoreMenu:nothing,
  CoachCleanupSheet:nothing,CoachDataUseSheet:nothing,CoachDeleteSheet:nothing,CoachNewsSheet:nothing,CoachNoticesSheet:nothing,CoachRenameSheet:nothing,
  CoachTipsSheet:nothing,CoachTodaySheet:nothing,CoachVoiceSheet:nothing,CoachTour:nothing,
} satisfies Record<keyof CoachUi,()=>null> as unknown as CoachUi;

type IdleWindow=Window&{requestIdleCallback?:(callback:()=>void,options?:{timeout:number})=>number;cancelIdleCallback?:(id:number)=>void};

/**
 * Giao diện Trợ lý cho trang chính.
 * open: Trợ lý đang mở, cần tải ngay. Khi chưa mở, gói được tải sẵn lúc máy rảnh.
 */
export function useCoachUi(open:boolean){
  const [ui,setUi]=useState<CoachUi|null>(()=>loadedCoachUi);
  const [failures,setFailures]=useState(0);
  const [attempt,setAttempt]=useState(0);
  useEffect(()=>{
    if(ui)return;
    let live=true;
    const start=()=>{loadCoachUi().then(module=>{if(live)setUi(module);},()=>{if(live&&open)setFailures(count=>count+1);});};
    if(open){start();return()=>{live=false;};}
    // Bật Tiết kiệm dữ liệu thì chỉ tải khi mở Trợ lý.
    if(saveDataOn())return;
    const idle=window as IdleWindow;
    if(idle.requestIdleCallback&&idle.cancelIdleCallback){
      const id=idle.requestIdleCallback(start,{timeout:COACH_UI_PREFETCH_MS*2});
      return()=>{live=false;idle.cancelIdleCallback?.(id);};
    }
    const timer=window.setTimeout(start,COACH_UI_PREFETCH_MS);
    return()=>{live=false;window.clearTimeout(timer);};
  },[ui,open,attempt]);
  const retry=useCallback(()=>setAttempt(value=>value+1),[]);
  return {ui:ui??COACH_UI_WAITING,ready:!!ui,failures:ui?0:failures,retry};
}

/** Hiện trong khung Trợ lý khi gói giao diện chưa tải xong hoặc tải lỗi. */
export function CoachUiWaiting({failures,onRetry}:{failures:number;onRetry:()=>void}){
  if(!failures)return <div className="coach-ui-waiting" role="status"><p>Đang mở Cò Vàng…</p></div>;
  return <div className="coach-ui-waiting" role="alert">
    <p>Chưa mở được Trợ lý. Kiểm tra kết nối mạng rồi thử lại.</p>
    {failures<2
      ?<button type="button" onClick={onRetry}>Thử lại</button>
      :<button type="button" onClick={()=>window.location.reload()}>Tải lại ứng dụng</button>}
  </div>;
}
