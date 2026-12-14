'use client';
import {useCallback,useEffect,useState,type ReactNode} from 'react';
import {BookOpen,Compass,Library} from 'lucide-react';
import {HomeExplore,type ExploreLaunch} from './home-explore';
import {LibraryShelf} from './library-shelf';

export function ExploreWorkspace({ready,active,onOpen,selected,onSelect,guideLibrary,launch,onLibraryBack}:{ready:boolean;active:boolean;onOpen:(id:string)=>void;selected:string|null;onSelect:(id:string|null)=>void;guideLibrary:ReactNode;launch?:ExploreLaunch|null;onLibraryBack?:(back:(()=>void)|null)=>void}) {
  const [view,setView]=useState<'feed'|'guides'|'library'>(selected?'guides':'feed');
  useEffect(()=>{if(selected)setView('guides');},[selected]);
  useEffect(()=>{if(launch)setView('feed');},[launch?.nonce]);
  // While a library article is open the top bar's back button closes it, so the workspace switch steps aside.
  const [reading,setReading]=useState(false);
  const registerReader=useCallback((back:(()=>void)|null)=>{setReading(!!back);onLibraryBack?.(back);},[onLibraryBack]);
  return <div className="mini-app-content explore-workspace">
    <nav className="explore-workspace-switch" aria-label="Không gian Khám phá" hidden={(view==='library'&&reading)||(view==='guides'&&!!selected)}>
      <button aria-pressed={view==='feed'} onClick={()=>{onSelect(null);setView('feed');}}><Compass size={18}/>Bảng tin</button>
      <button aria-pressed={view==='guides'} onClick={()=>setView('guides')}><BookOpen size={18}/>Cẩm nang</button>
      <button aria-pressed={view==='library'} onClick={()=>{onSelect(null);setView('library');}}><Library size={18}/>Thư viện</button>
    </nav>
    <div hidden={view!=='feed'}><HomeExplore active={active&&view==='feed'} ready={ready} onOpen={onOpen} embedded launch={launch}/></div>
    {view==='guides'&&guideLibrary}
    {view==='library'&&<LibraryShelf onOpen={onOpen} onBackChange={registerReader}/>}
  </div>;
}
