'use client';
import {useEffect,useState,type ReactNode} from 'react';
import {BookOpen,Compass,Library} from 'lucide-react';
import {HomeExplore,type ExploreLaunch} from './home-explore';
import {LibraryShelf} from './library-shelf';

export function ExploreWorkspace({ready,active,onOpen,selected,onSelect,guideLibrary,launch}:{ready:boolean;active:boolean;onOpen:(id:string)=>void;selected:string|null;onSelect:(id:string|null)=>void;guideLibrary:ReactNode;launch?:ExploreLaunch|null}) {
  const [view,setView]=useState<'feed'|'guides'|'library'>(selected?'guides':'feed');
  useEffect(()=>{if(selected)setView('guides');},[selected]);
  useEffect(()=>{if(launch)setView('feed');},[launch?.nonce]);
  return <div className="mini-app-content explore-workspace">
    <nav className="explore-workspace-switch" aria-label="Không gian Khám phá">
      <button aria-pressed={view==='feed'} onClick={()=>{onSelect(null);setView('feed');}}><Compass size={18}/>Bảng tin</button>
      <button aria-pressed={view==='guides'} onClick={()=>setView('guides')}><BookOpen size={18}/>Cẩm nang</button>
      <button aria-pressed={view==='library'} onClick={()=>{onSelect(null);setView('library');}}><Library size={18}/>Thư viện</button>
    </nav>
    <div hidden={view!=='feed'}><HomeExplore active={active&&view==='feed'} ready={ready} onOpen={onOpen} embedded launch={launch}/></div>
    {view==='guides'&&guideLibrary}
    {view==='library'&&<LibraryShelf onOpen={onOpen}/>}
  </div>;
}
