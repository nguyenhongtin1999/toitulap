'use client';
import {useEffect,useRef,type ReactNode} from 'react';
/** A hold owns its release and compatibility clicks until a fresh press begins. */
export function LauncherIconButton<T extends string>({app,onOpen,onQuickActions,icon,className='home-app-icon',children}:{app:{id:T;title:string;shortTitle:string};onOpen:(id:T)=>void;onQuickActions?:(id:T)=>void;icon:ReactNode;className?:string;children?:ReactNode}){
 const timer=useRef<ReturnType<typeof setTimeout>|null>(null),press=useRef<{id:number;x:number;y:number}|null>(null),blocked=useRef(false),opened=useRef(false),latest=useRef({app,onQuickActions});latest.current={app,onQuickActions};
 const clear=()=>{if(timer.current!==null)clearTimeout(timer.current);timer.current=null;};
 const cancel=()=>{clear();if(press.current)blocked.current=true;press.current=null;};
 const show=()=>{clear();blocked.current=true;if(opened.current)return;opened.current=true;latest.current.onQuickActions?.(latest.current.app.id);};
 useEffect(()=>{const hidden=()=>{if(document.hidden)cancel();},multi=(e:globalThis.PointerEvent)=>{if(!e.isPrimary)cancel();};window.addEventListener('blur',cancel);window.addEventListener('pointerdown',multi,true);document.addEventListener('visibilitychange',hidden);return()=>{clear();window.removeEventListener('blur',cancel);window.removeEventListener('pointerdown',multi,true);document.removeEventListener('visibilitychange',hidden);};},[]);
 return <button type="button" className={className} aria-label={`Mở ${app.title}.${onQuickActions?' Giữ để xem tác vụ nhanh.':''}`} aria-haspopup={onQuickActions?'dialog':undefined}
 onPointerDown={e=>{clear();if(!e.isPrimary){cancel();return;}if(e.button!==0){press.current=null;blocked.current=false;opened.current=false;return;}press.current={id:e.pointerId,x:e.clientX,y:e.clientY};blocked.current=false;opened.current=false;if(onQuickActions)timer.current=setTimeout(show,520);}}
 onPointerMove={e=>{const p=press.current;if(p?.id===e.pointerId&&Math.hypot(e.clientX-p.x,e.clientY-p.y)>10)cancel();}}
 onPointerUp={e=>{if(press.current?.id!==e.pointerId)return;clear();press.current=null;if(blocked.current){e.preventDefault();e.stopPropagation();}}}
 onPointerCancel={cancel} onPointerLeave={cancel} onLostPointerCapture={cancel}
 onContextMenu={e=>{if(!onQuickActions)return;e.preventDefault();e.stopPropagation();if(blocked.current&&!opened.current)return;show();}}
 onKeyDown={e=>{if(onQuickActions&&(e.key==='ContextMenu'||(e.shiftKey&&e.key==='F10'))){e.preventDefault();e.stopPropagation();opened.current=false;show();}else if(e.key==='Enter'||e.key===' '){clear();press.current=null;blocked.current=false;opened.current=false;}}}
 onClick={e=>{if(blocked.current){e.preventDefault();e.stopPropagation();return;}onOpen(app.id);}}>{icon}{children??<span>{app.shortTitle}</span>}</button>;
}
