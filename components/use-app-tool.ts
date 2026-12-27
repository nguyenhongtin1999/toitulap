'use client';
import {useEffect,useRef} from 'react';

export type AppTool='search'|'control';
export const APP_TOOL_EVENT='ttl-app-tool';

/** Apps whose search sits in the shared header (next to "…"); when `control` is set, the app's control center lives in the "…" menu. */
export const HEADER_TOOL_APPS:Record<string,{search:string;control?:string}>={
 meal:{search:'Tìm trong Ăn uống',control:'Chỉnh cách chọn món, nước và đi chợ'},
 documents:{search:'Tìm kiếm trong Giấy tờ',control:'Ẩn chi tiết, giao diện, nguồn chính thức'},
 transport:{search:'Tìm kiếm trong Đi lại',control:'Giao diện, đổi widget, xuất phiếu, nguồn'},
 money:{search:'Tìm kiếm trong Ví'},
 explore:{search:'Tìm trong Khám phá'},
};

export function requestAppTool(app:string,tool:AppTool){
 window.dispatchEvent(new CustomEvent(APP_TOOL_EVENT,{detail:{app,tool}}));
}

export function useAppTool(app:string,handler:(tool:AppTool)=>void){
 const ref=useRef(handler);ref.current=handler;
 useEffect(()=>{
  const on=(e:Event)=>{const d=(e as CustomEvent<{app:string;tool:AppTool}>).detail;if(d?.app===app)ref.current(d.tool);};
  window.addEventListener(APP_TOOL_EVENT,on);
  return()=>window.removeEventListener(APP_TOOL_EVENT,on);
 },[app]);
}
