'use client';
import {useEffect,useId,useRef,useState,type ReactNode,type MouseEvent} from 'react';
import {createPortal} from 'react-dom';
import {BookOpen,CalendarDays,ChevronRight,FilePenLine,FileText,Folder,Heart,House,ListChecks,Luggage,MessageCircle,Music2,Search,Settings2,ShieldCheck,Shirt,ShoppingBasket,Sparkles,Timer,Users,WalletCards,Wrench} from 'lucide-react';
import {appQuickActions,type QuickActionIcon} from '../lib/app-quick-actions';
import {useSystemBack} from './use-system-back';
import {quickFixesLoader} from '../lib/quick-fixes-loader';
import {useLazyModule} from './lazy-section';
import {HEADER_TOOL_APPS} from './use-app-tool';
const icons:Record<QuickActionIcon,typeof Search>={search:Search,list:ListChecks,calendar:CalendarDays,edit:FilePenLine,book:BookOpen,wallet:WalletCards,basket:ShoppingBasket,shirt:Shirt,timer:Timer,home:House,heart:Heart,users:Users,message:MessageCircle,folder:Folder,sparkles:Sparkles,music:Music2,shield:ShieldCheck,file:FileText,bag:Luggage};
export function AppQuickActionPanel({app,icon,onAction,onClose}:{app:{id:string;title:string;shortTitle:string;subtitle:string};icon:ReactNode;onAction:(id:string)=>void;onClose:()=>void}){
 const [host,setHost]=useState<HTMLElement|null>(null),panel=useRef<HTMLElement>(null),close=useRef(onClose),fresh=useRef<{id:number;x:number;y:number;released:boolean;valid:boolean}|null>(null),activated=useRef(false),decision=useRef<{event:Event;allowed:boolean}|null>(null),title=useId();close.current=onClose;
 useSystemBack(panel,()=>close.current());
 useEffect(()=>{setHost(document.querySelector<HTMLElement>('.iphone-shell'));},[]);
 useEffect(()=>{if(!host||!panel.current)return;const previous=document.activeElement as HTMLElement|null,underlay=host.querySelector<HTMLElement>('.account-underlay'),wasInert=underlay?.inert;if(underlay)underlay.inert=true;panel.current.focus({preventScroll:true});const keys=(e:KeyboardEvent)=>{if(e.defaultPrevented||e.isComposing)return;if(e.key==='Escape'){e.preventDefault();e.stopPropagation();close.current();}if(e.key==='Tab'){const buttons=Array.from(panel.current?.querySelectorAll<HTMLButtonElement>('button:not(:disabled)')||[]),first=buttons[0],last=buttons.at(-1);if(e.shiftKey&&(document.activeElement===first||document.activeElement===panel.current)){e.preventDefault();last?.focus();}else if(!e.shiftKey&&(document.activeElement===last||document.activeElement===panel.current)){e.preventDefault();first?.focus();}}};document.addEventListener('keydown',keys,true);return()=>{document.removeEventListener('keydown',keys,true);if(underlay)underlay.inert=!!wasInert;if(previous?.isConnected&&!previous.closest('[inert]'))previous.focus({preventScroll:true});};},[host]);
 // Dữ liệu Gỡ rối nhanh tải riêng; dòng “Gỡ rối nhanh” hiện khi dữ liệu về.
 const fixData=useLazyModule(quickFixesLoader,app.id!=='fixes',false).module;
 if(!host)return null;
 const fixCount=app.id==='fixes'||!fixData?0:fixData.fixesForApp(app.id).length;
 const accepts=(e:MouseEvent)=>{if(decision.current?.event===e.nativeEvent)return decision.current.allowed;const p=fresh.current;fresh.current=null;const allowed=(e.detail===0&&(e.target as Element).closest('button')===document.activeElement)||!!(p?.released&&p.valid);decision.current={event:e.nativeEvent,allowed};if(!allowed){e.preventDefault();e.stopPropagation();}return allowed;};
 const run=(id:string,e:MouseEvent)=>{if(!accepts(e)||activated.current)return;activated.current=true;onAction(id);};
 return createPortal(<div className="quick-action-backdrop"
 onPointerDownCapture={e=>{e.stopPropagation();fresh.current=e.isPrimary&&e.button===0?{id:e.pointerId,x:e.clientX,y:e.clientY,released:false,valid:true}:null;}}
 onPointerMoveCapture={e=>{const p=fresh.current;if(p?.id===e.pointerId&&Math.hypot(e.clientX-p.x,e.clientY-p.y)>12)p.valid=false;}}
 onPointerUpCapture={e=>{e.stopPropagation();if(fresh.current?.id===e.pointerId)fresh.current.released=true;}}
 onPointerCancelCapture={()=>{fresh.current=null;}} onClickCapture={e=>{accepts(e);}}
 onClick={e=>{if(accepts(e)&&e.target===e.currentTarget)close.current();}} onContextMenu={e=>e.preventDefault()}>
 <section ref={panel} className="quick-action-menu" tabIndex={-1} role="dialog" aria-modal="true" aria-labelledby={title} onClick={e=>e.stopPropagation()}>
 <header>{icon}<div><span>TÁC VỤ NHANH</span><h2 id={title}>{app.title}</h2><small>{app.subtitle}</small></div></header>
 <div className="quick-action-list">{appQuickActions(app.id).map(action=>{const Icon=icons[action.icon];return <button key={action.id} type="button" onClick={e=>run(action.id,e)}><i className="quick-action-symbol"><Icon size={20}/></i><span><strong>{action.title}</strong><small>{action.note}</small></span><ChevronRight size={17}/></button>;})}{HEADER_TOOL_APPS[app.id]?.control&&<button type="button" className="quick-action-control" onClick={e=>run('app-control',e)}><i className="quick-action-symbol"><Settings2 size={20}/></i><span><strong>Trung tâm điều khiển</strong><small>{HEADER_TOOL_APPS[app.id].control}</small></span><ChevronRight size={17}/></button>}{fixCount>0&&<button type="button" className="quick-action-fixes" onClick={e=>run('quick-fixes',e)}><i className="quick-action-symbol"><Wrench size={20}/></i><span><strong>Gỡ rối nhanh</strong><small>{fixCount} bài cho việc trục trặc thường gặp</small></span><ChevronRight size={17}/></button>}<button type="button" onClick={e=>run('related-search',e)}><i className="quick-action-symbol"><Search size={20}/></i><span><strong>Tìm nội dung {app.shortTitle}</strong><small>Tra hướng dẫn và công cụ liên quan</small></span><ChevronRight size={17}/></button></div>
 <button type="button" className="quick-action-cancel" onClick={e=>{if(accepts(e))close.current();}}>Huỷ</button>
 </section></div>,host);
}
