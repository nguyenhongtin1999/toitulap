'use client';
// Xem thử một bản thiết kế của trang Khám phá, mở trong khung ở Quản trị nội dung, mục Trang Khám phá (explore-library.tsx).
// Đây là đúng trang Khám phá của app, bấm và vuốt được, nhưng chạy với một khách giả: không gọi máy chủ, không đụng tới dữ liệu của ai.
import {useCallback,useEffect,useRef,useState,useSyncExternalStore} from 'react';
import {Bell,ChevronLeft,Hand,Moon,Search,Settings2,Sun} from 'lucide-react';
import {PreviewAccount} from './account-provider';
import {SilentMusic} from './music-provider';
import {ExploreDraftProvider} from './explore-drafts';
import {ExploreWorkspace} from './explore-workspace';
import {MiniAppHeader} from './mini-app-header';
import {HEADER_TOOL_APPS,requestAppTool} from './use-app-tool';
import {MINI_APP_DIRECTORY} from '../content/mini-app-directory';
import {ExploreDesignPin} from '../lib/explore-design-live';
import {EXPLORE_DESIGN_DEFAULT,isExploreDesign} from '../lib/explore-design';

const APP=MINI_APP_DIRECTORY.find(app=>app.id==='explore')!,nameOf=(id:string)=>MINI_APP_DIRECTORY.find(app=>app.id===id)?.title;
const Same=({name}:{name:string})=><p className="ex-caption" style={{padding:'10px 4px',textAlign:'center'}}>{name} giống nhau ở mọi bản thiết kế.</p>;

export function ExplorePreview(){
 const [said,setSaid]=useState(''),[guide,setGuide]=useState<string|null>(null),timer=useRef<ReturnType<typeof setTimeout>|undefined>(undefined);
 // Bản và nền nằm trên đường dẫn; máy chủ không biết phần này nên trang chỉ vẽ khi đã chạy trên trình duyệt.
 const search=useSyncExternalStore(()=>()=>{},()=>window.location.search,()=>null);
 const [back,setBack]=useState<{go:()=>void;label:string}|null>(null),takeBack=useCallback((go:(()=>void)|null,label='Trở về trang trước')=>setBack(go&&{go,label}),[]);
 useEffect(()=>()=>clearTimeout(timer.current),[]);
 const say=(text:string)=>{clearTimeout(timer.current);setSaid(text);timer.current=setTimeout(()=>setSaid(''),2200);};
 if(search===null)return null;
 const query=new URLSearchParams(search),wanted=query.get('ban'),shown={design:isExploreDesign(wanted)?wanted:EXPLORE_DESIGN_DEFAULT,dark:query.get('nen')==='toi'};
 const Theme=shown.dark?Moon:Sun;
 return <ExploreDesignPin.Provider value={shown.design}><PreviewAccount onSignIn={()=>say('Trong app, nút này mở trang đăng nhập')}><SilentMusic><ExploreDraftProvider>
  <main className="os-page"><div className="iphone-shell" data-theme={shown.dark?'dark':'light'}>
   <nav className="app-utility-bar" aria-hidden="true" inert><span className="app-utility-brand"><span className="app-utility-wordmark"><span className="app-utility-logo app-utility-logo-light"><img src="/toi-tu-lap-logo-v9-light.webp" alt="" width={720} height={240}/></span><span className="app-utility-logo app-utility-logo-dark"><img src="/toi-tu-lap-logo-v7-dark.webp" alt="" width={720} height={240}/></span></span></span>
    <span className="app-utility-actions">{[Bell,Theme,Settings2].map((Icon,index)=><span key={index} className="app-utility-button"><Icon size={20} strokeWidth={1.8}/></span>)}</span></nav>
   <section className="mini-app-screen app-explore"><MiniAppHeader app={APP} leading={back&&<button type="button" className="round-icon-button app-header-back" aria-label={back.label} title={back.label} onClick={back.go}><ChevronLeft size={23} aria-hidden="true"/></button>} onClose={()=>say('Trong app, nút này về Màn hình chính')} onMore={()=>say('Trong app, nút này mở tác vụ nhanh')} toolAction={<button type="button" className="round-icon-button app-header-search" aria-label={HEADER_TOOL_APPS.explore.search} onClick={()=>requestAppTool('explore','search')}><Search size={21} aria-hidden="true"/></button>}/>
    <div className="mini-app-scroll"><ExploreWorkspace ready active onOpen={id=>say('Trong app, nút này mở '+(nameOf(id)||'công cụ liên quan'))} selected={guide} onSelect={setGuide} onLibraryBack={takeBack} guideLibrary={<Same name="Cẩm nang"/>} library={<Same name="Thư viện"/>}/><div className="mini-app-spacer"/></div>
   </section>
   {said&&<div className="ios-toast" role="status"><Hand size={19} aria-hidden="true"/><span>{said}</span></div>}
  </div></main>
 </ExploreDraftProvider></SilentMusic></PreviewAccount></ExploreDesignPin.Provider>;
}
