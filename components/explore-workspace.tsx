'use client';
import {useCallback,useContext,useEffect,useState,type ReactNode} from 'react';
import {BookOpen,Compass,Library} from 'lucide-react';
import {HomeExplore,type ExploreLaunch} from './home-explore';
import {LibraryShelf} from './library-shelf';
import {checkExploreDesign,ExploreDesignPin,useExploreDesign} from '../lib/explore-design-live';

export function ExploreWorkspace({ready,active,onOpen,selected,onSelect,guideLibrary,library,launch,onLibraryBack}:{ready:boolean;active:boolean;onOpen:(id:string)=>void;selected:string|null;onSelect:(id:string|null)=>void;guideLibrary:ReactNode;/** Thay cho Thư viện thật ở trang xem thử. */library?:ReactNode;launch?:ExploreLaunch|null;onLibraryBack?:(back:(()=>void)|null)=>void}) {
  const [view,setView]=useState<'feed'|'guides'|'library'>(selected?'guides':'feed');
  // Bản thiết kế người quản trị đang chọn (Quản trị nội dung, mục Trang Khám phá); hỏi lại máy chủ mỗi lần mở trang. Trang xem thử đã ghim một bản thì không hỏi.
  const design=useExploreDesign(),pinned=!!useContext(ExploreDesignPin);
  useEffect(()=>{if(active&&!pinned)void checkExploreDesign();},[active,pinned]);
  useEffect(()=>{if(selected)setView('guides');},[selected]);
  useEffect(()=>{if(launch)setView('feed');},[launch?.nonce]);
  // While a library article is open the top bar's back button closes it, so the workspace switch steps aside.
  const [reading,setReading]=useState(false);
  const registerReader=useCallback((back:(()=>void)|null)=>{setReading(!!back);onLibraryBack?.(back);},[onLibraryBack]);
  return <div className="mini-app-content explore-workspace" data-design={design} data-view={view}>
    <nav className="explore-workspace-switch" aria-label="Không gian Khám phá" hidden={(view==='library'&&reading)||(view==='guides'&&!!selected)}>
      <button aria-pressed={view==='feed'} onClick={()=>{onSelect(null);setView('feed');}}><Compass size={18}/>Bảng tin</button>
      <button aria-pressed={view==='guides'} onClick={()=>setView('guides')}><BookOpen size={18}/>Cẩm nang</button>
      <button aria-pressed={view==='library'} onClick={()=>{onSelect(null);setView('library');}}><Library size={18}/>Thư viện</button>
    </nav>
    <div hidden={view!=='feed'}><HomeExplore active={active&&view==='feed'} ready={ready} onOpen={onOpen} embedded launch={launch}/></div>
    {view==='guides'&&guideLibrary}
    {view==='library'&&(library??<LibraryShelf onOpen={onOpen} onBackChange={registerReader}/>)}
  </div>;
}
